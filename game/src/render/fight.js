import { setSrc } from '../net.js';
// render/fight.js: draws a fight from sim state onto the fixed 1280×720 2D
// canvas: stage, capsule fighters (code-drawn from the same pose and boxes
// the sim uses), projectiles, debug boxes, sparks, and the HUD (health with a
// drain trail, Dread with 50/100 marks and ready prompts, round pips, timer,
// the Madness compass with live arrows and the Snap Out plate, combo counter,
// announcer text, super-freeze banner). The Horror finishing sequences (and
// the non-lethal 90f Horror) are played by render/horror.js. It never writes
// to sim state; its own RNG and timers drive sparks, shake and trails.
// Gods with repacked atlases (render/sprites.js) are drawn as clay sprites by
// the same pose the sim uses for boxes; others fall back to the capsule.

import { pose, boxesFor } from '../../rules/sim.js';
import { loadSprites, spritesFor, drawFrame, pointOf, LOOKS } from './sprites.js';
import { getSet } from '../../rules/roster.js';
import { FP, FLOOR_Y, MADNESS_FRAMES, STAGE_HALF } from '../../rules/consts.js';
import { rotateDirs } from '../../rules/inputs.js';
import { B } from '../../rules/consts.js';
import { createHorrorPlayer } from './horror.js';
import { godInfo } from '../data/gods.js';
import { loadProp, drawPropAt } from './props.js';
import { keycap, keycapWidth, padGlyph, padGlyphWidth } from '../ui/kit.js';

const COL = [
  { body: '#5fbf8f', dark: '#2e6b4f', light: '#a6e6c4', ui: '#7fdcaa' },  // P1: eldritch green
  { body: '#9a6fd0', dark: '#4b2f78', light: '#cdb3f0', ui: '#b991ee' },  // P2: violet
];
const PAL = { abyss: '#1b1530', yellow: '#e0c040', bone: '#efe3c8', ochre: '#c98a4a', red: '#d8544a' };
const FONT = (px, w = 700) => `${w} ${px}px Fredoka, "Trebuchet MS", system-ui, sans-serif`;
const TITLE = (px) => `700 ${px}px "Grenze Gotisch", Georgia, "Times New Roman", serif`;

export function createFightRenderer(ctx, { glyph = () => null, stageUrl = 'assets/bg/stage-rlyeh.jpg', gods = [], audio = null } = {}) {
  for (const g of gods) if (g !== 'capsule') loadSprites(g);
  // Horror finishing sequences: backdrops, props and sounds load with the gods that use them.
  const H = createHorrorPlayer(ctx, { gods: gods.filter((g) => g !== 'capsule'), audio });
  // The HUD name: Yog-Sothoth's story boss wears the 'unmasked' look.
  const godName = (f) => getSet(f.god).name + (R.looks?.[f.side] === 'unmasked' ? ' Unmasked' : '');
  let seed = 12345;
  const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  const stage = new Image();
  let stageOk = false;
  stage.onload = () => { stageOk = true; };
  setSrc(stage, stageUrl);
  // Props and FX images the integrated gods use (claygen props: <name>.json + strip;
  // imagegen FX: one PNG). Missing files just skip the drawing.
  const img = (src) => { const im = new Image(); setSrc(im, src); return im; };
  const ok = (im) => im && im.complete && im.naturalWidth > 0;
  const PROPS = {};
  for (const name of ['orb', 'monolith', 'mini-shoggoth', 'wave', 'fish', 'deep-one-head', 'puddle', 'cylinder', 'dark-young', 'goat-kid', 'roots', 'mask', 'trapezohedron']) {
    PROPS[name] = loadProp(name); // WebP atlas (render/props.js)
  }
  const FXI = { portal: img('assets/fx/fx-portal.png'), starburst: img('assets/fx/fx-starburst.png'), frost: img('assets/fx/fx-frost.png') };
  const R = {
    ghosts: [], mirrors: [], invert: 0,
    overlay: null, trail: [1000, 1000], trailHold: [0, 0], shake: 0, squash: [0, 0], sparks: [], pops: [],
    combo: [null, null], ripple: 0, madFlash: [0, 0], prompts: { 50: 0, 100: 0 }, shown: [{}, {}], lastDread: [0, 0],
    frame: 0, showBoxes: false,
  };

  // ── camera ──
  let cam = { x: 0, z: 1 };
  const sx = (wx) => 640 + ((wx - cam.x) / FP) * cam.z;
  const sy = (wy) => FLOOR_Y - (wy / FP) * cam.z;

  function onEvents(s, evs) {
    for (const e of evs) {
      if (e.t === 'fx' && (e.kind === 'hit' || e.kind === 'block' || e.kind === 'clash')) {
        const n = e.kind === 'block' ? 6 : { L: 6, M: 8, H: 11, E: 14, S: 10, T: 8 }[e.strength] || 8;
        for (let i = 0; i < n; i++) {
          R.sparks.push({ x: e.x, y: e.y, vx: (rnd() - 0.5) * 14, vy: rnd() * 10 + 2, life: 16 + rnd() * 12, r: 5 + rnd() * 7,
            c: e.kind === 'block' ? '#9fd6ff' : i % 3 ? PAL.yellow : PAL.bone, k: (rnd() * 6) | 0, side: e.side });
        }
        if (e.kind === 'hit') {
          R.squash[e.side] = 2;
          if (e.strength === 'H' || e.strength === 'E') R.shake = 10;
        }
      }
      if (e.t === 'fx' && e.kind === 'dust') {
        for (let i = 0; i < 4; i++) R.sparks.push({ x: e.x + (rnd() - 0.5) * 60 * FP, y: 0, vx: (rnd() - 0.5) * 4, vy: rnd() * 2, life: 14, r: 8 + rnd() * 6, c: '#8d7a66', k: (rnd() * 6) | 0 });
      }
      if (e.t === 'counter') R.pops.push({ text: 'Counter!', side: e.side, life: 50 });
      if (e.t === 'combo') R.combo[e.side] = { hits: e.hits, dmg: e.dmg, life: 70 };
      if (e.t === 'madden') {
        R.ripple = 40; R.madFlash[e.side] = 30;
        const by = s.f[1 - e.side];
        const kind = getSet(by.god).moves.madness?.fx?.hit;
        if (kind) R.overlay = { kind, t: 0, len: kind === 'eyes' ? 60 : 90, side: e.side, seed: (rnd() * 1000) | 0 };
      }
      if (e.t === 'fx' && e.kind === 'rewind') {
        // The Key: the victim's last second, as fading ghosts from where it was to where it went.
        const v = s.f[e.side];
        R.ghosts.push({ side: e.side, path: [...e.path, [e.from.x, e.from.y]], facing: v.facing, life: 45 });
      }
      if (e.t === 'fx' && e.kind === 'step') {
        const v = s.f[e.side];
        R.mirrors.push({ side: e.side, x: e.from, y: 0, facing: v.facing, frame: 3, life: 30, tint: 'hue-rotate(250deg) saturate(1.8) brightness(0.9)' });
        R.mirrors.push({ side: e.side, x: e.from - 70 * FP, y: 0, facing: v.facing, frame: 4, life: 22, tint: 'hue-rotate(320deg) saturate(1.6)' });
        R.mirrors.push({ side: e.side, x: e.from + 70 * FP, y: 0, facing: v.facing, frame: 4, life: 22, tint: 'hue-rotate(160deg) saturate(1.6)' });
        R.mirrors.push({ side: e.side, x: e.x - 60 * FP * v.facing, y: e.y, facing: v.facing, frame: 5, life: 18, tint: 'hue-rotate(250deg) saturate(1.8) brightness(0.9)' });
      }
      if (e.t === 'fx' && e.kind === 'parry') R.pops.push({ text: 'Parry!', side: e.side, life: 40 });
      if (e.t === 'fx' && e.kind === 'hit' && e.ent === 'gem') R.invert = 14;
      if (e.t === 'fx' && e.kind === 'absorb') R.pops.push({ text: 'Absorbed!', side: e.side, life: 40 });
      if (e.t === 'fx' && e.kind === 'snap') R.madFlash[e.side] = 14;
      if (e.t === 'fx' && e.kind === 'break') R.pops.push({ text: 'Break!', side: -1, life: 40 });
    }
  }

  function step(s) {
    R.frame++;
    if (R.shake > 0) R.shake--;
    if (R.ripple > 0) R.ripple--;
    for (const i of [0, 1]) {
      if (R.squash[i] > 0) R.squash[i]--;
      if (R.madFlash[i] > 0) R.madFlash[i]--;
      const f = s.f[i];
      if (f.hp < R.trail[i]) { if (R.trailHold[i] > 0) R.trailHold[i]--; else R.trail[i] = Math.max(f.hp, R.trail[i] - Math.max(2, (R.trail[i] - f.hp) / 14)); }
      else { R.trail[i] = f.hp; R.trailHold[i] = 30; }
      if (f.hp < R.trail[i] && R.trailHold[i] === 0 && f.combo > 0) R.trailHold[i] = 0;
      if (R.combo[i] && --R.combo[i].life <= 0) R.combo[i] = null;
    }
    // Particles move on twos-ish (every 5 sim frames, the 12 fps look).
    if (R.frame % 5 === 0) for (const p of R.sparks) { p.x += p.vx * FP * 5; p.y += p.vy * FP * 5; p.vy -= 1.6; p.k = (p.k + 1) % 6; }
    for (const p of R.sparks) p.life--;
    R.sparks = R.sparks.filter((p) => p.life > 0);
    if (R.overlay && ++R.overlay.t >= R.overlay.len) R.overlay = null;
    for (const g of R.ghosts) g.life--;
    for (const g of R.mirrors) g.life--;
    R.mirrors = R.mirrors.filter((g) => g.life > 0);
    if (R.invert > 0) R.invert--;
    R.ghosts = R.ghosts.filter((g) => g.life > 0);
    for (const p of R.pops) p.life--;
    R.pops = R.pops.filter((p) => p.life > 0);
  }

  // ── stage ──
  function drawStage() {
    if (stageOk) {
      const h = 840 * cam.z, w = (stage.width / stage.height) * 840 * cam.z;
      const top = FLOOR_Y - 0.86 * 840 * cam.z;
      ctx.drawImage(stage, sx(0) - w / 2, top, w, h);
    } else {
      const g = ctx.createLinearGradient(0, 0, 0, 720);
      g.addColorStop(0, '#2a2350'); g.addColorStop(0.75, '#1b1530'); g.addColorStop(1, '#120e20');
      ctx.fillStyle = g; ctx.fillRect(0, 0, 1280, 720);
      ctx.fillStyle = '#3a3150';
      ctx.fillRect(0, FLOOR_Y, 1280, 720 - FLOOR_Y);
      ctx.strokeStyle = '#564a72'; ctx.lineWidth = 2;
      for (let x = -STAGE_HALF; x <= STAGE_HALF; x += 140) { ctx.beginPath(); ctx.moveTo(sx(x * FP), FLOOR_Y); ctx.lineTo(sx(x * FP * 1.4), 720); ctx.stroke(); }
    }
    // Walls (subtle) for orientation.
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(0, 0, Math.max(0, sx(-900 * FP)), 720);
    ctx.fillRect(sx(900 * FP), 0, 1280, 720);
  }

  // ── fighters ──
  function rectOf(f, b) {
    const x0 = f.facing > 0 ? b[0] : -(b[0] + b[2]);
    return [sx(f.x) + x0 * cam.z, sy(f.y) + b[1] * cam.z, b[2] * cam.z, b[3] * cam.z];
  }
  function rr(x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  function drawFighter(s, f) {
    const c = COL[f.side];
    const bx = boxesFor(f);
    const p = bx.pose;
    const ko = f.act === 'ko' && !f.air;
    // Contact shadow, shrinking with height.
    const hgt = f.y / FP;
    const sw = Math.max(30, 70 - hgt / 5) * cam.z;
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(sx(f.x), FLOOR_Y + 4, sw * (({ shoggoth: 1.8, cthulhu: 1.5, yogsothoth: 1.4, elderthing: 1.3, dagon: 1.3, migo: 0.9, king: 1.7, shub: 2.4, nyarlathotep: 0.8 }[f.god] || 1)), 10 * cam.z, 0, 0, Math.PI * 2); ctx.fill();

    const S = spritesFor(f.god, R.looks?.[f.side]); // hook (screens pass): P2 colour / unmasked boss look
    if (S && S.ready) { drawSprite(s, f, S, bx, p, ko); return; }

    ctx.save();
    // Squash on hit (0.92 / 1.06 for 2 frames), tremble on Snap Out, melt on KO.
    const fx = sx(f.x), fy = sy(f.y);
    let scx = 1, scy = 1, ox = 0;
    if (R.squash[f.side]) { scx = 1.06; scy = 0.92; }
    if (p.variant === 'snap') ox = (f.at % 4 < 2 ? -3 : 3);
    if (ko) { const m = Math.min(1, Math.floor(f.at / 5) * 5 / 90); scy = Math.max(0.12, 1 - m * 0.88); scx = 1 + m * 0.9; }
    if (p.variant === 'air' || p.variant === 'thrown') { ctx.translate(fx, fy - 120 * cam.z); ctx.rotate(-0.5 * f.facing * Math.min(1, f.at / 10)); ctx.translate(-fx, -fy + 120 * cam.z); }
    ctx.translate(fx + ox, fy); ctx.scale(scx, scy); ctx.translate(-fx, -fy);

    const hurt = bx.hurt;
    const body = hurt.length >= 3 ? hurt.slice(0, 3) : hurt.slice(0, 1);
    ctx.lineJoin = 'round';
    if (body.length === 1) {
      const [x, y, w, h] = rectOf(f, body[0]);
      ctx.fillStyle = c.body; ctx.strokeStyle = c.dark; ctx.lineWidth = 4;
      rr(x, y, w, h, h / 2); ctx.fill(); ctx.stroke();
    } else {
      const [hx, hy, hw, hh] = rectOf(f, body[0]);
      const [bx0, by0, bw, bh] = rectOf(f, body[1]);
      const [lx, ly, lw, lh] = rectOf(f, body[2]);
      ctx.fillStyle = c.dark; ctx.strokeStyle = c.dark; ctx.lineWidth = 4;
      // legs: two stubs
      rr(lx + lw * 0.06, ly, lw * 0.4, lh, lw * 0.2); ctx.fill();
      rr(lx + lw * 0.54, ly, lw * 0.4, lh, lw * 0.2); ctx.fill();
      // torso capsule
      ctx.fillStyle = c.body;
      rr(bx0, by0, bw, bh + lh * 0.15, bw * 0.45); ctx.fill(); ctx.stroke();
      // belly highlight (thumbprint)
      ctx.fillStyle = c.light; ctx.globalAlpha = 0.35;
      ctx.beginPath(); ctx.ellipse(bx0 + bw * (f.facing > 0 ? 0.6 : 0.4), by0 + bh * 0.45, bw * 0.18, bh * 0.22, 0, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
      // head
      ctx.fillStyle = c.body;
      ctx.beginPath(); ctx.ellipse(hx + hw / 2, hy + hh / 2, hw * 0.62, hh * 0.58, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // eyes (red when attacking)
      const ex = hx + hw / 2 + f.facing * hw * 0.22;
      ctx.fillStyle = f.act === 'move' ? '#ff5a4a' : PAL.yellow;
      ctx.beginPath(); ctx.arc(ex, hy + hh * 0.45, 5 * cam.z, 0, Math.PI * 2); ctx.arc(ex + f.facing * 11 * cam.z, hy + hh * 0.45, 4 * cam.z, 0, Math.PI * 2); ctx.fill();
    }
    // Striker limb: core → tip.
    const set = getSet(f.god);
    const fr = set.boxes.clips[p.clip]?.frames[p.frame];
    if (fr && fr.tip && f.act === 'move') {
      const tx = sx(f.x) + fr.tip[0] * f.facing * cam.z, ty = sy(f.y) + fr.tip[1] * cam.z;
      const cx = sx(f.x) + fr.core[0] * f.facing * cam.z, cy = sy(f.y) + fr.core[1] * cam.z;
      ctx.strokeStyle = c.dark; ctx.lineWidth = 22 * cam.z; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(tx, ty); ctx.stroke();
      ctx.strokeStyle = c.body; ctx.lineWidth = 15 * cam.z;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(tx, ty); ctx.stroke();
      ctx.fillStyle = bx.hit.length ? c.light : c.body;
      ctx.beginPath(); ctx.arc(tx, ty, 13 * cam.z, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = c.dark; ctx.lineWidth = 3; ctx.stroke();
    }
    // Block flash.
    if (f.act === 'blockstun' || f.act === 'guard') {
      const [x, y, w, h] = rectOf(f, body[Math.min(1, body.length - 1)]);
      ctx.strokeStyle = f.act === 'blockstun' ? 'rgba(160,215,255,0.95)' : 'rgba(160,215,255,0.45)'; ctx.lineWidth = 6;
      ctx.beginPath();
      const ax = f.facing > 0 ? x + w + 6 : x - 6;
      ctx.arc(ax - f.facing * 30, y + h / 2, h * 0.75, f.facing > 0 ? -0.9 : Math.PI - 0.9, f.facing > 0 ? 0.9 : Math.PI + 0.9);
      ctx.stroke();
    }
    ctx.restore();
    // KO: dizzy spiral over the puddle.
    if (ko) {
      ctx.strokeStyle = c.light; ctx.lineWidth = 3; ctx.beginPath();
      const cx = sx(f.x), cy = FLOOR_Y - 40, t = Math.floor(R.frame / 5) * 0.6;
      for (let a = 0; a < 12; a += 0.3) { const r = a * 2.2; ctx.lineTo(cx + Math.cos(a + t) * r, cy + Math.sin(a + t) * r * 0.5); }
      ctx.stroke();
    }
    // Snap Out shock flash.
    if (R.madFlash[f.side] && p.variant === 'snap') {
      ctx.fillStyle = `rgba(255,255,230,${R.madFlash[f.side] / 16})`;
      ctx.beginPath(); ctx.arc(sx(f.x), sy(f.y) - 270 * cam.z, 60, 0, Math.PI * 2); ctx.fill();
    }
  }

  // ── clay sprites ──
  function drawSprite(s, f, S, bx, p, ko) {
    const z = cam.z;
    let fx = sx(f.x), fy = sy(f.y), facing = f.facing;
    let scx = 1, scy = 1;
    if (R.squash[f.side]) { scx = 1.06; scy = 0.92; }
    if (p.variant === 'snap') fx += (f.at % 4 < 2 ? -3 : 3);
    if (p.variant === 'crouch') { scy *= 0.88; scx *= 1.05; }
    if (ko) { const m = Math.min(1, Math.floor(f.at / 5) * 5 / 90); scy = Math.max(0.1, 1 - m * 0.9); scx = 1 + m * 0.5; }
    // Thrown: held at the thrower's grabbing striker (knockdown frame 1, on a code arc).
    const A = s.f[1 - f.side];
    if (f.act === 'thrown' && A.act === 'throwing') {
      const SA = spritesFor(A.god);
      const m = getSet(A.god).moves[A.grab.move];
      const ap = pose(A);
      const pt = SA && SA.ready && holdPoint(SA, m.grab.hold || 'M', ap);
      const vc = getSet(f.god).boxes.clips.knockdown?.frames[1]?.core || [0, -150];
      if (pt) {
        facing = -A.facing;
        fx = sx(A.x) + pt[0] * A.facing * z - vc[0] * facing * z;
        fy = sy(A.y) + pt[1] * z - vc[1] * z;
      }
      // Engulfed (Shoggoth throw 4–7): the victim is drawn under, squeezed and dimmed.
      if (m.grab.engulf && m.grab.engulf.includes(ap.frame)) {
        ctx.save(); ctx.globalAlpha = 0.4;
        drawFrame(ctx, S, p.clip, p.frame, sx(A.x) + 40 * A.facing * z, sy(A.y), facing, z, 0.7, 0.55);
        ctx.restore();
        return;
      }
    }
    // Black Pharaoh's Step (a quiet teleport): fades out over clip frames 3–4, back in over 5.
    const mv = f.act === 'move' ? getSet(f.god).moves[f.mv.id] : null;
    let fade = 1;
    if (mv && mv.teleport && mv.teleport.quiet) {
      const t = f.mv.t, a0 = mv.startup, a1 = mv.teleport.at, a2 = mv.startup + mv.active;
      fade = t < a0 ? 1 : t < a1 ? 1 - Math.floor(((t - a0) / (a1 - a0)) * 2 + 1) / 2 : t < a2 - 4 ? 0 : Math.min(1, (t - (a2 - 4)) / 4 + 0.25);
    }
    if (fade <= 0) return;
    if (fade < 1) { ctx.save(); ctx.globalAlpha = fade; }
    drawFrame(ctx, S, p.clip, p.frame, fx, fy, facing, z, scx, scy);
    if (fade < 1) ctx.restore();
    // Nyarlathotep unmasked (Yog-Sothoth's story boss): the three burning eyes on every frame.
    if (R.looks?.[f.side] === 'unmasked') {
      const k = LOOKS.unmasked.scale || 1, head = pointOf(S, p.clip, p.frame, 'Head') || [0, -295];
      const hx = fx + (head[0] + 10) * k * facing * z * scx, hy = fy + (head[1] + 34) * k * z * scy;
      const flick = (Math.floor(R.frame / 5) & 1) ? 1 : 0.85;
      for (const [dx, dy, r] of [[-7, 0, 4.5], [7, 0, 4.5], [0, -9, 4]]) {
        const ex = hx + dx * facing * z * k, ey = hy + dy * z * k;
        const g = ctx.createRadialGradient(ex, ey, 0, ex, ey, r * 4 * z);
        g.addColorStop(0, `rgba(255,70,40,${0.8 * flick})`); g.addColorStop(1, 'rgba(255,20,0,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(ex, ey, r * 4 * z, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffd9b0'; ctx.beginPath(); ctx.arc(ex, ey, r * 0.55 * z * k, 0, Math.PI * 2); ctx.fill();
      }
    }
    if (f.armor > 0) eyes(f, S, p, fx, fy, z);
    if (f.slow > 0) {
      // Slowed by a field: drifting specks round the body.
      const t5 = Math.floor(R.frame / 5);
      ctx.fillStyle = 'rgba(235,215,160,0.75)';
      for (let k = 0; k < 9; k++) { ctx.beginPath(); ctx.arc(fx + (((k * 47 + t5 * 9) % 160) - 80) * z, fy - (((k * 71 + t5 * 13) % 260) + 20) * z, 3, 0, Math.PI * 2); ctx.fill(); }
    }
    if (f.act === 'blockstun' || f.act === 'guard') {
      const hb = bx.hurt[Math.min(1, bx.hurt.length - 1)];
      if (hb) {
        const [x, y, w, h] = rectOf(f, hb);
        ctx.strokeStyle = f.act === 'blockstun' ? 'rgba(160,215,255,0.95)' : 'rgba(160,215,255,0.45)'; ctx.lineWidth = 6;
        ctx.beginPath();
        const ax = f.facing > 0 ? x + w + 6 : x - 6;
        ctx.arc(ax - f.facing * 30, y + h / 2, Math.min(h, 160) * 0.75, f.facing > 0 ? -0.9 : Math.PI - 0.9, f.facing > 0 ? 0.9 : Math.PI + 0.9);
        ctx.stroke();
      }
    }
    if (ko) {
      ctx.strokeStyle = COL[f.side].light; ctx.lineWidth = 3; ctx.beginPath();
      const cx = sx(f.x), cy = FLOOR_Y - 40, t = Math.floor(R.frame / 5) * 0.6;
      for (let a = 0; a < 12; a += 0.3) { const r = a * 2.2; ctx.lineTo(cx + Math.cos(a + t) * r, cy + Math.sin(a + t) * r * 0.5); }
      ctx.stroke();
    }
    if (R.madFlash[f.side] && p.variant === 'snap') {
      const head = bx.pose && getSet(f.god).boxes.clips.hit?.frames[0]?.pts?.Head || [0, -260];
      ctx.fillStyle = `rgba(255,255,230,${R.madFlash[f.side] / 16})`;
      ctx.beginPath(); ctx.arc(sx(f.x) + head[0] * f.facing * z, sy(f.y) + head[1] * z, 60, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Where a throw victim hangs: a striker letter ('M' → Strike_M), a named attach point
  // ('RightHand'), or per clip frame { <frame>: name | [name, name] (their midpoint) }.
  function holdPoint(S, hold, ap) {
    let h = hold;
    if (typeof h === 'object' && !Array.isArray(h)) {
      const keys = Object.keys(h).map(Number).filter((k) => k <= ap.frame);
      h = keys.length ? h[Math.max(...keys)] : h[Math.min(...Object.keys(h).map(Number))];
    }
    const one = (n) => pointOf(S, ap.clip, ap.frame, n.length === 1 ? `Strike_${n}` : n);
    if (Array.isArray(h)) { const a = one(h[0]), b = one(h[1]); return a && b ? [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] : a || b; }
    return one(h);
  }

  // A lumpy clay blob (6 shapes made from k), for code FX.
  function blob(x, y, r, k) {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2, rr2 = r * (0.85 + ((k * 7 + i * 3) % 5) * 0.06);
      ctx.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2);
    }
    ctx.closePath();
  }
  // One code-drawn clay eye (TODO-prop: the claygen `clay eye` replaces it).
  function eye(x, y, r, open, k) {
    ctx.fillStyle = '#cfe8b0'; blob(x, y, r, k); ctx.fill();
    ctx.strokeStyle = '#1e3a30'; ctx.lineWidth = 2; ctx.stroke();
    if (open > 0.2) { ctx.fillStyle = '#152018'; ctx.beginPath(); ctx.ellipse(x, y, r * 0.42, r * 0.5 * open, 0, 0, Math.PI * 2); ctx.fill(); }
    else { ctx.strokeStyle = '#1e3a30'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - r, y); ctx.lineTo(x + r, y); ctx.stroke(); }
  }
  // Eye Bloom: 7 clay eyes round the dome while the armour holds (TODO-prop).
  function eyes(f, S, p, fx, fy, z) {
    const head = pointOf(S, p.clip, p.frame, 'Head') || [0, -200];
    const core = pointOf(S, p.clip, p.frame, 'Core') || [0, -80];
    const cx = fx + core[0] * f.facing * z, cy = fy + (core[1] + head[1]) * 0.5 * z;
    const R0 = Math.abs(head[1] - core[1]) * 1.15 * z;
    const blink = Math.floor(R.frame / 5);
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI * (0.1 + (i / 6) * 0.8);
      const open = (blink + i * 3) % 17 === 0 ? 0 : Math.min(1, f.armor > 230 ? (240 - f.armor) / 10 : 1);
      eye(cx + Math.cos(a) * R0 * 1.1, cy + Math.sin(a) * R0 * 0.8, 13 * z, open, i);
    }
  }

  // A claygen prop frame with its anchor at (x, y) on screen, `px` tall on screen (game px × zoom).
  function drawPropFrame(name, i, x, y, facing, px, alpha = 1) {
    const P = PROPS[name];
    if (!P?.ready) return false;
    const clip = Object.keys(P.clips)[0];
    const k = px / P.meta.heightPx;
    const n = P.clips[clip].n, f = ((i % n) + n) % n;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y); ctx.scale(facing * k, k);
    drawPropAt(ctx, P, clip, f);
    ctx.restore();
    return true;
  }
  // An orb (60 px prop) centred on (x, y): its Core point sits 45/89 of its height above the anchor.
  function orbAt(x, y, alpha = 1) {
    const px = 60 * cam.z;
    if (!drawPropFrame('orb', 0, x, y + px * (45 / 89), 1, px, alpha)) {
      ctx.fillStyle = `rgba(200,240,230,${alpha})`; ctx.beginPath(); ctx.arc(x, y, 26 * cam.z, 0, Math.PI * 2); ctx.fill();
    }
  }
  // A portal (fx-portal) lying on the floor at world x, opening with `open` 0..1.
  function portalAt(wx, open) {
    if (open <= 0) return;
    const w = 230 * cam.z * open, h = 70 * cam.z * open;
    const x = sx(wx), y = FLOOR_Y;
    if (ok(FXI.portal)) ctx.drawImage(FXI.portal, x - w / 2, y - h / 2, w, h);
    else { ctx.strokeStyle = '#d8b0ff'; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(x, y, w / 2, h / 2, 0, 0, Math.PI * 2); ctx.stroke(); }
  }

  // Per-god move props drawn under the fighters (portals) and over them (orbs, wind).
  function drawMoveProps(s, front) {
    for (const f of s.f) {
      if (f.act !== 'move') continue;
      const m = getSet(f.god).moves[f.mv.id];
      const t = f.mv.t, z = cam.z;
      // The Gate: the first portal opens under the anchor (frame 3), the exit at the second spot.
      if (m.teleport && !m.teleport.quiet && !front && f.mv.gate) {
        const tp = m.teleport, end = m.startup + m.active + 8;
        const opening = (k) => Math.min(1, Math.floor((t - k) / 5 + 1) / 2);
        const closing = Math.max(0, Math.min(1, (end + 10 - t) / 10));
        if (t < end) portalAt(f.mv.gate.from, Math.min(opening(tp.open), t >= tp.at ? closing : 1));
        if (t >= tp.at - 8) portalAt(f.mv.gate.to, Math.min(opening(tp.at - 8), closing));
      }
      // Innsmouth Surge: the clay wave rises under Dagon from special1 frame 2, rides with
      // him to frame 7 and sinks on 8 (drawn behind him, its curl over his back).
      if (m.prop && m.prop.kind === 'wave' && !front && t >= m.prop.from) {
        const end = m.startup + m.active;
        const step5 = Math.floor((t - m.prop.from) / 5);
        const rise = Math.min(1, (step5 + 1) / 2);
        const sink = t >= end ? Math.max(0, 1 - Math.floor((t - end) / 5 + 1) / 3) : 1;
        const k = rise * sink;
        if (k > 0) {
          ctx.save();
          ctx.translate(sx(f.x) - 20 * f.facing * z, FLOOR_Y + 6);
          ctx.scale(1, k);
          drawPropFrame('wave', step5, 0, 0, f.facing, 290 * z, 0.95);
          ctx.restore();
        }
      }
      // Thousand Masks: the mask held at LeftHand before the face from special2 frame 1;
      // on the counter it rides Strike_M (frames 5–6); gone on 7.
      if (front && f.god === 'nyarlathotep' && (f.mv.id === '236M' || f.mv.id === 'masks')) {
        const S = spritesFor(f.god), p = pose(f);
        if (S && S.ready && p.frame >= 1 && p.frame <= 6) {
          const h = pointOf(S, p.clip, p.frame, p.frame >= 5 ? 'Strike_M' : 'LeftHand');
          if (h) drawPropFrame('mask', 7, sx(f.x) + (h[0] + (p.frame >= 5 ? -10 : 6)) * f.facing * z, sy(f.y) + (h[1] + 62) * z, f.facing, 120 * z);
        }
      }
      // Shining Trapezohedron: the gem hovers over the raised palm (RightHand) on frames 2–3.
      if (front && f.god === 'nyarlathotep' && f.mv.id === '236L') {
        const S = spritesFor(f.god), p = pose(f);
        const h = S && S.ready && (p.frame === 2 || p.frame === 3) && pointOf(S, p.clip, p.frame, 'RightHand');
        if (h) { gemGlow(sx(f.x) + h[0] * f.facing * z, sy(f.y) + (h[1] - 30) * z, 1); drawPropFrame('trapezohedron', 0, sx(f.x) + h[0] * f.facing * z, sy(f.y) + (h[1] - 30 + 76 * 0.7) * z, f.facing, 56 * z); }
      }
      // Brain Cylinder: the brass cylinder in the left pincer until it is flung (frame 4).
      if (m.prop && m.prop.kind === 'cylinder' && front && t < m.prop.until) {
        const S = spritesFor(f.god), p = pose(f);
        const h = S && S.ready && pointOf(S, p.clip, p.frame, 'LeftHand');
        if (h) drawPropFrame('cylinder', 0, sx(f.x) + h[0] * f.facing * z, sy(f.y) + (h[1] + 51) * z, f.facing, 120 * z);
      }
      // The Mi-Go's wing buffet (5E / 2E): a pale smear arc along Strike_E from its
      // frame 2 to the current frame (drawn on its active frames and the one before).
      if (m.smear && front) {
        const S = spritesFor(f.god), p = pose(f);
        if (S && S.ready && p.frame >= m.smear.from + 1 && p.frame <= m.smear.to) {
          const pts = [];
          for (let k = m.smear.from; k <= p.frame; k++) { const q = pointOf(S, p.clip, k, m.smear.pt); if (q) pts.push([sx(f.x) + q[0] * f.facing * z, sy(f.y) + q[1] * z]); }
          ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
          for (const [w, a] of [[26, 0.18], [14, 0.35], [6, 0.7]]) {
            ctx.strokeStyle = `rgba(255,214,220,${a})`; ctx.lineWidth = w * z;
            ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
          }
          ctx.restore();
        }
      }
      // All-in-One: the orbs circle Core from special1 frame 2 until each is fired.
      if (m.orbit && front) {
        const S = spritesFor(f.god), p = pose(f);
        const fired = (m.spawn || []).filter((k) => k.at <= t).length;
        const left = m.orbit.count - fired;
        if (p.frame >= m.orbit.from && left > 0 && f.mv.t < m.startup + m.active + 8) {
          const core = (S && S.ready && pointOf(S, p.clip, p.frame, 'Core')) || [0, -186];
          const cx = sx(f.x) + core[0] * f.facing * z, cy = sy(f.y) + core[1] * z;
          const a0 = Math.floor(t / 5) * 0.8;
          for (let k = fired; k < m.orbit.count; k++) {
            const a = a0 + (k * Math.PI * 2) / m.orbit.count;
            orbAt(cx + Math.cos(a) * 120 * z, cy + Math.sin(a) * 46 * z);
          }
        }
      }
      // Fan Gust: wind streaks through the wind box on the active frames (on twos).
      if (m.wind && front && t >= m.startup && t < m.startup + m.active) {
        const [bx, by, bw, bh] = m.wind.box;
        const step5 = Math.floor(t / 5);
        ctx.save(); ctx.strokeStyle = 'rgba(220,240,255,0.75)'; ctx.lineCap = 'round';
        for (let k = 0; k < 9; k++) {
          const yy = sy(f.y) + (by + ((k * 37 + step5 * 11) % bh)) * z;
          const x0 = bx + ((k * 53 + step5 * 60) % (bw * 0.6));
          const len = (60 + (k % 3) * 30) * z;
          const xs = sx(f.x) + x0 * f.facing * z;
          ctx.lineWidth = 3 + (k % 2) * 2;
          ctx.beginPath(); ctx.moveTo(xs, yy); ctx.lineTo(xs + len * f.facing, yy - 6 * z); ctx.stroke();
        }
        ctx.restore();
      }
    }
  }

  // The gem's red-gold glow (Shining Trapezohedron), pulsing on twos.
  function gemGlow(x, y, k) {
    const r = (Math.floor(R.frame / 5) & 1 ? 46 : 40) * cam.z * k;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, 'rgba(255,120,90,0.7)'); g.addColorStop(1, 'rgba(160,20,40,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }

  // Nyarlathotep's mirror images: tinted copies of his sprite left where he stepped
  // from and flanking where he arrives (Black Pharaoh's Step), fading out.
  function drawMirrors(s) {
    for (const g of R.mirrors) {
      const v = s.f[g.side], VS = spritesFor(v.god, R.looks?.[g.side]);
      if (!VS || !VS.ready) continue;
      ctx.save();
      ctx.globalAlpha = 0.45 * (g.life / 30);
      ctx.filter = g.tint;
      drawFrame(ctx, VS, 'special1', g.frame, sx(g.x), sy(g.y), g.facing, cam.z);
      ctx.restore();
    }
  }

  // The Key's ghost trail: the victim's hit frame at its last second's positions, fading.
  function drawGhosts(s) {
    for (const g of R.ghosts) {
      const v = s.f[g.side];
      const VS = spritesFor(v.god);
      if (!VS || !VS.ready) continue;
      g.path.forEach(([wx, wy], k) => {
        ctx.save();
        ctx.globalAlpha = (g.life / 45) * (0.15 + (0.35 * k) / g.path.length);
        ctx.filter = 'hue-rotate(200deg) saturate(1.6)';
        drawFrame(ctx, VS, 'hit', 1, sx(wx), sy(wy), g.facing, cam.z);
        ctx.restore();
      });
    }
  }

  // R'lyeh Rising's monolith (the claygen prop, its 8-frame erupt clip on twos):
  // erupts ≈110 px in front on special2 frame 4, holds through active, sinks
  // back into the floor in recovery. (Code-drawn stone until the atlas is in.)
  function drawProps(s) {
    for (const f of s.f) {
      if (f.act !== 'move') continue;
      const m = getSet(f.god).moves[f.mv.id];
      if (!m.prop || m.prop.kind !== 'monolith' || f.mv.t < m.prop.from) continue;
      const t = f.mv.t - m.prop.from;
      const step5 = Math.floor(t / 5) * 5; // on twos
      const sink = Math.max(0, (f.mv.t - m.startup - m.active) / m.recovery);
      const x = sx(f.x) + m.prop.x * f.facing * cam.z, y = FLOOR_Y;
      ctx.save();
      ctx.beginPath(); ctx.rect(x - 260 * cam.z, 0, 520 * cam.z, y); ctx.clip();
      const sunk = 420 * Math.floor(sink * 6) / 6 * cam.z;
      if (!drawPropFrame('monolith', Math.min(7, Math.floor(t / 5)), x, y + sunk, f.facing, 400 * cam.z)) {
        const rise = Math.min(1, (step5 + 5) / 10);
        const hgt = 400 * rise * (1 - sink) * cam.z, w = 90 * cam.z;
        if (hgt > 2) {
          ctx.fillStyle = '#3f6b55'; ctx.strokeStyle = '#1f382c'; ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(x - w / 2, y); ctx.lineTo(x - w / 2 + 6, y - hgt + 30); ctx.lineTo(x - 8, y - hgt); ctx.lineTo(x + w / 2 - 4, y - hgt + 22); ctx.lineTo(x + w / 2, y);
          ctx.closePath(); ctx.fill(); ctx.stroke();
        }
      }
      ctx.restore();
      // dust at the base
      ctx.fillStyle = 'rgba(141,122,102,0.7)';
      for (let k = 0; k < 3; k++) { blob(x - 50 + k * 50, y - 6, 14, k + step5); ctx.fill(); }
    }
  }

  // Madness overlays: Cthulhu's caustics (code) and the Shoggoth's blinking clay eyes at the screen edges.
  function drawOverlay() {
    const o = R.overlay;
    if (!o) return;
    const t = Math.floor(o.t / 5) * 5, a = Math.min(1, (o.len - o.t) / 20);
    ctx.save();
    if (o.kind === 'caustics') {
      ctx.globalAlpha = 0.28 * a; ctx.strokeStyle = '#8fe8c0'; ctx.lineWidth = 3;
      for (let k = 0; k < 14; k++) {
        ctx.beginPath();
        for (let x = 0; x <= 1280; x += 40) ctx.lineTo(x, 60 + k * 48 + Math.sin(x / 90 + k + t / 9) * 16);
        ctx.stroke();
      }
    } else if (o.kind === 'frost') {
      // The Nameless City: frost creeps in from the screen edges (fx-frost), on twos.
      const grow = Math.min(1, (t + 5) / 30);
      if (ok(FXI.frost)) {
        ctx.globalAlpha = 0.9 * a;
        const ex = 1280 * (0.35 * (1 - grow)), ey = 720 * (0.35 * (1 - grow));
        ctx.drawImage(FXI.frost, -ex, -ey, 1280 + 2 * ex, 720 + 2 * ey);
      }
    } else if (o.kind === 'fisheye') {
      // The Innsmouth Look: a sea-green lens vignette with code bubbles rising on twos
      // (the warp pass bends the picture into the fish-eye).
      const g = ctx.createRadialGradient(640, 360, 220, 640, 360, 760);
      g.addColorStop(0, 'rgba(20,80,70,0)'); g.addColorStop(1, 'rgba(10,60,55,0.75)');
      ctx.globalAlpha = a; ctx.fillStyle = g; ctx.fillRect(0, 0, 1280, 720);
      ctx.strokeStyle = 'rgba(200,250,240,0.7)'; ctx.lineWidth = 2;
      for (let k = 0; k < 16; k++) {
        const bx = (k * 173 + o.seed * 7) % 1280, by = 720 - ((t * 3 + k * 97) % 760);
        ctx.beginPath(); ctx.arc(bx + Math.sin((t + k * 20) / 15) * 8, by, 5 + (k % 4) * 3, 0, Math.PI * 2); ctx.stroke();
      }
    } else if (o.kind === 'static') {
      // Whispers in Darkness: TV static and scan bands buzz over the screen (on twos).
      ctx.globalAlpha = 0.22 * a;
      for (let k = 0; k < 260; k++) {
        const x = (k * 197 + t * 131 + o.seed) % 1280, y = (k * 89 + t * 53) % 720;
        ctx.fillStyle = k & 1 ? '#fff' : '#222'; ctx.fillRect(x, y, 3 + (k % 4) * 3, 2);
      }
      ctx.globalAlpha = 0.12 * a; ctx.fillStyle = '#f0d0e0';
      for (let k = 0; k < 4; k++) ctx.fillRect(0, (t * 17 + k * 190) % 720, 1280, 10);
    } else if (o.kind === 'greenvignette') {
      // Iä! Iä!: a forest-green vignette closing in, the edges thick with dark leaves (code), pulsing on twos.
      const pul = (Math.floor(o.t / 5) & 1) ? 1 : 0.85;
      const g = ctx.createRadialGradient(640, 360, 220, 640, 360, 760);
      g.addColorStop(0, 'rgba(20,60,24,0)'); g.addColorStop(0.6, `rgba(24,62,26,${0.45 * a * pul})`); g.addColorStop(1, `rgba(8,26,10,${0.9 * a})`);
      ctx.fillStyle = g; ctx.fillRect(0, 0, 1280, 720);
      ctx.fillStyle = `rgba(12,34,14,${0.7 * a})`;
      for (let k = 0; k < 26; k++) {
        const side = k % 4, u = ((k * 97 + o.seed) % 1280) / 1280;
        const x = side === 0 ? u * 1280 : side === 1 ? 1280 : side === 2 ? u * 1280 : 0;
        const y = side === 0 ? 0 : side === 1 ? u * 720 : side === 2 ? 720 : u * 720;
        blob(x, y, (60 + (k % 5) * 18) * pul, k); ctx.fill();
      }
    } else if (o.kind === 'yellow') {
      // Have You Seen the Yellow Sign?: a yellow grade and twin suns low in the sky.
      ctx.globalAlpha = 0.3 * a; ctx.globalCompositeOperation = 'multiply';
      ctx.fillStyle = '#f2d060'; ctx.fillRect(0, 0, 1280, 720);
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 0.85 * a;
      for (const [cx, cy, r] of [[360, 150, 46], [470, 120, 30]]) {
        const g = ctx.createRadialGradient(cx, cy, r * 0.3, cx, cy, r * 2.4);
        g.addColorStop(0, 'rgba(255,240,170,0.95)'); g.addColorStop(0.4, 'rgba(250,200,80,0.45)'); g.addColorStop(1, 'rgba(250,180,60,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r * 2.4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#1a1208'; ctx.beginPath(); ctx.arc(cx, cy, r * 0.55, 0, Math.PI * 2); ctx.fill(); // black suns of Carcosa
      }
    } else if (o.kind === 'hueroll') {
      // Beyond the Gate: an iridescent hue roll washes over the screen (the warp pass rolls the hue too).
      const ph = t / 30;
      const g = ctx.createLinearGradient(0, 0, 1280, 720);
      for (let k = 0; k <= 4; k++) g.addColorStop(k / 4, `hsla(${Math.floor((ph * 120 + k * 72) % 360)},80%,70%,1)`);
      ctx.globalAlpha = 0.16 * a; ctx.globalCompositeOperation = 'overlay';
      ctx.fillStyle = g; ctx.fillRect(0, 0, 1280, 720);
    } else if (o.kind === 'eyes') {
      ctx.globalAlpha = a;
      const spots = [[40, 120], [60, 360], [36, 600], [1240, 140], [1220, 400], [1244, 610], [300, 30], [980, 36], [640, 700], [200, 690], [1080, 690]];
      spots.forEach(([x, y], i) => eye(x, y, 22, ((Math.floor(o.t / 5) + i) % 5 === 0) ? 0 : 1, i + o.seed));
    }
    ctx.restore();
  }

  function drawEnts(s) {
    for (const e of s.ents) {
      if (e.kind === 'orb') { orbAt(sx(e.x), sy(e.y)); continue; }
      if (e.kind === 'starburst') {
        // Star-Head Flare: the five-pointed burst, 100 px, turning on twos.
        const x = sx(e.x), y = sy(e.y), w = 100 * cam.z;
        ctx.save(); ctx.translate(x, y); ctx.rotate(Math.floor(e.t / 5) * 0.35 * e.facing);
        if (ok(FXI.starburst)) ctx.drawImage(FXI.starburst, -w / 2, -w / 2, w, w);
        else { ctx.fillStyle = '#d9c2ff'; ctx.beginPath(); ctx.arc(0, 0, w / 3, 0, Math.PI * 2); ctx.fill(); }
        ctx.restore();
        continue;
      }
      if (e.kind === 'fish') {
        // Shoal Slap: a clay fish (60 px prop, centred on its Core), wobbling on twos.
        const x = sx(e.x), y = sy(e.y), wob = (Math.floor(e.t / 5) & 1) ? 0.08 : -0.08;
        ctx.save(); ctx.translate(x, y); ctx.rotate(wob * e.facing);
        if (!drawPropFrame('fish', 0, 0, 32 * cam.z, e.facing, 60 * cam.z)) { ctx.fillStyle = '#8fb8c8'; ctx.beginPath(); ctx.ellipse(0, 0, 34 * cam.z, 16 * cam.z, 0, 0, Math.PI * 2); ctx.fill(); }
        ctx.restore();
        continue;
      }
      if (e.kind === 'deepone') {
        // Esoteric Order: a puddle on the floor, a Deep One head popping out of it (pop clip on
        // twos), bobbing, then sinking back for its last 15 frames.
        const x = sx(e.x), y = sy(0), life = getSet(e.god).ents.deepone.life;
        drawPropFrame('puddle', 0, x, y + 6 * cam.z, e.facing, 22 * cam.z, 0.9);
        const left = life - e.t;
        const fr = left < 15 ? Math.max(0, 7 - Math.floor((15 - left) / 3)) : Math.min(7, Math.floor(e.t / 5) + 1);
        if (!drawPropFrame('deep-one-head', fr, x, y, e.facing, 100 * cam.z)) { ctx.fillStyle = '#5a7f86'; blob(x, y - 50 * cam.z, 40 * cam.z, e.id); ctx.fill(); }
        continue;
      }
      if (e.kind === 'gem') {
        // The Shining Trapezohedron in flight: the gem (80 px prop, centred on its Core), turning on twos, glowing.
        const x = sx(e.x), y = sy(e.y), t5 = Math.floor(e.t / 5);
        gemGlow(x, y, 1.3);
        ctx.save(); ctx.translate(x, y); ctx.rotate(t5 * 0.5 * e.facing);
        if (!drawPropFrame('trapezohedron', 0, 0, 76 * cam.z, e.facing, 80 * cam.z)) { ctx.fillStyle = '#2a0a12'; ctx.beginPath(); ctx.moveTo(0, -30); ctx.lineTo(24, 0); ctx.lineTo(0, 30); ctx.lineTo(-24, 0); ctx.fill(); }
        ctx.restore();
        continue;
      }
      if (e.kind === 'cylinder') {
        // Brain Cylinder: the brass cylinder (120 px prop, centred on its Core), tumbling on twos, lights blinking.
        const x = sx(e.x), y = sy(e.y);
        ctx.save(); ctx.translate(x, y); ctx.rotate(Math.floor(e.t / 5) * 0.6 * e.facing);
        if (!drawPropFrame('cylinder', Math.floor(e.t / 5), 0, 51 * cam.z, e.facing, 120 * cam.z)) { ctx.fillStyle = '#b8903a'; ctx.fillRect(-22, -40, 44, 80); }
        ctx.restore();
        continue;
      }
      if (e.kind === 'darkyoung') {
        // Dark Young: the hooved tree-minion (300 px prop) stomping forward on its loop, on twos;
        // it sinks into the ground over its last 12 frames.
        const x = sx(e.x), y = sy(0), life = getSet(e.god).ents.darkyoung.life, left = life - e.t;
        const a = Math.min(1, (e.t + 3) / 6) * Math.min(1, left / 12);
        if (!drawPropFrame('dark-young', Math.floor(e.t / 5), x, y, e.facing, 300 * cam.z, a)) { ctx.fillStyle = '#3b2a26'; blob(x, y - 140 * cam.z, 90 * cam.z, e.id); ctx.fill(); }
        continue;
      }
      if (e.kind === 'goatkid') {
        // Thousand Young: a goat kid (90 px prop) bouncing along the floor on its loop.
        const x = sx(e.x), y = sy(e.y);
        if (!drawPropFrame('goat-kid', Math.floor(e.t / 5), x, y, e.facing, 90 * cam.z)) { ctx.fillStyle = '#4a3a34'; blob(x, y - 40 * cam.z, 36 * cam.z, e.id); ctx.fill(); }
        continue;
      }
      if (e.kind === 'roots') {
        // Root of the Wood: roots grow out of the floor (one-shot grow clip on twos, held), sinking at the end.
        const x = sx(e.x), y = sy(0), life = getSet(e.god).ents.roots.life, left = life - e.t;
        if (!drawPropFrame('roots', Math.min(7, Math.floor(e.t / 5)), x, y, e.facing, 250 * cam.z, Math.min(1, left / 8))) { ctx.fillStyle = '#4b3a2a'; ctx.fillRect(x - 60, y - 160, 120, 160); }
        continue;
      }
      if (e.kind === 'spores') {
        // Spore Cloud: a lingering cloud of pink-grey spore puffs (code), swelling in, fading out.
        const x = sx(e.x), y = sy(e.y), t = Math.floor(e.t / 5), life = getSet(e.god).ents.spores.life;
        const a = Math.min(1, (e.t + 5) / 15) * Math.min(1, (life - e.t) / 30);
        ctx.save();
        for (let k = 0; k < 11; k++) {
          const ang = k * 2.4 + t * 0.12, r = (30 + (k * 37) % 50) * cam.z;
          ctx.fillStyle = `rgba(${k & 1 ? '214,170,190' : '170,160,150'},${0.38 * a})`;
          blob(x + Math.cos(ang) * r, y + Math.sin(ang) * r * 0.7, (34 + (k % 3) * 10) * cam.z, k + t);
          ctx.fill();
        }
        ctx.fillStyle = `rgba(255,230,240,${0.7 * a})`;
        for (let k = 0; k < 14; k++) { ctx.beginPath(); ctx.arc(x + (((k * 53 + t * 7) % 150) - 75) * cam.z, y + (((k * 31 + t * 5) % 130) - 65) * cam.z, 3, 0, Math.PI * 2); ctx.fill(); }
        ctx.restore();
        continue;
      }
      if (e.kind === 'sign') {
        // The Yellow Sign: a glowing sigil on the floor (code), dim until armed, then pulsing on twos.
        const data = getSet(e.god).ents.sign;
        const x = sx(e.x), y = FLOOR_Y + 2, t = Math.floor(e.t / 5);
        const armed = e.t >= data.arm, fade = Math.min(1, (data.life - e.t) / 30);
        const a = (armed ? 0.65 + 0.35 * ((t & 1) ? 1 : 0.6) : 0.35) * fade;
        ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.32);
        const g = ctx.createRadialGradient(0, 0, 10, 0, 0, 90 * cam.z);
        g.addColorStop(0, `rgba(255,225,90,${0.55 * a})`); g.addColorStop(1, 'rgba(255,200,40,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 90 * cam.z, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = `rgba(250,215,70,${a})`; ctx.lineWidth = 7; ctx.lineCap = 'round';
        const r0 = 52 * cam.z;
        // the sign: a hooked triskelion of three curls round a centre
        for (let k = 0; k < 3; k++) {
          const a0 = (k * Math.PI * 2) / 3 + t * 0.05;
          ctx.beginPath();
          for (let u = 0; u <= 1.001; u += 0.1) { const rr = r0 * (0.15 + u * 0.85), aa = a0 + u * 2.2; ctx.lineTo(Math.cos(aa) * rr, Math.sin(aa) * rr); }
          ctx.stroke();
        }
        ctx.beginPath(); ctx.arc(0, 0, r0 * 0.18, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
        continue;
      }
      if (e.kind === 'mist') {
        // Mist of Hali: a pale yellow mist column drifting forward (code), fading in and out.
        const x = sx(e.x), y = sy(e.y), t = Math.floor(e.t / 5), life = getSet(e.god).ents.mist.life;
        const a = Math.min(1, (e.t + 5) / 15) * Math.min(1, (life - e.t) / 30);
        ctx.save();
        for (let k = 0; k < 12; k++) {
          const yy = y + ((k * 29) % 220 - 60) * cam.z, xx = x + (Math.sin(k * 1.7 + t * 0.15) * 60) * cam.z;
          ctx.fillStyle = `rgba(${k & 1 ? '236,222,150' : '200,190,160'},${0.26 * a})`;
          blob(xx, yy, (46 + (k % 3) * 14) * cam.z, k + t); ctx.fill();
        }
        ctx.restore();
        continue;
      }
      if (e.kind === 'minishog') {
        // Shoggoth Whistle: the mini-shoggoth (130 px prop) slides along the floor on twos.
        if (drawPropFrame('mini-shoggoth', Math.floor(e.t / 5), sx(e.x), sy(e.y), e.facing, 130 * cam.z)) continue;
      }
      if (e.kind === 'ripple') {
        // Dream-Sending: a slow floating psychic ripple (code), rings on twos.
        const x = sx(e.x), y = sy(e.y), t = Math.floor(e.t / 5);
        ctx.save();
        for (let k = 0; k < 4; k++) {
          const ph = ((t + k * 2) % 8) / 8;
          ctx.strokeStyle = `rgba(${k & 1 ? '190,150,255' : '120,230,190'},${0.85 * (1 - ph)})`;
          ctx.lineWidth = 6 - k;
          ctx.beginPath(); ctx.ellipse(x, y, (22 + ph * 40) * cam.z * 0.7, (30 + ph * 54) * cam.z, 0, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.fillStyle = 'rgba(200,170,255,0.55)'; blob(x, y, 16 * cam.z, t); ctx.fill();
        ctx.restore();
        continue;
      }
      const c = COL[e.owner];
      const b = getSet(e.god).ents[e.kind].box;
      const x = sx(e.x), y = sy(e.y);
      const r = (b[2] / 2) * cam.z;
      const wob = (Math.floor(e.t / 5) % 2) * 3;
      ctx.fillStyle = c.light; ctx.globalAlpha = 0.35;
      ctx.beginPath(); ctx.arc(x, y, r + 10 + wob, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1; ctx.fillStyle = c.body; ctx.strokeStyle = c.dark; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.ellipse(x, y, r + wob / 2, r - wob / 2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
  }

  function drawBoxes(s) {
    for (const f of s.f) {
      const bx = boxesFor(f);
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(90,170,255,0.9)'; ctx.fillStyle = 'rgba(90,170,255,0.15)';
      for (const b of bx.hurt) { const r = rectOf(f, b); ctx.fillRect(...r); ctx.strokeRect(...r); }
      ctx.strokeStyle = 'rgba(255,60,60,1)'; ctx.fillStyle = 'rgba(255,60,60,0.35)';
      for (const b of bx.hit) { const r = rectOf(f, b); ctx.fillRect(...r); ctx.strokeRect(...r); }
      const set = getSet(f.god);
      const st = f.air ? 'air' : (f.act === 'crouch' || f.blockLow || f.crouchHit) ? 'crouch' : 'stand';
      ctx.strokeStyle = 'rgba(255,220,60,0.9)'; ctx.setLineDash([6, 4]);
      ctx.strokeRect(...rectOf(f, set.pushbox[st])); ctx.setLineDash([]);
      ctx.fillStyle = '#fff'; ctx.font = FONT(13, 500);
      ctx.fillText(`${f.act}${f.mv ? ' ' + f.mv.id + ':' + f.mv.t : ''} ${bx.pose.clip}[${bx.pose.frame}]`, sx(f.x) - 60, sy(f.y) + 22);
    }
    for (const e of s.ents) {
      const b = getSet(e.god).ents[e.kind].box;
      const x0 = e.facing > 0 ? b[0] : -(b[0] + b[2]);
      ctx.strokeStyle = 'rgba(255,60,60,1)';
      ctx.strokeRect(sx(e.x) + x0 * cam.z, sy(e.y) + b[1] * cam.z, b[2] * cam.z, b[3] * cam.z);
    }
  }

  function drawSparks() {
    for (const p of R.sparks) {
      ctx.fillStyle = p.c; ctx.globalAlpha = Math.min(1, p.life / 10);
      const x = sx(p.x), y = sy(p.y);
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2, rr2 = p.r * (0.75 + ((p.k + i) % 3) * 0.15);
        ctx.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2);
      }
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // ── HUD ──
  function panel(x, y, w, h, fill = 'rgba(27,21,48,0.82)') {
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; rr(x + 3, y + 4, w, h, 10); ctx.fill();
    ctx.fillStyle = fill; rr(x, y, w, h, 10); ctx.fill();
  }
  // The key or controller button for player i's action, on the device that
  // player is using (ui/glyphs.js), as every other prompt draws it. Returns its width.
  function prompt(i, action, x, y, h = 26) {
    const g = glyph(i, action);
    if (!g) return 0;
    return g.key ? keycap(ctx, g.key, x, y, h) : padGlyph(ctx, g.fam, g.pad, x, y, h);
  }
  function arrow(x, y, dx, dy, size, color) {
    // a code-drawn arrow pointing along (dx, dy) (screen space)
    const len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len;
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = size / 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - ux * size / 2, y - uy * size / 2); ctx.lineTo(x + ux * size / 4, y + uy * size / 4); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + ux * size / 2, y + uy * size / 2);
    ctx.lineTo(x + ux * size / 8 - uy * size / 3, y + uy * size / 8 + ux * size / 3);
    ctx.lineTo(x + ux * size / 8 + uy * size / 3, y + uy * size / 8 - ux * size / 3);
    ctx.closePath(); ctx.fill();
  }
  function motionIcons(x, y, dirs, facing) {
    // dirs: numpad digits; drawn as small arrows (forward = facing)
    for (const d of dirs) {
      const dx = (((d - 1) % 3) - 1) * facing, dy = -(Math.floor((d - 1) / 3) - 1);
      ctx.fillStyle = 'rgba(239,227,200,0.16)'; rr(x, y, 24, 24, 5); ctx.fill();
      arrow(x + 12, y + 12, dx, dy, 18, PAL.bone);
      x += 28;
    }
    return x;
  }

  function hud(s) {
    const r = s.round;
    for (const i of [0, 1]) {
      const f = s.f[i], c = COL[i];
      const W = 500, H = 26, y = 26;
      const x = i === 0 ? 70 : 1280 - 70 - W;
      panel(x - 8, y - 8, W + 16, H + 16);
      ctx.fillStyle = '#2a1830'; ctx.fillRect(x, y, W, H);
      const pct = f.hp / f.maxHp, tr = R.trail[i] / f.maxHp;
      // Bars are anchored at the outer edge; damage empties from the centre side.
      const wHp = W * pct, wTr = W * tr;
      ctx.fillStyle = PAL.red;
      if (i === 0) ctx.fillRect(x, y, wTr, H); else ctx.fillRect(x + W - wTr, y, wTr, H);
      const g = ctx.createLinearGradient(0, y, 0, y + H);
      g.addColorStop(0, c.light); g.addColorStop(1, c.body);
      ctx.fillStyle = pct < 0.25 && R.frame % 30 < 15 ? PAL.yellow : g;
      if (i === 0) ctx.fillRect(x, y, wHp, H); else ctx.fillRect(x + W - wHp, y, wHp, H);
      // Name.
      ctx.font = FONT(20); ctx.fillStyle = PAL.bone; ctx.textAlign = i === 0 ? 'left' : 'right';
      // Online (screens/online-battle.js) R.tags says whose it is, on a line under the god's name.
      const name = godName(f) + (R.tags ? '' : R.names?.[i] ? `  (${R.names[i]})` : s.ai[i] ? `  (CPU Lv ${s.ai[i].level})` : `  (P${i + 1})`);
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(27,21,48,0.85)'; ctx.strokeText(name, i === 0 ? x : x + W, y + H + 26);
      ctx.fillText(name, i === 0 ? x : x + W, y + H + 26);
      if (R.tags) {
        ctx.font = FONT(17); ctx.fillStyle = R.own === i ? PAL.yellow : c.ui;
        ctx.strokeText(R.tags[i], i === 0 ? x : x + W, y + H + 47); ctx.fillText(R.tags[i], i === 0 ? x : x + W, y + H + 47);
      }
      ctx.textAlign = 'left';
      // Round pips.
      const need = Math.floor(s.cfg.rounds / 2) + 1;
      for (let k = 0; k < need; k++) {
        const px = i === 0 ? 628 - k * 20 : 652 + k * 20;
        ctx.beginPath(); ctx.arc(px, 86, 7, 0, Math.PI * 2);
        ctx.fillStyle = k < r.wins[i] ? PAL.yellow : 'rgba(239,227,200,0.2)'; ctx.fill();
        ctx.strokeStyle = PAL.abyss; ctx.lineWidth = 2; ctx.stroke();
      }
      dread(s, f, i);
      if (f.mad) compass(s, f, i);
      if (R.combo[i] && R.combo[i].hits > 1) {
        ctx.font = FONT(34); ctx.fillStyle = PAL.yellow; ctx.textAlign = i === 0 ? 'left' : 'right';
        ctx.globalAlpha = Math.min(1, R.combo[i].life / 20);
        ctx.fillText(`${R.combo[i].hits} hits`, i === 0 ? 70 : 1210, 250);
        ctx.globalAlpha = 1; ctx.textAlign = 'left';
      }
    }
    // Timer.
    panel(604, 14, 72, 56);
    ctx.font = FONT(38); ctx.fillStyle = r.timer >= 0 && r.timer < 600 && R.frame % 30 < 15 ? PAL.yellow : PAL.bone;
    ctx.textAlign = 'center';
    ctx.fillText(r.timer < 0 ? '∞' : String(Math.ceil(r.timer / 60)), 640, 56);
    ctx.textAlign = 'left';
    for (const p of R.pops) {
      ctx.font = FONT(30); ctx.fillStyle = PAL.yellow; ctx.globalAlpha = Math.min(1, p.life / 15);
      ctx.textAlign = 'center';
      ctx.fillText(p.text, p.side < 0 ? 640 : p.side === 0 ? 300 : 980, 200 - (50 - p.life));
      ctx.textAlign = 'left'; ctx.globalAlpha = 1;
    }
  }

  function dread(s, f, i) {
    const W = 300, H = 16, y = 676;
    const x = i === 0 ? 70 : 1280 - 70 - W;
    const d = f.dread / 100;
    panel(x - 8, y - 8, W + 16, H + 16);
    ctx.fillStyle = '#21182e'; ctx.fillRect(x, y, W, H);
    const full = d >= 100, half = d >= 50;
    const pulse = full ? 0.6 + 0.4 * Math.abs(Math.sin((Math.floor(R.frame / 5) * 5) / 12)) : 1;
    ctx.fillStyle = full ? `rgba(224,192,64,${pulse})` : half ? '#c7a6ff' : '#7a4fa8';
    const w = (W * d) / 100;
    if (i === 0) ctx.fillRect(x, y, w, H); else ctx.fillRect(x + W - w, y, w, H);
    ctx.fillStyle = PAL.bone;
    const m50 = i === 0 ? x + W / 2 : x + W / 2;
    ctx.fillRect(m50 - 1, y - 4, 3, H + 8);
    ctx.fillRect((i === 0 ? x + W : x) - 1, y - 4, 3, H + 8);
    ctx.font = FONT(14); ctx.fillStyle = PAL.bone; ctx.textAlign = i === 0 ? 'left' : 'right';
    ctx.fillText(`Dread ${Math.floor(d)}`, i === 0 ? x : x + W, y - 12);
    ctx.textAlign = 'left';
    // Sigil at 100.
    if (full) {
      const cx = i === 0 ? x + W + 26 : x - 26;
      ctx.strokeStyle = `rgba(224,192,64,${pulse})`; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(cx, y + H / 2, 13, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); for (let k = 0; k < 6; k++) { const a = (k * 2 * Math.PI * 2) / 5 - Math.PI / 2; ctx.lineTo(cx + Math.cos(a) * 11, y + H / 2 + Math.sin(a) * 11); } ctx.stroke();
    }
    // Ready prompts (the first 3 times each per session).
    const lvl = full ? 100 : half ? 50 : 0;
    const mine = R.own === undefined || R.own === i; // online, prompts are for your own side only
    if (lvl && R.lastDread[i] < lvl && mine) { R.shown[i][lvl] = 240; R.prompts[lvl]++; }
    R.lastDread[i] = lvl;
    if (lvl && R.shown[i][lvl] > 0 && R.prompts[lvl] <= 3 && !s.ai[i] && mine) {
      R.shown[i][lvl]--;
      const px = i === 0 ? x : x + W - 230, py = y - 66;
      panel(px, py, 230, 34);
      let cx = px + 8;
      if (lvl === 100) cx = motionIcons(cx, py + 5, [2, 3, 6], i === 0 ? 1 : -1);
      cx += prompt(i, 'madness', cx, py + 4) + 8;
      ctx.font = FONT(16); ctx.fillStyle = PAL.bone; ctx.fillText(lvl === 100 ? 'Horror' : 'Madness', cx, py + 23);
    }
  }

  // The Madness compass: where each screen direction now goes. Yellow = now
  // jumps (acts as up); blue = now blocks (acts as back); a draining ring.
  function compass(s, f, i) {
    const cx = i === 0 ? 150 : 1130, cy = 180, R0 = 48;
    const warn = f.mad.warn && R.frame % 10 < 5;
    // Online, the friend's compass has no Snap Out plate; R.plate: drawn another way by the screen.
    const plate = (R.own === undefined || R.own === i) && !R.plate?.(i, cx, cy);
    panel(cx - 70, cy - 70, 140, plate ? 182 : 154, warn ? 'rgba(90,30,60,0.9)' : 'rgba(27,21,48,0.85)');
    ctx.strokeStyle = 'rgba(239,227,200,0.25)'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(cx, cy, R0 + 8, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = COL[1 - i].light; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(cx, cy, R0 + 8, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * f.mad.t) / MADNESS_FRAMES); ctx.stroke();
    const dirs = [[B.UP, 0, -1], [B.RIGHT, 1, 0], [B.DOWN, 0, 1], [B.LEFT, -1, 0]];
    const back = f.facing > 0 ? B.LEFT : B.RIGHT;
    for (const [bit, px, py] of dirs) {
      const eff = rotateDirs(bit, f.mad.angle);
      const ex = (eff & B.RIGHT ? 1 : 0) - (eff & B.LEFT ? 1 : 0), ey = (eff & B.DOWN ? 1 : 0) - (eff & B.UP ? 1 : 0);
      const col = eff & B.UP ? PAL.yellow : eff & back ? '#8fd0ff' : PAL.bone;
      ctx.fillStyle = 'rgba(239,227,200,0.12)';
      ctx.beginPath(); ctx.arc(cx + px * R0 * 0.72, cy + py * R0 * 0.72, 17, 0, Math.PI * 2); ctx.fill();
      arrow(cx + px * R0 * 0.72, cy + py * R0 * 0.72, ex, ey, 22, col);
    }
    ctx.font = FONT(13); ctx.fillStyle = PAL.bone; ctx.textAlign = 'center';
    ctx.fillText(`Maddened ${f.mad.angle}°`, cx, cy + R0 + 30);
    ctx.textAlign = 'left';
    if (!plate) return;
    // Snap Out plate with the player's own key.
    const g = glyph(i, 'snap');
    const kw = !g ? 0 : g.key ? keycapWidth(ctx, g.key, 26) : padGlyphWidth(ctx, g.fam, g.pad, 26);
    ctx.font = FONT(15);
    const tot = kw + (kw && 8) + ctx.measureText('Snap Out').width;
    const x0 = cx - tot / 2;
    // One pulse as the Madness lands, so the way out is seen.
    const since = MADNESS_FRAMES - f.mad.t;
    const pulse = since < 40 ? Math.sin((since / 40) * Math.PI) : 0; // grows and settles once
    ctx.save();
    if (pulse) {
      const px = cx, py = cy + R0 + 53;
      ctx.translate(px, py); ctx.scale(1 + 0.3 * Math.abs(pulse), 1 + 0.3 * Math.abs(pulse)); ctx.translate(-px, -py);
      ctx.fillStyle = `rgba(242,201,76,${0.45 * Math.abs(pulse)})`; rr(x0 - 6, cy + R0 + 34, tot + 12, 38, 10); ctx.fill();
    }
    ctx.font = FONT(15);
    prompt(i, 'snap', x0, cy + R0 + 40);
    ctx.font = FONT(15); ctx.fillStyle = PAL.bone; ctx.fillText('Snap Out', x0 + kw + (kw && 8), cy + R0 + 59);
    ctx.restore();
  }

  // Over a maddened fighter's head: a turning clay swirl and a tiny compass
  // whose needle is turned by the Madness angle (the HUD compass has the detail).
  function madMarker(f) {
    if (!f.mad || f.act === 'ko') return;
    let top = Infinity;
    for (const b of boxesFor(f).hurt) top = Math.min(top, rectOf(f, b)[1]);
    if (!Number.isFinite(top)) top = sy(f.y) - 200 * cam.z;
    const x = sx(f.x), y = Math.max(46, top - 30);
    const col = COL[f.mad.by >= 0 ? f.mad.by : 1 - f.side].light;
    ctx.save();
    ctx.translate(x - 16, y);
    ctx.rotate(-(R.frame >> 1) * 0.2); // on twos
    ctx.strokeStyle = 'rgba(14,10,26,0.8)'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    const spiral = () => { ctx.beginPath(); for (let a = 0; a <= Math.PI * 3.2; a += 0.25) { const r = 1.5 + a * 2.6; const px = Math.cos(a) * r, py = Math.sin(a) * r; if (a === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); } ctx.stroke(); };
    spiral(); ctx.strokeStyle = col; ctx.lineWidth = 3; spiral();
    ctx.restore();
    // the compass: a ring, N tick, and the needle turned by the angle
    ctx.save();
    ctx.translate(x + 18, y);
    ctx.fillStyle = 'rgba(27,21,48,0.85)'; ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = PAL.bone; ctx.lineWidth = 2; ctx.stroke();
    ctx.rotate((f.mad.angle * Math.PI) / 180);
    ctx.fillStyle = PAL.yellow; ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(4, 1); ctx.lineTo(-4, 1); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(239,227,200,0.6)'; ctx.beginPath(); ctx.moveTo(0, 10); ctx.lineTo(4, -1); ctx.lineTo(-4, -1); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  // Online: an arrow with "You" over your own fighter (R.marker = its side).
  function youMarker(s) {
    const f = s.f[R.marker];
    if (!f) return;
    let top = Infinity;
    for (const b of boxesFor(f).hurt) top = Math.min(top, rectOf(f, b)[1]);
    if (!Number.isFinite(top)) top = sy(f.y) - 200 * cam.z;
    const S = spritesFor(f.god), head = S && S.ready && S.atlas.heightPx ? sy(f.y) - S.atlas.heightPx * cam.z : top;
    const x = sx(f.x), y = Math.max(210, Math.min(top, head) - (f.mad ? 74 : 34)) - [0, 4, 8, 10, 8, 4][Math.floor(R.frame / 5) % 6];
    ctx.save();
    ctx.font = FONT(26); ctx.textAlign = 'center'; ctx.lineJoin = 'round';
    ctx.lineWidth = 7; ctx.strokeStyle = PAL.abyss; ctx.fillStyle = PAL.yellow;
    ctx.strokeText('You', x, y - 6); ctx.fillText('You', x, y - 6);
    ctx.beginPath(); ctx.moveTo(x - 15, y + 2); ctx.lineTo(x + 15, y + 2); ctx.lineTo(x, y + 22); ctx.closePath();
    ctx.lineWidth = 5; ctx.stroke(); ctx.fill();
    ctx.restore();
  }

  function announcer(now) {
    const s = R.sure || now; // online: only what both sides' presses have confirmed
    const r = s.round;
    let text = '', sub = '';
    if (r.phase === 'intro') text = r.t < 50 ? (r.sudden ? 'Sudden Death' : r.n >= 3 && r.n === s.cfg.rounds ? 'Final Round' : `Round ${r.n}`) : 'Fight!';
    else if (r.phase === 'fight' && r.t < 30) text = 'Fight!';
    // (a Horror KO shows its own "HORROR!" on the held final tableau)
    else if (r.phase === 'ko') text = r.koWinner === null ? 'Double KO' : 'SANITY LOST';
    else if (r.phase === 'timeup') text = r.koWinner === null ? 'Time: Draw' : 'Time';
    else if (r.phase === 'over') {
      text = s.match.draw ? 'DRAW' : R.own !== undefined ? (s.match.winner === R.own ? 'You win' : 'You lose') : `${s.ai[s.match.winner] ? 'CPU' : 'P' + (s.match.winner + 1)} wins`;
      if (R.rematchHint) sub = 'Backspace: rematch';
    }
    if (!text) return;
    ctx.save();
    ctx.font = TITLE(92); ctx.textAlign = 'center';
    ctx.lineWidth = 10; ctx.strokeStyle = PAL.abyss; ctx.strokeText(text, 640, 330);
    ctx.fillStyle = PAL.yellow; ctx.fillText(text, 640, 330);
    if (sub) { ctx.font = FONT(24); ctx.fillStyle = PAL.bone; ctx.fillText(sub, 640, 380); }
    ctx.restore();
  }

  function freezeOverlay(s) {
    if (s.freeze.t > 0) {
      const f = s.f[s.freeze.who];
      ctx.fillStyle = 'rgba(10,6,20,0.55)'; ctx.fillRect(0, 0, 1280, 720);
      drawFighter(s, f);
      ctx.fillStyle = 'rgba(27,21,48,0.9)'; ctx.fillRect(0, 430, 1280, 90);
      ctx.textAlign = 'center';
      // The Horror or Madness by name ("The Stars Are Right", "Call of the
      // Deep"), whose it is and which kind above it.
      const horror = s.freeze.kind === 'horror';
      ctx.font = FONT(20); ctx.fillStyle = COL[f.side].light;
      ctx.fillText(`${godName(f)}: ${horror ? 'Horror' : 'Madness'}`, 640, 458);
      ctx.font = TITLE(52); ctx.fillStyle = PAL.yellow;
      const name = (horror ? godInfo(f.god).horror : godInfo(f.god).madness?.[0]) || (horror ? 'Horror' : 'Madness');
      const w = ctx.measureText(name).width;
      ctx.save(); ctx.translate(640, 506); if (w > 1180) ctx.scale(1180 / w, 1); ctx.fillText(name, 0, 0); ctx.restore();
      ctx.textAlign = 'left';
    }
  }

  return {
    R,
    onEvents,
    stopHorror: () => H.stop(),
    // hud: false leaves the HUD and the announcer for drawHud (after the warp pass).
    draw(s, { boxes = false, paused = false, hud: withHud = true } = {}) {
      step(s);
      cam = { x: s.cam.x, z: s.cam.zoom / 1000 };
      const effects = R.effects || 'full';
      // A lethal Horror (and its final tableau, held through the KO beat) replaces the fight picture.
      if (s.horror || H.holding(s)) { H.draw(s, { looks: R.looks, effects, own: R.own }); return; }
      ctx.save();
      // Screen shake follows the warps setting: Full shakes, Reduced nudges
      // (half as far), Off keeps still.
      // (Full with the system's reduced-motion on counts as Reduced, as the Horrors do.)
      const shakeEff = effects === 'full' && typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches ? 'reduced' : effects;
      const amp = shakeEff === 'off' ? 0 : shakeEff === 'reduced' ? 0.5 : 1;
      if (R.shake && !paused && amp) ctx.translate((Math.floor(R.shake / 2) % 2 ? 4 : -4) * amp, ((R.shake >> 2) % 2 ? 3 : -2) * amp);
      drawStage();
      // Attackers in front; a thrown victim behind its thrower (engulfed, or held up).
      const rank = (f) => (f.act === 'thrown' ? -1 : f.act === 'move' || f.act === 'throwing' ? 1 : 0);
      const order = s.f.slice().sort((a, b) => rank(a) - rank(b));
      drawProps(s);
      drawMoveProps(s, false);
      drawGhosts(s);
      drawMirrors(s);
      for (const f of order) drawFighter(s, f);
      for (const f of s.f) madMarker(f);
      if (R.marker !== undefined) youMarker(s);
      drawMoveProps(s, true);
      drawEnts(s);
      drawOverlay();
      drawSparks();
      if (boxes || R.showBoxes) drawBoxes(s);
      ctx.restore();
      freezeOverlay(s);
      H.draw(s, { looks: R.looks, effects }); // the non-lethal Horror (90f), over the fight
      if (withHud) { hud(s); announcer(s); }
    },
    // A Horror on screen: the cast freeze, the 90f cinematic, or the lethal
    // finishing sequence and its held tableau (overlays such as hints step aside).
    horrorShowing(s) { return !!(s.horror || s.cine || H.holding(s) || (s.freeze.t > 0 && s.freeze.kind === 'horror')); },
    drawHud(s) {
      if (s.horror || H.holding(s)) return; // (a lethal Horror is the whole picture)
      hud(s); announcer(s);
    },
    // Uniforms for the warp pass (all zero → pass skipped).
    warp(s, reduced = false) {
      const k = reduced ? 0.4 : 1;
      const u = { ripple: 0, swirl: 0, fisheye: 0, chroma: 0, invert: 0, hue: 0, kaleido: 0, vignette: 0, half: [0, 0], tint: [0, 0, 0, 0] };
      if (R.ripple) u.ripple = (R.ripple / 40) * 0.8 * k;
      for (const i of [0, 1]) if (s.f[i].mad) { u.half[i] = 3 * k; u.vignette = Math.max(u.vignette, 0.35); }
      if (s.freeze.t > 0) u.vignette = Math.max(u.vignette, 0.6);
      if (R.overlay && R.overlay.kind === 'fisheye') u.fisheye = Math.max(u.fisheye, 0.45 * k * Math.min(1, (R.overlay.len - R.overlay.t) / 20));
      if (R.overlay && R.overlay.kind === 'hueroll') u.hue = Math.max(u.hue, (R.overlay.t / R.overlay.len) * Math.min(1, (R.overlay.len - R.overlay.t) / 20));
      // Shining Trapezohedron hit: the colours invert, briefly. The Crawling Chaos: an invert flicker.
      if (R.invert > 0) u.invert = Math.max(u.invert, (R.invert > 4 ? 1 : R.invert / 4) * (reduced ? 0.5 : 1));
      if (R.overlay && R.overlay.kind === 'invertflicker') { const t = R.overlay.t; u.invert = Math.max(u.invert, (t % 24 < 3 || (t % 37) < 2 ? 0.85 : 0) * k); }
      // Horror sequences: their own warp timelines (render/horror.js)
      if (s.horror || H.holding(s)) return { ...u, ...H.warp(s, reduced), half: [0, 0] };
      if (s.cine) { const hu = H.warp(s, reduced); for (const key of Object.keys(hu)) u[key] = Math.max(u[key] || 0, hu[key] || 0); }
      return u;
    },
  };
}
