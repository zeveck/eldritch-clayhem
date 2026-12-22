import { fetchRetry, setSrc } from '../net.js';
// ui/preview.js: a god's preview strip (tools/repack.py: <god>.preview.webp
// + .json): the idle loop and one strike-pose frame per move, at half game
// size. Used by the select screen, the Move List outside fights, How to Play,
// the Gallery and portrait fallbacks. Missing previews mean "coming soon".

import { previewBase } from '../data/gods.js';
import { gods as rosterGods } from '../../rules/roster.js';

const NONE = { ready: false, failed: true };

const cache = new Map();

export function loadPreview(god) {
  if (cache.has(god)) return cache.get(god);
  const P = { god, ready: false, failed: false, json: null, im: null, promise: null };
  const base = previewBase(god);
  P.promise = fetchRetry(`${base}.preview.json`).then((r) => { if (!r.ok) throw new Error('no preview'); return r.json(); })
    .then((json) => new Promise((res, rej) => {
      const im = new Image();
      im.onload = () => { P.json = json; P.im = im; P.ready = true; res(P); };
      setSrc(im, `${base}.preview.webp`, () => rej(new Error('no preview image')));
    }))
    .catch(() => { P.failed = true; return P; });
  cache.set(god, P);
  return P;
}
export const previewOf = (god) => cache.get(god) || (rosterGods().includes(god) ? loadPreview(god) : NONE);

// Draw a frame rect [x, y, w, h, ox, oy] (half game size) with its feet anchor at (x, y).
function drawRect(ctx, P, r, x, y, k, facing = 1, filter = null) {
  const [sx, sy, w, h, ox, oy] = r;
  ctx.save();
  if (filter) ctx.filter = filter;
  ctx.translate(x, y); ctx.scale(facing * k, k);
  ctx.drawImage(P.im, sx, sy, w, h, ox, oy, w, h);
  ctx.restore();
}
// The idle loop on twos (frame from a 60 Hz counter). k: scale against the strip (1 = half game size).
export function drawIdle(ctx, god, t, x, y, k = 1, facing = 1, filter = null) {
  const P = previewOf(god);
  if (!P.ready) return false;
  const fr = P.json.idle;
  drawRect(ctx, P, fr[Math.floor(t / 5) % fr.length], x, y, k, facing, filter);
  return true;
}
export function drawStrike(ctx, god, key, x, y, k = 1, facing = 1) {
  const P = previewOf(god);
  if (!P.ready) return false;
  const s = P.json.strike[key];
  if (!s) return false;
  drawRect(ctx, P, s.rect, x, y, k, facing);
  return true;
}
// Height of the idle frame (half size), for fitting.
export function idleHeight(god) {
  const P = previewOf(god);
  if (!P.ready) return 200;
  return Math.max(...P.json.idle.map((r) => -r[5]));
}
// Widest idle frame (half size), for fitting.
export function idleWidth(god) {
  const P = previewOf(god);
  if (!P.ready) return 150;
  return Math.max(...P.json.idle.map((r) => r[2]));
}
// The idle loop's box about the feet anchor (half size, facing right): l / r =
// how far it reaches left / right of the anchor, h = its height. Screens centre
// this box (not the anchor) so a tail or wing on one side stays inside.
export function idleBox(god) {
  const P = previewOf(god);
  if (!P.ready) return { l: 75, r: 75, h: 200 };
  const fr = P.json.idle;
  return { l: Math.max(...fr.map((r) => -r[4])), r: Math.max(...fr.map((r) => r[4] + r[2])), h: Math.max(...fr.map((r) => -r[5])) };
}
export function strikeBox(god, key) {
  const P = previewOf(god);
  const s = P.ready && P.json.strike[key];
  if (!s) return null;
  const [, , w, h, ox, oy] = s.rect;
  return { w, h, ox, oy };
}
