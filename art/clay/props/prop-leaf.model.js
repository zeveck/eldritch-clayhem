// "A clay leaf sprouting at a victim's head (Shub's Horror): one fat, pointed moss-green leaf with a pressed
//  centre vein and a stubby stem, curling up and to the right. 40 px on screen." Static.
import { MAT } from './proplib.js';
export const meta = { name: 'prop-leaf', light: 'studio', backdrop: 0xeedcc0, floats: true };

export function build({ sd, op, piece, root }) {
  const LEAF = 0x7fa040, STEM = 0x5a6536;
  const body = root.part('body', { turn: [0, -1.25, 0] });
  // a lens shape: two overlapping spheres, flattened, tilted up and forward
  let leaf = op.intersect(sd.sphere(0.3, 0, 0, 0.5), sd.sphere(-0.3, 0, 0, 0.5));
  leaf = op.scale(leaf, 1.3, 1.6, 0.3);
  for (const s of [-1, 1]) leaf = op.carve(0.01, leaf, sd.capsule([0, -0.5, s * 0.1], [0, 0.55, s * 0.1], 0.03));
  leaf = op.move(op.rotateZ(op.rotateX(leaf, 0.3), -0.35), 0.12, 0.58, 0.05);
  body.add(piece(leaf, LEAF, { seed: 151, lumps: 0.6, dents: 0.6, detail: 40, material: MAT }));
  body.add(piece(sd.coil([[0, 0.0, -0.06], [0, 0.1, -0.06], [0, 0.18, 0.0]], 0.045, 0.04), STEM, { seed: 152, lumps: 0.3, dents: 0, detail: 50, material: MAT }));
  return { poses: {}, clips: {} };
}
