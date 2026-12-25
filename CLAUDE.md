# Working on Grand Theft St Johnston

A browser game: plain JavaScript modules and three.js, no build step. More than one person's Claude works on it, so don't assume you know what happened last.

## Before you start
1. `git pull`, then read [STATUS.md](STATUS.md): what's going on, what's next, what's broken.
2. Put your name and what you're doing under "Being worked on" in it, and push that. If somebody's already down for the same thing, pick another.
3. `README.md` says what each file is for. `docs/ROAM-API.md` says how the open-world parts plug together: read it before touching `game/`.

## Rules
- **Pushing `main` puts it live** at https://levigeorgelapsley.github.io/gtsj/ within a minute or so. Work on a branch. Move it to `main` only when `tools/test/check.sh` says all passed and the person you're working for has said to release it.
- Commit and push your branch often, and whenever your person's usage may be about to run out. Work that isn't pushed can't be picked up.
- No agents or workflows without asking the person first: they eat a usage limit quickly.
- When you stop: move your line out of "Being worked on", write what you did, what you didn't check and what's next in STATUS.md, and push.
- Don't touch the older game, `levigeorgelapsley/dezzie`. This one started as a copy of it.
- The desktop version is a separate repo: https://github.com/levigeorgelapsley/godot-gtsj

## What the game is
- St Johnston and the Foyle valley in Donegal, inspired by GTA, comic in voice, adult violence and blood. The talk is Donegal talk.
- No children in it. Nothing sexual. People and businesses are made up, with no real brands. Nothing about the Troubles or sectarian.
- The map comes from OpenStreetMap and Copernicus only: never Google Maps or Street View. Keep every credit.

## Testing
Needs bash (Git Bash on Windows), perl, curl, and Chrome, Edge, Brave or Chromium. Nothing to install.
- `bash tools/test/check.sh`: everything, about three minutes.
- `bash tools/test/t.sh ID "q=high" "JS" pic`: runs JS in the real game, prints `ID: [answer, errors]`, and leaves a picture in `.test/ID.png`. `W` is the game's window, `W.DZ.ROAM` the open world. **Look at the picture** after changing how anything looks.
- Ready-made (in `tools/test/`):
  - `await W.ALL.view(W, 'pub', undefined, 13)` stands him somewhere at an hour. Places are the keys of `W.DZ.ROAM.PLACES`
  - `await W.ALL.fps(W, 'pub', 13)`, `await W.COST(W, ['post', 'pub'], 13)` time each part of a frame
  - `await W.HITCH(W, 'post', 'lifford', 38, 13)` finds stutters on a drive; `await W.DRAWS(W, 'post', 13)` says what is being drawn
  - `await W.GT.job(W, 'pension')` plays a job; `await W.STEAL(W, 0, 40, 13)` gets into car after car
- Quality is `q=low`, `medium`, `high` or `ultra`. Compare timings only when nothing else is running, old and new in turn.
- After a teleport (`R.moveTo`) wait a tenth of a second before getting into anything: it cancels what he's doing.
- An error while playing is kept in the browser under `gtsj-oops` (localStorage), and the game carries on.

## Traps
- 7.5 units to a metre, but people and cars are drawn about twice life size. x east, y south; in three.js that's (x, height, y).
- Rooms are far off the map at x > 90000 (`R.INSIDE`).
- The big map is streamed. Never loop over every building, tree or road while playing: use `E.bldsBy(x, y)`, `E.treesBy(x, y)`, `R.graph.about`.
- `gore: makeGore` stays last in the module list in `game/roam.js`.
- `vendor/three/three.module.min.js` has two small changes of ours (search `skipUnready`). Put them back if three.js is ever updated.
- `real/ultra.js` rewrites the car shader by matching exact text in `real/car-paint.js`.
- `maps/foyle.js` is made by `tools/bake-map.html`: change that, not the file.
