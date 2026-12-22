import { setSrc } from '../net.js';
// render/horror.js: plays the Horror finishing sequences (fight/horror/<god>.js
// timelines) over the fight. The sim only counts frames (s.horror.t for the
// 360f lethal finisher, s.cine.t for the 90f non-lethal one); this player turns
// a frame number into a picture: the god's backdrop (B), the caster's own
// clips (C), the victim's own sprite with fx/treat.js treatments (V), claygen
// props on twos (P), glows (G) and code FX, plus warp uniforms for fx/post.js
// and the sequence's sound cues. It never writes to sim state.
//
// Timeline layers (see fight/horror/cthulhu.js, the template):
//   { k, at: [t0, t1), id?, ...params }   k: bg | fill | caster | victim | prop | glow | fx | caption
// Numbers may be keyframes [[t, v], …] (linear), evaluated on twos (5-frame
// steps). Positions use "caster on the left" stage px (1280×720, floor 620);
// the whole picture is mirrored when the caster fought from the right.
// `on: 'id.Point'` places a layer at another layer's attach point (x, y become
// offsets). Skip (sim) jumps to the end: the final tableau is held through the
// KO beat.

import { spritesFor, pointOf } from './sprites.js';
import { loadProp as loadPropAtlas, drawPropAt } from './props.js';
import { treated, drawTreated, wobble } from '../fx/treat.js';
import { getSet } from '../../rules/roster.js';
import { godInfo } from '../data/gods.js';
import SEQS from '../fight/horror/index.js';

const PAL = { abyss: '#1b1530', yellow: '#e0c040', bone: '#efe3c8', ochre: '#c98a4a', green: '#5fbf8f', violet: '#7a4fa8' };
const FONT = (px, w = 700) => `${w} ${px}px Fredoka, "Trebuchet MS", system-ui, sans-serif`;
const TITLE = (px) => `700 ${px}px "Grenze Gotisch", Georgia, "Times New Roman", serif`;
const TAU = Math.PI * 2;

// keyframe value at t (numbers interpolate; anything else steps)
export function val(v, t) {
  if (!Array.isArray(v) || !Array.isArray(v[0]) || typeof v[0][0] !== 'number' || v[0].length !== 2) return v;
  if (t <= v[0][0]) return v[0][1];
  for (let i = 1; i < v.length; i++) {
    if (t <= v[i][0]) {
      const [t0, a] = v[i - 1], [t1, b] = v[i];
      if (typeof a !== 'number' || typeof b !== 'number' || t1 === t0) return t >= t1 ? b : a;
      return a + (b - a) * ((t - t0) / (t1 - t0));
    }
  }
  return v[v.length - 1][1];
}
const twos = (t) => t - (t % 5);

export const sequenceFor = (god) => SEQS[god] || SEQS.cthulhu;

export function createHorrorPlayer(ctx, { gods = [], audio = null } = {}) {
  const imgs = {};
  const img = (src) => { if (!imgs[src]) { const im = new Image(); setSrc(im, src); imgs[src] = im; } return imgs[src]; };
  const ok = (im) => im && im.complete && im.naturalWidth > 0;
  const PROPS = {};
  // Props: WebP atlases (render/props.js, tools/pack-props.py), shared with the fight renderer.
  function loadProp(name) {
    if (!PROPS[name]) PROPS[name] = loadPropAtlas(name);
  }
  // Load what a god's sequence uses (props load with the god that uses them).
  function prepare(god) {
    const q = sequenceFor(god);
    img(`assets/horror/${q.bg}.jpg`);
    for (const L of q.layers) {
      if (L.k === 'prop') loadProp(L.name);
      if (L.k === 'glow') img(`assets/fx/fx-${L.img}.png`);
      if (L.k === 'fx' && L.fx === 'eyes') loadProp('eye');
      if (L.k === 'fx' && L.fx === 'ring') loadProp('orb');
    }
  }
  for (const g of gods) prepare(g);
  function preloadAudio() {
    if (!audio || !audio.preload) return;
    const names = new Set(['horror-hit', 'horror-sting', 'clay-wipe']);
    for (const g of gods) for (const [, n] of sequenceFor(g).sfx || []) names.add(n);
    audio.preload([...names]);
  }

  // ── the frame of a scene: { q, t, mir, caster:{S,god}, victim:{S,god}, fx } ──
  const scratch = (typeof document !== 'undefined') ? document.createElement('canvas') : null;
  if (scratch) { scratch.width = 1280; scratch.height = 720; }

  function sceneOf(s, h, looks) {
    const c = s.f[h.caster], v = s.f[h.victim];
    return {
      q: sequenceFor(h.god || c.god),
      mir: c.x > v.x || (c.x === v.x && c.facing < 0),
      caster: { god: c.god, S: spritesFor(c.god, looks?.[h.caster]) },
      victim: { god: v.god, S: spritesFor(v.god, looks?.[h.victim]) },
      skip: !!s.cfg?.horrorSkip?.[h.caster],
    };
  }

  function frameIndex(L, t, S, clip) {
    if (L.frame !== undefined) return val(L.frame, t);
    let fr = L.frames;
    const n = S?.ready ? (S.atlas.clips[clip]?.frames.length || 1) : 1;
    if (fr === 'bow') fr = getSet('king')?.moves?.horror?.bow || [9, 10, 10, 11];
    if (fr === 'loop' || fr === undefined) fr = Array.from({ length: n }, (_, i) => i);
    const every = L.every || 5, from = L.from ?? L.at[0];
    let i = Math.max(0, Math.floor((t - from) / every)) + (L.phase || 0);
    i = L.loop || L.frames === 'loop' ? i % fr.length : Math.min(i, fr.length - 1);
    return fr[i];
  }
  function propFrame(L, t, P) {
    const c = P.clips[L.clip];
    if (!c) return 0;
    if (L.frame !== undefined) return Math.min(c.n - 1, val(L.frame, t));
    const every = L.every || 5, from = L.from ?? L.at[0];
    let i = Math.max(0, Math.floor((t - from) / every)) + (L.phase || 0);
    if (L.frames) { i = L.loop ? i % L.frames.length : Math.min(i, L.frames.length - 1); return L.frames[i]; }
    return L.loop ? i % c.n : Math.min(i, c.n - 1);
  }

  // Resolve a layer's on-screen state at t (memoized per frame for `on` refs).
  function resolve(sc, L, t, memo, calm) {
    if (L.id && memo[L.id] && memo[L.id].L === L) return memo[L.id];
    const tq = twos(t);
    const st = { L, x: val(L.x ?? 640, tq), y: val(L.y ?? 620, tq), s: val(L.s ?? 1, tq), sx: val(L.sx ?? 1, tq), sy: val(L.sy ?? 1, tq),
      rot: val(L.rot ?? 0, tq), a: val(L.a ?? 1, t), pivot: val(L.pivot ?? 0, tq) };
    const baseFace = L.face ?? (L.k === 'victim' ? -1 : 1);
    st.facing = sc.mir ? -baseFace : baseFace;
    if (sc.mir) { st.x = 1280 - st.x; st.rot = -st.rot; }
    if (L.k === 'caster' || L.k === 'victim') {
      const who = L.k === 'caster' ? sc.caster : sc.victim;
      st.S = who.S; st.god = who.god;
      st.clip = L.clip || (L.k === 'victim' ? 'hit' : 'idle');
      st.frame = frameIndex(L, tq, st.S, st.clip);
      st.ops = (L.treat || []).map((o) => (Array.isArray(o) ? o.map((p, i) => (i ? val(p, tq) : p)) : o));
      if (L.norm && st.S?.ready) st.s *= L.norm / (st.S.atlas.heightPx || L.norm);
      if (L.crop === 'head') {
        st.ops.push('head');
        const T = st.S?.ready ? treated(st.S, st.clip, st.frame, st.ops) : null;
        if (T && L.fit) st.s *= L.fit / (2 * T.r);
      }
      const amp = (k) => (calm ? 0 : val(L[k] || 0, tq));
      const step = Math.floor(tq / 5);
      if (L.wobble) { const w = wobble(tq, amp('wobble')); st.sx *= w.sx; st.sy *= w.sy; st.rot += w.rot; }
      if (L.bob) st.y += amp('bob') * [0, 0.7, 1, 0.7, 0, -0.7, -1, -0.7][step % 8];
      if (L.jerk) st.rot += amp('jerk') * [1, -0.6, 0.3, -1, 0.7, -0.2][step % 6] * (sc.mir ? -1 : 1);
    }
    if (L.k === 'prop') {
      const P = PROPS[L.name];
      st.P = P; st.frame = P && P.meta ? propFrame(L, tq, P) : 0;
      st.k = P && P.meta ? val(L.h ?? P.meta.heightPx, tq) / P.meta.heightPx : 1;
    }
    if (L.on) {
      const [id, pt] = L.on.split('.');
      const ref = sc.layers.find((l) => l.id === id && t >= l.at[0] && t < l.at[1]) || sc.layers.find((l) => l.id === id);
      const rs = ref ? resolve(sc, ref, t, memo, calm) : null;
      const p = rs ? pointIn(rs, pt) : [640, 400];
      st.x = p[0] + (sc.mir ? -1 : 1) * val(L.x ?? 0, tq);
      st.y = p[1] + val(L.y ?? 0, tq);
    }
    if (L.by) {
      // place the layer's own point `by` (not its origin) at (x, y)
      const p = pointIn(st, L.by);
      st.x += st.x - p[0]; st.y += st.y - p[1];
    }
    if (L.id) memo[L.id] = st;
    return st;
  }
  // An attach point of a resolved layer, in screen px.
  function pointIn(st, name) {
    let p = null;
    if (st.L.k === 'prop') {
      const c = st.P?.clips?.[st.L.clip];
      const arr = c?.attach?.[name]?.right;
      if (arr) p = arr[Math.min(arr.length - 1, st.frame)];
      if (!p) return [st.x, st.y];
      p = [p[0] * st.k, p[1] * st.k];
    } else if (st.S?.ready) {
      if (st.L.crop === 'head') p = [0, 0];
      else {
        p = pointOf(st.S, st.clip, st.frame, name);
        if (!p && /Hand$/.test(name)) p = pointOf(st.S, st.clip, st.frame, name === 'LeftHand' ? 'Strike_M' : 'Strike_L');
        if (!p && name === 'Top') { const hp = pointOf(st.S, st.clip, st.frame, 'Head'); p = hp ? [hp[0], hp[1] - 0.12 * st.S.atlas.heightPx] : null; }
        if (!p) p = [0, -0.5 * (st.S.atlas.heightPx || 300)];
      }
      p = [p[0] * st.s * st.sx, p[1] * st.s * st.sy];
    } else return [st.x, st.y - 150];
    let [px, py] = [p[0] * st.facing, p[1]];
    if (st.rot) {
      const r = st.L.k === 'prop' ? st.rot : st.rot * st.facing;
      const pv = st.L.k === 'prop' ? 0 : st.pivot * st.s;
      const c = Math.cos(r), sn = Math.sin(r), yy = py + pv;
      [px, py] = [px * c - yy * sn, px * sn + yy * c - pv];
    }
    return [st.x + px, st.y + py];
  }

  // ── drawing ──
  function drawSprite(st) {
    if (!st.S?.ready) return;
    drawTreated(ctx, st.S, st.clip, st.frame, st.ops, st.x, st.y, { facing: st.facing, s: st.s, sx: st.sx, sy: st.sy, rot: st.rot, a: st.a, pivot: st.pivot });
  }
  function drawProp(st) {
    const P = st.P, c = P?.clips?.[st.L.clip];
    if (!P?.ready || !c || st.a <= 0) return;
    ctx.save();
    ctx.globalAlpha *= Math.min(1, st.a);
    ctx.translate(st.x, st.y);
    if (st.rot) ctx.rotate(st.rot);
    ctx.scale(st.facing * st.k * st.sx, st.k * st.sy);
    drawPropAt(ctx, P, st.L.clip, st.frame);
    ctx.restore();
  }
  function drawBg(sc, L, t, calm, eff) {
    const im = img(`assets/horror/${L.img || sc.q.bg}.jpg`);
    const tq = twos(t);
    const a = val(L.a ?? 1, t);
    if (a <= 0) return;
    const k = eff === 'reduced' ? 0.5 : 1;
    const s = val(L.s ?? 1, tq), rot = calm ? 0 : val(L.rot ?? 0, tq) * k * (sc.mir ? -1 : 1), sh = calm ? 0 : val(L.shear ?? 0, tq) * k * (sc.mir ? -1 : 1);
    ctx.save();
    ctx.globalAlpha *= a;
    if (ok(im)) {
      ctx.translate(640, 360); ctx.rotate(rot); ctx.transform(1, 0, sh, 1, 0, 0); ctx.scale(s, s);
      ctx.drawImage(im, -640, -360, 1280, 720);
    } else {
      const g = ctx.createLinearGradient(0, 0, 0, 720);
      g.addColorStop(0, '#2a2350'); g.addColorStop(1, '#120e20');
      ctx.fillStyle = g; ctx.fillRect(0, 0, 1280, 720);
    }
    ctx.restore();
    const dark = val(L.dark ?? 0, t);
    if (dark > 0) { ctx.fillStyle = `rgba(8,5,16,${Math.min(1, dark)})`; ctx.fillRect(0, 0, 1280, 720); }
  }
  function drawGlow(st, t, calm) {
    const im = img(`assets/fx/fx-${st.L.img}.png`);
    if (!ok(im) || st.a <= 0) return;
    const size = val(st.L.size ?? 200, twos(t)) * (st.L.pulse && !calm ? [1, 1.08, 1.02, 0.95][Math.floor(t / 5) % 4] : 1);
    ctx.save();
    ctx.globalAlpha *= Math.min(1, st.a);
    ctx.globalCompositeOperation = st.L.comp || 'lighter';
    if (st.L.filter) ctx.filter = st.L.filter;
    ctx.translate(st.x, st.y);
    if (st.rot) ctx.rotate(st.rot);
    ctx.drawImage(im, -size / 2, -size / 2 * (im.height / im.width), size, size * (im.height / im.width));
    ctx.restore();
  }
  function star(x, y, r, n = 5) {
    ctx.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / n, rr = i % 2 ? r * 0.45 : r;
      ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.closePath();
  }
  function blob(x, y, r, k) {
    // lumpy clay blob (6 shapes), the particles' look
    ctx.beginPath();
    for (let i = 0; i <= 10; i++) {
      const a = (i / 10) * TAU, w = 1 + 0.16 * Math.sin(a * 3 + k * 1.7) + 0.08 * Math.cos(a * 5 + k);
      ctx.lineTo(x + Math.cos(a) * r * w, y + Math.sin(a) * r * w);
    }
    ctx.closePath();
  }
  function caption(sc, L, t) {
    const t0 = L.at[0], tt = t - t0;
    const pop = tt < 5 ? 1.35 : tt < 10 ? 1.12 : 1;
    ctx.save();
    ctx.textAlign = 'center';
    const y = val(L.y ?? 118, t);
    ctx.translate(640, y); ctx.scale(pop, pop);
    ctx.font = TITLE(96); ctx.lineWidth = 12; ctx.lineJoin = 'round'; ctx.strokeStyle = PAL.abyss;
    ctx.strokeText('HORROR!', 0, 0); ctx.fillStyle = PAL.yellow; ctx.fillText('HORROR!', 0, 0);
    ctx.restore();
    if (tt >= 10) {
      ctx.save(); ctx.textAlign = 'center';
      ctx.font = TITLE(46); ctx.lineWidth = 8; ctx.lineJoin = 'round'; ctx.strokeStyle = PAL.abyss;
      const nm = `“${sc.q.name}”`;
      ctx.strokeText(nm, 640, y + 56); ctx.fillStyle = PAL.bone; ctx.fillText(nm, 640, y + 56);
      ctx.restore();
    }
  }
  function labelCard(sc, st, t) {
    const name = godInfo(sc.victim.god).name || sc.victim.god;
    const l1 = `Specimen: ${name}.`, l2 = 'Pleistocene?';
    ctx.save();
    ctx.font = FONT(24, 600);
    const w = Math.max(ctx.measureText(l1).width, 150) + 44, h = 78;
    const x = st.x - w / 2, y = st.y;
    const tilt = [-0.03, -0.02, -0.035][Math.floor(t / 10) % 3];
    ctx.translate(st.x, y + h / 2); ctx.rotate(tilt); ctx.translate(-st.x, -(y + h / 2));
    ctx.fillStyle = 'rgba(0,0,0,0.45)'; rr(x + 5, y + 7, w, h, 10); ctx.fill();
    ctx.fillStyle = PAL.bone; rr(x, y, w, h, 10); ctx.fill();
    ctx.strokeStyle = PAL.ochre; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = '#8a7a5e'; ctx.beginPath(); ctx.arc(x + 14, y + 14, 4, 0, TAU); ctx.arc(x + w - 14, y + 14, 4, 0, TAU); ctx.fill();
    ctx.fillStyle = PAL.abyss; ctx.textAlign = 'center';
    ctx.fillText(l1, st.x, y + 34);
    ctx.font = 'italic 500 22px Fredoka, "Trebuchet MS", system-ui, sans-serif';
    ctx.fillText(l2, st.x, y + 62);
    ctx.restore();
  }
  function rr(x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function eyes3(x, y, size, open, t, calm) {
    const fl = calm ? 1 : [1, 0.85, 0.95, 0.8][Math.floor(t / 5) % 4];
    for (const [dx, dy] of [[-1.1, 0], [1.1, 0], [0, -1.25]]) {
      const ex = x + dx * size, ey = y + dy * size;
      const g = ctx.createRadialGradient(ex, ey, 0, ex, ey, size * 1.6);
      g.addColorStop(0, `rgba(255,90,40,${0.75 * fl * open})`); g.addColorStop(1, 'rgba(255,20,0,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(ex, ey, size * 1.6, 0, TAU); ctx.fill();
      if (open > 0.05) {
        ctx.fillStyle = '#ffd38a';
        ctx.beginPath(); ctx.ellipse(ex, ey, size * 0.42, size * 0.3 * open, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#ff5a20';
        ctx.beginPath(); ctx.ellipse(ex, ey, size * 0.16, size * 0.24 * open, 0, 0, TAU); ctx.fill();
      }
    }
  }

  function drawFx(sc, L, st, t, memo, calm, eff) {
    const tq = twos(t), step = Math.floor(t / 5);
    const a = st.a;
    if (a <= 0) return;
    ctx.save();
    ctx.globalAlpha *= Math.min(1, a);
    switch (L.fx) {
      case 'water': {
        // a rising waterline with a clay-wave edge (moves on twos)
        const lvl = val(L.level, tq), amp = calm ? 4 : 12;
        ctx.beginPath(); ctx.moveTo(0, 720);
        for (let x = 0; x <= 1280; x += 20) ctx.lineTo(x, lvl + Math.sin(x / 70 + step * 0.9) * amp + Math.sin(x / 23 - step * 0.6) * amp * 0.3);
        ctx.lineTo(1280, 720); ctx.closePath();
        const g = ctx.createLinearGradient(0, lvl, 0, 720);
        g.addColorStop(0, 'rgba(40,120,110,0.55)'); g.addColorStop(1, 'rgba(6,30,34,0.85)');
        ctx.fillStyle = g; ctx.fill();
        ctx.strokeStyle = 'rgba(190,240,220,0.7)'; ctx.lineWidth = 5; ctx.stroke();
        break;
      }
      case 'eyes': {
        const P = PROPS.eye, c = P?.clips?.blink;
        if (!P?.ready || !c) break;
        const n0 = L.at[0];
        (L.spots || []).forEach(([x, y, sz], i) => {
          const born = n0 + (i % 10) * 3;
          if (t < born) return;
          // open (frames 6→0 of the blink, reversed), then blink with per-eye phase
          const k = Math.floor((t - born) / 5);
          const f = k < 3 ? [6, 5, 4][k] : ((k + i * 3) % 14 < 8 ? (k + i * 3) % 14 : 0);
          const X = sc.mir ? 1280 - x : x, sc2 = (sz || 50) / P.meta.heightPx;
          ctx.save(); ctx.translate(X, y); ctx.scale((i % 2 ? -1 : 1) * sc2, sc2);
          drawPropAt(ctx, P, 'blink', f);
          ctx.restore();
        });
        break;
      }
      case 'bubbles': {
        const x0 = st.x, y0 = st.y;
        ctx.strokeStyle = 'rgba(210,250,240,0.8)'; ctx.fillStyle = 'rgba(160,230,220,0.25)'; ctx.lineWidth = 3;
        for (let i = 0; i < (L.n || 14); i++) {
          const life = 60, ph = (tq * (1 + (i % 3) * 0.3) + i * 37) % life;
          const bx = x0 + ((i * 53) % 160 - 80) + Math.sin(ph / 9 + i) * 8, by = y0 - ph * 5;
          const r = 4 + (i % 4) * 3;
          ctx.beginPath(); ctx.arc(bx, by, r, 0, TAU); ctx.fill(); ctx.stroke();
        }
        break;
      }
      case 'snow': {
        ctx.fillStyle = 'rgba(240,248,255,0.85)';
        for (let i = 0; i < 70; i++) {
          const sp = 2 + (i % 5), x = ((i * 211) % 1320) - 20 + Math.sin((tq + i * 17) / 30) * 18;
          const y = ((i * 97 + tq * sp) % 760) - 20;
          blob(x, y, 2 + (i % 3) * 1.5, i % 6); ctx.fill();
        }
        break;
      }
      case 'spotlight': {
        const r = val(L.r ?? 260, tq);
        const g = ctx.createRadialGradient(st.x, st.y, r * 0.35, st.x, st.y, r);
        g.addColorStop(0, 'rgba(10,6,20,0)'); g.addColorStop(1, 'rgba(10,6,20,0.82)');
        ctx.fillStyle = g; ctx.fillRect(0, 0, 1280, 720);
        ctx.globalCompositeOperation = 'lighter';
        const g2 = ctx.createRadialGradient(st.x, st.y - r * 0.2, 0, st.x, st.y - r * 0.2, r * 0.9);
        g2.addColorStop(0, 'rgba(255,225,170,0.18)'); g2.addColorStop(1, 'rgba(255,220,170,0)');
        ctx.fillStyle = g2; ctx.fillRect(0, 0, 1280, 720);
        break;
      }
      case 'eyes3': {
        eyes3(st.x, st.y, val(L.size ?? 26, tq), val(L.open ?? 1, tq), t, calm);
        break;
      }
      case 'strings': {
        const from = memo[L.from], to = memo[L.to];
        if (!from || !to) break;
        // the head string, then the two hand strings paired by side (whatever way the victim faces)
        const bl = pointIn(from, 'StringL'), br = pointIn(from, 'StringR');
        const hl = pointIn(to, 'LeftHand'), hr = pointIn(to, 'RightHand');
        const [b0, b1] = bl[0] <= br[0] ? [bl, br] : [br, bl], [h0, h1] = hl[0] <= hr[0] ? [hl, hr] : [hr, hl];
        const pairs = [[pointIn(from, 'StringHead'), pointIn(to, 'Head')], [b0, h0], [b1, h1]];
        ctx.strokeStyle = 'rgba(240,225,190,0.85)'; ctx.lineWidth = 2;
        for (const [[x1, y1], [x2, y2]] of pairs) {
          ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo((x1 + x2) / 2 + 4, (y1 + y2) / 2 + 6, x2, y2); ctx.stroke();
          ctx.fillStyle = PAL.ochre; ctx.beginPath(); ctx.arc(x2, y2, 3, 0, TAU); ctx.fill();
        }
        break;
      }
      case 'blackstars': {
        for (let i = 0; i < 16; i++) {
          const sp = 3 + (i % 4);
          const x = 80 + ((i * 167) % 1120), y = 760 - ((tq - L.at[0]) * sp + i * 61) % 820;
          ctx.fillStyle = '#0c0810'; star(x, y, 14 + (i % 3) * 8); ctx.fill();
          ctx.strokeStyle = 'rgba(224,192,64,0.5)'; ctx.lineWidth = 2; ctx.stroke();
        }
        break;
      }
      case 'spiral': {
        const r = val(L.r ?? 40, tq);
        ctx.translate(st.x, st.y); ctx.scale(1, 0.45); ctx.rotate(calm ? 0 : step * 0.9);
        ctx.strokeStyle = PAL.yellow; ctx.lineWidth = 5; ctx.beginPath();
        for (let i = 0; i <= 40; i++) { const a = (i / 40) * TAU * 2.2, rr2 = (i / 40) * r; ctx.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2); }
        ctx.stroke();
        ctx.fillStyle = PAL.bone;
        for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU; star(Math.cos(a) * r * 1.15, Math.sin(a) * r * 1.15, 9); ctx.fill(); }
        break;
      }
      case 'flash': {
        const k = eff === 'full' ? 1 : eff === 'reduced' ? 0.5 : 0.2;
        ctx.globalAlpha = Math.min(1, a * k);
        ctx.fillStyle = L.color || '#fff8e8'; ctx.fillRect(0, 0, 1280, 720);
        break;
      }
      case 'label': labelCard(sc, st, t); break;
      case 'ring': drawRing(sc, L, t, calm); break;
      default: break;
    }
    ctx.restore();
  }

  // Yog-Sothoth: the victim's idle frame copied ×6 round a ring, each treated.
  function drawRing(sc, L, t) {
    const S = sc.victim.S;
    if (!S?.ready) return;
    const tq = twos(t);
    const cx0 = val(L.x, tq), cx = sc.mir ? 1280 - cx0 : cx0, cy = val(L.y, tq);
    const R = val(L.r, tq), turn = val(L.turn ?? 0, tq) * (sc.mir ? -1 : 1), base = val(L.s ?? 0.45, tq);
    const H = S.atlas.heightPx || 300;
    const norm = 260 / H; // every victim's copies read the same size
    L.copies.forEach((cp, i) => {
      if (t < (L.at[0] + (cp.at || 0))) return;
      const a = (i / L.copies.length) * TAU + turn - Math.PI / 2;
      const x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R * 0.8;
      const s = base * norm * (cp.s || 1);
      drawTreated(ctx, S, cp.clip || 'idle', cp.frame || 0, cp.treat || [], x, y + (H * s) / 2, { facing: sc.mir ? 1 : -1, s, rot: cp.rot || 0, pivot: 0 });
    });
  }

  // Draw a sequence at frame t (0..len). opts: { effects, cineOnly }
  function drawScene(sc, t, layers, effects) {
    const calm = effects === 'off';
    sc.layers = layers;
    const memo = {};
    const states = layers.map((L) => (t >= L.at[0] && t < L.at[1] ? resolve(sc, L, t, memo, calm) : null));
    layers.forEach((L, i) => {
      const st = states[i];
      if (!st) return;
      switch (L.k) {
        case 'bg': drawBg(sc, L, t, calm, effects); break;
        case 'fill': { const a = val(L.a ?? 1, t); if (a > 0) { ctx.save(); ctx.globalAlpha = Math.min(1, a); ctx.fillStyle = L.color || '#000'; ctx.fillRect(0, 0, 1280, 720); ctx.restore(); } break; }
        case 'caster': case 'victim': drawSprite(st); break;
        case 'prop': drawProp(st); break;
        case 'glow': drawGlow(st, t, calm); break;
        case 'fx': drawFx(sc, L, st, t, memo, calm, effects); break;
        case 'caption': caption(sc, L, t); break;
        default: break;
      }
    });
  }

  // Bake the treated frames a sequence will need, a few per frame, so no
  // frame hitches when a treatment first appears.
  let bakeQ = [];
  function queueBakes(sc) {
    bakeQ = [];
    for (const L of sc.q.layers) {
      if (L.k !== 'victim' && L.k !== 'caster') continue;
      for (let t = L.at[0]; t < L.at[1]; t += 5) bakeQ.push([L, t]);
    }
    for (const L of sc.q.layers) if (L.fx === 'ring') for (const cp of L.copies) bakeQ.push([null, 0, cp]);
    if (sc.q.cine?.victim) for (let t = 0; t < 90; t += 5) bakeQ.push([{ ...sc.q.cine.victim, k: 'victim', at: [0, 90] }, t]);
  }
  function bakeSome(sc, n = 4) {
    sc.layers = sc.q.layers;
    const t0 = performance.now();
    while (n-- > 0 && bakeQ.length && performance.now() - t0 < 6) {
      const [L, t, cp] = bakeQ.shift();
      const memo = {};
      if (cp) { if (sc.victim.S?.ready) treated(sc.victim.S, cp.clip || 'idle', cp.frame || 0, cp.treat || []); continue; }
      const st = resolve(sc, L, t, memo, false);
      if (st.S?.ready && st.ops.length) treated(st.S, st.clip, st.frame, st.ops);
    }
  }

  // ── sound cues ──
  let bed = null, lastT = -1, lastKey = '';
  function cues(list, t0, t1) {
    if (!audio) return;
    for (const [at, name] of list) if (at > t0 && at <= t1) {
      const src = audio.play(name);
      if (/-horror$/.test(name)) bed = src;
    }
  }
  // First seen well into it (a page back in an online match): its cues go on from there.
  const joinAt = (h) => (h.t > 20 ? h.t - 1 : -1);
  function joinBed(cue, t) { if (audio && cue && cue[0] <= t) bed = audio.play(cue[1], { offset: (t - cue[0]) / 60 }); }
  function stopBed() { if (bed) { try { bed.stop(); } catch {} bed = null; } }

  // ── public ──
  let freezeKey = '', pre = null;
  let held = null; // the final tableau, kept through the KO beat after a lethal Horror
  let cur = null;
  return {
    sequenceFor,
    prepare,
    // Called every rendered frame by render/fight.js.
    // mode: 'horror' (s.horror), 'cine' (s.cine), or null; returns true if it drew.
    // own: online, the side this page plays (the skip hint is only for the one who can)
    draw(s, { looks = null, effects = 'full', own } = {}) {
      if (s.freeze?.t > 0 && s.freeze.kind === 'horror') {
        // the super freeze (36f) before a Horror: load its sounds, bake its victim treatments
        preloadAudio();
        const fk = `F${s.round.n}:${s.freeze.who}:${s.frame + s.freeze.t}`;
        if (fk !== freezeKey) { freezeKey = fk; const w = s.freeze.who; pre = sceneOf(s, { caster: w, victim: 1 - w, god: s.f[w].god }, looks); queueBakes(pre); }
        if (pre) bakeSome(pre, 3);
      }
      const eff = effects === 'full' && typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches ? 'reduced' : effects;
      if (s.horror) {
        const h = s.horror;
        const key = `L${s.round.n}:${h.caster}:${s.frame - h.t}`;
        if (key !== lastKey) { lastKey = key; lastT = joinAt(h); cur = sceneOf(s, h, looks); queueBakes(cur); stopBed(); if (lastT >= 0) joinBed((cur.q.sfx || []).find(([, n]) => /-horror$/.test(n)), lastT); }
        const sc = cur;
        bakeSome(sc, h.t < 20 ? 6 : 2);
        cues(sc.q.sfx || [], lastT, h.t);
        lastT = h.t;
        drawScene(sc, Math.min(h.t, h.len - 1), sc.q.layers, eff);
        if (sc.skip && (own === undefined || own === h.caster) && h.t > 10 && h.t < h.len - 20) {
          ctx.save(); ctx.font = FONT(18, 600); ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(239,227,200,0.8)';
          ctx.fillText('Attack: skip', 1260, 704); ctx.restore();
        }
        held = { sc, round: s.round.n, len: h.len, lastT: h.t };
        return true;
      }
      if (held && lastKey.startsWith('L') && lastT >= 0) {
        // the Horror just ended: skipped (jumped to the end) or played out
        if (lastT < held.len - 3) {
          stopBed();
          // (online, a replay can take a Horror back: no KO, no sting)
          const sting = s.round.phase !== 'ko' && s.round.phase !== 'over' ? [-1] : (held.sc.q.sfx || []).find(([, n]) => n === 'horror-sting');
          if (audio && (!sting || sting[0] > lastT)) audio.play('horror-sting');
        }
        lastT = -1;
      }
      if (held && s.round.phase === 'ko' && s.round.n === held.round) {
        drawScene(held.sc, held.len - 1, held.sc.q.layers, eff);
        return true;
      }
      held = null;
      if (s.cine) {
        const c = s.cine;
        const key = `C${s.round.n}:${c.caster}:${s.frame - c.t}`;
        if (key !== lastKey) {
          lastKey = key; lastT = joinAt(c); cur = sceneOf(s, c, looks); queueBakes(cur);
          if (lastT >= 0) { stopBed(); if (lastT < 78) joinBed([0, `${cur.caster.god}-horror`], lastT); }
          cur.cineLayers = cineLayers(cur.q);
        }
        const sc = cur;
        bakeSome(sc, 3);
        const t = c.t;
        if (lastT < 0 && audio) { stopBed(); bed = audio.play(`${sc.caster.god}-horror`); }
        if (lastT < 78 && t >= 78 && audio) { stopBed(); audio.play('clay-wipe'); }
        lastT = t;
        // the cine is drawn offscreen, then laid over the fight (fades in, snaps back)
        const g = scratch?.getContext('2d');
        const a = t < 8 ? t / 8 : t >= 78 ? Math.max(0, 1 - (t - 78) / 10) : 1;
        if (!g) return false;
        const keep = ctx;
        swap(g);
        g.clearRect(0, 0, 1280, 720);
        drawScene(sc, Math.min(59, t), sc.cineLayers.base, eff);
        drawScene(sc, t, sc.cineLayers.victim, eff);
        swap(keep);
        ctx.save(); ctx.globalAlpha = a; ctx.drawImage(scratch, 0, 0); ctx.restore();
        if (t >= 76 && t < 84 && eff !== 'off') { ctx.save(); ctx.globalAlpha = (eff === 'full' ? 0.5 : 0.25) * (1 - Math.abs(t - 80) / 4); ctx.fillStyle = '#fff8e8'; ctx.fillRect(0, 0, 1280, 720); ctx.restore(); }
        return false; // the fight HUD stays
      }
      if (lastKey.startsWith('C')) { lastKey = ''; lastT = -1; stopBed(); }
      return false;
    },
    // Is the held tableau showing (render/fight.js hides the KO announcer then)?
    holding(s) { return !!held && !s.horror && s.round.phase === 'ko' && s.round.n === held.round; },
    // Warp uniforms for fx/post.js; k scales them (Reduced: 0.4).
    warp(s, reduced) {
      const k = reduced ? 0.4 : 1;
      const u = { ripple: 0, swirl: 0, fisheye: 0, chroma: 0, invert: 0, hue: 0, kaleido: 0, vignette: 0 };
      let q = null, t = 0;
      if (s.horror) { q = sequenceFor(s.horror.god || s.f[s.horror.caster].god); t = s.horror.t; }
      else if (s.cine) { q = sequenceFor(s.cine.god || s.f[s.cine.caster].god); t = Math.min(59, s.cine.t); }
      else if (held && s.round.phase === 'ko' && s.round.n === held.round) { u.vignette = 0.45; return u; }
      if (!q) return u;
      const tq = twos(t);
      for (const [key, v] of Object.entries(q.warp || {})) u[key] = val(v, key === 'invert' || key === 'hue' ? t : tq);
      for (const key of ['ripple', 'swirl', 'fisheye', 'chroma', 'kaleido', 'hue']) u[key] = (u[key] || 0) * k;
      // fish-eye as a bulge that samples inside the picture (a positive value smears the edges)
      u.fisheye = -Math.abs(u.fisheye || 0);
      u.invert = (u.invert || 0) * (reduced ? 0.4 : 1);
      if (s.cine) {
        const ct = s.cine.t, fade = ct >= 78 ? Math.max(0, 1 - (ct - 78) / 12) : 1;
        for (const key of ['swirl', 'fisheye', 'chroma', 'kaleido', 'hue', 'invert']) u[key] *= fade;
        if (ct >= 74) u.ripple = Math.max(u.ripple, (1 - Math.abs(ct - 82) / 8) * 1.2 * k);
        u.vignette = Math.max(u.vignette || 0, 0.5 * fade);
      }
      return u;
    },
    // Render one frame of a sequence directly (the 9×9 contact sheet and tests).
    drawAt(sc, t, effects = 'full') { drawScene(sc, t, sc.q.layers, effects); },
    drawCineAt(sc, t, effects = 'full') { sc.cineLayers = sc.cineLayers || cineLayers(sc.q); drawScene(sc, Math.min(59, t), sc.cineLayers.base, effects); drawScene(sc, t, sc.cineLayers.victim, effects); },
    stop() { stopBed(); },
    // Everything a sequence needs is in (tools/horror.html waits on this).
    loaded() { return Object.values(PROPS).every((P) => P.ready || P.failed) && Object.values(imgs).every((im) => im.complete); },
  };

  function swap(g) { ctx = g; }
}

// The non-lethal Horror (90f): beat 1's layers (no victim), plus the
// sequence's first victim treatment (q.cine.victim) on the victim, then the
// picture snaps back to the fight.
function cineLayers(q) {
  const base = q.layers.filter((L) => L.at[0] < 60 && L.k !== 'victim' && L.k !== 'caption' && !(L.k === 'fx' && L.fx === 'ring'))
    .map((L) => ({ ...L, at: [L.at[0], Math.min(L.at[1], 60) === 60 ? 90 : L.at[1]] }));
  const extra = (q.cine?.extra || []).map((L) => ({ ...L }));
  const victim = [{ k: 'victim', id: 'cv', at: [0, 90], x: 840, y: 620, ...(q.cine?.victim || {}) }, ...extra];
  return { base, victim };
}
