// "A big pair of brass outside calipers in clay that the Elder Thing measures its specimen with: two bowed legs
//  curving in to points, a fat riveted hinge and a ring on top; flat, so it faces the camera. 200 px on screen."
//  Static.
import { GOLDMAT } from './proplib.js';
export const meta = { name: 'prop-calipers', light: 'studio', backdrop: 0xeedcc0, floats: true };

export function build({ sd, op, piece, root }) {
  const BRASS = 0xc8a056, BRASS_D = 0x9c7a3e, IRON = 0x5c5a60;
  const body = root.part('body', { turn: [0, -Math.PI / 2 + 0.25, 0] });
  const leg = [[0.02, 0.86, 0], [0.2, 0.76, 0], [0.32, 0.56, 0], [0.33, 0.34, 0], [0.26, 0.14, 0], [0.16, 0.04, 0], [0.11, 0.02, 0]];
  const legs = op.union(sd.coil(leg, 0.05, 0.03), op.mirrorX(sd.coil(leg.map(([x, y, z]) => [x * 0.92, y, z]), 0.05, 0.03)));
  body.add(piece(legs, BRASS, { seed: 241, lumps: 0.5, dents: 1, detail: 42, material: GOLDMAT }));
  const hinge = op.move(op.rotateX(sd.cylinder(0, 0, 0, 0.1, 0.05, 0.02), Math.PI / 2), 0, 0.86, 0);
  body.add(piece(hinge, BRASS_D, { seed: 242, lumps: 0.4, dents: 0.5, detail: 44, material: GOLDMAT }));
  body.add(piece(op.union(sd.sphere(0, 0.86, 0.055, 0.035), op.move(op.rotateX(sd.torus(0, 0, 0, 0.07, 0.025), Math.PI / 2), 0, 1.0, 0)), IRON, { seed: 243, lumps: 0.3, dents: 0, detail: 60, material: GOLDMAT }));
  body.attach('TipL', [-0.04, 0.02, 0]);
  body.attach('TipR', [0.05, 0.02, 0]);
  body.attach('Grip', [0, 1.0, 0]);
  return { poses: {}, clips: {} };
}
