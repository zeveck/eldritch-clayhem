import { setSrc } from '../net.js';
// ui/kit.js: the look of every menu screen, drawn on the 1280×720 canvas:
// palette and fonts, clay panels and buttons, key caps and controller
// glyphs (PlayStation shapes drawn in code), arrow icons, wrapped text,
// the logo, and a small image cache with graceful fallbacks.

export const PAL = {
  abyss: '#1b1530', deep: '#120e20', violet: '#4b2f78', indigo: '#2a2350', yellow: '#e0c040', bone: '#efe3c8',
  ochre: '#c98a4a', green: '#7fdcaa', lilac: '#b991ee', red: '#d8544a', grey: 'rgba(239,227,200,0.45)', dim: 'rgba(239,227,200,0.7)',
};
export const FONT = (px, w = 600) => `${w} ${px}px Fredoka, "Trebuchet MS", system-ui, sans-serif`;
export const TITLE = (px, w = 700) => `${w} ${px}px "Grenze Gotisch", Georgia, serif`;

// ── images ──
const imgs = new Map();
export function img(url) {
  let e = imgs.get(url);
  if (!e) {
    e = { im: new Image(), ok: false, failed: false };
    e.im.onload = () => { e.ok = true; };
    setSrc(e.im, url, () => { e.failed = true; });
    imgs.set(url, e);
  }
  return e;
}
export const imgReady = (url) => img(url).ok;
export function loadImg(url) {
  const e = img(url);
  if (e.ok || e.failed) return Promise.resolve(e.ok);
  return new Promise((res) => { e.im.addEventListener('load', () => res(true)); e.im.addEventListener('error', () => res(false)); });
}
// Draw an image to cover a rect (cropping), if loaded. Returns true if drawn.
export function cover(ctx, url, x, y, w, h, alpha = 1) {
  const e = img(url);
  if (!e.ok) return false;
  const iw = e.im.width, ih = e.im.height, k = Math.max(w / iw, h / ih);
  const sw = w / k, sh = h / k;
  ctx.save(); ctx.globalAlpha = alpha;
  ctx.drawImage(e.im, (iw - sw) / 2, (ih - sh) / 2, sw, sh, x, y, w, h);
  ctx.restore();
  return true;
}
export function contain(ctx, url, x, y, w, h, alpha = 1) {
  const e = img(url);
  if (!e.ok) return false;
  const k = Math.min(w / e.im.width, h / e.im.height);
  const dw = e.im.width * k, dh = e.im.height * k;
  ctx.save(); ctx.globalAlpha = alpha;
  ctx.drawImage(e.im, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  ctx.restore();
  return true;
}

// ── shapes ──
export function rr(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
// A lumpy clay slab: a rounded rect whose edge wobbles a little (fixed per rect).
export function clay(ctx, x, y, w, h, { fill = 'rgba(42,35,80,0.92)', edge = 'rgba(14,10,26,0.9)', r = 16, lw = 4, glow = null } = {}) {
  ctx.save();
  if (glow) { ctx.shadowColor = glow; ctx.shadowBlur = 18; }
  const thumb = h > 70;
  ctx.fillStyle = fill;
  rr(ctx, x, y, w, h, r); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = lw; ctx.strokeStyle = edge; ctx.stroke();
  // thumbprint highlight: a thin sheen just inside the top edge, top left,
  // above any text the panel holds
  if (thumb) {
    rr(ctx, x, y, w, h, r); ctx.clip();
    ctx.globalAlpha = 0.09; ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.ellipse(x + r + Math.min(w * 0.18, 90), y + lw / 2 + 4, Math.min(w * 0.18, 90), 3.5, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// Background for menus: the night gradient with a dark sigil and slow motes on twos.
export function backdrop(ctx, t, url) {
  if (!url || !cover(ctx, url, 0, 0, 1280, 720)) {
    const g = ctx.createLinearGradient(0, 0, 0, 720);
    g.addColorStop(0, '#2a2350'); g.addColorStop(1, '#0d0a18');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 1280, 720);
  }
  const tt = Math.floor(t / 5);
  ctx.save();
  for (let i = 0; i < 26; i++) {
    const x = (i * 197 + tt * (1 + (i % 3))) % 1300 - 10, y = 720 - ((i * 131 + tt * (2 + (i % 4))) % 760);
    ctx.globalAlpha = 0.12 + (i % 5) * 0.04; ctx.fillStyle = i % 2 ? '#7fdcaa' : '#b991ee';
    ctx.beginPath(); ctx.ellipse(x, y, 3 + (i % 4), 2 + (i % 3), i, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
export function shade(ctx, a = 0.55) { ctx.fillStyle = `rgba(10,7,20,${a})`; ctx.fillRect(0, 0, 1280, 720); }

// ── text ──
export function text(ctx, s, x, y, { font = FONT(24), color = PAL.bone, align = 'left', base = 'alphabetic', stroke = null, lw = 6, maxW = 0 } = {}) {
  ctx.font = font; ctx.textAlign = align; ctx.textBaseline = base;
  if (maxW) {
    // shrink to fit
    let px = +/(\d+)px/.exec(font)[1];
    while (ctx.measureText(s).width > maxW && px > 10) { px--; ctx.font = font.replace(/\d+px/, px + 'px'); }
  }
  if (stroke) { ctx.lineJoin = 'round'; ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.strokeText(s, x, y); }
  ctx.fillStyle = color; ctx.fillText(s, x, y);
  ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
}
// Word-wrap into lines no wider than w. A newline in the text always breaks.
// A very short last line (one word, or under a fifth of the width, like "is on.")
// takes words from the line above until it's a fair length; never adds a line.
export function wrap(ctx, s, w, font) {
  if (font) ctx.font = font;
  return String(s).split('\n').flatMap((p) => wrapPart(ctx, p, w));
}
function wrapPart(ctx, s, w) {
  const words = s.split(/\s+/);
  const lines = [];
  let cur = '';
  for (const wd of words) {
    const t = cur ? cur + ' ' + wd : wd;
    if (ctx.measureText(t).width > w && cur) { lines.push(cur); cur = wd; } else cur = t;
  }
  if (cur) lines.push(cur);
  const n = lines.length;
  while (n > 1 && (!/\s/.test(lines[n - 1]) || ctx.measureText(lines[n - 1]).width < w * 0.2)) {
    const prev = lines[n - 2].split(' ');
    const cand = prev.pop() + ' ' + lines[n - 1];
    if (prev.length < 2 || ctx.measureText(cand).width > w) break;
    lines[n - 2] = prev.join(' '); lines[n - 1] = cand;
  }
  return lines;
}
export function para(ctx, s, x, y, w, { font = FONT(22, 500), color = PAL.bone, lh = 30, align = 'left', stroke = null } = {}) {
  const lines = wrap(ctx, s, w, font);
  lines.forEach((l, i) => text(ctx, l, align === 'center' ? x + w / 2 : x, y + i * lh, { font, color, align, stroke, lw: 5 }));
  return lines.length * lh;
}

// The logo, drawn in code: the game's name in Grenze Gotisch with a clay edge.
export function logo(ctx, x, y, size = 110, t = 0) {
  const mark = img('assets/ui/logo-mark.webp');
  if (mark.ok) {
    ctx.save(); ctx.globalAlpha = 0.6;
    const s = size * 1.9;
    ctx.translate(x, y - size * 0.35); ctx.rotate(Math.sin(Math.floor(t / 5) / 9) * 0.03);
    ctx.drawImage(mark.im, -s / 2, -s / 2, s, s); ctx.restore();
  }
  ctx.save();
  ctx.font = TITLE(size); ctx.textAlign = 'center';
  ctx.lineJoin = 'round';
  ctx.lineWidth = size * 0.16; ctx.strokeStyle = '#120e20'; ctx.strokeText('Eldritch Clayhem', x, y);
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowOffsetY = 5; ctx.shadowBlur = 6;
  const g = ctx.createLinearGradient(0, y - size, 0, y);
  g.addColorStop(0, '#f4e07a'); g.addColorStop(0.55, '#e0c040'); g.addColorStop(1, '#b07a2a');
  ctx.fillStyle = g; ctx.fillText('Eldritch Clayhem', x, y);
  ctx.restore();
}

// ── glyphs ──
export function arrow(ctx, x, y, dx, dy, size, color) {
  const len = Math.hypot(dx, dy);
  ctx.save(); ctx.fillStyle = color; ctx.strokeStyle = color;
  if (!len) { ctx.beginPath(); ctx.arc(x, y, size / 5, 0, Math.PI * 2); ctx.fill(); ctx.restore(); return; }
  const ux = dx / len, uy = dy / len;
  ctx.lineWidth = size / 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - ux * size / 2, y - uy * size / 2); ctx.lineTo(x + ux * size / 4, y + uy * size / 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + ux * size / 2, y + uy * size / 2);
  ctx.lineTo(x + ux * size / 8 - uy * size / 3, y + uy * size / 8 + ux * size / 3);
  ctx.lineTo(x + ux * size / 8 + uy * size / 3, y + uy * size / 8 - ux * size / 3); ctx.closePath(); ctx.fill();
  ctx.restore();
}
const ARROW_KEYS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
const KEY_NAMES = { Space: 'Space', Enter: 'Enter', Escape: 'Esc', Backspace: 'Backspace', Comma: ',', Period: '.', Slash: '/', Semicolon: ';', Quote: "'", BracketLeft: '[', BracketRight: ']', Minus: '-', Equal: '=', Backquote: '`', Backslash: '\\' };
export const keyName = (code) => KEY_NAMES[code] ?? code.replace(/^Key|^Digit/, '').replace(/^Numpad/, 'Num ').replace(/^ShiftLeft$/, 'L Shift');
// A key cap for an event.code; arrows drawn as icons. Returns its width.
export function keycap(ctx, code, x, y, h = 30, { color = PAL.bone, ink = PAL.abyss, dim = false } = {}) {
  const ar = ARROW_KEYS[code];
  const label = ar ? '' : keyName(code);
  ctx.font = FONT(Math.round(h * 0.55), 700);
  const w = ar ? h : Math.max(h, ctx.measureText(label).width + h * 0.6);
  ctx.save();
  ctx.globalAlpha = dim ? 0.45 : 1;
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; rr(ctx, x, y + 3, w, h, h * 0.22); ctx.fill();
  ctx.fillStyle = color; rr(ctx, x, y, w, h, h * 0.22); ctx.fill();
  if (ar) arrow(ctx, x + w / 2, y + h / 2, ar[0], ar[1], h * 0.6, ink);
  else { ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(label, x + w / 2, y + h / 2 + 1); }
  ctx.restore();
  return w;
}
// A controller button glyph. fam: 'ps' | 'xbox' | 'nintendo'. Returns its width.
const XB = { 0: 'A', 1: 'B', 2: 'X', 3: 'Y', 4: 'LB', 5: 'RB', 6: 'LT', 7: 'RT', 8: 'View', 9: 'Menu', 12: '', 13: '', 14: '', 15: '' };
const NIN = { 0: 'B', 1: 'A', 2: 'Y', 3: 'X', 4: 'L', 5: 'R', 6: 'ZL', 7: 'ZR', 8: '−', 9: '+' };
const PSN = { 4: 'L1', 5: 'R1', 6: 'L2', 7: 'R2', 8: 'Create', 9: 'Options' };
const XB_COL = { 0: '#6cc04a', 1: '#d8544a', 2: '#4a8ad8', 3: '#e0c040' };
export function padGlyph(ctx, fam, b, x, y, h = 30) {
  ctx.save();
  if (b >= 12 && b <= 15) { // d-pad direction
    const d = { 12: [0, -1], 13: [0, 1], 14: [-1, 0], 15: [1, 0] }[b];
    ctx.fillStyle = '#3a3150'; rr(ctx, x, y, h, h, h * 0.2); ctx.fill();
    arrow(ctx, x + h / 2, y + h / 2, d[0], d[1], h * 0.6, PAL.bone);
    ctx.restore(); return h;
  }
  if (b <= 3) {
    ctx.fillStyle = '#1b1530'; ctx.beginPath(); ctx.arc(x + h / 2, y + h / 2, h / 2, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = PAL.bone; ctx.stroke();
    const cx = x + h / 2, cy = y + h / 2, r = h * 0.24;
    if (fam === 'ps') {
      ctx.lineWidth = h * 0.09; ctx.lineCap = 'round';
      if (b === 0) { ctx.strokeStyle = '#8ab4f8'; ctx.beginPath(); ctx.moveTo(cx - r, cy - r); ctx.lineTo(cx + r, cy + r); ctx.moveTo(cx + r, cy - r); ctx.lineTo(cx - r, cy + r); ctx.stroke(); }
      if (b === 1) { ctx.strokeStyle = '#f07878'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke(); }
      if (b === 2) { ctx.strokeStyle = '#f0a0d8'; ctx.strokeRect(cx - r * 0.9, cy - r * 0.9, r * 1.8, r * 1.8); }
      if (b === 3) { ctx.strokeStyle = '#6fe0b8'; ctx.beginPath(); ctx.moveTo(cx, cy - r * 1.05); ctx.lineTo(cx + r, cy + r * 0.75); ctx.lineTo(cx - r, cy + r * 0.75); ctx.closePath(); ctx.stroke(); }
    } else {
      const s = (fam === 'nintendo' ? NIN : XB)[b];
      ctx.fillStyle = fam === 'nintendo' ? PAL.bone : XB_COL[b];
      ctx.font = FONT(Math.round(h * 0.55), 700); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(s, cx, cy + 1);
    }
    ctx.restore(); return h;
  }
  const label = fam === 'ps' ? PSN[b] : fam === 'nintendo' ? NIN[b] : XB[b];
  ctx.font = FONT(Math.round(h * 0.5), 700);
  const w = Math.max(h * 1.2, ctx.measureText(label || 'B' + b).width + h * 0.5);
  ctx.fillStyle = '#1b1530'; rr(ctx, x, y, w, h, h * 0.45); ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = PAL.bone; ctx.stroke();
  ctx.fillStyle = PAL.bone; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(label || 'B' + b, x + w / 2, y + h / 2 + 1);
  ctx.restore();
  return w;
}
export function padGlyphWidth(ctx, fam, b, h = 30) {
  if (b <= 3 || (b >= 12 && b <= 15)) return h;
  const label = fam === 'ps' ? PSN[b] : fam === 'nintendo' ? NIN[b] : XB[b];
  ctx.font = FONT(Math.round(h * 0.5), 700);
  return Math.max(h * 1.2, ctx.measureText(label || 'B' + b).width + h * 0.5);
}

// A row of prompts: [[glyphSpec, 'Words'], …] where glyphSpec is
// { key: code } | { pad: index, fam } | null, or several; a third value goes before the glyph ('Hold'). Drawn from (x, y) aligned.
// Every screen's footer prompts sit at this height (top of the glyphs), h 24.
export const FOOT = 684;
export function prompts(ctx, items, x, y, { align = 'center', h = 28, color = PAL.bone, gap = 34 } = {}) {
  ctx.font = FONT(Math.round(h * 0.72), 600);
  const lead = (s) => { ctx.font = FONT(Math.round(h * 0.72), 600); return s ? ctx.measureText(s).width + 8 : 0; };
  const widths = items.map(([g, words, before]) => {
    let w = lead(before);
    for (const gg of [].concat(g || [])) w += (gg.key ? keycapWidth(ctx, gg.key, h) : padGlyphWidth(ctx, gg.fam, gg.pad, h)) + 4;
    ctx.font = FONT(Math.round(h * 0.72), 600);
    return w + 6 + ctx.measureText(words).width;
  });

  const total = widths.reduce((a, b) => a + b, 0) + gap * (items.length - 1);
  let cx = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
  const out = [];
  items.forEach(([g, words, before], i) => {
    const x0 = cx;
    if (before) { text(ctx, before, cx, y + h * 0.74, { font: FONT(Math.round(h * 0.72), 600), color, stroke: 'rgba(10,7,20,0.8)', lw: 4 }); cx += lead(before); }
    for (const gg of [].concat(g || [])) cx += (gg.key ? keycap(ctx, gg.key, cx, y, h) : padGlyph(ctx, gg.fam, gg.pad, cx, y, h)) + 4;
    text(ctx, words, cx + 6, y + h * 0.74, { font: FONT(Math.round(h * 0.72), 600), color, stroke: 'rgba(10,7,20,0.8)', lw: 4 });
    out.push({ x: x0, w: widths[i], words });
    cx = x0 + widths[i] + gap;
  });
  return out;
}
export function keycapWidth(ctx, code, h) {
  if (ARROW_KEYS[code]) return h;
  ctx.font = FONT(Math.round(h * 0.55), 700);
  return Math.max(h, ctx.measureText(keyName(code)).width + h * 0.6);
}

// Stars (difficulty).
export function stars(ctx, n, x, y, size = 16, max = 5) {
  for (let i = 0; i < max; i++) {
    const cx = x + i * (size * 1.3) + size / 2, cy = y + size / 2;
    ctx.beginPath();
    for (let k = 0; k < 10; k++) {
      const r = k % 2 ? size * 0.22 : size * 0.5, a = -Math.PI / 2 + (k * Math.PI) / 5;
      ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    }
    ctx.closePath(); ctx.fillStyle = i < n ? PAL.yellow : 'rgba(239,227,200,0.2)'; ctx.fill();
  }
}

// A dizzy spiral (results puddle, KO).
export function spiral(ctx, x, y, r, t, color = PAL.yellow) {
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.beginPath();
  const rot = Math.floor(t / 5) * 0.5;
  for (let a = 0; a < Math.PI * 6; a += 0.2) { const rr2 = (a / (Math.PI * 6)) * r; ctx.lineTo(x + Math.cos(a + rot) * rr2, y + Math.sin(a + rot) * rr2 * 0.5); }
  ctx.stroke(); ctx.restore();
}
