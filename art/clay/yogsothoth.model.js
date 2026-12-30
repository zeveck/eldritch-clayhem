// "Yog-Sothoth, the Gate and the Key, in clay: a hovering cluster of light opal spheres of many sizes (pink, teal
//  and gold sheen) round a dark violet core sphere, a few with a single gold slit eye, ropy violet tendrils, a
//  beaded chain of spheres, and violet smoke wisps trailing down to the floor; never touches the ground. 2.2 m."
// Eldritch Clayhem fighter. Strikers: L small orb (short tendril, near side -X), M medium orb clump, H large orb
// (on top), E chain of spheres (long tendril). The anchor is the floor point under it (bottom of the wisp).
import { cluster, clusterPoses, norm, add } from './lib/cluster.js';

export const meta = { name: 'yogsothoth', reference: '../../design/mockups/yogsothoth.png', light: 'studio', backdrop: 0xeedcc0, floats: true };

export function build({ sd, op, piece, bead, root, onSurface }) {
  const K = cluster({ sd, op, piece, bead, onSurface });
  const PINK = 0xf8cadb, TEAL = 0xbdeee6, GOLD = 0xf8e4ac, LILAC = 0xddc6f2, CORE = 0x3c2650, CORE2 = 0x5a3a6c;
  const ROPE = 0x7c4c7e, SMOKE = 0xb9a6e2, SMOKE2 = 0xcfc0ee, EYE = 0xf0d98c;
  const MATS = {
    m: { detail: 1.4, prints: 0.8, shine: 0.45, scale: 6, wax: 0.7, tint: 0.9 },
    core: { detail: 1.6, prints: 0.9, shine: 0.35, scale: 5, wax: 0.4, tint: 1 },
    rope: { detail: 1.6, prints: 0.8, shine: 0.3, scale: 6, wax: 0.5, tint: 0.7 },
    smoke: { detail: 1.2, prints: 0.5, shine: 0.2, scale: 4, wax: 1, tint: 0.6 },
    glow: { detail: 0.6, prints: 0.3, shine: 0.6, scale: 6, wax: 0.8, tint: 0.4, glow: 0xffe6b0, glowStrength: 0.9 },
    glowT: { detail: 0.6, prints: 0.3, shine: 0.6, scale: 6, wax: 0.8, tint: 0.4, glow: 0xbff0e6, glowStrength: 0.9 },
  };
  const C = [0, 0.6, 0];
  const SHEEN = { [PINK]: [TEAL, GOLD], [TEAL]: [PINK, GOLD], [GOLD]: [TEAL, PINK], [LILAC]: [GOLD, TEAL] };
  // an opal ball with two sheen patches in the other clays
  const ball = (b, c, r, col, opts = {}) => {
    const [s1, s2] = SHEEN[col];
    const a = c[0] * 7 + c[2] * 5;
    const sheens = r > 0.075 ? [[[Math.sin(a) - 0.6, 0.7, Math.cos(a) + 0.4], r > 0.1 ? s1 : s2]] : [];
    return K.opal(b, c, r, col, sheens, { patch: 0.85, ...opts });
  };

  // ---------- body: pivot at the floor point under it; the dark core and the fixed spheres ----------
  const body = root.part('body', { turn: [0, -0.6, 0] });   // game staging: turned ~34 deg toward the sprite camera
  const bb = K.bag(body);
  const core = sd.ellipsoid(...C, 0.175, 0.17, 0.17);
  bb.add(core, CORE, { detail: 36, mat: 'core' });
  // swirls on the core, in a paler violet
  for (const [d, s] of [[[-0.6, 0.3, 0.75], 1], [[-0.9, -0.2, 0.3], 0.8], [[0.2, -0.4, 0.9], 0.7]]) {
    bb.add(op.skin(core, sd.sphere(...onSurface(core, C, norm(d), 0), 0.08 * s), 0.02), CORE2, { detail: 42, mat: 'core' });
  }
  const fixed = [
    [[0.02, 0.4, 0.1], 0.115, GOLD], [[0.16, 0.44, -0.02], 0.08, TEAL], [[-0.14, 0.44, -0.08], 0.075, PINK],
    [[0.12, 0.76, -0.12], 0.12, PINK], [[0.22, 0.62, 0.02], 0.09, GOLD], [[0.02, 0.6, -0.2], 0.1, TEAL],
    [[-0.17, 0.74, -0.1], 0.085, LILAC], [[0.18, 0.5, 0.14], 0.07, LILAC], [[-0.07, 0.48, 0.2], 0.06, PINK],
  ];
  for (const [c, r, col] of fixed) ball(bb, c, r, col);
  // an eye on the far-side upper sphere (seen in the three-quarter views)
  // ropy tendrils curling off the sides (decoration)
  for (const [s, dir, len, cr, ax] of [
    [[0.18, 0.74, 0.04], [1, 0.5, 0.1], 0.14, 0.045, [0, 0, 1]],
    [[0.2, 0.46, 0.0], [1, -0.4, 0.2], 0.12, 0.04, [0, 0, -1]],
    [[-0.12, 0.84, -0.06], [-0.6, 1, -0.2], 0.12, 0.04, [0, 0, -1]],
  ]) bb.add(K.rope(K.curl(s, dir, len, cr, ax), 0.03, 0.018), ROPE, { detail: 44, mat: 'rope' });
  bb.flush(MATS, 10);
  body.attach('Core', C);

  // ---------- orbitA: a ring of mid spheres round the core that turns a little ----------
  const orbitA = body.part('orbitA', { at: C });
  const ba = K.bag(orbitA);
  const ringA = [
    [-0.15, 0.62, 0.17, 0.075, TEAL], [0.1, 0.66, 0.19, 0.065, GOLD], [-0.2, 0.56, 0.02, 0.07, GOLD],
    [0.05, 0.76, 0.14, 0.06, TEAL], [-0.06, 0.42, -0.14, 0.065, LILAC], [0.24, 0.72, -0.12, 0.06, TEAL],
  ];
  for (const [x, y, z, r, col] of ringA) ball(ba, [x, y, z], r, col);
  ba.flush(MATS, 40);

  // ---------- orbitB: small spheres and glowing beads further out, some loose ----------
  const orbitB = body.part('orbitB', { at: C });
  const bo = K.bag(orbitB);
  const ringB = [
    [-0.12, 0.68, 0.22, 0.035, GOLD], [0.0, 0.52, 0.24, 0.032, PINK], [0.2, 0.57, 0.18, 0.03, TEAL],
    [0.29, 0.55, -0.12, 0.035, PINK], [0.12, 0.88, 0.06, 0.034, GOLD],
  ];
  for (const [x, y, z, r, col] of ringB) ball(bo, [x, y, z], r, col);
  // glowing beads: some loose, floating clear of the cluster
  for (const [c, r, m] of [[[-0.3, 0.8, 0.12], 0.026, 'glow'], [[0.36, 0.78, 0.0], 0.024, 'glowT'], [[-0.28, 0.3, 0.18], 0.022, 'glowT'],
    [[0.3, 0.32, 0.05], 0.022, 'glow'], [[-0.06, 0.95, 0.16], 0.02, 'glowT'], [[0.14, 0.62, 0.23], 0.016, 'glowT']]) {
    bo.add(sd.sphere(...c, r), m === 'glow' ? 0xf3dfa8 : 0xc8efe6, { detail: Math.round(2.6 / r), mat: m, lumps: 0.2, dents: 0 });
  }
  bo.flush(MATS, 60);

  // ---------- head: the big eyed sphere at the top front ----------
  const HC = [-0.07, 0.8, 0.06];
  const head = body.part('head', { at: [-0.04, 0.7, 0.03] });
  const bh = K.bag(head);
  const hb = ball(bh, HC, 0.135, LILAC);
  K.eye(bh, head, hb, HC, [-0.45, 0.12, 0.88], 0.058, { colour: EYE, lidColour: LILAC });
  // a second, smaller eyed sphere tucked on the near side below it
  const SC = [-0.2, 0.66, 0.1];
  const sb = ball(bh, SC, 0.07, PINK);
  K.eye(bh, head, sb, SC, [-0.8, 0.0, 0.6], 0.03, { colour: EYE, lidColour: PINK });
  bh.flush(MATS, 80);
  head.attach('Head', [-0.07, 0.94, 0.06]);

  // ---------- wisp: violet smoke trailing to the floor (a bending part hanging from the cluster) ----------
  const wisp = body.part('wisp', { at: [0, 0.4, 0.02] }).bend({ bones: 3 });
  const bw = K.bag(wisp);
  // smoke: fat ribbons twisted tightly round each other into one tapering column, curling out near the floor
  const strand = (phase, rTop, r0, r1, yEnd, flick, turns = 4.4) => {
    const pts = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12, y = 0.42 - (0.42 - yEnd) * t;
      const a = phase + t * turns, rad = rTop * (1 - 0.4 * t) + 0.012 * Math.sin(t * 9 + phase);
      pts.push([Math.sin(a) * rad + flick * t * t + 0.03 * Math.sin(t * 4), y, 0.02 + Math.cos(a) * rad * 0.8]);
    }
    return sd.coil(pts, r0, r1);
  };
  bw.add(op.blend(0.03, sd.ellipsoid(0, 0.4, 0.02, 0.12, 0.06, 0.1),
    strand(0, 0.04, 0.07, 0.012, 0.02, 0.06), strand(Math.PI, 0.04, 0.065, 0.014, 0.08, 0.04)), SMOKE, { detail: 50, mat: 'smoke' });
  // a thin side wisp peeling off the column and curling up, like smoke catching a draught
  bw.add(op.union(sd.coil(K.curl([-0.03, 0.3, 0.03], [-1, -0.5, 0.2], 0.08, 0.035, [0, 0, -1], 8), 0.026, 0.01),
    sd.coil(K.curl([0.04, 0.2, 0.0], [1, -0.3, -0.2], 0.07, 0.03, [0, 0, 1], 8), 0.024, 0.01)), SMOKE2, { detail: 70, mat: 'smoke' });
  bw.flush(MATS, 100);

  // ---------- strikers ----------
  // L: a small orb on a short tendril, low at the near-side front
  const orbL = body.part('orbL', { at: [-0.12, 0.46, 0.12] }).bend({ bones: 3 });
  const bl = K.bag(orbL);
  bl.add(K.rope([[-0.12, 0.46, 0.12], [-0.18, 0.43, 0.19], [-0.22, 0.4, 0.25], [-0.25, 0.38, 0.29]], 0.034, 0.026), ROPE, { detail: 60, mat: 'rope' });
  ball(bl, [-0.27, 0.37, 0.32], 0.06, TEAL);
  bl.flush(MATS, 120);
  orbL.attach('Strike_L', [-0.28, 0.37, 0.38]);

  // M: a medium orb clump on a tendril at the near side, mid height, reaching forward
  const orbM = body.part('orbM', { at: [-0.16, 0.6, 0.06] }).bend({ bones: 3 });
  const bm = K.bag(orbM);
  bm.add(K.rope([[-0.16, 0.6, 0.06], [-0.23, 0.6, 0.1], [-0.28, 0.58, 0.16], [-0.31, 0.57, 0.21]], 0.04, 0.03), ROPE, { detail: 52, mat: 'rope' });
  const MC = [-0.34, 0.57, 0.27];
  const mb = ball(bm, MC, 0.085, GOLD);
  ball(bm, [-0.39, 0.66, 0.2], 0.048, PINK);
  ball(bm, [-0.38, 0.48, 0.21], 0.044, LILAC);
  ball(bm, [-0.27, 0.49, 0.33], 0.038, TEAL);
  K.eye(bm, orbM, mb, MC, [-0.7, 0.1, 0.7], 0.033, { colour: EYE, lidColour: GOLD, isEye: false });
  bm.flush(MATS, 140);
  orbM.attach('Strike_M', [-0.35, 0.57, 0.36]);

  // H: the large orb, raised on a thick stalk over the top of the cluster (an overhead smash)
  const orbH = body.part('orbH', { at: [0.04, 0.82, -0.08] }).bend({ bones: 3 });
  const bhh = K.bag(orbH);
  bhh.add(K.rope([[0.04, 0.8, -0.08], [0.045, 0.86, -0.1], [0.04, 0.91, -0.11]], 0.05, 0.042), ROPE, { detail: 46, mat: 'rope' });
  const HHC = [0.03, 0.98, -0.1];
  const hh = ball(bhh, HHC, 0.115, TEAL);
  ball(bhh, [-0.07, 1.06, -0.05], 0.042, GOLD);
  K.eye(bhh, orbH, hh, HHC, [-0.5, 0.2, 0.84], 0.045, { colour: EYE, lidColour: TEAL, isEye: false });
  bhh.flush(MATS, 160);
  orbH.attach('Strike_H', [0.03, 1.03, 0.0]);

  // E: a long chain of spheres on a tendril, trailing back and down behind the cluster
  const chainE = body.part('chainE', { at: [-0.06, 0.52, -0.14] }).bend({ bones: 3 });
  const be = K.bag(chainE);
  const chainPath = [[-0.06, 0.52, -0.14], [-0.1, 0.48, -0.26], [-0.13, 0.42, -0.38], [-0.14, 0.34, -0.48], [-0.13, 0.26, -0.55], [-0.1, 0.19, -0.6]];
  be.add(K.rope(chainPath, 0.026, 0.018), ROPE, { detail: 64, mat: 'rope' });
  const beads = [[1, 0.066, PINK], [2, 0.06, GOLD], [3, 0.054, TEAL], [4, 0.048, LILAC], [5, 0.052, GOLD]];
  for (const [i, r, col] of beads) ball(be, chainPath[i], r, col);
  be.flush(MATS, 180);
  chainE.attach('Strike_E', add(chainPath[5], norm([0.1, -0.5, -0.8]), 0.04));


  // ---------- poses ----------
  // Clip contract: design/clips/yogsothoth.md. body carries the staging turn [0, -0.6, 0], so the strikers are aimed
  // in SCREEN terms (side sprite, facing right): aim(k, deg, cam) points striker k's stalk at `deg` on screen
  // (0 = forward along the screen, 90 = up, -90 = down) with `cam` of depth toward the camera (keeps it in front of
  // the cluster), and slides the part out along that line by `ext`. A body `lean` (turn x, world space, about the
  // anchor) tips the cluster forward on screen; aim() takes it so the stalk keeps its screen angle.
  const D = Math.PI / 180, SA = 0.6;
  const FW = [Math.sin(SA), 0, Math.cos(SA)], UPV = [0, 1, 0], CAM = [-Math.cos(SA), 0, Math.sin(SA)];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const axisMat = (k, a) => {
    const [x, y, z] = norm(k), c = Math.cos(a), s = Math.sin(a), t = 1 - c;
    return [[c + x * x * t, x * y * t - z * s, x * z * t + y * s], [y * x * t + z * s, c + y * y * t, y * z * t - x * s], [z * x * t - y * s, z * y * t + x * s, c + z * z * t]];
  };
  const mmul = (A, B) => A.map((r) => [0, 1, 2].map((j) => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j]));
  const euler = (m) => {   // three.js XYZ order
    const y = Math.asin(Math.max(-1, Math.min(1, m[0][2])));
    return Math.abs(m[0][2]) < 0.9999 ? [Math.atan2(-m[1][2], m[2][2]), y, Math.atan2(-m[0][1], m[0][0])] : [Math.atan2(m[2][1], m[1][1]), y, 0];
  };
  const screenDir = (deg, cam) => norm(add(add(FW.map((v) => v * Math.cos(deg * D)), UPV, Math.sin(deg * D)), CAM, cam));
  const REST = { L: norm([-0.16, -0.09, 0.26]), M: norm([-0.19, -0.03, 0.3]), H: norm([-0.01, 0.21, 0.08]), E: norm([-0.036, -0.351, -0.494]) };
  const PART = { L: 'orbL', M: 'orbM', H: 'orbH', E: 'chainE' };
  const aim = (k, deg, cam = 0.3, { ext = 0, lean = 0, tw = 0, bend } = {}) => {
    const t = screenDir(deg + lean / D, cam), r = REST[k];
    const ax = crs(r, t), ang = Math.acos(Math.max(-1, Math.min(1, dot(r, t))));
    let R = Math.hypot(...ax) < 1e-6 ? [[1, 0, 0], [0, 1, 0], [0, 0, 1]] : axisMat(ax, ang);
    if (tw) R = mmul(axisMat(t, tw), R);
    const o = { turn: euler(R).map((v) => +v.toFixed(4)) };
    if (ext) o.move = t.map((v) => +(v * ext).toFixed(4));
    if (bend) o.bend = bend;
    return o;
  };
  // A pose: lean (cluster tip, + forward), y / z (world move), sq (body squash), A / B (ring spins), and per-part extras.
  // Strikers: L/M/H/E as [deg, cam, opts] (aimed) or a plain part pose object. The smoke column is lifted back
  // up when the cluster sinks, so its tail never goes below the floor.
  const mk = ({ lean = 0, y = 0, z = 0, sq = 1, A = 0, B = null, tA = 0, tB = 0, head, wisp, L, M, H, E } = {}) => {
    const p = { body: { turn: [lean, 0, 0], move: [0, y, z] } };
    if (sq !== 1) p.body.squash = sq;
    p.orbitA = { turn: [tA, A, tA * 0.4] };
    p.orbitB = { turn: [tB || -tA * 0.8, B == null ? -A * 1.15 : B, 0] };
    if (head) p.head = head;
    const drop = 0.4 * (1 - sq) - y;
    p.wisp = { ...(wisp || {}) };
    if (drop > 0) p.wisp.move = [0, +drop.toFixed(4), 0];
    for (const [k, v] of Object.entries({ L, M, H, E })) {
      if (!v) continue;
      p[PART[k]] = Array.isArray(v) ? aim(k, v[0], v[1], { lean, ...(v[2] || {}) }) : v;
    }
    return p;
  };
  // huddle (crouch hold): pulled in low; strikers tucked
  const HUD = { y: -0.1, sq: 0.9, tA: 0.15, tB: 0.2, head: { turn: [0.2, 0, 0], move: [0, -0.03, 0.02] }, wisp: { bend: [0.15, 0, 0.1] },
    L: [-60, 1.6], M: [10, 1.8], H: { turn: [0.6, 0, 0] }, E: { bend: [0.25, 0, 0] } };
  const hud = (o = {}) => mk({ ...HUD, ...o });
  // air ball (jump peak)
  const AIR = { y: 0.06, sq: 0.96, tA: 0.2, tB: 0.25, A: 0.3, head: { turn: [0.1, 0, 0] }, wisp: { bend: [-0.3, 0, 0.2] },
    L: [-70, 1.4], M: [0, 1.6], H: { turn: [0.4, 0, 0] }, E: [235, 0.2, { bend: [0.3, 0, 0] }] };
  const air = (o = {}) => mk({ ...AIR, ...o });

  const poses = {
    ...clusterPoses(),
    // walk: a drift, two bobs per cycle
    W0: mk({ lean: 0.06, y: -0.008, A: 0.05, wisp: { bend: [0.08, 0, 0.04] }, E: { bend: [0.08, 0, 0] } }),
    W1: mk({ lean: 0.09, y: 0.022, A: 0.16, head: { turn: [-0.03, 0.04, 0] }, wisp: { bend: [-0.12, 0, -0.04] }, L: { bend: [-0.1, 0, 0.04] }, M: { bend: [-0.06, 0, 0] }, E: { bend: [-0.06, 0.04, 0] } }),
    W2: mk({ lean: 0.06, y: -0.01, A: 0.08, wisp: { bend: [0.1, 0, -0.04] }, L: { bend: [0.06, 0, 0] }, E: { bend: [0.1, 0, 0] } }),
    W3: mk({ lean: 0.09, y: 0.02, A: -0.04, head: { turn: [-0.03, -0.03, 0] }, wisp: { bend: [-0.1, 0, 0.05] }, M: { bend: [-0.08, 0, 0.04] }, E: { bend: [-0.05, -0.04, 0] } }),
    // crouch
    C0: mk({ lean: 0.02, y: -0.025, sq: 0.97, tA: 0.05, head: { turn: [0.06, 0, 0] }, L: [-45, 1.7], E: { bend: [0.08, 0, 0] } }),
    C1: mk({ ...HUD, y: -0.07, sq: 0.93, tA: 0.1 }),
    C2: mk({ ...HUD, y: -0.12, sq: 0.86, tA: 0.18, tB: 0.24 }),
    HUD: hud(),
    // jump (in place)
    J0: hud({ y: -0.08, sq: 0.88 }),
    J1: mk({ y: 0.07, sq: 1.08, lean: -0.03, wisp: { bend: [0.15, 0, -0.1] }, L: [-80, 1.4], M: [-60, 1.6], H: { turn: [-0.2, 0, 0] }, E: [222, 0.1, { bend: [-0.15, 0, 0] }] }),
    J2: mk({ y: 0.07, sq: 1.04, A: 0.15, wisp: { bend: [0.05, 0, -0.05] }, L: [-75, 1.4], M: [-40, 1.6], H: { turn: [0.1, 0, 0] }, E: [225, 0.1] }),
    J3: air(),
    J4: mk({ y: 0.06, sq: 1.02, A: 0.35, tA: 0.1, wisp: { bend: [-0.2, 0, 0.12] }, L: [-20, 1.5], M: [30, 1.6], H: { turn: [-0.15, 0, 0] }, E: [200, 0, { bend: [-0.2, 0, 0] }] }),
    J5: mk({ y: 0.04, sq: 1.04, A: 0.38, wisp: { bend: [-0.25, 0, 0.1] }, L: [-5, 1.5], M: [45, 1.6], H: { turn: [-0.25, 0, 0] }, E: [190, 0, { bend: [-0.25, 0, 0] }] }),
    J6: hud({ y: -0.09, sq: 0.86, A: 0.2 }),
    J7: mk({ y: -0.015, sq: 0.98, A: 0.05, L: [-40, 1.7] }),
    // dash: lean-in glide
    D0: mk({ lean: -0.08, z: -0.03, sq: 0.95, y: -0.02, A: -0.1, L: [-60, 1.6], E: { bend: [0.1, 0, 0] } }),
    D1: mk({ lean: 0.3, z: 0.05, y: 0.02, A: 0.3, head: { turn: [-0.1, 0.1, 0] }, wisp: { bend: [-0.3, 0, 0] }, L: [-110, 1.2], M: [-100, 1.4], H: { turn: [-0.4, 0, 0] }, E: [190, -0.1] }),
    D2: mk({ lean: 0.33, z: 0.06, y: 0.025, A: 0.45, head: { turn: [-0.12, 0.1, 0] }, wisp: { bend: [-0.35, 0, 0.05] }, L: [-120, 1.2], M: [-110, 1.4], H: { turn: [-0.45, 0, 0] }, E: [182, -0.1] }),
    D3: mk({ lean: 0.3, z: 0.05, y: 0.02, A: 0.55, head: { turn: [-0.1, 0.08, 0] }, wisp: { bend: [-0.3, 0, -0.05] }, L: [-115, 1.2], M: [-105, 1.4], H: { turn: [-0.4, 0, 0] }, E: [186, -0.1] }),
    D4: mk({ lean: -0.12, y: -0.03, sq: 0.94, A: 0.5, head: { turn: [0.1, 0, 0] }, wisp: { bend: [0.2, 0, 0] }, L: [-20, 1.5], M: [10, 1.6], H: { turn: [0.3, 0, 0] }, E: [222, 0.2] }),
    D5: mk({ lean: 0.02, A: 0.15, L: [-40, 1.7] }),
    // block: lean back, the M clump and L orb up in front of the core, the top orb tucked
    BK0: mk({ lean: -0.08, sq: 1.03, head: { turn: [-0.1, 0, 0] }, L: [-10, 1.6], M: [30, 1.7] }),
    BK1: mk({ lean: -0.14, y: -0.02, sq: 0.94, tA: 0.1, A: -0.15, head: { turn: [0.15, 0.1, 0] }, L: [70, 1.4], M: [80, 1.1, { ext: 0.03 }], H: { turn: [0.5, 0, 0] }, E: { bend: [0.2, 0, 0] } }),
    // hit: recoil
    HT0: mk({ lean: -0.28, z: -0.04, sq: 1.05, A: 0.2, head: { turn: [-0.25, -0.15, 0] }, wisp: { bend: [0.25, 0, 0] }, L: [-5, 1.0], M: [15, 1.0], H: { turn: [0.5, 0, 0] }, E: [220, 0.2] }),
    HT1: mk({ lean: -0.34, z: -0.05, sq: 0.9, y: -0.02, A: 0.35, head: { turn: [-0.3, -0.1, 0] }, wisp: { bend: [0.3, 0, 0] }, L: [5, 1.0], M: [25, 1.0], H: { turn: [0.65, 0, 0] }, E: [214, 0.2] }),
    HT2: mk({ lean: 0.08, z: 0.01, sq: 1.03, A: 0.3, head: { turn: [0.08, 0, 0] }, wisp: { bend: [-0.1, 0, 0] }, L: [-60, 1.5], M: [-20, 1.7], H: { turn: [-0.25, 0, 0] }, E: [210, -0.3] }),
    HT3: mk({ lean: -0.03, A: 0.12, L: [-40, 1.7], H: { turn: [0.08, 0, 0] } }),
    // victory: an imperious hover, strikers lifted wide, the eye turns to the camera
    V0: mk({ y: 0.05, sq: 1.04, lean: -0.05, A: 0, head: { turn: [-0.15, -0.35, 0] }, L: [-30, 1.2], M: [35, 1.1], H: [100, 0.2], E: [140, -0.3, { bend: [0.3, 0, 0] }], wisp: { bend: [0.1, 0, 0.05] } }),
    V1: mk({ y: 0.09, sq: 1.07, lean: -0.08, A: 0.4, head: { turn: [-0.25, -0.5, 0.05] }, L: [-15, 1.1], M: [55, 1.0], H: [108, 0.3], E: [128, -0.25, { bend: [0.45, 0, 0] }], wisp: { bend: [-0.1, 0, -0.06] } }),
    V2: mk({ y: 0.06, sq: 1.05, lean: -0.04, A: 0.15, head: { turn: [-0.2, 0.05, 0] }, L: [-25, 1.2], M: [40, 1.1], H: [95, 0.2], E: [145, -0.3, { bend: [0.25, 0, 0] }], wisp: { bend: [0.12, 0, 0.06] } }),
    V3: mk({ y: 0.1, sq: 1.07, lean: -0.08, A: -0.25, head: { turn: [-0.3, 0.2, -0.05] }, L: [-10, 1.1], M: [60, 1.0], H: [110, 0.3], E: [124, -0.25, { bend: [0.5, 0, 0] }], wisp: { bend: [-0.08, 0, 0.05] } }),

    // 5L: small orb jab
    L0: mk({ lean: -0.03, L: [-70, 1.6], head: { turn: [0.03, 0, 0] } }),
    L1: mk({ lean: -0.06, y: -0.01, sq: 0.97, L: [-110, 1.5], head: { turn: [0.05, 0, 0] } }),
    L2: mk({ lean: 0.12, z: 0.06, A: 0.12, L: [-6, 0.25, { ext: 0.16 }], head: { turn: [0.05, 0.12, 0] } }),
    L3: mk({ lean: 0.1, z: 0.05, A: 0.14, L: [-5, 0.3, { ext: 0.12 }], head: { turn: [0.04, 0.1, 0] } }),
    L4: mk({ lean: 0.03, z: 0.01, A: 0.06, L: [-30, 1.3, { ext: 0.03 }] }),
    // 5M: gold clump cocks back and up, hooks forward at chest height
    M0: mk({ lean: -0.03, M: [30, 1.6] }),
    M1: mk({ lean: -0.08, y: 0.02, M: [100, 1.1], head: { turn: [-0.05, 0, 0] }, L: [-50, 1.7] }),
    M2: mk({ lean: -0.1, y: 0.025, M: [130, 0.9], head: { turn: [-0.06, 0, 0] }, L: [-55, 1.7] }),
    M3: mk({ lean: 0.16, z: 0.08, A: 0.2, M: [-4, 0.25, { ext: 0.23 }], L: [-60, 1.5], head: { turn: [0.06, 0.15, 0] } }),
    M4: mk({ lean: 0.14, z: 0.07, A: 0.24, M: [-7, 0.3, { ext: 0.2 }], L: [-60, 1.5], head: { turn: [0.05, 0.12, 0] } }),
    M5: mk({ lean: 0.06, z: 0.03, A: 0.15, M: [-10, 0.9, { ext: 0.06 }] }),
    M6: mk({ lean: 0.01, A: 0.05, M: [-12, 1.8] }),
    // 5H: the top orb rears back, then smashes forward and down in front
    H0: mk({ lean: -0.04, H: [95, 0.2] }),
    H1: mk({ lean: -0.12, z: -0.02, y: 0.02, sq: 1.03, H: [125, 0.1], head: { turn: [-0.08, 0, 0] } }),
    H2: mk({ lean: -0.17, z: -0.03, y: 0.03, sq: 1.05, H: [140, 0.1, { ext: 0.04 }], head: { turn: [-0.12, 0, 0] } }),
    H3: mk({ lean: -0.04, H: [70, 0.35], head: { turn: [-0.04, 0.05, 0] } }),
    H4: mk({ lean: 0.3, z: 0.06, sq: 0.95, A: 0.25, H: [-25, 0.35, { ext: 0.32 }], head: { turn: [0.15, 0.15, 0] }, L: [-60, 1.6] }),
    H5: mk({ lean: 0.28, z: 0.06, sq: 0.96, A: 0.3, H: [-29, 0.35, { ext: 0.29 }], head: { turn: [0.14, 0.12, 0] }, L: [-60, 1.6] }),
    H6: mk({ lean: 0.15, z: 0.03, A: 0.2, H: [10, 0.3, { ext: 0.08 }], head: { turn: [0.06, 0.05, 0] } }),
    H7: mk({ lean: 0.05, A: 0.1, H: [50, 0.25] }),
    H8: mk({ lean: 0.01, A: 0.03, H: [70, 0.24] }),
    // 5E: the chain is drawn back, swung down under the cluster (in front, clear of the floor), and lashed forward
    E0: mk({ lean: -0.04, E: [208, -0.35] }),
    E1: mk({ lean: -0.1, z: -0.03, y: 0.02, E: [190, -0.1], head: { turn: [-0.06, 0, 0] } }),
    E2: mk({ lean: -0.06, y: 0.06, E: [240, 0.8], head: { turn: [-0.04, 0, 0] } }),
    E3: mk({ lean: 0.0, y: 0.08, E: [290, 0.8] }),
    E4: mk({ lean: 0.1, y: 0.05, E: [335, 0.45], head: { turn: [0.04, 0.08, 0] } }),
    E5: mk({ lean: 0.22, z: 0.1, y: 0.02, A: 0.3, E: [3, 0.2, { ext: 0.2 }], L: [-60, 1.6], head: { turn: [0.08, 0.15, 0] } }),
    E6: mk({ lean: 0.2, z: 0.09, y: 0.02, A: 0.34, E: [0, 0.22, { ext: 0.17 }], L: [-60, 1.6], head: { turn: [0.07, 0.12, 0] } }),
    E7: mk({ lean: 0.1, z: 0.05, y: 0.04, A: 0.25, E: [320, 0.6, { ext: 0.05 }] }),
    E8: mk({ lean: 0.03, y: 0.03, A: 0.12, E: [265, 0.9] }),
    E9: mk({ lean: 0.0, A: 0.04, E: [222, -0.3] }),
    // 2L: low jab from the huddle
    CL0: hud({ L: [-120, 1.5] }),
    CL1: hud({ lean: -0.03, L: [-150, 1.4] }),
    CL2: hud({ lean: 0.1, z: 0.06, L: [-26, 0.25, { ext: 0.16 }], head: { turn: [0.2, 0.12, 0], move: [0, -0.03, 0.02] } }),
    CL3: hud({ lean: 0.08, z: 0.05, L: [-26, 0.3, { ext: 0.12 }] }),
    CL4: hud({ L: [-50, 1.4] }),
    // 2H: the chain sweeps low along the floor
    CH1: hud({ lean: -0.05, E: [195, -0.2] }),
    CH2: hud({ lean: -0.07, y: -0.07, E: [175, 0] }),
    CH3: hud({ lean: 0.0, y: -0.04, E: [245, 1.5] }),
    CH4: hud({ lean: 0.12, z: 0.08, y: -0.06, A: 0.3, E: [-20, 0.3, { ext: 0.18 }], head: { turn: [0.25, 0.15, 0], move: [0, -0.03, 0.02] } }),
    CH5: hud({ lean: 0.12, z: 0.08, y: -0.06, A: 0.35, E: [-21, 0.05, { ext: 0.18 }], head: { turn: [0.25, 0.18, 0], move: [0, -0.03, 0.02] } }),
    CH6: hud({ lean: 0.05, z: 0.03, y: -0.04, A: 0.2, E: [292, 1.4] }),
    CH7: hud({ y: -0.08, A: 0.1, E: [222, 1.2] }),
    // jL: small orb jab down and forward in the air
    AL1: air({ lean: -0.04, L: [110, 1.0] }),
    AL2: air({ lean: 0.12, L: [-40, 0.25, { ext: 0.16 }], head: { turn: [0.15, 0.1, 0] } }),
    AL3: air({ lean: 0.1, L: [-38, 0.3, { ext: 0.12 }] }),
    // jH: the top orb smashes down and forward in the air
    AH1: air({ lean: -0.15, H: [130, 0.1] }),
    AH2: air({ lean: -0.2, H: [150, 0.1, { ext: 0.03 }], head: { turn: [-0.05, 0, 0] } }),
    AH3: air({ lean: 0.35, z: 0.04, H: [-38, 0.35, { ext: 0.33 }], head: { turn: [0.2, 0.12, 0] } }),
    AH4: air({ lean: 0.32, z: 0.04, H: [-42, 0.35, { ext: 0.3 }], head: { turn: [0.18, 0.1, 0] } }),
    AH5: air({ lean: 0.1, H: [30, 0.3] }),
    // throw: grab with the clump, hold the foe up at the eye while the rings turn, fling
    T0: mk({ lean: 0.05, M: [20, 0.9], L: [-10, 1.0] }),
    T1: mk({ lean: 0.14, z: 0.07, A: 0.15, M: [0, 0.3, { ext: 0.17 }], L: [-15, 0.35, { ext: 0.1 }], head: { turn: [0.05, 0.12, 0] } }),
    T2: mk({ lean: 0.02, z: 0.03, A: 0.3, M: [30, 0.5, { ext: 0.1 }], L: [0, 0.6, { ext: 0.05 }] }),
    T3: mk({ lean: -0.05, y: 0.03, A: 0.6, M: [50, 0.5, { ext: 0.1 }], L: [10, 0.7], head: { turn: [-0.1, 0.15, 0] } }),
    T4: mk({ lean: -0.06, y: 0.04, A: 1.0, M: [55, 0.5, { ext: 0.1 }], L: [15, 0.7], head: { turn: [-0.12, 0.2, 0] } }),
    T5: mk({ lean: -0.05, y: 0.04, A: 1.4, M: [52, 0.5, { ext: 0.1 }], L: [12, 0.7], head: { turn: [-0.1, 0.1, 0] } }),
    T6: mk({ lean: -0.13, y: 0.03, A: 1.6, M: [120, 0.6, { ext: 0.05 }], L: [60, 1.0], head: { turn: [-0.1, 0, 0] } }),
    T7: mk({ lean: 0.2, z: 0.06, A: 1.2, M: [-10, 0.3, { ext: 0.17 }], L: [-20, 0.6, { ext: 0.05 }], head: { turn: [0.1, 0.15, 0] } }),
    T8: mk({ lean: 0.06, A: 0.6, M: [-10, 1.2], L: [-40, 1.5] }),
    T9: mk({ lean: 0.01, A: 0.15, M: [-12, 1.7] }),
    // special1 All-in-One: the rings spin, three orbs gather (code), the L and M orbs thrust forward to fire
    S10: mk({ lean: -0.03, sq: 0.96, y: -0.02, A: 0.4, L: [-60, 1.7], M: [0, 1.8] }),
    S11: mk({ lean: -0.06, A: 0.9, sq: 1.0, L: [-20, 1.5], M: [30, 1.5], head: { turn: [-0.05, 0, 0] } }),
    S12: mk({ lean: -0.08, y: 0.03, sq: 1.03, A: 1.4, L: [60, 1.0], M: [80, 1.0], head: { turn: [-0.1, -0.1, 0] } }),
    S13: mk({ lean: -0.11, y: 0.04, sq: 1.05, A: 1.8, L: [100, 0.8], M: [120, 0.8], head: { turn: [-0.14, -0.15, 0] } }),
    S14: mk({ lean: 0.15, z: 0.06, A: 2.1, L: [-6, 0.4, { ext: 0.1 }], M: [6, 0.25, { ext: 0.16 }], head: { turn: [0.06, 0.15, 0] } }),
    S15: mk({ lean: 0.14, z: 0.06, A: 2.3, L: [-8, 0.45, { ext: 0.09 }], M: [4, 0.3, { ext: 0.15 }], head: { turn: [0.05, 0.13, 0] } }),
    S16: mk({ lean: 0.08, z: 0.03, A: 1.6, L: [-20, 1.0], M: [-5, 1.0] }),
    S17: mk({ lean: 0.03, A: 0.9, L: [-30, 1.5], M: [-10, 1.6] }),
    S18: mk({ A: 0.4, L: [-35, 1.7] }),
    S19: mk({ A: 0.12 }),
    // special2 The Gate: huddles, flattens down into the portal, rises out of the other one
    G0: mk({ y: -0.03, sq: 0.97, A: 0.5, L: [-50, 1.7] }),
    G1: hud({ y: -0.07, A: 1.0 }),
    G2: hud({ y: -0.1, sq: 0.86, A: 1.5 }),
    G3: hud({ y: -0.04, sq: 0.7, A: 2.0, H: { turn: [0.9, 0, 0] }, L: [20, 1.5], E: [205, 0.5] }),
    G4: hud({ y: 0.06, sq: 0.56, A: 2.4, B: 2.0, H: { turn: [1.1, 0, 0] }, L: [30, 1.5], M: [40, 1.6], E: [195, 0.6] }),
    G5: hud({ y: 0.06, sq: 0.46, A: 2.8, B: 2.0, H: { turn: [1.2, 0, 0] }, L: [35, 1.5], M: [45, 1.6], E: [180, 0.7] }),
    G6: mk({ y: 0.08, sq: 1.15, A: -0.6, wisp: { bend: [0.2, 0, 0] }, L: [-80, 1.4], M: [-50, 1.6], H: { turn: [-0.2, 0, 0] }, E: [240, 0.2] }),
    G7: mk({ y: 0.06, sq: 1.1, A: -0.4, L: [-60, 1.5], M: [-25, 1.7], H: { turn: [-0.1, 0, 0] } }),
    G8: mk({ y: -0.02, sq: 0.94, A: -0.15, L: [-30, 1.8], H: { turn: [0.15, 0, 0] } }),
    G9: mk({ y: 0.005, sq: 1.01, A: -0.05 }),
    // special3 The Key: the top orb winds back, then thrusts up and forward, turning like a key
    K0: mk({ lean: -0.04, H: [115, 0.25] }),
    K1: mk({ lean: -0.1, y: -0.02, sq: 0.95, H: [145, 0.25], head: { turn: [0.05, 0, 0] } }),
    K2: mk({ lean: -0.07, y: -0.04, sq: 0.9, H: [160, 0.4], head: { turn: [0.08, 0, 0] } }),
    K3: mk({ lean: 0.12, y: 0.05, sq: 1.06, A: 0.3, H: [40, 0.3, { ext: 0.24, tw: 1.2 }], head: { turn: [-0.15, -0.2, 0] } }),
    K4: mk({ lean: 0.12, y: 0.06, sq: 1.07, A: 0.4, H: [44, 0.3, { ext: 0.25, tw: 2.2 }], head: { turn: [-0.15, -0.22, 0] } }),
    K5: mk({ lean: 0.06, y: 0.03, A: 0.3, H: [60, 0.3, { ext: 0.1, tw: 1.2 }] }),
    K6: mk({ lean: 0.02, y: 0.01, A: 0.2, H: [72, 0.25, { tw: 0.5 }] }),
    K7: mk({ sq: 0.97, y: -0.01, A: 0.1, H: [76, 0.24, { tw: 0.2 }] }),
    K8: mk({ sq: 1.02, A: 0.05 }),
    // madness: swells up and opens wide, then surges forward, M clump and L orb flung out
    Z0: mk({ lean: -0.04, y: 0.02, A: 0.3, L: [-40, 1.4], M: [20, 1.4] }),
    Z1: mk({ lean: -0.1, y: 0.05, sq: 1.05, A: 0.8, L: [160, 1.0], M: [120, 1.0], H: [100, 0.1], E: [172, -0.1], head: { turn: [-0.15, 0, 0] } }),
    Z2: mk({ lean: -0.15, y: 0.07, sq: 1.08, A: 1.3, L: [190, 0.9], M: [140, 0.9], H: [115, 0.1], E: [160, -0.1], head: { turn: [-0.22, -0.1, 0] } }),
    Z3: mk({ lean: -0.16, y: 0.075, sq: 1.09, A: 1.8, L: [192, 0.9], M: [143, 0.9], H: [118, 0.1], E: [158, -0.1], head: { turn: [-0.24, -0.2, 0] } }),
    Z4: mk({ lean: -0.16, y: 0.075, sq: 1.09, A: 2.2, L: [190, 0.9], M: [141, 0.9], H: [116, 0.1], E: [160, -0.1], head: { turn: [-0.25, -0.25, 0] } }),
    Z5: mk({ lean: 0.25, z: 0.1, y: 0.02, A: 2.6, M: [0, 0.25, { ext: 0.22 }], L: [-12, 0.3, { ext: 0.15 }], H: [30, 0.3], E: [205, -0.2], head: { turn: [0.05, 0.12, 0] } }),
    Z6: mk({ lean: 0.24, z: 0.1, y: 0.02, A: 2.8, M: [-3, 0.27, { ext: 0.21 }], L: [-15, 0.3, { ext: 0.14 }], H: [34, 0.3], E: [208, -0.2], head: { turn: [0.03, 0.18, 0.04] } }),
    Z7: mk({ lean: 0.12, z: 0.05, A: 2.0, M: [10, 0.8, { ext: 0.05 }], L: [-30, 1.0], H: [55, 0.25] }),
    Z8: mk({ lean: 0.04, A: 1.2, M: [-5, 1.4], L: [-40, 1.5], H: [65, 0.25] }),
    Z9: mk({ lean: -0.02, sq: 0.97, y: -0.01, A: 0.6 }),
    Z10: mk({ sq: 1.02, A: 0.25 }),
    Z11: mk({ A: 0.06 }),
    // knockdown: the cluster tumbles back and settles low (to screen-left of the anchor)
    KD0: mk({ lean: -0.3, z: -0.03, sq: 1.04, A: 0.2, head: { turn: [-0.3, -0.1, 0] }, L: [0, 1.0], M: [10, 1.0], H: [40, 0.2], E: [215, 0.1] }),
    KD1: mk({ lean: -0.58, y: 0.03, sq: 0.96, A: 0.5, head: { turn: [-0.35, 0, 0] }, L: [20, 1.0], M: [30, 1.0], H: [60, 0.2], E: [205, 0.2] }),
    KD2: mk({ lean: -0.85, y: 0.03, sq: 0.94, A: 0.8, B: 0.2, head: { turn: [-0.3, 0, 0] }, L: [40, 1.0], M: [50, 1.0], H: [90, 0.2], E: [195, 0.3] }),
    KD3: mk({ lean: -1.05, y: 0.07, sq: 0.84, A: 1.0, B: 0.5, head: { turn: [0.25, 0, 0] }, L: [70, 1.2], M: [90, 1.2], H: [130, 0.2], E: [180, 0.35], wisp: { bend: [0.3, 0, 0] } }),
    KD4: mk({ lean: -0.95, y: 0.1, sq: 0.94, A: 1.05, B: 0.5, head: { turn: [0.1, 0, 0] }, L: [60, 1.2], M: [80, 1.2], H: [120, 0.2], E: [180, 0.35], wisp: { bend: [0.2, 0, 0] } }),
    KD5: mk({ lean: -1.06, y: 0.075, sq: 0.85, A: 1.1, B: 0.5, head: { turn: [0.3, 0, 0] }, L: [72, 1.2], M: [92, 1.2], H: [132, 0.2], E: [180, 0.35], wisp: { bend: [0.32, 0, 0] } }),
    KD6: mk({ lean: -1.08, y: 0.08, sq: 0.84, A: 1.12, B: 0.5, head: { turn: [0.35, 0, 0] }, L: [75, 1.2], M: [95, 1.2], H: [135, 0.2], E: [180, 0.35], wisp: { bend: [0.35, 0, 0] } }),
    // horror: rises and opens wide, then lunges, the top orb's eye thrust far ahead (the gaze)
    X0: mk({ lean: -0.05, y: 0.02, A: 0.3, L: [-40, 1.4] }),
    X1: mk({ lean: -0.12, y: 0.06, sq: 1.06, A: 1.0, L: [170, 1.0], M: [125, 1.0], H: [105, 0.1], E: [168, -0.1], head: { turn: [-0.15, 0, 0] } }),
    X2: mk({ lean: -0.18, y: 0.09, sq: 1.1, A: 1.7, L: [195, 0.9], M: [145, 0.9], H: [118, 0.1], E: [155, -0.1], head: { turn: [-0.22, -0.15, 0] } }),
    X3: mk({ lean: -0.19, y: 0.095, sq: 1.11, A: 2.3, L: [197, 0.9], M: [147, 0.9], H: [120, 0.1], E: [153, -0.1], head: { turn: [-0.25, -0.3, 0] } }),
    X4: mk({ lean: -0.18, y: 0.09, sq: 1.1, A: 2.8, L: [195, 0.9], M: [146, 0.9], H: [119, 0.1], E: [155, -0.1], head: { turn: [-0.25, -0.4, 0] } }),
    X5: mk({ lean: 0.3, z: 0.1, y: 0.03, A: 3.2, H: [-5, 0.3, { ext: 0.3 }], M: [10, 0.5, { ext: 0.1 }], L: [-20, 0.6, { ext: 0.05 }], E: [195, -0.2], head: { turn: [0.1, 0.1, 0] } }),
    X6: mk({ lean: 0.31, z: 0.1, y: 0.03, A: 3.4, H: [-6, 0.3, { ext: 0.32 }], M: [12, 0.5, { ext: 0.1 }], L: [-20, 0.6, { ext: 0.05 }], E: [197, -0.2], head: { turn: [0.1, 0.12, 0] } }),
    X7: mk({ lean: 0.3, z: 0.1, y: 0.03, A: 3.6, H: [-4, 0.3, { ext: 0.3 }], M: [10, 0.5, { ext: 0.1 }], L: [-18, 0.6, { ext: 0.05 }], E: [195, -0.2], head: { turn: [0.1, 0.1, 0.03] } }),
    X8: mk({ lean: 0.12, z: 0.05, A: 2.5, H: [40, 0.3, { ext: 0.1 }], M: [-5, 1.0] }),
    X9: mk({ lean: 0.04, A: 1.5, H: [65, 0.25] }),
    X10: mk({ sq: 0.98, A: 0.6 }),
    X11: mk({ A: 0.12 }),
    // intro: a tight knot low over the floor unfolds, rises with an overshoot, settles, the eye turns to the foe
    I0: mk({ y: -0.08, sq: 0.8, A: -1.5, tA: 0.3, tB: 0.35, head: { turn: [0.3, 0.7, 0] }, wisp: { bend: [0.3, 0, 0.2] }, L: [130, 1.6], M: [150, 1.6], H: { turn: [1.0, 0, 0] }, E: [215, 0.2, { bend: [0.6, 0, 0] }] }),
    I1: mk({ y: -0.075, sq: 0.82, A: -1.45, tA: 0.3, tB: 0.33, head: { turn: [0.3, 0.68, 0] }, wisp: { bend: [0.28, 0, 0.18] }, L: [128, 1.6], M: [148, 1.6], H: { turn: [0.95, 0, 0] }, E: [215, 0.2, { bend: [0.58, 0, 0] }] }),
    I2: mk({ y: -0.07, sq: 0.84, A: -1.1, tA: 0.22, tB: 0.25, head: { turn: [0.25, 0.6, 0] }, wisp: { bend: [0.25, 0, 0.15] }, L: [130, 1.6], M: [150, 1.6], H: { turn: [0.9, 0, 0] }, E: [215, 0.2, { bend: [0.55, 0, 0] }] }),
    I3: mk({ y: -0.06, sq: 0.86, A: -0.8, tA: 0.15, tB: 0.18, head: { turn: [0.2, 0.5, 0] }, wisp: { bend: [0.2, 0, 0.1] }, L: [-60, 1.4], M: [150, 1.6], H: { turn: [0.85, 0, 0] }, E: [215, 0.2, { bend: [0.5, 0, 0] }] }),
    I4: mk({ y: -0.05, sq: 0.88, A: -0.6, tA: 0.1, tB: 0.12, head: { turn: [0.15, 0.45, 0] }, wisp: { bend: [0.15, 0, 0.08] }, L: [-40, 1.3], M: [20, 1.3], H: { turn: [0.7, 0, 0] }, E: [215, 0.1, { bend: [0.45, 0, 0] }] }),
    I5: mk({ y: -0.04, sq: 0.9, A: -0.45, tA: 0.05, head: { turn: [0.1, 0.4, 0] }, L: [-30, 1.2], M: [40, 1.2], H: [110, 0.2], E: [210, -0.1, { bend: [0.3, 0, 0] }] }),
    I6: mk({ y: -0.02, sq: 0.95, A: -0.35, head: { turn: [0.05, 0.38, 0] }, L: [-25, 1.2], M: [45, 1.1], H: [105, 0.2], E: [210, -0.2, { bend: [0.15, 0, 0] }] }),
    I7: mk({ y: 0.08, sq: 1.08, A: -0.2, head: { turn: [-0.1, 0.35, 0] }, wisp: { bend: [0.15, 0, 0] }, L: [-60, 1.3], M: [-20, 1.4], H: [85, 0.2], E: [235, 0.1] }),
    I8: mk({ y: 0.1, sq: 1.1, A: -0.05, head: { turn: [-0.15, 0.3, 0] }, wisp: { bend: [0.08, 0, 0] }, L: [-50, 1.4], M: [-10, 1.6], H: [80, 0.2], E: [228, -0.2] }),
    I9: mk({ y: -0.03, sq: 0.94, A: 0.05, head: { turn: [0.05, 0.3, 0] }, L: [-40, 1.8] }),
    I10: mk({ y: 0.01, sq: 1.02, A: 0.05, head: { turn: [0, 0.32, 0] } }),
    I11: mk({ A: 0.02, head: { turn: [0, 0.15, 0] } }),
  };
  const seq = (names, o = {}) => ({ loop: false, ...o, keys: names.map((n, i) => [i, n]) });
  const clips = {
    // G1 core
    idle: { loop: true, fps: 8, keys: [[0, 'rest'], [6, 'floatUp'], [10, 'rest'], [15, 'floatDown'], [20, 'rest']] },
    walk: { loop: true, keys: [[0, 'W0'], [2, 'W1'], [4, 'W2'], [6, 'W3'], [8, 'W0']] },
    crouch: seq(['C0', 'C1', 'C2', 'HUD']),
    jump: seq(['J0', 'J1', 'J2', 'J3', 'J4', 'J5', 'J6', 'J7']),
    dash: seq(['D0', 'D1', 'D2', 'D3', 'D4', 'D5']),
    block: seq(['BK0', 'BK1', 'BK1']),
    hit: seq(['HT0', 'HT1', 'HT2', 'HT3']),
    victory: { loop: true, keys: [[0, 'V0'], [5, 'V1'], [10, 'V2'], [15, 'V3'], [20, 'V0']] },
    // G2 normals
    '5L': seq(['L0', 'L1', 'L2', 'L3', 'L4']),
    '5M': seq(['M0', 'M1', 'M2', 'M3', 'M4', 'M5', 'M6']),
    '5H': seq(['H0', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'H7', 'H8']),
    '5E': seq(['E0', 'E1', 'E2', 'E3', 'E4', 'E5', 'E6', 'E7', 'E8', 'E9']),
    '2L': seq(['CL0', 'CL1', 'CL2', 'CL3', 'CL4']),
    '2H': seq(['HUD', 'CH1', 'CH2', 'CH3', 'CH4', 'CH5', 'CH6', 'CH7', 'HUD']),
    jL: seq(['J3', 'AL1', 'AL2', 'AL3', 'J3']),
    jH: seq(['J3', 'AH1', 'AH2', 'AH3', 'AH4', 'AH5', 'J3']),
    throw: seq(['T0', 'T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9']),
    // G3 specials + madness
    special1: seq(['S10', 'S11', 'S12', 'S13', 'S14', 'S15', 'S16', 'S17', 'S18', 'S19']),
    special2: seq(['G0', 'G1', 'G2', 'G3', 'G4', 'G5', 'G6', 'G7', 'G8', 'G9']),
    special3: seq(['K0', 'K1', 'K2', 'K3', 'K4', 'K5', 'K6', 'K7', 'K8', 'rest']),
    madness: seq(['Z0', 'Z1', 'Z2', 'Z3', 'Z4', 'Z5', 'Z6', 'Z7', 'Z8', 'Z9', 'Z10', 'Z11']),
    // G4 wide
    knockdown: seq(['KD0', 'KD1', 'KD2', 'KD3', 'KD4', 'KD5', 'KD6', 'KD6', 'KD6', 'KD6']),
    horror: seq(['X0', 'X1', 'X2', 'X3', 'X4', 'X5', 'X6', 'X7', 'X8', 'X9', 'X10', 'X11']),
    intro: { loop: false, keys: [[0, 'I0'], [1, 'I1'], [2, 'I0'], [3, 'I1'], [4, 'I2'], [5, 'I3'], [6, 'I4'], [7, 'I5'], [9, 'I6'], [11, 'I7'], [12, 'I8', 'out'], [14, 'I9'], [16, 'I10'], [18, 'I11'], [21, 'rest']] },
  };
  return { poses, clips };
}
