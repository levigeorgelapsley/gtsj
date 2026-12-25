# Grand Theft St Johnston

An open-world browser game (three.js, no build step) set in the Foyle valley: St Johnston, Carrigans, Killea, Porthall and Lifford, Co. Donegal, on their real roads.
They've cut Dezzie Rodgers' pension again, so he's taking it out of the parish one borrowed vehicle at a time.

To play it, open `index.html` through any web server.

| | Keyboard and mouse | Controller (Xbox names) |
|---|---|---|
| Walk, drive | WASD or arrows | left stick; RT goes, LT brakes |
| Run, boost | Shift | A |
| Look about | mouse (click first) | right stick |
| Get in, get out, steal it | F | Y |
| Aim, fire | right mouse, left mouse | LT, RT (LB from a car) |
| Pick a weapon | wheel, 1-0 | hold LB (X in a car) and point |
| A dig | Q | B |
| Jump, handbrake | Space | X, RB |
| Use things, horn | E, H | A (D-pad right in a car), left stick in |
| Map, pause, mute | M, P, N | Back, Start, (none) |

The full list of controls (weapons, crouching, work, touch) is on the pause screen: SHOW CONTROLS.

Seven jobs, over thirty places to go, eight buildings ye can walk into, fifteen or so kinds of odd job, races and larks, property to buy,
daft weapons, crews with a grudge, day, night and weather, boats and light aircraft, twenty lost bingo dabbers, five stars' worth of guards. Lose the guards by keeping out of sight, or with a
respray at Wee Hughie's. Progress is kept in the browser (`gtsj.save`).

## How it's put together

It's built on the engine of Dezzie's Donegal Dash (`index.html`: map, vehicle physics, people, drawing, sound). Wherever the two
games differ, that file asks `ROAM` first. The rest is in `game/`:

- `roam.js`: Dezzie on foot, vehicles, traffic, guards, damage, the world's comings and goings
- `story.js`: the jobs, as plain lists of steps, plus the chipper and the garage
- `roamhud.js`: radar, big map and everything else on the screen
- `controls.js`: SHOW CONTROLS on the pause screen (says what `padGTA` in `roam.js` does)
- `graph.js`: the road network and route finding
- `atmos.js` (light, clouds, haze and grading by the hour), `river.js` (the Foyle), `fx.js` (smoke, fire, sparks, bangs, wakes: `R.fx.blast`, `fire`, `light`, `smoke`, `scorch`, `foam`, `splash`).
- `glow.js`: the rooms behind lit windows, the extra street lamps, the rings that show the way.
- `places.js` (the map beyond the villages), `clock.js` + `weather.js`, `moves.js` (on foot), `combat.js`, `craft.js` (damage, tyres, boats, aircraft),
  `interiors.js` + `rooms.js`, `economy.js` + `eco*.js`, `garda.js` + `gardakit.js`, `world.js` + `world*.js` (people, traffic, crews, events),
  `activities.js` + `act-*.js` (odd jobs, races, larks). How they plug into `roam.js` is in `docs/ROAM-API.md`.

`stream.js` builds what's near you out of the big map a few milliseconds at a time (roads, houses, hedges, trees, lamps), throws it away behind you, and
draws the rest of the valley coarsely as far as the hills. `?map=donegal` still gives the old, small map.

The whole map (Killea to Lifford) is `maps/foyle.js`, baked in a browser by `tools/bake-map.html` from OpenStreetMap and Copernicus data; the comments in it
say what each list holds. `tools/map-view.html` draws it from above, and with `?check=1&post=1` checks it.

`tools/roam-test.js` has test scripts that play the game faster than real time (needs `?debug=1`).

## Credits

Roads, river and village layout: map data © OpenStreetMap contributors (ODbL). Hills: Copernicus WorldDEM-30, credited in full on the
title screen. Sounds: `sound/credits.html`. The characters and everything they get up to are made up.

## Working on it

Start with `CLAUDE.md` (the rules, testing and traps; it's for people too) and `STATUS.md` (what's going on now).
