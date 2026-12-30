// hoofed.js: shared helpers for the "hoofed mass" body plan (Shub-Niggurath): a heavy body on four short
// goat legs, each leg a bending part (hip -> knee/hock -> fetlock) with its hoof as a child part, so a walk
// can keep hooves flat and a rear can lift the front pair. Pass it the toolkit build() was given.
//
// Conventions (claygen): puppet units, facing +Z, the model's own right is -X (the near side in sprites).
// Leg names: legFR, legFL, legBR, legBL; hooves: hoofFR, hoofFL, hoofBR, hoofBL (R = own right = -X).

// A curling tentacle path: starts at `base`, heads along `dir`, and curls toward `curlDir` ever tighter.
// Returns points for sd.coil. len = arc length, k0/k1 = curvature at start / added by the tip, n = points.
export function curlPath(base, dir, curlDir, { len = 0.3, k0 = 1, k1 = 14, n = 16, twist = 0 } = {}) {
  const norm = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
  const u = norm(dir);
  // v: curlDir made perpendicular to u
  const d = curlDir[0] * u[0] + curlDir[1] * u[1] + curlDir[2] * u[2];
  const v = norm(curlDir.map((x, i) => x - d * u[i]));
  const w = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const pts = [base.slice()];
  let p = base.slice(), phi = 0;
  const ds = len / (n - 1);
  for (let i = 1; i < n; i++) {
    const s = i / (n - 1);
    phi += (k0 + k1 * s * s * s) * ds;
    const h = [0, 1, 2].map((j) => Math.cos(phi) * u[j] + Math.sin(phi) * v[j] + twist * s * w[j]);
    const hn = norm(h);
    p = p.map((x, j) => x + hn[j] * ds);
    pts.push(p.slice());
  }
  return pts;
}

// One short, shaggy goat leg as a bending part on `parent`, with a cloven hoof child part.
// at: [x, z] of the hip; hipY: hip height; front: front legs are straighter, hind legs have a hock.
export function goatLeg(tk, parent, name, { x, z, hipY = 0.3, front = true, fur, hoof, seed = 10, detail = 70, thick = 0.075, mat = {} }) {
  const { sd, op, piece } = tk;
  const side = name.endsWith('R') ? 'R' : 'L';
  const leg = parent.part(name, { at: [x, hipY, z] }).bend({ bones: 3 });
  const ankleY = 0.075;
  // hind legs bend back at the hock, front legs straight with a slight forward knee
  const knee = front ? [x, hipY * 0.5, z + 0.012] : [x, hipY * 0.55, z - 0.04];
  const ankle = [x, ankleY, z + (front ? 0.0 : -0.01)];
  let shape = op.blend(0.03,
    sd.capsule([x, hipY + 0.04, z], knee, thick * 1.25, thick),
    sd.capsule(knee, ankle, thick, thick * 0.8));
  // shaggy fur: tufts hanging down round the upper leg and a fringe at the fetlock
  const tufts = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + seed * 0.37;
    const r = thick * 1.05, y = hipY * (0.42 + 0.33 * ((i * 37) % 5) / 5);
    tufts.push(sd.capsule([x + Math.cos(a) * r * 0.8, y + 0.03, z + Math.sin(a) * r * 0.8],
      [x + Math.cos(a) * r * 1.25, y - 0.06, z + Math.sin(a) * r * 1.25], 0.032, 0.018));
  }
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + seed;
    tufts.push(sd.capsule([x + Math.cos(a) * thick * 0.6, ankleY + 0.05, z + Math.sin(a) * thick * 0.6],
      [x + Math.cos(a) * thick * 1.05, ankleY + 0.005, z + Math.sin(a) * thick * 1.05], 0.028, 0.016));
  }
  shape = op.blend(0.015, shape, op.union(...tufts));
  leg.add(piece(shape, fur, { seed, lumps: 1.1, dents: 2, detail, material: mat }));
  // cloven hoof, a child part pivoting at the ankle
  const h = leg.part('hoof' + name.slice(3), { at: [ankle[0], ankleY, ankle[2]] });
  const toe = (s) => op.intersect(
    sd.ellipsoid(x + s * thick * 0.42, 0.045, ankle[2] + 0.018, thick * 0.55, 0.06, thick * 0.95),
    sd.box(0, 0.5, 0, 2, 0.5, 2, 0.001));
  h.add(piece(op.carve(0.006, op.union(toe(-1), toe(1)), sd.box(x, 0.05, ankle[2] + 0.06, 0.006, 0.06, 0.05, 0.003)),
    hoof, { seed: seed + 1, lumps: 0.6, dents: 1, detail: detail + 16, floor: 0, material: { ...mat, shine: 0.35 } }));
  return { leg, hoof: h, side };
}

// Body offsets that rear the body back by `angle` (radians, positive = rear up) about the hind hooves at z = backZ,
// so the hind hooves stay on the floor: returns { turn, move } for the body.
export function rearAbout(angle, backZ) {
  const a = -angle;
  // a point (0, 0, backZ) turned by a about x: y' = -backZ sin a, z' = backZ cos a
  return { turn: [a, 0, 0], move: [0, backZ * Math.sin(a), backZ - backZ * Math.cos(a)] };
}

// A four-beat-ish trot on twos: diagonal pairs swing together (FR+BL, FL+BR). Hooves counter-turn so the
// soles stay flat. Returns { poses, clip } like claygen's walkCycle (8 frames: contact, pass, contact, pass).
export function hoofedWalk({ swing = 0.32, bob = 0.012, body = 'body', frames = 8, extra = {} } = {}) {
  const leg = (s) => ({
    legFR: { turn: [-s * swing, 0, 0] }, hoofFR: { turn: [s * swing, 0, 0] },
    legBL: { turn: [-s * swing, 0, 0] }, hoofBL: { turn: [s * swing, 0, 0] },
    legFL: { turn: [s * swing, 0, 0] }, hoofFL: { turn: [-s * swing, 0, 0] },
    legBR: { turn: [s * swing, 0, 0] }, hoofBR: { turn: [-s * swing, 0, 0] },
  });
  const poses = {
    'walk-a': { ...leg(1), [body]: { move: [0, -bob * 0.5, 0], turn: [0, 0, 0.015] }, ...(extra.a || {}) },
    'walk-pa': { [body]: { move: [0, bob, 0] }, ...(extra.pa || {}) },
    'walk-b': { ...leg(-1), [body]: { move: [0, -bob * 0.5, 0], turn: [0, 0, -0.015] }, ...(extra.b || {}) },
    'walk-pb': { [body]: { move: [0, bob, 0] }, ...(extra.pb || {}) },
  };
  const q = frames / 4;
  const clip = { loop: true, keys: [[0, 'walk-a'], [q, 'walk-pa'], [2 * q, 'walk-b'], [3 * q, 'walk-pb'], [frames, 'walk-a']] };
  return { poses, clip };
}

// Breathing on a heavy body pivoting at the feet: a small squash, with the legs moved back up so the hooves
// don't sink (legs are children of the body; bending parts can't squash). s < 1 squashes wide.
export function breathe(s, hipY = 0.3, legs = ['legFR', 'legFL', 'legBR', 'legBL']) {
  const out = { body: { squash: s } };
  for (const l of legs) out[l] = { move: [0, hipY * (1 - s), 0] };
  return out;
}
