# Clip contract: Yog-Sothoth, the Gate and the Key

God id `yogsothoth`, 2.2 m, target `heightPx` 339. Body plan: floating cluster (`.gamegen/clay/lib/cluster.js`).
Model `.gamegen/clay/yogsothoth.model.js` (`meta.floats: true`); root `body` has the staging turn `[0, -0.6, 0]`.
The story's final boss and a playable god (unlock 3).

**Strikers** (bending parts, bones 3; attach points at the tips, exported per frame in each group's sprite JSON):

| Striker | Part | Attach | Notes |
|---|---|---|---|
| L | small teal orb on a short tendril (`orbL`), low, near side, front | `Strike_L` | jabs: the stalk swings forward and the part slides out along it |
| M | gold orb clump with an eye (`orbM`), mid height, near side | `Strike_M` | hooks / thrusts forward at chest height; the grab hand of the throw |
| H | large teal orb on a top stalk (`orbH`) | `Strike_H` | overhead smash: swings up, over and down **in front of** the cluster |
| E | five-bead chain (`chainE`), trailing behind and down at rest | `Strike_E` | the longest reach: whips down, then forward (it never dips through the floor) |

Also `Head` (top of the big lilac eye sphere) and `Core` (centre of the dark core sphere) on every frame.
Other parts: `orbitA` / `orbitB` (rings of spheres that turn about the cluster centre), `head` (big lilac sphere,
gold slit eye), `wisp` (violet smoke column down to the floor, bend 3).

**Conventions.** Frame numbers are clip frames, from 0. Frame data is in sim frames (60/s); each phase's clip frames
are spread evenly across that phase's sim frames, so the strike pose shows from the first active sim frame.
Clips play in place (the game moves the god, jumps included). All clips are at 12 fps (on twos) except idle (8 fps).

**Floating.** Yog-Sothoth never touches the floor: the anchor (feet point) is the floor point under the bottom of the
smoke column. It counts as grounded (lows hit it, throws catch it, it blocks standing). It has no legs: walk is a
drift (bob + the rings turning), jump is a rise, crouch is a huddle (the spheres pulled in low), knockdown is the
cluster tumbling back and settling low. Lunges tilt the whole cluster forward about the anchor (`body` turn x, world
space) and slide it (`body` move z), so strikes reach along the screen; the smoke column stays at the anchor.

## Totals

| Group | Clips (frames) | Frames |
|---|---|---|
| G1 core | idle 20 @8 fps (loop), walk 8 (loop), crouch 4, jump 8, dash 6, block 3, hit 4, victory 20 (loop) | 73 |
| G2 normals | 5L 5, 5M 7, 5H 9, 5E 10, 2L 5, 2H 9, jL 5, jH 7, throw 10 | 67 |
| G3 specials | special1 10 (All-in-One), special2 10 (The Gate), special3 10 (The Key), madness 12 | 42 |
| G4 wide | knockdown 10, horror 12, intro 22 | 44 |

24 clips, **226 frames**. Clip names: `idle walk crouch jump dash block hit victory 5L 5M 5H 5E 2L 2H jL jH throw
special1 special2 special3 madness knockdown horror intro`.

## G1 core (73 frames)

| Clip | Frames | fps | Loop | Notes |
|---|---|---|---|---|
| idle | 20 | 8 | yes | 2.5 s hover breath: rest (0) → drifts up, rings turn one way (6) → rest (10) → sinks, rings turn back (15) → rest (20 = 0). **Seam 19 → 0.** Rest is the fighting stance. |
| walk | 8 | 12 | yes | a drift: the cluster leans a little into the travel and bobs twice per cycle (up 2, down 4, up 6), the rings turn on, the smoke column sways, the chain trails. Pose by distance walked (one cycle ≈ 2 bobs). **Seam 7 → 0.** Walk back = reversed. |
| crouch | 4 | 12 | no | the huddle: 0 start, 1 going down, 2 bottom (overshoot, a little lower and wider), 3 **huddle hold** (spheres pulled in low, top orb tucked, smoke column curled). Crouch-block = frame 3 + flash + 4 px push. |
| jump | 8 | 12 | no | rise 0–2 (0 huddle squat, 1 launch: the cluster stretches up, strikers and chain trail down, 2 rising), **peak 3** (balled up, rings tilted), fall 4–5 (strikers and chain float up), land 6 (squashed low), 7 settle. In place. |
| dash | 6 | 12 | no | 0 draws back, 1–3 a fast lean-in glide (cluster tilted forward, chain and smoke streaming back), 4 brake (tilt back), 5 settle. Backdash = reversed + lean. |
| block | 3 | 12 | no | 0 flinch, 1 guard (leans back, the M clump and L orb pulled up in front of the core, the top orb tucked), 2 guard hold (held for blockstun). |
| hit | 4 | 12 | no | 0 impact (tilted back, the eye squeezed, strikers flung forward by the jolt), 1 recoil peak, 2 swings forward past rest, 3 nearly neutral. Hit-low = hit + squash; air hit = hit + rotation; dizzy = frame 1 + wobble; Snap Out = frame 0 + tremble; Defeat = frame 3 squashed to the puddle. |
| victory | 20 | 12 | yes | an imperious hover: rises, the strikers lifted out wide, the big eye turns to the camera and back, the rings turn, the chain coils up and sways. **Seam 19 → 0.** |

## G2 normals (67 frames)

Every move clip starts on an anticipation pose and ends one step from idle frame 0 (2L/2H: from and to the huddle).

| Move | Clip (frames) | Striker | poses | Strike pose | Startup / active / recovery (f) | Notes |
|---|---|---|---|---|---|---|
| 5L | 5L (5) | L small orb | startup [0, 1], active [2], recovery [3, 4] | 2 | 4 / 3 / 8 | orb drawn back (0–1), jabs straight forward at waist height, the cluster leaning in |
| 5M | 5M (7) | M gold clump | startup [0, 1, 2], active [3], recovery [4, 5, 6] | 3 | 8 / 4 / 17 | clump cocked back and up (1–2), hooks forward at chest height with a lunge |
| 5H | 5H (9) | H large orb (from overhead, in front) | startup [0, 1, 2, 3], active [4], recovery [5, 6, 7, 8] | 4 | 13 / 5 / 23 | the top orb rears back (1–3, the cluster leans back), smashes forward and down in front of the cluster with a big lean-in (4); mid (not an overhead) |
| 5E | 5E (10) | E chain | startup [0, 1, 2, 3, 4], active [5], recovery [6, 7, 8, 9] | 5 | 16 / 4 / 27 | **long poke**, the longest reach: the chain drawn back (0–1), swung down under the cluster, clear of the floor (2–3), up and out (4), lashed straight forward at chest height with the cluster leaning in (5), recoils (6–9) |
| 2L | 2L (5) | L small orb (low) | startup [0, 1], active [2], recovery [3, 4] | 2 | 4 / 3 / 9 | from the huddle: a low jab along the floor |
| 2M | on 2L | L small orb | startup [0, 1], active [2], recovery [3, 4] | 2 | 4 / 4 / 9 | **shares 2L**: the active frame held 1 frame longer and a 16 px code step-in |
| 2H | 2H (9) | E chain (low **sweep**, knockdown; H strength) | startup [0, 1, 2, 3], active [4, 5], recovery [6, 7, 8] | 4 | 12 / 6 / 25 | from the huddle: the chain swings back (1–3) and sweeps low along the floor in front (4, 5 follow-through), back into the huddle |
| 2E | on 5E | E chain | as 5E | 5 | 16 / 4 / 27 | **shares 5E**, started from the huddle (code blends crouch frame 3 → 5E frame 0) |
| jL | jL (5) | L small orb | startup [0, 1], active [2], recovery [3, 4] | 2 | 4 / 6 / 8 (then hold 4 to landing) | jab down and forward (overhead) |
| jM | on jL | L small orb | as jL | 2 | 6 / 6 / 8 | **shares jL** |
| jH | jH (7) | H large orb | startup [0, 1, 2], active [3, 4], recovery [5, 6] | 3 | 11 / 8 / 10 (then hold 6 to landing) | the top orb rears back, smashes down and forward (overhead) |
| jE | on jH | H large orb | as jH | 3 | 13 / 8 / 10 | **shares jH** |
| throw (L+M) | throw (10) | M clump (grab) | startup [0], active [1], whiff recovery | 1 | 3 / 2 / 20 (whiff) | throw reach 30 px. **On a grab:** frames [2..9] over 40f: 2 pulls the foe in, 3–5 holds the foe up at the big eye (the victim hangs from `Strike_M`, at face height), the rings turning round it, 6 winds back, **7 flings forward (release, damage)**, 8–9 settle. On a whiff: frames 0–1, then 9 (code). Back throw = same clip, code flips the foe's launch. |

## G3 specials and Madness (42 frames)

| Move | Clip (frames) | Striker / prop | poses | Key frame | Frame data (f) | Notes |
|---|---|---|---|---|---|---|
| All-in-One (↓↘→+L/M), projectile | special1 (10) | prop **orb** (60 px), ×3 | startup [0, 1, 2, 3], active [4, 5], recovery [6, 7, 8, 9] | fire pose 4 | 14 / 4 / 24 | 0–1 the cluster draws in, the rings spin hard; **frame 2: three `orb` props appear** circling `Core` (code orbits them); 3 gathers (L and M orbs raised, leaning back); **4 fire**: the L and M orbs thrust forward, the cluster leans in, the code fires the orbs forward from `Strike_M` one after another (L slow, M fast); 5 held; 6–9 recover. |
| The Gate (↓↙←+M), teleport | special2 (10) | code portal pair (`fx-portal`) | startup [0, 1, 2], active [3, 4, 5], recovery [6, 7, 8, 9] | sunk 5 | 10 / 12 / 20 | 0–2 the rings spin, the cluster huddles; **3 the first portal opens** under the anchor (code); 3–5 the cluster flattens down into it (squashed to a disc at the floor, strikers tucked); between 5 and 6 the code moves the god to the second portal (in front of / behind the foe, per the design); 6–7 it rises out stretched tall, 8 overshoot, 9 settle. Invulnerable 3–5 (code). No hitbox. |
| The Key (→↓↘+H), time trick | special3 (10) | H large orb (the "key"); code rewind ghost trail | startup [0, 1, 2], active [3, 4], recovery [5, 6, 7, 8, 9] | strike pose 3 | 12 / 8 / 24 | 0–2 the top orb winds back and the rings stop; **3 strike pose**: the top orb thrusts up and forward (anti-air angle, in front), turning like a key in a lock, the big eye wide; 4 the key-turn follow-through; on hit the foe's position rewinds 1 s (code, ghost trail); 5–9 recover. |
| Madness: Beyond the Gate (90° → 180° → 270°) | madness (12) | M clump (with L alongside) | startup [0, 1, 2, 3, 4], active [5, 6], recovery [7, 8, 9, 10, 11] | 5 | 18 / 6 / 24 | 0–4 the cluster swells up and back, every striker spread wide, the rings spin, the eye opens; **5**: the whole cluster surges forward, the M clump and L orb flung out at full reach; 6 the shudder; 7–11 recover. Yog hue-roll overlay in code from frame 5 on hit. |

## G4 wide (44 frames)

| Clip | Frames | fps | Notes |
|---|---|---|---|
| knockdown | 10 | 12 | 0 struck (tilted back, strikers flung forward), 1–2 tumbling back, 3 lands low (squashed, tipped well back), 4 bounce, 5–9 lies low, rings slowed (6–9 nearly still; hold 9). The cluster lies to screen-left of the anchor, low over the floor; it never sinks below the floor line. **Getup = reversed.** Thrown = these frames on a code arc. |
| horror | 12 | 12 | "Through the Gate". startup [0, 1, 2, 3, 4] (the 36f super freeze plays over 0–2), active [5, 6, 7], recovery [8, 9, 10, 11]; startup 20 / active 20 (the reach-ahead gaze) / recovery 30. **Strike pose 5**: striker H (`Strike_H`): 0–4 the cluster rises and opens, every striker flung wide, the rings spinning, the big eye wide; 5 it lunges forward, the top orb (with its eye) thrust far ahead at head height: the gaze; 6–7 held; 8–11 back to the stance. Finisher beat 1 (0–60) plays frames 0–7. |
| intro | 22 | 12 | ≈1.8 s one-shot: 0–3 a tight huddled knot low over the floor (rings folded in, strikers tucked, the eye shut-turned away); 4–9 the rings unfold and the strikers open out one by one; 10–13 the cluster rises tall with an overshoot, the chain uncoiling; 14–17 settles; 18–21 the eye turns to the foe, the stance (21 ≈ idle 0). |

## Code-driven variants (no clips)

walk back (walk reversed), backdash (dash reversed + lean), getup (knockdown reversed), crouch-block (crouch 3),
hit-low / crouching hit (hit + squash), air hit (hit + rotation), thrown (knockdown on an arc), dizzy (hit 1 + wobble),
Snap Out (hit 0 + tremble + flash), defeat (hit 3 squashed to the puddle), 2M (2L), 2E (5E), jM (jL), jE (jH).

## Props and FX

- **orb** (claygen prop, `game/assets/props/orb`, 60 px): All-in-One, three appear at special1 frame 2 circling
  `Core`, fired forward from `Strike_M` from frame 4. Also the Horror finishing sequence (beats 3–4).
- **The Gate portals** (code + `fx-portal`): the first opens under the anchor at special2 frame 3; the god appears at
  the second at frame 6.
- **The Key** (code): the rewind ghost trail on the foe, from special3 frame 3 on hit.
- **Madness hue roll** (code overlay): from madness frame 5 on hit.

## Hitboxes

Per the design: on each move's active frames, a box round the striker's tip (L 36, M 48, H 60, E 72 px), extended
40% back toward `Core`. 2H uses `Strike_E` at H size (60). The Key uses `Strike_H` (M size, 48); Madness `Strike_M`
(48); Horror `Strike_H` (72). All-in-One's orbs use their sprite boxes; The Gate has none.

## Sprites (rendered)

`sprites yogsothoth --dir .gamegen/candidates/models --angle side --dirs 1 --no-shadow`, two passes (256, then sized):

| Group | Folder | `--size` | Frame (w×h) | Anchor | heightPx | Bytes |
|---|---|---|---|---|---|---|
| G1 core | `.gamegen/candidates/sprites/yogsothoth/G1` | 413 | 512×413 | [291, 398] | 339 | 7,130,903 |
| G2 normals | `.gamegen/candidates/sprites/yogsothoth/G2` | 390 | 575×390 | [283, 379] | 339 | 6,661,997 |
| G3 specials + madness | `.gamegen/candidates/sprites/yogsothoth/G3` | 430 | 537×430 | [275, 418] | 339 | 4,200,687 |
| G4 knockdown, horror, intro | `.gamegen/candidates/sprites/yogsothoth/G4` | 421 | 649×421 | [355, 411] | 339 | 4,334,856 |

- **Summed per-frame alpha boxes** (alpha > 8, game size, w × h × 4 over all 226 frames): G1 26.8 + G2 24.8 + G3 16.4
  + G4 16.3 ≈ **84 MB** (under the ≈100 MB budget; the trailing chain is most of the width).
- **Floor:** nothing is ever drawn below the anchor. At rest the smoke column's tip hangs ≈ 5 px above it (it floats);
  hit frame 1 is the lowest frame (the chain tip touches the floor line, 0 px). Air clips and the rise/overshoot frames
  float higher (jump up to 39 px, victory 27–47 px). Hurtbox/foot code: take the anchor as the floor point.
- **Body half-width:** the cluster spans ≈ −80…+90 px about the anchor at chest height (the chain trails behind to
  −189 px at rest, low): pushbox half-width ≈ **88 px** (stand). Crouch (huddle) is about as wide, ≈ 60 px lower on top.
- knockdown 3–9 lie to the screen-left of the anchor (≈ −220…+20 px), low over the floor.

## Measured at game size (heightPx 339, side sprites, px from the anchor, +x forward / −y up)

| Move | Frame | Striker | Tip |
|---|---|---|---|
| idle (rest) | 0 | L / M / H / E | (48, −98) / (31, −158) / (5, −320) / (−181, −63) |
| 5L | 2 | L | (189, −115) |
| 5M | 3 | M | (219, −162) |
| 5H | 4 | H | (223, −164) |
| 5E | 5 | E | (268, −182) — the longest |
| 2L | 2 | L | (172, −22) |
| 2H | 4 / 5 | E | (215, −44) / (223, −44) |
| jL | 2 | L | (137, −50) |
| jH | 3 | H | (212, −149) |
| throw | 1 (grab) / 4 (hold) | M | (193, −174) / (49, −287) — the victim hangs from `Strike_M`, at the big eye on 3–5 |
| special1 (All-in-One fire) | 4 | M | (190, −191) — orbs fire from here |
| special3 (The Key) | 3 | H | (126, −371) — up and in front (anti-air) |
| madness | 5 | M / L | (240, −178) / (213, −102) |
| horror | 5 | H | (250, −240) |

Idle `Core` (0, −186), `Head` (3, −288). All strike tips end well outside the ≈ 88 px pushbox.

## Balance pass (numbers the code now uses)

The balance pass tuned damage, stun, movement, AI and boxes from seeded CPU-vs-CPU runs (design/GAME_DESIGN.md, AI harness). Frame data moved by at most 3 frames per move and is listed here and in the tables above. Frame data (startup / active / recovery): 5M 8 / 4 / 17 (recovery was 14), 5H 13 / 5 / 23, 5E and 2E 16 / 4 / 27, 2H 12 / 6 / 25 (each within 3 frames of the original): the keep-away normals were too fast for their reach.

- Damage: 5M 38, 5H 66, 5E/2E 62 (hitstun 18), 2H 64; orbs 32.
- Hurtboxes: the body band's front is at least 105 px (was 95), and the extended limb is hurtable through the first recovery frames of 5M (4–5), 5H (5–6), 5E (6–7) and 2H (6–7) (boxOverrides, from the active hitbox), so a whiffed lash can be hit.
- Walk 2.4 / 2.2 px/f (was 2.8 / 2.2).
- AI (keepaway): All-in-One 12+level % and the 5E tip poke 8+level % of decisions in range (was 10+2×level and 4+2×level), backdash out of close range 30−2×level % (was 22): the level-7 boss zones less.
