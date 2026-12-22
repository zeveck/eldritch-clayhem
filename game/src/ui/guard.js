// ui/guard.js: keeps presses left over from a fight, or from the last choice, out of a
// menu: nothing counts until everything has been let go for `quiet` frames together and
// `wait` frames have passed. arm() starts that again. A mouse click and Escape always
// count. (What gives up an online room needs more than that: ui/hold.js.)
//   const guard = createGuard(nav);
//   const pick = menu.update(guard.pass());   // once each update

// nav with other events: the rest (the mouse, what is held) as it is.
export const withEvents = (nav, events) => Object.create(nav, { events: { value: events } });

export function createGuard(nav, { wait = 30, quiet = 8 } = {}) {
  let left = wait, still = 0, ready = false;
  return {
    get ready() { return ready; },
    arm(w = wait) { left = w; still = 0; ready = false; },
    // What of this frame's input counts.
    pass() {
      if (!ready) {
        left--;
        still = nav.busy() ? 0 : still + 1;
        ready = left <= 0 && still >= quiet;
      }
      return ready ? nav : withEvents(nav, nav.events.filter((e) => e.esc));
    },
  };
}
