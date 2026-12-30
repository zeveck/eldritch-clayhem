// "Yuggoth, the pink planet, in clay (Mi-Go's Horror): a lumpy salmon-pink ball with pressed craters, mauve
//  fungal patches and a tilted pale lilac ring; floats. 250 px on screen." Static.
import { MAT } from './proplib.js';
export const meta = { name: 'prop-planet', light: 'studio', backdrop: 0xeedcc0, floats: true };

export function build({ sd, op, piece, root, onSurface }) {
  const PINK = 0xee9184, PALE = 0xf6b49c, MAUVE = 0xa25c86, LILAC = 0xd8c4ee;
  const body = root.part('body', { turn: [0, -0.6, 0] });
  const C = [0, 0.5, 0];
  let ball = sd.sphere(...C, 0.4);
  const craters = [[-0.8, 0.3, 0.5, 0.09], [-0.5, -0.4, 0.8, 0.07], [-0.9, -0.2, -0.2, 0.06], [-0.2, 0.7, 0.7, 0.06], [-0.3, 0.1, 1, 0.05]];
  const rims = [];
  for (const [x, y, z, r] of craters) { const p = onSurface(ball, C, [x, y, z], -0.01); ball = op.carve(0.02, ball, sd.sphere(...p, r)); rims.push(sd.sphere(...p, r * 1.35)); }
  ball = op.blend(0.03, ball, op.carve(0.01, op.intersect(op.union(...rims), sd.sphere(...C, 0.43)), op.union(...craters.map(([x, y, z, r]) => sd.sphere(...onSurface(sd.sphere(...C, 0.4), C, [x, y, z], -0.01), r)))));
  body.add(piece(ball, PINK, { seed: 181, lumps: 0.9, dents: 1.5, detail: 18, material: MAT }));
  body.add(piece(op.skin(ball, op.union(sd.ellipsoid(0.1, 0.75, -0.2, 0.3, 0.14, 0.3), sd.ellipsoid(-0.3, 0.28, -0.25, 0.2, 0.12, 0.25)), 0.025), MAUVE, { seed: 182, lumps: 1, dents: 0.5, detail: 30, material: MAT }));
  body.add(piece(op.skin(ball, sd.ellipsoid(-0.32, 0.56, 0.2, 0.14, 0.2, 0.2), 0.025), PALE, { seed: 183, lumps: 0.8, dents: 0.5, detail: 30, material: MAT }));
  const ring = op.move(op.rotateZ(op.rotateX(op.scale(sd.torus(0, 0, 0, 0.62, 0.06), 1, 0.6, 1), 0.3), 0.25), ...C);
  body.add(piece(ring, LILAC, { seed: 184, lumps: 0.6, dents: 0.8, detail: 28, material: MAT }));
  body.attach('Core', C);
  return { poses: {}, clips: {} };
}
