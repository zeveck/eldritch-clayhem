// "A Mi-Go brain cylinder in clay: a squat, dented brass canister with a domed lid, grooved bands, and three
//  sockets on its front with little lights (green, amber, red) that blink; a grey Mi-Go grille on top. Lobbed
//  by Brain Cylinder; carried off in the Mi-Go's Horror. Turned nearly front-on to the camera. 120 px on screen."
//  Clip: blink (loop: the lights blink in turn).
import { MAT, GOLDMAT, above } from './proplib.js';
export const meta = { name: 'prop-cylinder', light: 'studio', backdrop: 0xeedcc0 };

export function build({ sd, op, piece, bead, root }) {
  const BRASS = 0xc8a056, BRASS_D = 0x9c7a3e, GREY = 0x9c9eae, DARK = 0x3a3436;
  const body = root.part('body', { turn: [0, -1.4, 0] });
  let can = above({ sd, op }, sd.cylinder(0, 0.4, 0, 0.3, 0.4, 0.06), 0);
  for (const y of [0.16, 0.66]) can = op.carve(0.01, can, sd.torus(0, y, 0, 0.31, 0.03));
  const sockets = [[-0.13, 0.42], [0, 0.42], [0.13, 0.42]].map(([x, y]) => [x, y, Math.sqrt(0.3 * 0.3 - x * x)]);
  for (const s of sockets) can = op.carve(0.01, can, sd.sphere(s[0], s[1], s[2] + 0.01, 0.055));
  body.add(piece(can, BRASS, { seed: 91, lumps: 0.6, dents: 1.5, detail: 22, floor: 0, material: GOLDMAT }));
  const lid = op.intersect(sd.ellipsoid(0, 0.8, 0, 0.32, 0.16, 0.32), sd.box(0, 1.2, 0, 1, 0.4, 1, 0.001));
  body.add(piece(lid, BRASS_D, { seed: 92, lumps: 0.5, dents: 1, detail: 30, material: GOLDMAT }));
  body.add(piece(op.union(sd.cylinder(0, 0.98, 0, 0.09, 0.04, 0.02), sd.capsule([-0.08, 1.0, 0], [0.08, 1.0, 0], 0.035)), GREY, { seed: 93, lumps: 0.4, dents: 0.5, detail: 44, material: MAT }));
  const COLS = [0x8ae070, 0xf0b040, 0xf05040];
  sockets.forEach((s, i) => {
    body.add(bead([s[0], s[1], s[2] - 0.035], 0.045, DARK, { eye: false }));
    const lit = body.part('light' + (i + 1), { at: [s[0], s[1], s[2]] });
    lit.add(piece(sd.sphere(s[0], s[1], s[2] - 0.005, 0.042), COLS[i], { seed: 94 + i, lumps: 0, dents: 0, detail: 60, material: { detail: 0.3, prints: 0, shine: 0.8, scale: 6, wax: 0.3, tint: 0.1, glow: COLS[i], glowStrength: 1.1 } }));
  });
  body.attach('Core', [0, 0.45, 0]);
  body.attach('Top', [0, 1.02, 0]);
  const off = { move: [0, 0, -0.07] };
  return {
    poses: {
      l1: { light2: off, light3: off },
      l2: { light1: off, light3: off },
      l3: { light1: off, light2: off },
      none: { light1: off, light2: off, light3: off },
    },
    clips: { blink: { loop: true, keys: [[0, 'l1', 'step'], [2, 'l2', 'step'], [4, 'l3', 'step'], [6, 'rest', 'step'], [8, 'l1', 'step']] } },
  };
}
