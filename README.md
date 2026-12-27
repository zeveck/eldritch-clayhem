# Eldritch Clayhem

*The stars are right. The gods are clay.*

Pick one of nine Lovecraftian elder gods, sculpted in clay and animated frame by frame, and fight for the Gate. Land a
**Madness** and your opponent's controls turn 90° or 180°: up is now forward, back is now jump. Fill your Dread and
finish them with a **Horror**, a full-screen clay nightmare that turns them into a stone statuette, a potted sapling or
a museum specimen. All madness, no gore.

**▶ Play Eldritch Clayhem** at https://eldritchclayhem.synapticnoise.com in your browser. No install. Made for a
computer, with a keyboard (or a controller).

![The title screen: Cthulhu and four other clay gods among R'lyeh's monoliths under a starry sky](media/screenshots/title.png)

[![Watch the trailer](media/trailer.jpg)](media/trailer.mp4)

## The gods

![All nine gods side by side as clay figures](media/screenshots/cast.png)

Cthulhu the grappler, Father Dagon the rushdown, Shub-Niggurath and her Thousand Young, the Shoggoth, the Mi-Go, the
Elder Thing, and three to unlock through the story: Nyarlathotep, the King in Yellow and Yog-Sothoth. Each has four
normal attacks, three specials, a throw, its own Madness and its own Horror finisher.

| | |
|---|---|
| ![Character select with clay portraits and Cthulhu's story panel](media/screenshots/select-story.png) | ![Cthulhu and the Shoggoth fighting on R'lyeh](media/screenshots/fight-story.png) |
| Character select: a story for every god | Fighting on R'lyeh, one of nine stages |
| ![A maddened fighter with a swirling compass over its head](media/screenshots/fight-madness-marker.png) | ![The Horror banner: The Stars Are Right](media/screenshots/fight-horror-banner.png) |
| Madness: the compass shows where your directions went | A Horror begins |
| ![The pause Move List for both players](media/screenshots/pause-movelist-p2.png) | ![Training mode with input display and frame data](media/screenshots/training-options.png) |
| Pause shows both players' moves | Training, with a dummy you can record |

Every Horror works on every god:

![A grid of 81 Horror finishing shots: each god's finisher on each of the nine victims](media/screenshots/horrors.jpg)

## Modes

- **Story: The Stars Are Right.** A narrated prologue, seven fights with a rival and a boss, and an ending for each god.
  The CPU gets tougher fight by fight and eases off if you keep losing. Clearing stories unlocks the hidden gods. Runs
  are saved, so you can resume.
- **Arcade Ladder**, **Versus** (online with a friend, two players on one keyboard or two controllers, or against the CPU
  at 8 levels), and
  **Training** (dummy that stands, crouches, jumps, blocks, fights or replays what you record; refills, hitboxes, frame data).
- **Gallery** of endings and story cards, **Controls** to rebind every key and button, and **Settings** with a
  reduced-motion option for the screen warps.

## How to play

| | Keyboard (solo) | Controller |
|---|---|---|
| Move, crouch, jump | WASD or arrows | Stick or d-pad |
| Light / Medium / Heavy / Eldritch | U / I / J / K | X / Y / A / B (□ △ ✕ ○) |
| Throw | O (or Light + Medium) | RB / R1 |
| Madness (50 Dread) | L (or Heavy + Eldritch) | RT / R2 |
| Snap Out (when maddened) | Space | LB / L1 |
| Horror (100 Dread) | ↓↘→ + Madness | same |
| Dash | double-tap forward/back | same, or LT / L2 |
| Pause (with the Move List) | Esc or P | Menu / Options |

- **Specials:** ↓↘→, ↓↙← or →↓↘ plus a button; every god's list is in the pause Move List.
- **Block** by holding back (down-back for lows).
- **Maddened?** Snap Out costs a fair chunk of health but puts your controls right at once. It can never knock you out.
- **Two players on one keyboard:** P1 uses WASD with R T F G, P2 the arrows with ; ' . / (or the numpad). Every key
  can be changed in Controls. **Mute:** M.
- **Found a bug?** Pause and pick "Report a bug", or press Ctrl+Shift+F, or hold Create (View on Xbox, − on Nintendo) on a
  controller for a second (in Training, holding it records the dummy instead).

Story clears, unlocks, endings seen, settings and your controls are saved in the browser.

## Online play

Fight a friend, each on your own computer:

1. Choose **Versus**, **Play online**, **Make a room**, and send your friend the link (or read them the five-letter code).
2. They open the link, or choose **Join a room** and type the code. You see each other pick, and the fight starts when
   you're both ready.

All nine gods are open online, whatever you've unlocked. You both keep your usual controls, and there's no pausing.
To leave, hold the button (or Escape) until its ring fills, or click Leave; quitting gives your friend the win. If your connection drops, or you switch to another tab during the fight, you have 30
seconds to come back. Both of you need the current version: the game says so and updates itself if yours is older.

Your own presses count almost at once, and the game corrects itself when your friend's arrive (rollback). A small server
passes them along, plays the match too and decides who won.

**If you publish your own copy,** online play needs your own server: a Cloudflare Worker, in [`server/`](server/), free
for roughly 200 to 300 three-minute fights a day. Past that it says online play isn't available until the next day (it
never charges). Cloudflare's paid plan ($5 a month) covers about 120 hours of fights a month; set a spending limit there
if your game gets popular.

## How it was made

Eldritch Clayhem was made by [Claude Code](https://claude.com/claude-code) with
[gamegen](https://github.com/zeveck/gamegen), from this request:

> We want to make a 2d stop-motion/clay fighting game in which you play as 8-12 different HP Lovecraft elder gods / monsters -- some may unlock by beating story mode, perhaps as different characters. It should be a fighting game with a series of moves per elder god using typical controls. I like the Tekken for real moves, throws, and such, and Guilty Gear series for wacky interesting movies and big payoffs. Each character should have some unique/interesting attacks with special fx, and each should have a Madness and a Horror attack. If Madness lands the opponents controls are all flipped 90 or 180 degrees -- they can still do everything, but the moves are all backwards, and there's a common easy-to-do move to choose to take a fair bit of damage and restore your controls (this can't knock you out -- but could drop you extremely low). The Horror move is like a finishing move that either hurts a lot or has a whole finishing sequence if it's enough to take the opponent out. But, it's all madness, special fx, warping screens, and such -- not actual violence. It should be playable against the computer and against another local player. There should be a story mode that leverages Lovecraft lore. Characters should look cool and have plenty of good animations for their moves and such. The opponents should have brief intro animations and victory/loss screens and such. Keep in mind we'll want to support 2 player via a server, probably Cloudflare, but we'll add that after we nail down the local game, just worth keeping in mind as you design/impl. --share-design --budget 50 --art-sheet --walkthrough --trailer --gamepad --controls --feedback --target desktop --publish --no-confirm

Then, partway through the build, this note added the pause Move List, Training mode and the CPU's difficulty ramp:

> When you pause you should be able to see the moves of the current players. There should probably be a training mode where you can practice your moves against a dummy opponent. When you play the computer in story mode of 1 v CPU the computer should fight well but with a reasonable/typically difficulty ramp as you progress through a story / 1vCPU run.

And after it was published, to add online play:

> Okay, gamegen should now have --online instructions. Let's use them to add online pvp fights as you sugested.

gamegen designed the game, had review agents polish the design, sculpted and animated the clay gods, made the
pictures, music and sound with these plugins, built it, and play-tested it:

- [claygen](https://github.com/zeveck/claygen): the nine clay gods (24 animations each, rendered as sprites), 26 clay
  props, the portraits and the title diorama.
- [nanogen](https://github.com/zeveck/nanogen): the nine stages, the Horror backdrops, the prologue pages and the endings.
- [imagegen2](https://github.com/zeveck/imagegen2): the concept pictures that guided the sculpting, the glows and the logo.
- [audiogen](https://github.com/zeveck/audiogen): 14 music tracks, 92 sound effects, the announcer and the narrator.

The design, review log, story bible, each god's animation contract and gamegen's own lessons from this first fighting
game are in [`design/`](design/). The plans and the art:
[design page](https://synapticnoise.com/plans/eldritch-clayhem/design/) ·
[art sheet](https://synapticnoise.com/plans/eldritch-clayhem/art/).

## Testing it

The fight runs on a deterministic simulation, so it can be tested without a browser:

    node tests/run.mjs          # determinism, inputs, rules, frame data from the animation contracts
    node tests/ai-harness.mjs --gods cthulhu,shoggoth,yogsothoth,elderthing,dagon,migo,king,shub,nyarlathotep
                                # CPU vs CPU: difficulty ramp, balance, beatable bosses, no infinite combos

Online play is tested with two players and the real server on one machine:

    cd server && npx wrangler@4.176.0 dev --port 8787 --ip 127.0.0.1
    node tests/online-lobby.mjs # in another terminal: joining, picking, leaving, dropping, coming back

After changing anything in `game/rules.js` or `game/rules/`, run `node tools/rules-id.mjs` and then `node tools/bundle.mjs`.

## Playing locally

Eldritch Clayhem is a plain web page. Serve the `game` folder with any static web server, for example:

    cd game
    python3 -m http.server 8000

then open http://localhost:8000. (Browsers won't run it opened straight from the file.) After changing anything in
`game/src`, run `node tools/bundle.mjs` to rebuild the published bundle; after changing `game/rules.js` or `game/rules/`,
run `node tools/rules-id.mjs` first.

## Credits

An idea by Rich Conlan. Fonts: Grenze Gotisch and Fredoka, under the SIL Open Font License (`game/fonts/`). Made with
gamegen.
