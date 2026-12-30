// "One of Shub-Niggurath's Thousand Young as a clay goat kid: a round shaggy black-violet body on four stubby legs
//  with black hooves, a big head with little curled bone horns and sickly-yellow eyes, and a curly purple tentacle
//  for a tail; facing right, staged three-quarter. 90 px on screen." Clip: bounce (loop).
import { MAT, above } from './proplib.js';
export const meta = { name: 'prop-goat-kid', light: 'studio', backdrop: 0xeedcc0 };

export function build({ sd, op, piece, bead, root, onSurface }) {
  const FUR = 0x3e3545, HEADC = 0x463c4e, TENT = 0x7a5272, HORN = 0xdcc79c, EYE = 0xf2cf48, HOOF = 0x2b2524, MUZ = 0x5a4a5e;
  const body = root.part('body', { turn: [0, -0.6, 0] });
  let torso = op.blend(0.06, sd.ellipsoid(0, 0.46, -0.04, 0.25, 0.22, 0.32),
    ...[[-0.13, 0.15], [0.13, 0.15], [-0.13, -0.2], [0.13, -0.2]].map(([x, z]) => sd.capsule([x, 0.4, z], [x, 0.1, z + 0.02], 0.075, 0.065)));
  // shaggy tufts on the back
  const tufts = [];
  for (let i = 0; i < 7; i++) { const a = i * 0.9; tufts.push(sd.sphere(Math.sin(a) * 0.16, 0.6 + 0.04 * Math.cos(i), -0.2 + i * 0.06, 0.09)); }
  torso = op.blend(0.04, torso, ...tufts);
  body.add(piece(above({ sd, op }, torso, 0.06), FUR, { seed: 21, lumps: 1.1, dents: 1.5, detail: 21, material: MAT }));
  const hooves = [[-0.13, 0.17], [0.13, 0.17], [-0.13, -0.18], [0.13, -0.18]].map(([x, z]) => sd.cylinder(x, 0.05, z, 0.075, 0.05, 0.02));
  body.add(piece(above({ sd, op }, op.union(...hooves), 0), HOOF, { seed: 22, lumps: 0.4, dents: 0.5, detail: 48, floor: 0, material: MAT }));
  const tail = sd.coil([[0, 0.5, -0.32], [0, 0.6, -0.44], [0, 0.74, -0.46], [0, 0.8, -0.38], [0, 0.74, -0.32]], 0.055, 0.042);
  body.add(piece(tail, TENT, { seed: 23, lumps: 0.5, dents: 0, detail: 40, material: MAT }));
  const head = body.part('head', { at: [0, 0.6, 0.2], turn: [0.1, 0, 0.08] });
  const HC = [0, 0.74, 0.3];
  const skull = op.blend(0.06, sd.ellipsoid(...HC, 0.19, 0.18, 0.18), sd.ellipsoid(0, 0.67, 0.44, 0.12, 0.1, 0.12));
  head.add(piece(skull, HEADC, { seed: 24, lumps: 0.5, dents: 0.5, detail: 24, material: MAT }));
  head.add(piece(op.skin(skull, sd.ellipsoid(0, 0.65, 0.52, 0.11, 0.08, 0.08), 0.03), MUZ, { seed: 25, lumps: 0.3, dents: 0, detail: 34, material: MAT }));
  const horns = [];
  for (const s of [-1, 1]) {
    horns.push(sd.coil([[s * 0.1, 0.86, 0.28], [s * 0.17, 0.97, 0.22], [s * 0.25, 0.96, 0.14], [s * 0.27, 0.87, 0.14], [s * 0.22, 0.83, 0.2]], 0.05, 0.025));
    head.add(bead(onSurface(skull, HC, [s * 0.6, 0.25, 0.8], 0.015), 0.05, EYE, { eye: true }));
  }
  head.add(piece(op.union(...horns), HORN, { seed: 26, lumps: 0.4, dents: 0, detail: 36, material: MAT }));
  head.attach('Head', [0, 0.92, 0.3]);
  body.attach('Core', [0, 0.45, 0]);
  return {
    poses: {
      crouch: { body: { squash: 0.78 }, head: { turn: [0.15, 0, 0] } },
      up: { body: { move: [0, 0.1, 0], squash: 1.14 }, head: { turn: [-0.2, 0, 0] } },
      land: { body: { squash: 0.85 }, head: { turn: [0.1, 0, 0] } },
    },
    clips: { bounce: { loop: true, keys: [[0, 'rest'], [2, 'crouch'], [4, 'up', 'out'], [6, 'land'], [8, 'rest']] } },
  };
}
