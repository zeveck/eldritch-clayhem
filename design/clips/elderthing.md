# Clip contract: Elder Thing, Old One of the Antarctic

God id `elderthing`, 1.9 m, target `heightPx` 293. Body plan: radial (`.gamegen/clay/lib/radial.js`).
Model `.gamegen/clay/elderthing.model.js`; root `body` (the base hub, floor pivot) has the staging turn `[0, -0.6, 0]`.
Style: technical, defensive, fan wings. The clay puppet stands on a five-armed starfish base; the base hub
never squashes (its bending base arms can't squash with it): breath, crouch and landings squash the barrel `torso`.

**Strikers** (attach points at the tips, exported per frame in each group's sprite JSON):

| Striker | Part | Attach | Notes |
|---|---|---|---|
| L | near tendril arm (`armR`, bend 3, model's right = near side) | `Strike_L` | tip of the rose finger cluster (pale against the olive barrel) |
| M | near fan wing (`wingR`, bend 3) | `Strike_M` | the wing's scalloped outer edge. The wing hinges at the barrel's side and points backward at rest; it only reaches the front when the barrel twists ≈ +0.6 as it swings, so every M strike twists the torso and steps the body in (see 5M) |
| H | front-right base arm (`legFR`, bend 3) | `Strike_H` | the ochre toe (pale against the dark base): stomp / sweep |
| E | star-head (`head`, bend 3) | `Strike_E` | the star's front point: headbutt / lunge |

Also `Head` (top of the star-head) and `Core` (centre of the barrel) on every frame. All four strikers are on the
near side or on the centre line: no far-side strikers. On fast moves the head counter-turns against the barrel's twist
so the star and its eyes keep facing the foe.

**Conventions.** Frame numbers are clip frames, from 0. Frame data is in sim frames (60/s); each phase's clip frames
are spread evenly across that phase's sim frames, so the strike pose shows from the first active sim frame.
`poses` lists the clip frames per phase. Every move clip starts on an anticipation pose and ends one step from `idle`
frame 0 (crouching moves: from and to `crouch` frame 3; air moves: from and to `jump` frame 3), so returning never pops.
Clips play in place (the game moves the character, jumps included). All clips are at 12 fps (on twos) except idle (8 fps).

## Totals

| Group | Clips (frames) | Frames |
|---|---|---|
| G1 core | idle 20 @8 fps (loop), walk 8 (loop), crouch 4, jump 8, dash 6, block 3, hit 4, victory 20 (loop) | 73 |
| G2 normals | 5L 5, 5M 7, 5H 9, 5E 10, 2L 5, 2H 9, jL 5, jH 7, throw 10 | 67 |
| G3 specials | special1 10 (Star-Head Flare), special2 10 (Fan Gust), special3 10 (Shoggoth Whistle), madness 12 | 42 |
| G4 wide | knockdown 10, horror 12, intro 22 | 44 |

24 clips, **226 frames** (the design default). Clip names in the model and sprite files: `idle walk crouch jump dash
block hit victory 5L 5M 5H 5E 2L 2H jL jH throw special1 special2 special3 madness knockdown horror intro`.

## G1 core

- **idle**: 20 frames, 8 fps, loop (2.5 s breath). Rest is the fighting stance (barrel leaning a little forward,
  tendrils raised, near wing half open). Inhale (barrel swells tall, tendrils lift, wings open, frame 8), exhale
  (barrel settles, frame 14), rest (20 = frame 0). The star-head's eyes drift. **Seam 19 → 0.**
- **walk**: 8 frames, 12 fps, loop; pose index by distance walked (one cycle ≈ 70 px). A starfish shuffle: the front
  base arms lift and reach (0–2) while the barrel rocks forward, plant (2), the back arms lift and drag (4–6), plant
  (6); the barrel bobs (low at the plants 2 and 6). **Seam 7 → 0.** Walk back = reversed.
- **crouch**: 4 frames, one-shot, then hold frame 3. The barrel squashes down (torso squash ≈ 0.72) and leans forward,
  base arms splay, tendrils drop low, wings fold: 0 dip start → 1 going down → 2 bottom (overshoot, 0.68) → 3
  **crouch hold**. Crouch-block = frame 3 + block flash + 4 px push.
- **jump**: 8 frames, one-shot, in place: rise 0–2 (0 squat squash 0.8, 1 launch stretch, base arms pointing down,
  wings sweep down, 2 rising, wings up), **peak 3** (base arms tucked up, wings spread wide, tendrils out), fall 4–5
  (wings up, base arms reaching down), land 6 (squash ≈ 0.78), 7 settle. Air frames draw the base arms below the
  anchor (in the air, the anchor stays the standing-feet point).
- **dash**: 6 frames, one-shot: 0 gather (squash, lean back), 1–3 a low skimming glide (barrel pitched forward, wings
  swept back, tendrils trailing), 4 brake (lean back, base arms dig in), 5 settle. Backdash = reversed with a lean.
- **block**: 3 frames, one-shot, hold frame 2: 0 flinch, 1–2 the near fan wing folds across the front of the barrel
  as a shield, the far wing too behind it, tendrils curl in, the star-head ducks behind the wing.
- **hit**: 4 frames, one-shot: 0 impact (barrel bent back, star-head snapped back), 1 recoil peak (tendrils flung),
  2 recover past rest, 3 nearly neutral. Hit-low / crouching hit = hit + squash; air hit = hit + rotation;
  dizzy = frame 1 + wobble; Snap Out = frame 0 + tremble; Defeat = frame 3 squashed to the puddle prop.
- **victory**: 20 frames, 12 fps, loop: proud and scholarly. The barrel stands tall, both fan wings spread wide, the
  five tendrils raised in a star, the star-head turns to look one way (5) and the other (15), nodding; seam
  **19 → 0**.

## G2 normals

| Move | Striker | Frames | poses (clip frames) | Sim frames startup / active / recovery | Strike pose |
|---|---|---|---|---|---|
| 5L | L near tendril (lash straight forward at chest height) | 5 | `{ startup: [0, 1], active: [2], recovery: [3, 4] }` | 4 / 3 / 8 | 2 |
| 5M | M near fan wing (swings from the back round to the front, edge-first; barrel twists ≈ +0.6; body step-in) | 7 | `{ startup: [0, 1, 2], active: [3], recovery: [4, 5, 6] }` | 8 / 4 / 14 | 3 |
| 5H | H front base arm (lifts high and **stamps** down and forward) | 9 | `{ startup: [0, 1, 2, 3], active: [4], recovery: [5, 6, 7, 8] }` | 13 / 5 / 20 | 4 |
| 5E | E star-head (barrel rears tall, then pitches over: an **overhead** headbutt down and forward) | 10 | `{ startup: [0, 1, 2, 3, 4], active: [5], recovery: [6, 7, 8, 9] }` | 17 / 4 / 24 | 5 |
| 2L | L near tendril, from the crouch (low jab along the floor) | 5 | `{ startup: [0, 1], active: [2], recovery: [3, 4] }` | 4 / 3 / 9 | 2 |
| 2H | H front base arm, from the crouch (low **sweep** along the floor, knockdown) | 9 | `{ startup: [0, 1, 2, 3], active: [4, 5], recovery: [6, 7, 8] }` | 12 / 6 / 22 | 4 |
| jL | L near tendril (jab down and forward in the air, overhead) | 5 | `{ startup: [0, 1], active: [2], recovery: [3, 4] }` | 4 / 6 / 8 (then hold 4 to landing) | 2 |
| jH | H base arms (the starfish base stamps down and forward in the air, front arm leading; overhead) | 7 | `{ startup: [0, 1, 2], active: [3, 4], recovery: [5, 6] }` | 11 / 8 / 10 (then hold 6 to landing) | 3 |
| throw | L near tendril grabs (with the front tendril), lifts, flings | 10 | `{ startup: [0], active: [1], recovery: [2..9] }` | 3 / 2 / 20 whiff (on a hit: the throw sequence, below) | 1 |

- 2L, 2H start from the crouch hold pose and end near it; 5x normals start and end near rest; jL, jH start and end on
  the jump peak pose.
- 2H active frame 5 is the sweep's follow-through (the toe still at reach, swept a little further).
- 5M **step-in**: the base hub slides forward in the clip on frames 2–4 (the strike pose carries it; measured below);
  the game may add a matching move of the character so the feet don't appear to slide back on recovery (see the
  measured table: "5M step").
- **Shared clips and code offsets:**
  - **2M** = 2L with the active frame held 1 frame longer (frame data 7 / 4 / 13, code) and a 16 px step-in; striker L.
  - **2E** = 5E started from the crouch (code blends crouch frame 3 → 5E frame 0; same data, 17 / 4 / 24).
  - **jM** = jL (striker L; frame data 7 / 6 / 8 in code).
  - **jE** = jH (striker H; frame data 13 / 8 / 10 in code).
- **throw** (striker L): 0 reach-ready, **1 grab** (both front tendrils reach forward, `Strike_L` at the grab point,
  chest height); on a grab, frames [2, 3, 4, 5, 6, 7, 8, 9] over 42f: 2 pull in, 3 lift (the victim hangs from
  `Strike_L`, at chest/face height), 4 hoist higher, wings open, 5 wings beat, barrel twists back, 6 swing round,
  7 swing forward, **8 fling (damage + release; the victim flies from `Strike_L`)**, 9 settle. On a whiff: frames
  0–1 then 9 (code), recovery 20. Back throw: the same clip; the code flips the victim's launch.
  Elder Thing throw reach: default 30 px.

## G3 specials and Madness

- **special1, Star-Head Flare** (↓↘→ + L/M): projectile. 10 frames. 0–3 startup: the barrel draws back and down, the
  tendrils curl in round the star-head, the star tips back (gathering light); **4 the burst**: the star-head
  thrusts forward with its flat face toward the foe, tendrils flung wide; 5 held (shudder); 6–9 recovery.
  `poses: { startup: [0, 1, 2, 3], active: [4, 5], recovery: [6, 7, 8, 9] }`; startup 14, active 4, recovery 26.
  **The five-pointed burst projectile (FX `starburst`) spawns on frame 4 at `Strike_E`** and flies forward (L slow,
  M fast, code). Strike pose (preview) 4.
- **special2, Fan Gust** (↓↙← + M): wind push, no damage, big pushback. 10 frames. 0–2 startup: both fan wings swing
  open and back, the barrel rears and twists away; **3 the gust**: both wings snap forward together (the near wing in
  front, edge toward the foe), barrel twisted into it; 4–5 a second, smaller beat (active continues); 6–9
  recovery. `poses: { startup: [0, 1, 2], active: [3, 4, 5], recovery: [6, 7, 8, 9] }`; startup 10, active 9,
  recovery 20. The wind box (code, from the stage's air FX) spawns on frame 3 in front of `Strike_M` and pushes for
  the active frames. Strike pose 3.
- **special3, Shoggoth Whistle** (→↓↘ + H): a minion. 10 frames. 0–3 startup: the barrel draws up tall, the star-head
  tips back, two tendrils lift to the mouth tubes under the star; **4–5 the whistle** (head back, tubes up, wings
  quivering open); 6–9 recovery (looks forward, settles). `poses: { startup: [0, 1, 2, 3], active: [4, 5],
  recovery: [6, 7, 8, 9] }`; startup 16, active 6, recovery 24. **The `mini-shoggoth` prop appears on frame 4,
  ≈ 120 px behind the anchor** (screen left, on the floor) and slides forward past the Elder Thing for one hit (its
  own hitbox from its sprite, × 0.8; code timeline). The caster has no hitbox. Strike pose (preview) 4.
- **madness, "The Nameless City"** (90°): striker E (`Strike_E`). 12 frames. 0–4 startup: the barrel rears tall, both
  wings fan wide, the five tendrils spread into a star round the head, the star-head tips back (eyes up to the
  sky); **5 strike pose**: the barrel pitches forward and the star-head lunges forward and down at the foe, flat,
  glaring, tendrils thrown forward; 6 still at reach (shudder); 7–11 recovery.
  `poses: { startup: [0, 1, 2, 3, 4], active: [5, 6], recovery: [7, 8, 9, 10, 11] }`; startup 18, active 6,
  recovery 24. Prop/FX: on hit, the frost overlay creeps over the screen edges (code) from the first active frame.

## G4 wide

- **knockdown**: 10 frames, one-shot (fall + lie). 0 struck (barrel bent back, head snapped back), 1–2 tipping back
  (screen left), 3 thuds down on its side/back, base arms up, 4 bounce, 5 settle, 6–9 lie (hold 9; tendrils and
  wings limp). Lies to the screen left of the anchor. Getup = reversed. Thrown = these frames on a code arc.
- **horror, "Frozen Aeons"**: 12 frames (windup + gaze). Striker L (`Strike_L`). 0–4 windup (super freeze plays over
  0–2): the barrel draws up tall, wings fan, the star-head tips forward to peer, two tendrils rise and open like a
  pair of calipers; **5 strike pose / gaze**: the barrel leans in, the near tendril (and the front tendril above it)
  reach far forward at the victim's height, the star-head leans forward staring; 6–7 held at reach (measuring,
  tendrils pinching in a little); 8–11 recovery back to the stance.
  `poses: { startup: [0, 1, 2, 3, 4], active: [5, 6, 7], recovery: [8, 9, 10, 11] }`; startup 20 (after the 36f
  freeze), active 20 (the reach-ahead gaze strike), recovery 30. Finisher beat 3 (140–220) plays frames 5–7 (and
  back 7–5, ping-pong on twos) with the **`calipers` prop held at `Strike_L`**.
- **intro**: 22 frames (≈ 1.8 s), one-shot, ends at rest (the fighting stance = idle frame 0). Thawing from the ice:
  0–3 dormant (barrel squashed low, wings wrapped round the barrel, tendrils curled tight, star-head folded down), a
  shiver on 2; 4–8 the star-head lifts and its eyes open, tendrils uncurl; 9–13 rises tall with an overshoot, both
  wings fan wide; 14–17 the star-head looks left and right; 18–21 settles into the stance (21 ≈ idle 0).

## Code-driven variants (no clips)

walk back (walk reversed), backdash (dash reversed + lean), getup (knockdown reversed), crouch-block (crouch 3),
hit-low / crouching hit (hit + squash), air hit (hit + rotation), thrown (knockdown on an arc), dizzy (hit 1 +
wobble), Snap Out (hit 0 + tremble + flash), defeat (hit 3 squashed to the puddle), 2M (2L), 2E (5E), jM (jL), jE (jH).

## Props and FX

- **starburst** (FX/glow projectile): special1 frame 4 at `Strike_E`.
- **Fan Gust wind** (code box + air streaks): special2 frame 3, in front of `Strike_M`.
- **mini-shoggoth** (claygen prop, 130 px): special3 frame 4, ≈ 120 px behind the anchor, slides forward.
- **Madness frost** (code overlay): from madness frame 5 on hit.
- Horror props: **calipers** at `Strike_L` on horror frames 5–7 (beat 3); ice block, museum shelf and label card
  are placed by the finishing-sequence timeline (`fight/horror/elderthing.js`), not by the clip.

## Hitboxes

Per the design: on each move's active frames, a box round the striker's tip point (L 36, M 48, H 60, E 72 px),
extended 40% back toward `Core`. Star-Head Flare spawns a projectile (no body hitbox); Fan Gust's box is code; Shoggoth
Whistle's is the minion's. Madness uses `Strike_E` (M size 48 unless tuned); Horror uses `Strike_L` (72).

## Sprites (rendered)

`sprites elderthing --dir .gamegen/candidates/models --angle side --dirs 1 --no-shadow`, two passes (256, then sized):

| Group | Folder | `--size` | Frame (w×h) | Anchor | heightPx | Bytes |
|---|---|---|---|---|---|---|
| G1 core | `.gamegen/candidates/sprites/elderthing/G1` | 417 | 391×417 | [196, 332] | 294 | 7,593,432 |
| G2 normals | `.gamegen/candidates/sprites/elderthing/G2` | 377 | 382×377 | [164, 319] | 293 | 6,782,466 |
| G3 specials + madness | `.gamegen/candidates/sprites/elderthing/G3` | 344 | 389×344 | [163, 318] | 293 | 4,319,261 |
| G4 knockdown, horror, intro | `.gamegen/candidates/sprites/elderthing/G4` | 366 | 575×366 | [333, 329] | 293 | 4,507,728 |

Summed per-frame alpha boxes (w × h × 4, all 226 frames): **≈72 MB** (well under the ≈100 MB budget).

## Measured at game size (heightPx 293, side sprites, px from the feet anchor, +x forward / −y up)

| Move | Frame | Striker | Tip |
|---|---|---|---|
| idle (rest) | 0 | L / M / H / E | (41, −126) / (−104, −84) / (33, 11) / (59, −194); `Core` (8, −123), `Head` (18, −248) |
| 5L | 2 | L | (167, −184) |
| 5M | 3 | M | (161, −73) — with the step-in |
| 5H | 4 | H | (134, 0) |
| 5E | 5 | E | (133, −118) |
| 2L | 2 | L | (153, −41) |
| 2H | 4 | H | (139, −3) |
| jL | 2 | L | (161, −117) |
| jH | 3 | H | (118, 27) |
| throw | 1 (grab) / 3 (lift) | L | (178, −142) / (117, −225); 4 hoist (71, −277) |
| special1 (Star-Head Flare) | 4 | E | (101, −171) — the starburst spawn point |
| special2 (Fan Gust) | 3 | M | (149, −67) — the wind box starts here |
| madness | 5 | E | (139, −114) |
| horror | 5 | L | (219, −142) — the longest reach; calipers here |

- **Body steps inside the clips** (the base hub slides; clips still end at rest): **5M ≈ 29 px** forward on frames 3–4
  (≈15 px on 2, ≈18 on 5, ≈6 on 6); 5E ≈ 23 px on 5–6; madness and horror ≈ 29 px on their active frames; throw grab
  ≈ 12 px; Fan Gust ≈ 18 px on 3 and 5; Star-Head Flare ≈ 12 px. Code may add the 5M step to the character's
  position over startup (≈ 29 px) instead, if the feet sliding back in recovery shows.
- **Pushbox:** the barrel's half-width is ≈ 60 px at game size (the base arms spread ≈ ±110 px on the floor, but
  they are low and thin). Every strike tip above ends well outside it (nearest: Star-Head Flare 101 px).
- **Feet / floor:** the near base-arm toe dips **≈ 14–16 px below the anchor** in every standing frame (the
  staging turn brings it toward the camera); walk / 5H / 2H frames with that toe lifted ≈ 8 px. Knockdown lying
  frames dip to ≈ 26 px (the barrel's near side). Air frames (jump 1–5, jH 3–4) draw the base arms up to 73 px below
  the anchor (in the air, the anchor stays the standing-feet point).
- At rest the near tendril `Strike_L` already sits at x ≈ 41 and the far tendrils spread to x ≈ 140: hitboxes must
  come from the active frames only, never from the idle pose.
- knockdown 3–9 lie to the screen left of the anchor (body ≈ 300 px long, star-head end left).

## Notes for the radial body plan

- Strikes aim at body yaw ≈ +0.6: the torso twists +y and the striker turns +y; the head counter-turns −y (≈ the
  twist, less on E moves where the star itself strikes).
- The fan wing hinges on the barrel's near side: the M swing (and Fan Gust) twists the torso ≈ +1.1 and turns the
  wing ≈ +1.45, slides the wing root out (`move` ≈ 0.1) and steps the body in 0.1; less twist leaves the wing flat
  across the barrel's front, inside the silhouette.
- Lying down (knockdown): the body turns −1.5 about x and lifts 0.13; the back tendrils and back base arms must be
  lifted (`lb(yaw, 1.1–1.6)`, `armBR` also turned +0.8 about y) or they hang through the floor.

## Balance pass (numbers the code now uses)

The balance pass tuned damage, stun, movement, AI and boxes from seeded CPU-vs-CPU runs (design/GAME_DESIGN.md, AI harness). Frame data moved by at most 3 frames per move and is listed here and in the tables above. Frame data: Star-Head Flare L 14 / 4 / 23, M 14 / 4 / 25 (recovery within 3 frames of the original).

- Normals: L 44 (hitstun 17, blockstun 13), M 76 (20 / 16), H 98 (23 / 18), 5E/2E 104 (25 / 18); 2L 36, 2M 62, 2H 94.
- 5M lurches 28 px over its startup (code motion, on top of the sprite's ≈29 px step); 5H steps in 30 px. The barrel's pokes were short.
- Starburst 70, mini shoggoth 80.
- Walk 3.8 / 3.0 px/f; dash 15f / 170 px.
