// "A fat little clay fish flung by Father Dagon (Shoal Slap): slate-blue back, pale cream belly, coral-pink fins
//  and tail, a big yellow bead eye and a gaping mouth; facing right, staged three-quarter. 60 px on screen." Static.
import { MAT } from './proplib.js';
export const meta = { name: 'prop-fish', light: 'studio', backdrop: 0xeedcc0, floats: true };

export function build({ sd, op, piece, bead, root, onSurface }) {
  const SLATE = 0x6a8496, BELLY = 0xe6d8aa, CORAL = 0xea8a88, EYE = 0xf2d24a, MOUTH = 0x6e2a3a;
  const body = root.part('body', { turn: [0, -0.6, 0] });
  const C = [0, 0.36, 0.02];
  let fish = op.blend(0.08, sd.ellipsoid(0, 0.36, 0.05, 0.17, 0.27, 0.42), sd.ellipsoid(0, 0.34, -0.3, 0.1, 0.15, 0.22));
  fish = op.carve(0.02, fish, sd.ellipsoid(0, 0.3, 0.47, 0.07, 0.06, 0.08));               // gaping mouth
  body.add(piece(fish, SLATE, { seed: 2, lumps: 0.7, dents: 1, detail: 25, material: MAT }));
  body.add(piece(op.skin(fish, sd.ellipsoid(0, 0.16, 0.08, 0.3, 0.16, 0.42), 0.03), BELLY, { seed: 3, lumps: 0.4, dents: 0, detail: 34, material: MAT }));
  body.add(piece(sd.ellipsoid(0, 0.3, 0.43, 0.06, 0.05, 0.04), MOUTH, { seed: 4, lumps: 0.2, dents: 0, detail: 60, material: MAT }));
  // tail: two thick lobes in a V, dorsal fin, side fins
  const fins = op.union(
    op.blend(0.03, sd.ellipsoid(0, 0.48, -0.62, 0.045, 0.17, 0.11), sd.ellipsoid(0, 0.2, -0.62, 0.045, 0.17, 0.11), sd.ellipsoid(0, 0.34, -0.5, 0.05, 0.1, 0.08)),
    sd.ellipsoid(0, 0.62, -0.05, 0.045, 0.1, 0.2),
    op.rotateZ(sd.ellipsoid(-0.17, 0.24, 0.12, 0.045, 0.06, 0.1), 0.3),
    op.rotateZ(sd.ellipsoid(0.17, 0.24, 0.12, 0.045, 0.06, 0.1), -0.3));
  body.add(piece(fins, CORAL, { seed: 5, lumps: 0.6, dents: 0.5, detail: 36, material: MAT }));
  for (const s of [-1, 1]) body.add(bead(onSurface(fish, C, [s * 0.75, 0.3, 0.75], 0.02), 0.055, EYE));
  body.attach('Core', C);
  return { poses: {}, clips: {} };
}
