<div align="center">

# 📽️ Wanbo Davinci 1 Pro for Home Assistant

**Full remote control of your Wanbo Davinci 1 Pro projector — IR through a Broadlink blaster plus ADB over the network — with a ready-made Lovelace remote card included.**

![Home Assistant](https://img.shields.io/badge/Home%20Assistant-custom%20integration-03a9f4?logo=homeassistant&logoColor=white)
![Version](https://img.shields.io/badge/version-0.0.1-blue)
![IoT class](https://img.shields.io/badge/iot__class-local__polling-green)
![Config flow](https://img.shields.io/badge/setup-UI%20config%20flow-orange)

</div>

---

## ✨ Features

- 🖥️ **Media player entity** — power, volume, mute, source selection, plus OK / Left / Right mapped to play / previous / next.
- 🔁 **Hybrid control** — navigation keys go out over IR (and over ADB too, when connected); volume, mute and settings prefer ADB and fall back to IR.
- 🎛️ **Bundled remote card** — D-pad, volume and focus rockers, Back / Home / Input / Settings, app shortcuts. Hold-to-repeat, haptic feedback, light/dark theme aware, visual editor included.
- ⚙️ **Configured from the UI** — pick the IR remote entity and set the projector IP; change them later at any time without touching YAML.
- 🛠️ **`send_key` service** — fire any remote key from automations, scripts and dashboards.
- 🌍 UI in **English** and **Russian**.

## 📋 Requirements

| What | Why |
| --- | --- |
| A **Broadlink** IR remote entity (`remote.*`) | The bundled IR codes are in Broadlink `b64:` format |
| **ADB over network** enabled on the projector (port `5555`) | Faster volume/navigation and power-state detection |
| Home Assistant with the `remote`, `http` and `frontend` components | Standard in any installation |

The `adb-shell[async]` Python package is installed automatically by Home Assistant.

## 📦 Installation

1. Copy the `custom_components/wanbo_d1_pro_ir` folder into your Home Assistant config directory:

   ```
   <config>/
   └── custom_components/
       └── wanbo_d1_pro_ir/
           ├── __init__.py
           ├── config_flow.py
           ├── const.py
           ├── manifest.json
           ├── media_player.py
           ├── services.yaml
           ├── strings.json
           ├── frontend/
           │   └── wanbo-d1-pro-card.js
           └── translations/
   ```

   > ⚠️ Copy the **whole folder**, including `frontend/` and `translations/`.

2. **Restart Home Assistant.**
3. Go to **Settings → Devices & services → Add integration** and search for **Wanbo Davinci 1 Pro**.

## ⚙️ Configuration

| Field | Description |
| --- | --- |
| **Name** | Device name, e.g. `Wanbo Davinci 1 Pro` |
| **Projector IP address** | IP or hostname of the projector (used for ADB and power-state detection) |
| **Remote entity** | The Broadlink `remote.*` entity that sends the IR commands |

To change the IP or the remote later: **Settings → Devices & services → Wanbo Davinci 1 Pro → Configure**. The integration reloads automatically.

### ADB authorization

On first start the integration generates an ADB key at `<config>/.android/adbkey`. When it connects for the first time, **confirm the authorization prompt on the projector** (tick *Always allow*).

### How state is detected

Every 12 seconds the integration probes TCP port `5555` on the projector. If it answers, the entity is `idle`; otherwise `off`. The IR power command is a toggle, so the state shown is the integration's best knowledge, not a guarantee.

## 🎛️ The remote card

The card is shipped with the integration and loaded automatically — there is **no resource to add** manually.

```
┌──────────────────────────────────────────────┐
│ Wanbo Davinci 1 Pro                    ⏻     │
│ ● On · Input (HDMI)                          │
│                                              │
│    [ Input ]    [ Home ]    [ Settings ]     │
│                                              │
│                   (  ▲  )                    │
│                 ( ◀  OK  ▶ )                 │
│                   (  ▼  )                    │
│                                              │
│     ┌ + ┐        [ Back ]        ┌ + ┐       │
│     │VOL│        [ Mute ]        │FOC│       │
│     └ − ┘                        └ − ┘       │
│                                              │
│   [YouTube]  [Netflix]  [Prime]  [Disney+]   │
└──────────────────────────────────────────────┘
```

### Where to find it

1. Open a dashboard and switch to **edit mode**.
2. Click **Add card**.
3. Open the **Cards** tab (not *Entities*).
4. Type `Wanbo` in the search box, or scroll to the very bottom to the **custom cards** section, and pick **Wanbo Davinci 1 Pro**.

> The *Entities* tab only suggests built-in Home Assistant cards for an entity — custom cards never appear there. That is a Home Assistant limitation, not a problem with the integration.

### Manual setup (if you can't find it)

In the *Add card* dialog choose **Manual** (or open the dashboard's raw configuration editor) and paste:

```yaml
type: custom:wanbo-d1-pro-card
entity: media_player.wanbo_davinci_1_pro
```

Use the real entity ID from **Settings → Entities**. If the device is assigned to an area it may have a prefix, e.g. `media_player.living_room_wanbo_davinci_1_pro`.

### Card options

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `entity` | string | — | **Required.** The projector's `media_player` entity |
| `name` | string | entity name | Title shown in the card header |
| `show_volume` | boolean | `true` | Show the volume rocker |
| `show_focus` | boolean | `true` | Show the focus rocker |
| `show_apps` | boolean | `true` | Show YouTube / Netflix / Prime / Disney+ shortcuts |
| `haptic` | boolean | `true` | Haptic feedback on touch devices |

Full example:

```yaml
type: custom:wanbo-d1-pro-card
entity: media_player.wanbo_davinci_1_pro
name: Projector
show_volume: true
show_focus: true
show_apps: false
haptic: true
```

Direction, volume and focus buttons **repeat while held**.

### Card not showing up?

- **`Custom element doesn't exist: wanbo-d1-pro-card`** — the browser has not loaded the script yet.
  1. Hard-refresh the page (`Ctrl+Shift+R`). In the mobile app: *Settings → Companion app → Debugging → Reset frontend cache*.
  2. Make sure the file is served: open `http://<home-assistant>:8123/wanbo_d1_pro_ir_static/wanbo-d1-pro-card.js` — you should see JavaScript.
  3. Check the log for `Card file not found` (means the `frontend/` folder was not copied).
  4. As a last resort add the script as a dashboard resource: **Settings → Dashboards → ⋮ → Resources → Add resource**, URL `/wanbo_d1_pro_ir_static/wanbo-d1-pro-card.js`, type **JavaScript module** (enable *Advanced mode* in your profile if the menu is missing).
- To see the registration message in the log, enable info logging:

  ```yaml
  logger:
    logs:
      custom_components.wanbo_d1_pro_ir: info
  ```

## 🧰 Service: `wanbo_d1_pro_ir.send_key`

Sends a remote key to the projector. Target one or more of the integration's `media_player` entities.

```yaml
action: wanbo_d1_pro_ir.send_key
target:
  entity_id: media_player.wanbo_davinci_1_pro
data:
  key: HOME
```

### Supported keys

| Group | Keys |
| --- | --- |
| Power & input | `POWER`, `INPUT` |
| Navigation | `UP`, `DOWN`, `LEFT`, `RIGHT`, `OK`, `BACK`, `HOME` |
| Menus | `SETTINGS`, `TOOLS`, `ASSISTANT` |
| Audio | `VOLUP`, `VOLDOWN`, `MUTE` |
| Picture | `FOCUSUP`, `FOCUSDOWN` |
| Apps | `YOUTUBE`, `NETFLIX`, `PRIME`, `DISNEY` |

Keys are case-insensitive. Unknown keys are rejected with a validation error.

### How a key is delivered

| Keys | Delivery |
| --- | --- |
| `UP` `DOWN` `LEFT` `RIGHT` `OK` `BACK` `HOME` `INPUT` `FOCUSUP` `FOCUSDOWN` | IR always, plus ADB when connected |
| `VOLUP` `VOLDOWN` `MUTE` `SETTINGS` | ADB first, IR as a fallback |
| everything else (`POWER`, `TOOLS`, `ASSISTANT`, app keys) | IR only |

If neither IR nor ADB succeeds, the service call fails with an error visible in the UI.

## 🎬 Media player entity

| Feature | Behavior |
| --- | --- |
| Turn on / off | IR `POWER` (toggle) |
| Volume up / down, mute | `VOLUP` / `VOLDOWN` / `MUTE` |
| Source | `YouTube` (launched over ADB), `Input (HDMI)` (IR `INPUT`) |
| Play / Previous / Next | `OK` / `LEFT` / `RIGHT` |

Extra attributes: `host`, `remote_entity`, `adb_connected`.

## 🩺 Troubleshooting

| Symptom | What to check |
| --- | --- |
| `ADB connection failed … [Errno 113]` | The projector is off or unreachable. Normal while it is powered down |
| Volume/navigation do nothing | Is the Broadlink remote entity correct and online? Try `remote.send_command` manually |
| Cursor moves two steps | Navigation keys are sent over IR **and** ADB when both are available |
| Entity ID has a room prefix | Home Assistant adds it when the device is assigned to an area. Use the actual ID in the card |
| Old `media_player.wanbo_davinci_1_pro` is "unavailable" | A leftover from the YAML version. Delete it under **Settings → Entities** |

## 📄 Notes

- IR codes are in Broadlink format; other IR blasters are not supported out of the box.
- This is a custom integration and is not affiliated with Wanbo.

---

<div align="center">Version <b>0.0.1</b></div>
