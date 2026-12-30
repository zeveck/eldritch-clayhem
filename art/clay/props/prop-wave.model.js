// "A clay ocean wave that Father Dagon rides forward (Innsmouth Surge): a solid deep sea-green swell, low at the
//  back, rising to a crest whose lip curls over a hollow concave front toward the right, with a lumpy cream foam
//  lip, foam streaks down its back and foam blobs at its foot; not a character (pure profile, curling toward +Z =
//  screen right). 350 px on screen." Clip: surge (loop: rears back, then the lip rolls forward).
import { MAT, above } from './proplib.js';
export const meta = { name: 'prop-wave', light: 'studio', backdrop: 0xeedcc0 };

export function build({ sd, op, piece, root }) {
  const SEA = 0x3f7f78, SEA_D = 0x2f625f, FOAM = 0xe8ecd8;
  const M = { ...MAT, shine: 0.45, wax: 0.6, tint: 0.85 };
  const body = root.part('body');
  let mass = op.blend(0.12,
    sd.ellipsoid(0, 0.04, -0.1, 0.3, 0.2, 0.66),
    sd.ellipsoid(0, 0.36, -0.1, 0.28, 0.4, 0.4),
    sd.ellipsoid(0, 0.66, 0.02, 0.25, 0.28, 0.26),
    sd.ellipsoid(0, 0.08, 0.38, 0.26, 0.12, 0.22));
  mass = op.carve(0.06, mass, sd.ellipsoid(0, 0.48, 0.5, 0.5, 0.3, 0.24));          // the hollow under the curl
  body.add(piece(above({ sd, op }, mass, 0), SEA_D, { seed: 41, lumps: 1, dents: 1.5, detail: 17, floor: 0, material: M }));
  // the curling lip: a bending part from the top of the swell
  const lip = body.part('lip', { at: [0, 0.78, 0.02] }).bend({ bones: 3 });
  const path = [[0, 0.74, -0.08], [0, 0.88, 0.06], [0, 0.93, 0.22], [0, 0.88, 0.38], [0, 0.76, 0.48], [0, 0.63, 0.5], [0, 0.56, 0.44]];
  lip.add(piece(op.scale(sd.coil(path, 0.2, 0.07), 1.25, 1, 1), SEA, { seed: 42, lumps: 0.9, dents: 1.2, detail: 21, material: M }));
  const cen = [0, 0.72, 0.28], foam = [];
  [[1, 0.1], [2, 0.11], [3, 0.1], [4, 0.085], [5, 0.075], [6, 0.065]].forEach(([i, r]) => {
    const p = path[i], d = [0, p[1] - cen[1], p[2] - cen[2]], l = Math.hypot(...d), rad = 0.2 - 0.13 * i / 6;
    foam.push(sd.sphere(-0.08, p[1] + d[1] / l * rad * 0.75, p[2] + d[2] / l * rad * 0.75, r));
    foam.push(sd.sphere(0.1, p[1] + d[1] / l * rad * 0.6, p[2] + d[2] / l * rad * 0.6, r * 0.8));
  });
  lip.add(piece(op.blend(0.03, ...foam), FOAM, { seed: 43, lumps: 0.8, dents: 0.5, detail: 27, material: M }));
  // foam streaks down the back, blobs at the foot
  const streaks = [-0.2, 0.0, 0.2].map((x, i) => sd.coil([[x, 0.8 - i * 0.04, -0.12], [x * 1.1, 0.6, -0.3], [x * 1.2, 0.36, -0.44 - i * 0.03]], 0.035, 0.022));
  body.add(piece(op.union(...streaks, sd.sphere(0.05, 0.04, 0.6, 0.075), sd.sphere(-0.12, 0.03, 0.5, 0.06), sd.sphere(0.12, 0.05, -0.72, 0.07)), FOAM, { seed: 44, lumps: 0.6, dents: 0.3, detail: 34, floor: 0, material: M }));
  body.attach('Ride', [0, 0.95, 0.05]);
  body.attach('Core', [0, 0.45, 0]);
  return {
    poses: {
      rear: { body: { squash: 0.95 }, lip: { bend: [-0.18, 0, 0] } },
      roll: { body: { squash: 1.04 }, lip: { bend: [0.24, 0, 0] } },
    },
    clips: { surge: { loop: true, keys: [[0, 'rest'], [2, 'rear'], [4, 'rest'], [6, 'roll'], [8, 'rest']] } },
  };
}
