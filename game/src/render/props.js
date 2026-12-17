import { fetchRetry, setSrc } from '../net.js';
// render/props.js: claygen props packed by tools/pack-props.py into one WebP
// atlas per prop (assets/props/<name>/<name>.webp + <name>.json). Loaded once
// and shared by the fight renderer, the Horror sequences and the results screen.
// Frames are drawn in the prop's own frame space: (0, 0) is the strip frame's
// anchor, the way claygen's strips were drawn.

const cache = new Map();

// { name, meta, img, ready, failed, promise, clips: { <clip>: { n, attach } } }
export function loadProp(name) {
  if (cache.has(name)) return cache.get(name);
  const P = { name, meta: null, img: null, ready: false, failed: false, clips: {}, promise: null };
  cache.set(name, P);
  if (typeof fetch === 'undefined') { P.failed = true; return P; }
  P.promise = fetchRetry(`assets/props/${name}/${name}.json`)
    .then((r) => { if (!r.ok) throw new Error(`prop ${name} ${r.status}`); return r.json(); })
    .then((m) => new Promise((res, rej) => {
      const im = new Image();
      im.onload = () => {
        P.meta = m; P.img = im;
        for (const [c, v] of Object.entries(m.clips)) P.clips[c] = { n: v.frames, attach: v.attach || {} };
        P.ready = true; res(P);
      };
      setSrc(im, `assets/props/${name}/${m.atlas.image}`, () => rej(new Error(`prop ${name} image`)));
    }))
    .catch((e) => { P.failed = true; console.warn(e.message); return P; });
  return P;
}
export const propOf = (name) => cache.get(name) || null;

// Draw frame i of `clip` with the current transform at the prop's anchor (the
// caller translates / scales / flips). Returns false until the atlas is in.
export function drawPropAt(ctx, P, clip, i) {
  if (!P?.ready) return false;
  const rects = P.meta.atlas.clips[clip || Object.keys(P.meta.atlas.clips)[0]];
  if (!rects) return false;
  const [x, y, w, h, ox, oy] = rects[Math.max(0, Math.min(rects.length - 1, i))];
  const [ax, ay] = P.meta.anchor;
  ctx.drawImage(P.img, x, y, w, h, ox - ax, oy - ay, w, h);
  return true;
}
