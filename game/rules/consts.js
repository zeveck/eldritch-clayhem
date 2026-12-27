// rules/consts.js: shared constants of the fight simulation.
// Units: positions and velocities are integers in 1/256 px (FP). World x is
// 0 at the stage centre; y is height above the floor (up is positive). The
// renderer maps y = 0 to the screen's floor line (FLOOR_Y = 620).
// Everything is counted in sim frames (60 per second). No floats in state.

export const FP = 256;
export const FPS = 60;

export const WALL = 900 * FP;          // walls at x = ±900 px
export const MAX_SEP = 1200 * FP;      // fighters never more than 1200 px apart
export const STAGE_HALF = 980;         // painted stage half-width (px), for the camera clamp
export const FLOOR_Y = 620;            // screen y of the floor line
export const SCREEN_W = 1280;
export const SCREEN_H = 720;
export const ZOOM_MIN = 900;           // camera zoom in 1/1000 (0.9)
export const ZOOM_MAX = 1000;

// Device / sim input bits (screen-space for devices).
export const B = {
  UP: 1, DOWN: 2, LEFT: 4, RIGHT: 8,
  L: 16, M: 32, H: 64, E: 128,
  THROW: 256, MAD: 512, SNAP: 1024, DASH: 2048,
};
export const DIR_BITS = B.UP | B.DOWN | B.LEFT | B.RIGHT;
export const BTN_BITS = B.L | B.M | B.H | B.E | B.THROW | B.MAD | B.SNAP | B.DASH;
export const ATTACK_BITS = B.L | B.M | B.H | B.E | B.THROW | B.MAD;

// Button slots in the per-fighter press buffer (ages since press).
export const BTN = ['L', 'M', 'H', 'E', 'THROW', 'MAD', 'SNAP', 'DASH'];
export const BUF_NONE = 99;            // "no press buffered"
export const BUFFER = 6;               // button buffer, frames
export const CHORD = 2;                // two buttons count as pressed together up to this many real frames apart
export const MOTION_WINDOW = 12;       // lenient motion window, frames
export const HIST = 32;                // direction history length
export const DASH_WINDOW = 12;         // double-tap window, frames

// Fight rules.
export const HP = 1000;
export const PARRY_STOP = 14;        // hitstop on a parry (Thousand Masks), both sides
export const BOSS_HP = 1100;          // story / ladder boss health (design "Fighting rules"; harness-tuned within 1100–1300)
export const DREAD_MAX = 10000;        // Dread in 1/100 units (0..100 shown)
export const DREAD_MAD = 5000;
export const DREAD_HORROR = 10000;
export const DREAD_HIT = 38;           // per point of a move's `dread` (the design's +3..+8 per hit, tuned by the harness)
export const DREAD_BLOCK = 80;         // to the blocker, per blocked hit
export const HITSTOP = { L: 6, M: 8, H: 11, E: 13, S: 11, T: 0 };
export const COUNTER_STUN = 2;
export const SCALING = [100, 100, 80, 70, 60, 50, 40, 30]; // per combo hit, min 30
export const MADNESS_FRAMES = 600;     // 10 s
export const MADNESS_WARN = 30;        // 0.5 s warning before a rotation turn
export const SNAP_FRAMES = 12;
export const HORROR_FREEZE = 36;
export const MADNESS_FREEZE = 12;
export const HORROR_DAMAGE = 350;
export const HORROR_FINISH = 360;
export const HORROR_CINE = 90;
export const THROW_BREAK = 10;
export const KO_FRAMES = 180;          // KO sequence (first 60 in slow motion)
export const KO_DOWN = 120;           // a KO'd fighter's act frame by which it lies still
export const ROUND_INTRO = 90;         // "Round n ... Fight!"
export const ROUND_END = 120;          // after a time-out / draw, before the next round
export const SUDDEN_DEATH_SECONDS = 30;
export const GRAVITY = 154;            // ≈0.6 px/frame² (FP)
export const JUMP_SQUAT = 4;
export const LAND_FRAMES = 3;
export const KD_LIE = 30;
export const GETUP = 20;
export const JUGGLE_MAX = 6;           // more air hits than this: the foe drops out invulnerable
export const HIST_FRAMES = 60;         // Yog's Key: frames of position history per fighter (1 s)
