/*
 * Square Thermostat Card for Home Assistant
 * A square smart-thermostat face with a draggable target ring, a centre
 * read-out and configurable buttons. Draws its own face, or uses an image.
 * MIT licence.
 */
const VERSION = "1.1.1";

const DEFAULT_BUTTONS = {
  left: { icon: "mdi:undo-variant", color: "#e5483d", tap_action: { action: "none" } },
  middle: { icon: "mdi:menu", color: "#b9c3ff", tap_action: { action: "more-info" } },
  right: { icon: "mdi:check-bold", color: "#2fb35a", tap_action: { action: "none" } },
};

const POS = {
  left: [17, 83],
  middle: [50, 83],
  right: [83, 83],
  top_left: [14, 14],
  top_right: [86, 14],
  bottom: [50, 73],
};

const START = -135; // degrees from 12 o'clock, clockwise
const SWEEP = 270;
const CX = 50, CY = 50, R = 27;

/* Accept CSS colours (#hex, rgb(), names) and Home Assistant colour names (red, amber, primary...). */
const css = (c) => (c && /^[a-z-]+$/.test(c) ? `var(--${c}-color, ${c})` : c);

const fmt = (v, step) => {
  if (v === undefined || v === null || isNaN(v)) return "\u2013";
  const d = step && step < 1 ? 1 : 0;
  return Number(v).toFixed(d);
};

class SquareThermostatCard extends HTMLElement {
  static getStubConfig(hass) {
    const e = Object.keys(hass?.states || {}).find((k) => k.startsWith("climate."));
    return { entity: e || "climate.thermostat" };
  }

  static getConfigForm() {
    const color = (name) => ({ name, selector: { ui_color: { include_none: true } } });
    const corner = (name, title, icon) => ({
      type: "expandable", name, title, icon,
      schema: [
        { type: "grid", name: "", schema: [
          { name: "icon", selector: { icon: {} } },
          { name: "label", selector: { text: {} } },
        ] },
        color("color"),
        { name: "entity", selector: { entity: {} } },
        { type: "grid", name: "", schema: [
          { name: "active_values", selector: { text: { multiple: true } } },
          color("active_color"),
        ] },
        { type: "grid", name: "", schema: [
          { name: "boost_entity", selector: { entity: {} } },
          color("boost_color"),
        ] },
        { name: "countdown_entity", selector: { entity: { domain: ["sensor", "input_datetime"] } } },
        { name: "tap_action", selector: { ui_action: {} } },
        { name: "hold_action", selector: { ui_action: {} } },
      ],
    });
    const bottomBtn = (name, title, icon) => ({
      type: "expandable", name, title, icon,
      schema: [
        { type: "grid", name: "", schema: [{ name: "icon", selector: { icon: {} } }, color("color")] },
        { name: "tap_action", selector: { ui_action: {} } },
        { name: "hold_action", selector: { ui_action: {} } },
      ],
    });
    const LABELS = {
      entity: "Entity", name: "Title (optional)", dial_mode: "Dial behaviour", confirm_timeout: "Confirm time-out (seconds)",
      accent_color: "Ring colour", idle_color: "Ring colour when idle", centre_tap: "Tapping the centre",
      image: "Face image (optional)", schedule: "Schedule entities", show_next: "Show next change in the centre", show_button_icons: "Show bottom-row icons", min: "Minimum", max: "Maximum", step: "Step",
      connection_entity: "Connection entity", battery_entity: "Battery entity",
      icon: "Icon", label: "Label", color: "Colour", active_values: "Active when state is", active_color: "Active colour",
      boost_entity: "Boosted when on", boost_color: "Boosted colour", countdown_entity: "Countdown (timestamp sensor)",
      tap_action: "Tap action", hold_action: "Hold action",
    };
    const HELP = {
      dial_mode: "Set: send the new target when you let go. Confirm: turn the dial, then press \u2713.",
      entity: "", active_values: "Leave empty for on / heat / heating / active / open",
      countdown_entity: "Shows the time left while this timestamp is in the future",
      image: "e.g. /local/my-thermostat.png",
      schedule: "Entities with Now / Next / Later attributes (e.g. Hive's thermostat and hot water mode sensors). Tap the centre to see them.",
    };
    return {
      schema: [
        { name: "entity", required: true, selector: { entity: { domain: "climate" } } },
        { name: "name", selector: { text: {} } },
        { name: "dial_mode", selector: { select: { mode: "dropdown", options: [
          { value: "set", label: "Set on release" }, { value: "confirm", label: "Turn, then confirm with \u2713" }] } } },
        { type: "grid", name: "", schema: [color("accent_color"), color("idle_color")] },
        { type: "expandable", name: "", title: "Status under the dial", icon: "mdi:wifi", schema: [
          { name: "connection_entity", selector: { entity: {} } },
          { name: "battery_entity", selector: { entity: { domain: "sensor", device_class: "battery" } } },
        ] },
        { type: "expandable", name: "", title: "Schedule", icon: "mdi:calendar-clock", schema: [
          { name: "schedule", selector: { entity: { multiple: true } } },
          { name: "show_next", default: true, selector: { boolean: {} } },
        ] },
        { type: "expandable", name: "buttons", title: "Buttons", icon: "mdi:gesture-tap-button", schema: [
          corner("top_left", "Top left", "mdi:arrow-top-left"),
          corner("top_right", "Top right", "mdi:arrow-top-right"),
          bottomBtn("left", "Bottom left (\u21b6)", "mdi:undo-variant"),
          bottomBtn("middle", "Bottom middle (\u2630)", "mdi:menu"),
          bottomBtn("right", "Bottom right (\u2713)", "mdi:check-bold"),
        ] },
        { type: "expandable", name: "", title: "Advanced", icon: "mdi:tune", schema: [
          { type: "grid", name: "", schema: [
            { name: "min", selector: { number: { mode: "box", step: 0.5 } } },
            { name: "max", selector: { number: { mode: "box", step: 0.5 } } },
            { name: "step", selector: { number: { mode: "box", step: 0.1, min: 0.1 } } },
            { name: "confirm_timeout", selector: { number: { mode: "box", min: 3, max: 120 } } },
          ] },
          { name: "centre_tap", selector: { select: { mode: "dropdown", options: [
            { value: "more-info", label: "Show details" }, { value: "schedule", label: "Show schedule" }, { value: "none", label: "Nothing" }] } } },
          { name: "image", selector: { text: {} } },
          { name: "show_button_icons", selector: { boolean: {} } },
        ] },
      ],
      computeLabel: (s) => LABELS[s.name] ?? undefined,
      computeHelper: (s) => HELP[s.name] || undefined,
    };
  }

  setConfig(config) {
    if (!config || !config.entity) throw new Error("Please set a climate entity");
    const buttons = {};
    for (const k of Object.keys(POS)) {
      const user = (config.buttons || {})[k];
      if (user === false) continue;
      if (user || DEFAULT_BUTTONS[k]) buttons[k] = { ...(DEFAULT_BUTTONS[k] || {}), ...(user || {}) };
    }
    if (!buttons.bottom && (config.connection_entity || config.battery_entity)) {
      buttons.bottom = { tap_action: { action: "none" }, status: [
        ...(config.connection_entity ? [{ entity: config.connection_entity }] : []),
        ...(config.battery_entity ? [{ entity: config.battery_entity, type: "battery" }] : []),
      ] };
    }
    this._config = {
      accent_color: "#f5a623",
      show_button_icons: !config.image,
      ...config,
      buttons,
    };
    this._built = false;
    if (this._hass) this._render();
  }

  set hass(hass) {
    this._hass = hass;
    if (!this._config) return;
    this._render();
  }

  getCardSize() { return 7; }
  getGridOptions() { return { columns: 12, min_columns: 6, rows: "auto" }; }

  /* ---------- helpers ---------- */
  get _stateObj() { return this._hass?.states?.[this._config.entity]; }
  get _range() {
    const a = this._stateObj?.attributes || {};
    const min = Number(this._config.min ?? a.min_temp ?? 5);
    const max = Number(this._config.max ?? a.max_temp ?? 30);
    const step = Number(this._config.step ?? a.target_temp_step ?? 0.5);
    return { min, max, step };
  }
  _angleFor(t) {
    const { min, max } = this._range;
    const f = Math.min(1, Math.max(0, (t - min) / (max - min)));
    return START + f * SWEEP;
  }
  _pt(angle, r = R) {
    const rad = (angle * Math.PI) / 180;
    return [CX + r * Math.sin(rad), CY - r * Math.cos(rad)];
  }
  _arc(a1, a2, r = R) {
    const [x1, y1] = this._pt(a1, r);
    const [x2, y2] = this._pt(a2, r);
    const large = a2 - a1 > 180 ? 1 : 0;
    return `M ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2}`;
  }
  _fire(type, detail) {
    this.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true }));
  }

  /* ---------- build once ----------
   * Never put config values in the template below: they could contain HTML.
   * Set them on the finished elements instead (see "config values"). */
  _build() {
    const c = this._config;
    const root = this.shadowRoot || this.attachShadow({ mode: "open" });
    const face = c.image
      ? `<img class="photo" alt="">`
      : `<svg class="face" viewBox="0 0 100 100" aria-hidden="true">
          <defs>
            <linearGradient id="rim" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#cfcfcf"/>
            </linearGradient>
            <linearGradient id="glass" x1="0" y1="0" x2="0.6" y2="1">
              <stop offset="0" stop-color="#4a4643"/><stop offset="1" stop-color="#151413"/>
            </linearGradient>
            <radialGradient id="knob" cx="0.4" cy="0.35" r="0.8">
              <stop offset="0" stop-color="#bdb8b3"/><stop offset="1" stop-color="#8a8581"/>
            </radialGradient>
          </defs>
          <rect x="1" y="1" width="98" height="98" rx="13" fill="url(#rim)"/>
          <rect x="3.6" y="3.6" width="92.8" height="92.8" rx="10.5" fill="url(#glass)"/>
          <circle cx="50" cy="50" r="16.2" fill="#0b0b0b"/>
          <circle cx="50" cy="50" r="14.2" fill="url(#knob)"/>
        </svg>`;
    root.innerHTML = `
      <style>
        :host { display: block; }
        ha-card { overflow: hidden; background: none; border: none; box-shadow: none; }
        .wrap { position: relative; width: 100%; aspect-ratio: 1 / 1; container-type: inline-size; user-select: none; -webkit-user-select: none; }
        @supports not (aspect-ratio: 1 / 1) { .wrap { height: 0; padding-top: 100%; } }
        .face, .photo, .ring { position: absolute; inset: 0; width: 100%; height: 100%; }
        .photo { object-fit: fill; border-radius: 13%; }
        .ring { pointer-events: none; }
        .hit { pointer-events: stroke; touch-action: none; cursor: grab; }
        .knobdot { pointer-events: all; touch-action: none; cursor: grab; }
        .centre { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); width: 26cqw; height: 26cqw; border-radius: 50%;
                  display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; }
        .label { font-size: 3.6cqw; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; line-height: 1; }
        .big { font-size: 9.4cqw; font-weight: 600; color: #1d1d1d; line-height: 1.05; font-variant-numeric: tabular-nums; }
        .big sup { font-size: 4cqw; font-weight: 500; vertical-align: top; margin-left: 0.4cqw; }
        .sub { font-size: 3.4cqw; color: #2e2e2e; line-height: 1; }
        .nx { font-size: 2.7cqw; color: #4a4a4a; line-height: 1; margin-top: 0.9cqw; white-space: nowrap; }
        .nx:empty { display: none; }
        .menu .sch { width: 74cqw; display: flex; flex-direction: column; gap: 1.6cqw; margin-bottom: 1cqw; }
        .menu .sh { color: rgba(255,255,255,0.6); font-size: 3.2cqw; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; margin-top: 1cqw; }
        .menu .sr { display: grid; grid-template-columns: 13cqw 1fr auto; align-items: baseline; color: #fff; font-size: 3.9cqw; font-variant-numeric: tabular-nums; }
        .menu .sr .k { color: rgba(255,255,255,0.55); font-size: 3.2cqw; }
        .menu .sr .v { font-weight: 600; }
        .menu .sr .t { color: rgba(255,255,255,0.8); }
        .menu .sr.now .v { color: #f5a623; }
        .btn { position: absolute; transform: translate(-50%, -50%); width: 15cqw; height: 15cqw; border-radius: 50%;
               display: flex; align-items: center; justify-content: center; cursor: pointer; -webkit-tap-highlight-color: transparent; }
        .btn:active { background: rgba(255,255,255,0.08); }
        .btn ha-icon { --mdc-icon-size: 8cqw; }
        .btn.corner ha-icon { --mdc-icon-size: 9cqw; }
        .btn.noicon ha-icon { visibility: hidden; }
        .btn.corner { flex-direction: column; height: auto; min-height: 15cqw; }
        .btn.status { width: auto; height: auto; min-height: 9cqw; padding: 0.8cqw 2.6cqw; border-radius: 5cqw; gap: 2.4cqw; flex-direction: row; }
        .btn.status ha-icon { --mdc-icon-size: 5.6cqw; }
        .st { display: flex; align-items: center; gap: 0.8cqw; font-size: 3.6cqw; font-weight: 600; white-space: nowrap; }
        .cd { font-size: 3.3cqw; font-weight: 700; line-height: 1.1; margin-top: 0.6cqw; font-variant-numeric: tabular-nums; }
        .cd:empty { display: none; }
        .menu { position: absolute; inset: 3.6%; border-radius: 10.5%; background: rgba(12,12,12,0.86); backdrop-filter: blur(3px); -webkit-backdrop-filter: blur(3px);
                display: none; flex-direction: column; align-items: center; justify-content: center; gap: 2.4cqw; z-index: 5; }
        .menu.open { display: flex; }
        .menu .mt { color: #fff; font-size: 4.6cqw; font-weight: 600; margin-bottom: 1cqw; }
        .menu .opt { min-width: 46cqw; padding: 2.8cqw 4cqw; border-radius: 99px; background: rgba(255,255,255,0.12); color: #fff;
                     font-size: 4.2cqw; text-align: center; cursor: pointer; -webkit-tap-highlight-color: transparent; }
        .menu .opt:active { background: rgba(255,255,255,0.25); }
        .menu .opt.danger { background: rgba(229,72,61,0.25); color: #ffb3ad; }
        .menu .mx { color: rgba(255,255,255,0.75); font-size: 3.6cqw; text-align: center; max-width: 66cqw; line-height: 1.35; margin: -0.5cqw 0 1.2cqw; }
        .menu .opt.primary { background: rgba(47,179,90,0.3); color: #c8f5d6; }
        .menu .opt.close { background: none; color: rgba(255,255,255,0.6); font-size: 3.8cqw; }
        .name { position: absolute; left: 0; right: 0; top: 6.5cqw; text-align: center; font-size: 3.6cqw; color: rgba(255,255,255,0.55); pointer-events: none; }
      </style>
      <ha-card>
        <div class="wrap">
          ${face}
          <svg class="ring" viewBox="0 0 100 100">
            <path class="track" fill="none" stroke="rgba(255,255,255,0.13)" stroke-width="3.6" stroke-linecap="round" d="${this._arc(START, START + SWEEP)}"/>
            <path class="value" fill="none" stroke-width="3.6" stroke-linecap="round"/>
            <path class="hit" fill="none" stroke="transparent" stroke-width="12" d="${this._arc(START - 8, START + SWEEP + 8)}"/>
            <circle class="knobdot" r="3.1" fill="#ffffff" stroke="rgba(0,0,0,0.25)" stroke-width="0.6"/>
          </svg>
          ${c.name ? `<div class="name"></div>` : ""}
          <div class="centre"><div class="label"></div><div class="big"></div><div class="sub"></div><div class="nx"></div></div>
          ${Object.entries(c.buttons).map(([k, b]) => {
            const [x, y] = POS[k];
            const corner = k.startsWith("top");
            const hideIcon = !corner && !c.show_button_icons;
            if (b.status) {
              return `<div class="btn status" data-key="${k}" style="left:${x}%;top:${y}%">${b.status.map((_, i) => `<div class="st" data-i="${i}"><ha-icon></ha-icon><span></span></div>`).join("")}</div>`;
            }
            return `<div class="btn ${corner ? "corner" : ""} ${hideIcon ? "noicon" : ""}" data-key="${k}" style="left:${x}%;top:${y}%">
                      <ha-icon></ha-icon>${corner ? `<div class="cd"></div>` : ""}</div>`;
          }).join("")}
          <div class="menu"></div>
        </div>
      </ha-card>`;

    /* config values */
    if (c.image) root.querySelector(".photo").setAttribute("src", c.image);
    if (c.name) root.querySelector(".name").textContent = c.name;
    for (const el of root.querySelectorAll(".btn")) {
      const b = c.buttons[el.dataset.key];
      if (!b.status) {
        el.querySelector("ha-icon").setAttribute("icon", b.icon || "mdi:circle-outline");
      } else if (b.mask) {
        el.style.background = b.mask;
        el.style.boxShadow = `0 0 2cqw 1.6cqw ${b.mask}`;
      }
    }

    this._els = {
      value: root.querySelector(".value"),
      knob: root.querySelector(".knobdot"),
      hit: root.querySelector(".hit"),
      label: root.querySelector(".label"),
      big: root.querySelector(".big"),
      sub: root.querySelector(".sub"),
      centre: root.querySelector(".centre"),
      ring: root.querySelector(".ring"),
      btns: [...root.querySelectorAll(".btn")],
      menu: root.querySelector(".menu"),
      nx: root.querySelector(".nx"),
    };
    this._els.menu.addEventListener("click", (ev) => { if (ev.target === this._els.menu) this._closeMenu(); });
    this._wireDrag();
    this._wireButtons();
    const tap = this._centreTap();
    if (tap !== "none") {
      this._els.centre.style.cursor = "pointer";
      this._els.centre.addEventListener("click", () => {
        if (this._centreTap() === "schedule") this._openSchedule();
        else this._fire("hass-more-info", { entityId: c.entity });
      });
    }
    this._built = true;
  }

  /* ---------- interaction ---------- */
  _wireDrag() {
    const { hit, knob, ring } = this._els;
    const toTemp = (ev) => {
      const box = ring.getBoundingClientRect();
      const x = ((ev.clientX - box.left) / box.width) * 100 - CX;
      const y = ((ev.clientY - box.top) / box.height) * 100 - CY;
      let a = (Math.atan2(x, -y) * 180) / Math.PI; // -180..180, 0 = top
      a = Math.max(START, Math.min(START + SWEEP, a));
      const { min, max, step } = this._range;
      const raw = min + ((a - START) / SWEEP) * (max - min);
      return Math.min(max, Math.max(min, Math.round(raw / step) * step));
    };
    const down = (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      this._dragging = true;
      ev.target.setPointerCapture?.(ev.pointerId);
      this._preview = toTemp(ev);
      this._update();
    };
    const move = (ev) => {
      if (!this._dragging) return;
      ev.preventDefault();
      this._preview = toTemp(ev);
      this._update();
    };
    const up = () => {
      if (!this._dragging) return;
      this._dragging = false;
      const t = this._preview;
      this._preview = undefined;
      const cur = Number(this._stateObj?.attributes?.temperature);
      if (this._config.dial_mode === "confirm") {
        this._staged = t;
        clearTimeout(this._stagedTimer);
        this._stagedTimer = setTimeout(() => { this._staged = undefined; this._update(); }, (this._config.confirm_timeout ?? 20) * 1000);
        this._update();
        return;
      }
      if (t !== undefined && t !== cur) {
        this._pending = t;
        this._hass.callService("climate", "set_temperature", { entity_id: this._config.entity, temperature: t });
        clearTimeout(this._pendingTimer);
        this._pendingTimer = setTimeout(() => { this._pending = undefined; this._update(); }, 8000);
      }
      this._update();
    };
    for (const el of [hit, knob]) {
      el.addEventListener("pointerdown", down);
      el.addEventListener("pointermove", move);
      el.addEventListener("pointerup", up);
      el.addEventListener("pointercancel", up);
      el.addEventListener("touchstart", (e) => e.preventDefault(), { passive: false });
    }
  }

  _wireButtons() {
    for (const el of this._els.btns) {
      const b = this._config.buttons[el.dataset.key];
      let timer, held = false;
      const actionCfg = {
        entity: b.entity || this._config.entity,
        tap_action: b.tap_action || { action: "none" },
        hold_action: b.hold_action || { action: "none" },
        double_tap_action: { action: "none" },
      };
      el.addEventListener("pointerdown", () => {
        held = false;
        clearTimeout(timer);
        timer = setTimeout(() => {
          held = true;
          if (b.hold_action) this._fire("hass-action", { config: actionCfg, action: "hold" });
        }, 500);
      });
      const cancel = () => clearTimeout(timer);
      el.addEventListener("pointerleave", cancel);
      el.addEventListener("pointercancel", cancel);
      el.addEventListener("pointerup", () => {
        clearTimeout(timer);
        if (held) return;
        const key = el.dataset.key;
        if (this._staged !== undefined && (b.cancel_staged ?? key === "left")) {
          this._clearStaged();
          return;
        }
        if (this._staged !== undefined && key === "right" && (b.tap_action?.action ?? "none") === "none") {
          this._hass.callService("climate", "set_temperature", { entity_id: this._config.entity, temperature: this._staged });
          this._pending = this._staged;
          clearTimeout(this._pendingTimer);
          this._pendingTimer = setTimeout(() => { this._pending = undefined; this._update(); }, 8000);
          this._clearStaged();
          return;
        }
        const tap = this._resolve(b.tap_action);
        if (tap?.action === "menu") this._openMenu(tap, actionCfg.entity);
        else this._fire("hass-action", { config: { ...actionCfg, tap_action: tap }, action: "tap" });
        if (b.clears_staged ?? key === "right") this._clearStaged(false);
      });
    }
  }

  /* Replace "$target" anywhere in an action with the staged (or current) target temperature. */
  _resolve(action) {
    if (!action) return action;
    const target = this._staged ?? Number(this._stateObj?.attributes?.temperature);
    const step = this._range.step;
    const walk = (v) => {
      if (v === "$target") return target;
      if (typeof v === "string") return v.replaceAll("$target", fmt(target, step));
      if (Array.isArray(v)) return v.map(walk);
      if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)]));
      return v;
    };
    return walk(action);
  }

  _schedules() {
    return (this._config.schedule || []).map((x) => (typeof x === "string" ? { entity: x } : x)).filter((x) => x?.entity);
  }

  _centreTap() {
    const v = this._config.centre_tap;
    if (v === false || v === "none") return "none";
    if (v === "schedule" || (v === undefined && this._schedules().length)) return "schedule";
    return "more-info";
  }

  /* Read a "Now" / "Next" / "Later" attribute like "18 \u00b0C : 17:00 - 21:15" or "ON : 06:30 - 08:30". */
  _slot(entity, key) {
    const raw = this._hass?.states[entity]?.attributes?.[key];
    if (raw == null || raw === "") return null;
    const m = String(raw).match(/^(.*?)\s*:\s*(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})/);
    if (!m) return { value: String(raw), from: "", to: "" };
    let v = m[1].trim().replace(/\s*\u00b0\s*C$/i, "\u00b0").replace(/^\d+(\.\d+)?$/, "$&\u00b0");
    if (/^on$/i.test(v)) v = "On";
    if (/^off$/i.test(v)) v = "Off";
    return { value: v, from: m[2], to: m[3] };
  }

  _openSchedule() {
    const m = this._els.menu;
    m.innerHTML = "";
    const t = document.createElement("div");
    t.className = "mt";
    t.textContent = this._config.schedule_title || "Schedule";
    m.appendChild(t);
    const box = document.createElement("div");
    box.className = "sch";
    for (const sc of this._schedules()) {
      const so = this._hass.states[sc.entity];
      const h = document.createElement("div");
      h.className = "sh";
      h.textContent = sc.name || (so?.attributes?.friendly_name || sc.entity).replace(/\s*mode$/i, "");
      box.appendChild(h);
      for (const [key, lab] of [["Now", "Now"], ["Next", "Next"], ["Later", "Later"]]) {
        const sl = this._slot(sc.entity, key);
        if (!sl) continue;
        const r = document.createElement("div");
        r.className = "sr" + (key === "Now" ? " now" : "");
        r.innerHTML = `<span class="k"></span><span class="v"></span><span class="t"></span>`;
        r.children[0].textContent = lab;
        r.children[1].textContent = sl.value;
        r.children[2].textContent = sl.from ? `${sl.from} \u2013 ${sl.to}` : "";
        box.appendChild(r);
      }
    }
    m.appendChild(box);
    const c = document.createElement("div");
    c.className = "opt close";
    c.textContent = "Close";
    c.addEventListener("click", (ev) => { ev.stopPropagation(); this._closeMenu(); });
    m.appendChild(c);
    m.classList.add("open");
  }

  _clearStaged(update = true) {
    clearTimeout(this._stagedTimer);
    this._staged = undefined;
    if (update) this._update();
  }

  _openMenu(menu, entity) {
    const m = this._els.menu;
    m.innerHTML = "";
    if (menu.title) {
      const t = document.createElement("div");
      t.className = "mt";
      t.textContent = menu.title;
      m.appendChild(t);
    }
    if (menu.text) {
      const t = document.createElement("div");
      t.className = "mx";
      t.textContent = menu.text;
      m.appendChild(t);
    }
    for (const o of menu.options || []) {
      const d = document.createElement("div");
      d.className = "opt" + (o.style === "danger" ? " danger" : o.style === "primary" ? " primary" : "");
      d.textContent = o.label;
      d.addEventListener("click", (ev) => {
        ev.stopPropagation();
        this._closeMenu();
        const acts = o.actions || (o.action ? [o.action] : []);
        acts.forEach((a, i) => setTimeout(() => this._fire("hass-action", { config: { entity, tap_action: a }, action: "tap" }), i * 250));
        if (o.clears_staged !== false) this._clearStaged();
      });
      m.appendChild(d);
    }
    const c = document.createElement("div");
    c.className = "opt close";
    c.textContent = menu.close_label || "Close";
    c.addEventListener("click", (ev) => { ev.stopPropagation(); this._closeMenu(); });
    m.appendChild(c);
    m.classList.add("open");
  }

  _closeMenu() { this._els?.menu?.classList.remove("open"); }

  connectedCallback() {
    clearInterval(this._tick);
    this._tick = setInterval(() => this._update(), 20000);
  }
  disconnectedCallback() { clearInterval(this._tick); }

  _renderStatus(el, items) {
    items.forEach((it, i) => {
      const row = el.querySelector(`.st[data-i="${i}"]`);
      const icon = row.querySelector("ha-icon"), txt = row.querySelector("span");
      const so = this._hass.states[it.entity];
      const st = so?.state;
      let ic = it.icon, col = it.color || "rgba(255,255,255,0.75)", label = "";
      if (it.type === "battery") {
        const n = Number(st);
        if (isNaN(n)) { ic = "mdi:battery-unknown"; col = "rgba(255,255,255,0.5)"; label = "\u2013"; }
        else {
          const r = Math.round(n / 10) * 10;
          ic = it.icon || (r >= 100 ? "mdi:battery" : r <= 0 ? "mdi:battery-outline" : `mdi:battery-${r}`);
          col = n <= (it.low ?? 20) ? (it.low_color || "#e53935") : col;
          label = `${Math.round(n)}%`;
        }
      } else {
        const ok = (it.ok_values || ["on", "Online", "online", "connected", "home"]).includes(st);
        ic = ok ? (it.icon || "mdi:wifi") : (it.bad_icon || "mdi:wifi-off");
        col = ok ? (it.ok_color || "#4caf50") : (it.bad_color || "#e53935");
        label = it.show_state ? (st ?? "") : "";
      }
      icon.setAttribute("icon", ic);
      icon.style.color = css(col);
      txt.textContent = label;
      txt.style.color = css(col);
      txt.style.display = label ? "" : "none";
    });
  }

  _ruleMatch(rule) {
    const so = this._hass.states[rule.entity];
    if (!so) return false;
    const v = rule.attribute ? so.attributes?.[rule.attribute] : so.state;
    const vals = rule.values ?? (rule.value !== undefined ? [rule.value] : ["on"]);
    return vals.map(String).includes(String(v));
  }

  _countdown(entityId) {
    const st = this._hass.states[entityId]?.state;
    if (!st || st === "unknown" || st === "unavailable") return "";
    const end = new Date(st).getTime();
    if (isNaN(end)) return "";
    const mins = Math.ceil((end - Date.now()) / 60000);
    if (mins <= 0) return "";
    if (mins < 60) return `${mins}m`;
    const h = Math.floor(mins / 60), mm = mins % 60;
    return mm ? `${h}h ${mm}m` : `${h}h`;
  }

  /* ---------- state -> view ---------- */
  _render() {
    if (!this._built) this._build();
    this._update();
  }

  _update() {
    const s = this._stateObj;
    const e = this._els;
    if (!e) return;
    const c = this._config;
    if (!s) {
      e.label.textContent = "";
      e.big.textContent = "?";
      e.sub.textContent = c.entity;
      return;
    }
    const a = s.attributes;
    const { min, step } = this._range;
    const off = s.state === "off";
    const action = a.hvac_action;
    const target = this._preview ?? this._staged ?? this._pending ?? Number(a.temperature);
    if (this._pending !== undefined && Number(a.temperature) === this._pending) this._pending = undefined;

    const accent = off ? "#7a7a7a" : action === "heating" || action === "heat" ? c.accent_color : c.idle_color || "#c9903a";
    const ang = this._angleFor(isNaN(target) ? min : target);
    e.value.setAttribute("d", this._arc(START, Math.max(START + 0.01, ang)));
    e.value.setAttribute("stroke", css(accent));
    e.value.style.opacity = off ? "0.35" : "1";
    const [kx, ky] = this._pt(ang);
    e.knob.setAttribute("cx", kx);
    e.knob.setAttribute("cy", ky);
    e.knob.style.display = off ? "none" : "";

    const sup = "\u00b0";
    if (this._preview !== undefined || this._staged !== undefined) {
      e.label.textContent = "Set to";
      e.label.style.color = css(accent);
      e.big.innerHTML = `${fmt(target, step)}<sup>${sup}</sup>`;
      e.sub.textContent = this._staged !== undefined && this._preview === undefined
        ? (c.confirm_hint ?? "Tap \u2713 to set")
        : `Now ${fmt(a.current_temperature, 0.1)}\u00b0`;
    } else {
      const labels = { heating: "Heating", cooling: "Cooling", idle: "Idle", off: "Off", preheating: "Preheat" };
      e.label.textContent = off ? "Off" : labels[action] || (action || s.state);
      e.label.style.color = off ? "#7a7a7a" : action === "heating" || action === "heat" ? css(c.heating_label_color || "#d9480f") : "#3a3a3a";
      e.big.innerHTML = `${fmt(a.current_temperature, 0.1)}<sup>${sup}</sup>`;
      e.sub.textContent = off ? "" : `Set ${fmt(target, step)}\u00b0`;
    }
    const sch = this._schedules()[0];
    const nx = this._preview === undefined && this._staged === undefined && c.show_next !== false && sch ? this._slot(sch.entity, "Next") : null;
    e.nx.textContent = nx ? `Next ${nx.value} at ${nx.from}` : "";

    for (const el of e.btns) {
      const b = c.buttons[el.dataset.key];
      if (b.status) { this._renderStatus(el, b.status); continue; }
      const icon = el.querySelector("ha-icon");
      let color = b.color || "rgba(255,255,255,0.75)";
      const cd = el.querySelector(".cd");
      const ruleHit = b.color_rules?.find((r) => this._ruleMatch(r));
      if (b.boost_entity && this._hass.states[b.boost_entity]?.state === "on") {
        color = b.boost_color || "#e53935";
      } else if (ruleHit) {
        color = ruleHit.color;
      } else if (b.entity && !b.color_rules) {
        const so = this._hass.states[b.entity];
        const st = b.attribute ? so?.attributes?.[b.attribute] : so?.state;
        const vals = b.active_values?.length ? b.active_values : ["on", "heat", "heating", "active", "open"];
        if (vals.includes(st)) color = b.active_color || "#f5a623";
      }
      icon.style.color = css(color);
      if (cd) {
        cd.textContent = (b.countdown_entity ? this._countdown(b.countdown_entity) : "") || b.label || "";
        cd.style.color = css(color);
      }
    }
  }
}

if (!customElements.get("square-thermostat-card")) {
  customElements.define("square-thermostat-card", SquareThermostatCard);
  window.customCards = window.customCards || [];
  window.customCards.push({
    type: "square-thermostat-card",
    name: "Square Thermostat Card",
    description: "A square smart-thermostat face with a draggable target ring and configurable buttons.",
    preview: true,
  });
  console.info(`%c SQUARE-THERMOSTAT-CARD %c ${VERSION} `, "background:#f5a623;color:#000;font-weight:700", "background:#333;color:#fff");
}
