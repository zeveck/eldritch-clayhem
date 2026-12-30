// "One half of the Carcosa theatre curtain (the King in Yellow's Horror; drawn twice, mirrored): a tall heavy drape
//  of deep crimson-plum velvet clay hanging in fat vertical pleats from a gathered top, with an ochre-gold fringe
//  along the hem. This is the LEFT half (its inner edge is at +X = screen right). Faces the camera. 720 px on
//  screen." Clips: drop (lands and settles), close (swings as it is drawn across, then settles).
import { MAT, GOLDMAT } from './proplib.js';
export const meta = { name: 'prop-curtain', light: 'studio', backdrop: 0xeedcc0, floats: true };

export function build({ sd, op, piece, root }) {
  const VELVET = 0x8a2c48, VELVET_D = 0x6e2038, OCHRE = 0xc09a50;
  const V = { ...MAT, prints: 0.6, shine: 0.18, tint: 0.8 };
  const body = root.part('body', { turn: [0, -Math.PI / 2, 0] });
  const drape = body.part('drape', { at: [0, 1.0, 0] });
  const n = 11, pleats = [], hem = [];
  for (let i = 0; i < n; i++) {
    const x = -0.42 + i * 0.084, z = (i % 2 ? -1 : 1) * 0.035, sway = 0.02 * Math.sin(i * 1.3);
    pleats.push(sd.capsule([x, 0.04, z], [x + sway, 0.97, z * 0.6], 0.072, 0.056));
    hem.push([x, 0.035, z + 0.06]);
  }
  drape.add(piece(op.blend(0.03, ...pleats), VELVET, { seed: 271, lumps: 0.7, dents: 1, detail: 34, material: V }));
  drape.add(piece(sd.capsule([-0.48, 0.98, 0.0], [0.48, 0.98, 0.0], 0.06), VELVET_D, { seed: 272, lumps: 0.6, dents: 0.6, detail: 34, material: V }));
  drape.add(piece(sd.coil(hem, 0.048), OCHRE, { seed: 273, lumps: 0.6, dents: 0.5, detail: 42, material: GOLDMAT }));
  drape.attach('Hem', [0, 0.03, 0]);
  drape.attach('InnerEdge', [0.46, 0.5, 0]);
  return {
    poses: {
      bunch: { drape: { squash: 0.93 } }, swing: { drape: { squash: 0.98, turn: [0, 0, -0.03] } }, swing2: { drape: { turn: [0, 0, 0.015] } },
      lag: { drape: { turn: [0, 0, -0.07] } }, lag2: { drape: { turn: [0, 0, -0.09], squash: 0.98 } }, over: { drape: { turn: [0, 0, 0.05] } },
    },
    clips: {
      drop: { loop: false, keys: [[0, 'rest'], [1, 'bunch', 'in'], [2, 'swing'], [3, 'swing2'], [4, 'rest']] },
      close: { loop: false, keys: [[0, 'lag'], [1, 'lag2'], [2, 'over', 'back'], [3, 'rest']] },
    },
  };
}
