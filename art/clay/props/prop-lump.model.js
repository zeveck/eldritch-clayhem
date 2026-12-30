// "A lump of clay squeezed out by the Shoggoth (its Horror; it cross-fades into the squashed victim): a soft,
//  rounded, thumb-printed blob of warm ochre clay with a dab of the Shoggoth's black-teal ooze on top; turned
//  three-quarter. 120 px on screen." Clip: squash (one-shot: squeezed out tall, plops flat, bounces, settles).
import { MAT, above } from './proplib.js';
export const meta = { name: 'prop-lump', light: 'studio', backdrop: 0xeedcc0 };

export function build({ sd, op, piece, root, onSurface }) {
  const CLAY = 0xc98a4a, TEAL = 0x2e4449;
  const body = root.part('body', { turn: [0, -0.6, 0] });
  const C = [0, 0.38, 0];
  const lump = above({ sd, op }, op.blend(0.1, sd.ellipsoid(0, 0.36, 0, 0.42, 0.38, 0.4), sd.sphere(0.14, 0.62, 0.06, 0.18), sd.sphere(-0.24, 0.2, 0.2, 0.18), sd.sphere(0.25, 0.16, -0.22, 0.16)), 0);
  body.add(piece(lump, CLAY, { seed: 171, lumps: 1.2, dents: 2.5, detail: 22, floor: 0, material: { ...MAT, prints: 1 } }));
  body.add(piece(op.skin(lump, op.union(sd.ellipsoid(0.12, 0.78, 0.04, 0.17, 0.1, 0.16), sd.ellipsoid(0.24, 0.6, -0.14, 0.06, 0.14, 0.06)), 0.03), TEAL, { seed: 172, lumps: 0.5, dents: 0, detail: 40, material: { ...MAT, shine: 0.5 } }));
  return {
    poses: { squeeze: { body: { squash: 1.45 } }, plop: { body: { squash: 0.6 } }, bounce: { body: { squash: 1.12 } }, settle: { body: { squash: 0.94 } } },
    clips: { squash: { loop: false, keys: [[0, 'squeeze'], [2, 'plop', 'in'], [4, 'bounce'], [6, 'settle'], [7, 'rest']] } },
  };
}
