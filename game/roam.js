// Grand Theft St Johnston: everything the open world adds to the racer's engine (index.html). Dezzie on foot and in whatever he can
// get into, other people's traffic, the guards, and what each of them does about the others. The story is in game/story.js, the
// screen furniture in game/roamhud.js, the road network in game/graph.js.
//
// Units are the engine's: 7.5 to a metre along the ground (people and cars are drawn about twice that size). x is east, y is south.
// A driverless car sits in `cars` like any other, asleep till something bumps it.
import { makeGraph } from './graph.js';
import { makeStory } from './story.js';
import { makeRoamHUD } from './roamhud.js';
import { makeRoamMenu } from './rmenu.js';
// each of these adds one thing to the world: see docs/ROAM-API.md for what it can hook into
import { makePlaces, nearBlds } from './places.js';
import { makeClock } from './clock.js';
import { makeMoves } from './moves.js';
import { makeCombat } from './combat.js';
import { makeCraft } from './craft.js';
import { makeInteriors } from './interiors.js';
import { makeEconomy } from './economy.js';
import { makeGarda } from './garda.js';
import { makeWorld } from './world.js';
import { makeActivities } from './activities.js';

const SAVE = 'gtsj.save', HIDE = 2700, GONE = 1e6;
const STARS = [1, 2.4, 4.6, 8, 13];   // how much trouble each star takes
const LINES = {
  jacked: ['Me car! ME CAR!', 'Come back here, Dezzie Rodgers!', 'I\'ve only the tax on it!', 'I know yer sister!', 'There\'s chips in that!', 'I\'m ringin\' Lifford!'],
  dig: ['Ow! Ye oul\' goat!', 'Me good ear!', 'What was that for?!', 'I\'m tellin\' the priest!', 'Holy God, Dezzie!'],
  garda: ['Stop right there, Dezzie!', 'Ah Dezzie, not again.', 'Out o\' the car, hi!', 'Have ye tax on that?', 'Would ye ever stop!'],
  honk: ['Move it!', 'Are ye right there?', 'Get aff the road!', 'Some eejit!'],
};

export function makeRoam(E) {
  const { THREE, scene, T, N, S, groundH, inRiver, inBuilding, roadEdge, onSide, clamp, lerp, rand, pick, wrapA, G, keys, sfx, puff, addText, WHO, VILLAGES } = E;
  const B = E.bounds, INSIDE = 50000, inB = (x, y) => x > INSIDE || x > B[0] && x < B[2] && y > B[1] && y < B[3];
  const graph = makeGraph({ T, N, SIDE: E.SIDE, inBounds: inB }), ND = graph.nodes;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const outdoors = scene.children.slice();   // (all the scenery: not drawn while he's in a building)

  // ---------------------------------------------------------------- places: metres on the map, moved to clear ground at the roadside nearest to them
  const taken = [];
  function kerb(xm, ym, gap = 26, ok) {   // -> { x, y, a (along the road), rx, ry (on the road) }
    let best = null, bd = Infinity;
    for (const i of graph.all) {
      const n = ND[i], d0 = Math.hypot(n.x - xm * S, n.y - ym * S); if (d0 > bd + 400 || !n.to.length) continue;
      const m = ND[n.to[0]], a = Math.atan2(m.y - n.y, m.x - n.x);
      for (const s of [-1, 1]) {
        const x = n.x - Math.sin(a) * s * (n.hw + gap), y = n.y + Math.cos(a) * s * (n.hw + gap), d = Math.hypot(x - xm * S, y - ym * S);
        if (d < bd && inB(x, y) && !inBuilding(x, y, 26) && !inRiver(x, y, 40) && roadEdge(x, y) > gap - 14 && !onSide(x, y, gap - 14) && !taken.some(q => Math.hypot(q.x - x, q.y - y) < 95) && !E.trees.some(t => Math.hypot(t.x - x, t.y - y) < t.r + 26) && (!ok || ok(x, y))) { bd = d; best = { x, y, a: s > 0 ? a + Math.PI : a, rx: n.x, ry: n.y }; }
      }
    }
    if (best) taken.push(best); return best;
  }
  const at = f => { const p = T[Math.floor(N * f) % N]; return [p.x / S, p.y / S]; };
  const PLACES = {};
  for (const [id, name, x, y] of [
    ['home', 'DEZZIE\'S HOUSE', 960, -1190], ['post', 'CARRIGANS POST OFFICE', 1127, -1212], ['chapel', 'THE CHAPEL', 1214, -1197], ['station', 'GARDA STATION', -905, 720], ['health', 'HEALTH CENTRE', -1040, 600],
    ['chipper', 'THE CHIPPER', -850, 560], ['pub', 'THE PUB', -905, 650], ['garage', 'WEE HUGHIE\'S GARAGE', -1100, 850], ['school', 'THE SCHOOL', -1151, 745], ['church', 'THE CHURCH', -1262, 878],
    ['packie', 'BIG PACKIE\'S', ...at(0.79)], ['monreagh', 'THE UPPER SCHOOL', 73, -1442], ['foyle', 'THE FOYLE SHORE', ...at(0.2)], ['bridie', 'BRIDIE\'S', -700, 420], ['ciaran', 'YOUNG CIARÁN\'S', -1330, 1010], ['bingo', 'BINGO HALL', 1340, -1090],
    ['hills', 'THE HILL ROAD', -450, -1660], ['west', 'THE BACK ROAD', -1600, 610], ['south', 'THE LIFFORD ROAD', -1330, 1240],
  ]) { const k = kerb(x, y); if (k) PLACES[id] = Object.assign({ id, name }, k); }

  // ---------------------------------------------------------------- what's kept between visits
  const blank = () => ({ v: 1, money: 20, done: [], tapes: [], best: {}, knocked: 0, lifted: 0, flattened: 0, ext: {} });
  let save = blank(); try { const s = JSON.parse(localStorage.getItem(SAVE)); if (s && s.v === 1) save = Object.assign(blank(), s); } catch (_) {}
  const keep = () => { try { localStorage.setItem(SAVE, JSON.stringify(save)); } catch (_) {} };

  // a module's own corner of the save: slot('garage', { cars: [] }). Change it, then keep()
  const slot = (name, def = {}) => save.ext[name] = Object.assign(JSON.parse(JSON.stringify(def)), save.ext[name]);

  // ---------------------------------------------------------------- the modules, and how they're told things
  let mods = []; const heard = {}, on = (n, f) => { (heard[n] ||= []).push(f); }, emit = (n, ...a) => { for (const f of heard[n] || []) f(...a); };
  const each = (h, ...a) => { for (const m of mods) if (m[h]) m[h](...a); }, first = (h, ...a) => { for (const m of mods) if (m[h]) { const v = m[h](...a); if (v) return v; } return null; }, every = (h, ...a) => mods.flatMap(m => m[h] ? m[h](...a) || [] : []);

  // ---------------------------------------------------------------- state
  const stats = { skittled: 0, potholes: 0, sheep: 0, yocks: 0, swims: 0, cows: 0 };
  const who = Object.assign({}, WHO.polo, { complaints: WHO.polo.complaints.filter(t => !/POLO/.test(t)) });
  let foot, me, car = null, hp = 100, wind = 1, heat = 0, stars = 0, unseen = 0, seenAt = null, down = null, spares = [], officers = [], t = 0, slow = 0, copT = 0, gettingT = 0, swingCd = 0, lookT = 0, mouse = 0, story = null, HUD = null;
  let inside = null, armour = 0, menu = null;   // inside: { id, door: { x, y } } while he's in a building
  // what's being pressed, whichever of keys, mouse, controller or thumbs it came from. aim, fire: held; the rest are true for one update
  const ctl = { aim: false, fire: false, fireHit: false, melee: false, jump: false, use: false, next: false, prev: false, crouch: false, slot: 0 }, held = { fire: false, aim: false }, padHeld = { fire: false, aim: false };
  const clock = { h: E.cond && E.cond.night ? 22 : 19, dark: E.cond && E.cond.night ? 1 : 0, wet: E.cond && E.cond.rain ? 1 : 0, day: 0 };
  const cam = { want: { d: 86, side: 9, fov: 62 }, yaw: 0, pitch: 0.28, d: 90, x: 0, y: 0, z: 0, init: false };
  const human = () => car || foot, onFoot = () => !car, here = () => inside ? inside.door : car || foot;   // here: where he is on the map, even when he's indoors
  const busy = () => !!(menu && menu.open) || !!first('busy');

  // ---------------------------------------------------------------- vehicles
  const SPEC = {
    polo: { name: 'the Polo', maxSpeed: 625, accel: 250, turn: 2.05, mass: 1, len: 68, wid: 34 }, van: { name: 'the post van', maxSpeed: 600, accel: 225, turn: 2, mass: 1.3, len: 70, wid: 34 },
    micra: { name: 'the Micra', maxSpeed: 560, accel: 215, turn: 2.2, mass: 0.9, len: 60, wid: 32 }, subaru: { name: 'the boy racer', maxSpeed: 720, accel: 320, turn: 2.15, mass: 1.1, len: 68, wid: 34 },
    tractor: { name: 'the tractor', maxSpeed: 420, accel: 160, turn: 2.1, mass: 3, len: 64, wid: 32, off: 0.92 },
  };
  const PAINT = ['#b8bcc0', '#8a1f24', '#2b4a7a', '#e8e6de', '#2f5a3a', '#30343a', '#c07a2a', '#5d2a4a'];
  // kind: one of SPEC's, or a vehicle's id from game/vehicles.js
  let building = false, run = 0;   // (setting up: the scene builds every model in one go afterwards)
  function spawn(kind, x, y, a, o = {}) {
    const V = SPEC[kind] ? null : E.vehById(kind); let q = SPEC[kind];
    if (V) { if (!E.CTB[V.model]) return null; q = { name: V.name.toLowerCase().replace(/^the /, 'the '), type: V.model, veh: V, bike: !!V.leans, kind: V.kind, maxSpeed: V.maxSpeed, accel: V.accel, turn: V.turn, mass: V.mass, len: V.len, wid: V.wid, r: V.r, hold: V.grip, offHold: V.offGrip || 1, off: V.off, fill: V.fill, paint: undefined }; }
    const c = E.makeCar(Object.assign({ type: kind, x, y, angle: a, hp: 100, driver: 'nobody', who, stats, pi: 0, skill: 1, lane: 0 }, q, o));
    locate(c, true); G.cars.push(c); if (G.R && !building) fit(c); return c;
  }
  // its model, as it is now: with whoever's in it (built again whenever that changes)
  const char = new THREE.MeshStandardMaterial({ color: '#1d1916', roughness: 0.95 });
  function fit(c, keep) {   // keep: only a change of driver, so its dents stay. Otherwise one that's been mended (hp 100) comes out like new
    if (!keep && c.hp >= 100 && !c.dead) R.craft?.mend?.(c); const old = G.R.cars.get(c); if (old) { scene.remove(old.G); const k = G.R.objs.indexOf(old.G); if (k >= 0) G.R.objs.splice(k, 1); }
    const v = E.buildCar(c); G.R.cars.set(c, v); G.R.objs.push(v.G);
    if (v.rider && c.driver === 'nobody') { v.rider.mesh.visible = false; }
    if (c.garda && !c.ownLamps) dressGarda(v, c);
    R.craft?.fitted?.(c, v); if (c.dead) v.G.traverse(o => { if (o.isMesh && o !== v.sh) o.material = char; });
    E.onePass(v.G);
  }
  const lampOn = [new THREE.MeshBasicMaterial({ color: '#2f6bff' }), new THREE.MeshBasicMaterial({ color: '#2f6bff' })], lampBase = new THREE.MeshStandardMaterial({ color: '#dfe6ee', roughness: 0.4 });
  const livery = (() => {   // GARDA along the side: yellow and blue
    const c = document.createElement('canvas'); c.width = 512; c.height = 96; const x = c.getContext('2d');
    x.fillStyle = '#f6e21a'; x.fillRect(0, 0, 512, 96); x.fillStyle = '#123a8c'; x.fillRect(0, 60, 512, 36); for (let k = 0; k < 8; k++) if (k % 2) x.fillRect(k * 64, 0, 64, 16);
    x.fillStyle = '#123a8c'; x.font = 'bold 48px Arial'; x.textAlign = 'center'; x.fillText('GARDA', 256, 56); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
    return new THREE.MeshStandardMaterial({ map: tx, roughness: 0.45 });
  })();
  function dressGarda(v, c) {
    for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(27, 5.2), livery); m.position.set(-7.5, 12.4, s * 17.35); if (s < 0) m.rotation.y = Math.PI; v.L.add(m);
      const b = new THREE.Mesh(new THREE.BoxGeometry(3, 2, 8), lampOn[s < 0 ? 0 : 1]); b.position.set(-3, 27.6, s * 5.2); v.L.add(b); }
    const base = new THREE.Mesh(new THREE.BoxGeometry(4, 1.2, 20), lampBase); base.position.set(-3, 26.2, 0); v.L.add(base);
  }
  function scrap(c) {
    const v = G.R.cars.get(c); if (v) { scene.remove(v.G); const k = G.R.objs.indexOf(v.G); if (k >= 0) G.R.objs.splice(k, 1); G.R.cars.delete(c); }
    const i = G.cars.indexOf(c); if (i >= 0) G.cars.splice(i, 1); c.scrapped = true;
  }
  function locate(c, full) { const [i, d] = E.nearestIdx(c.x, c.y, full ? undefined : c.idx); c.idx = i; c.rd = d; }
  const seenByCam = (x, y) => { const dx = x - cam.x, dy = y - cam.y, d = Math.hypot(dx, dy) || 1; return d < 2600 && (dx * Math.cos(cam.yaw) + dy * Math.sin(cam.yaw)) / d > 0.45; };
  // a point on the road between lo and hi away that nobody's looking at
  function offstage(lo, hi, tries = 40) {
    const h = here(); for (let k = 0; k < tries; k++) { const i = graph.any(), n = ND[i], d = Math.hypot(n.x - h.x, n.y - h.y); if (n.code > 3 || d < lo || d > hi || seenByCam(n.x, n.y) || G.cars.some(c => Math.hypot(c.x - n.x, c.y - n.y) < 130)) continue; return i; }
    return -1;
  }

  // ---------------------------------------------------------------- driving about: following a list of road points, on the left
  function putOnRoad(c, i) {
    const n = ND[i], j = n.to[Math.floor(Math.random() * n.to.length)], m = ND[j], a = Math.atan2(m.y - n.y, m.x - n.x), l = laneOf(n.hw);
    c.x = n.x + Math.sin(a) * l; c.y = n.y - Math.cos(a) * l; c.angle = a; c.way = [i, j]; c.speed = c.vx = c.vy = 0; c.steer = 0; c.sunk = 0; c.jam = 0; c.back = 0; locate(c, true);
  }
  const laneOf = hw => clamp(hw * 0.48, 13, 42);
  // steer along c.way; returns { steer, bend (0 straight on .. 1 hairpin), left (road left of the way, in units) }
  function follow(c, roam) {
    const w = c.way; let a = ND[w[0]], b = ND[w[1]], L = Math.hypot(b.x - a.x, b.y - a.y) || 1, u = ((c.x - a.x) * (b.x - a.x) + (c.y - a.y) * (b.y - a.y)) / L;
    while (u >= L - 4 && w.length > 2) { w.shift(); a = ND[w[0]]; b = ND[w[1]]; L = Math.hypot(b.x - a.x, b.y - a.y) || 1; u = ((c.x - a.x) * (b.x - a.x) + (c.y - a.y) * (b.y - a.y)) / L; }
    if (roam) while (w.length < 9) w.push(graph.onward(w[w.length - 2], w[w.length - 1]));
    u = clamp(u, 0, L);
    const point = d => { let k = 0, s = u + d, p = a, q = b, l = L; while (s > l && k + 2 < w.length) { s -= l; k++; p = ND[w[k]]; q = ND[w[k + 1]]; l = Math.hypot(q.x - p.x, q.y - p.y) || 1; } s = Math.min(s, l); const h = Math.atan2(q.y - p.y, q.x - p.x), o = laneOf(Math.min(p.hw, q.hw)) - (c.dodge || 0); return [p.x + (q.x - p.x) * s / l + Math.sin(h) * o, p.y + (q.y - p.y) * s / l - Math.cos(h) * o, h]; };
    const v = Math.abs(c.speed), P = point(48 + v * 0.32), want = Math.atan2(P[1] - c.y, P[0] - c.x), diff = wrapA(want - c.angle), h0 = Math.atan2(b.y - a.y, b.x - a.x);
    let bend = Math.abs(diff) * 0.5; for (const d of [50, 110, 180]) { const k = d + v * 0.5; bend = Math.max(bend, Math.abs(wrapA(point(k)[2] - h0)) / 1.4); }
    let left = L - u; for (let k = 1; k + 1 < w.length && left < 900; k++) left += Math.hypot(ND[w[k + 1]].x - ND[w[k]].x, ND[w[k + 1]].y - ND[w[k]].y);
    return { steer: clamp(diff * 2.6, -1, 1), bend: clamp(bend, 0, 1), left, off: Math.abs(-(c.x - a.x) * Math.sin(h0) + (c.y - a.y) * Math.cos(h0)) };
  }
  // the gap to whatever's in the way ahead
  function ahead(c, reach) {
    const ca = Math.cos(c.angle), sa = Math.sin(c.angle); let gap = Infinity, what = null;
    const look = (x, y, half, side, o) => { const dx = x - c.x, dy = y - c.y; if (Math.abs(dx) > reach + 80 || Math.abs(dy) > reach + 80) return; const lx = dx * ca + dy * sa - c.len / 2 - half, ly = Math.abs(-dx * sa + dy * ca); if (lx > -half * 2 && lx < reach && ly < c.wid / 2 + side && lx < gap) { gap = lx; what = o; } };
    for (const o of G.cars) if (o !== c && !(o.sunk > 0)) look(o.x, o.y, o.len / 2 * 0.8, o.wid / 2 + 4, o);
    if (onFoot()) look(foot.x, foot.y, 6, 12, foot); for (const p of G.peds) if (p.state === 'walk' && !p.me && !p.gone) look(p.x, p.y, 6, 9, p); for (const w of G.cows) look(w.x, w.y, 22, 24, w);
    return [gap, what];
  }
  const STOP = { up: false, down: false, steer: 0, hand: false, boost: false };
  function trafficDrive(c, dt) {
    const f = follow(c, true); if (f.off > 260) { const i = graph.nearest(c.x, c.y); c.way = [i, ND[i].to[0]]; }
    let v = (c.v0 || 230) * (1 - 0.62 * Math.min(1, f.bend * 1.25)); const [gap, what] = ahead(c, 70 + c.speed * 0.6);
    if (c.back > 0) { c.back -= dt; return { up: false, down: true, steer: -f.steer, hand: false, boost: false }; }
    if (what) {
      const patient = c.jam < 3.5 || what === foot || what.kind; if (patient) v = gap < 16 ? 0 : Math.min(v, (gap - 10) * 1.7); else v = Math.min(v, 70);
      if (Math.abs(c.speed) < 14) { c.jam += dt; if (c.jam > 1.6 && !(c.tootT > 0)) { c.tootT = rand(3, 6); if (dist(c, human()) < 900) { sfx('horn_polo', { x: c.x, y: c.y, g: 0.6, rate: rand(0.9, 1.15) }); if (Math.random() < 0.4) addText(c.x, c.y, pick(LINES.honk), '#fff', 20, 1.2); } } }
    } else if (Math.abs(c.speed) > 40) c.jam = Math.max(0, c.jam - dt * 2);
    if (c.tootT > 0) c.tootT -= dt;
    c.dodge = lerp(c.dodge || 0, c.jam > 3.5 && what && what !== foot ? 58 : 0, Math.min(1, dt * 1.6));   // (somebody's abandoned a car in the road: out and round it)
    if (Math.abs(c.speed) < 9 && v > 40) { c.stuck = (c.stuck || 0) + dt; if (c.stuck > 2.4) { c.stuck = 0; c.back = 1.1; } } else c.stuck = 0;
    if (c.jam > 14 && !seenByCam(c.x, c.y)) { const i = offstage(1300, 3200); if (i >= 0) putOnRoad(c, i); }
    if (c.scared > 0) { c.scared -= dt; v = Math.max(v * 1.7, 200); }
    return { up: c.speed < v, down: c.speed > v + 25, steer: f.steer, hand: false, boost: false };
  }

  // ---------------------------------------------------------------- the guards
  const wantedCars = () => [0, 1, 2, 3, 4, 5][stars];
  const cops = () => G.cars.filter(c => c.garda && !c.dead && c.copOn);
  function crime(h, note) {
    if (down || story.immune) return; heat = Math.min(18, heat + h); unseen = 0; seenAt = { x: here().x, y: here().y };
    const s = STARS.filter(v => heat >= v).length; if (s > stars) { stars = s; copT = Math.min(copT, 1.2); if (note) HUD.note(note, '#8fb8ff'); emit('stars', stars); } emit('crime', h, note);
  }
  function clearHeat(msg) { if (msg && stars) HUD.note(msg, '#9fe8a0'); const had = stars; heat = stars = 0; if (had) emit('stars', 0); unseen = 0; for (const c of G.cars) if (c.copOn) c.copOn = false; for (const o of officers) sendHome(o); }
  function copDrive(c, dt) {
    const h = here(), d = dist(c, h); c.siren = true; if (d < 1000 && (!seenAt || d < 620 || unseen < 1)) c.sees = !inside; else c.sees = false;
    if (c.back > 0) { c.back -= dt; return { up: false, down: true, steer: c.backS, hand: false, boost: false }; }
    const tgt = c.sees || !seenAt ? h : seenAt; let steer, v = (430 + stars * 36), close = false;
    if (d < 330 && c.sees) {   // right behind: straight at them, a bit ahead of where they are
      const k = clamp(d / 500, 0, 0.6), want = Math.atan2(h.y + (h.vy || 0) * k - c.y, h.x + (h.vx || 0) * k - c.x), diff = wrapA(want - c.angle); steer = clamp(diff * 2.4, -1, 1); close = true;
      const hv = Math.hypot(h.vx || 0, h.vy || 0); v = onFoot() ? (d < 170 ? 0 : 160) : hv < 40 && d < 150 ? 0 : Math.max(150, hv + 90 + d * 0.3); if (Math.abs(diff) > 1.1) v = Math.min(v, 130);
    } else {
      c.pathT = (c.pathT || 0) - dt;
      if (c.pathT <= 0 || !c.way || c.way.length < 2) { c.pathT = 1.3 + Math.random() * 0.5; const a = graph.nearest(c.x, c.y), b = graph.nearest(tgt.x, tgt.y), p = graph.path(a, b); c.way = p.length > 1 ? p : [a, ND[a].to[0]]; if (c.way.length > 2) { const A = ND[c.way[0]], Q = ND[c.way[1]]; if ((c.x - A.x) * (Q.x - A.x) + (c.y - A.y) * (Q.y - A.y) > 0) { /* past the first point already: follow() deals with it */ } } }
      const f = follow(c, false); steer = f.steer; v *= 1 - 0.6 * Math.min(1, f.bend * 1.15); if (f.left < 120 && !c.sees) v = 60;
      const [gap, what] = ahead(c, 60 + c.speed * 0.35); if (what && what !== h && !what.garda) v = Math.min(v, Math.max(60, gap * 2.4)); c.dodge = lerp(c.dodge || 0, what && what !== h ? 50 : 0, Math.min(1, dt * 3));
    }
    if (Math.abs(c.speed) < 14 && v > 60) { c.stuck = (c.stuck || 0) + dt; if (c.stuck > 1.3) { c.stuck = 0; c.back = 0.9; c.backS = -Math.sign(steer || 1); } } else c.stuck = 0;
    return { up: c.speed < v, down: c.speed > v + (close ? 10 : 40), steer, hand: false, boost: false };
  }
  function sendHome(o) { o.gone = true; o.x = o.y = GONE; o.wait = 1; o.from = null; o.state = 'walk'; o.z = 0; }
  function guards(dt) {
    if (!stars) heat = Math.max(0, heat - dt * 0.03);   // (people forget)
    // cars in the game, one for every star; the rest come out of nowhere in particular
    let on = cops(); if (stars && !down) {
      copT -= dt; if (on.length < Math.min(4, wantedCars()) && copT <= 0) {
        copT = 3.2; let c = G.cars.find(c => c.garda && !c.dead && !c.copOn && c !== car && !c.story && !c.stolen && !seenByCam(c.x, c.y)); if (!c && G.cars.filter(c => c.garda).length < 6) c = spawnGarda();
        if (c) { if (dist(c, here()) > 900) { const i = offstage(1000, 2100, 90); if (i >= 0) putOnRoad(c, i); } c.copOn = true; c.parked = false; c.driver = 'garda'; c.pathT = 0; c.outT = 0; fit(c); }
      }
    }
    for (const c of on) {   // too far off to matter: they turn up somewhere nearer
      if (dist(c, here()) > 3000 && !seenByCam(c.x, c.y)) { const i = offstage(1000, 2000, 60); if (i >= 0) { putOnRoad(c, i); c.pathT = 0; } }
      // out they get, if he's on foot or stopped
      const h = here(), d = dist(c, h); if (onFoot() && !inside && d < 260 && Math.abs(c.speed) < 60 && !c.out && !down) { const o = officers.find(o => o.gone); if (o) { c.out = o; o.from = c; o.gone = false; o.state = 'walk'; o.z = 0; const s = Math.sin(c.angle), k = Math.cos(c.angle); o.x = c.x - s * 30; o.y = c.y + k * 30; o.say = { text: pick(LINES.garda), t: 2 }; } }
      if (c.out && (c.out.gone || c.out.from !== c)) c.out = null;
    }
    // on foot
    let hand = false;
    for (const o of officers) {
      if (o.gone) continue; if (o.state !== 'walk' || o.busy) continue; const h = here(), c = o.from;
      if (!stars || down) { if (!seenByCam(o.x, o.y) || dist(o, h) > 1500) sendHome(o); o.wait = 1; continue; }
      const back = car && c && !c.dead && dist(c, h) > 90, g = back ? c : h, dx = g.x - o.x, dy = g.y - o.y, d = Math.hypot(dx, dy) || 1;
      if (back && d < 44) { sendHome(o); continue; } if (d > 1500) { sendHome(o); continue; }
      const reach = car ? 46 : 21; if (d > reach) { const v = Math.min(1, dt) * (back ? 125 : 104 + stars * 3); step(o, dx / d * v, dy / d * v, 7); o.wait = 0; } else { o.wait = 1; if (!back && !inside && Math.hypot(h.vx || 0, h.vy || 0) < 60) hand = true; }
    }
    if (!car && me.state !== 'walk') hand = officers.some(o => !o.gone && dist(o, me) < 60);
    if (car && stars && Math.hypot(car.vx, car.vy) < 26 && on.some(c => dist(c, car) < 105)) hand = true;
    gettingT = hand && !down ? gettingT + dt : Math.max(0, gettingT - dt * 1.5);
    if (gettingT > (car ? 2.8 : 1.0)) { lifted(); return; }
    // lost them?
    if (stars && !down) {
      const h = here(), sees = !inside && (on.some(c => c.sees && dist(c, h) < 900) || officers.some(o => !o.gone && dist(o, h) < 520) || first('sees'));
      if (sees) { unseen = 0; seenAt = { x: h.x, y: h.y }; } else { unseen += dt; if (unseen > 9 + stars * 3.5) clearHeat('YE LOST THEM'); }
    }
  }
  function spawnGarda() { const i = offstage(1000, 2300, 90); if (i < 0) return null; const c = spawn('polo', 0, 0, 0, { paint: '#f1f4f6', garda: true, driver: 'garda', name: 'the Garda car', maxSpeed: 680, accel: 300, turn: 2.8, mass: 1.25 }); putOnRoad(c, i); return c; }

  // ---------------------------------------------------------------- getting lifted, and getting flattened
  function lifted() { if (down) return; emit('lifted'); save.lifted++; const fine = Math.min(save.money, Math.max(25, Math.round(save.money * 0.1))); down = { t: 3.6, kind: 'LIFTED!', sub: fine ? `Lifford took €${fine} off ye for the biscuit fund` : 'Not a penny on ye. They made ye a cup of tea', at: 'station', fine }; if (car) car.gasOff = true; me.up = 1; sfx('bump'); story.fail('Ye got lifted.'); }
  function flattened() { if (down) return; emit('flattened'); save.flattened++; const fee = Math.min(save.money, 40); down = { t: 3.8, kind: 'FLATTENED!', sub: fee ? `€${fee} for the ambulance and six hours on a trolley` : 'Six hours on a trolley', at: 'health', fine: fee }; story.fail('Ye got flattened.'); }
  function backUp() {
    const p = PLACES[down.at] || PLACES.home; save.money -= down.fine; clearHeat(); if (car) leave(true); hp = 100; wind = 1; me.state = 'walk'; me.up = 0; me.z = 0; me.rot = 0; me.say = null; gettingT = 0; foot.sunk = 0; const y = p.a - Math.PI / 2;
    foot.x = me.x = p.x; foot.y = me.y = p.y; foot.angle = me.face = y; cam.yaw = y; cam.init = false; down = null; inside = null; armour = 0; keep(); emit('backUp');
  }

  // ---------------------------------------------------------------- on foot
  // move somebody, going round what's solid
  function step(p, dx, dy, r) {
    p.x += dx; p.y += dy;
    for (const b of nearBlds(E.buildings, p.x, p.y)) {
      const X = p.x - b.x, Y = p.y - b.y; if (Math.abs(X) > 330 || Math.abs(Y) > 330) continue; pushOut(p, b.x, b.y, b.w / 2, b.h / 2, b.a, r);
    }
    for (const t of E.trees) { const X = p.x - t.x, Y = p.y - t.y; if (Math.abs(X) > 40 || Math.abs(Y) > 40) continue; const d = Math.hypot(X, Y) || 1, m = t.r * 0.22 + r; if (d < m) { p.x = t.x + X / d * m; p.y = t.y + Y / d * m; } }
    for (const c of G.cars) if (Math.abs(c.x - p.x) < 90 && Math.abs(c.y - p.y) < 90 && !(c.sunk > 0) && !(c.alt > 20)) pushOut(p, c.x, c.y, c.len / 2, c.wid / 2, c.angle, r - 1);
    each('solid', p, r);
  }
  function pushOut(p, x, y, hw, hh, a, r) {
    const ca = Math.cos(a), sa = Math.sin(a), X = p.x - x, Y = p.y - y; let lx = X * ca + Y * sa, ly = -X * sa + Y * ca; const px = hw + r - Math.abs(lx), py = hh + r - Math.abs(ly); if (px <= 0 || py <= 0) return false;
    if (px < py) lx = Math.sign(lx || 1) * (hw + r); else ly = Math.sign(ly || 1) * (hh + r); p.x = x + lx * ca - ly * sa; p.y = y + lx * sa + ly * ca; return true;
  }
  // which way they're pushing: [forward, right], 0..1 each, and whether they're running
  function footInput() {
    let f = (keys.w || keys.arrowup ? 1 : 0) - (keys.s || keys.arrowdown ? 1 : 0), r = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0), run = !!keys.shift, lx = 0, ly = 0; if (E.TOUCH()) { r += E.touchSteer(); run = run || f > 0; }
    for (const P of E.pads) {
      const g = E.padOf(P); if (!g) continue; const dz = v => Math.abs(v) < 0.2 ? 0 : Math.sign(v) * (Math.abs(v) - 0.2) / 0.8, ax = i => { const v = g.axes[i] || 0; return Math.abs(v) <= 1.01 ? dz(v) : 0; };
      r += P.steer; f += -ax(1); if (P.up > 0.3 || P.boost && g.mapping !== 'standard') run = true; const raw = g.mapping !== 'standard', xpad = raw && g.axes.length === 8;   // (Linux's raw Xbox pads have the triggers on 2 and 5)
      lx += ax(xpad ? 3 : 2); ly += ax(xpad ? 4 : raw && g.axes.length > 5 ? 5 : 3);
      if (g.mapping === 'standard') f += (g.buttons[12]?.pressed ? 1 : 0) - (g.buttons[13]?.pressed ? 1 : 0);
    }
    const l = Math.hypot(f, r); if (l > 1) { f /= l; r /= l; } return { f, r, run, lx, ly };
  }
  function walk(dt) {
    if (me.state !== 'walk') { foot.x = me.x; foot.y = me.y; foot.vx = foot.vy = 0; foot.speed = 0; return; }   // (in the air or on the flat of his back)
    if (me.jump > 0) me.jump -= dt; if (me.swing > 0) me.swing -= dt; if (swingCd > 0) swingCd -= dt; if (me.say) { me.say.t -= dt; if (me.say.t <= 0) me.say = null; }
    const i = down || busy() ? { f: 0, r: 0 } : footInput(), l = Math.hypot(i.f, i.r);
    if (i.lx || i.ly) { cam.yaw += i.lx * 2.6 * dt; cam.pitch = clamp(cam.pitch + i.ly * 1.4 * dt, -0.05, 0.9); lookT = t; }
    if (first('walk', dt, i)) return;
    R.moves.move(dt, i);   // (game/moves.js: his legs, and everything he does with them)
    if (l > 0.08 && t - lookT > 1.2 && i.f > -0.3 && !ctl.aim) cam.yaw += wrapA(Math.atan2(i.r, i.f)) * Math.min(1, dt * (Math.abs(i.r) > 0.05 ? 1.5 : 1));   // (left alone, the camera comes round behind him)
    if (wind < 0.03 && !me.say && !R.moves.swimming) me.say = { text: 'Hold on... me chest...', t: 1.8 };
  }
  function dig() {
    if (down || me.state !== 'walk' || swingCd > 0) return; swingCd = 0.42; me.swing = 0.34; me.hand = -(me.hand || 1); me.wait = 1; sfx('bump', { g: 0.18, rate: 1.7 });
    let best = null, bd = 40; for (const p of G.peds) { if (p.me || p.gone || p.state !== 'walk') continue; const dx = p.x - me.x, dy = p.y - me.y, d = Math.hypot(dx, dy); if (d < bd && Math.abs(wrapA(Math.atan2(dy, dx) - me.face)) < 1.15) { bd = d; best = p; } }
    if (!best) return; const p = best, a = Math.atan2(p.y - me.y, p.x - me.x);
    p.hits = (p.hits || 0) + 1; p.hitBy = foot; sfx('thud', { x: p.x, y: p.y, g: 0.7 }); puff(p.x, p.y, 4, '#fff6a0', 90, 3, 0.4, 0, 'star', 24);
    if (p.hits >= (p.kind === 'garda' ? 3 : 2)) {
      p.hits = 0; p.state = 'fly'; p.vx = Math.cos(a) * 95; p.vy = Math.sin(a) * 95; p.vz = 190; p.z = 1; p.spin = 3; save.knocked++;
      if (p.kind !== 'garda' && !p.robbed) { p.robbed = true; const m = 2 + Math.floor(Math.random() * 14); earn(m, p.x, p.y); }
    } else { p.x += Math.cos(a) * 9; p.y += Math.sin(a) * 9; p.say = { text: p.kind === 'garda' ? 'That\'s assault, Dezzie!' : pick(LINES.dig), t: 1.6 }; if (!p.roam) { p.flee = 5; p.fleeC = foot; p.wait = 0; } }
    crime(p.kind === 'garda' ? 2.6 : 0.55, 'Somebody rang the guards'); scare(foot, 330);
  }
  const scare = (c, r) => { for (const p of G.peds) if (!p.roam && !p.me && p.state === 'walk' && !p.gone && dist(p, c) < r) { p.flee = rand(2, 4); p.fleeC = c; p.wait = 0; } };
  function earn(n, x, y) { save.money += n; emit('money', n); addText(x ?? human().x, y ?? human().y, (n < 0 ? '−€' : '+€') + Math.abs(n), n < 0 ? '#ff9a8a' : '#a8f0a0', 28, 1.6); if (n > 0) sfx('ok', { g: 0.8 }); keep(); }

  // ---------------------------------------------------------------- in and out of things
  const edgeD = (c, p) => { const dx = p.x - c.x, dy = p.y - c.y, ca = Math.cos(c.angle), sa = Math.sin(c.angle); return Math.hypot(Math.max(0, Math.abs(dx * ca + dy * sa) - c.len / 2), Math.max(0, Math.abs(-dx * sa + dy * ca) - c.wid / 2)); };
  function nearestCar(max = 34) { let b = null, bd = max; for (const c of G.cars) { if (c.dead || c.sunk > 0 || c.locked || Math.abs(c.x - foot.x) > 150 || Math.abs(c.y - foot.y) > 150) continue; const d = edgeD(c, foot); if (d - (c.boat ? 34 : 0) < bd) { bd = d; b = c; } } return b; }
  function inOut() {
    if (busy() || inside || car && R.craft?.noExit?.(car)) return;   // (not at 300 feet)
    if (R.moves.getting) { R.moves.hurry(); slow = 0.35; return; }   // (pressed again: get on with it)
    if (down || slow > 0) return; slow = 0.35;
    if (car) { if (Math.hypot(car.vx, car.vy) > 190 && !(car.alt > 20)) R.moves.bail(); else leave(); return; }   // (still going? He throws himself out)
    if (me.state !== 'walk') return; const c = nearestCar(); if (c) R.moves.getIn(c);
  }
  // out ye come: whoever's driving it goes past Dezzie and onto the road. side: which door (1 the driver's)
  function turf(c, side = 1) {
      const p = spares.find(p => p.gone) || spares[0], s = Math.sin(c.angle), k = Math.cos(c.angle), w = side * (c.wid / 2 + 12);
      Object.assign(p, { gone: false, state: 'fly', downT: 1.6, x: c.x - s * w, y: c.y + k * w, z: 7, vx: -s * side * 105 + c.vx * 0.5, vy: k * side * 105 + c.vy * 0.5, vz: 165, rot: 0, spin: side * 5, wait: 0, say: { text: pick(c.copOn ? ['Me hat! ME CAR!'] : LINES.jacked), t: 2 }, robbed: false, hits: 0, hitBy: { x: foot.x, y: foot.y, who: { complaints: c.copOn ? ['Me hat! ME CAR!', 'Lifford\'ll have me badge!'] : LINES.jacked } } });
      if (c.type === 'hatch') { c.type = c.look % 2 ? 'micra' : 'polo'; Object.assign(c, { maxSpeed: SPEC[c.type].maxSpeed, accel: SPEC[c.type].accel, turn: SPEC[c.type].turn, name: c.look % 2 ? 'a wee hatchback' : 'a hatchback' }); }
      const q = SPEC[c.type]; if (q && !c.garda) Object.assign(c, { maxSpeed: q.maxSpeed, accel: q.accel, turn: q.turn });   // (they were only pottering)
      crime(c.copOn ? 3.5 : 0.75, c.copOn ? 'Ye stole a GARDA CAR' : 'Somebody\'s reported a stolen car'); scare(foot, 260); sfx('scream', { x: c.x, y: c.y, g: 0.5 });
      const v = G.R.cars.get(c); if (v && v.rider) v.rider.mesh.visible = false; c.turfed = true; c.ai = null; c.copOn = false; c.siren = false; c.driver = 'nobody'; return p;
  }
  function enter(c) {
    const had = c.ai || c.copOn || c.turfed;
    if (had) { if (!c.turfed) turf(c); c.turfed = false;
    } else if (!c.mine && !c.story && !c.stolen && G.peds.some(p => !p.me && !p.gone && p.state === 'walk' && dist(p, c) < 300)) crime(0.45, 'Somebody seen ye');
    c.ai = null; c.copOn = false; c.stolen = true; c.parked = false; c.siren = false; c.way = null; c.dodge = 0; c.driver = 'dezzie'; c.turn = Math.min(c.turn, 2.2);
    Object.assign(c, { player: true, pi: 0, who, stats, banner: null, bubble: null, quip: null, hintT: 0, lastLap: 1, lastVillage: -2, shake: 0, fx: null, topKmh: 0, driftT: 0, boost: Math.max(c.boost, 0.6), speed: c.vx * Math.cos(c.angle) + c.vy * Math.sin(c.angle), pvx: c.vx, pvy: c.vy });
    car = c; G.player = c; G.humans = [c]; me.gone = true; me.x = me.y = GONE; fit(c, true); E.VIEWS[0].yaw = cam.init ? c.angle + clamp(wrapA(cam.yaw - c.angle), -1.2, 1.2) : null; sfx('bump', { g: 0.3, rate: 1.3 }); HUD.vehicle(c.name); story.got(c); emit('enterCar', c, had);
  }
  function leave(quiet) {
    const c = car; if (!c) return; car = null; emit('leaveCar', c); c.player = false; c.driver = 'nobody'; c.boosting = false; c.idleT = 0; c.quip = c.bubble = null; if (!c.dead) fit(c, true);
    // on the driver's side, or whichever other one's clear
    const s = Math.sin(c.angle), k = Math.cos(c.angle), w = c.wid / 2 + 13, l = c.len / 2 + 13; let q = null;
    for (const [a, b] of [[0, w], [0, -w], [-l, 0], [l, 0]]) { const x = c.x + k * a - s * b, y = c.y + s * a + k * b; if (!inBuilding(x, y, 8) && !inRiver(x, y, 6) && inB(x, y)) { q = [x, y]; break; } } if (!q || c.boat) q = R.craft?.ashore?.(c, q) || q || [c.x - s * w, c.y + k * w];
    foot.x = me.x = q[0]; foot.y = me.y = q[1]; foot.angle = c.angle; foot.vx = foot.vy = foot.speed = 0; foot.sunk = 0; foot.shake = 0; me.gone = false; me.state = 'walk'; me.wait = 1; me.z = 0; me.face = c.angle; locate(foot, true); foot.lastVillage = foot.rd < 900 ? T[foot.idx].vil : -2;
    G.player = foot; G.humans = [foot]; cam.yaw = E.VIEWS[0].yaw ?? c.angle; cam.pitch = 0.28; cam.init = false; if (!quiet) { sfx('bump', { g: 0.25, rate: 1.2 }); R.moves.gotOut(c); }
  }
  function toRoad(c, msg) {
    const i = graph.nearest(c.x, c.y), n = ND[i], m = ND[n.to[0]]; let a = Math.atan2(m.y - n.y, m.x - n.x); if (Math.cos(a - c.angle) < 0) a += Math.PI; const l = laneOf(n.hw);
    c.x = n.x + Math.sin(a) * l; c.y = n.y - Math.cos(a) * l; c.angle = a; c.speed = c.vx = c.vy = c.pvx = c.pvy = 0; c.steer = 0; if (c.bike) c.fall = c.wob = 0; locate(c, true); if (c.player) { E.VIEWS[0].yaw = null; if (msg) addText(c.x, c.y - 40, msg, '#fff', 26); }
  }
  let edgeT = 0; function edge() { if (t - edgeT > 4) { edgeT = t; HUD.note(human().x > 0 && human().y < 0 ? 'That\'s Derry. Ye\'ve no business in Derry' : 'There\'s nothin\' out there but bog', '#fff'); } }

  // ---------------------------------------------------------------- damage
  function wear(c, dt) {
    const dv = Math.hypot(c.vx - (c.pvx ?? c.vx), c.vy - (c.pvy ?? c.vy)); c.pvx = c.vx; c.pvy = c.vy;
    if (dv > 85 && !c.dead) R.craft?.thump?.(c, c.vx - (c.wvx ?? c.vx), c.vy - (c.wvy ?? c.vy), dv); c.wvx = c.vx; c.wvy = c.vy;
    if (dv > 150 && !c.dead) { const k = (dv - 135) * (c.type === 'tractor' ? 0.02 : 0.05); c.hp -= k; if (c === car) { hp -= Math.max(0, dv - 210) * (c.bike ? 0.07 : 0.035); if (hp <= 0) flattened(); } }
    if (c.dead) { c.burn -= dt; if (c.burn > 0 && Math.random() < 0.4 && !far(c)) puff(c.x, c.y, 1, Math.random() < 0.5 ? '#ff7a10' : 'rgba(30,30,30,.6)', 40, 12, 1, -60, 'puff', 22); return; }
    if (c.hp < 45 && !far(c) && Math.random() < (c.hp < 20 ? 0.45 : 0.16)) puff(c.x + Math.cos(c.angle) * c.len * 0.4, c.y + Math.sin(c.angle) * c.len * 0.4, 1, c.hp < 20 ? 'rgba(25,25,25,.7)' : 'rgba(170,170,170,.5)', 22, 9, 1.1, -40, 'puff', 24);
    if (c.hp <= 0) { c.fuse = (c.fuse ?? 3.2) - dt; if (Math.random() < 0.6) puff(c.x + Math.cos(c.angle) * 20, c.y + Math.sin(c.angle) * 20, 1, '#ff8a10', 30, 9, 0.5, -50, 'flame', 22); if (c === car && !c.warned) { c.warned = true; HUD.note('SHE\'S GOIN\' UP! GET OUT!', '#ff8a5a'); } if (c.fuse <= 0) bang(c); }
  }
  function bang(c) {
    c.dead = true; emit('bang', c); c.ai = null; c.copOn = false; c.siren = false; c.burn = 14; c.deadT = 0; const mine = c === car, near = onFoot() ? dist(c, foot) : 0;
    puff(c.x, c.y, 40, '#ff8a10', 260, 14, 0.9, -40, 'flame', 20); puff(c.x, c.y, 26, 'rgba(40,36,34,.7)', 160, 18, 1.8, -50, 'puff', 24); puff(c.x, c.y, 16, '#ffd400', 300, 5, 0.7, 260, 'star', 24); sfx('crash', { x: c.x, y: c.y, g: 1.4, rate: 0.55 }); sfx('thud', { x: c.x, y: c.y, g: 1.3, rate: 0.5 });
    for (const o of G.cars) if (o !== c && dist(o, c) < 190) { const a = Math.atan2(o.y - c.y, o.x - c.x), k = (1 - dist(o, c) / 190) * 300 / o.mass; o.vx += Math.cos(a) * k; o.vy += Math.sin(a) * k; o.speed = o.vx * Math.cos(o.angle) + o.vy * Math.sin(o.angle); o.hp -= 25; }
    for (const p of G.peds) if (!p.gone && !p.me && p.state === 'walk' && dist(p, c) < 120) { const a = Math.atan2(p.y - c.y, p.x - c.x); p.state = 'fly'; p.vx = Math.cos(a) * 200; p.vy = Math.sin(a) * 200; p.vz = 420; p.z = 1; p.spin = rand(-10, 10); p.hitBy = null; }
    if (mine) { leave(true); hp = 0; knock(Math.random() * 6, 240); flattened(); } else if (near < 130 && !down) { hp -= (1 - near / 130) * 70; knock(Math.atan2(foot.y - c.y, foot.x - c.x), 220); if (hp <= 0) flattened(); }
    fit(c, true); if (c.stolen) crime(1.5, 'The whole parish heard that'); scare(c, 700); story.wrecked(c);
  }
  function knock(a, v) { me.state = 'fly'; me.vx = Math.cos(a) * v; me.vy = Math.sin(a) * v; me.vz = 280 + v * 0.5; me.z = 1; me.spin = rand(-9, 9); me.hitBy = null; }

  // ---------------------------------------------------------------- filling the place
  const MIX = ['hatch', 'hatch', 'hatch', 'hatch', 'micra', 'hatch', 'van', 'hatch', 'subaru', 'tractor'];
  function newTraffic(k) { const kind = MIX[k % MIX.length], V = kind === 'hatch' ? 'micra' : kind, c = spawn(V, 0, 0, 0, { type: kind, look: k, driver: undefined, paint: kind === 'hatch' ? pick(PAINT) : undefined, maxSpeed: 420, turn: 2.7, v0: kind === 'tractor' ? rand(110, 140) : rand(170, 250), name: { hatch: 'a hatchback', micra: 'the Micra', van: 'a van', subaru: 'the boy racer', tractor: 'the tractor' }[kind] }); c.ai = trafficDrive; c.jam = 0; return c; }
  let trafficN = 0, tidyT = 0;
  function tidy() {   // now and then: the traffic kept near him, and what he's abandoned miles away cleared up
    const h = here(), tr = G.cars.filter(c => c.ai === trafficDrive && !c.dead);
    for (const c of tr) if (dist(c, h) > 3300 || c.hp <= 0 && dist(c, h) > 1200) { const i = offstage(1500, 2900); if (i >= 0) { putOnRoad(c, i); c.hp = 100; c.fuse = undefined; } }
    if (tr.length > E.trafficMax) { const c = tr.find(c => c !== car && dist(c, h) > 1200 && !seenByCam(c.x, c.y)); if (c) scrap(c); }
    if (tr.length < E.trafficMax) { const i = offstage(1300, 2900); if (i >= 0) { const c = newTraffic(trafficN++); putOnRoad(c, i); } }
    const junk = G.cars.filter(c => c !== car && !c.ai && !c.story && !c.keep && !c.home && !c.copOn && (c.dead ? c.burn < 0 : c.stolen || c.garda) && dist(c, h) > 1500 && !seenByCam(c.x, c.y)); for (const c of junk) scrap(c);
    for (const c of G.cars) if (c.home && c !== car && !c.story && dist(c, h) > 2600 && Math.hypot(c.home.x - h.x, c.home.y - h.y) > 1600 && (c.dead || dist(c, c.home) > 60)) { const dead = c.dead; Object.assign(c, { x: c.home.x, y: c.home.y, angle: c.home.a, speed: 0, vx: 0, vy: 0, hp: 100, dead: false, burn: 0, fuse: undefined, warned: false, stolen: false, sunk: 0 }); if (dead) fit(c); }
  }
  // where things are left, to be borrowed: [vehicle, metres east, metres south, paint]
  const LEFT = [['polo', 958, -1186, null, true], ['van', 1118, -1210], ['tractor', ...at(0.785)], ['subaru', -1322, 1006], ['micra', -712, 428], ['honda50', -880, 600], ['racer', -1160, 900], ['quad', ...at(0.72)], ['landy', ...at(0.66)], ['hiace', -1080, 840], ['icecream', -1130, 750], ['hearse', 1220, -1190], ['corolla', 1330, -1100],
    ['micra', -840, 660, '#2b4a7a'], ['polo', -1010, 760, '#8a1f24'], ['micra', -1240, 960, '#c07a2a'], ['polo', -780, 330, '#2f5a3a'], ['micra', 1040, -1290, '#e8e6de'], ['polo', 1420, -1060, '#30343a'], ['tractor', ...at(0.1)], ['vintage', 70, -1460], ['tourer', -460, -1650]];
  const spots = LEFT.map(([k, x, y, paint, mine]) => { const q = kerb(x, y, 21); return q && { k, q, paint, mine }; }).filter(Boolean);
  // Dezzie's lost bingo dabbers, hidden all over
  const TAPES = (() => { const out = []; let k = 0; while (out.length < 20 && k++ < 900) { const i = graph.all[Math.floor(E.hash(k, 71) * graph.all.length)], n = ND[i], a = E.hash(k, 72) * 6.28, d = n.hw + 40 + E.hash(k, 73) * 150, x = n.x + Math.cos(a) * d, y = n.y + Math.sin(a) * d; if (inB(x, y) && !inBuilding(x, y, 14) && !inRiver(x, y, 20) && roadEdge(x, y) > 20 && !out.some(o => Math.hypot(o.x - x, o.y - y) < 900)) out.push({ x, y, id: out.length }); } return out; })();
  const tapeGeo = new THREE.CylinderGeometry(4, 4, 13, 12), tapeMat = new THREE.MeshStandardMaterial({ color: '#ff3fa0', emissive: '#c01060', emissiveIntensity: 0.9 }), tape3 = TAPES.map(p => { const m = new THREE.Mesh(tapeGeo, tapeMat); m.position.set(p.x, groundH(p.x, p.y) + 18, p.y); m.rotation.z = 0.5; m.visible = false; scene.add(m); return m; });
  // the glowing rings: where the story wants him
  const ringGeo = new THREE.CylinderGeometry(1, 1, 46, 28, 1, true), rings = [0, 1, 2, 3, 4, 5, 6, 7].map(() => { const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: '#ffd400', transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false, fog: true })); m.visible = false; m.renderOrder = 3; scene.add(m); return m; });

  // ---------------------------------------------------------------- a fresh start (or back to the title)
  function start() {
    inside = null; armour = 0; if (menu) menu.close();
    building = true; const go = ++run;
    G.clear(); down = null; car = null; heat = stars = 0; unseen = 0; hp = 100; wind = 1; gettingT = 0; seenAt = null; trafficN = 0; slow = 0; const few = E.TOUCH();
    foot = E.makeCar({ type: 'foot', name: 'Dezzie', player: true, who, stats, pi: 0, driver: 'foot', maxSpeed: 300, len: 14, wid: 14, banner: null, bubble: null, quip: null, hintT: 0, lastLap: 1, lastVillage: -2, shake: 0, topKmh: 0 });
    const h = PLACES.home; foot.x = h.x; foot.y = h.y; foot.angle = h.a - Math.PI / 2; G.cars = []; G.player = foot; G.humans = [foot];
    const leaveOne = ({ k, q, paint, mine }) => { const c = spawn(k, q.x, q.y, q.a, { paint: paint || undefined }); if (c) { c.home = { x: q.x, y: q.y, a: q.a }; c.mine = !!mine; if (mine) c.name = 'yer own Polo'; } return c; };
    for (const s of spots) if (!leaveOne(s)) E.loadVeh(E.vehById(s.k).model).then(ok => { if (ok && go === run && !building) leaveOne(s); });   // (its model's still on the way)
    { const p = PLACES.station, q = kerb(p.x / S + 12, p.y / S + 8, 21); if (q) { const c = spawn('polo', q.x, q.y, q.a, { paint: '#f1f4f6', garda: true, name: 'the Garda car', maxSpeed: 680, accel: 300, turn: 2.8, mass: 1.25 }); c.home = { x: q.x, y: q.y, a: q.a }; taken.pop(); } }
    E.trafficMax = few ? 5 : 9; for (let k = 0; k < E.trafficMax; k++) { const c = newTraffic(trafficN++); let i, g = 0; do { i = graph.any(); } while ((ND[i].code > 3 || Math.hypot(ND[i].x - foot.x, ND[i].y - foot.y) < 500) && ++g < 60); putOnRoad(c, i); }
    // people: the two villages', a few out the country, then Dezzie, the guards and whoever's been turfed out of a car. (No children: not in this one)
    const adult = p => { while (p.kind === 'child') p.kind = pick(['granny', 'lad', 'farmer', 'priest', 'woman', 'man']); return p; }, peds = [];
    VILLAGES.forEach((v, vi) => { const l = []; for (let i = 0; i < N; i++) if (T[i].vil === vi) l.push(i); for (let k = 0; k < (few ? 12 : 22) && l.length; k++) peds.push(adult(E.makePed(vi, pick(l), Math.random() < 0.5 ? -1 : 1, false))); });
    for (let k = 0; k < 10; k++) peds.push(adult(E.makePed(-1, Math.floor(Math.random() * N), 1, true)));
    spares = [0, 1, 2, 3].map(() => { const p = adult(E.makePed(0, 0, 1, true)); p.gone = true; p.x = p.y = GONE; return p; });
    officers = [0, 1, 2, 3].map(() => { const p = E.makePed(0, 0, 1, true); p.kind = 'garda'; p.roam = true; sendHome(p); return p; });
    me = E.makePed(0, 0, 1, true); Object.assign(me, { kind: 'dezzie', roam: true, me: true, x: foot.x, y: foot.y, wait: 1, face: foot.angle }); peds.push(...spares, ...officers, ...story.people(k => { const p = E.makePed(0, 0, 1, true); p.kind = k; p.roam = true; return p; }));
    const extra = every('people', (kind, roam = true) => { const p = E.makePed(0, 0, 1, true); p.kind = kind; p.roam = roam; p.gone = true; p.x = p.y = GONE; p.z = 0; p.state = 'walk'; p.wait = 1; return p; }); peds.push(...extra.slice(0, 245 - peds.length), me); G.peds = peds;
    const sh = []; for (let k = 0; k < 40; k++) { const i = Math.floor(Math.random() * N), q = T[i], s = Math.random() < 0.5 ? -1 : 1, o = q.hw + rand(80, 300), x = q.x + q.nx * s * o, y = q.y + q.ny * s * o; if (q.vil >= 0 || roadEdge(x, y) < 40 || inRiver(x, y, 60) || E.sideClear(x, y) < 60 || inBuilding(x, y, 60)) continue; for (let j = 0; j < 3; j++) sh.push({ hx: x, hy: y, x: x + rand(-40, 40), y: y + rand(-40, 40), tx: x, ty: y, state: 'walk', z: 0, vx: 0, vy: 0, vz: 0, rot: 0, spin: 0, t: rand(0, 4), wait: rand(0, 3), downT: 0, dir: 1 }); }
    G.sheep = sh; G.cows = [0.22, 0.47, 0.7, 0.88].map(f => ({ i: Math.floor(N * f), lat: -T[Math.floor(N * f)].hw - 50, dirn: 1, wait: rand(0, 4), x: 0, y: 0, mooT: 0, r: 24 }));
    locate(foot, true); cam.yaw = foot.angle; cam.pitch = 0.28; cam.init = false; E.VIEWS[0].yaw = null; E.resetScene(); building = false;
    for (const c of G.cars) { const v = G.R.cars.get(c); if (v) { if (v.rider && c.driver === 'nobody') v.rider.mesh.visible = false; if (c.garda && !c.ownLamps) dressGarda(v, c); } }
    story.reset(); each('reset'); emit('start');
  }

  // ---------------------------------------------------------------- every frame
  const far = c => { if (c === car) return false; const h = here(), D = HIDE + (car && car.alt || 0) * 1.7; return Math.abs(c.x - h.x) > D || Math.abs(c.y - h.y) > D || dist(c, h) > D; };   // (further from up in the air)
  function update(dt) {
    t += dt; if (slow > 0) slow -= dt;
    ctl.aim = !busy() && !down && (held.aim || padHeld.aim); ctl.fire = !busy() && !down && (held.fire || padHeld.fire);
    if (onFoot() && !down && !busy()) { if (ctl.melee || ctl.fireHit) { if (!first('attack', ctl)) dig(); } if (ctl.jump && !first('jump') && me.state === 'walk' && !(me.jump > 0) && !inside) me.jump = 0.6; }
    if (down) { down.t -= dt; if (down.t <= 0) backUp(); }
    if (car) { car.idleT = 0; } else walk(dt);
    for (const c of G.cars) {
      const still = !c.ai && !c.copOn && c !== car;
      if (still && Math.abs(c.vx) + Math.abs(c.vy) < 4 && Math.abs(c.speed) < 4 && !(c.sunk > 0) && !(c.fall > 0)) { c.vx = c.vy = c.speed = 0; c.pvx = c.pvy = 0; c.braking = c.gas = false; continue; }
      const inp = c === car ? down || c.gasOff || busy() ? { ...STOP, down: c.speed > 20, hand: true } : first('drive', c, dt) || E.humanInput(c) : c.dead || still ? STOP : c.copOn ? copDrive(c, dt) : c.ai(c, dt);
      if (c === car && c.hp <= 0) inp.boost = false;
      if (!first('fly', c, inp, dt)) E.updateCar(c, inp, dt); if (still) { const k = Math.max(0, 1 - 2.2 * dt); c.vx *= k; c.vy *= k; c.speed *= k; }
      if (!inB(c.x, c.y)) { c.x = clamp(c.x, B[0] + 2, B[2] - 2); c.y = clamp(c.y, B[1] + 2, B[3] - 2); c.speed *= 0.3; c.vx *= -0.3; c.vy *= -0.3; c.pvx = c.vx; c.pvy = c.vy; if (c === car) edge(); }
      c.locT = (c.locT || 0) - 1; if (c.locT <= 0) { c.locT = c === car ? 3 : 9; locate(c); }
    }
    if (!down && car) car.gasOff = false;
    E.carCollisions(); for (const c of [...G.cars]) if (c.pvx !== undefined || c.vx || c.vy) wear(c, dt);
    // hit by a car
    if (onFoot() && me.state === 'walk' && !down) for (const c of G.cars) { const v = Math.hypot(c.vx, c.vy); if (v > 70 && !(c.sunk > 0) && !(me.z > 12) && Math.abs(c.x - me.x) < 80 && Math.abs(c.y - me.y) < 80 && E.carHits(c, me.x, me.y, 8) && (me.x - c.x) * c.vx + (me.y - c.y) * c.vy > 0) { hp -= v * 0.1; knock(Math.atan2(c.vy, c.vx) + rand(-0.3, 0.3), v * 0.9 + 60); sfx('thud'); sfx('scream', { g: 0.7 }); if (hp <= 0) flattened(); break; } }
    if (!down && hp < 100) hp = Math.min(100, hp + dt * (hp < 50 ? 2.2 : 0.7));
    for (const p of spares) if (!p.gone && dist(p, human()) > 1900) { p.gone = true; p.x = p.y = GONE; }
    guards(dt); each('update', dt); tidyT -= dt; if (tidyT <= 0) { tidyT = 0.8; tidy(); }
    const h = human(); if (h === foot && (foot.locT = (foot.locT || 0) - 1) <= 0) { foot.locT = 9; locate(foot); }
    if (h.rd < 900) { const v = T[h.idx].vil; if (v !== h.lastVillage) { if (v >= 0) HUD.place(VILLAGES[v].name, VILLAGES[v].tag); h.lastVillage = v; } }
    // the dabbers
    for (const p of TAPES) if (!save.tapes.includes(p.id) && Math.hypot(p.x - h.x, p.y - h.y) < (car ? 34 : 24)) { save.tapes.push(p.id); earn(50); HUD.note(save.tapes.length === TAPES.length ? 'EVERY LAST DABBER! FULL HOUSE! +€1000' : `BINGO DABBER ${save.tapes.length} OF ${TAPES.length}`, '#ff8ac8'); if (save.tapes.length === TAPES.length) earn(1000); keep(); }
    story.update(dt); siren(dt);
    for (const k in ctl) if (k !== 'aim' && k !== 'fire') ctl[k] = k === 'slot' ? 0 : false;
  }
  function draw(dt) {   // things that only show
    const on = Math.floor(t * 5) % 2; lampOn[0].color.set(stars ? on ? '#5a9bff' : '#0a1a4a' : '#24509a'); lampOn[1].color.set(stars ? on ? '#0a1a4a' : '#5a9bff' : '#24509a');
    each('draw', dt); const h = human(); TAPES.forEach((p, i) => { const m = tape3[i]; m.visible = !save.tapes.includes(p.id) && Math.hypot(p.x - h.x, p.y - h.y) < 1500; if (m.visible) { m.rotation.y = G.now * 0.002; m.position.y = groundH(p.x, p.y) + 18 + Math.sin(G.now * 0.003 + i) * 3; } });
    const L = G.state === 'race' && !down ? marks().filter(m => m.ring && Math.hypot(m.x - h.x, m.y - h.y) < 3000).slice(0, rings.length) : []; rings.forEach((m, i) => { const q = L[i]; m.visible = !!q && Math.hypot(q.x - h.x, q.y - h.y) < 3000; if (m.visible) { const r = (q.r || 42) * 0.8; m.position.set(q.x, groundH(q.x, q.y) + 20, q.y); m.scale.set(r, 1 + 0.12 * Math.sin(G.now * 0.004), r); m.material.color.set(q.col || '#ffd400'); m.material.opacity = 0.26 + 0.1 * Math.sin(G.now * 0.004); } });
  }
  // the siren: a two-tone on one oscillator, as loud as the nearest one is near
  let SR = null;
  function siren(dt) {
    const { AC, master } = E.sound(); if (!AC || AC.state !== 'running') return; const on = cops().filter(c => c.siren), d = on.length && G.state === 'race' ? Math.min(...on.map(c => dist(c, human()))) : 1e9, g = clamp(1 - d / 2300, 0, 1) ** 2 * 0.05;
    if (!SR) { if (g <= 0) return; const o = AC.createOscillator(), f = AC.createBiquadFilter(), a = AC.createGain(); o.type = 'sawtooth'; f.type = 'bandpass'; f.frequency.value = 1100; f.Q.value = 0.9; a.gain.value = 0; o.connect(f); f.connect(a); a.connect(master); o.start(); SR = { o, a }; }
    SR.a.gain.setTargetAtTime(down ? 0 : g, AC.currentTime, 0.1); SR.o.frequency.setTargetAtTime(760 + 420 * Math.sin(t * (d < 500 ? 9 : 3)), AC.currentTime, 0.02);
  }
  const quietSiren = () => { const { AC } = E.sound(); if (SR && AC) SR.a.gain.setTargetAtTime(0, AC.currentTime, 0.05); };

  // ---- the camera, on foot (in a car it's the racer's own chase camera)
  const V3 = new THREE.Vector3();
  function camera(dt, v) {
    if (G.state !== 'race' && G.state !== 'title') return false;
    if (G.state === 'title') { // round and round the village, slowly
      const p = VILLAGES[1], a = G.now * 0.00004, x = p.x + Math.cos(a) * 1050, y = p.y + Math.sin(a) * 1050; v.cam.position.set(x, groundH(x, y) + 330, y); v.cam.lookAt(p.x, groundH(p.x, p.y) + 30, p.y); lens(v, 55); E.skyFollow(v.cam); E.placeSun(p.x, p.y, 950); cam.x = x; cam.y = y; cam.yaw = a + Math.PI; return true;
    }
    if (car && R.craft?.view?.(dt, v)) { if (G.paused || down) quietSiren(); return true; }
    if (car) { cam.x = v.cam.position.x; cam.y = v.cam.position.z; cam.yaw = v.yaw ?? car.angle; if (G.paused || down) quietSiren(); return false; }
    if (G.paused) quietSiren();
    if (first('camera', dt, v)) return true;
    const px = me.x, py = me.y, gy = groundH(px, py) + (me.z || 0) * (me.state === 'walk' ? 1 : 0.6); if (!cam.init) { cam.init = true; cam.gx = px; cam.gy = gy; cam.gz = py; cam.d = 86; }
    const k = Math.min(1, dt * 14); cam.gx += (px - cam.gx) * k; cam.gz += (py - cam.gz) * k; cam.gy += (gy - cam.gy) * Math.min(1, dt * 9);
    const cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch); const D0 = cam.want.d; let d = D0; const side = cam.side = (cam.side ?? 9) + (cam.want.side - (cam.side ?? 9)) * Math.min(1, dt * 10); cam.fov = (cam.fov ?? 62) + (cam.want.fov - (cam.fov ?? 62)) * Math.min(1, dt * 10);
    for (let q = 14; q <= D0; q += 8) { const x = cam.gx - cy * cp * q, y = cam.gz - sy * cp * q; if (inBuilding(x, y, 7, true) && !(me.z > 24)) { d = Math.max(12, q - 10); break; } }
    cam.d += (d - cam.d) * Math.min(1, dt * (d < cam.d ? 18 : 4)); const X = cam.gx - cy * cp * cam.d - sy * side, Z = cam.gz - sy * cp * cam.d + cy * side, Y = Math.max(cam.gy + 31 + sp * cam.d, groundH(X, Z) + 9);
    v.cam.position.set(X, Y, Z); v.cam.lookAt(cam.gx + cy * 60 - sy * side, cam.gy + 31 - sp * 40, cam.gz + sy * 60 + cy * side); lens(v, cam.fov); E.skyFollow(v.cam); E.placeSun(px + cy * 250, py + sy * 250, 950); cam.x = X; cam.y = Z; return true;
  }
  function lens(v, fov) { const p = v.h > v.w; v.fov = fov + (p ? 14 : 0); v.cam.fov = v.fov; v.cam.aspect = v.w / v.h; v.cam.updateProjectionMatrix(); }
  // the mouse: click to look about, click again for a dig
  const gl = document.getElementById('gl'); let map = false;
  const locked = () => document.pointerLockElement === gl;
  addEventListener('mousedown', e => { if (G.state !== 'race' || G.paused || E.TOUCH() || e.target.closest?.('button,a,.overlay,.tb')) return; if (map) return; if (!locked()) { try { const p = gl.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (_) {} } else if (menu && menu.open) return; else if (e.button === 2) held.aim = true; else if (e.button === 0) { held.fire = true; ctl.fireHit = true; } });
  addEventListener('mouseup', e => { if (e.button === 2) held.aim = false; else if (e.button === 0) held.fire = false; }); addEventListener('blur', () => { held.aim = held.fire = false; });
  addEventListener('contextmenu', e => { if (G.state === 'race' && !G.paused) e.preventDefault(); }); addEventListener('wheel', e => { if (!locked() || G.state !== 'race' || G.paused) return; ctl[e.deltaY > 0 ? 'next' : 'prev'] = true; }, { passive: true });
  addEventListener('mousemove', e => { if (!locked() || G.state !== 'race' || G.paused || !onFoot()) return; cam.yaw += e.movementX * 0.0026; cam.pitch = clamp(cam.pitch + e.movementY * 0.002, -0.05, 0.9); lookT = t; });
  document.addEventListener('pointerlockchange', () => { if (!locked() && G.state === 'race' && !G.paused && !quietUnlock) E.onPress('p'); quietUnlock = false; });   // (Esc lets the mouse go, and the browser keeps that key to itself)
  let quietUnlock = false; const unlock = () => { if (locked()) { quietUnlock = true; document.exitPointerLock(); } };

  // ---------------------------------------------------------------- keys and buttons. True: dealt with here
  function key(k) {
    if (G.state === 'title') { if (k === 'enter' || k === '1') { if (!document.querySelector('#title button.sel') || k === '1') { E.startRace(false); return true; } return false; } return ['t', 'p', 'z', '2', 'o', 'c', 'g', 'k'].includes(k); }
    if (G.state !== 'race') return false;
    if (G.paused) { map = false; if (k === 'escape') { E.onPress('p'); return true; } return false; }
    if (k === 'escape') { if (map) map = false; else if (menu.open) menu.close(); else if (!first('back')) E.onPress('p'); return true; }
    if (k === 'p') { map = false; unlock(); quietSiren(); return false; }
    if (menu.open) return menu.key(k);
    if (k === 'tab' || k === 'm') { map = !map; return true; }
    if (k === 'f' || k === 'y') { if (!(k === 'y' && E.TOUCH() && story.press())) inOut(); return true; }
    if (k === 'code:Enter') return story.skip();
    if (first('key', k)) return true;
    if (onFoot()) { if (k === 'q' || k === 'h') { ctl.melee = true; return true; } if (k === ' ') { ctl.jump = true; return true; } if (k === 'c') { ctl.crouch = true; return true; } if (/^[0-9]$/.test(k)) { ctl.slot = +k || 10; return true; } if (k === 'r') return true; }
    if (k === 'e') { use(); return true; }
    if (car && k === 'r') { if (!down) toRoad(car, 'Back on the road'); return true; }
    if (car && k === 'q') { shout(); return true; }
    return false;
  }
  function shout() { if (car.bubble) return; car.bubble = { text: who.yock, t: 2.8 }; car.arm = 2.8; E.say(who.yock, who.pitch); }
  function use() { if (busy() || down) return; if (map && first('book')) return; ctl.use = true; story.press() || first('use'); }   // E, A or the USE button: whatever's in front of him
  const PB = [];
  function pad(hit, P, dx = 0, dy = 0) {   // the controller, while he's out and about
    const g = P && E.padOf(P), std = g && g.mapping === 'standard', was = PB[P ? P.slot : 0] || [], bt = std ? g.buttons.map(b => b.pressed || b.value > 0.4) : [], down1 = i => bt[i] && !was[i]; PB[P ? P.slot : 0] = bt;
    if (menu.open) { menu.pad(hit, dx, dy); return; } if (hit('pause')) return;
    if (std && onFoot()) { padHeld.aim = bt[6]; padHeld.fire = bt[7]; if (down1(7)) ctl.fireHit = true; if (down1(4)) ctl.prev = true; if (down1(5)) ctl.next = true; if (down1(10)) ctl.crouch = true; if (first('pad', hit, down1, dx, dy)) return; if (hit('yock')) inOut(); if (hit('reset')) map = !map; if (hit('horn')) ctl.jump = true; if (hit('brake')) ctl.melee = true; if (hit('gas')) use(); return; }
    if (std) padHeld.aim = padHeld.fire = false; if (first('pad', hit, down1, dx, dy)) return;
    if (hit('yock')) inOut(); if (hit('reset')) map = !map; if (hit('mute')) return;
    if (hit('gas') && (onFoot() || Math.abs(car.speed) < 30)) use(); if (hit('horn')) { if (onFoot()) ctl.melee = true; else return 'horn'; } if (hit('brake') && onFoot()) ctl.melee = true; if (hit('drift') && onFoot()) ctl.jump = true;
  }
  // a pedestrian's been hit: by whom?
  function hit(p, c, sp) { if (c !== car || p.cast) return;   // (whoever's waiting on him has seen worse)
    p.hits = 0; save.knocked++; crime(p.kind === 'garda' ? 3 : 0.6, 'Somebody rang the guards'); scare(c, 420); }
  const live = n => { const h = here(), l = G.cars.filter(c => (c === car || ((c.ai || c.copOn) && !c.dead)) && dist(c, h) < (n ? 1500 : 2600)); if (!n) return l; return l.sort((a, b) => dist(a, h) - dist(b, h)).slice(0, n); };

  // ---------------------------------------------------------------- what the modules use to hurt people, and to be told about it
  // o: { by: a car, a ped or foot, kind: 'fist', 'hurl', 'spud', 'fire', 'bang'..., a: which way they go, v: how fast }
  function hurtPlayer(n, o = {}) { if (down || R.god) return; emit('hurt', n, o); const s = Math.min(armour, n * 0.7); armour -= s; hp -= n - s; if (o.v && me.state === 'walk' && onFoot()) knock(o.a || 0, o.v); if (hp <= 0) { hp = 0; flattened(); } }
  const TOUGH = { garda: 70, granny: 35, priest: 45, lad: 55, farmer: 75 };
  function hurtPed(p, n, o = {}) {   // true: that's them on the ground. Nobody dies in this: they lie there and then get up (or an ambulance comes)
    if (p.me) { hurtPlayer(n, o); return false; } if (p.gone || p.state !== 'walk') return false; if (p.hp === undefined || p.hp <= 0) p.hp = p.maxHp || TOUGH[p.kind] || 50; p.hp -= n; p.hitBy = o.by || foot; emit('pedHurt', p, n, o); if (p.hp > 0) return false;
    const a = o.a ?? Math.atan2(p.y - foot.y, p.x - foot.x), v = o.v || 95; Object.assign(p, { hp: 0, state: 'fly', vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: 150 + v * 0.5, z: 1, spin: rand(-7, 7), swing: 0, up: 0 }); if ((o.by || foot) === foot || o.by === car) save.knocked++; emit('pedDown', p, o); return true;
  }
  function hurtCar(c, n, o = {}) { if (c.dead) return; c.hp -= n; emit('carHurt', c, n, o); }
  function moveTo(x, y, face) { if (car) leave(true); foot.x = me.x = x; foot.y = me.y = y; foot.vx = foot.vy = foot.speed = 0; me.gone = false; me.z = 0; if (face !== undefined) { foot.angle = me.face = cam.yaw = face; } cam.init = false; locate(foot, true); }
  const marks = () => story.marks().concat(every('marks'));
  // a made-up noise: { type: 'square', f0, f1 (slides to), t (seconds), g, noise: true (hiss instead, through a filter at f0..f1) }, heard from x, y if given
  let hiss = null; function synth(o, x, y) {
    const { AC, master, muted } = E.sound(); if (!AC || AC.state !== 'running' || muted) return; const h = human(), g = (o.g ?? 0.15) * (x === undefined ? 1 : clamp(1 - Math.hypot(x - h.x, y - h.y) / 1500, 0, 1) ** 2); if (g < 0.002) return;
    const t0 = AC.currentTime + (o.at || 0), a = AC.createGain(), T = o.t || 0.2; a.gain.setValueAtTime(0.0001, t0); a.gain.linearRampToValueAtTime(g, t0 + Math.min(0.01, T / 4)); a.gain.exponentialRampToValueAtTime(0.0001, t0 + T); a.connect(master); let s;
    if (o.noise) { if (!hiss) { hiss = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } s = AC.createBufferSource(); s.buffer = hiss; s.loop = true; const f = AC.createBiquadFilter(); f.type = o.filter || 'lowpass'; f.frequency.setValueAtTime(o.f0 || 1200, t0); f.frequency.exponentialRampToValueAtTime(o.f1 || o.f0 || 1200, t0 + T); s.connect(f); f.connect(a); }
    else { s = AC.createOscillator(); s.type = o.type || 'square'; s.frequency.setValueAtTime(o.f0 || 440, t0); s.frequency.exponentialRampToValueAtTime(o.f1 || o.f0 || 440, t0 + T); s.connect(a); } s.start(t0); s.stop(t0 + T + 0.03);
  }

  const R = { INSIDE, outdoors, on, emit, slot, ctl, clock, here, busy, use, marks, first, hurtPlayer, hurtPed, hurtCar, moveTo, synth, step, pushOut, knock, bang, locate, inB, sendHome, scare, floor: (x, y) => first('floor', x, y) || 0, get inside() { return inside; }, set inside(v) { inside = v; }, get armour() { return armour; }, set armour(v) { armour = clamp(v, 0, 100); }, set wind(v) { wind = v; }, get menu() { return menu; }, get mods() { return mods; }, get spares() { return spares; }, inBuilding, inRiver, roadEdge, onSide, pick, rand, clamp, lerp, wrapA, groundH, THREE, scene, sfx, puff, addText,
    E, G, S, KMH: 0.19, T, N, ND, graph, PLACES, TAPES, save, keep, dist, SPEC, spawn, scrap, fit, putOnRoad, follow, ahead, enter, leave, toRoad, kerb, at, earn, crime, clearHeat, inOut, turf, edge, dig, start, update, draw, camera, far, live, hit, key, pad, trafficDrive, offstage, seenByCam, cam, laneOf,
    get car() { return car; }, get foot() { return foot; }, get me() { return me; }, get officers() { return officers; }, human, onFoot, nearestCar, get hp() { return hp; }, set hp(v) { hp = v; }, get wind() { return wind; }, get stars() { return stars; }, get heat() { return heat; }, get unseen() { return unseen; }, get down() { return down; }, get getting() { return gettingT; }, headStart(s) { copT = s; }, get map() { return map; }, set map(v) { map = v; }, get t() { return t; },
    get HUD() { return HUD; }, get story() { return story; }, wipe() { Object.assign(save, blank()); keep(); }, flattened, lifted, unlock, hud: () => HUD.draw() };
  HUD = makeRoamHUD(R); story = makeStory(R); menu = makeRoamMenu(R);
  for (const [k, make] of Object.entries({ places: makePlaces, clock2: makeClock, moves: makeMoves, combat: makeCombat, craft: makeCraft, interiors: makeInteriors, economy: makeEconomy, garda: makeGarda, world: makeWorld, activities: makeActivities })) { const m = make(R) || {}; R[k] = m; mods.push(m); }   // (so R.combat, R.interiors... are what those hand back)
  return R;
}
