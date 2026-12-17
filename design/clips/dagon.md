# Clip contract: Father Dagon, Deep One patriarch

Model `.gamegen/clay/dagon.model.js`, body plan biped (`.gamegen/clay/lib/biped.js`). God id `dagon`.
Height 2.0 m, target `heightPx` 308. Root `body` rest turn `[0, -0.6, 0]` (three-quarter staging).
Style: rushdown brawler with a swim-dash. Rest pose = the fighting stance (stooped forward, webbed hands by the
knees, thick fish tail lying on the floor behind him).

**Strikers** (attach points at the tips, exported per frame in each group's sprite JSON):

| Striker | Part | Attach | Notes |
|---|---|---|---|
| L | right webbed hand (`armR`, near side, bend 3) | `Strike_L` | below the claw tips; cream claws + coral webbing light the tip |
| M | left webbed hand (`armL`, far side, bend 3) | `Strike_M` | always swings **in front of** the body |
| H | fish tail (`tail`, bend 3) | `Strike_H` | the coral tail fan. At rest it lies on the floor behind him (tip ≈ −207 px): every H strike **spins** him round (face to the camera first) so the tail whips round to the front |
| E | fin crest (`crest` on `head`, bend 3) | `Strike_E` | forehead tip of the crest: the headbutt |

Also `Head` (top of the head), `Core` (centre of mass) and `RightHand` / `LeftHand` (palms; the throw victim hangs
from `RightHand`).

**Conventions.** Frame numbers are clip frames, from 0. Frame data is in sim frames (60/s); each phase's clip frames
are spread evenly across that phase's sim frames, so the strike pose shows from the first active sim frame.
`poses` lists the clip frames per phase. Every move clip starts on an anticipation pose (not the idle frame) and
ends one step from `idle` frame 0. Feet (the anchor) stay put except where a step is named; clips play in place (the
game moves Dagon, jumps and the swim-dash included).

**Spins.** 5H, 2H and jH turn the whole `body` a full turn about y (−2π over the clip, face toward the camera first,
then the back), ending on the rest turn, so the clip still closes on idle. The feet shuffle round the anchor.

Totals: G1 73, G2 67, G3 42, G4 44 = **226 frames** (the design default).

## G1 Core (73 frames)

| Clip | Frames | fps | Loop | Notes |
|---|---|---|---|---|
| idle | 20 | 8 | yes | 2.5 s breath through the chest (squash 1.02), the tail and crest stir; seam 19 → 0. |
| walk | 8 | 12 | yes | stooped frog lope, knuckles swinging; contact R 0, pass 2, contact L 4, pass 6; seam 7 → 0. Pose by distance walked (one cycle = 2 steps). **Walk back = walk reversed.** The tail drags. |
| crouch | 4 | 12 | no | 0 dip, 1 going down, 2 bottom (overshoot, squash), 3 **crouch hold** (frog squat, hands on the floor in front). Crouch-block = frame 3 + flash + 4 px push. |
| jump | 8 | 12 | no | rise 0–2 (0 frog squat, 1 launch stretch, 2 rising, legs trailing), **peak 3** (tucked, arms spread like a swimmer), fall 4–5, land 6 (squash) – 7 (settle). |
| dash | 6 | 12 | no | **swim-dash**: 0 crouch back, 1 dives forward almost flat (arms swept back along the body like a swimmer, tail streaming), 2–3 glide (an arm stroke), 4 plants and brakes, 5 settle. In place. **Backdash = dash reversed** + code lean. |
| block | 3 | 12 | no | 0 flinch, 1 guard (both forearms crossed in front of the face, the far left arm in front), 2 guard hold (hold for blockstun). |
| hit | 4 | 12 | no | 0 impact (head snapped back, mouth up), 1 recoil peak, 2 recover, 3 nearly neutral. Snap Out = frame 0 + tremble. Air hit = hit + rotation. Defeat = frame 3, squashed to the puddle in code. Dizzy = frame 1 + wobble. |
| victory | 20 | 12 | yes | the patriarch gloats: chest puffed, both webbed hands raised, croaking with the head thrown back, tail fan swishing (two alternating croaks, 0 and 10); seam 19 → 0. |

## G2 Normals (67 frames)

Startup counts up to the first active frame (that frame hits).

| Move | Clip (frames) | Striker | poses | Strike pose | Startup / active / recovery (f) | Notes |
|---|---|---|---|---|---|---|
| 5L | 5L (5) | L right hand | startup [0, 1], active [2], recovery [3, 4] | 2 | 4 / 3 / 9 | quick webbed-hand jab at chest height |
| 5M | 5M (7) | M left hand, in front | startup [0, 1, 2], active [3], recovery [4, 5, 6] | 3 | 8 / 3 / 14 | far hand winds back, hooks round in front of the belly, claws raking forward |
| 5H | 5H (9) | H tail (spin) | startup [0, 1, 2, 3], active [4, 5], recovery [6, 7, 8] | 4 | 13 / 4 / 25 | 0 wind-up (turns the other way, crouches), 1–3 spins face-first toward the camera, 4 back half to the camera, tail whipped round level at hip height in front, 5 follow-through (tail still out, sweeping toward the camera), 6–8 completes the turn and settles |
| 5E | 5E (10) | E crest (headbutt) | startup [0, 1, 2, 3], active [4, 5], recovery [6, 7, 8, 9] | 4 | 16 / 5 / 24 | **long poke**: rears back (0–1), lunge step (2–3), drives the crest forward head-first with the body tilted into it (4), held (5), gathers back by 8–9 |
| 2L | 2L (5) | L right hand (low) | startup [0, 1], active [2], recovery [3, 4] | 2 | 4 / 3 / 9 | from the crouch; low claw poke along the floor |
| 2M | on 2L | L right hand | startup [0, 1], active [2], recovery [3, 4] | 2 | 7 / 4 / 14 | **shares 2L**: one more active frame (held), code step-in of 16 px over startup |
| 2H | 2H (9) | H tail (low spin sweep) | startup [0, 1, 2, 3], active [4, 5], recovery [6, 7, 8] | 4 | 12 / 4 / 24 | crouched spin, the tail sweeps along the floor in front; **knockdown** |
| 2E | on 5E | E crest | as 5E | 4 | 16 / 5 / 24 | **shares 5E**, started from the crouch (code blends crouch frame 3 → 5E frame 0) |
| jL | jL (5) | L right hand | startup [0, 1], active [2, 3], recovery [4] | 2 | 5 / 6 / 8 (then hold 4 to landing) | overhead (jump attack): claw swipe down and forward; legs tucked |
| jM | on jL | L right hand | startup [0, 1], active [2, 3], recovery [4] | 2 | 7 / 6 / 8 | **shares jL** |
| jH | jH (7) | H tail (air spin) | startup [0, 1, 2], active [3, 4], recovery [5, 6] | 3 | 11 / 6 / 10 (then hold 6 to landing) | spins in the air, the tail whips round in front and down |
| jE | on jH | H tail | startup [0, 1, 2], active [3, 4], recovery [5, 6] | 3 | 13 / 8 / 12 | **shares jH**; code holds frame 0 for 2f |
| Throw (L+M) | throw (10) | L right hand (grab) | startup [0, 1], active [2], whiff recovery [1, 0] | 2 | 3 / 2 / 20 (whiff) | throw reach 30 px (default). **On a grab:** frames [3, 4, 5, 6, 7, 8, 9] over 42f: 3 hoists the foe up (held at `RightHand`: frame 3 (99, −295), 4 (49, −324) overhead, 5 (163, −242) at face height), 4 rears the head back, **5 crest headbutt (damage)**, 6 hurls the foe forward (release), 7 follow-through, 8–9 recover. Back throw = same clip, code flips the foe's landing side. |

## G3 Specials + Madness (42 frames)

| Move | Clip (frames) | Striker / prop | poses | Key frame | Frame data (f) | Notes |
|---|---|---|---|---|---|---|
| Innsmouth Surge (↓↘→+H) | special1 (10) | L right hand (punch; box at `Strike_L`, H size 60) + prop **clay wave** under him | startup [0, 1, 2], active [3, 4, 5, 6, 7], recovery [8, 9] | strike pose 3; **wave appears on frame 2** under his feet | 12 / 20 / 20 | 0–1 crouch, arms back; 2 the wave rises under him (lifted); 3–7 rides the crest (body lifted, surfing crouch) with the right fist driven forward, a 2-pose ride cycle 4 ↔ 5, 6 ↔ 7 (seam 7 → 4 if the sim stretches it); 8 hops down (squash), 9 settle. The game moves him forward over active. |
| Esoteric Order (↓↙←+M), trap | special2 (10) | prop **Deep One head ×3** popping from **puddles** | startup [0, 1, 2, 3], active [4, 5], recovery [6, 7, 8, 9] | **heads appear on frame 4**, at ≈ 120 / 220 / 320 px in front of the anchor (code) | 14 / 6 / 24 | 0–1 raises both webbed hands, head back (the patriarch's call); 2–3 drops to a squat; 4 both palms slap the floor (puddles + heads pop); 5 hold; 6–9 rises and settles. |
| Shoal Slap (↓↘→+L), projectile | special3 (10) | prop **fish** ×3, spawned at the slapping hand | startup [0, 1], active [2, 3, 4], recovery [5, 6, 7, 8, 9] | fish 1 on frame 2 at `Strike_L`, fish 2 on frame 3 at `Strike_M`, fish 3 on frame 4 at `Strike_L` | 10 / 18 / 20 | 0–1 winds the right hand back; 2 right slap forward; 3 left slap in front; 4 right slap again; 5 hold; 6–9 settle. One fish every 6f. |
| Madness: The Innsmouth Look (90°) | madness (12) | E crest / face (lunging stare) | startup [0, 1, 2, 3, 4, 5], active [6, 7], recovery [8, 9, 10, 11] | 6 | 18 / 5 / 28 | rears up, arms wide, mouth agape (0–3), coils down (4–5), lunges face-first, eyes bulging, crest forward (6), held stare (7), recovers; fish-eye overlay in code from frame 6 on hit |

## G4 Wide (44 frames)

| Clip | Frames | fps | Notes |
|---|---|---|---|
| knockdown | 10 | 12 | 0 impact, 1–3 flung back and falling, 4 hits the floor, 5 bounce, 6–7 settle, 8–9 lie (hold 9). Falls backward (screen left of the anchor); the anchor stays at the feet. **Getup = knockdown reversed** (9 → 0). **Thrown** = knockdown frames on a code arc. |
| horror | 12 | 12 | "Y'ha-nthlei". startup [0, 1, 2, 3, 4, 5] = 40f (the 36f super freeze plays 0–4, then 5), active [6, 7, 8] = 20f gaze reach, recovery [9, 10, 11] = 30f. **Strike pose 6**: striker M (the far left webbed hand, open, reaching far in front, the body lunging, eyes on the foe). 0–1 rears up, arms spread; 2–4 coils low, hands drawn in; 5 head snaps up; 6 reach. The finishing sequence (`fight/horror/dagon.js`) plays frames 0–8 in beat 3 (120–200). |
| intro | 22 | 12 | ≈1.8 s one-shot: 0–4 crouched low and curled (just surfaced), 5–9 rises, 10–13 shakes the water off (head and tail whip side to side), 14–17 croaks, arms spread, 18–21 settles into the fighting stance (frame 21 ≈ idle 0). |

## Code-driven variants (no clips)

walk back (walk reversed), backdash (dash reversed + lean), getup (knockdown reversed), crouch-block (crouch 3),
hit-low / crouching hit (hit + squash), air hit (hit + rotation), thrown (knockdown on an arc), dizzy (hit 1 + wobble),
Snap Out (hit 0 + tremble + flash), defeat (hit 3 squashed to the puddle), 2M (2L), 2E (5E), jM (jL), jE (jH).

## Props and FX

- **clay wave** (prop-wave, 350 px): appears at special1 frame 2 under Dagon's feet, rides with him to frame 7, sinks on 8.
- **Deep One head** ×3 (prop-deep-one-head, 100 px) on **puddles** (prop-puddle): pop at special2 frame 4, 120 / 220 / 320 px ahead.
- **fish** (prop-fish, 60 px): special3 frames 2, 3, 4 at the slapping hand (`Strike_L`, `Strike_M`, `Strike_L`).
- **Madness fish-eye** (code overlay): from madness frame 6 on hit.
- Horror props (clay eyes, Deep One head) are placed by the finishing-sequence timeline, not by the clip.

## Sprites (rendered)

`sprites dagon --dir .gamegen/candidates/models --angle side --dirs 1 --no-shadow`, two passes (256, then sized):

| Group | Folder | `--size` | Frame (w×h) | Anchor | heightPx | Bytes |
|---|---|---|---|---|---|---|
| G1 core | `.gamegen/candidates/sprites/dagon/G1` | 424 | 607×424 | [258, 392] | 309 | 8,087,478 |
| G2 normals | `.gamegen/candidates/sprites/dagon/G2` | 458 | 561×458 | [279, 413] | 307 | 7,282,261 |
| G3 specials + madness | `.gamegen/candidates/sprites/dagon/G3` | 426 | 530×426 | [253, 392] | 308 | 4,700,069 |
| G4 knockdown, horror, intro | `.gamegen/candidates/sprites/dagon/G4` | 451 | 681×451 | [374, 419] | 308 | 4,732,745 |

Summed per-frame alpha boxes (w × h × 4, alpha > 8): G1 33.0 + G2 28.8 + G3 18.7 + G4 18.3 = **≈ 98.8 MB** decoded
(≈ 106 MB with the packer's 7%: under the 110 MB gate at store 1.0, but close; idle/victory are the biggest loops).

## Measured at game size (heightPx 308, side sprites, px from the feet anchor, +x forward / −y up)

| Move | Frame | Striker | Tip |
|---|---|---|---|
| idle (rest) | 0 | L / M / H / E | (44, −26) / (115, −38) / (−208, −68) / (61, −290) |
| 5L | 2 | L | (221, −204) |
| 5M | 3 | M | (243, −179) |
| 5H | 4 | H | (252, −144) — tail whipped round in front |
| 5E | 4 | E | (215, −124); the crest's front edge reaches x ≈ 243 |
| 2L | 2 | L | (208, −2) |
| 2H | 4 | H | (250, −78) (the fan's lower edge sweeps the floor) |
| jL | 2 | L | (191, −124) |
| jH | 3 | H | (245, −77) |
| throw | 2 | L | (213, −179) |
| special1 (Innsmouth Surge) | 3 | L | (253, −147) (lifted ≈ 19 px on the wave) |
| special3 (Shoal Slap) | 2 / 3 / 4 | L / M / L | (224, −231) / (217, −240) / (228, −234) |
| madness | 6 | E | (196, −206) (both hands flung wide to x ≈ 234–248) |
| horror | 6 | M | (283, −196) — the longest |

- Idle `Core` (8, −166), `Head` (49, −273). Standing height ≈ 303 px to the crest tips.
- **Body half-width:** the torso spans ≈ −55 … +66 px about the anchor at chest height (belly front ≈ +66, the
  hanging far hand reaches +120 at knee height). Suggested standing pushbox half-width **≈ 55 px** (centre ≈ +5).
  Every strike tip above is ≥ 190 px ahead, well outside it.
- At rest the far (left) hand already hangs forward at x ≈ 115 (three-quarter staging), and the tail lies behind to
  x ≈ −208: hitboxes come from the active frames only, never the idle pose.
- **Floor:** the near foot's ground edge sits ≈ 12 px below the anchor on standing frames. Spins that point the tail
  toward the camera (2H 4–6, 5H 6) draw the tail fan up to ≈ 33 px below the anchor (it lies on the near floor,
  perspective, not a fault); crouch ≈ 19, special1 0–1 ≈ 22. Air clips (jL, jH) keep the standing anchor; their feet
  draw 34–64 px above it.
- knockdown 4–9 lie to the screen-left of the anchor (body ≈ 350 px long, head end left); the tail curls up toward
  the camera beside the feet.
- **The spin strikes (5H, 2H, jH)** turn him a full turn: on frames 1–2 he faces the camera and on 6 he shows his
  back (dorsal crest); the hurtbox code should take the per-frame alpha (the frame is narrow on 1 and 6).
- The H tip point `Strike_H` sits at the top of the tail fan; the fan's lower edge is ≈ 60 px lower on 2H.

## Balance pass (numbers the code now uses)

The balance pass tuned damage, stun, movement, AI and boxes from seeded CPU-vs-CPU runs (design/GAME_DESIGN.md, AI harness). Frame data moved by at most 3 frames per move and is listed here and in the tables above. Frame data: 5H 13 / 4 / 25 (within 3 frames of the original).

- Normals: L 42, M 56, H 72, 5E/2E 76; 5H 62 (hitstun 18); 2L 38; 2M 52 with a 28 px lurch (was 16 px); 2H 70.
- Innsmouth Surge (236H) 72, chip 8.
- Deep One heads (Esoteric Order): life 60, arm 8, 30 damage, chip 4, hitstun 18, blockstun 10, Dread 3, no launch or knockdown.
- Walk 3.1 / 2.6 px/f (was 3.4 / 2.8).
- AI: Esoteric Order on a knocked-down foe 15+3×level % (was 30+5×level).
