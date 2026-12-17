# Clip contract: Cthulhu, Dreamer in R'lyeh

Template contract (vertical slice). Model `.gamegen/clay/cthulhu.model.js`, body plan biped (`.gamegen/clay/lib/biped.js`).
Height 2.6 m, target `heightPx` 400. Root `body` rest turn `[0, -0.6, 0]` (three-quarter staging).

**Strikers** (attach points at the tips, exported per frame in each group's sprite JSON):

| Striker | Part | Attach | Notes |
|---|---|---|---|
| L | face tentacles (`beard`, bend 3) | `Strike_L` | the longest tentacle's tip |
| M | right claw arm (`armR`, near side) | `Strike_M` | middle claw tip |
| H | left claw arm (`armL`, far side, overhead) | `Strike_H` | always swings **in front of** the face/body |
| E | right wing (`wingR`, buffet) | `Strike_E` | the wing's leading finger; longest reach (with a lunge step) |

Also `Head` (top of the head) and `Core` (centre of mass) on every frame.

**Conventions.** Frame numbers are clip frames, from 0. Frame data is in sim frames (60/s); each phase's clip frames
are spread evenly across that phase's sim frames, so the strike pose shows from the first active sim frame.
`poses` lists the clip frames per phase. Every move clip starts on an anticipation pose (not the idle frame) and
ends one step from `idle` frame 0, so returning to idle never pops. Feet (the anchor) stay put in every clip except
where a step is named; clips play in place (the game moves the character, jumps included).

Totals: G1 73, G2 67, G3 42, G4 44 = **226 frames** (the design default).

## G1 Core (73 frames)

| Clip | Frames | fps | Loop | Notes |
|---|---|---|---|---|
| idle | 20 | 8 | yes | 2.5 s breath; seam 19 → 0. Rest pose is the fighting stance (hunched, claws forward, wings folded high). |
| walk | 8 | 12 | yes | heavy stomp; contact R 0, pass 2, contact L 4, pass 6; seam 7 → 0. Pose by distance walked: one cycle = 2 steps. **Walk back = walk reversed.** |
| crouch | 4 | 12 | no | 0 start dip, 1 going down, 2 bottom (overshoot), 3 **crouch hold**. Crouch-block = frame 3 + block flash + 4 px push. Crouching hit = hit + squash. |
| jump | 8 | 12 | no | rise 0–2 (0 launch squat, 1 stretch, 2 rise with wings up), **peak 3** (wing downstroke), fall 4–5, land 6 (squash) – 7 (settle). **Hover:** the sim may hold frame 3 for the wing hover (a wing downstroke; repeat 2–3–2–3 for a flap if the hover runs > 12f). |
| dash | 6 | 12 | no | 0 lean back, 1 launch (wings flare back), 2–3 glide low, 4 brake, 5 settle. **Backdash = dash reversed** + code lean. |
| block | 3 | 12 | no | 0 flinch, 1 guard (both claws crossed in front of the face, far claw in front), 2 guard hold (hold this frame for blockstun). |
| hit | 4 | 12 | no | 0 impact (head snapped back), 1 recoil peak, 2 recover, 3 nearly neutral. Snap Out = frame 0 + tremble. Air hit = hit + rotation. Defeat = frame 3, squashed down to the puddle in code. Dizzy = frame 1 + wobble. |
| victory | 20 | 12 | yes | wings spread high, claws raised, head thrown back, tentacles writhing; seam 19 → 0. |

## G2 Normals (67 frames)

Frame data: startup / active / recovery in sim frames. Startup counts up to the first active frame (that frame hits).

| Move | Clip (frames) | Striker | poses | Strike pose | Startup / active / recovery (f) | Notes |
|---|---|---|---|---|---|---|
| 5L | 5L (5) | L tentacles | startup [0, 1], active [2], recovery [3, 4] | 2 | 5 / 3 / 10 | head snaps forward, tentacles lash |
| 5M | 5M (7) | M right claw | startup [0, 1, 2], active [3], recovery [4, 5, 6] | 3 | 9 / 3 / 15 | swipe, torso twists into it |
| 5H | 5H (9) | H left claw, overhead, in front | startup [0, 1, 2, 3], active [4, 5], recovery [6, 7, 8] | 4 | 14 / 4 / 22 | claw raised over the head (1–2), chops down in front of the face |
| 5E | 5E (10) | E right wing | startup [0, 1, 2, 3], active [4, 5], recovery [6, 7, 8, 9] | 4 | 18 / 5 / 26 | **long poke**: wing cocks back (0–1), lunge step (2–3), the wing swings over the shoulder and buffets forward in the screen plane; the body tilts into the lunge about the anchor (2–7), feet spread (rear foot ≈ 70 px behind, front foot ≈ 60 px ahead at game size) and gather back by 8–9 |
| 2L | 2L (5) | L tentacles (low) | startup [0, 1], active [2], recovery [3, 4] | 2 | 5 / 3 / 10 | from the crouch; low head-butt lash |
| 2M | on 2L | L tentacles | startup [0, 1], active [2], recovery [3, 4] | 2 | 8 / 4 / 15 | **shares 2L**: one more active frame (held), code step-in of 16 px over startup |
| 2H | 2H (9) | H left claw (low rake, in front) | startup [0, 1, 2, 3], active [4, 5], recovery [6, 7, 8] | 4 | 13 / 4 / 24 | low sweep, **knockdown** |
| 2E | on 5E | E right wing | as 5E | 4 | 18 / 5 / 26 | **shares 5E**, started from the crouch (code blends crouch frame 3 → 5E frame 0) |
| jL | jL (5) | L tentacles | startup [0, 1], active [2, 3], recovery [4] | 2 | 5 / 6 / 8 (then hold 4 to landing) | overhead (jump attack); legs tucked |
| jM | on jL | L tentacles | startup [0, 1], active [2, 3], recovery [4] | 2 | 8 / 6 / 8 | **shares jL** |
| jH | jH (7) | H left claw, downward | startup [0, 1, 2], active [3, 4], recovery [5, 6] | 3 | 12 / 6 / 10 (then hold 6 to landing) | claw from over the head down in front; wings up |
| jE | on jH | H left claw | startup [0, 1, 2], active [3, 4], recovery [5, 6] | 3 | 14 / 8 / 12 | **shares jH**; code adds a wing-flap float (hold frame 0 for 2f) |
| Throw (L+M) | throw (10) | M right claw (grab) | startup [0, 1], active [2], whiff recovery [2, 1] | 2 | 3 / 2 / 20 (whiff) | Cthulhu throw reach 50 px. **On a grab:** frames [3, 4, 5, 6, 7, 8, 9] over 42f: 3 lift (foe held at `Strike_M`), 4 hoist overhead, 5 tentacles wrap, 6 swing over, **7 slam (damage + release)**, 8–9 recover. Back throw = same clip, code flips the foe's landing side. |

## G3 Specials + Madness (42 frames)

| Move | Clip (frames) | Striker / prop | poses | Key frame | Frame data (f) | Notes |
|---|---|---|---|---|---|---|
| Tidal Grasp (↓↙←+H), command grab | special1 (10) | L tentacles (grab box at `Strike_L`, reach ≈ `Strike_L` + 20 px) | startup [0, 1, 2], active [3, 4], whiff recovery [5, 9] | strike (grab) pose 3 | 8 / 4 / 32 whiff | unbreakable. **On a grab:** [5, 6, 7, 8, 9] over 60f: 5 drag in (foe pulled to the face, held at `Strike_L`), 6 squeeze, 7 squeeze harder, **8 release (damage, foe knocked down)**, 9 recover |
| R'lyeh Rising (→↓↘+M), anti-air | special2 (10) | prop **monolith** (own hitbox from its sprite) | startup [0, 1, 2, 3], active [4, 5], recovery [6, 7, 8, 9] | **monolith appears on frame 4** (the summoning surge), ≈ 110 px in front of the anchor | 12 / 6 (Cthulhu) / 28 | 0–2 crouch, claws dig into the floor; 3 wrench; 4 arms flung up, wings spread, head up. The monolith's own clip (erupt, hold, sink) is timed from frame 4. |
| Dream-Sending (↓↘→+L/M), projectile | special3 (10) | code-drawn ripple | startup [0, 1, 2, 3], active [4, 5], recovery [6, 7, 8, 9] | **ripple spawns on frame 4** at the midpoint of `Strike_M` and `Strike_H` | 16 / 4 / 24 | 0–2 claws to the temples, head bowed (gathering); 3 head up; 4 both claws thrust forward, palms open, tentacles flare. L and M versions share the clip (code: speed). |
| Madness: Call of the Deep (180°) | madness (12) | L tentacles (flared) | startup [0, 1, 2, 3, 4, 5], active [6, 7], recovery [8, 9, 10, 11] | 6 | 18 / 5 / 28 | rears up, wings spread high (0–3), gathers (4–5), lunges and roars, the tentacles flung forward (6); caustics overlay in code from frame 6 on hit |

## G4 Wide (44 frames)

| Clip | Frames | fps | Notes |
|---|---|---|---|
| knockdown | 10 | 12 | 0 impact, 1–3 flung back and falling, 4 hits the floor, 5 bounce, 6–7 settle, 8–9 lie (hold 9). Falls backward (screen left of the anchor); the anchor stays at the feet. **Getup = knockdown reversed** (9 → 0). **Thrown** = knockdown frames on a code arc. |
| horror | 12 | 12 | "The Stars Are Right". startup [0, 1, 2, 3, 4, 5] = 40f (the 36f super freeze plays 0–4, then 5), active [6, 7, 8] = 20f gaze reach, recovery [9, 10, 11] = 30f. **Strike pose 6**: striker H (left claw, open palm, reaching far in front, eyes glaring; lunging like 5E). 0–1 rears up, wings spread; 2–4 claws drawn in, head bowed, gathering; 5 head snaps up; 6 reach. The finishing sequence (`fight/horror/cthulhu.js`) uses frames 6–8 in beat 2 (60–120) while the giant palm descends. |
| intro | 22 | 12 | ≈1.8 s one-shot: 0–4 crouched and wrapped in its wings (head down), 5–9 wings unfold, 10–12 rises with wings spread high, 13–17 roar (head back, claws out), 18–21 settles into the fighting stance (frame 21 ≈ idle 0). |

## Code-driven variants (no clips)

walk back (walk reversed), backdash (dash reversed + lean), getup (knockdown reversed), crouch-block (crouch 3),
hit-low / crouching hit (hit + squash), air hit (hit + rotation), thrown (knockdown on an arc), dizzy (hit 1 + wobble),
Snap Out (hit 0 + tremble + flash), defeat (hit 3 squashed to the puddle), 2M (2L), 2E (5E), jM (jL), jE (jH),
wing hover (jump frame 3 held / 2–3 flap).

## Props and FX

- **monolith** (claygen prop, 400 px): appears at special2 frame 4, ≈ 110 px in front of Cthulhu's anchor, on the floor.
- **Dream-Sending ripple** (code): spawns at special3 frame 4, midpoint of `Strike_M` and `Strike_H`.
- **Madness caustics** (code overlay): from madness frame 6 on hit.
- Horror props (giant palm, pedestal) are placed by the finishing-sequence timeline, not by the clip.

## Measured at game size (heightPx 400, side sprites, px from the feet anchor, +x forward / −y up)

| Move | Frame | Striker | Tip |
|---|---|---|---|
| idle (rest) | 0 | L / M / H / E | (87, −156) / (49, −97) / (171, −118) / (−193, −320) |
| 5L | 2 | L | (188, −186) |
| 5M | 3 | M | (206, −257) |
| 5H | 4 | H | (249, −219) |
| 5E | 4 | E | (297, −257) — the longest |
| 2L | 2 | L | (193, −70) |
| 2H | 4 | H | (198, −12) |
| jL | 2 | L | (156, −172) |
| jH | 3 | H | (206, −208) |
| throw | 2 | M | (170, −256) |
| special1 (Tidal Grasp) | 3 | L | (192, −170) |
| madness | 6 | L | (202, −183) |
| horror | 6 | H | (250, −297) |

- At rest the far (left) claw H already hangs forward at x ≈ 171 (three-quarter staging puts the far arm in front), so
  hitboxes must come from the active frames only, never from the idle pose.
- Feet: in side view the near foot's ground edge sits ≈ 12–14 px below the anchor on every frame (the staging);
  the 2H rake claw reaches ≈ 26 px below the anchor on frames 4–5 (near-side floor, not a fault).
- knockdown 7–9 lie to the screen-left of the anchor (body ≈ 430 px long, head end left).

## Template notes (for the other bipeds)

- Strikes twist the chest toward profile (+y 0.3–0.45) and turn the striker +y toward the screen; lunges tilt the
  whole `body` (turn x +0.1…+0.3, world space about the feet) and `move` it +z.
- The near wing is too short to clear Cthulhu's head when swung forward: the 5E pose slides its root up and forward
  (`wingR.move [0, 0.12, 0.18]`), a stop-motion cheat that reads as attached.
- `lib/biped.js` `plantBody(geo, pose, { which, extra, lift })` keeps the feet on the floor as knees bend; named
  wing spreads in the model take the chest's hunch off so they keep their place on screen.

## Balance pass (numbers the code now uses)

The balance pass tuned damage, stun, movement, AI and boxes from seeded CPU-vs-CPU runs (design/GAME_DESIGN.md, AI harness). Frame data moved by at most 3 frames per move and is listed here and in the tables above. No frame data changed.

- Normals: L 42 (was 40), M 72 (was 65), H 98 (was 88), 5E/2E 90 (was 100). Hitstun/blockstun unchanged.
- R'lyeh Rising (623M) 100 (was 90). Tidal Grasp (214H) 190 (was 175).
- Walk 3.3 / 2.7 px/f (was 3.0 / 2.5); dash 18f / 150 px (was 20f / 120 px).
- AI (grappler): from level 3 dashes in between the foe's projectiles; goes for Tidal Grasp more often at grab range (24% of decisions in range at levels 4+, was 14%).
