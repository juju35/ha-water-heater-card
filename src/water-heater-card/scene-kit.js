// ---------------------------------------------------------------------------
// What the header is drawn with: shapes, lights, the wall and the floor.
// A scene is 256 × 90 (x 200 to 456), standing on the floor at y 80.
// ---------------------------------------------------------------------------
// Ids of the gradients and masks: counted again for each scene, so that the same scene always gives the same markup
// (a card lives in its own shadow root, where its ids cannot clash with another's). `prefix` tells its drawings apart.
let idPrefix = "";
let idCount = 0;
export const countIds = (prefix) => {
  idPrefix = prefix;
  idCount = 0;
};
export const nextId = () => `sc-${idPrefix}${++idCount}`;
export const seq = (a, b, step = 1) => {
  const [from, to] = b === undefined ? [0, a] : [a, b];
  return Array.from({ length: Math.max(0, Math.ceil((to - from) / step)) }, (_, i) => from + i * step);
};

// The day or night colours of a scene: called with the two values, it gives the one to use. `t`, `t2` and `hi` are quiet
// tones of the wall, for what must stay behind the subject.
export const scenePalette = ([day, dark, ground, darkGround], night) => {
  const k = (d, n) => (night ? n : d);
  k.n = night;
  k.wall = night ? dark : day;
  k.floor = night ? darkGround : ground;
  k.t = night ? mixHex(k.wall, "#ffffff", 0.075) : mixHex(k.wall, "#40526a", 0.115);
  k.t2 = night ? mixHex(k.wall, "#ffffff", 0.13) : mixHex(k.wall, "#40526a", 0.2);
  k.hi = night ? mixHex(k.wall, "#ffffff", 0.04) : mixHex(k.wall, "#ffffff", 0.55);
  return k;
};
export const mixHex = (a, b, t) => {
  const at = (c, i) => Number.parseInt(c.slice(i, i + 2), 16);
  return `#${[1, 3, 5].map((i) => Math.round(at(a, i) + (at(b, i) - at(a, i)) * t).toString(16).padStart(2, "0")).join("")}`;
};
const greyed = (c, t) => {
  const [r, g, b] = [1, 3, 5].map((i) => Number.parseInt(c.slice(i, i + 2), 16));
  const y = Math.round(0.3 * r + 0.59 * g + 0.11 * b).toString(16).padStart(2, "0");
  return mixHex(c, `#${y}${y}${y}`, t);
};

// Pulls every colour of a drawing towards the wall, `m` from 0 (as it is) to 1 (the wall).
export const muted = (k, svg, m = k(0.56, 0.6)) =>
  svg.replace(/#[0-9a-f]{6}\b|#[0-9a-f]{3}\b/gi, (c) => {
    const full = c.length === 4 ? `#${[...c.slice(1)].map((x) => x + x).join("")}` : c;
    return full === "#000000" ? full : mixHex(greyed(full, 0.42), k.wall, m);
  });

// Shapes, as markup.
export const rectSvg = (x, y, w, h, f, rx = 0, e = "") =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"${rx ? ` rx="${rx}"` : ""} ${e}/>`;

// A shape filled with one colour fading from `o1` to `o2`: light spilling on the floor, a beam.
export const fadeSvg = (d, c, o1, o2, x1 = 0, y1 = 0, x2 = 0, y2 = 1) => {
  const i = nextId();
  return `<linearGradient id="${i}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${c}" stop-opacity="${o1}"/><stop offset="1" stop-color="${c}" stop-opacity="${o2}"/></linearGradient><path d="${d}" fill="url(#${i})"/>`;
};
export const dotSvg = (x, y, r, f, e = "") =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${e}/>`;
export const pathSvg = (d, f = "none", s = null, w = 2, e = "") =>
  `<path d="${d}" fill="${f}"${s ? ` stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"` : ""} ${e}/>`;

// Fades a drawing in from x `a` to x `b_`.
export const fadedIn = (g, a = 202, b_ = 262) => {
  const i = nextId();
  return `<linearGradient id="${i}l" gradientUnits="userSpaceOnUse" x1="${a}" y1="0" x2="${b_}" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff"/></linearGradient><mask id="${i}" maskUnits="userSpaceOnUse" x="150" y="-20" width="320" height="120"><rect x="150" y="-20" width="320" height="120" fill="url(#${i}l)"/></mask><g mask="url(#${i})">${g}</g>`;
};
export const labelSvg = (x, y, t, sz, f, a = "middle", w = 700) =>
  `<text x="${x}" y="${y}" font-family="Roboto, sans-serif" font-size="${sz}" font-weight="${w}" fill="${f}" text-anchor="${a}">${t}</text>`;

// A halo around (x, y), in the colour of a light.
export const glowSvg = (x, y, r, c, o = 0.6, ry = null) => {
  const i = nextId();
  return `<radialGradient id="${i}"><stop offset="0" stop-color="${c}" stop-opacity="${o}"/><stop offset=".45" stop-color="${c}" stop-opacity="${o * 0.45}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient><ellipse cx="${x}" cy="${y}" rx="${r}" ry="${ry || r}" fill="url(#${i})"/>`;
};
export const band = (y, h, c) =>
  rectSvg(-1200, y, 1656, h, c);
export const tiled = (w, h, inner, x, y, ww, hh, e = "") => {
  const i = nextId();
  return `<pattern id="${i}" width="${w}" height="${h}" patternUnits="userSpaceOnUse">${inner}</pattern><rect x="${x}" y="${y}" width="${ww}" height="${hh}" fill="url(#${i})" ${e}/>`;
};
export const plantSvg = (k, x, m = 0.42, z = 1) =>
  muted(k, `<g transform="translate(${x} 80) scale(${z})"><path d="M0 -10Q-9 -16 -10 -27Q-1 -22 0 -10M0 -10Q9 -15 11 -25Q2 -21 0 -10M0 -10Q-3 -22 1 -33Q5 -22 0 -10M0 -10Q-10 -10 -14 -17Q-5 -18 0 -10M0 -10Q9 -9 14 -15Q6 -17 0 -10" fill="#4aa564"/><path d="M0 -10Q-5 -18 -9 -25M0 -10Q5 -17 10 -24M0 -10Q0 -22 1 -31" stroke="#2f8048" stroke-width=".8" fill="none"/><path d="M-7 -11H7L5 0H-5Z" fill="#d0744a"/><rect x="-8" y="-13" width="16" height="3.2" rx="1" fill="#e08a5e"/><path d="M-5.6 -6H5.6" stroke="#a8532f" stroke-width=".8"/></g>`, m);
export const sheenSvg = (x, y, w, h, rx = 0, a = 0.3, b = 0.16) => {
  const i = nextId();
  return `<linearGradient id="${i}"><stop offset="0" stop-color="#fff" stop-opacity="${a}"/><stop offset=".22" stop-color="#fff" stop-opacity="${a * 0.35}"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="${b}"/></linearGradient><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="url(#${i})"/>`;
};
export const screwSvg = (x, y, r = 1.5) =>
  dotSvg(x, y, r, "#dfe5eb", 'stroke="#7a8594" stroke-width=".5"') + pathSvg(`M${x - r * 0.6} ${y - r * 0.6}l${r * 1.2} ${r * 1.2}`, "none", "#5b6778", 0.5);

// Wall and floor, by day and by night.
export const WALLS = {
  main: ["#ddf1f4", "#1a2d35", "#b4bec8", "#46505c"],
};

// The tiled wall of any width: the scene stands on its right edge (x 456), the tiles repeat to the left.
export const wallSvg = (k) => {
  const w = k.wall;
  const skirting = k("#ffffff", "#59616f");
  const tiles = pathSvg("M0 8.5H18M0 17.5H18M4 8.5V17.5M13 0V8.5M13 17.5V18", "none", mixHex(w, k("#3f6c80", "#ffffff"), k(0.13, 0.06)), 0.8);
  return band(0, 80.5, w) + fadeSvg("M-1200 0H456V80H-1200Z", k("#6b5a48", "#000000"), 0, k(0.1, 0.22)) + tiled(18, 18, tiles, -1200, 0, 1656, 74) +
    band(73.5, 7, skirting) + band(73.5, 1, mixHex(skirting, "#5b6778", 0.22)) + band(78.6, 1.4, mixHex(skirting, "#5b6778", 0.18));
};

// The 10 px of tiles under it.
export const floorSvg = (k) => {
  const c = k.floor;
  const joint = mixHex(c, "#000000", 0.2);
  return band(80, 10, c) + tiled(24, 90, pathSvg("M12 80v10", "none", joint, 0.9), -1200, 80, 1656, 10) + band(80, 1.4, mixHex(c, "#ffffff", k(0.25, 0.12))) +
    band(81.4, 0.8, joint);
};
