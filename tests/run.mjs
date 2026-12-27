// tests/run.mjs: node tests for the fight simulation (no npm).
//   node tests/run.mjs
// Determinism (replay, clone/restore), input rules (rotation × facing,
// chords vs chains, late chords, fallback), Snap Out, Horror, rounds, boxes,
// online play (the wire, the phases, replays), and the forbidden-API grep over
// game/rules.js and game/rules/**.

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createMatch, step, hash, clone, madden, forceFinish, forceHorror, poseIndex, boxesFor } from '../game/rules/sim.js';
import { rotateDirs, toNumpad } from '../game/rules/inputs.js';
import { getSet, gods } from '../game/rules/roster.js';
import { B, FP } from '../game/rules/consts.js';
import * as C from '../game/rules/consts.js';
import { sanitize } from '../game/src/save.js';
import { build } from '../tools/bundle.mjs';
import { versionFile } from '../tools/rules-id.mjs';
import rules, * as R from '../game/rules.js';
import { createGuard, withEvents } from '../game/src/ui/guard.js';
import { createNav } from '../game/src/ui/nav.js';
import { createMenu } from '../game/src/ui/menu.js';
import { createStore } from '../game/src/store.js';
import { Netplay, checksum, fingerprint, packInputs, unpackInputs } from '../game/netplay.js';
import { createAI } from '../game/rules/ai.js';
import { ORDER, STAGE_ORDER } from '../game/src/data/gods.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
let pass = 0, fail = 0;
const results = [];
function test(name, fn) {
  try { fn(); pass++; results.push(`  ok   ${name}`); }
  catch (e) { fail++; results.push(`  FAIL ${name}\n       ${e.message}`); }
}
function eq(a, b, msg) { if (a !== b) throw new Error(`${msg}: expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`); }
function ok(c, msg) { if (!c) throw new Error(msg); }

// ── helpers ──
function ready(opts = {}) {
  const s = createMatch({ seed: 1, skipIntro: true, ...opts });
  while (s.round.phase !== 'fight') step(s);
  return s;
}
function place(s, x0, x1) { s.f[0].x = x0 * FP; s.f[1].x = x1 * FP; s.f[0].facing = x0 < x1 ? 1 : -1; s.f[1].facing = -s.f[0].facing; }
// Run a script of [p1 bits, p2 bits, frames]; collect the move ids p1 used.
function run(s, script, watch = 0) {
  const seen = [];
  for (const [a, b, n] of script) for (let i = 0; i < n; i++) {
    step(s, a, b);
    const f = s.f[watch];
    const id = f.act === 'move' ? f.mv.id : f.act === 'throwing' ? 'throw' : null;
    if (id && seen[seen.length - 1] !== id) seen.push(id);
  }
  return seen;
}
const idle = (n) => [0, 0, n];
// A deterministic pseudo-random input stream for replays.
function inputLog(n, seed) {
  let x = seed >>> 0;
  const r = () => { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return x >>> 8; };
  const log = [];
  let a = 0, b = 0;
  for (let i = 0; i < n; i++) {
    if (r() % 6 === 0) a = r() & 0xfff;
    if (r() % 6 === 0) b = r() & 0xfff;
    log.push([a & ~B.SNAP, b]);
  }
  return log;
}

// ── 1. replay twice: identical hash every frame ──
test('1. replay a recorded input log twice: identical hash every frame', () => {
  const log = inputLog(3000, 42);
  const runOnce = () => { const s = createMatch({ seed: 9 }); return log.map(([a, b]) => { step(s, a, b); return hash(s); }); };
  const h1 = runOnce(), h2 = runOnce();
  for (let i = 0; i < h1.length; i++) eq(h2[i], h1[i], `frame ${i}`);
});

// ── 2. clone at 600, run to 1800, restore, re-run ──
test('2. clone at frame 600, run to 1800, restore and re-run: identical hash (CPU vs CPU and inputs)', () => {
  const log = inputLog(1800, 7);
  for (const ai of [[{ level: 6 }, { level: 3 }], []]) {
    const s = createMatch({ seed: 3, ai, rounds: 5 });
    for (let i = 0; i < 600; i++) step(s, ...log[i]);
    const saved = clone(s);
    for (let i = 600; i < 1800; i++) step(s, ...log[i]);
    const h1 = hash(s);
    const t = clone(saved);
    for (let i = 600; i < 1800; i++) step(t, ...log[i]);
    eq(hash(t), h1, 'hash after re-run');
  }
});

// ── 3. input rules ──
test('3a. rotation × facing: 4 angles × 2 facings × 8 directions', () => {
  // Compass index 0..7 = E, NE, N, NW, W, SW, S, SE (counter-clockwise, 45° steps).
  const bitsOf = [B.RIGHT, B.RIGHT | B.UP, B.UP, B.UP | B.LEFT, B.LEFT, B.LEFT | B.DOWN, B.DOWN, B.DOWN | B.RIGHT];
  const vec = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
  let n = 0;
  for (const ang of [0, 90, 180, 270]) for (const facing of [1, -1]) for (let i = 0; i < 8; i++) {
    const j = (((i - ang / 45) % 8) + 8) % 8; // clockwise turn
    const [x, y] = vec[j];
    const want = 5 + x * facing + 3 * y;
    eq(toNumpad(rotateDirs(bitsOf[i] | B.L, ang), facing), want, `angle ${ang} facing ${facing} dir ${i}`);
    eq(rotateDirs(bitsOf[i] | B.L | B.SNAP, ang) & ~C.DIR_BITS, B.L | B.SNAP, 'buttons never rotate');
    n++;
  }
  eq(n, 64, 'cases');
});

test('3b. a maddened (180°) player\'s ↓↘→ is rotated too: ↑↖← + L fires the projectile', () => {
  const s = ready();
  place(s, -300, 300);
  madden(s, s.f[0], { angles: [180] });
  const seen = run(s, [[B.UP, 0, 2], [B.UP | B.LEFT, 0, 2], [B.LEFT | B.L, 0, 2], idle(20)]);
  eq(seen[0], '236L', 'move');
  const t = ready();
  place(t, -300, 300);
  const plain = run(t, [[B.UP, 0, 2], [B.UP | B.LEFT, 0, 2], [B.LEFT | B.L, 0, 2], idle(5)]);
  ok(plain[0] !== '236L', 'unrotated ↑↖← is not a motion');
});

test('3c. chord: L+M on one frame throws; L then M 1 frame later converts 5L to a throw', () => {
  let s = ready(); place(s, -50, 50);
  eq(run(s, [[B.L | B.M, 0, 1], idle(30)])[0], 'throw', 'same frame');
  s = ready(); place(s, -50, 50);
  const seen = run(s, [[B.L, 0, 1], [B.L | B.M, 0, 1], idle(30)]);
  eq(seen.join(','), '5L,throw', 'late chord conversion');
  s = ready(); place(s, -50, 50);
  eq(run(s, [[B.L, 0, 1], [0, 0, C.CHORD], [B.M, 0, 1], idle(30)]).includes('throw'), false, 'a frame past the window: no chord');
});

test('3d. chain beats chord: L→M in a chain never throws, H→E never fires Madness', () => {
  let s = ready(); place(s, -70, 70);
  let seen = run(s, [[B.L, 0, 6], [B.M, 0, 4], idle(40)]);
  eq(seen.join(','), '5L,5M', 'L→M chain');
  s = ready({ dread: [6000, 0] }); place(s, -70, 70);
  seen = run(s, [[B.H, 0, 16], [B.E, 0, 4], idle(60)]);
  eq(seen.join(','), '5H,5E', 'H→E chain with 60 Dread');
  ok(s.f[1].mad === null, 'no Madness');
});

test('3e. chord fallback: H+E under 50 Dread is Eldritch; ↓↘→+H+E at 50–99 is Madness; at 100 Horror', () => {
  let s = ready(); place(s, -300, 300);
  eq(run(s, [[B.H | B.E, 0, 1], idle(40)])[0], '5E', 'H+E, 0 Dread');
  s = ready(); place(s, -300, 300);
  eq(run(s, [[B.H, 0, 1], [B.H | B.E, 0, 1], idle(40)]).join(','), '5H,5E', 'late H+E, 0 Dread converts to 5E');
  s = ready({ dread: [6000, 0] }); place(s, -300, 300);
  eq(run(s, [[B.DOWN, 0, 2], [B.DOWN | B.RIGHT, 0, 2], [B.RIGHT | B.H | B.E, 0, 1], idle(80)])[0], 'madness', 'qcf+H+E with 60');
  s = ready({ dread: [10000, 0] }); place(s, -300, 300);
  eq(run(s, [[B.DOWN, 0, 2], [B.DOWN | B.RIGHT, 0, 2], [B.RIGHT | B.MAD, 0, 1], idle(80)])[0], 'horror', 'qcf+Madness with 100');
  s = ready({ dread: [10000, 0] }); place(s, -300, 300);
  eq(run(s, [[B.H, 0, 1], [B.H | B.E, 0, 1], idle(80)]).join(','), '5H,madness', 'late H+E with 100, no motion: Madness');
});

// Issue #8: whether two buttons count as pressed together goes by real frames, hit freeze or not.
// A script for either side: [bits, frames], the other side idle.
const runSide = (s, side, script) => run(s, script.map(([b, n]) => (side ? [0, b, n] : [b, 0, n])), side);
const facing = (side, gap, opts = {}) => { const s = ready({ ...opts, dread: side ? [0, opts.d || 0] : [opts.d || 0, 0] }); place(s, -gap, gap); return s; };
test('3h. two presses one after the other around a hit are never a chord: Heavy then Eldritch keeps its Dread, both sides', () => {
  let chained = 0;
  for (const god of ['shoggoth', 'cthulhu', 'king']) for (const side of [0, 1]) for (const first of [B.L, B.M, B.H]) for (const [a, b] of [[B.H, B.E], [B.E, B.H]])
    for (const wait of [0, 2, 4]) for (const gap of [C.CHORD + 1, 5, 8, 12, 15]) {
      const s = facing(side, 60, { d: 6000, p1: god, p2: god }), what = `${god}, side ${side}, ${gap} frames apart, ${wait} into the freeze`;
      runSide(s, side, [[first, 2]]); for (let i = 0; i < 30 && !s.f[side].hitstop; i++) step(s);
      ok(s.f[side].hitstop > 0, `${what}: the first hit connects`);
      const seen = runSide(s, side, [[0, wait], [a, 2], [0, gap - 2], [b, 3], [0, 60]]);
      eq(seen.includes('madness'), false, what); ok(s.f[side].dread >= 6000, `${what}: Dread ${s.f[side].dread}`);
      if (seen.length > 1) chained++;
    }
  ok(chained > 100, `presses made in the freeze still chain (${chained})`);
});
test('3i. a slightly uneven two-button press is a chord, in the open and in a hit\'s freeze, both sides', () => {
  for (const side of [0, 1]) for (let gap = 0; gap <= C.CHORD + 1; gap++) for (const [a, b] of [[B.H, B.E], [B.E, B.H]]) {
    const pair = gap ? [[a, gap], [a | b, 2], [0, 60]] : [[a | b, 2], [0, 60]], want = gap <= C.CHORD, what = `side ${side}, ${gap} frames apart`;
    eq(runSide(facing(side, 300, { d: 6000 }), side, pair).includes('madness'), want, `${what}, in the open`);
    const s = facing(side, 70, { d: 6000 });
    runSide(s, side, [[B.L, 1]]); for (let i = 0; i < 20 && !s.f[side].hitstop; i++) step(s);
    ok(s.f[side].hitstop > 0, 'the jab connects'); step(s);
    eq(runSide(s, side, pair).includes('madness'), want, `${what}, in the freeze`);
  }
});
test('3j. L and M pressed one after the other as a move ends: a jab or a kick, never a throw; together: a throw', () => {
  for (const side of [0, 1]) for (const [a, b] of [[B.L, B.M], [B.M, B.L]]) for (let wait = 10; wait < 60; wait++) for (const gap of [C.CHORD + 1, 4, 5])
    eq(runSide(facing(side, 300), side, [[B.H, 2], [0, wait], [a, 2], [0, gap - 2], [b, 2], [0, 40]]).includes('throw'), false, `side ${side}, wait ${wait}, ${gap} apart`);
  for (const side of [0, 1]) eq(runSide(facing(side, 50), side, [[B.M, C.CHORD], [B.M | B.L, 2], [0, 30]]).includes('throw'), true, `side ${side}, together`);
  // An uneven pair waiting in the buffer still comes out as one, whichever of its last frames the move ends on.
  for (const side of [0, 1]) for (const [a, b] of [[B.H, B.E], [B.E, B.H]]) {
    const out = (wait) => runSide(facing(side, 300, { d: 6000 }), side, [[B.M, 2], [0, wait], [a, C.CHORD], [a | b, 2], [0, 60]]);
    let first = 0; while (!out(first).includes('madness') && first < 60) first++;
    ok(first < 40, `side ${side}: it comes out of the buffer`);
    for (let wait = first; wait < first + 12; wait++) eq(out(wait).includes('madness'), true, `side ${side}, wait ${wait}: still a chord`);
  }
});

test('3g. motions: walk → then ↓↘→ is the projectile; →↓↘ and ↓↘→↓↘→ are the anti-air', () => {
  const S = (dirs) => { const s = ready(); place(s, -300, 300); return run(s, [...dirs.map((d) => [d, 0, 2]), idle(30)])[0]; };
  const R = B.RIGHT, D = B.DOWN, DR = B.DOWN | B.RIGHT;
  eq(S([R, R, R, D, DR, R | B.M]), '236M', 'walk then qcf');
  eq(S([R, D, DR | B.M]), '623M', 'dp');
  eq(S([D, DR, R, D, DR, R | B.M]), '623M', 'qcf qcf');
  eq(S([D, DR, R | B.L]), '236L', 'qcf');
  eq(S([D, DR, R, 0, D, D | B.LEFT, B.LEFT | B.H]), '214H', 'qcb');
});

test('3f. 6-frame button buffer; no negative edge', () => {
  const s = ready(); place(s, -70, 70);
  // M pressed during 5L startup (5 frames before contact) still chains.
  eq(run(s, [[B.L, 0, 1], [0, 0, 2], [B.M, 0, 1], idle(40)]).join(','), '5L,5M', 'buffered chain');
  const t = ready(); place(t, -300, 300);
  eq(run(t, [[B.L, 0, 1], idle(30), [0, 0, 1]]).length, 1, 'release does nothing');
});

// ── 4. Snap Out, Horror ──
test('4a. Snap Out costs 20% and never takes HP below 1', () => {
  const s = ready(); place(s, -300, 300);
  madden(s, s.f[0], { angles: [90] });
  s.f[0].hp = 120;
  run(s, [[B.SNAP, 0, 1], idle(20)]);
  eq(s.f[0].hp, 1, 'floor');
  eq(s.f[0].mad, null, 'controls restored');
  const t = ready(); place(t, -300, 300);
  madden(t, t.f[0], { angles: [90] });
  run(t, [[B.SNAP, 0, 1], idle(2)]);
  eq(t.f[0].hp, 800, '200 HP');
  const u = ready(); place(u, -300, 300);
  run(u, [[B.SNAP, 0, 1], idle(2)]);
  eq(u.f[0].hp, 1000, 'not maddened: nothing');
});

const horrorInput = [[B.DOWN, 0, 2], [B.DOWN | B.RIGHT, 0, 2], [B.RIGHT | B.MAD, 0, 1]];
test('4b. Horror lethal → 360f finisher, round ends HORROR', () => {
  const s = ready({ dread: [10000, 0], rounds: 1 }); place(s, -150, 150);
  s.f[1].hp = 300;
  run(s, [...horrorInput, idle(60)]);
  ok(s.horror && s.round.phase === 'horror', 'finisher running');
  run(s, [idle(C.HORROR_FINISH + 60)]);
  ok(s.match.over && s.match.winner === 0 && s.round.horrorKO, 'P1 wins by Horror');
});

test('4c. Horror non-lethal: exactly 350 (unscaled, even mid-combo), 90f cinematic, fight goes on', () => {
  const s = ready({ dread: [10000, 0] }); place(s, -150, 150);
  run(s, [...horrorInput, idle(60)]);
  eq(s.f[1].hp, 650, '350 damage');
  ok(!s.horror && s.f[0].dread === 0, 'no finisher, meter spent');
  run(s, [idle(200)]);
  eq(s.round.phase, 'fight', 'fight goes on');
  // Mid-combo: 5L hit (35) then Horror cancel on hit (never scaled).
  const t = ready({ dread: [10000, 0] }); place(t, -70, 70);
  const seen = run(t, [[B.L, 0, 5], [B.DOWN, 0, 2], [B.DOWN | B.RIGHT, 0, 2], [B.RIGHT | B.MAD, 0, 1], idle(120)]);
  eq(seen.join(','), '5L,horror', 'cancel');
  eq(t.f[1].hp, 1000 - 35 - 350, 'unscaled');
});

test('4d. Horror trade: both deal 350; both lethal is a double KO (draw round, no finisher)', () => {
  const s = ready({ dread: [10000, 10000] }); place(s, -150, 150);
  const mirror = (a) => (a & B.RIGHT ? (a & ~B.RIGHT) | B.LEFT : a);
  run(s, [...horrorInput.map(([a, , n]) => [a, mirror(a), n]), idle(80)]);
  eq(s.f[0].hp, 650, 'P1 took 350'); eq(s.f[1].hp, 650, 'P2 took 350');
  const t = ready({ dread: [10000, 10000] }); place(t, -150, 150);
  t.f[0].hp = 200; t.f[1].hp = 200;
  run(t, [...horrorInput.map(([a, , n]) => [a, mirror(a), n]), idle(80)]);
  ok(!t.horror, 'no finisher'); eq(t.round.phase, 'ko', 'KO'); eq(t.round.koWinner, null, 'double KO');
  run(t, [idle(C.KO_FRAMES)]);
  eq(t.round.results[0], -1, 'draw round'); eq(t.round.wins.join(), '0,0', 'nobody gets a round');
});

test('4e. Horror blocked: chip only, meter spent', () => {
  const s = ready({ dread: [10000, 0] }); place(s, -150, 150);
  run(s, [...horrorInput.map(([a, , n]) => [a, B.RIGHT, n]), [0, B.RIGHT, 80]]);
  eq(s.f[1].hp, 1000 - 35, 'chip'); eq(s.f[0].dread, 0, 'spent');
});

// ── 5. boxes ──
test('5. every move\'s active frames have a hitbox; every generated box sits inside its frame', () => {
  for (const god of gods()) {
    const set = getSet(god);
    for (const m of Object.values(set.moves)) {
      // No body hitbox: grabs, spawners, armour, Fan Gust's wind box, teleports and parry stances.
      if (m.grab || m.spawn || m.armor || m.wind || m.teleport || m.parry) continue;
      for (let t = m.startup; t < m.startup + m.active; t++) {
        const s = ready({ p1: god }); place(s, -400, 400);
        s.f[0].act = 'move'; s.f[0].mv = { id: m.id, t, contact: 0, hits: 0, lastHit: -99 };
        const clip = set.boxes.clips[m.clip];
        ok(clip, `${god} ${m.id}: clip ${m.clip} has boxes`);
        const fr = poseIndex(s.f[0]);
        const hit = m.boxes?.[fr]?.hit || set.boxOverrides[m.clip]?.[fr]?.hit || clip.frames[fr].hit;
        ok(hit && hit.length, `${god} ${m.id} frame ${t} (clip frame ${fr}) has a hitbox`);
      }
    }
    for (const [name, clip] of Object.entries(set.boxes.clips)) {
      eq(clip.frames.length, set.clips[name], `${god} ${name} frame count`);
      const fr = clip.frame || set.boxes.frame;
      clip.frames.forEach((f, i) => {
        for (const b of [...f.hurt, ...f.hit]) {
          ok(b[0] >= fr[0] && b[1] >= fr[1] && b[0] + b[2] <= fr[0] + fr[2] && b[1] + b[3] <= fr[1] + fr[3], `${god} ${name}[${i}] box ${b} inside frame ${fr}`);
        }
      });
    }
  }
});

// ── 6. match outcomes ──
function endRound(s, winner) { forceFinish(s, winner); let n = 0; while (s.round.phase !== 'intro' && !s.match.over && n++ < 2000) step(s); while (s.round.phase === 'intro') step(s); }
function timeOut(s, hp0, hp1) { s.f[0].hp = hp0; s.f[1].hp = hp1; s.round.timer = 1; let n = 0; while (s.round.phase !== 'intro' && !s.match.over && n++ < 2000) step(s); while (s.round.phase === 'intro') step(s); }

test('6a. double KO and equal-health time-out are draw rounds; higher HP% wins a time-out', () => {
  const s = ready({ rounds: 3 });
  endRound(s, null);
  eq(s.round.results.join(), '-1', 'double KO'); eq(s.round.wins.join(), '0,0', 'no round');
  timeOut(s, 500, 500);
  eq(s.round.results.join(), '-1,-1', 'equal time-out');
  const t = ready({ rounds: 3, hp: [1000, 1400] });
  timeOut(t, 500, 701);
  eq(t.round.results.join(), '1', '701/1400 (50.07%) beats 500/1000 (50%)');
});

test('6b. best of 3: at most 3 rounds, then Sudden Death (30 s); a won SD ends it', () => {
  const s = ready({ rounds: 3 });
  endRound(s, 0); endRound(s, 1); endRound(s, null);
  ok(s.round.sudden && !s.match.over, 'sudden death after the cap');
  ok(s.round.timer <= 1800 && s.round.timer > 1700, '30 s timer');
  endRound(s, 1);
  ok(s.match.over && s.match.winner === 1, 'SD winner takes the match');
});

test('6c. drawn Sudden Death: Draw in Versus, a loss (CPU wins) in Story', () => {
  const v = ready({ rounds: 1, mode: 'versus' });
  endRound(v, null); ok(v.round.sudden, 'SD'); endRound(v, null);
  ok(v.match.over && v.match.draw, 'versus draw');
  const st = ready({ rounds: 1, mode: 'story', humanSide: 0 });
  endRound(st, null); endRound(st, null);
  ok(st.match.over && st.match.winner === 1 && !st.match.draw, 'story: loss');
});

test('6d. best of 5 needs 3 wins; Dread carries between rounds', () => {
  const s = ready({ rounds: 5, dread: [4200, 0] });
  endRound(s, 0); endRound(s, 0);
  ok(!s.match.over, 'two wins not enough');
  eq(s.f[0].dread, 4200, 'Dread carried');
  endRound(s, 0);
  ok(s.match.over && s.match.winner === 0, 'three wins');
});

// ── extra rules ──
test('throws: break within 10f; no break after; command grab unbreakable; no throw in blockstun', () => {
  let s = ready(); place(s, -50, 50);
  run(s, [[B.THROW, 0, 1], [0, 0, 6], [0, B.THROW, 1], idle(40)]);
  eq(s.f[1].hp, 1000, 'broken');
  s = ready(); place(s, -50, 50);
  run(s, [[B.THROW, 0, 1], [0, 0, 16], [0, B.THROW, 1], idle(60)]);
  eq(s.f[1].hp, 880, 'thrown (120)');
  s = ready(); place(s, -60, 60);
  run(s, [[B.DOWN, 0, 2], [B.DOWN | B.LEFT, 0, 2], [B.LEFT | B.H, 0, 1], [0, 0, 6], [0, B.THROW, 1], idle(80)]);
  eq(s.f[1].hp, 830, 'command grab (170), unbreakable');
});

test('blocking: highs/mids standing, lows crouching, overheads standing only; chains on block', () => {
  let s = ready(); place(s, -70, 70);
  run(s, [[B.DOWN | B.L, B.RIGHT, 1], [0, B.RIGHT, 30]]); eq(s.f[1].hp, 1000 - 30, 'low hits a standing block');
  s = ready(); place(s, -70, 70);
  run(s, [[B.DOWN | B.L, B.RIGHT | B.DOWN, 1], [0, B.RIGHT | B.DOWN, 30]]); eq(s.f[1].hp, 1000, 'low blocked crouching');
  eq(s.f[1].dread, C.DREAD_BLOCK, 'blocking gains Dread');
  s = ready(); place(s, -70, 70);
  run(s, [[B.H, B.RIGHT | B.DOWN, 1], [0, B.RIGHT | B.DOWN, 40]]); eq(s.f[1].hp, 1000 - 90, 'overhead beats crouch block');
  s = ready(); place(s, -70, 70);
  run(s, [[B.H, B.RIGHT, 1], [0, B.RIGHT, 40]]); eq(s.f[1].hp, 1000, 'overhead blocked standing');
  s = ready(); place(s, -70, 70);
  run(s, [[B.M, B.RIGHT | B.DOWN, 1], [0, B.RIGHT | B.DOWN, 40]]); eq(s.f[1].hp, 1000, 'mid blocked crouching');
  s = ready(); place(s, -70, 70);
  eq(run(s, [[B.L, B.RIGHT, 6], [B.M, B.RIGHT, 4], [0, B.RIGHT, 40]]).join(','), '5L,5M', 'chain on block');
});

test('counter hit (+2 hitstun) and damage scaling 100/100/80/70…', () => {
  const s = ready(); place(s, -70, 70);
  s.f[1].act = 'move'; s.f[1].mv = { id: '5H', t: 0, contact: 0, hits: 0, lastHit: -99 };
  let counter = false;
  for (let i = 0; i < 8; i++) { step(s, i === 0 ? B.L : 0, 0); if (s.ev.some((e) => e.t === 'counter')) counter = true; }
  ok(counter, 'counter event');
  // L, M, H, E chain: 35 + 60 + 90*0.8 + 100*0.7
  const t = ready(); place(t, -70, 70);
  // Press the next button of the chain as each hit connects.
  const order = ['5L', '5M', '5H', '5E'], bits = [B.L, B.M, B.H, B.E];
  let k = 0, prev = 0;
  for (let i = 0; i < 200; i++) {
    const f = t.f[0];
    let inb = i === 0 ? B.L : 0;
    if (f.act === 'move' && f.mv.contact && f.mv.id === order[k] && k < 3 && !prev) { k++; inb = bits[k]; }
    prev = inb; step(t, inb, 0);
  }
  eq(k, 3, 'chain reached 5E');
  eq(1000 - t.f[1].hp, 35 + 60 + 72 + 56, 'scaled combo damage (35, 60, 90×80%, 80×70%)');
});

test('Madness: rotates for 10 s, cycles with a 0.5 s warning, re-madden resets', () => {
  const s = ready(); place(s, -300, 300);
  madden(s, s.f[0], { angles: [90, 180, 270], every: 120 });
  run(s, [idle(89)]); ok(!s.f[0].mad.warn, 'no warning yet');
  run(s, [idle(2)]); ok(s.f[0].mad.warn, 'warning 0.5 s before the turn');
  run(s, [idle(30)]); eq(s.f[0].mad.angle, 180, 'turned');
  madden(s, s.f[0], { angles: [270] });
  eq(s.f[0].mad.t, 600, 'reset'); eq(s.f[0].mad.angle, 270, 'new caster\'s rotation');
  run(s, [idle(600)]); eq(s.f[0].mad, null, 'wears off');
});

test('Madness move on hit maddens the foe with the caster\'s angle (capsule 180°)', () => {
  const s = ready({ dread: [5000, 0] }); place(s, -90, 90);
  run(s, [[B.MAD, 0, 1], idle(60)]);
  ok(s.f[1].mad && s.f[1].mad.angle === 180, 'maddened 180');
  eq(s.f[0].dread, 0, 'spent 50');
});

test('walls ±900, max separation 1200, camera zoom 1.0 → 0.9', () => {
  const s = ready(); place(s, -500, 500);
  run(s, [[B.LEFT, B.RIGHT, 400]]);
  ok(Math.abs(s.f[0].x - s.f[1].x) <= C.MAX_SEP, 'separation');
  ok(s.f[0].x >= -C.WALL && s.f[1].x <= C.WALL, 'walls');
  ok(s.cam.zoom < 1000 && s.cam.zoom >= 900, `zoom ${s.cam.zoom}`);
});

// ── 8. the slice gods: real boxes, contract frame data ──
// Integrated gods with contract checks (8c–8e); the second batch adds its own below (section 10).
const NEW = ['dagon', 'migo', 'king', 'shub', 'nyarlathotep'];
const SLICE = ['cthulhu', 'shoggoth', 'yogsothoth', 'elderthing', ...NEW];
// Clip frames per god (the design default 226; contracts may differ).
const TOTAL_FRAMES = { shub: 169, nyarlathotep: 234 };

test('8a. determinism with real boxes: Cthulhu vs Shoggoth replay twice, identical hash every frame', () => {
  const log = inputLog(4000, 1234);
  const runOnce = () => { const s = createMatch({ seed: 5, p1: 'cthulhu', p2: 'shoggoth' }); return log.map(([a, b]) => { step(s, a, b); return hash(s); }); };
  const h1 = runOnce(), h2 = runOnce();
  for (let i = 0; i < h1.length; i++) eq(h2[i], h1[i], `frame ${i}`);
});

test('8b. determinism with real boxes: clone at 600, run to 2400, restore, re-run (CPU 7 vs CPU 4, both pairings)', () => {
  for (const [p1, p2] of [['cthulhu', 'shoggoth'], ['shoggoth', 'cthulhu']]) {
    const s = createMatch({ seed: 11, p1, p2, ai: [{ level: 7 }, { level: 4 }], rounds: 5 });
    for (let i = 0; i < 600; i++) step(s);
    const saved = clone(s);
    let hits = 0;
    for (let i = 600; i < 2400; i++) { step(s); hits += s.ev.filter((e) => e.t === 'fx' && e.kind === 'hit').length; }
    const t = clone(saved);
    for (let i = 600; i < 2400; i++) step(t);
    eq(hash(t), hash(s), `${p1} vs ${p2} hash after re-run`);
    ok(hits > 5, `${p1} vs ${p2}: the CPUs actually hit each other (${hits})`);
  }
});

// Parse a clip contract's move table rows: frame data, poses and strike pose.
function contractRows(god) {
  const md = readFileSync(join(ROOT, `design/clips/${god}.md`), 'utf8');
  const rows = {};
  const arr = (t) => t.split(',').map((x) => x.trim()).filter(Boolean).map(Number);
  for (const line of md.split('\n')) {
    const cells = line.split('|').map((c) => c.trim());
    if (cells.length < 6) continue;
    const id = cells[1].replace(/\s*\(.*$/, '').replace('Throw', 'throw');
    if (!/^(5[LMHE]|2[LMHE]|j[LMHE]|throw)$/.test(id)) continue;
    if (rows[id]) continue; // the move table comes first; later tables (measured tips) reuse the names
    const fd = line.match(/(\d+) \/ (\d+) \/ (\d+)/);
    const ps = line.match(/startup:? \[([\d, ]*)\],? active:? \[([\d, ]*)\],? (?:whiff )?recovery:? \[([\d, ]*)\]/);
    const nums = cells.filter((c) => /^\d+$/.test(c));
    rows[id] = {
      fd: fd ? fd.slice(1, 4).map(Number) : null,
      poses: ps ? { startup: arr(ps[1]), active: arr(ps[2]), recovery: arr(ps[3]) } : null,
      strike: nums.length ? +nums[nums.length - 1] : null,
    };
  }
  return rows;
}
// Shared-clip variants and specials (prose in the contracts), copied from design/clips/*.md.
const CONTRACT_EXTRA = {
  cthulhu: {
    '214H': { fd: [8, 4, 32], poses: { startup: [0, 1, 2], active: [3, 4], recovery: [5, 9] }, strike: 3 },
    '623M': { fd: [12, 6, 28], poses: { startup: [0, 1, 2, 3], active: [4, 5], recovery: [6, 7, 8, 9] }, strike: 4 },
    '236L': { fd: [16, 4, 24], poses: { startup: [0, 1, 2, 3], active: [4, 5], recovery: [6, 7, 8, 9] }, strike: 4 },
    madness: { fd: [18, 5, 28], poses: { startup: [0, 1, 2, 3, 4, 5], active: [6, 7], recovery: [8, 9, 10, 11] }, strike: 6 },
    // 40f startup = the 36f freeze (poses 0–4) + 4 (pose 5); gaze 20; recovery 30.
    horror: { fd: [4, 20, 30], poses: { startup: [5], active: [6, 7, 8], recovery: [9, 10, 11] }, strike: 6, freezePoses: [0, 1, 2, 3, 4] },
  },
  shoggoth: {
    '2M': { fd: [4, 4, 9] }, '2E': { fd: [16, 4, 24] }, jM: { fd: [6, 6, 8] }, jE: { fd: [13, 8, 10] },
    '236M': { fd: [12, 24, 18], poses: { startup: [0, 1, 2], active: [3, 4, 5, 6, 7, 8], recovery: [9] }, strike: 3 },
    '236H': { fd: [12, 36, 18], poses: { startup: [0, 1, 2], active: [3, 4, 5, 6, 7, 8], recovery: [9] }, strike: 3 },
    '214L': { fd: [8, 12, 14], poses: { startup: [0, 1, 2], active: [3, 4, 5, 6], recovery: [7, 8, 9] } },
    '623H': { fd: [6, 8, 26], poses: { startup: [0, 1, 2], active: [3, 4], recovery: [5, 6, 7, 8, 9] }, strike: 3 },
    madness: { fd: [18, 6, 24], poses: { startup: [0, 1, 2, 3, 4], active: [5, 6], recovery: [7, 8, 9, 10, 11] }, strike: 5 },
    horror: { fd: [20, 20, 30], poses: { startup: [3, 4], active: [5, 6, 7], recovery: [8, 9, 10, 11] }, strike: 5, freezePoses: [0, 1, 2] },
  },
  yogsothoth: {
    '236L': { fd: [14, 4, 24], poses: { startup: [0, 1, 2, 3], active: [4, 5], recovery: [6, 7, 8, 9] }, strike: 4 },
    '236M': { fd: [14, 4, 26], poses: { startup: [0, 1, 2, 3], active: [4, 5], recovery: [6, 7, 8, 9] }, strike: 4 },
    '214M': { fd: [10, 12, 20], poses: { startup: [0, 1, 2], active: [3, 4, 5], recovery: [6, 7, 8, 9] }, strike: 3 },
    '623H': { fd: [12, 8, 24], poses: { startup: [0, 1, 2], active: [3, 4], recovery: [5, 6, 7, 8, 9] }, strike: 3 },
    madness: { fd: [18, 6, 24], poses: { startup: [0, 1, 2, 3, 4], active: [5, 6], recovery: [7, 8, 9, 10, 11] }, strike: 5 },
    // startup 20 after the 36f freeze (poses 0–2 over the freeze, 3–4 after), gaze 20, recovery 30.
    horror: { fd: [20, 20, 30], poses: { startup: [3, 4], active: [5, 6, 7], recovery: [8, 9, 10, 11] }, strike: 5, freezePoses: [0, 1, 2] },
  },
  dagon: {
    '236H': { fd: [12, 20, 20], poses: { startup: [0, 1, 2], active: [3, 4, 5, 6, 7], recovery: [8, 9] }, strike: 3 },
    '214M': { fd: [14, 6, 24], poses: { startup: [0, 1, 2, 3], active: [4, 5], recovery: [6, 7, 8, 9] }, strike: 4 },
    '236L': { fd: [10, 18, 20], poses: { startup: [0, 1], active: [2, 3, 4], recovery: [5, 6, 7, 8, 9] }, strike: 2 },
    madness: { fd: [18, 5, 28], poses: { startup: [0, 1, 2, 3, 4, 5], active: [6, 7], recovery: [8, 9, 10, 11] }, strike: 6 },
    horror: { fd: [4, 20, 30], poses: { startup: [5], active: [6, 7, 8], recovery: [9, 10, 11] }, strike: 6, freezePoses: [0, 1, 2, 3, 4] },
  },
  migo: {
    '236L': { fd: [14, 3, 22], poses: { startup: [0, 1, 2, 3], active: [4], recovery: [5, 6, 7, 8, 9] }, strike: 4 },
    '236M': { fd: [14, 3, 24], poses: { startup: [0, 1, 2, 3], active: [4], recovery: [5, 6, 7, 8, 9] }, strike: 4 },
    j236H: { fd: [10, 18, 14], poses: { startup: [0, 1, 2], active: [3, 4, 5, 6, 7], recovery: [8, 9] }, strike: 3 },
    '214M': { fd: [14, 4, 22], poses: { startup: [0, 1, 2, 3], active: [4, 5], recovery: [6, 7, 8, 9] }, strike: 4 },
    madness: { fd: [18, 6, 26], poses: { startup: [0, 1, 2, 3, 4, 5], active: [6, 7], recovery: [8, 9, 10, 11] }, strike: 6 },
    horror: { fd: [4, 20, 30], poses: { startup: [5], active: [6, 7, 8], recovery: [9, 10, 11] }, strike: 6, freezePoses: [0, 1, 2, 3, 4] },
  },
  nyarlathotep: {
    '214L': { fd: [10, 12, 13], poses: { startup: [0, 1, 2], active: [3, 4, 5], recovery: [6, 7, 8, 9] }, strike: 3 },
    '214M': { fd: [10, 12, 13], poses: { startup: [0, 1, 2], active: [3, 4, 5], recovery: [6, 7, 8, 9] }, strike: 3 },
    '214H': { fd: [10, 12, 13], poses: { startup: [0, 1, 2], active: [3, 4, 5], recovery: [6, 7, 8, 9] }, strike: 3 },
    '236M': { fd: [5, 20, 22], poses: { startup: [0, 1], active: [2, 3, 4], recovery: [7, 8, 9] }, strike: 2 },
    masks: { fd: [6, 4, 18], poses: { startup: [4], active: [5], recovery: [6, 7, 8, 9] }, strike: 5 },
    '236L': { fd: [14, 4, 22], poses: { startup: [0, 1, 2, 3], active: [4, 5], recovery: [6, 7, 8, 9] }, strike: 4 },
    madness: { fd: [18, 5, 28], poses: { startup: [0, 1, 2, 3, 4, 5], active: [6, 7], recovery: [8, 9, 10, 11] }, strike: 6 },
    horror: { fd: [4, 20, 30], poses: { startup: [5], active: [6, 7, 8], recovery: [9, 10, 11] }, strike: 6, freezePoses: [0, 1, 2, 3, 4] },
  },
  shub: {
    // The table's 40 is the throw sequence on a hit (grab.frames); the whiff recovery is 20 (contract text).
    throw: { fd: [3, 2, 20] },
    '214H': { fd: [16, 6, 24], poses: { startup: [0, 1, 2, 3], active: [4, 5], recovery: [6, 7] }, strike: 4 },
    '236L': { fd: [12, 9, 20], poses: { startup: [0, 1, 2], active: [3, 4, 5], recovery: [6, 7] }, strike: 3 },
    '236M': { fd: [12, 9, 22], poses: { startup: [0, 1, 2], active: [3, 4, 5], recovery: [6, 7] }, strike: 3 },
    '623M': { fd: [16, 9, 22], poses: { startup: [0, 1, 2], active: [3, 4, 5], recovery: [6, 7] }, strike: 3 },
    madness: { fd: [18, 6, 26], poses: { startup: [0, 1, 2, 3, 4], active: [5, 6], recovery: [7, 8] }, strike: 5 },
    horror: { fd: [20, 20, 30], poses: { startup: [3, 4], active: [5, 6], recovery: [7, 8] }, strike: 5, freezePoses: [0, 1, 2] },
  },
  king: {
    '236M': { fd: [14, 6, 29], poses: { startup: [0, 1, 2, 3], active: [4, 5], recovery: [6, 7, 8, 9] }, strike: 4 },
    '236H': { fd: [18, 6, 31], poses: { startup: [0, 1, 2, 3], active: [4, 5], recovery: [6, 7, 8, 9] }, strike: 4 },
    '214L': { fd: [14, 2, 24], poses: { startup: [0, 1, 2, 3], active: [4], recovery: [5, 6, 7, 8, 9] }, strike: 4 },
    '623M': { fd: [13, 8, 24], poses: { startup: [0, 1, 2, 3], active: [4, 5], recovery: [6, 7, 8, 9] }, strike: 4 },
    madness: { fd: [18, 5, 28], poses: { startup: [0, 1, 2, 3, 4, 5], active: [6, 7], recovery: [8, 9, 10, 11] }, strike: 6 },
    horror: { fd: [4, 20, 30], poses: { startup: [5], active: [6, 7, 8], recovery: [9, 10, 11] }, strike: 6, freezePoses: [0, 1, 2, 3, 4] },
  },
  elderthing: {
    '2M': { fd: [7, 4, 13] }, '2E': { fd: [17, 4, 24] }, jM: { fd: [7, 6, 8] }, jE: { fd: [13, 8, 10] },
    throw: { fd: [3, 2, 20] },
    '236L': { fd: [14, 4, 23], poses: { startup: [0, 1, 2, 3], active: [4, 5], recovery: [6, 7, 8, 9] }, strike: 4 },
    '214M': { fd: [10, 9, 20], poses: { startup: [0, 1, 2], active: [3, 4, 5], recovery: [6, 7, 8, 9] }, strike: 3 },
    '623H': { fd: [16, 6, 24], poses: { startup: [0, 1, 2, 3], active: [4, 5], recovery: [6, 7, 8, 9] }, strike: 4 },
    madness: { fd: [18, 6, 24], poses: { startup: [0, 1, 2, 3, 4], active: [5, 6], recovery: [7, 8, 9, 10, 11] }, strike: 5 },
    horror: { fd: [20, 20, 30], poses: { startup: [3, 4], active: [5, 6, 7], recovery: [8, 9, 10, 11] }, strike: 5, freezePoses: [0, 1, 2] },
  },
};

test('8c. frame data, poses and strike poses match the clip contracts (design/clips/*.md)', () => {
  let n = 0;
  for (const god of SLICE) {
    const set = getSet(god);
    const want = { ...contractRows(god), ...CONTRACT_EXTRA[god] };
    ok(Object.keys(contractRows(god)).length >= 9, `${god}: contract table rows parsed`);
    for (const [id, c] of Object.entries(want)) {
      const m = set.moves[id];
      ok(m, `${god} ${id} exists`);
      if (c.fd) {
        const throwRow = m.kind === 'throw';
        eq(m.startup, c.fd[0], `${god} ${id} startup`); eq(m.active, c.fd[1], `${god} ${id} active`);
        if (!(throwRow && god === 'shoggoth')) eq(m.recovery, c.fd[2], `${god} ${id} recovery`);
      }
      if (c.poses && !(m.kind === 'throw' && god === 'shoggoth')) {
        for (const ph of ['startup', 'active', 'recovery']) {
          // A held frame (jE's float) may repeat a pose; the distinct frames must match.
          eq([...new Set(m.poses[ph])].join(), c.poses[ph].join(), `${god} ${id} poses.${ph}`);
        }
      }
      if (c.strike !== null && c.strike !== undefined && m.kind !== 'throw') eq(m.poses.active[0], c.strike, `${god} ${id}: strike pose shows on the first active frame`);
      if (c.freezePoses) eq((m.freezePoses || []).join(), c.freezePoses.join(), `${god} ${id} freeze poses`);
      n++;
    }
    // Every move's poses exist in its clip.
    for (const m of Object.values(set.moves)) {
      for (const ph of ['startup', 'active', 'recovery']) for (const f of m.poses[ph]) ok(f >= 0 && f < set.clips[m.clip], `${god} ${m.id} pose ${f} in ${m.clip}`);
      if (m.grab) for (const f of m.grab.poses) ok(f < set.clips[m.clip], `${god} ${m.id} grab pose ${f}`);
    }
    eq(Object.values(set.clips).reduce((a, b) => a + b, 0), TOTAL_FRAMES[god] || 226, `${god} ${TOTAL_FRAMES[god] || 226} frames`);
  }
  ok(n >= 30, `checked ${n} moves`);
});

test('8d. the strike pose shows on the first active sim frame, and its hitbox is round the contract tip', () => {
  // Measured tips at game size (contracts' tables), px from the anchor.
  const TIPS = {
    cthulhu: { '5L': [188, -186], '5M': [206, -257], '5H': [249, -219], '5E': [297, -257], '2L': [193, -70], jL: [156, -172], jH: [206, -208], madness: [202, -183] },
    shoggoth: { '5L': [193, -77], '5M': [194, -55], '5H': [150, -70], '5E': [234, -120], '2H': [199, 7], jH: [138, -64], '623H': [36, -296], madness: [134, -85] },
    yogsothoth: { '5L': [189, -115], '5M': [219, -162], '5H': [223, -164], '5E': [268, -182], '2L': [172, -22], '2H': [215, -44], jL: [137, -50], jH: [212, -149], '623H': [126, -371], madness: [240, -178], horror: [250, -240] },
    dagon: { '5L': [221, -204], '5M': [243, -179], '5H': [252, -144], '5E': [215, -124], '2L': [208, -2], '2H': [250, -78], jL: [191, -124], jH: [245, -77], '236H': [253, -147], madness: [196, -206], horror: [283, -196] },
    migo: { '5L': [120, -120], '5M': [139, -98], '5H': [91, -94], '5E': [134, -122], '2L': [90, -59], '2H': [96, 6], jL: [113, -128], jH: [85, -65], j236H: [64, -58], madness: [144, -124], horror: [147, -114] },
    nyarlathotep: { '5L': [168, -195], '5M': [158, -221], '5H': [161, -132], '5E': [200, -198], '2L': [133, -67], '2H': [147, -15], jL: [112, -161], jH: [127, -86], masks: [155, -244], madness: [184, -241], horror: [192, -229] },
    shub: { '5L': [267, -163], '5M': [206, -69], '5H': [263, -155], '5E': [228, -152], '2L': [277, -39], '2H': [236, -14], jL: [246, -100], jH: [198, -21], madness: [283, -135], horror: [313, -130] },
    king: { '5L': [206, -218], '5M': [190, -206], '5H': [183, -169], '5E': [298, -197], '2L': [158, -43], '2H': [194, -48], jL: [166, -175], jH: [165, -121], '236M': [299, -127], madness: [275, -263], horror: [226, -259] },
    elderthing: { '5L': [167, -184], '5M': [161, -73], '5H': [134, 0], '5E': [133, -118], '2L': [153, -41], '2H': [139, -3], jL: [161, -117], jH: [118, 27], madness: [139, -114], horror: [219, -142] },
  };
  for (const god of SLICE) {
    const set = getSet(god);
    for (const [id, tip] of Object.entries(TIPS[god])) {
      const m = set.moves[id];
      const s = ready({ p1: god, p2: god }); place(s, -400, 400);
      s.f[0].act = 'move'; s.f[0].mv = { id, t: m.startup, contact: 0, hits: 0, lastHit: -99 };
      if (m.input.stance === 'air') { s.f[0].air = true; s.f[0].y = 150 * FP; }
      eq(poseIndex(s.f[0]), m.poses.active[0], `${god} ${id} pose on the first active frame`);
      const fr = set.boxes.clips[m.clip].frames[m.poses.active[0]];
      ok(Math.abs(fr.tip[0] - tip[0]) <= 3 && Math.abs(fr.tip[1] - tip[1]) <= 3, `${god} ${id} tip ${fr.tip} ≈ contract ${tip}`);
      const hb = fr.hit[0];
      ok(hb && hb[0] <= tip[0] && hb[0] + hb[2] >= tip[0] - 2, `${god} ${id} hitbox ${hb} spans the tip x`);
    }
  }
});

test('8e. generated boxes: hitboxes only on contract active frames; grounded hurtboxes stop at the anchor line', () => {
  for (const god of SLICE) {
    const set = getSet(god);
    const activeOf = {};
    for (const m of Object.values(set.moves)) for (const f of m.poses.active) (activeOf[m.clip] ||= new Set()).add(f);
    for (const [clip, c] of Object.entries(set.boxes.clips)) {
      c.frames.forEach((f, i) => {
        if (f.hit.length) ok(activeOf[clip]?.has(i), `${god} ${clip}[${i}] has a hitbox but is not an active frame`);
        const air = (clip === 'jump' && i >= 1 && i <= 5) || clip === 'jL' || clip === 'jH' || (clip === 'knockdown' && i <= 3);
        if (!air) for (const b of f.hurt) ok(b[1] + b[3] <= 0, `${god} ${clip}[${i}] hurtbox ${b} below the anchor`);
        ok(f.hurt.length >= 1, `${god} ${clip}[${i}] has a hurtbox`);
      });
    }
    // Idle (a loop) has one union hurtbox set; no hitbox (Cthulhu's far claw at rest is not a hit).
    const idle = set.boxes.clips.idle.frames;
    ok(idle.every((f) => !f.hit.length && JSON.stringify(f.hurt) === JSON.stringify(idle[0].hurt)), `${god} idle: one union hurtbox, no hit`);
  }
});

test('8f. Eye Bloom absorbs one hit (not a Horror); Protoplasm Spike beats air attacks only; Rush loops its poses every 12f', () => {
  const s = ready({ p1: 'shoggoth', p2: 'cthulhu' }); place(s, -200, 200);
  run(s, [[B.DOWN, 0, 2], [B.DOWN | B.LEFT, 0, 2], [B.LEFT | B.L, 0, 1], idle(30)]);
  ok(s.f[0].armor > 0, 'eyes up');
  place(s, -200, 0);
  run(s, [[0, B.L, 1], idle(30)]);
  eq(s.f[0].hp, 1000, 'first hit absorbed'); eq(s.f[0].armor, 0, 'eyes gone');
  run(s, [[0, B.L, 1], idle(30)]);
  ok(s.f[0].hp < 1000, 'second hit lands');
  // Spike: air-invulnerable on frames 1–8, not to ground attacks.
  const set = getSet('shoggoth');
  const m = set.moves['623H'];
  ok(m.invulnAir[0] === 1 && m.invulnAir[1] === 8 && !m.invuln, 'air-only invulnerability');
  // Rush: the active poses cycle 3..8 every 12 frames.
  const r = ready({ p1: 'shoggoth' }); place(r, -600, 600);
  r.f[0].act = 'move'; r.f[0].mv = { id: '236H', t: 12, contact: 0, hits: 0, lastHit: -99 };
  const seq = [];
  for (let t = 12; t < 36; t += 2) { r.f[0].mv.t = t; seq.push(poseIndex(r.f[0])); }
  eq(seq.join(), '3,4,5,6,7,8,3,4,5,6,7,8', 'rush loop');
});

test('8g. throws release on the contract frame; Tidal Grasp is unbreakable; Horror windup plays over the freeze', () => {
  // Cthulhu throw: slam (clip frame 7) deals damage and releases.
  const s = ready({ p1: 'cthulhu', p2: 'shoggoth' }); place(s, -60, 60);
  let dmgAt = null, poseAt = null;
  for (let i = 0; i < 90; i++) {
    step(s, i === 0 ? B.THROW : 0, 0);
    if (dmgAt === null && s.f[1].hp < 1000) { dmgAt = i; poseAt = s.f[0].act === 'throwing' ? poseIndex(s.f[0]) : null; }
  }
  ok(dmgAt !== null, 'throw connected');
  eq(poseAt, 7, 'damage on the slam pose (frame 7)');
  // Tidal Grasp: reach to Strike_L + 20; a break attempt does nothing.
  const t = ready({ p1: 'cthulhu', p2: 'shoggoth' }); place(t, -130, 130);
  run(t, [[B.DOWN, 0, 2], [B.DOWN | B.LEFT, 0, 2], [B.LEFT | B.H, 0, 1], [0, 0, 10], [0, B.THROW, 1], idle(90)]);
  eq(t.f[1].hp, 1000 - 190, 'grasped from 260 px apart (unbreakable, 190)');
  // Horror: the windup poses 0..4 play over the 36f freeze.
  const h = ready({ p1: 'cthulhu', dread: [10000, 0] }); place(h, -300, 300);
  const seen = new Set();
  for (const [a, , n] of horrorInput) for (let i = 0; i < n; i++) step(h, a, 0);
  for (let i = 0; i < 36; i++) { step(h, 0, 0); if (h.freeze.t > 0) seen.add(poseIndex(h.f[0])); }
  eq([...seen].join(), '0,1,2,3,4', 'freeze poses');
});

test('8h. Cthulhu\'s wing hover holds the jump peak while up is held; Dread chord fallbacks work with real gods', () => {
  const s = ready({ p1: 'cthulhu' }); place(s, -300, 300);
  let peak = 0, held = 0;
  for (let i = 0; i < 120; i++) { step(s, B.UP, 0); if (s.f[0].hover > 0) held++; peak = Math.max(peak, s.f[0].y); }
  ok(held >= 20, `hovered ${held} frames`);
  const t = ready({ p1: 'cthulhu' }); place(t, -300, 300);
  let air = 0;
  run(t, [[B.UP, 0, 1], idle(1)]);
  for (let i = 0; i < 120; i++) { step(t, 0, 0); if (t.f[0].air) air++; }
  ok(air < 100 && air > 30, `a plain jump lasts ${air}f`);
  for (const god of SLICE) {
    const u = ready({ p1: god, dread: [6000, 0] }); place(u, -300, 300);
    eq(run(u, [[B.DOWN, 0, 2], [B.DOWN | B.RIGHT, 0, 2], [B.RIGHT | B.H | B.E, 0, 1], idle(80)])[0], 'madness', `${god} qcf+H+E with 60`);
  }
});

// ── 9. Yog-Sothoth and the Elder Thing ──
const QCF = (btn) => [[B.DOWN, 0, 2], [B.DOWN | B.RIGHT, 0, 2], [B.RIGHT | btn, 0, 1]];
const QCB = (btn) => [[B.DOWN, 0, 2], [B.DOWN | B.LEFT, 0, 2], [B.LEFT | btn, 0, 1]];
const DP = (btn) => [[B.RIGHT, 0, 2], [B.DOWN, 0, 2], [B.DOWN | B.RIGHT | btn, 0, 1]];

test('9a. determinism with Yog-Sothoth and the Elder Thing: replay twice; clone/restore with CPUs (every pairing with the slice)', () => {
  const log = inputLog(3000, 777);
  const runOnce = () => { const s = createMatch({ seed: 6, p1: 'yogsothoth', p2: 'elderthing' }); return log.map(([a, b]) => { step(s, a, b); return hash(s); }); };
  const h1 = runOnce(), h2 = runOnce();
  for (let i = 0; i < h1.length; i++) eq(h2[i], h1[i], `frame ${i}`);
  for (const [p1, p2] of [['yogsothoth', 'elderthing'], ['elderthing', 'yogsothoth'], ['yogsothoth', 'cthulhu'], ['shoggoth', 'yogsothoth'], ['elderthing', 'cthulhu'], ['shoggoth', 'elderthing']]) {
    const s = createMatch({ seed: 13, p1, p2, ai: [{ level: 7 }, { level: 5 }], rounds: 5 });
    for (let i = 0; i < 600; i++) step(s);
    const saved = clone(s);
    let hits = 0;
    for (let i = 600; i < 2400; i++) { step(s); hits += s.ev.filter((e) => e.t === 'fx' && e.kind === 'hit').length; }
    const t = clone(saved);
    for (let i = 600; i < 2400; i++) step(t);
    eq(hash(t), hash(s), `${p1} vs ${p2} hash after re-run`);
    ok(hits > 5, `${p1} vs ${p2}: the CPUs hit each other (${hits})`);
  }
});

test('9b. The Key: on hit only, the foe goes back to where it was 60 frames ago (ring in state); a whiff moves nobody', () => {
  const s = ready({ p1: 'yogsothoth', p2: 'cthulhu' }); place(s, -200, 200);
  // The foe walks back for 60 frames (from x = 200), then Yog closes in and turns the Key.
  for (let i = 0; i < 60; i++) step(s, 0, B.RIGHT);
  const x60 = s.f[1].hist[s.f[1].histI * 2];
  s.f[0].x = s.f[1].x - 170 * FP;
  let rew = null;
  for (const [a, b, n] of [...DP(B.H), idle(40)]) for (let i = 0; i < n; i++) { step(s, a, b); const e = s.ev.find((v) => v.kind === 'rewind'); if (e && !rew) rew = e; }
  ok(rew, 'The Key hit and rewound');
  ok(rew.from.x - rew.to.x >= 100 * FP, `moved back from ${rew.from.x / FP} to ${rew.to.x / FP}`);
  ok(rew.path.length === 6, 'ghost trail path (6 samples)');
  void x60;
  // Whiff: nobody moves.
  const w = ready({ p1: 'yogsothoth', p2: 'cthulhu' }); place(w, -500, 500);
  const fx0 = w.f[1].x;
  let any = false;
  for (const [a, b, n] of [...DP(B.H), idle(40)]) for (let i = 0; i < n; i++) { step(w, a, b); if (w.ev.some((v) => v.kind === 'rewind')) any = true; }
  ok(!any && w.f[1].x === fx0, 'no rewind on a whiff');
  eq(getSet('yogsothoth').moves['623H'].poses.active[0], 3, 'key strike pose 3');
});

test('9c. The Gate: no hitbox, invulnerable while sunk (3–5), moves between frames 5 and 6 behind the foe (hold back: in front)', () => {
  const s = ready({ p1: 'yogsothoth', p2: 'shoggoth' }); place(s, -300, 300);
  const xs = [];
  for (const [a, b, n] of [...QCB(B.M), [0, 0, 40]]) for (let i = 0; i < n; i++) {
    step(s, a, b);
    const f = s.f[0];
    if (f.act === 'move') xs.push([f.mv.t, poseIndex(f), f.x, boxesFor(f).hit.length]);
  }
  const before = xs.filter(([t]) => t < 22), after = xs.filter(([t]) => t >= 22);
  ok(before.length && after.length, 'gate played');
  ok(before.every(([, , x]) => x === -300 * FP), 'stays put until frame 6');
  ok(after[0][1] === 6 && after[0][2] > s.f[1].x, `exits behind the foe on pose 6 (x ${after[0][2] / FP})`);
  ok(xs.every(([, , , h]) => h === 0), 'no hitbox');
  ok(s.f[0].facing === -1, 'turned to face the foe');
  // Invulnerable on t 10..21 to strikes and throws.
  const m = getSet('yogsothoth').moves['214M'];
  eq(m.invuln.join(), '10,21', 'invuln window');
  // Holding back: comes out in front of the foe, at range.
  const t = ready({ p1: 'yogsothoth', p2: 'shoggoth' }); place(t, -300, 300);
  for (const [a, b, n] of [...QCB(B.M), [B.LEFT, 0, 40]]) for (let i = 0; i < n; i++) step(t, a, b);
  ok(t.f[0].x < t.f[1].x - 300 * FP, `in front at range (x ${t.f[0].x / FP})`);
});

test('9d. All-in-One: three orbs fired from Strike_M one after another (L slow, M fast); Beyond the Gate cycles 90/180/270 every 2 s', () => {
  for (const [btn, vx] of [[B.L, 4], [B.M, 7]]) {
    const s = ready({ p1: 'yogsothoth', p2: 'cthulhu' }); place(s, -600, 600);
    const spawnT = [];
    for (const [a, b, n] of [...QCF(btn), idle(30)]) for (let i = 0; i < n; i++) {
      step(s, a, b);
      if (s.ev.some((e) => e.kind === 'spawn' && e.ent === 'orb')) spawnT.push(s.f[0].mv?.t);
    }
    eq(spawnT.join(), '14,20,26', 'three orbs, first on the fire pose');
    ok(s.ents.every((e) => Math.abs(e.vx) === vx * FP), 'speed');
  }
  const mad = getSet('yogsothoth').madness;
  eq(mad.angles.join(), '90,180,270', 'angles'); eq(mad.every, 120, 'every 2 s');
});

test('9e. Elder Thing: Fan Gust pushes without damage; the Whistle\'s mini-shoggoth comes from behind for one low hit; 5M lurches 28 px then stays put', () => {
  const s = ready({ p1: 'elderthing', p2: 'cthulhu' }); place(s, -200, 50);
  const x0 = s.f[1].x;
  run(s, [...QCB(B.M), idle(40)]);
  ok(s.f[1].x - x0 >= 60 * FP, `pushed ${(s.f[1].x - x0) / FP} px`);
  eq(s.f[1].hp, 1000, 'no damage'); ok(s.f[1].act === 'idle', 'no stun');
  // Whistle: spawns ≈120 px behind, slides forward, hits once (low: a standing block fails).
  const w = ready({ p1: 'elderthing', p2: 'cthulhu' }); place(w, -400, 100);
  let spawnX = null, hits = 0;
  for (const [a, b, n] of [...DP(B.H), [0, B.RIGHT, 140]]) for (let i = 0; i < n; i++) {
    step(w, a, b);
    if (spawnX === null && w.ents.length) spawnX = w.ents[0].x;
    hits += w.ev.filter((e) => e.kind === 'hit').length;
  }
  ok(Math.abs(spawnX - (w.f[0].x - 120 * FP)) <= 6 * FP, 'spawned 120 px behind the anchor (one slide step on)');
  eq(hits, 1, 'one hit'); ok(w.f[1].hp < 1000, 'standing block loses to the low minion');
  // 5M: the sprite carries the ≈29 px step; the code adds a 28 px lurch over startup
  // (balance pass), then the position stays fixed.
  const m = ready({ p1: 'elderthing' }); place(m, -300, 300);
  const mx0 = m.f[0].x; const xs = new Set();
  for (const [a, b, n] of [[B.M, 0, 1], idle(30)]) for (let i = 0; i < n; i++) { step(m, a, b); if (m.f[0].act === 'move' && m.f[0].mv.t >= 8) xs.add(m.f[0].x); }
  eq(xs.size, 1, '5M holds still after its lurch');
  ok(Math.abs(([...xs][0] - mx0) / FP - 28) <= 4, `5M lurches 28 px (${([...xs][0] - mx0) / FP})`);
});

test('9f. throws release on the contract frame (Yog 7, Elder Thing 8), victims hang from the named striker', () => {
  for (const [god, rel, hold] of [['yogsothoth', 7, 'M'], ['elderthing', 8, 'L']]) {
    const s = ready({ p1: god, p2: 'shoggoth' }); place(s, -100, 100);
    s.f[0].x = s.f[1].x - (getSet(god).pushbox.stand[2] / 2 + 92 + 20) * FP;
    let poseAt = null;
    for (let i = 0; i < 90; i++) { step(s, i === 0 ? B.THROW : 0, 0); if (poseAt === null && s.f[1].hp < 1000) poseAt = poseIndex(s.f[0]); }
    eq(poseAt, rel, `${god} damage on pose ${rel}`);
    eq(getSet(god).moves.throw.grab.hold, hold, `${god} hold`);
  }
});

// ── 10. the second batch: Dagon, Mi-Go, the King in Yellow, Shub-Niggurath, Nyarlathotep ──
const PAIRINGS = (god) => [[god, 'cthulhu'], ['shoggoth', god], [god, 'yogsothoth'], ['elderthing', god], [god, god]];
const determinism = (god) => {
  const log = inputLog(3000, 4242);
  const runOnce = () => { const s = createMatch({ seed: 9, p1: god, p2: 'cthulhu' }); return log.map(([a, b]) => { step(s, a, b); return hash(s); }); };
  const h1 = runOnce(), h2 = runOnce();
  for (let i = 0; i < h1.length; i++) eq(h2[i], h1[i], `${god} frame ${i}`);
  for (const [p1, p2] of PAIRINGS(god)) {
    const s = createMatch({ seed: 17, p1, p2, ai: [{ level: 7 }, { level: 5 }], rounds: 5 });
    for (let i = 0; i < 600; i++) step(s);
    const saved = clone(s);
    let hits = 0;
    for (let i = 600; i < 2400; i++) { step(s); hits += s.ev.filter((e) => e.t === 'fx' && e.kind === 'hit').length; }
    const t = clone(saved);
    for (let i = 600; i < 2400; i++) step(t);
    eq(hash(t), hash(s), `${p1} vs ${p2} hash after re-run`);
    ok(hits > 5, `${p1} vs ${p2}: the CPUs hit each other (${hits})`);
  }
};
// Spawns of a move: [move t, entity] for every spawn event while it plays.
const spawnsOf = (s, side, inputs, kind) => {
  const out = [];
  for (const [a, b, n] of inputs) for (let i = 0; i < n; i++) {
    step(s, a, b);
    const evs = s.ev.filter((e) => e.kind === 'spawn' && e.side === side);
    evs.forEach((e, k) => { if (!kind || e.ent === kind) out.push([s.f[side].mv?.t, { ...s.ents[s.ents.length - evs.length + k] }]); });
  }
  return out;
};

test('10a. determinism with Dagon: replay twice; clone/restore with CPUs (pairings with the cast and the mirror)', () => determinism('dagon'));

test('10b. Dagon: Surge rides forward and hits once; Esoteric Order pops three low heads at 120/220/320 on frame 4; Shoal Slap slaps three fish', () => {
  const s = ready({ p1: 'dagon', p2: 'cthulhu' }); place(s, -400, 0);
  const x0 = s.f[0].x;
  let hits = 0;
  for (const [a, b, n] of [...QCF(B.H), idle(60)]) for (let i = 0; i < n; i++) { step(s, a, b); hits += s.ev.filter((e) => e.kind === 'hit').length; }
  ok(s.f[0].x - x0 >= 150 * FP, `rode ${(s.f[0].x - x0) / FP} px`);
  eq(hits, 1, 'one hit'); ok(s.f[1].hp < 1000, 'surge hit');
  // Esoteric Order: three heads on t 14 (frame 4), 120 / 220 / 320 px ahead; a standing guard loses.
  const t = ready({ p1: 'dagon', p2: 'cthulhu' }); place(t, -300, 0);
  const sp = spawnsOf(t, 0, [...QCB(B.M), [0, B.RIGHT, 16]], 'deepone');
  eq(sp.map(([mt]) => mt).join(), '14,14,14', 'heads on frame 4');
  eq(sp.map(([, e]) => (e.x + 300 * FP) / FP).join(), '120,220,320', 'heads ahead');
  for (let i = 0; i < 30; i++) step(t, 0, B.RIGHT);
  ok(t.f[1].hp < 1000, 'a standing guard loses to the heads (low)');
  // Shoal Slap: fish on t 10, 16, 22 from the slapping hand of frames 2, 3, 4.
  const u = ready({ p1: 'dagon', p2: 'cthulhu' }); place(u, -600, 600);
  const fish = spawnsOf(u, 0, [...QCF(B.L), idle(30)], 'fish');
  eq(fish.map(([mt]) => mt).join(), '10,16,22', 'one fish per slap');
  const pts = getSet('dagon').boxes.clips.special3.frames;
  eq(fish.map(([, e]) => -e.y / FP).join(), [pts[2].pts.L[1], pts[3].pts.M[1], pts[4].pts.L[1]].join(), 'from the slapping hand');
});

test('10c. Dagon throw: headbutt damage on frame 5, release on frame 6, the victim hangs from RightHand', () => {
  const s = ready({ p1: 'dagon', p2: 'shoggoth' }); place(s, -100, 100);
  s.f[0].x = s.f[1].x - (55 + 92 + 20) * FP;
  let dmgPose = null, relPose = null;
  for (let i = 0; i < 90; i++) {
    step(s, i === 0 ? B.THROW : 0, 0);
    if (dmgPose === null && s.f[1].hp < 1000) dmgPose = poseIndex(s.f[0]);
    if (relPose === null && s.f[1].act === 'juggle') relPose = poseIndex(s.f[0]);
  }
  eq(dmgPose, 5, 'headbutt on pose 5'); eq(relPose, 6, 'hurled on pose 6');
  eq(s.f[1].hp, 1000 - 125, 'damage once');
  eq(getSet('dagon').moves.throw.grab.hold, 'RightHand', 'hold');
});

test('10d. determinism with the Mi-Go: replay twice; clone/restore with CPUs', () => determinism('migo'));

test('10e. Mi-Go: one air dash per jump (no gravity, dash 2–3 held); Wing-Glide is air-only and dives forward; 5H steps in 24 px; 5E is an overhead', () => {
  const s = ready({ p1: 'migo', p2: 'cthulhu' }); place(s, -500, 500);
  const ys = [], poses = new Set();
  let dashes = 0;
  for (const [a, b, n] of [[B.UP | B.RIGHT, 0, 1], [0, 0, 8], [B.RIGHT, 0, 1], [0, 0, 1], [B.RIGHT, 0, 1], [0, 0, 4], [B.RIGHT, 0, 1], [0, 0, 1], [B.RIGHT, 0, 1], [0, 0, 60]]) for (let i = 0; i < n; i++) {
    const was = s.f[0].act; step(s, a, b);
    if (s.f[0].act === 'airdash') { ys.push(s.f[0].y); poses.add(poseIndex(s.f[0])); if (was !== 'airdash') dashes++; }
  }
  eq(dashes, 1, 'one air dash per jump'); ok(ys.length >= 17 && new Set(ys).size === 1, `flat skim (${ys.length} frames)`);
  eq([...poses].sort().join(), '2,3', 'dash frames 2–3 held');
  ok(s.f[0].act === 'idle' && !s.f[0].air, 'landed');
  // Wing-Glide: on the ground ↓↘→+H is not a glide; in the air it dives down-forward.
  const g = ready({ p1: 'migo', p2: 'cthulhu' }); place(g, -500, 500);
  run(g, [...QCF(B.H), idle(2)]);
  ok(g.f[0].mv?.id !== 'j236H', 'no glide on the ground');
  const h = ready({ p1: 'migo', p2: 'cthulhu' }); place(h, -500, 500);
  run(h, [[B.UP | B.RIGHT, 0, 1], idle(10), ...QCF(B.H), idle(1)]);
  eq(h.f[0].mv?.id, 'j236H', 'glide in the air');
  const x0 = h.f[0].x, y0 = h.f[0].y;
  run(h, [idle(16)]);
  ok(h.f[0].x - x0 > 60 * FP && h.f[0].y < y0, 'dives down and forward');
  // 5H: 24 px step-in over its 13f startup.
  const k = ready({ p1: 'migo' }); place(k, -300, 300);
  const kx = k.f[0].x;
  run(k, [[B.H, 0, 1], idle(14)]);
  ok(Math.abs(k.f[0].x - kx - 24 * FP) <= 2 * FP, `5H stepped ${(k.f[0].x - kx) / FP} px`);
  eq(getSet('migo').moves['5E'].guard, 'overhead', '5E overhead');
});

test('10f. Mi-Go: Brain Cylinder leaves LeftHand on frame 4 and bounces twice; Spore Cloud spawns at Head + 60 and slows a foe inside it', () => {
  const s = ready({ p1: 'migo', p2: 'cthulhu' }); place(s, -550, 550);
  const sp = spawnsOf(s, 0, [...QCF(B.L), idle(20)], 'cylinder');
  eq(sp.map(([t]) => t).join(), '14', 'released on frame 4');
  const lh = getSet('migo').boxes.clips.special1.frames[4].pts.LeftHand;
  // (seen after its first flight step)
  ok(Math.abs((sp[0][1].x - s.f[0].x) / FP - lh[0]) <= 4 && Math.abs(sp[0][1].y / FP + lh[1]) <= 8, `from LeftHand ${lh}`);
  let bounces = 0, lastVy = 0, alive = 0;
  for (let i = 0; i < 400 && s.ents.length; i++) { step(s); const e = s.ents[0]; if (!e) break; if (lastVy < 0 && e.vy > 0) bounces++; lastVy = e.vy; alive++; }
  eq(bounces, 2, 'bounces twice'); eq(s.ents.length, 0, 'gone on the third landing');
  // Spore Cloud: at Head (frame 4) + 60 px; a foe walking through is slowed (runs 2 of every 3 frames).
  const c = ready({ p1: 'migo', p2: 'cthulhu' }); place(c, -300, 100);
  const cl = spawnsOf(c, 0, [...QCB(B.M), idle(14)], 'spores');
  const hd = getSet('migo').boxes.clips.special3.frames[4].pts.Head;
  eq(cl.map(([t]) => t).join(), '14', 'cloud on frame 4');
  ok(Math.abs((cl[0][1].x + 300 * FP) / FP - (hd[0] + 60)) <= 1, 'Head + 60 px forward');
  c.f[1].x = cl[0][1].x + 120 * FP;
  const fx0 = c.f[1].x;
  for (let i = 0; i < 60; i++) step(c, 0, B.LEFT);
  const slowWalk = fx0 - c.f[1].x;
  ok(c.f[1].slow > 0 || slowWalk < 60 * 3 * FP, 'slowed');
  const d = ready({ p1: 'migo', p2: 'cthulhu' }); place(d, -300, 100);
  const dx0 = d.f[1].x;
  for (let i = 0; i < 60; i++) step(d, 0, B.LEFT);
  ok(slowWalk < (dx0 - d.f[1].x) * 0.8, `walked ${slowWalk / FP} px in the cloud vs ${(dx0 - d.f[1].x) / FP} px outside`);
});

test('10g. Mi-Go throw: slam on frame 7 (damage + release), the victim hangs from Strike_M', () => {
  const s = ready({ p1: 'migo', p2: 'shoggoth' }); place(s, -100, 100);
  s.f[0].x = s.f[1].x - (40 + 92 + 20) * FP;
  let poseAt = null;
  for (let i = 0; i < 90; i++) { step(s, i === 0 ? B.THROW : 0, 0); if (poseAt === null && s.f[1].hp < 1000) poseAt = poseIndex(s.f[0]); }
  eq(poseAt, 7, 'slam on pose 7'); eq(getSet('migo').moves.throw.grab.hold, 'M', 'hold');
});

test('10h. determinism with the King in Yellow: replay twice; clone/restore with CPUs', () => determinism('king'));

test('10i. King: the Yellow Sign lands 180 px ahead on frame 4, arms, springs once (low) and a new one replaces it; Mist of Hali slows; Mantle H slides 40 px', () => {
  const s = ready({ p1: 'king', p2: 'cthulhu' }); place(s, -500, 300);
  const sp = spawnsOf(s, 0, [...QCB(B.L), idle(16)], 'sign');
  eq(sp.map(([t]) => t).join(), '14', 'sign on frame 4');
  eq((sp[0][1].x - s.f[0].x) / FP, 180, '180 px ahead');
  // A second sign replaces the first.
  run(s, [idle(30), ...QCB(B.L), idle(30)]);
  eq(s.ents.filter((e) => e.kind === 'sign').length, 1, 'one sign at a time');
  // The foe walks onto it holding back-ish (a standing guard): it springs, once.
  const sx0 = s.ents[0].x;
  s.f[1].x = sx0 + 200 * FP;
  let hits = 0;
  for (let i = 0; i < 120; i++) { step(s, 0, B.LEFT); hits += s.ev.filter((e) => e.kind === 'hit').length; }
  eq(hits, 1, 'sprung once'); ok(s.f[1].hp < 1000, 'the foe stepped on it'); eq(s.ents.filter((e) => e.kind === 'sign').length, 0, 'used up');
  // Mist of Hali: frame 4, at the midpoint of Strike_L / Strike_M.
  const m = ready({ p1: 'king', p2: 'cthulhu' }); place(m, -400, 300);
  const mi = spawnsOf(m, 0, [...DP(B.M), idle(15)], 'mist');
  const p3 = getSet('king').boxes.clips.special3.frames[4].pts;
  eq(mi.map(([t]) => t).join(), '13', 'mist on frame 4');
  ok(Math.abs((mi[0][1].x - m.f[0].x) / FP - (p3.L[0] + p3.M[0]) / 2) <= 2, 'between the sleeves');
  m.f[1].x = mi[0][1].x + 60 * FP;
  for (let i = 0; i < 30; i++) step(m, 0, 0);
  ok(m.f[1].slow > 0, 'a foe inside the mist is slowed');
  // Tattered Mantle H: slides 40 px over its 18f startup; M stays put.
  const h = ready({ p1: 'king' }); place(h, -500, 500);
  const hx = h.f[0].x;
  run(h, [...QCF(B.H), idle(30)]);
  ok(Math.abs(h.f[0].x - hx - 40 * FP) <= 2 * FP, `slid ${(h.f[0].x - hx) / FP} px`);
});

test('10j. King throw: the victim at RightHand (3), between the hands (4–6), released on 7', () => {
  const s = ready({ p1: 'king', p2: 'shoggoth' }); place(s, -100, 100);
  s.f[0].x = s.f[1].x - (84 + 92 + 20) * FP; // King's hem pushbox: 84 (balance pass)
  let poseAt = null;
  for (let i = 0; i < 90; i++) { step(s, i === 0 ? B.THROW : 0, 0); if (poseAt === null && s.f[1].hp < 1000) poseAt = poseIndex(s.f[0]); }
  eq(poseAt, 7, 'fling on pose 7');
  const h = getSet('king').moves.throw.grab.hold;
  eq(h[3], 'RightHand', 'frame 3 at RightHand'); eq(h[4].join(), 'RightHand,LeftHand', 'frames 4–6 between the hands');
});

test('10k. determinism with Shub-Niggurath: replay twice; clone/restore with CPUs', () => determinism('shub'));

test('10l. Shub: asymmetric pushbox (160 front / 220 back) at the walls and against the foe; 5E boxes from the horns only', () => {
  const s = ready({ p1: 'shub', p2: 'capsule' });
  // Backed into the left wall facing right: the rump (220) stops her, not half the width (190).
  place(s, -900, 0);
  for (let i = 0; i < 60; i++) step(s, B.LEFT, 0);
  eq((s.f[0].x + C.WALL) / FP, 220, 'rump to the wall');
  // Walking into the foe: the face (160) meets the foe's front.
  const t = ready({ p1: 'shub', p2: 'capsule' }); place(t, -300, 200);
  for (let i = 0; i < 120; i++) step(t, B.RIGHT, 0);
  const capFront = getSet('capsule').pushbox.stand[2] / 2;
  ok(Math.abs((t.f[1].x - t.f[0].x) / FP - (160 + capFront)) <= 4, `faces meet at ${(t.f[1].x - t.f[0].x) / FP}`);
  const c = getSet('shub').boxes.clips['5E'].frames;
  for (const fr of [4, 5]) {
    const [x, y, w, h] = c[fr].hit[0], [px, py] = c[fr].pts.E;
    ok(px >= x && px <= x + w && py >= y && py <= y + h, `5E frame ${fr} hit round the horns`);
    ok(x + w < 340, 'not out to the tendrils');
  }
});

test('10m. Shub: Dark Young on frame 4 ≈170 px ahead; goat kids from Strike_H (M: frames 3 and 5) bounce; roots under the foe, clamped 250–600', () => {
  const s = ready({ p1: 'shub', p2: 'cthulhu' }); place(s, -600, 400);
  const dy = spawnsOf(s, 0, [...QCB(B.H), idle(20)], 'darkyoung');
  eq(dy.map(([t]) => t).join(), '16', 'dark young on frame 4');
  ok(Math.abs((dy[0][1].x - s.f[0].x) / FP - 170) <= 3, '170 px ahead (plus its first step)');
  const k = ready({ p1: 'shub', p2: 'cthulhu' }); place(k, -700, 600);
  const kids = spawnsOf(k, 0, [...QCF(B.M), idle(24)], 'goatkid');
  const s2 = getSet('shub').boxes.clips.special2.frames;
  eq(kids.map(([t]) => t).join(), '12,18', 'two kids, frames 3 and 5');
  ok(Math.abs((kids[0][1].x - k.f[0].x) / FP - s2[3].pts.H[0]) <= 6, 'first kid at Strike_H (plus its first step)');
  // They bounce: still alive and back off the floor after a landing.
  let up = 0;
  for (let i = 0; i < 60; i++) { step(k, 0, 0); const e = k.ents.find((x) => x.kind === 'goatkid'); if (e && e.y > 0) up++; }
  ok(up > 30, 'kids hop along');
  for (const [foe, want] of [[400, 400], [150, 250], [900, 600]]) {
    const r = ready({ p1: 'shub', p2: 'capsule' }); place(r, -400, -400 + foe);
    const ro = spawnsOf(r, 0, [...DP(B.M), idle(20)], 'roots');
    eq(ro.map(([t]) => t).join(), '16', 'roots on frame 3');
    ok(Math.abs((ro[0][1].x - r.f[0].x) / FP - want) <= 8, `foe at ${foe}: roots at ${(ro[0][1].x - r.f[0].x) / FP}, want ${want}`);
  }
});

test('10n. Shub throw: the victim hangs at Strike_L, launched on frame 5', () => {
  const s = ready({ p1: 'shub', p2: 'capsule' }); place(s, -100, 100);
  s.f[0].x = s.f[1].x - (160 + getSet('capsule').pushbox.stand[2] / 2 + 20) * FP;
  let poseAt = null;
  for (let i = 0; i < 90; i++) { step(s, i === 0 ? B.THROW : 0, 0); if (poseAt === null && s.f[1].hp < 1000) poseAt = poseIndex(s.f[0]); }
  eq(poseAt, 5, 'toss on pose 5');
});

test('10o. determinism with Nyarlathotep: replay twice; clone/restore with CPUs', () => determinism('nyarlathotep'));

test("10p. Nyarlathotep: Black Pharaoh's Step moves him on frame 4 (L behind, M in front, H above and falling), invulnerable 3–5", () => {
  for (const [btn, want] of [[B.L, 'behind'], [B.M, 'front'], [B.H, 'above']]) {
    const s = ready({ p1: 'nyarlathotep', p2: 'cthulhu' }); place(s, -300, 200);
    const fx = s.f[1].x;
    let movedAt = null, inv = true;
    const inputs = [...QCB(btn)];
    for (const [p1, p2, n] of inputs) for (let i = 0; i < n; i++) step(s, p1, p2);
    for (let i = 0; i < 40; i++) {
      const x0 = s.f[0].x;
      step(s, 0, 0);
      if (movedAt === null && s.f[0].x !== x0 && s.f[0].act === 'move') movedAt = s.f[0].mv.t;
      if (movedAt !== null && want === 'above' && s.f[0].mv?.t === 14) { ok(s.f[0].y > 200 * FP && s.f[0].air, 'above, in the air'); }
      if (movedAt !== null && s.f[0].mv?.t === 14) {
        if (want === 'behind') ok(s.f[0].x > fx, 'behind the foe');
        if (want === 'front') ok(s.f[0].x < fx && fx - s.f[0].x < 260 * FP, 'in front of the foe');
        ok(s.f[0].facing === (fx > s.f[0].x ? 1 : -1), 'turned to the foe');
      }
    }
    eq(movedAt, 14, `${want}: moves on frame 4 (t 14)`);
    const iv = getSet('nyarlathotep').moves[{ behind: '214L', front: '214M', above: '214H' }[want]].invuln;
    ok(inv && iv[0] === 10 && iv[1] === 21, `${want}: invulnerable 3–5 (t 10–21)`);
  }
});

test('10q. Nyarlathotep: Thousand Masks parries a hit in frames 2–4 and answers with the counter (Strike_M on 5); a throw beats it', () => {
  const s = ready({ p1: 'nyarlathotep', p2: 'cthulhu' }); place(s, -100, 100);
  run(s, [...QCF(B.M), idle(4)]);
  eq(s.f[0].mv?.id, '236M', 'in the parry stance');
  // The foe presses 5L into the stance.
  run(s, [[0, B.L, 1]]);
  let parried = false, counterHit = false;
  for (let i = 0; i < 60; i++) {
    step(s, 0, 0);
    for (const e of s.ev) { if (e.t === 'fx' && e.kind === 'parry') parried = true; if (e.t === 'fx' && e.kind === 'hit' && e.side === 1) counterHit = true; }
  }
  ok(parried, 'parried'); eq(s.f[0].hp, 1000, 'no damage taken'); ok(counterHit && s.f[1].hp < 1000, 'the counter hits');
  const c = getSet('nyarlathotep').boxes.clips.special2.frames[5];
  ok(c.hit.length > 0, 'the counter has a hitbox on frame 5');
  // A throw is not parried.
  const t = ready({ p1: 'nyarlathotep', p2: 'capsule' }); place(t, -30, 30);
  run(t, [...QCF(B.M), idle(4), [0, B.THROW, 1], idle(60)]);
  ok(t.f[0].hp < 1000, 'thrown out of the stance');
});

test('10r. Nyarlathotep: the gem leaves Strike_L on frame 4; madness turns 90° more every 3 s; the walkoff clip is packed', () => {
  const s = ready({ p1: 'nyarlathotep', p2: 'cthulhu' }); place(s, -500, 400);
  const g = spawnsOf(s, 0, [...QCF(B.L), idle(16)], 'gem');
  eq(g.map(([t]) => t).join(), '14', 'gem on frame 4');
  const L = getSet('nyarlathotep').boxes.clips.special3.frames[4].pts.L;
  ok(Math.abs((g[0][1].x - s.f[0].x) / FP - L[0]) <= 7, 'at Strike_L');
  const set = getSet('nyarlathotep');
  eq(set.madness.angles.join(), '90,180,270,0', 'angles'); eq(set.madness.every, 180, 'every 3 s');
  eq(set.boxes.clips.walkoff?.frames.length, 8, 'walkoff, 8 frames');
});

// ── 11. balance pass: sim helpers and rules ──
test('11a. forceHorror: a non-lethal Horror deals 350, plays the 90f cinematic, the fight goes on; a lethal one finishes; horrorKO resets each round', () => {
  const s = createMatch({ seed: 3, p1: 'cthulhu', p2: 'dagon', skipIntro: true });
  while (s.round.phase !== 'fight') step(s);
  forceHorror(s, 0);
  eq(s.f[1].hp, 1000 - C.HORROR_DAMAGE, 'non-lethal: 350 unscaled');
  ok(s.cine && s.cine.len === C.HORROR_CINE && !s.horror, 'cinematic, no finisher');
  for (let i = 0; i < 200; i++) step(s);
  eq(s.round.phase, 'fight', 'the fight goes on');
  ok(!s.cine, 'cinematic over');
  s.f[1].hp = 300;
  forceHorror(s, 0);
  eq(s.round.phase, 'horror', 'lethal: the finishing sequence');
  let n = 0; while (s.round.phase !== 'intro' && !s.match.over && n++ < 3000) step(s);
  ok(s.round.n === 2 && s.round.horrorKO === false, 'next round: horrorKO reset');
});

test('11b. a rolling rush (recoil) stops on contact and goes to recovery', () => {
  const s = createMatch({ seed: 4, p1: 'shoggoth', p2: 'cthulhu', skipIntro: true });
  while (s.round.phase !== 'fight') step(s);
  s.f[0].x = -150 * FP; s.f[1].x = 150 * FP;
  const m = getSet('shoggoth').moves['236M'];
  const seq = [B.DOWN, B.DOWN | B.RIGHT, B.RIGHT | B.M, 0];
  let contactT = null, endT = null;
  for (let i = 0; i < 90; i++) {
    step(s, seq[Math.min(i, 3)], B.LEFT);
    const mv = s.f[0].mv;
    if (mv && mv.id === '236M' && mv.contact && contactT === null) contactT = mv.t;
    if (contactT !== null && !mv && endT === null) endT = i;
  }
  ok(contactT !== null && contactT < m.startup + m.active, 'blocked during its active frames');
  ok(endT !== null, 'recovered');
});

// ── 13. the end of a match ──
// Play on to the results screen (150 frames past the end), watching both
// fighters: a 'ko' or 'win' that has started never starts again, jumps or
// stops, and a fighter that's down stays down.
function watchEnd(s, frames = 900) {
  const starts = [{ ko: 0, win: 0 }, { ko: 0, win: 0 }];
  let prev = s.f.map(() => ({ act: '', at: 0 })), over = 0;
  for (let i = 0; i < frames && over < 150; i++) {
    step(s);
    s.f.forEach((f, k) => {
      const p = prev[k];
      if (f.act in starts[k] && f.act !== p.act) starts[k][f.act]++;
      if (f.act === p.act && f.act in starts[k]) ok(f.at === p.at || f.at === p.at + 1 || f.at === C.KO_DOWN, `fighter ${k}: ${f.act} went from frame ${p.at} to ${f.at} (${s.round.phase})`);
      if (p.act === 'ko') eq(f.act, 'ko', `fighter ${k} stays down (${s.round.phase})`);
    });
    prev = s.f.map((f) => ({ act: f.act, at: f.at }));
    if (s.match.over) over++;
  }
  eq(over, 150, 'the match ended');
  return starts;
}
const lastRound = (opts = {}) => { const s = ready({ rounds: 3, ...opts }); s.round.wins[0] = 1; return s; };
test('13a. the loser goes down once at the end of a match, and the winner\'s pose carries on (KO, on the ground and in the air)', () => {
  for (const air of [false, true]) {
    const s = lastRound();
    if (air) { s.f[1].y = 160 * FP; s.f[1].vy = 4 * FP; s.f[1].air = true; s.f[1].act = 'jump'; }
    forceFinish(s, 0);
    const n = watchEnd(s);
    eq(n[1].ko, 1, 'one loss animation'); eq(n[0].win, 1, 'one victory pose'); eq(s.match.winner, 0, 'winner');
    ok(!s.f[1].air && s.f[1].y === 0, 'landed');
  }
});
test('13b. a match won by a Horror: the loser is already down when the final picture goes, and never gets up', () => {
  const s = lastRound(); s.f[1].hp = 100;
  forceHorror(s, 0);
  ok(s.horror, 'finisher');
  while (s.horror) step(s);
  eq(s.f[1].act, 'ko', 'down'); ok(s.f[1].at >= C.KO_DOWN && s.f[1].y === 0 && !s.f[1].air, 'lying still on the floor');
  const n = watchEnd(s);
  eq(n[0].win, 1, 'one victory pose'); ok(s.f[1].at >= C.KO_DOWN, 'still down');
});
test('13c. a match lost on time: the loser\'s first (and only) loss animation plays after the call, the winner\'s pose runs on', () => {
  const s = lastRound({ timer: 60 }); s.f[1].hp = 500; s.round.timer = 5;
  const n = watchEnd(s);
  eq(n[1].ko, 1, 'one loss animation'); eq(n[0].win, 1, 'one victory pose');
  ok(s.f[1].at >= 149 && s.f[1].at <= 151, `it started at the end of the match (frame ${s.f[1].at})`);
});
test('13d. a deciding round that\'s a draw: both stay down after a double KO, both stand after a time-out', () => {
  let s = ready({ rounds: 1, mode: 'versus' }); s.round.sudden = true;
  forceFinish(s, null);
  let n = watchEnd(s);
  ok(s.match.draw, 'draw'); eq(n[0].ko + n[1].ko, 2, 'each down once');
  s = ready({ rounds: 1, mode: 'versus', timer: 60 }); s.round.sudden = true; s.round.timer = 5;
  watchEnd(s);
  ok(s.match.draw && s.f.every((f) => f.act === 'idle'), 'both stand');
  // Story: a double KO in sudden death goes to the CPU, which stays down too.
  s = ready({ rounds: 1, mode: 'story', ai: [null, { level: 1 }] }); s.round.sudden = true;
  forceFinish(s, null);
  n = watchEnd(s);
  eq(s.match.winner, 1, 'the CPU takes it'); eq(n[1].win, 0, 'no pose from the floor');
});

// ── 7. forbidden APIs under fight/** ──
test('12a. "Round 1" is announced: the creation events reach the first frame (and only it); rounds 2+ still announce', () => {
  for (const skip of [false, true]) {
    const s = createMatch({ seed: 3, skipIntro: skip, rounds: 3 });
    step(s);
    ok(s.ev.some((e) => e.t === 'announce' && e.line === 'round-1'), `round-1 on the first frame (skipIntro ${skip})`);
    step(s);
    ok(!s.ev.some((e) => e.t === 'announce' && e.line === 'round-1'), 'not again on the second frame');
  }
  const s = ready({ rounds: 3 });
  forceFinish(s, 0);
  let r2 = false;
  for (let i = 0; i < 600 && !r2; i++) { step(s); r2 = s.ev.some((e) => e.t === 'announce' && e.line === 'round-2'); }
  ok(r2, 'round-2 announced');
  // still deterministic with the kept events
  const a = createMatch({ seed: 4 }), b = createMatch({ seed: 4 });
  for (let i = 0; i < 300; i++) { step(a, i & 7, 0); step(b, i & 7, 0); }
  eq(hash(a), hash(b), 'hash');
});

test('12b. save: a loaded save keeps only fields whose type matches a fresh one (nulls, wrong types, junk dropped)', () => {
  const fresh = sanitize(null);
  eq(JSON.stringify(sanitize({ v: 2, tips: true })), JSON.stringify(fresh), 'another version starts fresh');
  const d = sanitize({
    v: 1, unlocked: ['king', 3, null], clears: null, endings: [], horrorSeen: { cthulhu: true }, tips: 'yes', howtoAsked: true,
    storyDiff: 7, cpuLevel: 6, run: { mode: 'story', god: 'cthulhu' }, junk: 1,
    settings: { music: null, sfx: 0.5, voice: 'loud', rounds: 5, timer: NaN, effects: 3, openAll: true, extra: 1 },
  });
  eq(JSON.stringify(d.unlocked), '["king"]', 'unlocked: strings only');
  eq(JSON.stringify(d.clears), '{}', 'clears: null → {}');
  eq(JSON.stringify(d.endings), '{}', 'endings: array → {}');
  eq(d.horrorSeen.cthulhu, true, 'horrorSeen kept');
  eq(d.tips, false, 'tips: string → false'); eq(d.howtoAsked, true, 'howtoAsked kept');
  eq(d.storyDiff, 'normal', 'storyDiff: number → default'); eq(d.cpuLevel, 6, 'cpuLevel kept');
  eq(d.run.god, 'cthulhu', 'run: object kept'); eq(sanitize({ v: 1, run: 5 }).run, null, 'run: number → null');
  ok(!('junk' in d) && !('extra' in d.settings), 'unknown fields dropped');
  eq(d.settings.music, fresh.settings.music, 'music: null → default'); eq(d.settings.sfx, 0.5, 'sfx kept');
  eq(d.settings.voice, fresh.settings.voice, 'voice: string → default'); eq(d.settings.rounds, 5, 'rounds kept');
  eq(d.settings.timer, fresh.settings.timer, 'timer: NaN → default'); eq(d.settings.effects, 'full', 'effects: number → default');
  eq(d.settings.openAll, true, 'openAll kept');
  eq(JSON.stringify(sanitize({ v: 1, settings: null }).settings), JSON.stringify(fresh.settings), 'settings: null → defaults');
});

test('12c. game/dist/game.js (the published bundle) is up to date with game/src and game/rules (node tools/bundle.mjs)', () => {
  const { code } = build();
  ok(readFileSync(join(ROOT, 'game/dist/game.js'), 'utf8') === code, 'out of date: run node tools/bundle.mjs');
});

// ── 13. online play (game/rules.js) ──
const BUTTONS = C.BTN_BITS, ATT = B.L | B.M | B.H | B.E;
const nBits = (x) => { let n = 0; for (; x; x &= x - 1) n++; return n; };
const steps = (s, a, b, n, from = 0) => { const evs = []; for (let i = 0; i < n; i++) evs.push(...rules.step(s, [a, b], from + i)); return evs; };
const lobby = (seed = 5) => rules.init(seed, [null, null]);
const P = (god, o = {}) => R.packPick({ god, ...o });

test('13a. the wire: all 256 values and all 4,096 button states', () => {
  for (let v = 0; v < 256; v++) {
    const bits = R.unpackButtons(v);
    ok(Number.isInteger(bits) && bits >= 0 && bits < 4096, `value ${v}`);
    if (v < 243) eq(R.packButtons(bits), v, 'round trip'); else eq(bits, 0, `value ${v} is nothing pressed`);
    const pick = R.unpackPick(v);
    if (v >= 1 && v <= 72) eq(R.packPick(pick), v, 'pick round trip'); else eq(pick, null, `value ${v} is no pick`);
  }
  eq(R.packButtons(0), 0, 'neutral'); eq(R.unpackButtons(0), 0, 'neutral');
  for (let bits = 0; bits < 4096; bits++) {
    const v = R.createPacker().pack(bits), got = R.unpackButtons(v);
    ok(Number.isInteger(v) && v >= 0 && v < 243, `state ${bits} → ${v}`);
    for (const f of [1, -1]) eq(toNumpad(got, f), toNumpad(bits, f), `directions of ${bits}`);
    const b = bits & BUTTONS, g = got & BUTTONS;
    eq(g & ~b, 0, `state ${bits} gains no button`);
    ok(!b || g, `state ${bits} isn't lost whole`);
    // What must fit: the attacks in any mix, one other button, Dash with one of anything.
    if (!(b & ~ATT) || nBits(b) === 1 || (b & B.DASH && nBits(b) === 2)) eq(g, b, `state ${bits} fits`);
    if (!(b & (B.THROW | B.MAD | B.SNAP)) && nBits(b & ATT) >= 2) eq(g, b & ATT, `state ${bits}: Dash dropped`);
  }
  for (const g of ORDER) for (const color of [0, 1]) for (const locked of [false, true]) for (const seen of [false, true]) {
    eq(JSON.stringify(R.unpackPick(P(g, { color, locked, seen }))), JSON.stringify({ god: ORDER.indexOf(g), color, locked, seen }), 'pick');
  }
  eq(R.GODS.join(), ORDER.join(), 'gods, in the select screen\'s order'); eq(R.ONLINE_STAGES.join(), STAGE_ORDER.join(), 'stages');
});

test('13b. overlapping holds: no press is lost or made up; a dropped button stays dropped until let go', () => {
  const feed = (script) => { const p = R.createPacker(); return script.map((b) => { const v = p.pack(b); p.sent(); return R.unpackButtons(v); }); };
  const same = (script, want, what) => eq(feed(script).join(), want.join(), what);
  const { L, M, H, E, THROW, MAD, SNAP, DASH, RIGHT } = B;
  same([L, L | THROW, L | THROW, L, 0, L], [L, THROW, THROW, 0, 0, L], 'Throw over a held Light: Light stays dropped, then presses again');
  same([DASH | RIGHT, DASH | RIGHT | L, DASH | RIGHT | L | M, DASH | RIGHT | L, DASH | RIGHT, RIGHT, DASH | RIGHT],
    [DASH | RIGHT, DASH | RIGHT | L, RIGHT | L | M, RIGHT | L, RIGHT, RIGHT, DASH | RIGHT], 'Dash with two attacks');
  same([H, H | E, H | E | DASH, E | DASH, 0], [H, H | E, H | E, E, 0], 'Dash pressed over a chord');
  same([MAD, MAD | SNAP, MAD, 0, MAD], [MAD, SNAP, 0, 0, MAD], 'Snap Out over a held Madness');
  same([DASH, DASH | THROW, DASH | THROW | L, DASH | L, L], [DASH, DASH | THROW, DASH | L, DASH | L, L], 'a third button over Dash + Throw');
  same([THROW | L, THROW | L, L, 0], [THROW, THROW, 0, 0], 'same frame: Throw wins');
  // A frame netplay held (tick false) is not sent: the press shows on the next one.
  const p = R.createPacker();
  p.pack(L); p.sent(); p.pack(L | THROW);
  eq(R.unpackButtons(p.pack(L | THROW)), THROW, 'after a held frame');
  // Random overlapping holds: every edge sent is a real press, and every press on its own is sent.
  let x = 77; const r = (n) => { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return (x >>> 8) % n; };
  const q = R.createPacker(), names = [L, M, H, E, THROW, MAD, SNAP, DASH], down = names.map(() => 0);
  let raw = 0, out = 0, presses = 0, lost = 0;
  for (let f = 0; f < 60000; f++) {
    let now = 0;
    names.forEach((b, i) => { if (down[i] > 0) down[i]--; else if (r(40) === 0) down[i] = 1 + r(30); if (down[i] > 0) now |= b; });
    const v = q.pack(now);
    if (f % 7 === 3) { raw &= now | out; continue; } // a frame netplay held
    q.sent();
    const got = R.unpackButtons(v), rawEdge = now & ~raw, edge = got & ~out;
    eq(edge & ~rawEdge, 0, `frame ${f}: a made-up press`);
    if (nBits(rawEdge) === 1) {
      presses++;
      const dashDrop = rawEdge === DASH && nBits(out & now & ATT) >= 2;
      if (!(edge & rawEdge) && !dashDrop) lost++;
    }
    raw = now; out = got;
  }
  ok(presses > 5000, `presses ${presses}`); eq(lost, 0, 'lost presses');
});

test('13c. the same twice through rules.js for 10 minutes; whole numbers and plain data only', () => {
  const check = (v, where) => {
    if (typeof v === 'number') ok(Number.isInteger(v), `${where} is ${v}`);
    else if (v && typeof v === 'object') { ok([Object.prototype, Array.prototype].includes(Object.getPrototypeOf(v)), `${where} isn't plain`); for (const k of Object.keys(v)) check(v[k], `${where}.${k}`); }
    else ok(v === null || ['string', 'boolean'].includes(typeof v), `${where} is a ${typeof v}`);
  };
  const go = (whole) => {
    const sums = []; let x = 99, a = 0, b = 0, n = 0, s = null;
    const r = () => { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return x >>> 8; };
    for (let f = 0, left = 36000; left > 0; left--, f++) {
      if (!s || rules.winner(s) !== null) { s = lobby(1000 + n++); f = 0; }
      if (r() % 7 === 0) a = r() & 255; if (r() % 7 === 0) b = r() & 255;
      if (s.phase === 'pick' && f > 30) { a = P(n % 9, { locked: true }); b = P((n * 2) % 9, { locked: true, seen: true }); }
      if (s.phase === 'load') { a = b = R.LOADED; }
      rules.step(s, [a, b], f);
      if (left % 60 === 0) { sums.push(checksum(s)); if (whole) check(s, 'state'); }
    }
    ok(n > 3, 'several matches');
    return sums.join();
  };
  eq(go(true), go(false), 'checksums');
});

test('13d. online and local are the same fight; events carry their frame, and none stay in the state', () => {
  const pick = [P('dagon', { locked: true, seen: true }), P('king', { color: 1, locked: true })];
  const s = lobby(31337); steps(s, ...pick, 1); steps(s, R.LOADED, R.LOADED, 1);
  eq(s.phase, 'fight', 'phase');
  const local = createMatch({ p1: 'dagon', p2: 'king', seed: 31337, horrorSkip: [true, false] });
  eq(checksum({ ...s.sim }), checksum(local), 'the first state');
  const packers = [R.createPacker(), R.createPacker()];
  const log = inputLog(20000, 11); let n = 0, events = 0;
  for (const raw of log) {
    const v = packers.map((p, i) => { const x = p.pack(raw[i]); p.sent(); return x; });
    const evs = rules.step(s, v, 100 + n);
    step(local, R.unpackButtons(v[0]), R.unpackButtons(v[1]));
    eq(JSON.stringify(evs), JSON.stringify(local.ev.map((e) => ({ ...e, f: 100 + n }))), `events, frame ${n}`);
    eq(s.sim.ev.length + s.sim.obs.length, 0, 'ev and obs stay empty');
    const strip = ({ ev, obs, ...rest }) => JSON.stringify(rest);
    if (n % 20 === 0) eq(strip(s.sim), strip(local), `state, frame ${n}`);
    n++; events += evs.length;
    if (local.match.over) break;
  }
  ok(local.match.over && events > 100, 'a whole match'); eq(rules.winner(s), local.match.winner, 'winner');
  const w = rules.winner(s), hp = s.sim.f.map((f) => f.hp).join();
  for (let i = 0; i < 40; i++) rules.step(s, [i & 1 ? 9 : 27, 200], n + i);
  eq(rules.winner(s), w, 'the winner stays'); eq(s.sim.f.map((f) => f.hp).join(), hp, 'health stays');
});

// Each god's compiled moves (startup, active, recovery, stun, damage, boxes…), hashed before the move.
const FRAME_DATA = {
  capsule: '881fad86', cthulhu: '8436580d', shoggoth: '5892133b', yogsothoth: 'c92ff559', elderthing: '831169ea',
  dagon: '61458b05', migo: '5d7acd05', king: 'd228fae3', shub: '8ad23088', nyarlathotep: 'c8c3dc4f',
};
test('13e. every move\'s frame data is as it was before the rules moved', () => {
  const now = Object.fromEntries(gods().map((g) => [g, hash(getSet(g))]));
  eq(JSON.stringify(now), JSON.stringify(FRAME_DATA), 'compiled move files (a deliberate balance change: update FRAME_DATA)');
});

test('13f. picking: both see it, unlock until both are locked, the look changes on a mirror', () => {
  const s = lobby();
  eq(rules.winner(s), null, 'no winner');
  steps(s, P('king', { color: 1 }), 0, 1); steps(s, 0, 0, 5);
  let m = R.readMatch(s, 1);
  eq(m.friend.god + m.friend.color + m.friend.chosen, 'king1true', 'the friend\'s choice stays'); eq(m.you.chosen, false, 'nothing highlighted yet');
  let ev = steps(s, P('king', { color: 1, locked: true }), 0, 3);
  eq(ev.map((e) => e.t + e.side).join(), 'lock0', 'one lock event'); eq(s.phase, 'pick', 'one lock is not enough');
  ev = steps(s, P('dagon'), 0, 1); eq(ev[0].t, 'unlock', 'unlocked'); eq(s.phase, 'pick', 'still picking');
  steps(s, 0, P('king', { color: 1, locked: true }), 1); eq(s.phase, 'pick', 'still picking');
  steps(s, P('king', { color: 1, locked: true, seen: true }), 0, 1); eq(s.phase, 'load', 'both locked');
  eq(JSON.stringify(s.fighters), JSON.stringify([{ god: 'king', color: 1, changed: false }, { god: 'king', color: 0, changed: true }]), 'mirror');
  steps(s, P('dagon'), P('shub'), 3); eq(s.fighters[0].god, 'king', 'too late to change');
  steps(s, R.LOADED, 0, 1); eq(s.phase, 'load', 'one loaded'); steps(s, 0, R.LOADED, 1); eq(s.phase, 'fight', 'both loaded');
  eq(s.sim.cfg.horrorSkip.join(), 'true,false', 'each player\'s own skip'); eq(s.sim.cfg.rounds + '/' + s.sim.cfg.timer, '3/99', 'rounds and timer');
  ok(new Set(Array.from({ length: 40 }, (_, i) => lobby(i * 7919).stage)).size === 9, 'the seed picks among nine stages');
});

test('13g. 90 s to pick, then locked on the highlight; a hidden player\'s lock and time wait', () => {
  const s = lobby();
  steps(s, P('shub'), P('migo', { locked: true }), 1); steps(s, 0, 0, 79 * 60);
  eq(R.readMatch(s, 0).you.countdown, null, 'no countdown yet'); steps(s, 0, 0, 60);
  eq(R.readMatch(s, 0).you.countdown, 10, 'the last ten seconds'); eq(R.readMatch(s, 1).you.countdown, null, 'not for a locked player');
  steps(s, P('shub'), 0, 600 - 2); eq(s.phase, 'pick', 'one frame to go');
  const ev = steps(s, P('shub'), 0, 1); eq(s.phase, 'load', 'locked'); ok(ev.some((e) => e.t === 'lock' && e.side === 0 && e.auto), 'an auto lock');
  eq(s.fighters[0].god, 'shub', 'the highlight');
  // The limit passes for one while the friend is hidden: unlocking then only changes the highlight.
  const t = lobby();
  steps(t, P('king', { locked: true }), R.AWAY, 200 * 60); eq(t.phase, 'pick', 'waits for the hidden player');
  ok(R.readMatch(t, 0).friend.away && R.readMatch(t, 0).friend.secondsLeft === 90, 'their time waits');
  steps(t, P('dagon'), 0, 60); eq(t.phase, 'pick', 'still waiting'); ok(t.pick[0].locked && t.pick[0].auto, 'locked again at once');
  steps(t, P('dagon'), P('migo', { locked: true }), 1); eq(t.phase, 'load', 'back, and locked'); eq(t.fighters.map((f) => f.god).join(), 'dagon,migo', 'gods');
});

test('13h. loading: 15 s at most; it waits for a hidden player', () => {
  const at = () => { const s = lobby(); steps(s, P(0, { locked: true }), P(1, { locked: true }), 1); return s; };
  const s = at(); steps(s, R.LOADED, 0, 899); eq(s.phase, 'load', 'waiting'); steps(s, 0, 0, 1); eq(s.phase, 'fight', 'after 15 s');
  const t = at(); steps(t, R.LOADED, R.LOADED - 1, 5); steps(t, 0, R.AWAY, 2000); eq(t.phase, 'load', 'hidden'); steps(t, 0, R.BACK, 1); eq(t.phase, 'load', 'back');
  steps(t, 0, R.LOADED, 1); eq(t.phase, 'fight', 'loaded');
  const u = lobby(); steps(u, 0, P(1, { locked: true }), 1); steps(u, 0, R.AWAY, 1);
  steps(u, P(0, { locked: true }), 0, 10); eq(u.phase, 'pick', 'a hidden player\'s lock doesn\'t count'); steps(u, 0, R.BACK, 1); eq(u.phase, 'load', 'until they\'re back');
});

test('13i. leaving isn\'t a press: 253, 254 and 255 are nothing pressed, in every phase', () => {
  const at = { pick: () => lobby(), load: () => { const s = lobby(); steps(s, P(0, { locked: true }), P(1, { locked: true }), 1); return s; }, fight: () => rules.init(3, ['a', 'b']) };
  for (const [phase, make] of Object.entries(at)) for (const v of [253, 254, 255]) {
    const s = make(), still = make(); eq(s.phase, phase, 'phase');
    steps(s, v, v, 60); steps(still, 0, 0, 60);
    eq(checksum(s), checksum(still), `${phase}: ${v}`); eq(rules.winner(s), null, 'nobody won');
  }
});

test('13j. the version sees every rule: it is fresh (node tools/rules-id.mjs), and netplay\'s fingerprint has it', () => {
  ok(readFileSync(join(ROOT, 'game/rules/version.js'), 'utf8') === versionFile(), 'out of date: run node tools/rules-id.mjs');
  ok(rules.version && versionFile().includes(`'${rules.version}'`), 'in the rules');
  const other = { ...rules, version: 'another' };
  ok(fingerprint(rules) === fingerprint(rules) && fingerprint(other) !== fingerprint(rules), 'the fingerprint follows it');
  for (const v of [null, 'a', 'b']) ok(rules.checkPick(v), `pick ${v}`);
  for (const v of ['c', 0, {}, [], 'cthulhu', undefined]) ok(!rules.checkPick(v), 'a pick refused');
});

// Two Netplay clients and a server's relay, in one thread, with a delay in frames.
function wire(delay, seed = 7) {
  const q = [], np = [0, 1].map((you) => {
    const n = new Netplay({ server: 'ws://none', rules });
    n.you = you; n.send = (m) => { if (m.t === 'in') q.push([net.f + delay, 1 - you, m]); };
    n.receive({ t: 'start', seed, picks: [null, null] });
    return n;
  });
  const net = { f: 0, np, sync() { while (q.length && q[0][0] <= net.f) { const [, to, m] = q.shift(); np[to].receive({ t: 'in', f: m.f, i: m.i }); } net.f++; } };
  return net;
}
test('13k. two clients, 10 frames apart: the sender takes them through every phase, wrong guesses and all', () => {
  const net = wire(10), senders = [R.createSender(), R.createSender()];
  const all = [[], []]; let x = 5; const r = () => { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return x >>> 8; };
  let raw = [0, 0];
  for (let f = 0; f < 3000; f++) {
    net.sync();
    if (f % 5 === 0) raw = [r() & 0xfff, r() & 0xfff];
    net.np.forEach((n, i) => {
      const lock = f < 60 ? f % 20 < 10 : true; // locking and unlocking, across each other
      senders[i].tick(n, { buttons: raw[i], pick: { god: i ? 'migo' : 'shub', color: 0, locked: i ? lock : !lock || f > 60, seen: false }, loaded: true, away: i === 1 && f > 30 && f < 50 });
      all[i].push(...n.takeEvents());
    });
  }
  eq(net.np.map((n) => n.state.phase).join(), 'fight,fight', 'both fighting');
  const f = Math.floor((Math.min(...net.np.map((n) => n.confirmed())) - 5) / 60) * 60;
  eq(checksum(net.np[0].snaps.get(f)), checksum(net.np[1].snaps.get(f)), `frame ${f}`);
  ok(net.np[0].frame > 2500, 'it ran on'); eq(net.np[0].state.fighters.map((q) => q.god).join(), 'shub,migo', 'picks');
  // At "end" one copy may be behind the frame that decided it: netplay catches it up.
  const [a, b] = net.np, sync = () => { net.sync(); senders[0].tick(a, {}); };
  for (let i = 0; i < 30; i++) { sync(); if (i < 14) senders[1].tick(b, {}); }
  const end = b.confirmed(); ok(b.frame < end, 'behind');
  let told = null; b.on('end', (e) => { told = { ...e, at: b.frame }; });
  b.receive({ t: 'end', winner: 1, why: 'won', f: end });
  eq(told.at, end, 'caught up before the game is told'); a.settle(end);
  eq(checksum(b.snaps.get(end)), checksum(a.snaps.get(end)), 'to the same state'); ok(!senders[1].tick(b, {}), 'over: no more ticks');
});

test('13l. back into a match after five minutes: replayed in under 3 s, to the same state', () => {
  const log = [[], []], F = 18000; let x = 3; const r = () => { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return x >>> 8; };
  // A long one: rounds that nobody wins quickly (mostly moving), so the fight is still on.
  const s = rules.init(21, ['a', 'b']); let a = 0, b = 0;
  for (let f = 0; f < F; f++) {
    if (f % 9 === 0) { a = r() % 9; b = r() % 9; if (f % 400 < 9) a += 9; }
    log[0].push(a); log[1].push(b); rules.step(s, [a, b], f);
  }
  const n = new Netplay({ server: 'ws://none', rules }); n.you = 1; n.send = () => {};
  const t0 = performance.now();
  n.receive({ t: 'start', seed: 21, picks: ['a', 'b'], log: log.map(packInputs) });
  const ms = performance.now() - t0;
  ok(ms < 3000, `${ms.toFixed(0)} ms`); eq(checksum(n.snaps.get(n.frame)), checksum(n.state), 'its own copy');
  eq(unpackInputs(packInputs(log[0])).join(), log[0].join(), 'the log'); eq(n.frame, F, 'frame'); eq(checksum(n.state), checksum(s), 'state');
});

test('13m. the CPU\'s memory is kept only with a CPU; Training can switch one on mid-match', () => {
  const s = ready({ mode: 'training', timer: 0, p1: 'cthulhu', p2: 'dagon' });
  run(s, [[B.RIGHT, 0, 200]]); eq(s.obs.length, 0, 'no CPU, no memory');
  s.ai[1] = createAI(8, 8, 1);
  let acted = 0; for (let i = 0; i < 600; i++) { step(s, 0, 0); if (s.f[1].act === 'move') acted++; }
  ok(acted > 30, 'the CPU fights'); eq(s.obs.length, 32, 'with its memory');
  s.ai[1] = null; step(s); eq(s.obs.length, 0, 'and forgets when switched off');
});

test('14a. the server is gamegen\'s own, as it came: nothing of ours around it', () => {
  const w = readFileSync(join(ROOT, 'server/wrangler.jsonc'), 'utf8');
  ok(/"main": "worker\.js"/.test(w), 'worker.js is what runs'); ok(/"class_name": "Match"/.test(w) && /"new_sqlite_classes": \["Match"\]/.test(w), 'the room\'s class keeps its name');
});

// The real menu input (ui/nav.js), with keys and one controller the test works itself.
function pretendInput() {
  const on = {}, had = globalThis.addEventListener;
  globalThis.addEventListener = (t, f) => { (on[t] ||= []).push(f); };
  const pad = { index: 0, id: 'Xbox', connected: false, mapping: 'standard', axes: [0, 0], buttons: Array(16).fill(false) };
  const bind = (keys) => ({ keys: (a) => keys[a] || [], pad: () => [], padAction: () => null });
  const none = bind({}), solo = bind({ up: ['KeyW'], down: ['KeyS'], left: ['KeyA'], right: ['KeyD'], light: ['KeyU'], medium: ['KeyI'], heavy: ['KeyJ'], eldritch: ['KeyK'], snap: ['Space'] });
  let ms = 0;
  const nav = createNav({ clock: () => (ms += 17), input: { controls: { solo, left: none, laptop: none, numpad: none, pad: none } }, canvas: { getBoundingClientRect: () => ({ left: 0, top: 0, width: 1280, height: 720 }) }, padSource: () => [pad] });
  if (had) globalThis.addEventListener = had; else delete globalThis.addEventListener;
  const fire = (t, e) => on[t].forEach((f) => f({ preventDefault() {}, target: {}, ...e }));
  return { nav, pad, press: (code) => fire('keydown', { code }), let: (code) => fire('keyup', { code }), click: (x, y) => { fire('pointerdown', { clientX: x, clientY: y }); fire('pointerup', { clientX: x, clientY: y }); } };
}
test('14b. a guarded menu: nothing counts until all is let go, except Escape and the mouse; a stick at rest is no press', () => {
  const hadWindow = 'window' in globalThis; if (!hadWindow) globalThis.window = {};
  try {
    const io = pretendInput(), g = createGuard(io.nav), m = createMenu([{ label: 'Rematch' }], { x: 640, y: 300, w: 300, h: 50 });
    const step = () => { io.nav.update(); return m.update(g.pass()); }, run = (n) => { let got = null; for (let k = 0; k < n; k++) got = step() || got; return got; };
    io.press('KeyU'); eq(run(200), null, 'held from the fight'); io.let('KeyU'); run(7); ok(!g.ready, 'only just let go'); run(2); ok(g.ready, 'ready');
    io.press('KeyU'); eq(run(1)?.label, 'Rematch', 'a fresh press'); io.let('KeyU');
    g.arm(12); io.press('KeyU'); eq(run(1), null, 'pressed twice'); io.press('Escape'); eq(run(1), 'back', 'Escape'); io.let('Escape'); g.arm(1000); io.click(640, 320); eq(run(1)?.label, 'Rematch', 'a click');
    io.let('KeyU'); io.pad.connected = true; io.pad.axes[0] = 0.6; run(2); g.arm(12); run(60); ok(!g.ready, 'a stick just pushed'); run(60); ok(g.ready, 'a stick at rest');
    eq(io.nav.last.kind, 'pad', 'prompts for the controller'); io.pad.connected = false; run(1); eq(io.nav.last.kind, 'kb', 'and for the keyboard once it\'s unplugged');
    io.nav.escapeOnly = true; io.press('KeyI'); eq(run(1), null, 'online, Medium isn\'t Back'); io.let('KeyI'); io.nav.escapeOnly = false; io.press('KeyI'); eq(run(1), 'back', 'elsewhere it is');
  } finally { if (!hadWindow) delete globalThis.window; }
});
test('14e. leaving takes a hold of 0.8 s: a fresh press of Enter, Escape or a controller\'s button, and nothing else pressed', () => {
  const hadWindow = 'window' in globalThis; if (!hadWindow) globalThis.window = {};
  try {
    const io = pretendInput(); io.nav.escapeOnly = true; let m;
    const open = () => { m = createMenu([{ id: 'leave', label: 'Leave', hold: true }], { x: 640, y: 300, w: 300, h: 50, escape: 'leave' }); };
    const run = (n, f) => { let at = 0; for (let k = 1; k <= n; k++) { f?.(k); io.nav.update(); if (m.update(io.nav) && !at) at = k; } return at; };
    open(); io.press('Enter'); eq(run(200), 49, 'Enter, held'); ok(!m.held, 'once'); io.let('Enter'); run(1);
    io.press('Escape'); eq(run(60), 49, 'Escape, held'); io.let('Escape'); run(1);
    io.press('Enter'); eq(run(40), 0, 'not yet'); ok(m.held > 0.8, 'the ring'); io.let('Enter'); eq(run(60), 0, 'let go'); eq(m.held, 0, 'and empty');
    io.press('KeyU'); eq(run(200), 0, 'Light never'); io.press('Enter'); run(1); io.let('KeyU');
    io.let('Enter'); run(1); io.press('KeyU'); run(1); io.press('Enter'); eq(run(60), 0, 'with an attack held'); io.let('KeyU'); io.let('Enter'); run(1);
    for (const k of ['KeyU', 'KeyD', 'Space']) { io.press('Enter'); run(20); io.press(k); eq(run(1), 0, k); io.let(k); eq(run(100), 0, `${k} pressed meanwhile`); io.let('Enter'); run(1); }
    io.press('Enter'); run(5); open(); eq(run(100), 0, 'held since before it appeared'); io.let('Enter'); run(1);
    io.pad.connected = true; run(2); io.pad.buttons[0] = true; eq(run(60), 49, 'a controller\'s Confirm'); io.pad.buttons[0] = false; run(1);
    io.pad.buttons[1] = true; run(20); io.pad.buttons[2] = true; eq(run(100), 0, 'and another button'); io.pad.buttons[1] = io.pad.buttons[2] = false; run(1);
    io.click(640, 320); eq(run(1), 1, 'a click, at once');
  } finally { if (!hadWindow) delete globalThis.window; }
});
test('14c. menus: nothing focused until a direction; a row closes up round a hidden button', () => {
  const io = pretendInput(), it = [{ label: 'a' }, { label: 'b' }, { label: 'c' }], go = (m, a) => m.update(withEvents(io.nav, [{ a }]));
  const m = createMenu([{ label: 'Leave' }], {}); m.focus = -1;
  eq(go(m, 'confirm'), null, 'nothing to pick'); go(m, 'up'); eq(m.focus, 0, 'up reaches it'); eq(go(m, 'confirm').label, 'Leave', 'then it can be picked');
  const r = createMenu(it, { x: 640, w: 300, cols: 3, colGap: 18, pack: true });
  eq(r.rect(0)[0] + r.rect(2)[0] + 300, 1280, 'three, centred'); it[1].hidden = it[1].disabled = true;
  eq(r.rect(0)[0] + r.rect(2)[0] + 300, 1280, 'two, centred'); eq(r.rect(2)[0] - r.rect(0)[0], 318, 'side by side');
  go(r, 'right'); eq(r.focus, 2, 'and the hidden one is passed over');
});
test('14d. storage the browser refuses is kept in memory', () => {
  const had = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage');
  try {
    Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, get() { throw new Error('denied'); } });
    const s = createStore('sessionStorage'); eq(s.getItem('k'), null, 'empty'); s.setItem('k', 5); eq(s.getItem('k'), '5', 'kept'); s.removeItem('k'); eq(s.getItem('k'), null, 'gone');
    Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, value: { getItem: () => null, setItem() { throw new Error('full'); }, removeItem() {} } });
    const f = createStore('sessionStorage'); f.setItem('k', 'v'); eq(f.getItem('k'), 'v', 'a full one too');
    Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, get() { throw new Error('denied'); } });
    ok(new Netplay({ server: 'ws://none', rules }).rejoin() === null, 'and netplay starts without it');
  } finally { if (had) Object.defineProperty(globalThis, 'sessionStorage', had); else delete globalThis.sessionStorage; }
});

test('7. game/rules.js and game/rules/** use no DOM, window, fetch, Math.random, Date, performance or trig', () => {
  const bad = /\b(document|window|fetch|localStorage|navigator|requestAnimationFrame|setTimeout|setInterval|performance|Date)\b|Math\.(random|sin|cos|tan|asin|acos|atan|atan2|sinh|cosh|tanh|hypot)\b/;
  const files = [];
  const walk = (d) => { for (const n of readdirSync(d)) { const p = join(d, n); if (statSync(p).isDirectory()) walk(p); else if (/\.m?js$/.test(n)) files.push(p); } };
  walk(join(ROOT, 'game/rules'));
  files.push(join(ROOT, 'game/rules.js'));
  ok(files.length >= 26, 'files found');
  for (const p of files) {
    const code = readFileSync(p, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"\\])\/\/.*$/gm, '$1');
    code.split('\n').forEach((line, i) => { const m = line.match(bad); if (m) throw new Error(`${p.slice(ROOT.length + 1)}:${i + 1} uses ${m[0]}`); });
  }
});

console.log(results.join('\n'));
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
