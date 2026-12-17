// loop.js: the fixed 60 Hz game loop. requestAnimationFrame drives an
// accumulator; update() runs 0..n times per display frame at exactly 1/60 s,
// then render() draws the sim state as it is (no interpolation: what is drawn
// is what the sim holds). Huge gaps (a hidden tab) are clamped; the loop can
// be switched to manual stepping for tests (__game.step).

const STEP = 1000 / 60;

export function createLoop({ update, render }) {
  let acc = 0, last = 0, running = false, manual = false, raf = 0;
  function frame(t) {
    raf = requestAnimationFrame(frame);
    if (!last) last = t;
    let dt = t - last;
    last = t;
    if (dt > 250) dt = STEP; // clamp a long pause: nothing teleports
    if (!manual) {
      acc += dt;
      let n = 0;
      while (acc >= STEP && n < 5) { update(); acc -= STEP; n++; }
      if (n === 5) acc = 0;
    }
    render();
  }
  return {
    start() { if (!running) { running = true; last = 0; raf = requestAnimationFrame(frame); } },
    stop() { running = false; cancelAnimationFrame(raf); },
    // Manual stepping: the wall clock stops driving the sim.
    setManual(on) { manual = !!on; acc = 0; },
    get manual() { return manual; },
    stepN(n) { for (let i = 0; i < n; i++) update(); render(); },
  };
}
