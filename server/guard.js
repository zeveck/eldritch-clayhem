// server/guard.js: what may reach gamegen's room code (worker.js) at all.
// Each press message says how many frames each press lasted. Those counts are
// checked here, before anything is unpacked; worker.js still checks the rest.

export const MOST_FRAMES = 360; // in one message: worker.js's own limit (2 x 3 s)

// How many frames of presses a message holds, or -1 when its counts make no sense.
export function framesIn(runs) {
  if (!Array.isArray(runs)) return -1;
  let total = 0;
  for (const run of runs) {
    if (!Array.isArray(run) || run.length !== 2 || !Number.isInteger(run[1]) || run[1] < 1) return -1;
    total += run[1];
    if (total > MOST_FRAMES) return -1;
  }
  return total;
}

// A message as an object, or null when it must be dropped. Text that isn't JSON
// gives undefined: worker.js closes that connection by itself.
export function readMessage(raw) {
  let msg;
  try { msg = JSON.parse(raw); } catch { return undefined; }
  if (msg === null || typeof msg !== 'object' || Array.isArray(msg)) return null;
  if (msg.t === 'in' && framesIn(msg.i) < 0) return null;
  return msg;
}
