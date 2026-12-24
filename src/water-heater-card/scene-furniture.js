// ---------------------------------------------------------------------------
// The furniture of the room, kept quiet behind the subject
// ---------------------------------------------------------------------------
import { fadedIn, muted } from "./scene-kit.js";

// Its drawing: `{day|night}` where the two differ. In full colour here, muted towards the wall by decorSvg(). The same
// rooms are drawn by the other ha-* cards.
export const DECOR_PARTS = {
  bathroom: `<g transform="translate(-780 0)">
    <path d="M1140 0 V6" stroke="{#8b95a5|#7a849a}" stroke-width="1.2"/>
    <path d="M1131 13 Q1140 2 1149 13Z" fill="{#bfc5cf|#5d6479}"/>
    <circle cx="980" cy="22" r="9" fill="{#e6e5e1|#42495a}" stroke="{#8b95a5|#7a849a}"/>
    <g>
    <path d="M980 22 L980 15 A7 7 0 0 1 985 17Z M980 22 L987 22 A7 7 0 0 1 985 27Z M980 22 L980 29 A7 7 0 0 1 975 27Z M980 22 L973 22 A7 7 0 0 1 975 17Z" fill="{#8b93a1|#798295}"/></g>
    <g transform="translate(748 -10) scale(1.15)">
    <path d="M224 54h76v10q0 13 -12 13h-52q-12 0 -12 -13Z" fill="{#fff|#aeb8c6}" stroke="#c3ccd6"/>
    <rect x="220" y="51" width="84" height="5" fill="{#fff|#c4cdd8}" rx="2.5" stroke="#c3ccd6" stroke-width="0.8"/>
    <path d="M232 77v3M292 77v3" stroke="#8b98a8" stroke-width="3" stroke-linecap="round"/>
    <path d="M232 51V26q0 -5 6 -5h6" stroke="#8b98a8" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M240 21h10l2 5h-14Z" fill="#8b98a8"/>
    <path d="M241 29v14M245 30v15M249 29v14" stroke="#7cc4ee" stroke-width="1.5" stroke-linecap="round" stroke-dasharray="2.5 3"/>
    <g fill="#fff" opacity="0.92" stroke="#cfe6f2" stroke-width="0.6">
    <circle cx="258" cy="49" r="6"/>
    <circle cx="268" cy="47" r="7"/>
    <circle cx="279" cy="49" r="6"/>
    <circle cx="288" cy="50" r="4"/></g></g>
    <ellipse cx="1180" cy="34" rx="16" ry="20" fill="{#bfcad8|#50586a}" stroke="{#8b95a5|#7a849a}" stroke-width="1.5"/>
    <path d="M1172 26 l8 -6 M1172 34 l12 -10" stroke="#fff" stroke-width="1.4" opacity="0.6"/>
    <rect x="1156" y="58" width="48" height="5" rx="2" fill="{#ededed|#bec4ce}" stroke="{#8b95a5|#7a849a}"/>
    <path d="M1180 58 V53 H1186" fill="none" stroke="{#8b95a5|#7a849a}" stroke-width="2"/>
    <rect x="1160" y="63" width="40" height="15" rx="2" fill="{#a48764|#5e4c3b}"/>
    <path d="M1180 63 V78" stroke="{#e4e8ee|#1f232b}" stroke-width="1"/>
    <path d="M1226 40 H1256" stroke="{#8b95a5|#7a849a}" stroke-width="2"/>
    <rect x="1230" y="40" width="22" height="26" rx="2" fill="{#65b1bf|#376f79}"/>
    <path d="M1230 60 H1252" stroke="#fff" stroke-width="1.5" opacity="0.6"/></g>`,
};

// The furniture of a room, muted, fading in after the text.
export const decorSvg = (k, name) => {
  const parts = DECOR_PARTS[name].replace(/\{([^{}|]*)\|([^{}|]*)\}/g, k("$1", "$2"));
  return fadedIn(muted(k, parts, k(0.34, 0.38)));
};
