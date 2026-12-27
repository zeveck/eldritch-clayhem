# Notes for gamegen: lessons from its first fighting game (Eldritch Clayhem)

Running notes, kept during the build (started 2026-12-17). Two kinds: general gamegen improvements, and a proposed
fighting-game guide (`references/genres/fighting.md`) with progressive disclosure.

## A. Proposed `references/genres/fighting.md` (progressive disclosure)

The skill's genre guides are read whole by every agent that reviews, builds and plays the game. A fighting game needs
much more guidance than a platformer, but most agents only need a slice. Proposal: a short top file that everyone
reads, pointing to sub-guides read only by the helper doing that job.

**Top file (everyone, ≤1 page):**
- What a fighting game must have: frame data (startup/active/recovery), hit/hurt/push boxes, blocking high/low/overhead,
  throws and breaks, a meter, a round/match flow, vs CPU with a level ramp, local 2P, training mode, a move list in
  pause. (Here the person had to ask for training and the pause move list mid-run: they should be defaults.)
- The sim is deterministic and pure (integer units, seeded RNG, no DOM/Date/Math.random/trig) from day one, even
  without netcode, because it makes tests, the AI harness and replays possible, and keeps online play open.
- Build order: foundations with capsule fighters → a **two-character vertical slice with a written gate** → the rest of
  the cast in parallel → modes/screens → finishers/specials polish → balance with the whole cast.
- Where to read more: the sub-guides below.

**Sub-guides (read by the helper that needs them):**
1. `fighting/engine.md` (engine builder): input buffer and motion reading (quarter circles, dragon punch, chords,
   negative edge or not), facing and cross-ups, the state machine, hitstop, pushback and corner rules, juggle limits,
   damage scaling, round edge cases (double KO, time-out draw, sudden death), and the tests to write for each.
2. `fighting/animation.md` (animators): the **clip contract** written before keying (frame counts, strike-pose
   frame, startup/active/recovery in sim frames, shared-clip offsets, spawn frames, loop seams, measured reach table);
   reach and readability at game size; far-side strikers swing in front; lighter strike tips; tips outside the
   pushbox; anti-airs forward not overhead; grabs carry the victim at chest height; floor = anchor.
3. `fighting/boxes.md` (integrators): generate hitboxes from strike attach points on **active frames only**, hurtboxes
   from alpha clipped at the anchor, pushboxes per character (allow asymmetric for long bodies); a box viewer page.
4. `fighting/ai.md` (AI/balance): a level table (reaction, block %, think rate, mistakes), an observation ring with
   delay, per-character plans; and a **headless harness** with checks: each level beats the one below ≥60%, a masher
   beats L1 but loses to L3, a "beatable boss" bot, no infinite combos, no stuck states, side bias, meter pace.
   Balance only with the whole cast, at full sample sizes; a 2-character slice can't predict it.
5. `fighting/finishers.md` (supers/finishers): victim-agnostic timelines, a treatments module, a 9×9 contact-sheet
   check of every caster × victim.

## B. General gamegen improvements seen on this run

1. **Training mode and pause move list as defaults for fighting games** (asked for by the person mid-run).
2. **Stop-motion 2D, side-on characters:** a pure side profile reads badly for creatures (faces, near/far limbs
   vanish). A ≈34° body turn toward the sprite camera (`[0,-0.6,0]` on the root part) fixed it. stop-motion.md
   could recommend it for side-view games — and warn that it changes strike aiming (+0.6 compensating turns; world-
   space moves lunge straight across).
3. **claygen `--angle three-quarter` only raises the camera**; it doesn't yaw. Worth saying in claygen docs, or adding
   a yaw option.
4. **Sprite memory budget**: claygen sprite strips are big (decoded MB per character). A "storage scale" (store
   atlases smaller, draw at 1/scale) is a simple general fix; the packer adds ≈7% over summed alpha boxes. Worth a
   note in stop-motion.md with a per-character MB budget.
5. **Prop strips as PNG** were 16 MB; packing to WebP atlases took them to 1.2 MB. The sprite pipeline could do this
   by default for props too.
6. **Parallel helpers sharing the session scratchpad overwrote each other's scripts.** Tell helpers to work in a
   subfolder named after themselves.
7. **Shared code files and parallel helpers:** integrating characters in parallel would collide on sim.js/roster.js;
   batching integration through one helper at a time (while others do assets/screens on disjoint files) worked.
   The guide could say "give each helper file ownership and name the files they must not touch".
8. **Animator frame counts vs engine expectations:** the engine fixed jump = 8 and knockdown = 10 frames; one animator
   discovered this late. Contract templates should list the engine's fixed clip lengths up front.
9. **Watchers**: a "stalled" alert can fire after a helper has finished; a watcher that also checks the helper's
   status (or a DONE line) would avoid false alarms.
10. **Session crash recovery** worked well because every helper kept a progress file — keep that rule prominent.
11. **Harness targets conflict** (beatable boss vs a strict level ramp at 40% extra boss HP): the design template for
    vs-CPU games could ask for the boss bot's skill level explicitly ("a player who reached the boss").
12. **Audio checks without ears**: sfx were checked by duration/levels/spectrograms only; a listening pass needs the
    person, or a note in the report saying so.

## C. Games that will get a server for remote multiplayer (later)

This game was designed "local first, online later" (the person plans a Cloudflare server). What helped, and what
gamegen could say up front for any game that may go online:

1. **Ask early, design for it, build it later.** The design asked the question once and set rules that cost little
   now: a pure, deterministic `step(state, inputP1, inputP2)` sim; integer units; seeded RNG kept in state; a
   `hash(state)`; `clone`/restore; inputs as small per-frame bitmasks; no wall-clock time in the sim; rendering only
   reads state. Tests 1–2 (replay twice; clone at frame 600, run, restore, re-run) prove it on every change.
2. **Pick the netcode model by genre**, and write it in the design even before it's built:
   - fighting / action with 2 players: rollback (GGPO-style) over a relay; needs the deterministic sim above, input
     delay settings, and a frame-advantage/desync check (hash exchange).
   - turn-based / board / puzzle: authoritative server holding state; the client sends moves.
   - many players / persistent world: authoritative server with snapshots + client prediction.
3. **Cloudflare specifics worth a reference page:** Durable Objects as the room/relay (one object per match, WebSocket
   hibernation), matchmaking via a lobby object, room codes for friends, a TURN-free WebSocket relay before trying
   WebRTC, rate limits and abuse basics, keeping secrets out of the client, and deploying with `wrangler`.
4. **What to keep out of the sim now:** AI that reads only the observation ring (so a remote human slots in where the
   CPU was); audio/visual events emitted as data from the sim, never side effects (so rollback can re-simulate
   without replaying sounds twice); UI that never writes sim state directly (training refills went through
   `sim.refill` for this reason).
5. **Things to decide later but note now:** input delay default, max rollback frames, what happens on disconnect
   (pause vs forfeit), spectators, and whether story/training stay offline-only.
6. **A gamegen flag idea:** `--online later` (design and tests for it, no server) and `--online cloudflare` (also
   build the relay and lobby, with a local `wrangler dev` play-test of two browser sessions).

Status here: items 1 and 4 are in place and tested; 2–6 are for the online step.

## D. More from the play-test

13. **Many small ES modules = slow first load** (~80 files, ≈12 s dark screen on slow 4G). web-target.md could
    recommend a no-dependency bundle step (or at least `modulepreload` hints) for code-heavy games, and a load
    order rule: title art and logo first, everything else after the title shows.
14. **An offline check caught a real bug** (a startup HEAD probe the service worker can't answer → every god showed
    "coming soon" offline). Worth keeping the "play once offline on the stamped copy" step prominent.
15. **The play-test bot is weak at fighting games**: real-key wins needed continues and easy CPU. A fighting-game
    play-test needs both real-key play (inputs, feel) and hook-driven runs (reaching endings), and should say which is
    which in the report.

## E. From the final bug hunt

16. **Lazy "load now, play next time" audio** silently drops every sound's first play (title confirm, VS name calls,
    "Fight!", first hits). Invisible to tests; every player hears it. Templates should preload the sfx/voice list after
    the audio unlock, and the play-test should log fetches vs sounds actually started (a cheap wrapper).
17. **Events made before the first sim step were lost** (round 1 never announced: `createMatch` pushed it, `step`
    cleared `ev` first). Fighting-game guide: drain creation-time events; for rollback later, collect events per
    re-simulated step so sounds aren't dropped or doubled.
18. **Atlas memory across matches**: keep only the current fighters' atlases (≈1 GB over budget after all nine). The
    play-test should measure memory over many matches, not just one.
19. **Mash guards on ending/unlock cards** — fighting-game players mash; a 1 s guard and "press must start after the
    card appears".
20. **Restore the previous pause state after a controller disconnect/takeover** (gamepad.md could say so).
21. **Debug hook should pause/step the fight** (`__game.freeze()`, `__game.step(n)`): reviewers lost fights while
    reading screenshots. Every real-time game's test hook could offer it.
22. **Long runs (story/ladder) need a quit confirm and a saved run** (resume). The design template could ask "how long
    is a run, and is it saved mid-run?".
23. **Show "controls changed" states over the character**, not only in the HUD corner.
24. Keep device assignment out of match state (online later).

## F. From the final fix round

25. **Harness checks sit on their thresholds** (level 7 beat level 6 in exactly 61.0% vs a 61% bar; the beatable boss
    at 22% vs 20%). Any AI change, even one that only changes when the RNG is drawn, flips them: 200 matches is ±3.5%.
    The harness could report a confidence interval and the balance pass could aim for a margin (e.g. 65%, 25%).
26. **first-load.sh serves without gzip**, so it overstates a published load (12.1 s plain vs 8.2 s gzipped, before the
    fix). A gzip option in serve.py (GitHub Pages gzips text) would make the number match what players get.
27. **Check image encodings before ship**: the title picture was a lossless 960x540 WebP (600 KB, ~3 s on slow 4G) where
    q92 lossy is 45 KB and looks the same. The asset guide could say "lossy WebP for opaque pictures" and the
    build check could flag any picture over ~200 KB on the first screen.
28. **A zero-install bundler for big module graphs** (tools/bundle.mjs here: module registry, getters for exports,
    refuses `export let` and non-function imports across a cycle; index.html runs dist/ online and src/ locally; a test
    keeps dist/ up to date). web-target.md says "no build step"; for 70+ modules a checked-in bundle halves the first
    load (8.2 s -> 4.3 s gzipped, with the title fix). Worth offering as a template.
29. **controls.js should refuse M (mute) and F-keys** as game keys (its NEVER list has only Escape and Meta).
30. **Play-test scripts can rebind keys by accident**: arrow presses meant for a pause menu landed in Controls (pushed
    over it) and swapped Up/Down, which then looked like a broken menu. Scripts should check the screen before each
    press, and the guide could say so.
31. **The sim hash includes `ev`**, so "keep creation events for the first step" stays deterministic but changes hashes;
    for online play (rollback) events should live outside the hashed state.

## F. From the art sheet

32. art-sheet.py can't crop part of a tall claygen preview sheet, and can't build an animation straight from a sprite
    strip + its JSON: every claygen game needs hand-made crops/frames. Both would be small script features.
33. Fighting-game art sheets: which clips to show per fighter (idle, a strike, a special, victory worked), how to mark
    starters vs unlocks, how to sample a cast with ~100 sounds.
34. No repo and no live site yet: the page must copy audio (43 MB here); plans.md could describe this case and the
    rebuild-to-link step after publishing. Also: the gallery clone needs a commit identity — plans.md doesn't say.

## G. From the polish review

35. **The text scanner sees nothing in canvas-drawn games.** A `__game.texts()` hook (each string, box, font) would let
    the scanner check cut-offs and junk. Same idea for sound: a built-in `__game.sounds()` log.
36. **Fighting-game test hook one-liners**: `__game.setup({hp, meter, p2:'idle'})` to reach a lethal Horror etc.
    without fighting the CPU.
37. **Fighting-game polish checklist items**: one controller button family everywhere until a pad connects; menu keys
    reusing attack keys (Medium = Back) break key-test screens; pause over training HUD; loser poses clipped by a box;
    win quotes repeating; P1/P2/CPU/Dummy labels; screen warps bending the HUD (warp the world, not the HUD).
38. **other-devices.js `:where()` defaults beat a theme set on the outer element**: the phone notice came out
    near-black on purple. Expose `--od-fg`/`--od-bg` or document the selectors.
39. Online later: lag/drop indicators, "waiting for opponent", no-pause rules — another pass on screens.

## H. From the polish fixes

40. **Key-test screens need their own input mode**: the fix was a "Key test" row; once chosen, every key/button only
    lights up and only Esc / the pad's View (button 8) stops it. Worth a pattern in gamepad.md.
41. **HUD over the warp pass**: post.apply({bake}) draws the warped picture back into the 2D canvas, then the screen's
    renderOver() draws the HUD. A template-level "world / overlay" split would avoid this retrofit.
42. **Trimmed sprite boxes vs anchors**: fitting a god by width but centring on its feet anchor cut Dagon's tail; fit and
    centre by the clip's whole box (preview idleBox / sprites clipBox). Large display art should use the full atlas,
    not the half-size preview strip.
43. **Cut-off portrait busts as "melted" losers**: busts end in straight edges; fade them with a side/bottom alpha mask.
44. One footer height constant (kit FOOT) from the start would have saved a pass.

## H. From the walkthrough and trailer

40w. **Fighting-game walkthroughs/trailers need set-up shots and a "brain"**: drive real key presses from the game's
     own CPU logic (a `__game.brain(side, level)` hook), plan how Madness/Snap Out/Horror will actually happen, catch
     super-freeze frames, and expect retries (a loss is part of the run). video.md assumes routes; a fighting game
     needs "set the sim state, then play the moment with real input" (HP, meter, positions), allowed and labelled.
41w. Scripted 2-player fights record repeatably; CPU fights don't. Wait ≈1.3 s after round start for "Fight!" to clear.
42w. walkthrough.py has no inline emphasis (`**bold**` shows literally).
43w. The game's own master output clipped at 0 dBFS when Horror beds, intros and voice stacked: the web audio template
     could include a limiter on the master bus by default.

## I. From publishing

44. With a custom domain the site is http-only until GitHub's certificate arrives, so the live offline/service-worker
    check can't run yet (it needs https). Wait for `https: on`, or test with ignored certificate errors.
45. plans.md doesn't say what the plans card's picture/Play link should be while HTTPS is pending.
46. Live asset loads had no retry: one 503 from GitHub's CDN cost an effect for the session (and would have cost a
    whole god's sprites). web-target.md could ask for retry-once in loaders — added here as `src/net.js`.
47. The game folder sat on a mount owned by another user: git refused it ("dubious ownership"). Per-command
    `GIT_CONFIG_COUNT/KEY/VALUE` env (safe.directory) avoided touching global config; no git identity was set either.
    publish.md could mention both.
48. Online later: the service worker caches every asset; network APIs and WebSocket endpoints must be excluded, and
    "offline" needs a meaning for online modes.


## J. Building online play (gamegen 2026.12.20, first use on a finished fighter)

49. **online.md promises screens the templates can't support:** "<them> is picking…", moving on when the friend joins,
    and "Your friend left" after a match. worker.js tells the other player nothing on join, on ready, or on a drop
    outside `playing`. Wanted: a `peer` message (here / ready / left). Worked around here by making picking the first
    phase of the match, inside the rules.
50. **No deliberate leave:** `np.leave()` looks like a drop, so the friend waits 30 s for someone who quit.
51. **online-bots.mjs ignores `rules.testPicks`** and always picks 'a'/'b', which a real `checkPick` refuses.
52. **The fingerprint covers 120 frames,** which can be all intro: a changed damage number isn't noticed. Suggest
    hashing the rules' files, or a longer run.
53. **"The reload picks up the update" isn't true** with the pwa.js template: it needs `gamePwa.check()` + `restart()`.
54. **A hidden maker:** sending the link hides the tab; the match can start and be forfeited unseen.
55. **Seats live in sessionStorage:** a closed tab, or a phone tapping the link first, locks the friend out ("full").
56. **takeEvents() gives no frame,** and nothing reports an event a replay cancelled: big effects need holding until
    confirmed. online-rollback.md could say which kinds.
57. **CPU memory in the state** (an observation ring) made rejoin 5× slower and 4× bigger: a checklist item.
58. **online-bots.mjs `play` fails falsely on a fast connection:** presses go out 2 frames early, so the server can end
    the match on a frame the bot hasn't reached ("its copy of frame N is gone"); 2 of 4 runs. netplay.js has the same
    gap: at `end`, `np.state` may be up to 2 frames short. It should catch up before emitting `end`.
59. **wrangler dev on a slow mount** (a Windows drive in WSL) pushed pings to 60–870 ms: `--persist-to` a /tmp folder
    fixes it.

### To decide once online play has landed: what to file in zeveck/gamegen

(Agreed 2026-12-22: file nothing until the feature is live; keep notes here. Checked that day: nothing already filed.)
- Candidate A: no here / ready / left messages, and no deliberate leave (notes 49, 50).
- Candidate B: `end` can arrive before the client's last frames; the `play` bot fails falsely (note 58).
- Candidate C, smaller ones together: bots ignore testPicks (51), 120-frame fingerprint (52), Reload doesn't update (53),
  hidden maker (54), seats in sessionStorage (55), which events to hold (56), CPU memory in the state (57),
  wrangler on a slow mount (59).
60. **Testing a truly hidden tab:** Playwright keeps every tab visible and focused (focus emulation), so a background tab
    never hides, headless or headed, and turning the emulation off from a second CDP session doesn't help. Good for
    playing both sides at once; for the hidden case, start Chromium yourself (Xvfb, `--remote-debugging-port`), drive it
    with plain CDP, give each player their own window, and hide one behind an empty tab. online.md, "Play-testing it",
    should say both.
61. **`np.quality` flickers:** one held frame says "slow" and the next good one "good". The game smooths it itself
    (8 held frames in the last 90, or a ping over 250 ms).
62. **Nothing is emitted when the connection drops after a match:** the results screen has to look at `np.ws` itself
    before a rematch, and `rejoin()` then repeats `end`, which the game must ignore.
63. **A published copy with no server filled in** would try `new WebSocket('ONLINE_SERVER/new')`, a relative address on
    the game's own site in current browsers. serverAddress() could return null for an unfilled placeholder.
64. **A duplicated tab** copies sessionStorage, and with it the seat: the two tabs would take turns throwing each other
    out. A Web Lock per seat stops it; netplay.js could do that for every game.

### From the online bug hunt (for the filing list above)

65. **worker.js should check a message's size before unpacking its presses** (safety; goes to the top of the list). This
    game guards it with a small wrapper, `server/index.js`, until gamegen does.
66. **netplay.js never resets its ping timer on reconnecting:** "slow" can stick for the rest of the match, and the wrong
    ping goes to the other side too.
67. A side that only sends `here` is never counted as gone, and the match stands still.
68. A `null` message throws in worker.js; `leave()` while connecting later emits an `unreachable` error.
69. Netplay's default `storage` parameter throws where the browser blocks storage, which can stop a game from booting.
70. **Online + fighting game: leaving must take a hold.** Two review rounds kept finding new places where attack presses
    (Light = Confirm, Medium = Back) left the room: results, dropped-connection box, picking opened by the friend, the
    leave panel, the gap before a rematch. Guarding screens one by one missed some each time; one hold-to-leave rule for
    all of them is the fix. Worth stating in online.md, with "play a whole session attacking non-stop" as a test.
71. **`--change` should `git fetch` first.** This change was built on a copy 8 commits behind GitHub (another session's
    `--fix`), found only when publishing. change.md could check for new commits before starting.

**Filed 2026-12-26 in zeveck/gamegen:** #90 (note 65, and the `null` part of 68), #91 (notes 49, 50, 62), #92 (the rest
of 51-71 as a checklist). Notes 1-48, the fighting-game guide among them, haven't been filed.

**Filed 2026-12-26 after two independent reviews of notes A, C and 1-48:** #93 (a short fighting-game guide, one file,
in place of section A's five sub-guides), #94 (sounds), #95 (freeze, step, canvas text), #96 (lighter pictures), #97
(parallel helpers), #98 (small gaps), and a comment on #92 (8-bit inputs). The rest are already done in gamegen, only
about this game, or not worth their reading cost. Note 25's figure is corrected in #93: at 200 matches a result is good
to about 7 points either way, not 3.5.

**2026-12-26, after a fresh agent's review:** #90-#98 rewritten (errors fixed, less prescribed), #92 split: #99 (places in
a room), #100 (more than eight bits of input). Agreed order: 90, 92, 91, 99, 100, 97, 93, 95, 94, 98, 96.

**2026-12-26, moving this game to 2026.12.26.4** (#90-#100 released):

72. **Browser tests of two players need two browsers.** Two contexts in one headless Chromium share a software graphics
    process: both pages froze for seconds at a time, and the room lost the match ("interrupted") because nobody had
    spoken for ten seconds. One browser per player ran at full speed. online.md could say so.
73. **Both players silent for over ten seconds loses the match:** the room is put to sleep with the match only in memory.
    Not rare, as first written here: one player goes away, the other tabs out to message them. Filed as #103, fixed in
    gamegen 2026.12.27.4 (the match is saved once both are away; two minutes for one to come back, then 30 seconds for
    the other).
74. **`np.peer.here` is false for a hidden tab as well as a closed one,** so "left" must come from `peer.left`. Easy to get
    wrong on the results: "Your friend left" for someone reading a message in another tab.
