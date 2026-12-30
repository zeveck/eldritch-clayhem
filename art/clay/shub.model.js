// "Shub-Niggurath, the Black Goat of the Woods, in clay: the widest, lowest god - a heavy black-violet mass on
//  four short shaggy goat legs with black hooves, no arms, ropy purple tentacles round its sides, puckered
//  toothed mouths on its front, big curled bone horns, sickly-yellow bead eyes, moss and tiny mushrooms on its
//  back. 2.2 m to the horn tips. A zoner in a ready, low, head-down stance."
import { goatLeg, curlPath, rearAbout, hoofedWalk, breathe } from './lib/hoofed.js';

export const meta = { name: 'shub', reference: '../../design/mockups/shub.png', light: 'studio', backdrop: 0xeedcc0 };

export function build(tk) {
  const { sd, op, piece, bead, root, onSurface } = tk;
  const BODY = 0x3a3341, HEADC = 0x3e3545, FUR = 0x383040, TENT = 0x7a5272, LIP = 0x8e5a7a, MOUTH = 0x1e1116;
  const TOOTH = 0xe8dcbc, HORN = 0xdcc79c, EYE = 0xf2cf48, MOSS = 0x5a6536, HOOF = 0x5a4a44, STEM = 0xe2d6bb, CAP = 0xb4946c, TIP = 0xdcaac4;
  const MAT = { detail: 1.6, prints: 1, shine: 0.2, scale: 5, wax: 0.5, tint: 0.7 };
  const HIP = 0.28;

  // ---------- body: the lumpy mass, pivot at the feet ----------
  const body = root.part('body', { turn: [0, -0.6, 0] });   // game staging: ~34 deg toward the sprite camera
  const core = op.blend(0.08,
    sd.ellipsoid(0, 0.5, -0.08, 0.42, 0.29, 0.54),
    sd.ellipsoid(0, 0.62, -0.24, 0.32, 0.2, 0.34),
    sd.ellipsoid(-0.21, 0.44, 0.14, 0.24, 0.23, 0.3),
    sd.ellipsoid(0.21, 0.44, 0.14, 0.24, 0.23, 0.3),
    sd.ellipsoid(-0.25, 0.45, -0.36, 0.21, 0.23, 0.26),
    sd.ellipsoid(0.25, 0.45, -0.36, 0.21, 0.23, 0.26));
  // puffy rounded masses all over it (the concept's body is a heap of them), seated half out of its surface
  const lumpDirs = [[1, 0.3, 0.2], [-1, 0.3, 0.2], [1, 0.1, -0.6], [-1, 0.1, -0.6], [0.5, 1, -0.4], [-0.5, 1, -0.1],
    [0.3, 0.8, 0.3], [-0.8, -0.3, 0.4], [0.8, -0.3, 0.5], [0, 0.4, -1], [0.6, 0.5, -0.9], [-0.6, 0.6, -0.8], [-1, -0.2, -0.2], [1, -0.2, -0.1],
    [-1, 0.6, -0.4], [1, 0.6, -0.3], [-0.9, 0.0, 0.2], [0.9, 0.0, -0.4], [-0.7, -0.2, -0.9], [0.1, 1, 0.1], [-0.2, 0.9, -0.6]];
  const lumps = lumpDirs.map((d, i) => sd.sphere(...onSurface(core, [0, 0.5, -0.1], d, 0.07), 0.1 + (i % 3) * 0.025));
  // shaggy fringe hanging under the belly
  const fringe = [];
  for (let i = 0; i < 12; i++) {
    const z = -0.5 + (i % 6) * 0.17, s = i < 6 ? -1 : 1;
    const top = onSurface(core, [0, 0.4, z], [s * 0.8, -1, 0], 0.03);
    fringe.push(sd.capsule(top, [top[0] + s * 0.025, top[1] - 0.09, top[2] + 0.01], 0.04, 0.018));
  }
  const mass = op.blend(0.025, core, op.union(...lumps), op.union(...fringe));
  body.add(piece(mass, BODY, { seed: 1, lumps: 1.2, dents: 2.2, detail: 20, material: MAT }));

  // moss on the back, pressed on as skins
  // moss on the back, pressed on as lumpy clumps (skins over a few balls each, so their edges are ragged)
  const mossClumps = [[0.05, -0.22, 0.13], [-0.18, 0.0, 0.09], [0.24, -0.45, 0.09], [-0.28, -0.45, 0.1], [0.3, 0.02, 0.07], [-0.05, -0.55, 0.08]];
  // each clump a cushion of small balls seated half out of the back
  const mossA = op.union(...mossClumps.flatMap(([x, z, r], i) => [0, 1, 2, 3, 4].map((k) => {
    const c = onSurface(mass, [0, 0.5, -0.1], [x + Math.cos(k * 1.9 + i) * r * 0.9, 0.42, z + 0.1 + Math.sin(k * 1.9 + i) * r * 0.9], 0.02);
    return sd.sphere(...c, r * (0.38 + 0.07 * k));
  })));
  body.add(piece(mossA, MOSS, { seed: 2, lumps: 1.4, dents: 2, detail: 34, material: { ...MAT, detail: 2 } }));

  // tiny mushrooms on the back
  const mush = [[0.1, -0.3, 0.12, 0.065], [0.2, -0.2, 0.08, 0.045], [-0.14, -0.22, 0.09, 0.05], [-0.02, -0.5, 0.07, 0.04]];
  const stems = [], caps = [];
  for (const [x, z, h, r] of mush) {
    const p = onSurface(mass, [x, 0.5, z], [0, 1, 0], 0.03);
    const top = [p[0] + x * 0.05, p[1] + h, p[2]];
    stems.push(sd.capsule(p, top, r * 0.42, r * 0.36));
    caps.push(op.carve(0.004, sd.ellipsoid(top[0], top[1] + r * 0.18, top[2], r, r * 0.55, r), sd.ellipsoid(top[0], top[1] - r * 0.2, top[2], r * 0.85, r * 0.3, r * 0.85)));
  }
  body.add(piece(op.union(...stems), STEM, { seed: 3, lumps: 0.4, dents: 0.5, detail: 64, material: MAT }));
  body.add(piece(op.union(...caps), CAP, { seed: 4, lumps: 0.4, dents: 0.5, detail: 56, material: MAT }));

  // ropy tentacles pressed round its sides (static), curling down at the tips
  const sideT = [];
  // tentacles draped over its flanks (lying on the surface), each tip curling off it
  const drapes = [[-1, 0.12, 0.35, 1.75], [-1, -0.22, 0.3, 1.9], [-1, -0.5, 0.45, 1.6], [1, 0.1, 0.35, 1.8], [1, -0.25, 0.3, 1.9], [1, -0.52, 0.45, 1.6], [-1, 0.32, 0.9, 1.5]];
  for (const [s, z, a0, a1] of drapes) {
    const pts = [];
    for (let i = 0; i <= 8; i++) {
      const a = a0 + (a1 - a0) * (i / 8);
      pts.push(onSurface(mass, [0, 0.48, z], [s * Math.sin(a), Math.cos(a), 0.12 * Math.sin(i * 0.9 + z * 5)], -0.012));
    }
    const last = pts[pts.length - 1], prev = pts[pts.length - 2];
    const tip = curlPath(last, [last[0] - prev[0] + s * 0.02, last[1] - prev[1], last[2] - prev[2]], [s * 0.3, 1, 0], { len: 0.16, k0: 6, k1: 30, n: 7 });
    sideT.push(sd.coil([...pts, ...tip.slice(1)], 0.046, 0.03));
  }
  body.add(piece(op.union(...sideT), TENT, { seed: 5, lumps: 0.6, dents: 1, detail: 29, material: { ...MAT, scale: 7 } }));

  body.attach('Core', [0, 0.5, 0]);

  // ---------- head: the front mass with mouths, eyes and horns ----------
  const head = body.part('head', { at: [0, 0.6, 0.3], turn: [0.08, -0.12, 0.03] });   // a slight extra turn toward the camera side (-X)
  const HC = [0, 0.6, 0.42];
  let skull = op.blend(0.06,
    sd.ellipsoid(0, 0.58, 0.4, 0.34, 0.29, 0.19),
    sd.ellipsoid(0, 0.78, 0.38, 0.24, 0.11, 0.16));
  // mouths: [x, y, radius]
  const mouths = [[0.07, 0.56, 0.1], [-0.17, 0.46, 0.08], [0.1, 0.38, 0.075], [0.24, 0.47, 0.055], [-0.2, 0.65, 0.05]];
  const lips = [], inner = [], teeth = [];
  const norm = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const mouthAt = [];
  for (const [x, y, r] of mouths) {
    const n = norm([x * 1.4, (y - 0.6) * 1.2, 0.6]);
    const s = onSurface(skull, HC, [x - HC[0], y - HC[1], 0.2], 0.0);
    mouthAt.push({ s, n, r });
  }
  for (const { s, n, r } of mouthAt) skull = op.carve(0.01, skull, sd.sphere(...s, r * 0.8));
  for (const { s, n, r } of mouthAt) {
    const tor = op.rotateY(op.rotateX(op.rotateX(sd.torus(0, 0, 0, r * 0.82, r * 0.36), Math.PI / 2), -Math.asin(n[1])), Math.atan2(n[0], n[2]));
    lips.push(op.move(tor, s[0] + n[0] * 0.01, s[1] + n[1] * 0.01, s[2] + n[2] * 0.01));
    inner.push(sd.sphere(s[0] - n[0] * r * 0.85, s[1] - n[1] * r * 0.85, s[2] - n[2] * r * 0.85, r * 0.8));
    const e1 = norm(cross(n, [0, 1, 0])), e2 = cross(e1, n);
    const k = r >= 0.08 ? 7 : 0;
    for (let i = 0; i < k; i++) {
      const a = (i / k) * Math.PI * 2 + 0.3;
      const c = Math.cos(a), si = Math.sin(a);
      const at = (rr, back) => [0, 1, 2].map((j) => s[j] + (c * e1[j] + si * e2[j]) * rr - n[j] * back);
      teeth.push(sd.capsule(at(r * 0.74, 0.004), at(r * 0.34, 0.016), 0.014, 0.007));
    }
  }
  head.add(piece(skull, HEADC, { seed: 6, lumps: 0.8, dents: 1.2, detail: 27, material: MAT }));
  head.add(piece(op.union(...lips), LIP, { seed: 7, lumps: 0.4, dents: 0.4, detail: 48, material: MAT }));
  head.add(piece(op.union(...inner), MOUTH, { seed: 8, lumps: 0.2, dents: 0, detail: 34, ao: 0.4, material: { ...MAT, shine: 0.35 } }));
  head.add(piece(op.union(...teeth), TOOTH, { seed: 9, lumps: 0.2, dents: 0, detail: 96, ao: 0.6, material: { ...MAT, shine: 0.3 } }));
  // eyes: sickly-yellow beads under heavy brows (inner ends low: cross)
  for (const sx of [-1, 1]) {
    const e = onSurface(skull, HC, [sx * 0.26, 0.17, 0.12], 0.012);
    head.add(bead(e, 0.03, EYE));
    const b0 = onSurface(skull, HC, [sx * 0.18, 0.23, 0.17], -0.005), b1 = onSurface(skull, HC, [sx * 0.33, 0.26, 0.06], -0.005);
    head.add(piece(sd.capsule(b0, b1, 0.024, 0.02), HEADC, { seed: 10 + sx, lumps: 0.4, dents: 0.3, detail: 60, material: MAT }));
  }
  head.add(piece(op.skin(skull, sd.ellipsoid(0.02, 0.86, 0.38, 0.16, 0.08, 0.12), 0.02), MOSS, { seed: 12, lumps: 1.2, dents: 0.6, detail: 32, material: { ...MAT, detail: 2 } }));
  head.attach('Head', [0, 0.86, 0.42]);

  // horns: big curled bone horns (E striker, a ram), one bending part on the head
  const horns = head.part('horns', { at: [0, 0.8, 0.4] }).bend({ bones: 3 });
  let hornTip = null;
  const hornShapes = [];
  for (const sx of [-1, 1]) {
    const pts = curlPath([sx * 0.17, 0.8, 0.38], [sx * 0.4, 1, 0.1], [0, 0, -1], { len: 0.62, k0: 5, k1: 14, n: 18, twist: sx * 0.35 });
    let horn = sd.coil(pts, 0.085, 0.032);
    // ridges round the horn: thin rings pressed on along it
    const rings = [];
    for (let i = 2; i < pts.length - 2; i += 2) rings.push(sd.sphere(...pts[i], 0.085 - (0.053 * i) / pts.length + 0.003));
    horn = op.blend(0.01, horn, op.union(...rings));
    hornShapes.push(horn);
    if (sx < 0) {
      // the forward-most point of the near (-X) horn's curl: what lands in a ram
      hornTip = pts.reduce((a, b) => (b[2] > a[2] && b[1] < 0.95 ? b : a), pts[pts.length - 1]);
    }
  }
  horns.add(piece(op.union(...hornShapes), HORN, { seed: 13, lumps: 0.6, dents: 1.4, detail: 36, material: { ...MAT, scale: 8 } }));
  horns.attach('Strike_E', hornTip);

  // mouth tendrils (H striker: the big sweep), hanging from under the lower mouths
  const tendrils = head.part('tendrils', { at: [0, 0.42, 0.56] }).bend({ bones: 3 });
  const tPaths = [
    curlPath([-0.03, 0.4, 0.58], [-0.1, -1, 0.55], [0, 0.2, 1], { len: 0.42, k0: 0.5, k1: 30, n: 16 }),
    curlPath([0.1, 0.41, 0.56], [0.15, -1, 0.4], [0.3, 0, 1], { len: 0.32, k0: 0.5, k1: 30, n: 14 }),
    curlPath([-0.14, 0.44, 0.53], [-0.3, -1, 0.35], [-0.4, 0, 1], { len: 0.3, k0: 0.5, k1: 32, n: 14 }),
  ];
  tendrils.add(piece(op.union(...tPaths.map((p, i) => sd.coil(p, i === 0 ? 0.036 : 0.03, 0.02))), LIP, { seed: 14, lumps: 0.5, dents: 0.8, detail: 48, material: { ...MAT, scale: 7 } }));
  tendrils.attach('Strike_H', tPaths[0][tPaths[0].length - 1]);

  // ---------- L striker: the front tentacle on its own right (-X), the near side ----------
  const tent = body.part('tentacleR', { at: [-0.32, 0.52, 0.22] }).bend({ bones: 3 });
  const tPath = curlPath([-0.32, 0.52, 0.22], [-0.45, 0.15, 1], [0, 1, 0.3], { len: 0.5, k0: 0.6, k1: 22, n: 18 });
  tent.add(piece(sd.coil(tPath, 0.055, 0.022), TENT, { seed: 15, lumps: 0.6, dents: 1, detail: 52, material: { ...MAT, scale: 7 } }));
  // a pale sucker-tip pressed over the curl, so the L striker reads against the dark body (animation pass)
  tent.add(piece(sd.coil(tPath.slice(11), 0.04, 0.026), TIP, { seed: 16, lumps: 0.4, dents: 0.6, detail: 36, material: { ...MAT, scale: 7 } }));
  tent.attach('Strike_L', tPath[tPath.length - 1]);

  // ---------- legs: four short shaggy goat legs; M striker = the front hooves (rearing stomp) ----------
  const legs = {};
  for (const [name, x, z, front, seed] of [['legFR', -0.24, 0.3, true, 20], ['legFL', 0.24, 0.3, true, 22], ['legBR', -0.25, -0.38, false, 24], ['legBL', 0.25, -0.38, false, 26]]) {
    legs[name] = goatLeg(tk, body, name, { x, z, hipY: HIP, front, fur: FUR, hoof: HOOF, seed, detail: 27, thick: 0.1, mat: MAT });
  }
  legs.legFR.hoof.attach('Strike_M', [-0.24, 0.02, 0.38]);

  // ---------- poses and clips (animation pass: design/clips/shub.md is the contract) ----------
  // Shub is turned -0.6 about y for the three-quarter staging: a body `move` [0, 0, z] is in world space and runs
  // straight along the screen; strikers on the head/body turn +y (toward +X) to lunge along the screen.
  const merge = (...ps) => {
    const out = {};
    for (const p of ps) for (const [k, v] of Object.entries(p || {})) out[k] = { ...(out[k] || {}), ...v };
    return out;
  };
  const LEGS = ['legFR', 'legFL', 'legBR', 'legBL'];
  const LEG = 0.28, LP = 0.22, CS = Math.cos(0.6);
  const clampA = (v) => Math.max(-0.95, Math.min(0.95, v));
  // The stance, generalised: drop the body by `drop` (legs fold at the knees so the hooves stay on the floor) and
  // move it `dz` along the screen over planted hooves (the legs lean back). Front knees fold forward, hind hocks back.
  const stance = ({ drop = 0, dz = 0, squash = 1, legs = LEGS } = {}) => {
    const a = Math.asin(clampA(dz / (CS * LEG)));
    const c = Math.max(-1, Math.min(1, (3 * (1 - drop / LP) - 1) / 2)), f = Math.acos(c);
    const out = { body: { move: [0, -drop - LEG * (1 - Math.cos(a)), dz] } };
    if (squash !== 1) out.body.squash = squash;
    for (const l of legs) {
      const s = l[3] === 'F' ? -1 : 1;
      out[l] = { turn: [a, 0, 0], move: [0, HIP * (1 - squash), 0] };
      if (f > 0.001) out[l].bend = [[s * f, 0, 0], [-2 * s * f, 0, 0], [s * f, 0, 0]];
      out['hoof' + l.slice(3)] = { turn: [-a, 0, 0] };
    }
    return out;
  };
  // Rear back by `ang` about the hind hooves (they stay planted), optionally lunging `dz` along the screen; the front
  // pair folds up by k.
  const rear = (ang, { dz = 0, k = 1, squash = 1 } = {}) => {
    const r = rearAbout(ang, -0.38);
    const a = Math.asin(clampA(dz / (CS * LEG)));
    const out = { body: { turn: r.turn, move: [0, r.move[1] - LEG * (1 - Math.cos(a)), r.move[2] + dz] } };
    if (squash !== 1) out.body.squash = squash;
    for (const l of ['legBR', 'legBL']) { out[l] = { turn: [a + ang, 0, 0], move: [0, HIP * (1 - squash), 0] }; out['hoof' + l.slice(3)] = { turn: [-a, 0, 0] }; }
    for (const l of ['legFR', 'legFL']) out[l] = { bend: [[-0.5 * k, 0, 0], [1.1 * k, 0, 0], [0.2 * k, 0, 0]], move: [0, HIP * (1 - squash), 0] };
    return out;
  };
  // Legs tucked up under the body in the air (k = 0..1.3); the body doesn't move (air clips keep the anchor).
  const tuck = (k, { front = 0, hind = 0 } = {}) => {
    const out = {};
    for (const l of LEGS) {
      const s = l[3] === 'F' ? -1 : 1, t = l[3] === 'F' ? front : hind;
      out[l] = { turn: [t, 0, 0], bend: [[s * k * 0.8, 0, 0], [-s * k * 1.4, 0, 0], [s * k * 0.5, 0, 0]] };
    }
    return out;
  };
  const hd = (x, y = 0, z = 0, mv) => ({ head: mv ? { turn: [x, y, z], move: mv } : { turn: [x, y, z] } });
  const tn = (bend, mv) => ({ tentacleR: mv ? { bend, move: mv } : { bend } });
  const tend = (bend) => ({ tendrils: { bend } });
  const horn = (bend) => ({ horns: { bend } });
  const P = {};
  const add = (name, ...ps) => { P[name] = merge(...ps); return name; };
  // a one-shot keyed on every frame (moves: the frame data reads clip frames, so each frame is its own pose)
  const shot = (names) => ({ loop: false, keys: names.map((n, i) => [i, n]) });

  // the tentacle's lash: its root slides forward beside the face (a stop-motion cheat) and it uncoils along the screen
  const LASH = [[0.7, 1.15, 0], [0.2, 0.05, 0], [-0.25, 0, 0]], LASHM = [0.08, 0.06, 0.42];
  const TUCKED = { tent: tn([0.3, -0.25, 0]), tend: tend([-0.75, 0, 0.05]) };
  const CROUCH = 0.09;

  // ----- idle (12 @ 6 fps): a slow heave -----
  add('in', breathe(1.018, HIP), hd(-0.04, 0.02), tn([-0.06, -0.05, 0.02]), tend([-0.06, 0, 0.04]));
  add('full', breathe(1.03, HIP), hd(-0.07, 0.03, 0.01), tn([-0.1, -0.08, 0.04]), tend([-0.1, 0.04, 0.06]), horn([-0.02, 0, 0]));
  add('out', breathe(0.975, HIP), hd(0.05, -0.02), tn([0.08, 0.06, -0.02]), tend([0.1, -0.03, -0.04]));

  // ----- walk (8): the trot -----
  const walk = hoofedWalk({ swing: 0.3, bob: 0.012, frames: 8, extra: {
    a: { tentacleR: { bend: [0.06, 0.06, 0] }, tendrils: { bend: [-0.08, 0, 0.05] }, head: { turn: [0.03, 0.02, 0] } },
    pa: { head: { turn: [-0.02, 0, 0] } },
    b: { tentacleR: { bend: [-0.06, -0.04, 0] }, tendrils: { bend: [0.08, 0, -0.05] }, head: { turn: [0.03, -0.02, 0] } },
    pb: { head: { turn: [-0.02, 0, 0] } } } });
  Object.assign(P, walk.poses);

  // ----- crouch (4): the huddle -----
  add('cr0', stance({ drop: 0.025 }), hd(0.06));
  add('cr1', stance({ drop: 0.07 }), hd(0.16), tn([0.15, -0.1, 0]), tend([-0.4, 0, 0]));
  add('cr2', stance({ drop: CROUCH + 0.015, squash: 0.95 }), hd(0.27), TUCKED.tent, TUCKED.tend);
  const crouchP = add('crouch', stance({ drop: CROUCH }), hd(0.24), TUCKED.tent, TUCKED.tend);

  // ----- jump (8): rise 0-2, peak 3, fall 4-5, land 6-7 (in place) -----
  add('j0', stance({ drop: 0.08, squash: 0.92 }), hd(0.2), tend([-0.45, 0, 0]));
  add('j1', { body: { turn: [-0.12, 0, 0], move: [0, 0.02, 0], squash: 1.06 } }, { legFR: { turn: [-0.45, 0, 0], move: [0, HIP * -0.06, 0] }, legFL: { turn: [-0.35, 0, 0], move: [0, HIP * -0.06, 0] }, legBR: { turn: [0.55, 0, 0], move: [0, HIP * -0.06, 0] }, legBL: { turn: [0.45, 0, 0], move: [0, HIP * -0.06, 0] } }, hd(-0.15), tend([0.35, 0, 0]), tn([0.2, -0.1, 0]));
  add('j2', tuck(0.6, { front: -0.2, hind: 0.25 }), { body: { turn: [-0.06, 0, 0] } }, hd(-0.18), tend([0.25, 0, 0.05]), tn([-0.1, 0, 0]));
  add('j3', tuck(1.05, { front: -0.1, hind: 0.1 }), hd(-0.12, 0.05), tend([-0.25, 0, 0.1]), tn([-0.3, 0.1, 0.05]));
  add('j4', tuck(0.5, { front: -0.25, hind: 0.05 }), { body: { turn: [0.06, 0, 0] } }, hd(0.05), tend([-0.35, 0, 0]), tn([-0.2, 0.05, 0]));
  add('j5', tuck(0.1, { front: -0.3, hind: -0.05 }), { body: { turn: [0.08, 0, 0] } }, hd(0.08), tend([-0.4, 0, 0]), tn([-0.15, 0, 0]));
  add('j6', stance({ drop: 0.07, squash: 0.86 }), hd(0.15), tend([-0.8, 0, 0]), tn([0.2, 0, 0]));
  add('j7', stance({ drop: 0.02, squash: 0.97 }), hd(0.08), tend([0.05, 0, 0]));

  // ----- dash (6) -----
  add('d0', stance({ dz: -0.06, drop: 0.03 }), hd(0.18), tend([0.1, 0, 0]));
  add('d1', stance({ dz: 0.09, legs: ['legBR', 'legBL'] }), { legFR: { turn: [-0.55, 0, 0] }, legFL: { turn: [-0.45, 0, 0] }, legBR: { turn: [0.75, 0, 0] }, legBL: { turn: [0.65, 0, 0] } }, { body: { turn: [0.05, 0, 0], squash: 1.04 } }, hd(0.1, 0.05), tend([0.4, 0, 0]), tn([0.35, -0.2, 0]));
  add('d2', tuck(0.7, { front: -0.35, hind: 0.35 }), { body: { move: [0, 0.02, 0.1], turn: [0.04, 0, 0] } }, hd(0.12, 0.05), tend([0.55, 0, 0.05]), tn([0.45, -0.25, 0]));
  add('d3', tuck(0.15, { front: -0.6, hind: 0.55 }), { body: { move: [0, 0.0, 0.1], turn: [0.02, 0, 0], squash: 1.03 } }, hd(0.08, 0.05), tend([0.5, 0, -0.05]), tn([0.4, -0.2, 0]));
  add('d4', stance({ dz: 0.07, drop: 0.04, squash: 0.9 }), hd(0.3), tend([-0.55, 0, 0]), tn([-0.15, 0.1, 0]));
  add('d5', stance({ dz: 0.02, drop: 0.01 }), hd(0.12), tend([-0.08, 0, 0]));

  // ----- block (3): hunker back, horns over the front -----
  add('b0', stance({ dz: -0.04 }), hd(-0.15, -0.05), tend([-0.2, 0, 0]));
  add('b1', stance({ dz: -0.07, drop: 0.045 }), hd(0.38, 0.12), horn([0.06, 0, 0]), TUCKED.tent, tend([-0.9, 0, 0]));
  add('b2', stance({ dz: -0.075, drop: 0.05, squash: 0.97 }), hd(0.4, 0.12, 0.02), horn([0.07, 0, 0]), TUCKED.tent, tend([-0.95, 0, 0.04]));

  // ----- hit (4) -----
  add('x0', rear(0.12, { dz: -0.05, k: 0.4 }), hd(-0.38, 0.1, 0.06), tend([-0.5, 0, 0.2]), tn([-0.35, -0.2, 0.1]));
  add('x1', rear(0.17, { dz: -0.08, k: 0.5, squash: 1.04 }), hd(-0.48, 0.15, 0.09), tend([-0.6, 0, 0.25]), tn([-0.45, -0.25, 0.15]));
  add('x2', stance({ dz: -0.03, drop: 0.02, squash: 0.94 }), hd(0.12, 0, -0.03), tend([0.25, 0, -0.08]), tn([0.15, 0.05, 0]));
  add('x3', stance({ dz: -0.01 }), hd(0.03), tend([0.06, 0, 0]));

  // ----- victory (12 @ 8 fps): rear, stomp, laugh -----
  add('v0', breathe(0.99, HIP), hd(-0.1, 0.12, 0.05), tn([-0.3, 0.2, 0.2]), tend([-0.15, 0.1, 0.05]));
  add('v1', rear(0.45, { k: 1.15 }), hd(-0.35, 0.05), tend([-0.6, 0.3, 0.2]), tn([-0.6, 0.4, 0]), horn([-0.05, 0, 0]));
  add('v2', stance({ dz: 0.03, drop: 0.02, squash: 0.89 }), hd(0.25, -0.08), tend([-0.25, -0.1, 0]), tn([0.25, 0, 0]));
  add('v3', breathe(1.03, HIP), hd(-0.42, -0.15, -0.07), tend([-0.5, -0.3, -0.15]), tn([-0.45, 0.6, -0.2]));

  // ----- 5L (5): the tentacle lash -----
  add('L5a', stance({ dz: -0.04 }), hd(-0.06), tn([-0.45, -0.35, 0])); // coil back
  add('L5b', stance({ dz: 0.02 }), hd(0.02, 0.05), tn([0.35, 0.5, 0], [0.04, 0.02, 0.2]));
  add('L5s', stance({ dz: 0.14 }), hd(0.03, 0.12), tn(LASH, LASHM));
  add('L5c', stance({ dz: 0.07 }), hd(0.03, 0.06), tn([0.5, 0.75, 0], [0.06, 0.04, 0.26]));
  add('L5d', stance({ dz: 0.01 }), tn([0.1, 0.1, 0], [0, 0, 0.02]));

  // ----- 5M (7): rearing stomp -----
  add('M5a', stance({ dz: -0.05, drop: 0.02 }), hd(0.12), tend([0.1, 0, 0]));
  add('M5b', rear(0.34, { k: 1 }), hd(-0.15), tend([-0.15, 0, 0.05]), tn([-0.2, 0.1, 0]));
  add('M5c', rear(0.45, { dz: -0.02, k: 1.15 }), hd(-0.22), tend([-0.25, 0, 0.08]), tn([-0.3, 0.15, 0]));
  add('M5s', rear(0.24, { dz: 0.22, k: 0 }), { legFR: { turn: [-1.4, 0.65, 0], move: [0, 0.03, 0.18] }, legFL: { turn: [-1.1, 0.6, 0], move: [0, 0.02, 0.12] }, hoofFR: { turn: [0.7, 0, 0] }, hoofFL: { turn: [0.6, 0, 0] } }, hd(0.08, 0.2), tend([-0.6, 0.2, 0]), tn([0.2, 0.1, 0]));
  add('M5d', stance({ dz: 0.09, squash: 0.89 }), hd(0.25), tend([-0.2, 0, 0]), tn([0.2, 0, 0]));
  add('M5e', stance({ dz: 0.04, squash: 0.96 }), hd(0.1), tend([0.05, 0, 0]));
  add('M5f', stance({ dz: 0.01 }), hd(0.02));

  // ----- 5H (8): the mouth-tendril sweep -----
  add('H5a', stance({ dz: -0.03 }), hd(-0.2, -0.22), tend([0.35, -0.35, 0]));
  add('H5b', stance({ dz: -0.05 }), hd(-0.3, -0.33), tend([0.55, -0.55, 0]), tn([-0.2, -0.1, 0]));
  add('H5c', stance({ dz: -0.06, drop: 0.015 }), hd(-0.28, -0.4, 0.05), tend([0.6, -0.65, 0.05]), tn([-0.25, -0.1, 0]));
  add('H5d', stance({ dz: 0.03 }), hd(-0.12, 0.05), tend([-0.3, 0.2, 0]));
  add('H5s', stance({ dz: 0.1 }), hd(-0.24, 0.32), tend([-1.3, 0.5, 0]), tn([0.2, 0.2, 0]));
  add('H5f', stance({ dz: 0.1 }), hd(-0.34, 0.45, 0.05), tend([-1.5, 0.8, 0.1]), tn([0.15, 0.25, 0]));
  add('H5g', stance({ dz: 0.04 }), hd(-0.1, 0.18), tend([-0.4, 0.3, 0]));
  add('H5h', stance({ dz: 0.01 }), hd(0.02, 0.02), tend([0.1, 0, 0]));

  // ----- 5E (9): the ram (then the hook: a launcher) -----
  add('E5a', rear(0.14, { dz: -0.05, k: 0.4 }), hd(-0.3), horn([-0.05, 0, 0]), tend([-0.2, 0, 0]));
  add('E5b', stance({ dz: -0.06, drop: 0.02 }), hd(0.5, 0.1), tend([-0.4, 0, 0]));
  add('E5c', stance({ dz: -0.07, drop: 0.04 }), hd(0.5, 0.15), tend([-1.2, 0, 0]), TUCKED.tent);
  add('E5d', stance({ dz: 0.07, drop: 0.01 }), hd(0.5, 0.25, 0, [0, -0.02, 0.08]), tend([-1.3, 0.2, 0]), TUCKED.tent);
  add('E5s', stance({ dz: 0.2 }), hd(0.5, 0.35, 0, [0, -0.02, 0.22]), horn([0.2, 0, 0]), tend([-2.0, 0.4, 0]), tn([0.3, -0.1, 0]));
  add('E5h', stance({ dz: 0.18 }), hd(-0.22, 0.32, 0, [0, 0.05, 0.22]), horn([-0.25, 0, 0]), tend([-0.5, 0.2, 0]), tn([-0.1, 0, 0]));
  add('E5e', stance({ dz: 0.08 }), hd(-0.1, 0.1), horn([-0.08, 0, 0]), tend([-0.15, 0, 0]));
  add('E5f', stance({ dz: 0.03 }), hd(0.06, 0.02), tend([0.05, 0, 0]));
  add('E5g', stance({ dz: 0.005 }), hd(0.02));

  // ----- 2L (5) from the huddle: tentacle low along the floor -----
  const CR = merge(hd(0.24), TUCKED.tend);
  add('L2a', stance({ drop: CROUCH, dz: -0.03 }), CR, tn([-0.4, -0.35, 0]));
  add('L2b', stance({ drop: CROUCH, dz: 0.02 }), CR, tn([0.6, 0.6, 0], [0.04, -0.05, 0.2]));
  add('L2s', stance({ drop: CROUCH, dz: 0.12 }), hd(0.15, 0.1), TUCKED.tend, tn([[1.3, 1.15, 0], [0.25, 0, 0], [-0.2, 0, 0]], [0.1, -0.1, 0.48]));
  add('L2c', stance({ drop: CROUCH, dz: 0.06 }), CR, tn([0.9, 0.8, 0], [0.06, -0.06, 0.26]));
  add('L2d', stance({ drop: CROUCH, dz: 0.01 }), CR, tn([0.35, -0.1, 0], [0, 0, 0.02]));

  // ----- 2H (8) from the huddle: the low tendril sweep -----
  add('H2a', stance({ drop: CROUCH, dz: -0.02 }), hd(0.12, -0.35), tend([0.3, -0.5, 0]), TUCKED.tent);
  add('H2b', stance({ drop: CROUCH + 0.01, dz: -0.04 }), hd(0.2, -0.45), tend([0.45, -0.7, 0]), TUCKED.tent);
  add('H2c', stance({ drop: CROUCH + 0.01, dz: 0.03 }), hd(0.2, -0.2), tend([-0.2, -0.2, 0]), TUCKED.tent);
  add('H2s', stance({ drop: CROUCH + 0.01, dz: 0.11 }), hd(0.36, 0.38), tend([-0.5, 0.95, 0]), TUCKED.tent);
  add('H2f', stance({ drop: CROUCH + 0.01, dz: 0.11 }), hd(0.32, 0.52), tend([-0.6, 1.25, 0]), TUCKED.tent);
  add('H2g', stance({ drop: CROUCH, dz: 0.05 }), hd(0.27, 0.2), tend([0, 0.4, 0]), TUCKED.tent);
  add('H2h', stance({ drop: CROUCH, dz: 0.02 }), hd(0.25, 0.05), tend([0.2, 0.05, 0]), TUCKED.tent);
  // last frame = the crouch hold

  // ----- jL (5): air lash down and forward -----
  const AIR = tuck(0.9, { front: -0.15, hind: 0.12 });
  add('jLa', AIR, hd(-0.05), tn([-0.45, -0.3, 0]), tend([-0.1, 0, 0]));
  add('jLb', AIR, hd(0.05, 0.05), tn([0.6, 0.6, 0], [0.04, -0.02, 0.2]), tend([0.1, -0.1, 0]));
  add('jLs', AIR, { body: { turn: [0.08, 0, 0] } }, hd(0.1, 0.12), tn([[1.2, 1.15, 0], [0.3, 0, 0], [-0.2, 0, 0]], [0.1, 0, 0.46]), tend([0.3, -0.3, 0]));
  add('jLc', AIR, hd(0.08, 0.06), tn([0.8, 0.7, 0], [0.06, -0.02, 0.26]), tend([0.1, -0.1, 0]));
  add('jLd', AIR, hd(0.02), tn([0.1, 0, 0]), tend([-0.05, 0, 0]));

  // ----- jH (6): air tendril sweep, down and forward -----
  add('jHa', AIR, hd(-0.3, -0.1), tend([0.5, -0.2, 0]));
  add('jHb', AIR, { body: { turn: [-0.06, 0, 0] } }, hd(-0.42, -0.15), tend([0.65, -0.3, 0]), tn([-0.2, 0, 0]));
  add('jHc', AIR, hd(-0.1, 0.1), tend([-0.2, 0.2, 0]));
  add('jHs', AIR, { body: { turn: [0.16, 0, 0] } }, hd(0.45, 0.3), tend([-0.85, 0.5, 0]), tn([0.3, 0.2, 0]));
  add('jHf', AIR, { body: { turn: [0.18, 0, 0] } }, hd(0.55, 0.38), tend([-1.0, 0.7, 0]), tn([0.35, 0.2, 0]));
  add('jHg', AIR, { body: { turn: [0.05, 0, 0] } }, hd(0.15, 0.1), tend([-0.2, 0.1, 0]));

  // ----- throw (8): grab with the tentacle, haul in, horn toss -----
  add('T0', stance({ dz: -0.03 }), hd(-0.05), tn([0.35, 0.5, 0], [0.02, -0.02, 0.1]));
  add('T1', stance({ dz: 0.1 }), hd(0.0, 0.12), tn(LASH, LASHM));
  add('T2', stance({ dz: 0.05 }), hd(-0.05, 0.1), tn([0.6, 1.0, 0], [0.06, 0.05, 0.32]));
  add('T3', stance({ dz: 0.03 }), hd(0.08, 0.1), tn([0.55, 1.0, 0], [0.06, 0.06, 0.3]));
  add('T4', stance({ dz: 0.05, drop: 0.03 }), hd(0.45, 0.18, 0, [0, -0.03, 0.06]), tn([0.55, 1.0, 0], [0.06, 0.05, 0.3]), tend([-1.0, 0, 0]));
  add('T5', rear(0.14, { dz: 0.1, k: 0.4 }), hd(-0.5, 0.2, 0, [0, 0.03, 0.06]), horn([-0.3, 0, 0]), tend([-0.5, 0, 0.1]), tn([-0.5, 0.3, 0], [0, 0, 0.05]));
  add('T6', stance({ dz: 0.04 }), hd(-0.12, 0.08), horn([-0.08, 0, 0]), tend([-0.15, 0, 0]), tn([-0.1, 0, 0]));
  add('T7', stance({ dz: 0.01 }), hd(0.03), tend([0.05, 0, 0]));

  // ----- special1 Dark Young (9): rear high, stomp: the minion appears on 4 -----
  add('S1a', stance({ dz: -0.04, drop: 0.02 }), hd(0.15), tend([0.1, 0, 0]));
  add('S1b', rear(0.3, { k: 0.9 }), hd(-0.15), tend([-0.15, 0, 0]), tn([-0.25, 0.1, 0]));
  add('S1c', rear(0.45, { k: 1.1 }), hd(-0.3), tend([-0.3, 0, 0.1]), tn([-0.45, 0.25, 0]), horn([-0.04, 0, 0]));
  add('S1d', rear(0.52, { k: 1.2, squash: 1.03 }), hd(-0.42, 0.04), tend([-0.5, 0.1, 0.2]), tn([-0.55, 0.35, 0.05]), horn([-0.06, 0, 0]));
  add('S1s', stance({ dz: 0.06, drop: 0.02, squash: 0.87 }), hd(0.25), tend([-0.7, 0, 0]), tn([0.3, 0, 0]));
  add('S1e', stance({ dz: 0.05, drop: 0.02, squash: 0.9 }), hd(0.3, 0.05, 0.04), tend([-0.25, 0.05, -0.05]), tn([0.25, 0.05, 0]));
  add('S1f', stance({ dz: 0.03, squash: 0.96 }), hd(0.14), tend([0.08, 0, 0]));
  add('S1g', stance({ dz: 0.01 }), hd(0.06));
  add('S1h', stance({ dz: 0.0 }), hd(0.02));

  // ----- special2 Thousand Young (9): breathe in, heave: a kid on 3 (and 5 for M) -----
  add('S2a', stance({ dz: -0.03 }), breathe(1.03, HIP), hd(-0.18), tend([0.15, 0, 0]));
  add('S2b', stance({ dz: -0.05 }), breathe(1.05, HIP), hd(-0.33), tend([0.3, 0, 0]), tn([-0.2, 0, 0]));
  add('S2c', stance({ dz: -0.06 }), breathe(1.06, HIP), hd(-0.4, 0.03), tend([0.35, 0, 0.05]), tn([-0.25, 0, 0]));
  add('S2s', stance({ dz: 0.1, squash: 0.93 }), hd(0.12, 0.22, 0, [0, 0, 0.05]), tend([-0.6, 0.3, 0]), tn([0.25, 0.2, 0]));
  add('S2e', stance({ dz: 0.08, squash: 0.96 }), hd(0.0, 0.18), tend([-0.35, 0.2, 0]), tn([0.15, 0.1, 0]));
  add('S2f', stance({ dz: 0.1, squash: 0.94 }), hd(0.1, 0.25, 0, [0, 0, 0.04]), tend([-0.7, 0.35, 0]), tn([0.25, 0.2, 0]));
  add('S2g', stance({ dz: 0.05 }), hd(0.02, 0.1), tend([-0.2, 0.1, 0]));
  add('S2h', stance({ dz: 0.02 }), hd(0.04), tend([0.05, 0, 0]));
  add('S2i', stance({ dz: 0.005 }), hd(0.01));

  // ----- special3 Root of the Wood (9): a half rear, the stamp on 3: roots appear at range -----
  add('S3a', stance({ dz: -0.03, drop: 0.01 }), hd(0.1));
  add('S3b', rear(0.2, { k: 0.7 }), hd(-0.1), tend([-0.1, 0, 0]));
  add('S3c', rear(0.3, { k: 0.95 }), hd(-0.18), tend([-0.2, 0, 0.05]), tn([-0.2, 0.1, 0]));
  add('S3s', stance({ dz: 0.04, drop: 0.03, squash: 0.85 }), hd(0.25), tend([-1.0, 0, 0]), tn([0.3, 0, 0]));
  add('S3e', stance({ dz: 0.04, drop: 0.03, squash: 0.87 }), hd(0.3, 0.03), tend([-1.05, 0, 0.03]), tn([0.32, 0, 0]));
  add('S3f', stance({ dz: 0.03, drop: 0.02, squash: 0.89 }), hd(0.25, -0.03, 0.05), tend([-1.0, 0, -0.04]), tn([0.3, 0.05, 0]));
  add('S3g', stance({ dz: 0.02, squash: 0.95 }), hd(0.2));
  add('S3h', stance({ dz: 0.01 }), hd(0.07));
  add('S3i', stance({}), hd(0.02));

  // ----- madness "Iä! Iä!" (10): rear and chant, then slam the mouths forward -----
  const SLAM = (v) => merge(stance({ dz: 0.12, squash: 0.92 }), hd(-0.25 - v * 0.05, 0.3 + v * 0.05, v * 0.06, [0, 0, 0.04]), tend([-1.3 - v * 0.1, 0.5 + v * 0.1, v * 0.15]), tn(LASH, LASHM));
  add('Ma', stance({ dz: -0.04, drop: 0.02 }), hd(0.12));
  add('Mb', rear(0.2, { k: 0.6 }), hd(-0.2), tend([-0.1, 0, 0]));
  add('Mc', rear(0.36, { k: 1 }), hd(-0.35), tend([-0.3, 0, 0.1]), tn([-0.4, 0.2, 0]));
  add('Md', rear(0.46, { k: 1.1 }), hd(-0.45, 0.02), horn([-0.1, 0, 0]), tend([-0.4, 0, 0.2]), tn([-0.55, 0.3, 0]));
  add('Me', rear(0.5, { k: 1.15, squash: 1.03 }), hd(-0.5, 0.06, -0.05), horn([-0.12, 0, 0]), tend([-0.5, 0.05, 0.25]), tn([-0.6, 0.35, 0.05]));
  P.Ms = SLAM(0); P.Mt = SLAM(1);
  add('Mf', stance({ dz: 0.07 }), hd(-0.1, 0.15), tend([-0.4, 0.2, 0]), tn([0.4, 0.4, 0], [0.02, 0, 0.1]));
  add('Mg', stance({ dz: 0.03 }), hd(0.02, 0.05), tend([-0.05, 0, 0]), tn([0.1, 0.1, 0]));
  add('Mh', stance({ dz: 0.005 }), hd(0.02));

  // ----- horror (10): rear huge, then the gaze: everything reaches -----
  const GAZE = (v) => merge(stance({ dz: 0.16, squash: 0.9 }), hd(-0.3 - v * 0.04, 0.35 + v * 0.04, v * 0.05, [0, 0, 0.09]), horn([-0.08, 0, 0]), tend([-1.4 - v * 0.08, 0.6 + v * 0.06, v * 0.12]), tn(LASH, [0.08, 0.06, 0.45]));
  add('Ra', stance({ dz: -0.05, drop: 0.03 }), hd(0.12));
  add('Rb', rear(0.25, { k: 0.8 }), hd(-0.2), tend([-0.2, 0, 0]), tn([-0.3, 0.1, 0]));
  add('Rc', rear(0.45, { k: 1.1 }), hd(-0.38), tend([-0.4, 0, 0.15]), tn([-0.5, 0.3, 0]), horn([-0.1, 0, 0]));
  add('Rd', rear(0.56, { k: 1.25, squash: 1.04 }), hd(-0.5), tend([-0.55, 0.05, 0.25]), tn([-0.65, 0.4, 0.05]), horn([-0.15, 0, 0]));
  add('Re', rear(0.56, { k: 1.25, squash: 1.05 }), hd(-0.56, 0.05, -0.04), tend([-0.6, 0.1, 0.3]), tn([-0.7, 0.45, 0.08]), horn([-0.16, 0, 0]));
  P.Rs = GAZE(0); P.Rt = GAZE(1); P.Ru = GAZE(-0.6);
  add('Rf', stance({ dz: 0.06 }), hd(-0.08, 0.12), tend([-0.3, 0.15, 0]), tn([0.3, 0.3, 0], [0.02, 0, 0.08]));
  add('Rg', stance({ dz: 0.015 }), hd(0.02, 0.02), tend([0.02, 0, 0]));

  // ----- knockdown (8): struck, tip back, slam, lie slumped -----
  const LIE = (v) => ({ body: { move: [0, -0.12 - v * 0.01, -0.04], turn: [0.02, 0, -0.22 - v * 0.02], squash: 0.97 - v * 0.02 },
    legFR: { turn: [0.2, 0, -1.25], bend: [[0, 0, -0.2], [0, 0, 0.3], [0, 0, 0]] }, legFL: { turn: [0.1, 0, 1.15], bend: [[0, 0, 0.2], [0, 0, -0.3], [0, 0, 0]] },
    legBR: { turn: [-0.3, 0, -1.2], bend: [[0, 0, -0.2], [0, 0, 0.3], [0, 0, 0]] }, legBL: { turn: [-0.2, 0, 1.1], bend: [[0, 0, 0.2], [0, 0, -0.3], [0, 0, 0]] },
    head: { turn: [0.1 + v * 0.03, 0.25, 0.3], move: [0, -0.04, 0] }, tendrils: { bend: [-1.65, 0, 0.12 + v * 0.05] }, tentacleR: { bend: [0.6, 0.1, 0.5 + v * 0.05] }, horns: { bend: [0.04, 0, 0] } });
  add('K0', rear(0.14, { dz: -0.06, k: 0.5 }), hd(-0.45, 0.12, 0.08), tend([-0.55, 0, 0.2]), tn([-0.4, -0.2, 0.1]));
  add('K1', { body: { move: [0, 0.0, -0.08], turn: [-0.3, 0, -0.12] } }, tuck(0.55, { front: -0.4, hind: 0.2 }), hd(-0.55, 0.15, 0.12), tend([-0.6, 0.1, 0.25]), tn([-0.5, -0.2, 0.2]));
  add('K2', { body: { move: [0, 0.05, -0.1], turn: [-0.45, 0, -0.16] } }, tuck(0.8, { front: -0.3, hind: 0.2 }), hd(-0.5, 0.15, 0.15), tend([-0.5, 0.15, 0.3]), tn([-0.5, -0.1, 0.25]));
  add('K3', { body: { move: [0, 0.02, -0.08], turn: [-0.3, 0, -0.2] } }, tuck(0.35, { front: -0.2, hind: 0.1 }), hd(-0.35, 0.2, 0.2), tend([-0.5, 0.2, 0.3]), tn([-0.3, 0, 0.3]));
  add('K4', { body: { move: [0, -0.05, -0.06], turn: [-0.16, 0, -0.22] } }, { legFR: { turn: [0.1, 0, -0.7] }, legFL: { turn: [0.05, 0, 0.65] }, legBR: { turn: [-0.15, 0, -0.7] }, legBL: { turn: [-0.1, 0, 0.6] } }, hd(-0.15, 0.22, 0.22), tend([-0.55, 0.25, 0.3]), tn([0, 0.05, 0.35]));
  add('K5', { body: { move: [0, -0.1, -0.05], turn: [-0.08, 0, -0.22] } }, { legFR: { turn: [0.15, 0, -1.0] }, legFL: { turn: [0.08, 0, 0.95] }, legBR: { turn: [-0.2, 0, -1.0] }, legBL: { turn: [-0.15, 0, 0.9] } }, hd(0.05, 0.22, 0.25), tend([-0.6, 0.25, 0.3]), tn([0.2, 0.05, 0.4]));
  P.K6 = merge(LIE(0), { body: { move: [0, -0.14, -0.05], turn: [-0.04, 0, -0.2], squash: 0.88 } }, hd(0.05, 0.2, 0.25, [0, -0.02, 0]), tend([-1.6, 0, 0.2]), tn([-0.1, 0.1, 0.4]));
  P.K7 = merge(LIE(0), { body: { move: [0, -0.1, -0.045], turn: [0.0, 0, -0.21], squash: 1.0 } }, hd(0.12, 0.22, 0.28, [0, -0.03, 0]), tend([-1.65, 0, 0.2]));
  P.K8 = LIE(0); P.K9 = LIE(1);

  // ----- intro (14 @ 8 fps): a mossy heap heaves up, rears, bleats, slams, shakes, settles -----
  const HEAP = (v) => merge(stance({ drop: 0.13, squash: 0.93 - v * 0.01 }), hd(0.3 - v * 0.03, -0.05 * v), tn([0.45, -0.3, 0.1]), tend([-1.3, 0, 0.05]), horn([0.04, 0, 0]));
  P.I0 = HEAP(0); P.I1 = HEAP(0.5); P.I2 = HEAP(1);
  add('I3', stance({ drop: 0.07, squash: 0.97 }), hd(0.25, 0.05), tn([0.25, -0.1, 0]), tend([-0.8, 0, 0]));
  add('I4', stance({ drop: 0.02 }), hd(0.1, -0.08), tend([0.0, 0, 0]));
  add('I5', breathe(1.02, HIP), hd(-0.12, 0.1), tend([-0.15, 0, 0.05]));
  add('I6', rear(0.32, { k: 0.95 }), hd(-0.28), tend([-0.3, 0, 0.1]), tn([-0.35, 0.2, 0]));
  add('I7', rear(0.5, { k: 1.2, squash: 1.03 }), hd(-0.5, 0.05), tend([-0.55, 0.1, 0.25]), tn([-0.6, 0.4, 0.05]), horn([-0.1, 0, 0]));
  add('I8', rear(0.52, { k: 1.2, squash: 1.04 }), hd(-0.55, 0.0, -0.05), tend([-0.6, 0.0, 0.3]), tn([-0.65, 0.45, 0.1]), horn([-0.12, 0, 0]));
  add('I9', stance({ dz: 0.04, drop: 0.02, squash: 0.87 }), hd(0.32), tend([-0.25, 0, 0]), tn([0.3, 0, 0]));
  add('I10', stance({ dz: 0.02, squash: 0.97 }), hd(0.12, -0.3, 0.1), tend([0.1, -0.5, 0.2]), tn([0.15, -0.2, 0]));
  add('I11', stance({ dz: 0.01 }), hd(0.1, 0.28, -0.1), tend([0.0, 0.5, -0.2]), tn([0.05, 0.2, 0]));
  add('I12', stance({}), hd(0.05, -0.05, 0.02), tend([0.05, -0.1, 0.03]));
  add('I13', stance({}), hd(0.015), tend([0.02, 0, 0]));


  return {
    poses: P,
    clips: {
      // G1 core
      idle: { loop: true, fps: 8, keys: [[0, 'rest'], [3, 'in'], [5, 'full'], [8, 'out'], [10, 'rest']] },
      walk: walk.clip,
      crouch: shot(['cr0', 'cr1', 'cr2', crouchP]),
      jump: shot(['j0', 'j1', 'j2', 'j3', 'j4', 'j5', 'j6', 'j7']),
      dash: shot(['d0', 'd1', 'd2', 'd4', 'd5']),
      block: shot(['b0', 'b1', 'b2']),
      hit: shot(['x0', 'x1', 'x2', 'x3']),
      victory: { loop: true, keys: [[0, 'v0'], [2, 'v1'], [3, 'v1'], [4, 'v2', 'out'], [6, 'v3'], [8, 'v0']] },
      // G2 normals
      '5L': shot(['L5a', 'L5b', 'L5s', 'L5c', 'L5d']),
      '5M': shot(['M5a', 'M5b', 'M5c', 'M5s', 'M5d', 'M5e', 'M5f']),
      '5H': shot(['H5a', 'H5b', 'H5d', 'H5s', 'H5f', 'H5g', 'H5h']),
      '5E': shot(['E5a', 'E5b', 'E5c', 'E5d', 'E5s', 'E5h', 'E5e', 'E5f']),
      '2L': shot(['L2a', 'L2b', 'L2s', 'L2c', 'L2d']),
      '2H': shot(['H2a', 'H2b', 'H2c', 'H2s', 'H2f', 'H2g', crouchP]),
      jL: shot(['jLa', 'jLb', 'jLs', 'jLc', 'jLd']),
      jH: shot(['jHa', 'jHb', 'jHc', 'jHs', 'jHf', 'jHg']),
      throw: shot(['T0', 'T1', 'T2', 'T3', 'T4', 'T5', 'T7']),
      // G3 specials + madness
      special1: shot(['S1a', 'S1b', 'S1c', 'S1d', 'S1s', 'S1e', 'S1f', 'S1g']),
      special2: shot(['S2a', 'S2b', 'S2c', 'S2s', 'S2e', 'S2f', 'S2g', 'S2h']),
      special3: shot(['S3a', 'S3b', 'S3c', 'S3s', 'S3e', 'S3f', 'S3g', 'S3h']),
      madness: shot(['Ma', 'Mb', 'Mc', 'Md', 'Me', 'Ms', 'Mt', 'Mf', 'Mg']),
      // G4 wide
      knockdown: shot(['K0', 'K1', 'K2', 'K3', 'K4', 'K5', 'K6', 'K7', 'K8', 'K9']),
      horror: shot(['Ra', 'Rb', 'Rc', 'Rd', 'Re', 'Rs', 'Rt', 'Rf', 'Rg']),
      intro: { loop: false, keys: ['I0', 'I2', 'I3', 'I5', 'I6', 'I7', 'I9', 'I10', 'I11', 'I13'].map((n, i) => [i, n]) },
    },
  };
}
