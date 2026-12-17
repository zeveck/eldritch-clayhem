# Brief: Eldritch Clayhem (working name)

**In one sentence:** a 2D claymation-style fighting game where Lovecraft's elder gods and monsters, sculpted as lumpy clay puppets, brawl across a tabletop cosmos with real fighting-game moves and big, wacky, reality-warping payoffs.

**The feeling:** "cosmic horror, but it's a stop-motion toy fight." Crunchy, readable hits like a serious fighter; wild, screen-warping specials that make both players laugh and gasp; dread played as spectacle, never gore.

## What they asked for

- [ ] 2D, stop-motion / clay look
- [ ] A fighting game: you play as **8–12** different H.P. Lovecraft elder gods / monsters
- [ ] Some characters unlock by beating story mode, *"perhaps as different characters"* (loose: e.g. unlock per character's story, or alternate forms)
- [ ] A series of moves per elder god using **typical fighting-game controls**
- [ ] **Tekken**-style real moves, **throws**, "and such"
- [ ] **Guilty Gear**-style wacky, interesting moves and big payoffs
- [ ] Each character has unique / interesting attacks **with special FX**
- [ ] Each character has a **Madness** attack: if it lands, the opponent's controls are **flipped 90 or 180 degrees**: they can still do everything, but the moves are all backwards
- [ ] A **common, easy-to-do move** to choose to take a fair bit of damage and **restore your controls**; it **can't knock you out**, but can drop you extremely low
- [ ] Each character has a **Horror** attack: a finishing move that **hurts a lot**, or plays a **whole finishing sequence if it's enough to take the opponent out**
- [ ] All madness, special FX, **warping screens**: **not actual violence**
- [ ] Playable **vs the computer**
- [ ] Playable vs **another local player**
- [ ] A **story mode** that leverages **Lovecraft lore**
- [ ] Characters **look cool** with **plenty of good animations** for their moves
- [ ] Opponents have **brief intro animations**
- [ ] **Victory / loss screens** "and such"
- [ ] Keep **online 2-player via a server (probably Cloudflare)** in mind in the design/implementation; to be added later, not now

## Who, where, how long

- Fighting-game fans and friends on a couch; desktop browser (keyboard, and PS5/Xbox controllers; two controllers for local versus).
- A match is 2–4 minutes; an arcade/story run per character ~10–15 minutes; versus sessions as long as friends keep playing. Story mode across the cast is an hour+.

## Style references

- **Tekken:** borrow the grounded, weighty normals, limb-based buttons (each button is a limb), simple but real throws with a throw break, strings/combos that feel learnable, crouching/blocking with back. Avoid its names, characters, UI, and its 3D sidestep (we're 2D).
- **Guilty Gear:** borrow the expressive, over-the-top specials, characters whose move sets are each a different idea, a meter that pays off in huge screen-filling supers, and a one-shot finishing move with its own cinematic. Avoid its names ("Tension", "Roman Cancel", "Instant Kill", "Overdrive"), characters, art style (anime) and music.
- **Claymation:** lumpy matte plasticine, stepped motion on twos, warm tabletop light, here turned cosmic: dark star-field sets made of clay, sickly greens and deep purples against the warm clay.

## Settings and decisions made on their behalf

- Platform desktop (their `--target desktop`), target web (so it can be published), 2D, stop-motion clay sprites via claygen, gamepad, changeable controls, "Report a bug" on, budget $50, publish to synapticnoise.com.
- Cast: aim for **8**, the low end of 8–12, because each clay fighter needs many animations; more can come later with `--change`.
- Lovecraft's creations are public domain; characters are our own sculpts of them, worked from the stories, not from later games or adaptations.
- Online play is not built now; the game is built so it can be added (deterministic fixed-step fight simulation driven only by per-frame inputs).
