# Clip contract: the King in Yellow

God id `king`, 2.1 m, target `heightPx` 323. Body plan biped (`.gamegen/clay/lib/biped.js`).
Model `.gamegen/clay/king.model.js`; root `body` (pivot at the feet: skirt, lining, torn over-robe) has the staging
turn `[0, -0.6, 0]` (three-quarter staging).

**Strikers** (attach points at the tips, exported per frame in each group's sprite JSON):

| Striker | Part | Attach | Notes |
|---|---|---|---|
| L | right bell sleeve (`armR`, near side, bend 3) | `Strike_L` | the sleeve's long hanging point; the bony hand (`RightHand`) leads it |
| M | left bell sleeve (`armL`, far side, bend 3) | `Strike_M` | always swings **in front of** the body |
| H | kick under the robe (`legR` 2 bones + `footR`) | `Strike_H` | on the middle toe; the robe's front panel `hem` (bend 3) flicks up with it |
| E | mantle (`mantle`, bend 3, the long torn stole) | `Strike_E` | the stole's tip; the longest reach in the cast |

Also `Head` (top of the hood), `Core` (centre of mass), `RightHand`, `LeftHand` on every frame.

**Conventions.** Frame numbers are clip frames, from 0. Frame data is in sim frames (60/s); each phase's clip frames
are spread evenly across that phase's sim frames, so the strike pose shows from the first active sim frame.
`poses` lists the clip frames per phase. Every move clip starts on an anticipation pose (not the idle frame) and
ends one step from `idle` frame 0. Clips play in place (the game moves the character, jumps included). The robe is
one piece with the pelvis (`body`), so the King never "steps" visibly: lunges slide the whole robe forward a little
(`body.move` +z, world space) and lean the chest; crouches squash the robe wide (`body.squash`) with the knees
folded inside so the bare feet stay on the floor; the body is never tipped about x or z on its feet (the hem would
cut the floor), except in knockdown.

Totals: G1 73, G2 67, G3 42, G4 44 = **226 frames** (the design default).

## G1 Core (73 frames)

| Clip | Frames | fps | Loop | Notes |
|---|---|---|---|---|
| idle | 20 | 8 | yes | 2.5 s breath; seam 19 → 0. Rest pose = the fighting stance: upright, still, sleeves hanging, mantle trailing. The breath lifts the chest, the sleeves and mantle drift. |
| walk | 8 | 12 | yes | a gliding, stately walk: the robe bobs and sways, the hem swishes, the sleeves swing a little; contact 0, pass 2, contact 4, pass 6; seam 7 → 0. Pose by distance walked (one cycle = 2 steps). **Walk back = walk reversed.** |
| crouch | 4 | 12 | no | 0 start dip, 1 going down, 2 bottom (overshoot: robe squashed widest), 3 **crouch hold** (robe squashed ≈0.74, chest hunched, sleeves drawn in). Crouch-block = frame 3 + block flash + 4 px push. Crouching hit = hit + squash. |
| jump | 8 | 12 | no | 0 launch squat (robe squash), 1 stretch (robe stretched, sleeves up), 2 rise, **peak 3** (knees tucked, the robe and mantle float up), fall 4–5 (sleeves and hem lifted by the air), land 6 (squash) – 7 (settle). In place. |
| dash | 6 | 12 | no | 0 lean back, 1 launch (slides forward, sleeves and mantle stream back), 2–3 glide, 4 brake (lean back, the hem swings forward), 5 settle. **Backdash = dash reversed** + code lean. |
| block | 3 | 12 | no | 0 flinch, 1 guard (both sleeves crossed in front of the mask, the far sleeve in front), 2 guard hold (hold for blockstun). |
| hit | 4 | 12 | no | 0 impact (mask snapped back, sleeves flung), 1 recoil peak, 2 recover, 3 nearly neutral. Snap Out = frame 0 + tremble. Air hit = hit + rotation. Defeat = frame 3, squashed to the puddle in code. Dizzy = frame 1 + wobble. |
| victory | 20 | 12 | yes | a proud, theatrical loop: the near sleeve raised high in a slow flourish, head tilted to the audience, the mantle billowing; then both arms open to the house; seam 19 → 0. |

## G2 Normals (67 frames)

Frame data: startup / active / recovery in sim frames. Startup counts up to the first active frame (that frame hits).

| Move | Clip (frames) | Striker | poses | Strike pose | Startup / active / recovery (f) | Notes |
|---|---|---|---|---|---|---|
| 5L | 5L (5) | L right sleeve | startup [0, 1], active [2], recovery [3, 4] | 2 | 5 / 3 / 11 | flick: the sleeve cocks back (0–1), lashes straight forward at chest height, the hanging point snapping out past the hand |
| 5M | 5M (7) | M left sleeve, in front | startup [0, 1, 2], active [3], recovery [4, 5, 6] | 3 | 9 / 3 / 16 | the far sleeve winds back, then lashes across the front at head height; the chest twists into it |
| 5H | 5H (9) | H kick under the robe | startup [0, 1, 2, 3], active [4, 5], recovery [6, 7, 8] | 4 | 13 / 4 / 22 | the knee lifts under the robe (1–2), the bare foot snaps out at waist height through the flicked-up front panel (4), held (5); the chest leans back for balance |
| 5E | 5E (10) | E mantle | startup [0, 1, 2, 3], active [4, 5], recovery [6, 7, 8, 9] | 4 | 17 / 5 / 31 | **long poke**: the mantle is swung back and up (0–2), over the shoulder (3), and cracks out straight in front at chest height (4), the robe sliding forward a step; 5 follow-through (still at reach, a little lower); 6–9 the cloth falls back behind |
| 2L | 2L (5) | L right sleeve (low) | startup [0, 1], active [2], recovery [3, 4] | 2 | 5 / 3 / 10 | from the crouch; the sleeve lashes low along the floor |
| 2M | on 2L | L right sleeve | startup [0, 1], active [2], recovery [3, 4] | 2 | 8 / 4 / 15 | **shares 2L**: one more active frame (held), code step-in of 16 px over startup |
| 2H | 2H (9) | H kick (low sweep) | startup [0, 1, 2, 3], active [4, 5], recovery [6, 7, 8] | 4 | 13 / 4 / 24 | from the crouch, the near leg sweeps out low along the floor under the lifted hem; **knockdown**. 5 is the follow-through (still at reach). |
| 2E | on 5E | E mantle | as 5E | 4 | 17 / 5 / 31 | **shares 5E**, started from the crouch (code blends crouch frame 3 → 5E frame 0) |
| jL | jL (5) | L right sleeve | startup [0, 1], active [2, 3], recovery [4] | 2 | 5 / 6 / 8 (then hold 4 to landing) | overhead: the sleeve lashes down and forward; knees tucked |
| jM | on jL | L right sleeve | startup [0, 1], active [2, 3], recovery [4] | 2 | 8 / 6 / 8 | **shares jL** |
| jH | jH (7) | H kick, down and forward | startup [0, 1, 2], active [3, 4], recovery [5, 6] | 3 | 12 / 6 / 10 (then hold 6 to landing) | a diving kick: the knee draws up (1–2), the foot stabs down-forward out of the flaring robe (3–4) |
| jE | on jH | H kick | startup [0, 1, 2], active [3, 4], recovery [5, 6] | 3 | 14 / 8 / 12 | **shares jH**; code holds frame 0 for 2f (a float) |
| Throw (L+M) | throw (10) | L right sleeve (grab) | startup [0, 1], active [2], whiff recovery [2, 1] | 2 | 3 / 2 / 20 (whiff) | throw reach 30 px (default). **On a grab:** frames [3, 4, 5, 6, 7, 8, 9] over 42f: 3 draws the foe in (held at `RightHand`, face height; the sleeve point flicks up past it), 4 both sleeves wrap the foe (held from here to frame 6 at the midpoint of `RightHand` and `LeftHand`), 5 the King turns, mantle swirling round, 6 swings the foe overhead in front, **7 flings (damage + release)**, 8–9 recover. Back throw = same clip, code flips the foe's landing side. |

## G3 Specials + Madness (42 frames)

| Move | Clip (frames) | Striker / prop | poses | Key frame | Frame data (f) | Notes |
|---|---|---|---|---|---|---|
| Tattered Mantle (↓↘→+M/H), long lash | special1 (10) | E mantle | startup [0, 1, 2, 3], active [4, 5], recovery [6, 7, 8, 9] | strike pose 4 | M: 14 / 6 / 29; H: 18 / 6 / 31 (balance pass: recovery +3 each; code: H adds 4f of startup and the game slides the King forward 40 px) | the mantle whirls round over the head (0–2), the King spins half-round into it (3) and lashes the full stole out flat and straight at waist height (4), the farthest reach he has; 5 the stole ripples at reach |
| The Yellow Sign (↓↙←+L), trap | special2 (10) | code-placed sigil (the Yellow Sign glow) | startup [0, 1, 2, 3], active [4], recovery [5, 6, 7, 8, 9] | **sigil appears on frame 4** on the floor in front (the game places it, ≈ 180 px from the anchor; the near hand points down at it) | 14 / 2 / 24 | 0–1 the near hand rises and traces the sign in the air (a spiral, 2–3), 4 the hand flings down toward the floor ahead, palm open, mask bowed; no hitbox of his own |
| Mist of Hali (→↓↘+M), slowing mist | special3 (10) | code mist (the Mist of Hali glow) | startup [0, 1, 2, 3], active [4, 5], recovery [6, 7, 8, 9] | **mist spawns on frame 4** at the midpoint of `Strike_L` and `Strike_M` | 13 / 8 / 24 | 0–2 both sleeves gather in to the chest, the King crouching slightly (breathing in); 3 rises; 4 both sleeves swept forward and open, wide, exhaling the mist; 5 held |
| Madness: Have You Seen the Yellow Sign? (180°) | madness (12) | E mantle | startup [0, 1, 2, 3, 4, 5], active [6, 7], recovery [8, 9, 10, 11] | 6 | 18 / 5 / 28 | 0–3 the King throws his arms wide and high, baring the Yellow Sign on his chest (the robe spread like a curtain), mask tilted; 4–5 he coils, the mantle drawn back; 6 the mantle cracks forward over his shoulder at head height while the arms stay open; yellow grade + twin suns overlay in code from frame 6 on hit |

## G4 Wide (44 frames)

| Clip | Frames | fps | Notes |
|---|---|---|---|
| knockdown | 10 | 12 | 0 impact, 1–3 flung back and falling, 4 hits the floor, 5 bounce, 6–7 settle, 8–9 lie (hold 9). Falls backward (screen left of the anchor); the anchor stays at the feet. **Getup = knockdown reversed** (9 → 0). **Thrown** = knockdown frames on a code arc. |
| horror | 12 | 12 | "Carcosa". startup [0, 1, 2, 3, 4, 5] = 40f (the 36f super freeze plays 0–4, then 5), active [6, 7, 8] = 20f gaze reach, recovery [9, 10, 11] = 30f. **Strike pose 6**: striker L (the near sleeve and open bony hand thrust far forward, palm out, "behold", the mantle and far sleeve flung back; a lunge like 5E). 0–1 rises tall, arms opening; 2–4 draws both sleeves to the mask (gathering); 5 the mask tilts up; 6–8 reach. **9–10 a deep courtly bow** (near sleeve swept across the waist, far sleeve out behind, head low), 11 rising toward the stance. The finishing sequence (`fight/horror/king.js`) beat 5 (320–360) plays frames 9, 10 (held), 11: "the King bows in front of the curtain". |
| intro | 22 | 12 | ≈1.8 s one-shot: 0–4 still, head bowed, the sleeves folded together in front, the mantle drawn round the front; 5–9 the mask lifts slowly toward the camera; 10–13 the arms open wide and the mantle sweeps back out; 14–17 a courtly flourish (near sleeve rolled out and down in a half-bow); 18–21 settles into the fighting stance (frame 21 ≈ idle 0). |

## Code-driven variants (no clips)

walk back (walk reversed), backdash (dash reversed + lean), getup (knockdown reversed), crouch-block (crouch 3),
hit-low / crouching hit (hit + squash), air hit (hit + rotation), thrown (knockdown on an arc), dizzy (hit 1 + wobble),
Snap Out (hit 0 + tremble + flash), defeat (hit 3 squashed to the puddle), 2M (2L), 2E (5E), jM (jL), jE (jH).

## Props and FX

- **The Yellow Sign** (fx glow, code pulse): appears at special2 frame 4 on the floor in front; springs when the foe
  steps on it (trap sound).
- **Mist of Hali** (fx glow, code drift): spawns at special3 frame 4, midpoint of `Strike_L` and `Strike_M`, and drifts
  forward slowly.
- **Madness overlay** (code): yellow grade + twin suns from madness frame 6 on hit.
- Horror props (theatre curtain, pallid mask at the victim's `Head`) are placed by the finishing-sequence timeline,
  not by the clip.

## Sprites (rendered)

`sprites king --dir .gamegen/candidates/models --angle side --dirs 1 --no-shadow`, two passes (256, then sized):

| Group | Folder | `--size` | Frame (w×h) | Anchor | heightPx | Bytes | Alpha boxes at game size |
|---|---|---|---|---|---|---|---|
| G1 core | `.gamegen/candidates/sprites/king/G1` | 449 | 384×449 | [190, 415] | 324 | 9,518,384 | 29.8 MB |
| G2 normals | `.gamegen/candidates/sprites/king/G2` | 533 | 571×533 | [251, 504] | 322 | 9,326,874 | 29.1 MB |
| G3 specials + madness | `.gamegen/candidates/sprites/king/G3` | 507 | 557×507 | [231, 477] | 323 | 5,662,958 | 18.7 MB |
| G4 knockdown, horror, intro | `.gamegen/candidates/sprites/king/G4` | 445 | 635×445 | [381, 405] | 323 | 5,694,840 | 18.4 MB |

Summed per-frame alpha boxes (alpha > 8, w × h × 4, all 226 frames): **≈ 96 MB** (under the ≈100 MB budget before the
packer's ≈7%). To keep it there, the mantle hangs swung 0.4 rad behind the robe whenever it isn't whipping.

## Measured at game size (heightPx 323, side sprites, px from the feet anchor, +x forward / −y up)

| Move | Frame | Striker | Tip |
|---|---|---|---|
| idle (rest) | 0 | L / M / H / E | (26, −58) / (88, −120) / (62, 6) / (−142, −64) |
| 5L | 2 | L | (206, −218) |
| 5M | 3 | M | (190, −206) |
| 5H | 4 | H | (183, −169) |
| 5E | 4 | E | (298, −197) — the longest normal |
| 2L | 2 | L | (158, −43) |
| 2H | 4 | H | (194, −48) |
| jL | 2 | L | (166, −175) |
| jH | 3 | H | (165, −121) |
| throw | 2 | L (grab) | (196, −214); `RightHand` (121, −243) |
| special1 (Tattered Mantle) | 4 | E | (299, −127) — the farthest reach |
| special2 (Yellow Sign) | 4 | L (pointing hand, no hitbox) | (176, −116) |
| special3 (Mist of Hali) | 4 | L / M (mist at their midpoint) | (168, −184) / (190, −241) |
| madness | 6 | E | (275, −263) |
| horror | 6 | L | (226, −259) |

- **Body half-width:** the robe's hem runs from x ≈ −110 to x ≈ +105…112 px at the floor (idle; the mantle trails to
  −145 at waist height). A standing pushbox half-width of ≈ 100 px fits; every strike tip above ends outside it (the
  shortest, 2L, at 158).
- **Feet / floor:** in side view the near bare foot and hem edge sit ≈ 13 px below the anchor at rest (13–17 px in
  crouch and most clips, ≈ 20 px in walk 4 and dash 1–3). Knockdown 1–2 reach 23–28 px below while falling; lying
  frames (4–9) ≈ 17 px. Take the anchor as the floor point.
- **At rest the far (left) sleeve M already hangs in front at x ≈ 88** (staging), so hitboxes must come from active
  frames only.
- **H kicks read through the robe:** the front panel `hem` flicks up and forward with the leg (the panel's arch frames
  the bare foot). In 2H and jH the panel's tip is the visible leading edge, just behind `Strike_H`; the hitbox round
  `Strike_H` (extended 40% toward `Core`) covers it.
- Knockdown 7–9 lie to the screen-left of the anchor (body ≈ 345 px long, head end left, x −350 … −1).
- Horror 9–10 (the bow) keep the feet on the anchor; the hood dips to y ≈ −205.

## Balance pass (numbers the code now uses)

The balance pass tuned damage, stun, movement, AI and boxes from seeded CPU-vs-CPU runs (design/GAME_DESIGN.md, AI harness). Frame data moved by at most 3 frames per move and is listed here and in the tables above. Frame data: 5E and 2E 17 / 5 / 31; Tattered Mantle M 14 / 6 / 29, H 18 / 6 / 31 (recovery +3 each, in the table above).

- Pushbox: the hem is 84 px half-width standing (was 100; crouch 88, air 72). The hurtbox sat 17 px behind the pushbox, so nothing could reach him.
- Normals: L 46, M 64, H 76 (was 82), 5E/2E 60; 2L 40 (was 30); 2M 60 with a 28 px lurch (was 16 px); 5M glides in 27 px over its startup.
- Tattered Mantle: M 60, H 80, chip 5, Dread 5. The Yellow Sign 62 (was 70).
- AI (zoner): trap on a knocked-down foe 30+level %, mist 8+level %, 5E 8+level % (flatter: the King was weak at level 1 and strong at 7).
