// rules/inputs.js: the sim side of input (design "Input rules (sim side)").
// A device writes a screen-space bitmask per frame. Here it is:
//   1. rotated by the fighter's Madness angle (directions only, never buttons),
//   2. resolved against facing into a numpad direction (6 = forward, 4 = back),
//   3. pushed into a direction history (for motions) and a press buffer
//      (ages since each button went down; 6-frame buffer, no negative edge).
// Motions (↓↘→, ↓↙←, →↓↘) are read from the rotated, facing-resolved history
// with a 12-frame lenient window. Pure functions over plain JSON.

import { B, BTN, BUF_NONE, CHORD, HIST, MOTION_WINDOW, DASH_WINDOW } from './consts.js';

// Rotate screen-space directions clockwise by angle (0/90/180/270):
// at 90, pressing Up acts as Right, Right as Down, Down as Left, Left as Up.
export function rotateDirs(bits, angle) {
  const a = ((angle % 360) + 360) % 360;
  if (!a) return bits;
  let x = ((bits & B.RIGHT) ? 1 : 0) - ((bits & B.LEFT) ? 1 : 0);
  let y = ((bits & B.UP) ? 1 : 0) - ((bits & B.DOWN) ? 1 : 0);
  for (let i = 0; i < a / 90; i++) { const t = x; x = y; y = -t; }
  let out = bits & ~(B.UP | B.DOWN | B.LEFT | B.RIGHT);
  if (x > 0) out |= B.RIGHT; else if (x < 0) out |= B.LEFT;
  if (y > 0) out |= B.UP; else if (y < 0) out |= B.DOWN;
  return out;
}

// Screen-space direction bits + facing (1 right, -1 left) → numpad 1..9.
export function toNumpad(bits, facing) {
  const x = ((bits & B.RIGHT) ? 1 : 0) - ((bits & B.LEFT) ? 1 : 0);
  const y = ((bits & B.UP) ? 1 : 0) - ((bits & B.DOWN) ? 1 : 0);
  return 5 + x * facing + 3 * y;
}

export const isDown = (d) => d <= 3;
export const isUp = (d) => d >= 7;
export const isFwd = (d) => d === 3 || d === 6 || d === 9;
export const isBack = (d) => d === 1 || d === 4 || d === 7;

// A fresh input record for one fighter (kept in sim state).
export function newInput() {
  return {
    prev: 0,                       // last frame's rotated bits
    hist: new Array(HIST).fill(5), // numpad directions, newest last
    buf: new Array(BTN.length).fill(BUF_NONE),
    clock: 0,                      // frames fed so far, hitstop included
    down: new Array(BTN.length).fill(0), // the clock when each button last went down
    tapF: BUF_NONE, tapB: BUF_NONE, // ages since a clean forward / back tap
    dashReq: 0,                    // 1 dash, -1 backdash requested this frame
  };
}

// Feed one frame of device bits. `rot` = Madness angle; `facing` = ±1.
// `frozen` (hitstop): history still records, buffer ages do not advance,
// so a chain pressed during hitstop still comes out. The clock never stops:
// whether two buttons went down together goes by real frames (issue #8).
export function feed(inp, deviceBits, rot, facing, frozen) {
  const bits = rotateDirs(deviceBits, rot);
  const dir = toNumpad(bits, facing);
  const prevDir = inp.hist[HIST - 1];
  inp.clock++;
  inp.hist.shift();
  inp.hist.push(dir);
  for (let i = 0; i < BTN.length; i++) {
    const bit = B[BTN[i]];
    if ((bits & bit) && !(inp.prev & bit)) { inp.buf[i] = 0; inp.down[i] = inp.clock; }
    else if (!frozen && inp.buf[i] < BUF_NONE) inp.buf[i]++;
  }
  // Dash: a clean double tap of forward (or back) from neutral, or Dash + direction.
  inp.dashReq = 0;
  if (!frozen) {
    if (inp.tapF < BUF_NONE) inp.tapF++;
    if (inp.tapB < BUF_NONE) inp.tapB++;
  }
  if (dir === 6 && prevDir === 5) {
    if (inp.tapF <= DASH_WINDOW) { inp.dashReq = 1; inp.tapF = BUF_NONE; } else inp.tapF = 0;
  } else if (dir === 4 && prevDir === 5) {
    if (inp.tapB <= DASH_WINDOW) { inp.dashReq = -1; inp.tapB = BUF_NONE; } else inp.tapB = 0;
  }
  const dashBtn = BTN.indexOf('DASH');
  if (inp.buf[dashBtn] === 0 || ((bits & B.DASH) && dir !== prevDir)) {
    if (isFwd(dir) && !isDown(dir)) inp.dashReq = 1;
    else if (isBack(dir) && !isDown(dir)) inp.dashReq = -1;
  }
  inp.prev = bits;
  return dir;
}

export const dirNow = (inp) => inp.hist[HIST - 1];
export const held = (inp, name) => !!(inp.prev & B[name]);
export const age = (inp, name) => inp.buf[BTN.indexOf(name)];
export const buffered = (inp, name, within) => inp.buf[BTN.indexOf(name)] < within;
// When a button last went down (real frames), and whether two presses count as a chord.
export const downAt = (inp, name) => inp.down[BTN.indexOf(name)];
export const together = (a, b) => Math.abs(a - b) <= CHORD;
export const consume = (inp, name) => { inp.buf[BTN.indexOf(name)] = BUF_NONE; };

// Motions, oldest step first. Each step is the set of numpad directions it accepts.
export const MOTIONS = {
  dp: [[6], [2, 1], [3]],      // →↓↘ (↓↘→↓↘→ also matches)
  qcf: [[2], [3], [6]],        // ↓↘→
  qcb: [[2], [1], [4]],        // ↓↙←
};
export const MOTION_ORDER = ['dp', 'qcf', 'qcb']; // priority when several match

// Was `name` completed in the window ending `endAge` frames ago?
export function motion(inp, name, endAge = 0) {
  const steps = MOTIONS[name];
  const end = HIST - 1 - Math.min(endAge, HIST - 1);
  const start = Math.max(0, end - MOTION_WINDOW + 1);
  let s = 0, first = -1;
  for (let i = start; i <= end && s < steps.length; i++) {
    if (steps[s].includes(inp.hist[i])) { if (s === 0) first = i; s++; }
  }
  if (s !== steps.length) return false;
  // Walking forward then ↓↘→ ends on → and is the quarter circle, not →↓↘;
  // ↓↘→↓↘→ still counts as →↓↘ (its first → comes out of a ↓↘).
  if (name === 'dp' && inp.hist[end] === 6) {
    let q = 0;
    for (let i = start; i < first && q < 2; i++) if (inp.hist[i] === (q ? 3 : 2)) q++;
    if (q < 2) return false;
  }
  return true;
}
