from __future__ import annotations

import asyncio
import logging
import os
from datetime import timedelta

import voluptuous as vol

from homeassistant.components.media_player import (
    MediaPlayerDeviceClass,
    MediaPlayerEntity,
    MediaPlayerEntityFeature,
    MediaPlayerState,
)
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import CONF_HOST
from homeassistant.core import HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers import config_validation as cv, entity_platform
from homeassistant.helpers.device_registry import DeviceInfo
from homeassistant.helpers.entity_platform import AddEntitiesCallback
from homeassistant.helpers.event import async_track_time_interval

from .const import (
    ADB_KEYEVENTS,
    ADB_PORT,
    ALWAYS_IR_KEYS,
    ATTR_KEY,
    CONF_REMOTE_ENTITY,
    DOMAIN,
    IR_CODES,
    POLL_INTERVAL,
    PROBE_TIMEOUT,
    SERVICE_SEND_KEY,
    SOURCE_MAP,
)

try:
    from adb_shell.adb_device_async import AdbDeviceTcpAsync
    from adb_shell.auth.keygen import keygen
    from adb_shell.auth.sign_pythonrsa import PythonRSASigner

    ADB_SHELL_AVAILABLE = True
except ImportError:
    ADB_SHELL_AVAILABLE = False

_LOGGER = logging.getLogger(__name__)


async def async_setup_entry(
    hass: HomeAssistant,
    entry: ConfigEntry,
    async_add_entities: AddEntitiesCallback,
) -> None:
    if not ADB_SHELL_AVAILABLE:
        _LOGGER.warning("[Wanbo] adb_shell not available, only IR will work")

    async_add_entities([WanboDavinciPlayer(entry)])

    platform = entity_platform.async_get_current_platform()
    platform.async_register_entity_service(
        SERVICE_SEND_KEY,
        {
            vol.Required(ATTR_KEY): vol.All(cv.string, vol.Upper, vol.In(IR_CODES)),
        },
        "async_send_key",
    )


class WanboDavinciPlayer(MediaPlayerEntity):
    _attr_has_entity_name = True
    _attr_name = None
    _attr_should_poll = False
    _attr_device_class = MediaPlayerDeviceClass.TV
    _attr_supported_features = (
        MediaPlayerEntityFeature.TURN_ON
        | MediaPlayerEntityFeature.TURN_OFF
        | MediaPlayerEntityFeature.VOLUME_STEP
        | MediaPlayerEntityFeature.VOLUME_MUTE
        | MediaPlayerEntityFeature.SELECT_SOURCE
        | MediaPlayerEntityFeature.PLAY
        | MediaPlayerEntityFeature.PREVIOUS_TRACK
        | MediaPlayerEntityFeature.NEXT_TRACK
    )
    _attr_source_list = list(SOURCE_MAP)

    def __init__(self, entry: ConfigEntry) -> None:
        conf = {**entry.data, **entry.options}
        self._host: str = conf[CONF_HOST]
        self._remote_entity: str = conf[CONF_REMOTE_ENTITY]

        self._attr_unique_id = entry.entry_id
        self._attr_device_info = DeviceInfo(
            identifiers={(DOMAIN, entry.entry_id)},
            name=entry.title,
            manufacturer="Wanbo",
            model="Davinci 1 Pro",
        )
        self._attr_state = MediaPlayerState.OFF
        self._attr_source = None

        self._is_alive = False
        self._adb_device = None
        self._adb_keys: list = []
        self._adb_lock = asyncio.Lock()

    @property
    def extra_state_attributes(self) -> dict:
        return {
            "host": self._host,
            "remote_entity": self._remote_entity,
            "adb_connected": bool(self._adb_device and self._adb_device.available),
        }


    async def _check_alive(self) -> bool:
        try:
            _, writer = await asyncio.wait_for(
                asyncio.open_connection(self._host, ADB_PORT),
                timeout=PROBE_TIMEOUT,
            )
            writer.close()
            await writer.wait_closed()
            return True
        except (ConnectionRefusedError, asyncio.TimeoutError, OSError):
            return False

    @callback
    def _recalculate_state(self) -> None:
        old = self._attr_state
        self._attr_state = (
            MediaPlayerState.IDLE if self._is_alive else MediaPlayerState.OFF
        )
        if old != self._attr_state:
            _LOGGER.info("[Wanbo] State: %s → %s", old, self._attr_state)
        self.async_write_ha_state()


    def _adb_key_path(self) -> str:
        key_dir = self.hass.config.path(".android")
        os.makedirs(key_dir, exist_ok=True)
        return os.path.join(key_dir, "adbkey")

    async def _load_or_create_adb_keys(self) -> list:
        key_path = self._adb_key_path()

        def _sync() -> list:
            if not os.path.exists(key_path):
                _LOGGER.info("[Wanbo] Generating ADB key: %s", key_path)
                keygen(key_path)
                _LOGGER.info("[Wanbo] ADB key created, authorize it on the projector")
            with open(key_path) as f:
                priv = f.read()
            with open(key_path + ".pub") as f:
                pub = f.read()
            return [PythonRSASigner(pub, priv)]

        try:
            return await self.hass.async_add_executor_job(_sync)
        except Exception as err:
            _LOGGER.error("[Wanbo] ADB key error: %s", err)
            return []

    async def _adb_close(self) -> None:
        if self._adb_device:
            try:
                await self._adb_device.close()
            except Exception:
                pass
            self._adb_device = None

    async def _adb_connect(self) -> bool:
        if not ADB_SHELL_AVAILABLE:
            return False
        async with self._adb_lock:
            if self._adb_device and self._adb_device.available:
                return True
            await self._adb_close()
            try:
                device = AdbDeviceTcpAsync(self._host, ADB_PORT)
                await device.connect(rsa_keys=self._adb_keys, auth_timeout_s=10.0)
            except Exception as err:
                _LOGGER.warning("[Wanbo] ADB connection failed: %s", err)
                return False
            self._adb_device = device
            _LOGGER.info("[Wanbo] ADB connected to %s:%d", self._host, ADB_PORT)
            return True

    async def _adb_shell(self, cmd: str) -> bool:
        if not await self._adb_connect():
            return False
        try:
            await self._adb_device.shell(cmd)
            return True
        except Exception as err:
            _LOGGER.error("[Wanbo] ADB shell error: %s", err)
            await self._adb_close()
            return False

    async def _adb_keyevent(self, keycode: int) -> bool:
        return await self._adb_shell(f"input keyevent {keycode}")

    async def _adb_launch_app(self, package: str) -> bool:
        return await self._adb_shell(
            f"monkey -p {package} -c android.intent.category.LAUNCHER 1"
        )


    async def _send_ir(self, key: str) -> bool:
        code = IR_CODES.get(key)
        if code is None:
            _LOGGER.warning("[Wanbo] IR code for '%s' not found", key)
            return False
        try:
            await self.hass.services.async_call(
                "remote",
                "send_command",
                {"entity_id": self._remote_entity, "command": code},
                blocking=True,
            )
        except Exception as err:
            _LOGGER.error(
                "[Wanbo] IR send via %s failed: %s", self._remote_entity, err
            )
            return False
        _LOGGER.debug("[Wanbo] IR '%s' sent", key)
        return True


    async def async_send_key(self, key: str) -> None:
        key = key.upper()
        adb_code = ADB_KEYEVENTS.get(key)
        adb_ok = False
        ir_ok = False

        if key in ALWAYS_IR_KEYS:
            ir_ok = await self._send_ir(key)
            if self._is_alive and adb_code is not None:
                adb_ok = await self._adb_keyevent(adb_code)
        else:
            if self._is_alive and adb_code is not None:
                adb_ok = await self._adb_keyevent(adb_code)
            if not adb_ok:
                ir_ok = await self._send_ir(key)

        if not (ir_ok or adb_ok):
            raise HomeAssistantError(f"Failed to send key {key} to {self._host}")


    async def async_added_to_hass(self) -> None:
        if ADB_SHELL_AVAILABLE:
            self._adb_keys = await self._load_or_create_adb_keys()

        async def _poll(_now=None) -> None:
            self._is_alive = await self._check_alive()
            self._recalculate_state()
            if self._is_alive:
                await self._adb_connect()

        await _poll()
        self.async_on_remove(
            async_track_time_interval(
                self.hass, _poll, timedelta(seconds=POLL_INTERVAL)
            )
        )

    async def async_will_remove_from_hass(self) -> None:
        await self._adb_close()


    async def async_turn_on(self) -> None:
        await self._send_ir("POWER")
        self._is_alive = True
        self._recalculate_state()
        self.hass.async_create_task(self._delayed_adb())

    async def _delayed_adb(self) -> None:
        await asyncio.sleep(5)
        await self._adb_connect()

    async def async_turn_off(self) -> None:
        await self._adb_close()
        await self._send_ir("POWER")
        self._is_alive = False
        self._recalculate_state()

    async def async_volume_up(self) -> None:
        await self.async_send_key("VOLUP")

    async def async_volume_down(self) -> None:
        await self.async_send_key("VOLDOWN")

    async def async_mute_volume(self, mute: bool) -> None:
        await self.async_send_key("MUTE")

    async def async_select_source(self, source: str) -> None:
        cfg = SOURCE_MAP.get(source)
        if cfg is None:
            _LOGGER.warning("[Wanbo] Unknown source: %s", source)
            return
        if cfg["type"] == "ir":
            await self._send_ir(cfg["command"])
        else:
            await self._adb_launch_app(cfg["package"])
        self._attr_source = source
        self.async_write_ha_state()

    async def async_media_play(self) -> None:
        await self.async_send_key("OK")

    async def async_media_previous_track(self) -> None:
        await self.async_send_key("LEFT")

    async def async_media_next_track(self) -> None:
        await self.async_send_key("RIGHT")
