// "A museum specimen shelf in clay for the Elder Thing's Horror (the frozen victim is set on its middle shelf): a
//  dark-wood open cabinet with two side posts, a plinth, a middle shelf with a brass label plate, a cornice, and
//  two glass specimen jars of pickled oddities on the bottom shelf; faces the camera. 500 px on screen." Static.
import { MAT, GOLDMAT, above } from './proplib.js';
export const meta = { name: 'prop-shelf', light: 'studio', backdrop: 0xeedcc0 };

export function build({ sd, op, piece, root }) {
  const WOOD = 0x7a5236, WOOD_D = 0x56382a, BRASS = 0xc8a056, GLASS = 0xd8ecdc, PALE = 0xd8c8a0, CORK = 0xa07850, SPEC = 0x9aa070;
  const body = root.part('body', { turn: [0, -Math.PI / 2, 0] });
  const W = { ...MAT, prints: 0.6, tint: 0.9 };
  const frame = above({ sd, op }, op.union(
    sd.box(-0.5, 0.5, 0, 0.07, 0.5, 0.16, 0.02), sd.box(0.5, 0.5, 0, 0.07, 0.5, 0.16, 0.02),
    sd.box(0, 0.06, 0.01, 0.58, 0.07, 0.18, 0.02), sd.box(0, 0.46, 0.0, 0.52, 0.065, 0.17, 0.02),
    sd.box(0, 0.98, 0.01, 0.6, 0.06, 0.19, 0.02)), 0);
  body.add(piece(frame, WOOD, { seed: 251, lumps: 0.6, dents: 1.2, detail: 24, floor: 0, material: W }));
  body.add(piece(sd.box(0, 0.5, -0.13, 0.47, 0.46, 0.08, 0.02), WOOD_D, { seed: 252, lumps: 0.6, dents: 1, detail: 26, material: W }));
  body.add(piece(sd.box(0, 0.45, 0.185, 0.12, 0.05, 0.035, 0.01), BRASS, { seed: 253, lumps: 0.2, dents: 0, detail: 62, material: GOLDMAT }));
  // specimen jars on the bottom shelf
  for (const [x, h, s] of [[-0.24, 0.14, 0], [0.22, 0.11, 1]]) {
    const y0 = 0.13;
    const jar = op.carve(0.01, sd.cylinder(x, y0 + h, 0.02, 0.11, h, 0.03), sd.cylinder(x, y0 + h + 0.02, 0.02, 0.07, h, 0.03));
    body.add(piece(jar, GLASS, { glass: true, seed: 254 + s, detail: 40 }));
    body.add(piece(sd.cylinder(x, y0 + 2 * h + 0.02, 0.02, 0.09, 0.035, 0.01), CORK, { seed: 256 + s, lumps: 0.5, dents: 0.5, detail: 64, material: MAT }));
    const thing = s ? op.blend(0.02, sd.sphere(x, y0 + 0.08, 0.02, 0.055), sd.capsule([x, y0 + 0.1, 0.02], [x + 0.03, y0 + 0.17, 0.02], 0.03, 0.02))
      : sd.coil([[x - 0.04, y0 + 0.05, 0.02], [x + 0.04, y0 + 0.1, 0.02], [x - 0.03, y0 + 0.16, 0.02], [x + 0.02, y0 + 0.22, 0.02]], 0.04, 0.032);
    body.add(piece(thing, s ? PALE : SPEC, { seed: 258 + s, lumps: 0.5, dents: 0.5, detail: 60, material: MAT }));
  }
  body.attach('Shelf', [0, 0.525, 0.02]);
  body.attach('Label', [0, 0.45, 0.2]);
  return { poses: {}, clips: {} };
}
