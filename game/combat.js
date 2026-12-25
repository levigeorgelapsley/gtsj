// Weapons and fighting. What Dezzie can lay his hands on, how he aims it, what flies out of it and what that does to people, cars and
// walls; and the people who take exception. Most of them huff and get up; who doesn't is game/gore.js's business.
// The models, splats, smoke and sparks are in game/combat-gear.js. Heights here are the world's own (ground included), except where it says.
import { makeGear } from './combat-gear.js';
import { GUNS, RAYS, HELD, CRIES, THUD } from './gore-gear.js';   // (the serious ones: game/gore.js sees to what they do)

// price: what a shop asks. ammo: how many come with it (and with a top-up at ammoPrice). most: all he can carry
export const WEAPONS = [
  { id: 'fists', name: 'FISTS', note: 'Seventy years in the making', price: 0, ammo: 0, ammoPrice: 0, slot: 1, melee: true, reach: 38, dmg: [16, 16, 30], cd: 0.34 },
  { id: 'hurl', name: 'HURL', note: 'Swing it, or aim and smack a sliotar', price: 45, ammo: 12, ammoPrice: 6, most: 60, slot: 2, melee: true, reach: 48, dmg: [28, 28, 42], cd: 0.5, shot: 'sliotar', rate: 0.75 },
  { id: 'pan', name: 'FRYING PAN', note: 'Bong. Hold it up and things bounce off it', price: 30, ammo: 0, ammoPrice: 0, slot: 3, melee: true, reach: 42, dmg: [26, 26, 44], cd: 0.55 },
  { id: 'spud', name: 'SPUD GUN', note: 'A drainpipe, hairspray and Kerr\'s Pinks', price: 120, ammo: 40, ammoPrice: 15, most: 200, slot: 4, shot: 'spud', rate: 0.27, auto: true, gun: true },
  { id: 'slurry', name: 'SLURRY GUN', note: 'Sprays. Slows them down. Ruins a good coat', price: 220, ammo: 120, ammoPrice: 20, most: 480, slot: 5, shot: 'blob', rate: 0.055, auto: true, gun: true },
  { id: 'eggs', name: 'EGGS', note: 'Free range. Best before March', price: 6, ammo: 12, ammoPrice: 6, most: 72, slot: 6, shot: 'egg', rate: 0.42, thrown: true },
  { id: 'rocket', name: 'FIREWORKS', note: 'From a man in a van. Stand well back', price: 260, ammo: 4, ammoPrice: 60, most: 24, slot: 7, shot: 'rocket', rate: 1.0, gun: true },
  { id: 'flour', name: 'BAG OF FLOUR', note: 'Nobody can see a thing in it', price: 12, ammo: 3, ammoPrice: 12, most: 15, slot: 8, shot: 'flour', rate: 0.8, thrown: true },
  { id: 'silage', name: 'SILAGE BOMB', note: 'Clears a street. Clears a parish', price: 40, ammo: 3, ammoPrice: 35, most: 15, slot: 9, shot: 'silage', rate: 0.9, thrown: true },
  ...GUNS,
];
// what's in the air. v: speed, g: how fast it drops, r: how big, col: the mess it makes
const SHOT = {
  egg: { v: 640, g: 430, r: 2, dmg: 5, col: '#f3c01c', size: 8.5 }, spud: { v: 980, g: 230, r: 2, dmg: 21, col: '#e6d3a0', size: 6.5, car: 5 }, sliotar: { v: 1080, g: 280, r: 2, dmg: 36, car: 7, bounce: 2 },
  blob: { v: 520, g: 480, r: 3, dmg: 1.6, col: '#4d3512', size: 9 }, rocket: { v: 760, g: 0, r: 2.5, dmg: 34, life: 1.7 }, flour: { v: 480, g: 560, r: 4, dmg: 7 }, silage: { v: 450, g: 560, r: 4, dmg: 12, bounce: 1 }, ...RAYS,
};
const ALIAS = { fist: 'fists', stick: 'hurl', blackthorn: 'hurl', fryingpan: 'pan', spudgun: 'spud', slurrygun: 'slurry', egg: 'eggs', scone: 'eggs', scones: 'eggs', firework: 'rocket', fireworks: 'rocket', bomb: 'silage', sliotar: 'hurl' };
const SAY = {
  fists: ['Ow! Ye oul\' goat!', 'Me good ear!', 'What was that for?!', 'I\'m tellin\' the priest!', 'Holy God, Dezzie!'], hurl: ['That\'s a FOUL, ref!', 'Me shin!', 'Straight red, that!', 'Right on the funny bone!'], pan: ['Me head\'s ringin\'!', 'Is that bacon I smell?', 'BONG, says he!'],
  spud: ['I\'ve a spud in me eye!', 'That\'s good food!', 'Is that a Kerr\'s Pink?!', 'I had me dinner!'], slurry: ['Me GOOD coat!', 'It\'s in me mouth!', 'The SMELL!', 'I\'d only washed!', 'Ye dirty article!'], eggs: ['Me hair!', 'That\'s free range!', 'I only got this dry cleaned!', 'Egg! On ME!'],
  rocket: ['Me eyebrows!', 'It\'s not even Halloween!', 'Sweet divine!'], flour: ['I can\'t see!', 'I look like a scone!', '*COUGH* *COUGH*'], silage: ['Holy God, the SMELL!', 'I\'m goin\' to boke!', '*BOKE*', 'Who opened the pit?!'],
  square: ['Right. C\'mere to me, you.', 'Put them up, Rodgers!', 'I\'ll flatten ye!', 'Ye picked the wrong man!', 'Hold me coat!', 'I boxed for Raphoe!'], join: ['Leave him alone!', 'Pick on somebody yer own age!', 'I\'m in! What\'s it about?', 'FIGHT! FIGHT!'], enough: ['Enough! Enough!', 'I\'ve a bad back!', 'Ye win, ye win!', 'I\'m too oul\' for this!'],
  ring: ['Hello? GUARDS?', 'Is that Lifford? It\'s Dezzie again.', 'Come quick, he\'s at it again!'], hang: ['Nobody! I\'m ringin\' nobody!', 'Wrong number! Bye bye bye bye.'], won: ['And stay down!', 'That\'s for me hedge!', 'Will ye have another?'], where: ['Aye, run! RUN!', 'Come back here, ye coward!', 'I know where ye live!'],
  car: ['Me paintwork!', 'Who threw that?!', 'I\'m only after washin\' it!', 'That\'s comin\' outta yer pension!'], mine: ['That\'s me own medicine...', 'Oh, that\'s ripe.', 'God, that\'s rotten.'], ...CRIES,
};
const WORDS = { fists: ['THUMP', 'SKELP!', 'WALLOP!'], hurl: ['CLASH!', 'CLATTER!', 'OVER THE BAR!'], pan: ['BONG', 'BONG!', 'BOOOONG!'], ...THUD };
const BRAVE = { farmer: 0.75, lad: 0.7, man: 0.42, woman: 0.2, granny: 0.22, priest: 0.08 }, PACE = { farmer: 92, lad: 112, granny: 58, priest: 80, woman: 100 };

export function makeCombat(R) {
  const { E, G, THREE, scene, ctl, clamp, lerp, rand, pick, wrapA, groundH } = R, W = {}; for (const w of WEAPONS) W[w.id] = w;
  const gear = makeGear({ THREE, scene, groundH }); R.fx?.takeOver(gear);   // (its smoke and sparks go through game/fx.js)
  const { smoke, spark } = gear, idOf = id => W[id] ? id : ALIAS[id] || null, hyp = Math.hypot, eye = () => E.VIEWS[0].cam;
  const DEF = { have: { fists: 0 }, cur: 'fists', tips: 0, cartip: 0 }; let SV = R.slot('combat', DEF);

  // ---------------------------------------------------------------- what he has
  const has = id => { id = idOf(id); return !!id && SV.have[id] !== undefined; }, current = () => SV.cur, me = () => R.me, ammo = () => SV.have[SV.cur] || 0;
  let stripT = 0, tip = 0, cd = 0, empties = 0;
  function give(id, n) {   // true if it did him any good
    id = idOf(id); const w = W[id]; if (!w) return false; const had = has(id), was = SV.have[id] || 0, now = w.most ? Math.min(w.most, was + (n ?? w.ammo)) : 0; if (had && now === was) return false;
    SV.have[id] = now; if (!had) { SV.cur = id; stripT = 2.4; if (SV.tips < 4) { SV.tips++; tip = 9; } } R.keep(); return true;
  }
  function choose(id) { id = idOf(id); if (!has(id)) return false; if (SV.cur !== id) { SV.cur = id; combo = 0; cd = Math.max(cd, 0.15); pend = null; R.sfx('tick', { g: 0.7 }); } stripT = 2; return true; }
  const holster = () => { SV.cur = 'fists'; pend = null; }, owned = () => WEAPONS.filter(w => SV.have[w.id] !== undefined);
  function strip() { const some = owned().length > 1; SV.have = { fists: 0 }; SV.cur = 'fists'; pend = null; if (some) R.HUD.note('The guards took yer weapons off ye', '#8fb8ff'); R.keep(); return some; }
  function cycle(d) { const l = owned(), i = l.findIndex(w => w.id === SV.cur); if (l.length > 1) choose(l[(i + d + l.length) % l.length].id); else stripT = 2; }

  // ---------------------------------------------------------------- what's in the way of a line from one point to another. The answer's in HIT
  const CELL = 256; let grid = null; const cellOf = (x, y) => (Math.floor(x / CELL) + 2000) * 5000 + Math.floor(y / CELL) + 2000;
  let many = 0;   // (each square worked out the first time something flies through it)
  function lay(x, y) { if (!grid || many !== E.buildings.length || grid.size > 900) { grid = new Map(); many = E.buildings.length; } const k = cellOf(x, y); let l = grid.get(k); if (l) return l; const s = new Set(), i = Math.floor(x / CELL) * CELL, j = Math.floor(y / CELL) * CELL; for (const u of [0, CELL]) for (const v of [0, CELL]) { for (const b of E.bldsBy(i + u, j + v)) s.add(b); for (const t of E.treesBy(i + u, j + v)) s.add(t); } grid.set(k, l = [...s]); return l; }
  const under = c => (c.boat || c.air) && c.zz !== undefined ? c.zz : groundH(c.x, c.y) + (c.alt || 0);   // (the bottom of a car, or of a boat, which isn't on the bed of the Foyle)
  const HIT = { t: 1, kind: null, it: null, nx: 0, nh: 1, ny: 0 }, NONE = [], P1 = { x: 0, y: 0 };
  function slab(x, y, h, dx, dy, dh, bx, by, a, hw, hd, lo, hi, kind, it) {   // a box turned by a
    const c = Math.cos(a), s = Math.sin(a), X = x - bx, Y = y - by, px = X * c + Y * s, py = -X * s + Y * c, vx = dx * c + dy * s, vy = -dx * s + dy * c; let t0 = 0, t1 = HIT.t, ax = -1, sg = 0;
    for (let k = 0; k < 3; k++) { const p = k === 0 ? px : k === 1 ? py : h, v = k === 0 ? vx : k === 1 ? vy : dh, a0 = k === 0 ? -hw : k === 1 ? -hd : lo, a1 = k === 0 ? hw : k === 1 ? hd : hi; if (Math.abs(v) < 1e-6) { if (p < a0 || p > a1) return; continue; } let u = (a0 - p) / v, w = (a1 - p) / v, q = -1; if (u > w) { const z = u; u = w; w = z; q = 1; } if (u > t0) { t0 = u; ax = k; sg = q; } if (w < t1) t1 = w; if (t0 > t1) return; }
    if (ax < 0) return;   // (it started inside: let it out)
    HIT.t = t0; HIT.kind = kind; HIT.it = it; HIT.nx = ax === 0 ? sg * c : ax === 1 ? -sg * s : 0; HIT.ny = ax === 0 ? sg * s : ax === 1 ? sg * c : 0; HIT.nh = ax === 2 ? sg : 0;
  }
  function round(x, y, h, dx, dy, dh, o, r, lo, hi, kind) {   // an upright post
    const X = o.x - x, Y = o.y - y, L = dx * dx + dy * dy, m = L > 1e-6 ? clamp((X * dx + Y * dy) / L, 0, 1) : 0, d2 = (X - dx * m) ** 2 + (Y - dy * m) ** 2; if (d2 > r * r) return; const t = Math.max(0, m - Math.sqrt((r * r - d2) / Math.max(L, 1e-6))); if (t >= HIT.t) return; const H = h + dh * t; if (H < lo || H > hi) return;
    HIT.t = t; HIT.kind = kind; HIT.it = o; const nx = x + dx * t - o.x, ny = y + dy * t - o.y, l = hyp(nx, ny) || 1; HIT.nx = nx / l; HIT.ny = ny / l; HIT.nh = 0;
  }
  function trace(x, y, h, x1, y1, h1, owner, rad = 0) {   // short lines, up to 160 or so
    const dx = x1 - x, dy = y1 - y, dh = h1 - h, mx = (x + x1) / 2, my = (y + y1) / 2, L = hyp(dx, dy) / 2; HIT.t = 1; HIT.kind = null; HIT.it = null;
    const mine = owner === R.foot || owner === me();
    if (x < R.INSIDE) for (const o of lay(mx, my)) { if (o.w !== undefined) { const g = o.g0 ??= o.base ?? groundH(o.x, o.y); slab(x, y, h, dx, dy, dh, o.x, o.y, o.a, o.w / 2 + rad, o.h / 2 + rad, g - 60, o.top !== undefined ? o.top + rad : g + (o.shed ? 48 : o.church ? 96 : 12 + (o.levels ?? 1) * 34) + rad, 'wall', o); } else round(x, y, h, dx, dy, dh, o, o.r * 0.2 + rad, -1e4, groundH(o.x, o.y) + 70, 'tree'); }
    else if (R.interiors?.room) { const K = R.interiors.room; for (const s of K.solids) slab(x, y, h, dx, dy, dh, K.ox + s.x, K.oy + s.y, s.a, s.hw + rad, s.hh + rad, -1, (s.top ?? 22) + rad, 'wall', s); const w = K.w / 2 - rad, d = K.d / 2 - rad; for (const [n0, n1, w0, p, v] of [[-1, 0, w, x - K.ox, dx], [1, 0, w, K.ox - x, -dx], [0, -1, d, y - K.oy, dy], [0, 1, d, K.oy - y, -dy]]) { const t = v > 1e-6 ? Math.max(0, (w0 - p) / v) : 2; if (t < HIT.t) { HIT.t = t; HIT.kind = 'wall'; HIT.it = null; HIT.nx = n0; HIT.ny = n1; HIT.nh = 0; } } }   // (over the counter's all right, through it isn't)
    else { P1.x = x1; P1.y = y1; R.step(P1, 0, 0, 2); const ex = P1.x - x1, ey = P1.y - y1, l = hyp(ex, ey); if (l > 0.3 && h1 < groundH(x1, y1) + 60) { HIT.t = 0.9; HIT.kind = 'wall'; HIT.nx = ex / l; HIT.ny = ey / l; HIT.nh = 0; } }   // (indoors the walls are game/interiors.js's)
    for (const c of G.cars) { if (c === owner || mine && c === R.car || c.sunk > 0) continue; const r = L + 60; if (Math.abs(c.x - mx) > r || Math.abs(c.y - my) > r) continue; const g = under(c); slab(x, y, h, dx, dy, dh, c.x, c.y, c.angle, c.len / 2 + rad, c.wid / 2 + rad, g, g + (c.bike ? 22 : c.type === 'tractor' || c.type === 'van' ? 33 : 24) + rad, 'car', c); }
    for (const p of G.peds) { if (p.gone || p === owner || p.me && mine) continue; const r = L + 12; if (Math.abs(p.x - mx) > r || Math.abs(p.y - my) > r) continue; const g = groundH(p.x, p.y) + (p.z || 0); round(x, y, h, dx, dy, dh, p, 7.5 + rad, g - 2, g + (p.state === 'down' ? 9 : p === me() && R.moves?.crouched ? 20 : 31) + rad, 'ped'); }
    for (const s of G.sheep) if (Math.abs(s.x - mx) < L + 14 && Math.abs(s.y - my) < L + 14) { const g = groundH(s.x, s.y); round(x, y, h, dx, dy, dh, s, 10 + rad, g, g + 20, 'sheep'); } for (const s of G.cows) if (Math.abs(s.x - mx) < L + 24 && Math.abs(s.y - my) < L + 24) { const g = groundH(s.x, s.y); round(x, y, h, dx, dy, dh, s, 18 + rad, g, g + 30, 'cow'); }
    const u = HIT.t, gx = x + dx * u, gy = y + dy * u, gh = h + dh * u, g1 = groundH(gx, gy) + rad * 0.5; if (gh < g1) { const g0 = groundH(x, y) + rad * 0.5, a = Math.max(0, h - g0), b = g1 - gh, t = u * a / Math.max(a + b, 1e-4); HIT.t = t; HIT.kind = 'ground'; HIT.it = null; const e = 5, nx = groundH(gx - e, gy) - groundH(gx + e, gy), ny = groundH(gx, gy - e) - groundH(gx, gy + e), l = hyp(nx, 10, ny); HIT.nx = nx / l; HIT.ny = ny / l; HIT.nh = 10 / l; }
    return !!HIT.kind;
  }

  // ---------------------------------------------------------------- aiming. The camera pulls in over his shoulder; a mouse puts the crosshair where it likes, a thumb gets a hand from whoever's nearest it
  const A = { on: false, x: 0, y: 0, h: 0, it: null, far: false }, O = new THREE.Vector3(), D = new THREE.Vector3();
  let yawW = 0, pitchW = 0, touchAim = false, touchFire = false, lock = null, flick = 0, sx = 0, sy = -0.12, mouseT = -9, recoil = 0, lastIn = { f: 0, r: 0 };
  const padOn = () => E.pads.some(p => p.used && E.padOf(p)), soft = () => E.TOUCH() || (padOn() && R.t - mouseT > 1.5);
  addEventListener('mousemove', e => {
    if (!document.pointerLockElement || G.state !== 'race' || G.paused || R.busy()) return; mouseT = R.t;
    if (R.car) { sx = clamp(sx + e.movementX / (G.W || 1000) * 2, -0.95, 0.95); sy = clamp(sy + e.movementY / (G.H || 600) * 2, -0.8, 0.8); } else if (A.on) { const k = R.gore?.sens ?? 1; yawW += e.movementX * 0.0016 * k; pitchW = clamp(pitchW + e.movementY * 0.0013 * k, -0.6, 0.9); }
  });
  function stick() { if (wheel) return [0, 0]; for (const P of E.pads) { const g = E.padOf(P); if (g && g.mapping === 'standard') { const z = v => Math.abs(v) < 0.18 ? 0 : v; return [z(g.axes[2] || 0), z(g.axes[3] || 0)]; } } return [0, 0]; }
  // what the camera sees through the crosshair (at X, Y, -1 to 1 each way): goes into A
  function look(X, Y, reach = 1100) {
    const c = eye(); O.copy(c.position); D.set(X, Y, 0.5).unproject(c).sub(O).normalize(); const h = R.human(); let u = Math.max(0, (h.x - O.x) * D.x + (h.y - O.z) * D.z) + 4; A.it = null; A.far = false;   // (from level with him, not from the camera: never what's behind him)
    for (; u < reach; u += 150) { const v = u + 150; if (trace(O.x + D.x * u, O.z + D.z * u, O.y + D.y * u, O.x + D.x * v, O.z + D.z * v, O.y + D.y * v, R.foot)) { const q = u + 150 * HIT.t; A.x = O.x + D.x * q; A.y = O.z + D.z * q; A.h = O.y + D.y * q; A.it = HIT.kind === 'ped' || HIT.kind === 'car' ? HIT.it : null; return; } }
    A.x = O.x + D.x * reach; A.y = O.z + D.z * reach; A.h = O.y + D.y * reach; A.far = true;
  }
  const chest = p => groundH(p.x, p.y) + (p.z || 0) + (p.state === 'down' ? 5 : 20);
  const angry = p => fights.get(p)?.tgt === R.foot || p.kind === 'garda' && R.stars > 0;
  // whoever's nearest the way he's facing. cone: how far off that they can be
  function nearest(yaw, reach, cone, not) {
    const h = R.human(); let best = null, bs = 1e9; for (const p of G.peds) { if (p.me || p.gone || p === not || p.state !== 'walk' || Math.abs(p.x - h.x) > reach || Math.abs(p.y - h.y) > reach) continue; const d = hyp(p.x - h.x, p.y - h.y), a = Math.abs(wrapA(Math.atan2(p.y - h.y, p.x - h.x) - yaw)); if (d > reach || a > cone + 12 / Math.max(d, 20)) continue; const s = d * (0.6 + a * 2.2) * (angry(p) ? 0.35 : p.cast ? 2.5 : 1); if (s < bs && !blind(h, p)) { bs = s; best = p; } } return best;
  }
  const blind = (a, b) => { const n = Math.ceil(hyp(b.x - a.x, b.y - a.y) / 40); if (a.x > R.INSIDE) return false; for (let k = 1; k < n; k++) if (R.inBuilding(a.x + (b.x - a.x) * k / n, a.y + (b.y - a.y) * k / n, 0)) return true; return false; };
  function aiming(dt) {
    const w = W[SV.cur], ok = R.onFoot() && !R.down && !R.busy() && me().state === 'walk' && R.moves?.free !== false, on = ok && (ctl.aim || touchAim && E.TOUCH()), c = R.cam;
    if (on && !A.on) { yawW = c.yaw; pitchW = c.pitch * 0.6; lock = soft() ? nearest(c.yaw, 620, 0.75) : null; flick = 0; } if (!on && A.on) { c.want.d = 86; c.want.side = 9; c.want.fov = 62; lock = null; c.pitch = Math.max(c.pitch, -0.05); }
    A.on = on; if (!on) { if (c.pitch < -0.05) c.pitch = -0.05; return; }
    c.want.d = w.melee && !w.shot ? 64 : 44; c.want.side = w.melee && !w.shot ? 11 : 15; c.want.fov = w.melee && !w.shot ? 60 : 50;
    const [lx, ly] = stick(); if (soft()) {
      if (lock && (lock.gone || lock.state !== 'walk' || R.dist(lock, R.foot) > 700)) lock = nearest(yawW, 500, 0.6, lock); if (flick > 0) flick -= dt; if (Math.abs(lx) > 0.7 && flick <= 0) { const n = nearest(yawW + Math.sign(lx) * 0.55, 620, 0.5, lock); if (n) lock = n; flick = 0.4; }
      if (!lock && !lx && flick <= 0) { lock = nearest(yawW, 620, 0.3); flick = 0.3; }
      if (lock) { const f = R.foot, d = hyp(lock.x - f.x, lock.y - f.y), a = Math.atan2(lock.y - f.y, lock.x - f.x); yawW += wrapA(a - yawW) * Math.min(1, dt * 11); pitchW += (clamp(R.gore?.sens < 1 ? (groundH(f.x, f.y) + 27.5 - chest(lock)) / d : (groundH(f.x, f.y) + 31 - chest(lock)) / Math.max(d + 50, 60) * 1.05, -0.5, 0.6) - pitchW) * Math.min(1, dt * 9); } else { yawW += (lx * 2 + (E.TOUCH() ? E.touchSteer() * 1.7 : 0)) * dt; pitchW = clamp(pitchW + ly * 1.1 * dt, -0.6, 0.9); }
    }
    c.yaw = yawW; c.pitch = pitchW - recoil * 0.05; me().face = R.foot.angle = yawW + (w.melee ? 0 : 0.02);
  }

  // ---------------------------------------------------------------- what's in his hand (and in anybody's: p.item)
  const HV = new THREE.Vector3();
  function hand(p) {   // where his right hand is. people.js says, if it can; else worked out from the way he's standing
    const q = R.moves?.hand?.(p); if (q) return HV.set(q.x, q.y, q.z); const a = p.gearYaw ?? p.face ?? 0; let f = 0.08, e = 0.24; if (p.swing > 0) { if ((p.hand || 1) > 0) { const j = Math.sin(Math.min(1, (0.34 - p.swing) / 0.34) * Math.PI); f = 0.5 + 1.1 * j; e = 1.7 * (1 - j); } else { f = 0.55; e = 1.8; } }
    const fx = (0.27 * Math.sin(f) + 0.33 * Math.sin(f + e)) * 17.2, up = 24.1 - (0.27 * Math.cos(f) + 0.33 * Math.cos(f + e)) * 17.2, rt = 3.7, c = Math.cos(a), s = Math.sin(a); return HV.set(p.x + c * fx - s * rt, groundH(p.x, p.y) + (p.z || 0) + up, p.y + s * fx + c * rt);
  }
  const helds = Array.from({ length: 16 }, () => { const m = new THREE.Mesh(gear.models.pan, gear.mat); m.visible = false; m.castShadow = true; m.rotation.order = 'YZX'; scene.add(m); return m; });
  const ITEM = { hurl: 1, pan: 1, spud: 1, slurry: 1, eggs: 1, rocket: 1, flour: 1, silage: 1, ...HELD };
  function drawHeld(dt) {
    let n = 0; const h = R.here(); for (const p of G.peds) {
      const id = p.item; if (!id || !ITEM[id] || p.gone || n >= helds.length || Math.abs(p.x - h.x) > 1100 && !p.me || Math.abs(p.y - h.y) > 1100 && !p.me || p.state !== 'walk' || p.me && R.gore?.sens < 1) continue; if (p.me && (W[id].thrown || id === 'rocket') && (!(SV.have[id] > 0) || cd > W[id].rate * 0.45 && !pend)) continue;   // (just thrown it)
      const w = W[id], m = helds[n++]; const to = p.face ?? (hyp(p.mvx || 0, p.mvy || 0) > 8 ? Math.atan2(p.mvy, p.mvx) : p.gearYaw ?? 0); p.gearYaw = p.gearYaw === undefined ? to : p.gearYaw + wrapA(to - p.gearYaw) * Math.min(1, dt * 9); if (m.geometry !== gear.models[id]) m.geometry = gear.models[id]; const q = hand(p); m.position.copy(q); m.visible = true; m.scale.setScalar(w.gun ? 0.86 : 1);
      let pitch = w.melee ? 1.15 : w.gun ? -0.75 : 0.2, yaw = 0, roll = 0; const aim = p.pose === 'aim' || (p.me ? A.on : p.aimT > 0);
      if (w.melee) { if (p.swing > 0) { const t = clamp((0.34 - p.swing) / 0.3, 0, 1), e = t * t * (3 - 2 * t); if (p.over) { pitch = lerp(2.3, -0.5, e); } else { pitch = lerp(0.5, 0, e); yaw = lerp(1.7, -1.5, e); roll = -0.4; } } else if (aim) { pitch = id === 'pan' ? 1.35 : 0.95; yaw = id === 'pan' ? 0 : -0.5; roll = id === 'pan' ? 1.57 : 0.3; } }
      else if (aim || p.swing > 0) { pitch = p.me ? aimPitch : p.aimP || 0; if (w.thrown) pitch += 0.4; else if (p.me) m.position.x -= Math.cos(p.gearYaw) * Math.min(recoil, w.serious ? 0.5 : 9) * 3, m.position.z -= Math.sin(p.gearYaw) * Math.min(recoil, w.serious ? 0.5 : 9) * 3; }
      m.rotation.set(roll, -(p.gearYaw + yaw), pitch);
    }
    for (; n < helds.length; n++) helds[n].visible = false;
  }

  // ---------------------------------------------------------------- things in the air
  const SHOTS = Array.from({ length: 90 }, () => ({ on: false })); let nextP = 0, aimPitch = 0;
  function send(kind, x, y, h, vx, vy, vh, owner, id) { let p = null; for (let k = 0; k < SHOTS.length && !p; k++) { const q = SHOTS[nextP = (nextP + 1) % SHOTS.length]; if (!q.on) p = q; } p ||= SHOTS[nextP]; const s = SHOT[kind]; p.on = true; p.kind = kind; p.s = s; p.x = x; p.y = y; p.h = h; p.vx = vx; p.vy = vy; p.vh = vh; p.owner = owner; p.id = id; p.t = 0; p.life = s.life || 6; p.left = s.bounce || 0; p.spin = rand(-9, 9); p.fuse = 0; return p; }
  // the way to throw something so that it comes down on x, y, h. them: what it's meant for, if that's moving; from: what he's moving on
  const LV = { x: 0, y: 0, h: 0 };
  function lob(s, x, y, h, tx, ty, th, them, from) {
    const bx = from ? from.vx || 0 : 0, by = from ? from.vy || 0 : 0, mx = (them ? them.vx ?? them.mvx ?? 0 : 0) - bx, my = (them ? them.vy ?? them.mvy ?? 0 : 0) - by; let X = tx, Y = ty, th0 = 0, d = 1;
    for (let k = 0; k < 3; k++) { d = Math.max(4, hyp(X - x, Y - y)); const up = th - h, v2 = s.v * s.v, q = v2 * v2 - s.g * (s.g * d * d + 2 * up * v2); th0 = s.g <= 0 ? Math.atan2(up, d) : q > 0 ? Math.atan((v2 - Math.sqrt(q)) / (s.g * d)) : Math.min(0.72, Math.atan2(up, d) + 0.38); const tof = d / (s.v * Math.max(0.2, Math.cos(th0))); X = tx + mx * Math.min(tof, 1.6); Y = ty + my * Math.min(tof, 1.6); }
    d = Math.max(1e-3, hyp(X - x, Y - y)); const f = s.v * Math.cos(th0); LV.x = (X - x) / d * f + bx; LV.y = (Y - y) / d * f + by; LV.h = s.v * Math.sin(th0); return th0;
  }
  const NOISE = {
    spud(x, y) { R.synth({ noise: true, f0: 900, f1: 120, t: 0.16, g: 0.5 }, x, y); R.synth({ type: 'sine', f0: 210, f1: 60, t: 0.14, g: 0.45 }, x, y); }, slurry(x, y) { R.synth({ noise: true, filter: 'bandpass', f0: 700 + Math.random() * 300, f1: 320, t: 0.16, g: 0.16 }, x, y); },
    hurl(x, y) { R.synth({ type: 'triangle', f0: 900, f1: 420, t: 0.07, g: 0.5 }, x, y); R.synth({ noise: true, f0: 3200, f1: 700, t: 0.05, g: 0.35 }, x, y); }, rocket(x, y) { R.synth({ noise: true, filter: 'bandpass', f0: 700, f1: 4200, t: 0.9, g: 0.4 }, x, y); R.synth({ type: 'sawtooth', f0: 500, f1: 2600, t: 0.8, g: 0.06 }, x, y); }, whoosh(x, y) { R.synth({ noise: true, filter: 'bandpass', f0: 500, f1: 1700, t: 0.15, g: 0.2 }, x, y); },
    splat(x, y) { R.synth({ noise: true, f0: 1500, f1: 180, t: 0.13, g: 0.4 }, x, y); R.synth({ type: 'sine', f0: 300, f1: 90, t: 0.09, g: 0.25 }, x, y); }, bong(x, y, k = 1) { for (const [f, g] of [[392, 0.32], [833, 0.2], [1460, 0.12]]) R.synth({ type: 'sine', f0: f * k, f1: f * k * 0.985, t: 0.9, g }, x, y); }, thump(x, y) { R.synth({ type: 'sine', f0: 170, f1: 55, t: 0.12, g: 0.6 }, x, y); R.sfx('thud', { x, y, g: 0.75, rate: rand(0.9, 1.2) }); },
    crack(x, y) { R.synth({ type: 'square', f0: 700, f1: 240, t: 0.05, g: 0.25 }, x, y); }, empty() { R.synth({ type: 'square', f0: 190, f1: 150, t: 0.05, g: 0.12 }); }, poof(x, y) { R.synth({ noise: true, f0: 700, f1: 90, t: 0.45, g: 0.5 }, x, y); }, squelch(x, y) { R.synth({ type: 'sawtooth', f0: 95, f1: 48, t: 0.4, g: 0.25 }, x, y); }, got() { R.synth({ type: 'triangle', f0: 520, f1: 540, t: 0.09, g: 0.25 }); R.synth({ type: 'triangle', f0: 780, f1: 800, t: 0.16, g: 0.25, at: 0.08 }); },
    crackle(x, y) { for (let k = 0; k < 9; k++) R.synth({ noise: true, filter: 'highpass', f0: 3000, f1: 5000, t: 0.04, g: 0.3 * Math.random() + 0.05, at: 0.12 + Math.random() * 0.7 }, x, y); },
  };
  let slurryN = 0;
  // out it goes from x, y, h at LV
  function launch(id, x, y, h, owner) {
    if (SHOT[W[id].shot].ray) return R.gore.ray(id, x, y, h, owner, LV);
    const w = W[id], k = w.shot, wob = id === 'slurry' ? 0.05 : id === 'spud' ? 0.012 : 0.008, f = 1 + rand(-wob, wob); const p = send(k, x, y, h, LV.x * f - LV.y * rand(-wob, wob), LV.y * f + LV.x * rand(-wob, wob), LV.h * f + rand(-wob, wob) * 200, owner, id);
    const l = hyp(LV.x, LV.y, LV.h) || 1, ux = LV.x / l, uy = LV.y / l, uh = LV.h / l;
    if (id === 'spud') { NOISE.spud(x, y); for (let i = 0; i < 5; i++) smoke.add(x + ux * 6, h + uh * 6, y + uy * 6, ux * rand(40, 150) + rand(-14, 14), uh * 60 + rand(0, 20), uy * rand(40, 150) + rand(-14, 14), 2.5, 13, rand(0.3, 0.6), '#e8e6de', 0.6, 0, 3); spark.add(x + ux * 5, h + uh * 5, y + uy * 5, 0, 0, 0, 7, 0, 0.07, '#ffb040'); }
    else if (id === 'slurry') { if (slurryN++ % 3 === 0) NOISE.slurry(x, y); if (slurryN % 2) smoke.add(x + ux * 8, h + uh * 8, y + uy * 8, LV.x * 0.35, LV.h * 0.3, LV.y * 0.35, 3, 14, 0.5, '#6a5024', 0.42, 60, 1); }
    else if (id === 'rocket') { NOISE.rocket(x, y); for (let i = 0; i < 8; i++) smoke.add(x, h, y, -ux * rand(40, 140) + rand(-25, 25), rand(-5, 25), -uy * rand(40, 140) + rand(-25, 25), 4, 16, rand(0.6, 1.1), '#d8d4cc', 0.6, 0, 2.4); }
    else if (id === 'hurl') NOISE.hurl(x, y); else NOISE.whoosh(x, y);
    if (id !== 'slurry' || slurryN % 8 === 0) R.emit('shot', x, y, owner, id); return p;
  }
  // For anybody. from: { x, y, h (above the ground there, 24 if left out) }, angle, weapon's id, whose it is, how far up it points. False if that isn't something that fires
  function shoot(from, angle, id, owner = null, pitch = 0) {
    id = idOf(id) || 'spud'; const w = W[id]; if (!w.shot) return false; const s = SHOT[w.shot], c = Math.cos(pitch) * s.v; LV.x = Math.cos(angle) * c; LV.y = Math.sin(angle) * c; LV.h = Math.sin(pitch) * s.v; launch(id, from.x, from.y, groundH(from.x, from.y) + (from.h ?? 24), owner); return true;
  }
  // the same, but lobbed so that it lands on them
  function throwAt(p, id, them, miss = 0) { const h0 = 22, h = groundH(p.x, p.y) + h0, car = them.len > 20, w = W[id]; const pitch = lob(SHOT[w.shot], p.x, p.y, h, them.x + rand(-miss, miss), them.y + rand(-miss, miss), car ? groundH(them.x, them.y) + 14 : chest(them === R.foot ? me() : them), them, null); launch(id, p.x + LV.x * 0.012, p.y + LV.y * 0.012, h, p); p.aimP = pitch; p.aimPitch = w.thrown ? 0 : clamp(pitch, -0.6, 0.6); }

  function fly(dt) {
    for (const p of SHOTS) {
      if (!p.on) continue; p.t += dt; const s = p.s; if (p.kind === 'rocket') { const k = 1 + dt * 0.7, w = Math.sin(p.t * 17 + p.spin) * 26 * dt; p.vx = p.vx * k - p.vy * w * 0.02; p.vy = p.vy * k + p.vx * w * 0.02; p.vh = p.vh * k + Math.cos(p.t * 14 + p.spin) * 60 * dt; if (Math.random() < 0.9) { const l = 14 / hyp(p.vx, p.vy, p.vh); smoke.add(p.x - p.vx * l, p.h - p.vh * l, p.y - p.vy * l, rand(-9, 9), rand(0, 14), rand(-9, 9), 3, 11, rand(0.5, 0.9), '#d9d5cd', 0.5, 0, 1); for (let i = 0; i < 2; i++) spark.add(p.x - p.vx * l * 0.7, p.h - p.vh * l * 0.7, p.y - p.vy * l * 0.7, rand(-40, 40) - p.vx * 0.1, rand(-40, 40), rand(-40, 40) - p.vy * 0.1, rand(2, 4), 0, 0.3, i ? '#ffd060' : '#ff8a20', 1, 200); } }
      p.vh -= s.g * dt; if (p.fuse > 0 && (p.fuse -= dt) <= 0 || p.t > p.life) { land(p, null); continue; }
      const nx = p.x + p.vx * dt, ny = p.y + p.vy * dt, nh = p.h + p.vh * dt, L = hyp(nx - p.x, ny - p.y), n = Math.max(1, Math.ceil(L / 150)); let hit = false;
      for (let k = 0; k < n && !hit; k++) { const a = k / n, b = (k + 1) / n, x0 = p.x + (nx - p.x) * a, y0 = p.y + (ny - p.y) * a, h0 = p.h + (nh - p.h) * a; if (trace(x0, y0, h0, p.x + (nx - p.x) * b, p.y + (ny - p.y) * b, p.h + (nh - p.h) * b, p.owner, s.r)) { hit = true; const t = a + HIT.t * (b - a); p.x += (nx - p.x) * t; p.y += (ny - p.y) * t; p.h += (nh - p.h) * t; } }
      if (hit) land(p, HIT.kind); else { p.x = nx; p.y = ny; p.h = nh; if (R.inRiver(p.x, p.y, 0) && p.h < 1) { p.on = false; R.puff(p.x, p.y, 7, '#bfe3ff', 80, 4, 0.5, 300, 'drop'); R.sfx('splash', { x: p.x, y: p.y, g: 0.35 }); } }
    }
  }
  // it's arrived. HIT says at what (kind null: it went off by itself)
  function land(p, kind) {
    const it = kind ? HIT.it : null, { nx, nh, ny } = HIT, s = p.s, foe = p.owner && (p.owner === R.foot || p.owner === R.car || p.owner === me()) ? R.foot : p.owner, a = Math.atan2(p.vy, p.vx), sp = hyp(p.vx, p.vy);
    // up with the pan
    if (kind === 'ped' && it.me && SV.cur === 'pan' && A.on && p.kind !== 'blob' && Math.abs(wrapA(a + Math.PI - me().face)) < 1.1) { NOISE.bong(p.x, p.y, 1.2); R.addText(it.x, it.y, 'BONG!', '#ffe27a', 30, 0.9); const o = p.owner; p.owner = R.foot; p.t = 0; if (o && o.x !== undefined && !o.gone) { lob(s, p.x, p.y, p.h, o.x, o.y, chest(o), null, null); p.vx = LV.x; p.vy = LV.y; p.vh = LV.h; } else { p.vx *= -0.8; p.vy *= -0.8; } p.x += p.vx * 0.02; p.y += p.vy * 0.02; recoil = 1; return; }
    if (p.kind === 'rocket') { p.on = false; blast(p.x, p.y, p.h, foe, kind === 'ped' && !it.me ? it : null); return; }
    if (p.kind === 'flour' || p.kind === 'silage') {
      if (p.kind === 'silage' && p.left > 0 && kind && kind !== 'ped') { p.left--; const d = p.vx * nx + p.vy * ny + p.vh * nh; p.vx = (p.vx - 1.5 * d * nx) * 0.5; p.vy = (p.vy - 1.5 * d * ny) * 0.5; p.vh = (p.vh - 1.5 * d * nh) * 0.6; p.x += nx * 2; p.y += ny * 2; p.h += nh * 2; p.fuse = 0.55; NOISE.thump(p.x, p.y); return; }
      if (kind === 'ped') hurt(it, s.dmg, p.id, a, foe, 60); if (kind === 'car') soil(it, p, p.kind === 'flour' ? '#f4efe2' : '#6f7a2a', 15, foe); p.on = false; cloud(p.kind, p.x, p.y, p.h, foe); return;
    }
    if (kind === 'ped') {
      p.on = false; if (it.state !== 'walk') { splash(p, 0.6); return; } hurt(it, it.me ? s.dmg * 0.42 : s.dmg, p.id, a, foe, p.kind === 'sliotar' ? 150 : 100);
      if (s.col && (p.kind !== 'blob' || Math.random() < 0.3)) gear.splat(it.x + nx * 3.1, clamp(p.h, groundH(it.x, it.y) + 9, groundH(it.x, it.y) + 22), it.y + ny * 3.1, nx, 0.12, ny, p.kind === 'blob' ? 3.6 : 3.1, s.col, 13, it); splash(p, 1); if (p.kind === 'sliotar') { NOISE.crack(p.x, p.y); NOISE.thump(p.x, p.y); } else if (p.kind !== 'blob' || Math.random() < 0.2) NOISE.splat(p.x, p.y); if (it.me && s.col && p.kind !== 'spud') mess(s.col); return;
    }
    if (p.kind === 'sliotar') { NOISE.crack(p.x, p.y); if (kind === 'car') { bash(it, s.car, foe, p.x, p.y, a); } else if (kind === 'cow' || kind === 'sheep') beast(it, kind, a); if (p.left-- > 0 && sp > 90 && kind) { const d = p.vx * nx + p.vy * ny + p.vh * nh; p.vx = (p.vx - 1.7 * d * nx) * 0.62; p.vy = (p.vy - 1.7 * d * ny) * 0.62; p.vh = (p.vh - 1.7 * d * nh) * 0.62; p.x += nx; p.y += ny; p.h += nh; p.owner = null; } else p.on = false; return; }
    p.on = false; splash(p, 1); if (p.kind !== 'blob' || Math.random() < 0.12) NOISE.splat(p.x, p.y);
    if (kind === 'car') { soil(it, p, s.col, s.size * 0.8, foe); if (s.car) bash(it, it === R.car ? s.car * 0.55 : s.car, foe, p.x, p.y, a); } else if (kind === 'cow' || kind === 'sheep') beast(it, kind, a); else if (kind === 'wall') { if (p.kind !== 'blob' || Math.random() < 0.5) gear.splat(p.x + nx * 0.9, p.h, p.y + ny * 0.9, nx, nh, ny, s.size * rand(0.8, 1.2), s.col); } else if (kind === 'ground') { if (p.kind !== 'blob' || Math.random() < 0.45) gear.ground(p.x, p.y, s.size * rand(0.8, 1.25), s.col, p.kind === 'blob' ? 16 : 22); }
  }
  function splash(p, k) { const c = p.s.col; if (!c) return; const n = p.kind === 'blob' ? 1 : 7 * k, z = p.h - groundH(p.x, p.y); R.puff(p.x, p.y, n, c, 80, 2.6, 0.45, 520, 'drop', Math.max(1, z)); if (p.kind === 'egg') R.puff(p.x, p.y, 4, '#fbf3e2', 70, 2, 0.5, 420, 'straw', Math.max(1, z)); }
  function beast(b, kind, a) { if (kind === 'cow') { b.mooT = 1.5; b.wait = 0; R.sfx('cow', { x: b.x, y: b.y }); R.addText(b.x, b.y, 'MOOO?!', '#fff', 26, 1.2); } else if (b.state === 'walk') { b.state = 'fly'; b.vx = Math.cos(a) * 60; b.vy = Math.sin(a) * 60; b.vz = 170; b.z = 1; b.spin = 0; R.sfx('sheep', { x: b.x, y: b.y }); } }

  // ---- cars: dirtied, dented, blinded
  const dirty = [];   // { c, t }: can't see out
  function soil(c, p, col, size, foe) { gear.splat(p.x + HIT.nx * 0.5, p.h, p.y + HIT.ny * 0.5, HIT.nx, HIT.nh, HIT.ny, size, col, 26, c); if (Math.random() < (p.kind === 'blob' ? 0.16 : 0.75)) screen(c, p.kind === 'blob' ? 0.8 : 1.8); moan(c, foe); }
  function screen(c, t) { if (c === R.car) { mess('#6a5024'); return; } if (!c.ai && !c.copOn) return; let d = dirty.find(d => d.c === c); if (!d) dirty.push(d = { c, t: 0, k: rand(0, 6) }); d.t = Math.min(3.5, d.t + t); }
  function moan(c, foe) { if (c === R.car || c.moanT > R.t) return; c.moanT = R.t + 3; if (c.ai || c.copOn) { c.scared = 4; if (!c.copOn) R.addText(c.x, c.y, pick(SAY.car), '#fff', 20, 1.6); R.sfx('horn_polo', { x: c.x, y: c.y, g: 0.5, rate: rand(0.9, 1.1) }); if (foe === R.foot) R.crime(c.garda ? 1 : 0.3, 'Somebody\'s rang in about their car'); } }
  function bash(c, n, foe, x, y, a) { R.hurtCar(c, n, { by: foe || undefined, kind: 'bash' }); R.craft?.dent?.(c, x, y, n * 8); R.sfx('bump', { x, y, g: 0.9, rate: rand(0.9, 1.3) }); const s = 3.5 * n / (c.mass || 1); c.vx += Math.cos(a) * s; c.vy += Math.sin(a) * s; moan(c, foe); }

  // ---------------------------------------------------------------- bangs and clouds
  const hops = [];   // cars that have been thrown up: the core keeps them on the ground, so they're only drawn in the air
  const FIRE = ['#ff3a4a', '#ffd23a', '#4ae06a', '#5ab4ff', '#ff6ae0', '#ff8a2a'];
  function blast(x, y, h, foe, first) {
    const c1 = pick(FIRE), c2 = pick(FIRE), g = groundH(x, y), low = h - g < 70; R.fx?.blast(x, y, h, 0.5, false); spark.add(x, h, y, 0, 0, 0, 62, 40, 0.13, '#ffe9b0'); spark.add(x, h, y, 0, 0, 0, 34, 90, 0.3, c1, 0.7);
    for (let k = 0; k < 96; k++) { const u = rand(-1, 1), a = Math.random() * 6.3, q = Math.sqrt(1 - u * u), v = k % 3 ? rand(210, 270) : rand(80, 210); spark.add(x, h + 3, y, Math.cos(a) * q * v, u * v + 70, Math.sin(a) * q * v, rand(3.2, 6), 0, rand(0.8, 1.6), k % 3 ? c1 : c2, 1, 150, 1.5); } for (let k = 0; k < 18; k++) smoke.add(x + rand(-9, 9), h + rand(0, 12), y + rand(-9, 9), rand(-70, 70), rand(5, 50), rand(-70, 70), rand(8, 15), 18, rand(0.8, 1.7), k % 3 ? '#8a8580' : '#4a4643', 0.6, 0, 2.2);
    R.sfx('crash', { x, y, g: 0.9, rate: 0.75 }); R.synth({ type: 'sine', f0: 130, f1: 32, t: 0.5, g: 0.8 }, x, y); R.synth({ noise: true, f0: 2600, f1: 120, t: 0.5, g: 0.6 }, x, y); NOISE.crackle(x, y); if (low) gear.ground(x, y, 24, '#1c1814', 26); R.addText(x, y, pick(['BANG!', 'WHEEEE-BANG!', 'KABOOM!', 'OOOOH!']), '#ffe27a', 34, 1.1);
    let folk = 0; for (const p of G.peds) { if (p.gone || p.state !== 'walk') continue; const d = hyp(p.x - x, p.y - y, (chest(p) - h) * 0.6); if (d > 105 && p !== first) continue; const k = 1 - Math.min(d, 104) / 105, a = p === first ? Math.atan2(HIT.ny, HIT.nx) + Math.PI : Math.atan2(p.y - y, p.x - x); if (p.me) { if (dash.t <= 0) R.hurtPlayer(12 + 46 * k, { by: foe, kind: 'rocket', a, v: 90 + 200 * k }); } else { folk++; hurt(p, 30 + 75 * k, 'rocket', a, foe, 110 + 200 * k); } }
    for (const c of G.cars) { if (c.sunk > 0) continue; const d = Math.max(0, hyp(c.x - x, c.y - y) - 24); if (d > 120 || h - groundH(c.x, c.y) > 110) continue; const k = 1 - d / 120, a = Math.atan2(c.y - y, c.x - x), m = c.mass || 1, v = 300 * k / m; c.vx += Math.cos(a) * v; c.vy += Math.sin(a) * v; c.speed = c.vx * Math.cos(c.angle) + c.vy * Math.sin(c.angle); c.angle += rand(-0.7, 0.7) * k / m; R.hurtCar(c, 42 * k, { by: foe || undefined, kind: 'rocket' }); R.craft?.dent?.(c, x, y, 260 * k); if (k > 0.25 && !(c.alt > 5)) { const o = hops.find(q => q.c === c) || (hops.push({ c, h: 0, v: 0, r: 0, w: 0 }), hops[hops.length - 1]); o.v = 230 * k / Math.sqrt(m); o.w = rand(-1, 1) * 3 * k; } moan(c, foe); if (c === R.car) R.hurtPlayer(16 * k, { by: foe, kind: 'rocket' }); }
    for (const b of G.sheep) if (hyp(b.x - x, b.y - y) < 95) beast(b, 'sheep', Math.atan2(b.y - y, b.x - x)); for (const b of G.cows) if (hyp(b.x - x, b.y - y) < 130) beast(b, 'cow', 0);
    R.scare({ x, y }, 520); const f = R.here(), d = hyp(f.x - x, f.y - y); shake = Math.max(shake, clamp(1 - d / 500, 0, 1)); if (foe === R.foot) R.crime(low ? 0.9 + (folk ? 0.5 : 0) : 0.2, 'Somebody\'s lettin\' off fireworks'); if (d < 300) E.buzz(180, R.human());
    R.gore?.blasted(x, y, h, foe);
  }
  function drawHops(dt) { for (let i = hops.length - 1; i >= 0; i--) { const o = hops[i], v = G.R.cars.get(o.c); o.v -= 620 * dt; o.h += o.v * dt; o.r += o.w * dt; if (o.h <= 0) { if (o.v < -110) { o.h = 0.1; o.v *= -0.32; o.w *= -0.4; R.sfx('bump', { x: o.c.x, y: o.c.y, g: 0.9, rate: 0.8 }); } else { o.c.hopH = 0; hops.splice(i, 1); continue; } } o.r *= Math.max(0, 1 - dt * 2.4); o.c.hopH = o.h; if (v) { v.G.position.y += o.h; v.G.rotation.x += o.r; v.G.rotation.z += o.r * 0.6; } } }

  const clouds = []; let inCloud = null;
  function cloud(kind, x, y, h, foe) {
    const f = kind === 'flour'; if (clouds.length > 4) clouds.shift(); const c = { kind, x, y, h: Math.max(groundH(x, y), h - 14), t: f ? 7.5 : 8.5, r: f ? 72 : 84, k: 0, foe, tick: 0 }; clouds.push(c); NOISE.poof(x, y); if (!f) NOISE.squelch(x, y); gear.ground(x, y, f ? 34 : 22, f ? '#f4efe2' : '#59641f', 24); R.addText(x, y, f ? 'POOF!' : 'PHWOOOAR!', f ? '#fff' : '#c8e06a', 32, 1.2);
    for (let k = 0; k < 44; k++) wisp(c, 1); R.scare({ x, y }, f ? 200 : 330);
  }
  function wisp(c, k) { const f = c.kind === 'flour', a = Math.random() * 6.3, d = c.r * Math.sqrt(Math.random()) * (k ? 0.3 : 0.85), v = k ? rand(30, 120) : rand(2, 14); smoke.add(c.x + Math.cos(a) * d, c.h + rand(4, k ? 26 : 34), c.y + Math.sin(a) * d, Math.cos(a) * v, rand(1, k ? 26 : 9), Math.sin(a) * v, rand(12, 20), rand(7, 12), rand(1.5, 2.7), f ? pick(['#fbf8f0', '#f1ece0', '#e6e0d2']) : pick(['#a3b43c', '#8a9a34', '#b9b14a']), f ? 0.85 : 0.62, 0, 1.1); }
  function hang(dt) {
    inCloud = null; const m = R.human(); for (let i = clouds.length - 1; i >= 0; i--) {
      const c = clouds[i]; c.t -= dt; if (c.t <= 0) { clouds.splice(i, 1); continue; } c.k += dt * 20 * Math.min(1, c.t / 2); while (c.k > 1) { c.k--; wisp(c, 0); } const f = c.kind === 'flour'; if (!R.inside && hyp(m.x - c.x, m.y - c.y) < c.r) inCloud = c;
      c.tick -= dt; if (c.tick > 0) continue; c.tick = 0.35;
      for (const p of G.peds) { if (p.gone || p.me || p.state !== 'walk' || hyp(p.x - c.x, p.y - c.y) > c.r) continue; slow(p, f ? 0.3 : 0.45, 0.8); const F = fights.get(p); if (F) F.stun = 0.7; if (!p.say && Math.random() < 0.3) p.say = { text: pick(SAY[c.kind]), t: 1.5 }; if (f) { if (!(p.dustT > R.t)) { p.dustT = R.t + 9; gear.splat(p.x + Math.cos(p.face ?? 0) * 3.1, chest(p) - 1, p.y + Math.sin(p.face ?? 0) * 3.1, Math.cos(p.face ?? 0), 0.1, Math.sin(p.face ?? 0), 4, '#f4efe2', 12, p); offence(p, 0.25, c.foe); } } else { hurt(p, 5, 'silage', Math.atan2(p.y - c.y, p.x - c.x), c.foe, 70, true); if (!p.roam && !(p.flee > 1)) { p.flee = 3; p.fleeC = c; p.wait = 0; } R.puff(p.x, p.y, 2, '#b8c84a', 30, 2.4, 0.5, 300, 'drop', 24); } }
      for (const q of G.cars) if ((q.ai || q.copOn) && hyp(q.x - c.x, q.y - c.y) < c.r) screen(q, 0.6);
      if (inCloud === c && !f && R.onFoot() && !R.down) { R.hurtPlayer(1.2, { by: c.foe, kind: 'silage' }); if (!me().say) me().say = { text: pick(SAY.mine), t: 2 }; }
    }
  }
  // held back: whoever moves them, they only get part of the way
  const slows = new Map(); function slow(p, k, t) { const s = slows.get(p); if (s) { s.k = Math.min(s.k, k); s.t = Math.max(s.t, t); } else slows.set(p, { k, t, x: p.x, y: p.y }); }
  function drag(dt) { for (const [p, s] of slows) { s.t -= dt; if (s.t <= 0 || p.gone || p.state !== 'walk' || hyp(p.x - s.x, p.y - s.y) > 40) { slows.delete(p); continue; } const o = p.me ? R.foot : p; if (p.me && R.car) { slows.delete(p); continue; } o.x = s.x + (o.x - s.x) * s.k; o.y = s.y + (o.y - s.y) * s.k; if (p.me) { p.x = o.x; p.y = o.y; } s.x = p.x; s.y = p.y; }
    for (let i = dirty.length - 1; i >= 0; i--) { const d = dirty[i], c = d.c; d.t -= dt; if (d.t <= 0 || c.dead || c === R.car || c.scrapped) { dirty.splice(i, 1); continue; } const v = Math.min(1, Math.abs(c.speed) / 150); c.angle += Math.sin(R.t * 5 + d.k) * 1.5 * v * dt; const k = Math.max(0, 1 - 0.7 * dt); c.vx *= k; c.vy *= k; c.speed *= k; } }

  // ---------------------------------------------------------------- hurting people
  const recent = new Map();   // who's been hurt lately: their health's shown over them
  let marked = 0, markCol = '#fff';
  function offence(p, n, foe) { if (foe !== R.foot || p.offT > R.t) return; p.offT = R.t + 1.4; R.crime(p.kind === 'garda' ? Math.max(1.2, n * 2.6) : n, p.kind === 'garda' ? 'That\'s assaultin\' a guard, Dezzie' : 'Somebody rang the guards'); }
  function hurt(p, n, id, a, foe, v = 95, gently) {
    if (p.me) { if (dash.t > 0) return false; if (foe && foe !== R.foot && guard(a)) n *= 0.25; ours = true; R.hurtPlayer(n, { by: foe || undefined, kind: id, a }); ours = false; if (id === 'slurry') slow(p, 0.55, 0.8); else if (!gently) E.buzz(70, R.human()); return false; }
    if (p.gone || p.state !== 'walk') return false; const k = id === 'eggs' || id === 'slurry' || id === 'silage' ? 0.3 : 0.55; offence(p, k, foe); const down = R.hurtPed(p, n, { by: foe || undefined, kind: id, a, v });
    if (foe === R.foot) { marked = 0.16; markCol = down ? '#ff5a4a' : '#fff'; } if (!down && !gently) { if (n > 12) { p.x += Math.cos(a) * 5; p.y += Math.sin(a) * 5; } if (id === 'slurry') slow(p, 0.42, 1.6); if (n > 12) R.puff(p.x, p.y, 3, '#fff6a0', 90, 3, 0.35, 0, 'star', 24); } return down;
  }
  const guard = a => A.on && W[SV.cur].melee && (me().fistsUp || !(me().swing > 0)) && Math.abs(wrapA(a + Math.PI - me().face)) < 1.25;   // a: which way the blow's going
  // batons, handbags and other people's digs come straight to R.hurtPlayer: how much of one gets through
  let ours = false; function takes(n, o) { if (ours || o.a === undefined || !/^(baton|fist|handbag|pan)$/.test(o.kind)) return n; const f = R.foot; if (dash.t > 0) { R.addText(f.x, f.y, 'MISSED!', '#cfe6ff', 24, 0.8); return 0; } if (!guard(o.a)) return n; if (SV.cur === 'pan') NOISE.bong(f.x, f.y, 1.2); else NOISE.thump(f.x, f.y); R.addText(f.x, f.y, 'BLOCKED', '#cfe6ff', 24, 0.8); return n * 0.25; }
  const mind = p => p.nerve ??= Math.random() < (BRAVE[p.kind] ?? 0.4);
  R.on('pedHurt', (p, n, o) => {
    recent.set(p, 2.6); const by = o.by || R.foot, foe = by === R.car || by === me() ? R.foot : by, F = fights.get(p); if (call && call.p === p) hangUp(); if ((!p.say || p.say.t < 0.6) && (n > 3 || Math.random() < 0.12)) p.say = { text: p.kind === 'garda' ? pick(['That\'s assault, Dezzie!', 'Me good hat!', 'I\'ll have ye for that!']) : pick(SAY[idOf(o.kind)] || SAY.fists), t: 1.7 };
    if (!foe || foe.x === undefined || foe.len > 20) return; if (F) { if (F.tgt !== foe && Math.random() < 0.6) { F.tgt = foe; F.t = 0; } return; } if (p.roam || p.cast || p.kind === 'garda') return;   // (somebody else's to run)
    if (mind(p)) fight(p, foe, pick(SAY.square)); else if (o.kind !== 'silage') { p.flee = rand(4, 7); p.fleeC = foe; p.wait = 0; }
    crowd(p, foe);
  });
  // the ones looking on: some pile in, one rings the guards, the rest clear off
  function crowd(p, foe) {
    let in1 = 0; for (const q of G.peds) { if (q === p || q.me || q.gone || q.roam || q.cast || q.state !== 'walk' || Math.abs(q.x - p.x) > 420 || Math.abs(q.y - p.y) > 420 || q === foe) continue; const d = hyp(q.x - p.x, q.y - p.y); if (d < 240 && in1 < 1 && fights.size < 5 && mind(q) && Math.random() < 0.22) { in1++; fight(q, foe, pick(SAY.join)); } else if (!call && foe === R.foot && d > 110 && d < 420 && callT <= 0 && q.kind !== 'farmer' && Math.random() < 0.3) ring(q); else if (d < 330 && !(q.flee > 0)) { q.flee = rand(2, 4); q.fleeC = foe; q.wait = 0; } }
  }
  R.on('pedDown', (p, o) => {
    recent.set(p, 1.2); const by = o.by || R.foot; if (call && call.p === p) hangUp(); if (p.item && ITEM[p.item] && fights.has(p)) { drop(p.item, p.x + rand(-10, 10), p.y + rand(-10, 10), Math.ceil((W[p.item].ammo || 0) / 3)); p.item = fights.get(p).item = null; }
    if ((by === R.foot || by === me()) && !p.robbed && !p.cast && p.kind !== 'garda') { p.robbed = true; drop('cash', p.x + rand(-14, 14), p.y + rand(-14, 14), 3 + Math.floor(Math.random() * 16)); } if (by === R.foot && o.kind !== 'silage') R.sfx('scream', { x: p.x, y: p.y, g: 0.5 }); const F = fights.get(p); if (F) F.downs++;
  });

  // ---- ringing the guards
  let call = null, callT = 0; const hangUp = () => { const p = call.p; call = null; callT = 14; if (!fights.has(p)) p.roam = false; if (p.pose === 'phone') p.pose = null; p.face = undefined; };
  function ring(p) { call = { p, t: 5 }; p.roam = true; p.wait = 1; p.flee = 0; p.pose = 'phone'; p.say = { text: pick(SAY.ring), t: 3 }; }
  function phone(dt) {
    if (callT > 0) callT -= dt; if (!call) return; const p = call.p, f = R.foot; if (p.gone || p.state !== 'walk' || R.down) { hangUp(); return; } p.wait = 1; p.face = Math.atan2(f.y - p.y, f.x - p.x); call.t -= dt; const d = hyp(R.here().x - p.x, R.here().y - p.y);
    if (d < 62) { hangUp(); p.say = { text: pick(SAY.hang), t: 2 }; p.flee = 5; p.fleeC = f; p.wait = 0; } else if (d > 900) hangUp(); else if (call.t <= 0) { hangUp(); R.crime(0.7, 'Somebody got through to the guards'); p.flee = 3; p.fleeC = f; p.wait = 0; }
  }

  // ---------------------------------------------------------------- people fighting back. While it lasts p.fighting is true and nobody else should move them
  const fights = new Map(), FIST = { farmer: 9, lad: 8, granny: 5, priest: 6, woman: 6 };
  function arm(p) { const r = Math.random(); return p.kind === 'farmer' ? r > 0.88 ? 'shotgun' : r < 0.3 ? 'hurl' : r < 0.42 ? 'spud' : r < 0.5 ? 'slurry' : null : p.kind === 'lad' ? r < 0.28 ? 'hurl' : r < 0.55 ? 'eggs' : null : p.kind === 'granny' || p.kind === 'woman' ? r < 0.55 ? 'pan' : r < 0.75 ? 'eggs' : null : r < 0.15 ? 'hurl' : r < 0.25 ? 'eggs' : null; }
  function fight(p, target, says) {   // has them go for target: another person, or Dezzie if it's left out. False if they can't
    if (!p || p.me || p.gone || p.state !== 'walk' || fights.size >= 16 && !fights.has(p)) return false; const tgt = !target || target.me || target === R.car ? R.foot : target; if (tgt === p) return false; let F = fights.get(p);
    if (!F) { F = { roam: p.roam, tgt, t: 0, cd: rand(0.3, 0.9), wind: 0, lost: 0, downs: 0, stun: 0, side: Math.random() < 0.5 ? -1 : 1, item: null, shots: 0, was: 'walk', px: p.x, py: p.y }; fights.set(p, F); if (!p.item || !ITEM[p.item]) { F.own = true; F.item = p.item = p.kind === 'garda' ? null : arm(p); } else F.item = p.item; F.shots = F.item && W[F.item].shot ? 4 + Math.floor(Math.random() * 5) : 0; }
    if (!p.fighting) { R.world?.loose?.(p); p.up = 0; p.pose = null; p.grip = F.item && (W[F.item].thrown || F.item === 'pan') ? 1 : 0; } F.tgt = tgt; F.t = 0; p.roam = true; p.fighting = true; p.flee = 0; p.wait = 1; p.angry = 0; if (says) p.say = { text: says, t: 2 }; if (!(p.hp > 0)) p.hp = undefined; return true;
  }
  function calm(p, flee, says) { const F = fights.get(p); if (!F) return; fights.delete(p); p.fighting = false; p.roam = F.roam; p.face = F.roam ? p.face : undefined; if (F.own) p.item = null; p.aimT = p.aimPitch = p.grip = 0; if (p.pose === 'aim') p.pose = null; if (says && p.state === 'walk') p.say = { text: says, t: 2 }; if (!F.roam) { E.newPedTarget(p); p.wait = flee ? 0 : 1.2; if (flee) { p.flee = 6; p.fleeC = { x: F.tgt.x, y: F.tgt.y }; } } }
  function brawl(dt) {
    if (!fights.size) return; const f = R.foot, m = me(); let close = 0;
    for (const [p, F] of fights) {
      if (p.gone) { calm(p); continue; } if (p.state !== 'walk') { F.was = p.state; F.wind = 0; continue; } const mine = F.tgt === f, T = mine ? R.car || m : F.tgt; F.t += dt; if (p.aimT > 0 && (p.aimT -= dt) <= 0 && p.pose === 'aim') p.pose = null; if (F.cd > 0) F.cd -= dt;
      if (F.was !== 'walk') { F.was = 'walk'; p.hp = (p.maxHp || 45) * 0.8; p.angry = 0; if (F.downs > 1 || Math.random() < 0.45) { calm(p, true, pick(SAY.enough)); continue; } F.cd = 0.8; p.say = { text: pick(SAY.square), t: 1.6 }; }
      if (mine && (R.down || R.inside && p.x < R.INSIDE) || !mine && (T.gone || T.state !== 'walk')) { F.lost += dt; p.wait = 1; if (F.lost > 0.7) calm(p, false, pick(SAY.won)); continue; }
      const dx = T.x - p.x, dy = T.y - p.y, d = hyp(dx, dy) || 1, a = Math.atan2(dy, dx), car = mine && R.car, w = F.item ? W[F.item] : W.fists;
      if (d > 700 || F.t > 40 || car && hyp(car.vx, car.vy) > 150 && d > 160) { F.lost += dt; if (F.lost > 1.6) { calm(p, false, pick(SAY.where)); p.face = undefined; continue; } } else F.lost = 0;
      if (F.stun > 0) { F.stun -= dt; p.wait = 1; continue; }
      // keeping their distance with something to throw, or coming in for a swing; only three at him at once, the rest hang about
      const throws = w.shot && F.shots > 0, reach = throws ? 210 : car ? car.wid / 2 + 26 : w.reach * 0.62; let v = 0, dirA = a; if (!throws && mine && d < 90) close++; const wait3 = !throws && mine && close > 3;
      if (F.wind > 0) { F.wind -= dt; p.wait = 1; p.face = a; if (F.wind <= 0) { if (throws) { throwAt(p, F.item, T === m ? f : T, 7 + d * 0.05); if (F.item === 'slurry') { F.burst = (F.burst || 0) + 1; if (F.burst < 16) { F.wind = 0.05; } else { F.burst = 0; F.shots -= 2; } } else F.shots--; if (W[F.item].thrown) p.swing = 0.2; } else strike(p, T, car, w, a); } }
      else {
        if (d > reach + (wait3 ? 50 : 0)) v = PACE[p.kind] || 100; else if (throws && d < 90) { v = 70; dirA = a + Math.PI; } else if (!throws && F.cd > 0.25 || wait3) { v = 34; dirA = a + F.side * 1.45; if (Math.random() < dt * 0.6) F.side *= -1; }
        if (d < reach + 7 && F.cd <= 0 && !wait3 && (!throws || !blind(p, T))) { F.wind = throws ? 0.45 : 0.3; F.cd = throws ? rand(1.1, 2) : rand(0.75, 1.5); p.aimT = throws ? 0.9 : 0; if (throws) p.pose = 'aim'; if (!throws) { p.swing = 0.34; p.over = Math.random() < 0.5; p.hand = w.id === 'fists' ? -(p.hand || 1) : 1; F.wind = 0.16; NOISE.whoosh(p.x, p.y); } }
      }
      if (p.swing > 0) p.swing -= dt; if (throws && p.aimT > 0 && !R.moves?.hand) { p.swing = 0.17; p.hand = 1; }
      if (!car && d < 17) { p.x -= dx / d * Math.min(17 - d, 70 * dt); p.y -= dy / d * Math.min(17 - d, 70 * dt); } if (v) { const x = p.x, y = p.y; for (const [q] of fights) if (q !== p) { const ex = p.x - q.x, ey = p.y - q.y, l = hyp(ex, ey); if (l < 20 && l > 0.01) { p.x += ex / l * 20 * dt; p.y += ey / l * 20 * dt; } } R.step(p, Math.cos(dirA) * v * dt, Math.sin(dirA) * v * dt, 7); if (R.inRiver(p.x, p.y, 4)) { p.x = x; p.y = y; F.lost += dt * 1.5; if (F.lost > 1.6) { calm(p, false, pick(SAY.where)); continue; } } p.wait = 0; } else p.wait = 1;
      p.face = v && dirA === a && d > 60 ? undefined : a;
    }
  }
  function strike(p, T, car, w, a) {   // one of theirs lands, or doesn't
    const f = R.foot, n = w.id === 'fists' ? (FIST[p.kind] || 7) * 0.75 : w.dmg[0] * 0.3; if (car) { if (hyp(car.x - p.x, car.y - p.y) < car.len / 2 + 34) { bash(car, 4, p, p.x, p.y, a); } return; } if (hyp(T.x - p.x, T.y - p.y) > w.reach * 0.86) return;
    if (T === me()) { if (dash.t > 0) { R.addText(f.x, f.y, 'MISSED!', '#cfe6ff', 24, 0.8); return; } if (guard(a)) { if (SV.cur === 'pan') NOISE.bong(f.x, f.y, 1.2); else NOISE.thump(f.x, f.y); R.addText(f.x, f.y, 'BLOCKED', '#cfe6ff', 24, 0.8); hurt(T, n, w.id, a, p); const F = fights.get(p); if (F) { F.stun = 0.5; } return; } }
    if (w.id === 'pan') NOISE.bong(p.x, p.y, 0.9); else NOISE.thump(p.x, p.y); R.puff(T.x, T.y, 3, '#fff6a0', 80, 3, 0.35, 0, 'star', 24); if (T.me) { hurt(T, n, w.id, a, p); shake = Math.max(shake, 0.25); } else { recent.set(T, 2); R.hurtPed(T, n * 1.5, { by: p, kind: w.id, a, v: 90 }); if (T.state === 'walk' && !fights.has(T) && T.kind !== 'garda' && !T.roam && mind(T)) fight(T, p); }
  }

  // ---------------------------------------------------------------- Dezzie himself
  let combo = 0, comboT = 0, pend = null, shake = 0; const dash = { t: 0, a: 0, cd: 0 };
  function swing(id) {   // fists, hurl or pan: three in a row and the third's a big one
    const w = W[id], m = me(), f = R.foot; if (cd > 0 || pend) return; if (comboT <= 0) combo = 0; const n = combo; combo = (combo + 1) % 3; comboT = 0.95; cd = w.cd + (n === 2 ? 0.22 : 0);
    const t = A.on && lock || nearest(A.on ? yawW : m.face ?? 0, 62, 1.5); if (t) m.face = f.angle = Math.atan2(t.y - f.y, t.x - f.x); m.fistsUp = false; m.swing = 0.34; m.over = n === 2 || id === 'pan' && n === 1; m.hand = id === 'fists' ? -(m.hand || 1) : 1; m.wait = 1; pend = { t: id === 'fists' ? 0.1 : 0.15, id, n }; NOISE.whoosh(f.x, f.y);
  }
  function connect(id, n) {
    const w = W[id], f = R.foot, m = me(), big = n === 2, face = m.face ?? 0; let got = 0; for (const p of G.peds) { if (p.me || p.gone || p.state !== 'walk' || got > (big ? 3 : 1)) continue; const dx = p.x - f.x, dy = p.y - f.y, d = hyp(dx, dy); if (d > w.reach + (R.car ? 26 : 0) || d > 14 && Math.abs(wrapA(Math.atan2(dy, dx) - face)) > (id === 'fists' ? 0.95 : 1.25)) continue; if (id === 'fists' && got) break; got++; const a = Math.atan2(dy, dx); hurt(p, w.dmg[n], id, a, f, big ? 190 : 100); if (big && p.state === 'walk') { p.x += Math.cos(a) * 9; p.y += Math.sin(a) * 9; } const F = fights.get(p); if (F && !F.wind) F.stun = big ? 0.7 : 0.28; }
    if (got) { if (id === 'pan') NOISE.bong(f.x, f.y, big ? 0.7 : 1); else if (id === 'hurl') NOISE.crack(f.x, f.y); NOISE.thump(f.x, f.y); R.addText(f.x + Math.cos(face) * 24, f.y + Math.sin(face) * 24, WORDS[id][n], big ? '#ffd23a' : '#fff', big ? 34 : 24, 0.8); shake = Math.max(shake, big ? 0.35 : 0.15); E.buzz(big ? 120 : 60, f); R.scare(f, 330); return; }
    if (R.gore.finish(id, n, face, w)) return;
    for (const s of G.sheep) if (hyp(s.x - f.x - Math.cos(face) * 16, s.y - f.y - Math.sin(face) * 16) < 24) { beast(s, 'sheep', face); return; }
    if (R.inside) return; for (const c of G.cars) { if (c === R.car || c.sunk > 0) continue; const x = f.x + Math.cos(face) * 19, y = f.y + Math.sin(face) * 19; if (Math.abs(c.x - x) < 80 && Math.abs(c.y - y) < 80 && E.carHits(c, x, y, 5)) { if (id === 'fists') { NOISE.thump(x, y); if (Math.random() < 0.4 && !m.say) m.say = { text: pick(['Me knuckles!', 'Ow! That\'s metal!']), t: 1.4 }; bash(c, 1, f, x, y, face); } else { if (id === 'pan') NOISE.bong(x, y, 1.1); bash(c, w.dmg[n] * 0.3, f, x, y, face); R.sfx('crash', { x, y, g: 0.35, rate: 1.5 }); R.puff(x, y, 6, '#dfe8f0', 90, 2, 0.5, 400, 'straw', 20); if (!c.mine && !c.ai && !c.copOn && G.peds.some(p => !p.me && !p.gone && p.state === 'walk' && R.dist(p, c) < 300)) R.crime(0.25, 'Somebody seen ye at that car'); } return; } }
  }
  const MZ = { x: 0, y: 0, h: 0 };
  function muzzle(id) {   // where it leaves from: the end of whatever's in his hand, or the driver's window
    const w1 = W[id].len; const c = R.car, f = R.foot; if (c) { const s = Math.sin(c.angle), k = Math.cos(c.angle), side = (A.x - c.x) * -s + (A.y - c.y) * k < 0 ? -1 : 1, o = c.wid / 2 + 5; MZ.x = c.x - s * o * side; MZ.y = c.y + k * o * side; MZ.h = under(c) + (c.bike ? 27 : 23); return; }
    const a = me().face ?? 0, l = w1 ? w1 : id === 'spud' ? 17 : id === 'slurry' ? 18 : 9, x = f.x + Math.cos(a) * l - Math.sin(a) * 4, y = f.y + Math.sin(a) * l + Math.cos(a) * 4; MZ.h = groundH(f.x, f.y) + (me().z || 0) + (R.moves?.crouched ? 17 : 24); if (R.inBuilding(x, y, 3)) { MZ.x = f.x; MZ.y = f.y; } else { MZ.x = x; MZ.y = y; }
  }
  // pick a target, turn to it and let go. After this LV is how it leaves and MZ from where
  function sight(id) {
    const c = R.car, s = SHOT[W[id].shot], m = R.human(); let them = null;
    if (soft() || !document.pointerLockElement && R.t - mouseT > 1.5) { const yaw = A.on ? yawW : c ? (E.VIEWS[0].yaw ?? c.angle) + (E.VIEWS[0].off || 0) : R.cam.yaw; them = A.on ? lock : nearest(yaw, c ? 560 : 420, c ? 1.1 : 0.6); if (!them && c) them = nearCar(yaw); if (them) { A.x = them.x; A.y = them.y; A.h = them.len > 20 ? groundH(them.x, them.y) + 14 : chest(them); A.far = false; } else if (A.on) look(0, 0); else { A.x = m.x + Math.cos(yaw) * 330; A.y = m.y + Math.sin(yaw) * 330; A.h = groundH(A.x, A.y) + 8; A.far = false; } }
    else { look(c ? sx : 0, c ? -sy : 0); them = A.it; }
    if (!c) { me().face = R.foot.angle = Math.atan2(A.y - m.y, A.x - m.x); } muzzle(id);
    if (A.far && s.g < 300) { const d = hyp(A.x - MZ.x, A.y - MZ.y, A.h - MZ.h); LV.x = (A.x - MZ.x) / d * s.v; LV.y = (A.y - MZ.y) / d * s.v; LV.h = (A.h - MZ.h) / d * s.v; aimPitch = Math.asin(clamp(LV.h / s.v, -1, 1)); if (c) { LV.x += c.vx; LV.y += c.vy; } } else aimPitch = lob(s, MZ.x, MZ.y, MZ.h, A.x, A.y, A.h, them && them !== R.car ? them : null, c);
  }
  function nearCar(yaw) { const h = R.human(); let b = null, bd = 560; for (const c of G.cars) { if (c === R.car || !(c.ai || c.copOn) || c.dead) continue; const d = R.dist(c, h) * (c.copOn ? 0.5 : 1); if (d < bd && Math.abs(wrapA(Math.atan2(c.y - h.y, c.x - h.x) - yaw)) < 1) { bd = d; b = c; } } return b; }
  function letGo(id) {
    const w = W[id]; if (!(SV.have[id] > 0)) return; SV.have[id]--; sight(id); launch(id, MZ.x, MZ.y, MZ.h, R.foot); recoil = id === 'slurry' ? 0.25 : w.kick || 1; if (w.kick > 1.5) shake = Math.max(shake, 0.3); E.buzz(id === 'rocket' ? 140 : id === 'slurry' ? 15 : 45, R.human()); if (R.car) R.car.arm = Math.max(R.car.arm || 0, 0.5); if (id === 'rocket') { shake = Math.max(shake, 0.2); R.scare(R.human(), 380); } else if (id === 'spud') R.scare(R.human(), 230); if (SV.have[id] <= 0 && SV.have[id] !== undefined) { SV.have[id] = 0; if (w.thrown || id === 'rocket') { R.HUD.note(`That's the last of the ${w.name.toLowerCase()}`, '#ffd9a0'); } }
  }
  function fire(first) {   // the trigger: held, or first when it's just been pressed
    const id = SV.cur, w = W[id]; if (cd > 0 || pend || w.saw || w.clip && !R.gore.cocked(w, first)) return; if (!w.shot || w.melee && !A.on) { if (first) swing(w.melee ? id : 'fists'); return; } if (!first && !w.auto) return;
    if (!(SV.have[id] > 0)) { if (first) { NOISE.empty(); if (++empties > 1) { empties = 0; const n = owned().filter(q => q.shot && SV.have[q.id] > 0); if (w.melee) swing(id); else if (w.thrown || !n.length) choose('fists'); } else R.HUD.note(w.melee ? 'Out o\' sliotars' : `No ${id === 'spud' ? 'spuds' : id === 'slurry' ? 'slurry' : w.name.toLowerCase()} left`, '#ff9a8a'); if (w.melee) swing(id); } return; } empties = 0;
    cd = w.rate; const m = me(); if (w.thrown || w.melee) { m.swing = 0.34; m.hand = 1; m.over = false; m.wait = 1; pend = { t: 0.13, id, shot: true }; if (!R.car) { const y = A.on ? yawW : R.cam.yaw; m.face = R.foot.angle = y; } } else letGo(id);
  }
  function hero(dt) {
    const m = me(), c = R.car, live = !R.down && !R.busy() && (c || m.state === 'walk'); if (cd > 0) cd -= dt; if (comboT > 0) comboT -= dt; if (dash.t > 0) dash.t -= dt; if (dash.cd > 0) dash.cd -= dt; if (recoil > 0) recoil = Math.max(0, recoil - dt * 7); if (stripT > 0) stripT -= dt; if (tip > 0) tip -= dt; if (marked > 0) marked -= dt; if (!c && (R.moves?.free === false || m.pose && m.pose !== 'aim' && m.pose !== 'hold')) m.item = null; if (!live) { pend = null; if (m.pose === 'aim') m.pose = m.item ? 'hold' : null; return; }   // (swimming, climbing, or with a pint: it's in his pocket)
    if (!c && R.moves?.free === false) { pend = null; if (m.pose === 'aim' || m.pose === 'hold') m.pose = null; return; } if (ctl.next) cycle(1); if (ctl.prev) cycle(-1); if (ctl.slot) { const l = owned().filter(w => w.slot === ctl.slot), w = l[(l.findIndex(w => w.id === SV.cur) + 1) % l.length]; if (!w || !choose(w.id)) stripT = 2; }
    if (pend && (pend.t -= dt) <= 0) { const p = pend; pend = null; if (p.shot) letGo(p.id); else connect(p.id, p.n); }
    const w = W[SV.cur], held = ctl.fire || E.TOUCH() && (E.keys.h && !c || touchFire);
    if (c) { if (ctl.fireHit || touchFire && cd <= 0) carFire(true); else if (held && w.auto) carFire(false); } else if (held && w.auto && w.shot) fire(false);
    if (!c) { m.item = SV.cur === 'fists' || m.pose && m.pose !== 'aim' && m.pose !== 'hold' ? null : SV.cur; m.grip = w.thrown || w.id === 'pan' ? 1 : 0; const up = A.on || w.gun && (cd > 0 || w.saw && R.gore.sawing); if (up && !w.melee && !(m.swing > 0) && !R.moves?.hand) { m.swing = 0.17; m.hand = 1; } const pose = R.moves?.swimming ? null : up ? w.melee && !w.shot ? 'hold' : 'aim' : m.item ? 'hold' : null; if (m.pose === undefined || m.pose === null || m.pose === 'aim' || m.pose === 'hold') m.pose = pose;
      if (A.on && !w.melee) { muzzle(SV.cur); aimPitch += (-pitchW * 0.8 - aimPitch) * Math.min(1, dt * 10); } m.aimPitch = up && w.shot && !w.thrown ? clamp(aimPitch, -0.6, 0.7) : 0; if (A.on && w.id === 'fists' && (m.fistsUp || !(m.swing > 0))) { m.swing = 0.335; m.fistsUp = true; } else if (m.fistsUp) { m.fistsUp = false; m.swing = 0; } }
  }
  function carFire(first) { const w = W[SV.cur]; if (w.shot && !w.melee) { fire(first); return; } if (!first || cd > 0) return; cd = 0.5; const c = R.car, f = R.foot; NOISE.whoosh(c.x, c.y); c.arm = 0.5; let b = null, bd = c.wid / 2 + 44; for (const p of G.peds) { if (p.me || p.gone || p.state !== 'walk') continue; const s = Math.abs(-(p.x - c.x) * Math.sin(c.angle) + (p.y - c.y) * Math.cos(c.angle)), l = Math.abs((p.x - c.x) * Math.cos(c.angle) + (p.y - c.y) * Math.sin(c.angle)); if (l < 45 && s < bd) { bd = s; b = p; } } if (b) { if (w.id === 'pan') NOISE.bong(b.x, b.y); else NOISE.thump(b.x, b.y); hurt(b, w.dmg[2] + Math.abs(c.speed) * 0.06, w.id, c.angle, f, 90 + Math.abs(c.speed) * 0.4); R.addText(b.x, b.y, WORDS[w.id][2], '#ffd23a', 30, 0.9); } }   // (a clip out of the window)

  // ---------------------------------------------------------------- lying about: weapons, tea and jumpers in the same places every time; and what people drop
  const SPOTS = [['pan', 'home', 1], ['eggs', 'home', 2, 12], ['tea', 'home', 3], ['eggs', 'post', 1, 12], ['tea', 'post', 2], ['hurl', 'chapel', 1], ['flour', 'bingo', 1, 4], ['pan', 'bingo', 2], ['tea', 'bingo', 3], ['spud', 'chipper', 1, 40], ['tea', 'chipper', 2], ['hurl', 'school', 1, 12], ['flour', 'school', 2, 4], ['hurl', 'pub', 1], ['tea', 'pub', 2], ['jumper', 'station', 1], ['eggs', 'station', 2, 12], ['tea', 'health', 1], ['jumper', 'church', 1], ['silage', 'church', 2, 3], ['spud', 'garage', 1, 40], ['rocket', 'garage', 2, 3],
    ['slurry', 'packie', 1, 160], ['silage', 'packie', 2, 4], ['tea', 'packie', 3], ['rocket', 'monreagh', 1, 4], ['jumper', 'monreagh', 2], ['rocket', 'foyle', 1, 4], ['flour', 'bridie', 1, 4], ['pan', 'bridie', 2], ['rocket', 'ciaran', 1, 3], ['eggs', 'ciaran', 2, 12], ['silage', 'hills', 1, 4], ['spud', 'hills', 2, 40], ['slurry', 'west', 1, 160], ['slurry', 'south', 1, 160], ['spud', 'south', 2, 40], ['rocket', 'airstrip', 1, 5], ['hurl', 'pitch', 1, 20], ['slurry', 'mart', 1, 160], ['silage', 'mart', 2, 4], ['rocket', 'quarry', 1, 5], ['tea', 'pier', 1], ['eggs', 'pier', 2, 12],
    ['shotgun', 'packie', 4, 12], ['hatchet', 'home', 4], ['hatchet', 'south', 3], ['chainsaw', 'hills', 3], ['nailgun', 'garage', 3, 60], ['rifle', 'west', 2, 10], ['shotgun', 'south', 4, 8], ['nailgun', 'quarry', 2, 60], ['rifle', 'monreagh', 3, 5]];
  const GLOW = { tea: gear.glowMat('#ff7a9a'), jumper: gear.glowMat('#8ab4ff'), cash: gear.glowMat('#7ae06a'), gun: gear.glowMat('#ffc83a') }, LOOT = {};
  const SIZE = { eggs: 1.05, tea: 1.15, cash: 1, jumper: 1 }, show = id => { const g = new THREE.Group(), m = new THREE.Mesh(gear.models[id === 'eggs' ? 'eggbox' : id] || gear.models.cash, gear.mat), l = new THREE.Mesh(gear.glowGeo, GLOW[id] || GLOW.gun); m.castShadow = true; l.renderOrder = 3; g.add(m, l); g.visible = false; scene.add(g); return { g, m, l }; };
  let lying = null; const dropped = Array.from({ length: 14 }, () => ({ ...show('cash'), t: 0 }));
  function lie() {   // clear ground a few steps from the place, worked out once
    lying = []; for (const [id, place, k, n] of SPOTS) { const P = R.PLACES[place]; if (!P) continue; let q = null; for (let i = 0; i < 90 && !q; i++) { const r = 46 + i * 2.6, a = k * 2.1 + i * 2.4, x = P.x + Math.cos(a) * r, y = P.y + Math.sin(a) * r; if (!R.inBuilding(x, y, 13) && !R.inRiver(x, y, 25) && R.roadEdge(x, y) > 9 && !R.onSide(x, y, 7) && R.inB(x, y) && !E.treesBy(x, y).some(t => Math.abs(t.x - x) < t.r * 0.5 + 9 && Math.abs(t.y - y) < t.r * 0.5 + 9) && !lying.some(o => hyp(o.x - x, o.y - y) < 44)) q = { x, y }; } if (q) lying.push({ id, n, ...q, ...show(id), off: 0 }); }
  }
  function drop(id, x, y, n) { let d = dropped[0]; for (const q of dropped) { if (q.t <= 0) { d = q; break; } if (q.t < d.t) d = q; } d.id = id; d.n = n; d.x = x; d.y = y; d.t = 26; d.m.geometry = gear.models[id === 'eggs' ? 'eggbox' : id]; d.l.material = GLOW[id] || GLOW.gun; }
  function take(o) {   // true if he'd any use for it
    const id = o.id, f = R.foot; if (id === 'cash') { R.earn(o.n, f.x, f.y); return true; } if (id === 'tea') { if (R.hp >= 99) return false; R.hp = Math.min(100, R.hp + 50); NOISE.got(); R.HUD.note('TEA AND A SCONE. Yer a new man', '#ff9ab4'); return true; } if (id === 'jumper') { if (R.armour >= 99) return false; R.armour = 100; NOISE.got(); R.HUD.note('A GOOD THICK GEANSAÍ. Nothin\' gets through that', '#a8c8ff'); return true; }
    const w = W[id], had = has(id); if (!give(id, o.n ?? w.ammo)) return false; NOISE.got(); R.HUD.note(had ? `+${o.n ?? w.ammo} ${id === 'hurl' ? 'SLIOTARS' : id === 'spud' ? 'SPUDS' : id === 'slurry' ? 'SLURRY' : w.name}` : `${w.name}. ${w.note}`, '#ffe27a'); return true;
  }
  function gather(dt) {
    if (!lying) lie(); const f = R.foot, ok = R.onFoot() && !R.down && me().state === 'walk'; for (const o of lying) { if (o.off > 0) { o.off -= dt; if (o.off <= 0 && hyp(o.x - R.here().x, o.y - R.here().y) < 700) o.off = 3; continue; } if (ok && Math.abs(o.x - f.x) < 20 && Math.abs(o.y - f.y) < 20 && take(o)) o.off = 100; }
    for (const o of dropped) { if (o.t <= 0) continue; o.t -= dt; if (ok && o.t < 25.2 && Math.abs(o.x - f.x) < 20 && Math.abs(o.y - f.y) < 20 && take(o)) o.t = 0; }
  }
  function drawLying() {
    const h = R.human(), t = G.now * 0.001, one = (o, on, k) => { o.g.visible = on && Math.abs(o.x - h.x) < 1500 && Math.abs(o.y - h.y) < 1500; if (!o.g.visible) return; if (o.gh === undefined || o.gx !== o.x) { o.gx = o.x; o.gh = groundH(o.x, o.y); } const s = SIZE[o.id] || 0.95; o.g.position.set(o.x, o.gh, o.y); o.m.position.y = 13 + Math.sin(t * 2.4 + k) * 1.8; o.m.scale.setScalar(s); o.m.rotation.set(0, t * 1.7 + k, o.id === 'tea' || o.id === 'jumper' || o.id === 'cash' || o.id === 'eggs' ? 0 : 0.35); const r = 13 + Math.sin(t * 3.2 + k) * 1.3; o.l.position.y = 1.1; o.l.scale.set(r, 1, r); };
    if (lying) lying.forEach((o, k) => one(o, !(o.off > 0), k)); dropped.forEach((o, k) => one(o, o.t > 5 || o.t > 0 && o.t * 5 % 1 < 0.6, k));
  }

  // ---------------------------------------------------------------- on the screen
  const blots = []; const mess = col => { if (blots.length > 5) blots.shift(); blots.push({ x: rand(0.1, 0.9), y: rand(0.08, 0.75), s: rand(0.09, 0.2), col, t: 4.5, k: Math.random() * 50 | 0 }); };
  function blot(x, X, Y, s, k) { x.beginPath(); for (let i = 0; i < 7; i++) { const a = gear.rnd(k, i) * 6.3, d = gear.rnd(k, i + 9) * s * 0.45, r = s * (0.3 + 0.25 * gear.rnd(k, i + 18)); x.moveTo(X + Math.cos(a) * d + r, Y + Math.sin(a) * d); x.arc(X + Math.cos(a) * d, Y + Math.sin(a) * d, r, 0, 7); } for (let i = 0; i < 10; i++) { const a = gear.rnd(k, i + 30) * 6.3, d = s * (0.75 + gear.rnd(k, i + 45) * 0.6), r = s * (0.04 + 0.08 * gear.rnd(k, i + 60)); x.moveTo(X + Math.cos(a) * d + r, Y + Math.sin(a) * d); x.arc(X + Math.cos(a) * d, Y + Math.sin(a) * d, r, 0, 7); } x.fill(); }
  let hudT = 0;
  // who he'd hit out of the window (looked for a few times a second)
  let markP = null, markT = 0; function carMark() { if (R.t > markT || R.t < markT - 1) { markT = R.t + 0.12; const yaw = (E.VIEWS[0].yaw ?? R.car.angle) + (E.VIEWS[0].off || 0); markP = nearest(yaw, 560, 1.1) || nearCar(yaw); } return markP && !markP.gone && !markP.dead ? markP : null; }
  // ---- the weapon wheel, for a controller: held up, everything slows, either stick points, letting go takes it
  let wheel = null; const slots = () => { const l = owned(); return l.map((w, i) => [w, -Math.PI / 2 + i / l.length * Math.PI * 2]); };
  function wheelPad(down, ax, tap) {
    const now = performance.now(); if (R.busy() || R.down || R.map) { wheel = null; press = 0; return; }
    if (!down) { if (wheel) { choose(wheel.id); stripT = 0; wheel = null; } else if (press > 0 && now - press < 260) ctl[tap < 0 ? 'prev' : 'next'] = true; press = 0; return; }
    if (!press) press = now; if (press > 0 && !wheel && now - press > 200) { wheel = { id: SV.cur, t: now }; R.sfx('tick', { g: 0.5 }); } if (!wheel) return; wheel.seen = now;
    let x = ax[2] || 0, y = ax[3] || 0; if (Math.hypot(x, y) < 0.5 && !R.car && Math.hypot(ax[0] || 0, ax[1] || 0) > 0.7) { x = ax[0]; y = ax[1]; } if (Math.hypot(x, y) < 0.5) return;
    const a = Math.atan2(y, x); let b = null, bd = 9; for (const [w, q] of slots()) { const d = Math.abs(wrapA(q - a)); if (d < bd) { bd = d; b = w; } } if (b && b.id !== wheel.id) { wheel.id = b.id; R.sfx('tick', { g: 0.5 }); }
  }
  let press = 0;
  function drawWheel(x, WW, HH, text, F, UI) {
    const X = WW / 2, Y = HH / 2, r1 = Math.min(WW, HH) * 0.4, r0 = r1 * 0.45, l = slots(), h = Math.PI / Math.max(1, l.length), pw = Math.min(r1 * 0.42, l.length < 3 ? 1e9 : 2 * Math.sin(h) * (r0 + r1) / 2 * 0.86), k = Math.min(1, (performance.now() - wheel.t) / 90); x.save(); x.globalAlpha = 0.35 * k; x.fillStyle = '#000'; x.fillRect(0, 0, WW, HH); x.globalAlpha = k;
    for (const [w, a] of l) { const on = w.id === wheel.id, gap = l.length > 1 ? 0.02 : 0; x.beginPath(); x.arc(X, Y, on ? r1 * 1.04 : r1, a - h + gap, a + h - gap); x.arc(X, Y, r0, a + h - gap, a - h + gap, true); x.closePath(); x.fillStyle = on ? 'rgba(255,212,0,.88)' : 'rgba(10,16,12,.78)'; x.fill(); x.lineWidth = 2; x.strokeStyle = on ? '#fff' : 'rgba(255,255,255,.25)'; x.stroke();
      const n = SV.have[w.id], cx = X + Math.cos(a) * (r0 + r1) / 2, cy = Y + Math.sin(a) * (r0 + r1) / 2; if (w.shot && !n) x.globalAlpha = 0.4 * k; x.drawImage(gear.pic(w.id), cx - pw / 2, cy - pw * 0.34, pw, pw * 0.545); x.globalAlpha = k; if (w.shot) text(x, String(n), cx, cy + pw * 0.36, n ? '#fff' : '#ff6a5a', UI(Math.max(12, r1 * 0.055), 'bold '), 'center', 4); }
    x.beginPath(); x.arc(X, Y, r0 * 0.96, 0, 7); x.fillStyle = 'rgba(6,10,8,.85)'; x.fill(); const w = W[wheel.id]; let fs = r0 * 0.28; x.font = F(fs); while (fs > 11 && x.measureText(w.name).width > r0 * 1.7) x.font = F(--fs); text(x, w.name, X, Y, '#ffd400', F(fs), 'center', 4); text(x, w.shot ? `${SV.have[w.id]} left` : 'For hittin\' with', X, Y + r0 * 0.28, '#e8e8e0', UI(Math.max(11, r0 * 0.13), 'bold '), 'center', 3); x.restore();
  }
  function hud(x, WW, HH, { small, touch, text, F, UI, star, box, fill }) {
    const now = performance.now(), dt = Math.min(0.1, (now - hudT) / 1000); hudT = now; for (let i = blots.length - 1; i >= 0; i--) { const b = blots[i]; b.t -= dt; b.y += dt * 0.012; if (b.t <= 0) { blots.splice(i, 1); continue; } x.globalAlpha = Math.min(0.85, b.t * 0.6); x.fillStyle = b.col; blot(x, b.x * WW, b.y * HH, b.s * HH, b.k); }
    if (inCloud) { x.globalAlpha = inCloud.kind === 'flour' ? 0.3 : 0.2; x.fillStyle = inCloud.kind === 'flour' ? '#f6f2e8' : '#8a9a34'; x.fillRect(0, 0, WW, HH); } x.globalAlpha = 1;
    // how they're holding up
    for (const [p, t] of recent) { const n = t - dt; if (n <= 0 || p.gone) { recent.delete(p); continue; } recent.set(p, n); if (p.state !== 'walk' || !(p.hp > 0)) continue; const s = E.proj(p.x, 39, p.y); if (!s || s[3] > 900) continue; const k = clamp(p.hp / (p.maxHp || { garda: 70, granny: 35, priest: 45, lad: 55, farmer: 75 }[p.kind] || 50), 0, 1), w = clamp(s[2] * 15, 18, 46); x.globalAlpha = Math.min(1, n * 2); x.fillStyle = 'rgba(0,0,0,.7)'; x.fillRect(s[0] - w / 2 - 1.5, s[1] - 1.5, w + 3, 7); x.fillStyle = k > 0.5 ? '#8fe08a' : k > 0.25 ? '#ffc83a' : '#ff5a4a'; x.fillRect(s[0] - w / 2, s[1], w * k, 4); x.globalAlpha = 1; }
    if (call) { const s = E.proj(call.p.x, 46, call.p.y); if (s) { const X = clamp(s[0], 30, WW - 30), Y = clamp(s[1], 60, HH - 90); x.beginPath(); x.arc(X, Y, 13, -1.57, -1.57 + 6.283 * (1 - call.t / 5)); x.lineWidth = 4; x.strokeStyle = '#ff5a4a'; x.stroke(); text(x, 'RINGIN\' THE GUARDS', X, Y - 20, '#ff9a8a', UI(12, 'bold '), 'center', 3); x.beginPath(); x.save(); x.translate(X, Y); x.rotate(-0.7 + Math.sin(now * 0.03) * 0.2); x.fillStyle = '#fff'; x.fillRect(-7, -2.5, 14, 4); x.fillRect(-8, -2.5, 4.5, 7); x.fillRect(3.5, -2.5, 4.5, 7); x.restore(); } }
    const w = W[SV.cur]; if (R.map || R.menu?.open || R.busy()) return;
    // the crosshair
    const shoots = w.shot && (!w.melee || A.on), mx = WW / 2, my = HH / 2; const inCar = R.car && shoots && !touch && padOn() && soft() && (ctl.fire || cd > 0 || Math.abs(E.VIEWS[0].off || 0) > 0.15) ? carMark() : null; if (A.on || inCar || R.car && shoots && !touch && R.t - mouseT < 3 || w.gun && !R.car && !R.busy()) {
      let X = R.car ? (sx + 1) / 2 * WW : mx, Y = R.car ? (sy + 1) / 2 * HH : my; const on = A.on ? lock : inCar;
      if (on) { const s = E.proj(on.x, 21, on.y); if (s) { X = s[0]; Y = s[1]; const q = clamp(s[2] * 11, 13, 40), k = clamp((on.hp > 0 ? on.hp : 50) / (on.maxHp || 60), 0, 1); x.lineWidth = 3; for (const [c, l] of [['rgba(0,0,0,.7)', 5], [k > 0.5 ? '#8fe08a' : k > 0.25 ? '#ffc83a' : '#ff5a4a', 2.5]]) { x.strokeStyle = c; x.lineWidth = l; x.beginPath(); for (let i = 0; i < 4; i++) { const a = now * 0.0012 + i * 1.571; x.moveTo(X + Math.cos(a - 0.42) * q, Y + Math.sin(a - 0.42) * q); x.arc(X, Y, q, a - 0.42, a + 0.42); } x.stroke(); } } }
      else if (shoots) { const g = 5 + recoil * 7 + (w.thrown ? 4 : 0), l = A.on || R.car ? 7 : 4, warm = A.on && A.hot; for (const [c, q] of [['rgba(0,0,0,.75)', 4.5], [warm ? '#ff6a5a' : '#fff', 2]]) { x.strokeStyle = c; x.lineWidth = q; x.lineCap = 'round'; x.beginPath(); if (w.thrown || w.id === 'rocket') { x.arc(X, Y, g + 3, 0, 7); } else for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { x.moveTo(X + a * g, Y + b * g); x.lineTo(X + a * (g + l), Y + b * (g + l)); } x.stroke(); x.beginPath(); x.arc(X, Y, q * 0.5, 0, 7); x.fillStyle = c; x.fill(); } }
      if (marked > 0 && (shoots || on)) { x.strokeStyle = markCol; x.lineWidth = 3; x.beginPath(); for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { x.moveTo(X + a * 8, Y + b * 8); x.lineTo(X + a * 15, Y + b * 15); } x.stroke(); }
    }
    // what he has in his hand: right hand side, under the stars
    const r = WW - 18, iw = small || touch ? 66 : 92, ih = iw * 96 / 176, y0 = touch ? HH > WW ? 186 : 136 : small ? 92 : 118; if (w.id !== 'fists' || stripT > 0 || owned().length > 1) {
      box(x, r - iw - 6, y0, iw + 6, ih + (small ? 4 : 6), 8); x.fillStyle = 'rgba(0,0,0,.34)'; x.fill(); x.drawImage(gear.pic(w.id), r - iw - 3, y0 + 2, iw, ih); if (w.shot) { const n = ammo(); text(x, String(n), r - iw - 14, y0 + ih * 0.72, n ? '#fff' : '#ff6a5a', F(small ? 20 : 27), 'right', 5); } if (stripT > 0 || tip > 0) text(x, w.name, r, y0 + ih + (small ? 18 : 24), '#ffe27a', UI(small ? 11 : 13, 'bold '), 'right', 3); }
    if (wheel) { drawWheel(x, WW, HH, text, F, UI); buttons(); return; }
    // all he has, while he's choosing
    if (stripT > 0 && owned().length > 1) { const l = owned(), n = l.length, sw = Math.min(small ? 56 : 84, (WW - 40) / n - 5), sh = sw * 0.72, X0 = WW / 2 - (n * (sw + 5) - 5) / 2, Y = touch ? HH * 0.2 : (small ? 64 : 74) + (R.activities?.on ? 44 : 0); x.globalAlpha = Math.min(1, stripT * 2.5); l.forEach((q, i) => { const X = X0 + i * (sw + 5), on = q.id === SV.cur; box(x, X, Y, sw, sh, 7); x.fillStyle = on ? 'rgba(70,58,8,.85)' : 'rgba(10,14,10,.6)'; x.fill(); if (on) { x.lineWidth = 2.5; x.strokeStyle = '#ffd400'; x.stroke(); } if (q.shot && !SV.have[q.id]) x.globalAlpha *= 0.4; x.drawImage(gear.pic(q.id), X + 4, Y + sh / 2 - (sw - 8) * 0.2725, sw - 8, (sw - 8) * 0.545); x.globalAlpha = Math.min(1, stripT * 2.5); if (!touch) text(x, String(q.slot), X + 5, Y + 13, on ? '#ffd400' : '#cfcfcf', UI(11, 'bold '), 'left', 3); if (q.shot) text(x, String(SV.have[q.id]), X + sw - 4, Y + sh - 4, '#fff', UI(11, 'bold '), 'right', 3); }); x.globalAlpha = 1; }
    buttons();
  }
  function hint() {
    if (R.down || R.busy()) return null; const t = E.TOUCH(), p = padOn() && !t; if (tip > 0 && R.onFoot()) return t ? 'AIM, then HIT. Tap the picture for another weapon' : p ? `Hold ${E.padName('lt')} to aim, ${E.padName('rt')} to let fly. Hold ${E.padName('lb')} for yer weapons` : 'Hold the right mouse button to aim, left to let fly. Wheel or number keys to switch';
    if (R.car && carTip > 0) return t ? 'CHUCK: let fly out the window' : p ? `${E.padName('shoot')}: let fly out the window. Right stick looks about. Hold ${E.padName('horn')} for yer weapons` : 'Mouse to aim out the window, click (or G) to let fly'; return null;
  }
  let carTip = 0; R.on('enterCar', () => { touchAim = false; sx = 0; sy = -0.12; const w = W[SV.cur]; if (SV.cartip < 3 && w.shot && !w.melee && ammo() > 0) { SV.cartip++; carTip = 7; } }); R.on('lifted', () => strip()); R.on('backUp', () => { pend = null; touchAim = touchFire = false; blots.length = 0; for (const p of [...fights.keys()]) calm(p); });

  // ---- thumbs: AIM (held on till it's tapped again, CHUCK in a car), and the weapon's picture for the next one
  const thumb = (id, label, css, down, up) => { const b = document.createElement('div'); b.className = 'tb'; b.id = id; b.textContent = label; b.style.cssText = css; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { b.setPointerCapture(e.pointerId); } catch (_) {} down(b); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, () => up && up(b)); b.addEventListener('contextmenu', e => e.preventDefault()); document.getElementById('touch')?.append(b); return b; };
  const bAim = thumb('tbAim', 'AIM', 'left:170px;bottom:140px', () => { if (R.car) touchFire = true; else touchAim = !touchAim; }, () => { touchFire = false; }), bWep = thumb('tbWep', '', 'right:12px;top:90px;width:76px;height:50px;background:none;border:none', () => cycle(1)); let btn = '';
  function buttons() { if (!E.TOUCH()) return; const k = (R.car ? 'CHUCK' : 'AIM') + touchAim; if (k !== btn) { btn = k; bAim.textContent = R.car ? 'CHUCK' : 'AIM'; bAim.classList.toggle('on', touchAim && !R.car); } const y = document.getElementById('tbYock'); if (y && bAim.dataset.at !== y.style.left + y.style.top) { bAim.dataset.at = y.style.left + y.style.top; bAim.style.bottom = 'auto'; bAim.style.top = y.style.top; bAim.style.left = parseFloat(y.style.left) + 74 + 'px'; } bWep.style.top = G.H > G.W ? '182px' : '132px'; }

  // ---------------------------------------------------------------- the hooks
  let last = null;
  return {
    WEAPONS, give, has, current, holster, strip, fight, shoot, blast, choose, ammo: id => SV.have[idOf(id || SV.cur)] || 0, calm: p => calm(p), fighting: p => fights.has(p), blocking: a => guard(a), takes, get thumb() { return touchAim && E.TOUCH() && !R.car; }, pic: id => gear.pic(idOf(id) || 'fists'), cloud: (kind, x, y, owner) => cloud(kind, x, y, groundH(x, y) + 14, owner), get aiming() { return A.on; }, wheelPad, get wheel() { return !!wheel; }, get hidden() { return !!inCloud && inCloud.kind === 'flour'; }, get lying() { return lying; }, trace, HIT, at: A, level(p) { pitchW = p; }, mark(down) { marked = 0.16; markCol = down ? '#ff5a4a' : '#fff'; }, dropped, drop, fights, shots: SHOTS, gear,
    reset() {
      SV = R.slot('combat', DEF); if (!has(SV.cur)) SV.cur = 'fists'; fights.clear(); slows.clear(); recent.clear(); clouds.length = dirty.length = hops.length = blots.length = 0; call = null; callT = 0; inCloud = null; pend = null; lock = null; A.on = touchAim = touchFire = false; wheel = markP = null; press = -1; dash.t = 0; cd = comboT = stripT = tip = carTip = shake = recoil = 0; for (const p of SHOTS) p.on = false; for (const d of dropped) d.t = 0; if (lying) for (const o of lying) o.off = 0; else lie(); gear.clear(); R.cam.want = { d: 86, side: 9, fov: 62 }; last = null;
    },
    // how fast people are going, for leading a throw; then everything else
    update(dt) {
      if (R.G.state !== 'race') return; if (wheel && performance.now() - wheel.seen > 400) { wheel = null; press = -1; } if (carTip > 0) carTip -= dt; for (const p of G.peds) if (!p.gone) { if (p.lx !== undefined && dt > 0) { p.mvx = clamp((p.x - p.lx) / dt, -150, 150); p.mvy = clamp((p.y - p.ly) / dt, -150, 150); } p.lx = p.x; p.ly = p.y; }
      aiming(dt); hero(dt); brawl(dt); fly(dt); hang(dt); drag(dt); phone(dt); gather(dt); if (shake > 0) shake = Math.max(0, shake - dt * 2.6);
      if (A.on && !soft()) { A.k = (A.k || 0) - 1; if (A.k <= 0 && W[SV.cur].shot) { A.k = 4; look(0, 0, 700); A.hot = !!A.it; } } else A.hot = false;
    },
    draw(dt) {
      if (G.paused) dt = 0; drawHeld(dt); gear.airStart(); for (const p of SHOTS) if (p.on) { const v = hyp(p.vx, p.vy), k = p.kind === 'rocket' || p.kind === 'blob' ? 0 : p.t * p.spin; gear.airAdd(p.kind, p.x, p.h, p.y, Math.atan2(p.vy, p.vx), k || Math.atan2(p.vh, v), k * 0.6, p.kind === 'blob' ? 0.8 + (p.spin + 9) * 0.05 : p.kind === 'egg' ? 1.25 : 1.1); } gear.airEnd();
      drawHops(dt); gear.drawSplats(dt); const c = eye(), dark = R.clock.dark || 0; smoke.draw(dt, c, dark); spark.draw(dt, c, dark); drawLying(); if (shake > 0 && R.onFoot() && !E.CALM) { R.cam.gy = (R.cam.gy || 0) + Math.sin(G.now * 0.09) * shake * 1.6; }
    },
    attack(c) { if (R.moves?.swimming) return true; if (c.fireHit || E.TOUCH()) fire(true); else { const w = W[SV.cur]; swing(w.melee ? SV.cur : 'fists'); } return true; },   // (the punch key always punches, whatever's in his hand)
    jump() { if (!A.on || dash.cd > 0 || !lastIn || Math.abs(lastIn.r) + Math.max(0, -lastIn.f) < 0.3) return false; dash.t = 0.26; dash.cd = 0.75; dash.a = R.cam.yaw + Math.atan2(lastIn.r, lastIn.f); NOISE.whoosh(R.foot.x, R.foot.y); return true; },   // (aiming, and going sideways or back: out of the way)
    walk(dt, i) {
      lastIn = i; if (dash.t <= 0) return false; const m = me(), f = R.foot, x = f.x, y = f.y, v = 330 * (0.4 + dash.t / 0.26 * 0.8); m.x = x; m.y = y; R.step(m, Math.cos(dash.a) * v * dt, Math.sin(dash.a) * v * dt, 7); if (R.inRiver(m.x, m.y, 4) && !R.inRiver(x, y, 4) || !R.inB(m.x, m.y)) { m.x = x; m.y = y; } f.vx = (m.x - x) / Math.max(dt, 1e-3); f.vy = (m.y - y) / Math.max(dt, 1e-3); f.x = m.x; f.y = m.y; m.wait = 0; return true;
    },
    key(k) { if (R.busy()) return false; if (R.car && k === '0') { const l = owned().filter(w => w.slot === 10); if (l.length) choose(l[(l.findIndex(w => w.id === SV.cur) + 1) % l.length].id); else stripT = 2; return true; } if (R.car && /^[1-9]$/.test(k)) { const w = WEAPONS[+k - 1]; if (!choose(w.id)) stripT = 2; return true; } if (R.car && k === 'g') { ctl.fireHit = true; return true; } if (k === 'x') { if (SV.cur !== 'fists') { last = SV.cur; choose('fists'); } else if (last && has(last)) choose(last); else cycle(1); return true; } return false; },
    hud, hint,
  };
}
