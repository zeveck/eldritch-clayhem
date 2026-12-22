// ui/menu.js: a list of clay buttons worked by mouse, keyboard and
// controller. Items: { id, label, hint?, disabled?, value?: () => string,
// left?/right?: () => void (for settings rows), pick?: () => void }.
// The focused button has a bright outline and a small sigil pointer. focus -1:
// none yet, until a direction. pack: a row closes up, centred, round a hidden item.
// Items marked hold take their button held (ui/hold.js), or a click. escape: the id of
// the item Escape (a controller's Back) stands for, when that one is a hold.

import { PAL, FONT, clay, rr, text } from './kit.js';
import { createHold } from './hold.js';

export function createMenu(items, { x = 640, y = 260, w = 420, h = 54, gap = 12, align = 'center', font = 28, dev = 'any', cols = 1, colGap = 20, visible = 0, pack = false, escape = null } = {}) {
  const hold = createHold();
  const escapeItem = () => items.findIndex((i) => i.id === escape && i.hold && !i.hidden);
  const m = {
    items, focus: Math.max(0, items.findIndex((i) => !i.disabled)), x, y, w, h, gap, dev, cols, colGap, t: 0, hover: -1, scroll: 0,
    visibleRow(i) { return !visible || (i >= m.scroll && i < m.scroll + visible); },
    rect(i) {
      if (pack) { // (one row)
        const shown = items.filter((it) => !it.hidden), k = shown.length;
        return [x - (k * w + (k - 1) * colGap) / 2 + Math.max(0, shown.indexOf(items[i])) * (w + colGap), y, w, h];
      }
      const c = i % cols, r = Math.floor(i / cols) - (visible ? m.scroll : 0);
      const totalW = cols * w + (cols - 1) * colGap;
      const x0 = (align === 'center' ? x - totalW / 2 : x) + c * (w + colGap);
      return [x0, y + r * (h + gap), w, h];
    },
    move(d) {
      const n = items.length;
      let i = m.focus < 0 && d < 0 ? 0 : m.focus;
      for (let k = 0; k < n; k++) { i = (i + d + n) % n; if (!items[i].disabled && !items[i].hidden) break; }
      if (i !== m.focus) { m.focus = i; m.onMove?.(); }
      m.keepInView();
    },
    keepInView() {
      if (!visible) return;
      if (m.focus < m.scroll) m.scroll = m.focus;
      if (m.focus >= m.scroll + visible) m.scroll = m.focus - visible + 1;
    },
    // Returns 'back' if back was pressed, or the picked item.
    update(nav) {
      m.t++;
      let out = null;
      const it = () => items[m.focus];
      for (const e of nav.events) {
        if (!nav.from(e, dev)) continue;
        if (e.a === 'up') m.move(-cols);
        else if (e.a === 'down') m.move(cols);
        else if (e.a === 'left') { if (it()?.left) { it().left(); m.onMove?.(); } else if (cols > 1) m.move(-1); }
        else if (e.a === 'right') { if (it()?.right) { it().right(); m.onMove?.(); } else if (cols > 1) m.move(1); }
        else if (e.a === 'confirm' || e.a === 'space') { if (it() && !it().disabled) { if (it().hold) hold.start(e, m.focus, nav); else out = it(); } }
        else if (e.a === 'back' && escape !== null) { if (escapeItem() >= 0) hold.start(e, escapeItem(), nav); }
        else if (e.a === 'back' && !out) out = 'back';
      }
      const on = items[hold.id];
      if (on && (!on.hold || on.hidden || on.disabled || (hold.by !== 'back' && hold.id !== m.focus))) hold.stop();
      if (hold.update(nav)) { out = on; hold.stop(); }
      // mouse
      const ms = nav.mouse;
      m.hover = -1;
      if (visible && ms.wheel) { m.scroll = Math.max(0, Math.min(items.length - visible, m.scroll + ms.wheel)); }
      for (let i = 0; i < items.length; i++) {
        if (items[i].hidden || !m.visibleRow(i)) continue;
        const [rx, ry, rw, rh] = m.rect(i);
        const inside = (px, py) => px >= rx && px <= rx + rw && py >= ry && py <= ry + rh;
        if (inside(ms.x, ms.y)) {
          m.hover = i;
          if (ms.moved && !items[i].disabled && m.focus !== i) { m.focus = i; m.onMove?.(); }
        }
        if (ms.clicked && inside(ms.clicked.x, ms.clicked.y) && (!ms.clicked.from || inside(...ms.clicked.from)) && !items[i].disabled) {
          m.focus = i;
          // value rows: clicking the left third steps left, else right / pick
          if (items[i].left && items[i].right && !items[i].pick) {
            if (ms.clicked.x < rx + rw * 0.45) items[i].left(); else items[i].right();
            m.onMove?.();
          } else out = items[i];
        }
      }
      return out;
    },
    draw(ctx, { active = true } = {}) {
      items.forEach((it, i) => {
        if (it.hidden || !m.visibleRow(i)) return;
        const [rx, ry, rw, rh] = m.rect(i);
        const f = active && i === m.focus;
        clay(ctx, rx, ry, rw, rh, {
          fill: it.disabled ? 'rgba(40,34,60,0.7)' : f ? 'rgba(95,70,150,0.97)' : 'rgba(42,35,80,0.9)',
          edge: f ? PAL.yellow : 'rgba(14,10,26,0.9)', lw: f ? 4 : 3, r: rh / 2.6, glow: f ? 'rgba(224,192,64,0.45)' : null,
        });
        const col = it.disabled ? PAL.grey : f ? '#fff4d0' : PAL.bone;
        if (it.value) {
          text(ctx, it.label, rx + 24, ry + rh * 0.66, { font: FONT(Math.round(font * 0.82), 600), color: col, maxW: rw * 0.5 });
          const v = it.value();
          const vx = rx + rw - 24;
          text(ctx, v, vx - 26, ry + rh * 0.66, { font: FONT(Math.round(font * 0.78), 700), color: f ? PAL.yellow : PAL.dim, align: 'right', maxW: rw * 0.4 });
          if (it.left && f) {
            ctx.font = FONT(Math.round(font * 0.78), 700);
            const vw = Math.min(rw * 0.4, ctx.measureText(v).width);
            tri(ctx, vx - 26 - vw - 18, ry + rh / 2, -1); tri(ctx, vx - 6, ry + rh / 2, 1);
          }
        } else {
          text(ctx, it.label, align === 'center' ? rx + rw / 2 : rx + 24, ry + rh * 0.66, { font: FONT(font, 600), color: col, align: align === 'center' ? 'center' : 'left', maxW: rw - 30 });
        }
        if (i === hold.id && hold.part > 0) { // the ring, filling round it
          const r = rh / 2.6, len = 2 * (rw + rh) - (8 - 2 * Math.PI) * r;
          ctx.save(); ctx.lineWidth = 7; ctx.strokeStyle = PAL.green; ctx.setLineDash([len * hold.part, len]); rr(ctx, rx, ry, rw, rh, r); ctx.stroke(); ctx.restore();
        }
        if (f && align === 'center') sigil(ctx, rx - 22, ry + rh / 2, m.t);
      });
    },
    // What the keys do now, for ui/kit.js prompts(): "Hold (Enter) Leave" where it takes a hold.
    prompts(nav) {
      const f = items[m.focus], e = items[escapeItem()], C = nav.glyph('confirm'), B = nav.glyph('back');
      if (f?.hold && f === e) return [[[C, B], f.label, 'Hold']];
      return [...(f ? [f.hold ? [C, f.label, 'Hold'] : [C, 'Select']] : []), ...(e ? [[B, e.label, 'Hold']] : [])];
    },
    get held() { return hold.part; },
    buttons() { return items.map((it, i) => (it.hidden || !m.visibleRow(i) ? null : { label: it.label + (it.value ? ': ' + it.value() : ''), x: m.rect(i)[0], y: m.rect(i)[1], w: m.rect(i)[2], h: m.rect(i)[3], focused: i === m.focus, disabled: !!it.disabled })).filter(Boolean); },
  };
  return m;
}
function tri(ctx, x, y, d) {
  ctx.fillStyle = PAL.yellow; ctx.beginPath(); ctx.moveTo(x + d * 7, y); ctx.lineTo(x - d * 5, y - 8); ctx.lineTo(x - d * 5, y + 8); ctx.closePath(); ctx.fill();
}
export function sigil(ctx, x, y, t) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.floor(t / 5) * 0.25);
  ctx.fillStyle = PAL.yellow;
  for (let k = 0; k < 3; k++) { ctx.rotate((Math.PI * 2) / 3); ctx.beginPath(); ctx.ellipse(0, -6, 3.5, 7, 0, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = PAL.abyss; ctx.beginPath(); ctx.arc(0, 0, 3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
