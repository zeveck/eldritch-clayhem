# Clip contract: Mi-Go, Fungus from Yuggoth

God id `migo`, 1.5 m, target `heightPx` 231. Body plan: upright winged crab (`.gamegen/clay/lib/crab.js`).
Model `.gamegen/clay/migo.model.js`; root `body` has the staging turn `[0, -0.6, 0]` (three-quarter staging).
Style: aerial, gadgets, air dash. A spindly, twitchy, buzzing fighter: small fast pincer pokes with the whole body
lunging behind them (its arms are short), a long front kick, a wing buffet that whips over its head.

**Strikers** (attach points at the tips, exported per frame in each group's sprite JSON):

| Striker | Part | Attach | Notes |
|---|---|---|---|
| L | right pincer (`armR`, near side) | `Strike_L` | grey pincer tip; the arm is short, so L strikes lunge the body |
| M | left pincer (`armL`, far side) | `Strike_M` | already leads at rest (three-quarter staging) and always stays **in front of** the body |
| H | right leg kick (`legR` + `footR`) | `Strike_H` | the middle toe claw of the right foot |
| E | right wing buffet (`wingR`) | `Strike_E` | the wing's leading finger tip; swung **in the screen plane** (`screenTurn` in crab.js): back, up, over the head and down in front: an overhead |

Also `Head` (top of the head), `Core` (centre of mass), `LeftHand` (inside the left pincer: the **brass cylinder**
prop is drawn here where a clip says so), `RightHand`, `FootR` / `FootL` (the soles' floor points, for checks).

**Conventions.** Frame numbers are clip frames, from 0. Frame data is in sim frames (60/s); each phase's clip frames
are spread evenly across that phase's sim frames, so the strike pose shows from the first active sim frame.
`poses` lists the clip frames per phase. Every move clip starts on an anticipation pose (not the idle frame) and
ends one step from `idle` frame 0. Feet (the anchor) stay put in every clip except where a step is named; clips
play in place (the game moves the Mi-Go, jumps, dashes and the Wing-Glide included).
All clips are at 12 fps (on twos) except idle (8 fps).

Totals: G1 73, G2 67, G3 42, G4 44 = **226 frames** (the design default). Clip names:
`idle walk crouch jump dash block hit victory 5L 5M 5H 5E 2L 2H jL jH throw special1 special2 special3 madness
knockdown horror intro`.

## G1 Core (73 frames)

| Clip | Frames | fps | Loop | Notes |
|---|---|---|---|---|
| idle | 20 | 8 | yes | 2.5 s breath; seam 19 → 0. Rest pose is the fighting stance (hunched, both pincers up and forward, wings raised behind). Wings flutter, head tilts, little legs twitch. |
| walk | 8 | 12 | yes | spindly high-stepping skitter; contact R 0, pass 2, contact L 4, pass 6; seam 7 → 0. Pose by distance walked: one cycle = 2 steps. **Walk back = walk reversed.** |
| crouch | 4 | 12 | no | 0 start dip, 1 going down, 2 bottom (overshoot), 3 **crouch hold** (knees folded, wings folded tight, head low). Crouch-block = frame 3 + block flash + 4 px push. Crouching hit = hit + squash. |
| jump | 8 | 12 | no | rise 0–2 (0 launch squat, wings up; 1 stretch, wings beat down; 2 rise), **peak 3** (wings spread, legs tucked), fall 4–5 (wings up, legs reaching down), land 6 (squash) – 7 (settle). **Hover / flutter:** the sim may hold frame 3, or alternate 2–3 for a wing flap. **Horror beat 5** (carried away with the cylinder) uses frame 3 with the cylinder at `LeftHand`. |
| dash | 6 | 12 | no | wing-powered skim, used for the ground dash **and the air dash**: 0 crouch back (wings up), 1 launch (wings beat back, body tips forward), 2–3 skim (body low and forward, legs trailing, wings swept), 4 brake (wings flare forward), 5 settle. The sim may hold 2–3 for a longer air dash. **Backdash = dash reversed** + code lean. |
| block | 3 | 12 | no | 0 flinch, 1 guard (both pincers crossed in front of the head, far pincer in front; near wing wraps forward), 2 guard hold (hold this frame for blockstun). |
| hit | 4 | 12 | no | 0 impact (head snapped back, wings flung up), 1 recoil peak, 2 recover, 3 nearly neutral. Snap Out = frame 0 + tremble. Air hit = hit + rotation. Defeat = frame 3, squashed down to the puddle in code. Dizzy = frame 1 + wobble. |
| victory | 20 | 12 | yes | holds the **brass cylinder** up in the left pincer (cylinder drawn at `LeftHand` on every frame), wings buzzing open, head cocked, the right pincer clacking; seam 19 → 0. |

## G2 Normals (67 frames)

Frame data: startup / active / recovery in sim frames. Startup counts up to the first active frame (that frame hits).

| Move | Clip (frames) | Striker | poses | Strike pose | Startup / active / recovery (f) | Notes |
|---|---|---|---|---|---|---|
| 5L | 5L (5) | L right pincer | startup [0, 1], active [2], recovery [3, 4] | 2 | 5 / 3 / 9 | snip: cocks the pincer back (0–1), lunges the body forward (front foot steps) and jabs at chest height (2) |
| 5M | 5M (7) | M left pincer, in front | startup [0, 1, 2], active [3], recovery [4, 5, 6] | 3 | 8 / 4 / 14 | draws the far pincer back across the chest (0–2), lunges and thrusts it forward at head-chest height |
| 5H | 5H (9) | H right leg | startup [0, 1, 2, 3], active [4, 5], recovery [6, 7, 8] | 4 | 13 / 4 / 20 | knee chambered high (1–3), body leans back, wings flare; thrust kick forward at waist height (4), held (5) |
| 5E | 5E (10) | E right wing, **overhead** | startup [0, 1, 2, 3, 4], active [5, 6], recovery [7, 8, 9] | 5 | 17 / 5 / 26 | the wing cocks low and back (0–1), sweeps up over the head (2–4) while the body lunges (front foot steps), and whips down in front of the face (5), follow-through (6). **Least readable striker: the code should add a smear arc** along the `Strike_E` path frames 3→6 |
| 2L | 2L (5) | L right pincer (low) | startup [0, 1], active [2], recovery [3, 4] | 2 | 5 / 3 / 9 | from the crouch; low pincer jab at shin height |
| 2M | on 2L | L right pincer | startup [0, 1], active [2], recovery [3, 4] | 2 | 8 / 4 / 14 | **shares 2L**: one more active frame (held), code step-in of 16 px over startup |
| 2H | 2H (9) | H right leg (low sweep) | startup [0, 1, 2, 3], active [4, 5], recovery [6, 7, 8] | 4 | 12 / 6 / 22 | from the crouch, the right leg sweeps forward along the floor, **knockdown** |
| 2E | on 5E | E right wing | as 5E | 5 | 17 / 5 / 26 | **shares 5E**, started from the crouch (code blends crouch frame 3 → 5E frame 0) |
| jL | jL (5) | L right pincer, down-forward | startup [0, 1], active [2, 3], recovery [4] | 2 | 5 / 6 / 8 (then hold 4 to landing) | overhead (jump attack); legs tucked, wings up |
| jM | on jL | L right pincer | startup [0, 1], active [2, 3], recovery [4] | 2 | 8 / 6 / 8 | **shares jL** |
| jH | jH (7) | H right leg, kicking down and forward | startup [0, 1, 2], active [3, 4], recovery [5, 6] | 3 | 11 / 6 / 10 (then hold 6 to landing) | knee tucked (1–2), stomp-kick down-forward (3); wings up |
| jE | on jH | H right leg | startup [0, 1, 2], active [3, 4], recovery [5, 6] | 3 | 14 / 8 / 12 | **shares jH**; code adds a wing-flap float (hold frame 0 for 2f) |
| Throw (L+M) | throw (10) | M left pincer (grab; both pincers close) | startup [0, 1], active [2], whiff recovery [2, 1] | 2 | 3 / 2 / 20 (whiff) | Mi-Go throw reach: the default 30 px. **On a grab:** frames [3, 4, 5, 6, 7, 8, 9] over 42f: 3 pull in (foe held at `Strike_M`, chest height), 4 wings beat, hoist to face height, 5 lift high (foe at `Strike_M` above the head), 6 swing forward and down, **7 slam (damage + release)** in front, 8–9 recover. The victim hangs from **`Strike_M`** on frames 2–7. Back throw = same clip, code flips the foe's landing side. |

## G3 Specials + Madness (42 frames)

| Move | Clip (frames) | Striker / prop | poses | Key frame | Frame data (f) | Notes |
|---|---|---|---|---|---|---|
| Brain Cylinder (↓↘→+L/M), lobbed projectile | special1 (10) | prop **brass cylinder** (projectile; its own box from its sprite) | startup [0, 1, 2, 3], active [4], recovery [5, 6, 7, 8, 9] | the cylinder is drawn **at `LeftHand` on frames 0–3**, and is **released on frame 4** from `LeftHand` as the projectile (lobbed up and forward, bounces twice; L short, M long, code) | 14 / 3 / 22 | 0 the left pincer brings the cylinder up in front; 1–2 crouches and swings it down and back (low, still in front of the body); 3 swing up; 4 flings it up-forward (pincer high in front, open); 5–9 recover |
| Wing-Glide (in air ↓↘→+H), diagonal air-dash strike | special2 (10) | H right foot (`Strike_H`) leading a dive | startup [0, 1, 2], active [3, 4, 5, 6, 7], recovery [8, 9] | strike pose 3 | 10 / 18 / 14 (then the fall) | air-only. 0–2 the wings rear up, legs coil; **3–7 the dive**: body tipped head-forward, the right leg thrust down-forward, wings swept back, a 4-frame flutter loop 3–6 (seam **6 → 3**, the sim may repeat it), 7 last dive frame; 8–9 pull up, wings open. The game moves the Mi-Go diagonally down-forward during active. The anchor stays the standing-feet point; the dive is drawn above it. |
| Spore Cloud (↓↙←+M), lingering trap | special3 (10) | code **spore puff** (fx glow), cloud | startup [0, 1, 2, 3], active [4, 5], recovery [6, 7, 8, 9] | **the cloud spawns on frame 4**, at `Head` + 60 px forward, then drifts to ≈ 140 px in front and lingers (code) | 14 / 4 / 22 | 0–2 hunches, wings raised, head shivering (spore pumping); 3 rears; 4 head and chest thrust forward, wings clap forward: the puff; 5 hold; 6–9 settle |
| Madness: Whispers in Darkness (270°) | madness (12) | M left pincer (with L beside it) | startup [0, 1, 2, 3, 4, 5], active [6, 7], recovery [8, 9, 10, 11] | 6 | 18 / 6 / 26 | 0–3 the wings buzz (alternating raised / flicked, a vibrating blur), head cocked, listening; 4–5 both pincers to the head, gathering; **6 lunge, both pincers snap forward at the foe's head height**; 7 still at reach (clack); 8–11 recover. Static overlay in code from frame 6 on hit. |

## G4 Wide (44 frames)

| Clip | Frames | fps | Notes |
|---|---|---|---|
| knockdown | 10 | 12 | 0 impact, 1–3 flung back, wings flailing, 4 hits the floor (on its back), 5 bounce, 6–7 settle, 8–9 lie (hold 9). Falls backward (screen left of the anchor); the anchor stays at the feet. **Getup = knockdown reversed** (9 → 0). **Thrown** = knockdown frames on a code arc. |
| horror | 12 | 12 | "The Journey to Yuggoth". startup [0, 1, 2, 3, 4, 5] = 40f (the 36f super freeze plays 0–4, then 5), active [6, 7, 8] = 20f gaze reach, recovery [9, 10, 11] = 30f. **Strike pose 6**: striker M (left pincer, open, reaching far forward at the foe's head height, the body lunging like 5M; the right pincer beside it). 0–1 rears up, wings spread high; 2–4 pincers to its own head, head bowed, buzzing (gathering); 5 head snaps up; 6 reach; 7–8 snips (still at reach). The finishing sequence (`fight/horror/migo.js`) plays frames 0–8 in beat 2 (60–120) under the spotlight; beat 5 (280–360) uses **jump frame 3** with the cylinder at `LeftHand`, flown up and away by code. |
| intro | 22 | 12 | ≈1.8 s one-shot: 0–7 hovers down from above (drawn above the anchor, legs dangling, wings beating: alternate up / down strokes), 8 touchdown (squash), 9 settle, 10–13 straightens and cocks its head (antennae twitch), 14–17 clacks both pincers (open / shut twice), 18–21 settles into the fighting stance (frame 21 ≈ idle 0). |

## Code-driven variants (no clips)

walk back (walk reversed), backdash (dash reversed + lean), air dash (dash, 2–3 held), getup (knockdown reversed),
crouch-block (crouch 3), hit-low / crouching hit (hit + squash), air hit (hit + rotation), thrown (knockdown on an
arc), dizzy (hit 1 + wobble), Snap Out (hit 0 + tremble + flash), defeat (hit 3 squashed to the puddle), 2M (2L),
2E (5E), jM (jL), jE (jH), hover (jump 3 held / 2–3 flap).

## Props and FX

- **brass cylinder** (claygen prop, 120 px, `game/assets/props/cylinder`): drawn at `LeftHand` on special1 frames
  0–3 and released as the projectile on frame 4; at `LeftHand` on every victory frame; Horror beat 4 places it by
  the timeline, beat 5 carries it at `LeftHand` on jump frame 3.
- **Spore puff** (fx glow, code): spawns at special3 frame 4, `Head` + 60 px forward, drifts forward and lingers.
- **Madness static** (code overlay): from madness frame 6 on hit.
- **5E smear** (code): an arc along `Strike_E` from 5E frame 3 to 6 (the wing buffet reads weakest).

## Sprites (rendered)

`sprites migo --dir .gamegen/candidates/models --angle side --dirs 1 --no-shadow`, two passes (256, then sized):

| Group | Folder | `--size` | Frame (w×h) | Anchor | heightPx | Bytes |
|---|---|---|---|---|---|---|
| G1 core | `.gamegen/candidates/sprites/migo/G1` | 284 | 341×284 | [174, 264] | 231 | 3,438,989 |
| G2 normals | `.gamegen/candidates/sprites/migo/G2` | 290 | 295×290 | [140, 267] | 231 | 3,063,381 |
| G3 specials + madness | `.gamegen/candidates/sprites/migo/G3` | 286 | 321×286 | [160, 270] | 231 | 1,973,888 |
| G4 knockdown, horror, intro | `.gamegen/candidates/sprites/migo/G4` | 332 | 453×332 | [291, 297] | 231 | 2,044,032 |

Summed per-frame alpha boxes (w × h × 4, all 226 frames, game size): **≈ 36 MB** (G1 12.3, G2 10.0, G3 6.7, G4 ≈ 6.5).

## Measured at game size (heightPx 231, side sprites, px from the feet anchor, +x forward / −y up)

| Move | Frame | Striker | Tip |
|---|---|---|---|
| idle (rest) | 0 | L / M / H / E | (46, −137) / (80, −136) / (3, 5) / (−107, −179) |
| 5L | 2 | L | (120, −120) |
| 5M | 3 | M | (139, −98) |
| 5H | 4 | H | (91, −94) — the leg is the reach limit (≈ 92 px even with the lean-back) |
| 5E | 5 | E | (134, −122); path for the smear: f2 (−57, −229), f3 (36, −235), f4 (102, −186), f5 (134, −122), f6 (127, −101) |
| 2L | 2 | L | (90, −59) |
| 2H | 4 | H | (96, 6) |
| jL | 2 | L | (113, −128) |
| jH | 3 | H | (85, −65) |
| throw | 2 / 5 / 7 | M (victim) | (134, −116) grab / (−5, −232) overhead / (110, −69) slam |
| special1 (Brain Cylinder) | 0 / 4 | `LeftHand` | (67, −160) holding / (82, −186) release |
| special2 (Wing-Glide) | 3 | H | (64, −58) |
| special3 (Spore Cloud) | 4 | `Head` | (88, −172) (the cloud spawns 60 px ahead of this) |
| madness | 6 | M / L | (144, −124) / (128, −119) |
| horror | 6 | M | (147, −114) |
| victory / jump 3 | 0 / 3 | `LeftHand` (cylinder) | (56, −184) / (70, −163) |

- Idle `Core` (4, −121), `Head` (15, −209).
- **Body half-width** (pushbox): the thorax and abdomen span ≈ −32 … +45 px about the anchor; a pushbox half-width
  of **≈ 40 px** keeps every grounded strike tip outside it (shortest: 2L 90, 5H 91).
- At rest the far (left) pincer M already leads at x ≈ 80 (three-quarter staging), so hitboxes must come from the
  active frames only, never the idle pose.
- **Feet:** in side view the near foot's ground edge sits ≈ 5–6 px below the anchor on standing frames (the staging);
  the 2H sweep foot ≈ 12 px; knockdown lying frames (4–9) ≈ 21–24 px (the near wing and shoulder, lying toward
  the camera). Air clips (jL, jH, special2) draw the feet 24–45 px above the anchor.
- knockdown 4–9 lie to the screen-left of the anchor (body ≈ 235 px long, x −276 … −38, head end left).
- Lunges: 5L, 5M, 5E, throw, madness and horror step the **front (left) foot** forward ≈ 45 px on their strike
  frames; the rear (right) foot stays on the anchor point. 5H, 2H stand on the left foot (no slide).

## Animation notes (for the other crab-plan work)

- `lib/crab.js` gained `plantCrab` (keeps the chosen feet planted as the legs swing/bend, lifts the body if a foot
  would sink), `crabKnees` (digitigrade crouch: −k, +2k, −k on the three bones), and `screenTurn` (a part turn that
  swings it in the sprite's plane through its parents' turns). The model resolves `sw` shorthands with them.
- The near (right) wing sits in front of the head from the sprite camera: raised past ≈ 0.45 rad it hides the face,
  so everyday poses cap it there and the far wing carries the big raises; only the 5E buffet swings it over.

## Balance pass (numbers the code now uses)

The balance pass tuned damage, stun, movement, AI and boxes from seeded CPU-vs-CPU runs (design/GAME_DESIGN.md, AI harness). Frame data moved by at most 3 frames per move and is listed here and in the tables above. No frame data changed.

- Normals: L 52 (hitstun 17, blockstun 13), M 78 (20 / 16), H 86 (21 / 16); 2L 40, 2M 60, 2H 84.
- Lunges (code motion over startup): 5L and 2L 20 px, 5M 28 px, 2M 28 px. The pokes were short.
- Spore cloud life 140 (was 240); Wing-Glide (air dive) 70 (was 80), chip 7.
- Walk 4.0 / 3.4 px/f; dash 14f / 170 px.
- AI: spores 2+level/2 % of decisions in range (was 5+level).
