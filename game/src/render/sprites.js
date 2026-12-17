import { fetchRetry, setSrc } from '../net.js';
// render/sprites.js: loads a god's repacked clay atlases (tools/repack.py:
// assets/sprites/<god>/<god>.atlas.json + WebP pages) and draws one clip frame
// about the feet anchor. Frames are stored at `store` scale (the memory rule),
// so they are drawn at 1/store to keep the god's on-screen size.

import { clearTreated } from '../fx/treat.js';

const cache = new Map();

export function loadSprites(god, base = 'assets/sprites') {
  if (cache.has(god)) return cache.get(god);
  const S = { god, ready: false, failed: false, atlas: null, pages: [], promise: null };
  S.promise = fetchRetry(`${base}/${god}/${god}.atlas.json`)
    .then((r) => { if (!r.ok) throw new Error(`${god} atlas ${r.status}`); return r.json(); })
    .then((atlas) => Promise.all(atlas.pages.map((name) => new Promise((res, rej) => {
      const im = new Image();
      im.onload = () => res(im);
      setSrc(im, `${base}/${god}/${name}`, () => rej(new Error(`${god} page ${name}`)));
    }))).then((pages) => {
      // Decode up front so the first draw of each page doesn't hitch.
      return Promise.all(pages.map((p) => (p.decode ? p.decode().catch(() => {}) : null))).then(() => {
        S.atlas = atlas; S.pages = pages; S.ready = true;
      });
    }))
    .catch((e) => { S.failed = true; console.warn(e.message); });
  cache.set(god, S);
  return S;
}

// A look is a pre-tinted copy of a god's atlas (screens pass): 'p2' (the P2
// colour, a hue/value shift) or 'unmasked' (Nyarlathotep as Yog-Sothoth's
// boss: darker, red rim light, 1.15x via a smaller `store`). Built once from
// the loaded pages into canvases; until it's ready the plain atlas is used.
const looks = new Map();
export const LOOKS = {
  p2: { filter: 'hue-rotate(150deg) saturate(1.25) brightness(1.05)' },
  unmasked: { filter: 'brightness(0.62) contrast(1.25) saturate(1.3) sepia(0.25) hue-rotate(-18deg) drop-shadow(0 0 3px rgba(255,40,30,0.95))', scale: 1.15 },
};
export function makeLook(god, look) {
  const key = god + ':' + look;
  if (looks.has(key)) return looks.get(key);
  const base = loadSprites(god);
  const V = { god, ready: false, failed: false, atlas: null, pages: [] };
  looks.set(key, V);
  const spec = LOOKS[look] || {};
  base.promise.then(() => {
    if (!base.ready) return;
    V.pages = base.pages.map((im) => {
      const c = document.createElement('canvas');
      c.width = im.width; c.height = im.height;
      const g = c.getContext('2d');
      g.filter = spec.filter || 'none';
      g.drawImage(im, 0, 0);
      return c;
    });
    V.atlas = { ...base.atlas, store: base.atlas.store / (spec.scale || 1) };
    V.ready = true;
  });
  return V;
}
export const spritesFor = (god, look) => (look && looks.get(god + ':' + look)?.ready ? looks.get(god + ':' + look) : cache.get(god) || null);

// Draw `clip` frame `i` with its feet anchor at (x, y) on screen; facing ±1;
// z = camera zoom; sx/sy = extra squash; rot = radians about (x, y - pivot).
export function drawFrame(ctx, S, clip, i, x, y, facing, z = 1, sx = 1, sy = 1) {
  const c = S.atlas.clips[clip];
  if (!c) return false;
  const fr = c.frames[Math.max(0, Math.min(c.frames.length - 1, i))];
  const k = z / S.atlas.store;
  const [p, ax, ay, w, h, ox, oy] = fr;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing * k * sx, k * sy);
  ctx.drawImage(S.pages[p], ax, ay, w, h, ox, oy, w, h);
  ctx.restore();
  return true;
}

// A clip's box about the feet anchor in game px (facing right): l, r, h (see preview.js idleBox).
export function clipBox(S, clip) {
  const fr = S.atlas.clips[clip]?.frames || [];
  const k = 1 / S.atlas.store;
  return { l: Math.max(...fr.map((f) => -f[5])) * k, r: Math.max(...fr.map((f) => f[5] + f[3])) * k, h: Math.max(...fr.map((f) => -f[6])) * k };
}

// An attach point (game px from the anchor, facing right) of a clip frame.
export function pointOf(S, clip, i, name) {
  const pts = S.atlas.clips[clip]?.pts?.[name];
  if (!pts) return null;
  return pts[Math.max(0, Math.min(pts.length - 1, i))];
}

// Let go of every god's atlas pages, tinted looks and treated frames except
// the coming fight's (keep: gods; looks: [look of keep[0], look of keep[1]]),
// so a long session holds about one fight's art (the VS screen calls this).
export function releaseSprites(keep, keepLooks = []) {
  const lookKeys = new Set(keep.map((g, i) => keepLooks[i] && `${g}:${keepLooks[i]}`).filter(Boolean));
  for (const [key, V] of looks) {
    if (lookKeys.has(key)) continue;
    for (const c of V.pages) { c.width = 0; c.height = 0; }
    clearTreated(V);
    V.pages = []; V.ready = false; V.failed = true;
    looks.delete(key);
  }
  for (const [god, S] of cache) {
    if (keep.includes(god)) continue;
    if (!S.ready && !S.failed) continue; // still loading: let it finish (it is dropped next time)
    for (const im of S.pages) { im.onload = im.onerror = null; im.src = ''; }
    clearTreated(S);
    S.pages = []; S.ready = false; S.failed = true;
    cache.delete(god);
  }
}
// What is held now (debug hook): gods with atlases and looks.
export const heldSprites = () => ({ gods: [...cache.keys()], looks: [...looks.keys()] });
