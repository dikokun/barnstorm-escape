// The campaign: three 500 m zones between the farm and the pine
// sanctuary, each with its own palette, backdrop props and hazard
// mix. The CampaignDirector owns the zone table, blends palettes
// across the boundary fades, places the zone gates, and tells the
// course generator which hazards belong to the ground underfoot —
// so a run visibly travels: dusk farm, ember oven yard, dawn ridge.

import { clamp, lerp } from "./utils.js";
import { GOAL_METERS, zoneIndexAt } from "./terrain.js";

export const ZONE_LENGTH_METERS = 500;
export const PALETTE_BLEND_METERS = 70;

export const ZONE_PALETTES = [
  {
    // Zone 1 — THE RED BARN RAFTERS: harvest dusk, purple to ember.
    sky: ["#141836", "#3b1e54", "#b52b3c", "#f77f00", "#fcbf49"],
    sun: "#fff3b0",
    starAlpha: 1,
    hillFar: "#241738",
    hillNear: "#3a1c38",
    pine: "#261429",
    earth: ["#5c2c16", "#3b1b12", "#1c0d0e"],
    crust: "#e07a22",
    crustHi: "#fcbf49",
    barn: "#5c1a28",
    barnDark: "#451524",
  },
  {
    // Zone 2 — THE BRICK OVEN COURTYARD: industrial ember red, slate
    // hills, brick earth, chimney smoke instead of barns.
    sky: ["#170f14", "#2e1420", "#6e1423", "#e85d04", "#faa307"],
    sun: "#ffb703",
    starAlpha: 0.45,
    hillFar: "#1f1626",
    hillNear: "#33202b",
    pine: "#1c1016",
    earth: ["#4a2320", "#2c1414", "#170b0b"],
    crust: "#e36414",
    crustHi: "#faa307",
    barn: "#6e1423",
    barnDark: "#370617",
  },
  {
    // Zone 3 — TWILIGHT ORCHARD RIDGE: green dawn breaking over the
    // orchard, gold rim light, the sanctuary close enough to smell.
    sky: ["#0b2027", "#144552", "#2a6f5e", "#74c69d", "#ffe8a3"],
    sun: "#fff3b0",
    starAlpha: 0.3,
    hillFar: "#0f2a24",
    hillNear: "#1b4332",
    pine: "#081c15",
    earth: ["#3d2c17", "#241708", "#120a04"],
    crust: "#95d5b2",
    crustHi: "#ffe8a3",
    barn: "#1b4332",
    barnDark: "#081c15",
  },
];

export const ZONE_GATES = [
  { atMeters: 500, banner: "BRICK OVEN COURTYARD", sub: "ZONE 2" },
  { atMeters: 1000, banner: "TWILIGHT ORCHARD RIDGE", sub: "ZONE 3" },
];

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function lerpColor(a, b, t) {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  const r = Math.round(lerp(ca[0], cb[0], t));
  const g = Math.round(lerp(ca[1], cb[1], t));
  const bl = Math.round(lerp(ca[2], cb[2], t));
  return `rgb(${r}, ${g}, ${bl})`;
}

function blendPalettes(a, b, t) {
  if (t <= 0) return a;
  if (t >= 1) return b;
  const out = { sky: [], earth: [] };
  for (let i = 0; i < a.sky.length; i++) out.sky.push(lerpColor(a.sky[i], b.sky[i], t));
  for (let i = 0; i < a.earth.length; i++) out.earth.push(lerpColor(a.earth[i], b.earth[i], t));
  for (const key of ["sun", "hillFar", "hillNear", "pine", "crust", "crustHi", "barn", "barnDark"]) {
    out[key] = lerpColor(a[key], b[key], t);
  }
  out.starAlpha = lerp(a.starAlpha, b.starAlpha, t);
  return out;
}

export class CampaignDirector {
  constructor() {
    this.zones = ZONE_PALETTES;
    this.gates = ZONE_GATES;
  }

  // Palette for a course position: the zone's own colours, blending
  // into the next zone across the last PALETTE_BLEND_METERS before
  // each gate so the world changes as the turkey flies, not in a cut.
  paletteAt(meters) {
    const idx = zoneIndexAt(meters);
    if (idx >= this.zones.length - 1) return this.zones[this.zones.length - 1];
    const zoneEnd = (idx + 1) * ZONE_LENGTH_METERS;
    const into = zoneEnd - meters;
    if (into >= PALETTE_BLEND_METERS) return this.zones[idx];
    const t = clamp(1 - into / PALETTE_BLEND_METERS, 0, 1);
    return blendPalettes(this.zones[idx], this.zones[idx + 1], t);
  }

  // Hazard mix per zone: the oven courtyard breathes steam — vents
  // belong to zone 2 ground; zones 1 and 3 keep ovens and cleavers.
  prefersSteamVent(zoneIdx) {
    return zoneIdx === 1;
  }

  gateAt(worldXMeters) {
    return this.gates.find((gate) => Math.abs(gate.atMeters - worldXMeters) < 1) || null;
  }
}

export { GOAL_METERS };
