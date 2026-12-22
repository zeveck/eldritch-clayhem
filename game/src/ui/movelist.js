// ui/movelist.js: the Move List with one tab per player (pause, Training,
// the select screen, How to Play, the Gallery). Every normal, the throw,
// the specials, Madness, Snap Out and Horror, each with a picture (a looping
// clay sprite when the god's atlas is loaded, else its preview-strip strike
// pose), its name, one line, and its input drawn as icons from the current
// bindings. While a player is maddened, a banner says so and every motion
// shows the rotated arrows to press, with the normal arrows in grey beside.

import { getSet, gods as rosterGods } from '../../rules/roster.js';
import { rotateDirs } from '../../rules/inputs.js';
import { B } from '../../rules/consts.js';
import { spritesFor, drawFrame } from '../render/sprites.js';
import { godInfo, moveWords, portraitUrl, BTN_NAMES } from '../data/gods.js';
import { PAL, FONT, TITLE, clay, text, arrow, keycap, padGlyph, contain, rr, prompts, FOOT } from './kit.js';
import { drawStrike, strikeBox, drawIdle, previewOf } from './preview.js';
import { bindGlyph } from './glyphs.js';

const MOTION = { qcf: [2, 3, 6], qcb: [2, 1, 4], dp: [6, 2, 3] };
const KIND = { normal: 0, throw: 1, special: 2, madness: 3, snap: 4, horror: 5 };
const ACT = { L: 'light', M: 'medium', H: 'heavy', E: 'eldritch' };

// The strike-pose frame of a clip (repack.py writes it into the preview strip
// from each clip contract); 'hit' (Snap Out) shows its recoil frame.
const STRIKE_FALLBACK = { hit: 1 };
function strikeFrame(god, clip) {
  const P = previewOf(god);
  const f = P.ready && P.json.strike[clip]?.frame;
  return Number.isInteger(f) ? f : (STRIKE_FALLBACK[clip] ?? 0);
}

function vec(d, angle) {
  let bits = 0;
  const x = ((d - 1) % 3) - 1, y = Math.floor((d - 1) / 3) - 1;
  if (x > 0) bits |= B.RIGHT; if (x < 0) bits |= B.LEFT; if (y > 0) bits |= B.UP; if (y < 0) bits |= B.DOWN;
  if (angle) bits = rotateDirs(bits, (360 - angle) % 360);
  return [((bits & B.RIGHT) ? 1 : 0) - ((bits & B.LEFT) ? 1 : 0), ((bits & B.DOWN) ? 1 : 0) - ((bits & B.UP) ? 1 : 0)];
}

// The rows of a god's Move List.
export function moveRows(god) {
  if (!rosterGods().includes(god)) return [];
  const set = getSet(god);
  const rows = [];
  const bySpecialClip = new Map();
  for (const m of Object.values(set.moves)) {
    const w = moveWords(god, m);
    const inp = m.input || {};
    if (m.kind === 'special') {
      const key = m.clip + (inp.stance === 'air' ? ':air' : '');
      const r = bySpecialClip.get(key);
      if (r) { if (!r.btns.includes(inp.btn)) r.btns.push(inp.btn); continue; }
      const row = { kind: 'special', name: w.name, desc: w.desc, dirs: MOTION[inp.motion] || [], btns: [inp.btn], clip: m.clip, air: inp.stance === 'air', mv: m };
      bySpecialClip.set(key, row); rows.push(row);
    } else if (m.kind === 'normal') {
      rows.push({ kind: 'normal', name: w.name, desc: w.desc, dirs: inp.stance === 'crouch' ? [2] : [], btns: [inp.btn], clip: m.clip, air: inp.stance === 'air', mv: m });
    } else if (m.kind === 'throw') rows.push({ kind: 'throw', name: w.name, desc: w.desc, dirs: [], act: 'throw', clip: m.clip, mv: m });
    else if (m.kind === 'madness') rows.push({ kind: 'madness', name: w.name, desc: w.desc, dirs: [], act: 'madness', clip: m.clip, mv: m });
    else if (m.kind === 'horror') rows.push({ kind: 'horror', name: w.name, desc: w.desc, dirs: [2, 3, 6], act: 'madness', clip: m.clip, mv: m });
  }
  rows.push({ kind: 'snap', name: 'Snap Out', desc: 'While maddened: costs 20% health (never KOs), controls back at once.', dirs: [], act: 'snap', clip: 'hit' });
  const order = { stand: 0, crouch: 1, air: 2 };
  rows.sort((a, b) => KIND[a.kind] - KIND[b.kind] || (a.kind === 'normal' ? (order[a.mv.input.stance] - order[b.mv.input.stance]) || ('LMHE'.indexOf(a.btns[0]) - 'LMHE'.indexOf(b.btns[0])) : 0));
  return rows;
}

// Draw one move's input; returns end x.
function drawInput(ctx, row, x, y, h, angle, input, nav, dev, maxX = 1e9) {
  const cy = y + h / 2;
  if (row.air) { text(ctx, 'in air', x, cy + 5, { font: FONT(13, 500), color: PAL.grey }); x += 44; }
  for (const d of row.dirs) { const [dx, dy] = vec(d, angle); arrow(ctx, x + 10, cy, dx, dy, 17, angle ? PAL.yellow : PAL.bone); x += 21; }
  if (angle && row.dirs.length) {
    x += 3;
    for (const d of row.dirs) { const [dx, dy] = vec(d, 0); arrow(ctx, x + 7, cy, dx, dy, 11, PAL.grey); x += 13; }
  }
  if (row.dirs.length) { text(ctx, '+', x + 3, cy + 6, { font: FONT(17, 700) }); x += 18; }
  const acts = row.act ? [row.act] : row.btns.map((b) => ACT[b]);
  acts.forEach((a, i) => {
    if (i) { text(ctx, 'or', x + 2, cy + 5, { font: FONT(13, 500), color: PAL.grey }); x += 22; }
    const g = bindGlyph(input, nav, dev, a);
    x += (g.key ? keycap(ctx, g.key, x, cy - 13, 26) : padGlyph(ctx, g.fam, g.pad, x, cy - 13, 26)) + 4;
  });
  const word = row.act === 'throw' ? 'Throw' : row.act === 'madness' ? 'Madness' : row.act === 'snap' ? '' : row.btns.map((b) => BTN_NAMES[b]).join(' / ');
  // the button's name, when it fits in the row (rotated arrows take more room)
  ctx.font = FONT(13, 500);
  if (word && x + 3 + ctx.measureText(word).width <= maxX) text(ctx, word, x + 3, cy + 5, { font: FONT(13, 500), color: PAL.grey });
  return x;
}

// sides: [{ god, who, angle, dev }]; tab: which side shows.
export function drawMoveList(ctx, { sides, tab = 0, t = 0, input, nav, title = 'Move List', hint = true }) {
  ctx.fillStyle = '#100c1c'; ctx.fillRect(0, 0, 1280, 720);
  const side = sides[tab] || sides[0];
  const info = godInfo(side.god);
  // tabs
  const tabs = [];
  const tw = 300;
  sides.forEach((sd, i) => {
    const x = 640 - (sides.length * (tw + 16)) / 2 + i * (tw + 16) + 8;
    const on = i === tab;
    clay(ctx, x, 14, tw, 60, { fill: on ? 'rgba(95,70,150,0.97)' : 'rgba(42,35,80,0.85)', edge: on ? PAL.yellow : 'rgba(14,10,26,0.9)', r: 18 });
    if (!contain(ctx, portraitUrl(sd.god), x + 6, 17, 54, 54)) drawIdle(ctx, sd.god, 0, x + 33, 70, 0.26);
    text(ctx, godInfo(sd.god).name, x + 68, 42, { font: FONT(20, 700), color: on ? '#fff4d0' : PAL.bone, maxW: tw - 80 });
    text(ctx, sd.who, x + 68, 64, { font: FONT(15, 600), color: sd.who === 'CPU' ? PAL.grey : sd.who === 'P2' ? PAL.lilac : PAL.green });
    tabs.push({ x, y: 14, w: tw, h: 60, i });
  });
  if (sides.length > 1) {
    const a = nav.glyph('tabL'), b = nav.glyph('tabR');
    const lx = tabs[0].x - 14, rx = tabs[tabs.length - 1].x + tw + 14;
    if (a.key) { keycap(ctx, a.key, lx - 30, 30, 28); keycap(ctx, b.key, rx, 30, 28); }
    else { padGlyph(ctx, a.fam, a.pad, lx - 40, 30, 28); padGlyph(ctx, b.fam, b.pad, rx, 30, 28); }
  }
  let y = 86;
  if (side.angle) {
    ctx.fillStyle = 'rgba(130,40,90,0.92)'; rr(ctx, 40, y, 1200, 30, 10); ctx.fill();
    text(ctx, `Maddened: directions turned ${side.angle}°. Press the yellow arrows (the normal ones are grey).`, 640, y + 21, { font: FONT(17, 600), color: PAL.yellow, align: 'center' });
    y += 36;
  }
  const rows = moveRows(side.god);
  if (!rows.length) {
    text(ctx, `${info.name} is coming soon.`, 640, 360, { font: FONT(28, 600), align: 'center' });
  }
  const colW = 596, cols = 2, per = Math.ceil(rows.length / cols);
  const rowH = Math.min(58, (690 - y - (hint ? 28 : 0)) / per);
  const S = spritesFor(side.god);
  const atlas = S && S.ready;
  rows.forEach((r, i) => {
    const c = Math.floor(i / per), k = i % per;
    const x = 40 + c * (colW + 8), ry = y + k * rowH;
    ctx.fillStyle = k % 2 ? 'rgba(60,48,100,0.35)' : 'rgba(60,48,100,0.6)'; rr(ctx, x, ry + 1, colW, rowH - 2, 8); ctx.fill();
    // picture
    const ph = rowH - 6, pw = 64;
    ctx.save(); rr(ctx, x + 4, ry + 3, pw, ph, 6); ctx.fillStyle = 'rgba(14,10,26,0.6)'; ctx.fill(); ctx.clip();
    if (atlas && S.atlas.clips[r.clip]) {
      // The move's own strike pose (the clip contract's strike frame, as the
      // preview strip records it), held still like a photo of the puppet.
      // Fitted to the picture box by the pose's own bounds (so a long reach
      // or a tall wing isn't cut off), centred.
      const pv = previewOf(side.god), id0 = pv.ready && pv.json.idle[0];
      const bx = strikeBox(side.god, r.clip) || (id0 && { w: id0[2] * 1.25, h: id0[3], ox: id0[4] - id0[2] * 0.25, oy: id0[5] }), ps = previewOf(side.god).json?.scale || 0.5;
      if (bx) {
        const kk = Math.min((ph - 4) / (bx.h / ps), (pw - 4) / (bx.w / ps), 0.3);
        const ax = x + 4 + pw / 2 - ((bx.ox + bx.w / 2) / ps) * kk;
        const ay = ry + 3 + ph / 2 - ((bx.oy + bx.h / 2) / ps) * kk;
        drawFrame(ctx, S, r.clip, strikeFrame(side.god, r.clip), ax, ay, 1, kk);
      } else {
        const hp = S.atlas.heightPx || 300;
        drawFrame(ctx, S, r.clip, strikeFrame(side.god, r.clip), x + 4 + pw * 0.38, ry + ph + 1, 1, (ph * 1.05) / hp);
      }
    } else {
      const key = r.clip === '2L' && r.mv?.input?.btn === 'M' ? '2L' : r.clip;
      const bx = strikeBox(side.god, key) || strikeBox(side.god, '5L');
      if (bx) { const kk = Math.min(ph / bx.h, (pw * 1.4) / bx.w); drawStrike(ctx, side.god, strikeBox(side.god, key) ? key : '5L', x + 4 + pw * 0.35, ry + ph + 1, kk); }
    }
    ctx.restore();
    const tx = x + pw + 14;
    text(ctx, r.name, tx, ry + rowH * 0.42, { font: FONT(Math.min(18, rowH * 0.34), 700), color: r.kind === 'horror' ? PAL.yellow : r.kind === 'madness' ? '#e0a0f0' : PAL.bone, maxW: 250 });
    text(ctx, r.desc, tx, ry + rowH * 0.8, { font: FONT(Math.min(14, rowH * 0.27), 500), color: PAL.dim, maxW: colW - pw - 24 });
    drawInput(ctx, r, x + 330, ry + 1, rowH * 0.55, side.angle || 0, input, nav, side.dev, x + colW - 8);
  });
  if (hint) prompts(ctx, [[nav.glyph('back'), 'Back'], ...(sides.length > 1 ? [[[nav.glyph('tabL'), nav.glyph('tabR')], 'Switch player']] : [])], 640, FOOT, { h: 24 });
  return tabs;
}

// A small stateful wrapper for screens: tabs by left/right, Q/E, L1/R1, mouse.
export function createMoveListView(opts) {
  const v = {
    tab: opts.tab || 0, t: 0, tabs: [],
    update(nav) {
      v.t++;
      for (const e of nav.events) {
        if (e.a === 'left' || e.a === 'tabL') v.tab = (v.tab + opts.sides().length - 1) % opts.sides().length;
        if (e.a === 'right' || e.a === 'tabR') v.tab = (v.tab + 1) % opts.sides().length;
        if (e.a === 'back' || (e.a === 'confirm' && e.pad !== undefined)) return 'back';
      }
      const c = nav.mouse.clicked;
      if (c) {
        const hit = v.tabs.find((tb) => c.x >= tb.x && c.x <= tb.x + tb.w && c.y >= tb.y && c.y <= tb.y + tb.h);
        if (hit) v.tab = hit.i; else if (c.y > 670) return 'back';
      }
      return null;
    },
    draw(ctx, input, nav) { v.tabs = drawMoveList(ctx, { sides: opts.sides(), tab: v.tab, t: v.t, input, nav, title: opts.title }); },
    buttons: () => v.tabs.map((tb) => ({ label: `tab ${tb.i + 1}`, x: tb.x, y: tb.y, w: tb.w, h: tb.h })).concat([{ label: 'Back', x: 540, y: 680, w: 200, h: 30 }]),
  };
  return v;
}
