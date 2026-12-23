# Eldritch Clayhem

*The stars are right. The gods are clay. Someone's losing their mind.*

## Pitch

A 2D claymation-style fighting game. Lovecraft's Great Old Ones are lumpy plasticine puppets that move on twos and brawl across a tabletop cosmos. Underneath, it's a real fighter: four attack buttons, chains, throws and breaks, quarter-circle specials. On top, every god has wild, screen-warping specials. Each has a **Madness** attack that twists the opponent's controls 90°, 180° or 270°. Each has a **Horror**: a full-meter finisher that turns a lethal hit into a short, reality-melting cinematic. No blood, ever. Losing means losing your mind, not your life.

## Settings

- Platform: desktop (the request's `--target desktop`, read as the platform; keyboard and controllers)
- Target: web (plain HTML and JavaScript, no build step), so it can be published
- 3D: no. Stop-motion: yes: 2D clay sprites rendered from claygen models
- Scope: **large**: 9 fighters, story mode, vs CPU (single match and ladder), local versus, training, 9 stages
- Kinds: fighting game (no genre guide applies)
- Budget: $50 for generated pictures and audio (claygen sculpting is free)
- Tools: imagegen2 (OpenAI), nanogen (Gemini), audiogen (ElevenLabs, Creator plan), claygen (clay models → sprites, props, portraits, title scene), playwright-cli, ffmpeg, Pillow. anim8gen is not needed: clay sprites replace it.
- Gamepad: yes (two controllers for local versus). Controls: changeable. Feedback: on (Ctrl+Shift+F)
- Credit: Rich Conlan
- Decisions made on the player's behalf:
  - **9 fighters** (the request said 8–12): 6 from the start, 3 unlocked by story mode. Each god has **24 unique clay clips** plus code-driven variants. 9 done richly beats 12 done thinly; more can come with `--change`.
  - "Unlock by beating story mode, perhaps as different characters": the first story clear unlocks **Nyarlathotep**; clears with **3 different fighters** unlock **the King in Yellow**; clearing story **as Nyarlathotep** unlocks **Yog-Sothoth** (the story's usual final boss).
  - "Flipped 90 or 180 degrees": each god's Madness has its own rotation (90°, 180° or 270°). Only the **directions** rotate. Buttons never change, so Snap Out is always reachable.
  - The "common easy-to-do move" to restore controls is **Snap Out**: its own key (Space / C / L1). It costs 20% of max health and can never KO (stops at 1 HP).
  - Buttons are **strengths** (Light, Medium, Heavy, Eldritch), laid out as a 2×2 block like Tekken's four limb buttons. Each god maps each button to one body part (its "strikers", below), so a button always means the same limb on that god.
  - Online play is not built now. The fight simulation is deterministic and input-driven, so rollback netcode over a Cloudflare Worker / Durable Object can be added later (see Determinism).
  - Lovecraft's creations are public domain. Designs are our own, worked from the stories (and Chambers' *The King in Yellow*), not from games or later adaptations.

## The player's fantasy

You are a cosmic god made of plasticine, smashing other cosmic gods on a toy-theatre set under painted stars. When you land the big one, the screen bends, colours invert, the world becomes your nightmare, and your rival ends up a tiny statuette on a shelf.

## Core loop

- **10 seconds:** footsies with walks, dashes and pokes; block high and low; land a chain (Light → Medium → Heavy → Eldritch) and cancel into a special; throw a blocker; jump in, get anti-aired.
- **1 minute:** a round (99 s, 1000 HP each). Build the **Dread** meter. Spend 50 on a Madness to twist their controls, or save 100 for a Horror. The maddened player chooses: fight rotated, or Snap Out for 20% health.
- **Session:** story runs (7 fights, rival, boss, an ending per god; ≈15 min) unlock the hidden three; versus a friend or the CPU; training to learn combos.
- **What it lives or dies by:** hits that *feel* good. Clear startup, hitstop, crunchy sound, readable clay strike poses, and specials that delight.

## Controls

The game shows **4 attack buttons** plus three shortcuts. "Forward" and "back" are relative to facing.

| Action | Keyboard P1 (solo) | Keyboard P1: Left half (shared keyboard) | Keyboard P2: Laptop (default) | Keyboard P2: Numpad | Gamepad (PS / Xbox) |
|---|---|---|---|---|---|
| Move / crouch / jump | WASD (also arrows when P2 isn't on keyboard) | WASD | Arrow keys | Arrow keys | Left stick or d-pad |
| Light (top-left) | U | R | ; | Numpad 7 | □ / X |
| Medium (top-right) | I | T | ' | Numpad 8 | △ / Y |
| Heavy (bottom-left) | J | F | . | Numpad 4 | ✕ / A |
| Eldritch (bottom-right) | K | G | / | Numpad 5 | ○ / B |
| Throw (= Light+Medium) | O | Y | [ | Numpad 9 | R1 / RB |
| Madness (= Heavy+Eldritch, 50 Dread) | L | H | ] | Numpad 6 | R2 / RT |
| Snap Out (own key only) | Space | C | , | Numpad 0 | L1 / LB |
| Dash / backdash | double-tap forward / back | same | same | same | same, or L2 / LT + direction |
| Horror (100 Dread) | ↓↘→ + Madness (or ↓↘→ + Heavy+Eldritch) | same | same | same | same |
| Pause (fixed) | Escape (P also) | Escape | Escape | Escape | Options / Menu |
| Training reset (fixed) | Backspace | Backspace | Backspace | Backspace | Share / View |
| Report a bug (not bindable) | Ctrl+Shift+F | | | | |

- **The 2×2 shape matches the pad:** U I / J K (and R T / F G) sit where □ △ / ✕ ○ sit in How to Play pictures. Throw is "both top buttons", Madness "both bottom buttons".
- **Shared keyboard:** when P1 and P2 are both on the keyboard, P1 switches to the **Left half** preset, so the two players' hands don't overlap. Solo, P1 keeps U I J K.
- **No game key uses Ctrl, Shift, Alt or Meta** (Ctrl+Shift+F is the bug report). The Controls screen refuses them as bindings.
- **Specials:** ↓↘→ + button (quarter forward), ↓↙← + button (quarter back), →↓↘ + button (dragon punch). 12-frame lenient motion buffer; ↓↘→↓↘→ is accepted for the dragon punch.
- **Blocking:** hold back (stops highs and mids), down-back (stops lows and mids; not overheads). Jump-ins and marked specials are overheads.
- **Menus:** arrows/WASD or stick/d-pad move. Confirm: Enter, the device's Light key (U / R / ; / Numpad 7) or ✕ / A. Back: Escape, the device's Medium key (I / T / ' / Numpad 8) or ○ / B. Mouse works on every menu button. In character select each player moves their own cursor with their own device. **Menus and pause ignore Madness rotation.**
- **Glyphs:** directions and buttons are drawn as code icons (Fredoka has no ↘ ↙). Bound keys show as key-cap icons ("[L]"), pad buttons as their shapes. Move lists spell out Light, Medium, Heavy and Eldritch, so the "L" key is never confused with Light.
- **Devices panel** (versus setup, Training, and Settings → Controls): shows who is which device and lets players swap. P2's shared-keyboard preset is **Laptop** by default (works on any keyboard); **Numpad** is one click. A **Key test** strip lights each key as it's pressed, so players can spot keyboard ghosting. The panel says: "Two people on one keyboard can drop presses; controllers are best."
- **Controls screen** (Settings → Controls): per player, every action (Up, Down, Left, Right, Light, Medium, Heavy, Eldritch, Throw, Madness, Snap Out, Dash) rebindable for keys and controller buttons; Pause and Training reset fixed. All prompts, How to Play pages and move lists read labels from the bindings.
- **Keys are read by `event.code`** (layout-independent positions). During a fight, every bound key's default action is prevented (no page scroll on arrows or Space). Arrows and Space are always prevented on game screens.
- **Controller unplugged mid-fight:** the game auto-pauses: "Controller 2 disconnected. Reconnect it, or press any key or button on another device to take over." The fight resumes only from that prompt.
- **On other devices:** with touch alone, menus work by tapping, but fights need a keyboard or controller. The title shows "Plug in a controller or keyboard to fight" when only touch is seen.

### Input rules (sim side)

1. Each device writes a **screen-space** bitmask per frame: up, down, left, right, L, M, H, E, Throw, Madness, Snap Out, Dash.
2. **Madness rotation is applied to the screen-space directions first** (rotate the up/down/left/right vector by the angle). The AI's bitmask goes through the same step.
3. **Then** forward/back is resolved from facing, and motion inputs are read from the rotated, facing-resolved history. So a maddened player's ↓↘→ is rotated too.
4. **Chords** (L+M = Throw, H+E = Madness, ↓↘→ + H+E = Horror) count only when both buttons go down **within 2 frames** of each other.
5. **Chain cancels win over chords.** During a normal's active or recovery frames, a newly pressed button is read as a chain cancel first; the earlier-held button doesn't pair with it. So L→M in a chain never throws, and H→E never fires Madness by accident.
6. **A late chord converts.** If the second button of a chord comes within 2 frames, while the first button's normal is still in startup, the normal becomes the chord's move (Throw, Madness or Horror).
7. **Chord fallback:** H+E with under 50 Dread is read as an Eldritch normal. ↓↘→ + H+E with 50–99 Dread is a Madness.
8. Buttons buffer 6 frames; negative edge off.
9. Unit tests cover rotation × facing (4 angles × 2 facings × 8 directions), chord vs chain timing, late-chord conversion and chord fallback.

## The cast

One `pixelsPerMeter` for the whole cast: **154 px/m** at the 1280×720 logical screen. Cthulhu (2.6 m) stands ≈400 px; Mi-Go (1.5 m) ≈231 px.

### Moves

Each god has 4 standing normals, 3 crouching normals (2E is the same move as 5E, started from a crouch), 2 jumping normals (jL/jM share a clip, jH/jE share a clip), a throw, 3 specials, Madness and Horror.

| # | God | Style | Specials (input) | Madness (rotation) | Horror |
|---|---|---|---|---|---|
| 1 | **Cthulhu**, Dreamer in R'lyeh | Big grappler, slow walk, huge reach, wings for a short hover | *Tidal Grasp* (↓↙←+H: command grab, face tentacles drag in); *R'lyeh Rising* (→↓↘+M: green-stone monolith erupts, anti-air); *Dream-Sending* (↓↘→+L/M: slow floating psychic ripple) | *Call of the Deep*: 180° | "The Stars Are Right" |
| 2 | **Father Dagon**, Deep One patriarch | Rushdown brawler, swim-dash | *Innsmouth Surge* (↓↘→+H: rides a clay wave forward, punch); *Esoteric Order* (↓↙←+M: three Deep One heads pop from puddles, a trap); *Shoal Slap* (↓↘→+L: fish projectile flurry) | *The Innsmouth Look*: 90° (fish-eye lens) | "Y'ha-nthlei" |
| 3 | **Shub-Niggurath**, Black Goat of the Woods | Zoner, set-play | *Dark Young* (↓↙←+H: hooved tree-minion stomps forward); *Thousand Young* (↓↘→+L/M: goat kids bounce across the floor); *Root of the Wood* (→↓↘+M: roots erupt under the foe at range) | *Iä! Iä!*: 180° (forest-green vignette) | "The Goat with a Thousand Young" |
| 4 | **Shoggoth** | Fast rushdown, morphing mix-ups | *Tekeli-li Rush* (↓↘→+M/H: rolling blob charge); *Eye Bloom* (↓↙←+L: sprouts clay eyes, absorbs one hit); *Protoplasm Spike* (→↓↘+H: pseudopod anti-air) | *Tekeli-li!*: 90° (blinking clay eyes at the screen edges for 1 s) | "At the Mountains of Madness" |
| 5 | **Mi-Go**, Fungus from Yuggoth | Aerial, gadgets, air dash | *Brain Cylinder* (↓↘→+L/M: lobbed canister, bounces twice); *Wing-Glide* (in air ↓↘→+H: diagonal air-dash strike); *Spore Cloud* (↓↙←+M: lingering cloud, slows) | *Whispers in Darkness*: 270° (buzzing voices, static) | "The Journey to Yuggoth" |
| 6 | **Elder Thing**, Old One of the Antarctic | Technical, defensive, fan wings | *Star-Head Flare* (↓↘→+L/M: five-pointed burst projectile); *Fan Gust* (↓↙←+M: wind push, no damage, big pushback); *Shoggoth Whistle* (→↓↘+H: a mini shoggoth slides in from behind for one hit) | *The Nameless City*: 90° (frost creeps over the screen edges) | "Frozen Aeons" |
| 7 | **Nyarlathotep**, the Crawling Chaos *(unlock 1)* | Trickster: teleports, mirror images | *Black Pharaoh's Step* (↓↙←+L/M/H: teleport behind / in front / above); *Thousand Masks* (↓↘→+M: parry stance that answers with a mask strike); *Shining Trapezohedron* (↓↘→+L: projectile that inverts screen colours briefly) | *The Crawling Chaos*: 90°, turning another 90° every 3 s | "The Haunter of the Dark" |
| 8 | **The King in Yellow** *(unlock 2)* | Long range, elegant, cloth whips | *Tattered Mantle* (↓↘→+M/H: long cloth lash); *The Yellow Sign* (↓↙←+L: glowing sigil trap); *Mist of Hali* (→↓↘+M: mist that slows the foe) | *Have You Seen the Yellow Sign?*: 180° (yellow grade, twin suns) | "Carcosa" |
| 9 | **Yog-Sothoth**, the Gate and the Key *(unlock 3)* | Floating, keep-away, time tricks | *All-in-One* (↓↘→+L/M: iridescent spheres orbit, then fire); *The Gate* (↓↙←+M: portal pair: enters one, exits the other); *The Key* (→↓↘+H: rewinds the foe's position by 1 s) | *Beyond the Gate*: 90°, then 180°, then 270° (cycles every 2 s) | "Through the Gate" |

- **Everyone crouches.** Shoggoth crouches by flattening; Yog-Sothoth by pulling its spheres in low. They crouch-block and use crouching normals like everyone else; only the pose differs.
- **Yog-Sothoth floats but counts as grounded:** lows hit it, throws catch it, and it blocks like any standing fighter.
- **Rotation changes are warned:** for Nyarlathotep and Yog-Sothoth, the compass ticks and flashes 0.5 s before the next turn.
- Each god also has: an intro (≈2 s), a victory pose, a defeat (code melt, below), and a victory quote per opponent (2–3 lines each).

### Look, strikers and rivals

Silhouettes must differ in shape first, colour second. The risky pairs are Cthulhu/Dagon, Cthulhu/Mi-Go, Mi-Go/Elder Thing, Shub-Niggurath/Shoggoth and Shoggoth/Yog-Sothoth; each line says what separates them.

**Where a concept picture and this table differ, the table wins.** The sculpt follows the table. The concept pictures (design/mockups/) are references for mood and detail. Dagon, Shub-Niggurath and Shoggoth were re-rolled to match the table. Mi-Go and Elder Thing keep their pictures; the table follows the Mi-Go picture, and Elder Thing's green star-head is sculpted violet.

| God | Silhouette and colour | L striker | M striker | H striker | E striker | P2 colour (code) | Rival |
|---|---|---|---|---|---|---|---|
| Cthulhu | Tallest; top-heavy octopus head with a face-tentacle beard; bat wings folded **high above the shoulders**; hunched. Sea-green, dark-green wings, yellow eyes. | face tentacles | right claw arm | left claw arm (overhead) | wing (buffet, longest reach) | violet | Dagon |
| Dagon | Lean fish-frog, **no wings, no face tentacles**; leans forward; arms to the knees; coral-pink fin crest down the back; thick fish tail. Slate blue with pale belly and coral-pink fins. | right webbed hand | left webbed hand | tail | fin-crest headbutt | rust | Cthulhu |
| Shub-Niggurath | **Widest and lowest**: a horned mass of mouths and tentacles on **four short goat legs, no arms**. Black-violet, bone horns, sickly-yellow eyes. | front tentacle | front hooves | mouth tendrils (big sweep) | horns (ram) | moss green | Nyarlathotep |
| Shoggoth | **Grounded, wide, bottom-heavy dome**, **no legs**, many eyes, one raised pseudopod at rest. Glossy black-teal with pale-green eyes. (Against Shub: legless dome vs four-legged horned mass.) | small pseudopod | big pseudopod | whole-body slam | eye-studded spike | oil-purple | Elder Thing |
| Mi-Go | **Spindly, upright** fungus-crab: thin limbs, bat-like membrane wings, antennae-covered ellipsoid head. Salmon-pink fungus, grey pincers. (Against Cthulhu: pink not green, thin not bulky, antennae head not octopus head; shortest of the cast.) | right pincer | left pincer | leg kick | wing buffet | pale lilac | King in Yellow |
| Elder Thing | **Tall upright barrel** with a starfish head on top, five-armed base, fan wings at the sides. Olive-grey barrel, **violet** star-head. | arm tendril | fan-wing edge | starfish base (stomp) | star-head | ice blue | Shoggoth |
| Nyarlathotep | Tall, thin humanoid Black Pharaoh, faceless; tall gold headdress. Black and gold; three red eyes when attacking. | right hand | left hand | leg kick | shadow tendril from the back | white and silver | Shub-Niggurath |
| King in Yellow | Tall, robed, **widest at the ragged hem**; pallid mask. Yellow ochre robe, pale mask. | right sleeve lash | left sleeve lash | kick under the robe | mantle (long whip) | crimson | Mi-Go |
| Yog-Sothoth | **Floating cluster of glowing spheres**, never touching the floor, light-coloured. Opal: pink, teal and gold sheen. | small orb | medium orb | large orb | chain of spheres (tendril) | dark bronze | Shub-Niggurath ("a family quarrel": Lovecraft names Shub-Niggurath as Yog-Sothoth's mate) |

- Every striker is a **bending part** (`part.bend({ bones: 3 })`) with an attach point at its tip: `Strike_L`, `Strike_M`, `Strike_H`, `Strike_E`. Every model also has `Head` (top centre of the head) and `Core` (centre of mass) attach points.
- **Which side the sprite shows:** facing right, a sprite shows the model's **own right side** (−X; claygen runtime.md, "Which side a sprite shows"). Right-side strikers are the near side. A left-side striker (Cthulhu's H claw, the left hands, pincers and sleeves) must **swing in front of the body**, toward the camera, so it isn't hidden. One-sided details go on −X. The vertical slice checks one of each.
- **Silhouette check:** before any clip is keyed, render all 9 idle poses side by side as black silhouettes at game size. Each must be nameable from the silhouette alone. Then render them in colour, side by side, on the R'lyeh stage.
- **P2 colour** appears when both players pick the same god, or when a player presses Throw on the select screen. It's a code hue/value shift (`ctx.filter` drawn into an OffscreenCanvas), pre-tinted into a copy of the atlas at load (only in a mirror or by choice).

## Fighting rules

- 60 updates a second, fixed step. Health 1000. A story boss has **1100** (tuned on the slice: an intermediate player, level 5 with perfect low blocking, beats the level-7 boss in ≈30% of best-of-3 matches; allowed range 1100–1300. Balance pass, nine gods: 22% across the cast, 26.5% vs Yog-Sothoth, 22% vs Nyarlathotep unmasked).
- **Rounds:** best of 3 (settings: 1/3/5), 99 s timer (settings: 60/99/∞). Time out: higher health % wins; equal is a draw round. Story and Ladder fights 1–3 are always one round.
- **Edge cases** (a match always ends):
  - A double KO is a draw round. Nobody gets a round.
  - A match of "best of 2N−1" plays at most 2N−1 rounds. If nobody has N wins by then, one **Sudden Death** round follows (30 s timer, announced "Sudden death").
  - If Sudden Death is also a draw: in Story and Ladder it counts as a loss (Continue offered); in Vs CPU single match and Versus the match is a **Draw** (Rematch offered).
- **Normals:** L 4–5f startup, M 7–9f, H 11–14f, E 12–18f (each god's own wild normal: a launcher, an overhead or a long poke). **Chains:** L→M→H→E on hit or block; any normal cancels into a special. Crouching H is a low sweep (knockdown). Jump attacks are overheads.
- **Hits:** hitstop 6/8/11/13f by strength; hitstun and blockstun per move; pushback; corner push. A hit during the foe's startup is a **Counter** (+2 hitstun, "Counter!" pop-up and sound). Juggles are limited by gravity scaling per hit. Damage scaling 100/100/80/70/60…% (min 30%).
- **Throws:** L+M (or Throw) at close range (see Box model), 3f startup, unblockable; hold back for a back throw. **Throw break:** L+M/Throw within 10f of being grabbed. Can't throw a foe in hitstun or blockstun. Command grabs (Cthulhu) can't be broken.
- **Dread meter** (0–100): each move lists +3 to +8 Dread points, scaled by 0.38 (harness-tuned in the balance pass, was 0.45: +1.14 to +3.04 for hitting), +half that for being hit, +0.8 per block (was 0.9), a slow trickle while walking forward. **Dread carries between rounds.** Shown under the health bar, glowing at 50, a pulsing sigil at 100.
- **Ready prompts:** when Dread reaches 50, a small plate under the meter shows the bound input as icons (key-cap [L] + "Madness"). At 100: ↓↘→ icons + [L] + "Horror". Shown the first 3 times each per session, then only when "Show inputs" is on.
- **Madness** (50 Dread): each god's own move (a 12f super freeze, then ≈18f startup, slow, beatable, blockable). It **cancels from M, H or E normals on hit**. On hit the foe is **Maddened** for 10 s: their directions are rotated by the god's angle.
  - The maddened player's side shows: a compass sigil with **live arrows** (which screen direction now jumps, and which now blocks); a plate "Snap Out" with their own key-cap ([Space], [C], [,], [Num 0] or L1); a draining ring; a swirly portrait; a subtle warp on their half (never over 4 px on the fighters).
  - Maddened again while maddened resets the timer and takes the new caster's rotation.
- **Snap Out:** its own key, while Maddened and not in hitstun, blockstun or a throw. 12f, a clutch-head pose with a bright shock flash. Costs 200 HP (20% of max), stopping at 1 HP. Controls restore at once. Doing nothing, Madness wears off after 10 s.
- **Horror** (100 Dread): ↓↘→ + Madness (or ↓↘→ + H+E). It **cancels from any normal or special on hit**. Super freeze (36f, screen darkens, the god's name in eldritch script); a 20f reach-ahead "gaze" strike. Blocked: chip only, meter spent. Hit:
  - if 350 (unscaled) takes the foe to 0 → the **Horror finishing sequence** (360f ≈ 6 s, below), and the round ends: "HORROR!";
  - otherwise → 350 damage with a 90f screen-warp cinematic, and the fight goes on.
  - Horror damage is **never scaled** by combo scaling.
  - Two Horrors that hit on the same frame: both deal 350. If both are lethal, it's a double KO (a draw round, no finisher).
  - Skipping: after a finisher has been seen once (saved), **only the winner** may skip it (any button); against the CPU, the human may skip.
- **Tuning targets** (checked by the AI harness): at CPU levels 5–8, Dread first reaches 50 after 30–40 s of a match; a Horror lands about once per match (0.5–1.5). Balance pass result: 30.5 s and 0.58 Horrors per match.
- **KO: "SANITY LOST"**: slow motion; the loser melts (code: stepped squash on twos down to a puddle prop tinted in the loser's main colour, with a dizzy spiral). It goes down once and stays down to the results screen, and the winner's pose runs on; after a Horror the loser is already down, and after a double KO both stay down, even when the match ends in a draw.

## Modes and structure

- **Story ("The Stars Are Right")**: pick a god, then a difficulty (Easy / Normal / Hard / Nightmare; the last choice is saved as the default). Prologue: three Necronomicon-page cards with narration: the stars align, R'lyeh rises, every Great Old One races for the Gate. Then 7 fights:
  1. Fights 1–5: five opponents in a **fixed order per god**, each on its home stage. The pool is all 9 gods **minus** yourself, your rival, and your boss. Locked gods can appear here (a preview of who's coming); beating them doesn't unlock them.
  2. Between fights: a one-line interlude card from Nyarlathotep's whispers (lore: the Necronomicon, Alhazred, Miskatonic, Innsmouth, Kadath, Yuggoth).
  3. Fight 6: the **Rival** (table above), with a 3-line exchange first.
  4. Fight 7: the **Boss**: Yog-Sothoth at the Gate (1100 HP). **Yog-Sothoth's own boss is Nyarlathotep unmasked** (1100 HP, on the Starry Wisdom Church stage).
     - "Unmasked" is a code treatment of Nyarlathotep's normal sprites: 1.15× scale, a darker grade, the three burning eyes always on, a red rim light. No extra asset.
  - Ending: one painted card per god plus 3–4 lines of narrated text, then any "Unlocked!" card.
  - Losing a fight: Continue (restarts that fight) or Quit. After 3 losses on the same fight, Continue also offers **"Continue on Easy"** (Easy for the rest of the run).
- **Vs CPU:**
  - **Single match**: pick both gods, stage, and difficulty: Cultist (level 2), Acolyte (4), High Priest (6), Elder (8).
  - **Ladder**: a 7-fight run like story without the cards. Fights 1–5 random from the unlocked roster minus yourself, your rival and your boss (repeats allowed if the pool is short); fight 6 your rival; fight 7 your boss (as in story). Same ramp as story.
- **Versus (2 players)**: each picks with their own device; stage select (or random). Settings → "Open all fighters in Versus" makes every god pickable here only (for couch play); story unlocks are unchanged.
- **Training**: practise against a dummy (any god, any stage).
  - Dummy modes: stand / crouch / jump / block all / block after first hit / **playback once** / **playback loop** / CPU at any level 1–8.
  - **Record** (one device is enough): hold Training reset for 1 s. A "REC 3-2-1" count shows, then **your device drives the dummy** for up to 10 s (a draining bar) while your own fighter stands still. Hold Training reset again (or let the bar run out) to stop. The dummy mode switches to playback loop.
  - Tap Training reset (released in under 1 s) to put both back at the centre.
  - Health and Dread refill toggles; Madness on yourself (pick the angle) to practise Snap Out and rotated play; show hitboxes; input history.
  - From the training pause: Move List, change either god, change stage. Changing a god shows the clay-thumb loader while its atlases load.
  - The move list's "try it" checklist ticks each move off as you land it.
- **Move List** (from every pause, Training, the select screen, How to Play and the Gallery):
  - In a fight it opens on the pausing player's god. Each tab shows the god's portrait and "P1", "P2" or "CPU". Switch tabs with left / right, L1 / R1 or Q / E.
  - On a shared keyboard, Escape opens P1's tab; a pad's Options opens that pad's player's tab.
  - Lists every normal, the throw, specials, Madness, Snap Out and Horror: inputs drawn as icons from the current bindings, a one-line description, and a picture of each move.
  - In pause and Training, the pictures are small looping clay sprites (the atlases are loaded). Elsewhere they are the strike-pose frames from the god's preview strip (see Sprite pipeline).
  - **While maddened:** a banner says "Maddened: directions turned 90°" (the angle) and every motion shows its rotated arrows, with the normal arrows in grey beside them.
  - On the select screen, **hold Snap Out** (Space / C / , / Numpad 0 / L1) to open it.
- **First launch:** the first Story or Vs CPU start asks "How to Play first?" (Yes / Skip). The first story fight shows 3 short tips, drawn from the bindings: block with back; chain Light → Medium → Heavy; Madness at 50 Dread. Shown once (saved).
- **Skipping:** any button skips intros (once the atlases are loaded), story cards and narration. Rematch skips the VS splash.

### The CPU: fights well, ramps like an arcade fighter

The AI plays like a person: it writes the same input bitmask a device would. It sees the game **as it was N frames ago** (N = its reaction delay), so it can't react to things before they happen. It reads from a ring buffer of small per-frame **observation records** (both fighters' position, action, move phase, HP, Dread, projectiles), not whole-state snapshots. It spaces, whiff-punishes, anti-airs, blocks high and low, throws blockers, breaks throws, confirms hits into chains and specials, spends Dread sensibly, and handles Madness by level.

| Level | Reaction (f) | Block % | Right high/low % | Throw break % | Anti-air % | Combos | Dread use | When maddened |
|---|---|---|---|---|---|---|---|---|
| 1 | 28 | 25 | 30 | 0 | 10 | single hits | none | panics (below) all 10 s |
| 2 | 24 | 40 | 40 | 10 | 20 | 2-hit chains | Madness at random | panics all 10 s |
| 3 | 20 | 55 | 50 | 20 | 35 | 3-hit chains | Madness at random | panics; partly adjusts after 4 s (50% slips); Snaps Out if HP > 50% |
| 4 | 15 | 70 | 62 | 30 | 50 | chain + special | Madness on an opening | struggles, adjusts after 4.0 s, then 40% slips |
| 5 | 14 | 78 | 66 | 40 | 60 | chain + special | + Horror when lethal, or as a full-meter punish | struggles, adjusts after 3.5 s, then 35% slips |
| 6 | 10 | 87 | 74 | 50 | 70 | + juggles | + cancels into Madness | struggles, adjusts after 3.0 s, then 30% slips |
| 7 | 8 | 90 | 72 | 60 | 80 | + meter cancels | + Horror at full meter (short-string enders, punishes) | struggles, adjusts after 2.5 s, then 25% slips; at 180° above 40% HP it Snaps Out after 1 s |
| 8 | 2 | 98 | 95 | 85 | 95 | best routes | best use | as 7, adjusts after 2.0 s, then 20% slips |

- **Panic** (a maddened CPU at levels 1–3) must look like confusion, never a freeze: wrong-way jumps and crouches, mashed buttons, walking the wrong way, and now and then a 0.5 s dizzy wobble (the code dizzy variant).
- **Struggle** (levels 4–8): until it adjusts, a maddened CPU's directions come out turned, so it walks the wrong way, jumps instead of blocking and its specials don't come out. After that each ≈⅓ s has the slip % chance of going wrong again, for as long as the Madness lasts. When the angle turns (Yog-Sothoth, Nyarlathotep) it has to adjust again, in a third of the time.
- Level 7 (the boss) guesses high/low right only 72% of the time, so mix-ups still work on it. Neutral decisions come every `think/2 + rand(think)` frames, `think` = 20/16/10/7/6/5/4/3 for levels 1–8 (the boss: 2–5 frames).
- Deliberate mistakes (a whiffed poke, a late block): 30% of decisions at level 1, 26/19/14/10/7 at levels 2–6, 6% at level 7, 0% at level 8.
- **Balance pass (the reaction, block, high/low, throw-break and anti-air columns were retuned from levels 4 up; the old table was 17/65/58/30/50, 14/75/63/40/60, 12/82/67/50/70, 10/88/70/60/80, 8/92/80/70/90 for levels 4–8). In CPU-vs-CPU runs only the reaction delay moves win rates much (≈2% a frame); the rest add a few % together.** Five fundamentals grow with the level (`ai.js` LEVELS, levels 1→8):
  - **Block punish** (bp 5/15/45/50/58/70/85/100%): leaving blockstun against an unsafe move, the best button whose startup fits the gap (the god's anti-air special, else 5H/2H/5M/2M/5L/2L by reach); a full meter punishes with the Horror (4f startup) from level 5.
  - **Spacing** (space 45/45/50/65/75/85/92/100%): pokes, whiff punishes and footsies use the foe's *hurtbox* front (per god: hurt front minus pushbox front), not just the pushbox, so a CPU picks a button that reaches; the stance (5 or 2) with ≥ 40 px more reach is used; levels 5+ whiff-punish at range with the longest normal that gets there in time and dash in on a long recovery out of reach.
  - **Keep-out** (read 0/40/100…%, jab 0/50/100…%): a foe who starts 3+ attacks within 1 s is held off: the CPU waits just outside the reach of its longest quick poke (5M/2M/5L/2L, startup ≤ 9), sticks it out as the foe walks in, and guards (or jabs, or uses its invulnerable anti-air special) when the foe is already on top. This is what makes level 3 beat a button masher.
  - **Safe pokes** (safe 0/0/0/10/25/40/70/80%): a close-range poke is swapped for one that is safe on block (≥ −4).
  - **Wake-up guard and juggles:** a knocked-down CPU rolls its block % to hold down-back through getup and 12 frames after; combo depth ≥ 5 juggles a launched foe with its anti-air special or 5H.
- **Meter policy:** Madness is spent at 50 by levels 2–6 (levels 5–6 stop once the meter passes 60, saving for the Horror); levels 7–8 bank it all. The Horror ends a string only while the string has dealt ≤ 240 (string + 350 ≤ 600: no combo over 600), is thrown in neutral only when lethal, and is otherwise kept for a punish.
- **Inputs:** hitstop freezes the input buffer's ages, so a CPU never presses H and then E (or E then H) within 16 frames of each other unless it means the Madness chord: before the balance pass this read as the H+E chord and fired about two accidental Madness attacks a match.
- **Projectiles:** one block roll (and one jump roll, levels 4+) per incoming projectile; it is jumped only when it is the last of a stream (a jump over the first of Yog-Sothoth's three orbs lands in the next). Cthulhu (grappler) dashes in between projectiles from level 3 and goes for Tidal Grasp more often at grab range.
- Each god's AI has its own game plan: Cthulhu walks in to grab, Shub-Niggurath zones with minions, Shoggoth rushes, Mi-Go stays airborne, Elder Thing turtles and pokes, Nyarlathotep teleports, the King keeps max range, Yog-Sothoth keeps away, Dagon swim-dashes in.
- **Story and Ladder ramp:** fight 1 = level 1, 2 = 2, … 5 = 5, rival = 6, boss = 7. The difficulty shifts it (Easy −2, Normal 0, Hard +1, Nightmare +2; clamped 1–8).
- **Mercy** (quiet, never announced): every 2 losses in a row on the same fight drop the CPU one more level for that fight. The floor is level 1 for fights 1–5 and level 3 for the rival and boss. A win resets it.

## Win, lose and progress

- Win a match → results screen. Lose in story → Continue / Quit. After any versus match: Rematch / Character Select / Main Menu.
- Saved (localStorage, prefix `ecl-`): unlocks, story clears per god (a crest on their select portrait), Horror finishers seen (for skipping), endings seen (Gallery), settings, controls, CPU and story difficulty, first-launch tips seen.
- **No soft-locks:** every fight ends by KO or timer (∞ timer is versus/training only, where pause → Quit always works and a fight still ends by KO). Story losses always offer Continue. A disconnected controller always offers takeover by any device.

## Screens

- **Title**: claygen diorama (Cthulhu facing Dagon and a Shoggoth on a clay rock in a **clay sea**: a lumpy sea-green plane in the same scene), logo, "Press any key / Press any button".
- **Main menu**: Story, Vs CPU, Versus, Training, How to Play, Gallery, Settings, Credits.
- **How to Play**: 4 short pages: moving and blocking; attacks, chains and throws; specials and Dread; Madness, Snap Out and Horror. Example pictures are Cthulhu's preview strip (loaded with the UI), with the 2×2 of keys or the pad diamond. Each page reads the current bindings and shows only the device in use (the one touched last): a controller's buttons, or the keyboard keys Player 1 is using; it switches as soon as the player does.
- **Character select**: 3×3 grid of clay portraits (locked: a sealed sigil "???" with the unlock hint); the hovered god's idle loop (from its preview strip) with name, epithet, style line, difficulty stars; P1 left, P2 right. **Throw** toggles P2 colour; **holding Snap Out** opens the Move List.
- **Stage select** (Versus, Vs CPU single match, Training): stage thumbnails + Random.
- **Pre-fight**: VS splash (both portraits, names, stage name) while the two atlases load (a clay-thumb progress bar; at least 1.5 s; any button skips once loaded), then both intros, then "Round 1 … Fight!".
- **Fight HUD**: health bars with a drained-damage trail, Dread meters with 50/100 marks and ready prompts, round pips, timer, names, the Madness compass and Snap Out plate when maddened, combo counter, "Counter!" pop-ups.
- **Pause**: Resume, **Move List**, Controls, Settings, Report a bug, Quit to menu (Training adds: change gods, change stage, dummy settings).
- **Round end / KO**, **Horror sequence**.
- **Results**: winner's victory clip looping, large, with the quote; the loser small, desaturated, as a melted puddle with a spiral; Rematch / Character Select / Main Menu. A drawn match shows "DRAW" and both portraits.
- **Story cards** (all code-composed over generated art; all text set in code):
  - Prologue: 3 Necronomicon pages (painted, **no lettering in the picture**).
  - Interlude: the next stage painting, darkened, with Nyarlathotep's portrait and one line.
  - Rival: both portraits facing, 3 lines.
  - Ending: the god's painted ending card + 3–4 lines.
  - Unlocked!: the new god's portrait over the sealed sigil, breaking.
- **Gallery**: endings seen, story cards, move lists (preview-strip pictures).
- **Settings**: music, sound and voice volume, mute (M), rounds, timer, CPU difficulty, vibration, screen effects (Full / Reduced: smaller warps and flashes, for comfort), show inputs, open all fighters in Versus, Controls, Report a bug.
- **Credits**: idea by Rich Conlan; "Made with gamegen and claygen" (links inside the line); fonts and licences.

## Juice

Must-haves:
- Hitstop on every hit (by strength), screen shake on heavies (shake offsets change on twos).
- Clay "smoosh": defenders squash on hit (scale 0.92/1.06 for 2 frames).
- Hit sparks in code per strength: clay-chip bursts and ink splashes, never blood. Block sparks in another colour.
- Super freeze + darkened screen + name banner for Madness and Horror.
- Screen warps (WebGL pass): ripple on Madness hit; per-god Madness overlay; big warps in Horror (swirl, fisheye, chromatic split, kaleidoscope, invert, hue roll).
- **Code FX look like clay and move on twos:** particles are lumpy, noise-textured blobs (6 blob shapes made in code at load) in palette colours; their positions and shapes update at 12 fps (every 5 sim frames); warp time uniforms are stepped to 1/12 s too.
- Combo counter on; damage numbers off.
- Announcer on round start, Fight, KO, Madness, Horror, Snap Out, Time, Perfect.
- Distinct sounds for each strength, block, whiff, throw, break, jump, land, dash, every special and minion.
- Transitions: a clay-wipe (thumb-smudge mask) between screens.

Nice: dust puffs on landing and dashing; slight camera zoom on KO.

## Art direction

- **Style line (every picture prompt):** "claymation stop-motion style, lumpy matte plasticine with thumbprints and tool marks, cosmic-horror palette of sickly sea-green, deep violet and bruised indigo against warm ochre clay, warm studio key light from the upper left with soft shadows, miniature tabletop set, playful rather than gory".
- **Style anchor:** the Cthulhu concept picture (accepted), then **the claygen render of Cthulhu**. Every later stage, Horror, story and ending picture passes both as references. Any picture that shows a god passes that god's claygen portrait as a reference too.
- **Palette:** abyss indigo #1b1530, eldritch green #5fbf8f, sickly yellow #e0c040, violet #7a4fa8, warm clay ochre #c98a4a, bone #efe3c8.
- **Camera:** side view; logical 1280×720; feet at y = 620. Stage playable width 1800 px (walls at ±900). Camera follows the midpoint, zoom 1.0 down to 0.9 when far apart, **anchored at the floor line** (y = 620 stays put, so the picture always fills the screen); fighters can't be more than 1200 px apart (both in the sim).
- **Fighters:** claygen sprites, side angle, facing right, **staged three-quarter**: every god's root `body` part has a rest turn of `[0, -0.6, 0]` (≈34° toward the sprite camera, like a classic 2D fighter's stance), so both eyes, the face and both arms/wings show (tested on Cthulhu: far more readable than pure profile; forward reach shows at ≈0.83× in screen x, so key strikes a little longer); flipped about the feet anchor for left; `--no-shadow` (the game draws a contact shadow that shrinks with jump height).
- **Stages:** nanogen, 21:9 at 2K, **one painted layer, no parallax**. Prompt each with: "an empty, flat, lit tabletop floor across the bottom 15% of the picture; key light from the upper left; muted midtones; background slightly soft-focus; no characters, no text". The picture is drawn 840 px tall (≈1960 px wide), placed so its 86% line (the floor) sits at y = 620. The floor is painted in, not a code strip.
- **R'lyeh stage:** the accepted mockup v2 (cool slate-indigo stone, softer background; the gods read on it at 400 px) is the stage. It sets the look for the other 8.
- **Grade:** fighters are drawn on their own layer; a per-stage tint (5–10%, e.g. R'lyeh cool blue, Carcosa yellow) is laid over that layer so puppets sit in each set's light.
- **UI:** code-drawn clay-like panels (rounded, slightly lumpy, drop shadow, noise texture). Fonts: "Grenze Gotisch" (titles) and "Fredoka" (UI text), OFL.

## Clay animation

### Clips per god: 24 unique claygen clips

On twos (12 fps). Default frame counts below (**226 frames per god**). Idle, victory and intro may run to 24 frames (a 2–3 s breath; an intro of ≈2 s); a god's clip contract may move frames between clips but keeps the total ≤ 240.

| Group | Clips (frames) | Frames |
|---|---|---|
| Core (G1) | idle 20 at 8 fps (loop, 2.5 s), walk 8 (loop), crouch 4 (down, then hold), jump 8 (rise 3 / peak 1 / fall 2 / land 2), dash 6, block 3, hit 4, victory 20 (loop) | 73 |
| Normals (G2) | 5L 5, 5M 7, 5H 9, 5E 10, 2L 5, 2H 9 (sweep), jL 5, jH 7, throw 10 | 67 |
| Specials (G3) | special1 10, special2 10, special3 10, madness 12 | 42 |
| Wide (G4) | knockdown 10 (fall + lie), horror 12 (windup + gaze), intro 22 | 44 |

That is 8 + 9 + 4 + 3 = **24 clips** and 73 + 67 + 42 + 44 = **226 frames**.

**Code-driven variants (no extra clips):**
- walk back = walk played in reverse; backdash = dash reversed with a lean.
- getup = knockdown reversed.
- crouch-block = crouch's last frame + a block flash + 4 px push.
- hit-low / crouching hit = hit + squash; air hit = hit + rotation; thrown = knockdown frames on a code arc; dizzy = hit frame + wobble.
- 2M = 2L played with a one-frame-longer active hold and a 16 px step-in; 2E = 5E from a crouch; jM = jL; jE = jH.
- Snap Out = hit frame 0 with a tremble and a shock flash.
- Defeat = hit's last frame, squashed on twos down to a **puddle** prop, with a spiral.
- Shoggoth intro: the intro clip forms from a flat dome; code slides a squashed copy in from offstage first ("pours in").
- Nyarlathotep intro: the **mask** prop pops up in front, shrinks away, and the intro clip plays behind it.

### How clips are made

The order and the gate are in **Build order** below.

1. **Sculpt pass:** all 9 gods and all props, with strikers, attach points and named parts. Then the silhouette check.
2. **Vertical slice:** Shoggoth (the least humanoid) and Cthulhu (the largest) get all 24 clips and go through the whole pipeline first. The strikes must read before the other 7 gods are animated. Fix the pose helpers if they don't.
3. **Animation pass:** one helper per god, in parallel (≈2–3 h each), each working to its **clip contract** (below). Shared pose helpers per body plan: biped (Cthulhu, Dagon, Nyarlathotep, King), hoofed mass (Shub-Niggurath), blob (Shoggoth), upright winged crab (Mi-Go), radial (Elder Thing), floating cluster (Yog-Sothoth).
4. Each strike clip has a clear **strike pose** (the striker at full reach) on one frame, named in the contract and the move data.

### Clip contracts

Each god has `design/clips/<god>.md`, written before its clips are keyed (Build order, step 3). The animator keys to it; the move data reads from it. It lists, per clip:

- the clip name (as in the table above) and its frame count;
- for every move: the striker used, the **strike-pose frame**, and the frames per phase, e.g. `5M: striker M (left claw arm, swings in front); 7 frames; poses { startup: [0, 1, 2], active: [3], recovery: [4, 5, 6] }; strike pose 3`;
- the moves that share a clip (2M on 2L, 2E on 5E, jM on jL, jE on jH) and the code offsets they add;
- for specials, Madness and Horror: the props or minions and the frame each appears on;
- loops (idle, walk, victory): which frame the loop seams on.

The two slice contracts (Shoggoth, Cthulhu) are written first and are the template for the other 7.

### Sprite timing

- Locomotion, idle, intro and victory play on twos at 12 fps.
- **Moves are driven by frame data**, which is authoritative. Each move lists its clip's frames per phase, e.g. `poses: { startup: [0, 1], active: [2], recovery: [3, 4, 5] }`. Each phase's frames are spread evenly across that phase's sim frames. So the strike pose shows **from the first active frame**, and fast moves effectively play on ones.
- **One pose index for sim and renderer.** The sim computes an integer `poseIndex(state)` per fighter: phase spreading for moves; frame count (on twos) for idle, victory and other loops; **distance walked** for walk. The renderer draws that frame and the sim uses that frame's boxes, so what you see is what gets hit.

## Sprite pipeline

Checked in claygen's code: `sprites` measures **one frame box over every frame of every clip it renders** (viewer/sprites.html, the `vb` box loop), and `--clips` filters the clips **before** measuring. `heightPx` is the model's height in pixels for that box (`H / (top − bottom)`), so it changes with the box. Attach points are exported per clip, per point, per frame, in pixels from the feet anchor (`"attach": { "Strike_M": { "right": [[dx, dy], …] } }`), for parts made with `part.attach`.

1. **Render in 4 groups** (G1–G4 above), one `sprites` call each, each with its own `--out` folder (each writes its own `<name>.json`, anchor and `heightPx`). Reach-heavy and lying-down clips don't widen the core frames.
2. **Size:** target `heightPx` = height (m) × 154 (Cthulhu 400, Dagon 308, Shub 339, Shoggoth 262, Mi-Go 231, Elder Thing 293, Nyarlathotep 308, King 323, Yog-Sothoth 339). Render each group at `--size 256`, read its `heightPx`, then render again at `--size round(256 × target / heightPx)` (max 1024). Free, a few minutes per group.
3. **Repack** (`tools/repack.py`, Pillow): trims every frame to its alpha box (alpha > 8), resizes a group by up to ±5% if its `heightPx` is off target (so one god has one scale), packs into ≤ 4096² WebP atlases (quality 90, with alpha), and writes:
   - `<god>.atlas.json`: per clip, per frame: atlas, x, y, w, h, and the offset from the feet anchor; plus strike points and `Head`/`Core` points;
   - `rules/data/<god>.boxes.js` (`export default { … }`, so the sim imports it in the browser and in Node with no fetch): hitboxes and hurtboxes per clip, per frame (below);
   - `<god>.preview.webp` + JSON: the idle loop and one **strike-pose frame per move** (≈15), all at half game size (Cthulhu 200 px tall), ≤ 400 KB. Loaded with the portraits and UI.
4. **Draw:** at scale `height × 154 / heightPx` (≈ 1.0) into the 1280×720 canvas. The canvas is a fixed 1280×720, so larger sprites would be wasted; the WebGL pass upscales it.
5. **Memory budget:** ≤ 110 MB decoded per god (estimate: Cthulhu ≈ 226 frames × ~340×320 px × 4 B ≈ 98 MB; Mi-Go ≈ 45 MB). A fight holds 2 gods + props + stage + preview strips ≤ 270 MB. `repack.py` prints each god's decoded size; over 110 MB it first lowers that god's **storage scale** in 0.02 steps (down to 0.88; atlas JSON records `store`, and the renderer draws at 1/`store`, so the god keeps its on-screen size and clay stays soft), and fails only if 0.88 still doesn't fit (then cut idle, victory and intro to 12 frames). Measured: Cthulhu ≈119.5 MB at 1.0 → ≈101 MB at 0.92. **Measured on the vertical slice** (Cthulhu is the largest) before the other gods are rendered.
6. **Download:** ~3–5 MB of WebP per god. Only the two fighting gods' atlases load (during the VS splash, or the loader when Training changes a god). The select screen, Move List outside fights, How to Play and Gallery use portraits and preview strips.
7. **Check:** a 1920×1080 screenshot of each god on the R'lyeh stage. If they look soft, raise the canvas to 1600×900 and targets ×1.25, if each god stays ≤ 150 MB.

## Hitbox and hurtbox pipeline

Generated from the sprites, then tuned by hand.

- **Hitboxes:** on each move's active frames, a box around its striker's tip point (`Strike_L/M/H/E`, or a special's named part), sized by strength: L 36, M 48, H 60, E 72 px square. It extends 40% of the way back toward `Core`, so a long limb is covered.
- **Fallback** if a tip point is missing: the farthest alpha pixel from the anchor in the facing direction, within the striker's height band.
- **Hurtboxes** for every frame, from the trimmed alpha: split the alpha box into head (top 25%), body (25–70%) and legs (70–100%); each rect covers columns where ≥ 20% of that band's rows have alpha > 64, shrunk 10% each side. On active frames, add a small hurtbox (0.6 × the hitbox) on the striking limb, so pokes can be stuffed.
- **Loops** (idle, walk, victory, crouch hold) use **one union hurtbox per clip**, so standing still never jitters the hurtbox.
- **Projectiles and minions:** their sprite's alpha box × 0.8.
- Output: `rules/data/<god>.boxes.js` (generated, `export default`). Hand edits go in `rules/moves/<god>.js` under `boxes`, which override the generated ones frame by frame.

### Box model (sim side)

- The sim picks each fighter's boxes by `poseIndex(state)` (see Sprite timing). The renderer draws the same frame.
- **Pushbox:** one constant per god, per stance (stand / crouch / air), in `rules/moves/<god>.js`. Not per frame. It keeps fighters apart and sets corner push.
- **Throw range:** a throw connects when the gap between the two pushboxes is ≤ the thrower's throw reach (default 30 px; Cthulhu 50 px, Shub-Niggurath 40 px). Command grabs list their own reach.
- **Debug page** `tools/boxes.html`: plays each move with its boxes; a contact sheet of every active frame per god is screenshotted and checked. Training's "show hitboxes" draws the same boxes in-game.

## Horror finishing sequences

Each is **victim-agnostic**: it works on any of the 9 gods using the victim's own sprite plus code treatments (`fx/treat.js`: shrink, stone, tint, frost, desaturate, invert, sepia, lump, head-crop, wobble, strings). The victim's `Head` point places masks, leaves and wisps.

- Each is a data timeline in sim frames (`fight/horror/<god>.js`), 360f total. The sim only counts frames; the renderer plays the beats. Skip jumps to the end.
- Sources: **B** = the god's nanogen Horror backdrop; **C** = caster clip; **V** = victim sprite + treatment; **P** = claygen prop; **G** = imagegen2 glow; **FX** = code/shader.
- One (Cthulhu) is built first, in the vertical slice, as the template; the other 8 copy its structure.
- **Backdrops (B) of places that are also stages are nanogen edits of that stage picture**, so they match: Cthulhu (R'lyeh), Shub-Niggurath (Black Goat Woods), Shoggoth (Mountains of Madness), Mi-Go (Yuggoth), Nyarlathotep (Starry Wisdom Church steeple), King in Yellow (Carcosa). Dagon's abyss, Elder Thing's ice cavern and Yog-Sothoth's spheres are new pictures (with the stage as a style reference). So stages are made before Horror backdrops.
- A 9×9 check renders the last beat of every Horror on every victim to a contact sheet.

| God | Beats (frames) |
|---|---|
| Cthulhu "The Stars Are Right" | 1 (0–60) B tilting R'lyeh fades in, FX angled shear warp. 2 (60–120) C horror clip reaches; P giant palm descends. 3 (120–180) V hit frame shrinks on twos to 20%, set in the palm. 4 (180–240) P palm closes, FX kaleidoscope. 5 (240–360) P palm opens on P pedestal; V idle frame 0 in **stone** at 20% on it; caption. |
| Dagon "Y'ha-nthlei" | 1 (0–60) B abyss; FX waterline rises across the screen with a wave shader. 2 (60–120) P clay eyes ×20 open and blink in the dark. 3 (120–200) C horror clip. 4 (200–300) V hit frame **sea-green tint**, bobbing on twos, FX fish-eye and code bubbles. 5 (300–360) V sinks below the waterline; P Deep One head pops up in its place; honk. |
| Shub-Niggurath "The Goat with a Thousand Young" | 1 (0–60) B dark wood. 2 (60–130) P roots erupt round the victim; V hit frame **green tint**. 3 (130–200) P leaves sprout at V's `Head`. 4 (200–300) V shrinks into P clay pot; V **head-crop** set on P sapling. 5 (300–360) C horror clip laughs; P goat kids bounce past. |
| Shoggoth "At the Mountains of Madness" | 1 (0–60) B ruined Antarctic city. 2 (60–120) C horror clip lunges; the Shoggoth sprite grows to 1.6× over the victim. 3 (120–220) V hit frame **tinted, wobbling**, seen through the Shoggoth at 60% alpha. 4 (220–280) P clay lump squeezed out (squash clip). 5 (280–360) the lump cross-fades to V idle **squashed** to 0.6 height; FX dizzy spiral. |
| Mi-Go "The Journey to Yuggoth" | 1 (0–60) B Yuggoth's pink sky and fungal towers. 2 (60–120) C horror clip; FX spotlight. 3 (120–200) V idle **desaturated**, slumping (code tilt); G mind wisp rises from `Head`. 4 (200–280) P brass cylinder; the wisp flies in; the cylinder's lights blink; complaining sound. 5 (280–360) the Mi-Go sprite carries the cylinder up and away toward P pink planet. |
| Elder Thing "Frozen Aeons" | 1 (0–60) B ice cavern; FX code snow. 2 (60–140) V hit frame **frost** ramp (blue-white); P ice block over it at 75% alpha. 3 (140–220) C horror clip with P calipers, measuring. 4 (220–300) cut: darkened B; P museum shelf; the ice-block victim at 40% on it. 5 (300–360) FX label card "Specimen: \<name\>. Pleistocene?" |
| Nyarlathotep "The Haunter of the Dark" | 1 (0–40) FX lights out. 2 (40–100) P trapezohedron + G glow; FX three burning eyes. 3 (100–200) P marionette cross-bar above V; FX strings to V's `Head` and hands; V idle lit from below, jerking on twos. 4 (200–320) C walk clip (Nyarlathotep) walks offstage; V follows, dangling. 5 (320–360) B steeple, empty; the eyes close. |
| King in Yellow "Carcosa" | 1 (0–60) P theatre curtain drops; B Carcosa stage, twin suns. 2 (60–140) V idle on stage; P pallid mask at `Head`. 3 (140–240) V nods off (code tilt on twos); FX black stars rise. 4 (240–320) P curtain closes. 5 (320–360) C horror clip: the King bows in front of the curtain. |
| Yog-Sothoth "Through the Gate" | 1 (0–60) B iridescent spheres; C horror clip. 2 (60–160) V idle copied ×6 in a ring, each treated: **shrink 0.5** (a child), **sepia + slump** (old age), **stone** (fossil), **invert**, two **hue rolls**. 3 (160–260) the ring turns and folds inward; the copies shrink into P orb. 4 (260–330) the orb shrinks to a point. 5 (330–360) FX flash; "HORROR!" |

The non-lethal Horror (90f) uses beat 1 and the first V treatment, then snaps back.

## Audio direction

- **Music** (instrumental, loops): Title (eerie choir + toy-theatre percussion, 90 s); Character select (driving, 60 s); Story cards (ambient dread, 60 s); 8 stage themes (90 s each): R'lyeh (sunken organ), Innsmouth (sea shanty gone wrong), Black Goat Woods (pagan drums), Mountains of Madness (icy synths), Yuggoth (buzzy electronic), Carcosa (decadent waltz), Starry Wisdom Church (gothic organ), Miskatonic Library (hurried strings); The Gate (boss, cosmic, 120 s); Victory sting (8 s); Defeat sting (6 s). **14 tracks, ≈17.7 min.**
- **Announcer** (one deep, gravelly voice), 28 lines: "Round one", "Round two", "Round three", "Round four", "Final round", "Sudden death", "Fight!", "Sanity lost!", "Madness!", "Horror!", "Snapped out!", "Time!", "Draw", "Flawless sanity!", "Player one wins", "Player two wins", "You win", "You lose", "Continue?", and each god's name (9).
- **Narration** (a second, softer voice): 3 prologue cards and 9 endings, ≈3,500 characters.
- **SFX, 92 in all:**
  - **Common (34):** hit light / medium / heavy, counter-hit, block, whiff light / heavy, throw, throw break, jump, land, dash, knockdown thud, KO melt, Madness cast, Madness hit (warp), Snap Out, Horror freeze, Horror hit, Horror finish sting, Dread 50 ready, Dread 100 ready, rotation warning tick, menu move / confirm / back, clay-wipe, timer low tick, unlock fanfare, projectile hit, minion stomp (Dark Young), bleat (goat kid), honk (Deep One), squelch (mini shoggoth).
  - **Per god (6 × 9 = 54):** 3 special sounds, a voice bark (roar, gurgle, "Tekeli-li!", buzz…), a Madness ambience loop (~8 s, plays while a foe is maddened by this god), a Horror bed (~6 s).
  - **Trap triggers (4):** the trap specials' own sound plays when one is placed; a second sound plays when it springs: Esoteric Order (heads pop), The Yellow Sign, Spore Cloud, The Gate.
  - Per-god sounds are made last, after the moves are final.

## Asset list

| ID | What it is | Tool | Size and format | Transparent | Animation | Priority |
|---|---|---|---|---|---|---|
| concept-{god} ×9 | Concept pictures (**done**, accepted; sculpt references; Dagon, Shub-Niggurath, Shoggoth re-rolled to v2). Where a picture and the Look table differ, the table wins. | imagegen2 | 1024² PNG | no | — | done |
| stage-rlyeh | R'lyeh stage (**done**: mockup v2 accepted as the stage) | nanogen 2K 21:9 edit | JPG | no | — | done |
| clay-{god} ×9 | Clay puppets with strikers and `Strike_*`, `Head`, `Core` attach points. Heights: Cthulhu 2.6 m, Dagon 2.0, Shub 2.2, Shoggoth 1.7, Mi-Go 1.5, Elder Thing 1.9, Nyarlathotep 2.0, King 2.1, Yog-Sothoth 2.2 | claygen | GLB | — | 24 clips each | must |
| sprites-{god} ×9 | 4 groups per god, repacked; plus boxes and a preview strip | claygen `sprites` + `tools/repack.py` | ≤ 4096² WebP atlases + atlas JSON; `<god>.boxes.js`; `<god>.preview.webp` (≤ 400 KB) | yes | 24 clips, 226 frames | must |
| portrait-{god} ×9 | Three-quarter render for select / VS / results / story cards | claygen `render` | 768² PNG | yes | — | must |
| prop-{x} ×26 (claygen) | Listed with on-screen heights in **Props** below | claygen `sprites` | `--size` from on-screen height | yes | clips on twos where listed | must |
| fx-{x} ×7 (glows) | Spore puff, star burst, Yellow Sign glow, Gate portal, Mist of Hali, frost edge overlay, mind wisp | imagegen2 (transparent, Cthulhu render as ref) | 512² PNG | yes | code (pulse, drift) | must |
| logo-mark | Sigil behind the logo text (also the sealed "???" sigil) | imagegen2 | 512² PNG | yes | — | should |
| stage-{x} ×9 | R'lyeh (Cthulhu), Innsmouth Harbor (Dagon), Black Goat Woods (Shub), Mountains of Madness (Shoggoth), Yuggoth (Mi-Go), Miskatonic Library specimen hall (Elder Thing), Starry Wisdom Church (Nyarlathotep), Carcosa (King), The Gate (Yog) | nanogen 2K 21:9 | drawn 1960×840 | no | — | must |
| horror-{god} ×9 | Horror backdrops (see storyboards); 6 are edits of their stage picture, made after the stages | nanogen 1K 16:9 | 1280×720 | no | warps in code | must |
| story-prologue ×3 | Necronomicon pages, no lettering | nanogen 1K 16:9 | 1280×720 | no | — | must |
| ending-{god} ×9 | Story ending card per god (god's portrait as ref) | nanogen 1K 16:9 | 1280×720 | no | — | should |
| title-scene | Title diorama with a clay sea | claygen scene (still + loop WebP) | 1280×720 | no | loop | should |
| icon | From the Cthulhu portrait | code (Pillow) | 512/192/180/32 | — | — | must |
| social-card, gh-preview | From game screenshots | code | 1200×630, 1280×640 | — | — | must |
| music-* ×14 | Tracks above (≈17.7 min) | audiogen music | mp3 | — | loop | must (3 stage themes: should) |
| sfx-* ×92 | 34 common + 54 per god + 4 trap triggers | audiogen sfx | mp3 0.3–8 s | — | — | must |
| voice-* ×28 + narration ×12 | Announcer lines; prologue and ending narration | audiogen voice | mp3 | — | — | must (narration: should) |

### Props

Render each at `--size` = on-screen height × 1.2, rounded, at least 96 and at most 1024 (claygen's range is 32–1024). Props load with the god that uses them.

| Group | Prop (on-screen height px) |
|---|---|
| Minions and projectiles (13) | fish 60; Deep One head 100 (pop); clay wave 350 (surge); goat kid 90 (bounce); Dark Young 300 (stomp); roots 250 (grow); brass cylinder 120 (Brain Cylinder and Mi-Go Horror; blink); mini shoggoth 130 (slide); monolith 400 (erupt); trapezohedron 80; mask 120 (Thousand Masks and Nyarlathotep's intro); orb 60 (All-in-One, Yog Horror); clay eye 50 (blink; Eye Bloom, Tekeli-li overlay, Dagon Horror) |
| Horror and other (13) | pedestal 150; giant palm 600 (open/close); leaf 55; clay pot with sapling 160; clay lump 120 (squash); pink planet 250; ice block 400; calipers 200; museum shelf 500; marionette cross-bar 200; theatre curtain 720 (**one half**, drawn twice, mirrored; drop/close); pallid mask 80; puddle 60 (tinted in code per god) |

**Code-made (no asset):**
- Madness overlays: Cthulhu caustics, Dagon fish-eye, Shub vignette, Mi-Go static, Nyarlathotep invert flicker, King yellow grade + twin suns, Yog hue roll; Shoggoth uses the clay eye prop, Elder Thing the frost edge.
- Move FX: Dream-Sending ripple, Fan Gust wind streaks, Nyarlathotep's mirror images (tinted copies of his sprite) and teleport puff, The Key's rewind ghost trail, Esoteric Order puddles (the puddle prop).
- Nyarlathotep unmasked (boss treatment), spark and dust blobs, contact shadows, burning eyes, strings, clay-wipe mask, UI panels, direction and button icons.
- All glows and code FX pulse and move on twos.

## Tech plan

- **Files:** `game/index.html`, `game/css/`, `game/src/`: `main.js`, `loop.js`, `input.js`, `controls.js` (gamegen template), `pad.js`, `audio.js`, `assets.js`, `screens/*.js`, `game/rules/sim.js` (pure simulation), `rules/moves/*.js` (per-god move data, pushboxes and special behaviour), `rules/data/<god>.boxes.js` (generated boxes, `export default`), `fight/horror/*.js` (timelines), `rules/ai.js`, `render/fight.js`, `fx/post.js` (WebGL pass), `fx/particles.js`, `fx/treat.js`, `story.js`, `save.js`; `game/assets/…`, `game/vendor/` (gh-feedback, report.js), `game/fonts/`; service worker + manifest. Tools and tests outside `game/`: `tools/repack.py`, `tools/boxes.html`, `tests/*.mjs`.
- **Rendering:** a fixed 1280×720 2D canvas for the scene. A WebGL2 canvas on top uploads it as a texture each frame and applies the warp shader (ripple, swirl, fisheye, chroma split, invert, hue roll, kaleidoscope, vignette, per-half warp for a maddened player, clamped to ≤ 4 px over the fighters). **When every uniform is zero, the pass is skipped** and the 2D canvas is shown directly. Without WebGL2: tint and vignette only. Scaled to the window with letterbox, devicePixelRatio aware.
- **Assets loading:** shared UI, fonts, portraits and preview strips first; each fighting god's atlases and props during the VS splash (or the Training loader); stage and music per match.
- **Audio:** Web Audio, buses for music / sfx / voice; unlocked on first input.
- **Gamepads:** `pad.js` reads pads through `__game.padSource` (default `navigator.getGamepads`), so tests can inject two fake pads. gamegen's `scripts/fake-gamepad.js` gives one pad at index 0; `tests/two-pads.js` is a copy that gives two.
- **Debug hook** `window.__game` (the web-target contract plus fight tools). Tests use `step(n)` rather than wall-clock waits.
  - Contract: `state()` (screen, mode, both fighters' god, hp, dread, x/y, action, poseIndex, maddened rotation, round, timer, input source and controller id), `frames()` (the frame log), `audioState()`, `buttons()` (what's pressable on screen now).
  - Setup: `goto(screen, opts)`, `setFight({p1, p2, stage, hp, dread, ai})`, `story(god, fightIndex)`, `setMadness(player, angle)`, `finishFight(winner, { horror })`, `unlockAll()`, `seed(n)`, `skipIntro()`, `padSource`.
  - Play: `press(player, bits, frames)` injects **device bits** (screen-space, before Madness rotation, as a real device would), `replay(log)`, `step(n)`, `hash()`.
- **Install:** manifest + gamegen's `sw.js` (versioned; updates download only what changed). After the first load it caches **every** file in the background (≈ 60 MB: all fighters, stages and audio), so every fighter works offline once that finishes.

## Online play

Two players, each on their own computer, one live match at a time, by five-letter room code or link. Rollback netcode (gamegen's `netplay.js`), and a Cloudflare Worker with one Durable Object per room that relays presses and referees (`server/worker.js`); both are copied unchanged. `server/index.js` is ours, wraps the Worker, and is what is deployed ("What our server adds", below). Local modes stay exactly as they are. No queue for strangers, no chat, no names: the players are "You" and "Friend".

### The shape of a match

The server says nothing to one player about the other until a match starts. So **the match starts the moment the friend arrives, and picking is its first phase.** Both sides send `np.ready()` (no pick) as soon as they're in the room. From then on everything about the other player travels as presses, and both sides see it. `rules.js` holds the phases in its state:

1. **`pick`**: each player chooses a god and colour and locks it. Both see the other's choice and lock live. Ends when both are locked. A player who hasn't locked after 90 s is locked on what they have highlighted, with the last 10 s counted down.
2. **`load`**: the VS screen. Each side sends "loaded" when both gods, the stage and the sounds are in. Ends when both have, or after 15 s.
3. **`fight`**: the local Versus match, stepped by the same sim: best of 3, 99 s, every rule, Madness, Snap Out and Horror included. Rounds and timer are fixed, not taken from either player's settings.
4. **`winner`** answers when `match.over` is set, after the KO or finishing sequence, so the server never cuts a Horror short.

- **Leaving on purpose** is a press too (below): the match ends at once and the other side is told "Your friend left", with no 30-second wait. `{ t: 'leave' }` goes with it, which our server acts on at once, also while the match is paused. The leaver's page keeps ticking until the server's `end` (at most 1 s), then calls `np.leave()`.
- **All nine gods are open to both players online,** whatever either has unlocked, so a friend arriving by link starts even. Story unlocks don't change, and seeing a god here doesn't unlock it.
- **The stage** comes from the match seed; a rematch brings a new one.
- **Sides:** the room's maker is on the left. Mirror matches are fine; if god and colour are both the same, the right side is shown in the other colour, and its VS card says so.
- **Bots:** gamegen's bots pick `'a'` and `'b'`. `checkPick` allows `null`, `'a'` and `'b'`; the letters stand for Cthulhu and the Shoggoth and start straight in `fight`. `testPicks` is `['a', 'b']`.

### What goes on the wire (one number, 0 to 255, per player per frame)

- **0 is always "nothing pressed".** netplay uses it for its delay frames and first guess.
- **In `pick`:** 1–72 = god (9) × colour (2) × locked (2) × has seen that god's Horror finish (2). The state keeps the last one sent; 0 changes nothing. Unlocking is allowed until both are locked.
- **In `load`:** 252 = loaded.
- **Hidden, in `pick` and `load`:** 73 = this player's tab is hidden, 74 = it's back (so is any pick, or loaded). A hidden player's lock and 90 s wait, and so does the start of the fight.
- **In `fight`:** 9 directions (opposites cancel, as `toNumpad` does) × 28 button sets = 252 values, 0–251, ordered so 0 is neutral. The 28: the 16 combinations of Light, Medium, Heavy, Eldritch; Throw, Madness, Snap Out, Dash alone; Dash with each of those other seven; one spare, read as nothing.
- **Leaving, in any phase:** 253 and 254 alternating for 8 frames. Random presses don't make that by accident. Otherwise 252–255 read as nothing pressed.
- **What doesn't fit:** with two or more attacks held, Dash is dropped; otherwise the newest press is kept. Any dropped button stays dropped until it is physically released, so nothing ever looks like a second press. Quick taps are cleared only when `np.tick()` returned true.

### Where the rules live

- `game/src/fight/` (sim, inputs, AI, consts, rng, roster, `moves/`, `data/`) moves to `game/rules/`; `game/rules.js` wraps it. The Horror timelines are drawing and stay in `game/src/fight/horror/`. Local modes import the same files. Also changed with the move: `tools/repack.py`, `tools/boxes.html`, the imports in `tests/`, and test 7, which must walk `game/rules/`.
- **`obs`** (the CPU's memory, 11 KB of the 14.6 KB state) is recorded only when a side has a CPU. This is needed: with it, a rejoin takes 2.7 s and 470 MB; without, 0.5 s.
- **Events:** `rules.step` returns the sim's events, each with `f` (the frame argument), and empties `state.ev`.
- **The version check must see every rule.** netplay fingerprints only the first 120 frames. `init` puts `rulesId` in the state: a hash of `game/rules.js` and every file in `game/rules/` except `version.js`, where `tools/rules-id.mjs` writes it. A test fails when it's stale, like the bundle.

### Drawing it

- The online battle draws `np.state`, read fresh every frame. Nothing keeps an old state object: a replay replaces it.
- **At once:** hits, blocks, dust, whiffs, jumps. **Held until `np.confirmed()` has passed their frame, then checked against the state:** every announcer line, Madness landing (call, ripple, overlay), KO, Horror. A Horror's sequence and its sound start when its first frame is confirmed; until then the fight holds its freeze pose (at most 12 frames). If a Horror vanishes without a KO its sound stops, with no sting. After a rejoin its cues start from where it is, not from the beginning.
- `horrorSeen` is saved only when confirmed. "Flawless sanity!" comes from the state.
- On `end`, held events are flushed and the drawn copy plays on to the winner's pose, then the results show. The winner is always the server's.

### Screens

Menu: **Versus → Play online**, beside "Two players" and "Versus the CPU". Keyboard, controller and mouse work on all of them, and every one has a way back. The menu's Versus hint stops saying "on the same computer".

- **Play online:** Make a room / Join a room / Back. "Make a room and send your friend the link, or join theirs."
- **Your room:** the code in large clay letters, the link and the game's plain address ("Go to eldritchclayhem.synapticnoise.com, then Versus, Play online, Join a room"), Copy link, Share where the device has it, "Waiting for your friend… Come back to this tab once you've sent it." "Link copied" shows only when the copy worked; otherwise the link is selected with "Press Ctrl+C, or read your friend the code" (a controller press can't copy). When the friend arrives: a chime, "Your friend is here!", the tab's title changes to it, and picking opens.
- **Join a room:** five slots; typing takes lower case, spaces and a pasted link; a letter pad for controller and mouse. With a controller the words say "Pick the letters", not "Type".
- **Opening a link:** the title says "Your friend is waiting! Press any key to join." The first press joins (sound needs it) and `?room=` leaves the address bar. **On a touch-only device it doesn't join,** so it can't take the seat: the phone notice says "Open this link on a computer, or type CODE there."
- **Picking:** one screen, both players: your grid and preview, the friend's preview with their choice and "Ready". A card headed "In the fight" for the device you're using: all four directions ("Move, jump, crouch"), hold back to block, double-tap to dash (and a controller's Dash button), the four attacks, Throw, Madness, Snap Out. Escape unlocks; when nothing is locked, held, it leaves (a Leave button in the corner says so, for the mouse too). It can open while someone is attacking (the friend chose Change god), so nothing locks in its first second, nor until all buttons have been let go once.
- **VS:** cards tagged You and Friend. "Waiting for your friend…" once your side is loaded.
- **The fight:** the HUD names read "You" and "Friend" under the gods' names. A bouncing "You" arrow stands over your fighter from the intro to 2 s after "Fight!" each round. Key prompts are for your own side only. Small signal bars sit under the timer, clear of the round pips: green, or one amber bar with "Slow connection" once it has been slow for half a second (frames held while the fight opens don't count). The first time ever you are maddened online, the Snap Out plate is larger with "Your directions are turned! This fixes it, for some health." It stays until that Madness has ended for certain (in the confirmed match). A newcomer (first-fight tips not yet seen) gets the three tips as small plates in round 1, unpaused.
- **No pausing.** Escape / Start opens a small panel to one side, over the live fight: "The fight is still going!", Keep fighting (focused), Move List, Leave (held; "Your friend wins"). Someone still attacking closes it at once with Keep fighting; Escape / Start closes it too; the key prompts are on it. Losing the window's focus opens nothing and lets go of all keys.
- **Every device works all the time:** the solo keys and any controller, for whichever side you're on. A controller unplugged shows a small note, "Controller disconnected: use the keyboard, or plug it back in", over the live fight.
- **Dropped:** "Waiting for your friend to come back… 30. If they don't, you win.", with Leave (held). Your own: "Reconnecting…".
- **Leftover presses** (`ui/guard.js`; Light is also Confirm): the results, local ones too, take nothing for half a second and until everything is let go, and again for a moment after each press and each time the buttons change. Escape and the mouse always count, and a direction unchanged for a second and a half is a stick at rest, not a press. The focus never moves to another button by itself.
- **Result:** "You win" / "You lose" / "Draw" on the usual results screen, with why when it isn't a plain win: "Your friend left", "The match ran too long", "Your games stopped matching, so the match was ended", "The match was interrupted". The room's score ("You 2 – 1 Friend"). **Rematch** (same god, locked at once), **Change god** (a rematch that opens picking), **Leave**. "Your friend wants a rematch!" when they do. After pressing: "Waiting for your friend…". When the friend goes, "Your friend left." at once (and no more "wants a rematch"): Rematch and Change god give way to **Make a new room**, with Leave, centred, neither focused until a direction is pressed; they come back if the friend does. The same if the room has closed, and after 20 s without an answer (60 s when the server says they're there): "They may have gone." If your own connection drops here, it reconnects by itself, and asks for the rematch again.
- **Can't connect,** each with a way back: not available ("You can still play on your own."), full ("Already open in another tab or on another device? Ask your friend for a new room."), no such room or closed ("Check the code, or make a new room"), match over, busy, out of date. **Reload** on "out of date" runs the game's updater (`gamePwa.check()` then `restart()`; a plain reload serves the old copy), shows "Getting the update…", keeps the code, and says "Try again in a few minutes" if there is none yet.

### What our server adds

`server/index.js` extends gamegen's `Match` and calls it for everything else; `server/guard.js` is the part tested without a server. An older copy of the game ignores the new messages, and the game works against a plain `worker.js`.

- **Senseless messages are dropped** before `worker.js` unpacks them: anything that isn't an object, and presses whose run counts aren't whole and positive, or come to more than 360 frames. They still count towards the message limit.
- **`{ t: 'friend', here }`,** once a match is over: whether the other player is still in the room, on every change. Someone who goes has no rematch pending; someone back is told if one was asked for.
- **`{ t: 'leave' }`** ends a running match at once: a forfeit for the one who stays.
- **Holding the match up for 10 s** counts as gone, with the usual 30 s, though the page still says it's there: no presses at all, or in a fight fewer than a third of the clock's, from the player who is behind for most of that time. Only new presses bring them back, and three times running ends the match, as 30 s away does. A page that runs always sends presses, 60 a second, so lag, held frames, cut lines and hidden lobby tabs don't trip it.

### Leaving takes a hold

Online, anything that gives up the room (Leave, Leave the room, Make a new room, Back out of picking) needs its button **held for 0.8 s**, with a ring filling round it; letting go cancels. A mouse click acts at once. One shared control does this for every online screen, so attack presses can never leave a room, whatever opens when. It replaces the "are you sure?" questions. Medium is never Back online: only Escape and the controller's Back are. The hold (`ui/hold.js`, inside every menu) starts with a fresh press of Enter or Escape, or the controller's Confirm or Back button; anything else of the fight pressed, or an attack already held, cancels it. On the keyboard, Light never holds. From `start` until picking opens, the results take no input and stay as they were.

### Coming and going

- **Hidden while waiting or picking:** browsers stop drawing a hidden tab, and the maker's tab is hidden whenever they send the link. In `pick` and `load` a small Web Worker timer keeps `np.tick()` going, so they aren't counted as gone. A hidden player's lock doesn't count until they're back, so a fight never starts without them; their 90 s limit waits too. In `fight`, hidden for 3 s counts as gone, as gamegen does it.
- **Reload mid-match:** on `start` the page saves the room, seed, both gods, side and score in `sessionStorage`. On load it fetches that art first (at most 15 s), then `np.rejoin()`. Where the browser refuses storage, all of this is kept in memory (`store.js`), and whatever is in the storage the game opens. If the match ended meanwhile, the same record draws the result.
- **The link opened again in the same browser** (tab closed by mistake): the seat's token is also kept in `localStorage` for that code. It is reused only when no live tab holds that seat (a Web Lock named for the code), so a second tab opened on purpose still joins as the friend.

### Testing

`tests/run.mjs` gains: pack/unpack for all 256 values and all 4,096 button states; no phantom or lost press through a script of overlapping holds, Dash chords included; the same twice through `rules.js` for 10 minutes; online and local identical (the plain sim fed through pack and unpack, without `obs` and `ev`); every move's frame data unchanged by the move; the phases (picking, unlocking, auto-lock, loading, leaving in each phase); `rulesId` fresh; a five-minute rejoin replay under 3 s; the server's message guard, the menus' guard and hold, refused storage. `tests/online-lobby.mjs`: every phase and the added messages, through the real server. Then gamegen's bots (all checks), the lag proxy (60 ms each way, held frames under 2%; `--spike 300`), and full matches between two browser tabs.

## Determinism and tests

`sim.step(state, inputP1, inputP2)` is a pure function of the state and the two input bitmasks for that frame. Later, online play exchanges bitmasks through a Cloudflare Durable Object with rollback (save state, restore, re-simulate). No sim change needed.

**Rules:**
- `game/rules.js` and `game/rules/**` (every file, recursively) uses no DOM, no `window`, no `fetch`, no `Math.random`, no `Date` or `performance`, no trig. A test greps for them.
- Positions and velocities are integers in 1/256 px.
- **Everything that affects play is in state and counted in frames:** hitstop, super freeze, the Horror timeline frame and the non-lethal 90f cinematic, the round-end and KO sequence, round timer, camera x and zoom and the max separation, Madness rotation, its timer and rotation-cycle timers, Yog's Key position history (a 60-frame ring buffer per fighter), projectiles and minions, the seeded RNG, each fighter's pose index inputs (walk distance, loop counters), and CPU state (its observation ring buffer and its own seeded RNG).
- Rendering has its own RNG (sparks, dust, shake) and never writes to state.
- State is plain JSON. `__game.hash()` is FNV-1a over it.

**Node tests** (`node tests/run.mjs`, no npm):
1. Replay a recorded input log twice: identical hash every frame.
2. Clone state at frame 600, run to 1800, restore, re-run: identical hash.
3. Rotation × facing table, chord vs chain timing, late chords, chord fallback.
4. Snap Out never takes HP below 1; Horror lethal vs non-lethal; Horror trade; Horror damage unscaled.
5. Every move's active frames have a hitbox; every box sits inside its frame.
6. Match outcomes: double KO, draw rounds, the 2N−1 cap, Sudden Death, and a drawn Sudden Death (loss in Story, Draw in Versus).

## AI harness

`node tests/ai-harness.mjs` runs CPU vs CPU headless on the sim (seeded, fast-forward).

- **Ramp:** level n+1 beats level n in ≥ 55% of 1,600 matches (random gods; 200 was too few to tell 58% from 62%), for n = 1–7.
- **Run it with the cast:** `node tests/ai-harness.mjs --gods cthulhu,shoggoth,yogsothoth,elderthing,dagon,migo,king,shub,nyarlathotep` (a few minutes; `--only` runs the parts side by side). Without `--gods` it plays the capsule mirror, a slice-era smoke run that is no longer tuned (balance pass: it misses the ramp at 3→4 and 6→7 and the boss at 16.5%).
- **Novice-beatable start:** a "masher" bot (walks forward, random buttons at ≈6 presses a second) beats level 1 in ≥ 70% of matches; level 3 beats the masher in ≥ 80%.
- **Beatable boss:** an "intermediate" bot (level 5 with perfect low blocking: a player who has climbed six fights) beats the level-7 boss at 1100 HP in 20–40% of best-of-3 matches (story's stacking mercy comes on top and isn't counted). Slice result: 29.5–31.5% (Shoggoth vs Cthulhu), 26.5–30.5% (capsule). "Perfect low" means it always blocks lows right, and when a foe has no standing overhead normal it crouch-guards by default.
- **Story bosses** (`--only story`, needs the nine gods): the same intermediate vs the two story bosses, both level 7 at 1100 HP: Yog-Sothoth (challengers cycle through the other eight) and Nyarlathotep unmasked (challenger Yog-Sothoth, his own story).
- **Balance:** level 8 vs level 8, all 9×9 pairs (mirrors included), 10 matches each, half with sides swapped: flag any god whose overall win rate is outside 35–65%, and any P1/P2 side bias over 5%.
- **Loops:** flag any combo dealing > 600 damage, or any repeating sequence.
- **Stuck:** flag any 10 s with no hit and neither fighter moving.
- **Dread:** report median time to first 50 Dread (target 30–40 s) and Horrors per match (target 0.5–1.5).
- **Madness vs CPU:** at levels 1–3 a maddened CPU keeps acting (inputs every second, no 2 s without one) but moves wrong; at 4–8 its directions come out wrong for the first second, it adjusts within 1.5–5 s (sooner at higher levels) and then still slips 8–50% of the time, and it never stands idle for 2 s (`--only madness`). **What it costs** (`--only madcost`): 10 s between equal CPUs with and without a Madness, 300 fights a case: 25–300 health at every angle for levels 4–8, and the same for the 1100 HP boss against the intermediate, who loses at most half its health in those 10 s.
- **Balance pass results** (nine gods, full size, seeded; every check passes): ramp 92.0 / 81.5 / 61.5 / 64.5 / 65.0 / 61.0 / 70.5% (levels 2>1 … 8>7); the masher beats level 1 92.0%, level 3 beats the masher 82.5%; beatable boss (cast pairs) 22.0%, story boss Yog-Sothoth 26.5%, Nyarlathotep unmasked (vs Yog-Sothoth) 22.0%; level-8 side bias 1.6% (P1 51.6% of 810); longest combo 520 damage, 7 hits; 0 stuck; first 50 Dread 31.2 s; 0.65 Horrors per match.
- **After #6** (Madness troubles levels 4–8; full size, every check passes): ramp 92.9 / 77.2 / 64.0 / 61.1 / 61.5 / 57.4 / 68.1% over 1,600 matches a pair. Nothing outside Madness changed: nudging level 5's mistakes and level 6's reaction was tried and dropped, as over 6,480 fresh matches a pair it didn't help 5>4 or 7>6 and made 6>5 worse (61.7 → 58.5%). 7>6 is the closest pair, as it was before #6 (59.5%).
- **Same-level round robin** (every ordered pair of the nine, 40 matches a pair, 320 per god; win %, Cthulhu, Shoggoth, Yog-Sothoth, Elder Thing, Dagon, Mi-Go, King, Shub, Nyarlathotep): level 1: 57 / 57 / 49 / 58 / 40 / 41 / 42 / 49 / 58 (target 35–65); level 4: 42 / 48 / 58 / 54 / 51 / 44 / 58 / 46 / 48; level 7: 49 / 45 / 43 / 48 / 60 / 52 / 59 / 50 / 43 (target 40–60). Before the pass (20 a pair): level 1: 66 / 52 / 94 / 18 / 59 / 12 / 46 / 31 / 73; level 4: 52 / 29 / 86 / 11 / 69 / 31 / 61 / 49 / 64; level 7: 52 / 21 / 64 / 16 / 74 / 33 / 71 / 63 / 57.

## Build order

1. **Foundations, in parallel:**
   - Sim, input (rotation, chords, buffers), determinism tests, the AI skeleton and the harness, with **capsule fighters** (code-drawn shapes with placeholder boxes).
   - Sculpt pass for all 9 gods and the props; silhouette check.
2. **Vertical slice (the gate):** Shoggoth and Cthulhu, fully playable end to end.
   - Clip contracts for both first, then all 24 clips each → sprites → repack (atlases, boxes, preview strips) → boxes.html check → sim with real boxes → renderer on the R'lyeh stage → HUD → AI at levels 1, 4 and 7.
   - Cthulhu's Horror built as the template; one Madness with its overlay.
   - **Pass when:** every strike reads at game size on its first active frame; a left-side striker swinging in front reads (Cthulhu's H claw); Cthulhu's measured memory is ≤ 110 MB; the two-god fight runs at 60 fps at 1920×1080; the determinism tests pass with real boxes; the harness runs Shoggoth vs Cthulhu.
   - If it fails, fix the pose helpers, frame counts or sizes, and update the contract template, before step 3.
3. **The other 7 gods:** write each god's clip contract (`design/clips/<god>.md`), then animate in parallel, one helper per god, against it. Repack and check boxes per god as it lands. Stages, then Horror backdrops (edits of the stages), story and ending pictures alongside.
4. **Modes and screens:** story, ladder, versus, training, Move List, menus, How to Play, Gallery.
5. **Last:** per-god sounds (after the moves are final), the music and voice pass, then balance with the full harness.

## Cut list

In order, if time or budget runs short:
1. Per-opponent victory quotes → one quote per god.
2. Gallery screen.
3. Per-god ending illustrations → the god's stage painting with text.
4. Title claygen scene → a nanogen title painting.
5. Three of the eight stage themes → stages share tracks.
6. Yog-Sothoth as playable (stays the story boss).

Never cut: 8+ fighters, 24 clips per god, Madness / Snap Out / Horror with finishers, story, vs CPU with the ramp, local versus, training, the pause Move List.

## Effort and cost estimate

- **Effort:** 9 clay puppets × 24 clips (216 clips, ≈2,030 frames; the biggest job, ≈2–3 h per god with helpers in parallel, after the vertical slice); 26 clay props; sprite repack and box generation; 8 more stages; a fighting engine with frame data, throws, chains, specials, meter, Madness, Horror timelines, a WebGL warp pass; AI with 8 levels and its harness; story with 9 runs; 14 music tracks, 92 sounds, 28 announcer lines and narration.
- **Riskiest:** strikes reading on non-humanoid gods (the vertical slice); hitbox tuning across 9 movesets (generated boxes, one pose index, debug page); sprite memory (measured on the slice); Horror ×9 (one template, victim-agnostic).

**Cost:**

| Item | Count | Estimate |
|---|---|---|
| Mockups (**spent**: 12 concepts incl. 3 re-rolls, R'lyeh stage + v2 edit) | done | $0.72 |
| imagegen2 glows + logo | 8 × 2 tries × $0.05 | $0.80 |
| nanogen stages (R'lyeh done) | 8 × 2 tries × $0.05 (2K) | $0.80 |
| nanogen Horror backdrops (6 edits, 3 new) | 9 × 2 × $0.034 (1K) | $0.61 |
| nanogen prologue + endings | 12 × 2 × $0.034 | $0.82 |
| Music | 17.7 min × $0.30 × 1.3 retries | $6.92 |
| SFX | 92 × $0.12 × 1.3 retries | $14.35 |
| Voice + narration | ≈3,870 chars × $0.10/1000 × 1.5 | $0.58 |
| **Planned** | | **≈ $25.60** |
| Extras (re-dos after play-tests, new sounds, trailer) | | $10.00 |
| **Total** | | **≈ $35.60 of $50** ($14.40 reserve; the unused mockup allowance went to the reserve) |

Claygen (puppets, props, portraits, title scene) is free.

## Definition of done

- [ ] Starts with no errors at 1280×720, 1920×1080 and 1366×768.
- [ ] All 9 gods can be played; each one's normals, throw, 3 specials, Madness, Snap Out and Horror work and are recorded in a solution replay.
- [ ] The vertical slice gate passed (Shoggoth and Cthulhu) before the other gods were animated; every god has a clip contract.
- [ ] Silhouette check passed; each god's 24 clips play; strike poses show on the first active frame; left-side strikers read.
- [ ] `repack.py` reports every god ≤ 110 MB decoded and writes each god's boxes and preview strip; the 1080p screenshot check passed.
- [ ] Generated hitboxes checked on the boxes contact sheet for every god.
- [ ] Madness rotates the victim's directions (90/180/270 as designed), including motion inputs, before facing; the compass shows live arrows and the Snap Out key; Snap Out restores, costs 20%, never KOs.
- [ ] A lethal Horror plays its finisher on every victim (9×9 contact sheet); a non-lethal one deals 350 and the fight goes on; only the winner can skip.
- [ ] Story can be finished with at least one god start to end (prologue → 7 fights → ending), unlocking Nyarlathotep; Yog-Sothoth's story ends against Nyarlathotep; other unlocks verified via the debug hook.
- [ ] Pause → Move List shows both current gods' moves with current bindings; tabs switch; a maddened player sees rotated arrows. The select screen, How to Play and Gallery show preview-strip pictures.
- [ ] Training: dummy modes, record (with one device) and playback once / loop, refills, self-Madness, reset, change gods (with loader), and the move checklist work.
- [ ] Node determinism tests pass; the AI harness passes its ramp, masher, intermediate-vs-boss and stuck checks.
- [ ] The CPU ramps visibly across a story / ladder run (fight 1 beatable by a novice; the boss a real fight); mercy, "Continue on Easy" and the story difficulty choice work; a maddened low-level CPU panics visibly.
- [ ] Vs CPU at each difficulty; local versus with keyboard + keyboard (P1 Left half with P2 Laptop and with P2 Numpad) and with two controllers; a controller unplugged mid-fight auto-pauses and can be taken over.
- [ ] Menus confirm and back on every device; on the select screen Throw toggles colour and holding Snap Out opens the Move List.
- [ ] First launch offers How to Play; the first story fight shows the 3 tips; any button skips intros, cards and narration.
- [ ] Rounds, time-out, draw rounds, double KO, Sudden Death, drawn matches and rematch all work.
- [ ] The game can always go on, even when played wrong ("No soft-locks" in review-roles.md).
- [ ] Every control works with keyboard and controller; rebinding works and every prompt follows it.
- [ ] Every screen looks finished at every targeted size, from the first load.
- [ ] Music and sound play (after the first key or button), and mute works.
- [ ] Unlocks and settings are saved and restored.
- [ ] Installs as an app and works offline.
- [ ] "Report a bug" works from pause and settings, and Ctrl+Shift+F.
