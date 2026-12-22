// ui/guard.js: keeps the presses of a fight out of a menu that opens over it.
// Light is also Confirm, so whoever is attacking when a menu comes up by itself
// (the friend's connection drops, the match ends, a rematch is asked for) would
// pick something without meaning to. A guarded menu takes nothing until every key
// and button of the fight, and Enter, has been let go for `quiet` frames together
// (someone still mashing never manages that), and `wait` frames have passed.
// arm() starts that again.
//   const guard = createGuard(nav);
//   const pick = menu.update(guard.pass());   // once each update

export function createGuard(nav, { wait = 30, quiet = 30 } = {}) {
  let left = wait, need = quiet, still = 0, ready = false;
  return {
    get ready() { return ready; },
    arm(w = wait, q = quiet) { left = w; need = q; still = 0; ready = false; },
    // What of this frame's input counts: nav itself, or nothing yet.
    pass() {
      if (!ready) {
        left--;
        still = nav.busy() ? 0 : still + 1;
        ready = left <= 0 && still >= need;
      }
      return ready ? nav : { events: [], from: nav.from, mouse: { ...nav.mouse, moved: false, clicked: null, wheel: 0 } };
    },
  };
}
