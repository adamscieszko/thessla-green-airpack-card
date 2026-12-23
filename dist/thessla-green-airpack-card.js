/**
 * thessla-green-airpack-card – animowany schemat rekuperatora dla Home Assistant.
 * Bez zależności. Instalacja przez HACS (Dashboard) lub ręcznie, opis w README.
 *
 * Opcje (wszystkie nieobowiązkowe):
 *   animacje: true|false            – ruch powietrza i wentylatorów
 *   szacuj_wyrzutnie: true|false    – temperatura wyrzutni liczona z bilansu
 *   bypass_strumien: nawiew|wywiew  – który strumień omija wymiennik
 *   odbicie: true|false             – odbicie lustrzane, czerpnia po prawej
 *   entities: { klucz: encja }      – nadpisanie domyślnych encji
 */
const VERSION = "1.1.0";

const DEFAULT_ENTITIES = {
  czerpnia: "sensor.rekuperator_temperatura_czerpnia",
  za_fpx: "sensor.rekuperator_temperatura_za_fpx",
  nawiew: "sensor.rekuperator_temperatura_nawiew",
  wywiew: "sensor.rekuperator_temperatura_wywiew",
  strumien_nawiew: "sensor.rekuperator_strumien_nawiew",
  strumien_wywiew: "sensor.rekuperator_strumien_wywiew",
  went_nawiew: "sensor.rekuperator_wysterowanie_nawiew",
  went_wywiew: "sensor.rekuperator_wysterowanie_wywiew",
  sprawnosc: "sensor.rekuperator_sprawnosc",
  moc: "sensor.rekuperator_odzyskana_moc",
  pcb: "sensor.rekuperator_temperatura_pcb",
  wydajnosc: "number.rekuperator_wydajnosc",
  bypass: "binary_sensor.rekuperator_silownik_bypassu",
  fpx_flaga: "sensor.rekuperator_fpx_flaga",
  fpx_tryb: "sensor.rekuperator_fpx_tryb",
  usterka: "binary_sensor.rekuperator_usterka",
  nie_pracuje: "binary_sensor.rekuperator_nie_pracuje",
  filtry: "binary_sensor.rekuperator_wymiana_filtrow_wymagana",
};

const LABELS = {
  animacje: "Animacje",
  szacuj_wyrzutnie: "Szacuj temperaturę wyrzutni",
  bypass_strumien: "Strumień omijający wymiennik przy otwartym bypassie",
  odbicie: "Odbicie lustrzane (czerpnia po prawej)",
  czerpnia: "Temperatura czerpni",
  za_fpx: "Temperatura za FPX",
  nawiew: "Temperatura nawiewu",
  wywiew: "Temperatura wywiewu",
  strumien_nawiew: "Przepływ nawiewu",
  strumien_wywiew: "Przepływ wywiewu",
  went_nawiew: "Wysterowanie wentylatora nawiewu",
  went_wywiew: "Wysterowanie wentylatora wywiewu",
  sprawnosc: "Sprawność odzysku",
  moc: "Odzyskana moc",
  pcb: "Temperatura otoczenia centrali",
  wydajnosc: "Wydajność",
  bypass: "Siłownik bypassu",
  fpx_flaga: "FPX: praca (0/1)",
  fpx_tryb: "FPX: tryb",
  usterka: "Usterka",
  nie_pracuje: "Rekuperator nie pracuje",
  filtry: "Wymiana filtrów",
};

// Skala barw: temperatura [°C] -> RGB
const SCALE = [
  [-15, [92, 107, 240]],
  [0, [47, 150, 255]],
  [9, [52, 196, 224]],
  [14, [132, 204, 150]],
  [17, [244, 190, 72]],
  [21, [246, 134, 62]],
  [26, [236, 78, 82]],
  [34, [196, 40, 98]],
];
const GREY = "rgb(128,134,142)";

function tempColor(t) {
  if (t === null) return GREY;
  if (t <= SCALE[0][0]) return `rgb(${SCALE[0][1]})`;
  for (let i = 1; i < SCALE.length; i++) {
    const [t1, c1] = SCALE[i];
    if (t <= t1) {
      const [t0, c0] = SCALE[i - 1];
      const k = (t - t0) / (t1 - t0);
      return `rgb(${c0.map((c, j) => Math.round(c + (c1[j] - c) * k))})`;
    }
  }
  return `rgb(${SCALE[SCALE.length - 1][1]})`;
}

// Dwa układy: szeroki (komputer/tablet) i wąski (telefon)
const WIDE = {
  W: 1000, H: 400, top: 120, bot: 280, pipe: 44,
  box: [230, 40, 540, 320], filter: [275, 725], fpx: 332, fan: [300, 700], fanR: 38,
  hex: [410, 590, 92, 308, 42], ring: 45, by: [385, 334, 632],
  pad: 22, cap: [30, 62, 86], capB: [326, 360, 384], arrow: [150, 850],
  fs: { cap: 14, temp: 32, det: 16, eff: 25, effCap: 11, small: 15 },
};
const NARROW = {
  W: 400, H: 390, top: 128, bot: 262, pipe: 30,
  box: [62, 78, 276, 234], filter: [84, 316], fpx: 113, fan: [96, 304], fanR: 23,
  hex: [146, 254, 104, 286, 26], ring: 31, by: [137, 293, 272],
  pad: 12, cap: [18, 45, 65], capB: [334, 361, 381], arrow: [36, 364],
  fs: { cap: 12, temp: 25, det: 13.5, eff: 17, effCap: 9, small: 12.5 },
};

const STYLE = `
  :host { display: block; }
  ha-card { overflow: hidden; height: 100%; box-sizing: border-box;
    display: flex; flex-direction: column; justify-content: center; }
  svg { display: block; width: 100%; height: auto;
    font-family: var(--ha-font-family-body, var(--primary-font-family, Roboto, sans-serif)); }
  text { fill: var(--primary-text-color); font-variant-numeric: tabular-nums; }
  .cap { fill: var(--secondary-text-color); font-weight: 500; }
  .temp { font-weight: 500; }
  .det { fill: var(--secondary-text-color); }
  .box { fill: var(--secondary-background-color, #2a2a2a);
    stroke: var(--divider-color, #555); stroke-width: 2; }
  .hex { fill: var(--card-background-color, #1c1c1c); stroke: var(--secondary-text-color); stroke-width: 3; }
  .plate { stroke: var(--divider-color, #555); stroke-width: 1.5; }
  .ring, .fanbg { fill: var(--card-background-color, #1c1c1c); }
  .fanbg { stroke: var(--secondary-text-color); stroke-width: 2.5; }
  .blade { fill: var(--primary-text-color); }
  .stream { fill: none; transition: opacity .6s; }
  .flow { fill: none; stroke: #fff; stroke-opacity: .55; stroke-linecap: round; transition: opacity .6s; }
  .chev { fill: none; stroke: #fff; stroke-width: 4; stroke-linecap: round; stroke-linejoin: round; }
  .ghost { fill: none; stroke: var(--secondary-text-color); stroke-width: 2; stroke-dasharray: 3 7; opacity: .55; }
  .filter rect { fill: var(--card-background-color, #1c1c1c); stroke: var(--secondary-text-color); stroke-width: 2.5; }
  .filter path { fill: none; stroke: var(--secondary-text-color); stroke-width: 2; }
  .filters-due .filter rect, .filters-due .filter path { stroke: var(--warning-color, #ffa600); }
  .coil { fill: none; stroke: var(--secondary-text-color); stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; }
  .fpx rect { fill: var(--card-background-color, #1c1c1c); stroke: var(--secondary-text-color); stroke-width: 2; }
  .fpx-on .coil, .fpx-on .fpx rect { stroke: #ff7a2f; }
  .fault .box { stroke: var(--error-color, #db4437); stroke-width: 4; }
  .stopped .stream { opacity: .3; }
  .stopped .flow { opacity: 0; }
  .hidden { display: none; }
  [data-e] { cursor: pointer; outline: none; }
  g[data-e]:focus-visible text { text-decoration: underline; }
  g[data-e]:focus-visible .fanbg, g[data-e]:focus-visible rect:not(.hit) { stroke: var(--primary-color); }
  .hit { fill: transparent; }
  .bar { display: flex; flex-wrap: wrap; gap: 8px; padding: 4px 16px 16px; }
  .chip { flex: 1 1 128px; min-width: 0; box-sizing: border-box; text-align: left; font: inherit;
    font-family: var(--ha-font-family-body, var(--primary-font-family, Roboto, sans-serif));
    color: var(--primary-text-color); background: var(--secondary-background-color, #2a2a2a);
    border: 1px solid transparent; border-radius: 10px; padding: 8px 12px; cursor: pointer; }
  .chip:focus-visible { outline: 2px solid var(--primary-color); }
  .chip small { display: block; font-size: 12px; line-height: 16px; color: var(--secondary-text-color); }
  .chip b { display: block; font-size: 16px; line-height: 22px; font-weight: 500; overflow-wrap: anywhere;
    font-variant-numeric: tabular-nums; }
  .alerts { display: flex; flex-direction: column; gap: 8px; padding: 16px 16px 0; }
  .alerts:not(:has(.chip:not(.hidden))) { display: none; }
  .alerts .chip { flex: none; }
  .chip.error { border-color: var(--error-color, #db4437); }
  .chip.warn { border-color: var(--warning-color, #ffa600); }
  .chip.on { border-color: #ff7a2f; }
  .chip.open { border-color: #34c4e0; }
`;

function svgMarkup(L, uid, bypassExtract, mirror) {
  const { W, H, top, bot, pipe, box, fs, pad } = L;
  const [hl, hr, ht, hb, hc] = L.hex;
  const cx = (hl + hr) / 2, cy = (top + bot) / 2;
  const s = hl + 10, e = hr - 10, m = (e - s) * 0.42;
  const supply = `M-20,${top} H${s} C${s + m},${top} ${e - m},${bot} ${e},${bot} H${W + 20}`;
  const extract = `M${W + 20},${top} H${e} C${e - m},${top} ${s + m},${bot} ${s},${bot} H-20`;
  const [bx, by, br] = L.by;
  const r = pipe * 0.55;
  // Wywiew omija wymiennik po odbiciu lustrzanym tej samej drogi
  const X = (x) => (bypassExtract ? W - x : x);
  const around = `Q${X(bx)},${top} ${X(bx)},${top + r} V${by - r} Q${X(bx)},${by} ${X(bx + r)},${by} H${X(br - r - 14)} ` +
    `C${X(br - 4)},${by} ${X(br - r)},${bot} ${X(br + 8)},${bot}`;
  const byPath = `M${X(-20)},${top} H${X(bx - r)} ${around} H${X(W + 20)}`;
  const hex = `${hl},${cy} ${hl + hc},${ht} ${hr - hc},${ht} ${hr},${cy} ${hr - hc},${hb} ${hl + hc},${hb}`;
  let plates = "";
  for (let y = ht + 14; y < hb; y += 14) plates += `<path class="plate" d="M${hl},${y} H${hr}"/>`;

  const chev = (x, y, dir) => {
    const k = pipe * 0.2 * dir;
    const one = (o) => `M${x + o - k},${y - Math.abs(k)} l${k},${Math.abs(k)} l${-k},${Math.abs(k)}`;
    return `<path class="chev" stroke-opacity=".95" d="${one(0)}"/><path class="chev" stroke-opacity=".5" d="${one(-1.6 * k)}"/>`;
  };
  const filter = (x) => {
    const w = pipe * 0.42, h = pipe * 1.75, y0 = top - h / 2, n = 8;
    let d = `M${x - w / 4},${y0 + 5}`;
    for (let i = 1; i <= n; i++) d += ` L${x + (i % 2 ? w / 4 : -w / 4)},${y0 + 5 + ((h - 10) * i) / n}`;
    return `<g class="filter" data-e="filtry"><rect x="${x - w / 2}" y="${y0}" width="${w}" height="${h}" rx="3"/><path d="${d}"/></g>`;
  };
  const fan = (x, id, key) => {
    const R = L.fanR, b = R * 0.8;
    const blade = `M0,0 C${b * 0.1},${-b * 0.45} ${b * 0.15},${-b} ${b * 0.55},${-b * 0.82} C${b * 0.85},${-b * 0.6} ${b * 0.5},${-b * 0.15} 0,0Z`;
    return `<g data-e="${key}" transform="translate(${x},${bot})"><circle class="fanbg" r="${R}"/>
      <g id="${id}">${[0, 72, 144, 216, 288].map((a) => `<path class="blade" transform="rotate(${a})" d="${blade}"/>`).join("")}
      <circle class="blade" r="${R * 0.16}"/></g></g>`;
  };
  const fw = pipe * 0.62, fh = pipe * 1.35;
  const coil = `M${L.fpx - fw * 0.25},${top - fh * 0.34} ` + [0, 1, 2, 3].map((i) =>
    `l${(i % 2 ? -1 : 1) * fw * 0.5},${fh * 0.085} l0,${fh * 0.085}`).join(" ");

  // Odbijamy samą grafikę; teksty zostają czytelne, a odczyty zmieniają stronę
  const flip = mirror ? `transform="translate(${W},0) scale(-1,1)"` : "";
  const unflip = mirror ? `transform="translate(${2 * L.fpx},0) scale(-1,1)"` : "";
  const read = (intakeSide, ys, name, temp, det) => {
    const side = mirror ? -intakeSide : intakeSide;
    const x = side < 0 ? pad : W - pad, a = side < 0 ? "start" : "end";
    const w = L === WIDE ? 190 : 175;
    const t = (cls, y, size, id, txt = "") =>
      `<text class="${cls}" id="${id}" x="${x}" y="${y}" text-anchor="${a}" font-size="${size}">${txt}</text>`;
    return `<g ${temp.key ? `data-e="${temp.key}"` : ""}>
      <rect class="hit" x="${side < 0 ? 0 : W - w}" y="${ys[0] - fs.cap}" width="${w}" height="${ys[1] - ys[0] + fs.cap + 4}"/>
      ${t("cap", ys[0], fs.cap, temp.id + "-cap", name)}${t("temp", ys[1], fs.temp, temp.id)}</g>
      ${det ? `<g data-e="${det.key}">${t("det", ys[2], fs.det, det.id)}</g>` : ""}`;
  };

  const grad = (id, x1, x2) => `<linearGradient id="${uid}-${id}" gradientUnits="userSpaceOnUse" x1="${x1}" x2="${x2}" y1="0" y2="0">
      <stop id="${id}-a" offset="0"/><stop id="${id}-b" offset="1"/></linearGradient>`;

  const streams = (cls, d, g, flowId) => `<g class="${cls}">
      <path d="${d}" fill="none" stroke="var(--card-background-color,#1c1c1c)" stroke-opacity=".55" stroke-width="${pipe + 7}"/>
      <path class="stream" d="${d}" stroke="url(#${uid}-${g})" stroke-width="${pipe}"/>
      ${[-0.24, 0, 0.24].map((o, i) => `<path class="flow ${flowId}" d="${d}" transform="translate(0,${o * pipe})"
        stroke-width="${pipe / 16}" stroke-dasharray="${i === 1 ? "26 74" : "14 86"}" data-shift="${i * 37}"/>`).join("")}</g>`;

  return `<svg viewBox="0 0 ${W} ${H}" role="group" aria-label="Schemat rekuperatora">
    <defs>${grad("gs", hl, hr)}${grad("ge", hr, hl)}
      <clipPath id="${uid}-hx"><polygon points="${hex}"/></clipPath></defs>
    <g ${flip}>
    <rect class="box" x="${box[0]}" y="${box[1]}" width="${box[2]}" height="${box[3]}" rx="16"/>
    <polygon class="hex" points="${hex}"/>
    <g clip-path="url(#${uid}-hx)">${plates}</g>
    <path class="ghost" id="ghost" d="M${X(bx - r)},${top} ${around}"/>
    ${streams("s-ext", extract, "ge", "f-ext")}
    ${streams("s-sup", supply, "gs", "f-sup")}
    ${streams("s-byp hidden", byPath, bypassExtract ? "ge" : "gs", bypassExtract ? "f-ext" : "f-sup")}
    <polygon points="${hex}" fill="none" stroke="var(--secondary-text-color)" stroke-width="3"/>
    ${chev(L.arrow[0], top, 1)}${chev(L.arrow[1], top, -1)}${chev(L.arrow[0], bot, -1)}${chev(L.arrow[1], bot, 1)}
    ${filter(L.filter[0])}${filter(L.filter[1])}
    <g class="fpx" data-e="za_fpx"><rect x="${L.fpx - fw / 2}" y="${top - fh / 2}" width="${fw}" height="${fh}" rx="4"/>
      <path class="coil" d="${coil}"/>
      <text id="fpx-t" ${unflip} x="${L.fpx}" y="${top - fh / 2 - 9}" text-anchor="middle" font-size="${fs.small}"></text></g>
    ${fan(L.fan[0], "fan-ext", "went_wywiew")}${fan(L.fan[1], "fan-sup", "went_nawiew")}
    </g>
    <g data-e="sprawnosc"><circle class="ring" cx="${cx}" cy="${cy}" r="${L.ring}"/>
      <circle cx="${cx}" cy="${cy}" r="${L.ring - 3}" fill="none" stroke="var(--divider-color,#555)" stroke-width="5"/>
      <circle id="arc" cx="${cx}" cy="${cy}" r="${L.ring - 3}" fill="none" stroke="var(--success-color,#43a047)" stroke-width="5"
        stroke-linecap="round" pathLength="100" stroke-dasharray="0 100" transform="rotate(-90 ${cx} ${cy})"/>
      <text class="temp" id="eff" x="${cx}" y="${cy + fs.eff * 0.22}" text-anchor="middle" font-size="${fs.eff}"></text>
      <text class="cap" x="${cx}" y="${cy + fs.eff * 0.22 + fs.effCap + 4}" text-anchor="middle" font-size="${fs.effCap}">odzysk</text></g>
    ${read(-1, L.cap, "Czerpnia", { id: "t-in", key: "czerpnia" })}
    ${read(1, L.cap, "Wywiew", { id: "t-ext", key: "wywiew" }, { id: "d-ext", key: "strumien_wywiew" })}
    <g id="exh">${read(-1, L.capB, "Wyrzutnia", { id: "t-exh" })}</g>
    ${read(1, L.capB, "Nawiew", { id: "t-sup", key: "nawiew" }, { id: "d-sup", key: "strumien_nawiew" })}
  </svg>`;
}

const chip = (id, key, label, cls = "") =>
  `<button type="button" class="chip ${cls}" id="${id}" data-e="${key}"><small>${label}</small><b></b></button>`;

let counter = 0;

class RekuperatorCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._uid = `reku${++counter}`;
    this._anims = {};
  }

  setConfig(config) {
    if (config.entities && (typeof config.entities !== "object" || Array.isArray(config.entities))) {
      throw new Error("thessla-green-airpack-card: 'entities' musi być mapą klucz: encja");
    }
    const unknown = Object.keys(config.entities || {}).filter((k) => !(k in DEFAULT_ENTITIES));
    if (unknown.length) throw new Error(`thessla-green-airpack-card: nieznane klucze encji: ${unknown.join(", ")}`);
    this._config = { animacje: true, szacuj_wyrzutnie: true, bypass_strumien: "nawiew", odbicie: false, ...config };
    // Puste pole w edytorze oznacza encję domyślną
    const own = Object.entries(config.entities || {}).filter(([, id]) => id);
    this._ent = { ...DEFAULT_ENTITIES, ...Object.fromEntries(own) };
    this._build();
  }

  set hass(hass) {
    const old = this._hass;
    this._hass = hass;
    if (!this._ent) return;
    const changed = !old || old.locale !== hass.locale ||
      Object.values(this._ent).some((id) => old.states[id] !== hass.states[id]);
    if (changed) this._update();
  }

  connectedCallback() {
    this._ro = new ResizeObserver(([en]) => {
      const w = en.contentRect.width;
      if (!w) return;
      const layout = w < 560 ? NARROW : WIDE;
      if (layout !== this._layout) { this._layout = layout; this._build(); }
    });
    this._ro.observe(this);
  }

  disconnectedCallback() { this._ro?.disconnect(); }

  getCardSize() { return 7; }
  getGridOptions() { return { columns: "full", rows: "auto", min_columns: 6 }; }
  static getStubConfig() { return { entities: { ...DEFAULT_ENTITIES } }; }

  static getConfigForm() {
    return {
      schema: [
        { name: "animacje", default: true, selector: { boolean: {} } },
        { name: "szacuj_wyrzutnie", default: true, selector: { boolean: {} } },
        { name: "bypass_strumien", default: "nawiew", selector: { select: { mode: "dropdown", options: [
          { value: "nawiew", label: "Nawiew" }, { value: "wywiew", label: "Wywiew" }] } } },
        { name: "odbicie", default: false, selector: { boolean: {} } },
        { type: "expandable", name: "entities", title: "Encje", flatten: false,
          schema: Object.entries(DEFAULT_ENTITIES).map(([name, id]) => ({
            name, selector: { entity: { filter: { domain: id.split(".")[0] } } } })) },
      ],
      computeLabel: (field) => LABELS[field.name],
      computeHelper: (field) => ({
        szacuj_wyrzutnie: "Z bilansu ciepła, bez uwzględnienia kondensacji",
        ...Object.fromEntries(Object.entries(DEFAULT_ENTITIES).map(([k, id]) => [k, `Puste = ${id}`])),
      })[field.name],
    };
  }

  _build() {
    if (!this._config) return;
    const L = this._layout || WIDE;
    this.shadowRoot.innerHTML = `<style>${STYLE}</style><ha-card>
      <div class="alerts">${chip("a-fault", "usterka", "Usterka", "error hidden")}
        ${chip("a-stop", "nie_pracuje", "Rekuperator nie pracuje", "error hidden")}
        ${chip("a-filt", "filtry", "Filtry", "warn hidden")}</div>
      <div id="stage">${svgMarkup(L, this._uid, this._config.bypass_strumien === "wywiew", this._config.odbicie)}</div>
      <div class="bar">${chip("c-perf", "wydajnosc", "Wydajność")}${chip("c-pow", "moc", "Odzyskana moc")}
        ${chip("c-byp", "bypass", "Bypass")}${chip("c-fpx", "fpx_tryb", "Nagrzewnica FPX")}
        ${chip("c-pcb", "pcb", "Otoczenie centrali")}</div></ha-card>`;
    const open = (ev) => {
      const key = ev.target.closest?.("[data-e]")?.dataset.e;
      if (!key) return;
      this.dispatchEvent(new CustomEvent("hass-more-info",
        { detail: { entityId: this._ent[key] }, bubbles: true, composed: true }));
    };
    this.shadowRoot.querySelectorAll("g[data-e]").forEach((g) => {
      g.setAttribute("tabindex", "0");
      g.setAttribute("role", "button");
      g.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); open(ev); }
      });
    });
    this.shadowRoot.querySelector("ha-card").addEventListener("click", open);
    this._startAnimations();
    this._update();
  }

  _startAnimations() {
    this._anims = { sup: [], ext: [], fanSup: [], fanExt: [] };
    if (!this._config.animacje || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const run = (el, frames, duration) => {
      const a = el.animate(frames, { duration, iterations: Infinity });
      a.pause();
      return a;
    };
    for (const k of ["sup", "ext"]) {
      this.shadowRoot.querySelectorAll(`.f-${k}`).forEach((el) => {
        const o = Number(el.dataset.shift);
        this._anims[k].push(run(el, [{ strokeDashoffset: `${o}px` }, { strokeDashoffset: `${o - 100}px` }], 1000));
      });
    }
    const spin = [{ transform: "rotate(0deg)" }, { transform: "rotate(360deg)" }];
    this._anims.fanSup.push(run(this._$("fan-sup"), spin, 700));
    this._anims.fanExt.push(run(this._$("fan-ext"), spin, 700));
  }

  _rate(name, rate) {
    for (const a of this._anims[name]) {
      if (rate <= 0) { a.pause(); continue; }
      a.updatePlaybackRate(rate);
      if (a.playState !== "running") a.play();
    }
  }

  _$(id) { return this.shadowRoot.getElementById(id); }
  _obj(key) { return this._hass?.states[this._ent[key]]; }
  _on(key) { return this._obj(key)?.state === "on"; }

  _num(key) {
    const v = parseFloat(this._obj(key)?.state);
    return Number.isFinite(v) ? v : null;
  }

  _fmt(key) {
    const o = this._obj(key);
    if (!o || o.state === "unavailable" || o.state === "unknown") return "—";
    if (this._hass.formatEntityState) return this._hass.formatEntityState(o);
    return `${o.state} ${o.attributes.unit_of_measurement || ""}`.trim();
  }

  _attr(key, name, fallback) {
    const v = this._obj(key)?.attributes?.[name];
    const text = Array.isArray(v) ? v.join(", ") : v;
    return text ? String(text) : fallback;
  }

  _update() {
    if (!this._hass || !this._ent || !this._$("stage")) return;
    const set = (id, text) => { const el = this._$(id); if (el.textContent !== text) el.textContent = text; };
    const setChip = (id, text) => { this._$(id).querySelector("b").textContent = text; };
    const show = (el, on) => el.classList.toggle("hidden", !on);

    const tIn = this._num("czerpnia"), tFpx = this._num("za_fpx") ?? tIn;
    const tSup = this._num("nawiew"), tExt = this._num("wywiew");
    const vSup = this._num("strumien_nawiew"), vExt = this._num("strumien_wywiew");
    const pSup = this._num("went_nawiew") ?? 0, pExt = this._num("went_wywiew") ?? 0;
    const bypass = this._on("bypass"), fpx = (this._num("fpx_flaga") ?? 0) > 0;
    const fault = this._on("usterka"), stopped = pSup <= 0 && pExt <= 0;

    // Bilans ciepła: tyle, ile zyskuje nawiew, traci wywiew (bez kondensacji)
    let tExh = null;
    if ([tFpx, tSup, tExt, vSup, vExt].every((v) => v !== null) && vExt > 0 && !stopped) {
      tExh = tExt - (vSup / vExt) * (tSup - tFpx);
    }

    set("t-in", this._fmt("czerpnia"));
    set("t-ext", this._fmt("wywiew"));
    set("t-sup", this._fmt("nawiew"));
    set("fpx-t", this._fmt("za_fpx"));
    set("d-ext", `${this._fmt("strumien_wywiew")} · ${this._fmt("went_wywiew")}`);
    set("d-sup", `${this._fmt("strumien_nawiew")} · ${this._fmt("went_nawiew")}`);
    const est = this._config.szacuj_wyrzutnie && tExh !== null;
    const lang = this._hass.locale?.language || this._hass.language || "pl";
    set("t-exh-cap", est ? "Wyrzutnia (szac.)" : "Wyrzutnia");
    set("t-exh", est
      ? `≈ ${tExh.toLocaleString(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} °C`
      : this._config.szacuj_wyrzutnie ? "—" : "");

    const eff = this._num("sprawnosc");
    set("eff", eff === null ? "—" : `${Math.round(eff)}%`);
    this._$("arc").setAttribute("stroke-dasharray", `${Math.min(100, Math.max(0, eff ?? 0))} 100`);
    this._$("arc").style.display = eff > 0 ? "" : "none";

    const color = (id, t) => this._$(id).setAttribute("stop-color", tempColor(t));
    color("gs-a", tFpx); color("gs-b", tSup);
    color("ge-a", tExt); color("ge-b", tExh ?? tExt);

    const root = this._$("stage");
    root.classList.toggle("filters-due", this._on("filtry"));
    root.classList.toggle("fpx-on", fpx);
    root.classList.toggle("fault", fault);
    root.classList.toggle("stopped", stopped);
    const byExt = this._config.bypass_strumien === "wywiew";
    show(root.querySelector(".s-sup"), !bypass || byExt);
    show(root.querySelector(".s-ext"), !bypass || !byExt);
    show(root.querySelector(".s-byp"), bypass);
    show(this._$("ghost"), !bypass);

    this._rate("fanSup", pSup / 100);
    this._rate("fanExt", pExt / 100);
    // 300 m³/h = pełna prędkość; bez pomiaru przepływu używamy wysterowania
    const flow = (v, p) => (p <= 0 ? 0 : Math.max(0.12, Math.min(1.6, v !== null ? v / 300 : p / 100)));
    this._rate("sup", flow(vSup, pSup));
    this._rate("ext", flow(vExt, pExt));

    setChip("c-perf", this._fmt("wydajnosc"));
    setChip("c-pow", this._fmt("moc"));
    setChip("c-pcb", this._fmt("pcb"));
    const bState = this._obj("bypass")?.state;
    setChip("c-byp", bState === "on" ? "Otwarty" : bState === "off" ? "Zamknięty" : "—");
    this._$("c-byp").classList.toggle("open", bypass);
    const mode = this._num("fpx_tryb");
    setChip("c-fpx", this._num("fpx_flaga") === null ? "—" : fpx ? `Działa${mode ? `, tryb ${mode}` : ""}` : "Wyłączona");
    this._$("c-fpx").classList.toggle("on", fpx);

    show(this._$("a-fault"), fault);
    setChip("a-fault", this._attr("usterka", "usterki", "Zgłoszona usterka"));
    show(this._$("a-stop"), this._on("nie_pracuje"));
    setChip("a-stop", this._attr("nie_pracuje", "powod", "Sprawdź urządzenie"));
    show(this._$("a-filt"), this._on("filtry"));
    setChip("a-filt", "Wymagana wymiana filtrów");
  }
}

if (!customElements.get("thessla-green-airpack-card")) {
  customElements.define("thessla-green-airpack-card", RekuperatorCard);
  window.customCards = window.customCards || [];
  window.customCards.push({
    type: "thessla-green-airpack-card",
    name: "Rekuperator – schemat",
    description: "Animowany schemat rekuperatora",
  });
  console.info(`thessla-green-airpack-card ${VERSION}`);
}
