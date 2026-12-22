// ui/hold.js: "hold to leave". Online, whatever gives up the room takes a button held
// for 0.8 s, so nobody attacking when a menu opens can leave by accident. A menu
// (ui/menu.js) does this for its items marked `hold`, and draws the ring round them.
//   - It starts with a fresh press, on the menu that is up: Enter or Escape (never the
//     keys of the fight), or a controller's Confirm or Back button.
//   - Letting go, or pressing or already holding anything else of the fight, ends it.

export const HOLD_MS = 800; // by the clock: a slow computer runs fewer updates a second

export function createHold() {
  let src = null, id = -1, t = 0, tick = 0, at = 0;
  const stop = () => { src = null; id = -1; t = 0; };
  return {
    get id() { return id; },
    get by() { return src?.a || ''; },
    get part() { return Math.min(1, t / HOLD_MS); },
    stop,
    start(e, what, nav) {
      if (e.code && !/^(Enter|NumpadEnter|Escape)$/.test(e.code)) return;
      const s = { a: e.a, code: e.code, pad: e.pad, button: e.pad === undefined ? undefined : e.a === 'back' ? 1 : 0 };
      if (nav.others(s, false)) return; // (an arrow in the same instant only moved here)
      src = s; id = what; t = 0; tick = nav.tick; at = nav.time;
    },
    // Once each update. True when it has been held for long enough.
    update(nav) {
      if (!src || nav.tick === tick) return false; // (just begun)
      if (nav.tick !== tick + 1 || !nav.isDown(src) || nav.others(src)) { stop(); return false; }
      tick = nav.tick;
      t += Math.min(250, nav.time - at); at = nav.time; // (a stall isn't holding)
      return t >= HOLD_MS;
    },
  };
}
