# Review log

## Round 1

Reviewers: Player, Builder, Art & sound director. Findings: .gamegen/review/r1-*.md (copied below). Refiner resolved all must/should; nice taken where cheap (Tekken target strings declined: cost vs gain).

# Round 1 — Player findings
MUST 1. Yog-Sothoth's own story ends in a mirror; rival can also appear in fights 1–5. Fix: exclude rival from 1–5; Yog's story boss = Nyarlathotep boss version; give rivals for Nyarlathotep, King, Yog.
SHOULD 2. Maddened player not told how to get out: show bound Snap Out key on their side; compass shows live arrows for block/jump in screen space; rotation applies to physical directions before forward/back is resolved.
SHOULD 3. Chords fire by accident in chains (M→H = Snap Out, H→E = Madness). Fix: chord window 2–3 frames; drop M+H chord for Snap Out (own key).
SHOULD 4. Madness/Horror hard to land: both cancel from normals; Dread carries between rounds; tuning target first Madness ~30–40 s, Horror ~once per match.
SHOULD 5. AI fully compensating rotation makes Madness invisible vs CPU: AI fumbles at low levels, adapts after 1–2 s or Snaps Out at higher levels; DoD check.
SHOULD 6. 12 fps frames held 5 sim frames hide the strike pose of fast moves: per-move pose timing so strike pose shows from first active frame; fast moves on ones.
SHOULD 7. Mirror matches unreadable: P2 alternate colour (code hue/tint), shown on select.
SHOULD 8. "Can't crouch" gods: they still crouch/crouch-block/crouch-normals; only pose differs.
SHOULD 9. P2 shared keyboard defaults need numpad: Laptop preset (arrows + , . / ; ' [ ]) offered on Devices panel.
SHOULD 10. Controller disconnect mid-fight: auto-pause "Reconnect or press a key to take over".
SHOULD 11. Inconsistent numbers (AI 3 levels vs 1–8; 24 vs ~30 clips).
SHOULD 12. Ready prompts at 50/100 Dread showing bound input; fade after use or behind "show inputs".
SHOULD 13. Horror finishers need 9×9 bespoke art: write as code effects on foe's own sprite + a short generic prop list (palm, pedestal, pot, ice block, brass cylinder, curtain).
NICE 14. Only winner (or the human vs CPU) can skip a Horror sequence.
NICE 15. Compass 0.5 s warning tick before rotation changes (Nyarlathotep, Yog).
NICE 16. Tekken flavour: 1–2 target strings / command normals per god (e.g. →+M overhead) reusing clips; record decision strength-buttons vs limbs.
NICE 17. Training: reset on Backspace/Share; record & playback dummy; change gods from training pause.
NICE 18. "Unlock all fighters" option for versus.
NICE 19. Pause/menus ignore Madness rotation.
NICE 20. Keyboard button shape should mirror pad diamond (U/I top, J/K bottom) for How to Play pictures.
# Round 1 — Builder findings (checked claygen code: claygen.cjs cmdSprites ~480–515, viewer/sprites.html ~78–130)
MUST 1. claygen fits one bbox over all frames of all clips in a call → wide frames, body small, ~260MB decoded/god. Fix: render in clip groups (locomotion+reactions / normals / specials / cinematic) with --clips and separate --out per group (each writes <name>.json; keep each group's anchor & heightPx); Pillow repack trims each frame to alpha bbox with per-frame offset from anchor; --size per god so heightPx ≈ on-screen logical height (Cthulhu ~400, Mi-Go ~250) — renderer draws 2D canvas at fixed 1280×720 and WebGL upscales; ≤120MB decoded per god, reported.
MUST 2. ~32 clips/god ≈ 300 hand-keyed clips; non-humanoid attacks may not read. Fix: sculpt pass + animation pass, one agent per god (~2–3 h); design names 2–4 bendable "striker" parts per god mapped to L/M/H/E; shared pose helper per body plan; gate on a non-humanoid prototype (Shoggoth or Yog) with 6 clips checked as sprites before the other 8; cut clips (2M/2E share with 2L/5E + code offsets; getup = knockdown reversed; crouch-block = crouch + tint; hit-low = hit-high + code squash) → ~22 unique clips.
MUST 3. Horror = 81 victim-specific cinematics. Fix: victim-agnostic 4–6 beat timelines (backdrop, attacker horror clip, victim hit/defeat frame + code/shader treatment, 1–2 generic props); drop gills / baby-elder copies → sepia/grey/stone tinted copies; data timeline in sim frames; build one as template.
MUST 4. Hitboxes for ~200 moves by guessing. Fix: `Strike` attach points at striker tips → per-frame pixel positions in sprite JSON (verify claygen exports attach positions); hitbox = box around strike point on active frames; hurtboxes from alpha bbox (2–3 rects: head/body/legs) via Pillow; generated data + hand-override layer; boxes.html debug page screenshot per active frame.
SHOULD 5. Sprite timing from global 5-frame hold: drive sprite frames from move phases (startup:[0,1], active:[2], recovery:[3,4]) spread over phase durations; frame data authoritative.
SHOULD 6. Madness rotation applies to raw screen directions before facing; rotate motion inputs; chords only within 2f; chain cancel priority over chord during active/recovery; unit test rotation × facing.
SHOULD 7. Shared keyboard: event.code only; preventDefault bound keys during fight; Laptop P2 preset (arrows + , . / ; ' ]) auto when no Numpad seen; Key test panel for ghosting; recommend controllers.
SHOULD 8. Determinism: super freeze, hitstop, cinematics, finisher round end, camera max separation, rotation timers, Key's position history all in sim state counted in frames; AI seeded RNG in state; separate render RNG; __game.hash() + Node test (log twice, clone-restore mid match); fight/*.js no DOM.
SHOULD 9. AI ramp proof: Node AI-vs-AI harness (level n vs n+1 ≥60% wins, 9×9 at level 8, loop-combo scan >60% dmg, stuck scan 10 s); level 1 loses to masher ≥70%; AI reaction via queue of past state snapshots.
SHOULD 10. Story roster holes: opponents may include locked gods; Yog's boss = Nyarlathotep; P2 alternate palette pre-tinted at load (count memory).
SHOULD 11. WebGL: upload fixed 1280×720; skip pass when all uniforms zero; fallback tint+vignette only; clamp per-half madness warp ≤4px on fighters; tests use step(n).
SHOULD 12. Gamepads testable: pad.js reads via __game.padSource; fake two pads in playwright (gamegen has scripts/fake-gamepad.js).
NICE/SHOULD 13. Animated minions as small claygen models (Dark Young, goat kid, mini-shoggoth, Deep One head) at 96–160px; imagegen2 for static FX only.
NICE 14. Budget: sfx ~$12; add $5 mockups; generate per-god special sounds last.
Cut-list: per-opponent quotes and Gallery before endings/title scene; victim-agnostic Horror and ~22 clips into the plan itself.
# Round 1 — Art & sound director findings
MUST 1. Horror sequences unbuildable from asset list (9×9). Fix: storyboard per Horror (4–6 beats) with source per beat (nanogen backdrop, caster clip, victim sprite code treatment, prop); victim changes are code treatments of victim's own sprite (stone grey, green tint, ice overlay, code strings, scale/tint for ages, squash+lump); a `head` anchor per god in sprite JSON for masks/leaves; props: pedestal, clay pot, ice block, calipers, giant clay palm, marionette cross-bar, brass cylinder, theatre curtain, pink planet, clay lump.
SHOULD 2. Style anchor should be the claygen render of Cthulhu (+concept) for all later stage/horror/ending pictures; any picture showing a god uses its claygen render as reference.
SHOULD 3. Minions/props should be claygen models (free, animate on twos): Dark Young, goat kid, Deep One head, mini shoggoth, fish, brain cylinder, monolith, mask, trapezohedron, orb, idol+pedestal, item-1 props. imagegen2 only for glowy/soft: spore puff, star burst, Yellow Sign glow, logo mark.
SHOULD 4. Missing from asset list: Dagon Surge wave, Shub roots, clay eye prop (Eye Bloom / Tekeli-li overlay / sea of eyes), Yog Gate portal pair, Elder Thing frost overlay, King's twin suns (code), Nyarlathotep's intro mask (reuse).
SHOULD 5. Sprites soft: set --size per god from on-screen height at 1080p ÷ ~1.3 (Cthulhu ~480, Mi-Go ~300); one pixelsPerMeter; draw at height*ppm/heightPx.
SHOULD 6. Reach-heavy clips bloat every frame: render them in separate sprites calls; Pillow repack trims frames, stores per-frame offsets from feet anchor; memory check for two gods' decoded atlases.
SHOULD 7. Clip count inconsistent (24 vs 31); rigid parts can't melt/pour: melt defeat in code (stepped squash + puddle prop + spiral), Shoggoth intro scale+squash in code, Nyarlathotep intro mask prop + pop.
SHOULD 8. Silhouette/colour per god must differ for pairs (Cthulhu/Dagon, Mi-Go/Elder Thing, Shoggoth/Yog): one line each; silhouette check of 9 idles side by side before clips.
SHOULD 9. Stages vs puppets: prompt each stage with lit tabletop floor band bottom ~100px, key light upper-left; muted midtones, slight defocus; floor painted in, not code strip; per-stage colour grade on sprites; parallax needs ≥2 layers or drop it; say ratio (21:9) and crop.
SHOULD 10. Code FX must step on twos (particle poses at 12 fps), lumpy noise-textured blobs in palette colours.
SHOULD 11. Story card art: interludes = next stage darkened + Nyarlathotep portrait; rival = both portraits; Unlocked = portrait on sealed sigil; Necronomicon pages prompted with no lettering.
SHOULD 12. Missing sounds: 9 Horror beds (~6 s), minion/projectile sounds (stomp, bleat, honk, projectile hit), 9 Madness ambience loops, Counter!, announcer Round three/four/five; per-god = 36; total ≈ 89 sfx + 3 voice.
SHOULD 13. Cost estimate: add $5 mockups; sfx ≈ $13; realistic $35–43; keep $5 reserve.
NICE 14. Results: loop winner's victory clip, loser's defeat clip.
NICE 15. Concept prompts describe gods as the stories do (already done for mockups: all 9 concept pictures made OK).
NICE 16. Cut list item 3 saves little; cut something else first.
NICE 17. Title diorama sea: clay water plane in the scene, or composite over a nanogen sea.

### Refiner outcomes (summary)
- 24 unique clips/god (216), strikers per god, Shoggoth 6-clip gate.
- Sprite pipeline: 4 render groups, trim/repack at 154 px/m, ≤100 MB/god (verified claygen measures one box per sprites call, --clips filters first).
- Hitboxes from exported Strike_* attach points (verified in sprites.html / bake.js) + alpha fallback + overrides + boxes.html.
- Horror finishers victim-agnostic 5-beat timelines; 26 claygen props; imagegen2 only for glows + logo.
- Input: rotate before facing, 2f chords, chain priority, M+H chord dropped, Laptop P2 default; determinism + Node tests; AI harness proves ramp.
- Story: pools exclude self/rival/boss, all 9 rivals, Yog's boss = Nyarlathotep; cost ≈ $39.40 of $50.

## Round 2

No must-fix. All should-fix resolved by the refiner; nice taken. Lead decisions: re-rolled Dagon/Shub/Shoggoth concepts (accepted), R'lyeh stage v2 accepted (cooler stone), Snap Out on C in the left-half preset.

# Round 2 — Player (no must-fix)
SHOULD 1. Boss can block first unlock: mercy stacks (each 2 losses in a row drop one more level, floor 3 for rival/boss, 1 for fights 1–5; win resets); Continue offers "Continue on Easy" after 3 losses; story start asks difficulty (default saved); harness: "intermediate" bot (lvl4 + perfect low blocking) beats lvl7 boss @1400 in 20–40%.
SHOULD 2. Pad Back = ○ = Eldritch conflicts with select-screen P2 colour toggle and hold-for-Move-List; menu confirm/back per device = Light/Medium keys (U/I; ;/'; Num7/8) and ✕/○ on pad; colour toggle → Throw (O/[/R1); select-screen Move List → hold Snap Out (Space/,/L1); update How to Play.
SHOULD 3. Shared keyboard hands overlap (P1 UIJKOL vs P2 ;'./[]): when both on one keyboard, P1 auto-switches to "Left half" preset: WASD; Light R, Medium T, Heavy F, Eldritch G, Throw Y, Madness H, Snap Out Left Shift or C (note: Ctrl+Shift+F shortcut; prefer C to avoid Shift); solo keeps U I J K.
SHOULD 4. Training record needs 2 devices: while recording, your device drives the dummy and your fighter stands; REC 3-2-1 + 10 s bar; playback once/loop as dummy mode; reset on release if held <1 s; ≥1 s starts recording.
SHOULD 5. First launch teaches nothing; ceremonies unskippable: first Story/Vs CPU start offers "How to Play first?"; 3 binding-aware tips in first story fight; any button skips intros (after load), cards, narration; Rematch skips VS splash once loaded.
SHOULD 6. Move List tab switching undefined; maddened viewer sees unrotated inputs: tabs via left/right or L1/R1/Q/E with portrait + P1/P2/CPU; maddened banner + rotated arrows (normal grey beside); shared-keyboard Escape opens P1's tab.
SHOULD 7. Low-level CPU frozen in Madness for 10 s looks broken: levels 1–2 panic visibly (wrong jumps/crouches, mashing, flailing, stagger anim); level 3 partly adjusts after ~4 s (50% slips) or Snaps Out under 50% HP.
NICE. Story run ~20–25 min: single-round fights 1–3 in Story, or say it's intended.
# Round 2 — Builder (no must-fix; claygen claims verified: --size 32–1024, attach export, box independent of --size, parallel-safe browser sessions)
SHOULD 1. Build order: (a) sim/input/determinism tests/AI skeleton with capsules in parallel with sculpt pass; (b) vertical slice: Shoggoth + Cthulhu fully playable end to end (sprites→repack→boxes→sim→render→AI) = the gate; (c) other 7 gods animated against per-god clip contracts design/clips/<god>.md (clip names, frame counts, strike-pose frame, phase frames per move); (d) per-god sounds + balance last.
SHOULD 2. Box model: sim-side integer poseIndex(state) shared by sim and renderer (phase spreading; idle by frame count, walk by distance); per-god constant pushbox (stand/crouch/air) in fight/moves/<god>.js, throw range derived from it; loops use one union hurtbox per clip (no jitter).
SHOULD 3. AI queue stores small per-frame observation records in a ring buffer, not whole-state snapshots; recursive no-DOM grep over fight/**; generated boxes as fight/data/<god>.boxes.js (export default).
SHOULD 4. Idle/intro/victory may run to 24 frames (breath 2–3 s, intro ≈2 s); recount ≈226 frames/god; measure memory on the slice before committing.
SHOULD 5. Props: height in metres, --size = height×154×1.2; curtain drawn in code or rendered 720.
SHOULD 6. Side sprites facing right show the model's own right side (runtime.md "Which side a sprite shows"): map main pokes to near-side limbs or make far-side strikes swing in front; check one in the slice.
SHOULD 7. repack.py also writes <god>.preview.webp (idle + strike frames, half size) and idle strip loaded with portraits; Training god change shows loader.
SHOULD 8. Debug hook: add frames(), audioState(), buttons() (web-target contract); finishFight(winner,{horror}), story(god, fightIndex), setMadness(player, angle), replay(log); press() injects device (pre-rotation) bits.
SHOULD 9. Outcome edge cases: round cap 2N−1 + one sudden death; then draw = loss (story/ladder, Continue) or draw (versus, Rematch); double KO = draw round; Horror damage never scaled; Horror trade → P1 wins.
SHOULD 10. Glyphs: draw direction and button glyphs as code icons (Fredoka lacks ↘↙); show bindings as key-cap icons; spell out Light/Medium/Heavy/Eldritch in move lists (avoid "L" key vs Light confusion).
NICE: music is 14 tracks; zoom anchored at floor line or picture drawn taller; chord within 2f during a normal's startup converts it; chord fallback with too little Dread; harness same god both sides / swap; cap level-7 high/low ≈70%; Yog treated as grounded for lows/throws; offline: gamegen sw.js, say whether unseen fighters are offline; P2 tint via ctx.filter into OffscreenCanvas.
# Round 2 — Art & sound (no must-fix)
SHOULD 1. Concepts contradict silhouette table (Shoggoth upright biped vs dome; Shub upright humanoid vs low wide goat-legged mass — Shub/Shoggoth is the real risky pair; Mi-Go upright biped with bat wings like Cthulhu; Dagon green not slate blue, no fin crest/tail; Elder Thing star-head green). Fix: re-roll, table wins, 9-up silhouette sheet of concepts. [Lead decision: re-roll Shoggoth, Shub, Dagon; keep Mi-Go and Elder Thing pictures, table updated to them (Mi-Go: spindly upright pink fungus-crab, distinct from Cthulhu by colour/thinness/antennae head; Elder Thing star-head sculpted violet); "table wins" rule added.]
SHOULD 2. R'lyeh mockup: monoliths saturated sea-green like the gods; nanogen edit to darken/cool toward indigo, soften background, keep floor; R'lyeh tint cool blue; accept after Cthulhu pasted at 400 px reads.
SHOULD 3. Horror backdrops that are stage places (Shub woods, Shoggoth Antarctic, Yuggoth, steeple, Carcosa) made as nanogen edits of their stage picture; stages before Horror backdrops.
SHOULD 4. Big Horror props need --size from on-screen size (curtain ~720, palm ~600, shelf ~500, ice block ~400, monolith ~400, wave ~350).
SHOULD 5. Move List outside fights has no atlases: per-god "movelist" strip of strike-pose frames (~15 frames at 128 px, <300 KB) from repack.py; full animation only in pause/Training; How to Play uses Cthulhu's strip loaded with UI.
SHOULD 6. "Nyarlathotep unmasked" has no asset: code treatment (1.15× scale, darker grade, burning three eyes always on, red rim).
NICE 7. Code-made list: Fan Gust wind, Nyarlathotep mirror images and teleport puff, Key rewind ghost trail, Esoteric Order puddles (puddle prop); glows pulse on twos.
NICE 8. Traps (Esoteric Order, Yellow Sign, Spore Cloud, Gate) need place + trigger sounds: +4 sfx.
NICE 9. Puddle tinted in loser's main colour.
NICE 10. ASSETS.md table row glued (fixed by lead).
Budget: fine; mockup allowance remainder released to reserve.

### Refiner outcomes (summary)
- Build order with Shoggoth + Cthulhu vertical slice gate; per-god clip contracts.
- poseIndex shared sim/render; pushboxes; union hurtboxes for loops; AI observation ring buffer.
- 226 frames/god, ≤110 MB/god; props sized by on-screen height; preview strips for menus.
- Stacking mercy, Continue on Easy, story difficulty choice; story fights 1–3 one round.
- Left-half keyboard preset; pad confirm/back per device; record with one device; skippable ceremonies; maddened Move List.
- Outcome edge cases (double KO = draw round, sudden death; Horror trade = double KO). Cost ≈ $35.60 of $50.

**Converged after 2 rounds** (round 2 had no must-fix; all should-fix resolved).

## Change: online PvP (2026-12-22), one round

Player 10 findings, Builder 9. All settled in the design's "Online play" section:
- **No join/ready/left messages from the server (both reviewers, must-fix):** picking became the match's first phase, so presence, picks, locks and leaving all travel as presses. No template edited. Logged for gamegen.
- **Seat lost with the tab, phone taking the seat, maker away in a chat app, rematch with nobody there, dead controller (must-fix):** touch-only doesn't join; localStorage token behind a Web Lock; a worker timer keeps a hidden lobby alive; lock counts only when visible; clear waits and "Make a new room"; every device accepted, no pause.
- **Bots pick 'a'/'b' and ignore testPicks (must-fix):** those letters are allowed and start straight in the fight. Logged for gamegen.
- **Horror and announcer on wrong guesses, reload before art, Reload serving the old copy, packer rule (should-fix):** held until confirmed; record saved on start; the game's own updater; drop-and-latch rule spelled out, 0 = neutral.
- **Which one is me, no controls for a newcomer, uneven unlocks, copy from a controller, accidental leave (should-fix):** You/Friend tags and arrow; controls card and unpaused tips; all nine gods open online; honest copy; guarded Leave panel.
- Verified sound by the builder: whole-number state, random matches finish (longest 15,224 frames), 18,000-frame rejoin 0.52 s, bundler and service worker need no change.
