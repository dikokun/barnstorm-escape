// Shared helpers for Barnstorm Escape: clamping, interpolation, the
// cel-shaded text and rounded-panel drawing every screen uses, and a
// point-to-segment distance for the cleaver blade collision test.

export const INK = "#1a0f18";

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function roundRectPath(c, x, y, w, h, r) {
  const wSafe = Math.max(0, w);
  const hSafe = Math.max(0, h);
  const rad = Math.max(0, Math.min(r, wSafe * 0.5, hSafe * 0.5));
  c.beginPath();
  c.moveTo(x + rad, y);
  c.arcTo(x + wSafe, y, x + wSafe, y + hSafe, rad);
  c.arcTo(x + wSafe, y + hSafe, x, y + hSafe, rad);
  c.arcTo(x, y + hSafe, x, y, rad);
  c.arcTo(x, y, x + wSafe, y, rad);
  c.closePath();
}

// Storybook text: heavy fill with a thick ink outline, centred.
export function celText(c, text, x, y, font, fill, strokeW = 4.5) {
  c.save();
  c.font = font;
  c.textAlign = "center";
  c.textBaseline = "middle";
  if (strokeW > 0) {
    c.lineJoin = "round";
    c.miterLimit = 2;
    c.lineWidth = strokeW;
    c.strokeStyle = INK;
    c.strokeText(text, x, y);
  }
  c.fillStyle = fill;
  c.fillText(text, x, y);
  c.restore();
}

export function distToSegment(px, py, ax, ay, bx, by) {
  const vx = bx - ax;
  const vy = by - ay;
  const wx = px - ax;
  const wy = py - ay;
  const c1 = vx * wx + vy * wy;
  if (c1 <= 0) return Math.hypot(px - ax, py - ay);
  const c2 = vx * vx + vy * vy;
  if (c2 <= c1) return Math.hypot(px - bx, py - by);
  const t = c1 / c2;
  return Math.hypot(px - (ax + t * vx), py - (ay + t * vy));
}
