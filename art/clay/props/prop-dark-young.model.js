// "A Dark Young of Shub-Niggurath in clay: a black-violet tree of a creature, a tall lumpy trunk on four
//  short goat legs with black hooves, a crown of seven ropy purple tentacle-branches rising and drooping like a willow, two puckered
//  mouths on its camera side and a few sickly-yellow eyes; facing right, staged three-quarter. 300 px on screen."
//  Clip: stomp (loop: stamps forward right, then left).
import { MAT, above } from './proplib.js';
import { curlPath } from '../lib/hoofed.js';
export const meta = { name: 'prop-dark-young', light: 'studio', backdrop: 0xeedcc0 };

export function build({ sd, op, piece, bead, root, onSurface }) {
  const BODY = 0x3a3341, BARK = 0x463a4c, TENT = 0x7a5272, LIP = 0x6e3e60, MOUTH = 0x1e1116, TOOTH = 0xe8dcbc,
    EYE = 0xf2cf48, HOOF = 0x2b2524, MOSS = 0x5a6536;
  const body = root.part('body', { turn: [0, -0.6, 0] });
  const TC = [0, 0.58, 0];
  let trunk = op.blend(0.1, sd.ellipsoid(0, 0.46, 0, 0.26, 0.2, 0.24), sd.ellipsoid(0.02, 0.66, 0.02, 0.2, 0.22, 0.19), sd.ellipsoid(-0.02, 0.88, -0.02, 0.15, 0.16, 0.15), sd.ellipsoid(0, 1.04, 0, 0.11, 0.1, 0.11));
  // bark ridges
  const ridges = [];
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.4; ridges.push(sd.capsule([Math.sin(a) * 0.24, 0.34, Math.cos(a) * 0.23], [Math.sin(a + 0.25) * 0.12, 1.02, Math.cos(a + 0.25) * 0.12], 0.045, 0.03)); }
  trunk = op.blend(0.04, trunk, ...ridges);
  const mouths = [[-1.1, 1.25, 0.5], [-0.5, -0.75, 1]].map(([x, y, z]) => onSurface(trunk, TC, [x, y, z], 0));
  for (const m of mouths) trunk = op.carve(0.02, trunk, sd.sphere(m[0], m[1], m[2], 0.06));
  body.add(piece(trunk, BODY, { seed: 51, lumps: 1.1, dents: 1.5, detail: 22, material: MAT }));
  body.add(piece(op.union(...mouths.map((m, i) => op.move(op.rotateY(op.rotateX(sd.torus(0, 0, 0, i ? 0.07 : 0.05, 0.034), Math.PI / 2), Math.atan2(m[0], m[2])), m[0], m[1], m[2]))), LIP, { seed: 52, lumps: 0.4, dents: 0, detail: 58, material: MAT }));
  body.add(piece(op.union(...mouths.map((m) => sd.sphere(m[0] * 0.92, m[1], m[2] * 0.92, 0.045))), MOUTH, { seed: 53, lumps: 0, dents: 0, detail: 44, material: MAT }));
  body.add(piece(op.skin(trunk, op.union(sd.ellipsoid(0.16, 0.9, -0.1, 0.1, 0.07, 0.1), sd.ellipsoid(0.18, 0.5, -0.14, 0.08, 0.06, 0.08)), 0.03), MOSS, { seed: 54, lumps: 1, dents: 0.5, detail: 30, material: MAT }));
  for (const [x, y, z] of [[-1, 1.02, 0.3], [-0.4, 0.98, 1], [-1, 0.62, 0.2]]) body.add(bead(onSurface(trunk, TC, [x, y - 0.58, z], 0.01), 0.032, EYE, { eye: true }));
  // four short goat legs, pivots at the hips
  const legs = {};
  for (const [name, x, z] of [['legFR', -0.13, 0.12], ['legFL', 0.13, 0.12], ['legBR', -0.13, -0.12], ['legBL', 0.13, -0.12]]) {
    const leg = body.part(name, { at: [x, 0.34, z] });
    const shape = op.blend(0.03, sd.capsule([x, 0.36, z], [x, 0.2, z + 0.02], 0.085, 0.07), sd.capsule([x, 0.2, z + 0.02], [x, 0.09, z], 0.07, 0.06));
    leg.add(piece(shape, BARK, { seed: 55 + legs.length, lumps: 1, dents: 1, detail: 30, material: MAT }));
    leg.add(piece(above({ sd, op }, sd.cylinder(x, 0.045, z + 0.01, 0.075, 0.045, 0.02), 0), HOOF, { seed: 60, lumps: 0.4, dents: 0.4, detail: 46, floor: 0, material: MAT }));
    legs[name] = leg;
  }
  // crown: five ropy tentacle branches, each a bending part from the top of the trunk
  const branches = [];
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9 + 0.2, out = [Math.sin(a), 0, Math.cos(a)];
    const base = [out[0] * 0.08, 1.0 + (i % 2) * 0.04, out[2] * 0.08];
    branches.push(['branch' + (i + 1), base, [out[0] * 0.8, 1, out[2] * 0.8], [out[0], -1.6, out[2]]]);
  }
  for (const [name, base, dir, curl] of branches) {
    const b = body.part(name, { at: base }).bend({ bones: 3 });
    const pts = curlPath(base, dir, curl, { len: 0.5, k0: 2.4, k1: 9, n: 12 });
    b.add(piece(sd.coil(pts, 0.055, 0.024), TENT, { seed: 61 + +name.slice(6), lumps: 0.6, dents: 0.5, detail: 40, material: MAT }));
  }
  body.attach('Core', TC);
  body.attach('Head', [0, 1.3, 0]);
  const br = (s) => Object.fromEntries(branches.map(([n, b, d], i) => [n, { bend: [s * 0.25 * d[2], 0, -s * 0.25 * d[0]] }]));
  return {
    poses: {
      liftR: { body: { turn: [-0.08, 0, 0.05], move: [0, 0.02, 0] }, legFR: { turn: [-0.7, 0, 0], move: [0, 0.1, 0] }, ...br(-1) },
      slamR: { body: { turn: [0.1, 0, 0], squash: 0.9 }, legFR: { turn: [-0.15, 0, 0] }, ...br(1) },
      liftL: { body: { turn: [-0.08, 0, -0.05], move: [0, 0.02, 0] }, legFL: { turn: [-0.7, 0, 0], move: [0, 0.1, 0] }, ...br(-1) },
      slamL: { body: { turn: [0.1, 0, 0], squash: 0.9 }, legFL: { turn: [-0.15, 0, 0] }, ...br(1) },
    },
    clips: { stomp: { loop: true, keys: [[0, 'rest'], [2, 'liftR'], [3, 'slamR', 'in'], [5, 'liftL'], [6, 'slamL', 'in'], [8, 'rest']] } },
  };
}
