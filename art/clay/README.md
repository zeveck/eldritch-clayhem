# Clay models

The original sources of Eldritch Clayhem's clay models, made with claygen (2026.12.15). The game's sprites are
rendered from these; nothing here is loaded by the game.

- `<god>.model.js`: the nine gods, with their poses and clips.
- `lib/`: the body plans they share.
- `props/`: the props, and `proplib.js`, which they share.

Rebuild a model (sculpts it, and writes a GLB and a preview sheet):

    node <claygen>/claygen.cjs make art/clay/king.model.js --height 2.1 --dir .gamegen/candidates/models

The height isn't in the model file, so always pass it (without it the model comes out about 1 m tall):

- Gods: cthulhu 2.6, dagon 2, elderthing 1.9, king 2.1, migo 1.5, nyarlathotep 2, shoggoth 1.7, shub 2.2, yogsothoth 2.2.
- Props: calipers 1.299, crossbar 1.299, curtain 4.675, cylinder 0.779, dark-young 1.948, deep-one-head 0.649, eye 0.325, fish 0.39, goat-kid 0.584, ice 2.597, leaf 0.26, lump 0.779, mask 0.779, mini-shoggoth 0.844, monolith 2.597, orb 0.39, pallid-mask 0.519, palm 3.896, pedestal 0.974, planet 1.623, pot 1.039, puddle 0.39, roots 1.623, shelf 3.247, trapezohedron 0.519, wave 2.273.
  Add `--name <prop>` too, for the names the game uses (`dark-young`, not `prop-dark-young`).

Each god's clips, and the sizes its sprites were rendered at, are in `design/clips/<god>.md`.
The built GLBs and full-size sprite renders aren't in the repo; both can be made again from here.
