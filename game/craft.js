// Everything about what he drives beyond driving it: damage ye can see, burst tyres, ramps and time in the air, boats, a gyrocopter and
// a biplane, and the odder things on wheels (real/craft-models.js draws those). The engine (updateCar, sync3D in index.html) and roam.js
// call in here where they differ:
//   rise(c, dt)  after a car's moved: is it on the ground, on a ramp, or off it?      over(c, b)  is it clear over that building?
//   fly(c, inp, dt)  moves what isn't on wheels        show(c, v, ...)  what's hanging off it, spinning on it or leaking out of it
//   thump(c, dvx, dvy, dv)  it's been hit that hard    fitted(c, v)  its model's been made again: put the dents back
// Heights: c.zz above the sea (y = 0 is the Foyle), c.alt above whatever's under it, c.vz how fast it's rising.
import { makeCraft as makeModels } from '../real/craft-models.js';
import { makeCarLook } from './carlook.js';
import { makeDoors } from './car-doors.js';
import { trafficLooks, shapeOf, TRAFFIC_PARTS } from './traffic-looks.js';

export function makeCraft(R) {
  const { E, G, S, THREE, scene, clamp, lerp, rand, pick, wrapA, groundH, inRiver, sfx, puff, addText, SPEC } = R, { cos, sin, abs, hypot, min, max, atan2, sign, PI } = Math, NONE = [];
  const CTB = E.CTB, tools = CTB.tools; if (tools) Object.assign(CTB, makeModels(THREE, tools)); if (tools && CTB.hatch) trafficLooks(R); const LOOK = makeCarLook(R);

  // ================================================================ what there is
  // hill: how much more than a car it runs away downhill. eng: a key of ENG in sound/sound.js. horn: see horn() below
  Object.assign(SPEC, {
    currach: { name: 'the currach', boat: true, maxSpeed: 330, accel: 120, turn: 1.5, mass: 0.6, len: 88, wid: 24, r: 24, eng: 'outboard', draught: 1, plane: 0.5, horn: 'shout' },
    trawler: { name: 'the fishing boat', boat: true, maxSpeed: 300, accel: 70, turn: 0.75, mass: 6, len: 130, wid: 44, r: 38, eng: 'trawler', draught: 4, plane: 0.12, horn: 'fog' },
    speedboat: { name: 'the speedboat', boat: true, maxSpeed: 820, accel: 290, turn: 1.35, mass: 1, len: 88, wid: 34, r: 28, eng: 'speedboat', draught: 1, plane: 1, horn: 'bike' },
    gyro: { name: 'the gyrocopter', air: 'gyro', maxSpeed: 470, accel: 190, turn: 1.35, mass: 0.6, len: 72, wid: 38, r: 24, eng: 'gyro', horn: 'bike' },
    duster: { name: 'the crop duster', air: 'plane', maxSpeed: 860, accel: 230, turn: 1.05, mass: 1.2, len: 96, wid: 60, r: 30, eng: 'duster', horn: 'slurry' },
    ambulance: { name: 'the ambulance', maxSpeed: 640, accel: 235, turn: 2, mass: 1.9, len: 84, wid: 36, r: 23, eng: 'hiace', hold: 0.95, offHold: 0.9, horn: 'horn_van', tall: true, ownLamps: true },
    asu: { name: 'the guards\' big jeep', maxSpeed: 660, accel: 300, turn: 2.2, mass: 2.2, len: 78, wid: 36, r: 23, eng: 'landy', hold: 1.05, off: 0.78, offHold: 1.7, horn: 'horn_van', tall: true, ownLamps: true },
    lorry: { name: 'the army lorry', maxSpeed: 500, accel: 165, turn: 1.7, mass: 5, len: 104, wid: 40, r: 26, eng: 'lorry', hold: 0.95, off: 0.75, offHold: 1.6, horn: 'horn_big', tall: true, ownLamps: true },
    scooter: { name: 'the mobility scooter', maxSpeed: 240, accel: 150, turn: 2.6, mass: 0.35, len: 32, wid: 15, r: 11, eng: 'scooter', hold: 1.3, off: 0.7, offHold: 1.2, hill: 1.5, horn: 'meep' },
    trolley: { name: 'the shopping trolley', maxSpeed: 330, accel: 75, turn: 2.2, mass: 0.25, len: 30, wid: 18, r: 11, eng: 'trolley', hold: 0.45, off: 0.4, offHold: 0.6, hill: 5, horn: 'shout' },
  });
  // the ordinary ones, told apart a little more. (The Polo stays exactly as it is. hold: grip on the road, offHold: off it)
  for (const [k, o] of Object.entries({ van: { hold: 0.92, offHold: 0.9 }, micra: { hold: 1.12, offHold: 0.9 }, subaru: { hold: 1.12, offHold: 0.75, off: 0.45 }, tractor: { hold: 1.1, offHold: 1.8 } })) Object.assign(SPEC[k], o);
  const TOWS = { tractor: 1, lorry: 1, landy: 1, asu: 1, quad: 1, bakkie: 1 };

  function make(kind, x, y, a = 0, o = {}) { const c = R.spawn(kind, x, y, a, o); if (c) settle(c); return c; }

  // ================================================================ what's underneath
  let RAMPS = NONE, zRef = 1e9;
  function rampAt(x, y) { let h = 0; for (const r of RAMPS) { const X = x - r.x, Y = y - r.y; if (abs(X) > 160 || abs(Y) > 160) continue; const c = cos(r.a), s = sin(r.a), u = X * c + Y * s; if (abs(u) < r.l / 2 && abs(-X * s + Y * c) < r.w / 2) h = max(h, (u / r.l + 0.5) * r.h); } return h; }
  const topOf = b => b.top ?? (b.front && !b.church && b.base !== undefined ? b.base + (b.shed ? 48 : b.levels > 1 ? 10 + min(3, b.levels) * 34 : 43) : undefined) ?? groundH(b.x, b.y) + (b.shed ? 54 : b.church ? 150 : 10 + (b.levels || 1) * 34 + 14);   // (about the eaves)
  const inside = (b, x, y) => { const X = x - b.x, Y = y - b.y, c = cos(b.a), s = sin(b.a); return abs(X * c + Y * s) < b.w / 2 && abs(-X * s + Y * c) < b.h / 2; };
  // the height of what a thing at height z would come down on: the land, the water, a ramp or a roof
  function surf(x, y, z) {
    let h = groundH(x, y); if (E.STR && x < R.INSIDE && z < h - 26) h = max(E.meshH(x, y), E.WATER.dist(x, y) < 0 ? 0 : -1e9); if (h < 0 && inRiver(x, y)) h = 0; h += rampAt(x, y); if (z - h < 30) return h;
    const t = R.places?.topAt ? R.places.topAt(x, y, z + 6) : null; if (t !== null && t !== undefined) return max(h, t);
    for (const b of E.bldsBy(x, y)) if (inside(b, x, y)) { const q = topOf(b); if (q < z + 6) h = max(h, q); } return h;
  }
  const under = (x, y) => surf(x, y, zRef), over = (c, b) => (c.zz ?? 0) > topOf(b) - 6;
  function settle(c) { c.zz = c.boat ? 0 : surf(c.x, c.y, groundH(c.x, c.y) + 20); c.alt = 0; c.vz = 0; c.climb = 0; c.raised = false; c.lx = c.x; c.ly = c.y; c.airT = 0; if (c.boat || c.air) { c.pit = c.rol = 0; } }

  // ================================================================ cars: up ramps, off them, and down again
  const GRAV = 430;
  function rise(c, dt) {
    if (c.zz === undefined || hypot(c.x - c.lx, c.y - c.ly) > 90 + hypot(c.vx, c.vy) * dt * 2) settle(c);   // (put somewhere else)
    const lx = c.lx, ly = c.ly; c.lx = c.x; c.ly = c.y; if (c !== R.car && !c.alt && !c.raised && !nearRamp(c)) { c.zz = groundH(c.x, c.y); c.climb = 0; c.rampS = 0; return; }
    const s = surf(c.x, c.y, c.zz), v = hypot(c.vx, c.vy);
    if (c.alt > 0) {   // up in the air
      c.vz -= GRAV * dt; c.zz += c.vz * dt; c.airT += dt; c.airD += hypot(c.x - lx, c.y - ly); const want = clamp(atan2(c.vz, max(v, 160)) * 0.75, -0.5, 0.5); c.pit += (want - c.pit) * min(1, dt * 2.6); c.rol += (clamp(c.steer * 0.22, -0.3, 0.3) - c.rol) * min(1, dt * 1.5);
      if (c.zz <= s) land(c, s, (c.zz - s) / -max(dt, 1e-3)); else { c.alt = max(0.01, c.zz - s); c.raised = false; } return;
    }
    const rh = rampAt(c.x, c.y), ramp = rh > 0.5, slope = ramp ? rampSlope(c) : 0;
    if (s - c.zz > 13 + v * dt * 0.6) {   // the side of a ramp, or the tall end: a wall
      if (hypot(c.x - lx, c.y - ly) > 20 + v * dt * 2) { settle(c); return; }   // (no: he's been put back up on the road, out of a ditch)
      c.x = lx; c.y = ly; const k = -0.35; c.vx *= k; c.vy *= k; c.speed *= k; sfx(v > 300 ? 'crash' : 'bump', { x: c.x, y: c.y, g: clamp(v / 420, 0.25, 1), gap: 0.12 }); if (c === R.car) c.shake = min(20, v / 15); return;
    }
    const up = (s - c.zz) / max(dt, 1e-3), was = c.climb; c.rampS = slope;
    // the ground's gone from under it: off the end of a ramp, off a roof, or over the brow of a hill going like the clappers
    const brow = !c.raised || c.zz - s <= 7; if (!brow || (!ramp && c === R.car && v > 600 && was - up > 150 && was > 30)) { c.vz = clamp(was, -200, brow ? 60 : 420);   // (only a wee hop over a brow: it's the ramps that throw ye)
      c.alt = max(0.02, c.zz - s); c.zz += c.vz * dt; c.airT = 0; c.airD = 0; c.pit = c.pitG || 0; c.rol = 0; c.raised = false; c.rampS = 0; if (c === R.car && c.vz > 110) { sfx('valve', { g: 0.7, rate: 0.8 }); } return; }
    c.climb = ramp ? slope * (c.vx * cos(c.angle) + c.vy * sin(c.angle)) : was + (up - was) * min(1, dt * 9); c.zz = s; c.raised = s - groundH(c.x, c.y) > 1 && !(s === 0); c.pitG = atan2(c.climb, max(v, 60));
  }
  const nearRamp = c => { for (const r of RAMPS) if (abs(c.x - r.x) < 190 && abs(c.y - r.y) < 190) return true; return false; };
  const rampSlope = c => { const k = 14, x = cos(c.angle) * k, y = sin(c.angle) * k, a = rampAt(c.x + x, c.y + y), b = rampAt(c.x - x, c.y - y), m = rampAt(c.x, c.y); return a > 0.5 && b > 0.5 ? (a - b) / (2 * k) : a > 0.5 ? (a - m) / k : (m - b) / k; };
  function land(c, s, extra) {
    const gone = c.airT, d = c.airD, v = hypot(c.vx, c.vy), ahead = surf(c.x + cos(c.angle) * 24, c.y + sin(c.angle) * 24, s + 20), slope = clamp((ahead - s) / 24, -0.6, 0.6), hit = max(0, slope * v - c.vz), mine = c === R.car;
    c.zz = s; c.alt = 0; c.airT = 0; c.climb = slope * v; c.vz = 0; c.raised = s - groundH(c.x, c.y) > 1; const wet = inRiver(c.x, c.y, -10); if (gone < 0.12 || wet) { if (wet && gone > 0.5) R.emit('air', c, gone, d); return; }
    c.squatV = (c.squatV || 0) + min(150, hit * 0.42); c.jolt = -(c.pit - atan2(slope, 1)) * 5; const soft = R.roadEdge(c.x, c.y) > 8;
    if (hit > 60) { sfx(hit > 330 ? 'crash' : 'pothole', { x: c.x, y: c.y, g: clamp(hit / 340, 0.3, 1.2), rate: rand(0.75, 0.95) }); puff(c.x, c.y, min(22, 5 + hit / 22), soft ? 'rgba(120,90,50,.55)' : 'rgba(210,210,205,.5)', 130, 9, 0.8); }
    if (hit > 300 && !soft) for (let k = 0; k < 10; k++) spark(c.x - cos(c.angle) * 20, c.y - sin(c.angle) * 20, 3, c.vx * 0.5, c.vy * 0.5);
    if (hit > 340) { c.hp -= (hit - 340) * 0.07; c.speed *= 0.86; dent(c, c.x + cos(c.angle) * c.len * 0.45 + rand(-8, 8), c.y + sin(c.angle) * c.len * 0.45, hit * 0.45, 5); if (Math.random() < (hit - 360) / 420) burst(c, Math.floor(rand(0, 4))); }
    if (c.bike && hit > 390) { c.wob = max(c.wob || 0, 1); } if (mine) { c.shake = min(18, hit / 26); E.buzz(min(90, hit / 4), c); } if (gone > 0.25) R.emit('air', c, gone, d);
    if (mine && gone > 1.15 && !c.bubble && Math.random() < 0.6) { c.bubble = { text: pick(LANDED), t: 2.2 }; E.say?.(c.bubble.text, 1); }
  }
  const LANDED = ['Me fillings!', 'We\'re down. Are we down?', 'That\'s the exhaust away!', 'Holy Mother o\' the Divine!', 'I felt that in me good hip!', 'Next stop, Lourdes!'];

  // ================================================================ tyres
  function burst(c, i) {
    if (!c || c.boat || c.air || c.type === 'trolley' || c.type === 'scooter') return false; const f = c.flat ||= [0, 0, 0, 0]; if (i === undefined) { const l = [0, 1, 2, 3].filter(k => !f[k]); if (!l.length) return false; i = pick(l); } if (f[i]) return false; f[i] = 1;
    const [x, y] = corner(c, i); R.synth({ noise: true, f0: 3200, f1: 240, t: 0.22, g: 0.5 }, x, y); R.synth({ noise: true, filter: 'highpass', f0: 2400, f1: 5200, t: 1.1, g: 0.09, at: 0.08 }, x, y); puff(x, y, 12, 'rgba(60,58,56,.6)', 120, 7, 0.6); if (c === R.car) { c.shake = max(c.shake || 0, 9); R.HUD.note(c.flat.filter(Boolean).length > 2 ? 'Ye\'re drivin\' on the rims' : 'PUNCTURE!', '#ffb08a'); } R.emit('puncture', c, i); return true;
  }
  const corner = (c, i) => { const f = (i < 2 ? 0.31 : -0.31) * c.len, s = (i % 2 ? 0.4 : -0.4) * c.wid, ca = cos(c.angle), sa = sin(c.angle); return [c.x + ca * f - sa * s, c.y + sa * f + ca * s]; };
  function spark(x, y, z = 2, vx = 0, vy = 0) { puff(x, y, 1, Math.random() < 0.5 ? '#ffd24a' : '#fff2b0', 150 + hypot(vx, vy) * 0.3, 2.2, 0.35, 300, 'star', z); }
  function tyres(c, dt) {
    const f = c.flat; let n = 0, tr = 0, tp = 0; for (let i = 0; i < 4; i++) if (f[i]) { n++; tr += i % 2 ? 1 : -1; tp += i < 2 ? -1 : 1; } c.leanR = tr * 0.032; c.leanP = tp * 0.018; if (!n) return; const v = hypot(c.vx, c.vy); if (v < 40 || c.alt > 0) return;
    c.flapT = (c.flapT || 0) - dt * v / 38; if (c.flapT <= 0) { c.flapT = 1; if (R.dist(c, R.here()) < 900) R.synth({ noise: true, f0: 420, f1: 120, t: 0.07, g: 0.1 }, c.x, c.y); c.squatV = (c.squatV || 0) + 9; }
    if (v > 170) for (let i = 0; i < 4; i++) if (f[i] && Math.random() < min(0.5, v / 1100)) { const [x, y] = corner(c, i); spark(x, y, 2, c.vx, c.vy); }
  }

  // ================================================================ dents
  // A hit is kept on the car as { x, y (up), z, nx, nz (the way in), d deep, r wide, s seed } in its own frame, so it can be done again when
  // the model's made again. The first one gives the car its own copy of its geometry; an undented car shares everybody's.
  const PARTS = {   // where the bonnet starts, how far the nose goes, half its width, and where the front doors are
    polo: { n: 34, c: 14, w: 14.7, d: [-8, 11] }, ambulance: { n: 40, c: 30.4, w: 16.8, d: [4.6, 16.2], low: 9.3 }, fireengine: { n: 53.5, w: 18.2, d: [35, 48.4], low: 9.2 }, van: { n: 35, c: 19.4, w: 15.1, d: [1, 17] }, micra: { n: 30, c: 14.6, w: 14, d: [-7, 11] }, subaru: { n: 34, c: 13.8, w: 14.5, d: [-7, 11] }, corolla: { n: 33, c: 13, w: 13.9, d: [-10, 11] }, hearse: { n: 43, c: 18.6, w: 14.7, d: [1, 17] }, hiace: { n: 37, w: 14.9, d: [12, 29] }, landy: { n: 30.5, w: 13.9, d: [-8, 7] },
  };
  Object.assign(PARTS, TRAFFIC_PARTS); const partsOf = c => PARTS[c.type === 'hatch' ? shapeOf(c) : c.garda && c.type === 'polo' && CTB.gardacar ? 'estate' : c.type];
  function thump(c, dvx, dvy, dv) { const l = hypot(dvx, dvy); if (l < 40) return; const nx = dvx / l, ny = dvy / l, ca = cos(c.angle), sa = sin(c.angle), lx = -(nx * ca + ny * sa), lz = -(-nx * sa + ny * ca), k = 1 / max(abs(lx) / (c.len / 2), abs(lz) / (c.wid / 2)), X = lx * k, Z = lz * k + (abs(lx) > 0.8 ? rand(-8, 8) : 0); dent(c, c.x + ca * X - sa * Z, c.y + sa * X + ca * Z, dv); if (dv > 330 && abs(lz) > 0.35 && Math.random() < 0.3) burst(c, (X > 0 ? 0 : 2) + (Z > 0 ? 1 : 0)); }
  function dent(c, x, y, force = 150, h) {
    if (!c || c.dead || c.bike || c.sunk > 0) return; const ca = cos(c.angle), sa = sin(c.angle), dx = x - c.x, dy = y - c.y; let X = clamp(dx * ca + dy * sa, -c.len / 2, c.len / 2), Z = clamp(-dx * sa + dy * ca, -c.wid / 2, c.wid / 2);
    const k = max(abs(X) / (c.len / 2), abs(Z) / (c.wid / 2)); if (k < 0.55 && h === undefined) { Z = (Z < 0 ? -1 : 1) * c.wid / 2; } const end = abs(X) / (c.len / 2) > abs(Z) / (c.wid / 2) - 0.12, f = clamp((force - 50) / 380, 0.12, 1.15);
    const l = c.dents ||= []; if (l.length > 26) l.splice(Math.floor(rand(0, 12)), 1);
    const o = { x: X * 0.98, y: h ?? (end ? rand(7, 13) : rand(9, 17)), z: Z * 0.92, nx: end ? -sign(X) : -sign(X) * 0.15, nz: end ? -Z / c.wid * 0.7 : -sign(Z), d: 1.5 + 6.5 * f, r: 9 + 11 * f, s: Math.random() * 99 };
    const near = l.filter(q => hypot(q.x - o.x, q.z - o.z) < 13).reduce((a, q) => a + q.d, 0); if (near > 15) o.d *= 0.25;   // (there's only so far in it'll go)
    l.push(o); const P = partsOf(c), H = c.hits ||= { f: 0, b: 0, l: 0, r: 0, g: 0 }; H[end ? X > 0 ? 'f' : 'b' : Z > 0 ? 'r' : 'l'] += f; const L = c.loose ||= {};
    if (P) { const to = (n, a, b, w) => { const q = w > b ? 2 : w > a ? 1 : 0; if (q > (L[n] || 0)) { L[n] = q; c.partsNew = true; } }; to('fb', 0.55, 1.3, H.f); if (P.c) to('bon', 0.95, 2.2, H.f); to('rb', 0.6, 1.4, H.b); to('dl', 0.9, 2, H.l); to('dr', 0.9, 2, H.r); }
    c.dentNew = true; if (f > 0.25) { sfx('scrape', { x: c.x, y: c.y, g: 0.3 * f, gap: 0.3 }); if (f > 0.5 && R.dist(c, R.here()) < 1200) { puff(x, y, 6, '#cfe6ee', 130, 2.4, 0.7, 420, 'star', 18); R.synth({ noise: true, filter: 'highpass', f0: 5200, f1: 2600, t: 0.3, g: 0.12 * f }, x, y); } }
  }
  const own = v => { if (v.own) return v.own; const l = []; v.L.traverse(o => { if (o.isMesh && o.geometry.attributes.aM && !(v.car?.parts && (o === v.car.parts.prop || o === v.car.parts.rotor))) l.push(o); }); for (const o of l) { const g = o.geometry, q = new THREE.BufferGeometry(); for (const k of Object.keys(g.attributes)) q.setAttribute(k, k === 'uv' ? g.attributes[k] : g.attributes[k].clone()); q.boundingSphere = g.boundingSphere; o.userData.base = g; o.geometry = q; } return v.own = l; };
  const noise = (x, y, z, s) => { const q = sin(x * 1.7 + s) * sin(y * 2.3 - s * 1.3) * sin(z * 1.9 + s * 0.7); return q; };
  function press(v, o) {   // one dent into the car's own geometry
    const mir = v.car && partsOf(v.car) ? partsOf(v.car).w + 1.4 : 99;   // (the wing mirrors go altogether: pushed about, they only turn to spikes)
    for (const m of own(v)) {
      const g = m.geometry, p = g.attributes.position, P = p.array, N = g.attributes.normal.array, C = g.attributes.color.array, A = g.attributes.aM.array, r2 = o.r * o.r, big = r2 * 2.6; let any = false;
      for (let t = 0; t < P.length; t += 9) {
        const cx = (P[t] + P[t + 3] + P[t + 6]) / 3 - o.x, cy = (P[t + 1] + P[t + 4] + P[t + 7]) / 3 - o.y, cz = (P[t + 2] + P[t + 5] + P[t + 8]) / 3 - o.z, q = cx * cx + cy * cy * 0.8 + cz * cz; if (q > big) continue; let moved = 0;
        if (abs(cz + o.z) > mir - 1 && cy + o.y > 14) { if (q < r2 * 1.6 && o.d > 3) { for (let i = t + 3; i < t + 9; i++) P[i] = P[t + (i - t) % 3]; any = true; } continue; }
        for (let i = t; i < t + 9; i += 3) { const x = P[i] - o.x, y = P[i + 1] - o.y, z = P[i + 2] - o.z, k = 1 - (x * x + y * y * 0.8 + z * z) / r2; if (k <= 0) continue; const n = noise(P[i], P[i + 1], P[i + 2], o.s), w = k * k * (0.8 + n * 0.7) * o.d; P[i] += o.nx * w + n * k * 0.7; P[i + 1] += -w * 0.14 + n * k * o.d * 0.16; P[i + 2] += o.nz * w + n * k * 0.5; moved = max(moved, k); const dk = 1 - k * 0.24 * (0.55 + abs(n)); C[i] *= dk; C[i + 1] *= dk; C[i + 2] *= dk; if (A[i] > 1.99 || A[i] > 0.88 && A[i] < 1.16) A[i] = max(A[i], 2 + 3 * min(1, k * o.d / 5)); else A[i] *= 1 - k * 0.55; }
        if (A[t + 2] !== 1 && q < r2 * 2.2 && o.d > 2.6) { const b = o.d > 5.6 && q < r2 * 1.1 ? 3 : 2.3; for (const i of [t + 2, t + 5, t + 8]) A[i] = max(A[i], b); }   // (glass and lamps: real/cars.js's shader sees to it)
        if (moved > 0.02) { any = true; let ax = P[t + 3] - P[t], ay = P[t + 4] - P[t + 1], az = P[t + 5] - P[t + 2], bx = P[t + 6] - P[t], by = P[t + 7] - P[t + 1], bz = P[t + 8] - P[t + 2], x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, l = hypot(x, y, z) || 1; if (x * N[t] + y * N[t + 1] + z * N[t + 2] < 0) l = -l; x /= l; y /= l; z /= l; const f = min(0.75, moved * 1.3); for (let i = t; i < t + 9; i += 3) { N[i] += (x - N[i]) * f; N[i + 1] += (y - N[i + 1]) * f; N[i + 2] += (z - N[i + 2]) * f; } }
        else if (q < r2 * 1.7 && Math.abs(noise(cx, cy, cz, o.s)) > 0.33) for (let i = t; i < t + 9; i += 3) { if (A[i] > 0.88 && A[i] < 1.16) A[i] = 2.9; }   // (a scrape round the edge of it)
      }
      if (any) for (const k of ['position', 'normal', 'color', 'aM']) g.attributes[k].needsUpdate = true; else { g.attributes.aM.needsUpdate = g.attributes.color.needsUpdate = true; }
    }
  }

  // ---- bits hanging off: the triangles of the bonnet, a bumper or a door, taken out of the body and hung where its hinge would be
  const guts = tools && (() => { const { Kit, place, box, rbox, tube } = tools, k = new Kit(), s = (g, c) => k.put(g, c, { g: 0.25 }); s(place(box(16, 1, 24), 0, -4, 0), '#0d0d0f'); s(place(box(1, 7, 20), 2.5, -3, 0), '#131416'); s(place(rbox(9, 6, 13, 1), 0, -1.4, 0), '#4a4d50'); s(place(rbox(8, 1.6, 9, 0.6), 0, 2.2, 0), '#23262a'); s(place(tube(2.4, 2.4, 2, 12), 4, 2, 7.6), '#1a1b1d'); s(place(rbox(5, 5, 4, 0.6), -4, -0.6, 9.6), '#1c1d20'); s(place(rbox(4, 4, 5, 0.6), 5, -1, -9), '#c9c2a8'); s(place(tube(0.8, 0.8, 14, 6).rotateX(PI / 2), 5.4, 1.6, 0), '#8a3a22'); return k.geo(); })();
  const WHICH = {
    bon: { pick: (P, x, y, z, nx, ny) => ny > 0.55 && x > P.c - 0.6 && x < P.n - 2.2 && abs(z) < P.w - 2.4 && y > 9, at: (P, b) => [P.c, b.y1, 0] },
    fb: { pick: (P, x, y) => x > P.n - 5 && y < 10.4 && y > 2.2, at: (P, b) => [P.n - 3, b.y1, -P.w * 0.8] }, rb: { pick: (P, x, y) => x < -P.n + 5 && y < 10.4 && y > 2.2, at: (P, b) => [-P.n + 3, b.y1, P.w * 0.8] },
    dl: { pick: (P, x, y, z, nx, ny, nz) => z < -P.w + 4 && nz < -0.5 && x > P.d[0] && x < P.d[1] && y > 4.2 && y < 27.5, at: (P, b) => [P.d[1], 0, b.z0] }, dr: { pick: (P, x, y, z, nx, ny, nz) => z > P.w - 4 && nz > 0.5 && x > P.d[0] && x < P.d[1] && y > 4.2 && y < 27.5, at: (P, b) => [P.d[1], 0, b.z1] },
  };
  const BELT = 17;   // (under the window)
  function unhook(c, v, name) {   // -> a mesh, hinged; its triangles gone from the body
    const m = own(v)[0], P = partsOf(c); if (!m || !P) return null; const g = m.geometry, p = g.attributes.position.array, B = m.userData.base.attributes, b = B.position.array, n = B.normal.array, W = WHICH[name], T = [], door = name[0] === 'd', D = door && [{ ...P, d: [-99, 99] }, P.d[0], P.d[1]], across = [], over = [];
    // (a door's cut straight along its shut lines: what crosses one is on both, squashed up to the line on either side of it)
    for (let t = 0; t < b.length; t += 9) if (door) { const lo = min(b[t], b[t + 3], b[t + 6]), hi = max(b[t], b[t + 3], b[t + 6]); const top = max(b[t + 1], b[t + 4], b[t + 7]), low = min(b[t + 1], b[t + 4], b[t + 7]); if (low > BELT - 0.1 || hi < D[1] + 0.1 || lo > D[2] - 0.1 || !W.pick(D[0], 0, (b[t + 1] + b[t + 4] + b[t + 7]) / 3, (b[t + 2] + b[t + 5] + b[t + 8]) / 3, n[t], n[t + 1], n[t + 2])) continue; T.push(t); if (lo < D[1] - 0.1 || hi > D[2] + 0.1) across.push(t); else if (top > BELT + 0.1) over.push(t); }
    else if (W.pick(P, (b[t] + b[t + 3] + b[t + 6]) / 3, (b[t + 1] + b[t + 4] + b[t + 7]) / 3, (b[t + 2] + b[t + 5] + b[t + 8]) / 3, n[t], n[t + 1], n[t + 2])) T.push(t); if (T.length < 4) return null;
    const box = { y1: -1e9, z0: 1e9, z1: -1e9 }; for (const t of T) for (let i = t; i < t + 9; i += 3) { box.y1 = max(box.y1, b[i + 1]); box.z0 = min(box.z0, b[i + 2]); box.z1 = max(box.z1, b[i + 2]); }
    const o = W.at(P, box), q = new THREE.BufferGeometry(); for (const [k, s] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3], ['aM', 3]]) { const src = g.attributes[k].array, d = new Float32Array(T.length * 3 * s); T.forEach((t, j) => { const f = t / 3 * s; d.set(src.subarray(f, f + 3 * s), j * 3 * s); }); if (k === 'position') for (let i = 0; i < d.length; i += 3) { if (door) { const x = b[T[Math.floor(i / 9)] + i % 9]; d[i] += clamp(x, D[1], D[2]) - x; const y = b[T[Math.floor(i / 9)] + i % 9 + 1]; d[i + 1] += min(y, BELT) - y; } d[i] -= o[0]; d[i + 1] -= o[1]; d[i + 2] -= o[2]; } q.setAttribute(k, new THREE.BufferAttribute(d, s)); }
    for (const t of T) if (over.includes(t)) for (let i = t + 1; i < t + 9; i += 3) p[i] += max(b[i], BELT) - b[i]; else if (across.includes(t)) { const left = (b[t] + b[t + 3] + b[t + 6]) / 3 < (D[1] + D[2]) / 2; for (let i = t; i < t + 9; i += 3) p[i] += (left ? min(b[i], D[1]) : max(b[i], D[2])) - b[i]; } else for (let i = t + 3; i < t + 9; i++) p[i] = p[t + (i - t) % 3]; g.attributes.position.needsUpdate = true;
    const w = new THREE.Mesh(q, m.material); w.castShadow = w.receiveShadow = true; w.position.set(o[0], o[1] + 0.7, o[2]); w.userData.sw = 0; w.userData.swv = 0;
    if (name === 'bon' && !v.guts) { v.guts = new THREE.Mesh(guts, m.material); v.guts.position.set((P.c + P.n) / 2 - 1, 11.2, 0); v.L.add(v.guts); }
    return w;
  }
  const junk = [];   // what's come right off
  function fling(c, v, w) { v.L.updateWorldMatrix(true, false); w.updateMatrix(); const M = w.matrix.clone().premultiply(v.L.matrixWorld); M.decompose(w.position, w.quaternion, w.scale); scene.add(w); w.geometry.computeBoundingSphere(); junk.push({ m: w, vx: c.vx * 0.55 + rand(-90, 90), vy: c.vy * 0.55 + rand(-90, 90), vz: rand(150, 300), sx: rand(-7, 7), sz: rand(-7, 7), t: 14 }); if (junk.length > 8) bin(junk.shift()); sfx('bin', { x: c.x, y: c.y, g: 0.7, rate: rand(0.8, 1.1) }); }
  const bin = j => { scene.remove(j.m); j.m.geometry.dispose(); };
  function litter(dt) { for (let i = junk.length - 1; i >= 0; i--) { const j = junk[i], p = j.m.position; j.t -= dt; if (j.t <= 0) { bin(j); junk.splice(i, 1); continue; } if (j.done) continue; j.vz -= 620 * dt; p.x += j.vx * dt; p.z += j.vy * dt; p.y += j.vz * dt; j.m.rotation.x += j.sx * dt; j.m.rotation.z += j.sz * dt; const g = groundH(p.x, p.z) + 2; if (p.y < g) { p.y = g; if (j.vz < -80) { sfx('bin', { x: p.x, y: p.z, g: 0.35, gap: 0.1 }); j.vz *= -0.35; j.vx *= 0.6; j.vy *= 0.6; j.sx *= 0.5; j.sz *= 0.5; } else { j.done = true; j.m.rotation.set(j.m.geometry.boundingSphere && Math.random() < 0.5 ? 0.06 : PI + 0.06, rand(0, 6), 0.05); } } } }
  function hang(c, v, fresh) { v.hung ||= {}; for (const k in c.loose) { const st = c.loose[k]; if (v.hung[k] === undefined && st) { const w = unhook(c, v, k); v.hung[k] = w; if (w) { v.L.add(w); if (st > 1) { v.L.remove(w); if (fresh) fling(c, v, w); else w.geometry.dispose(); v.hung[k] = null; } } } else if (v.hung[k] && st > 1) { const w = v.hung[k]; v.L.remove(w); fling(c, v, w); v.hung[k] = null; } } }
  function free(v) { if (v.own) for (const m of v.own) m.geometry.dispose(); if (v.hung) for (const k in v.hung) v.hung[k]?.geometry.dispose(); }
  R.on('bang', c => { if (c.bike || c.boat || c.air) return; const v = G.R.cars.get(c); for (let k = 0; k < 5; k++) dent(c, c.x + rand(-1, 1) * c.len / 2, c.y + rand(-1, 1) * c.wid / 2, 330); if (v && v.G.visible && partsOf(c)) { c.loose = Object.assign(c.loose || {}, { bon: partsOf(c).c ? 2 : 0, [Math.random() < 0.5 ? 'dl' : 'dr']: 2, fb: Math.random() < 0.5 ? 2 : 1 }); hang(c, v, true); } });   // (it blows its bonnet and a door off)
  // some of what's on the road has been in the wars already: a knock or two, never deep enough to break the glass or a lamp (it's his own shape from then on, so not many)
  function knocks(c) { c.knocks = Math.random() < (shapeOf(c) === 'saloon' ? 0.34 : 0.13) ? 1 + Math.floor(rand(0, 1.99)) : 0; if (!c.knocks) return; c.hp = 88; c.dents = []; for (let i = 0; i < c.knocks; i++) { const e = Math.random() < 0.7, X = e ? pick([-1, 1, 1]) * c.len / 2 : rand(-0.3, 0.3) * c.len, Z = e ? pick([-1, 1]) * c.wid * 0.3 : pick([-1, 1]) * c.wid / 2; c.dents.push({ x: X * 0.98, y: rand(8, 13), z: Z * 0.92, nx: e ? -sign(X) : 0, nz: e ? -sign(Z) * 0.3 : -sign(Z), d: rand(1.6, 2.55), r: rand(8, 12), s: rand(0, 99) }); } }
  const drawn = new Map();   // car -> the model we last saw it have, so its own geometry can be let go
  function fitted(c, v) { v.car = c; if (c.type === 'hatch' && c.knocks === undefined) knocks(c); LOOK.fit(c, v); const old = drawn.get(c); if (old && old !== v) free(old); drawn.set(c, v); if (c.dents && c.dents.length && !c.bike) { for (const o of c.dents) press(v, o); hang(c, v); v.pressed = c.dents.length; } c.dentNew = c.partsNew = false; }
  function mend(c) { if (c.dents) LOOK.clean(c); c.dents = null; c.hits = null; c.loose = null; c.flat = null; c.leanR = c.leanP = 0; c.dentNew = false; }
  const DOORS = makeDoors(R, { own, partsOf });
  const repair = c => { c.hp = 100; c.fuse = undefined; c.warned = false; mend(c); R.fit(c); };

  // ================================================================ boats
  const wave = (x, y) => { const t = G.now * 0.001; return sin(t * 1.3 + x * 0.013) * 1.1 + sin(t * 0.9 + y * 0.017 + x * 0.004) * 1.2; };
  function bob(c) { const w = c.mass > 3 ? 0.6 : 1.25, ca = cos(c.angle), sa = sin(c.angle), l = c.len * 0.4, a = wave(c.x + ca * l, c.y + sa * l), b = wave(c.x - ca * l, c.y - sa * l), p = wave(c.x - sa * 14, c.y + ca * 14), q = wave(c.x + sa * 14, c.y - ca * 14); c.zz = (a + b) / 2 * w + (c.lift || 0); c.pit = (a - b) / (2 * l) * w * 1.6 + (c.trim || 0); c.rol = (q - p) / 28 * w * 1.3 + (c.heel || 0); }
  const wetAt = (c, f, m) => E.WATER && !R.places?.onDeck?.(c.x, c.y) ? E.WATER.dist(c.x + cos(c.angle) * f, c.y + sin(c.angle) * f) < m : inRiver(c.x + cos(c.angle) * f, c.y + sin(c.angle) * f, m);
  // already hard against it (she's swung round into it, or been shoved): eased off whichever way there's most water
  function offPier(c, m, dt) { const L = c.len, P = [L * 0.36, 0, -L * 0.4], n = (dx, dy) => { let k = 0; for (const f of P) for (const s of [-9, 9]) if (inRiver(c.x + dx + cos(c.angle) * f - sin(c.angle) * s, c.y + dy + sin(c.angle) * f + cos(c.angle) * s, m)) k++; return k; }; let b = n(0, 0), bx = 0, by = 0; if (b === 6) return; for (const d of [14, 40]) for (let k = 0; k < 8; k++) { const x = cos(k * PI / 4) * d, y = sin(k * PI / 4) * d, q = n(x, y); if (q > b) { b = q; bx = x / d; by = y / d; } } c.x += bx * 45 * dt; c.y += by * 45 * dt; }
  // the big map has more rivers than the one: straight off the nearest bank, as if to a midstream a good way out
  function shore(x, y) { const W = E.WATER, d = W.dist(x, y), gx = W.dist(x + 8, y) - W.dist(x - 8, y), gy = W.dist(x, y + 8) - W.dist(x, y - 8), l = hypot(gx, gy) || 1; return { x: x - gx / l * 1000, y: y - gy / l * 1000, d: 1000, h: 1000 - d }; }
  function sail(c, inp, dt) {
    if (c.zz === undefined) settle(c); const vm = c.maxSpeed * (c.hp < 30 ? 0.6 : 1), s = clamp(abs(c.speed) / c.maxSpeed, 0, 1.2), up = inp.up ? inp.upAmt ?? 1 : 0, dn = inp.down ? inp.downAmt ?? 1 : 0, bo = inp.boost && c.boost > 0.02 && up && c.type !== 'trawler';
    c.boosting = !!bo; c.boost = bo ? max(0, c.boost - 0.3 * dt) : min(1, c.boost + 0.04 * dt); c.gas = up > 0 || dn > 0; c.braking = false; if (c.arm > 0) c.arm -= dt;
    const push = c.aground ? 0.15 : 1; if (up) c.speed += c.accel * (0.4 + 0.6 * up) * push * (bo ? 1.7 : 1) * dt; if (dn) c.speed -= c.accel * (c.speed > 0 ? 1.1 : 0.7) * dn * dt;
    const top = vm * (bo ? 1.25 : 1) * (up ? max(0.3, up) : 0); c.speed -= c.speed * (0.28 + (abs(c.speed) > top ? 0.35 : 0) + (inp.hand ? 0.9 : 0)) * dt; if (up && c.speed > top) c.speed += (top - c.speed) * min(1, 2 * dt); c.speed = max(c.speed, -vm * 0.28);
    c.steer += (inp.steer - c.steer) * min(1, dt * 3.4); const bite = (0.22 * (up || dn ? 1 : 0.35) + 0.9 * min(1, abs(c.speed) / 170)) * (1 - 0.35 * s * s), a0 = c.angle; c.angle += c.steer * c.turn * bite * (c.speed < -8 ? -1 : 1) * (inp.hand ? 1.35 : 1) * (c.aground ? 0.35 : 1) * dt;
    const hx = cos(c.angle), hy = sin(c.angle), grip = min(1, dt * (inp.hand ? 0.55 : c.mass > 3 ? 1.1 : 1.7)); c.vx += (hx * c.speed - c.vx) * grip; c.vy += (hy * c.speed - c.vy) * grip; const x0 = c.x, y0 = c.y; c.x += c.vx * dt; c.y += c.vy * dt;
    // the bank, and the pier
    const m = -3 - c.draught * 2; let dry = false; for (const f of [c.len * 0.36, 0, -c.len * 0.4]) if (!wetAt(c, f, m)) { dry = true; break; }
    const post = E.BRIDGES?.pierAt(c.x + hx * c.len * 0.3, c.y + hy * c.len * 0.3, c.wid * 0.5) || E.BRIDGES?.pierAt(c.x - hx * c.len * 0.3, c.y - hy * c.len * 0.3, c.wid * 0.5);
    if (dry || post) {
      const q = E.WATER ? shore(c.x, c.y) : E.riverNear(c.x, c.y), out = q.d - q.h, nx = (q.x - c.x) / (q.d || 1), ny = (q.y - c.y) / (q.d || 1), vn = c.vx * nx + c.vy * ny, v = hypot(c.vx, c.vy);
      if (post || out < -c.len * 0.75) { c.x = x0; c.y = y0; c.angle = a0; offPier(c, m, dt); const k = v; c.vx *= -0.3; c.vy *= -0.3; c.speed *= -0.3; if (k > 40) { sfx(k > 260 ? 'crash' : 'bump', { x: c.x, y: c.y, g: clamp(k / 350, 0.3, 1), gap: 0.2 }); c.jar = k; } }   // (not the bank: the pier, or a post)
      else { if (!c.aground && v > 60) { sfx('scrape', { x: c.x, y: c.y, g: clamp(v / 300, 0.3, 1) }); puff(c.x + hx * c.len * 0.4, c.y + hy * c.len * 0.4, 12, 'rgba(110,90,60,.6)', 120, 8, 0.8); if (c === R.car) { c.shake = min(16, v / 25); if (v > 150) c.jar = v * 0.8; addText(c.x, c.y - 30, pick(['AGROUND!', 'That\'s the land, that!', 'Ye ran out o\' river!']), '#fff', 28); } }
        c.aground = 0.5; const k = max(0, 1 - 5 * dt); if (vn < 0) { c.vx = (c.vx - nx * vn) * k; c.vy = (c.vy - ny * vn) * k; if (c.speed > 0) c.speed *= k; } const deep = out + c.len * 0.3; if (deep > 0) { const s1 = min(deep, 60 * dt + deep * 6 * dt); c.x += nx * s1; c.y += ny * s1; } }
    } else if (c.aground > 0) { c.aground -= dt; if (c.aground <= 0) c.aground = 0; }
    if (c.jar > 150) { c.hp -= (c.jar - 140) * 0.06; dent(c, c.x + hx * c.len * 0.45, c.y + hy * c.len * 0.45, c.jar * 0.7, 8); } c.jar = 0; for (const o of R.mods) if (o.solid && o !== api) o.solid(c, c.wid * 0.6);
    // how she sits: bow up as she climbs over her own wave, then level and light on top of it; leaning into a turn
    const hump = c.plane * (s < 0.45 ? s / 0.45 : max(0.32, 1 - (s - 0.45) * 1.3)) * (up ? 1 : 0.4); c.trim = lerp(c.trim || 0, hump * 0.17 + (c.aground ? 0.07 : 0), min(1, dt * 2.4)); c.heel = lerp(c.heel || 0, c.steer * s * 0.3 * min(1, c.plane + 0.3), min(1, dt * 3)); 
    c.hopV = (c.hopV || 0) - 260 * dt; c.lift = (c.lift || 0) + c.hopV * dt; const rest = c.plane * s * 2.2; if (c.lift < rest) { if (c.hopV < -60) { sfx('splash', { x: c.x, y: c.y, g: clamp(-c.hopV / 240, 0.1, 0.5), rate: 1.5, gap: 0.2 }); wash(c, 8); if (c === R.car) c.shake = max(c.shake || 0, 3); } c.lift = rest; c.hopV = 0; if (s > 0.62 && c.plane > 0.4 && Math.random() < dt * 1.9 * s) c.hopV = rand(45, 105) * s; }
    if (s > 0.12 && !c.aground) { c.foamT = (c.foamT || 0) - hypot(c.vx, c.vy) * dt; if (c.foamT <= 0) { c.foamT = 10; const b = -c.len * 0.46; for (const k of c.mass > 3 ? [-1, 0, 1] : [-0.6, 0.6]) foam(c.x + hx * b - hy * k * c.wid * 0.4, c.y + hy * b + hx * k * c.wid * 0.4, 8 + s * 10, 2.4 + s * 2.6, -hy * k * 15 * s, hx * k * 15 * s); } if (Math.random() < s * 0.9 * min(1, c.plane * 2)) wash(c, 1 + (s > 0.6 ? 1 : 0)); }
    c.topKmh = max(c.topKmh || 0, hypot(c.vx, c.vy) * 0.19); c.idleT = 0; c.pvx = c.vx; c.pvy = c.vy; bob(c);
  }
  function wash(c, n) { const hx = cos(c.angle), hy = sin(c.angle); for (let k = 0; k < n; k++) { const s = Math.random() < 0.5 ? -1 : 1, f = c.len * rand(0.05, 0.38), w = c.wid * 0.45; puff(c.x + hx * f - hy * s * w, c.y + hy * f + hx * s * w, 1, Math.random() < 0.5 ? '#e8f4f8' : '#bfe3ff', 60 + abs(c.speed) * 0.12, 2.8, 0.55, 420, 'drop', 3); } }
  // the wake: flat patches of foam left on the water, spreading and fading. One draw for all of them
  const NF = 220, foamG = new THREE.PlaneGeometry(2, 2).rotateX(-PI / 2), foamA = new THREE.InstancedBufferAttribute(new Float32Array(NF), 1), foams = Array.from({ length: NF }, () => ({ t: 0, T: 1, x: 0, y: 0, r: 1, vx: 0, vy: 0, a: 0 })); let foamI = 0, foamLive = false; foamG.setAttribute('aF', foamA);
  const foamTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); for (let i = 0; i < 170; i++) { const a = i * 2.4, d = Math.sqrt(i / 170) * 56, r = 3 + (i * 7 % 9); x.fillStyle = `rgba(255,255,255,${0.8 * (1 - d / 60)})`; x.beginPath(); x.arc(64 + cos(a) * d, 64 + sin(a) * d, r, 0, 7); x.fill(); } return new THREE.CanvasTexture(c); })();
  const foamM = new THREE.MeshLambertMaterial({ map: foamTex, color: '#eef6f6', transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 }); foamM.onBeforeCompile = sh => { sh.vertexShader = 'attribute float aF; varying float vF;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vF = aF;'); sh.fragmentShader = 'varying float vF;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.a *= vF;'); };
  const foam3 = new THREE.InstancedMesh(foamG, foamM, NF); foam3.frustumCulled = false; foam3.visible = false; foam3.renderOrder = 4; scene.add(foam3); const dum = new THREE.Object3D();
  function foam(x, y, r, T, vx = 0, vy = 0) { const f = foams[foamI = (foamI + 1) % NF]; f.x = x; f.y = y; f.r = r; f.t = f.T = T; f.vx = vx; f.vy = vy; f.a = Math.random() * 6; foamLive = true; }
  function foamDraw(dt) { foam3.visible = foamLive; if (!foamLive) return; foamLive = false; for (let i = 0; i < NF; i++) { const f = foams[i]; if (f.t > 0) { f.t -= dt; foamLive = true; f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= 1 - dt; f.vy *= 1 - dt; } const u = 1 - max(0, f.t) / f.T, s = f.t > 0 ? f.r * (0.7 + u * 1.7) : 0; dum.position.set(f.x, 0.8 + (i % 7) * 0.05, f.y); dum.rotation.y = f.a; dum.scale.set(s, 1, s); dum.updateMatrix(); foam3.setMatrixAt(i, dum.matrix); foamA.array[i] = f.t > 0 ? 0.95 * (1 - u) * min(1, u * 22 + 0.25) : 0; } foam3.instanceMatrix.needsUpdate = true; foamA.needsUpdate = true; }

  // ================================================================ up in the air
  // up / down: throttle. boost (Shift, BOOST): nose up. hand (Space, DRIFT): nose down. A stick does it too: pull back to climb
  function stick() { let p = 0; for (const P of E.pads) { const g = E.padOf(P); if (!g) continue; const a = g.axes[1] || 0; if (abs(a) > 0.22 && abs(a) <= 1.01) p += sign(a) * (abs(a) - 0.22) / 0.78; } return clamp(p, -1, 1); }
  function soar(c, inp, dt) {
    if (c.zz === undefined || hypot(c.x - c.lx, c.y - c.ly) > 100) settle(c); const gy = c.air === 'gyro', mine = c === R.car, on = !!(c.ai || mine), up = on && inp.up ? inp.upAmt ?? 1 : 0, dn = on && inp.down ? inp.downAmt ?? 1 : 0, P = clamp((inp.boost ? 1 : 0) - (inp.hand ? 1 : 0) + (mine && on ? stick() : 0) + (inp.pitch || 0), -1, 1) * (on ? 1 : 0);
    const fly = c.alt > 0.8, sick = c.hp < 30 ? 0.72 : 1; c.steer += ((on ? inp.steer : 0) - c.steer) * min(1, dt * 3.6); c.boosting = false; c.braking = !fly && !!dn; c.gas = up > 0; if (c.arm > 0) c.arm -= dt; c.sick = sick;
    c.thr = c.thr || 0; const want = !on ? 0 : up ? up : dn ? 0 : fly ? 0.62 : 0; c.thr += (want - c.thr) * min(1, dt * (dn ? 2.4 : 1.6)); c.spin = clamp((c.spin || 0) + (on ? dt * 0.7 : -dt * 0.25), 0, 1);
    const v = max(0, c.speed), x0 = c.x, y0 = c.y; let turn, lift;
    if (gy) {
      const top = c.maxSpeed * sick * (up ? 1 : dn ? 0 : 0.5), a = up ? c.accel : dn ? 230 : 70; if (fly) c.speed += clamp(top - c.speed, -a * dt, a * dt); else if (up && c.speed < top * 0.7) c.speed += c.accel * c.spin * up * dt;
      lift = clamp(v / 70, 0, 1) * c.spin; turn = c.turn * (0.45 + 0.55 * min(1, v / 140));
      const sink = v < 60 && !P ? dn ? -95 : -46 : 0, vt = P > 0 ? P * 185 * (0.45 + 0.55 * lift) * sick : P < 0 ? P * 210 : sink - (sick < 1 ? 40 : 0); if (fly) c.vz += (vt - c.vz) * min(1, dt * 2.2); else if (P > 0.1 && v > 62 && c.spin > 0.9) c.vz = 20 + 30 * P;
    } else {
      const stall = 205, q = clamp((v - stall * 0.72) / (stall * 0.5), 0, 1), top = c.maxSpeed * sick; c.speed += (c.accel * c.thr - c.accel * (v / top) * (v / top) * 1.02) * dt; lift = q; turn = c.turn * (0.35 + 0.65 * q);
      if (fly) { c.speed -= c.vz * 0.42 * dt; const vt = (P > 0 ? P * min(0.42 * v, 250) : P < 0 ? P * min(0.62 * v + 40, 420) : 0) * q - (1 - q) * 190 - (sick < 1 ? 45 : 0); c.vz += (vt - c.vz) * min(1, dt * (1.2 + q * 1.4)); if (q < 0.35) { c.speed += 55 * dt; if (mine && !(c.stallT > 0)) { c.stallT = 1.2; R.synth({ type: 'square', f0: 620, f1: 610, t: 0.35, g: 0.05 }); } } }
      else if (P > 0.1 && v > stall) c.vz = 30 + 50 * P; if (c.stallT > 0) c.stallT -= dt;
    }
    const roof = 1700; if (c.zz - groundH(c.x, c.y) > roof && c.vz > 0) { c.vz *= max(0, 1 - 3 * dt); if (mine && !(c.highT > 0)) { c.highT = 9; R.HUD.note('She\'ll go no higher. Ye can see Scotland', '#cfe6ff'); } } if (c.highT > 0) c.highT -= dt;
    if (!fly) { const k = dn ? 300 : on && up ? 0 : inp.hand && on ? 200 : 45; c.speed -= sign(c.speed) * min(abs(c.speed), k * dt); if (dn && v < 5 && on) c.speed = max(-45, c.speed - 60 * dt); if (R.roadEdge(c.x, c.y) > 8 && v > 60 && Math.random() < 0.3) puff(c.x - cos(c.angle) * 20, c.y - sin(c.angle) * 20, 1, 'rgba(120,100,60,.4)', 40, 8, 0.7); }
    // turning: on the ground by the wheel, in the air by leaning over
    const lean = fly ? clamp(c.steer * (gy ? 0.55 : 0.95), -1, 1) : 0; c.rol += (lean - c.rol) * min(1, dt * (fly ? 2.6 : 6)); c.angle += (fly ? sin(c.rol) * turn * 1.25 : c.steer * 1.5 * min(1, abs(c.speed) / 60) * (c.speed < 0 ? -1 : 1) * clamp(1 - v / 520, 0.25, 1)) * dt;
    const hx = cos(c.angle), hy = sin(c.angle), k = min(1, dt * (fly ? 3 : 8)); c.vx += (hx * c.speed - c.vx) * k; c.vy += (hy * c.speed - c.vy) * k; c.x += c.vx * dt; c.y += c.vy * dt; c.lx = c.x; c.ly = c.y;
    // what's below, and what's in front
    const s = surf(c.x, c.y, c.zz + (fly ? 0 : 16)); c.zz += c.vz * dt;
    if (fly || c.vz > 12) {
      const slope = (surf(c.x + hx * 30, c.y + hy * 30, c.zz + 10) - s) / 30, into = slope * hypot(c.vx, c.vy) - c.vz;
      if (c.zz <= s) { c.zz = s; c.alt = 0; if (inRiver(c.x, c.y, -6) && groundH(c.x, c.y) < 1) { ditch(c); return; }
        if (into > 330) { wreck(c, 'YE\'RE SUPPOSED TO LAND ON THE WHEELS'); return; } if (into > 70) { sfx('pothole', { x: c.x, y: c.y, g: clamp(into / 260, 0.3, 1.1), rate: 0.8 }); puff(c.x, c.y, 8, 'rgba(150,130,90,.5)', 90, 8, 0.7); c.squatV = (c.squatV || 0) + into * 0.35; if (mine) c.shake = min(12, into / 22); } if (into > 210) { c.hp -= (into - 200) * 0.3; dent(c, c.x + hx * 30, c.y + hy * 30, into * 0.6, 8); }
        if (mine && c.airT > 6) { R.emit('landed', c, c.airT, into); if (into < 60) addText(c.x, c.y - 30, pick(['LIKE A FEATHER', 'Text book, that', 'Ryan Hair, eat yer heart out']), '#a8f0a0', 26); } c.vz = into > 150 ? into * 0.22 : 0; c.airT = 0; if (c.vz > 0) { c.zz = s + 1; c.alt = 1; } }
      else { c.alt = c.zz - s; c.airT = (c.airT || 0) + dt; }
    } else { const drop = c.zz - s; if (drop > 9) { c.alt = drop; c.vz = 0; } else { if (s - c.zz > 14 + v * dt) { bump(c, x0, y0, v); } else c.zz = s; c.vz = 0; c.alt = 0; if (inRiver(c.x, c.y, -10) && groundH(c.x, c.y) < 1) { ditch(c); return; } } }
    c.raised = false; for (const b of near(c)) if (c.zz < topOf(b) - 5 && hitBox(c, b, c.r * 0.72)) { bump(c, x0, y0, v); break; }
    for (const t of E.treesBy(c.x, c.y)) if (abs(t.x - c.x) < 90 && abs(t.y - c.y) < 90 && c.alt < t.r * 2.9 && hypot(t.x - c.x, t.y - c.y) < t.r * (c.alt > 20 ? 0.75 : 0.4) + c.r * 0.7) { if (v > 190) { puff(c.x, c.y, 20, '#4f7a35', 200, 6, 1, 160, 'straw', c.alt); } bump(c, x0, y0, v); break; }
    const pt = fly ? clamp(atan2(c.vz, max(v, 120)) * 0.9 + (gy ? (up ? -0.1 : 0.03) : (1 - lift) * 0.12), -0.7, 0.5) : gy ? 0 : lerp(0.17, 0.02, clamp((v - 60) / 130, 0, 1)); c.pit += (pt - c.pit) * min(1, dt * 3.2); if (!fly) { const sl = (surf(c.x + hx * 26, c.y + hy * 26, c.zz + 14) - surf(c.x - hx * 26, c.y - hy * 26, c.zz + 14)) / 52; c.pit += (pt + Math.atan(sl) - c.pit) * min(1, dt * 6); }
    if (c.hp < 45 && Math.random() < 0.3) puff(c.x + hx * 14, c.y + hy * 14, 1, c.hp < 20 ? 'rgba(25,25,25,.7)' : 'rgba(150,150,150,.5)', 20, 9, 1.2, -20, 'puff', c.alt + 24); c.pvx = c.vx; c.pvy = c.vy; c.wvx = c.vx; c.wvy = c.vy; c.topKmh = max(c.topKmh || 0, v * 0.19); c.idleT = 0; if (c.dustT > 0) dusting(c, dt); if (c.dustCd > 0) c.dustCd -= dt;
    if (gy && on) { c.chop = (c.chop || 0) - dt; if (c.chop <= 0) { c.chop = 0.105; R.synth({ noise: true, f0: 230, f1: 80, t: 0.06, g: 0.07 * c.spin }, c.x, c.y); } }
  }
  const nearB = []; function near(c) { nearB.length = 0; for (const b of E.bldsBy(c.x, c.y)) if (!(b.span && c.boat)) nearB.push(b); return nearB; }
  function hitBox(c, b, r) { const X = c.x - b.x, Y = c.y - b.y, ca = cos(b.a), sa = sin(b.a), u = abs(X * ca + Y * sa) - b.w / 2, w = abs(-X * sa + Y * ca) - b.h / 2; return u < r && w < r && (u < 0 || w < 0 || u * u + w * w < r * r); }
  function bump(c, x0, y0, v) { c.x = c.lx = x0; c.y = c.ly = y0; if (v > 235) { wreck(c, pick(['THAT WAS THERE THE WHOLE TIME', 'YE\'RE SUPPOSED TO GO OVER THEM', 'BOARDIN\' COMPLETE'])); return; } if (v > 30) { sfx(v > 150 ? 'crash' : 'bump', { x: c.x, y: c.y, g: clamp(v / 220, 0.3, 1), gap: 0.15 }); c.hp -= max(0, v - 70) * 0.18; dent(c, c.x + cos(c.angle) * 40, c.y + sin(c.angle) * 40, v, 10); if (c === R.car) c.shake = min(14, v / 14); } c.speed *= -0.35; c.vx *= -0.35; c.vy *= -0.35; if (hypot(c.vx, c.vy) < 12) { c.speed = -26; c.vx = -cos(c.angle) * 26; c.vy = -sin(c.angle) * 26; } }
  function wreck(c, why) { if (c.dead) return; const h = max(0, c.zz - surf(c.x, c.y, c.zz)); if (c === R.car) R.HUD.note(why, '#ff9a6a'); c.hp = 0; c.alt = 0; c.zz = surf(c.x, c.y, c.zz); c.vz = 0; c.speed = c.vx = c.vy = 0; if (h > 40) puff(c.x, c.y, 20, '#ff8a10', 200, 12, 0.9, 0, 'flame', h); R.bang(c); }
  function ditch(c) { c.sunk = 1.3; c.alt = 0; c.zz = 0; c.vz = 0; c.speed = c.vx = c.vy = 0; c.lx = 1e9; sfx('splash', { x: c.x, y: c.y }); puff(c.x, c.y, 40, '#bfe3ff', 240, 8, 1, 300, 'drop'); if (c === R.car) R.HUD.note('It\'s not that kind of a plane', '#bfe3ff'); }
  // slurry: from the horn button, when he's in the duster. Whoever's under it has views
  function dusting(c, dt) {
    c.dustT -= dt; const hx = cos(c.angle), hy = sin(c.angle), t = c.alt / 210; for (let k = 0; k < 3; k++) { const s = rand(-55, 55); puff(c.x - hx * 6 - hy * s, c.y - hy * 6 + hx * s, 1, Math.random() < 0.5 ? 'rgba(96,74,34,.75)' : 'rgba(120,100,50,.6)', 24, 10 + t * 3, 0.5 + t, -1, 'puff', max(4, c.alt + 8)); } const P = R.E && G.peds; c.dustN = c.dustN || 0;
    if (c.alt < 420) for (const p of P) { if (p.me || p.gone || p.state !== 'walk' || p.slurT > R.t || abs(p.x - c.x) > 75 || abs(p.y - c.y) > 75) continue; p.slurT = R.t + 8; p.hitBy = c; p.say = { text: pick(['ME GOOD COAT!', 'That\'s not rain...', 'It\'s in me tea!', 'I\'m only out o\' the bath!', 'DEZZIE RODGERS!']), t: 2.4 }; if (!p.roam) { p.flee = 3; p.fleeC = c; p.wait = 0; } if (c === R.car) { R.earn(2); R.crime(0.3, 'Somebody\'s rang about the smell'); c.dustN++; } R.emit('slurried', p, c); }
  }

  // ================================================================ horns, the tow rope, getting out
  const beep = (c, f, t = 0.3, g = 0.12, at = 0, type = 'square') => R.synth({ type, f0: f, f1: f, t, g, at }, c === R.car ? undefined : c.x, c.y);
  function horn(c) {   // true: that was it
    const k = c.horn || SPEC[c.type]?.horn; if (!k || c.veh || c.up?.horn) return false; if (c.hornT > R.t) return true; c.hornT = R.t + 0.25;
    if (k === 'slurry') { if (c.dustCd > 0) { if (c === R.car) R.HUD.note('The tank\'s fillin\'', '#d8c890'); return true; } c.dustT = 3; c.dustCd = 9; c.dustN = 0; R.synth({ noise: true, f0: 900, f1: 300, t: 1.6, g: 0.16 }); return true; }
    if (k === 'fog') { beep(c, 98, 1.5, 0.22, 0, 'sawtooth'); beep(c, 147, 1.5, 0.12, 0, 'sawtooth'); c.hornT = R.t + 1.6; } else if (k === 'bike') { beep(c, 415); beep(c, 523, 0.3, 0.09); } else if (k === 'meep') { beep(c, 690, 0.14); beep(c, 690, 0.22, 0.12, 0.18); }
    else if (k === 'shout') { if (c.bubble) return true; c.bubble = { text: pick(['MIND YERSELF!', 'Comin\' through, hi!', 'Beep beep!', 'Out o\' the road!']), t: 1.6 }; E.say?.(c.bubble.text, 1); c.hornT = R.t + 1.6; }
    else { if (c.type === 'ambulance' || c.type === 'asu') { c.siren = !c.siren; return true; } sfx(k, { x: c.x, y: c.y, gap: 0.12, rate: k === 'horn_big' ? 0.8 : 1 }); }
    for (const p of G.peds) if (p.state === 'walk' && !p.roam && hypot(p.x - c.x, p.y - c.y) < 420) { p.flee = 2; p.fleeC = c; } return true;
  }
  // E at a standstill in something with a hitch: whatever's just behind comes along
  function hookable(c) { if (!c || !TOWS[c.type] || c.towing || hypot(c.vx, c.vy) > 30) return null; const x = c.x - cos(c.angle) * c.len / 2, y = c.y - sin(c.angle) * c.len / 2; let b = null, bd = 62; for (const o of G.cars) { if (o === c || o.sunk > 0 || o.ai || o.copOn || o.boat || o.air || o.mass > 3 && c.type === 'quad' || o.towedBy && !o.towedBy.scrapped) continue; const d = hypot(o.x - x, o.y - y) - o.len / 2; if (d < bd) { bd = d; b = o; } } return b; }
  function unhitch(c, snap) { const o = c.towing; if (!o) return; o.towedBy = null; c.towing = null; c.dragK = 1; if (snap) { sfx('bump', { x: c.x, y: c.y, g: 0.6, rate: 1.6 }); if (c === R.car) R.HUD.note('The rope\'s bust', '#ffb08a'); } }
  const ropeM = new THREE.MeshLambertMaterial({ color: '#c9a93a' }), rope = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 1, 6).rotateX(PI / 2), ropeM); rope.visible = false; scene.add(rope); const V = new THREE.Vector3(), Vb = new THREE.Vector3();
  function towed(c, dt) {
    const o = c.towing; if (o.scrapped || o.sunk > 0 || o === R.car || c.sunk > 0 || c.dead || o.ai || o.copOn) { unhitch(c); return; } const ax = c.x - cos(c.angle) * c.len * 0.5, ay = c.y - sin(c.angle) * c.len * 0.5, fr = o.towRear ? -1 : 1; let hx = o.x + cos(o.angle) * o.len * 0.48 * fr, hy = o.y + sin(o.angle) * o.len * 0.48 * fr, dx = ax - hx, dy = ay - hy, d = hypot(dx, dy) || 1; if (d > 190) { unhitch(c, true); return; }
    const L = 34; if (d > L) { const p = d - L; dx /= d; dy /= d; const a = atan2(dy, dx) + (fr < 0 ? PI : 0); o.angle += wrapA(a - o.angle) * min(1, dt * 3.4) ; o.x += dx * p * min(1, dt * 9); o.y += dy * p * min(1, dt * 9); const v = max(0, c.vx * dx + c.vy * dy); o.vx = lerp(o.vx, dx * v, min(1, dt * 7)); o.vy = lerp(o.vy, dy * v, min(1, dt * 7)); o.speed = o.vx * cos(o.angle) + o.vy * sin(o.angle); o.pvx = o.vx; o.pvy = o.vy; const m = o.mass / c.mass, k = max(0, 1 - 0.35 * m * dt); c.speed *= k; }
  }
  const ALT = 9, noExit = c => { if (c.air && c.alt > ALT && !(c.hp <= 0)) { R.HUD.note(pick(['Yer not Mary Poppins', 'It\'s a brave drop, Dezzie', 'Land her first']), '#fff'); return true; } if (c.boat && !ashore(c) && !R.moves?.move) { R.HUD.note('Take her in to the side first', '#bfe3ff'); return true; } return false; };
  // somewhere dry to step off a boat, or null
  function ashore(c, q) { if (!c.boat) return null; let b = null, bd = 1e9; for (let k = 0; k < 24; k++) for (const d of [c.wid / 2 + 13, 60, 95]) { const a = k / 24 * 2 * PI, x = c.x + cos(a) * (d + (abs(cos(a - c.angle)) * (c.len - c.wid) / 2)), y = c.y + sin(a) * (d + (abs(cos(a - c.angle)) * (c.len - c.wid) / 2)); if (inRiver(x, y, 6) || R.inBuilding(x, y, 8) || !R.inB(x, y)) continue; const D = hypot(x - c.x, y - c.y); if (D < bd) { bd = D; b = [x, y]; } } return b; }
  function use() {
    const c = R.car; if (!c) return false; if (c.towing) { unhitch(c); sfx('ok', { g: 0.5 }); R.HUD.note('Let go', '#fff'); return true; } const o = hookable(c); if (!o) return false;
    const x = c.x - cos(c.angle) * c.len / 2, y = c.y - sin(c.angle) * c.len / 2; o.towRear = hypot(o.x + cos(o.angle) * o.len / 2 - x, o.y + sin(o.angle) * o.len / 2 - y) > hypot(o.x - cos(o.angle) * o.len / 2 - x, o.y - sin(o.angle) * o.len / 2 - y); c.towing = o; o.towedBy = c; o.stolen = true; o.parked = false; if (o.flat) o.flat = null; sfx('bump', { g: 0.5, rate: 1.4 }); R.HUD.note(`Ye've a rope on ${o.name}`, '#ffe9a0'); R.emit('hitched', c, o); return true;
  }

  // ================================================================ every step
  function fly(c, inp, dt) { if (c.sunk > 0) return false; if (c.boat) { sail(c, inp, dt); return true; } if (c.air) { if (c.dead) { c.zz = surf(c.x, c.y, (c.zz || 0) + 5); return true; } soar(c, inp, dt); return true; } return false; }
  // getting stuck less: hard at it and going nowhere, it gets a bit narrower till it's out
  function unstick(c, dt) { const R0 = c.r0 ||= c.r, go = keysGo() && !R.activities?.cur?.freeze; if (go && abs(c.speed) < 45 && hypot(c.x - (c.sx ?? c.x), c.y - (c.sy ?? c.y)) < 26) { c.jamT = (c.jamT || 0) + dt; } else { c.jamT = 0; c.sx = c.x; c.sy = c.y; } if (c.jamT > 1) c.r = max(R0 * 0.55, c.r - 14 * dt); else if (c.r < R0) c.r = min(R0, c.r + 5 * dt); if (c.jamT > 3.5 && !c.toldR) { c.toldR = true; R.HUD.note(E.TOUCH() ? 'Stuck? R puts ye back on the road' : padOn() ? 'Stuck? D-pad left puts ye back on the road' : 'Stuck? R puts ye back on the road', '#ffe9a0'); } }
  const keysGo = () => { const k = E.keys; return k.w || k.s || k.arrowup || k.arrowdown || E.pads.some(p => p.up > 0.4 || p.down > 0.4); };
  function update(dt) {
    RAMPS = R.places?.RAMPS?.length ? R.places.RAMPS : TEST;
    const h = R.here(), my = R.car; litter(dt); if (my && !my.boat && !my.air) unstick(my, dt);
    for (const c of G.cars) {
      if (c.squat || c.squatV) { c.squatV = (c.squatV || 0) - (190 * (c.squat || 0) + 15 * (c.squatV || 0)) * dt; c.squat = clamp((c.squat || 0) + c.squatV * dt, -3, 5); if (abs(c.squat) < 0.03 && abs(c.squatV) < 0.6) c.squat = c.squatV = 0; }
      if (c.flat && !c.dead) tyres(c, dt); if (c.towing) towed(c, dt); if ((c.boat || c.air || c.alt > 0) && c !== my && c.lx !== undefined && hypot(c.x - c.lx, c.y - c.ly) > 100 && !(c.vx || c.vy)) settle(c);   // (somebody's put it back where it lives)
      if (c.alt > 0 && !c.air && (c.fall > 0 || !c.vx && !c.vy && !c.ai && c !== my)) rise(c, dt);   // (don't leave one hanging in the air: nothing else moves these)
    }
    if (!my) return; if (my.type === 'trolley' && abs(my.speed) > 40 && !my.alt) { my.clat = (my.clat || 0) - dt * abs(my.speed) / 30; if (my.clat <= 0) { my.clat = 1; R.synth({ type: 'triangle', f0: rand(2100, 3400), f1: 900, t: 0.05, g: 0.05 }); } }
    if (my.air || my.boat) { const k = my.type; if (!told[k]) { told[k] = true; tip = 9; } } if (tip > 0) tip -= dt;
  }
  const told = {}; let tip = 0;
  const padOn = () => E.pads.some(p => p.used), say = (key, pad, touch) => E.TOUCH() ? touch : padOn() ? pad : key;
  function hint() {
    const c = R.car; if (!c || R.down) return null; if (c.towing) return '{press}: let go the rope'; if (c.air) { if (c.hp <= 0) return null; if (c.alt < 1 && abs(c.speed) > (c.air === 'gyro' ? 62 : 205)) return say('SHIFT: up!', 'Pull the stick back: up!', 'BOOST: up!'); if (tip > 0 || (c.alt < 1 && abs(c.speed) < 30)) return say('W go · A D turn · SHIFT up · SPACE down', 'Left stick: turn, pull back to climb, push to come down', 'GO · BOOST up · DRIFT down') + (c.type === 'duster' && c.alt > 5 ? say(' · H slurry', ` · ${E.padName('brake')}: slurry`, ' · HIT: slurry') : ''); return null; }
    if (c.boat) return c.aground > 0 ? say('Aground. S: back her off', 'Aground. Back her off', 'Aground. BRAKE: back her off') : null; const o = hookable(c); return o ? `{press}: put a rope on ${o.name}` : null;
  }

  // ================================================================ every frame
  const fog = { n: 0, f: 0, sn: 0, sf: 0, k: 1 };
  function air(k) {   // the haze goes further off the higher he is, or there's nothing down there but grey. Whoever sets the fog, this goes on top
    const f = scene.fog; if (f.near !== fog.sn) fog.n = f.near; if (f.far !== fog.sf) fog.f = f.far; fog.k += (k - fog.k) * 0.08; if (abs(fog.k - 1) < 0.01) fog.k = 1; fog.sn = f.near = fog.n * fog.k; fog.sf = f.far = fog.f * fog.k; const e = Math.round(max(4200, fog.sf) / 400) * 400; if (e !== fog.e) { fog.e = e; E.foliageFar?.(min(9000, e)); }
  }
  let clear = 0;
  function draw(dt) {
    LOOK.frame(dt); DOORS.step(G.paused ? 0 : dt); const c = R.car; air(c && c.alt > 60 && !R.inside ? 1 + min(1.25, (c.alt - 60) / 900) : 1); foamDraw(G.paused ? 0 : dt); rope.visible = false;
    for (const o of G.cars) { if (o.dentNew || o.partsNew) { const v = G.R.cars.get(o); if (v && v.G.visible) { v.car = o; const n = v.pressed || 0; if (o.dents) { for (let i = min(n, o.dents.length - 1); i < o.dents.length; i++) press(v, o.dents[i]); v.pressed = o.dents.length; hang(o, v, true); } drawn.set(o, v); o.dentNew = o.partsNew = false; } }
      if (o.boat && o !== c && o.zz !== undefined && !(abs(o.vx) + abs(o.vy) > 3) && !(o.sunk > 0)) { o.trim = o.heel = o.lift = 0; bob(o); }
      if (o.towing && G.R.cars.has(o)) { const q = o.towing, fr = q.towRear ? -1 : 1, x = o.x - cos(o.angle) * o.len * 0.5, y = o.y - sin(o.angle) * o.len * 0.5, X = q.x + cos(q.angle) * q.len * 0.48 * fr, Y = q.y + sin(q.angle) * q.len * 0.48 * fr; V.set(x, groundH(x, y) + 9, y); Vb.set(X, groundH(X, Y) + 8, Y); rope.visible = true; rope.position.copy(V).add(Vb).multiplyScalar(0.5); rope.scale.set(1, 1, V.distanceTo(Vb)); rope.lookAt(Vb); } }
    if ((clear -= dt) < 0) { clear = 3; for (const [o, v] of drawn) if (o.scrapped || !G.cars.includes(o)) { free(v); drawn.delete(o); if (o.skins && !G.cars.includes(o)) { for (const k in o.skins) o.skins[k].dispose(); o.skins = o.looks = null; } } }
  }
  R.on('enterCar', c => { c.camBack = c.trail ? c.trail.len * 0.8 : !c.boat && !c.air && c.len > 95 ? 42 : 0; });
  // from sync3D, for each car that's near enough to be drawn
  function show(c, v, vf, st) {
    zRef = 1e9; const h = v.hung; if (h) for (const k in h) { const w = h[k]; if (!w) continue; const u = w.userData, s = abs(vf), t = G.now * 0.001;
      if (k === 'bon') { const a = min(1.25, 0.2 + s / 520) + (s > 60 ? sin(t * 31) * 0.05 : 0); u.sw += (a - u.sw) * min(1, st * 7); w.rotation.z = u.sw; }
      else if (k === 'fb' || k === 'rb') { u.sw += (0.2 + sin(t * 23) * min(0.05, s / 5000) - u.sw) * min(1, st * 12); w.rotation.x = k === 'fb' ? u.sw : -u.sw; w.rotation.y = k === 'fb' ? -0.12 : -0.12; if (s > 130 && Math.random() < 0.12 && !G.paused && c.alt < 1) { const e = k === 'fb' ? 0.48 : -0.48, q = k === 'fb' ? 0.4 : -0.4; spark(c.x + cos(c.angle) * c.len * e - sin(c.angle) * c.wid * q, c.y + sin(c.angle) * c.len * e + cos(c.angle) * c.wid * q, 2, c.vx, c.vy); } }
      else { const e = k === 'dr' ? 1 : -1, tgt = clamp(0.5 - vf / 900, 0.12, 0.9), side = c.steer * s * 0.02 * -e; u.swv += (30 * (tgt - u.sw) + side - 3.2 * u.swv) * st; u.sw = clamp(u.sw + u.swv * st, 0.05, 1.25); if (u.sw === 0.05 || u.sw === 1.25) u.swv *= -0.4; w.rotation.y = -e * u.sw * -1; } }
    if (c.flat && !c.bike) for (let i = 0; i < v.wheels.length && i < 4; i++) { const w = v.wheels[i]; w.userData.y ??= w.position.y; const f = c.flat[i]; w.position.y = w.userData.y - (f ? 0.9 : 0); w.scale.x = w.scale.y = f ? 0.86 : 1; } else if (v.wheels.length && v.wheels[0].userData.y !== undefined) for (const w of v.wheels) { w.position.y = w.userData.y ?? w.position.y; w.scale.x = w.scale.y = 1; }
    const P = c.parts; if (P && c.air && P.prop) { const r = c.dead ? 0 : c.spin || 0, fast = r > 0.5; P.prop.rotation.x += st * (4 + 34 * r) * (r > 0.02 ? 1 : 0); if (P.disc) P.disc.visible = fast; P.prop.visible = !fast || Math.floor(G.now / 17) % 2 === 0 || c.dead; if (P.rotor) { P.rotor.rotation.y += st * 21 * r; P.rdisc.visible = r > 0.7; } }
    if (P && P.blue) { const on = c.siren && !c.dead, f = Math.floor(G.now / 130); for (const b of P.blue) { const lit = on && (f + b.userData.k) % 2 === 0; b.material.color.set(on ? lit ? '#6fb4ff' : '#0b1a4a' : '#2450a0'); b.scale.setScalar(lit ? 1.7 : 1.35); } }
    if (c.air) { v.sh.visible = c.alt > 3; if (v.sh.visible) { v.G.updateMatrixWorld(); const s = surf(c.x, c.y, c.zz) + 1.2, k = clamp(1 - c.alt / 900, 0.35, 1); V.set(c.x, s, c.y); v.G.worldToLocal(V); v.sh.position.copy(V); v.sh.quaternion.copy(v.G.quaternion).invert(); v.sh.rotation.setFromQuaternion(v.sh.quaternion); v.sh.scale.set(c.len * (2 - k), 1, c.wid * 1.6 * (2 - k)); } else v.sh.position.set(0, 0.5, 0); }
    LOOK.sync(c, v, vf, st);
  }

  // the camera, flying: behind and above, swinging round after it, looking further down the higher it is
  const C = { yaw: 0, h: 0, d: 0, c: null };
  function view(dt, v) {
    const c = R.car; if (!c || !c.air || c.sunk > 0) { C.c = null; return false; } const port = v.h > v.w; if (C.c !== c) { C.c = c; C.yaw = v.yaw ?? c.angle; C.h = c.zz; C.d = c.air === 'gyro' ? 175 : 215; }
    C.yaw += wrapA(c.angle - C.yaw) * min(1, dt * 3.1); C.h += (c.zz - C.h) * min(1, dt * 7); const s = clamp(c.speed / c.maxSpeed, 0, 1), hi = clamp(c.alt / 260, 0, 1), D = ((c.air === 'gyro' ? 172 : 212) + s * 34) * (port ? 1.2 : 1), fx = cos(C.yaw + (v.off || 0)), fy = sin(C.yaw + (v.off || 0)), sh = (c.shake || 0) * 0.35, x = c.x - fx * D, y = c.y - fy * D;
    let Y = C.h + 62 + hi * 22 - clamp(c.vz, -200, 200) * 0.1; Y = max(Y, surf(x, y, Y) + 16); v.yaw = C.yaw; v.yawV = 0; v.cy = undefined; v.gy = undefined;
    v.cam.position.set(x + rand(-sh, sh), Y, y + rand(-sh, sh)); v.cam.lookAt(c.x + fx * 150, C.h + 24 - hi * 34 + c.vz * 0.12, c.y + fy * 150); if (!E.CALM) v.cam.rotateZ(-c.rol * 0.22); v.fov = (v.fov || 60) + ((port ? 76 : 62) + s * 8 - (v.fov || 60)) * min(1, dt * 3); v.cam.fov = v.fov; v.cam.aspect = v.w / v.h; v.cam.updateProjectionMatrix();
    E.skyFollow(v.cam); E.placeSun(c.x + fx * 320, c.y + fy * 320, 950 + min(700, c.alt * 0.6)); R.cam.x = x; R.cam.y = y; R.cam.yaw = C.yaw; return true;
  }

  // ---- the altimeter
  function hud(x, W, H, { small, touch, text, F, UI }) {
    const c = R.car; if (!c || R.down || R.map) return; if (c.flat && c.flat.some(Boolean) && !touch) text(x, 'PUNCTURE', W - 18, H - (small ? 118 : 164), '#ffb08a', UI(12, 'bold '), 'right', 3); if (!c.air) return; const r = touch ? 27 : small ? 30 : 40, X = touch ? W / 2 : W - 178 - r, Y = touch ? 82 : H - r - 14, m = c.alt / 7.5;
    x.beginPath(); x.arc(X, Y, r, 0, 7); x.fillStyle = 'rgba(12,16,20,.82)'; x.fill(); x.lineWidth = 3; x.strokeStyle = '#c9a34a'; x.stroke(); for (let k = 0; k < 10; k++) { const a = k / 10 * 2 * PI - PI / 2; x.beginPath(); x.moveTo(X + cos(a) * (r - 4), Y + sin(a) * (r - 4)); x.lineTo(X + cos(a) * (r - (k % 5 ? 8 : 11)), Y + sin(a) * (r - (k % 5 ? 8 : 11))); x.lineWidth = 1.5; x.strokeStyle = '#dfe3e6'; x.stroke(); }
    const hand = (a, l, w, col) => { x.beginPath(); x.moveTo(X - cos(a) * 4, Y - sin(a) * 4); x.lineTo(X + cos(a) * l, Y + sin(a) * l); x.lineWidth = w; x.lineCap = 'round'; x.strokeStyle = col; x.stroke(); }; hand(m / 1000 * 2 * PI - PI / 2, r * 0.45, 4, '#ffd400'); hand(m / 100 * 2 * PI - PI / 2, r * 0.72, 2.2, '#fff'); text(x, Math.round(m) + ' m', X, Y + r * 0.55, '#fff', UI(small || touch ? 10 : 12, 'bold '), 'center', 3);
    if (c.air === 'plane' && c.alt > 1 && c.speed < 215) text(x, 'TOO SLOW!', W / 2, H * 0.3, '#ff8a5a', F(26), 'center', 5);
  }

  // ================================================================ where they're left
  let spots = null;
  function findSpots() {
    const out = [], P = R.PLACES, put = (k, x, y, a, o) => out.push([k, x, y, a, o]), wet = (x, y) => inRiver(x, y, -34);
    if (P.pier?.moor) { const m = P.pier.moor, ca = cos(m.a), sa = sin(m.a), px = P.pier.x - ca * 60, py = P.pier.y - sa * 60, at = (u, v) => [px + ca * u - sa * v, py + sa * u + ca * v]; for (const [k, l] of [['speedboat', [[350, -90], [400, -90], [600, 100]]], ['trawler', [[480, -125], [600, 104], [380, 150]]], ['currach', [[235, -84], [280, -90], [230, 120]]]]) { const q = l.map(([u, v]) => at(u, v)).find(([x, y]) => wet(x + ca * SPEC[k].len * 0.55, y + sa * SPEC[k].len * 0.55) && wet(x - ca * SPEC[k].len * 0.55, y - sa * SPEC[k].len * 0.55)); if (q) put(k, q[0], q[1], m.a); } }
    if (E.WATER) for (const [k, id, l] of [['currach', 'bridge', 130], ['speedboat', 'porthall', 150], ['currach', 'bready', 130]]) { const p = P[id]; if (!p) continue; let b = null, bd = 1e9; for (let r = 60; r < 9000 && !b; r += 60) for (let i = 0; i < 48; i++) { const A = i / 48 * 6.283, x = p.x + cos(A) * r, y = p.y + sin(A) * r, d = E.WATER.dist(x, y); if (d < -46 && d > -110 && d < bd && !E.BRIDGES.onDeck(x, y)) { b = [x, y]; break; } } if (b) { const q = shore(b[0], b[1]); put(k, b[0], b[1], atan2(q.y - b[1], q.x - b[0]) + PI / 2); } }
    if (!out.some(q => q[0] === 'trawler')) { const f = P.foyle || { x: -741, y: -2421 }, q = E.riverNear(f.x, f.y), a = atan2(q.y - f.y, q.x - f.x), n = { x: q.x, y: q.y }; let d = 0; while (d < 6000 && !inRiver(f.x + cos(a) * d, f.y + sin(a) * d, -30)) d += 10; const ex = f.x + cos(a) * d, ey = f.y + sin(a) * d, along = a + PI / 2; let u = 0; for (const [k, l, o] of [['currach', 110, 30], ['speedboat', 130, 38], ['trawler', 190, 62]]) { let x = ex + cos(along) * u, y = ey + sin(along) * u, g = 0; const inn = (x, y) => [-1, 0, 1].every(s => inRiver(x + cos(along) * s * l * 0.4, y + sin(along) * s * l * 0.4, -o)); while (!inn(x, y) && g++ < 60) { x += cos(a) * 6; y += sin(a) * 6; } put(k, x, y, along); u += l; } }
    const st = P.airstrip?.strip; if (st) { const ca = cos(st.a), sa = sin(st.a), at = (u, v) => [st.x + ca * u - sa * v, st.y + sa * u + ca * v]; put('duster', ...at(40, 0), st.a); put('gyro', ...at(70, min(st.w * 0.36, 115)), st.a); } else { const f = field(); if (f) { put('duster', f.x, f.y, f.a); put('gyro', f.x + cos(f.a) * 90 - sin(f.a) * 140, f.y + sin(f.a) * 90 + cos(f.a) * 140, f.a); } }
    for (const [k, p, dx, dy] of [['ambulance', 'health', 6, 4], ['scooter', 'chapel', -8, 5], ['scooter', 'health', -10, 0], ['trolley', 'chipper', 10, 6], ['trolley', 'bingo', -10, 8], ['lorry', 'west', 20, 10]]) { const q = P[p] && R.kerb(P[p].x / S + dx, P[p].y / S + dy, k === 'lorry' ? 27 : 20); if (q) put(k, q.x, q.y, q.a); }
    return out;
  }
  // a long flat bit of grass with nothing in it, near St Johnston: only till there's an airstrip
  function field() {
    const c = E.VILLAGES[0]; let best = null, bs = 1e9; for (let i = 0; i < 700; i++) { const x = c.x + (E.hash(i, 5) - 0.5) * 9000, y = c.y + (E.hash(i, 6) - 0.5) * 9000, a = E.hash(i, 7) * 6.28, ca = cos(a), sa = sin(a); let lo = 1e9, hi = -1e9, ok = true; for (let u = -80; u <= 900 && ok; u += 70) { const X = x + ca * u, Y = y + sa * u; for (const v of [-90, 0, 90, 150]) { const q = X - sa * v, r = Y + ca * v; if (!R.inB(q, r) || R.inBuilding(q, r, 40) || inRiver(q, r, 60) || R.roadEdge(q, r) < 50 || R.onSide(q, r, 40)) { ok = false; break; } } const h = groundH(X, Y); lo = min(lo, h); hi = max(hi, h); } if (!ok) continue; if (E.trees.some(t => { const X = t.x - x, Y = t.y - y, u = X * ca + Y * sa, v = -X * sa + Y * ca; return u > -120 && u < 960 && abs(v) < 130; })) continue; const s = hi - lo + hypot(x - c.x, y - c.y) * 0.012; if (s < bs) { bs = s; best = { x, y, a }; } } return best;
  }
  R.on('start', () => { if (!tools) return; spots ||= findSpots(); for (const [k, x, y, a, o] of spots) { if (k === 'ambulance' && G.cars.some(c => c.type === k && hypot(c.x - x, c.y - y) < 900)) continue; const c = make(k, x, y, a, Object.assign({ paint: k === 'scooter' && out2 ? '#2a5ca8' : undefined }, o)); if (k === 'scooter') out2 = !out2; if (c) c.home = { x, y, a }; } });
  let out2 = false;

  // ?debug=1: two ramps out the road from the house, until the real ones are there
  const TEST = [];
  if (/[?&]debug=1/.test(location.search) && !R.places?.RAMPS?.length) {
    for (const [f, l, h] of [[0.03, 170, 42], [0.06, 130, 26]]) { const T = R.T, i = Math.floor(R.N * f), p = T[i], a = p.a; TEST.push({ x: p.x - sin(a) * p.hw * 0.45, y: p.y + cos(a) * p.hw * 0.45, a, w: 60, l, h }); }
    for (const r of TEST) { const g = new THREE.BufferGeometry(), c = cos(r.a), s = sin(r.a), q = (u, v, t) => { const x = r.x + c * u - s * v, y = r.y + s * u + c * v; return [x, groundH(x, y) + (t ? (u / r.l + 0.5) * r.h + 0.6 : -2), y]; }, L = r.l / 2, W = r.w / 2, A = q(-L, -W, 1), B = q(L, -W, 1), C1 = q(L, W, 1), D = q(-L, W, 1), b = q(L, -W, 0), c1 = q(L, W, 0), a0 = q(-L, -W, 0), d0 = q(-L, W, 0); g.setAttribute('position', new THREE.Float32BufferAttribute([A, C1, B, A, D, C1, B, C1, c1, B, c1, b, A, B, b, A, b, a0, D, c1, C1, D, d0, c1].flat(), 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: '#a9824a', side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; scene.add(m); }
  }

  const doorX = c => { const P = partsOf(c); return P && c.len > 69 ? (P.d[0] + P.d[1]) / 2 - 3 : undefined; };   // (how far up the side ye get in, where that isn't the middle)
  const api = { doorX, solid: LOOK.solid, giveTrailer: LOOK.giveTrailer, door: DOORS.swing, opens: DOORS.opens, spawn: make, dent, thump, burst, repair, mend, fitted, rise, over, under, fly, show, view, horn, noExit, ashore, update, draw, hud, hint, use, surf, settle, unhitch, hookable, findSpots, TEST, reset() { tip = 0; fog.k = 1; } };
  return api;
}
