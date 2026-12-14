const CARD_VERSION = "0.0.1";
const DOMAIN = "wanbo_d1_pro_ir";
const REPEAT_DELAY = 420;
const REPEAT_RATE = 170;

const I18N = {
  en: {
    on: "On", off: "Off", unavailable: "Unavailable",
    power: "Power", input: "Input", home: "Home", settings: "Settings",
    back: "Back", mute: "Mute", volume: "Vol", focus: "Focus",
    no_entity: "Select a Wanbo media_player entity",
    entity: "Entity", name: "Name", show_focus: "Show focus", show_volume: "Show volume",
    show_apps: "Show app shortcuts", haptic: "Haptic feedback",
    description: "Remote control for Wanbo Davinci 1 Pro",
  },
  ru: {
    on: "Включён", off: "Выключен", unavailable: "Недоступен",
    power: "Питание", input: "Вход", home: "Домой", settings: "Настройки",
    back: "Назад", mute: "Без звука", volume: "Громк.", focus: "Фокус",
    no_entity: "Выберите сущность media_player Wanbo",
    entity: "Сущность", name: "Название", show_focus: "Показывать фокус", show_volume: "Показывать громкость",
    show_apps: "Ярлыки приложений", haptic: "Тактильный отклик",
    description: "Пульт для Wanbo Davinci 1 Pro",
  },
};

const t = (hass, key) => {
  const lang = (hass?.language || "en").split("-")[0];
  return (I18N[lang] || I18N.en)[key] ?? I18N.en[key] ?? key;
};

const APPS = [
  { key: "YOUTUBE", label: "YouTube", color: "#ff0000" },
  { key: "NETFLIX", label: "Netflix", color: "#e50914" },
  { key: "PRIME", label: "Prime", color: "#00a8e1" },
  { key: "DISNEY", label: "Disney+", color: "#3b6bff" },
];

const STYLE = `
  :host { display: block; }
  ha-card { padding: 16px; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; }
  .header { display: flex; align-items: center; gap: 12px; margin-bottom: 16px; }
  .title { flex: 1; min-width: 0; }
  .title .name { font-size: 1.15rem; font-weight: 500; line-height: 1.2; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .title .status { display: flex; align-items: center; gap: 6px; margin-top: 2px; font-size: .85rem; color: var(--secondary-text-color); }
  .dot { width: 8px; height: 8px; border-radius: 50%; background: var(--disabled-text-color); }
  .on .dot { background: var(--success-color, #43a047); box-shadow: 0 0 6px var(--success-color, #43a047); }
  .section { margin-top: 14px; }
  .row { display: grid; gap: 10px; }
  .row.c3 { grid-template-columns: repeat(3, 1fr); }
  .row.c4 { grid-template-columns: repeat(4, 1fr); }

  button {
    all: unset; box-sizing: border-box; cursor: pointer; touch-action: manipulation;
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px;
    min-height: 52px; border-radius: 16px; text-align: center;
    background: var(--secondary-background-color);
    color: var(--primary-text-color);
    transition: transform .08s ease, background .15s ease, box-shadow .15s ease;
    -webkit-tap-highlight-color: transparent;
  }
  button:hover { background: color-mix(in srgb, var(--primary-color) 12%, var(--secondary-background-color)); }
  button:active, button.pressed { transform: scale(.94); background: color-mix(in srgb, var(--primary-color) 28%, var(--secondary-background-color)); }
  button:focus-visible { outline: 2px solid var(--primary-color); outline-offset: 2px; }
  button ha-icon { --mdc-icon-size: 24px; }
  button .lbl { font-size: .7rem; letter-spacing: .02em; color: var(--secondary-text-color); }

  button.power {
    width: 48px; min-height: 48px; height: 48px; border-radius: 50%;
    background: color-mix(in srgb, var(--error-color, #db4437) 16%, var(--secondary-background-color));
    color: var(--error-color, #db4437);
  }
  .on button.power { background: var(--error-color, #db4437); color: #fff; }
  button.power ha-icon { --mdc-icon-size: 26px; }
  .dpad-wrap { display: flex; justify-content: center; }
  .dpad {
    --size: min(240px, 100%);
    width: var(--size); aspect-ratio: 1; border-radius: 50%;
    display: grid; grid-template: repeat(3, 1fr) / repeat(3, 1fr);
    background: var(--secondary-background-color);
    box-shadow: inset 0 0 0 1px var(--divider-color);
    padding: 6px; box-sizing: border-box;
  }
  .dpad button { min-height: 0; border-radius: 50%; background: transparent; }
  .dpad button:hover { background: color-mix(in srgb, var(--primary-color) 14%, transparent); }
  .dpad button:active, .dpad button.pressed { background: color-mix(in srgb, var(--primary-color) 30%, transparent); }
  .dpad button ha-icon { --mdc-icon-size: 34px; }
  .dpad .up { grid-area: 1 / 2; border-radius: 50% 50% 14px 14px; }
  .dpad .left { grid-area: 2 / 1; border-radius: 50% 14px 14px 50%; }
  .dpad .right { grid-area: 2 / 3; border-radius: 14px 50% 50% 14px; }
  .dpad .down { grid-area: 3 / 2; border-radius: 14px 14px 50% 50%; }
  .dpad .ok { grid-area: 2 / 2; background: var(--primary-color); color: var(--text-primary-color, #fff); font-weight: 600; font-size: 1.05rem; box-shadow: 0 2px 8px rgba(0,0,0,.25); }
  .dpad .ok:hover { background: var(--primary-color); filter: brightness(1.1); }
  .dpad .ok:active, .dpad .ok.pressed { background: var(--primary-color); filter: brightness(.85); }
  .mid { display: grid; grid-template-columns: 1fr 1fr 1fr; grid-template-rows: auto auto; gap: 10px; align-items: stretch; }
  .mid.no-vol { grid-template-columns: 1fr 1fr; }
  .mid.no-focus { grid-template-columns: 1fr 1fr; }
  .mid.no-vol.no-focus { grid-template-columns: 1fr; }
  .rocker {
    grid-row: 1 / span 2; display: grid; grid-template-rows: 1fr auto 1fr; border-radius: 20px;
    background: var(--secondary-background-color); box-shadow: inset 0 0 0 1px var(--divider-color); overflow: hidden;
  }
  .rocker button { border-radius: 0; background: transparent; min-height: 52px; }
  .rocker button:hover { background: color-mix(in srgb, var(--primary-color) 12%, transparent); }
  .rocker button:active, .rocker button.pressed { background: color-mix(in srgb, var(--primary-color) 28%, transparent); transform: none; }
  .rocker .cap { text-align: center; font-size: .7rem; letter-spacing: .05em; text-transform: uppercase; color: var(--secondary-text-color); padding: 2px 0; }

  .app { min-height: 44px; font-weight: 600; font-size: .85rem; }
  .app span { color: var(--app-color); }

  .hint { padding: 16px; color: var(--secondary-text-color); text-align: center; }
`;

class WanboD1ProCard extends HTMLElement {
  static getConfigElement() {
    return document.createElement("wanbo-d1-pro-card-editor");
  }

  static getStubConfig(hass) {
    const ent = Object.entries(hass?.entities || {}).find(
      ([id, e]) => id.startsWith("media_player.") && e.platform === DOMAIN
    );
    if (ent) return { entity: ent[0] };
    const st = Object.values(hass?.states || {}).find(
      (x) => x.entity_id.startsWith("media_player.") && x.attributes?.remote_entity
    );
    return { entity: st ? st.entity_id : "" };
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._built = false;
    this._busy = false;
    this._timers = { delay: null, rate: null };
  }

  setConfig(config) {
    this._config = {
      show_volume: true, show_focus: true, show_apps: true, haptic: true,
      ...(config || {}),
    };
    this._built = false;
    if (this._hass) this._build();
  }

  set hass(hass) {
    this._hass = hass;
    if (!this._config) return;
    if (!this._built) this._build();
    if (this._config.entity) this._update();
  }

  getCardSize() { return 9; }
  getGridOptions() { return { columns: 6, min_columns: 4 }; }
  _btn(key, icon, label, cls = "", repeat = false) {
    return `<button class="${cls}" data-key="${key}" ${repeat ? 'data-repeat="1"' : ""} aria-label="${label || key}">
      ${icon ? `<ha-icon icon="${icon}"></ha-icon>` : ""}${label ? `<span class="lbl">${label}</span>` : ""}</button>`;
  }

  _build() {
    const h = this._hass;
    const c = this._config;
    if (!c.entity) {
      this.shadowRoot.innerHTML = `<style>${STYLE}</style><ha-card><div class="hint">${t(h, "no_entity")}</div></ha-card>`;
      this._built = true;
      return;
    }
    const rocker = (up, down, capKey, icons) => `
      <div class="rocker">
        ${this._btn(up, icons[0], "", "", true)}
        <div class="cap">${t(h, capKey)}</div>
        ${this._btn(down, icons[1], "", "", true)}
      </div>`;

    const midClasses = [!c.show_volume && "no-vol", !c.show_focus && "no-focus"].filter(Boolean).join(" ");

    this.shadowRoot.innerHTML = `
      <style>${STYLE}</style>
      <ha-card>
        <div class="header">
          <div class="title">
            <div class="name"></div>
            <div class="status"><span class="dot"></span><span class="state"></span></div>
          </div>
          <button class="power" data-key="POWER" aria-label="${t(h, "power")}"><ha-icon icon="mdi:power"></ha-icon></button>
        </div>

        <div class="row c3">
          ${this._btn("INPUT", "mdi:video-input-hdmi", t(h, "input"))}
          ${this._btn("HOME", "mdi:home-outline", t(h, "home"))}
          ${this._btn("SETTINGS", "mdi:cog-outline", t(h, "settings"))}
        </div>

        <div class="section dpad-wrap">
          <div class="dpad">
            ${this._btn("UP", "mdi:chevron-up", "", "up", true)}
            ${this._btn("LEFT", "mdi:chevron-left", "", "left", true)}
            ${this._btn("OK", "", "OK", "ok")}
            ${this._btn("RIGHT", "mdi:chevron-right", "", "right", true)}
            ${this._btn("DOWN", "mdi:chevron-down", "", "down", true)}
          </div>
        </div>

        <div class="section mid ${midClasses}">
          ${c.show_volume ? rocker("VOLUP", "VOLDOWN", "volume", ["mdi:plus", "mdi:minus"]) : ""}
          ${this._btn("BACK", "mdi:keyboard-return", t(h, "back"))}
          ${c.show_focus ? rocker("FOCUSUP", "FOCUSDOWN", "focus", ["mdi:plus", "mdi:minus"]) : ""}
          ${this._btn("MUTE", "mdi:volume-mute", t(h, "mute"))}
        </div>

        ${c.show_apps ? `<div class="section row c4">
          ${APPS.map((a) => `<button class="app" data-key="${a.key}" style="--app-color:${a.color}"><span>${a.label}</span></button>`).join("")}
        </div>` : ""}
      </ha-card>`;

    const root = this.shadowRoot;
    root.addEventListener("contextmenu", (e) => e.preventDefault());
    root.addEventListener("pointerdown", (e) => this._down(e));
    ["pointerup", "pointercancel", "pointerleave"].forEach((ev) =>
      root.addEventListener(ev, (e) => this._up(e), true)
    );
    root.addEventListener("click", (e) => {
      const b = e.target.closest?.("button[data-key]");
      if (b && e.detail === 0) this._send(b.dataset.key);
    });
    this._built = true;
  }
  _update() {
    const h = this._hass;
    const st = h.states[this._config.entity];
    const root = this.shadowRoot;
    const card = root.querySelector("ha-card");
    if (!card) return;

    const name = this._config.name || st?.attributes?.friendly_name || "Wanbo D1 Pro";
    root.querySelector(".name").textContent = name;

    let label;
    if (!st) label = t(h, "unavailable");
    else if (st.state === "unavailable") label = t(h, "unavailable");
    else if (st.state === "off") label = t(h, "off");
    else label = t(h, "on") + (st.attributes.source ? ` · ${st.attributes.source}` : "");
    root.querySelector(".state").textContent = label;

    const on = !!st && st.state !== "off" && st.state !== "unavailable";
    card.classList.toggle("on", on);
  }
  _down(e) {
    const b = e.target.closest?.("button[data-key]");
    if (!b || e.button > 0) return;
    this._active = b;
    b.classList.add("pressed");
    this._send(b.dataset.key, true);
    if (b.dataset.repeat) {
      this._timers.delay = setTimeout(() => {
        this._timers.rate = setInterval(() => {
          if (!this._busy) this._send(b.dataset.key, false, true);
        }, REPEAT_RATE);
      }, REPEAT_DELAY);
    }
  }

  _up() {
    clearTimeout(this._timers.delay);
    clearInterval(this._timers.rate);
    this._timers = { delay: null, rate: null };
    this._active?.classList.remove("pressed");
    this._active = null;
  }

  _haptic() {
    if (!this._config.haptic) return;
    this.dispatchEvent(new CustomEvent("haptic", { detail: "light", bubbles: true, composed: true }));
  }

  async _send(key, haptic = true, silent = false) {
    if (haptic) this._haptic();
    this._busy = true;
    try {
      await this._hass.callService(DOMAIN, "send_key", { key }, { entity_id: this._config.entity });
    } catch (err) {
      this._up();
      if (!silent) {
        this.dispatchEvent(new CustomEvent("hass-notification", {
          detail: { message: err?.message || String(err) }, bubbles: true, composed: true,
        }));
      }
    } finally {
      this._busy = false;
    }
  }

  disconnectedCallback() { this._up(); }
}
class WanboD1ProCardEditor extends HTMLElement {
  setConfig(config) {
    this._config = config;
    this._render();
  }

  set hass(hass) {
    this._hass = hass;
    this._render();
  }

  _schema() {
    return [
      { name: "entity", required: true, selector: { entity: { domain: "media_player", integration: DOMAIN } } },
      { name: "name", selector: { text: {} } },
      { name: "show_volume", selector: { boolean: {} } },
      { name: "show_focus", selector: { boolean: {} } },
      { name: "show_apps", selector: { boolean: {} } },
      { name: "haptic", selector: { boolean: {} } },
    ];
  }

  _render() {
    if (!this._hass || !this._config) return;
    if (!this._form) {
      this._form = document.createElement("ha-form");
      this._form.addEventListener("value-changed", (e) => {
        this.dispatchEvent(new CustomEvent("config-changed", {
          detail: { config: e.detail.value }, bubbles: true, composed: true,
        }));
      });
      this.appendChild(this._form);
    }
    this._form.hass = this._hass;
    this._form.schema = this._schema();
    this._form.computeLabel = (s) => t(this._hass, s.name);
    this._form.data = { show_volume: true, show_focus: true, show_apps: true, haptic: true, ...this._config };
  }
}

customElements.define("wanbo-d1-pro-card", WanboD1ProCard);
customElements.define("wanbo-d1-pro-card-editor", WanboD1ProCardEditor);

window.customCards = window.customCards || [];
window.customCards.push({
  type: "wanbo-d1-pro-card",
  name: "Wanbo Davinci 1 Pro",
  description: "Remote control for Wanbo Davinci 1 Pro",
  preview: true,
});

console.info(`%c WANBO-D1-PRO-CARD %c v${CARD_VERSION} `, "background:#03a9f4;color:#fff;border-radius:3px 0 0 3px", "background:#333;color:#fff;border-radius:0 3px 3px 0");
