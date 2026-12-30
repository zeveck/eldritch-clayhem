// "An iridescent opal orb from Yog-Sothoth's cluster, in clay: a lumpy pearly lilac sphere with pink, teal and gold
//  marbled swirls pressed on and one gold-lidded slit eye; floats. 60 px on screen (All-in-One, Yog Horror)." Static.
import { MAT } from './proplib.js';
export const meta = { name: 'prop-orb', light: 'studio', backdrop: 0xeedcc0, floats: true };

export function build({ sd, op, piece, bead, root, onSurface }) {
  const PINK = 0xf8cadb, TEAL = 0xbdeee6, GOLD = 0xf8e4ac, LILAC = 0xddc6f2, SLIT = 0x3c2650;
  const M = { ...MAT, shine: 0.55, wax: 0.8, tint: 0.6 };
  const body = root.part('body', { turn: [0, -0.6, 0] });
  const C = [0, 0.46, 0];
  const ball = sd.sphere(...C, 0.45);
  body.add(piece(ball, LILAC, { seed: 3, lumps: 0.7, dents: 1, detail: 21, material: M }));
  const swirl = (pts, r) => sd.coil(pts.map((d) => onSurface(ball, C, d, 0.03)), r, r * 0.7);
  body.add(piece(swirl([[-0.3, 0.8, 0.6], [-0.9, 0.55, 0.1], [-1, 0.1, -0.2], [-0.8, -0.35, 0.1], [-0.4, -0.6, 0.6]], 0.065), PINK, { seed: 4, lumps: 0.5, dents: 0, detail: 30, material: M }));
  body.add(piece(swirl([[-0.2, -0.3, 1], [-0.7, -0.75, 0.6], [-0.95, -0.4, -0.3]], 0.06), TEAL, { seed: 5, lumps: 0.5, dents: 0, detail: 30, material: M }));
  body.add(piece(swirl([[0.1, 0.95, 0.3], [-0.4, 0.85, -0.3], [-0.6, 0.5, -0.7]], 0.05), GOLD, { seed: 6, lumps: 0.5, dents: 0, detail: 32, material: M }));
  const eyeAt = onSurface(ball, C, [-0.6, 0.15, 0.6], 0.0);
  body.add(piece(op.skin(ball, sd.ellipsoid(...eyeAt, 0.17, 0.14, 0.17), 0.035), GOLD, { seed: 7, lumps: 0.3, dents: 0, detail: 44, material: M }));
  const slit = sd.capsule(onSurface(ball, C, [-0.6, 0.31, 0.58], -0.04), onSurface(ball, C, [-0.6, -0.01, 0.62], -0.04), 0.03);
  body.add(piece(slit, SLIT, { seed: 8, lumps: 0, dents: 0, detail: 70, material: { ...M, shine: 0.9 } }));
  body.attach('Core', C);
  return { poses: {}, clips: {} };
}
