# Eldritch Clayhem

## Requests

1. `We want to make a 2d stop-motion/clay fighting game in which you play as 8-12 different HP Lovecraft elder gods / monsters -- some may unlock by beating story mode, perhaps as different characters. It should be a fighting game with a series of moves per elder god using typical controls. I like the Tekken for real moves, throws, and such, and Guilty Gear series for wacky interesting movies and big payoffs. Each character should have some unique/interesting attacks with special fx, and each should have a Madness and a Horror attack. If Madness lands the opponents controls are all flipped 90 or 180 degrees -- they can still do everything, but the moves are all backwards, and there's a common easy-to-do move to choose to take a fair bit of damage and restore your controls (this can't knock you out -- but could drop you extremely low). The Horror move is like a finishing move that either hurts a lot or has a whole finishing sequence if it's enough to take the opponent out. But, it's all madness, special fx, warping screens, and such -- not actual violence. It should be playable against the computer and against another local player. There should be a story mode that leverages Lovecraft lore. Characters should look cool and have plenty of good animations for their moves and such. The opponents should have brief intro animations and victory/loss screens and such. Keep in mind we'll want to support 2 player via a server, probably Cloudflare, but we'll add that after we nail down the local game, just worth keeping in mind as you design/impl. --share-design --budget 50 --art-sheet --walkthrough --trailer --gamepad --controls --feedback --target desktop --publish --no-confirm`
2. (mid-run note) `When you pause you should be able to see the moves of the current players. There should probably be a training mode where you can practice your moves against a dummy opponent. When you play the computer in story mode of 1 v CPU the computer should fight well but with a reasonable/typically difficulty ramp as you progress through a story / 1vCPU run.`
3. (2026-12-20) `/gamegen --fix #1 #2 #3 #4 #5 #6 #7 --no-confirm --plans none`, the owner's own issues:
   - #2: Describe the Horror in words, not "350 damage" (https://github.com/zeveck/eldritch-clayhem/issues/2). Snap Out's "20% of your health" stays: it's a price the player weighs up.
   - #7: Say how each god plays in plain words, not fighting-game jargon (https://github.com/zeveck/eldritch-clayhem/issues/7). The design's own style notes keep their terms; the text players see is `style` in `game/src/data/gods.js`.
   - #3: Opening: "The race is on." is split across two lines (https://github.com/zeveck/eldritch-clayhem/issues/3)
   - #1: Show only the controls for the device in use, not keyboard and controller together (https://github.com/zeveck/eldritch-clayhem/issues/1)
   - #5: The loss animation plays twice at the end of a match (https://github.com/zeveck/eldritch-clayhem/issues/5)
   - #6: Madness should trouble the stronger CPUs, even the boss (https://github.com/zeveck/eldritch-clayhem/issues/6)
   - #4: The loser falls apart instead of melting (https://github.com/zeveck/eldritch-clayhem/issues/4). Not done yet: it needs a new clip per god from the claygen models, whose sources are now in the repo (`art/clay/`). The full-size sprite renders aren't: they stay in `.gamegen/candidates/sprites/` on the original computer, or can be rendered again.
4. (2026-12-22, change) `Okay, gamegen should now have --online instructions. Let's use them to add online pvp fights as you sugested.`
5. (2026-12-27, fix) #8: Hits can turn H then E into a Madness attack nobody meant (https://github.com/zeveck/eldritch-clayhem/issues/8)

## Settings

- Platform: desktop (`--target desktop` isn't an engine; read as `--platform desktop`, target web, which `--publish` needs)
- Target: web
- 3D: no
- Stop-motion: yes (2D clay sprites from claygen)
- Gamepad: yes
- Controls: changeable
- Feedback: on
- Online: yes
- Budget: $50
- Rounds: 2
- Share design: page (mockups $5)
- Art sheet: yes · Walkthrough: yes · Trailer: yes
- Publish: yes (GAMEGEN_DOMAIN synapticnoise.com, gallery zeveck/synapticnoise, plans synapticnoise.com/plans, making-of on, DNS godaddy)
- No-confirm: yes
- Credit: Rich Conlan (from GAMEGEN_CREDIT)
- ElevenLabs tier: creator (paid; no audio credit required)
- Available: imagegen2 (OpenAI), nanogen (Gemini), audiogen (ElevenLabs), claygen, anim8gen, playwright-cli, ffmpeg (installed this run), Pillow (installed this run)

Plans page: yes (--no-confirm)

## Phases

- [x] 1 Brief — design/BRIEF.md: 18-item checklist from the request
- [x] 2 Design — large scope: 9 gods (6 + 3 unlocks), story/ladder/versus/vs CPU/training, Madness/Snap Out/Horror
- [x] 3 Design review — 2 rounds, converged (REVIEW_LOG.md). Concepts: 9 accepted (3 re-rolled); R'lyeh stage v2 accepted. Spent $0.72.
- [x] 3b Design shared: https://synapticnoise.com/plans/eldritch-clayhem/design/ as a page on the plans page (card "Planned" at https://synapticnoise.com/plans/; gallery commit 57c907d). Pages public; plan-file links open only for people with access (private gallery repo). Was: Share design page on the plans page (gallery repo zeveck/synapticnoise is PRIVATE: plan file links open only for people with access; pages public) + plans card "Planned"
- [x] 4 Art, clay sculpting, audio — 9 clay gods (24 clips each), 26 props, 9 portraits, title scene, 9 stages, 9 horror backdrops, 3 prologue + 9 endings, 14 music, 92 sfx, 28 announcer + 12 narration. $19.61. (Art sheet: https://synapticnoise.com/plans/eldritch-clayhem/art/ , on the plans page, public; gallery commit b353d2e)
- [x] 5 Build
- [x] 6 Play-test — every screen, mode, god and stage played; 2 stories + 1 full real-key story run; 14 bugs fixed + all follow-ups; 0 console errors; 60/60 tests, harness passes. Open: ~12 s first load on slow 4G (≈80 module files → bundle), install/update checks not run, time-out/draw/double KO not played (unit-tested).
- [x] 7 Final review — playtester + bug hunter; no must-fix; all 7 should-fix + 13 nice fixed (audio preload, round-1 call, atlas release, mash guards, quit confirm + saved runs, bundle: first title 12.1→8.6 s plain / 4.3 s gzip). 63/63 tests; harness passes (thin margins).
- [x] 8 Polish — fresh polish review, all findings fixed; walkthrough https://synapticnoise.com/plans/eldritch-clayhem/walkthrough/ ; trailer media/trailer.mp4 + https://synapticnoise.com/plans/eldritch-clayhem/trailer/
- [x] 9 Wrap up — README (making-of), Pages workflow, published https://eldritchclayhem.synapticnoise.com/ (repo zeveck/eldritch-clayhem), gallery + plans card "Published". Cost $19.61 of $50 (estimate $35.60).

## Where things are (2026-12-17)

- Phase 4/5 started in parallel (Build order step 1):
  - Sculpt pass: done (see below).
  - Audio: 14 music, 34 common sfx, 28 announcer lines (share $16). Per-god sfx + narration later.
  - Stages: 8 stages + 7 glows + logo mark (share $4).
  - Engine foundations: sim, input, capsules, render, warp pass, AI, tests (game/src, tests/).
  - Design page + plans card on synapticnoise.com/plans.
- Next: vertical slice (Shoggoth + Cthulhu: clip contracts, 24 clips, sprites, repack, boxes) once their sculpts and the engine land.
- Sculpt pass done for all 9 gods (≤30k tris each, staging turn, idle fps 8). Silhouette check: .gamegen/candidates/silhouettes.png — all nine read apart in solid black at game scale.
- Follow-ups for animation pass: Nyarlathotep's nemes reads as a striped beehive → reshape into a flared headcloth with lappets to the shoulders; its three eyes show only in poses with `eyes: {move:[0,0,0.045]}` → "unmasked" boss draws the eyes as a code overlay at `Head`. Elder Thing M (wing) is short: step-in in code. Dagon H tail needs a spin/overhead swing to reach front.
- Animation pass: shoggoth DONE (design/clips/shoggoth.md; sprites .gamegen/candidates/sprites/shoggoth/G1-G4, sizes 330/351/383/346; skirt rim 20-34 px below anchor: hurtbox floor = anchor). cthulhu DONE (design/clips/cthulhu.md; G1-G4 sizes 495/520/468/481; ≈119.5 MB → storage scale ≈0.92). Engine foundations DONE (26 tests pass; boss harness ≈2% at 1400 HP, being tuned). Slice integration running (progress: .gamegen/progress/slice.md).
- Props DONE: 26 in game/assets/props/<name>/ (strips <name>-<clip>.png + <name>.json; one-shots hold last frame). 16 MB PNG → convert to WebP atlases via repack before ship. Leaf draw at 55 px; Esoteric Order puddles scaled down in code; ice alpha 0.85. Sheet: .gamegen/candidates/props/with-gods.png
- Vertical slice PASSED (2026-12-17): Cthulhu vs Shoggoth on R'lyeh with clay sprites, generated boxes, CPU. tests 34/34; Cthulhu 108.7 MB @ store 0.92, Shoggoth 90.8 MB; 60 fps normal play (≈31 fps under warp on software GL — re-measure on GPU; consider half-res warp); boss HP 1100, L7 think 9 → beatable 31.5%. Open: L3 vs masher 65.5% (target 80), L6>L5 57–60% → balance phase. Shots: .gamegen/slice/.
- Animation pass for the other 7 running in parallel (progress: .gamegen/progress/anim-<god>.md). Nyarlathotep's nemes being reshaped first.
- Not a git repo: no milestone commits.
- Story DONE: design/STORY.md, game/src/story-text.js, horror ×9, prologue ×3, endings ×9, narration ×12 (Lou). $1.33. Redo ending-nyarlathotep after his nemes reshape (still shows the old beehive).
- Anim DONE yogsothoth (design/clips/yogsothoth.md; G1-4 sizes 413/390/430/421; ≈84 MB alpha; The Key rewinds on hit only — design to confirm).
- Anim DONE elderthing (G1-4 417/377/344/366; ≈72 MB; 5M in-clip step-in ≈29 px).
- Anim DONE dagon (G1-4 424/458/426/451; ≈98.8 MB alpha — close to gate; tail H strikes are full spins; throw from RightHand).
- Anim DONE migo (G1-4 284/290/286/332; ≈36 MB; 5H short ≈92 px → give 5H a code step-in; 5E overhead needs smear).
- Anim DONE king (G1-4 449/533/507/445; ≈96 MB; pushbox half ≈100; throw from RightHand/LeftHand midpoint; Horror bow frames 9,10 held,11).
- Anim DONE shub (169 frames, lean loops; G1-4 443/464/447/467; 114.9 MB alpha → store ≈0.94; asymmetric pushbox front 160/back 220; throw launch from frame-4 Strike_L point).
- Anim DONE nyarlathotep (25 clips incl. walkoff; G1-4 417/415/372/387; ≈68 MB; nemes reshaped OK). ALL 9 ANIMATED. Integration batch A (yog, elderthing) running; next B (dagon, migo), C (king, shub, nyarlathotep).
- Portraits ×9, title scene, ending-nyarlathotep redo, app icons running: .gamegen/progress/portraits.md
- Screens & modes (title, menus, select, story, ladder, versus, training, pause move list, controls, settings, gallery, credits, feedback, SW) running: .gamegen/progress/screens.md
- Integration A DONE (yog 89.4 MB, elderthing 78.3 MB; 40 tests; Yog dominates 85-100%, Elder Thing 5-30% → balance pass). Integration B (dagon, migo, king, shub, nyarlathotep) running: .gamegen/progress/integrate-b.md. Horror timelines (fight/horror/*.js) still placeholder → after B.
- Portraits ×9, title.jpg/.webp, ending-nyarlathotep redo, icons DONE ($12.65 total).
- Per-god sfx ×58 DONE ($6.96; total $19.61): game/src/sfx-names.js. Not ear-checked; wire into fight audio after integration B (dagon sp3 may have 2 slaps).
- Screens & modes DONE (59 shots in design/screenshots/; 0 console errors). Follow-ups: Move List pictures all show the idle frame → use each move's strike-pose frame; select/results preview scale (Mi-Go tiny); "Flawless" after hook wins; unmasked boss name + eyes overlay; shake respects reduced motion; sim helper for training refills; social card.
- Integration B DONE (all 9 playable; 58 tests). Running: Horror finishers (.gamegen/progress/horror.md) + balance pass (.gamegen/progress/balance.md). Then Phase 6 play-test.
- Horror finishers DONE (fx/treat.js, fight/horror/*.js, render/horror.js, tools/horror.html; 9x9 .gamegen/horror/9x9.jpg checked; ~56 fps sw GL). horrorKO reset bug passed to balance helper.
- Balance DONE: all 9-god harness checks pass (same-level 40–60 at L4/L7; ramp ≥61; L3>masher 82.5; bosses 22/26.5/22; Dread 31 s; Horrors 0.65). tests 60/60. Per-god sfx all wired. BUILD COMPLETE → Phase 6 play-test.
- Phase 6 play-test DONE (.gamegen/progress/playtest.md): all follow-ups fixed (Move List strike poses, select/results display scale, real-only Flawless, 'Nyarlathotep Unmasked' HUD, shake follows warps, sim.refill, props -> WebP atlases 16 MB -> 1.2 MB via tools/pack-props.py + render/props.js, R'lyeh Rising uses the claygen monolith, social card + design/github-preview.png). Plus: title art loads first, one-frame VS flash, rematch hint, training panel overlaps, Move List overflow, Continue on Easy on Easy runs, victory pose under title, pad-aware arrow prompts, offline atlas probe. Whole story New Game -> ending played with real keys. tests 60/60, nine-god harness passes. Open: PWA update/install checks not run; first load ~12 s on slow 4G (module graph).
- Phase 7 final review running: playtester + bug hunter (fresh, independent; findings → .gamegen/review-final/).
- Bug hunter: no crash/soft-lock/save loss; should-fix: first-play sounds dropped (lazy audio), round-1 never announced, atlases never released (+1 GB), mashing skips ending/unlock; nice: horror bed over pause, disconnect-while-paused resumes, null save fields, KeyM bindable, open-all vs CPU, Devices P1 reset.
- Playtester: strong, finished; should-fix: first announcer/sfx silent (same as bug hunter), round 1 never announced, unlock card clips Nyarlathotep, quit story has no confirm + run not saved; nice: Madness marker over fighter, Horror banner name, double HORROR!, howto re-ask, select Move List hold/toggle, Shub CPU spams 214H, Yog boss reply. → fix round running.
- Phase 8: polish reviewer running (fresh); art sheet building + publishing to plans page (.gamegen/progress/art-sheet.md).
- Polish review: no must-fix; should-fix: phone notice colours, results/continue loser clipped, quotes repeat, training pause footer overlaps, pad glyph family inconsistent, devices key-test exits on Medium, VS portrait bottom/Dagon tail/unlock blur; + ~17 nice. Fix round running.
- Polish fixes DONE (7 should-fix + all nice; 63/63). Art sheet: https://synapticnoise.com/plans/eldritch-clayhem/art/ (gallery b353d2e). Walkthrough + trailer running.
- Trailer DONE: media/trailer.mp4 (45.6 s, 1080p30, 25.4 MB; contact .gamegen/video/trailer-contact.jpg). Added master limiter in audio.js (recordings hit 0 dBFS in Horrors/intros).
- Walkthrough: https://synapticnoise.com/plans/eldritch-clayhem/walkthrough/ (public; one full Story run as Cthulhu on Normal, all 7 fights played by keys, 13 attempts; + Training extra for Cthulhu's Horror; gallery commit 09720a8; source .gamegen/walkthrough/)
- GitHub preview image: to upload (none set)
- PUBLISHED 2026-12-17: repo https://github.com/zeveck/eldritch-clayhem (public, commit 6794795), Pages workflow deploy OK, DNS CNAME added at GoDaddy. http://eldritchclayhem.synapticnoise.com/ answers 200. HTTPS: on.
- Trailer: https://synapticnoise.com/plans/eldritch-clayhem/trailer/ (public; on the plans page, with Play now and the walkthrough link; also first on https://synapticnoise.com/trailers/; source .gamegen/trailer/; gallery commit 6c5318d)
- Walkthrough Play now added (https://eldritchclayhem.synapticnoise.com/); plans card "Published" with Play, Plan (repo design/), Design, Art, Walkthrough, Trailer; plans README updated (gallery 6c5318d).
- Art sheet rebuilt to link the game's own files on its site (manifest "links"; 42 MB of copies → 13 MB); card picture from the site's social card (gallery 7cea0a9).
- Design page still uses copied mock pictures (plans.md: link them from the public repo on a rebuild; left as is).
- Gallery: added at the top of synapticnoise.com (commit b433731), live.

## Change: online PvP (2026-12-22, gamegen 2026.12.20)

- Measured: SMALL job. Sim is already one plain integer state at 60 Hz (0 floats in 101k random frames, 0.008 ms a step, 14.6 KB state of which 11 KB is the AI's `obs` ring, dropped online).
- Needs CLOUDFLARE_WORKERS_TOKEN in .env before publishing (not set as of 2026-12-22); local build and test don't.
- [x] Design (Online section) + one review round (19 findings, all settled; REVIEW_LOG.md)
- [x] Rules moved to game/rules/, game/rules.js, server/ (76 tests; lobby test 65 checks; local play + AI harness identical; lag 60 ms: 1.4–1.6% held). gamegen play-bot has a false failure race at `end` (settle() works around it in the game).
- [x] Online screens (f58c2be; whole matches by real keys in two tabs, with lag; 70 shots design/screenshots/online-*.jpg)
- [x] Reviewed (2 rounds, 4 reviewers), all findings fixed; README written. 81 tests, 170 lobby checks, bots pass; non-stop attacker 36 full matches, never left a room
- Online bug hunt: 0 desyncs (683k rollbacks, 324 server matches). To fix: double Rematch leaves the room; blocked storage stops boot; "Slow connection" sticks after a reconnect; guard server messages (server/index.js wrapping gamegen's worker.js). Waiting for the playtester, then one fix round.
- Online playtester: must-fix: mashing at results → Leave; "waiting for friend" overlay takes an attack press as Leave. should-fix: big Snap Out plate vanishes in 2 frames; no word when the friend leaves the results; controls card lacks jump/crouch; connection dot looks like a round pip; button gap; + 3 nice. Fix round running (.gamegen/progress/online-fixes.md), then a second look (must-fixes found).
- Fix round DONE (13/13; 80 tests, 120 lobby checks, bots pass; server/index.js + guard.js wrap worker.js). Second look running.
- Second look: NOT ready (4 should-fix, 4 nice): accidental leaving still possible while picking, as a rematch starts, and from the Leave panel. Decision: every room-leaving action online is hold-to-confirm (0.8 s) via one shared control. Fix round 2 running (.gamegen/progress/online-fixes2.md).
- Online play READY to publish 2026-12-22 (local only so far). Next: /gamegen --publish, needs CLOUDFLARE_WORKERS_TOKEN + CLOUDFLARE_ACCOUNT_ID in .env and a workers.dev name. Publish-time: ONLINE_SERVER in game/src/online.js, then tools/bundle.mjs; wrangler.jsonc main is server/index.js. Not tested: Firefox, Safari, two real computers. After publishing: decide what to file against gamegen (gamegen-notes.md).
- 2026-12-23: merged the Dec 20 fixes (#1 #2 #3 #5 #6 #7, 8 commits from GitHub) with online play; 85 tests + full harness pass. Safety copy: branch online-before-merge. Replaying in the browser before publishing (.gamegen/progress/online-merge.md).
- Merge check passed 2026-12-23 (fixed: online prompts had lost their keys). Publishing: server https://eldritch-clayhem.royal-firefly-5112.workers.dev, workflow online.yml.
- ONLINE PLAY LIVE 2026-12-23 (55963b4): full match + rematch played on the live site (24 ms ping, 60 fps), reload, full room, wrong code, returning players' update, phone link all fine. Later: "Counter!" over the first Snap Out plate; "Update ready" row crowds the menu's prompts; Firefox, Safari and two real computers untested. Next: decide what to file in zeveck/gamegen (gamegen-notes.md J onward).
- Filed as #8 (fixed 2026-12-27, request 5): hitstop froze the button ages, so two presses up to 15 frames apart around a hit count as the H+E (Madness) or L+M (Throw) chord; meant to be 2 frames. Fix: compare real press frames in game/rules/sim.js readAttack and the late chord. Needs tests, the full AI harness, rules-id, bundle, and a server deploy when published.

## Change: gamegen 2026.12.26.4's online code (2026-12-26)

- `game/netplay.js` and `server/worker.js` are the new released copies. The server is now gamegen's `worker.js` alone (wrangler's `main`): `index.js` and `guard.js` are gone, so `publish.sh online-files` can update this game from now on.
- Gone from the game, because gamegen does it: saved places and their locks, reconnecting on the results, the last hit (`settle`), confirmed events, the leaving presses (253/254), the ping workaround. `online.js` keeps the score and gods for a way back, by the place's token. `rules.version` replaces `rulesId` in the state; `tools/rules-id.mjs` still writes it.
- Dropped on purpose: counting a player under a third of the clock as gone. On a slow machine it ended real matches as forfeits. gamegen's rule (next to no presses) stays.
- New for players: "Your friend isn't here right now." on the results (Rematch waits for them); a match waits for a maker whose tab is hidden; "You're playing in another tab".
- Proof: 85 tests; `online-lobby.mjs` all pass; gamegen's bots, all checks, and two whole matches at 150-180 ms ping (1.1-1.4% of frames held); real browsers with real keys: match and rematch, reload, drop, duplicated tab, closed tab, leaving while picking, fighting and on the results, blocked storage, an old page told to update.
- Not tested: Firefox, Safari, two real computers. When both pages freeze for over ten seconds at once, the match is lost ("interrupted"); it was so before too.
- PUBLISHED 2026-12-26 (b7ebe66), page and server. On the live site: a full match and rematch, reload, drop, duplicated tab, closed tab and leaving mid-fight, no errors.

- 2026-12-27: "Report a bug" files straight into the repo (no GitHub account needed); holding Create opens it (not in a running Training fight, where holding it still records the dummy); the form reads the controller itself.
- [x] Fix #8 (2026-12-27): two buttons make a chord only when they're pressed within 2 real frames of each other, counted through a hit's freeze and the 6-frame buffer. (3 frames was tried, as the issue asks: a quick Light then Medium, meant as two hits, became a throw, so it stays 2.) 60 watched fights: 71 Madnesses and 9 throws nobody meant before, none after. The CPU's own guard against it shrank from 16 frames to the same 2, and the whole AI harness passes (with 16, the boss was beaten too rarely: 19% against a 20-40% target).
- 2026-12-27: `server/worker.js` from gamegen 2026.12.27.4 (zeveck/gamegen#103): a match survives both players being away. The room saves it once both are gone; two minutes for one to come back, then 30 seconds for the other. `game/` is unchanged, so only the server is deployed (pushed with `[skip ci]`, then the `online.yml` workflow by hand): players get no empty update.
