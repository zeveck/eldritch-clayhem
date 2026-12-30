// "Gnarled black-violet clay roots erupting from a mossy mound of soil under the foe (Root of the Wood, Shub's
//  Horror): five twisting, tapering roots with knobbly joints, curled tips and moss patches; not a character
//  (faces +Z = screen right, no staging turn). 250 px on screen." Clip: grow (one-shot: burst up from flat).
import { MAT, above } from './proplib.js';
export const meta = { name: 'prop-roots', light: 'studio', backdrop: 0xeedcc0 };

export function build({ sd, op, piece, root }) {
  const BARK = 0x4a3a46, BARK_D = 0x3a2e38, SOIL = 0x3c2e26, MOSS = 0x5a6536;
  const body = root.part('body');
  const mound = above({ sd, op }, op.blend(0.06, sd.ellipsoid(0, 0, 0, 0.32, 0.15, 0.5), sd.sphere(0.08, 0.02, 0.32, 0.12), sd.sphere(-0.1, 0.02, -0.34, 0.12), sd.sphere(0.12, 0.03, -0.05, 0.1)), 0);
  body.add(piece(mound, SOIL, { seed: 71, lumps: 1.2, dents: 2, detail: 26, floor: 0, material: MAT }));
  const roots = [['root1', [0, 0, -0.3], [0.05, 0.66, -0.48], 0.07, [0.3, 1]], ['root2', [0.02, 0, -0.08], [-0.08, 0.98, -0.02], 0.09, [-0.2, 1]],
    ['root3', [0, 0, 0.14], [0.06, 0.82, 0.3], 0.085, [0.1, -1]], ['root4', [-0.04, 0, 0.36], [-0.04, 0.55, 0.52], 0.065, [0.3, -1]], ['root5', [0.1, 0, -0.12], [0.18, 0.48, -0.24], 0.055, [-1, 0.2]]];
  const out = {};
  roots.forEach(([name, base, tip, r, [wx, wz]], i) => {
    const part = body.part(name, { at: base }).bend({ bones: 3 });
    const pts = [];
    for (let k = 0; k <= 8; k++) {
      const t = k / 8, w = Math.sin(t * Math.PI * 1.5) * 0.07;
      pts.push([base[0] + (tip[0] - base[0]) * t + wx * w, base[1] - 0.04 + (tip[1] - base[1] + 0.04) * t, base[2] + (tip[2] - base[2]) * t + wz * w]);
    }
    // curled tip
    const e = pts[8];
    pts.push([e[0] + wx * 0.04, e[1] + 0.04, e[2] + wz * 0.05], [e[0] + wx * 0.08, e[1] + 0.02, e[2] + wz * 0.08]);
    const knots = [3, 6].map((k) => sd.sphere(...pts[k], r * (1.05 - k * 0.07)));
    part.add(piece(above({ sd, op }, op.blend(0.02, sd.coil(pts, r, r * 0.35), ...knots), 0), i % 2 ? BARK_D : BARK, { seed: 72 + i, lumps: 1, dents: 1.2, detail: 32, floor: 0, material: MAT }));
    if (i < 3) part.add(piece(sd.ellipsoid(...pts[4].map((v, j) => v + [0.05 * Math.sign(wx || 1), 0, 0][j]), r * 0.9, r * 1.3, r * 0.9), MOSS, { seed: 80 + i, lumps: 1, dents: 0.5, detail: 34, material: MAT }));
    out[name] = [wz, -wx, base[2] > 0 ? 1 : -1];
  });
  body.attach('Core', [0, 0.4, 0]);
  // flat: each root bent down along the floor, away from the middle; over: whipped a little past upright
  const pose = (s) => Object.fromEntries(roots.map(([name, base]) => [name, { bend: [Math.sign(base[2] || 1) * 1.35 * s, 0, 0] }]));
  return {
    poses: {
      flat: { body: { squash: 0.55 }, ...pose(1) },
      over: { body: { squash: 1.08 }, ...pose(-0.18) },
      back: { body: { squash: 0.97 }, ...pose(0.08) },
    },
    clips: { grow: { loop: false, keys: [[0, 'flat'], [2, 'over', 'out'], [4, 'back'], [6, 'rest'], [7, 'rest']] } },
  };
}
