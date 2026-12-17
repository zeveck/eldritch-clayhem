// fx/treat.js: victim treatments for the Horror finishing sequences. Each one
// works on a god's own sprite frame (any of the 9), so every finisher is
// victim-agnostic. Pixel treatments (stone, tint, frost, desaturate, invert,
// sepia, hue roll, dark, lit-from-below) and the head-crop are baked once
// into an offscreen canvas and cached per (sprite set, clip, frame, ops), so a
// sequence draws one cached image per victim copy and runs at 60 fps.
// Geometry treatments (shrink, lump/squash, slump tilt, wobble on twos,
// bob, jerk) are applied at draw time; strings are drawn by render/horror.js
// from the points this module reports.
//
// ops: an array of treatments, applied in order, e.g.
//   ['stone'] · [['tint', '#4fb39a', 0.7]] · [['frost', 0.6]] · ['desat'] ·
//   ['invert'] · ['sepia'] · [['hue', 120]] · [['dark', 0.5]] · ['under'] ·
//   ['head'] (crop to a soft disc round the frame's `Head` point; the
//   origin becomes the Head point instead of the feet).
// Amounts are quantized (0.1 steps, hue 15°) so ramps reuse cached frames.

import { pointOf } from '../render/sprites.js';

const caches = new WeakMap(); // sprite set → Map(key → treated frame)
let work = null; // shared CPU-side canvas for the pixel work (results go to plain, GPU-friendly canvases)
function workCtx(w, h) {
  if (!work) work = document.createElement('canvas');
  if (work.width < w || work.height < h) { work.width = Math.max(work.width, w); work.height = Math.max(work.height, h); }
  const g = work.getContext('2d', { willReadFrequently: true });
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h);
  return g;
}
const MAX_PER_SET = 600;
export const stats = { bakes: 0, ms: 0 };

const q = (v, step) => Math.round(v / step) * step;
function normOps(ops) {
  return (ops || []).map((o) => {
    const [name, a, b] = Array.isArray(o) ? o : [o];
    if (name === 'tint') return ['tint', a || '#5fbf8f', q(b ?? 0.7, 0.1)];
    if (name === 'hue') return ['hue', q(((a ?? 120) % 360 + 360) % 360, 15)];
    if (name === 'frost' || name === 'desat' || name === 'dark' || name === 'sepia' || name === 'stone' || name === 'under' || name === 'invert') return [name, q(a ?? 1, 0.1)];
    return [name];
  }).filter((o) => !(o.length > 1 && typeof o[1] === 'number' && o[1] <= 0 && o[0] !== 'hue'));
}

const hex = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };

// Hue rotation matrix (luma-preserving), for the Yog-Sothoth copies.
function hueMat(deg) {
  const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  return [
    0.213 + c * 0.787 - s * 0.213, 0.715 - c * 0.715 - s * 0.715, 0.072 - c * 0.072 + s * 0.928,
    0.213 - c * 0.213 + s * 0.143, 0.715 + c * 0.285 + s * 0.140, 0.072 - c * 0.072 - s * 0.283,
    0.213 - c * 0.213 - s * 0.787, 0.715 - c * 0.715 + s * 0.715, 0.072 + c * 0.928 + s * 0.072,
  ];
}

function pixelOps(img, ops, w, h) {
  const d = img.data;
  for (const [name, a, b] of ops) {
    if (name === 'head') continue;
    const k = typeof a === 'number' ? Math.min(1, a) : 1;
    let tc = null, M = null;
    if (name === 'tint') tc = hex(a);
    if (name === 'hue') M = hueMat(a);
    for (let y = 0, i = 0; y < h; y++) {
      for (let x = 0; x < w; x++, i += 4) {
        if (d[i + 3] === 0) continue;
        let r = d[i], g = d[i + 1], bl = d[i + 2];
        const l = 0.299 * r + 0.587 * g + 0.114 * bl;
        let nr = r, ng = g, nb = bl, kk = k;
        switch (name) {
          case 'stone': {
            // grey-violet stone with a lifted contrast and a fixed speckle (thumbprinted rock)
            const n = (((x * 73856093) ^ (y * 19349663)) >>> 0) % 29 - 14;
            // lifted so dark puppets still read as pale carved stone
            const c = Math.max(0, Math.min(255, 105 + l * 0.62 + n));
            nr = c * 0.93 + 10; ng = c * 0.92 + 8; nb = c * 0.98 + 14;
            break;
          }
          case 'tint': {
            const t = Math.min(1.25, l / 140);
            nr = tc[0] * t; ng = tc[1] * t; nb = tc[2] * t;
            kk = b;
            break;
          }
          case 'frost': {
            const c = l * 0.55 + 120;
            nr = c * 0.78; ng = c * 0.92; nb = Math.min(255, c * 1.08 + 12);
            break;
          }
          case 'desat': nr = ng = nb = l * 0.95; break;
          case 'invert': nr = 255 - r; ng = 255 - g; nb = 255 - bl; break;
          case 'sepia': {
            nr = Math.min(255, l * 1.07 + 30); ng = Math.min(255, l * 0.88 + 14); nb = l * 0.62;
            break;
          }
          case 'hue': kk = 1; nr = M[0] * r + M[1] * g + M[2] * bl; ng = M[3] * r + M[4] * g + M[5] * bl; nb = M[6] * r + M[7] * g + M[8] * bl; break;
          case 'dark': nr = r * 0.25; ng = g * 0.22; nb = bl * 0.3; break;
          case 'under': {
            // lit from below: dark body, a warm red-orange glow rising from the feet
            const u = Math.pow(y / h, 2.2);
            nr = r * 0.32 + 255 * u * 0.75; ng = g * 0.28 + 120 * u * 0.75; nb = bl * 0.36 + 50 * u * 0.6;
            break;
          }
          default: break;
        }
        d[i] = r + (nr - r) * kk; d[i + 1] = g + (ng - g) * kk; d[i + 2] = bl + (nb - bl) * kk;
      }
    }
  }
}

// A treated frame: { cv, ox, oy, store, r } — cv's top-left sits at (ox, oy)
// atlas px from the origin (the feet anchor, or the Head point for 'head');
// r = the head disc radius in game px (for 'head').
export function treated(S, clip, i, ops) {
  if (!S || !S.ready) return null;
  const c = S.atlas.clips[clip];
  if (!c) return null;
  const fi = Math.max(0, Math.min(c.frames.length - 1, i | 0));
  const nops = normOps(ops);
  const key = `${clip}|${fi}|${JSON.stringify(nops)}`;
  let m = caches.get(S);
  if (!m) { m = new Map(); caches.set(S, m); }
  const hit = m.get(key);
  if (hit) return hit;
  const T0 = performance.now();
  stats.bakes++;
  const [p, ax, ay, w, h, ox, oy] = c.frames[fi];
  const store = S.atlas.store;
  let out;
  const head = nops.some((o) => o[0] === 'head');
  const cv = document.createElement('canvas');
  if (head) {
    const hp = pointOf(S, clip, fi, 'Head') || [0, -0.8 * (S.atlas.heightPx || 300)];
    const rr = 0.2 * (S.atlas.heightPx || 300); // game px
    const R = Math.round(rr * store), hx = hp[0] * store, hy = hp[1] * store;
    cv.width = cv.height = 2 * R;
    const g = workCtx(2 * R, 2 * R);
    // the frame, shifted so the Head point is the canvas centre
    g.drawImage(S.pages[p], ax, ay, w, h, ox - hx + R, oy - hy + R, w, h);
    const img = g.getImageData(0, 0, 2 * R, 2 * R);
    pixelOps(img, nops, 2 * R, 2 * R);
    // soft disc mask
    const d = img.data;
    for (let y = 0, k = 0; y < 2 * R; y++) for (let x = 0; x < 2 * R; x++, k += 4) {
      const dd = Math.hypot(x - R, (y - R) * 1.08) / R;
      if (dd > 1) d[k + 3] = 0; else if (dd > 0.82) d[k + 3] *= (1 - dd) / 0.18;
    }
    cv.getContext('2d').putImageData(img, 0, 0);
    out = { cv, ox: -R, oy: -R, store, r: rr };
  } else {
    cv.width = Math.max(1, w); cv.height = Math.max(1, h);
    const g = workCtx(cv.width, cv.height);
    g.drawImage(S.pages[p], ax, ay, w, h, 0, 0, w, h);
    const img = g.getImageData(0, 0, cv.width, cv.height);
    pixelOps(img, nops, cv.width, cv.height);
    cv.getContext('2d').putImageData(img, 0, 0);
    out = { cv, ox, oy, store, r: 0 };
  }
  stats.ms += performance.now() - T0;
  if (m.size > MAX_PER_SET) m.delete(m.keys().next().value);
  m.set(key, out);
  return out;
}

// Draw a treated frame with its origin at (x, y) on screen.
// o: { facing, s (scale), sx, sy (squash), rot (radians, about `pivot` game px
// above the origin), a (alpha) }.
export function drawTreated(ctx, S, clip, i, ops, x, y, o = {}) {
  if (!S || !S.ready) return false;
  const { facing = 1, s = 1, sx = 1, sy = 1, rot = 0, a = 1, pivot = 0 } = o;
  if (a <= 0 || s <= 0) return true;
  const plain = !ops || !ops.length || !normOps(ops).length;
  const T = plain ? null : treated(S, clip, i, ops);
  if (!plain && !T) return false;
  const k = s / S.atlas.store;
  ctx.save();
  if (a < 1) ctx.globalAlpha *= a;
  ctx.translate(x, y);
  if (rot) { ctx.translate(0, -pivot * s); ctx.rotate(rot * facing); ctx.translate(0, pivot * s); }
  ctx.scale(facing * k * sx, k * sy);
  if (T) ctx.drawImage(T.cv, T.ox, T.oy);
  else {
    const c = S.atlas.clips[clip];
    if (c) { const [p, ax, ay, w, h, ox, oy] = c.frames[Math.max(0, Math.min(c.frames.length - 1, i | 0))]; ctx.drawImage(S.pages[p], ax, ay, w, h, ox, oy, w, h); }
  }
  ctx.restore();
  return true;
}

// Wobble on twos: a squash pair that changes every 5 sim frames (12 fps).
export function wobble(t, amp = 0.06) {
  const st = Math.floor(t / 5);
  const ph = [0, 1, 0.3, -0.6, -1, -0.2][st % 6];
  return { sx: 1 + ph * amp, sy: 1 - ph * amp * 0.8, rot: ph * amp * 0.5 };
}

// Clear cached treated frames (e.g. after a long session).
export function clearTreated(S) {
  const m = S && caches.get(S);
  if (m) for (const T of m.values()) if (T?.cv) { T.cv.width = 0; T.cv.height = 0; }
  if (S) caches.delete(S);
}
