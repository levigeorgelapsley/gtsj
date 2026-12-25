# How the open world is put together

`game/roam.js` is the core (`R`): Dezzie on foot, vehicles, traffic, basic guards, damage, the frame loop. Each file below adds one system and
hooks into the core. A module is `export function makeX(R) { ...; return hooks }`. What it returns is also `R.<name>` for the others.

Units: 7.5 to a metre (`R.S`); x east, y south, angles in radians from east, clockwise seen from above. In three.js that's (x, height, y), rotation.y = -angle.
People and cars are DRAWN about twice life size: Dezzie is ~29 units tall, radius ~7; a car ~68 x 34, ~25 tall. Doors, rooms and props must suit that.
Walking 58 units/s, running 122, cars 400-720. `R.KMH`-style: speed * 0.19 = km/h.

## Modules and who owns what
| R.name | file | what it is |
|---|---|---|
| places | places.js | extra buildings and scenery outdoors (made before the world is baked, from index.html) |
| clock2 | clock.js | time of day and weather changing while he plays; keeps `R.clock` right |
| moves | moves.js | climbing, swimming, crouching, getting-in and other animations; outfits (owns people/people.js, and `walk`/`footInput`/`enter`/`leave` in roam.js) |
| combat | combat.js | weapons, aiming, projectiles, pickups, people fighting back (owns `dig` in roam.js) |
| craft | craft.js | car damage you can see, boats, aircraft, tyres (owns real/cars.js, real/garage-cars.js, `wear`/`bang`/`spawn`/`fit` in roam.js, updateCar and the car sync in index.html) |
| interiors | interiors.js | insides of buildings, doors, counters, holding up a shop |
| economy | economy.js (and eco*.js) | what the counters sell, outfits and weapons for money, the garage that keeps cars, businesses that pay (owns the chipper and garage parts of story.js) |
| garda | garda.js | what the guards do at each star (owns the guards section of roam.js) |
| world | world.js | what people do all day, fights, ambulances, crowds, traffic density (owns `tidy`/`newTraffic`/`trafficDrive` in roam.js, updatePeds in index.html) |
| activities | activities.js | taxi, ambulance and delivery work, stunt jumps, street races, rampages, collectables |

Everybody else's files: leave alone, or make the smallest possible edit and say so. Never reformat or reorder code (branches get merged).

## Hooks a module may return (all optional)
- `reset()` a fresh start (also when going back to the title). Things made in three.js stay; put state back.
- `update(dt)` each step while playing (not when paused). `draw(dt)` once a frame, for things that only show.
- `hud(x, W, H, { small, touch, text, F, UI, star, box, fill, r })` on the 2D canvas, over the game. `text(x, str, X, Y, colour, font, align, outline)`; `F(px)` Impact, `UI(px, 'bold ')` system; `r` is the radar's radius (bottom left on a computer, top left on touch). `fill('{press}: go in')` puts the right button name in: `{inout} {press} {dig} {map}`.
  Taken already: radar bottom left, armour bar just above it, notes top left, money + stars top right (to y = 110), clock/timer top middle, objective + hints + speech bottom middle, speed bottom right (H-24), vehicle and place names bottom right (H-66 to H-142). Combat has right side y 120-190 for the weapon. The clock module has the line under the money when there are no stars, else left of the money.
- `hint()` a line of help for the bottom of the screen, or null (first module with one wins; may use `{press}`).
- `marks()` blips: `{ x, y, col, label (one letter), name (big map), ring: true (glowing ring on the ground, 8 nearest), r, route: true (purple line there), main: true, car: true (square) }`. The core adds `of`, the module's name, which the big map (game/bigmap.js) uses to sort blips into its six kinds. The radar shows at most 8, nearest first, plus `main` and `route` ones.
- `use()` E / A / USE pressed: return true if there was something in front of him to use.
- `key(k)` lower-case `e.key`, also 'code:KeyX'; true if dealt with. `pad(hit, down1)` controller: `hit('brake')`..., `down1(i)` a standard button just pressed.
- `busy()` true while he shouldn't walk or drive (a scene is playing). `people(make)` return peds to add: `make(kind, roam = true)`, made hidden (`gone`), with `roam` you move them. Pool them here: the number of peds can't change during play. All modules together: 245 at most, so at most ~12 each (world 30).
- `attack(ctl)` true if a weapon dealt with the attack (else he throws a dig). `jump()` true if it wasn't a plain hop. `walk(dt, input)` true if it moved him itself this step.
- `drive(car, dt)` return an input {up, down, steer, hand, boost} to drive his car for him. `fly(c, inp, dt)` true if this vehicle isn't on wheels and has been moved.
- `solid(p, r)` push p out of your solid things (use `R.pushOut(p, x, y, halfw, halfh, angle, r)`). `floor(x, y)` height for x > R.INSIDE. `camera(dt, view)` true if you set view.cam (also set R.cam.x, .y, .yaw). `sees()` true if a guard of yours can see him.

## What the core gives you
- `R.human()` his car or foot object; `R.here()` where he is on the map even when he's indoors (use this for distances outdoors); `R.foot` {x,y,vx,vy,angle}, `R.me` his ped, `R.car`, `R.onFoot()`, `R.inside` null or `{ id, door: {x, y} }`, `R.busy()`, `R.down`, `R.stars`, `R.heat`, `R.hp`, `R.armour` 0-100, `R.wind`, `R.t` seconds.
- `R.ctl`: `aim`, `fire` held; `fireHit`, `melee`, `jump`, `use`, `next`, `prev`, `crouch`, `slot` (1-10) true for one update. Mouse left/right/wheel, Q, Space, E, C, digits; controller RT, LT, B, X, A, LB/RB, L3; touch HIT, USE. In a car the mouse works too. F / Y is get in/out. M map, P pause. Free keys: T G Z X V B J K L, comma.
- `R.cam` {yaw, pitch, x, y, z}; set `R.cam.want` {d: 86, side: 9, fov: 62} to pull the walking camera in (put it back).
- `R.hurtPed(p, n, { by, kind, a, v })` true if that floored them; `R.hurtPlayer(n, { by, kind, a, v })`; `R.hurtCar(c, n, {by})`; `R.crime(heat, note)` (0.5 a dig, 1 a star, 3 serious); `R.clearHeat(msg)`; `R.earn(n)` (saves too); `R.bang(car)`; `R.scare({x,y}, radius)`.
- `R.spawn(kind, x, y, angle, { paint, driver, name, ... })` a vehicle (kinds: polo van micra subaru tractor, or ids from game/vehicles.js: corolla hiace landy icecream hearse beetle valiant bakkie kombi cortina honda50 racer tourer vintage quad; the latter need `await R.E.loadVeh(R.E.vehById(id).model)` once). `c.ai = (c, dt) => input` drives it; `c.story = true` or `c.keep = true` stops it being tidied away; `R.scrap(c)`; `R.fit(c)` rebuilds its model; `R.enter(c)`, `R.leave()`, `R.toRoad(c)`, `R.putOnRoad(c, node)`, `R.trafficDrive`, `R.follow(c)` (steers along `c.way`, a list of nodes), `R.ahead(c, reach)`.
- `R.graph` (nearest, path, any, onward), `R.ND` nodes; `R.kerb(xm, ym, gap)` clear ground by the road nearest to a point IN METRES (also reserves it); `R.PLACES[id]` {x, y, a (along the road), rx, ry, name}: home post chapel station health chipper pub garage school church packie monreagh foyle bridie ciaran bingo hills west south.
- `R.G.cars / peds / sheep / cows`, `R.E.buildings` {x,y,w,h,a,label,shed,church,levels}, `R.inBuilding(x,y,pad)`, `R.inRiver(x,y,margin)`, `R.roadEdge(x,y)` (<0 on the loop road), `R.onSide(x,y,pad)`, `R.groundH(x,y)`, `R.inB(x,y)`, `R.step(p, dx, dy, r)` moves somebody round what's solid, `R.moveTo(x, y, face)` puts him somewhere at once.
- `R.HUD.note(text, colour)`, `R.HUD.card(big, sub, colour, seconds)`, `R.HUD.place(name, tag)`; `R.menu.show({ title, sub, items: [{label, note, price, off, on, run}], close })`, `R.menu.open`. Notes queue (at most 5 show, fewer on a phone). `R.HUD.big` is the big map: `way` (the spot he marked, get/set `{x, y, name}` or null), `kindOf(mark)`. While `R.map` is up the world stands still and every key, click and pad button goes to the map; J (pad X, touch USE) opens the book. `R.grab()` takes the mouse again after a menu shuts.
- `R.slot('name', defaults)` your bit of the save, then `R.keep()`. `R.save.money`.
- Sound: `R.sfx(clip, { x, y, g, rate })` (clips: crash bump scrape scream splash thud ok tick go cheer horn_polo horn_van horn_big horn_old ...; see sound/clips.js), `R.synth({ type, f0, f1, t, g, at, noise, filter }, x, y)` for made-up ones.
- `R.puff(x, y, n, colour, speed, size, life, gravity, 'puff'|'flame'|'star', height)`, `R.addText(x, y, text, colour, size, seconds)` floating words. `p.say = { text, t }` a speech bubble. `R.scene`, `R.THREE`, `R.groundH`.
- `R.clock` {h: 0-24, dark: 0-1, wet: 0-1, day}: always there; clock.js makes it move.
- Events, `R.on(name, fn)`: start, crime(h, note), stars(n), enterCar(c, stolenFromSomebody), leaveCar(c), hurt(n, o), pedHurt(p, n, o), pedDown(p, o), carHurt(c, n), bang(c), money(n), lifted, flattened, backUp. Add your own with `R.emit`.
- Peds: {kind, x, y, z, state: 'walk'|'fly'|'down', wait (>0 stands still), face (radians, overrides), say, jump, swing (0.34 = throws a punch), up (hands up), gone, roam (you move it), hp, vil, tx, ty, flee, fleeC}. Moving one is just changing x, y (set wait = 0): the walk/run animation follows from how fast it goes.

## What the modules promise each other (test with `if (R.combat?.give)`, since yours may be merged first)
- combat: `WEAPONS` [{ id, name, note, price, ammo (per purchase), ammoPrice, slot }], `give(id, ammo)`, `has(id)`, `current()` id, `holster()`, `strip()` (guards take them), `fight(ped, target)` makes any roam or ordinary ped attack someone, `shoot(from {x,y,h}, angle, weaponId, owner, pitch)` for guards and anybody else. Event `shot(x, y, owner, id)`. `from.h` is above the ground there. Also: while `p.fighting` is true combat moves that ped, so leave it be (`calm(p)` stops it); `blocking(a)` whether he has his guard up against a blow going in direction a; `hidden` he's in a cloud of flour; `blast(x, y, h, by)`, `cloud('flour' or 'silage', x, y, by)`, `drop(id, x, y, n)` leave a weapon, 'tea', 'jumper' (armour) or 'cash' lying; `pic(id)` a small canvas of a weapon. Set `p.item` to a weapon's id and it's drawn in their hand.
- real/people.js, real/seats.js, game/lean.js: `p.pose = 'lean'` (back to a wall behind them, smoke, phone or arms folded; `W.lean.count`), `p.umb = true` (right hand up round an umbrella), `CREAT.ride(p, model, car)` (Dezzie's own body on a bike, quad, boat, gyrocopter or trolley: whatever model has `rider.seat` or `c.parts.sat`: { hip, hand, foot }, in the vehicle's frame).
- moves: `OUTFITS` [{ id, name, note, price }], `wear(id)`, `wearing()`, `swimming`, `crouched`. Ped pose fields it adds to people.js: `p.pose` ('sit', 'aim', 'hold', 'swim', 'climb', 'lie', 'carry', 'dance', 'drink', 'cower', 'phone'), `p.poseT` progress 0-1 where it matters, `p.item` (what's in his right hand: a weapon id), `R.moves.hand(p)` → world position {x, y (height), z} of the right hand.
- interiors: `ROOMS` [{ id, name, place }], ids: home post chipper pub station shop bingo hughies; `enter(id)`, `leave()`; when he uses a counter it emits `counter(roomId, counterId)`; rooms' staff are ordinary peds `staff[roomId]`. Holding up a till is interiors' own business: it needs a weapon out (`R.combat.current() !== 'fists'`) or a few digs.
  counter ids: home: wardrobe, bed (sleep: saves, heals, skips 8 hours through `R.clock2.skip(h)`), stash; post: counter; chipper: counter; pub: bar, darts; station: desk; shop: counter, clothes; bingo: table; hughies: desk (paint, parts), bench.
- economy: answers `counter` with a menu; `owned(id)` whether he owns a business; `R.economy.garage` the cars he keeps. Also `R.economy.data.made`, `progress()` (reads `R.activities.percent()` 0-1 if there is one), and `panel({ html, cls, tick, back })`. New hooks any module can answer: `horn(car)`, `back()` (Esc), `book()` (USE with the map open); `pad` is also given dx, dy.
- clock2: `skip(hours)`, `set(h)`, `weather(id)`, `isNight()`. Events: `hour(h)`.
- garda: `cars()`, `men()` all the active ones. Peds of kind 'garda' in `R.officers` (`p.unit` 'asu' or 'army' for the heavier squads). `heli` {x, y, h (absolute), state, r, `hurt(n)`} for fireworks to hit (100 in all; or emit `shot` with an id like 'firework' and it homes in), `trouble(x, y, ped)` sends whoever's on the beat to stop a fight, `R.law.dropStar(msg)` takes one star off, `searching` {x, y, r} while they've lost him. Events: `flat(c)`, `nabbed(ped, guard)`.
- world: `ambulanceTo(ped)`, event `brawl(x, y)`; `crowd` peds have `p.gang` 'stj' or 'carr'.
- craft: `dent(c, x, y, force)`, boats `c.boat`, aircraft `c.air`, `c.alt` height above the ground, `R.craft.spawn(kind, x, y, a)`.
- places: adds to `R.PLACES`: pier, airstrip, pitch, mart, quarry, plus any more it builds; exports `RAMPS` [{ x, y, a, w, l, h }] that craft makes drivable (cars take off) and activities uses for stunt jumps.
  - `RAMPS`: `{ x, y, a, l, w, h, kind }`, x, y the middle, `a` the way you drive up, `h` the height at the far end over the slope of the ground (0 at the near one). They aren't in `groundH`: use `topAt`. `topAt` is null for the church and the school (no roof heights noted).
  - In `R.PLACES` besides the usual: `pier.end`, `pier.moor` (free water alongside), `airstrip.strip { x, y, a, l, w }`; all of ours have `.site`.
  - Buildings of ours: `prop` (a wall, a bench...), `low` (can be seen over), `top` and `base` heights, `extra` (an infill house). Go through `nearBlds(buildings, x, y)` from places.js instead of the whole list in anything run every frame. `LOOSE`, `knock(l, vx, vy)`: bins, crates and the like. `?places=0` leaves it all out.

## Tone and rules
Warm, daft Donegal comedy, a St Johnston pensioner on a crime spree. People die in this now, and bleed, as graphic as any big crime game and about as serious: quick, shocking, a bit funny, never a torture show (game/gore.js, below). Everybody in it is an adult: no children at all, hurt or otherwise. The daft weapons (hurl, spud gun, slurry gun...) mostly knock people out; the serious ones are plain made-up tools, no brands, and never for sale at the post office. Anybody with a name can be killed and is back in a bandage in 8 game hours, or when a job wants them. Everybody and every business is made up. No real brands. No swearing beyond "eejit". No sectarian or political jokes, nothing about real gangs or the Troubles.
Works with keyboard and mouse, controller and touch. Must hold ~50 fps: no per-frame allocation in hot loops, share geometries and materials, hide what's over ~2700 units off, merge static things, no new shadow lights.

## The big map (game/stream.js)

About 11 x 18 km, 11,700 buildings and 50,000 road points: **never go through all of them while the game's running.**
- `E.bldsBy(x, y)` and `E.treesBy(x, y)`: the buildings and trees that could touch a point. `R.graph.about(x, y)`: the road points within 4200. `R.graph.any()`: a random one near him. `graph.all`, `E.buildings`, `E.SIDE`: at start-up only. (`E.trees` has only those round the loop.)
- `E.STR` (null on the old map): `chunks` (squares of 2560), `lowsAt(x, y)` walls and hedges, `marks` ground kept clear, `picture` the valley from above.
- Water: `E.WATER.dist(x, y)` units to the bank, below 0 in the water, under bridges too (`inRiver` is false on a bridge). `groundH` is the top of a bridge, `E.meshH` the land or river bed below it.
- Rooms are at x > `R.INSIDE` (90,000): never write the number.
- New `R.PLACES`: lifford, courthouse, bridge, liffordgarda, tinnies, dogs, strabane, ballindrait, porthall, killea, derry, bready, ballymagorry. The first two of `E.VILLAGES` are still Carrigans and St Johnston.
- A building's `front` (when it has one) says where its street side is: ox, oz corner, tx, tz along, nx, nz out, L, D, base.
- At start-up `gradeRoads` (stream.js) shapes the ground to the roads: no steeper than 0.3, up to each bridge's ends, out of the water. `makeHouses` moves or trims houses that stood on a road or in the river. A bridge over a road is left out (one height anywhere), so those are crossroads.
- `c.flat` is null or four numbers, one a tyre (1 is burst): never a plain number.
- Light (game/atmos.js, `WX.ATM`): lamp light, window light, corners and far shade come from a window 10,240 across that follows him, drawn tile by tile on the graphics chip. What a chunk brings goes in with `WX.lay(own, { hedges, trees, blds, decks, lamps, wins })` and out with `WX.lift(own)`; lamps with `WX.addLamps(own, list)`. In a shader read it with `gxWin(tMap, p)` or `gxWin(tTop, p)` (p: world x, z), never through uGx[0], which is for `tLand` alone.
- Street lamps are one set: the loop's (index.html), then stream.js fills in the rest of the map round them. `WX.lamps` has those loaded now.

## Blood and dying (game/gore.js, `R.gore`)
Files: `game/gore.js` (life, dying, who does what about it), `gore-rag.js` (limp bodies: 13 points, boxes for walls and cars), `gore-blood.js` (stains, drops, bits), `gore-guns.js` (straight shots, flashes, loading, scope, chainsaw, armed guards, Hughie's back room), `gore-fire.js` (people on fire), `gore-gear.js` (the weapons and their models), `people/gore-skin.js` (wounds painted on a body, from its own row of the bone texture), `people/gore-pose.js` (clutching, crawling, begging).
- **Knocked down and dead are two things.** `p.hp` is what it takes to floor somebody, as before. `p.gore.life` (100) is what it takes to kill them. `R.hurtPed(p, n, { by, kind, a, v })` does both: `DEADLY[kind]` in gore.js says how much of n goes to the second. A new weapon wants a line there. Hits on people already down count.
- **A dead ped** has `p.dead`, state 'down' and `downT` 1e9, and stays till he's lifted. Test `state === 'walk'` before giving anybody orders, as always, and that's the dead dealt with. To use the ped again set `state: 'walk'` (the core's `turf`, `W.away`, an activity's `free` and `put` all do): gore.js sees it and cleans him up.
- **Events**: `R.on('pedDead', (p, { by, kind }))`. `pedDown` still comes first, dead or not.
- **For you**: `R.gore.harm(p, n, { by, kind, a })` life only; `die(p, { by, kind })`; `limp(p, { vx, vy, vh, spin })` a body in the air (anything put in state 'fly' near the camera goes limp by itself); `blasted(x, y, h, foe)`; `spray`, `pool`, `sever(p, bone)`, `burst(p, dx, dy)`; `body(x, y, kind)` somebody dead out of nowhere; `driver(car, { by })` kills whoever's driving; `beast(b, 'sheep' or 'cow', n, a)`; `light(p, secs, by)` sets somebody on fire (six at most, the river puts them out); `cover(p)` lays a sheet over a body that's stopped moving; `isDead(p)`; `count` { dead, guards, died }; `less` true on "Blood: Less".
- **On the new people** (real/people.js; `?looks=0` still has the old way): the first 14 bones have the same numbers in both skeletons, so `sever(p, B.x)` and `where` don't care which. `p.rag.m` is 34 rows of 3x4, rest point to world; `p.lost = { [bone]: 1 }` shuts a bone and all below it; the wounds are the last 7 texels of a person's row (`HURT_AT`), painted by `bloody` in gore-skin.js at all three distances. `E.creatures.bodyOf(p)` gives { s, K, pv (joints, metres), data (this frame's rows, null if he isn't drawn) }. The raw ends are `ST.stump(x, h, y, ux, uh, uy, r)`, asked for every frame.
- `p.item` 'shotgun', 'rifle', 'carbine' or 'spud' with `pose: 'aim'` puts the butt to the shoulder (`LONG` in real/people.js). Hats, umbrellas and what's in the hand come off somebody who goes limp (`shed` and `loose` in gore.js, up to 16).
- **How hard the guards are**: at four stars two may shoot at once and two close in, and they aim wide of anybody moving; at five they all do, and hit for three times as much. That's `armed` in gore-guns.js, the damage line in its `ray`, and `guard` and `gunning` in garda.js. `R.gettingMax`: how long they need to lift him. If he's off the road they get out and walk from up to 1100 away.
- **Stains**: `R.gore.ST.ground(CELL.x, x, y, size, angle, { to, in, life, len, big })`, `stain` on any face, `onCar` on a car's panels, `washCar(c)`. Pooled: 520 on the ground (220 on low), 70 on cars, the oldest goes.
- **Caps**: 20 bodies, 4 sheets, 14 puddles anybody can walk blood out of. Nothing here has a light or is made during play.
- **Water**: a body floats at `E.WATER.z` and `stain(..., { kind: -1 })` is a cloud of it on the water.
- **Roofs**: a limp body slides down the slates by `roofAt` from places.js. If a house is built to other sums, change that and the bodies follow.
- **Less** (pause menu, `localStorage 'gtsj.blood'`): the old drops and stain only, nothing comes off, no wounds. People still die.

## How the vehicles look
- Doors: `R.craft.door(c, side, k)` swings the car's own door (cut out along its shut lines by `game/car-doors.js`), `R.craft.opens(c, side)` opens and shuts it by itself. Needs an entry in PARTS (craft.js) or TRAFFIC_PARTS / LORRY_PARTS.
- Trailers: `R.craft.giveTrailer(c, 'box' | 'stock' | 'caravan' | 'boat')` (`game/trailers.js`); `c.trail` is null for a car with none. Lorries: `real/lorries.js`. Wipers: `game/car-moving.js`.
- A vehicle spawned with no SPEC entry (bus, silage, fireengine) must be given `maxSpeed`, or only its wheels are drawn.
- `real/car-paint.js` is the one shader every car, boat and aircraft is painted with; `real/wheels.js` the spoked wheels. In a car's `aM`: gloss 1 is paint and 2 to 5 is paint that's been scraped (so anything else shiny stays under 1.9); the third number is 0.3 for a tyre, 0.45 a wheel, 0 or 1 glass, over 1.9 broken. On a sheet, alpha 1 is solid, 0.7 to 1 a groove, 0.5 window, 0.25 a lamp (orange is an indicator, red a tail lamp, white a headlamp or, at the back, the reversing light).
- `c.looks` is a car's own knobs (one or more of `{ lamp: (head, left, right, reverse), wear: (muck, wet, rust, burnt 1..2) }`), set each frame by `game/carlook.js` from `c.lit`, `c.ind` (-1, 1, 2 both), `c.muck`, `c.rust`, `c.dead` and `c.burn`. `c.skins` keeps its materials.
- Traffic (`type: 'hatch'`): `c.shape` (from `c.look`) is polo, micra, estate, jeep, saloon or pickup (`game/traffic-looks.js`, `real/traffic-cars.js`), and becomes `c.type` when he takes it. `game/car-extras.js` gives them plates, roof racks, dogs and the rest. A Garda polo is drawn as `gardacar`. `real/service-cars.js` is the ambulance and the fire engine.
- `c.driver === 'nobody'` is an empty car.
