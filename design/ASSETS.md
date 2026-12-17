# Assets

Prices (looked up 2026-12-17): imagegen2 gpt-image-2.6-flare ≈ $0.05 per 1024² image at medium (third-party estimates of OpenAI's $30/M output-token rate; rounded up); nanogen nano-banana-3 $0.034 (1K) / $0.050 (2K); audiogen music ≈ $0.30/min, sfx ≈ $0.12 each, voice ≈ $0.10 per 1,000 characters. claygen sculpting: free (rounds recorded instead).

| ID | File | Tool | Prompt (short) | Tries | Est. cost |
|---|---|---|---|---|---|
| concept-cthulhu (mockup + sculpt reference; style anchor) | design/mockups/cthulhu.png | imagegen2 flare medium 1024² | claymation figure of cthulhu | 1 | $0.05 |
| concept-dagon (mockup + sculpt reference) | design/mockups/dagon.png | imagegen2 flare medium 1024² | claymation figure of dagon (ref: cthulhu) | 1 | $0.05 |
| concept-shub (mockup + sculpt reference) | design/mockups/shub.png | imagegen2 flare medium 1024² | claymation figure of shub (ref: cthulhu) | 1 | $0.05 |
| concept-shoggoth (mockup + sculpt reference) | design/mockups/shoggoth.png | imagegen2 flare medium 1024² | claymation figure of shoggoth (ref: cthulhu) | 1 | $0.05 |
| concept-migo (mockup + sculpt reference) | design/mockups/migo.png | imagegen2 flare medium 1024² | claymation figure of migo (ref: cthulhu) | 1 | $0.05 |
| concept-elderthing (mockup + sculpt reference) | design/mockups/elderthing.png | imagegen2 flare medium 1024² | claymation figure of elderthing (ref: cthulhu) | 1 | $0.05 |
| concept-nyarlathotep (mockup + sculpt reference) | design/mockups/nyarlathotep.png | imagegen2 flare medium 1024² | claymation figure of nyarlathotep (ref: cthulhu) | 1 | $0.05 |
| concept-king (mockup + sculpt reference) | design/mockups/king.png | imagegen2 flare medium 1024² | claymation figure of king (ref: cthulhu) | 1 | $0.05 |
| concept-yogsothoth (mockup + sculpt reference) | design/mockups/yogsothoth.png | imagegen2 flare medium 1024² | claymation figure of yogsothoth (ref: cthulhu) | 1 | $0.05 |
| stage-rlyeh (mockup; candidate for the R'lyeh stage) | .gamegen/candidates/stages/rlyeh.jpg | nanogen nb3 2K 21:9 | clay diorama R'lyeh at night | 1 | $0.06 |
| concept-dagon v2 (re-roll: slate blue, fin crest, tail) | design/mockups/dagon.png | imagegen2 flare medium | lean fish-frog, no wings/face tentacles (ref: cthulhu) | 2 | $0.05 |
| concept-shub v2 (re-roll: wide low goat-legged mass) | design/mockups/shub.png | imagegen2 flare medium | wide low black-violet mass on goat legs (ref: cthulhu) | 2 | $0.05 |
| concept-shoggoth v2 (re-roll: grounded dome) | design/mockups/shoggoth.png | imagegen2 flare medium | low dome of black-teal protoplasm, eyes (ref: cthulhu) | 2 | $0.05 |
| stage-rlyeh v2 (edit: cooler slate-indigo stone, softer background; accepted, gods read at 400 px) | .gamegen/candidates/stages/rlyeh-v2.jpg | nanogen nb3 2K 21:9 edit | darken/cool monoliths | 1 | $0.06 |
| stage-innsmouth | game/assets/bg/stage-innsmouth.jpg | nanogen nb3 2K 21:9 | harbour at night | 1 | $0.05 |
| stage-woods | game/assets/bg/stage-woods.jpg | nanogen | Black Goat Woods | 1 | $0.05 |
| stage-mountains | game/assets/bg/stage-mountains.jpg | nanogen | Antarctic city | 2 | $0.10 |
| stage-yuggoth | game/assets/bg/stage-yuggoth.jpg | nanogen | fungal towers | 2 | $0.10 |
| stage-library | game/assets/bg/stage-library.jpg | nanogen | specimen hall | 1 | $0.05 |
| stage-church | game/assets/bg/stage-church.jpg | nanogen | Starry Wisdom steeple | 1 | $0.05 |
| stage-carcosa | game/assets/bg/stage-carcosa.jpg | nanogen | Lake of Hali, twin suns | 2 | $0.10 |
| stage-gate | game/assets/bg/stage-gate.jpg | nanogen | iridescent void, arch | 2 | $0.10 |
| stage-rlyeh (final copy of v2) | game/assets/bg/stage-rlyeh.jpg | — | — | 0 | $0 |
| fx-spores, fx-starburst, fx-yellow-sign, fx-portal, fx-wisp | game/assets/fx/*.png | imagegen2 transparent | glows | 1 each | $0.25 |
| fx-mist, fx-frost (1536×1024) | game/assets/fx/*.png | imagegen2 transparent | mist, frost frame | 1 each | $0.12 |
| logo-mark | game/assets/ui/logo-mark.png | imagegen2 transparent | cracked clay roundel sigil | 1 | $0.05 |
| music ×14 (title, select, story, 8 stages, gate, victory, defeat; ≈17.7 min) | game/assets/audio/music/*.mp3 | audiogen music, instrumental | see GAME_DESIGN audio direction | 1 each | $5.32 |
| sfx common ×34 | game/assets/audio/sfx/*.mp3 | audiogen sfx v3 | clay impacts, menu, madness/horror | 1 each | $4.08 |
| voice announcer ×28 (Arkadius - Old Storyteller, eleven_v4) | game/assets/audio/voice/*.mp3 | audiogen voice | round calls, names, results | 1 each | $0.15 |
| horror-{god} ×9 (6 edits of stage pictures: rlyeh, woods, mountains, yuggoth, church steeple, carcosa; 3 new with stage refs: dagon abyss, elderthing ice cavern, yogsothoth spheres; shub and yogsothoth re-rolled once) | game/assets/horror/horror-*.jpg (1280×720) | nanogen nb3 1K 16:9 | empty clay Horror backdrops per storyboard B column | 11 gens | $0.40 |
| story-prologue-1..3 (Necronomicon pages, no lettering; refs: cthulhu concept + stage-rlyeh) | game/assets/story/story-prologue-*.jpg | nanogen nb3 1K 16:9 | clay-relief grimoire pages: star chart, R'lyeh rising, race to the Gate | 3 gens | $0.11 |
| ending-{god} ×9 (refs: sprite-test idle frame 0 + stage) | game/assets/story/ending-*.jpg | nanogen nb3 1K 16:9 | each god's ending scene, clay diorama | 9 gens | $0.32 |
| narration ×12 (Lou - calm, mysterious, clear, KDLL2vKmi5Lvtap75hTA, eleven_v4; 1 voice test reused as prologue-1, 1 rejected test with Dorothy) | game/assets/audio/voice/narr-prologue-{1..3}.mp3, narr-ending-<god>.mp3 | audiogen voice | prologue cards + 9 endings (≈4,400 chars) | 13 gens | $0.50 |
| ending-nyarlathotep v2 (redo after nemes reshape into flared headcloth; refs: G1 idle frame 0 crop + stage-church; old kept at .gamegen/candidates/story/ending-nyarlathotep-old-beehive.jpg) | game/assets/story/ending-nyarlathotep.jpg (1280×720) | nanogen nb3 1K 16:9 | showman's electricity lecture to a crowd in a town square, Starry Wisdom steeple behind | 1 | $0.034 |
| sfx per-god ×54 (9 gods × sp1–sp3, bark, madness loop, horror bed; Shoggoth bark = piped "Tekeli-li" sfx) | game/assets/audio/sfx/sfx-<god>-{sp1,sp2,sp3,bark,madness,horror}.mp3 | audiogen sfx v3 (madness with --loop, then 0.5 s crossfade to 7.55 s) | clay/toy-theatre per-special prompts; trimmed, peaks ≈ −1.5 dBFS | 1 each, 0 re-rolls | $6.48 |
| sfx trap springs ×4 (esoteric, yellowsign, spores, gate) | game/assets/audio/sfx/sfx-trap-*.mp3 | audiogen sfx v3 | trap spring sounds | 1 each | $0.48 |

**Running total: $19.61 of $50**
