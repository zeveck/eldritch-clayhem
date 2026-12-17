# Clip contract: Nyarlathotep, the Crawling Chaos

Model `.gamegen/clay/nyarlathotep.model.js`, body plan biped (`.gamegen/clay/lib/biped.js`; legs have 3 bones,
`plantBody` geometry carries `bones: 3`). Height 2.0 m, target `heightPx` 308. Root `body` rest turn `[0, -0.6, 0]`
(three-quarter staging). Trickster: fast normals, a teleport, a parry, a projectile.

**Strikers** (attach points at the tips, exported per frame in each group's sprite JSON):

| Striker | Part | Attach | Notes |
|---|---|---|---|
| L | right hand (`armR`, near side, bend 3) | `Strike_L` | middle finger tip; long black claws, gold bracer |
| M | left hand (`armL`, far side, raised guard, bend 3) | `Strike_M` | middle finger tip; always swings **in front of** the body |
| H | right leg kick (`legR`, the rear/near leg, bend 3; `footR` toe) | `Strike_H` | the robe's front flap `robeR` bends forward with the kick so the leg shows |
| E | shadow tendril (`tendril`, from between the shoulders, bend 3) | `Strike_E` | arches back and up at rest; whips over the head and down in front |

Also `Head` (top of the nemes), `Core` (centre of mass), `RightHand` and `LeftHand` (palms: props and the victim of
the throw) on every frame.

**Eyes.** The three red eyes are beads hidden in the face; a pose with `eyes: { move: [0, 0, 0.045] }` (`eyesOn`)
shows them. They show on every attack frame from the first startup frame to the end of the active frames (and
through a throw), in the specials, Madness, Horror, `walkoff`, victory and the intro's flash (frames 11–18); in special1 they flash on 0–2 and 6–7. Idle,
walk, crouch, jump, dash, block, hit and knockdown are faceless.

**Conventions.** Frame numbers are clip frames, from 0. Frame data is in sim frames (60/s); each phase's clip frames
are spread evenly across that phase's sim frames, so the strike pose shows from the first active sim frame.
`poses` lists the clip frames per phase. Every move clip starts on an anticipation pose (not the idle frame) and
ends one step from `idle` frame 0, so returning to idle never pops. Feet (the anchor) stay put in every clip except
where a step is named; clips play in place (the game moves the character, jumps and the teleport included).

Totals: G1 73, G2 67, G3 42, G4 44 + `walkoff` 8 = **234 frames** (≤ 240; `walkoff` is the one extra clip, for
the Horror finisher's beat 4).

## G1 Core (73 frames)

| Clip | Frames | fps | Loop | Notes |
|---|---|---|---|---|
| idle | 20 | 8 | yes | 2.5 s breath; seam 19 → 0. Rest pose is the fighting stance: tall and narrow, left foot forward, near (right) hand low and forward with claws open, far (left) hand raised in guard, tendril arched back and up. Faceless. |
| walk | 8 | 12 | yes | a gliding stalk, robe swaying; contact L-forward 0, pass 2, contact R-forward 4, pass 6; seam 7 → 0. Pose by distance walked: one cycle = 2 steps. **Walk back = walk reversed.** |
| crouch | 4 | 12 | no | 0 start dip, 1 going down, 2 bottom (overshoot), 3 **crouch hold**. Crouch-block = frame 3 + block flash + 4 px push. Crouching hit = hit + squash. |
| jump | 8 | 12 | no | rise 0–2 (0 launch squat, 1 stretch, 2 rise, robe streaming), **peak 3** (legs tucked under the robe), fall 4–5, land 6 (squash) – 7 (settle). |
| dash | 6 | 12 | no | 0 lean back, 1 launch (a low forward glide, the tendril streaming back), 2–3 glide, 4 brake, 5 settle. **Backdash = dash reversed** + code lean. |
| block | 3 | 12 | no | 0 flinch, 1 guard (both forearms raised and crossed before the face, the tendril curling over the head), 2 guard hold (held for blockstun). |
| hit | 4 | 12 | no | 0 impact (head snapped back), 1 recoil peak, 2 recover, 3 nearly neutral. Snap Out = frame 0 + tremble. Air hit = hit + rotation. Defeat = frame 3, squashed down to the puddle in code. Dizzy = frame 1 + wobble. |
| victory | 20 | 12 | yes | eyes on; stands tall, chin up, the near hand raised palm-up as if offering the world, the far hand at the chest, the tendril curling slowly overhead; a slow mocking bow-and-rise sway; seam 19 → 0. |

## G2 Normals (67 frames)

Frame data: startup / active / recovery in sim frames. Startup counts up to the first active frame (that frame hits).

| Move | Clip (frames) | Striker | poses | Strike pose | Startup / active / recovery (f) | Notes |
|---|---|---|---|---|---|---|
| 5L | 5L (5) | L right hand | startup [0, 1], active [2], recovery [3, 4] | 2 | 4 / 3 / 9 | claw jab: hand draws back (0–1), stabs straight forward at chest height (2) |
| 5M | 5M (7) | M left hand, swings in front | startup [0, 1, 2], active [3], recovery [4, 5, 6] | 3 | 8 / 3 / 15 | backhand rake: the raised far hand winds over the shoulder (1–2) and rakes forward across the front of the body at face height (3) |
| 5H | 5H (9) | H right leg kick | startup [0, 1, 2, 3], active [4, 5], recovery [6, 7, 8] | 4 | 12 / 4 / 20 | knee chambers under the robe (1–3), the robe flap opens; a straight thrust kick at waist height (4), held (5), foot back down (6–8) |
| 5E | 5E (10) | E shadow tendril | startup [0, 1, 2, 3], active [4, 5], recovery [6, 7, 8, 9] | 4 | 18 / 5 / 26 | **overhead long lash** (Nyarlathotep's wild normal): the tendril rears high behind (0–2), whips over the head (3) and lashes down far in front (4–5); the body leans into it |
| 2L | 2L (5) | L right hand (low) | startup [0, 1], active [2], recovery [3, 4] | 2 | 4 / 3 / 9 | from the crouch; low claw poke at shin height |
| 2M | on 2L | L right hand | startup [0, 1], active [2], recovery [3, 4] | 2 | 7 / 4 / 14 | **shares 2L**: one more active frame (held), code step-in of 16 px over startup |
| 2H | 2H (9) | H right leg (low sweep) | startup [0, 1, 2, 3], active [4, 5], recovery [6, 7, 8] | 4 | 12 / 4 / 22 | crouched, the rear leg sweeps forward along the floor; **knockdown** |
| 2E | on 5E | E tendril | as 5E | 4 | 18 / 5 / 26 | **shares 5E**, started from the crouch (code blends crouch frame 3 → 5E frame 0) |
| jL | jL (5) | L right hand | startup [0, 1], active [2, 3], recovery [4] | 2 | 4 / 6 / 8 (then hold 4 to landing) | overhead (jump attack); claw swipe down and forward; legs tucked |
| jM | on jL | L right hand | startup [0, 1], active [2, 3], recovery [4] | 2 | 7 / 6 / 8 | **shares jL** |
| jH | jH (7) | H right leg, diagonal down-kick | startup [0, 1, 2], active [3, 4], recovery [5, 6] | 3 | 11 / 6 / 10 (then hold 6 to landing) | knee tucked (1–2), the foot drives down and forward (3–4) |
| jE | on jH | H right leg | startup [0, 1, 2], active [3, 4], recovery [5, 6] | 3 | 13 / 8 / 12 | **shares jH**; code adds a float (hold frame 0 for 2f) |
| Throw (L+M) | throw (10) | L right hand (grab) | startup [0, 1], active [2], whiff recovery [2, 1] | 2 | 3 / 2 / 20 (whiff) | throw reach 30 px (default). **On a grab:** frames [3, 4, 5, 6, 7, 8, 9] over 42f: 3 lift by the throat (foe held at `Strike_L`, chest/face height), 4 hoisted high, 5 the tendril coils over, 6 the far hand claws the foe's face (eyes blaze), **7 flung down in front (damage + release)**, 8–9 recover. The victim hangs from `RightHand` (`Strike_L` for the grip point). Back throw = same clip, code flips the foe's landing side. |

## G3 Specials + Madness (42 frames)

| Move | Clip (frames) | Striker / prop | poses | Key frame | Frame data (f) | Notes |
|---|---|---|---|---|---|---|
| Black Pharaoh's Step (↓↙←+L/M/H), teleport | special1 (10) | none (no hitbox) | startup [0, 1, 2], vanish [3, 4, 5], recovery [6, 7, 8, 9] | **vanish frame 4** (the code moves him on this frame) | 10 / 12 (invulnerable, not drawn after 4) / 13 (balance pass: was 16) | 0 a twirl of the robe, 1–2 he sinks into himself: arms wrapped over the chest, head bowed, tendril curling round, 3 wrapped tight (squashed low); code fades alpha out over 3–4, teleports (behind / in front / above per button) on 4, fades back in over 5; 5 still wrapped, 6–7 unfurls (arms flung out, eyes flash), 8–9 settles. L/M/H versions share the clip (code: destination). |
| Thousand Masks (↓↘→+M), parry + counter | special2 (10) | prop **mask**: appears at `LeftHand` on frame 1 (held before the face); on the counter it rides `Strike_M` | startup [0, 1], parry [2, 3, 4] (held), whiff recovery [7, 8, 9]; **on a parry:** [5, 6, 7, 8, 9] | parry stance 2; **counter strike pose 5** | startup 5 / parry 20 / whiff recovery 22; counter: 6f to frame 5 (active 4f on 5), recovery 18 | 0–1 the far hand lifts the mask before the face (the mask hides the face, eyes behind it), 2–4 stance, still, the near hand low and open; on a parry 5 the mask hand thrusts forward at face height (striker M, in front), 6 held, 7–9 settle. The mask prop vanishes on frame 7. |
| Shining Trapezohedron (↓↘→+L), projectile | special3 (10) | prop **trapezohedron** at `RightHand` from frame 2 (hovering over the raised palm); the projectile spawns on frame 4 at `Strike_L` | startup [0, 1, 2, 3], active [4, 5], recovery [6, 7, 8, 9] | **projectile spawns on frame 4** | 14 / 4 / 22 | 0–1 the near hand rises palm-up, the far hand sweeps over it (conjuring); 2–3 the gem glows above the palm, the body draws back; 4 the hand thrusts forward, flinging it (strike pose: arm straight along the screen); 5 held; 6–9 settle. Screen inversion is code, on the projectile's hit. |
| Madness: The Crawling Chaos (90°, +90° every 3 s) | madness (12) | E tendril (thrust) | startup [0, 1, 2, 3, 4, 5], active [6, 7], recovery [8, 9, 10, 11] | 6 | 18 / 5 / 28 | 0–3 arms spread wide, head tilts aside, the tendril coils up high (the chaos gathering); 4–5 he folds forward, coiled; 6 the tendril spears straight forward at head height past both splayed hands, eyes blazing; 7 held; 8–11 recovery. Compass/rotation effects are code, from frame 6 on hit. |

## G4 Wide (44 frames + walkoff 8)

| Clip | Frames | fps | Notes |
|---|---|---|---|
| knockdown | 10 | 12 | 0 impact, 1–3 flung back and falling, 4 hits the floor, 5 bounce, 6–7 settle, 8–9 lie (hold 9). Falls backward (screen left of the anchor); the anchor stays at the feet. **Getup = knockdown reversed** (9 → 0). **Thrown** = knockdown frames on a code arc. |
| horror | 12 | 12 | "The Haunter of the Dark". startup [0, 1, 2, 3, 4, 5] = 40f (the 36f super freeze plays over 0–4, then 5), active [6, 7, 8] = 20f gaze reach, recovery [9, 10, 11] = 30f. **Strike pose 6**: striker L (near hand reaching far forward at head height, fingers hooked like a puppeteer's, eyes blazing; the body leans into it). 0–1 rises tall, both arms lifted, the tendril rearing; 2–4 hands drawn in before the face, head bowed (the eyes kindle); 5 head snaps up; 6 reach. The finisher (`fight/horror/nyarlathotep.js`) plays frames 6–8 in beat 3 (100–200) under the crossbar (fingers hooked, as if working the strings), then `walkoff` in beat 4. |
| intro | 22 | 12 | ≈1.8 s one-shot, played behind the code's **mask** pop (the mask pops up in front over frames 0–4 and shrinks away by frame 8): 0–5 standing still, arms crossed over the chest (pharaoh's pose), head bowed, tendril hidden low; 6–10 the head rises, arms uncross and open; 11–15 the tendril unfurls up high; 11–18 the eyes flash on, a mocking tilt of the head; 16–21 settles into the fighting stance (frame 21 ≈ idle 0, eyes off by 20). |
| walkoff | 8 | 12 | **loop**, for the Horror finisher's beat 4 (200–320): the walk with the near hand raised high, fingers hooked as if carrying the marionette crossbar, eyes on; contacts at 0 and 4; seam 7 → 0. Code moves him offstage; the victim dangles from strings to the crossbar at `RightHand`. |

## Code-driven variants (no clips)

walk back (walk reversed), backdash (dash reversed + lean), getup (knockdown reversed), crouch-block (crouch 3),
hit-low / crouching hit (hit + squash), air hit (hit + rotation), thrown (knockdown on an arc), dizzy (hit 1 + wobble),
Snap Out (hit 0 + tremble + flash), defeat (hit 3 squashed to the puddle), 2M (2L), 2E (5E), jM (jL), jE (jH),
teleport fade (special1 3–5, alpha).

## Props and FX

- **mask** (claygen prop): Thousand Masks, at `LeftHand` from special2 frame 1, riding `Strike_M` on the counter
  (frames 5–6), gone on 7. Intro: pops up in front of him (code), frames 0–8.
- **trapezohedron** (claygen prop): Shining Trapezohedron, at `RightHand` from special3 frame 2; the projectile
  spawns on frame 4 at `Strike_L`. Colour inversion is code, on hit.
- **crossbar** (claygen prop): Horror beat 3–4, above the victim; `walkoff` keeps the near hand up at `RightHand`.
- Madness rotation and compass: code, from madness frame 6 on hit.

## Measured at game size (heightPx 308, side sprites, px from the feet anchor, +x forward / −y up)

| Move | Frame | Striker | Tip |
|---|---|---|---|
| idle (rest) | 0 | L / M / H / E | (39, −105) / (103, −188) / (7, −3) / (−98, −311) |
| 5L | 2 | L | (168, −195) |
| 5M | 3 | M | (158, −221) |
| 5H | 4 | H | (161, −132) |
| 5E | 4 | E | (200, −198) — the longest |
| 2L | 2 | L | (133, −67) |
| 2H | 4 | H | (147, −15) |
| jL | 2 | L | (112, −161) |
| jH | 3 | H | (127, −86) |
| throw | 2 | L | (156, −239) |
| special2 (Thousand Masks counter) | 5 | M | (155, −244) |
| special3 (Trapezohedron release) | 4 | L | (174, −217) |
| madness | 6 | E | (184, −241) |
| horror | 6 | L | (192, −229) |

Idle `Core` (3, −162), `Head` (5, −295). Prop points: special2 frame 2 `LeftHand` (60, −238) (the mask before the
face); special3 frame 2 `RightHand` (−26, −277) (the gem over the raised palm); throw `RightHand` frame 3 (54, −265),
frame 4 (−12, −303) (the victim hangs from it, at chest/face height on 2–3, overhead on 4–6); walkoff `RightHand`
≈ (−25, −282) (the crossbar).

- **Body half-width** (pushbox): the robe spans ≈ −40…+43 px at shin height and −33…+36 at the waist; ≈ 40 px in
  front of the anchor. Every strike tip above ends ≥ 70 px outside it. At rest the far hand M already sits forward at
  x ≈ 103 (raised guard), so hitboxes must come from the active frames only.
- **Feet / floor:** standing, the near foot's ground edge sits ≈ 3 px below the anchor. Lunges (5E 4–5, madness 6–8,
  horror 6–8) ≈ 10–12 px (the front foot steps out); crouch ≈ 12 px, 2H ≈ 15–18 px (the sweeping foot along the
  floor); special1 3–5 (wrapped low) ≈ 7 px; knockdown lying ≈ 13–15 px (the near hand and hip on the floor). Air
  clips (jL, jH, jump 2–4) draw the feet 20–29 px above the anchor. Hurtbox and foot code should take the anchor
  as the floor point.
- knockdown 7–9 lie to the screen-left of the anchor (head end left); the hem shadows stay at the feet.
- Anti-air: none of his normals is a dedicated anti-air; 5M (−221) and throw-height reaches sit forward of the head
  (never straight overhead); the teleport (special1) is his escape.

## Sprites (rendered)

`sprites nyarlathotep --dir .gamegen/candidates/models --angle side --dirs 1 --no-shadow`, two passes (256, then sized):

| Group | Folder | `--size` | Frame (w×h) | Anchor | heightPx | Bytes | Alpha boxes (MB) |
|---|---|---|---|---|---|---|---|
| G1 core | `.gamegen/candidates/sprites/nyarlathotep/G1` | 417 | 323×417 | [176, 392] | 308 | 4,917,869 | 20.8 |
| G2 normals | `.gamegen/candidates/sprites/nyarlathotep/G2` | 415 | 410×415 | [187, 385] | 308 | 4,801,291 | 19.9 |
| G3 specials + madness | `.gamegen/candidates/sprites/nyarlathotep/G3` | 372 | 390×372 | [178, 349] | 308 | 2,883,612 | 11.7 |
| G4 knockdown, horror, intro, walkoff | `.gamegen/candidates/sprites/nyarlathotep/G4` | 387 | 611×387 | [400, 359] | 308 | 3,734,335 | 15.7 |

Summed per-frame alpha boxes (w × h × 4, all 234 frames): **≈ 68 MB** (well under the 100 MB budget).

## Balance pass (numbers the code now uses)

The balance pass tuned damage, stun, movement, AI and boxes from seeded CPU-vs-CPU runs (design/GAME_DESIGN.md, AI harness). Frame data moved by at most 3 frames per move and is listed here and in the tables above. Frame data: 5M 8 / 3 / 15; 5E and 2E 18 / 5 / 26 (startup +2); Black Pharaoh's Step recovery 13 (was 16; invulnerable frames unchanged).

- Normals: L 42, M 58, H 96, 5E/2E 50 (the 5E poke was too strong at level 1); 2H 92.
- Shining Trapezohedron gem 64. Thousand Masks counter 96.
- AI (trickster): the gem 16% and the 5E poke 10% of decisions in range at every level, the teleport cross-up on a knocked-down foe 18% (was 10+2×level).
