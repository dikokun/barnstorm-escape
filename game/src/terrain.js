// The course: 1,500 metres of rolling harvest hills between the farm
// and the pine sanctuary, defined by one analytic heightfield so the
// physics, the generator and every renderer agree on the ground.

import { clamp } from "./utils.js";

export const GOAL_METERS = 1500;
export const PIXELS_PER_METER = 26;
export const GOAL_WORLD_X = GOAL_METERS * PIXELS_PER_METER;

export const ZONE_NAMES = ["RED BARN RAFTERS", "BRICK OVEN COURTYARD", "TWILIGHT ORCHARD RIDGE"];
export const ZONE_CALLOUTS = [
  "ZONE 1: THE RED BARN RAFTERS",
  "ZONE 2: THE BRICK OVEN COURTYARD!",
  "ZONE 3: TWILIGHT ORCHARD RIDGE!",
];

export function zoneIndexAt(meters) {
  return meters < 500 ? 0 : meters < 1000 ? 1 : 2;
}

// Rolling hills in logical Y coordinates (baseline ~545). Amplitude
// fades near the start gate and the finish sanctuary so both ends of
// the course sit on calm plateaus.
export function terrainY(worldX) {
  const base = 545;
  const startFade = clamp(worldX / 450, 0, 1);
  const endFade = clamp((GOAL_WORLD_X - worldX) / 550, 0, 1);
  const ampScale = 0.28 + 0.72 * Math.min(startFade, endFade);
  const h1 = Math.sin(worldX * 0.0024) * 96;
  const h2 = Math.sin(worldX * 0.0056 + 1.1) * 44;
  const h3 = Math.cos(worldX * 0.0011 - 0.5) * 52;
  return base + (h1 + h2 + h3) * ampScale;
}

// Positive slope = downhill (dive it!), negative = uphill.
export function terrainSlope(worldX) {
  const eps = 4;
  return (terrainY(worldX + eps) - terrainY(worldX - eps)) / (2 * eps);
}
