// render/movelist.js: the pause Move List for both current fighters, drawn
// on the canvas. Inputs are code-drawn icons (arrows, key caps from the
// player's bindings); button names are spelled out (Light, Medium…). While a
// player is maddened, a banner says so and every motion also shows the
// rotated arrows to press, with the normal arrows in grey beside them.

import { getSet } from '../../rules/roster.js';
import { rotateDirs } from '../../rules/inputs.js';
import { B } from '../../rules/consts.js';

const PAL = { abyss: '#1b1530', yellow: '#e0c040', bone: '#efe3c8', grey: 'rgba(239,227,200,0.35)' };
const FONT = (px, w = 600) => `${w} ${px}px Fredoka, "Trebuchet MS", system-ui, sans-serif`;
const BTN = { L: 'Light', M: 'Medium', H: 'Heavy', E: 'Eldritch' };
const MOTION = { qcf: [2, 3, 6], qcb: [2, 1, 4], dp: [6, 2, 3] };
const KIND = { normal: 0, throw: 1, special: 2, madness: 3, horror: 4 };

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function arrow(ctx, x, y, dx, dy, size, color) {
  const len = Math.hypot(dx, dy);
  ctx.fillStyle = color; ctx.strokeStyle = color;
  if (!len) { ctx.beginPath(); ctx.arc(x, y, size / 5, 0, Math.PI * 2); ctx.fill(); return; }
  const ux = dx / len, uy = dy / len;
  ctx.lineWidth = size / 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - ux * size / 2, y - uy * size / 2); ctx.lineTo(x + ux * size / 4, y + uy * size / 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + ux * size / 2, y + uy * size / 2);
  ctx.lineTo(x + ux * size / 8 - uy * size / 3, y + uy * size / 8 + ux * size / 3);
  ctx.lineTo(x + ux * size / 8 + uy * size / 3, y + uy * size / 8 - ux * size / 3); ctx.closePath(); ctx.fill();
}
// Numpad digit (facing right) → screen vector, optionally turned into the
// physical press needed while maddened (inverse of the rotation).
function vec(d, angle) {
  let bits = 0;
  const x = ((d - 1) % 3) - 1, y = Math.floor((d - 1) / 3) - 1;
  if (x > 0) bits |= B.RIGHT; if (x < 0) bits |= B.LEFT; if (y > 0) bits |= B.UP; if (y < 0) bits |= B.DOWN;
  if (angle) bits = rotateDirs(bits, 360 - angle);
  return [((bits & B.RIGHT) ? 1 : 0) - ((bits & B.LEFT) ? 1 : 0), ((bits & B.DOWN) ? 1 : 0) - ((bits & B.UP) ? 1 : 0)];
}

export function drawMoveList(ctx, s, { label, focus = 0 }) {
  ctx.fillStyle = 'rgba(10,7,20,0.82)'; ctx.fillRect(0, 0, 1280, 720);
  ctx.font = `700 54px "Grenze Gotisch", Georgia, serif`; ctx.fillStyle = PAL.yellow; ctx.textAlign = 'center';
  ctx.fillText('Paused', 640, 70);
  ctx.font = FONT(18, 500); ctx.fillStyle = PAL.bone;
  ctx.fillText('Esc: resume     Backspace: restart the fight     F2: hitboxes', 640, 700);
  ctx.textAlign = 'left';
  for (const side of [0, 1]) {
    const f = s.f[side];
    const set = getSet(f.god);
    const x0 = side === 0 ? 40 : 660, w = 580;
    ctx.fillStyle = side === focus ? 'rgba(60,45,100,0.9)' : 'rgba(40,30,70,0.85)';
    rr(ctx, x0, 96, w, 580, 14); ctx.fill();
    ctx.font = FONT(26, 700); ctx.fillStyle = side === 0 ? '#7fdcaa' : '#b991ee';
    ctx.fillText(`${set.name}  ·  ${s.ai[side] ? 'CPU' : 'P' + (side + 1)}`, x0 + 18, 132);
    let y = 160;
    const ang = f.mad ? f.mad.angle : 0;
    if (ang) {
      ctx.fillStyle = 'rgba(120,40,80,0.9)'; rr(ctx, x0 + 14, y - 4, w - 28, 28, 8); ctx.fill();
      ctx.font = FONT(17); ctx.fillStyle = PAL.yellow;
      ctx.fillText(`Maddened: directions turned ${ang}°`, x0 + 24, y + 16);
      y += 34;
    }
    const moves = Object.values(set.moves).sort((a, b) => (KIND[a.kind] - KIND[b.kind]));
    const rows = [];
    for (const m of moves) {
      const inp = m.input;
      let dirs = [], btn = '', name = m.id;
      if (m.kind === 'normal') { dirs = inp.stance === 'crouch' ? [2] : []; btn = BTN[inp.btn]; name = `${inp.stance === 'air' ? 'Jumping' : inp.stance === 'crouch' ? 'Crouching' : 'Standing'} ${BTN[inp.btn]}`; }
      else if (m.kind === 'throw') { btn = 'throw'; name = 'Throw (Light + Medium)'; }
      else if (m.kind === 'special') { dirs = MOTION[inp.motion]; btn = BTN[inp.btn]; name = m.label || (m.grab ? 'Command grab' : m.spawn ? 'Projectile' : m.invuln ? 'Anti-air' : 'Special'); }
      else if (m.kind === 'madness') { btn = 'madness'; name = 'Madness (50 Dread)'; }
      else if (m.kind === 'horror') { dirs = [2, 3, 6]; btn = 'madness'; name = 'Horror (100 Dread)'; }
      rows.push({ dirs, btn, name, air: inp.stance === 'air' });
    }
    rows.splice(rows.findIndex((r) => r.btn === 'madness') + 1, 0, { dirs: [], btn: 'snap', name: 'Snap Out (when maddened, 20% health)' });
    const rowH = Math.min(26, (676 - y - 10) / rows.length);
    for (const r of rows) {
      let x = x0 + 20;
      ctx.font = FONT(15, 500); ctx.fillStyle = PAL.bone;
      ctx.fillText(r.name, x, y + rowH * 0.7);
      x = x0 + 330;
      if (r.air) { ctx.font = FONT(13, 500); ctx.fillStyle = PAL.grey; ctx.fillText('in air', x, y + rowH * 0.7); x += 44; }
      for (const d of r.dirs) {
        const [dx, dy] = vec(d, ang);
        arrow(ctx, x + 9, y + rowH / 2, dx, dy, 15, PAL.bone);
        x += 20;
      }
      if (ang && r.dirs.length) {
        x += 4;
        for (const d of r.dirs) { const [dx, dy] = vec(d, 0); arrow(ctx, x + 7, y + rowH / 2, dx, dy, 11, PAL.grey); x += 14; }
      }
      if (r.dirs.length) { ctx.fillStyle = PAL.bone; ctx.font = FONT(15); ctx.fillText('+', x + 2, y + rowH * 0.72); x += 16; }
      const keyName = { Light: 'light', Medium: 'medium', Heavy: 'heavy', Eldritch: 'eldritch' }[r.btn] || r.btn;
      const bound = label(side, keyName);
      const cap = bound || { throw: 'Throw', madness: 'Madness', snap: 'Snap Out' }[r.btn] || r.btn;
      ctx.font = FONT(13);
      const cw = Math.max(22, ctx.measureText(cap).width + 10);
      ctx.fillStyle = PAL.bone; rr(ctx, x, y + 2, cw, rowH - 4, 5); ctx.fill();
      ctx.fillStyle = PAL.abyss; ctx.fillText(cap, x + 5, y + rowH * 0.68);
      if (bound && Object.values(BTN).includes(r.btn)) { ctx.fillStyle = PAL.grey; ctx.font = FONT(12, 500); ctx.fillText(r.btn, x + cw + 6, y + rowH * 0.68); }
      y += rowH;
    }
  }
}
