// ── Banner ───────────────────────────────────────────────────────────────────
// The status pill's place, decided by measurement after each render and each new width (the same rule on every
// card): on the title row, right after the title, only when the whole title and the pill's whole label fit there;
// otherwise on its own line under the subtitle (clamped to one line), the title whole on its row (cut only when it
// does not fit alone). When the label is still cut there, or the text block leaves the banner or runs over its ground
// strip, the pill keeps its dot alone, on the title row (its label stays in title and aria-label). A card of 200 px
// or less shows the dot alone anyway (CSS), beside the title.
// A text's whole width (px, fractional), cut or not: its text measured by a range, which neither the ellipsis nor the
// box clips — scrollWidth and clientWidth are whole pixels, so a text cut by less than one went unseen.
export const whTextWidth = (el) => {
  let w = 0;
  try {
    const range = el.ownerDocument.createRange();
    range.selectNodeContents(el);
    w = range.getBoundingClientRect().width;
  } catch {
    // No range (an old engine): the box's measures below.
  }
  return Math.max(w, el.scrollWidth > el.clientWidth ? el.scrollWidth : el.getBoundingClientRect().width);
};
export const whPlacePill = (head, row, ground) => {
  if (!head) return;
  head.removeAttribute("data-wrap");
  head.removeAttribute("data-dot");
  const pill = row.querySelector(":scope > .bpill, :scope > .pill");
  const text = pill?.querySelector(".bpt, .pt");
  if (!text?.getBoundingClientRect || text.getBoundingClientRect().width <= 1) return;
  const name = row.querySelector(".title");
  const gap = parseFloat(getComputedStyle(row).columnGap) || 0;
  const title = name ? whTextWidth(name) + gap : 0;
  if (title + pill.getBoundingClientRect().width <= row.getBoundingClientRect().width + 0.05) return;
  head.setAttribute("data-wrap", "");
  const box = row.parentElement.getBoundingClientRect();
  const frame = head.getBoundingClientRect();
  const out = ground && (box.bottom > ground.getBoundingClientRect().top + 0.5 || box.top < frame.top - 0.5);
  if (whTextWidth(text) > text.getBoundingClientRect().width + 0.05 || out) {
    head.removeAttribute("data-wrap");
    head.setAttribute("data-dot", "");
  }
};

// The illustrated header's room: a tiled bathroom, 230 × 80 (x 200 to 430), drawn from the banner's right edge and fading in
// after the text. The tank hangs at the right under its hot and cold pipes, its hot water above the cold with the boundary
// at the share of hot water, its temperature on it; while it heats, bubbles rise, its element glows and the hot pipe pulses.
// The bath is full of foam while there is hot water, empty when there is little left (or away, off). A heat pump water heater
// has its outdoor unit instead, whose fan turns while it heats; a PV-routed one shows its panel at the window, under the real
// sun or moon (`moon`), its current running to the tank while it heats by day. By night (the dark theme), darker.
export const whBannerScene = ({ night, moon, state, share, temp, heatPump, solar, uid, animate, label }) => {
  const k = (day, dark) => (night ? dark : day);
  const heats = state === "heating" || state === "boost";
  const moving = animate && heats;
  const pale = ["away", "off", "offline", "error"].includes(state);
  const unknown = share == null;
  const s = unknown ? 1 : Math.min(1, Math.max(0, share));
  const hot = unknown ? k("#d5dae1", "#59626e") : pale ? "#e9b79b" : state === "boost" ? "#ff7a45" : "#ff9f44";
  const cold = pale ? "#9fc3e3" : "#6bb0f0";
  const line = 16 + 58 * s;
  const wave = `M356 ${line.toFixed(1)}q8.5 -4 17 0t17 0t17 0`;
  const sway = moving ? `<animateTransform attributeName="transform" type="translate" values="0 0;-5 0;0 0" dur="${WH_LOOP}s" repeatCount="indefinite"/>` : "";
  const bubbles = heats
    ? [[374, 1, 2], [381, 0.5, 1.4], [389, 1, 1.7], [396, 0.5, 1.4]]
        .map(([x, f, r], i) => {
          const dur = WH_LOOP * f;
          const begin = ((i * WH_LOOP) / 4).toFixed(2);
          return moving
            ? `<circle cx="${x}" cy="70" r="${r}" fill="#fff" opacity="0"><animate attributeName="cy" from="70" to="22" dur="${dur}s" begin="${begin}s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;.75;.55;0" dur="${dur}s" begin="${begin}s" repeatCount="indefinite"/></circle>`
            : `<circle cx="${x}" cy="${62 - i * 9}" r="${r}" fill="#fff" opacity=".6"/>`;
        })
        .join("") + `<rect x="374" y="69" width="22" height="2.4" rx="1.2" fill="#ffd8a8">${moving ? `<animate attributeName="opacity" values=".5;1;.5" dur="${WH_LOOP / 2}s" repeatCount="indefinite"/>` : ""}</rect>`
    : "";
  const tank = `<svg class="tank" x="363" y="0" width="64" height="80" viewBox="363 0 64 80" overflow="visible" role="img" aria-label="${rcEsc(label)}">
    ${heats ? '<ellipse cx="385" cy="45" rx="30" ry="40" fill="#ff9d4a" opacity=".12"/><ellipse cx="385" cy="45" rx="25" ry="36" fill="#ff9d4a" opacity=".14"/>' : ""}<path d="M377 77V80M393 77V80M405 24h12V0" stroke="#3f8fe0" stroke-width="2.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M405 32h19V0" stroke="#e5484d" stroke-width="2.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>${moving ? '<path class="pl" d="M405 32h19V0" stroke="#ffd0c0" stroke-width="1.4" fill="none"/>' : ""}<rect x="365" y="13" width="40" height="64" fill="${k("#fff", "#aeb8c6")}" rx="12" stroke="#b3bfca" stroke-width="1.2"/>
    <defs><clipPath id="q${uid}"><rect x="368" y="16" width="34" height="58" rx="10"/></clipPath></defs>
    <g clip-path="url(#q${uid})"><rect x="368" y="16" width="34" height="58" fill="${hot}"/>${unknown || s >= 1 ? "" : `<g>${sway}<path d="${wave}V76H356Z" fill="${cold}"/></g>`}${bubbles}<rect x="372" y="22" width="4" height="46" rx="2" fill="#fff" opacity=".35"/></g>
    <rect x="373" y="8" width="24" height="12" fill="#24303d" rx="4"/><circle cx="385" cy="14" r="3.4" fill="${heats ? "#ff8a3d" : "#6b7786"}"/><path d="M385 11v6M382 14h6" stroke="#dfe5ea" stroke-width="1.1" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    ${temp ? `<text x="385" y="47" text-anchor="middle" font-family="Roboto,sans-serif" font-size="${temp.length > 4 ? 10 : 12.5}" font-weight="700" fill="#fff" stroke="rgba(0,0,0,.4)" stroke-width="2" stroke-linejoin="round" paint-order="stroke">${rcEsc(temp)}</text>` : ""}
  </svg>`;
  const fed = heats && !moon;
  const run = moving && fed ? `<animate attributeName="stroke-dashoffset" from="10" to="0" dur="${WH_LOOP / 2}s" repeatCount="indefinite"/>` : "";
  const pv = solar
    ? `<g class="pv"><svg x="332" y="2" width="28" height="52" viewBox="332 2 28 52"><rect x="332" y="2" width="28" height="52" fill="${k("#fff", "#8b95a6")}" rx="1"/><rect x="334" y="4" width="24" height="48" fill="${moon ? "#243a5e" : k("#bae0f8", "#8fc1e6")}"/>${moon ? `<circle cx="346" cy="13" r="12" fill="${k("#ffdf70", "#dfe8ff")}" opacity="${k("0.26", "0.14")}"/><circle cx="346" cy="13" r="4" fill="#f1ecd2"/><g fill="#d6cfae" opacity=".8"><circle cx="344" cy="11.5" r="0.96"/><circle cx="348.2" cy="14.4" r="1.2"/><circle cx="345.4" cy="16.4" r="0.6"/></g>` : `<circle cx="346" cy="13" r="13.5" fill="${k("#ffdf70", "#dfe8ff")}" opacity="${k("0.26", "0.14")}"/><circle cx="346" cy="13" r="4.5" fill="#ffb400"/>`}<path d="M334 40h24l-4 -16h-16Z" fill="#2a6be0" stroke="#cfe0ff" stroke-width=".9"/><path d="M346 24v16M336 32h20" stroke="#9fc0ff" stroke-width="0.7" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M334 44q10 -4 24 0v8h-24Z" fill="${k("#8ccb6d", "#23503f")}"/></svg><path d="M360 34Q364 40 366 44" stroke="${fed ? "#ff9f1a" : "#8b98a8"}" stroke-width="${fed ? 2.6 : 1.6}"${fed ? ' stroke-dasharray=".1 5"' : ""} stroke-linecap="round" fill="none">${run}</path></g>`
    : "";
  if (heatPump) {
    const spin = moving ? `<animateTransform attributeName="transform" type="rotate" from="0 304 57" to="360 304 57" dur="${WH_LOOP / 3}s" repeatCount="indefinite"/>` : "";
    const blades = [0, 60, 120, 180, 240, 300].map((r) => `<ellipse cx="304" cy="49" rx="4" ry="8" fill="#8b98a8" transform="rotate(${r} 304 57)"/>`).join("");
    const window = `<rect x="227.5" y="9.5" width="43" height="35" rx="1.5" fill="${k("#fff", "#8b95a6")}"/><rect x="230" y="12" width="38" height="30" fill="${k("#b7dff8", "#1f3255")}"/><svg x="230" y="12" width="38" height="30" viewBox="230 12 38 30">${night ? `<circle cx="256.6" cy="20.4" r="9.6" fill="${k("#ffdf70", "#dfe8ff")}" opacity="${k("0.26", "0.14")}"/><circle cx="256.6" cy="20.4" r="3.2" fill="#f1ecd2"/><g fill="#d6cfae" opacity=".8"><circle cx="254.6" cy="18.9" r="0.77"/><circle cx="258.8" cy="21.8" r="0.96"/><circle cx="256" cy="23.8" r="0.48"/></g>` : `<circle cx="257.36" cy="21" r="10.8" fill="${k("#ffdf70", "#dfe8ff")}" opacity="${k("0.26", "0.14")}"/><circle cx="257.36" cy="21" r="3.6" fill="#ffb400"/>`}<g transform="translate(241.4 24.6) scale(0.32)"><g fill="${k("#e7f0f9", "#485c7e")}"><circle cx="-17" cy="0" r="7.5"/><circle cx="-8" cy="-7" r="9.5"/><circle cx="5" cy="-10" r="12"/><circle cx="17" cy="-3" r="9"/><circle cx="25" cy="2" r="5.6"/><rect x="-25" y="-2" width="56" height="9.6" rx="4.8"/></g><path d="M-15 -6a9 9 0 0 1 9 -7M-1 -17a11 11 0 0 1 9 -2.4" stroke="#fff" stroke-width="1.6" stroke-linecap="round" fill="none" opacity="${k("1", "0.22")}"/><path d="M-7 3a7 7 0 0 1 9 -5M9 4a8 8 0 0 1 9 -6" stroke="${k("#b7cfe6", "#2c3c5b")}" stroke-width="1.5" stroke-linecap="round" fill="none" opacity=".75"/></g><path d="M230 36.6q11.4 -5.4 22.8 -1.5t19 0V42H230Z" fill="${k("#8ccb6d", "#1f4a3a")}"/></svg><path d="M249 12V42M230 27H268" stroke="${k("#fff", "#8b95a6")}" stroke-width="1.7"/><rect x="225.5" y="44" width="47" height="2.4" rx="1" fill="${k("#e6e9ee", "#717b8c")}"/>`;
    return `${window}<g${solar ? ' transform="translate(-14 0)"' : ""}><rect x="282" y="34" width="58" height="46" fill="${k("#eaeff3", "#95a0af")}" rx="4" stroke="#9fb0bf"/><circle cx="304" cy="57" r="17" fill="#2c3642"/><g>${blades}${spin}</g><circle cx="304" cy="57" r="3.5" fill="${heats ? "#ff8a3d" : "#dfe5ea"}"/><path d="M327 42h8M327 47h8M327 52h8M327 57h8" stroke="#8b98a8" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M340 44H362M340 52H362" stroke="#c0703a" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>${heats ? `<g class="wind"><path d="M282 46q-10 -3 -18 1M282 58q-10 -3 -18 1M282 70q-10 -3 -18 1" stroke="${k("#5fb4ea", "#a9d5ff")}" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>` : ""}</g>${pv}${tank}`;
  }
  // Foam and steam: hot water enough for a bath.
  const full = !pale && (unknown || s >= 0.3);
  const bath = full ? `<circle cx="236" cy="47" r="5" fill="#fff" stroke="#cfe6f0" stroke-width=".7"/><circle cx="246" cy="45" r="6.5" fill="#fff" stroke="#cfe6f0" stroke-width=".7"/><circle cx="258" cy="46" r="6" fill="#fff" stroke="#cfe6f0" stroke-width=".7"/><circle cx="270" cy="44" r="7" fill="#fff" stroke="#cfe6f0" stroke-width=".7"/><circle cx="282" cy="46" r="6" fill="#fff" stroke="#cfe6f0" stroke-width=".7"/><circle cx="293" cy="47" r="4.5" fill="#fff" stroke="#cfe6f0" stroke-width=".7"/><g class="steam"><path d="M262 34q-3 -4 0 -8M276 32q-3 -4 0 -8M290 35q-3 -4 0 -8" stroke="${k("#9fb8c8", "#cfe0ea")}" stroke-width="1.9" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity=".8"/></g>` : `<path d="M226 54H322" stroke="${k("#cfe6f0", "#8fa6b4")}" stroke-width="1" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  return `<circle cx="258" cy="22" r="14" fill="${k("#fff", "#8b95a6")}" stroke="#c99a68" stroke-width="2"/><circle cx="258" cy="22" r="12" fill="${k("#cfeafb", "#3c5678")}"/><path d="M250 26l8 -10M256 29l8 -10" stroke="#fff" stroke-width="1.7" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity=".7"/><path d="M224 52H324q-1 24 -16 26H240q-15 -2 -16 -26Z" fill="${k("#fff", "#c4cdd8")}"/><rect x="220" y="49" width="108" height="5" fill="${k("#fff", "#d5dce4")}" rx="2.5" stroke="#c3ccd6" stroke-width=".7"/><path d="M240 78v2M308 78v2" stroke="#c9a227" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>${bath}<path d="M316 50V36q0 -5 -7 -5h-3v4" stroke="#8b98a8" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="320" cy="42" r="2" fill="#e5383b"/>${solar ? pv : `<path d="M334 18V52M352 18V52M334 24H352M334 32H352M334 40H352M334 48H352" stroke="${k("#8b98a8", "#aeb8c6")}" stroke-width="1.9" fill="none" stroke-linecap="round" stroke-linejoin="round"/><rect x="336" y="24" width="14" height="19" fill="#ff9d7a" rx="1"/><path d="M336 38h14" stroke="#fff" stroke-width="1.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`}${tank}`;
};

// The picture fades in right of the header's text, whatever its length and the card's width: --sf0 and --sf1 are where
// the fade starts and ends in the picture. `limit`: the share of the picture the text may cover at most.
export const fitScene = (root, text, limit) => {
  const banner = root?.querySelector?.(".banner");
  const box = banner?.querySelector?.(".room")?.getBoundingClientRect?.();
  if (!box?.width || !banner.style?.setProperty) return;
  let end = 0;
  for (const n of banner.querySelectorAll(text)) {
    const range = document.createRange();
    range.selectNodeContents(n);
    end = Math.max(end, Math.min(n.getBoundingClientRect().right, range.getBoundingClientRect().right));
  }
  const from = Math.round(Math.min(Math.max(end - box.left - 4, 0), box.width * limit));
  banner.style.setProperty("--sf0", `${from}px`);
  banner.style.setProperty("--sf1", `${from + Math.round(box.width * 0.15)}px`);
};

export const whIcon = (d) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const WH_SVG = {
  power: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  energy: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  mode: '<path d="M20 11a8 8 0 0 0-14.3-4.9M4 13a8 8 0 0 0 14.3 4.9"/><path d="M20 4v4h-4M4 20v-4h4"/>',
  tariff: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  water: '<path d="M14 14.8V5a2 2 0 0 0-4 0v9.8a4 4 0 1 0 4 0z"/><path d="M12 11v6"/>',
  back: '<rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M8.5 7V5.5A1.5 1.5 0 0 1 10 4h4a1.5 1.5 0 0 1 1.5 1.5V7M3 12h18"/>',
  eco: '<path d="M5 19c0-8 5-13 15-14-1 10-6 15-14 15"/><path d="M5 19c3-4 6-6 9-7"/>',
  boost: '<path d="M12 3c.8 3 4.5 5 4.5 9.5a4.5 4.5 0 0 1-9 0c0-2.3 1.2-3.6 2.3-4.5 0 1.8.9 3 2.2 3.2-.4-3-1-5.5 0-8.2z"/>',
  heat_pump: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="1.5"/><path d="M12 10.5V5M13.3 12.8l4.7 2.7M10.7 12.8L6 15.5"/>',
  drop: '<path d="M12 3c-3.5 4.5-6 7.6-6 10.5a6 6 0 0 0 12 0C18 10.6 15.5 7.5 12 3z"/>',
  relay: '<path d="M12 3v9M6.3 7a8 8 0 1 0 11.4 0"/>',
  standby: '<circle cx="12" cy="12" r="9"/><path d="M10 9v6M14 9v6"/>',
};
// The icon of a mode, from its name.
export const whModeIcon = (mode) => {
  const n = whNorm(mode);
  if (WH_BOOST.test(n) || /performance|comfort|confort/.test(n)) return "boost";
  if (/eco|green|smart|saving|spar/.test(n)) return "eco";
  if (/heat_?pump|pac|hybrid/.test(n)) return "heat_pump";
  if (/electric|resist|element/.test(n)) return "power";
  if (/auto|program|schedul/.test(n)) return "mode";
  return "drop";
};
