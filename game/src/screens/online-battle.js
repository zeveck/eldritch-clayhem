// screens/online-battle.js: the fight of an online match. It draws the match's
// state fresh every frame (a replay replaces it) through render/fight.js, and
// never pauses: Escape / Start opens a small Leave panel over the live fight.
// The presses, and which events are certain, are ../online.js's business.
// screens/battle.js is the local fight.

import { createFightRenderer } from '../render/fight.js';
import { makeLook, releaseSprites } from '../render/sprites.js';
import { stageUrl, STAGES } from '../data/gods.js';
import { PAL, FONT, clay, text, para, prompts, keycap, padGlyph, padGlyphWidth } from '../ui/kit.js';
import { createMenu } from '../ui/menu.js';
import { createGuard } from '../ui/guard.js';
import { createMoveListView } from '../ui/movelist.js';
import { glyphFor, promptDevice } from '../ui/glyphs.js';
import { padName } from '../input.js';
import { createOverlay } from './online.js';

const TIP_FRAMES = 420;

export function onlineBattle(app) {
  const { ctx, input, nav, audio, save, online } = app;
  const m = online.match(), you = online.you;
  const gods = m.fighters.map((f) => f.god), looks = m.fighters.map((f) => (f.color ? 'p2' : null));
  const fxAudio = Object.assign(Object.create(audio), { play: (n, op) => audio.play(n, { ...op, fx: true }) });
  // The key or button for an action, on the device used last (all of them work).
  const label = (p, action) => {
    if (p !== you) return '';
    if (nav.last.kind === 'pad') return padName(nav.last.fam, input.controls.pad.pad(action)[0]);
    const c = input.controls.solo, k = c.keys(action)[0];
    return k ? c.label(k) : '';
  };
  releaseSprites(gods, looks);
  const render = createFightRenderer(ctx, { label, stageUrl: stageUrl(m.stage), gods, audio: fxAudio });
  const R = render.R;
  R.looks = looks; R.own = you;
  R.tags = [0, 1].map((i) => (i === you ? 'You' : 'Friend'));
  looks.forEach((l, i) => { if (l) makeLook(gods[i], l); });
  R.trail = online.sim().f.map((f) => f.hp);
  app.music(STAGES[m.stage]?.music || 'rlyeh');

  let t = 0, endT = 0, done = false, fxHeld = false, lastHorrorCall = -999, drawn = null;
  let panel = null;       // { menu, guard, moves }
  const ov = createOverlay(app, { fight: true });
  const usedPads = new Set(nav.last.kind === 'pad' ? [nav.last.index] : []);
  let unplugged = null;   // { pad, t }
  // A newcomer's three tips, as small plates in round 1.
  let tipT = save.data.tips ? -1 : 0;
  // The first time ever maddened online: the larger Snap Out plate, until that Madness ends for certain
  // (it shows from the predicted match, a few frames before the certain one is maddened).
  let bigPlate = !save.data.onlineMad, surelyMad = false;

  // ── sounds, announcer, rumble ──
  function happened(evs, s) {
    for (const e of evs) {
      render.onEvents(s, [e]);
      if (e.t === 'sound') fxAudio.play(e.name);
      else if (e.t === 'announce') {
        let line = e.line;
        if (line === 'horror') { if (e.f - lastHorrorCall < 240) continue; lastHorrorCall = e.f; } // once per Horror
        if (line === 'madness' && e.with?.some((x) => x.t === 'freeze' && x.kind === 'madness')) continue; // when it lands, not at the cast
        if (/^player-\d-wins$/.test(line)) line = +line[7] - 1 === you ? 'you-win' : 'you-lose';
        audio.voice(line);
      } else if (e.t === 'fx' && e.kind === 'hit' && e.side === you && save.settings.vibration) rumble(e.strength);
      else if (e.t === 'horror' && e.lethal) { save.data.horrorSeen[gods[e.caster]] = true; save.write(); }
    }
  }
  function rumble(strength) {
    if (nav.last.kind !== 'pad') return;
    try {
      const pad = ((window.__game?.padSource) || (() => navigator.getGamepads()))()[nav.last.index];
      const k = strength === 'H' || strength === 'E' ? 0.8 : 0.45;
      pad?.vibrationActuator?.playEffect?.('dual-rumble', { duration: 110, strongMagnitude: k, weakMagnitude: k / 2 });
    } catch {}
  }

  // ── the Leave panel ──
  const PX = you === 0 ? 210 : 1070; // over your own side's edge
  function openPanel() {
    const menu = createMenu([{ id: 'keep', label: 'Keep fighting' }, { id: 'moves', label: 'Move List' }, { id: 'leave', label: 'Leave' }], { x: PX, y: 366, w: 270, h: 48, gap: 10, font: 24 });
    menu.onMove = () => audio.play('menu-move');
    panel = { menu, guard: createGuard(nav, { quiet: 1 }), moves: null };
    online.mute(true);
    audio.play('menu-confirm');
  }
  function closePanel() { panel = null; online.mute(false); audio.play('menu-back'); }
  function panelUpdate() {
    // (battle.js's rule: Escape / Start is system(), not a menu event)
    let events = nav.events.filter((e) => !e.esc && e.a !== 'start');
    if (panel.moves) {
      if (panel.moves.update({ ...nav, events, mouse: nav.mouse }) === 'back') { panel.moves = null; audio.play('menu-back'); }
      return;
    }
    // Someone mashing attack hasn't chosen anything: half a second, and all buttons let go once.
    // (It opened because they asked for it, so the arrows work at once.)
    const now = panel.guard.pass();
    if (!panel.guard.ready) events = events.filter((e) => /^(up|down)$/.test(e.a));
    const pick = panel.menu.update({ events, from: nav.from, mouse: now.mouse });
    if (pick === 'back' || pick?.id === 'keep') closePanel();
    else if (pick?.id === 'moves') {
      audio.play('menu-confirm');
      panel.moves = createMoveListView({
        tab: you,
        sides: () => { const s = online.sim(); return [0, 1].map((i) => ({ god: gods[i], who: i === you ? 'You' : 'Friend', angle: s.f[i].mad ? s.f[i].mad.angle : 0, dev: promptDevice(input, nav, 0) })); },
      });
    } else if (pick?.id === 'leave') { audio.play('menu-confirm'); online.leave(); }
  }
  function drawPanel() {
    if (panel.moves) {
      panel.moves.draw(ctx, input, nav);
      clay(ctx, 16, 680, 262, 34, { fill: 'rgba(130,40,60,0.95)', r: 12, lw: 2 });
      text(ctx, 'The fight is still going!', 147, 703, { font: FONT(18, 700), align: 'center' });
      return;
    }
    clay(ctx, PX - 180, 300, 360, 330, { fill: 'rgba(27,21,48,0.93)', r: 22, glow: 'rgba(216,84,74,0.4)' });
    text(ctx, 'The fight is still going!', PX, 342, { font: FONT(24, 700), color: PAL.yellow, align: 'center' });
    panel.menu.draw(ctx);
    text(ctx, 'If you leave, your friend wins.', PX, 562, { font: FONT(18, 500), color: PAL.dim, align: 'center' });
    prompts(ctx, [[nav.glyph('confirm'), 'Select'], [nav.glyph('start'), 'Close']], PX, 586, { h: 24, gap: 24 });
  }

  // ── small things over the fight ──
  const glyph = (g, x, y, h) => (g.key ? keycap(ctx, g.key, x, y, h) : padGlyph(ctx, g.fam, g.pad, x, y, h));
  R.plate = (i, cx, y) => {
    if (i !== you || !bigPlate) return false;
    // the box hangs from the compass, inside the screen
    const w = 330, x = i === 0 ? 80 : 1200 - w, k = 1 + 0.04 * Math.sin(Math.floor(t / 5) * 0.9);
    clay(ctx, x, y - 4, w, 124, { fill: 'rgba(90,30,60,0.95)', edge: PAL.yellow, r: 18, lw: 4, glow: 'rgba(224,192,64,0.6)' });
    const g = glyphFor(input, nav, 0, 'snap'), h = 40;
    ctx.font = FONT(28, 700);
    const gw = g.key ? 0 : padGlyphWidth(ctx, g.fam, g.pad, h);
    ctx.save(); ctx.translate(x + w / 2, y + 26); ctx.scale(k, k); ctx.translate(-(x + w / 2), -(y + 26));
    const adv = glyph(g, x + 40, y + 6, h);
    text(ctx, 'Snap Out', x + 40 + Math.max(adv, gw) + 14, y + 36, { font: FONT(28, 700), color: PAL.yellow });
    ctx.restore();
    para(ctx, 'Your directions are turned! This fixes it, for some health.', x + 16, y + 74, w - 32, { font: FONT(18, 600), lh: 23, align: 'center' });
    return true;
  };
  function drawTip() {
    const G = (a) => glyphFor(input, nav, 0, a);
    const away = you === 0 ? 'left' : 'right';
    const back = nav.last.kind === 'pad' ? { pad: you === 0 ? 14 : 15, fam: nav.last.fam } : { key: input.controls.solo.keys(away)[0] };
    const rows = [
      [[back], 'Hold back, away from your foe, to block.'],
      [[G('light'), G('medium'), G('heavy')], 'Chain Light, Medium, Heavy.'],
      [[G('madness')], 'At 50 Dread: twist their controls. At 100: Horror.'],
    ];
    const [gl, words] = rows[Math.min(2, Math.floor(tipT / TIP_FRAMES))];
    ctx.font = FONT(19, 600);
    const ww = ctx.measureText(words).width, gw = gl.reduce((a, g) => a + (g.key ? 34 : padGlyphWidth(ctx, g.fam, g.pad, 30)) + 6, 0);
    const w = Math.min(520, ww + gw + 44), x = 640 - w / 2;
    clay(ctx, x, 652, w, 50, { fill: 'rgba(27,21,48,0.9)', edge: PAL.yellow, r: 16, lw: 3 });
    let gx = x + 18;
    for (const g of gl) gx += glyph(g, gx, 662, 30) + 6;
    text(ctx, words, gx + 6, 684, { font: FONT(19, 600), maxW: x + w - gx - 20 });
  }
  function drawLight() {
    const slow = online.slow, weak = slow || online.lost;
    ctx.save();
    ctx.strokeStyle = PAL.abyss; ctx.lineWidth = 4; ctx.lineJoin = 'round';
    for (let i = 0; i < 4; i++) { // signal bars, clear of the round pips above
      const h = 6 + i * 4, x = 624 + i * 8.5;
      ctx.beginPath(); ctx.roundRect(x, 126 - h, 6, h, 2);
      ctx.stroke(); ctx.fillStyle = weak ? (i ? 'rgba(90,80,110,0.9)' : '#e8a030') : '#6cc07a'; ctx.fill();
    }
    ctx.restore();
    if (slow) text(ctx, 'Slow connection', 640, 147, { font: FONT(16, 700), color: '#f0b850', align: 'center', stroke: PAL.abyss, lw: 4 });
  }
  function banner(words, y, col = PAL.bone) {
    ctx.font = FONT(20, 600);
    const w = ctx.measureText(words).width + 48;
    clay(ctx, 640 - w / 2, y, w, 42, { fill: 'rgba(27,21,48,0.92)', r: 14, lw: 3 });
    text(ctx, words, 640, y + 28, { font: FONT(20, 600), color: col, align: 'center' });
  }

  return {
    name: 'online-battle', online: true, paused: false,
    get state() { return online.sim(); },
    get drawn() { return drawn; },
    leave() { online.mute(false); audio.dropFx(); },
    update() {
      t++;
      const s = online.sim();
      if (!s) return;
      const held = !!ov.kind;
      if (held !== fxHeld) { fxHeld = held; if (held) audio.pauseFx(); else audio.resumeFx(); }
      for (const e of nav.events) if (e.a === 'any' && e.pad !== undefined) usedPads.add(e.pad);
      for (const i of nav.disconnects()) if (usedPads.delete(i)) unplugged = { pad: i, t: 0 };
      if (unplugged && (nav.connects().includes(unplugged.pad) || (++unplugged.t > 60 && nav.events.some((e) => e.a === 'any')) || unplugged.t > 900)) unplugged = null;

      happened(online.events(), s);
      const end = online.ended;
      if (end) {
        if (panel) closePanel();
        endT++;
        online.playOn();
        const whole = !!online.sim()?.match.over; // else it stopped short: only a moment for the banner
        const press = nav.events.some((e) => e.a === 'confirm');
        if (!done && (endT > (whole ? 150 : 100) || (endT > 40 && press))) { done = true; online.results(); }
        return;
      }
      if (ov.update()) { if (panel) { panel = null; online.mute(false); } return; }
      if (panel) panelUpdate();

      const sure = online.sure();
      if (tipT >= 0 && sure.round.phase === 'fight') { if (++tipT >= TIP_FRAMES * 3) { tipT = -1; save.set('tips', true); } }
      if (tipT > 0 && sure.round.n > 1) { tipT = -1; save.set('tips', true); }
      if (bigPlate && sure.f[you].mad) surelyMad = true;
      else if (bigPlate && surelyMad) { bigPlate = false; save.set('onlineMad', true); }
    },
    render() {
      const now = online.sim();
      if (!now) return;
      const sure = online.sure() || now;
      R.sure = sure;
      R.effects = save.settings.effects;
      // A Horror waits for its first frame to be certain: until then, the freeze before it.
      const h = now.horror || now.cine;
      drawn = h && sure.frame < now.frame - h.t ? sure : now;
      const r = sure.round;
      R.marker = r.phase === 'intro' || (r.phase === 'fight' && r.t < 120) ? you : undefined;
      render.draw(drawn, { hud: false });
    },
    renderOver() {
      if (!drawn) return;
      render.drawHud(drawn);
      const cine = render.horrorShowing(drawn);
      if (!drawn.horror) drawLight();
      const end = online.ended;
      if (end) { if (end.note && !drawn.match.over) banner(end.note, 380, PAL.yellow); return; }
      if (tipT >= 0 && !cine && !panel && drawn.round.phase === 'fight') drawTip();
      if (unplugged) banner('Controller disconnected: use the keyboard, or plug it back in', 158);
      if (panel) drawPanel();
      ov.draw();
    },
    warp(reduced) { return drawn && !panel?.moves ? render.warp(drawn, reduced) : {}; },
    // Escape / Start (and losing the window's focus opens nothing).
    system(action) {
      if (action !== 'pause' || ov.kind || online.ended) return;
      if (!panel) openPanel();
      else if (panel.moves) { panel.moves = null; audio.play('menu-back'); }
      else closePanel();
    },
    buttons: () => ov.buttons() || (panel ? (panel.moves || panel.menu).buttons() : []),
    sub: () => ({ panel: panel ? (panel.moves ? 'moves' : 'menu') : null, armed: !!panel?.guard.ready, overlay: ov.kind, tip: tipT >= 0, unplugged: !!unplugged, bigPlate: bigPlate && !!drawn?.f[you].mad, slow: online.slow }),
    frameName: () => (panel ? 'online-battle>panel' : drawn?.horror ? 'online-battle>horror' : 'online-battle'),
  };
}
