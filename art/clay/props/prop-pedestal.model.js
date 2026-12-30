// "A R'lyeh stone pedestal in clay for Cthulhu's Horror (the stoned victim stands on it): a square slate-indigo
//  plinth with a stepped base, a short carved column with a spiral, a thick top slab and a little green slime;
//  turned three-quarter. 150 px on screen." Static.
import { STONEMAT, MAT, above } from './proplib.js';
export const meta = { name: 'prop-pedestal', light: 'studio', backdrop: 0xeedcc0 };

export function build({ sd, op, piece, root }) {
  const STONE = 0x4e5a88, STONE_D = 0x434b70, SLIME = 0x3f8058;
  const body = root.part('body', { turn: [0, -0.7, 0] });
  const base = above({ sd, op }, op.union(sd.box(0, 0.06, 0, 0.4, 0.08, 0.4, 0.04), sd.box(0, 0.17, 0, 0.33, 0.06, 0.33, 0.04)), 0);
  body.add(piece(base, STONE_D, { seed: 141, lumps: 1, dents: 2, detail: 20, floor: 0, material: STONEMAT }));
  let col = sd.box(0, 0.5, 0, 0.22, 0.3, 0.22, 0.05);
  const sp = [];
  for (let k = 0; k <= 12; k++) { const a = k * 0.65, r = 0.015 + k * 0.009; sp.push([-0.23, 0.5 + Math.sin(a) * r, Math.cos(a) * r]); }
  col = op.carve(0.01, col, op.union(sd.coil(sp, 0.022), sd.coil(sp.map(([x, y, z]) => [-z, y, -x]), 0.022)));
  body.add(piece(col, STONE, { seed: 142, lumps: 0.8, dents: 1.5, detail: 22, material: STONEMAT }));
  body.add(piece(sd.box(0, 0.86, 0, 0.36, 0.07, 0.36, 0.04), STONE_D, { seed: 143, lumps: 1, dents: 2, detail: 30, material: STONEMAT }));
  body.add(piece(op.skin(base, op.union(sd.ellipsoid(-0.3, 0.06, 0.3, 0.3, 0.1, 0.12), sd.ellipsoid(0.32, 0.05, -0.2, 0.12, 0.08, 0.25)), 0.025), SLIME, { seed: 144, lumps: 1, dents: 0.5, detail: 36, material: { ...MAT, shine: 0.45 } }));
  body.attach('Top', [0, 0.93, 0]);
  return { poses: {}, clips: {} };
}
