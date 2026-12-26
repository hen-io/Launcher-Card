(() => { "use strict";
const CARD_VERSION = "0.4.2";

const PRESETS = {
  blue: ["#4facfe", "#1d5fe0"],
  purple: ["#b57bff", "#6a2fd6"],
  pink: ["#ff8ac0", "#e0286f"],
  red: ["#ff7a7a", "#d62828"],
  orange: ["#ffb347", "#f0620a"],
  yellow: ["#ffe259", "#f2a900"],
  green: ["#6fe08c", "#119a4a"],
  teal: ["#5eead4", "#0d8f8f"],
  graphite: ["#7b8794", "#2b3139"],
  light: ["#ffffff", "#d5dbe3"],
};
const PRESET_NAMES = Object.keys(PRESETS);

const BADGE_STYLES = {
  gradient: "Gradient",
  flat: "Flat",
  glossy: "Glossy",
  depth: "Depth",
  pillow: "Pillow",
  sphere: "Sphere",
  dome: "Dome",
  emboss: "Emboss",
  gummy: "Gummy",
  plastic: "Plastic",
  key: "Key",
  stack: "Stack",
  inset: "Inset",
  glass: "Glass",
  liquid: "Liquid glass",
  liquid_tint: "Liquid tint",
  tinted: "Tinted",
  light: "Light",
  dark: "Dark",
  minimal: "Minimal",
};

const LEGACY_STYLES = {
  aurora: "gradient", clay: "pillow", inflated: "pillow", bevel: "key", orb: "sphere", chrome: "depth",
  soft: "inset", neon: "dark", bubble: "glass", liquid_dark: "liquid_tint",
};
const styleName = (n, fallback = "gradient") => (BADGE_STYLES[n] ? n : LEGACY_STYLES[n] || fallback);

const ICON_SHADOW_PRESETS = {
  none: null,
  soft: { y: 1, blur: 2, opacity: 0.3 },
  medium: { y: 2, blur: 3, opacity: 0.45 },
  strong: { y: 3, blur: 5, opacity: 0.6 },
};

function iconShadowFilters(c) {
  const preset = ICON_SHADOW_PRESETS[c.icon_shadow] === undefined ? ICON_SHADOW_PRESETS.soft : ICON_SHADOW_PRESETS[c.icon_shadow];
  if (!preset) return ["none", "none"];
  const x = num(c.icon_shadow_x, 0);
  const y = num(c.icon_shadow_y, preset.y);
  const blur = Math.max(0, num(c.icon_shadow_blur, preset.blur));
  const op = clamp(num(c.icon_shadow_opacity, preset.opacity * 100) / 100);
  const custom = css(c.icon_shadow_color);
  const shadow = (rgb, extra) => `drop-shadow(${x}px ${y}px ${blur}px ${custom || `rgba(${rgb},${clamp(op + extra).toFixed(2)})`})`;
  const flat = shadow("0,0,0", 0);
  const lip = c.icon_shadow_highlight === false ? "" : `drop-shadow(0 -${y >= 3 ? 1 : 0.5}px 0 rgba(var(--hi),${clamp(0.3 + op * 0.4).toFixed(2)})) `;
  return [flat, lip + shadow("var(--dp)", 0.15)];
}

const DEFAULTS = {
  columns: "auto",
  badge_size: 60,
  gap: 18,
  align: "spread",
  side_padding: 0,
  border_radius: "theme",
  badge_style: "gradient",
  gradient_angle: 145,
  icon_shadow: "soft",
  icon_shadow_highlight: true,
  shine_strength: 25,
  shine: true,
  shadow: true,
  show_names: true,
  name_size: 12,
  name_overflow: "scroll",
  search: false,
  search_type_anywhere: true,
  search_clear_after: false,
  search_ha: false,
  search_apps_title: "Apps",
  search_sort: "match",
  search_min_chars: 2,
  search_limit: 5,
  search_show_state: true,
  search_show_entity_id: false,
  search_quick_controls: true,
  search_entity_tap: "more-info",
  search_hidden_entities: true,
  search_diagnostic_entities: true,
  active_indicator: true,
  dim_unavailable: true,
  hover_animation: "lift",
  press_animation: "shrink",
  name_shadow: false,
  name_shadow_blur: 3,
  name_gap: 7,
  marquee_speed: 30,
  gradient_type: "linear",
  badge_border: 0,
  card_padding: 16,
  sort: "none",
  pages: false,
  rows_per_page: "auto",
  page_gap: 32,
  appear_animation: "rise",
  appear_order: "sequence",
  appear_trigger: "load",
  appear_duration: 450,
  appear_stagger: 35,
  haptic: true,
  card_background: true,
  entity_states: true,
  notifications: true,
  logo_colors: true,
  gestures: true,
  lite_mode: false,
};

const APPEAR_ANIMATIONS = {
  none: "None",
  fade: "Fade",
  rise: "Rise",
  drop: "Drop in",
  slide: "Slide in",
  pop: "Pop",
  zoom: "Zoom out",
  bounce: "Bounce",
  flip: "Flip (3D)",
  swirl: "Swirl",
  blur: "Blur in",
};
const APPEAR_ORDERS = { sequence: "One by one", reverse: "Reverse", rows: "Row by row", diagonal: "Diagonal wave", center: "From center", random: "Random" };

const APPEAR_FROM = {
  fade: "opacity:0;",
  rise: "opacity:0; transform:translateY(18px);",
  drop: "opacity:0; transform:translateY(-18px);",
  slide: "opacity:0; transform:translateX(-24px);",
  pop: "opacity:0; transform:scale(.3);",
  zoom: "opacity:0; transform:scale(1.5);",
  flip: "opacity:0; transform:perspective(500px) rotateX(-80deg);",
  swirl: "opacity:0; transform:rotate(-120deg) scale(.2);",
  blur: "opacity:0; filter:blur(10px); transform:scale(1.08);",
};

const INACTIVE_STATES = ["off", "unavailable", "unknown", "idle", "closed", "not_home", "standby", "none", "0", ""];

const isUrl = (s) => typeof s === "string" && /^(https?:)?\/\//.test(s);
const hasScheme = (s) => /^[a-z][a-z0-9+.-]*:/i.test(s) || String(s).startsWith("//");
const safeUrl = (u) => {
  const s = String(u || "").trim();
  if (!s) return null;
  if (hasScheme(s) && !/^(https?:|mailto:|tel:|homeassistant:|\/\/)/i.test(s)) return null;
  return s;
};
const safePath = (p) => {
  const s = String(p || "").trim();
  if (!s) return null;
  if (hasScheme(s)) {
    try {
      const u = new URL(s, window.location.href);
      return u.origin === window.location.origin ? u.pathname + u.search + u.hash : null;
    } catch (e) {
      return null;
    }
  }
  return /^[/#?]/.test(s) ? s : "/" + s;
};
const isImage = (s) =>
  typeof s === "string" &&
  (isUrl(s) || s.startsWith("/") || s.startsWith("data:") || /\.(png|jpe?g|svg|webp|gif|ico)(\?.*)?$/i.test(s));
const imageOf = (app) => app.image || (isImage(app.icon) ? app.icon : null);

const colorCache = new Map();

function extractColors(src) {
  if (colorCache.has(src)) return colorCache.get(src);
  const p = new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const s = 32;
        const c = document.createElement("canvas");
        c.width = c.height = s;
        const ctx = c.getContext("2d", { willReadFrequently: true });
        ctx.drawImage(img, 0, 0, s, s);
        const d = ctx.getImageData(0, 0, s, s).data;
        const buckets = new Map();
        for (let i = 0; i < d.length; i += 4) {
          const [r, g, b, a] = [d[i], d[i + 1], d[i + 2], d[i + 3]];
          if (a < 128) continue;
          const max = Math.max(r, g, b), min = Math.min(r, g, b);
          if (max - min < 30 && (max > 225 || max < 40)) continue;
          const key = ((r >> 5) << 6) | ((g >> 5) << 3) | (b >> 5);
          const e = buckets.get(key) || { n: 0, r: 0, g: 0, b: 0, sat: max - min };
          e.n++; e.r += r; e.g += g; e.b += b;
          buckets.set(key, e);
        }
        const list = [...buckets.values()].sort((x, y) => y.n * (1 + y.sat / 255) - x.n * (1 + x.sat / 255));
        if (!list.length) return resolve(null);
        const rgb = (e) => [Math.round(e.r / e.n), Math.round(e.g / e.n), Math.round(e.b / e.n)];
        const a = rgb(list[0]);
        let b = list.length > 1 ? rgb(list[1]) : null;
        const shade = (c, f) => c.map((v) => Math.max(0, Math.min(255, Math.round(v * f))));
        const hex = (c) => "#" + c.map((v) => v.toString(16).padStart(2, "0")).join("");
        const dist = b ? Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) : 0;
        if (!b || dist < 60) resolve([hex(shade(a, 1.15)), hex(shade(a, 0.65))]);
        else resolve([hex(a), hex(b)]);
      } catch (e) {
        resolve(null);
      }
    };
    img.onerror = () => {
      colorCache.delete(src);
      resolve(null);
    };
    img.src = src;
  });
  if (colorCache.size > 200) colorCache.delete(colorCache.keys().next().value);
  colorCache.set(src, p);
  return p;
}

const safe = (v) => String(v).replace(/\/\*|\*\//g, "").replace(/[;{}<>\\]/g, "");
const css = (v) => (Array.isArray(v) ? `rgb(${v.slice(0, 3).map(Number).join(",")})` : v ? safe(v) : v);

function appColors(app) {
  const preset = PRESETS[app.badge_color] || PRESETS[app.color];
  if (preset) return app.color2 ? [preset[0], css(app.color2)] : preset;
  const c1 = css(app.color || app.badge_color);
  if (c1) return [c1, css(app.color2) || c1];
  return null;
}

function hexToRgb(h) {
  let s = String(h || "").trim().replace(/^#/, "");
  if (s.length === 3) s = s.split("").map((x) => x + x).join("");
  if (!/^[0-9a-f]{6}$/i.test(s)) {
    const m = String(h || "").match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
    return m ? [+m[1], +m[2], +m[3]] : null;
  }
  return [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16));
}
function parseRgba(v) {
  const t = String(v || "").trim();
  const h = t.replace(/^#/, "");
  if (t[0] === "#" && /^[0-9a-f]{8}$/i.test(h)) return [0, 2, 4, 6].map((i, k) => parseInt(h.slice(i, i + 2), 16) / (k === 3 ? 255 : 1));
  const m = t.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+%?)\s*)?\)$/i);
  if (m) {
    const a = m[4] === undefined ? 1 : m[4].endsWith("%") ? parseFloat(m[4]) / 100 : parseFloat(m[4]);
    return [+m[1], +m[2], +m[3], clampAlpha(a)];
  }
  const rgb = hexToRgb(t);
  return rgb ? [...rgb, 1] : null;
}
const clampAlpha = (a) => (isNaN(a) ? 1 : Math.min(1, Math.max(0, a)));
const rgbToHex = (rgb) => "#" + rgb.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("");
function rgbToHsv([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), d = mx - Math.min(r, g, b);
  let h = 0;
  if (d) {
    if (mx === r) h = ((g - b) / d) % 6;
    else if (mx === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return [h, mx ? d / mx : 0, mx];
}
function hsvToRgb(h, s, v) {
  const f = (n) => {
    const k = (n + h / 60) % 6;
    return (v - v * s * Math.max(0, Math.min(k, 4 - k, 1))) * 255;
  };
  return [f(5), f(3), f(1)];
}

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
function rgbToHsl([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (!d) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h *= 60;
  return [h < 0 ? h + 360 : h, s, l];
}
function hslToRgb(h, s, l) {
  h = ((h % 360) + 360) % 360;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => {
    const k = (n + h / 30) % 12;
    return (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255;
  };
  return [f(0), f(8), f(4)];
}
let colorCtx;
function parseColor(v) {
  if (!v) return null;
  const direct = hexToRgb(v);
  if (direct) return direct;
  if (/^(var|color-mix|currentcolor|inherit)/i.test(String(v).trim())) return null;
  try {
    colorCtx = colorCtx || document.createElement("canvas").getContext("2d");
    colorCtx.fillStyle = "#010203";
    colorCtx.fillStyle = String(v);
    const out = colorCtx.fillStyle;
    if (out === "#010203") return null;
    return hexToRgb(out);
  } catch (e) {
    return null;
  }
}
const trip = (rgb) => rgb.map((x) => Math.round(clamp(x, 0, 255))).join(",");
const PALETTES = new Map();
function palette(a, b) {
  const key = `${a}|${b || ""}`;
  if (PALETTES.has(key)) return PALETTES.get(key);
  const ra = parseColor(a);
  let p;
  if (!ra) {
    p = { c1: a, c2: b || a, main: a, t1: "128,128,128", t2: "100,100,100", tint: "#eeeeee", tint2: "#dddddd",
          hi: "255,255,255", mid: "128,128,128", lo: "45,45,50", dp: "0,0,0" };
  } else {
    const rb = b && b !== a ? parseColor(b) : null;
    let top, bot;
    if (rb) {
      top = ra;
      bot = rb;
    } else {
      const [h, s, l] = rgbToHsl(ra);
      top = hslToRgb(h - 6, clamp(s * 1.02), clamp(l + (1 - l) * 0.24, 0, Math.max(l, 0.95)));
      bot = hslToRgb(h + 8, clamp(s * 1.05), clamp(l * 0.74, 0.05, 1));
    }
    const [ht, st] = rgbToHsl(top);
    const [hb, sb, lb] = rgbToHsl(bot);
    const mid = top.map((x, i) => (x + bot[i]) / 2);
    const main = rb ? mid : ra;
    const [hm, sm] = rgbToHsl(main);
    p = {
      c1: rgbToHex(top),
      c2: rgbToHex(bot),
      main: rgbToHex(main),
      t1: trip(top),
      t2: trip(bot),
      tint: rgbToHex(hslToRgb(hm, clamp(sm * 0.75), 0.9)),
      tint2: rgbToHex(hslToRgb(hm + 6, clamp(sm * 0.8), 0.82)),
      hi: trip(hslToRgb(ht, clamp(st * 0.55), 0.94)),
      mid: trip(mid),
      lo: trip(hslToRgb(hb + 4, clamp(sb), clamp(lb * 0.62, 0.06, 0.5))),
      dp: trip(hslToRgb(hb + 6, clamp(sb * 0.8), 0.12)),
    };
  }
  if (PALETTES.size > 300) PALETTES.clear();
  PALETTES.set(key, p);
  return p;
}
function applyPalette(el, colors) {
  const p = palette(colors[0], colors[1]);
  const st = el.style;
  st.setProperty("--c1", p.c1);
  st.setProperty("--c2", p.c2);
  st.setProperty("--main", p.main);
  st.setProperty("--t1", p.t1);
  st.setProperty("--t2", p.t2);
  st.setProperty("--tint", p.tint);
  st.setProperty("--tint2", p.tint2);
  st.setProperty("--hi", p.hi);
  st.setProperty("--mid", p.mid);
  st.setProperty("--lo", p.lo);
  st.setProperty("--dp", p.dp);
}

const SHEETS = new Map();
function adoptStyles(root, text) {
  if (root.adoptedStyleSheets !== undefined && typeof CSSStyleSheet === "function" && CSSStyleSheet.prototype.replaceSync) {
    let sheet = SHEETS.get(text);
    if (!sheet) {
      sheet = new CSSStyleSheet();
      sheet.replaceSync(text);
      if (SHEETS.size > 30) SHEETS.delete(SHEETS.keys().next().value);
      SHEETS.set(text, sheet);
    }
    root.adoptedStyleSheets = [sheet];
    return "";
  }
  return `<style>${text}</style>`;
}

const normalize = (s) => String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const keywordList = (k) =>
  (Array.isArray(k) ? k : String(k === undefined || k === null ? "" : k).split(","))
    .map((x) => String(x).trim())
    .filter(Boolean);
const num = (v, d) => (v === undefined || v === null || v === "" || isNaN(Number(v)) ? d : Number(v));

const SEARCH_CARDS = (window.__launcherCardSearch = window.__launcherCardSearch || new Set());
if (!window.__launcherCardKeys) {
  window.__launcherCardKeys = true;
  window.addEventListener(
    "keydown",
    (e) => {
      if (!SEARCH_CARDS.size || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
      if (e.key.length !== 1 || e.key === " ") return;
      const busy = e.composedPath().some(
        (n) => n.nodeType === 1 && (/^(INPUT|TEXTAREA|SELECT)$/.test(n.tagName) || n.isContentEditable || n.tagName.includes("DIALOG"))
      );
      if (busy) return;
      for (const card of SEARCH_CARDS) if (card._captureKey(e)) return;
    },
    true
  );
}

function stateMatches(state, spec) {
  const items = keywordList(spec).map((x) => x.toLowerCase());
  const s = String(state).toLowerCase();
  const pos = items.filter((x) => !x.startsWith("!"));
  const neg = items.filter((x) => x.startsWith("!")).map((x) => x.slice(1));
  if (!items.length) return !INACTIVE_STATES.includes(s);
  return (!pos.length || pos.includes(s)) && !neg.includes(s);
}


const SEARCH_TYPES = {
  entities: "Entities",
  devices: "Devices",
  areas: "Areas",
  dashboards: "Dashboards & panels",
  views: "Dashboard views",
  settings: "Settings pages",
  addons: "Home Assistant apps (add-ons)",
  commands: "Commands (reload, restart, stop)",
  actions: "Actions (services)",
  assist: "Ask Assist",
};
const SEARCH_ALIASES = { navigate: ["dashboards", "settings", "addons"], services: ["actions"], apps: ["addons"], panels: ["dashboards"] };
const ADMIN_TYPES = ["devices", "areas", "settings", "addons", "commands", "actions"];
const NAV_TYPES = ["dashboards", "views", "settings", "addons"];
const DEFAULT_SECTIONS = [
  { content: ["dashboards", "settings", "addons"] },
  { content: ["commands"] },
  { content: ["entities"] },
  { content: ["devices"] },
  { content: ["areas"] },
  { content: ["assist"] },
];

const QB = "ui.dialogs.quick-bar.";
const TYPE_TITLES = {
  entities: ["ui.components.target-picker.type.entities", "Entities"],
  devices: ["ui.components.target-picker.type.devices", "Devices"],
  areas: ["ui.components.target-picker.type.areas", "Areas"],
  dashboards: [`${QB}navigate_title`, "Navigate"],
  views: ["", "Views"],
  settings: ["panel.config", "Settings"],
  addons: [`${QB}commands.navigation.apps`, "Apps"],
  commands: [`${QB}commands_title`, "Commands"],
  actions: ["", "Actions"],
  assist: ["", "Assist"],
};

const ENTITY_CONTROLS = {
  light: "toggle", switch: "toggle", fan: "toggle", input_boolean: "toggle", automation: "toggle", humidifier: "toggle", group: "toggle",
  scene: "scene.turn_on", script: "script.turn_on", button: "button.press", input_button: "input_button.press",
};
const STATELESS_DOMAINS = ["scene", "button", "input_button", "event"];
const DOMAIN_ICONS = {
  automation: "mdi:robot", binary_sensor: "mdi:radiobox-blank", button: "mdi:gesture-tap-button", camera: "mdi:video", climate: "mdi:thermostat",
  cover: "mdi:window-shutter", fan: "mdi:fan", input_boolean: "mdi:toggle-switch-outline", light: "mdi:lightbulb", lock: "mdi:lock",
  media_player: "mdi:cast", person: "mdi:account", scene: "mdi:palette", script: "mdi:script-text", sensor: "mdi:eye", sun: "mdi:white-balance-sunny",
  switch: "mdi:toggle-switch-variant", update: "mdi:package-up", weather: "mdi:weather-partly-cloudy", zone: "mdi:map-marker-radius",
};

const SETTINGS_PAGES = [
  ["/config/integrations", "mdi:puzzle"],
  ["/config/devices", "mdi:devices"],
  ["/config/entities", "mdi:shape"],
  ["/config/helpers", "mdi:tools"],
  ["/config/automation", "mdi:robot", "automation"],
  ["/config/scene", "mdi:palette", "scene"],
  ["/config/script", "mdi:script-text", "script"],
  ["/config/blueprint", "mdi:palette-swatch", "blueprint"],
  ["/config/areas", "mdi:sofa"],
  ["/config/labels", "mdi:label", "", "Labels"],
  ["/config/zone", "mdi:map-marker-radius", "zone"],
  ["/config/lovelace/dashboards", "mdi:view-dashboard", "lovelace"],
  ["/config/voice-assistants", "mdi:microphone", "", "Voice assistants"],
  ["/config/tags", "mdi:nfc-variant", "tag"],
  ["/config/person", "mdi:account", "person"],
  ["/config/users", "mdi:account-group"],
  ["/config/energy", "mdi:lightning-bolt", "energy"],
  ["/config/apps", "mdi:store"],
  ["/config/connectivity", "mdi:transit-connection-variant"],
  ["/config/matter", "mdi:transit-connection-variant", "matter"],
  ["/config/zha", "mdi:zigbee", "zha"],
  ["/config/zwave_js", "mdi:z-wave", "zwave_js"],
  ["/config/mqtt", "mdi:access-point-network", "mqtt", "MQTT"],
  ["/config/thread", "mdi:access-point-network", "thread"],
  ["/config/bluetooth", "mdi:bluetooth", "bluetooth"],
  ["/config/serial", "mdi:cable-data", "usb"],
  ["/config/modbus", "mdi:cable-data", "modbus", "Modbus", "new"],
  ["/config/lorawan", "mdi:radio-tower", "lorawan", "LoRaWAN", "new"],
  ["/config/infrared", "mdi:remote", "infrared", "Infrared", "domain"],
  ["/config/radio-frequency", "mdi:radio-tower", "radio_frequency", "Radio frequency", "domain"],
  ["/knx", "mdi:lan", "knx"],
  ["/insteon", "mdi:lan", "insteon"],
  ["/config/system", "mdi:cog"],
  ["/config/tools", "mdi:hammer"],
  ["/config/general", "mdi:cog"],
  ["/config/updates", "mdi:update"],
  ["/config/repairs", "mdi:screwdriver"],
  ["/config/logs", "mdi:text-box-outline"],
  ["/config/backup", "mdi:backup-restore", "backup"],
  ["/config/entity-id-format", "mdi:rename-outline", "", "Entity ID format", "new"],
  ["/config/analytics", "mdi:chart-box", "analytics"],
  ["/config/ai", "mdi:star-four-points"],
  ["/config/labs", "mdi:flask"],
  ["/config/network", "mdi:network", "network"],
  ["/config/storage", "mdi:database", "hassio,recorder"],
  ["/config/hardware", "mdi:memory", "hassio,hardware"],
  ["/config/application_credentials", "mdi:key", "application_credentials", "Application credentials"],
  ["/config/dhcp", "mdi:lan", "dhcp", "DHCP discovery"],
  ["/config/ssdp", "mdi:lan", "ssdp", "SSDP discovery"],
  ["/config/zeroconf", "mdi:lan", "zeroconf", "Zeroconf discovery"],
  ["/config/info", "mdi:information-outline"],
];

const typeKey = (type) => `search_${type}`;

const typeList = (v) => [...new Set(keywordList(v).map((t) => t.toLowerCase()).flatMap((t) => SEARCH_ALIASES[t] || [t]))].filter((t) => SEARCH_TYPES[t]);
const listedSections = (config) => (Array.isArray(config.search_sections) ? config.search_sections : DEFAULT_SECTIONS);
const listedTypes = (list) => searchSections(list).flatMap((s) => s.types);

function withSwitchedOn(config) {
  const list = listedSections(config);
  const listed = listedTypes(list);
  const extra = Object.keys(SEARCH_TYPES).filter((t) => config[typeKey(t)] === true && !listed.includes(t)).map((t) => ({ content: [t] }));
  if (!extra.length) return list;
  const at = listedTypes(list.slice(-1)).join() === "assist" ? list.length - 1 : list.length;
  return [...list.slice(0, at), ...extra, ...list.slice(at)];
}

function orderedSections(config) {
  const list = withSwitchedOn(config);
  const order = typeList(config.search_order);
  if (!order.length) return list;
  const rank = (s) => {
    const [parsed] = searchSections([s], config);
    return Math.min(order.length, ...(parsed ? parsed.types : []).map((t) => order.indexOf(t)).filter((i) => i >= 0));
  };
  return list.map((s) => [rank(s), s]).sort((a, b) => a[0] - b[0]).map(([, s]) => s);
}

const typeOrder = (config) => [...new Set([...typeList(config.search_order), ...listedTypes(orderedSections(config)), ...Object.keys(SEARCH_TYPES)])];
const typeIsOn = (config, type) => (typeof config[typeKey(type)] === "boolean" ? config[typeKey(type)] : listedTypes(listedSections(config)).includes(type));

function searchSections(list, config = {}) {
  const order = typeList(config.search_order);
  const rank = (t) => (order.includes(t) ? order.indexOf(t) : order.length);
  return list
    .filter((s) => s && typeof s === "object")
    .map((s) => ({
      title: s.title,
      types: typeList(s.content).filter((t) => config[typeKey(t)] !== false).sort((a, b) => rank(a) - rank(b)),
      limit: num(s.limit, 0),
      include: globs(s.domains),
      exclude: globs(s.exclude_domains),
    }))
    .filter((s) => s.types.length);
}

function globs(spec) {
  const list = keywordList(spec).map((x) => x.toLowerCase().replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*+/g, ".*"));
  return list.length ? new RegExp(`^(?:${list.join("|")})$`) : null;
}

const pageIds = (id, item) => [id, id.replace(/^\//, ""), item.primary];
const FILTERS = {
  entities: { ids: (id, item) => [id, item.domain], what: "domains or entity IDs", only: "light, sensor.*_temperature", never: "update, sensor.*_linkquality" },
  devices: { ids: (id, item) => [id, item.primary, item.brand], what: "names or integrations", only: "hue, Kitchen *", never: "mobile_app, *bridge*" },
  areas: { ids: (id, item) => [id, item.primary], what: "names or area IDs", only: "Kitchen, Bed*", never: "Attic" },
  dashboards: { ids: pageIds, what: "names or paths", only: "energy, dashboard-*", never: "logbook, history" },
  views: { ids: pageIds, what: "names or paths", only: "dashboard-lights/*", never: "*/test" },
  settings: { ids: pageIds, what: "names or paths", only: "Automations*, /config/logs", never: "/config/system" },
  addons: { ids: (id, item) => [id, item.primary], what: "names or slugs", only: "core_*, Zigbee2MQTT", never: "store" },
  commands: { ids: (id, item) => [item.service, domainOf(item.service)], what: "domains or actions", only: "*.reload", never: "homeassistant.stop, homeassistant.restart" },
  actions: { ids: (id) => [id, domainOf(id)], what: "domains or actions", only: "light, script, media_player.play_*", never: "homeassistant, *.reload" },
};
const filterKey = (type, way) => `search_${type}_${way}`;
const filterSpec = (config, type, way) => [...keywordList(config[filterKey(type, way)]), ...(type === "entities" && way === "exclude" ? keywordList(config.search_exclude) : [])];

function passesFilter(item, include, exclude) {
  if (!include && !exclude) return true;
  const ids = FILTERS[item.type].ids(item.key.slice(item.type.length + 1), item).filter(Boolean).map((x) => String(x).toLowerCase());
  return (!include || ids.some((x) => include.test(x))) && !(exclude && ids.some((x) => exclude.test(x)));
}


const HA_TTL = 5 * 60 * 1000;
const haData = { entries: null, addons: null, views: null, localize: null };
const haFetched = {};
const haPending = {};

const isAdmin = (hass) => !!(hass.user && hass.user.is_admin);
const hasComponent = (hass, name) => !!(hass.config && hass.config.components && hass.config.components.includes(name));
const localizer = (hass) => (haData.localize && haData.localize.lang === hass.language ? haData.localize.fn : hass.localize) || (() => "");
const domainOf = (entityId) => entityId.slice(0, entityId.indexOf("."));
const domainName = (loc, domain) => loc(`component.${domain}.title`) || domain;

function loadHaData(hass, types) {
  const jobs = [];
  const need = (kind, load) => {
    if (haPending[kind]) return jobs.push(haPending[kind]);
    if (haFetched[kind] && Date.now() - haFetched[kind] < HA_TTL) return 0;
    haPending[kind] = Promise.resolve()
      .then(load)
      .catch(() => {})
      .then(() => {
        haFetched[kind] = Date.now();
        delete haPending[kind];
      });
    return jobs.push(haPending[kind]);
  };
  const has = (...t) => t.some((x) => types.includes(x));
  const translations = (category) =>
    need(`${category}|${hass.language}`, async () => {
      const fn = await hass.loadBackendTranslation(category);
      if (typeof fn === "function") haData.localize = { lang: hass.language, fn };
    });
  if (hass.loadBackendTranslation) {
    if (has("entities", "devices", "commands", "actions")) translations("title");
    if (has("actions") && isAdmin(hass)) translations("services");
  }
  if (!hass.callWS) return jobs.length ? Promise.all(jobs) : null;
  if (has("devices", "settings") && isAdmin(hass)) {
    need("entries", async () => {
      const list = await hass.callWS({ type: "config_entries/get" });
      haData.entries = new Map(list.map((e) => [e.entry_id, e.domain]));
    });
  }
  if (has("addons") && isAdmin(hass) && hasComponent(hass, "hassio")) {
    need("addons", async () => {
      const res = await hass.callWS({ type: "supervisor/api", endpoint: "/addons", method: "get" });
      haData.addons = (res && res.addons) || [];
    });
  }
  if (has("views")) {
    need("views", async () => {
      const boards = Object.values(hass.panels || {}).filter((p) => p.component_name === "lovelace");
      const configs = await Promise.all(
        boards.map((p) => hass.callWS({ type: "lovelace/config", url_path: p.url_path === "lovelace" ? null : p.url_path, force: false }).catch(() => null))
      );
      haData.views = configs.flatMap((c, i) => (((c && c.views) || []).map((view, k) => ({ panel: boards[i], view, k }))));
    });
  }
  return jobs.length ? Promise.all(jobs) : null;
}


const searchWords = (s) => normalize(s).replace(/[\s._\-:/]+/g, " ").trim();
const entry = (type, id, primary, secondary, extra, props) => ({
  type,
  key: `${type}:${id}`,
  primary,
  secondary: secondary || "",
  p: ` ${searchWords(primary)}`,
  x: ` ${searchWords([secondary, ...extra].filter(Boolean).join(" "))}`,
  ...props,
});

const deviceName = (d) => (d && (d.name_by_user || d.name) ? String(d.name_by_user || d.name).trim() : "");
const panelTitle = (loc, p) => loc(p.title ? `panel.${p.title}` : `panel.${p.url_path}`) || p.title || p.url_path;

const SEARCH_INDEX = {
  entities: {
    deps: (hass, loc) => [hass.entities, hass.devices, hass.areas, loc, Object.keys(hass.states).length],
    build: (hass, loc) => {
      const entities = hass.entities || {}, devices = hass.devices || {}, areas = hass.areas || {};
      const names = {};
      return Object.keys(hass.states).map((id) => {
        const reg = entities[id] || {};
        const dev = devices[reg.device_id];
        const parent = dev && devices[dev.parent_device_id];
        const area = areas[reg.area_id || (dev && dev.area_id) || (parent && parent.area_id)];
        const friendly = (hass.states[id].attributes || {}).friendly_name || id.slice(id.indexOf(".") + 1).replace(/_/g, " ");
        const own = entities[id] ? reg.name : friendly;
        const device = deviceName(dev);
        const domain = domainOf(id);
        const kind = names[domain] || (names[domain] = domainName(loc, domain));
        return entry("entities", id, String(own || device || friendly), [area && area.name, own && device].filter(Boolean).join(" ▸ "),
          [friendly, deviceName(parent), kind, id, ...(reg.labels || [])],
          { entity: id, domain, hidden: !!reg.hidden, diagnostic: !!reg.entity_category });
      });
    },
  },
  devices: {
    deps: (hass, loc) => [hass.devices, hass.areas, loc, haData.entries],
    build: (hass, loc) => {
      const devices = hass.devices || {}, areas = hass.areas || {};
      return Object.values(devices).filter((d) => !d.disabled_by).map((d) => {
        const parent = devices[d.parent_device_id];
        const area = areas[d.area_id || (parent && parent.area_id)];
        const domain = haData.entries && haData.entries.get(d.primary_config_entry);
        const kind = domain ? domainName(loc, domain) : "";
        return entry("devices", d.id, deviceName(d) || d.model || "Unnamed device", [area && area.name, kind].filter(Boolean).join(" · "),
          [domain, d.manufacturer, d.model, deviceName(parent), deviceName(devices[d.via_device_id]), ...(d.labels || [])],
          { path: `/config/devices/device/${d.id}`, icon: "mdi:devices", brand: domain });
      });
    },
  },
  areas: {
    deps: (hass) => [hass.areas, hass.floors],
    build: (hass) =>
      Object.values(hass.areas || {}).map((a) =>
        entry("areas", a.area_id, a.name || a.area_id, ((hass.floors || {})[a.floor_id] || {}).name, [a.area_id, ...(a.aliases || []), ...(a.labels || [])],
          { path: `/config/areas/area/${a.area_id}`, icon: a.icon || "mdi:texture-box" })
      ),
  },
  dashboards: {
    deps: (hass, loc) => [hass.panels, loc],
    build: (hass, loc) =>
      Object.values(hass.panels || {})
        .filter((p) => p && p.url_path && !["_my_redirect", "notfound", "app"].includes(p.url_path))
        .map((p) => entry("dashboards", p.url_path, panelTitle(loc, p), `/${p.url_path}`, [],
          { path: `/${p.url_path}`, icon: p.icon || (p.component_name === "profile" ? "mdi:account" : "mdi:view-dashboard") })),
  },
  views: {
    deps: (hass, loc) => [haData.views, loc, hass.user],
    build: (hass, loc) =>
      (haData.views || [])
        .filter(({ view }) => view && (Array.isArray(view.visible) ? view.visible.some((v) => hass.user && v.user === hass.user.id) : view.visible !== false))
        .map(({ panel, view, k }) => {
          const path = `/${panel.url_path}/${view.path || k}`;
          return entry("views", path, view.title || view.path || `${panelTitle(loc, panel)} ${k + 1}`, panelTitle(loc, panel), [view.path],
            { path, icon: view.icon || "mdi:view-dashboard-outline" });
        }),
  },
  settings: {
    deps: (hass, loc) => [loc, hass.config && hass.config.components, haData.entries, hass.entities, hass.panels],
    build: (hass, loc) => {
      const isNew = !(hass.panels || {})["developer-tools"];
      const out = [];
      for (const [path, icon, needs, fallback, flag] of SETTINGS_PAGES) {
        const page = path.startsWith("/config/") ? path.split("/")[2] : path.slice(1);
        if (needs && !needs.split(",").some((n) => hasComponent(hass, n))) continue;
        if (page === "bluetooth" && !(haData.entries && [...haData.entries.values()].includes("bluetooth"))) continue;
        if (flag === "domain" && !Object.keys(hass.states).some((id) => domainOf(id) === needs)) continue;
        const label = loc(`${QB}commands.navigation.${page}`) || (flag && !isNew ? "" : fallback);
        if (label) out.push(entry("settings", path, label, loc("panel.config") || "Settings", [page], { path, icon }));
      }
      if (hass.enableShortcuts) {
        const label = loc(`${QB}commands.navigation.shortcuts`);
        if (label) out.push(entry("settings", "shortcuts", label, "", ["keyboard"], { shortcut: "?", icon: "mdi:keyboard" }));
      }
      return out;
    },
  },
  addons: {
    deps: (hass, loc) => [loc, haData.addons],
    build: (hass, loc) => {
      if (!haData.addons) return [];
      const store = loc(`${QB}commands.navigation.app_store`);
      const kind = loc(`${QB}commands.types.app_settings`) || "Add-on";
      const out = haData.addons.filter((a) => a && a.slug && a.version).map((a) =>
        entry("addons", a.slug, a.name || a.slug, kind, [a.slug], {
          path: store ? `/config/app/${a.slug}` : `/hassio/addon/${a.slug}/info`,
          icon: "mdi:puzzle",
          image: a.icon ? `/api/hassio/addons/${a.slug}/icon` : null,
        })
      );
      out.push(entry("addons", "store", store || "Add-on store", kind, [], { path: store ? "/config/apps/available" : "/hassio/store", icon: "mdi:store-plus" }));
      return out;
    },
  },
  commands: {
    deps: (hass, loc) => [hass.services, loc],
    build: (hass, loc) => {
      const cmd = `${QB}commands.`;
      const reload = loc(`${cmd}types.reload`) || "Reload";
      const out = Object.keys(hass.services || {}).filter((d) => hass.services[d].reload).map((d) => {
        const name = domainName(loc, d);
        return entry("commands", `${d}.reload`, loc(`${cmd}reload.${d}`) || loc(`${cmd}reload.reload`, { domain: name }) || `Reload ${name}`, reload, [d],
          { service: `${d}.reload`, icon: "mdi:reload" });
      });
      for (const [service, key, fallback] of [
        ["frontend.reload_themes", "themes", "Reload themes"],
        ["homeassistant.reload_core_config", "core", "Reload location & customizations"],
        ["homeassistant.reload_all", "all", "Reload all YAML configuration"],
      ]) out.push(entry("commands", service, loc(`${cmd}reload.${key}`) || fallback, reload, [], { service, icon: "mdi:reload" }));
      for (const [action, icon, verb] of [["restart", "mdi:restart", "Restart"], ["stop", "mdi:power", "Stop"]]) {
        const ctl = `${cmd}home_assistant_control.`;
        const label = loc(`${ctl}perform_action`, { action: loc(`${ctl}${action}`) || verb }) || `${verb} Home Assistant`;
        out.push(entry("commands", action, label, loc(`${cmd}types.home_assistant_control`), [action], {
          service: `homeassistant.${action}`,
          icon,
          confirm: [loc(`ui.dialogs.restart.${action}.confirm_title`) || `${verb} Home Assistant?`, loc(`ui.dialogs.restart.${action}.confirm_description`)]
            .filter(Boolean).join("\n\n"),
        }));
      }
      return out;
    },
  },
  actions: {
    deps: (hass, loc) => [hass.services, loc, hass.panels],
    build: (hass, loc) => {
      const tool = (hass.panels || {})["developer-tools"] ? "/developer-tools/action" : "/config/tools/action";
      return Object.entries(hass.services || {}).flatMap(([d, list]) => {
        const kind = domainName(loc, d);
        return Object.keys(list).map((s) =>
          entry("actions", `${d}.${s}`, loc(`component.${d}.services.${s}.name`) || list[s].name || s.replace(/_/g, " "), `${kind} · ${d}.${s}`, [],
            { path: `${tool}?service=${encodeURIComponent(`${d}.${s}`)}`, icon: "mdi:room-service-outline" })
        );
      });
    },
  },
};

const haIndex = {};
let nameOrder;
function searchIndex(type, hass) {
  const loc = localizer(hass);
  const deps = SEARCH_INDEX[type].deps(hass, loc);
  const old = haIndex[type];
  if (old && old.deps.length === deps.length && old.deps.every((d, i) => d === deps[i])) return old.items;
  nameOrder = nameOrder || new Intl.Collator(undefined, { sensitivity: "base", numeric: true });
  const items = SEARCH_INDEX[type].build(hass, loc).sort((a, b) => nameOrder.compare(a.primary, b.primary));
  haIndex[type] = { deps, items };
  return items;
}

function searchScore(item, words, phrase) {
  let score = 0;
  for (const w of words) {
    if (item.p.includes(` ${w}`)) score += item.p.startsWith(` ${w}`) ? 80 : 60;
    else if (item.p.includes(w)) score += 30;
    else if (item.x.includes(` ${w}`)) score += 15;
    else if (item.x.includes(w)) score += 5;
    else return 0;
  }
  if (item.p === ` ${phrase}`) score += 200;
  else if (item.p.startsWith(` ${phrase}`)) score += 40;
  return score;
}

function searchHa(hass, sections, query, accept, byType) {
  const phrase = searchWords(query);
  const words = phrase.split(" ").filter(Boolean);
  if (!words.length) return sections.map(() => []);
  const admin = isAdmin(hass);
  const found = {};
  const matches = (type) => {
    if (found[type]) return found[type];
    const hits = [];
    if (type === "assist") {
      if (hasComponent(hass, "conversation")) {
        const q = query.trim();
        hits.push([1, entry("assist", q, localizer(hass)(`${QB}ask_assist`, { query: q }) || `Ask Assist: ${q}`, "", [], { ask: q, icon: "mdi:comment-processing-outline" })]);
      }
    } else if (admin || !ADMIN_TYPES.includes(type)) {
      for (const item of searchIndex(type, hass)) {
        const s = searchScore(item, words, phrase);
        if (s && accept(item)) hits.push([s, item]);
      }
    }
    return (found[type] = hits);
  };
  const seen = new Set();
  const out = [];
  const order = sections.map((s, i) => i).sort((a, b) => !!sections[b].include - !!sections[a].include);
  for (const i of order) {
    const s = sections[i];
    const hits = s.types.flatMap(matches).filter(([, item]) => {
      if (seen.has(item.key)) return false;
      if ((item.type === "entities" || item.type === "actions") && !passesFilter(item, s.include, s.exclude)) return false;
      seen.add(item.key);
      return true;
    });
    const at = (hit) => (byType ? s.types.indexOf(hit[1].type) : 0);
    out[i] = hits.sort((a, b) => at(a) - at(b) || b[0] - a[0]).map(([, item]) => item);
  }
  return out;
}

function sectionTitle(section, loc) {
  if (section.title) return String(section.title);
  const types = section.types.length > 1 && section.types.every((t) => NAV_TYPES.includes(t)) ? ["dashboards"] : section.types;
  return [...new Set(types.map((t) => (TYPE_TITLES[t][0] && loc(TYPE_TITLES[t][0])) || TYPE_TITLES[t][1]))].join(" · ");
}

const hasNotifyConfig = (a) => a.notify_entity || (a.notify_text !== undefined && a.notify_text !== "");

class LauncherCard extends HTMLElement {
  static getStubConfig() {
    return {
      type: "custom:launcher-card",
      columns: "auto",
      apps: [
        { name: "Lights", icon: "mdi:lightbulb", path: "/lovelace/lights", color: "yellow" },
        { name: "Climate", icon: "mdi:thermostat", path: "/lovelace/climate", color: "orange" },
        { name: "Cameras", icon: "mdi:cctv", path: "/lovelace/cameras", color: "graphite" },
        { name: "Energy", icon: "mdi:lightning-bolt", path: "/energy", color: "green" },
      ],
    };
  }

  static getConfigElement() {
    return document.createElement("launcher-card-editor");
  }

  setConfig(config) {
    if (!config || !Array.isArray(config.apps)) throw new Error("launcher-card: 'apps' list is required");
    const cfgKey = JSON.stringify(config);
    if (this._els && cfgKey === this._cfgKey) return;
    this._cfgKey = cfgKey;
    const c = { ...DEFAULTS, ...config };
    c.apps = config.apps.filter((a) => a && typeof a === "object" && !Array.isArray(a));
    if (config.badge_size === undefined && config.icon_size !== undefined) {
      c.badge_size = config.icon_size;
      delete c.icon_size;
    }
    if (c.press_animation === true) c.press_animation = "shrink";
    if (c.press_animation === false) c.press_animation = "none";
    if (c.lite_mode) {
      c.appear_animation = "none";
      c.hover_animation = "none";
      if (c.press_animation !== "none") c.press_animation = "shrink";
      if (c.name_overflow === "scroll") c.name_overflow = "ellipsis";
      c.shadow = false;
    }
    this._config = c;
    this._sections = c.search && c.search_ha ? searchSections(orderedSections(config), config) : [];
    this._searchFilters = {};
    for (const type of Object.keys(FILTERS)) this._searchFilters[type] = ["include", "exclude"].map((way) => globs(filterSpec(config, type, way)));
    const appearKey = ["appear_animation", "appear_order", "appear_trigger", "appear_duration", "appear_stagger"].map((k) => c[k]).join("|");
    if (appearKey !== this._appearKey) {
      this._appearKey = appearKey;
      this._played = false;
    }
    this._render();
  }

  connectedCallback() {
    if (!this._ro) {
      this._ro = new ResizeObserver((entries) => {
        const w = Math.round(entries[entries.length - 1].contentRect.width);
        if (w === this._lastWidth) return;
        const own = this._ownLayout;
        this._lastWidth = w;
        if (own) return;
        this._layout();
      });
    }
    this._ro.observe(this);
    this._registerTyping();
    if (!this._onReplay) {
      this._onReplay = () => {
        this._played = false;
        this._maybeAppear();
      };
    }
    window.addEventListener("launcher-card-replay", this._onReplay);
    if (!this._onResize) {
      this._onResize = () => {
        cancelAnimationFrame(this._resizeRaf);
        this._resizeRaf = requestAnimationFrame(() => this._layout());
      };
    }
    window.addEventListener("resize", this._onResize);
    if (!this._vis && "IntersectionObserver" in window) {
      this._vis = new IntersectionObserver((entries) => {
        const on = entries[entries.length - 1].isIntersecting;
        this._offscreen = !on;
        const card = this.shadowRoot && this.shadowRoot.querySelector("ha-card");
        if (card) card.classList.toggle("offscreen", !on);
      });
    }
    if (this._vis) this._vis.observe(this);
    this._played = false;
    this._maybeAppear();
  }

  disconnectedCallback() {
    if (this._ro) this._ro.disconnect();
    if (this._vis) this._vis.disconnect();
    if (this._io) this._io.disconnect();
    this._io = null;
    clearTimeout(this._appearTimer);
    cancelAnimationFrame(this._resizeRaf);
    for (const { el } of this._els || []) this._cancelPress(el);
    this._lastWidth = undefined;
    window.removeEventListener("launcher-card-replay", this._onReplay);
    window.removeEventListener("resize", this._onResize);
    SEARCH_CARDS.delete(this);
  }


  _maybeAppear() {
    const c = this._config;
    const card = this.shadowRoot && this.shadowRoot.querySelector("ha-card");
    if (!c || !card || this._played || !this.isConnected) return;
    const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!this._appearType() || reduced) {
      this._played = true;
      return;
    }
    clearTimeout(this._appearTimer);
    card.classList.remove("appear");
    card.classList.add("pre");
    if (this._io) this._io.disconnect();
    if (c.appear_trigger === "visible" && "IntersectionObserver" in window) {
      this._io = new IntersectionObserver(
        (entries) => {
          if (!entries.some((e) => e.isIntersecting)) return;
          this._io.disconnect();
          this._io = null;
          this._startAppear();
        },
        { threshold: 0 }
      );
      this._io.observe(this);
    } else {
      requestAnimationFrame(() => this._startAppear());
    }
  }

  _startAppear() {
    const card = this.shadowRoot && this.shadowRoot.querySelector("ha-card");
    if (!card || !this._els) return;
    this._played = true;
    const c = this._config;
    const ranks = this._appearRanks(this._els.map((x) => x.el));
    this._els.forEach((x, i) => x.el.style.setProperty("--i", ranks[i]));
    card.classList.remove("pre");
    void card.offsetWidth;
    card.classList.add("appear");
    const total = num(c.appear_duration, 450) + num(c.appear_stagger, 35) * Math.max(0, ...ranks) + 100;
    this._appearTimer = setTimeout(() => card.classList.remove("appear"), total);
  }

  _appearType() {
    const t = this._config.appear_animation;
    return t && t !== "none" && APPEAR_ANIMATIONS[t] ? t : null;
  }

  _appearStyles() {
    const c = this._config;
    const t = this._appearType();
    if (!t) return "";
    const dur = num(c.appear_duration, 450), stagger = num(c.appear_stagger, 35);
    const ease = t === "pop" ? "cubic-bezier(.2,1.5,.4,1)" : "cubic-bezier(.2,.8,.2,1)";
    const frames = t === "bounce"
      ? `0% { opacity:0; transform:translateY(32px); } 55% { opacity:1; transform:translateY(-7px); }
         75% { transform:translateY(3px); } 100% { transform:none; }`
      : `from { ${APPEAR_FROM[t]} }`;
    return `
      .pre .app, .pre .title, .pre .search { opacity:0; }
      .appear .app { animation:lc-in ${dur}ms ${ease} both; animation-delay:calc(var(--i, 0) * ${stagger}ms); }
      .appear .title, .appear .search { animation:lc-in-fade ${dur}ms ease both; }
      @keyframes lc-in { ${frames} }
      @keyframes lc-in-fade { from { opacity:0; transform:translateY(-6px); } }`;
  }

  _appearRanks(els) {
    const order = this._config.appear_order;
    const n = els.length;
    if (order === "reverse") return els.map((_, i) => n - 1 - i);
    if (order === "random") {
      const r = els.map((_, i) => i);
      for (let i = n - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [r[i], r[j]] = [r[j], r[i]];
      }
      return r;
    }
    if (order === "rows" || order === "diagonal" || order === "center") {
      const tops = [...new Set(els.map((e) => e.offsetTop))].sort((a, b) => a - b);
      const lefts = [...new Set(els.map((e) => e.offsetLeft))].sort((a, b) => a - b);
      const pos = els.map((e) => [lefts.indexOf(e.offsetLeft), tops.indexOf(e.offsetTop)]);
      if (order === "rows") return pos.map(([, y]) => y);
      if (order === "diagonal") return pos.map(([x, y]) => x + y);
      const cx = (lefts.length - 1) / 2, cy = (tops.length - 1) / 2;
      return pos.map(([x, y]) => Math.round(Math.hypot(x - cx, y - cy)));
    }
    return els.map((_, i) => i);
  }

  _scheduleLayout() {
    if (this._layoutQueued) return;
    this._layoutQueued = true;
    requestAnimationFrame(() => {
      this._layoutQueued = false;
      this._layout();
    });
  }

  _hookFonts() {
    if (this._fontsHooked || !(document.fonts && document.fonts.ready)) return;
    this._fontsHooked = true;
    document.fonts.ready.then(() => this._scheduleLayout());
  }

  _registerTyping() {
    const c = this._config;
    if (this.isConnected && c && c.search && c.search_type_anywhere) SEARCH_CARDS.add(this);
    else SEARCH_CARDS.delete(this);
  }

  _setupSearch() {
    this._registerTyping();
    const input = this.shadowRoot.querySelector(".search input");
    this._searchInput = input;
    if (!input) {
      this._query = "";
      return;
    }
    const bar = input.parentElement;
    const what = this._sections.length ? "apps and Home Assistant" : "apps";
    input.placeholder = this._config.search_placeholder || (this._config.search_type_anywhere ? `Type to search ${what}` : `Search ${what}`);
    input.value = this._query || "";
    input.addEventListener("input", () => this._filter(input.value));
    input.addEventListener("focus", () => this._prepareHa());
    input.addEventListener("keydown", (e) => {
      if (e.isComposing) return;
      if (e.key === "Escape") {
        this._clearSearch();
        input.blur();
      } else if (e.key === "Enter") {
        if (e.repeat || !this._query.trim()) return;
        const first = this._els.find((x) => !x.el.classList.contains("filtered"));
        if (first) this._act(first.app, "tap");
        else this._activateResult(this._resultButtons()[0], e);
      } else if (e.key === "ArrowDown") {
        const first = this._els.find((x) => !x.el.classList.contains("filtered"));
        const target = first ? first.el : this._resultButtons()[0];
        if (target) {
          e.preventDefault();
          target.focus();
        }
      }
    });
    bar.querySelector(".clear").addEventListener("click", (e) => {
      e.preventDefault();
      this._clearSearch();
      input.focus();
    });
    this._rows = null;
    this._resultKey = null;
    this._bindResults();
    this._filter(input.value);
  }

  _clearSearch() {
    if (!this._searchInput) return;
    this._searchInput.value = "";
    this._filter("");
  }

  _filter(q) {
    this._query = q;
    const words = normalize(q).split(/\s+/).filter(Boolean);
    let first = true, shown = 0;
    for (const { el, haystack, condHidden } of this._els) {
      const hit = !condHidden && words.every((w) => haystack.includes(w));
      el.classList.toggle("filtered", !hit);
      el.classList.toggle("first", hit && first);
      if (hit) {
        first = false;
        shown++;
      }
    }
    const root = this.shadowRoot;
    const searching = words.length > 0;
    const results = this._renderResults(searching ? q : "");
    const card = root.querySelector("ha-card");
    card.classList.toggle("searching", searching);
    card.classList.toggle("no-apps", searching && !shown && this._sections.length > 0);
    const appsTitle = root.querySelector(".apps-title");
    if (appsTitle) appsTitle.hidden = !searching || !shown;
    const bar = root.querySelector(".search");
    if (bar) bar.classList.toggle("has", q.length > 0);
    root.querySelector(".empty").hidden = shown > 0 || results > 0 || !searching || !(this._els.length || this._sections.length);
    this._paginate();
    this._scheduleLayout();
  }


  _prepareHa() {
    if (!this._sections.length || !this._hass || this._haLoading) return;
    const types = [...new Set(this._sections.flatMap((s) => s.types))];
    const loading = loadHaData(this._hass, types);
    if (!loading) return;
    this._haLoading = true;
    loading.then(() => {
      this._haLoading = false;
      if (this._query && this.isConnected) this._filter(this._query);
    });
  }

  _acceptResult(item) {
    const c = this._config;
    if (item.hidden && !c.search_hidden_entities) return false;
    if (item.diagnostic && !c.search_diagnostic_entities) return false;
    return passesFilter(item, ...this._searchFilters[item.type]);
  }

  _renderResults(q) {
    const box = this.shadowRoot.querySelector(".results");
    if (!box) return 0;
    const c = this._config;
    const active = this._hass && q.trim().length >= Math.max(1, num(c.search_min_chars, 2));
    if (q !== this._resultQuery) this._more = {};
    this._resultQuery = q;
    if (!active) {
      this._rows = new Map();
      this._resultKey = "";
      box.textContent = "";
      box.hidden = true;
      return 0;
    }
    this._prepareHa();
    const loc = localizer(this._hass);
    let total = 0;
    const groups = searchHa(this._hass, this._sections, q, (item) => this._acceptResult(item), c.search_sort === "type")
      .map((items, i) => {
        total += items.length;
        const limit = Math.max(1, Math.round(this._sections[i].limit || num(c.search_limit, 5))) + (this._more[i] || 0);
        return { i, title: sectionTitle(this._sections[i], loc), items: items.slice(0, limit), left: Math.max(0, items.length - limit) };
      })
      .filter((g) => g.items.length);
    const key = JSON.stringify(groups.map((g) => [g.title, g.left, g.items.map((x) => [x.key, x.primary, x.secondary])]));
    if (key === this._resultKey) return total;
    this._resultKey = key;

    const old = this._rows || new Map();
    this._rows = new Map();
    const nodes = [];
    for (const g of groups) {
      const title = document.createElement("div");
      title.className = "sec-title";
      title.textContent = g.title;
      const list = document.createElement("div");
      list.className = "list";
      for (const item of g.items) {
        const same = old.get(item.key);
        const row = same && same.item.primary === item.primary && same.item.secondary === item.secondary ? same : this._buildResult(item);
        row.item = item;
        this._rows.set(item.key, row);
        row.el.classList.toggle("first", this._rows.size === 1);
        list.appendChild(row.el);
      }
      nodes.push(title, list);
      if (g.left) {
        const more = document.createElement("button");
        more.className = "more";
        more.dataset.section = g.i;
        more.textContent = `Show more (${g.left})`;
        nodes.push(more);
      }
    }
    box.replaceChildren(...nodes);
    box.hidden = !nodes.length;
    this._updateResults();
    return total;
  }

  _buildResult(item) {
    const c = this._config;
    const el = document.createElement("div");
    el.className = "res";
    el.dataset.key = item.key;
    el.innerHTML = `<button class="main"><span class="ico"></span><span class="txt"><span class="l1"></span><span class="l2"></span></span><span class="st"></span></button>`;
    const $ = (s) => el.querySelector(s);
    const row = { el, item, sub: $(".l2"), state: $(".st") };
    $(".l1").textContent = item.primary;
    $(".l2").textContent = [item.secondary, item.entity && c.search_show_entity_id && item.entity].filter(Boolean).join(" · ");
    row.icon = this._resultIcon(item);
    $(".ico").appendChild(row.icon);
    if (item.domain) el.style.setProperty("--res-on", `var(--state-${item.domain}-active-color, var(--state-active-color, #ffc107))`);
    const control = item.entity && ENTITY_CONTROLS[item.domain];
    if (control && c.search_quick_controls) {
      const info = c.search_entity_tap === "control";
      const label = info ? "Details" : control === "toggle" ? "Toggle" : "Run";
      row.ctl = document.createElement("button");
      row.ctl.className = "ctl";
      row.ctl.title = label;
      row.ctl.setAttribute("aria-label", `${label}: ${item.primary}`);
      const icon = document.createElement("ha-icon");
      icon.setAttribute("icon", info ? "mdi:information-outline" : control === "toggle" ? "mdi:power" : "mdi:play");
      row.ctl.appendChild(icon);
      el.appendChild(row.ctl);
    }
    return row;
  }

  _resultIcon(item) {
    const hass = this._hass;
    const plain = (name) => {
      const ic = document.createElement("ha-icon");
      ic.setAttribute("icon", name);
      return ic;
    };
    const picture = (src, className, fallback) => {
      const img = document.createElement("img");
      img.alt = "";
      img.className = className;
      img.addEventListener("error", () => img.replaceWith(plain(fallback)), { once: true });
      img.src = hass.hassUrl && src.startsWith("/") ? hass.hassUrl(src) : src;
      return img;
    };
    if (item.entity) {
      const st = hass.states[item.entity];
      const attr = (st && st.attributes) || {};
      const fallback = attr.icon || DOMAIN_ICONS[item.domain] || "mdi:bookmark";
      if (attr.entity_picture && item.domain !== "camera") return picture(String(attr.entity_picture), "pic", fallback);
      if (!customElements.get("ha-state-icon")) return plain(fallback);
      return document.createElement("ha-state-icon");
    }
    if (item.image) return picture(item.image, "", item.icon);
    if (item.brand && customElements.get("ha-domain-icon")) {
      const ic = document.createElement("ha-domain-icon");
      ic.hass = hass;
      ic.domain = item.brand;
      ic.brandFallback = true;
      return ic;
    }
    return plain(item.icon);
  }

  _updateResults() {
    if (!this._rows || !this._rows.size || !this._hass) return;
    const hass = this._hass;
    for (const row of this._rows.values()) {
      const { item, el } = row;
      if (!item.entity) continue;
      const st = hass.states[item.entity];
      if (row.st === st && row.known) continue;
      row.st = st;
      row.known = true;
      const s = st ? String(st.state) : "unavailable";
      const gone = s === "unavailable";
      if (row.icon.localName === "ha-state-icon") {
        row.icon.hass = hass;
        row.icon.stateObj = st;
      }
      const stateless = STATELESS_DOMAINS.includes(item.domain);
      el.classList.toggle("on", !stateless && !INACTIVE_STATES.includes(s) && !["locked", "disarmed"].includes(s) && item.domain !== "sensor");
      el.classList.toggle("unavail", gone);
      if (row.ctl) row.ctl.hidden = gone && this._config.search_entity_tap !== "control";
      if (this._config.search_show_state) {
        const unit = st && st.attributes && st.attributes.unit_of_measurement;
        row.state.textContent = !st || (stateless && !gone) ? "" : hass.formatEntityState ? hass.formatEntityState(st) : unit ? `${s} ${unit}` : s;
      }
    }
  }

  _resultButtons() {
    return [...this.shadowRoot.querySelectorAll(".results .main, .results .more")];
  }

  _bindResults() {
    const box = this.shadowRoot.querySelector(".results");
    if (!box) return;
    box.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (b) this._activateResult(b, e);
    });
    box.addEventListener("keydown", (e) => {
      if (e.repeat && (e.key === "Enter" || e.key === " ")) return e.preventDefault();
      if (e.key === "Escape") {
        this._clearSearch();
        this._searchInput.focus();
        return;
      }
      if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
      e.preventDefault();
      const all = this._resultButtons();
      const from = e.target.closest(".res");
      const next = all.indexOf(from ? from.querySelector(".main") : e.target) + (e.key === "ArrowDown" ? 1 : -1);
      if (all[next]) return all[next].focus();
      if (next >= 0) return;
      const apps = this._els.filter((x) => !x.el.classList.contains("filtered"));
      if (apps.length) apps[apps.length - 1].el.focus();
      else this._searchInput.focus();
    });
  }

  _activateResult(button, e) {
    if (!button) return;
    if (button.classList.contains("more")) {
      const i = button.dataset.section;
      const at = this._resultButtons().indexOf(button);
      this._more[i] = (this._more[i] || 0) + 25;
      this._filter(this._query);
      const next = this._resultButtons()[at];
      if (next && !e.detail) next.focus({ preventScroll: true });
      return;
    }
    const row = this._rows.get(button.closest(".res").dataset.key);
    if (!row) return;
    const { item } = row;
    if (this._config.haptic) this._fire("haptic", "light");
    if (item.ask) return this._askAssist(row);
    if (item.entity) {
      const control = ENTITY_CONTROLS[item.domain];
      const wantsControl = (this._config.search_entity_tap === "control") !== button.classList.contains("ctl");
      if (control && wantsControl && row.st && row.st.state !== "unavailable") {
        const [domain, service] = control === "toggle" ? ["homeassistant", "toggle"] : control.split(".");
        this._call(domain, service, { entity_id: item.entity });
        return;
      }
      this._fire("hass-more-info", { entityId: item.entity });
    } else if (item.service) {
      if (item.confirm && !window.confirm(item.confirm)) return;
      const [domain, service] = item.service.split(".");
      this._call(domain, service, {}).then((ok) => ok && !item.confirm && this._fire("hass-notification", { message: `${item.primary} ✓` }));
    } else if (item.shortcut) {
      window.dispatchEvent(new CustomEvent("hass-quick-bar-trigger", { detail: new KeyboardEvent("keydown", { key: item.shortcut, cancelable: true }) }));
    } else if (item.path) {
      this._navigate(item.path, e.ctrlKey || e.metaKey);
    }
    if (this._config.search_clear_after) this._clearSearch();
  }

  async _askAssist(row) {
    if (row.busy) return;
    row.busy = true;
    const hass = this._hass;
    const show = (text) => {
      row.sub.classList.add("answer");
      row.sub.textContent = text;
    };
    show("…");
    try {
      const msg = { type: "conversation/process", text: row.item.ask, language: hass.language };
      try {
        const { pipelines, preferred_pipeline: id } = await hass.callWS({ type: "assist_pipeline/pipeline/list" });
        const p = pipelines.find((x) => x.id === id);
        if (p && p.conversation_engine) msg.agent_id = p.conversation_engine;
        if (p && p.conversation_language && p.conversation_language !== "*") msg.language = p.conversation_language;
      } catch (err) {
      }
      const res = await hass.callWS(msg);
      const speech = (res && res.response && res.response.speech) || {};
      show((speech.plain && speech.plain.speech) || "Done");
    } catch (err) {
      show((err && err.message) || "Assist is not available");
    }
    row.busy = false;
  }

  _captureKey(e) {
    const input = this._searchInput;
    if (!input || !this.isConnected) return false;
    const r = this.getBoundingClientRect();
    if (!r.width || r.bottom < 0 || r.top > window.innerHeight) return false;
    e.preventDefault();
    e.stopImmediatePropagation();
    input.focus({ preventScroll: true });
    input.value += e.key;
    this._filter(input.value);
    return true;
  }

  _metrics() {
    const c = this._config;
    const badge = clamp(Number(c.badge_size) || 60, 16, 400);
    const nameSize = clamp(Number(c.name_size) || 12, 6, 48);
    const lineH = Math.ceil(nameSize * 1.25);
    const nameLines = c.show_names ? (c.name_overflow === "wrap" ? 2 : 1) : 0;
    const labelGap = nameLines ? Math.max(0, num(c.name_gap, 7)) : 0;
    const cellH = badge + labelGap + nameLines * lineH;
    const scaled = (f) => Math.round(badge * (Number(c.icon_scale) || f));
    const pct = num(c.icon_percent, 0);
    const fixedIcon = pct > 0 ? Math.round((badge * pct) / 100) : Number(c.icon_size) || 0;
    const icon = fixedIcon || scaled(0.55);
    const minimalIcon = fixedIcon || scaled(0.8);
    const image = fixedIcon || Math.round(badge * (Number(c.image_scale) || 0.62));
    const pad = Math.max(0, num(c.card_padding, 16));
    const side = Math.max(0, num(c.side_padding, 0));
    return { badge, lineH, labelGap, cellH, cellW: badge, icon, minimalIcon, image, pad, side, gap: Math.max(0, num(c.gap, 18)) };
  }

  _layout() {
    if (!this.shadowRoot || !this._config || !this.clientWidth) return;
    this._ownLayout = true;
    this._laidWidth = Math.round(this.clientWidth);
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        this._ownLayout = false;
        if (Math.abs(Math.round(this.clientWidth) - this._laidWidth) > 20) this._layout();
      })
    );
    this._paginate();
    const grids = this.shadowRoot.querySelectorAll(".grid");
    if (!grids.length) return;
    const m = this._metrics();
    const cols = this._fixedCols();
    if (cols) {
      for (const grid of grids) {
        const w = grid.clientWidth;
        if (!w) continue;
        const pitch = this._spread() && cols > 1 ? (w - m.cellW) / (cols - 1) : w / cols;
        if (!pitch) continue;
        const gap = `${Math.max(4, Math.round(pitch - m.cellH))}px`;
        if (grid.style.rowGap !== gap) grid.style.rowGap = gap;
      }
    }
    if (this._config.show_names) {
      const edges = [];
      for (const grid of grids) {
        const gl = grid.offsetLeft, gw = grid.clientWidth;
        for (const a of grid.children) {
          if (a.classList.contains("filtered")) continue;
          const x = a.offsetLeft - gl;
          edges.push([a, x <= 1, x + a.offsetWidth >= gw - 1]);
        }
      }
      for (const [a, l, r] of edges) {
        if (a.classList.contains("edge-l") !== l) a.classList.toggle("edge-l", l);
        if (a.classList.contains("edge-r") !== r) a.classList.toggle("edge-r", r);
      }
    }
    if (this._config.name_overflow !== "scroll") return;
    const speed = Math.max(5, num(this._config.marquee_speed, 30));
    const names = [...this.shadowRoot.querySelectorAll(".app:not(.filtered) .name")];
    const measured = names.map((n) => {
      const text = n.firstElementChild.firstElementChild;
      return [n, text.offsetWidth, n.clientWidth];
    });
    for (const [n, textW, boxW] of measured) {
      const over = textW - boxW > 1;
      const track = n.firstElementChild;
      const dist = `${textW + 24}px`;
      if (over && (!n.classList.contains("marquee") || track.style.getPropertyValue("--dist") !== dist)) {
        track.style.setProperty("--dist", dist);
        track.style.setProperty("--dur", `${Math.max(1, (textW + 24) / speed).toFixed(2)}s`);
        n.classList.add("marquee");
      } else if (!over && n.classList.contains("marquee")) {
        n.classList.remove("marquee");
      }
    }
  }

  _paginate() {
    const root = this.shadowRoot;
    const pagesEl = root && root.querySelector(".pages");
    if (!pagesEl || !this._els) return;
    const c = this._config;
    const live = this._els.filter((x) => !x.el.classList.contains("filtered"));
    const hidden = this._els.filter((x) => x.el.classList.contains("filtered"));
    let chunks = [live];
    const width = pagesEl.clientWidth;
    if (c.pages && width === 0 && this._pageCount) return;
    if (c.pages && width > 0) {
      const m = this._metrics();
      const W = Math.max(1, width - 2 * m.side);
      const fixed = this._fixedCols();
      const cols = fixed || Math.max(1, Math.min(this._maxCols() || Infinity, Math.floor((W + m.gap) / (m.cellW + m.gap))));
      const rowPitch = fixed
        ? Math.max(m.cellH + 4, this._spread() && cols > 1 ? (W - m.cellW) / (cols - 1) : W / cols)
        : m.cellH + m.gap;
      let rows;
      if (c.rows_per_page === "auto" || c.rows_per_page === undefined || c.rows_per_page === "") {
        const top = Math.min(Math.max(this._stableTop(pagesEl), 0), window.innerHeight * 0.5);
        const avail = window.innerHeight - top - 2 * m.pad - 28;
        rows = Math.max(1, Math.floor((avail + (rowPitch - m.cellH)) / rowPitch));
      } else rows = Math.max(1, Math.round(num(c.rows_per_page, 3)));
      const per = cols * rows;
      chunks = [];
      for (let i = 0; i < live.length; i += per) chunks.push(live.slice(i, i + per));
      if (!chunks.length) chunks = [[]];
    }

    let pages = [...pagesEl.children];
    while (pages.length < chunks.length) {
      const page = document.createElement("div");
      page.className = "page";
      const grid = document.createElement("div");
      grid.className = "grid";
      const first = pages[0].firstElementChild;
      if (first.style.rowGap) grid.style.rowGap = first.style.rowGap;
      page.appendChild(grid);
      pagesEl.appendChild(page);
      pages.push(page);
    }
    while (pages.length > chunks.length) pages.pop().remove();

    chunks.forEach((chunk, p) => {
      const grid = pages[p].firstElementChild;
      chunk.forEach(({ el }, k) => {
        if (grid.children[k] !== el) grid.insertBefore(el, grid.children[k] || null);
      });
    });
    const lastGrid = pages[pages.length - 1].firstElementChild;
    for (const { el } of hidden) if (el.parentElement !== lastGrid) lastGrid.appendChild(el);

    this._pageCount = chunks.length;
    this._buildDots(pagesEl);
  }

  _stableTop(el) {
    let top = el.getBoundingClientRect().top + (window.scrollY || 0);
    for (let n = el, guard = 0; n && guard < 80; guard++) {
      if (n.scrollTop) top += n.scrollTop;
      const root = n.getRootNode && n.getRootNode();
      n = n.assignedSlot || n.parentElement || (root && root.host) || null;
    }
    return top;
  }

  _buildDots(pagesEl) {
    const dots = this.shadowRoot.querySelector(".dots");
    const n = this._pageCount;
    if (!dots) return;
    const show = this._config.pages && n > 1;
    dots.hidden = !show;
    if (!pagesEl._scrollBound) {
      pagesEl._scrollBound = true;
      this._bindDrag(pagesEl);
      pagesEl.addEventListener(
        "scroll",
        () => {
          const w = this._pageStep(pagesEl);
          if (!w) return;
          const idx = Math.max(0, Math.min(this._pageCount - 1, Math.round(pagesEl.scrollLeft / w)));
          if (idx !== this._page) {
            this._page = idx;
            this._markDots();
          }
        },
        { passive: true }
      );
    }
    if (!show) {
      this._page = 0;
      this._markDots();
      return;
    }
    if (dots.children.length !== n) {
      dots.textContent = "";
      for (let i = 0; i < n; i++) {
        const b = document.createElement("button");
        b.className = "dot";
        b.setAttribute("aria-label", `Page ${i + 1}`);
        b.addEventListener("click", () => pagesEl.scrollTo({ left: this._pageLeft(i), behavior: "smooth" }));
        dots.appendChild(b);
      }
    }
    this._page = Math.min(this._page || 0, n - 1);
    const left = this._pageLeft(this._page);
    if (Math.abs(pagesEl.scrollLeft - left) > 1) pagesEl.scrollLeft = left;
    this._markDots();
  }

  _bindDrag(pagesEl) {
    let down = null, dragging = false, suppress = false;
    pagesEl.addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "mouse" || e.button !== 0 || !this._config.pages || this._pageCount < 2) return;
      const app = e.composedPath().find((n) => n.classList && n.classList.contains("app"));
      down = { x: e.clientX, left: pagesEl.scrollLeft, id: e.pointerId, app };
      dragging = false;
    });
    pagesEl.addEventListener("pointermove", (e) => {
      if (!down || e.pointerId !== down.id) return;
      const dx = e.clientX - down.x;
      if (!dragging) {
        if (Math.abs(dx) < 6) return;
        dragging = true;
        pagesEl.setPointerCapture(e.pointerId);
        pagesEl.classList.add("dragging");
        if (down.app) this._cancelPress(down.app);
      }
      pagesEl.scrollLeft = down.left - dx;
    });
    const end = (e) => {
      if (!down) return;
      if (dragging) {
        const w = pagesEl.clientWidth || 1;
        const dx = e.clientX - down.x;
        const start = Math.round(down.left / (this._pageStep(pagesEl) || w));
        const target = Math.max(0, Math.min(this._pageCount - 1, start + (dx < -w * 0.15 ? 1 : dx > w * 0.15 ? -1 : 0)));
        pagesEl.classList.remove("dragging");
        pagesEl.scrollTo({ left: this._pageLeft(target), behavior: "smooth" });
        suppress = true;
        setTimeout(() => (suppress = false), 0);
      }
      down = null;
      dragging = false;
    };
    pagesEl.addEventListener("pointerup", end);
    pagesEl.addEventListener("pointercancel", end);

    let acc = 0, lockUntil = 0;
    pagesEl.addEventListener(
      "wheel",
      (e) => {
        if (!this._config.pages || this._pageCount < 2 || e.ctrlKey) return;
        if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
        const now = performance.now();
        if (now < lockUntil) {
          e.preventDefault();
          return;
        }
        const dir = e.deltaY > 0 ? 1 : -1;
        const target = (this._page || 0) + dir;
        if (target < 0 || target >= this._pageCount) return;
        e.preventDefault();
        acc += e.deltaMode ? dir * 100 : e.deltaY;
        if (Math.abs(acc) < 40) return;
        acc = 0;
        lockUntil = now + 450;
        this._page = target;
        this._markDots();
        pagesEl.scrollTo({ left: this._pageLeft(target), behavior: "smooth" });
      },
      { passive: false }
    );
    pagesEl.addEventListener(
      "click",
      (e) => {
        if (!suppress) return;
        e.stopPropagation();
        e.preventDefault();
      },
      true
    );
  }

  _pageLeft(i) {
    const pagesEl = this.shadowRoot && this.shadowRoot.querySelector(".pages");
    const page = pagesEl && pagesEl.children[i];
    return page ? page.offsetLeft : 0;
  }

  _pageStep(pagesEl) {
    const pages = pagesEl.children;
    if (pages.length > 1) return pages[1].offsetLeft - pages[0].offsetLeft || pagesEl.clientWidth;
    return pagesEl.clientWidth;
  }

  _markDots() {
    const root = this.shadowRoot;
    const cur = this._page || 0;
    const dots = root.querySelector(".dots");
    if (dots) [...dots.children].forEach((d, i) => d.classList.toggle("active", i === cur));
    const pagesEl = root.querySelector(".pages");
    if (pagesEl) [...pagesEl.children].forEach((p, i) => p.classList.toggle("current", i === cur));
  }

  _spread() {
    return this._config.align !== "start" && this._config.align !== "end";
  }

  _maxCols() {
    return this._fixedCols() ? 0 : Math.max(0, Math.round(num(this._config.max_columns, 0)));
  }

  _fixedCols() {
    const c = this._config.columns;
    return c === "auto" || !c ? null : Math.max(1, Number(c) || 4);
  }

  set hass(hass) {
    const first = !this._hass;
    this._hass = hass;
    if (first && this._config && this._config.apps.some((a) => keywordList(a.users).length)) this._render();
    else this._update();
    this._updateResults();
  }

  getCardSize() {
    const c = this._config;
    if (!c) return 3;
    const cols = this._fixedCols() || 4;
    return Math.max(1, Math.ceil(c.apps.length / cols) * 2 + (c.title ? 1 : 0) + (c.search ? 1 : 0));
  }

  getGridOptions() {
    return { columns: 12, min_columns: 3 };
  }

  _radius() {
    const r = this._config.border_radius;
    if (r === "theme" || r === undefined || r === null || r === "") return "var(--ha-card-border-radius, 12px)";
    if (r === "circle") return "50%";
    if (typeof r === "number") return `${r}px`;
    return /^\d+(\.\d+)?$/.test(String(r)) ? `${r}px` : safe(r);
  }

  _visible(app) {
    if (app.hidden) return false;
    const users = keywordList(app.users);
    if (users.length) {
      const u = this._hass && this._hass.user;
      if (!u) return false;
      return users.some((x) => x === u.id || x.toLowerCase() === String(u.name).toLowerCase());
    }
    return true;
  }

  _styles() {
    const c = this._config;
    const m = this._metrics();
    const apps = c.apps;
    const cols = this._fixedCols();
    const pad = m.pad;
    const [ishFlat, ish3d] = iconShadowFilters(c);
    const sh = (v) => (c.shadow ? v : "0 0 #0000");
    const base = styleName(c.badge_style);
    const used = new Set([base]);
    for (const a of apps) if (a.badge_style) used.add(styleName(a.badge_style, base));
    const hasNotify = c.notifications && apps.some(hasNotifyConfig);
    const hasEntity = c.entity_states && apps.some((a) => a.entity);
    const overflow = c.name_overflow;
    const justify = { start: "start", end: "end" }[c.align] || "space-between";
    const radius = this._radius();
    const border = Math.max(0, num(c.badge_border, 0));
    const ang = num(c.gradient_angle, 145);
    const rad = (ang * Math.PI) / 180;
    const spot = `${Math.round(50 - 32 * Math.sin(rad))}% ${Math.round(50 + 32 * Math.cos(rad))}%`;
    const g = (a, b) =>
      ({
        radial: `radial-gradient(circle at ${spot}, ${a}, ${b} 88%)`,
        conic: `conic-gradient(from ${ang}deg at 50% 50%, ${a}, ${b}, ${a})`,
        diamond: `linear-gradient(${ang}deg, ${a} 0%, ${b} 50%, ${a} 100%)`,
      })[c.gradient_type] || `linear-gradient(${ang}deg, ${a}, ${b})`;
    const grad = g("var(--c1)", "var(--c2)");
    const gridCols = cols
      ? this._spread() && cols > 1
        ? `grid-template-columns:repeat(${cols}, ${m.cellW}px); column-gap:0; row-gap:${m.gap}px;`
        : `grid-template-columns:repeat(${cols}, minmax(0, 1fr)); column-gap:0; row-gap:${m.gap}px;`
      : this._spread() || c.pages
        ? `grid-template-columns:repeat(auto-fill, ${m.cellW}px); gap:${m.gap}px;`
        : `grid-template-columns:repeat(auto-fit, ${m.cellW}px); gap:${m.gap}px;`;
    const maxCols = this._maxCols();
    const sd = m.side;
    const side = { start: `${pad}px auto ${pad}px ${sd}px`, end: `${pad}px ${sd}px ${pad}px auto` }[c.align] || `${pad}px auto`;
    const gridBox = maxCols
      ? `width:min(calc(100% - ${2 * sd}px), ${maxCols * m.cellW + (maxCols - 1) * m.gap}px);margin:${side};`
      : `margin:${pad}px ${sd}px;`;

    const press = c.press_animation;
    const scaleT = press === "spring" ? ".4s cubic-bezier(.2,1.7,.4,1)" : ".18s cubic-bezier(.3,.7,.4,1.4)";
    const T = `translate .25s cubic-bezier(.3,.7,.4,1.4), scale ${scaleT}, rotate .25s ease, filter .2s ease, opacity .2s ease`;

    const D3 = "--ish:var(--ish3d);";
    const STYLE = {
      gradient: `.s-gradient{background:var(--grad);
        box-shadow:inset 0 2px 3px -1px rgba(var(--hi),.35),inset 0 -2px 3px -1px rgba(var(--lo),.3),
                   ${sh("0 1px 2px rgba(var(--dp),.22),0 6px 12px -6px rgba(var(--dp),.5)")}}`,
      flat: `.s-flat{background:var(--c1);box-shadow:${sh("0 1px 2px rgba(var(--dp),.25),0 4px 8px -5px rgba(var(--dp),.35)")}}`,

      glossy: `.s-glossy{${D3}background:var(--grad);
        box-shadow:inset 0 3px 4px -2px rgba(var(--hi),.5),inset 0 -4px 6px -2px rgba(var(--lo),.6),
                   ${sh("0 1px 2px rgba(var(--dp),.35),0 5px 8px -3px rgba(var(--dp),.4),0 13px 16px -9px rgba(var(--dp),.5)")}}
        .s-glossy::before{content:"";position:absolute;left:5%;right:5%;top:3%;height:48%;pointer-events:none;
        border-radius:40% 40% 50% 50%/30% 30% 60% 60%;filter:blur(.4px);
        background:linear-gradient(180deg,rgba(255,255,255,.5),rgba(255,255,255,.06))}`,

      depth: `.s-depth{${D3}background:var(--grad);
        box-shadow:inset 0 2px 3px -1px rgba(var(--hi),.55),inset 0 -3px 4px -1px rgba(var(--lo),.55),
                   ${sh("0 1px 2px rgba(var(--dp),.3),0 4px 7px -2px rgba(var(--dp),.38),0 12px 16px -9px rgba(var(--dp),.5)")}}`,

      pillow: `.s-pillow{${D3}background:radial-gradient(120% 110% at 30% 14%,rgb(var(--hi)) 0%,var(--c1) 30%,var(--c2) 88%);
        box-shadow:inset 3px 4px 6px -2px rgba(var(--hi),.6),inset -3px -7px 10px -3px rgba(var(--lo),.75),
                   ${sh("0 2px 3px rgba(var(--dp),.3),0 11px 14px -6px rgba(var(--dp),.5)")}}
        .s-pillow::before{content:"";position:absolute;left:14%;top:9%;width:40%;height:22%;border-radius:50%;pointer-events:none;
        transform:rotate(-20deg);filter:blur(1.5px);background:radial-gradient(ellipse,rgba(255,255,255,.85),rgba(255,255,255,0) 70%)}`,

      sphere: `.s-sphere{${D3}border-radius:50%;
        background:radial-gradient(circle at 34% 26%,rgb(var(--hi)) 0%,var(--c1) 24%,var(--c2) 66%,rgb(var(--lo)) 100%);
        box-shadow:inset -3px -6px 10px rgba(var(--dp),.4),inset 3px 4px 6px -2px rgba(var(--hi),.45),
                   ${sh("0 3px 4px rgba(var(--dp),.28),0 12px 14px -6px rgba(var(--dp),.5)")}}
        .s-sphere::before{content:"";position:absolute;left:18%;top:10%;width:36%;height:20%;border-radius:50%;pointer-events:none;
        transform:rotate(-24deg);filter:blur(1.5px);background:radial-gradient(ellipse,rgba(255,255,255,.85),rgba(255,255,255,0) 70%)}`,

      dome: `.s-dome{${D3}background:radial-gradient(130% 120% at 50% 0%,rgb(var(--hi)) 0%,var(--c1) 34%,var(--c2) 74%,rgb(var(--lo)) 100%);
        box-shadow:inset 0 -6px 10px -4px rgba(var(--dp),.5),inset 0 4px 6px -3px rgba(var(--hi),.45),
                   ${sh("0 2px 3px rgba(var(--dp),.28),0 10px 14px -6px rgba(var(--dp),.5)")}}
        .s-dome::before{content:"";position:absolute;left:18%;right:18%;top:6%;height:30%;border-radius:50%;pointer-events:none;
        filter:blur(1px);background:radial-gradient(ellipse at 50% 30%,rgba(255,255,255,.6),rgba(255,255,255,0) 72%)}`,

      emboss: `.s-emboss{${D3}background:var(--grad);
        box-shadow:inset 3px 3px 6px -2px rgba(var(--hi),.55),inset -3px -3px 6px -2px rgba(var(--lo),.6),
                   ${sh("4px 6px 12px -4px rgba(var(--dp),.5),-2px -2px 6px -3px rgba(255,255,255,.18)")}}`,

      gummy: `.s-gummy{${D3}
        background:radial-gradient(90% 70% at 50% 105%,rgba(var(--hi),.5),transparent 70%),
                   linear-gradient(180deg,rgba(var(--t1),.94),rgba(var(--t2),.96));
        box-shadow:inset 0 -4px 8px -2px rgba(var(--lo),.5),inset 0 4px 8px -3px rgba(var(--hi),.55),
                   ${sh("0 2px 3px rgba(var(--dp),.25),0 8px 14px -6px rgba(var(--mid),.65)")}}
        .s-gummy::before{content:"";position:absolute;left:16%;top:8%;width:34%;height:18%;border-radius:50%;pointer-events:none;
        filter:blur(1px);background:radial-gradient(ellipse,rgba(255,255,255,.75),rgba(255,255,255,0) 70%)}`,

      plastic: `.s-plastic{${D3}background:linear-gradient(180deg,rgba(var(--hi),.35) 0%,rgba(var(--hi),0) 40%),var(--grad);
        box-shadow:inset 0 -3px 5px -2px rgba(var(--lo),.45),inset 0 2px 5px -2px rgba(var(--hi),.35),
                   ${sh("0 1px 2px rgba(var(--dp),.3),0 6px 10px -5px rgba(var(--dp),.45)")}}`,

      key: `.s-key{${D3}background:var(--grad);transition:${T},box-shadow .12s ease;
        box-shadow:inset 0 2px 3px -1px rgba(var(--hi),.45),inset 0 -3px 4px -2px rgba(var(--lo),.4),
                   0 3px 0 rgb(var(--lo)),0 4px 1px rgba(var(--lo),.8),${sh("0 11px 10px -3px rgba(var(--dp),.45)")}}`,

      stack: `.s-stack{${D3}background:var(--grad);
        box-shadow:inset 0 2px 3px -1px rgba(var(--hi),.5),inset 0 -2px 3px -1px rgba(var(--lo),.35),
                   0 4px 0 -1px rgb(var(--mid)),0 9px 0 -3px rgb(var(--lo)),${sh("0 15px 12px -9px rgba(var(--dp),.5)")}}`,

      inset: `.s-inset{--ic:var(--c2);${D3}
        background:linear-gradient(180deg,rgba(var(--lo),.3),rgba(var(--mid),.12)),var(--card-background-color,#fff);
        box-shadow:inset 0 3px 7px rgba(var(--dp),.42),inset 0 -1px 3px rgba(var(--hi),.15),${sh("0 1px 2px rgba(255,255,255,.18)")}}`,

      glass: `.s-glass{
        background:linear-gradient(180deg,rgba(255,255,255,.26),rgba(255,255,255,0) 55%),${g("rgba(var(--t1),.86)", "rgba(var(--t2),.8)")};
        backdrop-filter:blur(12px) saturate(170%);-webkit-backdrop-filter:blur(12px) saturate(170%);
        box-shadow:inset 0 2px 4px -1px rgba(255,255,255,.4),inset 0 0 6px rgba(255,255,255,.12),
                   ${sh("0 1px 2px rgba(var(--dp),.2),0 8px 14px -7px rgba(var(--dp),.5)")}}`,
      liquid: `.s-liquid{
        background:radial-gradient(120% 70% at 50% -12%,rgba(255,255,255,.45),rgba(255,255,255,0) 62%),
                   radial-gradient(90% 60% at 50% 115%,rgba(var(--hi),.55) 0%,transparent 70%),${g("rgba(var(--t1),.78)", "rgba(var(--t2),.7)")};
        backdrop-filter:blur(10px) saturate(190%) brightness(1.1);-webkit-backdrop-filter:blur(10px) saturate(190%) brightness(1.1);
        box-shadow:inset 2px 2px 4px -1px rgba(255,255,255,.55),inset -2px -2px 4px -1px rgba(255,255,255,.2),inset 0 0 12px rgba(255,255,255,.15),
                   ${sh("0 10px 20px -10px rgba(var(--dp),.5),0 2px 4px -2px rgba(var(--dp),.25)")}}`,
      liquid_tint: `.s-liquid_tint{
        background:radial-gradient(120% 70% at 50% -12%,rgba(255,255,255,.38),rgba(255,255,255,0) 60%),
                   radial-gradient(90% 60% at 60% 115%,rgba(var(--hi),.65) 0%,transparent 70%),${g("rgba(var(--t1),.92)", "rgba(var(--t2),.86)")};
        backdrop-filter:blur(10px) saturate(190%) brightness(1.08);-webkit-backdrop-filter:blur(10px) saturate(190%) brightness(1.08);
        box-shadow:inset 2px 2px 4px -1px rgba(255,255,255,.45),inset -2px -2px 4px -1px rgba(255,255,255,.18),inset 0 0 12px rgba(255,255,255,.12),
                   ${sh("0 10px 20px -10px rgba(var(--dp),.5),0 2px 4px -2px rgba(var(--dp),.25)")}}`,
      tinted: `.s-tinted{--ic:var(--c2);background:${g("var(--tint)", "var(--tint2)")};
        box-shadow:inset 0 2px 3px -1px rgba(255,255,255,.5),inset 0 -2px 3px -1px rgba(var(--mid),.15),
                   ${sh("0 1px 2px rgba(var(--dp),.15),0 6px 10px -6px rgba(var(--dp),.35)")}}`,
      light: `.s-light{background:linear-gradient(180deg,#fff,#eceef2);
        box-shadow:inset 0 2px 3px -1px #fff,inset 0 -2px 3px -1px rgba(0,0,0,.07),${sh("0 1px 2px rgba(0,0,0,.12),0 6px 12px -6px rgba(var(--dp),.35)")}}
        .s-light ha-icon{color:var(--app-ic,var(--main))}`,
      dark: `.s-dark{background:linear-gradient(180deg,#2d3037,#181a1f);
        box-shadow:inset 0 2px 3px -1px rgba(255,255,255,.12),inset 0 -2px 3px -1px rgba(0,0,0,.3),${sh("0 7px 12px -6px rgba(0,0,0,.6)")}}
        .s-dark ha-icon{color:var(--app-ic,var(--main))}`,
      minimal: `.s-minimal{--ic:var(--c1);background:none;box-shadow:none;overflow:visible;border-color:transparent}
        .s-minimal ha-icon{--mdc-icon-size:${m.minimalIcon}px}`,
    };

    const parts = [];
    const add = (s) => s && parts.push(s);

    add(`:host{display:block}
      ha-card{${c.card_background ? "" : "background:none;box-shadow:none;border:none;"}overflow:hidden}
      .pages{display:flex;position:relative}
      .page{flex:0 0 100%;min-width:0;box-sizing:border-box}
      .grid{display:grid;${gridCols}${gridBox}justify-items:center;justify-content:${justify};${c.icon_color ? `--glob-ic:${css(c.icon_color)};` : ""}}
      .empty{text-align:center;color:var(--secondary-text-color);font-size:14px;margin:-4px ${m.side}px ${pad}px}
      .empty[hidden],.dots[hidden]{display:none}`);

    if (c.title) {
      add(`.title{padding:${pad}px ${pad}px 0;font-size:${c.title_size ? `${num(c.title_size, 20)}px` : "var(--ha-card-header-font-size,20px)"};
        font-weight:500;text-align:${{ start: "left", center: "center", end: "right" }[c.title_align] || "left"};
        color:${css(c.title_color) || "var(--primary-text-color)"}}`);
    }

    if (c.pages) {
      add(`.pages.paged{gap:${Math.max(0, num(c.page_gap, 32))}px;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;overscroll-behavior-x:contain;cursor:grab}
        .pages.paged::-webkit-scrollbar{display:none}
        .pages.paged.dragging{scroll-snap-type:none;cursor:grabbing;user-select:none;-webkit-user-select:none}
        .pages.paged.dragging .app{pointer-events:none}
        .page{scroll-snap-align:start;scroll-snap-stop:always;overflow:clip;contain:paint;-webkit-clip-path:inset(0);clip-path:inset(0)}
        .dots{display:flex;justify-content:center;align-items:center;gap:8px;padding:0 0 ${Math.max(10, pad)}px}
        .dot{width:8px;height:8px;padding:0;border:none;border-radius:4px;cursor:pointer;flex:none;
          background:var(--divider-color,rgba(127,127,127,.4));transition:width .25s ease,background-color .25s ease}
        .dot.active{width:20px;background:${css(c.dots_color) || "var(--primary-color)"}}`);
    }

    if (c.search) {
      add(`.search{margin:${pad}px ${m.side}px 0;display:flex;align-items:center;gap:8px;height:40px;padding:0 8px 0 12px;box-sizing:border-box;
          border-radius:20px;color:var(--secondary-text-color);cursor:text;background:rgba(127,127,127,.12);
          box-shadow:inset 0 0 0 1px rgba(127,127,127,.15);transition:box-shadow .2s ease}
        .search:focus-within{box-shadow:inset 0 0 0 2px var(--primary-color)}
        .search ha-icon{--mdc-icon-size:20px;width:20px;height:20px;color:inherit;flex:none}
        .search .clear ha-icon{--mdc-icon-size:18px;width:18px;height:18px}
        .search input{flex:1;min-width:0;height:100%;border:none;outline:none;background:none;padding:0;font:inherit;font-size:15px;color:var(--primary-text-color)}
        .search input::placeholder{color:var(--secondary-text-color);opacity:1}
        .search input::-webkit-search-cancel-button{display:none}
        .search .clear{display:none;align-items:center;justify-content:center;width:28px;height:28px;padding:0;border:none;
          border-radius:50%;background:none;color:inherit;cursor:pointer}
        .search .clear:hover{background:rgba(127,127,127,.2)}
        .search.has .clear{display:flex}
        .searching .app.first .badge{outline:2px solid var(--primary-color);outline-offset:3px}`);
    }
    if (this._sections.length) {
      add(`.no-apps .pages,.no-apps .dots{display:none}
        .sec-title{padding:0 8px;font-size:13px;font-weight:600;color:var(--secondary-text-color);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
        .apps-title{margin:${pad}px ${m.side}px 0}
        .results{margin:0 ${m.side}px ${pad}px}
        .no-apps .results{margin-top:${pad}px}
        .results[hidden]{display:none}
        .results .sec-title:not(:first-child){margin-top:16px}
        .list{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,280px),1fr));gap:2px 12px;margin-top:4px}
        .res{display:flex;align-items:center;min-width:0;border-radius:12px;transition:background-color .15s ease}
        .results button{border:none;background:none;margin:0;font:inherit;color:inherit;cursor:pointer;outline:none;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
        .res .main{flex:1;min-width:0;display:flex;align-items:center;gap:12px;min-height:52px;padding:6px 8px;box-sizing:border-box;border-radius:inherit;text-align:left}
        .res .ico{flex:none;width:36px;height:36px;border-radius:10px;display:flex;align-items:center;justify-content:center;overflow:hidden;
          background:rgba(127,127,127,.12);color:var(--state-icon-color,var(--secondary-text-color));--mdc-icon-size:22px}
        .res.on .ico{color:var(--res-on,var(--state-active-color,#ffc107))}
        .results ha-icon,.results ha-state-icon,.results ha-domain-icon{--mdc-icon-size:22px;display:flex;color:inherit;filter:none}
        .results img{width:26px;height:26px;filter:none}
        .results img.pic{width:100%;height:100%;object-fit:cover}
        .res .txt{flex:1;min-width:0;display:flex;flex-direction:column}
        .res .l1,.res .l2,.res .st{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
        .res .l1{font-size:14px;line-height:20px;color:var(--primary-text-color)}
        .res .l2{font-size:12px;line-height:16px;color:var(--secondary-text-color)}
        .res .l2:empty,.res .st:empty{display:none}
        .res .l2.answer{white-space:pre-wrap;overflow:visible;font-size:14px;line-height:20px;color:var(--primary-text-color);user-select:text;-webkit-user-select:text}
        .res .st{flex:none;max-width:40%;font-size:13px;color:var(--secondary-text-color)}
        .res .ctl{flex:none;width:40px;height:40px;padding:0;margin-right:4px;border-radius:50%;display:flex;align-items:center;justify-content:center;color:var(--secondary-text-color)}
        .res.on .ctl{color:var(--primary-color)}
        .res.unavail{opacity:.55}
        .res .ctl[hidden]{display:none}
        .results .more{margin-top:4px;padding:8px;font-size:13px;font-weight:500;color:var(--primary-color);border-radius:8px}
        .no-apps .res.first{box-shadow:inset 0 0 0 2px var(--primary-color)}
        .results button:focus-visible{box-shadow:inset 0 0 0 2px var(--primary-color)}
        @media (hover:hover){.res .main:hover,.res .ctl:hover,.results .more:hover{background:rgba(127,127,127,.1)}}`);
    }
    add(`.app.filtered{display:none}`);

    add(`.app{display:flex;flex-direction:column;align-items:center;gap:${m.labelGap}px;width:100%;min-width:0;contain:layout style;
        cursor:pointer;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;
        -webkit-tap-highlight-color:transparent;outline:none;touch-action:manipulation}
      .wrap{position:relative;flex:none}
      .badge{--ic:#fff;--grad:${grad};
        --ish:${ishFlat};--ish3d:${ish3d};
        position:relative;width:${m.badge}px;height:${m.badge}px;border-radius:${radius};
        display:flex;align-items:center;justify-content:center;overflow:hidden;box-sizing:border-box;
        ${border ? `border:${border}px solid ${css(c.badge_border_color) || "rgba(255,255,255,.35)"};` : ""}
        transition:${T}}
      .app:focus-visible .badge{outline:2px solid var(--primary-color);outline-offset:3px}`);

    for (const name of used) add(STYLE[name]);
    if (c.shine) {
      const a = clamp(num(c.shine_strength, 25) / 100).toFixed(2);
      add(`.badge::after{content:"";position:absolute;inset:0;pointer-events:none;border-radius:inherit;
          background:linear-gradient(180deg,rgba(255,255,255,${a}) 0%,rgba(255,255,255,${(a * 0.35).toFixed(2)}) 45%,rgba(255,255,255,0) 60%)}
        .s-minimal::after{content:none}`);
    }

    add(this._animStyles(T));
    add(this._appearStyles());

    add(`ha-icon{--mdc-icon-size:${m.icon}px;display:flex;position:relative;z-index:1;color:var(--app-ic,var(--glob-ic,var(--ic)));
        ${c.icon_shadow === "none" ? "" : "filter:var(--ish);"}}
      img{width:${m.image}px;height:${m.image}px;max-width:100%;max-height:100%;object-fit:contain;position:relative;z-index:1;
        ${c.icon_shadow === "none" ? "" : "filter:var(--ish);"}}
      img.cover{width:100%;height:100%;object-fit:cover;filter:none}`);
    if (hasNotify) {
      const out = Math.min(6, m.side), outDot = Math.min(3, m.side);
      add(`.notify{position:absolute;top:-6px;right:-${out}px;z-index:2;min-width:20px;height:20px;padding:0 6px;box-sizing:border-box;
          border-radius:10px;background:var(--notify-color,#ff3b30);color:#fff;font-size:11px;font-weight:600;
          display:none;align-items:center;justify-content:center;line-height:1;
          box-shadow:0 0 0 2px var(--card-background-color,#fff),0 2px 4px rgba(0,0,0,.3)}
        .notify.dot{min-width:12px;width:12px;height:12px;padding:0;top:-3px;right:-${outDot}px}
        .notify.show{display:flex;animation:lc-pop .25s cubic-bezier(.3,.7,.4,1.6)}
        @keyframes lc-pop{from{transform:scale(0)}to{transform:scale(1)}}`);
    }
    if (hasEntity) {
      add(`.indicator{position:absolute;left:50%;bottom:-6px;width:4px;height:4px;margin-left:-2px;border-radius:50%;
          background:${css(c.indicator_color) || "var(--primary-text-color)"};opacity:0;transition:opacity .2s ease}
        .app.active .indicator{opacity:${c.indicator_color ? 1 : 0.7}}
        .app.unavail .badge{filter:grayscale(1);opacity:.45}`);
    }

    if (c.show_names) {
      const lines = overflow === "wrap" ? 2 : 1;
      add(`.name{font-size:${clamp(num(c.name_size, 12), 6, 48)}px;line-height:${m.lineH}px;height:${m.lineH * lines}px;width:calc(100% + 16px);margin:0 -8px;text-align:center;
          overflow:hidden;contain:paint;color:${css(c.name_color) || "var(--primary-text-color)"};
          ${c.name_weight ? `font-weight:${num(c.name_weight, 400)};` : ""}
          ${["uppercase", "lowercase", "capitalize"].includes(c.name_transform) ? `text-transform:${c.name_transform};letter-spacing:.02em;` : ""}
          ${c.name_shadow ? `text-shadow:0 1px ${Math.max(0, num(c.name_shadow_blur, 3))}px ${css(c.name_shadow_color) || "rgba(0,0,0,.65)"};` : ""}}
        .track,.t{display:inline-block;white-space:nowrap}
        .track{max-width:100%}
        .edge-l .name,.edge-r .name{width:100%;margin:0}`);
      if (overflow === "wrap") {
        add(`.track,.t{display:block;white-space:normal}
          .t{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere}`);
      } else if (overflow === "ellipsis") {
        add(`.track,.t{display:block;overflow:hidden;text-overflow:ellipsis}`);
      } else {
        add(`.t.clone{display:none;padding-left:24px}
          .marquee{text-align:left;-webkit-mask-image:linear-gradient(90deg,transparent,#000 6%,#000 94%,transparent);
            mask-image:linear-gradient(90deg,transparent,#000 6%,#000 94%,transparent)}
          .marquee .track{max-width:none;animation:lc-marquee var(--dur,8s) linear infinite;will-change:transform}
          .marquee .t.clone{display:inline-block}
          .offscreen .marquee .track{animation-play-state:paused}
          .paged .page:not(.current) .marquee .track{animation:none;transform:none}
          @keyframes lc-marquee{from{transform:translateX(0)}to{transform:translateX(calc(-1 * var(--dist)))}}
          @media (prefers-reduced-motion:reduce){
            .marquee{-webkit-mask-image:none;mask-image:none;text-align:center}
            .marquee .track{animation:none;max-width:100%;overflow:hidden;text-overflow:ellipsis}
            .marquee .t.clone{display:none}}`);
      }
    }

    let out = parts.join("\n").replace(/\n\s+/g, "\n");
    if (c.lite_mode) out = out.replace(/(-webkit-)?backdrop-filter:[^;}]*;?/g, "");
    return out;
  }

  _animStyles() {
    const c = this._config;
    const out = [];
    const h = c.hover_animation, p = c.press_animation;
    const hover = {
      lift: ".app:hover .badge{translate:0 -3px}",
      grow: ".app:hover .badge{scale:1.08}",
      tilt: `.app:hover .badge{transform:perspective(${num(c.badge_size, 60) * 4}px) rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg));scale:1.05}`,
      glow: ".app:hover .badge{translate:0 -1px;filter:drop-shadow(0 0 10px rgba(var(--mid),.85))}",
      wiggle: ".app:hover .badge{animation:lc-wiggle .45s ease}@keyframes lc-wiggle{0%,100%{rotate:0deg}25%{rotate:-7deg}50%{rotate:5deg}75%{rotate:-3deg}}",
      float: ".app:hover .badge{animation:lc-float 1.8s ease-in-out infinite}.offscreen .badge{animation-play-state:paused}@keyframes lc-float{0%,100%{translate:0 0}50%{translate:0 -5px}}",
    }[h];
    if (hover) out.push(`@media (hover:hover){${hover}}`);
    const press = {
      shrink: ".app.pressed .badge{scale:.88;filter:brightness(.92)}",
      push: ".app.pressed .badge{translate:0 3px;scale:.95;filter:brightness(.94)}",
      spring: ".app.pressed .badge{scale:.8}",
      jelly: ".app.tapped .badge{animation:lc-jelly .5s ease}@keyframes lc-jelly{0%{scale:1}30%{scale:1.16 .84}50%{scale:.9 1.1}70%{scale:1.05 .95}100%{scale:1}}",
      ripple: `.app.pressed .badge{scale:.94}
        .app.tapped .wrap::after{content:"";position:absolute;inset:0;border-radius:${this._radius()};pointer-events:none;animation:lc-ripple .6s ease-out}
        @keyframes lc-ripple{0%{box-shadow:0 0 0 0 rgba(var(--mid),.7)}100%{box-shadow:0 0 0 16px rgba(var(--mid),0)}}`,
    }[p];
    if (press) {
      out.push(press);
      out.push(`.app.pressed .s-key{translate:0 3px;scale:1;
          box-shadow:inset 0 2px 3px -1px rgba(var(--hi),.35),inset 0 -2px 3px -2px rgba(var(--lo),.35),0 1px 0 rgb(var(--lo))}
        .app.pressed .s-stack{translate:0 3px;scale:1}
        .app.pressed .s-inset{scale:.97}`);
    }
    out.push("@media (prefers-reduced-motion:reduce){.badge{animation:none!important}}");
    return out.join("\n");
  }

  _render() {
    const c = this._config;
    if (!c) return;
    if (!this.shadowRoot) this.attachShadow({ mode: "open" });

    const styleTag = adoptStyles(this.shadowRoot, this._styles());
    this.shadowRoot.innerHTML = `${styleTag}
      <ha-card>
        ${c.title ? `<div class="title"></div>` : ""}
        ${c.search ? `<label class="search"><ha-icon icon="mdi:magnify"></ha-icon>
          <input type="search" autocomplete="off" spellcheck="false" enterkeyhint="go">
          <button class="clear" title="Clear"><ha-icon icon="mdi:close"></ha-icon></button></label>` : ""}
        ${this._sections.length ? `<div class="sec-title apps-title" hidden></div>` : ""}
        <div class="pages${c.pages ? " paged" : ""}"><div class="page"><div class="grid"></div></div></div>
        <div class="dots" hidden></div>
        ${this._sections.length ? `<div class="results" hidden></div>` : ""}
        <div class="empty" hidden>${this._sections.length ? "Nothing found" : "No apps found"}</div>
      </ha-card>`;
    if (this._offscreen) this.shadowRoot.querySelector("ha-card").classList.add("offscreen");
    if (c.title) this.shadowRoot.querySelector(".title").textContent = c.title;
    if (this._sections.length) this.shadowRoot.querySelector(".apps-title").textContent = c.search_apps_title;

    const gridEl = this.shadowRoot.querySelector(".grid");
    const style = styleName(c.badge_style);
    const frag = document.createDocumentFragment();
    this._els = [];
    this._byEl = new WeakMap();
    this._bindGrid(this.shadowRoot.querySelector(".pages"));

    const apps = c.sort === "name"
      ? [...c.apps].sort((a, b) => String(a.name || "").localeCompare(String(b.name || ""), undefined, { sensitivity: "base", numeric: true }))
      : c.apps;
    apps.forEach((app) => {
      if (!this._visible(app)) return;
      const el = document.createElement("div");
      el.className = "app";
      el.tabIndex = 0;
      el.title = app.name || "";
      el.setAttribute("role", "button");
      el.setAttribute("aria-label", app.name || "app");

      const wrap = document.createElement("div");
      wrap.className = "wrap";
      const badge = document.createElement("div");
      badge.className = `badge s-${styleName(app.badge_style, style)}`;
      const colors = appColors(app);
      const setColors = (cc) => applyPalette(el, cc);
      setColors(colors || PRESETS.blue);

      const src = imageOf(app);
      if (src) {
        const img = document.createElement("img");
        img.alt = "";
        img.draggable = false;
        img.decoding = "async";
        img.loading = "lazy";
        img.src = src;
        if (app.fill === true || app.image_fill === true) {
          img.className = "cover";
          badge.style.background = "none";
        }
        if (!colors && c.logo_colors && app.auto_color !== false) extractColors(src).then((cc) => cc && setColors(cc));
        badge.appendChild(img);
      } else if (app.icon) {
        const ic = document.createElement("ha-icon");
        ic.setAttribute("icon", app.icon);
        if (app.icon_color) ic.style.setProperty("--app-ic", css(app.icon_color));
        badge.appendChild(ic);
      }
      wrap.appendChild(badge);

      const notify = c.notifications && hasNotifyConfig(app) ? document.createElement("div") : null;
      if (notify) {
        notify.className = "notify";
        if (app.notify_color) notify.style.setProperty("--notify-color", css(app.notify_color));
        if (app.notify_text !== undefined && app.notify_text !== "" && !app.notify_entity) {
          notify.textContent = String(app.notify_text);
          notify.classList.add("show");
        }
        wrap.appendChild(notify);
      }

      if (c.entity_states && c.active_indicator && app.entity) {
        const ind = document.createElement("div");
        ind.className = "indicator";
        wrap.appendChild(ind);
      }
      el.appendChild(wrap);

      if (c.show_names) {
        const n = document.createElement("div");
        n.className = "name";
        const track = document.createElement("span");
        track.className = "track";
        const t = document.createElement("span");
        t.className = "t";
        t.textContent = app.name || "";
        const clone = t.cloneNode(true);
        clone.classList.add("clone");
        clone.setAttribute("aria-hidden", "true");
        track.append(t, clone);
        n.appendChild(track);
        el.appendChild(n);
      }

      frag.appendChild(el);
      const item = { app, el, notify, haystack: normalize([app.name, ...keywordList(app.keywords)].filter(Boolean).join(" ")), timer: 0, held: false, tapTimer: 0 };
      this._byEl.set(el, item);
      this._els.push(item);
    });

    gridEl.appendChild(frag);
    this._dynamic = this._els.some((x) => (c.entity_states && x.app.entity) || (c.notifications && x.app.notify_entity) || x.app.show_entity);
    this._page = Math.min(this._page || 0, 999);
    this._setupSearch();
    this._paginate();
    this._update(true);
    this._maybeAppear();
    this._scheduleLayout();
    this._hookFonts();
  }

  _update(force) {
    if (!this._hass || !this._els || !this._dynamic) return;
    const states = this._hass.states;
    let visibilityChanged = false;
    for (const item of this._els) {
      const { app, el, notify } = item;
      const nst = notify && app.notify_entity ? states[app.notify_entity] : undefined;
      const est = this._config.entity_states && app.entity ? states[app.entity] : undefined;
      const sst = app.show_entity ? states[app.show_entity] : undefined;
      if (!force && item.nst === nst && item.est === est && item.sst === sst) continue;
      item.nst = nst;
      item.est = est;
      item.sst = sst;
      if (app.show_entity) {
        const hide = !stateMatches(sst ? sst.state : "unavailable", app.show_state);
        if (hide !== !!item.condHidden) {
          item.condHidden = hide;
          visibilityChanged = true;
        }
      }
      if (notify && app.notify_entity) {
        const st = nst;
        const raw = st && app.notify_attribute ? st.attributes && st.attributes[app.notify_attribute] : st && st.state;
        const s = raw === undefined || raw === null ? "" : String(raw);
        const n = Number(s);
        let text = null;
        if (s !== "" && !isNaN(n)) text = n > 0 ? (n > 99 ? "99+" : String(Math.max(1, Math.round(n)))) : null;
        else if (["on", "true", "problem", "home", "open", "unlocked"].includes(s.toLowerCase())) text = "";
        notify.classList.toggle("show", text !== null);
        notify.classList.toggle("dot", text === "");
        notify.textContent = text || "";
      }
      if (this._config.entity_states && app.entity) {
        const st = est;
        const s = st ? String(st.state) : "unavailable";
        const active = app.active_states
          ? stateMatches(s, app.active_states)
          : !INACTIVE_STATES.includes(s) && !(Number(s) === 0 && s.trim() !== "" && !isNaN(Number(s)));
        el.classList.toggle("active", active);
        el.classList.toggle("unavail", this._config.dim_unavailable && (s === "unavailable" || !st));
      }
    }
    if (visibilityChanged) this._filter(this._query || "");
  }

  _cancelPress(el) {
    const item = this._byEl && this._byEl.get(el);
    if (!item) return;
    clearTimeout(item.timer);
    el.classList.remove("pressed");
  }

  _bindGrid(root) {
    const itemOf = (e) => {
      const el = e.target && e.target.closest ? e.target.closest(".app") : null;
      return el ? this._byEl.get(el) : null;
    };
    const has = (item, k) => this._config.gestures && item.app[k] && item.app[k].action && item.app[k].action !== "none";
    const tapped = (el) => {
      el.classList.remove("tapped");
      void el.offsetWidth;
      el.classList.add("tapped");
    };

    root.addEventListener("pointerdown", (e) => {
      if (e.button) return;
      const item = itemOf(e);
      if (!item) return;
      item.held = false;
      item.el.classList.add("pressed");
      if (has(item, "hold_action")) {
        item.timer = setTimeout(() => {
          item.held = true;
          item.el.classList.remove("pressed");
          this._act(item.app, "hold");
        }, 500);
      }
    });
    for (const type of ["pointerup", "pointercancel"]) {
      root.addEventListener(type, (e) => {
        const item = itemOf(e);
        if (item) this._cancelPress(item.el);
      });
    }
    root.addEventListener("pointerout", (e) => {
      const item = itemOf(e);
      if (item && !item.el.contains(e.relatedTarget)) {
        this._cancelPress(item.el);
        if (this._config.hover_animation === "tilt") {
          const badge = item.el.querySelector(".badge");
          badge.style.removeProperty("--rx");
          badge.style.removeProperty("--ry");
        }
      }
    });
    root.addEventListener("contextmenu", (e) => {
      const item = itemOf(e);
      if (item && has(item, "hold_action")) e.preventDefault();
    });

    if (this._config.hover_animation === "tilt") {
      root.addEventListener("pointermove", (e) => {
        if (e.pointerType !== "mouse") return;
        const item = itemOf(e);
        if (!item) return;
        const badge = item.badge || (item.badge = item.el.querySelector(".badge"));
        const r = badge.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        badge.style.setProperty("--ry", `${(x * 22).toFixed(1)}deg`);
        badge.style.setProperty("--rx", `${(-y * 22).toFixed(1)}deg`);
      });
    }

    root.addEventListener("animationend", (e) => {
      const item = itemOf(e);
      if (item) item.el.classList.remove("tapped");
    });

    root.addEventListener("click", (e) => {
      const item = itemOf(e);
      if (!item) return;
      if (item.held) {
        item.held = false;
        return;
      }
      tapped(item.el);
      if (has(item, "double_tap_action")) {
        if (item.tapTimer) {
          clearTimeout(item.tapTimer);
          item.tapTimer = 0;
          this._act(item.app, "double_tap");
        } else {
          item.tapTimer = setTimeout(() => {
            item.tapTimer = 0;
            this._act(item.app, "tap");
          }, 250);
        }
      } else this._act(item.app, "tap");
    });

    root.addEventListener("keydown", (e) => {
      const item = itemOf(e);
      if (!item) return;
      if (e.key === "Escape" && this._query) {
        this._clearSearch();
        this._searchInput.focus();
      } else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        if (e.repeat) return;
        tapped(item.el);
        this._act(item.app, "tap");
      } else if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(e.key)) {
        e.preventDefault();
        this._moveFocus(item.el, e.key);
      }
    });
  }

  _moveFocus(el, key) {
    const list = this._els.map((x) => x.el).filter((e) => e.parentElement === el.parentElement && !e.classList.contains("filtered"));
    const i = list.indexOf(el);
    if (i < 0) return;
    const top = list[0].offsetTop;
    let cols = list.findIndex((e) => e.offsetTop !== top);
    if (cols < 0) cols = list.length;
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -cols, ArrowDown: cols, Home: -i, End: list.length - 1 - i }[key];
    const j = i + step;
    if (j < 0 && key === "ArrowUp" && this._searchInput) return this._searchInput.focus();
    if (key === "ArrowDown" && el.offsetTop === list[list.length - 1].offsetTop) {
      const result = this._resultButtons()[0];
      if (result) return result.focus();
    }
    const target = list[Math.max(0, Math.min(list.length - 1, j))];
    if (target) target.focus();
  }

  _resolve(app, kind) {
    if (kind !== "tap") return app[`${kind}_action`];
    if (app.tap_action) return app.tap_action;
    const path = app.path || app.navigation_path;
    if (path) {
      return hasScheme(path)
        ? { action: "url", url_path: path, new_tab: !!app.new_tab }
        : { action: "navigate", navigation_path: path, new_tab: !!app.new_tab };
    }
    if (app.entity) return { action: "more-info" };
    return null;
  }

  _act(app, kind) {
    const a = this._resolve(app, kind);
    if (!a || !a.action || a.action === "none") return;
    const user = this._hass && this._hass.user;
    const exempt = a.confirmation && Array.isArray(a.confirmation.exemptions) && a.confirmation.exemptions.some((x) => x && user && x.user === user.id);
    if (a.confirmation && !exempt) {
      const text = a.confirmation.text || `Are you sure you want to run "${app.name || a.action}"?`;
      if (!window.confirm(text)) return;
    }
    if (this._config.haptic) this._fire("haptic", kind === "hold" ? "medium" : "light");
    const entity = a.entity || app.entity;
    if (this._query && this._config.search_clear_after) this._clearSearch();

    switch (a.action) {
      case "navigate":
        this._navigate(a.navigation_path, a.new_tab, a.navigation_replace);
        return;
      case "url": {
        const url = safeUrl(a.url_path);
        if (!url) return a.url_path && this._warn(`opening "${a.url_path}" was blocked`);
        if (a.new_tab === false) window.location.href = url;
        else window.open(url, "_blank", "noopener,noreferrer");
        return;
      }
      case "more-info":
        if (entity) this._fire("hass-more-info", { entityId: entity });
        return;
      case "toggle":
        if (entity && this._hass) this._call("homeassistant", "toggle", { entity_id: entity });
        return;
      case "perform-action":
      case "call-service": {
        const svc = a.perform_action || a.service;
        if (!svc || !this._hass) return;
        const [domain, service] = String(svc).split(".", 2);
        if (!domain || !service) return this._warn(`"${svc}" is not a valid action`);
        this._call(domain, service, a.data || a.service_data || {}, a.target);
        return;
      }
      default:
        this._fire("hass-action", { config: { entity, tap_action: a }, action: "tap" });
    }
  }

  _navigate(to, newTab, replace) {
    const path = safePath(to);
    if (!path) return this._warn(`navigation to "${to}" was blocked`);
    if (newTab) {
      window.open(path, "_blank", "noopener");
      return;
    }
    if (replace) window.history.replaceState(null, "", path);
    else window.history.pushState(null, "", path);
    this._fire("location-changed", { replace: !!replace }, window);
  }

  async _call(domain, service, data, target) {
    try {
      await this._hass.callService(domain, service, data, target);
      return true;
    } catch (err) {
      this._warn((err && err.message) || err);
      return false;
    }
  }

  _warn(message) {
    this._fire("hass-notification", { message: `Launcher-Card: ${message}` });
  }

  _fire(type, detail, target = this) {
    target.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true }));
  }
}


const WHEEL = 192;
let wheelPolar = null;
const wheelImages = new Map();
function wheelImage(brightness) {
  const key = Math.round(brightness * 100);
  let img = wheelImages.get(key);
  if (img) return img;
  const n = WHEEL, R = n / 2;
  if (!wheelPolar) {
    const hue = new Float32Array(n * n), sat = new Float32Array(n * n), alpha = new Uint8ClampedArray(n * n);
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const dx = x - R + 0.5, dy = y - R + 0.5, d = Math.hypot(dx, dy), i = y * n + x;
        if (d > R) continue;
        let a = Math.atan2(dy, dx);
        if (a < 0) a += 2 * Math.PI;
        hue[i] = (a / (2 * Math.PI)) * 6;
        sat[i] = d / R;
        alpha[i] = Math.min(1, R - d) * 255;
      }
    }
    wheelPolar = { hue, sat, alpha };
  }
  const { hue, sat, alpha } = wheelPolar;
  const v = key / 100;
  img = new ImageData(n, n);
  const d = img.data;
  for (let i = 0, j = 0; i < n * n; i++, j += 4) {
    if (!alpha[i]) continue;
    const h = hue[i], s = sat[i], k = h | 0, fr = h - k;
    const p = v * (1 - s), q = v * (1 - s * fr), t = v * (1 - s * (1 - fr));
    let r, g, b;
    switch (k % 6) {
      case 0: r = v; g = t; b = p; break;
      case 1: r = q; g = v; b = p; break;
      case 2: r = p; g = v; b = t; break;
      case 3: r = p; g = q; b = v; break;
      case 4: r = t; g = p; b = v; break;
      default: r = v; g = p; b = q;
    }
    d[j] = r * 255; d[j + 1] = g * 255; d[j + 2] = b * 255; d[j + 3] = alpha[i];
  }
  if (wheelImages.size >= 12) wheelImages.delete(wheelImages.keys().next().value);
  wheelImages.set(key, img);
  return img;
}

class LauncherColorPicker extends HTMLElement {
  connectedCallback() {
    if (!this._io && typeof IntersectionObserver === "function") {
      this._io = new IntersectionObserver((entries) => {
        this._visible = entries[entries.length - 1].isIntersecting;
        if (this._visible && this._dirty) {
          this._dirty = false;
          this._drawWheel();
        }
      });
    }
    if (this._io) this._io.observe(this);
    else this._visible = true;
  }

  disconnectedCallback() {
    if (this._io) this._io.disconnect();
    this._visible = false;
  }

  constructor() {
    super();
    this._value = "";
    this._hsv = [0, 0, 1];
    this._drawnV = null;
    this.attachShadow({ mode: "open" }).innerHTML = `
      <style>
        :host { display:block; }
        .row { display:flex; align-items:center; gap:10px; min-height:40px; }
        .sw { width:32px; height:32px; border-radius:50%; flex:none; cursor:pointer; padding:0; position:relative;
              border:2px solid var(--card-background-color, #fff); box-shadow:0 0 0 1px var(--divider-color);
              background:repeating-conic-gradient(#ccc 0 25%, #fff 0 50%) 0 0/10px 10px; }
        .sw::after { content:""; position:absolute; inset:0; border-radius:50%; background:var(--sw, transparent); }
        .lbl { flex:1; min-width:0; font-size:14px; color:var(--primary-text-color); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
        .hex { width:96px; box-sizing:border-box; padding:6px 8px; font:13px monospace; border-radius:6px;
               border:1px solid var(--divider-color); background:var(--card-background-color, #fff); color:var(--primary-text-color); }
        .clr { border:none; background:none; cursor:pointer; color:var(--secondary-text-color); font-size:18px; width:28px; height:28px;
               border-radius:50%; padding:0; line-height:1; }
        .clr:hover { background:var(--secondary-background-color); }
        .panel { display:flex; align-items:center; gap:16px; padding:10px 0 6px 4px; }
        .panel[hidden] { display:none; }
        .wheel { position:relative; width:160px; height:160px; flex:none; touch-action:none; cursor:crosshair; }
        canvas { width:160px; height:160px; border-radius:50%; display:block; }
        .mk { position:absolute; width:16px; height:16px; margin:-8px 0 0 -8px; border-radius:50%; pointer-events:none;
              border:2px solid #fff; box-shadow:0 0 0 1px rgba(0,0,0,.4), 0 1px 3px rgba(0,0,0,.4); }
        .side { display:flex; flex-direction:column; gap:8px; flex:1; min-width:0; font-size:12px; color:var(--secondary-text-color); }
        input[type=range] { width:100%; accent-color:var(--primary-color); }
        .alpha-row { display:flex; flex-direction:column; gap:8px; }
        .alpha-row[hidden] { display:none; }
        :host([alpha]) .hex { width:150px; }
      </style>
      <div class="row">
        <button class="sw" title="Open color wheel"></button>
        <div class="lbl"></div>
        <input class="hex" spellcheck="false" placeholder="auto">
        <button class="clr" title="Clear">×</button>
      </div>
      <div class="panel" hidden>
        <div class="wheel"><canvas width="192" height="192"></canvas><div class="mk"></div></div>
        <div class="side">Brightness<input class="val" type="range" min="0" max="100">
          <div class="alpha-row" hidden>Opacity<input class="alp" type="range" min="0" max="100"></div></div>
      </div>`;

    const $ = (s) => this.shadowRoot.querySelector(s);
    this._sw = $(".sw");
    this._hex = $(".hex");
    this._panel = $(".panel");
    this._canvas = $("canvas");
    this._mk = $(".mk");
    this._val = $(".val");
    this._alp = $(".alp");
    this._alpha = 1;
    this._alp.addEventListener("input", () => {
      this._alpha = this._alp.value / 100;
      this._emit(this._out());
    });

    this._sw.addEventListener("click", () => {
      this._panel.hidden = !this._panel.hidden;
      if (!this._panel.hidden) this._drawWheel();
    });
    $(".clr").addEventListener("click", () => this._emit(""));
    this._hex.addEventListener("input", () => {
      const v = this._hex.value.trim();
      if (v === "" || parseRgba(v)) this._emit(v, true);
    });
    this._hex.addEventListener("change", () => this._emit(this._hex.value.trim(), true));
    this._val.addEventListener("input", () => {
      this._hsv[2] = this._val.value / 100;
      this._drawWheel();
      this._emit(this._out());
    });

    const wheel = $(".wheel");
    const pick = (e) => {
      const r = wheel.getBoundingClientRect();
      const dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2;
      let h = (Math.atan2(dy, dx) * 180) / Math.PI;
      if (h < 0) h += 360;
      const s = Math.min(1, Math.hypot(dx, dy) / (r.width / 2));
      if (this._hsv[2] < 0.05) this._hsv[2] = 1;
      this._hsv = [h, s, this._hsv[2]];
      this._val.value = Math.round(this._hsv[2] * 100);
      this._drawWheel();
      this._emit(this._out());
    };
    wheel.addEventListener("pointerdown", (e) => {
      this._dragging = true;
      wheel.setPointerCapture(e.pointerId);
      pick(e);
    });
    wheel.addEventListener("pointermove", (e) => this._dragging && pick(e));
    const end = () => {
      this._dragging = false;
      this._flush();
    };
    wheel.addEventListener("pointerup", end);
    wheel.addEventListener("pointercancel", end);
  }

  set label(t) {
    this.shadowRoot.querySelector(".lbl").textContent = t;
  }

  set placeholder(t) {
    this._hex.placeholder = t;
  }

  set alpha(on) {
    this._alphaOn = !!on;
    this.toggleAttribute("alpha", this._alphaOn);
    this.shadowRoot.querySelector(".alpha-row").hidden = !this._alphaOn;
  }

  _out() {
    const rgb = hsvToRgb(...this._hsv).map((x) => Math.round(x));
    const a = this._alphaOn ? Math.round(this._alpha * 100) / 100 : 1;
    return a < 1 ? `rgba(${rgb.join(", ")}, ${a})` : rgbToHex(rgb);
  }

  set open(v) {
    this._panel.hidden = !v;
    if (v) this._drawWheel();
  }

  get value() {
    return this._value;
  }

  set value(v) {
    v = css(v) || "";
    if (this._dragging || v === this._value) return;
    this._value = v;
    this._fromValue(v);
    this._paint(this.shadowRoot.activeElement !== this._hex);
  }

  _fromValue(v) {
    const c = parseRgba(v);
    if (!c) return;
    this._hsv = rgbToHsv(c.slice(0, 3));
    this._alpha = c[3];
  }

  _paint(updateText) {
    if (updateText) this._hex.value = this._value;
    this._sw.style.setProperty("--sw", this._value || "transparent");
    this._val.value = Math.round(this._hsv[2] * 100);
    this._alp.value = Math.round(this._alpha * 100);
    const [h, s] = this._hsv;
    const a = (h * Math.PI) / 180;
    this._mk.style.left = `${80 + Math.cos(a) * s * 80}px`;
    this._mk.style.top = `${80 + Math.sin(a) * s * 80}px`;
    this._mk.style.background = parseRgba(this._value) ? this._value : "transparent";
    if (!this._panel.hidden) this._drawWheel();
  }

  _drawWheel() {
    if (typeof IntersectionObserver === "function" && this._visible !== true) {
      this._dirty = true;
      return;
    }
    if (this._drawRaf) return;
    this._drawRaf = requestAnimationFrame(() => {
      this._drawRaf = null;
      this._renderWheel();
    });
  }

  _renderWheel() {
    const key = Math.round(this._hsv[2] * 100);
    if (this._drawnV === key) return;
    this._drawnV = key;
    this._canvas.getContext("2d").putImageData(wheelImage(this._hsv[2]), 0, 0);
  }

  _emit(v, fromText) {
    this._value = v;
    if (fromText) this._fromValue(v);
    this._paint(!fromText);
    this._pending = v;
    if (this._raf) return;
    this._raf = requestAnimationFrame(() => this._flush());
  }

  _flush() {
    if (this._raf) cancelAnimationFrame(this._raf);
    this._raf = null;
    if (this._pending === undefined) return;
    const value = this._pending;
    this._pending = undefined;
    this.dispatchEvent(new CustomEvent("color-changed", { detail: { value } }));
  }
}


const HELPER_KEYS = ["columns_mode", "columns_count", "radius_mode", "radius_value", "rows_mode", "rows_count"];

const opt = (o) => Object.entries(o).map(([value, label]) => ({ value, label }));
const grid = (...schema) => ({ type: "grid", name: "", schema });
const schemaKeys = (schema) => schema.flatMap((s) => (s.schema ? schemaKeys(s.schema) : [s.name]));

const HOVER_ANIMATIONS = { none: "None", lift: "Lift", grow: "Grow", tilt: "3D tilt (follows pointer)", glow: "Glow", wiggle: "Wiggle", float: "Float" };
const NAME_WEIGHTS = [["", "Theme"], ["300", "Light"], ["400", "Regular"], ["500", "Medium"], ["600", "Semibold"], ["700", "Bold"]].map(([value, label]) => ({ value, label }));
const PRESS_ANIMATIONS = { none: "None", shrink: "Shrink", push: "Push down", spring: "Spring", jelly: "Jelly", ripple: "Ripple" };

const EDITOR_TABS = [
  { id: "apps", label: "Apps", icon: "mdi:apps" },
  { id: "layout", label: "Layout", icon: "mdi:view-grid-outline" },
  { id: "search", label: "Search", icon: "mdi:magnify" },
  { id: "badges", label: "Badges", icon: "mdi:palette-outline" },
  { id: "names", label: "Names", icon: "mdi:format-text" },
  { id: "effects", label: "Effects", icon: "mdi:creation-outline" },
];

const APP_TABS = [
  { id: "general", label: "General" },
  { id: "colors", label: "Colors" },
  { id: "entity", label: "Entity" },
  { id: "actions", label: "Actions" },
];

const GENERAL_SCHEMAS = {
  layout: [
    grid(
      { name: "title", label: "Title", selector: { text: {} } },
      { name: "title_align", label: "Title alignment", selector: { select: { mode: "dropdown", options: opt({ start: "Left", center: "Center", end: "Right" }) } } },
      { name: "title_size", label: "Title size (px, empty = theme)", selector: { number: { min: 10, max: 40, mode: "box" } } },
      { name: "sort", label: "Sort apps", selector: { select: { mode: "dropdown", options: opt({ none: "As configured", name: "By name (A–Z)" }) } } }
    ),
    grid(
      { name: "columns_mode", label: "Columns", selector: { select: { mode: "dropdown", options: opt({ auto: "Auto-fit", fixed: "Fixed" }) } } },
      { name: "columns_count", label: "Apps per row (fixed)", selector: { number: { min: 1, max: 12, mode: "box" } } },
      { name: "max_columns", label: "Max apps per row (auto-fit, empty = no limit)", selector: { number: { min: 1, max: 24, mode: "box" } } },
      { name: "badge_size", label: "Badge size (px)", selector: { number: { min: 24, max: 160, mode: "box" } } },
      { name: "icon_percent", label: "Icon size (% of badge, empty = auto)", selector: { number: { min: 10, max: 100, step: 1, mode: "box", unit_of_measurement: "%" } } },
      { name: "gap", label: "Spacing (px)", selector: { number: { min: 0, max: 60, mode: "box" } } },
      { name: "align", label: "Grid alignment", selector: { select: { mode: "dropdown", options: opt({ spread: "Full width (spread to the edges)", start: "Left (packed)", end: "Right (packed)" }) } } },
      { name: "side_padding", label: "Side padding (px)", selector: { number: { min: 0, max: 48, mode: "box" } } },
      { name: "card_padding", label: "Card padding (px)", selector: { number: { min: 0, max: 48, mode: "box" } } }
    ),
    grid(
      { name: "pages", label: "Split into pages", selector: { boolean: {} } },
      { name: "rows_mode", label: "Rows per page", selector: { select: { mode: "dropdown", options: opt({ auto: "Auto-fit to screen", fixed: "Fixed" }) } } },
      { name: "rows_count", label: "Rows", selector: { number: { min: 1, max: 12, mode: "box" } } },
      { name: "page_gap", label: "Gap between pages (px)", selector: { number: { min: 0, max: 120, mode: "box" } } }
    ),
    { name: "card_background", label: "Card background", selector: { boolean: {} } },
  ],
  search: [
    grid(
      { name: "search", label: "Search bar", selector: { boolean: {} } },
      { name: "search_type_anywhere", label: "Type anywhere to search", selector: { boolean: {} } },
      { name: "search_ha", label: "Include results from Home Assistant", selector: { boolean: {} } },
      { name: "search_clear_after", label: "Clear search after opening a result", selector: { boolean: {} } }
    ),
    { name: "search_placeholder", label: "Search placeholder text", selector: { text: {} } },
  ],
  searchha: [
    grid(
      { name: "search_apps_title", label: "Heading above the apps", selector: { text: {} } },
      { name: "search_min_chars", label: "Start after this many characters", selector: { number: { min: 1, max: 5, mode: "box" } } },
      { name: "search_limit", label: "Results per section (before “Show more”)", selector: { number: { min: 1, max: 50, mode: "box" } } },
      { name: "search_entity_tap", label: "Tapping an entity", selector: { select: { mode: "dropdown", options: opt({ "more-info": "Shows its details", control: "Toggles or runs it (if possible)" }) } } },
      { name: "search_sort", label: "Inside a section with several kinds", selector: { select: { mode: "dropdown", options: opt({ match: "Best match first", type: "Kind by kind, in the order above" }) } } }
    ),
    grid(
      { name: "search_quick_controls", label: "Quick control button", selector: { boolean: {} } },
      { name: "search_show_state", label: "Show entity state", selector: { boolean: {} } },
      { name: "search_show_entity_id", label: "Show entity ID", selector: { boolean: {} } }
    ),
  ],
  badges: [
    { name: "badge_style", label: "Badge style", selector: { select: { mode: "dropdown", options: opt(BADGE_STYLES) } } },
    grid(
      { name: "radius_mode", label: "Rounding", selector: { select: { mode: "dropdown", options: opt({ theme: "Follow theme", fixed: "Fixed value" }) } } },
      { name: "radius_value", label: "Rounding (px)", selector: { number: { min: 0, max: 64, mode: "box" } } },
      { name: "gradient_type", label: "Gradient type (all two-colour styles)", selector: { select: { mode: "dropdown", options: opt({ linear: "Linear", radial: "Radial", conic: "Conic", diamond: "Mirrored" }) } } },
      { name: "gradient_angle", label: "Gradient angle", selector: { number: { min: 0, max: 360, mode: "box" } } },
      { name: "badge_border", label: "Border width (px)", selector: { number: { min: 0, max: 8, mode: "box" } } },
      { name: "shine", label: "Glossy highlight", selector: { boolean: {} } },
      { name: "shine_strength", label: "Highlight strength (%)", selector: { number: { min: 0, max: 100, step: 5, mode: "slider" } } },
      { name: "shadow", label: "Badge shadow", selector: { boolean: {} } }
    ),
  ],
  names: [
    grid(
      { name: "show_names", label: "Show names", selector: { boolean: {} } },
      { name: "name_size", label: "Text size (px)", selector: { number: { min: 8, max: 24, mode: "box" } } },
      { name: "name_weight", label: "Font weight", selector: { select: { mode: "dropdown", options: NAME_WEIGHTS } } },
      { name: "name_transform", label: "Letter case", selector: { select: { mode: "dropdown", options: opt({ none: "As typed", uppercase: "UPPERCASE", lowercase: "lowercase", capitalize: "Capitalize" }) } } },
      { name: "name_gap", label: "Gap to badge (px)", selector: { number: { min: 0, max: 24, mode: "box" } } },
      { name: "marquee_speed", label: "Scroll speed (px/s)", selector: { number: { min: 5, max: 120, mode: "box" } } },
      { name: "name_overflow", label: "Long names", selector: { select: { mode: "dropdown", options: opt({ scroll: "Scroll (marquee)", ellipsis: "Cut off (…)", wrap: "Wrap to 2 lines" }) } } },
      { name: "name_shadow", label: "Text shadow", selector: { boolean: {} } },
      { name: "name_shadow_blur", label: "Shadow blur (px)", selector: { number: { min: 0, max: 12, mode: "box" } } }
    ),
  ],
  effects: [
    grid(
      { name: "appear_animation", label: "Appear animation", selector: { select: { mode: "dropdown", options: opt(APPEAR_ANIMATIONS) } } },
      { name: "appear_order", label: "Appear order", selector: { select: { mode: "dropdown", options: opt(APPEAR_ORDERS) } } },
      { name: "appear_trigger", label: "Play when", selector: { select: { mode: "dropdown", options: opt({ load: "Card is shown", visible: "Scrolled into view" }) } } },
      { name: "appear_duration", label: "Duration (ms)", selector: { number: { min: 100, max: 2000, step: 50, mode: "box" } } },
      { name: "appear_stagger", label: "Delay between apps (ms)", selector: { number: { min: 0, max: 300, step: 5, mode: "box" } } }
    ),
    grid(
      { name: "hover_animation", label: "Hover animation", selector: { select: { mode: "dropdown", options: opt(HOVER_ANIMATIONS) } } },
      { name: "press_animation", label: "Press animation", selector: { select: { mode: "dropdown", options: opt(PRESS_ANIMATIONS) } } },
      { name: "haptic", label: "Haptic feedback", selector: { boolean: {} } },
      { name: "active_indicator", label: "Active entity dot", selector: { boolean: {} } },
      { name: "dim_unavailable", label: "Dim unavailable", selector: { boolean: {} } }
    ),
  ],
  iconshadow: [
    grid(
      { name: "icon_shadow", label: "Shadow", selector: { select: { mode: "dropdown", options: opt({ none: "None", soft: "Soft", medium: "Medium", strong: "Strong" }) } } },
      { name: "icon_shadow_highlight", label: "Light edge above icon (3D styles)", selector: { boolean: {} } },
      { name: "icon_shadow_x", label: "Horizontal offset (px, empty = preset)", selector: { number: { min: -10, max: 10, step: 0.5, mode: "box" } } },
      { name: "icon_shadow_y", label: "Vertical offset (px, empty = preset)", selector: { number: { min: -10, max: 10, step: 0.5, mode: "box" } } },
      { name: "icon_shadow_blur", label: "Blur (px, empty = preset)", selector: { number: { min: 0, max: 20, step: 0.5, mode: "box" } } },
      { name: "icon_shadow_opacity", label: "Opacity (%, empty = preset)", selector: { number: { min: 0, max: 100, step: 5, mode: "box" } } }
    ),
  ],
  features: [
    grid(
      { name: "entity_states", label: "Entity states (active dot, dimming)", selector: { boolean: {} } },
      { name: "notifications", label: "Notification badges", selector: { boolean: {} } },
      { name: "logo_colors", label: "Badge colors from logos", selector: { boolean: {} } },
      { name: "gestures", label: "Hold & double-tap actions", selector: { boolean: {} } },
      { name: "lite_mode", label: "Lite mode (fewer effects, for slow devices)", selector: { boolean: {} } }
    ),
  ],
};

const APP_SCHEMAS = {
  general: [
    { name: "name", label: "Name", selector: { text: {} } },
    grid(
      { name: "icon", label: "Icon", selector: { icon: {} } },
      { name: "image", label: "Image URL (replaces icon)", selector: { text: {} } }
    ),
    { name: "path", label: "Navigation path or URL", selector: { text: {} } },
    { name: "keywords", label: "Search keywords (comma separated, e.g. lamp, living room, ceiling)", selector: { text: { multiline: true } } },
    { name: "users", label: "Only for these users (comma separated names, empty = everyone)", selector: { text: {} } },
    grid(
      { name: "new_tab", label: "Open in new tab", selector: { boolean: {} } },
      { name: "fill", label: "Image fills badge", selector: { boolean: {} } },
      { name: "hidden", label: "Hidden", selector: { boolean: {} } }
    ),
  ],
  entity: [
    { name: "entity", label: "Entity (state dot, more-info, toggle)", selector: { entity: {} } },
    { name: "notify_entity", label: "Notification badge entity (count or on/off)", selector: { entity: {} } },
    { name: "notify_attribute", label: "Read the count from this attribute (optional)", selector: { text: {} } },
    { name: "notify_text", label: "Static badge text (used when no entity is set)", selector: { text: {} } },
    { name: "active_states", label: "States that count as active (comma separated, e.g. on, playing; empty = default)", selector: { text: {} } },
    { name: "show_entity", label: "Only show this app while this entity…", selector: { entity: {} } },
    { name: "show_state", label: "…is in state (comma separated; !off = any state except off; empty = active)", selector: { text: {} } },
  ],
  style: [
    { name: "badge_style", label: "Badge style (overrides the card style)", selector: { select: { mode: "dropdown", options: [{ value: "", label: "Card default" }, ...opt(BADGE_STYLES)] } } },
  ],
  actions: [
    { name: "tap_action", label: "Tap (overrides path)", selector: { ui_action: {} } },
    { name: "hold_action", label: "Hold", selector: { ui_action: {} } },
    { name: "double_tap_action", label: "Double tap", selector: { ui_action: {} } },
  ],
};

const filterSchema = (type) => [
  { name: filterKey(type, "include"), label: `Only these ${FILTERS[type].what} (empty = all), e.g. ${FILTERS[type].only}`, selector: { text: {} } },
  { name: filterKey(type, "exclude"), label: `Never these ${FILTERS[type].what}, e.g. ${FILTERS[type].never}`, selector: { text: {} } },
  ...(type === "entities"
    ? [grid(
        { name: "search_hidden_entities", label: "Include hidden entities", selector: { boolean: {} } },
        { name: "search_diagnostic_entities", label: "Include diagnostic & configuration entities", selector: { boolean: {} } }
      )]
    : []),
];

const SECTION_SCHEMA = [
  { name: "title", label: "Title (empty = automatic)", selector: { text: {} } },
  { name: "content", label: "Show in this section", selector: { select: { multiple: true, mode: "list", options: opt(SEARCH_TYPES) } } },
  { name: "limit", label: "Results before “Show more” (empty = same as above)", selector: { number: { min: 1, max: 50, mode: "box" } } },
  { name: "domains", label: "Only these entities and actions (domains or IDs, * = anything, e.g. scene, light.kitchen_*)", selector: { text: {} } },
  { name: "exclude_domains", label: "Not these entities and actions (domains or IDs, * = anything)", selector: { text: {} } },
];

const EDITOR_CSS = `
  .ver { text-align:right; line-height:1.25; margin-bottom:8px; }
  .ver .n { font-weight:500; color:var(--primary-text-color); }
  .ver .v { font-size:12px; color:var(--secondary-text-color); }
  .tabs { display:flex; gap:2px; border-bottom:1px solid var(--divider-color); margin-bottom:14px; overflow-x:auto; scrollbar-width:none; }
  .tabs::-webkit-scrollbar { display:none; }
  .tab { flex:1 0 auto; display:flex; align-items:center; justify-content:center; gap:6px; padding:10px 12px; cursor:pointer;
         border:none; background:none; color:var(--secondary-text-color); font:inherit; font-size:14px; font-weight:500;
         border-bottom:2px solid transparent; margin-bottom:-1px; --mdc-icon-size:18px; white-space:nowrap; }
  .tab:hover { color:var(--primary-text-color); }
  .tab.active { color:var(--primary-color); border-bottom-color:var(--primary-color); }
  .subtabs { display:flex; gap:6px; margin:0 0 12px; flex-wrap:wrap; }
  .subtab { border:1px solid var(--divider-color); background:none; color:var(--secondary-text-color); border-radius:16px;
            padding:5px 12px; font:inherit; font-size:13px; cursor:pointer; }
  .subtab.active { background:var(--primary-color); border-color:var(--primary-color); color:var(--text-primary-color, #fff); }
  [hidden] { display:none !important; }
  .section { margin:16px 0 4px; }
  .sub-title { font-weight:500; font-size:14px; margin:4px 0 6px; color:var(--primary-text-color); }
  .hint { font-size:12px; color:var(--secondary-text-color); margin:12px 0 4px; }
  details.app-box { border:1px solid var(--divider-color); border-radius:var(--ha-card-border-radius, 12px); margin:8px 0; overflow:hidden; }
  details.app-box[open] > summary { border-bottom:1px solid var(--divider-color); }
  summary { list-style:none; display:flex; align-items:center; gap:10px; padding:8px 10px; cursor:pointer; user-select:none; }
  summary::-webkit-details-marker { display:none; }
  .chev { transition:transform .2s ease; color:var(--secondary-text-color); --mdc-icon-size:20px; display:flex; }
  details[open] .chev { transform:rotate(90deg); }
  .chip { width:28px; height:28px; border-radius:8px; flex:none; display:flex; align-items:center; justify-content:center;
          background:linear-gradient(145deg, var(--c1, #4facfe), var(--c2, #1d5fe0)); color:#fff; --mdc-icon-size:18px; overflow:hidden; }
  .chip img { width:70%; height:70%; object-fit:contain; }
  .label { flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-weight:500; color:var(--primary-text-color); }
  .label small { display:block; font-weight:400; font-size:11px; color:var(--secondary-text-color); overflow:hidden; text-overflow:ellipsis; }
  .btns { display:flex; gap:2px; }
  .btns button { cursor:pointer; border:none; background:none; border-radius:50%; width:32px; height:32px; padding:0;
                 color:var(--secondary-text-color); display:flex; align-items:center; justify-content:center; --mdc-icon-size:20px; }
  .btns button:hover:not(:disabled) { background:var(--secondary-background-color); color:var(--primary-text-color); }
  .btns button:disabled { opacity:.3; cursor:default; }
  .body { padding:10px 12px 12px; }
  .switch { appearance:none; flex:none; position:relative; width:36px; height:20px; margin:0 6px 0 0; border-radius:10px; cursor:pointer;
            background:var(--divider-color); transition:background .15s ease; }
  .switch::after { content:""; position:absolute; top:3px; left:3px; width:14px; height:14px; border-radius:50%;
                   background:var(--primary-text-color); transition:transform .15s ease; }
  .switch:checked { background:var(--primary-color); }
  .switch:checked::after { background:var(--text-primary-color, #fff); transform:translateX(16px); }
  .switch:focus-visible { outline:2px solid var(--primary-color); outline-offset:2px; }
  .app-box.off .label, .app-box.off .chip { opacity:.5; }
  .add.plain { background:none; color:var(--primary-color); border:1px solid var(--divider-color); }
  .presets { display:flex; flex-wrap:wrap; gap:8px; margin:4px 0 10px; }
  .preset { width:30px; height:30px; border-radius:9px; border:none; padding:0; cursor:pointer; flex:none;
            background:linear-gradient(145deg, var(--c1), var(--c2)); box-shadow:0 1px 3px rgba(0,0,0,.25);
            outline-offset:2px; transition:transform .15s ease; }
  .preset:hover { transform:scale(1.1); }
  .preset.active { outline:2px solid var(--primary-color); }
  .preset.auto { background:var(--secondary-background-color); color:var(--secondary-text-color); font-size:10px; font-weight:600; }
  .add.replay { margin:0 0 14px; background:var(--secondary-background-color); color:var(--primary-text-color); }
  .add { cursor:pointer; border:none; border-radius:var(--ha-card-border-radius, 12px); padding:10px 14px; margin-top:8px; width:100%;
         background:var(--primary-color); color:var(--text-primary-color, #fff); font-weight:500; font-size:14px; }`;

class LauncherCardEditor extends HTMLElement {
  constructor() {
    super();
    this._open = new Set();
    this._openSections = new Set();
    this._openTypes = new Set();
    this._tab = "apps";
    this._appTab = new Map();
    this._root = this.attachShadow({ mode: "open" });
  }

  setConfig(config) {
    const echo = this._built && this._lastEmit !== undefined && (config === this._lastEmit || JSON.stringify(config) === this._lastEmitJson);
    this._config = config;
    if (echo) return;
    const count = (config.apps || []).length;
    if (!this._built || count !== this._rows.length) this._build();
    else this._sync();
  }

  set hass(h) {
    this._hass = h;
    if (!this._hassSeen) {
      this._hassSeen = true;
      this._pushHass();
      return;
    }
    if (this._hassTimer) return;
    this._hassTimer = setTimeout(() => {
      this._hassTimer = null;
      this._pushHass();
    }, 400);
  }

  _pushHass() {
    if (!this._hass) return;
    for (const form of this._root.querySelectorAll("ha-form")) {
      if (form.hass !== this._hass && form.offsetParent !== null) form.hass = this._hass;
    }
  }

  _emit(config) {
    this._config = config;
    this._lastEmit = config;
    this._lastEmitJson = JSON.stringify(config);
    this.dispatchEvent(new CustomEvent("config-changed", { detail: { config }, bubbles: true, composed: true }));
  }

  _flat() {
    const c = { ...this._config };
    if (c.badge_size === undefined && c.icon_size !== undefined) {
      c.badge_size = c.icon_size;
      delete c.icon_size;
    }
    if (c.press_animation === true) c.press_animation = "shrink";
    if (c.press_animation === false) c.press_animation = "none";
    if (c.icon_percent === undefined && Number(c.icon_size) > 0) c.icon_percent = Math.round((Number(c.icon_size) / num(c.badge_size, 60)) * 100);
    const r = c.border_radius;
    const filters = Object.keys(FILTERS).flatMap((t) => ["include", "exclude"].map((way) => [filterKey(t, way), filterSpec(c, t, way).join(", ")]));
    return {
      ...DEFAULTS,
      ...c,
      align: c.align === "center" || c.align === undefined ? "spread" : c.align,
      columns_mode: c.columns === undefined || c.columns === "auto" ? "auto" : "fixed",
      columns_count: typeof c.columns === "number" ? c.columns : Number(c.columns) || 4,
      rows_mode: c.rows_per_page === undefined || c.rows_per_page === "auto" ? "auto" : "fixed",
      rows_count: typeof c.rows_per_page === "number" ? c.rows_per_page : Number(c.rows_per_page) || 3,
      radius_mode: r === undefined || r === "theme" ? "theme" : "fixed",
      ...Object.fromEntries(filters),
      radius_value: typeof r === "number" ? r : r === "circle" ? Math.round(num(c.badge_size, 60) / 2) : Number(r) || 16,
    };
  }

  _appData(app) {
    const d = { ...app };
    if (!d.image && isImage(d.icon)) {
      d.image = d.icon;
      delete d.icon;
    }
    return d;
  }

  _onGeneral(v, keys) {
    const next = { ...this._config };
    for (const k of keys) {
      if (HELPER_KEYS.includes(k)) continue;
      const val = v[k];
      if (val === undefined || val === "") delete next[k];
      else if (!(k in this._config) && DEFAULTS[k] === val) continue;
      else next[k] = val;
    }
    if (keys.includes("badge_size")) {
      next.badge_size = Number(v.badge_size) || DEFAULTS.badge_size;
      if (v.icon_percent !== undefined && v.icon_percent !== "") delete next.icon_size;
    }
    if (keys.includes("columns_mode")) next.columns = v.columns_mode === "auto" ? "auto" : Number(v.columns_count) || 4;
    if (keys.includes("rows_mode")) next.rows_per_page = v.rows_mode === "auto" ? "auto" : Number(v.rows_count) || 3;
    if (keys.includes("radius_mode")) next.border_radius = v.radius_mode === "fixed" ? Number(v.radius_value) || 0 : v.radius_mode;
    if (keys.includes(filterKey("entities", "exclude"))) delete next.search_exclude;
    this._emit(next);
    this._syncVisibility();
    this._syncTypes();
  }

  _setApps(apps, structural) {
    const next = { ...this._config, apps };
    this._emit(next);
    if (structural) {
      this._lastEmit = undefined;
      this.setConfig(next);
    }
  }

  _setApp(i, app) {
    const apps = [...this._config.apps];
    apps[i] = app;
    this._setApps(apps, false);
    this._syncRow(i, true);
  }

  _form(schema, onChange) {
    const f = document.createElement("ha-form");
    f.hass = this._hass;
    f.schema = schema;
    f.computeLabel = (s) => s.label || s.name.replace(/_/g, " ");
    const keys = schemaKeys(schema);
    f.addEventListener("value-changed", (e) => onChange(e.detail.value, keys));
    return f;
  }

  _picker(label, placeholder, onChange) {
    const p = document.createElement("launcher-color-picker");
    p.label = label;
    p.placeholder = placeholder;
    p.addEventListener("color-changed", (e) => onChange(e.detail.value));
    return p;
  }

  _globalPicker(key, label, placeholder) {
    const p = this._picker(label, placeholder, (v) => {
      const next = { ...this._config };
      if (v) next[key] = v;
      else delete next[key];
      this._emit(next);
    });
    p.alpha = true;
    this._globalPickers[key] = p;
    return p;
  }

  _section(title, ...children) {
    const s = document.createElement("div");
    s.className = "section";
    s.innerHTML = `<div class="sub-title"></div>`;
    s.firstChild.textContent = title;
    s.append(...children);
    return s;
  }

  _tabs(tabs, className, current, onSelect) {
    const bar = document.createElement("div");
    bar.className = className === "tab" ? "tabs" : "subtabs";
    const panels = {};
    const buttons = {};
    const select = (id) => {
      for (const t of tabs) {
        buttons[t.id].classList.toggle("active", t.id === id);
        panels[t.id].hidden = t.id !== id;
      }
      onSelect(id);
      this._pushHass();
    };
    for (const t of tabs) {
      const b = document.createElement("button");
      b.className = className;
      b.innerHTML = t.icon ? `<ha-icon icon="${t.icon}"></ha-icon><span></span>` : "<span></span>";
      b.querySelector("span").textContent = t.label;
      b.addEventListener("click", (e) => {
        e.preventDefault();
        select(t.id);
      });
      bar.appendChild(b);
      buttons[t.id] = b;
      panels[t.id] = document.createElement("div");
    }
    queueMicrotask(() => select(tabs.some((t) => t.id === current) ? current : tabs[0].id));
    return { bar, panels, select };
  }

  _build() {
    this._built = true;
    this._root.innerHTML = "";
    const style = document.createElement("style");
    style.textContent = EDITOR_CSS;
    this._root.appendChild(style);

    const ver = document.createElement("div");
    ver.className = "ver";
    ver.innerHTML = `<div class="n">Launcher-Card</div><div class="v">v${CARD_VERSION}</div>`;
    this._root.appendChild(ver);

    const { bar, panels } = this._tabs(EDITOR_TABS, "tab", this._tab, (id) => (this._tab = id));
    this._root.appendChild(bar);
    Object.values(panels).forEach((p) => this._root.appendChild(p));

    this._generalForms = [];
    this._globalPickers = {};
    for (const [id, schema] of Object.entries(GENERAL_SCHEMAS)) {
      const f = this._form(schema, (v, keys) => this._onGeneral(v, keys));
      this._generalForms.push(f);
      if (id === "features") panels.effects.appendChild(this._section("Features (turn off what you don't use for better performance)", f));
      else if (id === "searchha") {
        this._haPanel = document.createElement("div");
        this._haPanel.append(this._buildTypes(), this._section("Home Assistant results", f), this._buildSections());
        panels.search.appendChild(this._haPanel);
      } else if (id === "iconshadow") panels.badges.appendChild(this._section("Icon shadow", f, this._globalPicker("icon_shadow_color", "Shadow color (empty = automatic)", "auto")));
      else panels[id].appendChild(f);
    }
    panels.badges.appendChild(
      this._section(
        "Colors",
        this._globalPicker("icon_color", "Icon color (all apps)", "per style"),
        this._globalPicker("badge_border_color", "Border color", "rgba(255,255,255,.35)"),
        this._globalPicker("indicator_color", "Active dot color", "theme text")
      )
    );
    panels.layout.appendChild(this._section("Colors", this._globalPicker("title_color", "Title color", "theme text")));
    const replay = document.createElement("button");
    replay.className = "add replay";
    replay.textContent = "▶ Replay appear animation";
    replay.addEventListener("click", () => window.dispatchEvent(new CustomEvent("launcher-card-replay")));
    panels.effects.prepend(replay);
    this._shadowColor = this._globalPicker("name_shadow_color", "Text shadow color", "rgba(0,0,0,.65)");
    panels.names.appendChild(this._section("Colors", this._globalPicker("name_color", "Name color", "theme text"), this._shadowColor));

    this._appsPanel = panels.apps;
    this._rows = (this._config.apps || []).map((_, i) => this._buildRow(i));
    const add = document.createElement("button");
    add.className = "add";
    add.textContent = "+ Add app";
    add.addEventListener("click", () => {
      const apps = [...(this._config.apps || []), { name: "New app", icon: "mdi:apps", path: "/", color: "blue" }];
      this._open.add(apps.length - 1);
      this._setApps(apps, true);
    });
    const hint = document.createElement("div");
    hint.className = "hint";
    hint.textContent = "Tap a color swatch to open the color wheel. Hex, rgb() and CSS variables can also be typed. Leave the badge color on Auto to derive it from the logo.";
    panels.apps.append(add, hint);

    this._sync();
  }

  _rowShell(open, i, onOpen) {
    const details = document.createElement("details");
    details.className = "app-box";
    details.addEventListener("toggle", () => {
      if (details.open) {
        open.add(i);
        onOpen();
        this._pushHass();
      } else open.delete(i);
    });

    const summary = document.createElement("summary");
    summary.innerHTML = `<ha-icon class="chev" icon="mdi:chevron-right"></ha-icon><div class="chip"></div>
      <div class="label"><span></span><small></small></div><div class="btns"></div>`;
    const btns = summary.querySelector(".btns");
    const mk = (icon, title, fn) => {
      const b = document.createElement("button");
      b.title = title;
      b.innerHTML = `<ha-icon icon="${icon}"></ha-icon>`;
      b.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        fn();
      });
      btns.appendChild(b);
      return b;
    };
    details.appendChild(summary);
    return { details, mk, chip: summary.querySelector(".chip"), title: summary.querySelector(".label span"), sub: summary.querySelector(".label small") };
  }


  _buildTypes() {
    this._typesEl = document.createElement("div");
    this._typeRows = {};
    this._typesShown = "";
    for (const [type, label] of Object.entries(SEARCH_TYPES)) {
      const row = this._rowShell(this._openTypes, type, () => {
        if (row.built) return;
        row.built = true;
        const body = document.createElement("div");
        body.className = "body";
        if (FILTERS[type]) {
          const form = this._form(filterSchema(type), (v, keys) => this._onGeneral(v, keys));
          form.data = this._flat();
          this._generalForms.push(form);
          body.appendChild(form);
        } else {
          body.className = "body hint";
          body.textContent = "Sends the search text to your preferred assistant when you choose it. There is nothing to filter.";
        }
        row.details.appendChild(body);
      });
      row.title.textContent = label;
      row.chip.remove();
      row.on = document.createElement("input");
      row.on.type = "checkbox";
      row.on.className = "switch";
      row.on.setAttribute("role", "switch");
      row.on.setAttribute("aria-label", `Include ${label}`);
      row.on.addEventListener("click", (e) => e.stopPropagation());
      row.on.addEventListener("change", () => this._saveTypes({ ...this._config, [typeKey(type)]: row.on.checked }));
      row.title.parentNode.before(row.on);
      const move = (d) => {
        const order = typeOrder(this._config);
        const i = order.indexOf(type);
        [order[i], order[i + d]] = [order[i + d], order[i]];
        this._saveTypes({ ...this._config, search_order: order });
      };
      row.up = row.mk("mdi:arrow-up", "Move up", () => move(-1));
      row.down = row.mk("mdi:arrow-down", "Move down", () => move(1));
      this._typeRows[type] = row;
    }
    const hint = document.createElement("div");
    hint.className = "hint";
    hint.textContent =
      "Results are shown in this order; kinds that share a section below move together. Open a kind to filter it: separate entries with commas and use * for anything. “Never” wins over “Only”.";
    return this._section("Include from Home Assistant", this._typesEl, hint);
  }

  _saveTypes(next) {
    const listed = listedTypes(listedSections(next));
    for (const t of Object.keys(SEARCH_TYPES)) if (next[typeKey(t)] === listed.includes(t)) delete next[typeKey(t)];
    const { search_order: order, ...rest } = next;
    if (order && typeList(order).join() === typeOrder(rest).join()) delete next.search_order;
    if (JSON.stringify(orderedSections(next)) !== JSON.stringify(this._sectionList())) this._openSections.clear();
    this._emit(next);
    this._syncTypes();
    this._syncSections();
  }

  _syncTypes() {
    if (!this._typesEl) return;
    const order = typeOrder(this._config);
    if (order.join() !== this._typesShown) {
      this._typesShown = order.join();
      this._typesEl.replaceChildren(...order.map((t) => this._typeRows[t].details));
    }
    order.forEach((type, i) => {
      const r = this._typeRows[type];
      const on = typeIsOn(this._config, type);
      r.on.checked = on;
      r.details.classList.toggle("off", !on);
      r.details.open = this._openTypes.has(type);
      r.up.disabled = i === 0;
      r.down.disabled = i === order.length - 1;
      const [only, never] = FILTERS[type] ? ["include", "exclude"].map((way) => filterSpec(this._config, type, way).join(", ")) : [];
      r.sub.textContent = [only && `Only ${only}`, never && `Never ${never}`].filter(Boolean).join(" · ");
    });
  }


  _sectionList() {
    return orderedSections(this._config);
  }

  _setSections(list, structural) {
    const next = { ...this._config };
    if (list && next.search_order) {
      list = list.map((s) => {
        const [parsed] = searchSections([s], { search_order: next.search_order });
        return parsed ? { ...s, content: parsed.types } : s;
      });
    }
    delete next.search_order;
    if (list) next.search_sections = list;
    else delete next.search_sections;
    const count = (l, type) => listedTypes(l).filter((t) => t === type).length;
    for (const t of Object.keys(SEARCH_TYPES)) {
      const key = typeKey(t);
      if (!list || next[key] === true || count(list, t) > count(this._sectionList(), t)) delete next[key];
    }
    this._emit(next);
    this._syncTypes();
    if (structural) this._syncSections();
  }

  _buildSections() {
    this._sectionsEl = document.createElement("div");
    this._sectionRows = [];
    const button = (text, plain, fn) => {
      const b = document.createElement("button");
      b.className = plain ? "add plain" : "add";
      b.textContent = text;
      b.addEventListener("click", fn);
      return b;
    };
    const hint = document.createElement("div");
    hint.className = "hint";
    hint.textContent =
      "Matching apps always come first, followed by these sections in this order. Something that fits several sections is listed in one of them; sections limited to certain entities or actions choose first. Devices, areas, settings, Home Assistant apps, commands and actions are only available to administrators.";
    return this._section(
      "Sections",
      this._sectionsEl,
      button("+ Add section", false, () => {
        const list = [...this._sectionList(), { title: "New section", content: ["entities"] }];
        this._openSections.add(list.length - 1);
        this._setSections(list, true);
      }),
      button("Reset to default sections", true, () => {
        this._openSections.clear();
        this._setSections(null, true);
      }),
      hint
    );
  }

  _buildSectionRow(i) {
    const row = this._rowShell(this._openSections, i, () => {
      if (row.form) return;
      row.form = this._form(SECTION_SCHEMA, (v, keys) => {
        const next = { ...this._sectionList()[i] };
        for (const k of keys) {
          if (v[k] === undefined || v[k] === "" || v[k] === null) delete next[k];
          else next[k] = v[k];
        }
        this._setSections(this._sectionList().map((s, j) => (j === i ? next : s)), false);
        this._syncSectionRow(i);
      });
      const body = document.createElement("div");
      body.className = "body";
      body.appendChild(row.form);
      row.details.appendChild(body);
      this._syncSectionRow(i, true);
    });
    const move = (d) => {
      const list = [...this._sectionList()];
      [list[i], list[i + d]] = [list[i + d], list[i]];
      const a = this._openSections.has(i), b = this._openSections.has(i + d);
      this._openSections.delete(i); this._openSections.delete(i + d);
      if (a) this._openSections.add(i + d);
      if (b) this._openSections.add(i);
      this._setSections(list, true);
    };
    row.up = row.mk("mdi:arrow-up", "Move up", () => move(-1));
    row.down = row.mk("mdi:arrow-down", "Move down", () => move(1));
    row.mk("mdi:delete-outline", "Remove", () => {
      this._openSections = new Set([...this._openSections].filter((x) => x !== i).map((x) => (x > i ? x - 1 : x)));
      this._setSections(this._sectionList().filter((_, j) => j !== i), true);
    });
    const ic = document.createElement("ha-icon");
    ic.setAttribute("icon", "mdi:format-list-bulleted");
    row.chip.appendChild(ic);
    return row;
  }

  _syncSections() {
    if (!this._sectionsEl) return;
    const list = this._sectionList();
    if (list.length !== this._sectionRows.length) {
      this._sectionRows = list.map((_, i) => this._buildSectionRow(i));
      this._sectionsEl.replaceChildren(...this._sectionRows.map((r) => r.details));
    }
    list.forEach((_, i) => this._syncSectionRow(i, true));
  }

  _syncSectionRow(i, withForm) {
    const r = this._sectionRows[i];
    const s = this._sectionList()[i] || {};
    const [parsed] = searchSections([s]);
    if (r.form && withForm) {
      const text = (v) => keywordList(v).join(", ");
      r.form.data = { ...s, content: parsed ? parsed.types : [], domains: text(s.domains), exclude_domains: text(s.exclude_domains) };
    }
    r.details.open = this._openSections.has(i);
    r.up.disabled = i === 0;
    r.down.disabled = i === this._sectionRows.length - 1;
    const loc = this._hass ? localizer(this._hass) : () => "";
    r.title.textContent = parsed ? sectionTitle(parsed, loc) : s.title || `Section ${i + 1}`;
    r.sub.textContent = parsed ? parsed.types.map((t) => SEARCH_TYPES[t] + (this._config[typeKey(t)] === false ? " (off)" : "")).join(", ") : "Empty – choose what to show";
  }


  _buildRow(i) {
    const row = this._rowShell(this._open, i, () => this._buildRowBody(i));
    const { mk } = row;
    const move = (d) => {
      const apps = [...this._config.apps];
      [apps[i], apps[i + d]] = [apps[i + d], apps[i]];
      const a = this._open.has(i), b = this._open.has(i + d);
      this._open.delete(i); this._open.delete(i + d);
      if (a) this._open.add(i + d);
      if (b) this._open.add(i);
      const ta = this._appTab.get(i), tb = this._appTab.get(i + d);
      this._appTab.set(i, tb);
      this._appTab.set(i + d, ta);
      this._setApps(apps, true);
      for (const [k, tab] of [[i, tb], [i + d, ta]]) if (this._rows[k].selectTab) this._rows[k].selectTab(tab || APP_TABS[0].id);
    };
    row.up = mk("mdi:arrow-up", "Move up", () => move(-1));
    row.down = mk("mdi:arrow-down", "Move down", () => move(1));
    mk("mdi:content-copy", "Duplicate", () => {
      const apps = [...this._config.apps];
      apps.splice(i + 1, 0, { ...apps[i] });
      this._open = new Set([...this._open].map((x) => (x > i ? x + 1 : x)));
      this._appTab = new Map([...this._appTab].map(([k, v]) => [k > i ? k + 1 : k, v]));
      this._setApps(apps, true);
    });
    mk("mdi:delete-outline", "Remove", () => {
      const apps = this._config.apps.filter((_, j) => j !== i);
      this._open = new Set([...this._open].filter((x) => x !== i).map((x) => (x > i ? x - 1 : x)));
      this._appTab = new Map([...this._appTab].filter(([k]) => k !== i).map(([k, v]) => [k > i ? k - 1 : k, v]));
      this._setApps(apps, true);
    });
    this._appsPanel.insertBefore(row.details, this._appsPanel.querySelector(".add"));
    return row;
  }

  _buildRowBody(i) {
    const row = this._rows[i];
    if (!row || row.forms) return;
    const body = document.createElement("div");
    body.className = "body";
    const { bar, panels, select } = this._tabs(APP_TABS, "subtab", this._appTab.get(i), (id) => this._appTab.set(i, id));
    body.appendChild(bar);
    Object.values(panels).forEach((p) => body.appendChild(p));

    const colorsTop = document.createElement("div");
    panels.colors.appendChild(colorsTop);
    const forms = Object.entries(APP_SCHEMAS).map(([id, schema]) => {
      const f = this._form(schema, (v, keys) => {
        const app = { ...this._config.apps[i] };
        for (const k of keys) {
          const x = v[k];
          if (x === "" || x === undefined || x === false) delete app[k];
          else app[k] = x;
        }
        if (keys.includes("image") && app.image && isImage(app.icon)) delete app.icon;
        const apps = [...this._config.apps];
        apps[i] = app;
        this._setApps(apps, false);
        this._syncRow(i);
      });
      (id === "style" ? colorsTop : panels[id]).appendChild(f);
      return f;
    });

    const presetsEl = document.createElement("div");
    presetsEl.className = "presets";
    const presetBtns = {};
    ["", ...PRESET_NAMES].forEach((name) => {
      const b = document.createElement("button");
      b.className = "preset" + (name ? "" : " auto");
      b.title = name ? name[0].toUpperCase() + name.slice(1) : "Auto (from logo)";
      if (name) {
        b.style.setProperty("--c1", PRESETS[name][0]);
        b.style.setProperty("--c2", PRESETS[name][1]);
      } else b.textContent = "AUTO";
      b.addEventListener("click", () => {
        const app = { ...this._config.apps[i] };
        delete app.color2;
        delete app.badge_color;
        if (name) app.color = name;
        else delete app.color;
        this._setApp(i, app);
      });
      presetsEl.appendChild(b);
      presetBtns[name] = b;
    });
    const pickers = {};
    const pickerEls = [
      ["color", "Badge color", "auto"],
      ["color2", "Second color (gradient)", "auto"],
      ["icon_color", "Icon color", "per style"],
      ["notify_color", "Notification color", "#ff3b30"],
    ].map(([key, label, ph]) => {
      pickers[key] = this._picker(label, ph, (v) => {
        const app = { ...this._config.apps[i] };
        const was = PRESETS[app.color];
        if (v) app[key] = v;
        else delete app[key];
        if (key === "color" && v && was && !app.color2) app.color2 = was[1];
        this._setApp(i, app);
      });
      if (key === "color" || key === "color2") pickers[key].open = true;
      else pickers[key].alpha = true;
      return pickers[key];
    });
    panels.colors.append(this._section("Presets", presetsEl), this._section("Custom", ...pickerEls));

    Object.assign(row, { forms, pickers, presetBtns, selectTab: select });
    row.details.appendChild(body);
    this._syncRow(i, true);
  }

  _syncVisibility() {
    if (this._shadowColor) this._shadowColor.hidden = !this._config.name_shadow;
    if (this._haPanel) this._haPanel.hidden = !(this._config.search && this._config.search_ha);
  }

  _sync() {
    const flat = this._flat();
    (this._generalForms || []).forEach((f) => (f.data = flat));
    for (const [k, p] of Object.entries(this._globalPickers || {})) p.value = this._config[k] || "";
    this._syncVisibility();
    this._syncTypes();
    this._syncSections();
    this._rows.forEach((_, i) => this._syncRow(i, true));
  }

  _syncRow(i, withForm) {
    const r = this._rows[i];
    const app = (this._config.apps || [])[i];
    if (!r || !app) return;
    if (withForm && r.forms) {
      const data = this._appData(app);
      r.forms.forEach((f) => (f.data = data));
    }
    r.details.open = this._open.has(i);
    r.up.disabled = i === 0;
    r.down.disabled = i === this._rows.length - 1;
    r.title.textContent = app.name || `App ${i + 1}`;
    r.sub.textContent = (app.tap_action && app.tap_action.action) || app.path || app.navigation_path || "";

    const cc = appColors(app) || PRESETS.blue;
    r.chip.style.setProperty("--c1", cc[0]);
    r.chip.style.setProperty("--c2", cc[1]);

    if (r.pickers) {
      const preset = PRESETS[app.color] ? app.color : PRESETS[app.badge_color] ? app.badge_color : null;
      for (const [name, b] of Object.entries(r.presetBtns)) b.classList.toggle("active", name === "" ? !app.color && !app.badge_color : name === preset);
      r.pickers.color.value = preset ? PRESETS[preset][0] : app.color || app.badge_color || "";
      r.pickers.color2.value = app.color2 || "";
      r.pickers.color2.placeholder = preset ? PRESETS[preset][1] : "same";
      r.pickers.icon_color.value = app.icon_color || "";
      r.pickers.notify_color.value = app.notify_color || "";
    }

    const src = imageOf(app);
    const key = src || app.icon || "";
    if (r.chip.dataset.key !== key) {
      r.chip.dataset.key = key;
      r.chip.innerHTML = "";
      if (src) {
        const img = document.createElement("img");
        img.src = src;
        r.chip.appendChild(img);
      } else if (app.icon) {
        const ic = document.createElement("ha-icon");
        ic.setAttribute("icon", app.icon);
        r.chip.appendChild(ic);
      }
    }
  }
}

const define = (name, cls) => customElements.get(name) || customElements.define(name, cls);
define("launcher-card", LauncherCard);
define("launcher-card-editor", LauncherCardEditor);
define("launcher-color-picker", LauncherColorPicker);

window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c.type === "launcher-card")) window.customCards.push({
  type: "launcher-card",
  name: "Launcher-Card",
  description: "Phone home screen style grid of app badges that navigate to dashboards.",
  preview: true,
});

console.info(`%c LAUNCHER-CARD %c v${CARD_VERSION} `, "color:#fff;background:#4facfe;font-weight:700", "color:#4facfe;background:#222");
})();
