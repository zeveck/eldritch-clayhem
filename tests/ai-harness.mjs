// tests/ai-harness.mjs: CPU vs CPU headless on the sim (design "AI harness").
//   node tests/ai-harness.mjs [--quick] [--only ramp,levels,masher,boss,story,balance,loops,stuck,dread,madness,madcost]
//                            [--gods shoggoth,cthulhu] [--levels 1,4,7] [--boss-hp n]
// Seeded and fast-forward. Exits non-zero if a pass/fail check fails;
// "report" lines are measurements to tune against.

import { createMatch, step, madden } from '../game/src/fight/sim.js';
import { gods } from '../game/src/fight/roster.js';
import { rotateDirs } from '../game/src/fight/inputs.js';
import { B, DIR_BITS, BOSS_HP } from '../game/src/fight/consts.js';

const args = process.argv.slice(2);
const QUICK = args.includes('--quick');
const only = (args[args.indexOf('--only') + 1] || '').split(',').filter((x) => args.includes('--only') && x);
const want = (k) => !only.length || only.includes(k);
// --gods a,b: every match is a vs b (each controller plays both gods, sides alternate);
// default: the capsule mirror. --levels 1,4,7: the ramp only for those levels' pairs (n vs n+1 is
// skipped unless both are listed) plus a round-robin report between the listed levels.
const GODS = args.includes('--gods') ? args[args.indexOf('--gods') + 1].split(',') : null;
const LEVELS = args.includes('--levels') ? args[args.indexOf('--levels') + 1].split(',').map(Number) : null;
// With more than two gods, matches cycle through every ordered pair of different gods.
const PAIRS = GODS && GODS.length > 2 ? GODS.flatMap((a) => GODS.filter((b) => b !== a).map((b) => [a, b])) : null;
const godsFor = (i) => (PAIRS ? PAIRS[(i >> 1) % PAIRS.length]
  : GODS ? ((i >> 1) & 1 ? [GODS[1], GODS[0]] : [GODS[0], GODS[1]]) : [undefined, undefined]);
const N = (full, quick) => (QUICK ? quick : full);
const t0 = Date.now();
let failed = 0;
const line = (ok, msg) => { console.log(`${ok === null ? 'report' : ok ? 'ok    ' : 'FAIL  '} ${msg}`); if (ok === false) failed++; };
const pct = (a, b) => `${((100 * a) / b).toFixed(1)}%`;

// A masher: walks forward and presses random buttons at a novice's mashing
// rate (about 6 a second), with its own LCG.
function masher(seed) {
  let x = seed >>> 0;
  const r = () => { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return x >>> 8; };
  let hold = 0, held = 0;
  return (s, side) => {
    const me = s.f[side], foe = s.f[1 - side];
    const fwd = foe.x > me.x ? B.RIGHT : B.LEFT;
    // About 6 presses a second (a novice's mashing), each held 3 frames.
    if (held > 0) held--; else hold = 0;
    if (!hold && r() % 10 === 0) { hold = [B.L, B.M, B.H, B.E, B.L, B.M][r() % 6]; held = 3; }
    const dir = r() % 10 < 7 ? fwd : r() % 2 ? B.DOWN : 0;
    return dir | hold;
  };
}

// Play one match. ctl = { level, perfectLow } (sim CPU) or { bot: fn }.
function match(c0, c1, seed, opts = {}) {
  const ai = [c0.bot ? null : c0, c1.bot ? null : c1];
  const g = opts.gods || [undefined, undefined];
  const s = createMatch({ seed, ai, rounds: opts.rounds ?? 3, timer: 99, hp: opts.hp, skipIntro: true, mode: 'cpu', p1: g[0], p2: g[1] });
  const stats = { frames: 0, maxCombo: 0, maxHits: 0, firstDread50: [null, null], horrors: 0, stuck: 0, fightFrames: 0 };
  let still = 0, lastX = [s.f[0].x, s.f[1].x];
  while (!s.match.over && stats.frames < 60 * 60 * 8) {
    const in0 = c0.bot ? c0.bot(s, 0) : 0, in1 = c1.bot ? c1.bot(s, 1) : 0;
    step(s, in0, in1);
    stats.frames++;
    if (s.round.phase === 'fight') {
      stats.fightFrames++;
      for (const f of s.f) {
        if (f.dread >= 5000 && stats.firstDread50[f.side] === null) stats.firstDread50[f.side] = stats.fightFrames;
        if (f.comboDmg > stats.maxCombo) stats.maxCombo = f.comboDmg;
        if (f.combo > stats.maxHits) stats.maxHits = f.combo;
      }
      const hit = s.ev.some((e) => e.t === 'fx' && (e.kind === 'hit' || e.kind === 'block'));
      const moved = s.f.some((f, i) => f.x !== lastX[i]) || s.f.some((f) => f.act === 'move');
      still = hit || moved ? 0 : still + 1;
      if (still >= 600) { stats.stuck++; still = 0; }
    }
    if (s.ev.some((e) => e.t === 'horror')) stats.horrors++;
    lastX = [s.f[0].x, s.f[1].x];
  }
  return { winner: s.match.winner, draw: s.match.draw, ...stats };
}

// n matches of A vs B, sides alternating. Returns A's wins etc.
function series(A, B_, n, seed, opts) {
  let a = 0, b = 0, d = 0;
  const all = [];
  for (let i = 0; i < n; i++) {
    const swap = i & 1;
    // A plays gods[0] of godsFor(i): with sides swapped, gods swap with them.
    const [ga, gb] = godsFor(i);
    const r = swap ? match(B_(i), A(i), seed + i, { ...opts, gods: [gb, ga] }) : match(A(i), B_(i), seed + i, { ...opts, gods: [ga, gb] });
    all.push(r);
    if (r.winner === null) d++;
    else if ((r.winner === 0) !== !!swap) a++; else b++;
  }
  return { a, b, d, n, all };
}
const lv = (level, extra = {}) => () => ({ level, ...extra });

console.log(`AI harness${QUICK ? ' (--quick)' : ''}: ${GODS ? `matches ${GODS.join(' vs ')}` : `capsule mirror (gods known: ${gods().join(', ')})`}`);

if (want('ramp')) {
  // 1,600 a pair is good to about ±2.5 points (200 was only good to ±7, too rough to tune by). The
  // closest pairs really sit at 58-62%, so the floor is 55%. --quick (100 a pair) is only a smoke test.
  const n = N(1600, 100), floor = 0.55;
  for (let L = 1; L <= 7; L++) {
    if (LEVELS && !(LEVELS.includes(L) && LEVELS.includes(L + 1))) continue;
    const r = series(lv(L + 1), lv(L), n, 1000 * L);
    line(r.a / n >= floor, `ramp: level ${L + 1} beats level ${L} in ${pct(r.a, n)} of ${n} (draws ${r.d})`);
  }
}

if (LEVELS && want('levels')) {
  // Round robin between the listed levels (a report), with per-god win rates.
  const n = N(100, 40);
  for (let a = 0; a < LEVELS.length; a++) for (let b = a + 1; b < LEVELS.length; b++) {
    const hi = LEVELS[b], lo = LEVELS[a];
    const r = series(lv(hi), lv(lo), n, 3000 + 100 * hi + lo);
    const byGod = {};
    r.all.forEach((m, i) => {
      if (!GODS || m.winner === null) return;
      const swap = i & 1; const [ga, gb] = godsFor(i);
      const gods2 = swap ? [gb, ga] : [ga, gb];
      byGod[gods2[m.winner]] = (byGod[gods2[m.winner]] || 0) + 1;
    });
    line(r.a > r.b, `levels: level ${hi} beats level ${lo} in ${pct(r.a, n)} of ${n} (draws ${r.d})${GODS ? `; wins by god: ${Object.entries(byGod).map(([g, w]) => `${g} ${w}`).join(', ')}` : ''}`);
  }
  for (const L of LEVELS) {
    // Same-level mirror of the pair: how even the two gods are at that level.
    const r = series(lv(L), lv(L), n * (PAIRS ? 3 : 1), 4000 + L);
    let g0 = 0, tot = 0;
    const won = {}, played = {};
    r.all.forEach((m, i) => {
      const swap = i & 1; const [ga, gb] = godsFor(i); const g2 = swap ? [gb, ga] : [ga, gb];
      for (const g of g2) played[g] = (played[g] || 0) + 1;
      if (m.winner === null) return; tot++;
      won[g2[m.winner]] = (won[g2[m.winner]] || 0) + 1;
      if (g2[m.winner] === (GODS || ['capsule'])[0]) g0++;
    });
    const avgLen = r.all.reduce((a, m) => a + m.frames, 0) / r.all.length / 60;
    const per = PAIRS ? `; win rate by god: ${GODS.map((g) => `${g} ${pct(won[g] || 0, played[g] || 1)} of ${played[g] || 0}`).join(', ')}` : `: ${GODS ? GODS[0] : 'P1'} wins ${pct(g0, Math.max(1, tot))} of ${tot} decided`;
    line(null, `levels: level ${L} vs level ${L}${per}; avg match ${avgLen.toFixed(0)} s; stuck ${r.all.reduce((a, m) => a + m.stuck, 0)}`);
  }
}

if (want('masher')) {
  const n = N(200, 100);
  const m = (i) => ({ bot: masher(77 + i) });
  const r1 = series(m, lv(1), n, 5000);
  line(r1.a / n >= 0.7, `masher beats level 1 in ${pct(r1.a, n)} of ${n}`);
  const r3 = series(lv(3), m, n, 6000);
  line(r3.a / n >= 0.8, `level 3 beats the masher in ${pct(r3.a, n)} of ${n}`);
}

if (want('boss')) {
  const n = N(200, 40);
  // Intermediate (a player who climbed six fights: level 5, perfect low blocking) vs the
  // level-7 boss at BOSS_HP (or --boss-hp n), best of 3.
  const bossHp = args.includes('--boss-hp') ? +args[args.indexOf('--boss-hp') + 1] : BOSS_HP;
  let wins = 0;
  const byGod = {};
  for (let i = 0; i < n; i++) {
    const swap = i & 1;
    const hp = swap ? [bossHp, 1000] : [1000, bossHp];
    const [gi, gb] = godsFor(i);
    const inter = { level: 5, perfectLow: true }, boss = { level: 7 };
    const r = swap ? match(boss, inter, 9000 + i, { hp, gods: [gb, gi] }) : match(inter, boss, 9000 + i, { hp, gods: [gi, gb] });
    if (r.winner !== null && (r.winner === 0) !== !!swap) { wins++; byGod[gi || 'capsule'] = (byGod[gi || 'capsule'] || 0) + 1; }
  }
  const p = wins / n;
  line(p >= 0.2 && p <= 0.4, `beatable boss: intermediate (level 5, perfect low) beats level 7 (${bossHp} HP) in ${pct(wins, n)} of ${n} (target 20–40%)${GODS ? `; intermediate wins as ${Object.entries(byGod).map(([g, w]) => `${g} ${w}`).join(', ')}` : ''}`);
}

if (want('story') && GODS && GODS.includes('yogsothoth') && GODS.includes('nyarlathotep')) {
  // The story's two bosses, both level 7 at BOSS_HP vs the intermediate (level 5, perfect low):
  // Yog-Sothoth (the boss of every other god's story; challengers cycle through the cast) and
  // Nyarlathotep unmasked (the boss of Yog-Sothoth's own story).
  const n = N(200, 40);
  const bossHp = args.includes('--boss-hp') ? +args[args.indexOf('--boss-hp') + 1] : BOSS_HP;
  const others = GODS.filter((g) => g !== 'yogsothoth');
  for (const [boss, challengers] of [['yogsothoth', others], ['nyarlathotep', ['yogsothoth']]]) {
    let wins = 0; const byGod = {};
    for (let i = 0; i < n; i++) {
      const swap = i & 1, gi = challengers[(i >> 1) % challengers.length];
      const hp = swap ? [bossHp, 1000] : [1000, bossHp];
      const inter = { level: 5, perfectLow: true }, cpu = { level: 7 };
      const r = swap ? match(cpu, inter, 15000 + i, { hp, gods: [boss, gi] }) : match(inter, cpu, 15000 + i, { hp, gods: [gi, boss] });
      if (r.winner !== null && (r.winner === 0) !== !!swap) { wins++; byGod[gi] = (byGod[gi] || 0) + 1; }
    }
    const p = wins / n;
    line(p >= 0.2 && p <= 0.4, `story boss ${boss}: intermediate (level 5, perfect low) wins ${pct(wins, n)} of ${n} vs level 7 (${bossHp} HP) (target 20–40%); wins as ${Object.entries(byGod).map(([g, w]) => `${g} ${w}`).join(', ')}`);
  }
}

if (want('balance')) {
  const n = N(10, 6);
  const list = GODS || ['capsule'];
  let p1 = 0, tot = 0;
  const winsBy = {};
  for (const g1 of list) for (const g2 of list) for (let i = 0; i < n; i++) {
    const r = match({ level: 8 }, { level: 8 }, 12000 + i, { gods: [g1, g2] });
    if (r.winner === null) continue;
    tot++; if (r.winner === 0) p1++;
    winsBy[g1] = (winsBy[g1] || 0) + (r.winner === 0 ? 1 : 0);
  }
  const bias = Math.abs(p1 / tot - 0.5) * 100;
  line(null, `balance: level 8 mirror, P1 side wins ${pct(p1, tot)} of ${tot} (side bias ${bias.toFixed(1)}%; flagged over 5% once there are 9 gods)`);
}

let pool = null;
const getPool = () => {
  if (pool) return pool;
  pool = [];
  const n = N(12, 4);
  for (let L = 1; L <= 8; L++) for (let i = 0; i < n; i++) pool.push({ L, ...match({ level: L }, { level: L }, 20000 + L * 100 + i, { gods: godsFor(i) }) });
  return pool;
};

if (want('loops')) {
  const p = getPool();
  const big = p.filter((r) => r.maxCombo > 600);
  const most = Math.max(...p.map((r) => r.maxCombo));
  const hits = Math.max(...p.map((r) => r.maxHits));
  line(big.length === 0, `loops: no combo over 600 damage (max ${most}, longest ${hits} hits, ${p.length} matches)`);
  line(hits <= 12, `loops: no repeating sequence (longest combo ${hits} hits ≤ 12)`);
}

if (want('stuck')) {
  const p = getPool();
  const stuck = p.reduce((a, r) => a + r.stuck, 0);
  line(stuck === 0, `stuck: ${stuck} stretches of 10 s with no hit and nobody moving (${p.length} matches, levels 1–8)`);
}

if (want('dread')) {
  const p = getPool().filter((r) => r.L >= 5);
  const firsts = p.flatMap((r) => r.firstDread50.filter((x) => x !== null)).sort((a, b) => a - b);
  const med = firsts.length ? firsts[firsts.length >> 1] / 60 : NaN;
  const hpm = p.reduce((a, r) => a + r.horrors, 0) / p.length;
  line(null, `dread: median time to first 50 Dread at levels 5–8 = ${med.toFixed(1)} s (target 30–40)`);
  line(null, `dread: Horrors per match at levels 5–8 = ${hpm.toFixed(2)} (target 0.5–1.5)`);
}

if (want('madness')) {
  // A maddened CPU vs a passive dummy for 10 s, at 90° and 270° (levels 7–8 may Snap Out of
  // 180°), 8 seeds each: how long until it copes, and how often its directions still come out wrong.
  for (let L = 1; L <= 8; L++) {
    let maxQuiet = 0, early = [0, 0], late = [0, 0], all = [0, 0];
    const fixed = [];
    for (let k = 0; k < 16; k++) {
      const ang = k & 1 ? 270 : 90;
      const s = createMatch({ seed: 31 + L + 100 * k, ai: [{ level: L }, null], skipIntro: true, p1: GODS?.[(k >> 1) % GODS.length], p2: GODS?.[0] });
      while (s.round.phase !== 'fight') step(s);
      s.f[0].x = -250 * 256; s.f[1].x = 250 * 256;
      madden(s, s.f[0], { angles: [ang] });
      let quiet = 0, at = null;
      for (let i = 0; i < 600 && s.f[0].mad; i++) {
        step(s, 0, 0);
        const ai = s.ai[0], bits = ai.last;
        // (no buttons and no direction, while free to act)
        quiet = bits || !['idle', 'walk', 'crouch', 'guard'].includes(s.f[0].act) ? 0 : quiet + 1; maxQuiet = Math.max(maxQuiet, quiet);
        if (ai.comp && at === null) at = i;
        // Effective direction after the sim's rotation vs the CPU's intent.
        if (ai.ib & DIR_BITS) {
          const wrong = (rotateDirs(bits, ang) & DIR_BITS) !== (ai.ib & DIR_BITS) ? 1 : 0;
          for (const c of [all, i < 60 ? early : at !== null ? late : null]) if (c) { c[0] += wrong; c[1]++; }
        }
      }
      if (at !== null) fixed.push(at);
    }
    const share = (c) => c[0] / Math.max(1, c[1]);
    if (L <= 3) line(maxQuiet < 120 && share(all) > 0.4, `madness: level ${L} keeps acting while maddened (longest pause ${maxQuiet}f < 120f) and moves wrong (${pct(...all)} of direction frames)`);
    else {
      const med = fixed.sort((x, y) => x - y)[fixed.length >> 1];
      line(maxQuiet < 120 && share(early) > 0.9 && fixed.length === 16 && med >= 90 && med <= 300 && share(late) > 0.08 && share(late) < 0.5,
        `madness: level ${L} struggles, then copes: ${pct(...early)} of directions wrong in the first second, adjusts after ${(med / 60).toFixed(1)} s (1.5–5), then slips ${pct(...late)} (8–50%); longest pause ${maxQuiet}f < 120f`);
    }
  }
}

if (want('madcost')) {
  // What a Madness costs levels 4–8: the same 10 s between equal CPUs with and without it, at each
  // angle, in health (lost more + dealt less). Also the story's boss against the intermediate.
  const n = N(300, 60), list = GODS || ['capsule'];
  const tenSeconds = (seed, side, ang, ais, hp) => {
    const s = createMatch({ seed, ai: ais, rounds: 3, timer: 99, skipIntro: true, mode: 'cpu', hp, p1: list[seed % list.length], p2: list[(seed * 5 + 1 + ((seed / list.length) | 0)) % list.length] });
    while (s.round.phase !== 'fight') step(s);
    for (let i = 0; i < 120; i++) step(s);
    const h = s.f.map((f) => f.hp);
    if (ang) madden(s, s.f[side], { angles: [ang] }, 1 - side);
    for (let i = 0; i < 600 && s.round.phase === 'fight'; i++) step(s);
    return { lost: h[side] - s.f[side].hp, net: h[side] - s.f[side].hp - (h[1 - side] - s.f[1 - side].hp) };
  };
  for (const [name, L, foe, hp] of [[4], [5], [6], [7], [8], [7, { level: 5, perfectLow: true }, BOSS_HP]].map(([L, foe, hp]) => [foe ? `the boss (level ${L}, ${hp} HP, vs the intermediate)` : `level ${L}`, L, foe || { level: L }, hp || 1000])) {
    if (LEVELS && !LEVELS.includes(L)) continue;
    const cost = {}, lost = { 0: 0, 90: 0, 180: 0, 270: 0 };
    for (const a of [90, 180, 270]) cost[a] = 0;
    for (let i = 1; i <= n; i++) {
      const side = i & 1, ais = side ? [foe, { level: L }] : [{ level: L }, foe], hps = side ? [1000, hp] : [hp, 1000];
      const base = tenSeconds(i, side, 0, ais, hps);
      lost[0] += base.lost / n;
      for (const a of [90, 180, 270]) { const r = tenSeconds(i, side, a, ais, hps); cost[a] += (r.net - base.net) / n; lost[a] += r.lost / n; }
    }
    const v = Object.values(cost), worst = Math.max(lost[90], lost[180], lost[270]);
    line(Math.min(...v) >= (QUICK ? 0 : 25) && Math.max(...v) <= 300 && worst <= hp / 2,
      `madcost: Madness costs ${name} ${v.map((c, i) => `${c.toFixed(0)} at ${[90, 180, 270][i]}°`).join(', ')} health over 10 s (each 25–300); it loses ${lost[0].toFixed(0)} without, up to ${worst.toFixed(0)} with (at most half its health)`);
  }
}

console.log(`\n${failed ? `${failed} check(s) failed` : 'all checks passed'} in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
process.exit(failed ? 1 : 0);
