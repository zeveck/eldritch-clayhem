# Clip contract: Shub-Niggurath, Black Goat of the Woods

God id `shub`, 2.2 m, target `heightPx` 339. Body plan: hoofed mass (`.gamegen/clay/lib/hoofed.js`).
Model `.gamegen/clay/shub.model.js`; root `body` (pivot at the feet) has the staging turn `[0, -0.6, 0]`.

**Strikers** (attach points at the tips, exported per frame in each group's sprite JSON):

| Striker | Part | Attach | Notes |
|---|---|---|---|
| L | front tentacle (`tentacleR`, bend 3, own right = near side) | `Strike_L` | the curled tip, now a **pale pink clay tip** (`#dcaac4`) so it reads against the body; at rest it curls up by the face, strikes slide its root forward beside the face (a stop-motion cheat) and uncoil it along the screen |
| M | front hooves (`legFR`/`legFL`, bend 3; point on `hoofFR`) | `Strike_M` | rearing stomp: hind hooves planted, the front pair lifts, folds, then strikes forward; hooves lightened to a worn horn brown (`#5a4a44`) |
| H | mouth tendrils (`tendrils`, bend 3, on `head`) | `Strike_H` | the big sweep; the longest tendril's tip |
| E | horns (`horns`, bend 3, on `head`) | `Strike_E` | ram: head turn + body lunge, a small horn bend; the near horn's forward curl |

Also `Head` (top of the head) and `Core` (centre of mass) on every frame. No arms: crouch is a low huddle.
All strikers are near side (−X) or on the centre line (head, horns, tendrils): **no far-side strikers**. The far
front leg (`legFL`) rears with the near one but carries no point.

**Conventions.** Frame numbers are clip frames, from 0. Frame data is in sim frames (60/s); each phase's clip
frames are spread evenly across that phase's sim frames, so the strike pose shows from the first active sim frame.
`poses` lists the clip frames per phase. Move clips start on an anticipation pose and end one step from idle frame
0. Hooves stay planted at the anchor in every clip except where a lift is named (the rearing front pair, the air
clips, knockdown); clips play in place (the game moves the god, jumps included). Lunges move the body forward along
the screen over planted hooves (the legs lean back so the hooves stay put), then return.

**Memory (big god).** Shub is ≈3.3 m long: a standing frame's alpha box is ≈480 × 345 px at game size
(≈0.66 MB). The loops are lean (idle 10, victory 8, intro 10) and most moves are a frame or two under the design
default: **169 frames** (design default 226). Measured summed alpha boxes at game size: **≈114.9 MB** (G1 33.7,
G2 38.2, G3 22.9, G4 20.1); the repack needs a storage scale of about **0.94** (114.9 × 1.07 × 0.94² ≈ 108.6 MB
decoded, under the 110 MB gate).

**Engine-fixed counts kept:** `jump` 8 (sim: 0 squat, 1–5 by vertical speed, 6–7 land), `knockdown` 10 (sim: 0–2
juggle rise, 3–5 juggle fall, 6–9 lie / getup, 1 thrown, 2 air KO), `block` frame 2 = guard. Idle plays at 8 fps
and intro, victory and loops at 12 fps in the sim; the clip fps below match.

## Totals

| Group | Clips (frames) | Frames |
|---|---|---|
| G1 core | idle 10 @8 fps (loop, 1.25 s), walk 8 (loop), crouch 4, jump 8, dash 5, block 3, hit 4, victory 8 (loop) | 50 |
| G2 normals | 5L 5, 5M 7, 5H 7, 5E 8, 2L 5, 2H 7, jL 5, jH 6, throw 7 | 57 |
| G3 specials | special1 8 (Dark Young), special2 8 (Thousand Young), special3 8 (Root of the Wood), madness 9 | 33 |
| G4 wide | knockdown 10, horror 9, intro 10 | 29 |

24 clips, **169 frames** (G1 50 + G2 57 + G3 33 + G4 29). Clip names in the model and sprite files: `idle walk
crouch jump dash block hit victory 5L 5M 5H 5E 2L 2H jL jH throw special1 special2 special3 madness knockdown
horror intro`. All clips at 12 fps except idle (8 fps).

## G1 core

| Clip | Frames | fps | Loop | Notes |
|---|---|---|---|---|
| idle | 10 | 8 | yes | a heave: 0 rest (the fighting stance: low, head down, horns forward) → 3 breath in (mass swells, head lifts, tentacle and tendrils curl) → 5 full → 8 breath out (sags) → 10 = 0. **Seam 9 → 0.** |
| walk | 8 | 12 | yes | the trot: diagonal pairs (FR+BL, FL+BR); contact A 0, pass 2, contact B 4, pass 6; tentacle and tendrils sway against the step. **Seam 7 → 0.** Pose by distance walked (one cycle ≈ 70 px suggested). **Walk back = walk reversed.** |
| crouch | 4 | 12 | no | the huddle: 0 dip, 1 folding (knees bend, mass sinks, head lowers), 2 bottom with an overshoot (squash), 3 **crouch hold** (≈30 px lower at the horns, head down, tendrils curled up in front, tentacle tucked). Crouch-block = frame 3 + flash + 4 px push. |
| jump | 8 | 12 | no | 0 squat, 1 launch (legs thrust down and back, front up, stretch), 2 rising (legs tucking), **3 peak** (all four legs tucked: the hooves draw above the anchor), 4–5 falling (legs reaching down, front hooves forward), 6 land (squash), 7 settle. In place. |
| dash | 5 | 12 | no | 0 gather back (head down), 1 launch (lunge, hind legs thrust back, fore legs reaching), 2 bounding (legs tucked, tentacle and tendrils streaming back), 3 brake (front planted, squash), 4 settle. **Backdash = dash reversed** + code lean. |
| block | 3 | 12 | no | 0 flinch, 1 hunker back with the head down so the horns cover the front, 2 **guard hold**. |
| hit | 4 | 12 | no | 0 impact (head snapped back and up, front rears a little), 1 recoil peak (stretched back, tendrils flung), 2 recovering (squash), 3 nearly neutral. Snap Out = frame 0 + tremble. Air hit = hit + rotation. Defeat = frame 3 squashed to the puddle. Dizzy = frame 1 + wobble. |
| victory | 8 | 12 | yes | a proud bleating rear: 0 a swaggering head-toss pose, 2–3 rears up on the hind legs (front hooves pawing high, mouths up), 4 front hooves stomp down (squash), 6 head tossed back laughing (tendrils writhing, tentacle waving); **seam 7 → 0**. |

## G2 normals

| Move | Striker | Frames | poses (clip frames) | Sim frames startup / active / recovery | Strike pose |
|---|---|---|---|---|---|
| 5L | L front tentacle (coils back, then lashes straight forward at chest height, a small lunge) | 5 | `{ startup: [0, 1], active: [2], recovery: [3, 4] }` | 4 / 3 / 8 | 2 |
| 5M | M front hooves (rearing stomp: rears, front legs fold, then strike forward at shin/knee height with a lunge; 4 slams down) | 7 | `{ startup: [0, 1, 2], active: [3], recovery: [4, 5, 6] }` | 8 / 4 / 15 | 3 |
| 5H | H mouth tendrils (head pulls back and turns away, then the tendrils sweep forward and up in a big arc) | 7 | `{ startup: [0, 1, 2], active: [3, 4], recovery: [5, 6] }` | 12 / 6 / 23 | 3 |
| 5E | E horns (ram: rears back, lowers the head, lunges; 5 hooks the horns up: a **launcher**) | 8 | `{ startup: [0, 1, 2, 3], active: [4, 5], recovery: [6, 7] }` | 15 / 5 / 24 | 4 |
| 2L | L front tentacle from the huddle (low lash along the floor) | 5 | `{ startup: [0, 1], active: [2], recovery: [3, 4] }` | 4 / 3 / 9 | 2 |
| 2H | H mouth tendrils from the huddle (low **sweep** along the floor, knockdown) | 7 | `{ startup: [0, 1, 2], active: [3, 4], recovery: [5, 6] }` | 12 / 6 / 22 | 3 |
| jL | L front tentacle in the air (lashes down and forward, overhead) | 5 | `{ startup: [0, 1], active: [2], recovery: [3, 4] }` | 4 / 6 / 8 | 2 |
| jH | H mouth tendrils in the air (body pitches forward, head swings down, tendrils sweep down and forward, overhead) | 6 | `{ startup: [0, 1, 2], active: [3, 4], recovery: [5] }` | 11 / 8 / 10 | 3 |
| throw | L front tentacle grabs, hauls in, the head butts under, the horns toss | 7 | `{ startup: [0], active: [1], recovery: [2, 3, 4, 5, 6] }` | 3 / 2 / 40 (on a hit: the throw sequence, below) | 1 |

- 2L and 2H start from the crouch hold and end in it (2H frame 6 **is** the crouch hold); 5x normals start and end
  at rest. 2H frame 4 and 5H frame 4 are the sweep's follow-through (still at reach, swept a little further).
- 5E frame 4 is the ram (head down, horns forward, body lunged; the tendrils fly forward too, to x ≈ 340); frame 5
  the hook (horns tossed up and forward: the launch). Both are active.
- **Shared clips and code offsets:**
  - **2M** = 2L with the active frame held 1 frame longer (4 / 4 / 9) and a 16 px step-in; striker L.
  - **2E** = 5E started from the crouch (same frames and data).
  - **jM** = jL (striker L; frame data 6 / 6 / 8 in code).
  - **jE** = jH (striker H; frame data 13 / 8 / 10 in code).
- **throw** (striker L, throw reach 40 px): 0 reach-ready (tentacle cocked), **1 grab** (tentacle out at chest
  height, `Strike_L` at the grab point), 2–3 the tentacle hauls the victim in to the mouths, 4 the head dips under
  the victim. **The victim hangs from `Strike_L` on frames 1–4** (at ≈ (184…190, −193…−207) px on 2–4: chest/face
  height, in front of the face). 5 **release**: the head tosses up with the horns (the victim launches from its
  frame-4 point, up and forward, code); 6 settle. On a whiff: frames 0–1 then 6 (code), recovery 20. Back throw:
  the same clip; the code flips the victim's launch.

## G3 specials and Madness

- **special1, Dark Young** (↓↙← + H): no striker on Shub (the minion carries the hitbox, its sprite alpha × 0.8).
  8 frames. 0 gather, 1–2 rearing up on the hind legs (front hooves folded high, head back), 3 top of the rear
  (mouths up, bellowing); **4 the stomp** (front hooves slam down, squash): **the `dark-young` prop appears on
  frame 4**, ≈170 px in front of the anchor at floor level, and plays its own `stomp` loop (8 frames, 12 fps) as it
  walks forward (code); 5 holds the slam (shudder); 6–7 recovery.
  `poses: { startup: [0, 1, 2, 3], active: [4, 5], recovery: [6, 7] }`; startup 16, active 6, recovery 24.
  Strike pose (preview) 3 (the rear; frame 4 is the summon).
- **special2, Thousand Young** (↓↘→ + L/M): projectile, no striker on Shub. 8 frames. 0–2 startup: the head draws
  back and the mass swells (a breath in); **3 the heave**: lunge, head thrust forward, tendrils flung out: **the
  `goat-kid` prop appears on frame 3 at `Strike_H`** (≈ (259, −52) px; code drops it to the floor and bounces it
  forward with its `bounce` loop); L throws one kid, M a second one **on frame 5** (a second heave, `Strike_H`
  ≈ (262, −63)); 4–5 active, 6–7 recovery.
  `poses: { startup: [0, 1, 2], active: [3, 4, 5], recovery: [6, 7] }`; startup 12, active 9, recovery 20.
  Strike pose 3.
- **special3, Root of the Wood** (→↓↘ + M): ranged trap, no striker on Shub. 8 frames. 0 gather, 1–2 a half rear
  (front legs fold); **3 the stamp** (front hooves drive down, the mass squashes, head down): **the `roots` prop
  appears on frame 3** under the foe at range (code: at the foe's x, clamped to 250–600 px ahead; it plays its own
  `grow` clip, 8 frames one-shot, hitbox from its alpha × 0.8); 4–5 the stamp held (the ground "pull"), 6–7
  recovery. `poses: { startup: [0, 1, 2], active: [3, 4, 5], recovery: [6, 7] }`; startup 16, active 9, recovery 22.
  Strike pose 3.
- **madness, "Iä! Iä!"** (180°, forest-green vignette): striker H (`Strike_H`): a chanting bellow; the mass rears
  up high (0–4: rise, horns back, mouths up, tentacle raised), then **5 slams forward**: lunge, head thrust out,
  tendrils lashing at full reach and the tentacle out beside them; 6 still at reach (the shriek shudder); 7–8
  recovery. `poses: { startup: [0, 1, 2, 3, 4], active: [5, 6], recovery: [7, 8] }`; startup 18, active 6,
  recovery 26. No prop; the vignette is code, from the first active frame on a hit.

## G4 wide

- **knockdown**: 10 frames, one-shot. 0 struck (head snapped back, front rearing), 1 flung back (legs tucked; the
  **thrown** frame), 2 tumbling at the top (tipped back and rolled; the **air KO** frame), 3–5 falling (legs
  splaying), **6 the slam** (mass hits the floor, squash, legs splayed), 7 a small bounce, 8–9 lying slumped on its
  belly, rolled a little away, legs splayed, head on the floor, tendrils draped forward (8 and 9 nearly still).
  Getup = 9 → 6 reversed. Juggle: rise 0–2, fall 3–5.
- **horror, "The Goat with a Thousand Young"**: 9 frames (windup + gaze). Striker H (`Strike_H`, Horror box 72).
  0–4 windup (the super freeze plays over 0–2): rears up huge on the hind legs, horns thrown back, mouths up,
  tentacle raised; **5 strike pose / gaze**: slams down and thrusts the head forward, the tendrils and the
  tentacle reaching past the front; 6 held at reach (shuddering); 7–8 recovery to the stance.
  `poses: { startup: [0, 1, 2, 3, 4], active: [5, 6], recovery: [7, 8] }`; startup 20 (after the 36f freeze),
  active 20 (the reach-ahead gaze), recovery 30. Finisher beat 5 (300–360, "C horror clip laughs") plays frames
  0–4 then ping-pongs 3–4 as a laugh (code); the goat kids (P `goat-kid`) are code-bounced past.
- **intro**: 10 frames at 12 fps (≈0.83 s; the sim holds the last frame for the rest of the intro), one-shot, ends
  at rest (the fighting stance = idle frame 0). 0–1 a low mossy heap (legs folded under, head down, tendrils
  curled), 2 heaves up, 3 up on its legs, 4–5 rears high and bleats (horns back, mouths up, tentacle up), 6 the
  front hooves slam down (squash), 7–8 a head shake (left, right), 9 settles into the stance.

## Hitboxes

Per the design: on each move's active frames, a box round the striker's tip point (L 36, M 48, H 60, E 72 px),
extended 40% back toward `Core`. Madness uses `Strike_H` (H size); Horror `Strike_H` (72). Dark Young, Thousand Young
and Root of the Wood carry no Shub hitbox (their props do). The throw uses `Strike_L` for the grab.

## Sprites (rendered)

`sprites shub --dir .gamegen/candidates/models --angle side --dirs 1 --no-shadow`, two passes (256, then sized):

| Group | Folder | `--size` | Frame (w×h) | Anchor | heightPx | Bytes | Alpha boxes (MB) |
|---|---|---|---|---|---|---|---|
| G1 core | `.gamegen/candidates/sprites/shub/G1` | 443 | 595×443 | [331, 403] | 339 | 11,621,560 | 33.7 |
| G2 normals | `.gamegen/candidates/sprites/shub/G2` | 464 | 737×464 | [338, 413] | 339 | 13,259,419 | 38.2 |
| G3 specials + madness | `.gamegen/candidates/sprites/shub/G3` | 447 | 676×447 | [335, 407] | 339 | 7,730,976 | 22.9 |
| G4 knockdown, horror, intro | `.gamegen/candidates/sprites/shub/G4` | 467 | 720×467 | [350, 407] | 340 | 6,758,443 | 20.1 |

- **Ground line:** the wide footprint puts the near hooves' ground edge **≈17 px below the anchor** at game size on
  standing frames (12–20 px across idle, walk, block, hit, most moves). Lower: 5M slam 24–36, 5E ram 31–36 (the
  tendrils dragging), 2H 22–29, jump squat 24, knockdown lying 25–47 (the slumped near flank), intro heap ≈ 21.
  Air clips (jL, jH, jump peak) draw the hooves 2–10 px below. The floor point is the anchor, not the alpha bottom.
- **Body extents (idle frame 0, game size):** the face/head front is **≈ 180–190 px** in front of the anchor
  (177–196 by height band; the trunk/chest ≈ 150), the rump ≈ 225–260 px behind it; top 339. Suggested stand
  pushbox: front half-width ≈ 160, back ≈ 220 (asymmetric) or a centred ≈ 190.
- At rest the mouth tendrils already hang forward to x ≈ 185 (`Strike_H` idle (185, −61)) and the tentacle tip sits
  by the face at (45, −214): hitboxes must come from the active frames only.

**Measured reach** (strike-pose frame, px from the anchor at game size, facing right, +y down):

| Move | Frame | Point | Tip |
|---|---|---|---|
| 5L | 2 | L | (267, −163) |
| 5M | 3 | M | (206, −69) |
| 5H | 3 (4) | H | (263, −155) (follow-through (266, −177)) |
| 5E | 4 (5) | E | (228, −152) (hook (189, −222)) |
| 2L | 2 | L | (277, −39) |
| 2H | 3 | H | (236, −14) |
| jL | 2 | L | (246, −100) |
| jH | 3 | H | (198, −21) |
| throw | 1 | L | (255, −173) |
| special2 (Thousand Young) | 3 / 5 | H (kid spawn) | (259, −52) / (262, −63) |
| madness | 5 | H | (283, −135) |
| horror | 5 | H | (313, −130) |

Idle `Core` (0, −159), `Head` (112, −260).

## Balance pass (numbers the code now uses)

The balance pass tuned damage, stun, movement, AI and boxes from seeded CPU-vs-CPU runs (design/GAME_DESIGN.md, AI harness). Frame data moved by at most 3 frames per move and is listed here and in the tables above. Frame data: 5H 12 / 6 / 23 (within 3 frames of the original).

- Normals: L 44, M 70, H 80; 5H 64 (blockstun 14); 5M trots in 32 px over its startup (it whiffed 86% at level 1); 2L 40, 2M 60.
- Goat kid 28, Dark Young 60, roots 56.
