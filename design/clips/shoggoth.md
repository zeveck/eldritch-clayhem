# Clip contract: Shoggoth

God id `shoggoth`, 1.7 m, target `heightPx` 262. Body plan: blob (`.gamegen/clay/lib/blob.js`).
Model `.gamegen/clay/shoggoth.model.js`; root `body` has the staging turn `[0, -0.6, 0]`.

Strikers (attach points): **L** small pseudopod `podSmall` (`Strike_L`), **M** big pseudopod `podBig`
(`Strike_M`), **H** whole-body slam `dome` (`Strike_H`), **E** eye-studded spike `spike` (`Strike_E`).
All strikers are on the model's own right (−X), the near side in a right-facing sprite: no far-side strikers.
Other points: `Head` (top of the dome), `Core` (centre of mass).

Clips play in place (the game moves the Shoggoth, jumps included). All clips are at 12 fps (on twos) except
idle (8 fps). Frame data below is in sim frames (60/s); each phase's clip frames are spread evenly over its sim
frames, so the **strike pose shows from the first active frame**.

The puddle skirt is wide: in side sprites its near ground edge sits a few pixels below the feet anchor (see the
sprite report numbers at the end). The body never tips about x or z (the skirt would cut the floor); leans are
dome bends.

## Totals

| Group | Clips (frames) | Frames |
|---|---|---|
| G1 core | idle 20 @8 fps (loop), walk 8 (loop), crouch 4, jump 8, dash 6, block 3, hit 4, victory 20 (loop) | 73 |
| G2 normals | 5L 5, 5M 7, 5H 9, 5E 10, 2L 5, 2H 9, jL 5, jH 7, throw 10 | 67 |
| G3 specials | special1 10 (Tekeli-li Rush), special2 10 (Eye Bloom), special3 10 (Protoplasm Spike), madness 12 | 42 |
| G4 wide | knockdown 10, horror 12, intro 22 | 44 |

24 clips, **226 frames**. Clip names in the model and sprite files: `idle walk crouch jump dash block hit victory
5L 5M 5H 5E 2L 2H jL jH throw special1 special2 special3 madness knockdown horror intro`.

## G1 core

- **idle**: 20 frames, 8 fps, loop (2.5 s breath). Sags wide (frame 5), back through rest (10), swells tall
  (15), rest (20 = frame 0). The raised pseudopod sways, the eye-spike ripples. **Seam 19 → 0.**
- **walk**: 8 frames, 12 fps, loop; pose index by distance walked (one cycle ≈ 64 px). An oozing crawl: the mass
  surges forward and stretches (0–2), the skirt gathers and the mass squashes (2–4), surge again (4–6), gather
  (6–8 = 0). The small pseudopod paddles along the floor. **Seam 7 → 0.** Walk back = reversed.
- **crouch**: 4 frames, one-shot, then hold frame 3. Flattens (blob `flatten`, squash ≈0.7): 0 rest → 1–2 down
  with a small overshoot → 3 flattened (held). Crouch-block = frame 3 + flash + 4 px push.
- **jump**: 8 frames, one-shot: rise 3 (0 squat-squash, 1 launch stretch, 2 stretched rising), peak 1 (3, balled
  up, pseudopods tucked), fall 2 (4–5, stretched down), land 2 (6 squash ≈0.75, 7 settle). In place.
- **dash**: 6 frames, one-shot: 0 gather (squash back), 1–3 a low stretched lunge forward (dome bent forward,
  pseudopods trailing), 4 squash stop, 5 settle. Backdash = reversed with a lean.
- **block**: 3 frames, one-shot, hold frame 2: 0 flinch, 1–2 the mass pulls back and squats, the big pseudopod
  curls across the front as a shield.
- **hit**: 4 frames, one-shot: a jiggle recoil. 0 the mass slaps back (dome bent back, stretched), 1 squashes
  wide, 2 jiggles forward past rest, 3 settles near rest. Hit-low / crouching hit = hit + squash; air hit = hit +
  rotation; dizzy = frame 1 + wobble; Snap Out = frame 0 + tremble; Defeat = frame 3 squashed to the puddle prop.
- **victory**: 20 frames, 12 fps, loop: a gloating, eye-rolling wobble. The dome rolls side to side (left 5,
  right 15), the face lobe tips back to "laugh", the big pseudopod waves overhead, the eye-spike flicks.
  **Seam 19 → 0.**

## G2 normals

| Move | Striker | Frames | poses (clip frames) | Sim frames startup / active / recovery | Strike pose |
|---|---|---|---|---|---|
| 5L | L small pseudopod (jab, straight forward at waist height) | 5 | `{ startup: [0, 1], active: [2], recovery: [3, 4] }` | 4 / 3 / 8 | 2 |
| 5M | M big pseudopod (rears, then hooks down and forward) | 7 | `{ startup: [0, 1, 2], active: [3], recovery: [4, 5, 6] }` | 8 / 4 / 14 | 3 |
| 5H | H whole-body slam (rears up and back, slams forward and down) | 9 | `{ startup: [0, 1, 2, 3], active: [4], recovery: [5, 6, 7, 8] }` | 13 / 5 / 20 | 4 |
| 5E | E eye-spike (whips up over the top and stabs forward and down: **overhead**, longest reach) | 10 | `{ startup: [0, 1, 2, 3, 4], active: [5], recovery: [6, 7, 8, 9] }` | 16 / 4 / 24 | 5 |
| 2L | L small pseudopod, from the flatten (low jab along the floor) | 5 | `{ startup: [0, 1], active: [2], recovery: [3, 4] }` | 4 / 3 / 9 | 2 |
| 2H | M big pseudopod, from the flatten (low **sweep** along the floor, knockdown) | 9 | `{ startup: [0, 1, 2, 3], active: [4, 5], recovery: [6, 7, 8] }` | 12 / 6 / 22 | 4 |
| jL | L small pseudopod (jab down and forward in the air, overhead) | 5 | `{ startup: [0, 1], active: [2], recovery: [3, 4] }` | 4 / 6 / 8 | 2 |
| jH | H whole-body slam in the air (the mass flops down and forward, overhead) | 7 | `{ startup: [0, 1, 2], active: [3, 4], recovery: [5, 6] }` | 11 / 8 / 10 | 3 |
| throw | M + L pseudopods grab, the dome engulfs, spits out | 10 | `{ startup: [0], active: [1], recovery: [2..9] }` | 3 / 2 / 40 (on a hit: the throw sequence, see below) | 1 |

- 2L, 2H start from the crouch hold pose (flattened) and end in it; 5x normals start and end at rest.
- 2H active frame 5 is the sweep's follow-through (the pseudopod still at reach, swept a little further).
- **Shared clips and code offsets:**
  - **2M** = 2L with the active frame held 1 frame longer (4 / 4 / 9) and a 16 px step-in; striker L.
  - **2E** = 5E started from the crouch (same frames and data).
  - **jM** = jL (striker L; frame data 6 / 6 / 8 in code).
  - **jE** = jH (striker H; frame data 13 / 8 / 10 in code).
- **throw** (striker M): 0 reach-ready, **1 grab** (both pseudopods reach forward, Strike_M at the grab point),
  2–3 pulls in, 4–6 the dome rears over and engulfs (the victim is hidden behind by code, drawn under), 7
  squeezes, 8 spits forward (release frame, the victim flies), 9 settle. On a whiff: frames 0–1 then 9 (code),
  recovery 20. Back throw: the same clip; the code flips the victim's launch.

## G3 specials and Madness

- **special1, Tekeli-li Rush** (↓↘→ + M/H): striker H (`Strike_H`, the front of the mass). 10 frames.
  0–2 startup: the mass gathers back and squashes low, eyes everywhere; **3–8 active, a rolling / sliding loop**
  (a squashed, forward-leaning blob whose mass ripples front-to-back in a 6-frame cycle, the face lobe tumbling,
  the pseudopods tucked); 9 recovery: a squash-stop and settle.
  `poses: { startup: [0, 1, 2], active: [3, 4, 5, 6, 7, 8], recovery: [9] }`. Frame data: startup 12, active
  24 (M) / 36 (H) with the loop 3–8 repeating every 12 sim frames (seam **8 → 3**), recovery 18. The game moves
  the Shoggoth forward during active (M slower and shorter, H faster and longer). Strike pose 3.
- **special2, Eye Bloom** (↓↙← + L): no striker (armour). 10 frames. 0–2 startup: the mass shrinks in then
  puffs up big and round, pseudopods spread; **3 the clay-eye prop appears** (code adds 6–8 `clay eye` props
  around the dome, blinking open on 3–4); 3–6 active (puffed, eyes open; the next hit is absorbed while the
  eyes stay, up to 4 s, code); 7–9 recovery, settle to rest with a wobble.
  `poses: { startup: [0, 1, 2], active: [3, 4, 5, 6], recovery: [7, 8, 9] }`; startup 8, active 12, recovery 14.
  Strike pose (the puffed pose for the preview strip) 4.
- **special3, Protoplasm Spike** (→↓↘ + H): anti-air, striker M (the big pseudopod stabs straight up and a little
  forward, stretched thin as a spike; `Strike_M` at its tip). 10 frames. 0–2 startup (dips down, squashes, pod
  coils low), **3 strike pose** (the pod at full upward reach, the mass stretched tall), 4 still at reach (a
  little higher, follow-through), 5–9 recovery (retract, squash, settle).
  `poses: { startup: [0, 1, 2], active: [3, 4], recovery: [5, 6, 7, 8, 9] }`; startup 6 (invulnerable to air
  attacks 1–8, code), active 8, recovery 26.
- **madness, "Tekeli-li!"** (90°): striker H (`Strike_H`, the face lobe surges forward with both mouths gaping:
  a shriek and a bite-shove). 12 frames. 0–4 startup: the mass draws back and swells tall (stretch), eyes and
  mouths up; **5 strike pose** (the dome thrown forward, face lobe at full reach); 6 still at reach (shriek
  shudder); 7–11 recovery. `poses: { startup: [0, 1, 2, 3, 4], active: [5, 6], recovery: [7, 8, 9, 10, 11] }`;
  startup 18, active 6, recovery 24. Prop: on hit, the `clay eye` overlay at the screen edges (blinking, 1 s,
  code) from the first active frame.

## G4 wide

- **knockdown**: 10 frames, one-shot (fall + lie). 0 struck (dome slapped back, stretched), 1–2 flung back and
  tipping, 3 splat (squash ≈0.45, pseudopods splayed, spike flopped), 4–5 a jiggle rebound, 6–9 lying flat as a
  puddle, eyes drooping (6 and later nearly still). Getup = reversed. Thrown = these frames on a code arc.
- **horror, "At the Mountains of Madness"**: 12 frames (windup + gaze). Striker H (`Strike_H`). 0–4 windup (super
  freeze plays over 0–2): the mass rears up huge and stretched, pseudopods spread wide, mouths open; **5 strike
  pose / gaze**: the whole mass lunges forward and over, dome bent far forward, both pseudopods reaching past the
  front (the engulf); 6–7 held at reach (the grow-over continues); 8–11 recovery back to the stance.
  `poses: { startup: [0, 1, 2, 3, 4], active: [5, 6, 7], recovery: [8, 9, 10, 11] }`; startup 20 (after the 36f
  freeze), active 20 (the reach-ahead gaze strike), recovery 30. Finisher beat 2 (60–120) plays frames 0–7 and
  the code grows the sprite to 1.6× over the victim; beat 4's squeezed lump is a separate prop.
- **intro**: 22 frames (≈1.8 s), one-shot, ends at rest (the fighting stance = idle frame 0). Code first slides a
  squashed copy in from offstage ("pours in"), then plays: 0–3 a flat dome (squash ≈0.4, pods and spike sunk
  flat), 4–9 it heaves up in two surges, 10–13 stretches tall with an overshoot, the spike and big pseudopod
  rising, 14–17 settles with a wobble, 18–21 eyes "look" left-right (head turns), the pod raised, rest.

## Hitboxes

Per the design: on each move's active frames, a box round the striker's tip point (L 36, M 48, H 60, E 72 px),
extended 40% back toward `Core`. Tekeli-li Rush and Madness use `Strike_H`; Protoplasm Spike uses `Strike_M`;
Eye Bloom has none. Specials use M size (48) except Rush (H, 60) and Horror (72).

## Sprites (rendered)

`sprites shoggoth --dir .gamegen/candidates/models --angle side --dirs 1 --no-shadow`, two passes (256, then sized):

| Group | Folder | `--size` | Frame (w×h) | Anchor | heightPx | Bytes |
|---|---|---|---|---|---|---|
| G1 core | `.gamegen/candidates/sprites/shoggoth/G1` | 330 | 470×330 | [228, 284] | 262 | 8,599,869 |
| G2 normals | `.gamegen/candidates/sprites/shoggoth/G2` | 351 | 502×351 | [218, 285] | 261 | 8,062,485 |
| G3 specials + madness | `.gamegen/candidates/sprites/shoggoth/G3` | 383 | 486×383 | [226, 339] | 262 | 5,093,873 |
| G4 knockdown, horror, intro | `.gamegen/candidates/sprites/shoggoth/G4` | 346 | 573×346 | [278, 298] | 262 | 5,360,893 |

- **Ground line:** the puddle skirt's near edge sits **≈21 px below the anchor** at game size (20–26 px with the
  boil, standing clips). When the skirt is squashed wide it reaches lower: crouch / 2L / 2H ≈ 25–32 px, Rush
  ≈ 25–29 px, knockdown lying ≈ 34 px, intro's flat dome ≈ 30 px. Air clips (jL, jH) hang lower (to 56 px; in the
  air). Hurtbox / foot code should take the anchor as the floor point, not the alpha bottom.
- **Strike tips on the strike-pose frame** (px from the anchor, facing right, +y down): 5L `Strike_L` [193, −77];
  5M `Strike_M` [194, −55]; 5H `Strike_H` [150, −70]; 5E `Strike_E` [234, −120]; 2L `Strike_L` [210, 16];
  2H `Strike_M` [199, 7]; jL `Strike_L` [150, 27]; jH `Strike_H` [138, −64]; throw `Strike_M` [171, −37];
  Rush (special1 f3) `Strike_H` [88, −96]; Protoplasm Spike (special3 f3) `Strike_M` [36, −296]; Madness f5
  `Strike_H` [134, −85]; Horror f5 `Strike_H` [155, −73]. Idle `Core` [9, −65], `Head` [4, −158].

## Balance pass (numbers the code now uses)

The balance pass tuned damage, stun, movement, AI and boxes from seeded CPU-vs-CPU runs (design/GAME_DESIGN.md, AI harness). Frame data moved by at most 3 frames per move and is listed here and in the tables above. No frame data changed.

- Normals: M 56 (hitstun 19, blockstun 15), H 94 (was 90); 5H steps in 32 px over its startup (code motion); 2M 50.
- Tekeli-li Rush: M 86, H 95; the rush stops on contact (recoil 40 px, then recovery; sim `recoil`), blockstun M 16 / H 13, so a blocked rush is punishable.
- Walk 4.4 / 3.6 px/f; dash 13f / 180 px.
