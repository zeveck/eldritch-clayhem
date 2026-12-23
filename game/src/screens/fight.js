// screens/fight.js: runs one fight: reads both players' device bits (or
// leaves a side to the CPU), steps the sim at 60 Hz, turns sim events into
// sounds, and draws through render/fight.js. Escape pauses (with the Move
// List of both current fighters); Backspace restarts (and rematches once the
// match is over). Used by the temporary dev screen (?dev=fight); the real
// pre-fight / results flow comes with the screens.

import { createMatch, step, skipIntro } from '../../rules/sim.js';
import { createFightRenderer } from '../render/fight.js';
import { drawMoveList } from '../render/movelist.js';
import { hudGlyph } from '../ui/glyphs.js';

export function createFightScreen({ ctx, input, nav, audio, opts }) {
  const label = (p, action) => input.label(p, action);
  const render = createFightRenderer(ctx, { glyph: (p, action) => hudGlyph(input, nav, p, action), stageUrl: opts.stageUrl, gods: [opts.match.p1, opts.match.p2] });
  render.R.rematchHint = true; // only this bare engine screen rematches on Backspace
  let s = null, log = null, matchOpts = null;
  let paused = false, pauseFocus = 0;
  let showBoxes = !!opts.boxes;

  function start(o = {}) {
    matchOpts = { ...opts.match, ...o };
    s = createMatch(matchOpts);
    log = { opts: JSON.parse(JSON.stringify(matchOpts)), inputs: [] };
    render.R.trail = s.f.map((f) => f.hp);
    paused = false;
  }
  start();

  function sounds(evs) {
    for (const e of evs) {
      if (e.t === 'sound') audio.play(e.name);
      else if (e.t === 'announce') audio.voice(e.line);
    }
  }

  return {
    name: 'fight',
    get state() { return s; },
    get paused() { return paused; },
    get log() { return log; },
    start,
    update() {
      input.poll();
      if (paused) { input.endFrame(); return; }
      const in0 = s.ai[0] ? 0 : input.bits(0);
      const in1 = s.ai[1] ? 0 : input.bits(1);
      log.inputs.push([in0, in1]);
      step(s, in0, in1);
      render.onEvents(s, s.ev);
      sounds(s.ev);
      input.endFrame();
    },
    render() {
      render.draw(s, { boxes: showBoxes, paused });
      if (paused) drawMoveList(ctx, s, { label, focus: pauseFocus });
    },
    warp: (reduced) => (paused ? {} : render.warp(s, reduced)),
    system(action, player) {
      if (action === 'pause') { paused = !paused; pauseFocus = player; audio.play(paused ? 'menu-confirm' : 'menu-back'); }
      if (action === 'reset') { start(); }
    },
    toggleBoxes() { showBoxes = !showBoxes; },
    get boxesOn() { return showBoxes; },
    skipIntro() { skipIntro(s); },
    frameName() { return paused ? 'fight>pause' : s.horror ? 'fight>horror' : 'fight'; },
  };
}
