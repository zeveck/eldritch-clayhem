// "A clay puddle (a defeated god melts into it; Esoteric Order's puddles), tinted per god in code: a wet, shiny,
//  pale neutral-grey splash of soft clay, a low slumped mound in the middle and splashy lobes and droplets round
//  the edge. 60 px on screen." Static.
import { above } from './proplib.js';
export const meta = { name: 'prop-puddle', light: 'studio', backdrop: 0xeedcc0 };

export function build({ sd, op, piece, root }) {
  const GREY = 0xcfcac6;
  const M = { detail: 0.9, prints: 0.5, shine: 0.7, scale: 6, wax: 0.6, tint: 0.3 };
  const body = root.part('body', { turn: [0, -0.4, 0] });
  const lobes = [];
  for (let i = 0; i < 8; i++) { const a = i * 0.785 + 0.3 * Math.sin(i * 1.9), r = 0.36 + 0.07 * Math.sin(i * 2.7); lobes.push(sd.ellipsoid(Math.sin(a) * r, 0, Math.cos(a) * r * 1.25, 0.17, 0.07, 0.17)); }
  const pool = above({ sd, op }, op.blend(0.08, sd.ellipsoid(0, 0, 0, 0.42, 0.08, 0.52), sd.ellipsoid(0.04, 0.02, -0.06, 0.26, 0.22, 0.3), ...lobes), 0);
  body.add(piece(pool, GREY, { seed: 201, lumps: 0.8, dents: 1, detail: 22, floor: 0, material: M }));
  body.add(piece(above({ sd, op }, op.union(sd.sphere(0.5, 0.02, 0.55, 0.06), sd.sphere(-0.55, 0.02, -0.4, 0.05), sd.sphere(-0.2, 0.02, 0.8, 0.045)), 0), GREY, { seed: 202, lumps: 0.3, dents: 0, detail: 56, floor: 0, material: M }));
  body.attach('Core', [0, 0.1, 0]);
  return { poses: {}, clips: {} };
}
