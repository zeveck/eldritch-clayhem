// proplib.js: small shared helpers for the Eldritch Clayhem props (puppet units, ~1 tall, y = 0 floor, facing +Z).
export const MAT = { detail: 1.5, prints: 0.8, shine: 0.2, scale: 6, wax: 0.5, tint: 0.7 };
export const STONEMAT = { detail: 1.8, prints: 0.6, shine: 0.12, scale: 5, wax: 0.35, tint: 0.9 };
export const GOLDMAT = { detail: 1.1, prints: 0.6, shine: 0.32, scale: 9, wax: 0.6, tint: 0.6 };
export const GLOSS = { detail: 0.6, prints: 0.3, shine: 0.6, scale: 6, wax: 0.5, tint: 0.5 };
export const norm = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
export const add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
// keep only y >= y0
export const above = ({ sd, op }, f, y0 = 0) => op.intersect(f, sd.box(0, y0 + 2, 0, 4, 2, 4, 0.001));
// a half-space through point c whose outward... keeps points on the side n points to; n = (0, sin e, cos e) (e radians)
export function halfX({ sd, op }, e, c) {
  const B = 3;
  return op.move(op.rotateX(sd.box(0, B, 0, B, B, B, 0.001), Math.PI / 2 - e), ...c);
}
// pop-in clip on a part that squashes (pivot at its bottom): flat -> stretched -> settle -> rest
export function popClip(part, { frames = 8 } = {}) {
  return {
    poses: {
      popLow: { [part]: { squash: 0.35 } },
      popUp: { [part]: { squash: 1.22 } },
      popSettle: { [part]: { squash: 0.9 } },
      popOver: { [part]: { squash: 1.04 } },
    },
    clip: { loop: false, keys: [[0, 'popLow'], [2, 'popUp', 'out'], [4, 'popSettle'], [6, 'popOver'], [frames - 1, 'rest']] },
  };
}
