// screens/cards.js: story cards, all text set in code over the pictures:
// prologue pages (with narration), interludes (Nyarlathotep's whispers over
// the next stage), the rival exchange, the boss's line, the ending card with
// narration, and the "Unlocked!" card (the new god breaking out of the seal).
// Any button moves on (a first press finishes the line); Back skips the lot.
// cards: [{ kind: 'page'|'interlude'|'rival'|'boss'|'ending'|'unlock', … }]

import { godInfo, portraitUrl, STAGES, stageUrl } from '../data/gods.js';
import { drawIdle, idleBox } from '../ui/preview.js';
import { loadSprites, drawFrame, clipBox } from '../render/sprites.js';
import { PAL, FONT, TITLE, backdrop, cover, clay, text, para, prompts, contain, shade, img, wrap, FOOT } from '../ui/kit.js';

export function cardsScreen(app, { cards, done, music = 'story', name = 'cards' }) {
  const { ctx, nav, audio } = app;
  let i = 0, t = 0, narr = null, leaving = false;
  app.music(music);
  for (const c of cards) if (c.kind === 'unlock' && c.god) loadSprites(c.god); // (the next VS screen lets it go)
  function startCard() {
    t = 0;
    narr?.stop(); narr = null;
    const c = cards[i];
    if (c.narration) audio.file(c.narration, 'voice').then((h) => { if (cards[i] === c && !leaving) narr = h; else h.stop(); });
    if (c.kind === 'unlock') audio.play('unlock');
  }
  // The ending and the unlock card are the payoff: presses in their first
  // second (a player still mashing from the fight) don't skip them, and the
  // menu after them ignores input for a moment too.
  const GUARD = 60;
  const guarded = () => ['ending', 'unlock'].includes(cards[i]?.kind);
  function finish() { leaving = true; narr?.stop(); if (cards.some((c) => ['ending', 'unlock'].includes(c.kind))) app.menuGuard = 40; done(); }
  function next() {
    if (++i >= cards.length) { finish(); return; }
    startCard();
  }
  startCard();
  const reveal = () => Math.min(1, t / 70);
  return {
    name,
    leave() { narr?.stop(); },
    update() {
      if (leaving) return;
      t++;
      const c = cards[i];
      const press = nav.events.some((e) => e.a === 'confirm' || e.a === 'space' || (e.a === 'any' && e.pad !== undefined && e.button !== 1)) || nav.mouse.clicked;
      const skipAll = nav.events.some((e) => e.a === 'back');
      const ready = t > (guarded() ? GUARD : 8);
      if (skipAll && t > (guarded() ? GUARD : 6)) { audio.play('menu-back'); finish(); return; }
      if (press && ready) {
        // A first press shows the whole card (every line of an exchange), the next moves on.
        const full = c.kind === 'rival' || c.kind === 'boss' ? 70 * (c.lines.length - 1) : 70;
        if (t < full && c.kind !== 'unlock') t = full; else { audio.play('menu-confirm'); next(); }
      }
    },
    render() {
      const c = cards[i];
      const r = reveal();
      if (c.kind === 'page' || c.kind === 'ending') {
        if (!cover(ctx, c.art, 0, 0, 1280, 720)) backdrop(ctx, t);
        const g = ctx.createLinearGradient(0, 420, 0, 720);
        g.addColorStop(0, 'rgba(10,7,20,0)'); g.addColorStop(0.35, 'rgba(10,7,20,0.8)'); g.addColorStop(1, 'rgba(10,7,20,0.92)');
        ctx.fillStyle = g; ctx.fillRect(0, 420, 1280, 300);
        if (c.title) text(ctx, c.title, 640, 72, { font: TITLE(56), color: PAL.yellow, align: 'center', stroke: PAL.abyss, lw: 8 });
        const lines = c.lines || [c.text];
        const font = FONT(lines.length > 1 ? 23 : 25, 500);
        const nWrapped = lines.reduce((n, l) => n + wrap(ctx, l, 1080, font).length, 0);
        let y = Math.min(560, 666 - (nWrapped - 1) * 31 - (lines.length - 1) * 6);
        const shown = Math.ceil(r * lines.join(' ').length);
        let used = 0;
        for (const l of lines) {
          let left = Math.max(0, shown - used); used += l.length + 1;
          for (const ln of wrap(ctx, l, 1080, font)) {
            if (left > 0) text(ctx, ln.slice(0, left), 100, y, { font, color: PAL.bone, stroke: 'rgba(10,7,20,0.9)', lw: 5 });
            left -= ln.length + 1; y += 31;
          }
          y += 6;
        }
      } else if (c.kind === 'interlude') {
        if (!cover(ctx, stageUrl(c.stage), 0, 0, 1280, 720)) backdrop(ctx, t);
        shade(ctx, 0.7);
        // The portrait art is cut off at its left and bottom: it stands in the
        // screen's bottom-left corner (as the rival cards do), so those cuts
        // fall on the screen's own edges and none shows.
        contain(ctx, portraitUrl('nyarlathotep'), 0, 240, 480, 480, Math.min(1, t / 20));
        text(ctx, c.heading || 'A whisper', 820, 200, { font: TITLE(48), color: PAL.yellow, align: 'center', stroke: PAL.abyss, lw: 7 });
        const nl = wrap(ctx, c.text, 510, FONT(25, 500)).length;
        clay(ctx, 520, 230, 600, 70 + nl * 34, { fill: 'rgba(18,14,34,0.88)', r: 24 });
        text(ctx, '“', 548, 300, { font: TITLE(90), color: PAL.yellow });
        para(ctx, c.text, 580, 300, 510, { font: FONT(25, 500), lh: 34, color: PAL.bone });
        if (c.next) text(ctx, c.next, 820, 520, { font: FONT(24, 600), color: PAL.dim, align: 'center', stroke: PAL.abyss, lw: 5, maxW: 700 });
      } else if (c.kind === 'rival' || c.kind === 'boss') {
        if (!cover(ctx, stageUrl(c.stage), 0, 0, 1280, 720)) backdrop(ctx, t);
        shade(ctx, 0.6);
        contain(ctx, portraitUrl(c.a), 0, 200, 520, 520);
        ctx.save(); ctx.translate(1280, 0); ctx.scale(-1, 1);
        if (c.unmasked) ctx.filter = 'brightness(0.6) contrast(1.25) sepia(0.3) hue-rotate(-18deg)';
        contain(ctx, portraitUrl(c.b), 0, 200, 520, 520); ctx.restore();
        text(ctx, c.title, 640, 92, { font: TITLE(60), color: PAL.yellow, align: 'center', stroke: PAL.abyss, lw: 8, maxW: 1100 });
        const lines = c.lines;
        const shownN = Math.min(lines.length, 1 + Math.floor(t / 70));
        lines.slice(0, shownN).forEach((ln, k) => {
          const left = ln.who === c.a;
          const y = 170 + k * 140;
          clay(ctx, left ? 330 : 430, y, 520, 116, { fill: left ? 'rgba(29,58,51,0.92)' : 'rgba(51,36,79,0.92)', r: 22, edge: left ? PAL.green : PAL.lilac, lw: 3 });
          text(ctx, godInfo(ln.who).name + (c.unmasked && ln.who === c.b ? ', unmasked' : ''), (left ? 330 : 430) + 24, y + 32, { font: FONT(19, 700), color: left ? PAL.green : PAL.lilac });
          para(ctx, ln.text, (left ? 330 : 430) + 24, y + 64, 470, { font: FONT(21, 500), lh: 27 });
        });
      } else if (c.kind === 'unlock') {
        backdrop(ctx, t);
        shade(ctx, 0.3);
        const m = img('assets/ui/logo-mark.webp');
        const k = Math.min(1, t / 50);
        // the seal cracks and falls apart into four pieces
        if (m.ok) {
          for (let q = 0; q < 4; q++) {
            const dx = (q % 2 ? 1 : -1) * k * k * 260, dy = (q < 2 ? -1 : 1) * k * k * 160 + k * k * 120;
            ctx.save(); ctx.globalAlpha = Math.max(0, 1 - k * 1.1);
            const cx = 640 + (q % 2 ? 125 : -125) + dx, cy = 360 + (q < 2 ? -125 : 125) + dy;
            ctx.translate(cx, cy); ctx.rotate((q % 2 ? 1 : -1) * k * 0.9); ctx.translate(-cx, -cy);
            ctx.beginPath(); ctx.rect(390 + (q % 2) * 250 + dx, 110 + (q < 2 ? 0 : 250) + dy, 250, 250); ctx.clip();
            ctx.drawImage(m.im, 390 + dx, 110 + dy, 500, 500); ctx.restore();
          }
        }
        // The god's whole model (its idle), fitted into the seal's box the way the
        // select screen fits it; the portrait (cropped close) only as a stand-in.
        const fade = Math.min(1, Math.max(0, (t - 20) / 30));
        // Drawn from the full-size atlas near its rendered size (the half-size
        // preview strip went soft blown up), fitted and centred by its whole box.
        const S = loadSprites(c.god);
        let shown = false;
        if (S.ready) {
          const bx = clipBox(S, 'idle');
          const z = Math.min(1.15, 400 / bx.h, 560 / (bx.l + bx.r));
          const ax = 640 - z * (bx.r - bx.l) / 2;
          ctx.save(); ctx.globalAlpha = fade;
          if (fade > 0) { ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(ax, 548, 120, 13, 0, 0, Math.PI * 2); ctx.fill(); }
          const n = S.atlas.clips.idle.frames.length;
          shown = fade > 0 && drawFrame(ctx, S, 'idle', Math.floor(t / 5) % n, ax, 544, 1, z);
          ctx.restore();
        } else {
          const bx = idleBox(c.god), kk = Math.min(1.9, 400 / bx.h, 560 / (bx.l + bx.r));
          ctx.save(); ctx.globalAlpha = fade;
          shown = fade > 0 && drawIdle(ctx, c.god, t, 640 - kk * (bx.r - bx.l) / 2, 544, kk);
          ctx.restore();
        }
        if (!shown) contain(ctx, portraitUrl(c.god), 390, 110, 500, 500, fade);
        if (t > 30) {
          text(ctx, 'Unlocked!', 640, 90, { font: TITLE(84), color: PAL.yellow, align: 'center', stroke: PAL.abyss, lw: 10 });
          clay(ctx, 240, 560, 800, 100, { fill: 'rgba(18,14,34,0.92)', r: 22 });
          text(ctx, c.title, 640, 600, { font: FONT(30, 700), color: PAL.yellow, align: 'center', maxW: 760 });
          text(ctx, c.text, 640, 638, { font: FONT(21, 500), align: 'center', maxW: 760 });
        }
      }
      if (t > (guarded() ? GUARD : 20)) prompts(ctx, [[nav.glyph('confirm'), i < cards.length - 1 ? 'Next' : 'Continue'], [nav.glyph('back'), 'Skip']], 1240, FOOT, { align: 'right', h: 24 });
    },
    buttons: () => [{ label: 'Next', x: 0, y: 0, w: 1280, h: 720 }],
    sub: () => ({ card: i, of: cards.length, kind: cards[i]?.kind }),
  };
}
