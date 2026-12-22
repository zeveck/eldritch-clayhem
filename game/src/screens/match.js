// screens/match.js: the screens around a fight: stage select, the VS splash
// (loads both gods' atlases behind a clay-thumb progress bar, at least 1.5 s,
// any button skips once loaded), and the results screen (winner's victory
// loop with a quote, the loser a desaturated puddle with a dizzy spiral).

import { STAGES, STAGE_ORDER, stageUrl, godInfo, portraitUrl } from '../data/gods.js';
import { PAL, FONT, TITLE, backdrop, cover, clay, text, para, prompts, contain, rr, shade, spiral, img, loadImg, wrap, FOOT } from '../ui/kit.js';
import { createMenu } from '../ui/menu.js';
import { createGuard } from '../ui/guard.js';
import { loadSprites, spritesFor, makeLook, drawFrame, releaseSprites } from '../render/sprites.js';
import { drawIdle, idleHeight } from '../ui/preview.js';
import { loadProp, drawPropAt } from '../render/props.js';

// ── stage select: 9 stages + Random ──
export function stageScreen(app, o) {
  const { ctx, nav, audio } = app;
  let t = 0;
  const ids = [...STAGE_ORDER, 'random'];
  const items = ids.map((id) => ({ id, label: id === 'random' ? 'Random' : STAGES[id].name }));
  const W = 220, H = 120;
  const menu = createMenu(items, { x: 640, y: 330, w: W, h: H, gap: 54, cols: 5, colGap: 16, font: 18 });
  menu.focus = Math.max(0, ids.indexOf(o.current || 'rlyeh'));
  menu.onMove = () => audio.play('menu-move');
  for (const id of STAGE_ORDER) img(stageUrl(id));
  return {
    name: 'stage',
    update() {
      t++;
      const pick = menu.update(nav);
      if (pick === 'back') { audio.play('menu-back'); o.back?.(); return; }
      if (pick) {
        audio.play('menu-confirm');
        const id = pick.id === 'random' ? STAGE_ORDER[(Math.random() * STAGE_ORDER.length) | 0] : pick.id;
        o.done(id);
      }
    },
    render() {
      const id = ids[menu.focus];
      if (id === 'random' || !cover(ctx, stageUrl(id), 0, 0, 1280, 720)) backdrop(ctx, t);
      shade(ctx, 0.45);
      text(ctx, 'Choose a stage', 640, 90, { font: TITLE(64), color: PAL.yellow, align: 'center', stroke: PAL.abyss, lw: 8 });
      text(ctx, id === 'random' ? 'Random stage' : STAGES[id].name, 640, 250, { font: TITLE(56), color: PAL.bone, align: 'center', stroke: PAL.abyss, lw: 8 });
      ids.forEach((sid, i) => {
        const [x, y, w, h] = menu.rect(i);
        const f = i === menu.focus;
        clay(ctx, x - 4, y - 4, w + 8, h + 8, { fill: 'rgba(18,14,34,0.9)', edge: f ? PAL.yellow : 'rgba(14,10,26,0.9)', lw: f ? 5 : 3, r: 14, glow: f ? 'rgba(224,192,64,0.5)' : null });
        ctx.save(); rr(ctx, x, y, w, h, 10); ctx.clip();
        if (sid === 'random' || !cover(ctx, stageUrl(sid), x, y, w, h)) {
          ctx.fillStyle = '#2a2350'; ctx.fillRect(x, y, w, h);
          text(ctx, '?', x + w / 2, y + h / 2 + 24, { font: TITLE(72), color: PAL.yellow, align: 'center' });
        }
        ctx.restore();
        text(ctx, sid === 'random' ? 'Random' : STAGES[sid].name, x + w / 2, y + h + 30, { font: FONT(19, 600), color: f ? PAL.yellow : PAL.bone, align: 'center', stroke: 'rgba(10,7,20,0.85)', lw: 5, maxW: w + 10 });
      });
      prompts(ctx, [[nav.glyph('confirm'), 'Choose'], [nav.glyph('back'), 'Back']], 640, FOOT, { h: 24 });
    },
    buttons: () => menu.buttons(),
    sub: () => ids[menu.focus],
  };
}

// ── VS splash with loading ──
// o: { p1, p2, stage, looks, labels: ['P1', 'CPU'], subtitle, quick (rematch: no wait), done() }
// Online, o.online = { min, ready(), waiting }: this side is in after `min` frames at the
// least (ready() is called every frame from then), and the match, not this screen, goes on.
export function vsScreen(app, o) {
  const { ctx, nav, audio } = app;
  let t = 0, finished = false;
  // Only this fight's art stays: the last fights' atlases, looks and treated frames go.
  releaseSprites([o.p1, o.p2], o.looks || []);
  const S = [loadSprites(o.p1), loadSprites(o.p2)];
  (o.looks || []).forEach((lk, i) => { if (lk) makeLook([o.p1, o.p2][i], lk); });
  // The fight's voices and both gods' own sounds, so the first of each is heard.
  audio.preloadVoice([...new Set([o.p1, o.p2])].map((g) => godInfo(g).voice).filter(Boolean).map((v) => `name-${v}`));
  audio.preload([...new Set([o.p1, o.p2])].flatMap((g) => ['sp1', 'sp2', 'sp3', 'bark', 'madness'].map((k) => `${g}-${k}`)));
  // (already-loaded art counts at once, so a quick rematch never shows this screen for a frame)
  let stageOk = img(stageUrl(o.stage)).ok || img(stageUrl(o.stage)).failed;
  loadImg(stageUrl(o.stage)).then(() => { stageOk = true; });
  const music = o.music || STAGES[o.stage]?.music;
  if (music) app.audio.preloadUrl(`assets/audio/music/music-${music}.mp3`);
  const g1 = godInfo(o.p1), g2 = godInfo(o.p2);
  const fightSounds = [...new Set([o.p1, o.p2])].flatMap((g) => ['sp1', 'sp2', 'sp3', 'bark', 'madness'].map((k) => `${g}-${k}`));
  const loaded = () => S.every((x) => x.ready || x.failed) && stageOk && (!o.online || audio.settled(fightSounds));
  const progress = () => (S.filter((x) => x.ready || x.failed).length + (stageOk ? 1 : 0)) / 3;
  return {
    name: 'vs',
    enter() {
      // A quick rematch with everything already in goes straight to the fight
      // (no one-frame flash of this screen between the results and the fight).
      if (o.quick && loaded()) { finished = true; o.done(); return; }
      app.music('');
      if (g1.voice) audio.voice(`name-${g1.voice}`);
    },
    update() {
      t++;
      if (t === 55 && g2.voice) audio.voice(`name-${g2.voice}`);
      if (o.online) { if (loaded() && t >= o.online.min) o.online.ready(); return; }
      if (finished) return;
      const skip = loaded() && t > 20 && (nav.events.some((e) => e.a === 'confirm' || e.a === 'any' && e.pad !== undefined) || nav.mouse.clicked);
      if (loaded() && (t >= (o.quick ? 1 : 90) || skip)) { finished = true; o.done(); }
    },
    render() {
      backdrop(ctx, t);
      // two halves, a diagonal clay seam
      const slide = Math.min(1, t / 14);
      ctx.save();
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(700, 0); ctx.lineTo(580, 720); ctx.lineTo(0, 720); ctx.closePath(); ctx.clip();
      ctx.fillStyle = '#1d3a33'; ctx.fillRect(0, 0, 1280, 720);
      if (o.online && o.looks?.[0]) ctx.filter = 'hue-rotate(150deg) saturate(1.25)';
      contain(ctx, portraitUrl(o.p1), -40 - (1 - slide) * 400, 104, 620, 620); // (runs off the bottom: the busts end in a cut)
      ctx.restore();
      ctx.save();
      ctx.beginPath(); ctx.moveTo(700, 0); ctx.lineTo(1280, 0); ctx.lineTo(1280, 720); ctx.lineTo(580, 720); ctx.closePath(); ctx.clip();
      ctx.fillStyle = '#33244f'; ctx.fillRect(0, 0, 1280, 720);
      ctx.translate(1280, 0); ctx.scale(-1, 1);
      if (o.looks?.[1] === 'unmasked') ctx.filter = 'brightness(0.62) contrast(1.25) sepia(0.3) hue-rotate(-18deg)';
      else if (o.looks?.[1]) ctx.filter = 'hue-rotate(150deg) saturate(1.25)';
      contain(ctx, portraitUrl(o.p2), -40 - (1 - slide) * 400, 104, 620, 620);
      ctx.restore();
      ctx.strokeStyle = PAL.yellow; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(700, 0); ctx.lineTo(580, 720); ctx.stroke();
      text(ctx, 'VS', 640, 390, { font: TITLE(150), color: PAL.yellow, align: 'center', stroke: PAL.abyss, lw: 14 });
      text(ctx, g1.name, 40, 80, { font: TITLE(54), color: PAL.bone, stroke: PAL.abyss, lw: 8, maxW: 520 });
      text(ctx, o.labels?.[0] || 'P1', 44, 116, { font: FONT(24, 700), color: PAL.green, stroke: PAL.abyss, lw: 5 });
      text(ctx, (o.unmaskedName && o.looks?.[1] === 'unmasked') ? `${g2.name}, unmasked` : g2.name, 1240, 80, { font: TITLE(54), color: PAL.bone, align: 'right', stroke: PAL.abyss, lw: 8, maxW: 560 });
      text(ctx, o.labels?.[1] || 'P2', 1236, 116, { font: FONT(24, 700), color: PAL.lilac, align: 'right', stroke: PAL.abyss, lw: 5 });
      if (o.subtitle) text(ctx, o.subtitle, 640, 470, { font: FONT(26, 600), color: PAL.bone, align: 'center', stroke: PAL.abyss, lw: 6 });
      // stage name + clay-thumb loader
      // (the panel holds the stage name, the bar and "Ready", clear of the bottom edge)
      clay(ctx, 390, 572, 500, 112, { fill: 'rgba(18,14,34,0.9)', r: 20 });
      text(ctx, STAGES[o.stage]?.name || '', 640, 606, { font: FONT(24, 600), color: PAL.yellow, align: 'center' });
      const pr = progress();
      ctx.fillStyle = 'rgba(239,227,200,0.15)'; rr(ctx, 420, 622, 440, 22, 11); ctx.fill();
      ctx.fillStyle = PAL.ochre; rr(ctx, 420, 622, Math.max(22, 440 * pr), 22, 11); ctx.fill();
      // the thumb
      const tx = 420 + 440 * pr;
      ctx.fillStyle = '#d9a06a'; ctx.beginPath(); ctx.ellipse(tx, 624, 16, 20, -0.3, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(120,70,40,0.6)'; ctx.lineWidth = 1.5;
      for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.ellipse(tx, 624, 4 + k * 3, 5 + k * 3.5, -0.3, 0.3, 2.8); ctx.stroke(); }
      text(ctx, loaded() && t > 20 ? (o.online ? o.online.waiting : 'Ready') : 'Loading…', 640, 672, { font: FONT(17, 600), color: PAL.dim, align: 'center' });
    },
    sub: () => ({ loaded: loaded(), progress: progress() }),
  };
}

// ── results ──
// o: { gods: [g1, g2], looks, winner (0/1/null), labels, quote?, title?, buttons: [{ label, pick }], stage, perfect }
// Online also: note (why it ended, under the title), drawText (instead of "Nobody kept their
// mind."), escape (the id of the button Escape stands for, held), and live(items) →
// { score, status, unfocused }: called every frame, it may change the buttons; null: the next
// match is starting, so all stays as it is and nothing can be pressed. The focus never moves
// by itself onto another button; unfocused: none has it until a direction is pressed.
export function resultsScreen(app, o) {
  const { ctx, nav, audio } = app;
  let t = 0;
  const w = o.winner;
  const menu = createMenu(o.buttons.map((b, i) => ({ ...b, id: i })), { x: 640, y: 560, w: 300, h: 50, gap: 14, cols: Math.min(3, o.buttons.length), colGap: 18, font: 24, pack: o.buttons.length <= 3, escape: o.escape ?? null });
  menu.onMove = () => audio.play('menu-move');
  // Nothing counts until the buttons held from the fight, or from the last press, are let go.
  const guard = createGuard(nav);
  const look = () => menu.items.map((i) => `${i.label}/${!!i.disabled}/${!!i.hidden}`).join();
  const draw = w === null;
  const gw = draw ? null : o.gods[w];
  const gl = draw ? null : o.gods[1 - w];
  const quote = o.quote ?? (gw ? pickQuote(gw, o.gods[1 - w]) : '');
  app.music(o.music || (draw ? 'defeat' : o.humanLost ? 'defeat' : 'victory'));
  const puddle = loadProp('puddle');
  let live = o.live ? o.live(menu.items) : null;
  if (live?.unfocused) menu.focus = -1;
  return {
    name: 'results',
    update() {
      t++;
      if (o.live) {
        const was = look();
        const now = o.live(menu.items);
        if (!now) return;
        if (now.unfocused !== live.unfocused) menu.focus = now.unfocused ? -1 : 0;
        live = now;
        if (t > 1 && look() !== was) guard.arm(12); // (the buttons just changed)
      }
      const pick = menu.update(guard.pass());
      if (t < 30) return;
      if (pick && pick !== 'back') { guard.arm(12); audio.play('menu-confirm'); pick.pick(); }
      else if (pick === 'back' && o.back) { audio.play('menu-back'); o.back(); }
    },
    render() {
      if (!cover(ctx, `assets/bg/stage-${o.stage || 'rlyeh'}.jpg`, 0, 0, 1280, 720)) backdrop(ctx, t);
      shade(ctx, 0.55);
      if (draw) {
        text(ctx, o.title || 'DRAW', 640, 150, { font: TITLE(110), color: PAL.yellow, align: 'center', stroke: PAL.abyss, lw: 12 });
        contain(ctx, portraitUrl(o.gods[0]), 140, 170, 360, 360);
        ctx.save(); ctx.translate(1280, 0); ctx.scale(-1, 1); contain(ctx, portraitUrl(o.gods[1]), 140, 170, 360, 360); ctx.restore();
        if (o.note) text(ctx, o.note, 640, 206, { font: FONT(26, 700), color: PAL.bone, align: 'center', stroke: PAL.abyss, lw: 6 });
        text(ctx, o.drawText ?? 'Nobody kept their mind.', 640, 380, { font: FONT(28, 600), align: 'center', stroke: PAL.abyss, lw: 6 });
      } else {
        // the winner, large, its victory loop
        const S = spritesFor(gw, o.looks?.[w]);
        const fx = 430, fy = 520;
        ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.beginPath(); ctx.ellipse(fx, fy + 4, 150, 18, 0, 0, Math.PI * 2); ctx.fill();
        let drawn = false;
        if (S && S.ready && S.atlas.clips.victory) {
          const n = S.atlas.clips.victory.frames.length;
          // display scale: small gods shown big too, but the tallest victory frame
          // (raised arms, wings) stays under the title
          const tallest = Math.max(...S.atlas.clips.victory.frames.map((fr) => -fr[6])) / S.atlas.store;
          const k = Math.min(1.8, 420 / (S.atlas.heightPx || 400), (fy - 135) / tallest);
          drawn = drawFrame(ctx, S, 'victory', Math.floor(t / 5) % n, fx, fy, 1, k);
        }
        if (!drawn) drawn = drawIdle(ctx, gw, t, fx, fy, Math.min(2.3, 210 / idleHeight(gw)));
        if (!drawn) contain(ctx, portraitUrl(gw), fx - 220, 80, 440, 440);
        // the loser: a small desaturated puddle with a spiral
        const lx = 1010, ly = 486;
        // the bust sinks into the puddle: its cut edges (the portrait art ends
        // in straight lines at the sides and bottom) fade out in a soft blob,
        // and the puddle is drawn over its foot
        const melted = meltedBust(gl);
        if (melted) {
          ctx.save(); ctx.filter = 'grayscale(1) brightness(0.7)'; ctx.globalAlpha = 0.9;
          ctx.drawImage(melted, lx - melted.width / 2, ly - 178 + Math.min(20, t / 3));
          ctx.restore();
        }
        if (puddle.ready) {
          // the whole strip frame squeezed into 240×56, as before
          const [fw, fh] = puddle.meta.frame, [ax, ay] = puddle.meta.anchor, kx = 240 / fw, ky = 56 / fh;
          ctx.save(); ctx.filter = 'grayscale(0.85) brightness(0.8)'; ctx.translate(lx - 120 + ax * kx, ly - 30 + ay * ky); ctx.scale(kx, ky);
          drawPropAt(ctx, puddle, 'still', 0); ctx.restore();
        }
        else { ctx.fillStyle = 'rgba(80,70,90,0.9)'; ctx.beginPath(); ctx.ellipse(lx, ly, 110, 22, 0, 0, Math.PI * 2); ctx.fill(); }
        spiral(ctx, lx, ly - 150, 34, t);
        text(ctx, godInfo(gl).name, lx, ly + 54, { font: FONT(20, 600), color: PAL.dim, align: 'center', stroke: PAL.abyss, lw: 5 });
        // title + quote
        text(ctx, o.title || `${godInfo(gw).name} wins`, 640, 100, { font: TITLE(76), color: PAL.yellow, align: 'center', stroke: PAL.abyss, lw: 10, maxW: 1200 });
        if (o.note) text(ctx, o.note, 640, 146, { font: FONT(26, 700), color: PAL.bone, align: 'center', stroke: PAL.abyss, lw: 6 });
        if (o.perfect) text(ctx, 'Flawless sanity!', 640, 146, { font: FONT(26, 700), color: PAL.green, align: 'center', stroke: PAL.abyss, lw: 6 });
        // the box fits its text (lines up to 460 wide), centred over the loser's column
        const ql = wrap(ctx, `“${quote}”`, 460, FONT(25, 500));
        const qw = Math.max(...ql.map((l) => ctx.measureText(l).width)), bw = Math.ceil(qw) + 60, bx = Math.min(1250 - bw, 960 - bw / 2);
        clay(ctx, bx, 190, bw, 44 + ql.length * 32, { fill: 'rgba(18,14,34,0.85)', r: 22 });
        para(ctx, `“${quote}”`, bx + 30, 228, 460, { font: FONT(25, 500), lh: 32, color: PAL.bone });
      }
      if (t >= 30) {
        menu.draw(ctx);
        if (live?.score) text(ctx, live.score, 640, 638, { font: FONT(25, 700), color: PAL.yellow, align: 'center', stroke: PAL.abyss, lw: 6 });
        if (live?.status) text(ctx, live.status, 640, 668, { font: FONT(21, 600), color: PAL.green, align: 'center', stroke: PAL.abyss, lw: 6 });
        prompts(ctx, menu.prompts(nav), 640, FOOT, { h: 24 });
      }
    },
    buttons: () => menu.buttons(),
  };
}

// The loser's portrait as a soft-edged blob (cached per god): no hard sides.
const meltCache = new Map();
function meltedBust(god) {
  if (meltCache.has(god)) return meltCache.get(god);
  const e = img(portraitUrl(god));
  if (!e.ok) return null;
  const S = 200, c = document.createElement('canvas');
  c.width = S; c.height = S;
  const g = c.getContext('2d');
  g.drawImage(e.im, 16, 16, 168, 168);
  g.globalCompositeOperation = 'destination-in';
  const side = g.createLinearGradient(16, 0, S - 16, 0);
  side.addColorStop(0, 'rgba(0,0,0,0)'); side.addColorStop(0.24, '#000'); side.addColorStop(0.76, '#000'); side.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = side; g.fillRect(0, 0, S, S);
  const foot = g.createLinearGradient(0, 120, 0, S - 16);
  foot.addColorStop(0, '#000'); foot.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = foot; g.fillRect(0, 0, S, S);
  meltCache.set(god, c);
  return c;
}

// Each god's quotes come round in a shuffled cycle (for the whole session), so
// none repeats until all have been shown, and never twice in a row.
const quoteBags = new Map();
export function pickQuote(winner) {
  const q = godInfo(winner).quotes;
  if (!q.length) return '';
  let b = quoteBags.get(winner);
  if (!b) quoteBags.set(winner, b = { bag: [], last: -1 });
  if (!b.bag.length) {
    b.bag = q.map((_, i) => i);
    for (let i = b.bag.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [b.bag[i], b.bag[j]] = [b.bag[j], b.bag[i]]; }
    // the bag is popped from the end: the next pick mustn't be the last one shown
    if (b.bag.length > 1 && b.bag[b.bag.length - 1] === b.last) [b.bag[0], b.bag[b.bag.length - 1]] = [b.bag[b.bag.length - 1], b.bag[0]];
  }
  b.last = b.bag.pop();
  return q[b.last];
}
