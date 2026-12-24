// ---------------------------------------------------------------------------
// The picture of the header: the tank and what heats its water
// ---------------------------------------------------------------------------
import { decorSvg } from "./scene-furniture.js";
import { dotSvg, fadeSvg, glowSvg, labelSvg, nextId, pathSvg, plantSvg, rectSvg, screwSvg, seq, sheenSvg } from "./scene-kit.js";

const HEAT = "#ff7a1a";
const animate = (attrs, dur, begin = 0) => `<animate ${attrs} dur="${dur.toFixed(2)}s"${begin ? ` begin="${begin.toFixed(2)}s"` : ""} repeatCount="indefinite"/>`;

// The tank, its hot water above the cold (`share`, null when unknown), its temperature on it, under its two pipes.
const tankSvg = (k, { state, share, temp, loop }) => {
  const heats = state === "heating" || state === "boost";
  const pale = ["away", "off", "offline", "error"].includes(state);
  const unknown = share == null;
  const hot = unknown ? k("#c3cad4", "#59626e") : pale ? "#e9b79b" : state === "boost" ? "#ff6a35" : "#ff9142";
  const cold = pale ? "#9fc3e3" : "#4aa3ee";
  const level = 8 + 66 * (unknown ? 1 : Math.min(1, Math.max(0, share)));
  const sway = heats && loop ? `<animateTransform attributeName="transform" type="translate" values="0 0;-6 0;0 0" dur="${loop}s" repeatCount="indefinite"/>` : "";
  const water = unknown || share >= 1 ? "" : `<g>${sway}${pathSvg(`M315 ${level}q8.500 -5 17 0t17 0t17 0t17 0V80H315Z`, cold)}</g>`;
  const bubbles = heats
    ? `${[[336, 60, 2.2], [343, 50, 1.6], [350, 66, 1.8], [359, 48, 1.8], [366, 58, 2.4]]
        .map(([x, y, r], i) => {
          const dur = loop * (i % 2 ? 1 : 0.7);
          return loop ? `<circle cx="${x}" cy="70" r="${r}" fill="#fff" opacity="0">${animate('attributeName="cy" from="70" to="42"', dur, -i * 0.4)}${animate('attributeName="opacity" values="0;.8;.6;0"', dur, -i * 0.4)}</circle>` : dotSvg(x, y, r, "#fff", 'opacity=".75"');
        })
        .join("")}<g>${pathSvg("M334 70h6l3 -5l5 8l5 -8l5 8l3 -3h8", "none", "#ffe0b8", 2.6)}${loop ? animate('attributeName="opacity" values=".45;1;.45"', loop / 2) : ""}</g>`
    : "";
  const clip = nextId();
  const pipes = `<g${heats && loop ? ' class="pl"' : ""}>${pathSvg("M398 0V30h-22", "none", "#e53935", 5)}${heats && loop ? animate('attributeName="opacity" values="1;.55;1"', loop) : ""}</g>${pathSvg("M412 0V62h-34", "none", "#1e88e5", 5)}`;
  const lamp = heats ? "#ff3b30" : state === "error" ? "#e53935" : pale ? "#8d98a6" : "#2e9e44";
  return (
    pipes + rectSvg(322, 3, 60, 76, k("#ffffff", "#c3ccd8"), 17, 'stroke="#8d98a6" stroke-width="2"') + `<clipPath id="${clip}"><rect x="327" y="8" width="50" height="66" rx="13"/></clipPath><g clip-path="url(#${clip})">${rectSvg(327, 8, 50, 66, hot)}${water}${bubbles}</g>` +
    sheenSvg(322, 3, 60, 76, 17, 0.42, 0.2) + rectSvg(330, 1, 44, 4, k("#8d98a6", "#66718c"), 2) + [[330, 13], [374, 13], [330, 69], [374, 69]].map(([x, y]) => screwSvg(x, y, 1.4)).join("") +
    rectSvg(393, 20, 10, 5, "#f0b429", 1.5) + rectSvg(407, 42, 10, 5, "#f0b429", 1.5) + pathSvg("M398 18v-4M412 40v-4", "none", "#c23b2e", 2.4) +
      rectSvg(344, 79, 6, 3, "#5b6778", 1) + rectSvg(356, 79, 6, 3, "#5b6778", 1) +
    (temp ? rectSvg(332, 20, 40, 20, "#1f2733", 6) + rectSvg(332, 20, 40, 9, "#ffffff", 5, 'opacity=".09"') + labelSvg(352, 35, temp, temp.length > 4 ? 11.5 : 15, "#fff") : "") +
      dotSvg(344, 46, 1.8, lamp) + dotSvg(352, 46, 1.8, "#dfe5eb") + dotSvg(360, 46, 1.8, "#dfe5eb")
  );
};

// The outdoor unit of a heat pump water heater, its fan turning while it heats.
const heatPumpSvg = (k, on, loop) => {
  const spin = on && loop ? `<animateTransform attributeName="transform" type="rotate" from="0 246 51" to="360 246 51" dur="${(loop / 3).toFixed(2)}s" repeatCount="indefinite"/>` : "";
  const blades = seq(5).map((i) => pathSvg("M0 0q-3 -10 4 -18q8 6 3 14Z", on ? "#7fd0ff" : "#dfe5eb", null, 1, `transform="translate(246 51) rotate(${i * 72})"`)).join("");
  const wind = on ? `<g>${seq(3).map((i) => pathSvg(`M208 ${36 + i * 13}h-16`, "none", "#3fb6ff", 3)).join("")}${loop ? animate('attributeName="opacity" values=".25;1;.25"', loop) : ""}</g>` : "";
  return (
    rectSvg(214, 24, 92, 54, k("#eceff3", "#aeb8c6"), 5, 'stroke="#8d98a6" stroke-width="1.6"') + dotSvg(246, 51, 21, "#39424e") +
      `<g>${blades}${spin}</g>` + dotSvg(246, 51, 4, "#8d98a6") + seq(5).map((i) => rectSvg(276, 34 + i * 8, 22, 3, "#8d98a6", 1.5)).join("") +
      sheenSvg(214, 24, 92, 54, 5, 0.4, 0.16) +
    dotSvg(246, 51, 21, "none", 'stroke="#8d98a6" stroke-width="1.6"') + dotSvg(246, 51, 14, "none", 'stroke="#aab4c1" stroke-width=".8"') +
      pathSvg("M225 51h42M246 30v42", "none", "#aab4c1", 0.8) + [[219, 29], [301, 29], [219, 73], [301, 73]].map(([x, y]) => screwSvg(x, y, 1.4)).join("") +
    rectSvg(222, 78, 12, 3, "#39424e", 1) + rectSvg(286, 78, 12, 3, "#39424e", 1) + pathSvg("M306 40H322M306 58H322", "none", "#c98a4b", 4) + wind
  );
};

// The solar panel of a PV-routed one, under the real sun or moon.
const panelSvg = (k, moon) => {
  const cells = seq(5).map((i) => pathSvg(`M${214 + i * 19.5} 14L${200 + i * 26.5} 60`, "none", "#cfe0f5", 1.4)).join("") +
    seq(4).map((i) => pathSvg(`M${214 - i * 4.6} ${14 + i * 15.3}H${292 + i * 4.6}`, "none", "#cfe0f5", 1.4)).join("");
  const orb = moon ? glowSvg(222, 8, 26, "#dfe8ff", 0.4) + dotSvg(222, 8, 7, "#f1ecd2") + dotSvg(220, 6, 1.3, "#d6cfae") +
    dotSvg(224.5, 9.5, 1.7, "#d6cfae") : glowSvg(222, 8, 34, "#ffd766", 0.8) + dotSvg(222, 8, 9, "#ffb91f");
  return orb + fadeSvg("M214 14H292L306 60H200Z", moon ? "#1d3a63" : "#1f5fae", 1, 0.85) + cells + rectSvg(249, 60, 7, 20, "#8d98a6") +
    pathSvg("M214 14H292", "none", "#eef4fb", 2) + pathSvg("M200 60H306", "none", "#dfe8f3", 2.6) + pathSvg("M222 24l18 -8M226 38l34 -20", "none", "#ffffff", 2, 'opacity=".35"') +
    rectSvg(240, 78, 25, 3, "#66718c", 1);
};

// `shift`: how far right the picture may stand, without a zoom button in its corner.
// The header: the tank, large, and what heats its water, in a quiet bathroom. `heatPump`, `solar`: with an outdoor unit, with
// a solar panel whose current runs to the tank while it heats by day (`moon`: the sun is down).
export const heaterScene = (k, look) => {
  const { state, heatPump, solar, moon, loop, shift } = look;
  const placed = (svg) => (shift ? `<g transform="translate(${shift} 0)">${svg}</g>` : svg);
  const heats = state === "heating" || state === "boost";
  const light = heats ? glowSvg(352, 40, 115, HEAT, 0.55, 80) : "";
  const tank = `<g class="tank">${tankSvg(k, look)}</g>`;
  if (!heatPump && !solar) return decorSvg(k, "bathroom", 4, undefined, [356, 38, 50, 46]) + placed(light + tank);
  const fed = heats && !moon;
  const run = fed && loop ? animate('attributeName="stroke-dashoffset" from="9" to="0"', loop / 3) : "";
  const wire = (d) => `<path d="${d}" fill="none" stroke="${fed ? "#ffb300" : "#8d98a6"}" stroke-width="${fed ? 4 : 3}" stroke-linecap="round"${fed ? ' stroke-dasharray="5 4"' : ""}>${run}</path>`;
  if (!heatPump) return placed(`${light}<g class="pv">${panelSvg(k, moon)}${wire("M306 44H322")}</g>${tank}`);
  const pv = solar ? `<g class="pv"><g transform="translate(130 -9) scale(.5)">${panelSvg(k, moon)}</g>${wire("M283 12H322")}</g>` : "";
  return placed(light + pv + heatPumpSvg(k, heats, loop) + tank) + (shift ? "" : plantSvg(k, 440));
};
