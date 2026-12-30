// "A terracotta clay flower pot with a sapling (Shub's Horror: the victim's head-crop is set on the sapling): a
//  thumb-dented orange-brown pot with a rolled rim, dark soil, and a thin crooked green sapling with three leaves
//  and a flat top to sit a head on; turned three-quarter. 160 px on screen." Static.
import { MAT, above } from './proplib.js';
export const meta = { name: 'prop-pot', light: 'studio', backdrop: 0xeedcc0 };

export function build({ sd, op, piece, root }) {
  const POT = 0xc0683c, POT_D = 0xa8572e, SOIL = 0x3c2e26, STEM = 0x6a7a3a, LEAF = 0x6f8a3a;
  const body = root.part('body', { turn: [0, -0.6, 0] });
  let pot = op.blend(0.04, sd.cone(0, 0.0, 0, 0.2, 0.28, 0.5), sd.cylinder(0, 0.2, 0, 0.22, 0.2, 0.05));
  pot = above({ sd, op }, op.carve(0.02, pot, sd.cylinder(0, 0.52, 0, 0.23, 0.08, 0.03)), 0);
  body.add(piece(pot, POT, { seed: 161, lumps: 0.8, dents: 2, detail: 22, floor: 0, material: MAT }));
  body.add(piece(sd.torus(0, 0.5, 0, 0.27, 0.06), POT_D, { seed: 162, lumps: 0.6, dents: 1, detail: 36, material: MAT }));
  body.add(piece(sd.cylinder(0, 0.45, 0, 0.24, 0.06, 0.02), SOIL, { seed: 163, lumps: 1, dents: 1, detail: 34, material: MAT }));
  const stem = [[0, 0.46, 0], [0.02, 0.6, 0.02], [-0.02, 0.74, 0.0], [0.01, 0.88, -0.02], [0, 0.96, 0]];
  body.add(piece(sd.coil(stem, 0.032, 0.026), STEM, { seed: 164, lumps: 0.4, dents: 0, detail: 50, material: MAT }));
  const leaf = (at, yaw, up) => op.move(op.rotateY(op.rotateZ(sd.ellipsoid(0.09, 0, 0, 0.09, 0.025, 0.045), up), yaw), ...at);
  body.add(piece(op.union(leaf([0.01, 0.64, 0.02], -0.5, 0.4), leaf([-0.01, 0.78, 0], 2.6, 0.5), leaf([0.01, 0.9, -0.01], 1.2, 0.45)), LEAF, { seed: 165, lumps: 0.4, dents: 0, detail: 60, material: MAT }));
  body.attach('Sapling', [0, 0.97, 0]);
  return { poses: {}, clips: {} };
}
