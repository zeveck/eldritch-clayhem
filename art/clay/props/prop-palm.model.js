// "Cthulhu's giant clay hand for his Horror: a huge sea-green scaly hand held palm-up like a cup, four thick
//  clawed fingers rising round its right side and a thumb on its left, the wrist going off up and to the left (it
//  descends from above); it holds the shrunken victim in the cup and closes over it. Faces the camera, turned a
//  little so the fingers fan out (model +X = screen right). 600 px on screen." Clips: close, open.
import { MAT } from './proplib.js';
export const meta = { name: 'prop-palm', light: 'studio', backdrop: 0xeedcc0, floats: true };

export function build({ sd, op, piece, root }) {
  const GREEN = 0x78967a, GREEN_D = 0x5e7d62, BONE = 0xe2c985;
  const CLAWMAT = { detail: 1.1, prints: 0.4, shine: 0.35, scale: 7, wax: 0.4, tint: 0.5 };
  const body = root.part('body', { turn: [0, -Math.PI / 2 + 0.5, 0] });
  // the cupped palm with the wrist and a short forearm going up-left, out of the picture
  const cup = op.carve(0.08, sd.ellipsoid(0, 0.2, 0, 0.4, 0.17, 0.32), sd.ellipsoid(0.02, 0.36, 0.0, 0.3, 0.12, 0.24));
  const arm = op.blend(0.12, cup, sd.capsule([-0.3, 0.22, -0.06], [-0.6, 0.62, -0.16], 0.2, 0.22), sd.capsule([-0.6, 0.62, -0.16], [-0.74, 0.92, -0.2], 0.22, 0.23));
  const scales = [];
  for (let i = 0; i < 8; i++) { const t = i / 7; scales.push(sd.sphere(-0.34 - t * 0.38 + (i % 2) * 0.05, 0.34 + t * 0.56, -0.3 - (i % 3) * 0.02, 0.08)); }
  body.add(piece(op.blend(0.03, arm, ...scales), GREEN, { seed: 211, lumps: 1, dents: 1.5, detail: 24, material: MAT }));
  body.add(piece(op.skin(cup, sd.ellipsoid(0.02, 0.28, 0.0, 0.26, 0.12, 0.2), 0.03), GREEN_D, { seed: 212, lumps: 0.8, dents: 1, detail: 28, material: MAT }));
  const fingers = [];
  [-0.22, -0.08, 0.06, 0.2].forEach((z, i) => {
    const name = 'finger' + (i + 1), h = [0.5, 0.56, 0.54, 0.46][i], lean = [0.06, 0.1, 0.14, 0.18][i];
    const k = [0.3, 0.26, z];
    const f = body.part(name, { at: k }).bend({ bones: 3 });
    const mid = [0.4 + lean * 0.5, 0.26 + h * 0.5, z * 1.08], tip = [0.4 + lean, 0.26 + h, z * 1.15];
    f.add(piece(op.blend(0.02, sd.capsule(k, mid, 0.085, 0.075), sd.capsule(mid, tip, 0.075, 0.062), sd.sphere(...mid, 0.082)), GREEN, { seed: 213 + i, lumps: 0.8, dents: 1, detail: 30, material: MAT }));
    f.add(piece(sd.coil([[tip[0], tip[1] - 0.02, tip[2]], [tip[0] - 0.02, tip[1] + 0.07, tip[2]], [tip[0] - 0.08, tip[1] + 0.12, tip[2]], [tip[0] - 0.14, tip[1] + 0.1, tip[2]]], 0.05, 0.024), BONE, { seed: 217 + i, lumps: 0.2, dents: 0, detail: 42, material: CLAWMAT }));
    fingers.push(name);
  });
  const thumb = body.part('thumb', { at: [-0.26, 0.26, 0.18] }).bend({ bones: 3 });
  const tt = [-0.36, 0.62, 0.24];
  thumb.add(piece(op.blend(0.02, sd.capsule([-0.26, 0.24, 0.18], [-0.34, 0.44, 0.22], 0.095, 0.08), sd.capsule([-0.34, 0.44, 0.22], tt, 0.08, 0.066)), GREEN, { seed: 221, lumps: 0.8, dents: 1, detail: 30, material: MAT }));
  thumb.add(piece(sd.coil([[tt[0], tt[1] - 0.02, tt[2]], [tt[0] + 0.02, tt[1] + 0.07, tt[2]], [tt[0] + 0.08, tt[1] + 0.11, tt[2]]], 0.048, 0.024), BONE, { seed: 222, lumps: 0.2, dents: 0, detail: 42, material: CLAWMAT }));
  body.attach('Palm', [0.02, 0.36, 0]);
  const fist = (s) => Object.fromEntries([...fingers.map((n) => [n, { bend: [0, 0, 1.9 * s] }]), ['thumb', { bend: [0, 0, -1.5 * s] }]]);
  return {
    poses: { half: fist(0.5), closed: fist(1), squeeze: { ...fist(1.06), body: { squash: 0.97 } } },
    clips: {
      close: { loop: false, keys: [[0, 'rest'], [1, 'half'], [2, 'squeeze', 'out'], [3, 'closed']] },
      open: { loop: false, keys: [[0, 'closed'], [1, 'half'], [2, 'rest', 'back'], [3, 'rest']] },
    },
  };
}
