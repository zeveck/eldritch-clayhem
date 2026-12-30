// "An ice block for the Elder Thing's Horror (drawn over the frosted victim at 75%): a big, slightly lumpy block
//  of clear pale-blue clay-resin ice with a crust of white frost on its top and chunky frost at its foot; turned
//  three-quarter. 400 px on screen." Static.
import { MAT, above } from './proplib.js';
export const meta = { name: 'prop-ice', light: 'studio', backdrop: 0xeedcc0 };

export function build({ sd, op, piece, root }) {
  const ICE = 0xcfe8f6, FROST = 0xeef4fa;
  const FM = { ...MAT, shine: 0.45, wax: 0.8, tint: 0.4 };
  const body = root.part('body', { turn: [0, -0.7, 0] });
  const block = above({ sd, op }, op.blend(0.04, sd.box(0, 0.5, 0, 0.4, 0.48, 0.32, 0.08), sd.sphere(0.25, 0.8, 0.2, 0.18), sd.sphere(-0.28, 0.3, -0.18, 0.2)), 0);
  body.add(piece(block, ICE, { glass: true, seed: 231, detail: 18, floor: 0 }));
  const cap = op.skin(block, op.union(sd.box(0, 1.0, 0, 0.6, 0.07, 0.6, 0.02), sd.ellipsoid(0.42, 0.9, -0.1, 0.08, 0.1, 0.2), sd.ellipsoid(-0.1, 0.92, 0.34, 0.22, 0.08, 0.08)), 0.035);
  body.add(piece(cap, FROST, { seed: 232, lumps: 1, dents: 0.5, detail: 23, material: FM }));
  const foot = [];
  for (let i = 0; i < 6; i++) { const a = i * 1.05; foot.push(sd.ellipsoid(Math.sin(a) * 0.4, 0.02, Math.cos(a) * 0.33, 0.15, 0.13, 0.13)); }
  body.add(piece(above({ sd, op }, op.blend(0.03, ...foot), 0), FROST, { seed: 233, lumps: 1, dents: 0.5, detail: 32, floor: 0, material: FM }));
  body.attach('Core', [0, 0.5, 0]);
  return { poses: {}, clips: {} };
}
