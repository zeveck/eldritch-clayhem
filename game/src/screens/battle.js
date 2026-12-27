// screens/battle.js: one fight inside the full game (Story, Ladder, Versus,
// Vs CPU, Training). Steps the sim at 60 Hz from both players' devices (or
// the CPU, or the Training dummy), turns sim events into sounds, rumble and
// announcer lines, and draws through render/fight.js. Adds the pause menu
// (Resume, Move List of both current players, Controls, Settings, Report a
// bug, Quit), the controller-unplugged pause with takeover, the first-fight
// tips, "any button skips the intro", and all of Training: dummy modes,
// record and playback, refills, self-Madness, input display, frame data,
// hitboxes and the reset binding. screens/fight.js stays the ?dev=fight screen.

import { createMatch, step, skipIntro, madden, refill } from '../../rules/sim.js';
import { createAI } from '../../rules/ai.js';
import { getSet } from '../../rules/roster.js';
import { B, FP } from '../../rules/consts.js';
import { createFightRenderer } from '../render/fight.js';
import { spritesFor, makeLook, releaseSprites } from '../render/sprites.js';
import { stageUrl, STAGES, godInfo } from '../data/gods.js';
import { PAL, FONT, TITLE, clay, text, shade, prompts, keycap, padGlyph, arrow, para, FOOT } from '../ui/kit.js';
import { createMenu } from '../ui/menu.js';
import { createMoveListView } from '../ui/movelist.js';
import { glyphFor, hudGlyph, promptDevice, deviceName } from '../ui/glyphs.js';

const STUN = ['hitstun', 'blockstun', 'juggle', 'knockdown', 'getup', 'thrown'];
const FREE = ['idle', 'walk', 'crouch', 'guard'];
export const DUMMY_MODES = [
  ['stand', 'Stand'], ['crouch', 'Crouch'], ['jump', 'Jump'], ['block', 'Block all'], ['blockAfter', 'Block after first hit'],
  ['playOnce', 'Playback once'], ['playLoop', 'Playback loop'], ['cpu', 'CPU'],
];

export function createBattle(app, o) {
  const { ctx, input, nav, audio, save } = app;
  const training = o.mode === 'training';
  const humans = [0, 1].filter((i) => !(o.ai && o.ai[i]) && !(training && i === 1));
  const vsCpu = humans.length === 1 && !training;
  const glyph = (p, action) => hudGlyph(input, nav, p, action);
  let render = null, s = null;
  const usedPads = new Set(nav.last?.kind === 'pad' ? [nav.last.index] : []); // pads pressed during this battle
  let paused = null;        // null | 'menu' | 'moves' | 'train' | 'disconnect' | 'tips'
  let pauser = 0, endT = 0, ended = false, t = 0;
  // "Flawless sanity!" only for a real flawless match: the winner never lost
  // health in any round, and the end wasn't forced by the test hook.
  let hurt = [false, false], forced = false;
  let menu = null, moves = null, trainMenu = null;
  let disc = null;          // { player, pad, reconnected }
  let showBoxes = false;
  const tr = training ? {
    dummy: 'stand', level: 4, hpRefill: true, dreadRefill: true, selfMad: 0, inputs: true, data: true,
    rec: [], recFacing: -1, recPhase: null, recT: 0, playI: 0, hitOnce: false, sinceHit: 999, calmT: 0,
    hist: [], last: null, adv: null, dmg: 0, combo: 0,
  } : null;
  let resetHold = null;     // { t } while Training reset is held
  const seed = o.seed ?? ((Date.now() & 0xffff) >>> 0);
  // Fight sounds (the sim's, the Horrors') go on the audio's fight bus, which pauses with the fight.
  const fxAudio = Object.assign(Object.create(audio), { play: (n, op) => audio.play(n, { ...op, fx: true }) });
  let fxHeld = false, lastHorrorCall = -999;

  function matchOpts() {
    return {
      p1: o.p1, p2: o.p2, seed, mode: training ? 'training' : o.mode,
      rounds: training ? 1 : o.rounds ?? save.settings.rounds,
      timer: training ? 0 : o.timer ?? save.settings.timer,
      humanSide: humans[0] ?? 0, hp: o.hp, dread: o.dread,
      ai: training ? [null, null] : (o.ai || [null, null]),
      horrorSkip: [0, 1].map((i) => humans.includes(i) && !!save.data.horrorSeen[[o.p1, o.p2][i]]),
      skipIntro: !!o.skipIntro || training,
    };
  }
  function start(keepTraining = true) {
    releaseSprites([o.p1, o.p2], o.looks || [null, null]);
    render = createFightRenderer(ctx, { glyph, stageUrl: stageUrl(o.stage), gods: [o.p1, o.p2], audio: fxAudio });
    render.R.looks = o.looks || [null, null];
    for (const i of [0, 1]) if (render.R.looks[i]) makeLook([o.p1, o.p2][i], render.R.looks[i]);
    s = createMatch(matchOpts());
    if (window.__game) window.__game.battleState = () => s; // tests: the live sim state (Horror checks)
    render.R.trail = s.f.map((f) => f.hp);
    ended = false; endT = 0; hurt = [false, false]; forced = false; lastHorrorCall = -999;
    if (training && keepTraining) applyTraining();
  }
  function applyTraining() {
    s.ai[1] = tr.dummy === 'cpu' ? createAI(tr.level, seed + 7, 1) : null;
    if (tr.selfMad) madden(s, s.f[0], { angles: [tr.selfMad] });
    tr.playI = 0; tr.hitOnce = false;
  }
  start();
  if (o.tips) paused = 'tips';
  app.music(o.music || STAGES[o.stage]?.music || 'rlyeh');

  // ── sounds, announcer, rumble ──
  function sounds(evs) {
    for (const e of evs) {
      if (e.t === 'sound') fxAudio.play(e.name);
      else if (e.t === 'announce') {
        let line = e.line;
        if (training && /^round-|^sudden/.test(line)) continue; // Training has no rounds to call
        // "Horror!" once per Horror: its windup calls it, the lethal hit would again.
        if (line === 'horror') { if (s.frame - lastHorrorCall < 240) continue; lastHorrorCall = s.frame; }
        // "Madness!" once per Madness: called when it lands (madden), not on the cast's freeze too.
        if (line === 'madness' && evs.some((x) => x.t === 'freeze' && x.kind === 'madness')) continue;
        if (vsCpu && /^player-\d-wins$/.test(line)) line = +line[7] - 1 === humans[0] ? 'you-win' : 'you-lose';
        audio.voice(line);
      } else if (e.t === 'fx' && e.kind === 'hit' && save.settings.vibration) rumble(e.side, e.strength);
      else if (e.t === 'horror' && e.lethal) { save.data.horrorSeen[s.f[e.caster].god] = true; save.write(); }
    }
  }
  function rumble(side, strength) {
    const dev = input.players[side]?.device || '';
    if (!dev.startsWith('pad:')) return;
    try {
      const pad = ((window.__game?.padSource) || (() => navigator.getGamepads()))()[+dev.slice(4)];
      const k = strength === 'H' || strength === 'E' ? 0.8 : 0.45;
      pad?.vibrationActuator?.playEffect?.('dual-rumble', { duration: 110, strongMagnitude: k, weakMagnitude: k / 2 });
    } catch {}
  }

  // ── pause ──
  function pauseMenuItems() {
    const it = [{ id: 'resume', label: 'Resume' }];
    if (training) it.push({ id: 'train', label: 'Training options' });
    it.push({ id: 'moves', label: 'Move List' });
    if (training) it.push({ id: 'reset', label: 'Reset positions' }, { id: 'gods', label: 'Change gods' }, { id: 'stage', label: 'Change stage' });
    it.push({ id: 'controls', label: 'Controls' }, { id: 'settings', label: 'Settings' });
    if (window.gameReport?.shown?.()) it.push({ id: 'report', label: 'Report a bug' });
    it.push({ id: 'quit', label: o.quitLabel || 'Quit to menu' });
    return it;
  }
  function openPause(player) {
    if (ended && !training) return;
    paused = 'menu'; pauser = player;
    const items = pauseMenuItems();
    menu = createMenu(items, { x: 640, y: training ? 168 : 230, w: 400, h: training ? 44 : 50, gap: training ? 8 : 12, font: training ? 24 : 26 });
    menu.onMove = () => audio.play('menu-move');
    audio.play('menu-confirm');
    window.gameReport?.snapshot?.();
  }
  // "Quit story?" (o.quitConfirm: the line under it): a run's progress is lost on Yes.
  let confirmMenu = null;
  function openConfirm() {
    paused = 'confirm';
    confirmMenu = createMenu([{ id: 'no', label: 'No, keep fighting' }, { id: 'yes', label: o.quitLabel || 'Quit' }], { x: 640, y: 330, w: 440, h: 54, gap: 14, font: 26 });
    confirmMenu.onMove = () => audio.play('menu-move');
  }
  function resume() { paused = null; menu = null; moves = null; trainMenu = null; audio.play('menu-back'); window.gameReport?.resumed?.(); input.endFrame(); }
  function openMoves() {
    paused = 'moves';
    moves = createMoveListView({
      tab: pauser,
      sides: () => [0, 1].map((i) => ({ god: s.f[i].god, who: s.ai[i] || (training && i === 1) ? (training ? 'Dummy' : 'CPU') : `P${i + 1}`, angle: s.f[i].mad ? s.f[i].mad.angle : 0, dev: promptDevice(input, nav, humans.includes(i) ? i : humans[0] ?? 0) })),
    });
  }
  function openTrain() {
    paused = 'train';
    const dm = () => DUMMY_MODES.findIndex((d) => d[0] === tr.dummy);
    const on = (v) => (v ? 'On' : 'Off');
    const items = [
      { id: 'dummy', label: 'Dummy', value: () => (tr.dummy === 'cpu' ? `CPU Lv ${tr.level}` : DUMMY_MODES[dm()][1]),
        left: () => { if (tr.dummy === 'cpu' && tr.level > 1) tr.level--; else tr.dummy = DUMMY_MODES[(dm() + DUMMY_MODES.length - 1) % DUMMY_MODES.length][0]; applyTraining(); },
        right: () => { if (tr.dummy === 'cpu' && tr.level < 8) tr.level++; else { tr.dummy = DUMMY_MODES[(dm() + 1) % DUMMY_MODES.length][0]; if (tr.dummy === 'cpu') tr.level = 1; } applyTraining(); } },
      { id: 'hp', label: 'Health refill', value: () => on(tr.hpRefill), left: () => { tr.hpRefill = !tr.hpRefill; }, right: () => { tr.hpRefill = !tr.hpRefill; } },
      { id: 'dread', label: 'Dread refill', value: () => on(tr.dreadRefill), left: () => { tr.dreadRefill = !tr.dreadRefill; }, right: () => { tr.dreadRefill = !tr.dreadRefill; } },
      { id: 'mad', label: 'Madness on me', value: () => (tr.selfMad ? `${tr.selfMad}°` : 'Off'),
        left: () => { tr.selfMad = (tr.selfMad + 270) % 360; setSelfMad(); }, right: () => { tr.selfMad = (tr.selfMad + 90) % 360; setSelfMad(); } },
      { id: 'inputs', label: 'Input display', value: () => on(tr.inputs), left: () => { tr.inputs = !tr.inputs; }, right: () => { tr.inputs = !tr.inputs; } },
      { id: 'data', label: 'Frame data', value: () => on(tr.data), left: () => { tr.data = !tr.data; }, right: () => { tr.data = !tr.data; } },
      { id: 'boxes', label: 'Hitboxes', value: () => on(showBoxes), left: () => { showBoxes = !showBoxes; }, right: () => { showBoxes = !showBoxes; } },
      { id: 'record', label: 'Record the dummy', pick: true },
      { id: 'back', label: 'Back', pick: true },
    ];
    trainMenu = createMenu(items, { x: 640, y: 150, w: 560, h: 46, gap: 8, font: 26 });
    trainMenu.onMove = () => audio.play('menu-move');
  }
  function setSelfMad() { s.f[0].mad = null; if (tr.selfMad) madden(s, s.f[0], { angles: [tr.selfMad] }); }
  function resetPositions() { const keep = { ...tr }; start(false); Object.assign(tr, keep); applyTraining(); tr.adv = null; }
  function startRecord() { tr.recPhase = 'count'; tr.recT = 0; tr.rec = []; audio.play('menu-confirm'); }
  function stopRecord() { if (tr.recPhase === 'rec' && tr.rec.length) { tr.dummy = 'playLoop'; applyTraining(); } tr.recPhase = null; audio.play('menu-back'); }

  // ── takeover after a controller is unplugged ──
  function onDisconnect(i) {
    let p = [0, 1].find((pp) => humans.includes(pp) && input.players[pp].device === `pad:${i}`);
    // a solo keyboard player also plays on any unassigned pad: pause if they were using this one
    if (p === undefined && usedPads.has(i)) p = [0, 1].find((pp) => humans.includes(pp) && input.players[pp].device === 'kb:solo');
    usedPads.delete(i);
    if (p === undefined) return;
    // (unplugged while paused: after the takeover the pause it was in comes back)
    const prev = paused === 'disconnect' ? disc?.prev ?? null : paused;
    disc = { player: p, pad: i, reconnected: false, t: 0, prev };
    paused = 'disconnect';
    window.gameReport?.snapshot?.();
  }
  function discUpdate() {
    disc.t++;
    if (nav.connects().includes(disc.pad)) disc.reconnected = true;
    if (disc.t < 10) return;
    for (const e of nav.events) {
      if (e.a !== 'any') continue;
      const other = input.players[1 - disc.player].device;
      if (e.pad !== undefined) {
        if (other === `pad:${e.pad}`) continue;
        input.setDevice(disc.player, `pad:${e.pad}`);
      } else {
        if (other.startsWith('kb:')) { input.setDevice(1 - disc.player, disc.player === 0 ? 'kb:laptop' : 'kb:left'); input.setDevice(disc.player, disc.player === 0 ? 'kb:left' : 'kb:laptop'); }
        else input.setDevice(disc.player, 'kb:solo');
      }
      const prev = disc.prev;
      disc = null; paused = prev; input.endFrame(); audio.play('menu-confirm');
      if (!prev) window.gameReport?.resumed?.();
      return;
    }
  }

  function checkDevices() {
    const there = new Set(nav.padIds().map((p) => p.index));
    for (const p of humans) {
      const d = input.players[p].device;
      if (d.startsWith('pad:') && !there.has(+d.slice(4))) { onDisconnect(+d.slice(4)); break; }
    }
  }

  // ── training dummy input ──
  function dummyBits() {
    const D = s.f[1], P = s.f[0];
    const back = D.facing > 0 ? B.LEFT : B.RIGHT;
    const blockBits = () => {
      const m = P.mv ? getSet(P.god).moves[P.mv.id] : null;
      return P.air || m?.guard === 'overhead' ? back : back | B.DOWN;
    };
    switch (tr.dummy) {
      case 'crouch': return B.DOWN;
      case 'jump': return B.UP;
      case 'block': return blockBits();
      case 'blockAfter': return tr.hitOnce && tr.sinceHit < 90 ? blockBits() : 0;
      case 'playOnce': case 'playLoop': {
        if (!tr.rec.length) return 0;
        if (tr.playI >= tr.rec.length) { if (tr.dummy === 'playLoop') tr.playI = 0; else return 0; }
        let b = tr.rec[tr.playI++];
        if (D.facing !== tr.recFacing) b = (b & ~(B.LEFT | B.RIGHT)) | (b & B.LEFT ? B.RIGHT : 0) | (b & B.RIGHT ? B.LEFT : 0);
        return b;
      }
      default: return 0;
    }
  }
  function trainingStep(in0) {
    let in1 = 0;
    if (tr.recPhase === 'count') { tr.recT++; in0 = 0; if (tr.recT >= 90) { tr.recPhase = 'rec'; tr.recT = 0; tr.recFacing = s.f[1].facing; } }
    else if (tr.recPhase === 'rec') { in1 = in0; in0 = 0; tr.rec.push(in1); tr.recT++; if (tr.recT >= 600) stopRecord(); }
    else if (!s.ai[1]) in1 = dummyBits();
    return [in0, in1];
  }
  function trainingAfter(prevHp) {
    const [P, D] = s.f;
    if (tr.dreadRefill) refill(s, 0, { dread: true });
    const stunned = STUN.includes(D.act) || STUN.includes(P.act);
    tr.calmT = stunned ? 0 : tr.calmT + 1;
    if (tr.hpRefill && tr.calmT === 50) { refill(s, 0, { hp: true }); refill(s, 1, { hp: true }); render.R.trail = s.f.map((f) => f.hp); }
    tr.sinceHit++;
    for (const e of s.ev) {
      if (e.t === 'fx' && (e.kind === 'hit' || e.kind === 'block') && e.side === 1) {
        tr.hitOnce = true; tr.sinceHit = 0;
        tr.adv = { kind: e.kind, a: 0, d: 0, done: false };
      }
      if (e.t === 'combo' && e.side === 0) { tr.combo = e.hits; tr.comboDmg = e.dmg; }
    }
    if (D.hp < prevHp[1]) tr.dmg = prevHp[1] - D.hp;
    // frame advantage: count until each side is free again
    if (tr.adv && !tr.adv.done) {
      const free = (f) => FREE.includes(f.act);
      if (!free(P)) tr.adv.a++;
      if (!free(D)) tr.adv.d++;
      if (free(P) && free(D)) { tr.adv.done = true; tr.adv.v = tr.adv.d - tr.adv.a; }
      if (tr.adv.a > 200) tr.adv = null;
    }
    // the move P1 is doing
    if (P.mv && (!tr.last || !tr.wasMv || tr.last.id !== P.mv.id || P.mv.t < tr.lastT)) {
      const m = getSet(P.god).moves[P.mv.id];
      tr.last = { id: P.mv.id, name: m.kind === 'normal' ? P.mv.id : m.id, m };
      // a fresh move (not a combo going on) clears the last one's results, so
      // a whiff shows '-' rather than the damage of the hit before it
      if (!STUN.includes(D.act)) { tr.dmg = 0; tr.combo = 0; tr.comboDmg = 0; tr.adv = null; }
    }
    tr.lastT = P.mv ? P.mv.t : 0;
    tr.wasMv = !!P.mv;
    if (s.match.over) { if (++endT > 90) resetPositions(); }
  }

  // ── drawing helpers (Training) ──
  function bitsRow(bits) {
    const parts = [];
    const dx = (bits & B.RIGHT ? 1 : 0) - (bits & B.LEFT ? 1 : 0), dy = (bits & B.DOWN ? 1 : 0) - (bits & B.UP ? 1 : 0);
    // (the Move List's button names, shortened: not key letters, which the prompts use)
    const btn = [['Light', B.L], ['Med', B.M], ['Heavy', B.H], ['Eld', B.E], ['Throw', B.THROW], ['Mad', B.MAD], ['Snap', B.SNAP], ['Dash', B.DASH]].filter(([, b]) => bits & b).map(([n]) => n);
    return { dx, dy, btn: btn.join(' ') };
  }
  function drawTraining() {
    const [P, D] = s.f;
    // panels step aside while a Horror cinematic has the screen
    const cine = render.horrorShowing(s);
    // input history
    if (tr.inputs && !cine) {
      // (below the Madness compass while P1 is maddened, so the two don't overlap)
      const oy = P.mad ? 180 : 0, rows = P.mad ? 11 : 13;
      clay(ctx, 14, 128 + oy, 150, 330 - (13 - rows) * 22, { fill: 'rgba(18,14,34,0.72)', r: 12, lw: 2 });
      text(ctx, 'Inputs', 26, 150 + oy, { font: FONT(16, 700), color: PAL.yellow });
      tr.hist.slice(-rows).reverse().forEach(([b, n], i) => {
        const r = bitsRow(b), y = 172 + oy + i * 22;
        if (r.dx || r.dy) arrow(ctx, 36, y, r.dx, r.dy, 15, PAL.bone); else { ctx.fillStyle = PAL.grey; ctx.beginPath(); ctx.arc(36, y, 3, 0, 7); ctx.fill(); }
        text(ctx, r.btn, 52, y + 5, { font: FONT(13, 700), color: PAL.bone, maxW: 84 });
        text(ctx, String(Math.min(n, 99)), 152, y + 5, { font: FONT(12, 500), color: PAL.grey, align: 'right' });
      });
    }
    // frame data
    if (tr.data && !cine) {
      const fy = D.mad ? 180 : 0; // below the dummy's Madness compass while it is maddened
      clay(ctx, 1066, 128 + fy, 200, 196, { fill: 'rgba(18,14,34,0.72)', r: 12, lw: 2 });
      text(ctx, 'Frame data', 1078, 150 + fy, { font: FONT(16, 700), color: PAL.yellow });
      const L = (k, v, y) => { text(ctx, k, 1078, y, { font: FONT(14, 500), color: PAL.dim }); text(ctx, v, 1254, y, { font: FONT(15, 700), align: 'right' }); };
      const m = tr.last?.m;
      L('Move', m ? (m.kind === 'normal' ? tr.last.id : godMoveName(P.god, m)) : '-', 174 + fy);
      L('Startup', m ? `${m.startup}f` : '-', 196 + fy);
      L('Active', m ? `${m.active}f` : '-', 218 + fy);
      L('Recovery', m ? `${m.recovery}f` : '-', 240 + fy);
      L('Damage', tr.dmg ? String(tr.dmg) : '-', 262 + fy);
      L('Combo', tr.combo ? `${tr.combo} hits, ${tr.comboDmg || 0}` : '-', 284 + fy);
      const adv = tr.adv?.done ? `${tr.adv.v > 0 ? '+' : ''}${tr.adv.v} on ${tr.adv.kind}` : '-';
      L('Advantage', adv, 306 + fy);
    }
    // dummy line and record state
    // (the hint lines hide while a menu is open, its own prompts go there, and
    // through any Horror cinematic, which has the screen to itself)
    const hideHints = !!paused || render.horrorShowing(s);
    const dl = tr.recPhase || hideHints ? '' : `Dummy: ${tr.dummy === 'cpu' ? 'CPU Lv ' + tr.level : DUMMY_MODES.find((d) => d[0] === tr.dummy)[1]}`;
    if (dl) text(ctx, dl, 640, 708, { font: FONT(16, 600), color: PAL.dim, align: 'center', stroke: 'rgba(10,7,20,0.8)', lw: 4 });
    if (tr.recPhase === 'count') {
      text(ctx, `REC  ${3 - Math.floor(tr.recT / 30)}`, 640, 330, { font: TITLE(90), color: PAL.red, align: 'center', stroke: PAL.abyss, lw: 10 });
      text(ctx, 'Your controls will move the dummy', 640, 380, { font: FONT(24, 600), align: 'center', stroke: PAL.abyss, lw: 5 });
    } else if (tr.recPhase === 'rec') {
      ctx.fillStyle = PAL.red; ctx.beginPath(); ctx.arc(470, 150, 10, 0, 7); ctx.fill();
      text(ctx, 'REC', 488, 157, { font: FONT(22, 700), color: PAL.red });
      ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(540, 140, 300, 18);
      ctx.fillStyle = PAL.red; ctx.fillRect(540, 140, 300 * (1 - tr.recT / 600), 18);
      text(ctx, 'Hold Training reset to stop', 640, 186, { font: FONT(17, 600), align: 'center', stroke: PAL.abyss, lw: 4 });
    } else if (!hideHints) {
      const g = glyphFor(input, nav, 0, 'reset');
      const pr = [[g, 'Tap: reset   Hold: record the dummy']];
      prompts(ctx, pr, 640, 664, { h: 24 });
    }
  }
  function godMoveName(god, m) { return godInfo(god) && m ? (m.kind === 'special' ? (godInfo(god).specials[(+(/\d/.exec(m.clip) || [1])[0]) - 1]?.[0] || m.id) : m.kind === 'madness' ? 'Madness' : m.kind === 'horror' ? 'Horror' : m.id) : '-'; }

  function drawTips() {
    shade(ctx, 0.6);
    clay(ctx, 240, 150, 800, 420, { fill: 'rgba(42,35,80,0.96)', glow: 'rgba(224,192,64,0.35)' });
    text(ctx, 'Before you fight', 640, 210, { font: TITLE(52), color: PAL.yellow, align: 'center' });
    const p = humans[0] ?? 0;
    const g = (a) => glyphFor(input, nav, p, a);
    const rows = [
      [[g(s.f[p].facing > 0 ? 'left' : 'right')], 'Hold back (away from your foe) to block. Hold down-back for low attacks.'],
      [[g('light'), g('medium'), g('heavy')], 'Chain Light, Medium, Heavy: each cancels into the next on hit or block.'],
      [[g('madness')], 'At 50 Dread, Madness twists your foe\'s controls. At 100, a Horror.'],
    ];
    rows.forEach(([gl, words], i) => {
      let x = 290; const y = 262 + i * 92;
      for (const gg of gl) x += (gg.key ? keycap(ctx, gg.key, x, y, 34) : padGlyph(ctx, gg.fam, gg.pad, x, y, 34)) + 6;
      para(ctx, words, Math.max(x + 14, 470), y + 14, 520, { font: FONT(22, 500), lh: 28 });
    });
    prompts(ctx, [[nav.glyph('confirm'), 'Fight!']], 640, 530, { h: 30 });
  }

  function drawDisconnect() {
    shade(ctx, 0.7);
    clay(ctx, 220, 230, 840, 190, { fill: 'rgba(42,35,80,0.96)', glow: 'rgba(216,84,74,0.4)' });
    text(ctx, `Controller ${disc.pad + 1} disconnected`, 640, 290, { font: TITLE(48), color: PAL.yellow, align: 'center' });
    para(ctx, disc.reconnected ? 'It\'s back. Press any button to fight on.' : `Reconnect it, or press any key or button on another device to take over for Player ${disc.player + 1}.`, 280, 340, 720, { font: FONT(24, 500), lh: 32, align: 'center' });
  }

  return {
    name: 'battle',
    get state() { return s; },
    get paused() { return !!paused; },
    get pauseState() { return paused; },
    get training() { return tr; },
    get opts() { return o; },
    get boxesOn() { return showBoxes; },
    toggleBoxes() { showBoxes = !showBoxes; },
    skipIntro() { skipIntro(s); },
    markForced() { forced = true; }, // the debug hook ended this fight
    start: (x) => { Object.assign(o, x || {}); start(); },
    onDisconnect,
    leave() { audio.dropFx(); window.gameReport?.resumed?.(); },
    // A controller unplugged while another screen was on top (Controls,
    // Settings from the pause menu; the VS screen before this one) is caught here.
    enter() { checkDevices(); },
    resumeTop() { checkDevices(); },
    update() {
      t++;
      if (!!paused !== fxHeld) { fxHeld = !!paused; if (fxHeld) audio.pauseFx(); else audio.resumeFx(); }
      input.poll();
      for (const e of nav.events) if (e.a === 'any' && e.pad !== undefined) usedPads.add(e.pad);
      for (const i of nav.disconnects()) onDisconnect(i);
      if (paused === 'disconnect') { discUpdate(); input.endFrame(); return; }
      if (paused === 'tips') {
        if (nav.events.some((e) => e.a === 'confirm' || e.a === 'space' || (e.a === 'any' && e.pad !== undefined && e.button === 0)) || nav.mouse.clicked) { paused = null; save.set('tips', true); }
        input.endFrame(); return;
      }
      if (paused) {
        if (paused === 'menu') {
          const pick = menu.update({ ...nav, events: nav.events.filter((e) => !e.esc && e.a !== 'start'), from: nav.from, mouse: nav.mouse });
          if (pick === 'back') resume();
          else if (pick) {
            audio.play('menu-confirm');
            const id = pick.id;
            if (id === 'resume') resume();
            else if (id === 'moves') openMoves();
            else if (id === 'train') openTrain();
            else if (id === 'reset') { resetPositions(); resume(); }
            else if (id === 'gods') o.onChangeGods?.();
            else if (id === 'stage') o.onChangeStage?.();
            else if (id === 'controls') app.push(app.screens.controls());
            else if (id === 'settings') app.push(app.screens.settings());
            else if (id === 'report') window.gameReport?.open?.();
            else if (id === 'quit') {
              if (o.quitConfirm) openConfirm();
              else { window.gameReport?.resumed?.(); o.onQuit ? o.onQuit() : app.toMenu(); }
            }
          }
        } else if (paused === 'confirm') {
          const pick = confirmMenu.update({ ...nav, events: nav.events.filter((e) => !e.esc && e.a !== 'start'), from: nav.from, mouse: nav.mouse });
          if (pick === 'back' || pick?.id === 'no') { paused = 'menu'; confirmMenu = null; audio.play('menu-back'); }
          else if (pick?.id === 'yes') { audio.play('menu-confirm'); window.gameReport?.resumed?.(); o.onQuit ? o.onQuit() : app.toMenu(); }
        } else if (paused === 'moves') {
          if (moves.update({ ...nav, events: nav.events.filter((e) => !e.esc) }) === 'back') { paused = 'menu'; audio.play('menu-back'); }
        } else if (paused === 'train') {
          const pick = trainMenu.update({ ...nav, events: nav.events.filter((e) => !e.esc), from: nav.from, mouse: nav.mouse });
          if (pick === 'back' || pick?.id === 'back') { paused = 'menu'; audio.play('menu-back'); }
          else if (pick?.id === 'record') { resume(); startRecord(); }
          // (Enter on a value row steps it on, as right does: On/Off flips, choices cycle)
          else if (pick?.right) { pick.right(); trainMenu.onMove?.(); }
        }
        input.endFrame();
        return;
      }
      // Training reset: tap resets, hold 1 s records.
      if (training && resetHold) {
        const down = nav.keyHeld('Backspace') || nav.anyPadHeld(8);
        if (down) { resetHold.t++; if (resetHold.t === 60) { if (tr.recPhase) stopRecord(); else startRecord(); } }
        else { if (resetHold.t < 60) { if (tr.recPhase) stopRecord(); else resetPositions(); } resetHold = null; }
      }
      const typing = !!window.gameReport?.isOpen?.(); // a report opened as the match ended, which doesn't pause
      let in0 = humans.includes(0) && !typing ? input.bits(0) : 0;
      let in1 = humans.includes(1) && !typing ? input.bits(1) : 0;
      // any button skips the intro, once both atlases are in
      if (s.round.phase === 'intro' && s.round.n === 1 && (in0 | in1) & (B.L | B.M | B.H | B.E) && [o.p1, o.p2].every((g) => spritesFor(g)?.ready)) skipIntro(s);
      if (training) {
        const last = tr.hist[tr.hist.length - 1];
        if (last && last[0] === in0) last[1]++; else { tr.hist.push([in0, 1]); if (tr.hist.length > 40) tr.hist.shift(); }
        [in0, in1] = trainingStep(in0);
      }
      const prevHp = s.f.map((f) => f.hp);
      step(s, in0, in1);
      s.f.forEach((f, i) => { if (f.hp < prevHp[i]) hurt[i] = true; });
      render.onEvents(s, s.ev);
      sounds(s.ev);
      if (training) trainingAfter(prevHp);
      else if (s.match.over && !ended) {
        endT++;
        if (endT > 150 || (endT > 40 && nav.events.some((e) => e.a === 'confirm'))) {
          ended = true;
          o.onEnd?.({ winner: s.match.winner, draw: s.match.draw, hp: s.f.map((f) => f.hp), perfect: s.match.winner !== null && !forced && !hurt[s.match.winner] && s.f[s.match.winner].hp === s.f[s.match.winner].maxHp, s });
        }
      }
      input.endFrame();
    },
    // The world (warped by the screen-warp pass), then renderOver: the HUD,
    // the training panels and the menus, drawn after the warp so they stay straight.
    render() {
      render.R.effects = save.settings.effects; // Horror sequences: Full / Reduced / Off (reduced motion)
      render.R.names = training ? [null, 'Dummy'] : null; // (the HUD names the training dummy as the select screen does)
      render.draw(s, { boxes: showBoxes, paused: !!paused, hud: false });
    },
    renderOver() {
      render.drawHud(s);
      if (training && paused !== 'moves') drawTraining();
      if (paused === 'tips') drawTips();
      else if (paused === 'menu') {
        shade(ctx, 0.62);
        text(ctx, training ? 'Training' : 'Paused', 640, training ? 140 : 190, { font: TITLE(64), color: PAL.yellow, align: 'center', stroke: PAL.abyss, lw: 8 });
        menu.draw(ctx);
        prompts(ctx, [[nav.glyph('confirm'), 'Select'], [nav.glyph('back'), 'Resume']], 640, FOOT, { h: 24 });
      } else if (paused === 'moves') moves.draw(ctx, input, nav);
      else if (paused === 'train') {
        shade(ctx, 0.66);
        text(ctx, 'Training options', 640, 118, { font: TITLE(56), color: PAL.yellow, align: 'center', stroke: PAL.abyss, lw: 8 });
        trainMenu.draw(ctx);
        prompts(ctx, [[[nav.glyph('left'), nav.glyph('right')], 'Change'], [nav.glyph('back'), 'Back']], 640, FOOT, { h: 24 });
      } else if (paused === 'confirm') {
        shade(ctx, 0.8);
        text(ctx, 'Quit?', 640, 220, { font: TITLE(72), color: PAL.yellow, align: 'center', stroke: PAL.abyss, lw: 8 });
        text(ctx, o.quitConfirm, 640, 280, { font: FONT(26, 500), color: PAL.bone, align: 'center', stroke: PAL.abyss, lw: 5 });
        confirmMenu.draw(ctx);
        prompts(ctx, [[nav.glyph('confirm'), 'Select'], [nav.glyph('back'), 'Back']], 640, FOOT, { h: 24 });
      } else if (paused === 'disconnect') drawDisconnect();
    },
    warp(reduced) { return paused ? {} : render.warp(s, reduced); },
    system(action, player) {
      if (paused === 'disconnect' || paused === 'tips') return;
      if (action === 'pause') {
        if (!paused) openPause(player);
        else if (paused === 'menu') resume();
        else { paused = 'menu'; audio.play('menu-back'); }
      }
      if (action === 'reset' && training && !paused) resetHold = { t: 0 };
    },
    pauseNow() { if (!paused) openPause(0); },
    buttons() {
      if (paused === 'menu') return menu.buttons();
      if (paused === 'train') return trainMenu.buttons();
      if (paused === 'confirm') return confirmMenu.buttons();
      if (paused === 'moves') return moves.buttons();
      return [];
    },
    frameName() { return paused ? `battle>${paused === 'menu' ? 'pause' : paused}` : s.horror ? 'battle>horror' : 'battle'; },
  };
}
