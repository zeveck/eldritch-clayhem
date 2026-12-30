// "A R'lyeh monolith that erupts from the floor (Cthulhu's R'lyeh Rising): a tall, leaning, slab of slate-indigo
//  clay stone with a broken slanted top, a carved spiral and glyph grooves on its face, two slot windows, and
//  green slime and weed creeping up from a rubble ring at its foot, like the stones of the R'lyeh stage. Turned
//  mostly to the camera. 400 px on screen." Clip: erupt (one-shot: bursts up from the floor and settles).
import { STONEMAT, MAT, above } from './proplib.js';
export const meta = { name: 'prop-monolith', light: 'studio', backdrop: 0xeedcc0 };

export function build({ sd, op, piece, root, onSurface }) {
  const STONE = 0x4e5a88, STONE_D = 0x474e66, SLIME = 0x3f8058, WEED = 0x356650, RUBBLE = 0x4a5070;
  const rubble = root.part('rubble', { turn: [0, -1.1, 0] });
  const rocks = [];
  for (let i = 0; i < 9; i++) { const a = i * 0.72 + 0.3, r = 0.27 + 0.05 * Math.sin(i * 2.1); rocks.push(sd.ellipsoid(Math.sin(a) * r, 0.03, Math.cos(a) * r * 1.2, 0.08 + 0.02 * Math.cos(i), 0.1, 0.09)); }
  rubble.add(piece(above({ sd, op }, op.union(...rocks), 0), RUBBLE, { seed: 101, lumps: 1.2, dents: 1.5, detail: 36, floor: 0, material: STONEMAT }));
  const body = root.part('body', { turn: [0, -1.1, 0] });
  let slab = op.blend(0.05, sd.box(0, 0.48, 0, 0.13, 0.48, 0.22, 0.05), sd.box(0, 0.12, 0, 0.16, 0.12, 0.25, 0.05));
  slab = op.rotateZ(op.rotateX(slab, 0.06), 0.04);
  slab = op.intersect(slab, op.move(op.rotateZ(sd.box(0, 0, 0, 1, 0.5, 1, 0.001), 0.32), 0, 0.5, 0));      // broken, slanted top
  slab = op.carve(0.02, slab, op.union(sd.box(0, 0.8, 0.07, 0.3, 0.07, 0.035, 0.02), sd.box(0, 0.8, -0.07, 0.3, 0.06, 0.03, 0.02)));    // slot windows
  // glyph grooves and a spiral, carved into each broad face (never through)
  const grooves = [];
  for (const s of [-1, 1]) {
    const x = s * 0.14;
    const spiral = [];
    for (let k = 0; k <= 14; k++) { const a = k * 0.62, r = 0.015 + k * 0.0085; spiral.push([x, 0.46 + Math.sin(a) * r, 0.04 + Math.cos(a) * r]); }
    grooves.push(sd.coil(spiral, 0.02));
    grooves.push(sd.capsule([x, 0.22, -0.14], [x, 0.36, -0.1], 0.018), sd.capsule([x, 0.3, -0.16], [x, 0.3, -0.06], 0.018),
      sd.capsule([x, 0.62, -0.15], [x, 0.66, -0.05], 0.018), sd.capsule([x, 0.18, 0.06], [x, 0.26, 0.16], 0.018), sd.capsule([x, 0.24, 0.06], [x, 0.18, 0.16], 0.018));
  }
  slab = op.carve(0.012, slab, op.union(...grooves));
  slab = above({ sd, op }, slab, 0);
  body.add(piece(slab, STONE, { seed: 102, lumps: 1, dents: 2, detail: 40, floor: 0, material: STONEMAT }));
  const SC = [0, 0.3, 0];
  body.add(piece(op.skin(slab, op.union(sd.ellipsoid(0, 0.05, 0.1, 0.3, 0.2, 0.2), sd.ellipsoid(0, 0.1, -0.18, 0.3, 0.14, 0.12), sd.ellipsoid(-0.12, 0.34, 0.14, 0.1, 0.12, 0.06)), 0.025), SLIME, { seed: 103, lumps: 1, dents: 0.5, detail: 40, material: { ...MAT, shine: 0.45 } }));
  const weeds = [];
  for (const [z, h, s] of [[-0.2, 0.3, -1], [0.05, 0.22, -1], [0.18, 0.34, -1], [-0.1, 0.25, 1]]) weeds.push(sd.coil([[s * 0.16, 0.02, z], [s * 0.17, h * 0.5, z + 0.03], [s * 0.16, h, z - 0.01]], 0.025, 0.014));
  body.add(piece(op.union(...weeds), WEED, { seed: 104, lumps: 0.5, dents: 0, detail: 56, floor: 0, material: MAT }));
  body.attach('Top', [0, 1.0, 0]);
  body.attach('Core', SC);
  return {
    poses: {
      buried: { body: { squash: 0.3 } },
      burst: { body: { squash: 1.16 } },
      dip: { body: { squash: 0.94 } },
      over: { body: { squash: 1.03 } },
    },
    clips: { erupt: { loop: false, keys: [[0, 'buried'], [2, 'burst', 'out'], [4, 'dip'], [6, 'over'], [7, 'rest']] } },
  };
}
