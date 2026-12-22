// screens/select.js: character select. A 3×3 grid of clay portraits (the
// three story unlocks sealed with their hint until opened; gods whose fight
// code isn't in yet show "Coming soon"), the hovered god's idle loop with its
// name, epithet, style line and difficulty stars, P1 on the left and P2 on
// the right. Each player moves their own cursor with their own device.
// Throw toggles the P2 colour; Snap Out opens the Move List (again, or Back, closes it).
// o: { kind: '1p' | 'cpu' | '2p' | 'training', title, done([g1, g2], looks), back(), allowLocked }
// Online (screens/online.js): kind 'online' and o.online = { you (this player's side),
// read() → { you, friend } as rules.js readMatch gives them, change({ god, color, locked }), line() }.
// It can open while someone is still attacking (a rematch): nothing locks in its first second,
// nor until all is let go once. Leaving is the frame's (screens/online.js); Back only unlocks.
// The cursor is yours only; the friend's side shows what the match says, and the match goes on by itself.

import { ORDER, godInfo, portraitUrl } from '../data/gods.js';
import { PAL, FONT, TITLE, backdrop, clay, text, para, stars, prompts, contain, rr, img, shade, keycap, padGlyph, FOOT } from '../ui/kit.js';
import { drawIdle, idleBox, previewOf } from '../ui/preview.js';
import { createMoveListView } from '../ui/movelist.js';
import { glyphFor, promptDevice } from '../ui/glyphs.js';
import { createGuard } from '../ui/guard.js';
import { sigil } from '../ui/menu.js';

const CELL = 128, GAP = 12, X0 = 640 - (3 * CELL + 2 * GAP) / 2, Y0 = 150;
const COLS = [PAL.green, PAL.lilac];
const NAMES = { light: 'Light', medium: 'Medium', heavy: 'Heavy', eldritch: 'Eldritch', throw: 'Throw', madness: 'Madness', snap: 'Snap Out' };

export function selectScreen(app, o) {
  const { ctx, nav, audio, input, save } = app;
  let t = 0;
  const two = o.kind === '2p';
  const net = o.online || null;
  const versusPick = two || o.kind === 'cpu'; // "Open all fighters" is for Versus (both kinds)
  // cursors: index into ORDER; picks: god or null; looks
  const cur = [0, two ? 2 : 0];
  if (o.preset) { cur[0] = Math.max(0, ORDER.indexOf(o.preset[0])); if (o.preset[1]) cur[1] = Math.max(0, ORDER.indexOf(o.preset[1])); }
  const pick = [null, null];
  const look = [null, null];
  let stage2 = false;          // 1P picking the second god (cpu / training)
  let movesDev = 'any';
  let moves = null, movesFor = 0;
  let doneT = 0;
  let friend = null; // online: how the friend's picking stands
  if (net) {
    const r = net.read().you;
    cur[net.you] = Math.max(0, ORDER.indexOf(r.god)); look[net.you] = r.color ? 'p2' : null; pick[net.you] = r.locked ? r.god : null;
    cur[1 - net.you] = -1;
  }
  const tell = () => net?.change({ god: ORDER[cur[net.you]], color: look[net.you] ? 1 : 0, locked: !!pick[net.you] });
  // The friend's side, and a lock the time limit made, come from the match.
  function readNet() {
    const r = net.read(), i = 1 - net.you;
    if (r.friend.locked && !pick[i]) audio.play('menu-confirm');
    friend = r.friend;
    cur[i] = friend.chosen ? ORDER.indexOf(friend.god) : -1;
    pick[i] = friend.locked ? friend.god : null; look[i] = friend.color ? 'p2' : null;
    if (r.you.auto) { cur[net.you] = ORDER.indexOf(r.you.god); pick[net.you] = r.you.god; look[net.you] = r.you.color ? 'p2' : null; }
  }
  if (net) readNet();
  const guard = net ? createGuard(nav, { wait: 66 }) : null;
  app.music('select');

  const openGod = (g) => app.available(g) && (save.isUnlocked(g) || o.allowLocked || (versusPick && save.settings.openAll));
  const devOf = (p) => (two ? input.players[p].device : 'any');
  const who = (p) => (net ? (p === net.you ? 'You' : 'Friend') : o.kind === 'cpu' && p === 1 ? 'CPU' : o.kind === 'training' && p === 1 ? 'Dummy' : `P${p + 1}`);
  const firstKb = () => Math.max(0, [0, 1].find((p) => input.players[p].device.startsWith('kb:')) ?? 0);
  const activeP = () => (net ? net.you : two ? null : stage2 ? 1 : 0);

  function move(p, dx, dy) {
    const c = cur[p], x = c % 3, y = Math.floor(c / 3);
    cur[p] = ((y + dy + 3) % 3) * 3 + ((x + dx + 3) % 3);
    audio.play('menu-move');
  }
  function confirm(p) {
    const g = ORDER[cur[p]];
    if (!openGod(g)) { audio.play('menu-back'); return; }
    pick[p] = g;
    if (!net && pick[0] && pick[1] && pick[0] === pick[1] && !look[1] && !look[0]) look[1] = 'p2';
    audio.play('menu-confirm');
    const v = godInfo(g).voice; if (v) audio.voice(`name-${v}`);
    if (!net && !two && p === 0 && o.kind !== '1p') { stage2 = true; cur[1] = cur[0] === 0 ? 1 : 0; if (o.preset?.[1]) cur[1] = ORDER.indexOf(o.preset[1]); }
  }
  function back(p) {
    if (pick[p]) { pick[p] = null; audio.play('menu-back'); return; }
    if (net) return;
    if (!net && !two && p === 1) { stage2 = false; pick[0] = null; audio.play('menu-back'); return; }
    if (!two || p === 0 || !pick[0]) { audio.play('menu-back'); o.back?.(); }
  }
  function finished() {
    if (net) return false; // (the match says when)
    if (o.kind === '1p') return !!pick[0];
    return !!pick[0] && !!pick[1];
  }

  return {
    name: 'select',
    update() {
      t++;
      if (net) readNet();
      const held = guard && guard.pass() !== nav; // only moving, Escape and the mouse yet
      if (moves) {
        // Snap Out again (or Back) closes it, as Back closes the pause Move List.
        const again = nav.events.some((e) => e.a === 'snap' && nav.from(e, movesDev));
        if (again || moves.update(nav) === 'back') { moves = null; audio.play('menu-back'); }
        return;
      }
      if (finished()) { if (++doneT === 30) o.done([pick[0], pick[1]], look.slice()); return; }
      const players = two ? [0, 1] : [activeP()];
      for (const e of nav.events) {
        for (const p of players) {
          if (!nav.from(e, devOf(p))) continue;
          // Enter / Escape belong to the first keyboard player only
          if (two && e.kb?.has('*') && e.kb.size === 1 && p !== firstKb()) continue;
          if (pick[p] && e.a !== 'back') continue;
          if (held && !e.esc && !/^(left|right|up|down)$/.test(e.a)) continue;
          if (e.a === 'left') move(p, -1, 0); else if (e.a === 'right') move(p, 1, 0);
          else if (e.a === 'up') move(p, 0, -1); else if (e.a === 'down') move(p, 0, 1);
          else if (e.a === 'confirm') confirm(p);
          else if (e.a === 'back') back(p);
          else if (e.a === 'throw') { look[p] = look[p] ? null : 'p2'; audio.play('menu-move'); }
        }
      }
      // mouse: hover moves the active (or P1's) cursor, click picks
      const ms = nav.mouse;
      const mp = two ? (pick[0] ? 1 : 0) : activeP();
      for (let i = 0; i < 9; i++) {
        const [x, y] = cell(i);
        const inside = (px, py) => px >= x && px <= x + CELL && py >= y && py <= y + CELL;
        if (ms.moved && inside(ms.x, ms.y) && !pick[mp] && cur[mp] !== i) { cur[mp] = i; audio.play('menu-move'); }
        if (ms.clicked && inside(ms.clicked.x, ms.clicked.y) && !pick[mp]) { cur[mp] = i; confirm(mp); }
      }
      if (!net && ms.clicked && ms.clicked.y > 660 && ms.clicked.x < 300) back(mp);
      tell();
      // Snap Out: the Move List of the hovered god (Snap Out again or Back closes it)
      for (const e of nav.events) {
        if (e.a !== 'snap' || moves || held) continue;
        const p = players.find((pp) => nav.from(e, devOf(pp)));
        if (p === undefined) continue;
        const g = ORDER[cur[p]];
        if (app.available(g)) {
          movesFor = p; movesDev = devOf(p);
          moves = createMoveListView({ sides: () => [{ god: ORDER[cur[movesFor]], who: who(movesFor), angle: 0, dev: promptDevice(input, nav, two ? p : 0) }] });
          audio.play('menu-confirm');
        }
      }
    },
    render() {
      backdrop(ctx, t);
      text(ctx, o.title || 'Choose your god', 640, 82, { font: TITLE(60), color: PAL.yellow, align: 'center', stroke: PAL.abyss, lw: 8 });
      if (net) {
        const l = net.line();
        if (l) text(ctx, l.text, 640, 124, { font: FONT(l.big ? 30 : 22, l.big ? 700 : 600), color: l.big ? PAL.yellow : PAL.green, align: 'center', stroke: PAL.abyss, lw: 6 });
      } else if (!two && o.kind !== '1p') text(ctx, stage2 ? (o.kind === 'training' ? 'Now choose the dummy' : 'Now choose your opponent') : 'Choose your god', 640, 122, { font: FONT(22, 600), color: COLS[stage2 ? 1 : 0], align: 'center' });
      // grid
      for (let i = 0; i < 9; i++) drawCell(i);
      // side panels
      const show = net ? [0, 1] : [0, 1].filter((p) => two || o.kind !== '1p' ? (p === 0 || stage2 || two) : p === 0);
      for (const p of show) drawSide(p);
      if (o.kind === '1p') drawInfo(ORDER[cur[0]]);
      if (net) drawControls();
      // prompts
      const p = two ? 0 : activeP();
      if (two) {
        for (const pp of [0, 1]) {
          const dev = input.players[pp].device;
          const G = (a) => (dev.startsWith('pad:') ? { pad: a === 'light' ? 0 : a === 'medium' ? 1 : input.controls.pad.pad(a)[0], fam: nav.padFam(+dev.slice(4)) } : { key: (input.controls[dev.slice(3)] || input.controls.solo).keys(a)[0] });
          prompts(ctx, [[G('light'), 'Choose'], [G('medium'), 'Back'], [G('throw'), 'Colour'], [G('snap'), 'Move List']], pp === 0 ? 215 : 1065, FOOT, { h: 22, gap: 14 });
        }
        text(ctx, 'Each player moves their own cursor', 640, 600, { font: FONT(17, 500), color: PAL.dim, align: 'center' });
      } else {
        const items = net && pick[net.you] ? [[nav.glyph('back'), 'Change']] : [[nav.glyph('confirm'), net ? 'Lock in' : 'Choose'], net ? [nav.glyph('back'), 'Leave', 'Hold'] : [nav.glyph('back'), 'Back']];
        items.push([glyphFor(input, nav, 0, 'throw'), 'Colour'], [glyphFor(input, nav, 0, 'snap'), 'Move List']);
        prompts(ctx, items, 640, FOOT, { h: 24 });
      }
      if (moves) moves.draw(ctx, input, nav);
      if (finished() && doneT > 0) { ctx.fillStyle = `rgba(10,7,20,${Math.min(0.5, doneT / 40)})`; ctx.fillRect(0, 0, 1280, 720); }
    },
    buttons() {
      if (moves) return moves.buttons();
      return ORDER.map((g, i) => { const [x, y] = cell(i); return { label: godInfo(g).name + (openGod(g) ? '' : app.available(g) ? ' (sealed)' : ' (coming soon)'), x, y, w: CELL, h: CELL }; });
    },
    usesBack: () => !!moves || (!!net && !!pick[net.you]),
    sub: () => ({ cur: cur.map((c) => ORDER[c]), pick: pick.slice(), look: look.slice(), stage2, moves: !!moves }),
  };

  function cell(i) { return [X0 + (i % 3) * (CELL + GAP), Y0 + Math.floor(i / 3) * (CELL + GAP)]; }
  function drawCell(i) {
    const g = ORDER[i], [x, y] = cell(i);
    const avail = app.available(g), unlocked = save.isUnlocked(g) || o.allowLocked || (versusPick && save.settings.openAll);
    clay(ctx, x, y, CELL, CELL, { fill: 'rgba(42,35,80,0.95)', r: 16, lw: 3 });
    ctx.save(); rr(ctx, x + 4, y + 4, CELL - 8, CELL - 8, 12); ctx.clip();
    const gi = godInfo(g);
    const g2 = ctx.createLinearGradient(0, y, 0, y + CELL); g2.addColorStop(0, '#3a2f60'); g2.addColorStop(1, '#1b1530');
    ctx.fillStyle = g2; ctx.fillRect(x, y, CELL, CELL);
    if (!unlocked) {
      const m = img('assets/ui/logo-mark.webp');
      if (m.ok) { ctx.globalAlpha = 0.55; ctx.filter = 'grayscale(0.7) brightness(0.6)'; ctx.drawImage(m.im, x + 8, y + 8, CELL - 16, CELL - 16); ctx.filter = 'none'; ctx.globalAlpha = 1; }
      text(ctx, '???', x + CELL / 2, y + CELL / 2 + 14, { font: TITLE(44), color: PAL.yellow, align: 'center', stroke: PAL.abyss, lw: 6 });
    } else {
      if (!contain(ctx, portraitUrl(g), x - 6, y - 2, CELL + 12, CELL + 12, avail ? 1 : 0.35)) drawIdle(ctx, g, 0, x + CELL / 2, y + CELL - 4, 0.55);
      if (!avail) text(ctx, 'Coming soon', x + CELL / 2, y + CELL / 2 + 6, { font: FONT(17, 700), color: PAL.bone, align: 'center', stroke: PAL.abyss, lw: 5 });
    }
    ctx.restore();
    if (save.data.clears[g]) { // story crest
      ctx.save(); ctx.translate(x + CELL - 20, y + 20); ctx.fillStyle = PAL.yellow; ctx.strokeStyle = PAL.abyss; ctx.lineWidth = 3;
      ctx.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 6 : 13, a = -Math.PI / 2 + (k * Math.PI) / 5; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.stroke(); ctx.fill(); ctx.restore();
    }
    // cursors
    const ps = [0, 1].filter((p) => cur[p] === i && (two || net || p === activeP() || pick[p]));
    ps.forEach((p, k) => {
      ctx.save(); ctx.lineWidth = 5; ctx.strokeStyle = COLS[p];
      if (pick[p]) { ctx.shadowColor = COLS[p]; ctx.shadowBlur = 16; }
      rr(ctx, x - 3 - k * 5, y - 3 - k * 5, CELL + 6 + k * 10, CELL + 6 + k * 10, 18); ctx.stroke(); ctx.restore();
      const tag = who(p);
      ctx.font = FONT(14, 700);
      const tw = Math.max(36, Math.ceil(ctx.measureText(tag).width) + 14);
      const tx = p === 0 ? x + 4 : x + CELL - 4 - tw;
      ctx.fillStyle = COLS[p]; rr(ctx, tx, y + CELL - 26, tw, 22, 8); ctx.fill();
      text(ctx, tag, tx + tw / 2, y + CELL - 9, { font: FONT(14, 700), color: PAL.abyss, align: 'center' });
    });
  }
  function drawInfo(g) {
    const gi = godInfo(g);
    const unlocked = save.isUnlocked(g) || o.allowLocked;
    clay(ctx, 890, 150, 370, 408, { fill: 'rgba(18,14,34,0.6)', r: 22, lw: 3 });
    if (!unlocked) { text(ctx, '???', 1075, 360, { font: TITLE(64), color: PAL.grey, align: 'center' }); return; }
    let y = 188;
    if (o.ladder) {
      // the ladder's rules, its seven opponents (five drawn at random, then the
      // god's rival and its boss) and the difficulty it runs at
      text(ctx, 'Seven fights against the CPU', 910, y, { font: FONT(17, 700), color: PAL.yellow }); y += 26;
      y += para(ctx, 'Five gods drawn at random, then your rival, then the boss. Each fight a little harder; lose and you can continue. No story cards.', 910, y, 330, { font: FONT(16, 500), lh: 21, color: PAL.bone }) + 6;
      const foes = [null, null, null, null, null, gi.rival, gi.boss];
      foes.forEach((fg, k) => {
        const px = 910 + k * 48, py = y;
        ctx.save(); rr(ctx, px, py, 42, 42, 10); ctx.fillStyle = k === 6 ? '#3a1f3a' : k === 5 ? '#2a3a5a' : '#2a2350'; ctx.fill(); ctx.clip();
        const known = fg && (save.isUnlocked(fg) || o.allowLocked);
        if (known) { if (fg === 'nyarlathotep' && k === 6) ctx.filter = 'brightness(0.62) contrast(1.25) sepia(0.3) hue-rotate(-18deg)'; contain(ctx, portraitUrl(fg), px - 3, py - 1, 48, 48); ctx.filter = 'none'; }
        else text(ctx, '?', px + 21, py + 31, { font: TITLE(28), color: k >= 5 ? PAL.yellow : PAL.dim, align: 'center' });
        ctx.restore();
        ctx.lineWidth = 2; ctx.strokeStyle = k === 6 ? PAL.red : k === 5 ? PAL.lilac : 'rgba(14,10,26,0.9)'; rr(ctx, px, py, 42, 42, 10); ctx.stroke();
      });
      text(ctx, 'Rival', 910 + 5 * 48 + 21, y + 60, { font: FONT(13, 600), color: PAL.lilac, align: 'center' });
      text(ctx, 'Boss', 910 + 6 * 48 + 21, y + 60, { font: FONT(13, 600), color: PAL.red, align: 'center' });
      for (let k = 0; k < 5; k++) text(ctx, String(k + 1), 910 + k * 48 + 21, y + 60, { font: FONT(13, 600), color: PAL.dim, align: 'center' });
      y += 88;
      text(ctx, 'Difficulty', 910, y, { font: FONT(15, 600), color: PAL.dim }); text(ctx, `${o.ladder.diff} (as in Story)`, 1000, y, { font: FONT(16, 600), color: PAL.bone, maxW: 245 }); y += 34;
    }
    if (o.story && gi.text.why) {
      text(ctx, 'Why it races for the Gate', 910, y, { font: FONT(17, 700), color: PAL.yellow }); y += 28;
      y += para(ctx, gi.text.why, 910, y, 330, { font: FONT(16, 500), lh: 21, color: PAL.bone }) + 10;
      text(ctx, `Rival: ${godInfo(gi.rival).name}`, 910, y, { font: FONT(16, 600), color: PAL.lilac }); y += 34;
    }
    text(ctx, 'Specials', 910, y, { font: FONT(17, 700), color: PAL.yellow }); y += 26;
    for (const [n] of gi.specials) { text(ctx, n, 910, y, { font: FONT(17, 600), maxW: 330 }); y += 24; }
    y += 8;
    text(ctx, 'Madness', 910, y, { font: FONT(15, 600), color: PAL.dim }); text(ctx, `${gi.madness[0]} (${gi.madness[1]}°)`, 1000, y, { font: FONT(16, 600), color: '#e0a0f0', maxW: 245 }); y += 24;
    text(ctx, 'Horror', 910, y, { font: FONT(15, 600), color: PAL.dim }); text(ctx, gi.horror, 1000, y, { font: FONT(16, 600), color: PAL.yellow, maxW: 245 });
  }
  // Online: a friend by link may never have seen the controls.
  function drawControls() {
    const G = (a) => glyphFor(input, nav, 0, a);
    const pad = !G('up').key, back = net.you === 0 ? 'left' : 'right', fwd = net.you === 0 ? 'right' : 'left';
    const dir = (a) => (pad ? { pad: { up: 12, down: 13, left: 14, right: 15 }[a], fam: G('up').fam } : { key: input.controls.solo.keys(a)[0] });
    clay(ctx, 402, 566, 476, 112, { fill: 'rgba(18,14,34,0.72)', r: 16, lw: 3 });
    text(ctx, 'In the fight', 418, 590, { font: FONT(17, 700), color: PAL.yellow });
    const rows = [ // [x, line, glyphs, words]
      [418, 1, [dir('up'), dir('left'), dir('down'), dir('right')], 'Move, jump, crouch'],
      [418, 2, [dir(back)], 'Hold back to block'],
      [418, 3, [dir(fwd), dir(fwd)], 'Double-tap to dash'],
      ...['light', 'medium', 'heavy', 'eldritch'].map((a, i) => [662, i, [G(a)], NAMES[a]]),
      ...['throw', 'madness', 'snap'].map((a, i) => [762, i, [G(a)], NAMES[a]]),
      ...(pad ? [[762, 3, [G('dash')], 'Dash']] : []),
    ];
    for (const [x0, line, gl, words] of rows) {
      let x = x0; const y = 574 + line * 25;
      for (const g of gl) x += (g.key ? keycap(ctx, g.key, x, y, 21) : padGlyph(ctx, g.fam, g.pad, x, y, 21)) + 3;
      text(ctx, words, x + 4, y + 16, { font: FONT(15, 600), color: PAL.bone, maxW: (x0 < 600 ? 654 : x0 < 700 ? 758 : 874) - x - 4 });
    }
  }
  function drawSide(p) {
    if (net && cur[p] < 0) { // the friend hasn't looked at a god yet
      const cx = p === 0 ? 205 : 1075;
      clay(ctx, cx - 185, 150, 370, 408, { fill: 'rgba(18,14,34,0.6)', r: 22, lw: 3 });
      text(ctx, who(p), cx - 165, 184, { font: FONT(22, 700), color: COLS[p] });
      text(ctx, friend.away ? 'In another tab…' : 'Choosing…', cx, 360, { font: FONT(26, 600), color: PAL.dim, align: 'center' });
      return;
    }
    const g = ORDER[cur[p]];
    const gi = godInfo(g);
    const cx = p === 0 ? 205 : 1075;
    const avail = app.available(g), unlocked = save.isUnlocked(g) || o.allowLocked || (versusPick && save.settings.openAll);
    clay(ctx, cx - 185, 150, 370, 408, { fill: 'rgba(18,14,34,0.6)', r: 22, lw: 3, edge: pick[p] ? COLS[p] : 'rgba(14,10,26,0.9)' });
    text(ctx, who(p), cx - 165, 184, { font: FONT(22, 700), color: COLS[p] });
    if (pick[p]) text(ctx, 'Ready', cx + 165, 184, { font: FONT(20, 700), color: PAL.yellow, align: 'right' });
    else if (net && p !== net.you) text(ctx, friend.countdown !== null ? `Locking in ${friend.countdown}` : friend.away ? 'In another tab…' : 'Choosing…', cx + 165, 184, { font: FONT(18, 600), color: friend.countdown !== null ? PAL.yellow : PAL.dim, align: 'right' });
    if (!unlocked) {
      text(ctx, 'Sealed', cx, 330, { font: TITLE(56), color: PAL.yellow, align: 'center' });
      para(ctx, gi.unlock?.hint || 'Finish Story mode to open.', cx - 160, 380, 320, { font: FONT(21, 500), align: 'center', lh: 28 });
      return;
    }
    // Scaled for display: every god about the same height in the panel (Mi-Go
    // isn't a speck beside Cthulhu); fights keep their real relative sizes.
    // (fitted by the idle's whole box, centred on the box, so a tail on one side stays in the panel)
    const bx = idleBox(g), f = p === 0 ? 1 : -1;
    const k = Math.min(1.9, 280 / bx.h, 330 / (bx.l + bx.r)); // (past ~1.9x the half-size strip turns soft)
    const filter = look[p] ? 'hue-rotate(150deg) saturate(1.25) brightness(1.05)' : null;
    const ax = cx - f * k * (bx.r - bx.l) / 2;
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(previewOf(g).ready ? ax : cx, 524, 110, 12, 0, 0, Math.PI * 2); ctx.fill();
    const shown = avail && drawIdle(ctx, g, t, ax, 520, k, f, filter);
    if (!shown) {
      contain(ctx, portraitUrl(g), cx - 140, 200, 280, 280, avail ? 1 : 0.5);
      if (!avail) text(ctx, 'Coming soon', cx, 520, { font: FONT(26, 700), align: 'center', stroke: PAL.abyss, lw: 6 });
    }
    // name block under the panel
    text(ctx, gi.name, cx, 600, { font: TITLE(44), color: PAL.yellow, align: 'center', stroke: PAL.abyss, lw: 7, maxW: 400 });
    text(ctx, gi.epithet, cx, 628, { font: FONT(20, 600), color: PAL.bone, align: 'center', maxW: 400 });
    text(ctx, gi.style, cx, 210, { font: FONT(16, 500), color: PAL.dim, align: 'center', maxW: 340 });
    stars(ctx, gi.stars, cx - 55, 222, 16);
    if (look[p]) text(ctx, 'Alt colour', cx + 165, 545, { font: FONT(15, 600), color: PAL.lilac, align: 'right' });
  }
}
