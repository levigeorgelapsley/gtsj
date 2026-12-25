// How Dezzie gets about: walking with a bit of weight to him, jumping, hauling himself over walls and onto roofs, swimming, creeping,
// getting in and out of things, falling off them; what he does with himself when he's left standing; and his clothes.
// people/people.js draws it all. Others set p.pose on people; Dezzie's own goings-on here use p.body, which beats it.
//
// feet: how high his feet are, in the world. me.z is that less the ground under him, which is what everything else goes by.
import { OUTFITS as WARDROBE, KINDS } from '../people/people.js';

const GRAV = 820, HOP = 192, REACH = 54;   // (54: a bungalow's gutter from the ground, a two-storey one's from the roof of a van)
const HEAVES = ['Me hip!', 'Hhhnnngh', 'Up she goes', 'I was a gymnast, once', 'Oul\' knees, don\'t fail me', 'Give us a leg up, somebody'], OOFS = ['Me knees!', 'Oof', 'That\'ll be sore the marra', 'Right. That was stupid'];
const SHOVED = ['Watch it!', 'Mind yerself!', 'Excuse YOU', 'Hi! Where\'s the fire?', 'Manners, Dezzie!'], COLD = ['JAYS THAT\'S COLD', 'Me good socks!', 'It\'s up to me vest!'];

export function makeMoves(R) {
  const { E, G, THREE, scene, groundH, inRiver, clamp, lerp, rand, pick, wrapA, ctl, cam, sfx, puff, synth, S } = R, CR = E.creatures;
  const OUTFITS = WARDROBE.map(({ id, name, note, price }) => ({ id, name, note, price }));
  const blank = { wear: 'cardigan', own: ['cardigan', 'suit', 'boiler', 'pyjamas'], hinted: 0 }; let sv = R.slot('moves', blank);
  let mode = 'foot', T = 0, len = 1, vx = 0, vy = 0, vz = 0, feet = 0, lx = NaN, ly = NaN, on = null, onX = 0, onY = 0, onA = 0, from = null, get = null, crouched = false, idle = 0, fidget = null, nextFid = 6, step = 0, foot1 = 1, push = 0, brink = 0, breath = 0, blown = -99, quietT = 0, stroke = 0, jumpAt = -9, coyote = 0, danced = false, tally = 0, label = '';
  const say = (text, t = 1.6) => { if (R.me && !R.me.say) R.me.say = { text, t }; };
  const set = (body, t) => { const me = R.me; me.body = body; me.bodyT = t; };

  // ---------------------------------------------------------------- what there is to stand on, and to walk into
  // the walls, gates and hedges, by where they are
  const LOW = new Map(), CELL = 160, key = (x, y) => Math.floor(x / CELL) * 8192 + Math.floor(y / CELL);
  for (const q of [...(E.lows || []), ...(E.hedges || []).map(h => ({ ax: h.ax, ay: h.ay, bx: h.bx, by: h.by, h: h.kind === 'field' ? 17 : 22, w: h.kind === 'field' ? 11 : 14, leafy: true }))]) {
    const n = Math.ceil(Math.hypot(q.bx - q.ax, q.by - q.ay) / 80); let last = null; for (let k = 0; k <= n; k++) { const c = key(lerp(q.ax, q.bx, k / Math.max(1, n)), lerp(q.ay, q.by, k / Math.max(1, n))); if (c === last) continue; last = c; if (!LOW.has(c)) LOW.set(c, []); if (!LOW.get(c).includes(q)) LOW.get(c).push(q); }
  }
  // the nearest bit of the nearest one within reach: { q, x, y (on its middle line), d }
  const near = { q: null, x: 0, y: 0, d: 0 };
  function lowAt(x, y, reach) {
    near.q = null; near.d = reach; if (x > R.INSIDE) return null;
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { for (const l of [LOW.get(key(x + i * 40, y + j * 40)), E.STR && E.STR.lowsAt(x + i * 40, y + j * 40)]) if (l) for (const q of l) { const dx = q.bx - q.ax, dy = q.by - q.ay, u = clamp(((x - q.ax) * dx + (y - q.ay) * dy) / (dx * dx + dy * dy || 1), 0, 1), px = q.ax + dx * u, py = q.ay + dy * u, d = Math.hypot(px - x, py - y) - q.w / 2; if (d < near.d) { near.q = q; near.d = d; near.x = px; near.y = py; } } }
    return near.q;
  }
  // a house's roof over a point, in the world: the same sums real/houses.js built it with. NaN: not over it (or the yard behind)
  function roofAt(b, x, y) {
    const f = b.front; if (!f || b.church) return NaN; const u = (x - f.ox) * f.tx + (y - f.oz) * f.tz, o = (x - f.ox) * f.nx + (y - f.oz) * f.nz; if (u < -2 || u > f.L + 2 || o > 2 || o < -f.D - 2) return NaN;
    if (b.odd) return NaN; if (b.roofShape === 2) return f.base + (b.levels > 1 ? 10 + Math.min(b.tall ? 6 : 3, b.levels) * 34 : 43) + 5; if (b.shed) return f.base + 48 + Math.min(26, f.D * 0.13) * (1 - Math.min(1, Math.abs(o + f.D / 2) / (f.D / 2)));
    const two = b.levels > 1, hw = two ? 10 + Math.min(3, b.levels) * 34 : 43, D = f.D > 104 ? 80 : f.D, rise = Math.min(two ? 34 : 30, D * 0.37), hip = !two && b.roofShape === 1 && f.L > D * 1.05 ? D * 0.5 : 0;
    if (o >= -D - 2) { let k = 1 - Math.min(1, Math.abs(o + D / 2) / (D / 2)); if (hip) k = Math.min(k, clamp(u / hip, 0, 1), clamp((f.L - u) / hip, 0, 1)); return f.base + hw + rise * k; }
    const h5 = E.hash((b.x | 0) + 85, (b.y | 0) - 25), w = Math.min(74, f.L * 0.62), a = h5 < 0.5 ? 0 : f.L - w; if (u < a - 2 || u > a + w + 2) return NaN;
    return f.base + (two ? hw - 16 : hw - 5) + Math.min(rise - 5, w * 0.34) * (1 - Math.min(1, Math.abs(u - a - w / 2) / (w / 2)));
  }
  // the shape of a car from the side: how high it is at eleven places from tail to nose, found once for each kind by dropping a line on it
  const SHAPES = new Map(), ray = new THREE.Raycaster(), DOWN = new THREE.Vector3(0, -1, 0), rv = new THREE.Vector3(); ray.camera = new THREE.PerspectiveCamera();   // (lamps are sprites: they ask)
  function shapeOf(c) {
    const k = c.type + (c.garda ? 'g' : ''); let q = SHAPES.get(k); if (q) return q; const v = G.R.cars.get(c); if (!v || c.dead) return null; const rider = v.rider && v.rider.mesh, was = v.G.visible; q = []; v.G.updateMatrixWorld(true);
    for (let i = 0; i < 11; i++) { let h = 0; for (const z of [-0.45, 0, 0.45]) { ray.set(rv.set((i / 10 - 0.5) * c.len * 0.94, 90, z * c.wid * 0.8).applyMatrix4(v.G.matrixWorld), DOWN); ray.far = 120; for (const t of ray.intersectObject(v.L, true)) { let o = t.object, skip = false; while (o) { if (o === rider) skip = true; o = o.parent; } if (!skip) { h = Math.max(h, t.point.y - v.G.position.y); break; } } } q.push(h); }
    v.G.visible = was; SHAPES.set(k, q); return q;
  }
  // what its wheels are on: a boat's on the water and not the bottom of it, and a car could be on a ramp or a roof
  const footing = c => c.zz !== undefined && (c.boat || c.air || c.raised || c.alt > 0) ? c.zz : groundH(c.x, c.y);
  const climbable = c => !c.bike && c.len > 45 && !(c.sunk > 0) && !(c.alt > 20) && !c.scrapped;
  function carTop(c, x, y, pad = 0) {   // its top there, in the world; NaN if that's not over it
    const dx = x - c.x, dy = y - c.y, ca = Math.cos(c.angle), sa = Math.sin(c.angle), u = dx * ca + dy * sa, v = -dx * sa + dy * ca; if (Math.abs(u) > c.len / 2 + pad || Math.abs(v) > c.wid / 2 + pad) return NaN;
    const q = shapeOf(c); if (!q) return NaN; const f = clamp((u / c.len / 0.94 + 0.5) * 10, 0, 10), i = Math.min(9, f | 0); return footing(c) + lerp(q[i], q[i + 1], f - i);
  }
  // whatever the scenery module has built there (its answer may be a height above the ground, or in the world: whichever makes sense)
  function placeTop(x, y) { const f = R.places && R.places.topAt; if (!f) return NaN; let h = f(x, y); if (h && typeof h === 'object') h = h.h ?? h.top ?? h.y; if (!(h > 0)) return NaN; const g = groundH(x, y); return h < g ? g + h : h; }
  // the highest thing that can be stood on at a point that's no higher than max. under: what it was
  let under = null;
  function floorAt(x, y, max) {
    let h = groundH(x, y); under = null; if (x > R.INSIDE) return h; const p = placeTop(x, y); if (p <= max && p > h) { h = p; under = 'place'; }
    for (const c of G.cars) if (Math.abs(c.x - x) < 60 && Math.abs(c.y - y) < 60 && climbable(c)) { const q = carTop(c, x, y, 2); if (q <= max && q > h) { h = q; under = c; } }
    if (max > h + 30) for (const b of E.bldsBy(x, y)) { const q = roofAt(b, x, y); if (q <= max && q > h) { h = q; under = b; } }
    return h;
  }
  const others = R.mods;   // (the other modules' solid things)
  // move him (or p) and keep him out of what's solid at that height. True if something stopped him
  function shift(p, dx, dy, r = 7) {
    const X = p.x + dx, Y = p.y + dy; p.x = X; p.y = Y; const out = p.x > R.INSIDE;
    if (!out) {
      for (const b of E.bldsBy(p.x, p.y)) { if (b.prop) { if (feet > b.top - 9) continue; } else if (b.front && !b.church) { const q = roofAt(b, p.x, p.y); if (feet > (q === q ? q : b.front.base + (b.shed ? 48 : b.levels > 1 ? 78 : 38)) - 9) continue; } R.pushOut(p, b.x, b.y, b.w / 2, b.h / 2, b.a, r); }
      for (const t of E.treesBy(p.x, p.y)) { const ax = p.x - t.x, ay = p.y - t.y; if (Math.abs(ax) > 40 || Math.abs(ay) > 40) continue; const d = Math.hypot(ax, ay) || 1, m = t.r * 0.22 + r; if (d < m) { p.x = t.x + ax / d * m; p.y = t.y + ay / d * m; } }
      for (const c of G.cars) if (c !== on && Math.abs(c.x - p.x) < 90 && Math.abs(c.y - p.y) < 90 && !(c.sunk > 0) && !(c.alt > 20)) { if (feet > footing(c) + 8 && climbable(c)) { const q = carTop(c, p.x, p.y, 8); if (feet > q - 6) continue; } R.pushOut(p, c.x, c.y, c.len / 2, c.wid / 2, c.angle, r - 1); }
      const g = groundH(p.x, p.y); for (let k = 0; k < 2; k++) if (lowAt(p.x, p.y, r - 1) && feet < g + near.q.h - 4) { let ax = p.x - near.x, ay = p.y - near.y, d = Math.hypot(ax, ay); if (d < 0.01) { ax = -dx || 1; ay = -dy; d = Math.hypot(ax, ay); } const m = near.q.w / 2 + r - 1; p.x = near.x + ax / d * m; p.y = near.y + ay / d * m; }
    }
    const pt = out ? NaN : placeTop(p.x, p.y); for (const m of others) if (m.solid && !(m === R.places && feet > pt - 7)) m.solid(p, r);
    return Math.hypot(p.x - X, p.y - Y) > Math.hypot(dx, dy) * 0.4 + 0.01;
  }

  // ---------------------------------------------------------------- noises
  const isRoad = (x, y) => R.roadEdge(x, y) < 6 || R.onSide(x, y, 4);
  const surface = (x, y) => x > R.INSIDE ? 'floor' : on ? on === 'place' ? 'hard' : on.len ? 'tin' : on.shed ? 'tin' : 'slate' : groundH(x, y) < -2 && inRiver(x, y, 0) ? 'wet' : isRoad(x, y) ? 'road' : R.inBuilding(x, y, 40) ? 'hard' : 'grass';
  // [filter from, to, how long, how loud, a tone under it]
  const STEPS = { road: [1700, 500, 0.06, 0.05, 120], hard: [2200, 700, 0.055, 0.055, 150], floor: [900, 260, 0.07, 0.06, 105], tin: [3200, 1300, 0.12, 0.06, 240], slate: [2600, 1500, 0.07, 0.05, 330], grass: [900, 1900, 0.1, 0.035, 0], wet: [700, 1600, 0.17, 0.08, 0] };
  function tread(loud) { const me = R.me, s = STEPS[surface(me.x, me.y)], w = R.clock.wet > 0.4 ? 1.3 : 1, k = rand(0.85, 1.15); foot1 = -foot1; synth({ noise: true, f0: s[0] * k, f1: s[1] * k, t: s[2] * w, g: s[3] * loud }); if (s[4]) synth({ type: 'sine', f0: s[4] * k, f1: s[4] * 0.6, t: 0.05, g: s[3] * loud * 1.1 }); if (sv.wear === 'boiler' || sv.wear === 'santa') synth({ type: 'sine', f0: 210 * k, f1: 420 * k, t: 0.07, g: 0.012 * loud, at: 0.06 }); }   // (wellies)
  const grunt = (hard = 1) => { synth({ type: 'sawtooth', f0: 150, f1: 105, t: 0.16 + 0.14 * hard, g: 0.05 }); synth({ noise: true, f0: 700, f1: 380, t: 0.2 + 0.15 * hard, g: 0.05 * hard }); };
  const splash = (n = 14, g = 0.9) => { const me = R.me; puff(me.x, me.y, n, '#cfe8fa', 120 + n * 3, 5, 0.7, 320, 'puff', Math.max(2, -groundH(me.x, me.y) + 2)); if (n > 9) sfx('splash', { g }); else synth({ noise: true, f0: 500, f1: 1500, t: 0.2, g: 0.05 * g }); };

  // ---------------------------------------------------------------- getting over things
  // is there something in front of him that he could get up? -> { over, x1, y1, h1, top, what }
  const plan = { over: false, x0: 0, y0: 0, h0: 0, x1: 0, y1: 0, h1: 0, top: 0, what: null };
  function ahead(a, reach = 20) {
    const me = R.me, ca = Math.cos(a), sa = Math.sin(a); if (me.x > R.INSIDE) return null; let best = null;
    // a wall, a gate or a hedge: over, not up
    if (lowAt(me.x + ca * 5, me.y + sa * 5, reach - 6)) { const q = near.q, g = groundH(near.x, near.y) - 1.5, ax = near.x - me.x, ay = near.y - me.y, d = Math.hypot(ax, ay) || 1; if (feet < g + q.h - 4 && (ax * ca + ay * sa) / d > 0.25) { let nx = -(q.by - q.ay), ny = q.bx - q.ax; const l = Math.hypot(nx, ny); nx /= l; ny /= l; if (nx * ca + ny * sa < 0) { nx = -nx; ny = -ny; }
      const w = q.w / 2 + 10, x1 = near.x + nx * w, y1 = near.y + ny * w; if (R.inB(x1, y1) && !R.inBuilding(x1, y1, 6)) best = Object.assign(plan, { over: true, x0: near.x - nx * (q.w / 2 + 6), y0: near.y - ny * (q.w / 2 + 6), x1, y1, h1: groundH(x1, y1), top: g + q.h, what: q }); } }
    if (best) return best;
    for (let d = 8; d <= reach + 4; d += 4) {
      const x = me.x + ca * d, y = me.y + sa * d; let h = NaN, what = null; const p = placeTop(x, y); if (p > feet + 9 && p < feet + REACH) { h = p; what = 'place'; }
      if (!what) for (const c of G.cars) if (Math.abs(c.x - x) < 60 && Math.abs(c.y - y) < 60 && climbable(c) && Math.hypot(c.vx, c.vy) < 60) { const q = carTop(c, x, y); if (q > feet + 6 && q < feet + REACH) { h = q; what = c; } }
      if (!what) for (const b of E.bldsBy(x, y)) { const q = roofAt(b, x, y); if (q > feet + 9 && q < feet + REACH) { h = q; what = b; } }
      if (!what) continue;
      const x1 = me.x + ca * (d + 9), y1 = me.y + sa * (d + 9), top = floorAt(x1, y1, feet + REACH + 14); if (top < h - 14) { const q = what === 'place' && beyond(ca, sa, d, h); if (q) return q; continue; }   // (nothing to stand on when he gets there)
      return Object.assign(plan, { over: false, x0: me.x + ca * Math.max(0, d - 9), y0: me.y + sa * Math.max(0, d - 9), x1, y1, h1: top, top: h, what });
    }
    return null;
  }
  // a yard wall or a rail: too thin to stand on, so he goes over it. (Not up a pole: it has to be there on either side of him too)
  function beyond(ca, sa, d, h) {
    const me = R.me, X = me.x + ca * d, Y = me.y + sa * d; for (const s of [-7, 7]) if (!(Math.max(placeTop(X - sa * s, Y + ca * s), placeTop(X - sa * s + ca * 4, Y + ca * s + sa * 4)) > h - 6)) return null;
    for (let k = d + 2; k < d + 22; k += 2) { if (placeTop(me.x + ca * k, me.y + sa * k) > h - 14) continue; const x1 = me.x + ca * (k + 9), y1 = me.y + sa * (k + 9); if (!R.inB(x1, y1) || R.inBuilding(x1, y1, 5) || inRiver(x1, y1, 0)) return null; return Object.assign(plan, { over: true, x0: me.x + ca * Math.max(0, d - 9), y0: me.y + sa * Math.max(0, d - 9), x1, y1, h1: groundH(x1, y1), top: h, what: 'place' }); } return null;
  }
  function climb(q, a) {
    if (R.wind < 0.06) { say('Not a hope. Give us a minute'); return false; }
    const me = R.me, up = q.top - feet; mode = 'climb'; T = 0; len = (q.over ? 0.42 : 0.5) + up * (q.over ? 0.013 : 0.0125); from = { ...q, x: me.x, y: me.y, h: feet, a: q.over ? Math.atan2(q.y1 - q.y0, q.x1 - q.x0) : a, grunted: false }; crouched = false; vx = vy = vz = 0; on = null; R.wind = Math.max(0, R.wind - 0.05 - up * 0.002); synth({ noise: true, f0: 1400, f1: 500, t: 0.12, g: 0.07 });
    return true;
  }
  function climbing(dt) {
    const q = from, me = R.me; T = Math.min(1, T + dt / len); const c = q.what && q.what.len ? q.what : null; if (c && Math.hypot(c.vx, c.vy) > 90) { fall(); say('Hold her still!'); return; }
    if (T > 0.2 && !q.grunted) { q.grunted = true; grunt(clamp((q.top - q.h) / 40, 0.3, 1)); if (Math.random() < 0.3) say(pick(HEAVES)); if (q.what.leafy) puff(me.x, me.y, 7, '#3f7a34', 40, 3, 0.9, 120, 'puff', 20); }
    const s = t => t * t * (3 - 2 * t), a = s(clamp(T / 0.16, 0, 1)), up = s(clamp((T - 0.16) / 0.62, 0, 1)), acr = s(clamp((T - (q.over ? 0.52 : 0.58)) / 0.38, 0, 1)), dn = q.over ? s(clamp((T - 0.86) / 0.14, 0, 1)) : 0;
    const hold = q.over ? q.top - 7 : q.h1; feet = lerp(lerp(q.h, hold, up), Math.max(q.h1, hold - 9), dn); me.x = lerp(lerp(q.x, q.x0, a), q.x1, acr); me.y = lerp(lerp(q.y, q.y0, a), q.y1, acr); me.face = me.face + wrapA(q.a - me.face) * Math.min(1, dt * 14); me.wait = 1; set('climb', T);
    if (T >= 1) { mode = 'foot'; set(null); if (q.over) { mode = 'air'; vz = -40; vx = Math.cos(q.a) * 40; vy = Math.sin(q.a) * 40; } else { floorAt(me.x, me.y, feet + 8); board(under); me.stagAt = G.now - 260; if (c) { synth({ type: 'triangle', f0: 170, f1: 60, t: 0.2, g: 0.12 }); if (c.ai && !c.story) { c.scared = 5; R.addText(c.x, c.y, pick(['GET DOWN OFF ME CAR!', 'Dezzie! The PAINTWORK!', 'I\'m drivin\' off, so I am!']), '#fff', 20, 1.6); } } if (q.what.front && ++tally === 1) say('Ye can see Raphoe from here', 2.4); } }
  }
  const fall = () => { mode = 'air'; vz = Math.min(vz, 0); set(null); };
  // standing on something that moves: he goes with it
  function board(q) { on = q || null; if (on && on.len) { const c = on, dx = R.me.x - c.x, dy = R.me.y - c.y, ca = Math.cos(c.angle), sa = Math.sin(c.angle); onX = dx * ca + dy * sa; onY = -dx * sa + dy * ca; onA = c.angle; } }
  function carried() {
    const c = on; if (!c || !c.len) return; const me = R.me; if (c.scrapped || c.sunk > 0 || !G.cars.includes(c)) { on = null; return; } const v = Math.hypot(c.vx, c.vy), turn = Math.abs(wrapA(c.angle - onA)), ca = Math.cos(c.angle), sa = Math.sin(c.angle);
    me.x = c.x + onX * ca - onY * sa; me.y = c.y + onX * sa + onY * ca; me.face += wrapA(c.angle - onA); onA = c.angle; feet = Math.max(feet, carTop(c, me.x, me.y, 4) || 0);
    if (v > 60 && Math.random() < 0.004) say(pick(['Woohoo!', 'I\'m too oul\' for this', 'WHEEEE']));
    if (v > 330 || v > 130 && turn > 0.045) { on = null; feet += 4; const a = Math.atan2(c.vy, c.vx); R.knock(a, v * 0.7); sfx('scream', { g: 0.6 }); R.hurtPlayer(6 + v * 0.03, { kind: 'fall' }); }   // (as far as it goes)
  }
  function land(h) {   // h: how fast he came down
    const me = R.me; mode = 'foot'; me.air = false; me.vz = 0; feet = floorAt(me.x, me.y, feet + 10); board(under); vz = 0; tread(clamp(h / 130, 0.8, 3)); if (h > 190) { vx *= 0.45; vy *= 0.45; }
    if (h > 285) { const n = (h - 285) * 0.26; me.stagAt = G.now; R.hurtPlayer(n, { kind: 'fall' }); sfx('thud', { g: 0.8 }); puff(me.x, me.y, 8, 'rgba(150,140,120,.6)', 60, 6, 0.6, 0, 'puff', me.z + 2); if (!R.down) { if (h > 352) { me.state = 'down'; me.downT = 1.3 + (h - 350) * 0.004; me.lieA = -1; me.hitBy = null; sfx('scream', { g: 0.5 }); } else say(pick(OOFS)); } } else if (h > 215) { me.stagAt = G.now - 200; grunt(0.4); }
  }

  // ---------------------------------------------------------------- the Foyle
  const deep = (x, y) => x < R.INSIDE && groundH(x, y) < -17 && inRiver(x, y, 30);
  function intoWater(hard) { const me = R.me; mode = 'swim'; on = null; crouched = false; me.air = false; T = 0; vx *= 0.3; vy *= 0.3; feet = 0.4; splash(hard ? 34 : 16, hard ? 1 : 0.6); G.player.stats.swims++; brink = 0; say(pick(COLD), 1.8); R.emit('swim', true); }
  function swim(dt, i, l) {
    const me = R.me; if (T > 0) { T += dt; me.flail = true; set('swim', 0); me.wait = 1; vx = vy = 0; feet = 0.4 - T * 1.6; if ((stroke -= dt) <= 0) { stroke = 0.24; splash(6, 1); } if (T > 1.2 && !me.say) say('GLUB', 1.4); if (T > 3.4) ashore(); return; }
    const fast = i.run && R.wind > 0.05, v = (fast ? 50 : 31) * Math.min(1, l), a = cam.yaw + Math.atan2(i.r, i.f), k = Math.min(1, dt * 1.7); vx += (Math.cos(a) * v - vx) * k; vy += (Math.sin(a) * v - vy) * k; if (l > 0.08) me.face += clamp(wrapA(a - me.face), -dt * 2.6, dt * 2.6);
    shift(me, vx * dt, vy * dt); if (!R.inB(me.x, me.y)) { me.x = lx; me.y = ly; R.edge(); } feet = 0.4; me.wait = 0; me.flail = false; set('swim', 1); R.wind = clamp(R.wind - dt * (l < 0.08 ? 0.012 : fast ? 0.085 : 0.034) / (R.stamina || 1), 0, 1);
    if ((stroke -= dt * (0.6 + Math.hypot(vx, vy) / 40)) <= 0) { stroke = 0.62; synth({ noise: true, f0: 420, f1: 1300, t: 0.22, g: 0.05 }); puff(me.x + Math.cos(me.face) * 9, me.y + Math.sin(me.face) * 9, 3, '#dff0fb', 34, 3, 0.5, 160, 'puff', 1 - groundH(me.x, me.y)); }
    if (R.wind < 0.22 && !me.say && Math.random() < dt * 0.5) say(pick(['Me arms!', 'Is there a lifeguard?', 'I only learned the one stroke']), 1.6);
    if (R.wind <= 0) { T = 0.01; sfx('scream', { g: 0.5 }); say('HELP! I\'M A PENSIONER!', 1.6); }
    else if (groundH(me.x, me.y) > -14) { mode = 'foot'; set(null); feet = groundH(me.x, me.y); me.stagAt = G.now; splash(8, 0.6); R.emit('swim', false); }
  }
  function ashore() {
    const me = R.me, f = R.foot, r = E.riverNear(me.x, me.y), d = Math.max(1, r.d), nx = (me.x - r.x) / d, ny = (me.y - r.y) / d; let k = r.h + 20, x = 0, y = 0; for (let n = 0; n < 14; n++, k += 12) { x = r.x + nx * k; y = r.y + ny * k; if (groundH(x, y) > 1 && !R.inBuilding(x, y, 8)) break; }
    me.flail = false; set(null); mode = 'foot'; T = 0; vx = vy = 0; R.moveTo(clamp(x, E.bounds[0] + 20, E.bounds[2] - 20), clamp(y, E.bounds[1] + 20, E.bounds[3] - 20), Math.atan2(ny, nx)); lx = f.x; ly = f.y; feet = groundH(f.x, f.y); R.wind = 0.3; R.hp = Math.max(8, R.hp - 25); me.state = 'down'; me.downT = 2.4; me.lieA = -1; me.hitBy = { x: me.x, y: me.y, who: { complaints: ['Never again. NEVER again.', 'I\'ve a trout down me trousers', 'I was doin\' rightly till I wasn\'t', 'Me fags are soakin\''] } }; R.HUD.card('WASHED ASHORE', pick(['Even the Foyle didn\'t want him', 'A seal pushed him the last of it', 'The tide sent him back']), '#8fd0ff', 3); splash(20, 0.8); R.emit('swim', false);
  }
  // a car that's gone in floats on a bit with him in it, then he's out of it and swimming, and it goes down
  function sinking(dt) {
    for (const c of G.cars) if (c.sunk > 0 && c.sinkT !== undefined) {
      c.sinkT += dt; if (c.sinkT < 1.35) { c.sunk = 1.29; const r = E.riverNear(c.x, c.y), d = Math.max(1, r.d), v = Math.max(45, 150 * (1 - c.sinkT)); if (groundH(c.x, c.y) > -34) { c.x += (r.x - c.x) / d * v * dt; c.y += (r.y - c.y) / d * v * dt; } if (Math.random() < 0.5) puff(c.x + rand(-20, 20), c.y + rand(-20, 20), 1, '#cfe8fa', 26, 5, 0.7, 40, 'puff', 3 - groundH(c.x, c.y)); }
      else if (c === R.car) { R.leave(true); const s = -Math.sin(c.angle), k = Math.cos(c.angle), w = c.wid / 2 + 12, f = R.foot; let x = c.x + s * w, y = c.y + k * w; if (groundH(x, y) > groundH(c.x - s * w, c.y - k * w)) { x = c.x - s * w; y = c.y - k * w; } f.x = R.me.x = lx = x; f.y = R.me.y = ly = y; feet = 0.4; if (deep(x, y)) intoWater(false); else feet = groundH(x, y); R.HUD.note(pick(['She\'s away to the bottom', 'That\'s the no-claims bonus gone', 'Swim, Dezzie!']), '#8fd0ff'); }
      if (c.sunk < 0.1) { c.sinkT = undefined; if (c === R.car || c.story || c.keep) continue; if (c.home) { Object.assign(c, { x: c.home.x, y: c.home.y, angle: c.home.a, speed: 0, vx: 0, vy: 0, pvx: 0, pvy: 0, sunk: 0, hp: 100, stolen: false, fuse: undefined, warned: false }); R.locate(c, true); } else R.scrap(c); }
    } else if (c.sunk > 0 && c === R.car && !c.boat) c.sinkT = 0;
  }

  // ---------------------------------------------------------------- in and out of things
  // a door that opens, for whichever car he's at: a panel in its own colour and the dark of the inside behind it
  const door = new THREE.Group(), panel = new THREE.Group(), doorMat = new THREE.MeshStandardMaterial({ color: '#888', roughness: 0.4, metalness: 0.2, side: THREE.DoubleSide }), dark = new THREE.MeshBasicMaterial({ color: '#121316', side: THREE.DoubleSide }), cabin = (() => { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 128; c.height = 128; x.fillStyle = '#26282d'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#4a4d55'; x.beginPath(); x.roundRect(14, 26, 30, 74, 10); x.fill(); x.beginPath(); x.roundRect(18, 78, 62, 26, 9); x.fill(); x.fillStyle = '#5a5d66'; x.beginPath(); x.roundRect(19, 10, 20, 15, 5); x.fill(); x.beginPath(); x.roundRect(98, 48, 30, 24, 6); x.fill(); x.strokeStyle = '#1a1b1e'; x.lineWidth = 4; x.beginPath(); x.ellipse(93, 52, 5, 17, 0.35, 0, 7); x.stroke(); x.fillStyle = '#0b0b0d'; x.fillRect(0, 112, 128, 16); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide }); })(), glass = new THREE.MeshStandardMaterial({ color: '#9fb6c4', roughness: 0.1, transparent: true, opacity: 0.45, side: THREE.DoubleSide });
  { const box = (w, h, d, m, x, y, z) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); q.position.set(x, y, z); return q; }; panel.add(box(19, 11, 1.4, doorMat, -9.5, 10.5, 0), box(17, 0.9, 1, doorMat, -8.8, 24, 0), box(0.9, 8, 1, doorMat, -17, 20, 0), box(15.5, 7.4, 0.4, glass, -9, 19.8, 0), box(3, 0.8, 0.6, dark, -16, 13.6, 0.9)); const hole = new THREE.Mesh(new THREE.PlaneGeometry(16, 13), cabin); hole.position.set(-9, 12.6, -0.35); door.add(panel, hole); door.visible = false; scene.add(door); }
  let doorC = null, doorS = 1, doorK = 0, doorW = 0;
  const hasDoor = c => !c.bike && !c.boat && !c.air && c.type !== 'tractor' && c.type !== 'quad' && c.len > 45, tall = c => { const q = shapeOf(c); return q ? clamp(Math.max(...q) / 30, 0.95, 1.25) : 1; };
  // the colour of its side: its material, times what's painted on that corner, times the dot of its picture there (found once for each colour of each car)
  const flat = new THREE.Color('#a7abb0'), COLS = new Map(), dot = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); dot.canvas.width = dot.canvas.height = 1;
  function paintOf(c, side) {
    const k = c.type + (c.paint || '') + (c.garda ? 'g' : ''); if (COLS.has(k)) return COLS.get(k); const v = G.R.cars.get(c); if (!v) return flat; v.G.updateMatrixWorld(true); let col = flat;
    for (const h of [12, 14, 10, 16]) {
      ray.set(rv.set(c.len * -0.04, h, side * 40).applyMatrix4(v.G.matrixWorld), new THREE.Vector3(Math.sin(c.angle) * side, 0, -Math.cos(c.angle) * side)); ray.far = 60; const t = ray.intersectObject(v.L, true)[0]; if (!t) continue;
      const m = Array.isArray(t.object.material) ? t.object.material[t.face.materialIndex] : t.object.material, vc = t.object.geometry.attributes.color, q = new THREE.Color(1, 1, 1); if (m.transparent) continue; if (m.color) q.copy(m.color); if (vc && m.vertexColors) q.multiply(new THREE.Color(vc.getX(t.face.a), vc.getY(t.face.a), vc.getZ(t.face.a)));
      const im = m.map && m.map.image; if (im && im.width && t.uv) try { const u = t.uv.x - Math.floor(t.uv.x), w = t.uv.y - Math.floor(t.uv.y); dot.drawImage(im, Math.min(im.width - 1, u * im.width | 0), Math.min(im.height - 1, (m.map.flipY ? 1 - w : w) * im.height | 0), 1, 1, 0, 0, 1, 1); const d = dot.getImageData(0, 0, 1, 1).data; q.multiply(new THREE.Color().setRGB(d[0] / 255, d[1] / 255, d[2] / 255, THREE.SRGBColorSpace)); } catch (e) { /* a picture that can't be read back: its plain colour will do */ }
      col = q; if (Math.max(q.r, q.g, q.b) > 0.03) break;
    }
    COLS.set(k, col); return col;
  }
  function openDoor(c, side) { doorC = hasDoor(c) ? c : null; doorS = side; doorW = 1; if (!doorC) return; doorMat.color.copy(paintOf(c, side)).multiplyScalar(0.8); synth({ type: 'square', f0: 900, f1: 500, t: 0.03, g: 0.05 }); synth({ type: 'triangle', f0: 260, f1: 190, t: 0.12, g: 0.05, at: 0.05 }); }
  function doors(dt) {
    doorK += clamp(doorW - doorK, -dt * 6, dt * 7); const c = doorC; const own = !!c && !!R.craft?.door?.(c, doorS, doorW === 0 && doorK < 0.03 ? 0 : doorK);   // (its own door, if that can be cut out of it)
    door.visible = !!c && !own && doorK > 0.02 && !c.dead && !(c.sunk > 0); if (!door.visible) { if (c && doorW === 0 && !(own && doorK > 0.02)) { doorC = null; } return; }
    const s = -Math.sin(c.angle), k = Math.cos(c.angle), w = doorS * (c.wid / 2 + 0.4), h = c.len * 0.17, ca = Math.cos(c.angle), sa = Math.sin(c.angle), t = tall(c); door.position.set(c.x + ca * h + s * w, groundH(c.x, c.y), c.y + sa * h + k * w); door.rotation.y = -c.angle; door.scale.set(1, t, doorS); panel.rotation.y = -doorK * 1.15;
  }
  // where he stands to get in
  function doorway(c, side, out = 10) { const s = -Math.sin(c.angle), k = Math.cos(c.angle), w = side * (c.wid / 2 + out), h = c.bike ? 0 : R.craft?.doorX?.(c) ?? c.len * -0.02; return [c.x + Math.cos(c.angle) * h + s * w, c.y + Math.sin(c.angle) * h + k * w]; }
  const BRAKE = { up: false, down: true, steer: 0, hand: true, boost: false }, halt = c => ({ ...BRAKE, down: c.speed > 4 });
  function getIn(c) {
    const me = R.me; if (mode === 'climb' || mode === 'roll' || mode === 'out') return; const v = Math.hypot(c.vx, c.vy); if (v > 170) { say('Slow DOWN, would ye!'); return; }
    if (mode === 'swim' && !c.boat) return; const side = (me.x - c.x) * -Math.sin(c.angle) + (me.y - c.y) * Math.cos(c.angle) < 0 ? -1 : 1, who = !!(c.ai || c.copOn);
    get = { c, side, who, ai: c.ai, x: me.x, y: me.y, f: feet, k: 0, walk: 0, open: 0.16, haul: who ? 0.34 : 0, sit: hasDoor(c) ? 0.22 : 0.3, bolt: who && !c.story && !c.copOn && !R.combat?.current && Math.random() < 0.08 }; const [x, y] = doorway(c, side, c.boat ? -5 : 10); get.walk = clamp(Math.hypot(x - me.x, y - me.y) / 150, 0.04, 0.3); if (c.ai) { c.ai = halt; } mode = 'in'; T = 0; crouched = false; on = null; me.air = false; vx = vy = 0; me.jump = 0;
  }
  function letGo(text) { const q = get; get = null; mode = 'foot'; set(null); doorW = 0; if (q && q.c.ai === halt) { q.c.ai = q.ai; q.c.scared = 4; q.c.jam = 5; } else if (q && q.c.turfed) { q.c.stolen = true; } if (text) say(text); feet = floorAt(R.me.x, R.me.y, feet + 6); }
  function gettingIn(dt) {
    const q = get, c = q.c, me = R.me; T += dt; const [x, y] = doorway(c, q.side, c.boat ? -5 : 10), h = c.boat ? footing(c) + 6 : floorAt(x, y, footing(c) + 8), a = c.angle, fx = Math.atan2(c.y - y, c.x - x); me.wait = 1;
    if (c.dead || c.scrapped || c.sunk > 0 || R.down || Math.hypot(c.x - me.x, c.y - me.y) > c.len / 2 + 42) { letGo(R.down ? '' : 'Come back here!'); return; }
    let t = T; const face = b => { me.face += wrapA(b - me.face) * Math.min(1, dt * 16); };
    if (t < q.walk) { const k = t / q.walk; me.x = lerp(q.x, x, k); me.y = lerp(q.y, y, k); me.wait = 0; feet = c.boat ? lerp(q.f, h, k) + Math.sin(k * Math.PI) * 9 : floorAt(me.x, me.y, lerp(q.f, h, k) + 6); face(Math.atan2(y - q.y, x - q.x)); return; } t -= q.walk;
    if (q.k < 1) { q.k = 1; if (q.bolt) { letGo('He\'s locked the door!'); return; } openDoor(c, q.side); }
    if (t < q.open + q.haul) { me.x = x; me.y = y; feet = h; face(fx); set(q.who && t > q.open * 0.5 ? 'haul' : 'door', t / q.open); if (q.who && q.k < 2 && t > q.open + q.haul * 0.55) { q.k = 2; R.turf(c, q.side); grunt(0.5); } return; } t -= q.open + q.haul; if (q.who && q.k < 2) { q.k = 2; R.turf(c, q.side); }
    if (t < q.sit) { const k = t / q.sit, e = k * k * (3 - 2 * k), [ix, iy] = doorway(c, q.side * 0.25, 0); me.x = lerp(x, ix, e); me.y = lerp(y, iy, e); feet = footing(c) + (c.bike || !hasDoor(c) ? Math.sin(k * Math.PI) * 8 + 5 * e : 3 * e); face(a + (hasDoor(c) ? 0 : 0)); set('sit', Math.min(1, k * 1.4)); return; }
    finish();
  }
  function finish() { const q = get; if (!q) return; if (q.who && !q.c.turfed && (q.c.ai || q.c.copOn)) R.turf(q.c, q.side); get = null; mode = 'foot'; set(null); R.me.air = false; doorW = 0; R.enter(q.c); if (hasDoor(q.c)) synth({ noise: true, f0: 500, f1: 120, t: 0.12, g: 0.16, at: 0.1 }); }
  function gotOut(c) {   // (he's already standing beside it as far as anything else knows: this is him climbing out)
    const me = R.me, f = R.foot; lx = f.x; ly = f.y; vx = vy = 0; on = null; if (c.alt > 12) { feet = groundH(f.x, f.y) + c.alt; vz = 0; vx = c.vx * 0.8; vy = c.vy * 0.8; mode = 'air'; return; }
    feet = floorAt(f.x, f.y, Math.max(groundH(f.x, f.y), footing(c)) + 6); if (!c.boat && feet < footing(c) - 24) { feet = footing(c); mode = 'air'; return; }   // (she's on the edge of a roof, and there's nothing out this side)
    if (deep(f.x, f.y) && feet < 1) { intoWater(false); return; } mode = 'out'; T = 0; const side = (f.x - c.x) * -Math.sin(c.angle) + (f.y - c.y) * Math.cos(c.angle) < 0 ? -1 : 1, [x, y] = doorway(c, side * 0.25, 0); from = { x, y }; me.x = x; me.y = y; set('sit', 1); openDoor(c, side); doorK = 0.7;
  }
  function gettingOut(dt) { const me = R.me, f = R.foot; T += dt / 0.3; const k = clamp(T, 0, 1), e = k * k * (3 - 2 * k); me.x = lerp(from.x, f.x, e); me.y = lerp(from.y, f.y, e); me.wait = 1; set('sit', 1 - e); if (k >= 1) { mode = 'foot'; set(null); doorW = 0; synth({ noise: true, f0: 420, f1: 110, t: 0.12, g: 0.13, at: 0.12 }); if (R.hp < 35) say('Oh me back'); } }
  // out of something that's still going
  function bail() {
    const c = R.car; if (!c) return; const v = Math.hypot(c.vx, c.vy), a = Math.atan2(c.vy, c.vx); R.leave(true); const f = R.foot, me = R.me; lx = f.x; ly = f.y; feet = groundH(f.x, f.y); on = null; if (c.alt > 12) { gotOut(c); return; } if (deep(f.x, f.y)) { intoWater(true); return; }
    openDoor(c, 1); doorK = 1; setTimeout(() => { doorW = 0; }, 700); mode = 'roll'; T = 0; len = 0.7 + v / 700; vx = Math.cos(a) * v * 0.62; vy = Math.sin(a) * v * 0.62; from = { a, v }; me.face = f.angle = a; me.stagAt = undefined; cam.yaw = a; grunt(1); sfx('thud', { g: 0.8 }); if (Math.random() < 0.6) R.addText(f.x, f.y, pick(['TUCK AND ROLL!', 'GERONIMOOO', 'OUT I GO!']), '#ffe9a0', 24, 1.3); R.hurtPlayer(Math.max(2, (v - 210) * 0.075), { kind: 'fall' });
  }
  function rolling(dt) {
    const me = R.me; T = Math.min(1, T + dt / len); const k = Math.max(0, 1 - 1.9 * dt); vx *= k; vy *= k; const x0 = me.x, y0 = me.y, hit = shift(me, vx * dt, vy * dt); feet = floorAt(me.x, me.y, feet + 8); me.wait = 1; me.face = from.a; set('roll', T * (0.7 + from.v / 700)); if (Math.random() < dt * 22) puff(me.x, me.y, 2, isRoad(me.x, me.y) ? 'rgba(170,165,155,.6)' : 'rgba(110,125,70,.6)', 40, 6, 0.6, 0, 'puff', 4);
    if (hit) { vx = (me.x - x0) / dt * 0.2; vy = (me.y - y0) / dt * 0.2; if (from.v > 330 && !from.thud) { from.thud = 1; sfx('thud'); R.hurtPlayer(8, { kind: 'fall' }); } } if (deep(me.x, me.y)) { set(null); intoWater(true); return; }
    if (T >= 1) { mode = 'foot'; set(null); vx *= 0.3; vy *= 0.3; me.stagAt = G.now; if (!R.down) say(pick(['Still got it', 'That was me good hip', 'Ten outta ten', 'Never doin\' that again'])); }
  }

  // ---------------------------------------------------------------- walking
  function move(dt, i) {
    const me = R.me, f = R.foot, l = Math.hypot(i.f, i.r); if (!me || dt <= 0) return;
    if (f.x !== lx || f.y !== ly) { if (get) letGo(''); mode = 'foot'; doorW = 0; set(null); me.flail = false; vx = vy = vz = 0; on = null; me.x = f.x; me.y = f.y; me.air = false; feet = floorAt(f.x, f.y, groundH(f.x, f.y) + Math.max(0, me.z || 0) + 6); if (feet < groundH(f.x, f.y) + (me.z || 0) - 12) { feet = groundH(f.x, f.y) + me.z; mode = 'air'; } }   // (somebody's put him somewhere else)
    if (l > 0.08 || mode !== 'foot' || ctl.aim || ctl.fireHit || me.swing > 0) { idle = 0; danced = false; if (fidget) { fidget = null; set(null); } }
    const x0 = me.x, y0 = me.y; if (mode === 'foot' && me.body && !fidget && me.body !== 'winded') set(null);
    if (mode === 'climb') climbing(dt); else if (mode === 'swim') swim(dt, i, l); else if (mode === 'in') gettingIn(dt); else if (mode === 'out') gettingOut(dt); else if (mode === 'roll') rolling(dt); else onFeet(dt, i, l); if (mode === 'swim') R.moves.wantJump = false;
    if (R.car) return;   // (he's got in)
    me.z = me.state === 'walk' ? feet - groundH(me.x, me.y) : me.z; if (Math.abs(me.z) < 0.02) me.z = 0; if (mode !== 'out') { f.vx = (me.x - x0) / dt; f.vy = (me.y - y0) / dt; f.x = me.x; f.y = me.y; f.speed = Math.hypot(f.vx, f.vy); f.angle = me.face; } if (on && on.len) board(on); lx = f.x; ly = f.y;
    me.crouch = crouched || !!(on && on.len && Math.hypot(on.vx, on.vy) > 60); // (knees bent for a hurl on somebody's roof)
    me.limp = R.hp < 28; me.puffed = mode === 'swim' ? 0 : clamp(1.15 - R.wind * 1.7, 0, 1); f.sunk = 0;
    if (me.puffed > 0.5 && !R.down && (breath -= dt) <= 0) { breath = 0.62 - me.puffed * 0.12; foot1 = -foot1; synth({ noise: true, filter: 'bandpass', f0: foot1 > 0 ? 1500 : 900, f1: foot1 > 0 ? 1900 : 600, t: 0.3, g: 0.05 * me.puffed }); }
  }
  function onFeet(dt, i, l) {
    const me = R.me, x0 = me.x, y0 = me.y, air = mode === 'air', aim = me.pose === 'aim' || ctl.aim && !!me.item, g0 = groundH(me.x, me.y), wade = !on && g0 < -1 && inRiver(me.x, me.y, 30) ? clamp(-g0 / 18, 0, 1) : 0;
    if (ctl.crouch && !air) { crouched = !crouched; synth({ noise: true, f0: 800, f1: 400, t: 0.1, g: 0.03 }); } if (crouched && (i.run && l > 0.5 || wade > 0.5)) crouched = false;
    const run = i.run && R.wind > 0.02 && !aim && !crouched && me.pose !== 'carry', top = (run ? 122 : crouched ? 32 : aim ? 46 : 58) * Math.min(1, l) * (R.hp < 25 ? 0.8 : 1) * (1 - 0.6 * wade) * (me.stagAt !== undefined && G.now - me.stagAt < 380 ? 0.5 : 1), a = cam.yaw + Math.atan2(i.r, i.f);
    if (!air) R.wind = clamp(R.wind + (run && l > 0.08 ? -dt / 9 / (R.stamina || 1) : dt / (l > 0.08 ? 7 : 4)), 0, 1);
    // up to speed over a step or two, and a step or two to stop
    { const tx = l > 0.08 ? Math.cos(a) * top : 0, ty = l > 0.08 ? Math.sin(a) * top : 0, ax = tx - vx, ay = ty - vy, d = Math.hypot(ax, ay), most = (air ? 170 : l > 0.08 ? run ? 430 : 400 : 560) * dt; if (d > most) { vx += ax / d * most; vy += ay / d * most; } else { vx = tx; vy = ty; } }
    const v = Math.hypot(vx, vy); if (aim) me.face += wrapA(cam.yaw - me.face) * Math.min(1, dt * 18); else if (l > 0.08) me.face = wrapA(me.face + clamp(wrapA(a - me.face), -dt * (air ? 4 : 13), dt * (air ? 4 : 13)));
    // the brink of the Foyle: he has to mean it
    if (!air && !on && v > 1 && !wade && brink < 0.5 && inRiver(me.x + vx * dt * 3, me.y + vy * dt * 3, 2) && groundH(me.x + vx * 0.12, me.y + vy * 0.12) < 0.5 && !run) { brink += dt; if (brink < 0.1) say('I\'m not goin\' in there!', 1.5); vx = vy = 0; } else if (!inRiver(me.x, me.y, 40)) brink = 0;
    let hit = false; if (v > 0.5 || !air) hit = shift(me, vx * dt, vy * dt); if (me.x < R.INSIDE && !R.inB(me.x, me.y)) { const B = E.bounds; me.x = clamp(me.x, B[0] + 5, B[2] - 5); me.y = clamp(me.y, B[1] + 5, B[3] - 5); R.edge(); }
    if (hit) { const k = 1 / dt; vx = clamp((me.x - x0) * k, -130, 130); vy = clamp((me.y - y0) * k, -130, 130); } me.wait = l > 0.08 && Math.hypot(vx, vy) > 4 ? 0 : v > 12 ? 0 : 1;
    push = hit && l > 0.3 ? push + dt : 0; if (v > 20) people(v, a);
    // up and down
    if (air) {
      vz -= GRAV * dt; feet += vz * dt; const fl = floorAt(me.x, me.y, feet - vz * dt + 5); me.air = true; me.vz = vz;
      if (vz < 80 && l > 0.3 && G.now - jumpAt > 90) { const q = ahead(me.face, 15); if (q && q.top > feet + 3 && climb(q, me.face)) { me.air = false; return; } }   // (caught the edge of it)
      if (feet <= fl) { if (deep(me.x, me.y) && fl < 0) { me.air = false; intoWater(true); return; } feet = fl; land(-vz); } else if (feet < 0.4 && deep(me.x, me.y)) { me.air = false; intoWater(true); return; }
    } else {
      const fl = floorAt(me.x, me.y, feet + 7 + v * dt * 1.5); if (fl < feet - 7 - v * dt * 2) { coyote += dt; if (coyote > 0.05) { mode = 'air'; vz = 0; jumpAt = G.now - 1000; on = null; } } else { coyote = 0; feet = fl; if (under !== on) board(under); }
      if (deep(me.x, me.y) && !on) { intoWater(run); return; } if (R.moves.wantJump) leap(l, a, run);
      step += Math.hypot(me.x - x0, me.y - y0); const stride = v > 90 ? 42 : crouched ? 16 : 25; if (step > stride) { step = 0; tread((v > 90 ? 1.5 : crouched ? 0.15 : 0.8) * (wade ? 1.4 : 1)); if (wade > 0.2) splash(4, 0.7); }
      if (l < 0.08) standing(dt);
    }
    R.moves.wantJump = false;
  }
  function leap(l, a, run) {
    const me = R.me, q = ahead(me.face); if (q && climb(q, me.face)) return; if (me.stagAt !== undefined && G.now - me.stagAt < 300) return; crouched = false; mode = 'air'; me.air = true; vz = HOP + (run ? 14 : 0) - (R.wind < 0.1 ? 50 : 0) - (R.hp < 28 ? 40 : 0); feet += 1; jumpAt = G.now; on = null; R.wind = Math.max(0, R.wind - 0.05); grunt(0.25); if (l > 0.3) { const k = run ? 1.12 : 1.1; vx *= k; vy *= k; }
  }
  // somebody in the way: a nudge if he's walking, a shove if he's running
  function people(v, a) {
    const me = R.me; for (const p of G.peds) {
      const dx = p.x - me.x, dy = p.y - me.y; if (dx > 14 || dx < -14 || dy > 14 || dy < -14 || p === me || p.gone || p.state !== 'walk' || Math.abs((p.z || 0) - me.z) > 20) continue; const d = Math.hypot(dx, dy) || 1; if (d > 13 || (dx * vx + dy * vy) < 0) continue; const nx = dx / d, ny = dy / d;
      if (p.cast || p.roam && p.wait > 0 && p.kind !== 'garda') { me.x = p.x - nx * 13; me.y = p.y - ny * 13; if (!p.say && !p.cast && Math.random() < 0.02) p.say = { text: pick(SHOVED), t: 1.4 }; continue; }   // (busy, and not for moving)
      if (v > 85 && !(R.t < p.shovedT)) { p.shovedT = R.t + 1.2; p.stagAt = G.now; R.step(p, nx * 13, ny * 13, 7); if (!p.roam) { p.wait = 0.7; p.face = undefined; } p.say = { text: pick(SHOVED), t: 1.6 }; p.hitBy = R.foot; vx *= 0.5; vy *= 0.5; me.stagAt = G.now - 250; synth({ noise: true, f0: 500, f1: 160, t: 0.12, g: 0.13 }); synth({ type: 'sine', f0: 130, f1: 60, t: 0.1, g: 0.14 }); R.emit('shove', p); if (p.kind === 'garda') R.crime(0.35, 'Ye shouldered a guard'); }
      else { R.step(p, nx * (13 - d) * 0.6, ny * (13 - d) * 0.6, 7); me.x -= nx * (13 - d) * 0.4; me.y -= ny * (13 - d) * 0.4; }
    }
  }
  // left standing: he gets his breath back, settles himself, and in the end he dances
  const FIDGETS = [['cap', 1.7], ['watch', 2.2], ['back', 2.0], ['scratch', 1.9], ['stretch', 2.1]], MUTTER = { watch: ['The bingo\'s at eight', 'Is that all it is?', 'Late for me tablets'], back: ['Ohhh, that\'s the spot', 'Sixty year o\' spuds did that'], stretch: ['Aaaah'], cap: [], scratch: [] };
  function standing(dt) {
    const me = R.me; if (R.down || R.busy() || me.pose || me.item && me.item !== 'fists' || crouched || on && on.len && Math.hypot(on.vx, on.vy) > 20) { idle = 0; if (fidget) { fidget = null; set(null); } return; }
    if (R.wind < 0.32 && !fidget) { set('winded'); idle = 0; return; } if (me.body === 'winded') { if (R.wind < 0.5) return; set(null); }
    idle += dt; if (fidget) { fidget.t += dt / fidget.len; if (fidget.name === 'dance') { set('dance'); if (((step += dt) > 0.37)) { step = 0; tread(0.7); } } else set(fidget.name, Math.min(1, fidget.t)); if (fidget.t >= 1) { fidget = null; set(null); nextFid = idle + rand(4, 9); } return; }
    if (idle > 34 && !danced && !R.stars) { danced = true; fidget = { name: 'dance', t: 0, len: 13 }; say(pick(['Ah, go on then', 'Nobody\'s lookin\'', 'And a one, and a two...']), 2); return; }
    if (idle > nextFid || idle > 5 && nextFid > 60) { const [name, len] = pick(FIDGETS); fidget = { name, t: 0, len }; if (Math.random() < 0.3 && MUTTER[name].length) say(pick(MUTTER[name]), 1.8); }
  }

  // ---------------------------------------------------------------- clothes
  const outfit = id => WARDROBE.find(o => o.id === id);
  function wear(id, quiet) {
    if (!outfit(id)) return false; const was = sv.wear; sv.wear = id; if (!sv.own.includes(id)) sv.own.push(id); if (R.me) R.me.outfit = id; R.keep(); if (quiet || was === id) return true; const h = R.human(); puff(h.x, h.y, 14, '#fff', 70, 8, 0.6, -20, 'puff', (R.me.z || 0) + 16); synth({ noise: true, f0: 2400, f1: 900, t: 0.22, g: 0.07 }); R.emit('wear', id);
    if (R.stars && R.unseen > 2.5) R.clearHeat('A DIFFERENT MAN ENTIRELY'); if (id === 'garda') blown = -99; return true;
  }
  const fooled = () => sv.wear === 'garda' && R.t > blown;
  function wardrobe() { R.menu.show({ title: 'THE WARDROBE', sub: 'What\'ll it be the day?', items: OUTFITS.filter(o => sv.own.includes(o.id)).map(o => ({ label: o.name, note: o.note, on: sv.wear === o.id, run() { wear(o.id); R.menu.close(); } })) }); }
  R.on('crime', h => { if (sv.wear !== 'garda' || h < 0.5) return; const f = R.here(); if (h >= 2 || R.officers.some(o => !o.gone && R.dist(o, f) < 800) || G.cars.some(c => c.copOn && R.dist(c, f) < 800)) { if (R.t > blown) R.HUD.note('They\'ve seen through the uniform', '#8fb8ff'); blown = R.t + 45; } });
  R.on('hurt', (n, o) => { const me = R.me; if (n < 3 || R.car || !me || me.state !== 'walk' || o.kind === 'fall') return; me.stagAt = G.now; if (o.a !== undefined && mode === 'foot') { vx += Math.cos(o.a) * 70; vy += Math.sin(o.a) * 70; } if (mode === 'climb') fall(); if (get) letGo(''); });
  R.on('backUp', () => { mode = 'foot'; lx = NaN; set(null); crouched = false; });

  // ---------------------------------------------------------------- things in people's hands: a pint, a phone, a parcel, a bag of chips
  const shape = parts => {   // [geometry, colour] pieces into one
    const P = [], N = [], C = []; for (const [g0, col] of parts) { const g = g0.toNonIndexed(), c = new THREE.Color(col); P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); for (let k = 0; k < g.attributes.position.count; k++) C.push(c.r, c.g, c.b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g;
  }, cyl = (a, b, h, y, n = 10) => new THREE.CylinderGeometry(a, b, h, n).translate(0, y, 0), bx = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true }), THINGS = {
    pint: shape([[cyl(1.02, 0.78, 3.1, 0.2), '#16100c'], [cyl(1.06, 1.02, 0.7, 2.1), '#f1e6cc']]), phone: shape([[bx(2.5, 1.35, 0.35), '#15171b'], [bx(2.1, 1.1, 0.1, 0, 0, 0.2), '#9fd0f5']]),
    parcel: shape([[bx(9, 7, 9), '#b98a54'], [bx(9.1, 7.1, 1.4), '#e4cfa0'], [bx(1.4, 7.1, 9.1), '#e4cfa0']]), mic: shape([[cyl(0.32, 0.26, 2.6, 0, 6), '#1b1b1f'], [new THREE.SphereGeometry(0.72, 8, 6).translate(0, 1.7, 0), '#8a8d92']]),
    chips: shape([[cyl(1.5, 0.8, 3, 0.4, 4), '#f0eee6'], ...[0, 1, 2, 3, 4].map(k => [bx(0.4, 2.2, 0.4).rotateZ((k - 2) * 0.16).translate((k - 2) * 0.42, 2.2, (k % 2) * 0.5 - 0.2), '#e8b84a'])]),
  }, drawn = {}; for (const k in THINGS) { const m = drawn[k] = new THREE.InstancedMesh(THINGS[k], mat, 24); m.count = 0; m.frustumCulled = false; m.visible = false; m.castShadow = false; m.name = 'held-' + k; scene.add(m); }
  const M4 = new THREE.Matrix4(), Q1 = new THREE.Quaternion(), V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), V3 = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1), UP = new THREE.Vector3(0, 1, 0), LEN = Object.keys(THINGS), spare = { x: 0, y: 0, z: 0, lx: 0, ly: 0, lz: 0, dx: 1, dy: 0, dz: 0, ux: 0, uy: 1, uz: 0, a: 0, seen: -1 };
  function things() {
    for (const k of LEN) drawn[k].count = 0; const now = G.now / 1000; if (CR) for (const p of G.peds) {
      const k = !p.body && THINGS[p.item] ? p.item : p.body || p.item ? null : p.pose === 'drink' ? 'pint' : p.pose === 'phone' ? 'phone' : p.pose === 'carry' ? 'parcel' : null; if (!k || p.gone || p.state !== 'walk') continue; const g = CR.gripOf(p), m = drawn[k]; if (!g || Math.abs(g.seen - now) > 0.2 || m.count >= 24) continue;
      if (k === 'parcel') { V1.set((g.x + g.lx) / 2 + Math.cos(g.a) * 2.5, (g.y + g.ly) / 2 + 1.2, (g.z + g.lz) / 2 + Math.sin(g.a) * 2.5); Q1.setFromAxisAngle(UP, -g.a); } else if (k === 'phone') { V1.set(g.x + g.dx * 0.8, g.y + g.dy * 0.8, g.z + g.dz * 0.8); grip(g); } else if (k === 'mic') { V1.set(g.x, g.y, g.z); Q1.setFromAxisAngle(UP, -g.a); } else { V1.set(g.x + g.ux * 0.6, g.y + 0.3, g.z + g.uz * 0.6); Q1.setFromAxisAngle(UP, -g.a); if (g.dy > 0.5) { V3.set(Math.sin(g.a), 0, -Math.cos(g.a)); M4.makeRotationAxis(V3, -Math.min(1.1, (g.dy - 0.5) * 2.2)); Q1.premultiply(Qt.setFromRotationMatrix(M4)); } }
      m.setMatrixAt(m.count++, M4.compose(V1, Q1, ONE));
    }
    for (const k of LEN) { const m = drawn[k]; m.visible = m.count > 0; if (m.visible) m.instanceMatrix.needsUpdate = true; }
  }
  const Qt = new THREE.Quaternion();
  // a turn that puts a thing's long way (+x) along his forearm and its top (+y) uppermost
  function grip(g) { V2.set(g.dx, g.dy, g.dz); V3.set(g.ux, g.uy, g.uz); const z = V3.clone().cross(V2).negate().normalize(); M4.makeBasis(V2, z.clone().cross(V2).normalize(), z); return Q1.setFromRotationMatrix(M4); }
  function hand(p) {   // (somebody who isn't being drawn: near enough)
    const g = CR && CR.gripOf(p); if (g && g.seen >= G.now / 1000 - 0.5) return g; const a = p.face ?? (p === R.me ? R.foot.angle : 0), c = Math.cos(a), s = Math.sin(a), y = groundH(p.x, p.y) + (p.z || 0); return Object.assign(spare, { x: p.x + c * 7 - s * 4, y: y + 18, z: p.y + s * 7 + c * 4, lx: p.x + c * 7 + s * 4, ly: y + 18, lz: p.y + s * 7 - c * 4, dx: c, dy: 0, dz: s, ux: 0, uy: 1, uz: 0, a });
  }

  // ---------------------------------------------------------------- the module
  // on a touch screen the driving buttons do for walking as well, so they say so
  function labels() { const t = !E.TOUCH() ? '' : R.car ? 'car' : 'foot'; if (t === label) return; label = t; if (!t) return; const q = (s, v) => { const e = document.querySelector(s); if (e) e.textContent = v; }; q('#tbDrift', t === 'car' ? 'DRIFT' : 'JUMP'); q('#tbBoost', t === 'car' ? 'BOOST' : 'RUN'); q('.tb[data-k="r"]', t === 'car' ? 'R' : 'DUCK'); }
  const padUsed = () => E.pads.some(p => p.used), jumpKey = () => E.TOUCH() ? 'JUMP' : padUsed() ? E.padName('horn') : 'SPACE';
  const api = {
    OUTFITS, KINDS, wear, wearing: () => sv.wear, owns: id => sv.own.includes(id), wardrobe, hand,
    // put an Object3D in somebody's right hand: its +x along the forearm, +y uppermost
    hold(p, o) { const g = hand(p); o.position.set(g.x, g.y, g.z); o.quaternion.copy(grip(g)); return g; },
    get swimming() { return mode === 'swim'; }, get crouched() { return crouched && mode === 'foot'; }, get climbing() { return mode === 'climb'; }, get getting() { return mode === 'in'; }, get mode() { return mode; }, get on() { return on; },
    get fooled() { return fooled(); }, get loud() { const v = R.foot ? R.foot.speed || 0 : 0; return R.car ? 1 : crouched ? 0.12 : clamp(v / 122, 0, 1); },   // (how much noise he's making, 0-1)
    get free() { return !R.car && (mode === 'foot' || mode === 'air') && !R.down; },   // are his hands his own?
    move, getIn, gotOut, bail, hurry: finish, wantJump: false, topAt: (x, y) => floorAt(x, y, 1e9),
    reset() { sv = R.slot('moves', blank); mode = 'foot'; get = null; lx = NaN; vx = vy = vz = 0; on = null; crouched = false; idle = 0; fidget = null; danced = false; blown = -99; doorC = null; doorK = doorW = 0; door.visible = false; R.me.outfit = sv.wear; R.me.stagAt = undefined; set(null); label = ''; },
    jump() { if (api.free && R.combat?.jump?.()) return true; if (R.me.state === 'walk') api.wantJump = true; return true; },
    attack: () => mode !== 'foot' && mode !== 'air' || false,
    key(k) { if (k === 'r' && E.TOUCH() && R.onFoot() && !R.down) { ctl.crouch = true; return true; } return false; },
    use() { if (R.interiors && R.interiors.enter || !R.onFoot() || R.inside || !R.PLACES.home || R.dist(R.PLACES.home, R.foot) > 55) return false; wardrobe(); return true; },
    hint() {
      if (R.car || R.inside || R.down) return null; if (mode === 'swim') return R.wind < 0.4 ? 'Yer arms are goin\'. Make for the bank!' : null;
      if (push > 0.35 && mode === 'foot' && sv.hinted < 6 && ahead(R.me.face)) { if (push > 1.6) { push = -4; sv.hinted++; } return `${jumpKey()}: haul yerself ${plan.over ? 'over' : 'up'}`; }
      if (!(R.interiors && R.interiors.enter) && R.PLACES.home && !R.stars && R.dist(R.PLACES.home, R.foot) < 40 && !R.nearestCar()) return '{press}: change yer clothes'; return null;
    },
    update(dt) {
      const me = R.me; sinking(dt); const d = R.down;
      if (on && on.len && mode === 'foot' && me.state === 'walk' && !R.car) { carried(); if (me.state === 'walk') { R.foot.x = lx = me.x; R.foot.y = ly = me.y; me.z = feet - groundH(me.x, me.y); } }   // (once it's moved)
      if (d && !R.car && me.state === 'walk') { if (mode !== 'foot' && mode !== 'swim') { mode = 'foot'; } if (d.kind === 'LIFTED!') { if (d.t < 2.5) { me.up = 0; set('cuffed'); } } else if (mode !== 'swim') set('lie'); }   // hands up, then behind his back
      if (me.state === 'fly' && me.vz < 0 && me.z + me.vz * dt < Math.max(4, -groundH(me.x, me.y)) && deep(me.x, me.y) && !R.car) { me.state = 'walk'; me.rot = 0; me.vx = me.vy = me.vz = 0; R.foot.x = lx = me.x; R.foot.y = ly = me.y; mode = 'swim'; feet = 0.4; me.z = feet - groundH(me.x, me.y); intoWater(true); }   // knocked in
      if (me.state !== 'walk') { lx = NaN; me.air = false; me.flail = false; crouched = false; if (get) letGo(''); if (mode !== 'foot') { mode = 'foot'; set(null); } }
      if (fooled() && R.stars) { const h = R.here(); quietT = R.officers.some(o => !o.gone && R.dist(o, h) < 45) || R.car && !R.car.garda ? 0 : quietT + dt; if (quietT > 4) { quietT = 0; R.clearHeat('THEY THINK YE\'RE ONE O\' THEM'); } } else quietT = 0;
    },
    draw(dt) { doors(dt); things(); labels(); },
  };
  return api;
}
