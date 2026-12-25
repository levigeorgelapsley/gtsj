// A living place: who's about at what hour and what they're at, what they make of Dezzie, and (in the files beside this one) the traffic
// (worldcars.js), the ambulance and fire brigade (worldaid.js), what groups of people get up to (worldscenes.js), the two rival crowds (worldcrews.js)
// and the things he can walk into (worldevents.js). Words are in worldtalk.js, hats, dogs and other props in worldprops.js.
//
// There are only so many people (their bodies are built once), so they're kept round him: whoever's far off or out of sight is brought back in
// somewhere nearer that nobody's looking. p.w is this file's own note on a person:
//   sc     the scene they're part of (or null)      goal   { x, y, face, pose, sp } somewhere to be and what to do there
//   way, k the road points they're walking along     foe    who they're fighting     upT, cow, film   hands up, cowering, filming (seconds left)
//   grudge what he's done to them (it wears off, slowly)     hat, held   what's on their head, what's in their hand
import { makeProps } from './worldprops.js';
import { makeCars } from './worldcars.js';
import { makeAid } from './worldaid.js';
import { makeScenes } from './worldscenes.js';
import { makeCrews } from './worldcrews.js';
import { makeEvents } from './worldevents.js';
import { makeLean } from './lean.js';
import { NAMES, PHONE, HELLO, GOSSIP, SEE, COWER, AMEN } from './worldtalk.js';

export function makeWorld(R) {
  const { E, G, ND, graph, T, S, PLACES: P, pick, rand, clamp, wrapA, dist, groundH, sfx } = R, { VILLAGES, hash } = E, GONE = 1e6;
  const props = makeProps(R), W = { props }, cars = makeCars(R, W), aid = makeAid(R, W, props); W.cars = cars; W.aid = aid;
  const sv = () => R.save.ext.world || R.slot('world', { stj: 0, carr: 0, helped: 0 });
  let amb = [], drivers = [], all = [], few = false, fresh = true, hero = { x: 0, y: 0 }, t = 0, dirT = 0, seeT = 0, hushT = 0, nearNodes = [], nearT = 0, townish = 0, umb = 0;

  // ---------------------------------------------------------------- the footpath: a clear spot either side of every road point, worked out when first asked for
  const PX = new Float32Array(ND.length * 2), PY = new Float32Array(ND.length * 2), OK = new Uint8Array(ND.length * 2), UX = new Float32Array(ND.length), UY = new Float32Array(ND.length);
  const vil = new Uint8Array(ND.length); ND.forEach((n, i) => { vil[i] = n.loop >= 0 ? T[n.loop].vil >= 0 : cars.inVil(n.x, n.y); });
  function pave(i, s) {   // s: 0 or 1. The number of the spot in PX, PY
    const q = i * 2 + s; if (OK[q]) return q; const n = ND[i], m = ND[n.to[0]] || n, a = Math.atan2(m.y - n.y, m.x - n.x), nx = -Math.sin(a), ny = Math.cos(a), k = s ? 1 : -1; UX[i] = nx; UY[i] = ny; OK[q] = 1;
    for (const o of [19, 27, 12, 38, 5, -7]) { const x = n.x + nx * k * (n.hw + o), y = n.y + ny * k * (n.hw + o); PX[q] = x; PY[q] = y; if (o < 0 || !R.inBuilding(x, y, 9) && !R.inRiver(x, y, 8) && R.roadEdge(x, y) > 2 && !R.onSide(x, y, 2)) break; } return q;
  }
  const nearSide = (i, x, y) => { const a = pave(i, 0), b = pave(i, 1); return (PX[a] - x) ** 2 + (PY[a] - y) ** 2 < (PX[b] - x) ** 2 + (PY[b] - y) ** 2 ? 0 : 1; };
  // a spot by the road at one of the places: so far along the footpath, so far out from the road
  const by = (p, along = 0, out = 0) => { const l = Math.hypot(p.x - p.rx, p.y - p.ry) || 1, ox = (p.x - p.rx) / l, oy = (p.y - p.ry) / l; return { x: p.x + Math.cos(p.a) * along + ox * out, y: p.y + Math.sin(p.a) * along + oy * out, in: Math.atan2(-oy, -ox) }; };

  // ---------------------------------------------------------------- one person
  const blank = (p, i) => ({ i, sc: null, goal: null, way: null, k: 0, side: 0, foe: null, upT: 0, cow: 0, film: 0, rest: 0, grudge: 0, like: 0, hat: null, hatC: '#fff', held: null, bold: hash(i, 501), yaw: 0, dir: 0, st: 'walk', hits: 0, hurt: 0, lat: hash(i, 502) * 11 - 4, sway: 0, stuck: 0, sp: 0, after: 0, pose: null, lift: 0,
    name: pick(NAMES[p.kind] || NAMES.man), top: 0, brolly: hash(i, 503) < 0.62 && ['granny', 'woman', 'man', 'priest'].includes(p.kind) ? pick(['#22242a', '#a3262e', '#2a4a7a', '#2f6a4a', '#7a3f8a', '#d8a020']) : null });
  // how high the top of their head is (the wardrobe in people/people.js picks a height for everybody from the same numbers)
  const TALL = { granny: [1.55, 0.08], lad: [1.72, 0.14], farmer: [1.7, 0.13], garda: [1.8, 0.08], medic: [1.8, 0.08], priest: [1.72, 0.1], woman: [1.62, 0.13] };
  const tall = (p, i) => { const [a, b] = TALL[p.kind] || [1.72, 0.16]; return (a + hash(i * 31 + 2, Math.round((p.speed || 30) * 977)) * b) * 17.2; };
  const pose = (p, q) => { const w = p.w; if (w.pose !== q) { w.pose = q; p.pose = q || undefined; p.poseT = 0; } };
  function clean(p) { const w = p.w; w.lean = null; if (p.fighting) R.combat?.calm?.(p); Object.assign(w, { sc: null, goal: null, way: null, foe: null, upT: 0, cow: 0, film: 0, rest: 0, hat: null, held: null, sway: 0, after: 0, hurt: 0, sp: 0, stuck: 0, fled: false, lift: 0 }); pose(p, null); p.up = 0; p.flee = 0; p.angry = 0; p.face = undefined; p.lie = undefined; }
  function place(p, x, y, face) { p.gone = false; p.state = 'walk'; p.x = x; p.y = y; p.z = 0; p.vx = p.vy = p.vz = 0; p.rot = 0; p.wait = 1; p.say = null; p.jump = 0; p.hits = 0; p.w.hits = 0; p.robbed = false; p.w.st = 'walk'; if (face !== undefined) { p.face = face; p.w.yaw = p.w.dir = face; } }
  function away(p) { clean(p); p.gone = true; p.x = p.y = GONE; p.state = 'walk'; p.z = 0; p.wait = 1; p.say = null; }
  const free = (p, gone) => { if (gone) away(p); else { const h = p.w.hat; clean(p); p.w.hat = h && p.gang ? h : null; } };
  const vis = (x, y) => { const d = Math.hypot(x - hero.x, y - hero.y); return d < 420 || d < 1900 && R.seenByCam(x, y); };
  const talk = (p, text, s) => { if (!p.gone && p.state === 'walk' && !p.say) p.say = { text, t: s || Math.max(2.2, 1.1 + text.length * 0.055) }; };
  const near = p => dist(p, hero);

  // walk towards somewhere. True once there
  function go(p, x, y, sp, dt) {
    const w = p.w, dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy); if (d < 1.5 + sp * dt) { return true; } p.wait = 0; let a = Math.atan2(dy, dx); if (w.sway) a += Math.sin(t * 1.5 + w.i) * w.sway * Math.min(1, d / 40); p.face = undefined; w.dir = a; p.x += Math.cos(a) * sp * dt; p.y += Math.sin(a) * sp * dt; return false;
  }
  const lean = W.lean = makeLean(R, { go, pose });   // (holding up walls)
  // running, and minding walls: for people who aren't on the footpath
  const V = { x: 0, y: 0 };
  function run(p, a, sp, dt) { const x = p.x, y = p.y; p.wait = 0; p.face = undefined; p.w.dir = a; R.step(p, Math.cos(a) * sp * dt, Math.sin(a) * sp * dt, 7); if (R.inRiver(p.x, p.y, 6) || !R.inB(p.x, p.y)) { p.x = x; p.y = y; return false; } return Math.hypot(p.x - x, p.y - y) > sp * dt * 0.3; }

  // where next? Mostly wandering, but some have somewhere to be, depending on the hour
  const ERRANDS = [['post', 9, 17.5, 3], ['chipper', 12, 14, 2], ['chipper', 16.5, 24.9, 4], ['pub', 12, 26, 3], ['health', 9, 17, 1], ['garage', 9, 18, 0.7], ['bingo', 18.5, 22.5, 3], ['school', 8, 9.2, 2], ['school', 14.4, 15.5, 2], ['station', 9, 20, 0.5]];
  const hourIn = (a, b) => { const h = R.clock.h; return h >= a && h < b || h + 24 < b; };
  function plan(p) {
    const w = p.w, i = graph.nearest(p.x, p.y); if (i < 0) return; w.k = 0; w.way = [i]; w.lastX = p.x;
    if (Math.random() < 0.4) { let sum = 0; const L = ERRANDS.filter(e => P[e[0]] && hourIn(e[1], e[2]) && dist(P[e[0]], p) < 2600 && dist(P[e[0]], p) > 250); for (const e of L) sum += e[3]; let q = Math.random() * sum; for (const e of L) if ((q -= e[3]) <= 0) { const r = graph.path(i, graph.nearest(P[e[0]].rx, P[e[0]].ry)); if (r.length > 1) { w.way = r; w.side = nearSide(i, p.x, p.y); return; } break; } }
    let a = i, b = pick(ND[i].to); const n = 10 + Math.floor(Math.random() * 22); for (let k = 0; k < n && b !== undefined; k++) { if (!vil[b] && vil[a] && Math.random() < 0.8) { const o = ND[a].to.find(j => vil[j] && j !== b); if (o === undefined) break; b = o; } w.way.push(b); const c = graph.onward(a, b); a = b; b = c; } w.side = nearSide(i, p.x, p.y);
  }
  const roadFree = (x, y) => !G.cars.some(c => Math.abs(c.x - x) < 300 && Math.abs(c.y - y) < 300 && Math.hypot(c.vx, c.vy) > 40);
  function stroll(p, dt) {
    const w = p.w; if (lean.at(p, dt)) return; if (w.rest > 0) { w.rest -= dt; p.wait = 1; if (w.rest <= 0) { pose(p, null); if (w.held === 'phone') w.held = null; plan(p); } return; }
    if (!w.way || w.k >= w.way.length) { if (w.way && Math.random() < 0.6 && !w.sway) { w.rest = rand(3, 11); w.way = null; if (Math.random() < 0.5) { pose(p, 'phone'); w.held = 'phone'; w.ring = rand(1, 3); } return; } plan(p); return; }
    const i = w.way[w.k]; let q = pave(i, nearSide(i, p.x, p.y)); if (w.cross && w.cross === i) q = pave(i, 1 - nearSide(i, w.cx, w.cy));
    else if (w.k > 1 && !w.cross && Math.random() < 0.02 * dt * 60 / 12 && ND[i].hw < 90 && roadFree(p.x, p.y)) { w.cross = i; w.cx = p.x; w.cy = p.y; }
    const s = (q & 1 ? 1 : -1) * w.lat, x = PX[q] + UX[i] * s, y = PY[q] + UY[i] * s, sp = (w.sp || p.speed) * (umb > 0.5 && !w.brolly ? 1.5 : 1);
    if (go(p, x, y, sp, dt)) { w.k++; w.stuck = 0; if (w.cross === i) w.cross = 0; } else if (near(p) < 1700) { w.stuck += dt; if (w.stuck > 4.5) { w.stuck = 0; w.k++; if (w.k >= w.way.length) w.way = null; } }
  }

  // ---------------------------------------------------------------- one step of one person's life (updatePeds in index.html asks; true: dealt with)
  function mind(p, dt) {
    const w = p.w; if (!w) return false; if (p.fight || p.fighting) return true;   // (combat has them)
    if (p.swing > 0) p.swing -= dt; w.yaw += wrapA((p.face ?? w.dir) - w.yaw) * Math.min(1, dt * 8);
    const d = Math.hypot(p.x - hero.x, p.y - hero.y);
    if (d < 1100) {   // don't walk through things. (Moving cars see to themselves)
      for (const c of G.cars) if (Math.abs(c.x - p.x) < 85 && Math.abs(c.y - p.y) < 85 && Math.abs(c.speed) < 30 && !(c.sunk > 0) && !(c.alt > 20)) R.pushOut(p, c.x, c.y, c.len / 2, c.wid / 2, c.angle, 8.5);
      if (R.onFoot() && !R.inside && R.me.state === 'walk') { const X = p.x - R.foot.x, Y = p.y - R.foot.y, l = Math.hypot(X, Y); if (l < 13 && l > 0.01) { p.x += X / l * (13 - l); p.y += Y / l * (13 - l); if (!p.say && !w.foe && !w.sc && Math.random() < 0.02) talk(p, pick(['Excuse me, Dezzie.', 'Mind yerself, pet.', 'Do ye mind?']), 1.6); } }
    }
    if (p.angry > 0 || p.jump > 0) { p.wait = 1; if (w.pose) pose(p, null); return true; }
    if (w.upT > 0) { w.upT -= dt; p.up = 1; p.wait = 1; p.face = Math.atan2(hero.y - p.y, hero.x - p.x); if (w.upT <= 0) { p.up = 0; p.face = undefined; p.flee = rand(3, 5); p.fleeC = R.human(); w.fled = true; } return true; }
    if (w.foe) { fight(p, w, dt); return true; }
    if (w.cow > 0) { w.cow -= dt; p.wait = 1; pose(p, 'cower'); if (w.cow <= 0) { pose(p, null); p.flee = 0; } return true; }
    if (p.flee > 0) {
      const c = p.fleeC || hero; if (!w.fled) { w.fled = true; w.held = null; if (w.bold < 0.3 && Math.hypot(c.x - p.x, c.y - p.y) > 60 && !p.gang) { w.cow = rand(2.5, 4.5); talk(p, pick(COWER)); return true; } pose(p, null); w.veer = rand(-0.5, 0.5); }
      p.flee -= dt; const a = Math.atan2(p.y - c.y, p.x - c.x) + w.veer; if (!run(p, a, Math.max(84, p.speed * 2.3), dt)) w.veer += (w.veer > 0 ? 1 : -1) * 2.4 * dt + rand(-0.1, 0.1); if (p.flee <= 0) { w.fled = false; w.way = null; } return true;
    }
    w.fled = false;
    if (w.after > 0) {   // somebody he's just turfed out of a car
      w.after -= dt; if (d > 60 && d < 900 && w.after > 0) run(p, Math.atan2(hero.y - p.y, hero.x - p.x), 100, dt); else if (w.after > 0) { p.wait = 1; p.face = Math.atan2(hero.y - p.y, hero.x - p.x); } if (!p.say && Math.random() < dt * 0.5) talk(p, pick(['Come BACK with that!', 'Me MESSAGES are in it!', 'STOP! ...Oh me lungs.', 'I only filled it!'])); return true;
    }
    if (w.film > 0) { w.film -= dt; p.face = Math.atan2(hero.y - p.y, hero.x - p.x); p.wait = 1; pose(p, 'phone'); w.held = 'phone'; if (w.film <= 0 || d > 700) { w.film = 0; pose(p, null); w.held = null; p.face = undefined; } return true; }
    const g = w.goal; if (g) {
      if (go(p, g.x, g.y, g.sp || Math.max(40, p.speed), dt)) { p.wait = 1; p.face = g.face; pose(p, g.pose || null); if (g.once) { g.once(p); } } else if (w.pose && w.pose !== g.move) pose(p, g.move || null);
      return true;
    }
    if (w.pose && !(w.rest > 0) && w.pose !== 'lean') pose(p, null); if (p.wait > 1.05) { p.wait -= dt; return true; } stroll(p, dt); return true;
  }
  // a scrap: up to them, and swing. Down twice and they've had enough
  function fight(p, w, dt) {
    const o = w.foe, me = o === R.me, x = me ? hero.x : o.x, y = me ? hero.y : o.y, d = Math.hypot(x - p.x, y - p.y), a = Math.atan2(y - p.y, x - p.x); w.foeT = (w.foeT || 0) + dt; if (w.pose) pose(p, null);
    if (o.gone && !me || d > 620 || w.foeT > 26 || me && (R.down || R.inside || R.car && d > 260)) { w.foe = null; w.foeT = 0; w.way = null; if (me && !R.down) talk(p, pick(['Aye, keep goin\'!', 'And don\'t come back!', 'I wasn\'t even tryin\'!'])); return; }
    const reach = me && R.car ? 44 : 19; if (d > reach) run(p, a, me ? 98 : 88, dt); else {
      p.wait = 1; p.face = a; if (!me && o.state !== 'walk') { if (!p.say && Math.random() < dt) talk(p, pick(['Stay down!', 'Had enough?', 'HA!'])); return; } w.sw = (w.sw || 0) - dt;
      if (w.sw <= 0) { w.sw = rand(0.7, 1.35); p.swing = 0.34; p.hand = -(p.hand || 1); if (Math.random() < 0.72) { sfx('thud', { x: p.x, y: p.y, g: 0.55, rate: rand(0.95, 1.2) }); R.puff(x, y, 3, '#fff6a0', 80, 3, 0.35, 0, 'star', 24); if (me) { if (R.car) R.hurtCar(R.car, 2, { by: p, kind: 'fist' }); else R.hurtPlayer(5, { by: p, kind: 'fist', a }); } else { if (o.w && !o.w.foe && !o.w.broke && Math.random() < 0.8) { o.w.foe = p; o.w.foeT = 0; } R.hurtPed(o, rand(9, 15), { by: p, kind: 'fist', a, v: 60 }); } } else sfx('bump', { x: p.x, y: p.y, g: 0.12, rate: 1.7 }); }
    }
  }

  // ---------------------------------------------------------------- what's been done to them: whoever did it, and however
  const his = o => !o || o === R.foot || o === R.me || o === R.car || o.player;
  function notice(p, w) {
    if (p.hits > w.hits && p.state === 'walk') wronged(p, 1); w.hits = p.hits || 0;
    if (p.state !== w.st) {
      if (p.state === 'fly') { w.lastV = Math.hypot(p.vx, p.vy); p.up = 0; w.upT = w.cow = w.film = 0; w.goalWas = w.goal; pose(p, null); if (his(p.hitBy)) wronged(p, 2); W.crews?.floored(p, his(p.hitBy)); W.events?.floored(p, his(p.hitBy)); }
      else if (p.state === 'down' && w.st === 'fly') { p.rot = 0; if (!p.gang && !w.medic && w.lastV > 130 && near(p) < 1500 && Math.random() < 0.55) aid.ambulanceTo(p); }
      else if (p.state === 'walk') { p.lie = undefined; p.face = undefined; w.way = null; if (w.spare) { if (!w.shook) { w.shook = true; w.after = 6; } } else if (his(p.hitBy) && !w.foe && !p.gang && !w.sc?.keep) { const angry = w.bold > 0.8 && !few && R.onFoot() && near(p) < 260 && ['farmer', 'man', 'lad'].includes(p.kind); if (angry && !R.combat?.fight) { w.foe = R.me; w.foeT = 12; } else if (!angry) { p.flee = rand(3, 6); p.fleeC = R.human(); } } }
      w.st = p.state;
    }
  }
  function wronged(p, n) { const w = p.w; w.grudge = Math.min(6, w.grudge + n * 1.5); w.like = 0; if (w.film) w.film = 0; if (n < 2) { pose(p, null); W.crews?.hit(p); W.events?.hit?.(p); } }
  const liked = (p, n = 1) => { p.w.like += n; p.w.grudge = 0; };

  // ---------------------------------------------------------------- what they make of him, a few times a second
  let facts = {}, faster = 0; const WNAME = id => { const w = R.combat?.WEAPONS?.find(w => w.id === id); return (w?.name || id).toLowerCase().replace(/^(the|a) /, ''); };
  function remark() {   // something about how he looks, or what he's driving
    const c = R.car; if (c) { const k = c.garda ? 'garda' : c.bike ? 'bike' : c.type; return SEE[k] ? pick(SEE[k]) : null; }
    if (R.hp < 30) return pick(SEE.hurt); const o = R.moves?.wearing?.(); if (o && o !== R.moves.OUTFITS?.[0]?.id && Math.random() < 0.7) { const f = R.moves.OUTFITS?.find(q => q.id === o); return f && Math.random() < 0.5 ? `Is that ${/^(the|a|an) /i.test(f.name) ? f.name.toLowerCase() : 'the ' + f.name.toLowerCase()}, Dezzie?` : pick(SEE.outfit); }
    if (R.clock.wet > 0.5 && Math.random() < 0.5) return pick(SEE.wet); return null;
  }
  function eyes(dt) {
    seeT -= dt; if (hushT > 0) hushT -= dt; if (seeT > 0) return; seeT = 0.18; if (R.down || R.inside) return;
    const id = R.combat?.current?.(), gun = R.onFoot() && id && id !== 'fists' && R.combat.has?.(id) !== false ? id : null, aim = gun && R.ctl.aim, c = R.car, v = c ? Math.hypot(c.vx, c.vy) : 0, ay = R.cam.yaw; let filming = 0; for (const p of all) if (p.w.film > 0) filming++;
    for (const p of all) {
      const w = p.w; if (p.gone || p.state !== 'walk' || w.medic || p.roam) continue; const dx = p.x - hero.x, dy = p.y - hero.y, d = Math.hypot(dx, dy); if (d > 520) continue; const to = Math.atan2(dy, dx);
      if (aim && d < 300 && Math.abs(wrapA(to - ay)) < 0.05 + 9 / d && !w.foe) {   // looking down the end of it
        if (w.upT > 0) { w.upT = Math.max(w.upT, 1.6); continue; } if (p.gang || w.bold > 0.93) { if (hushT <= 0) { hushT = 2; talk(p, pick(SEE.brave)); } if (p.gang) W.crews.threat(p); continue; } if (w.fled && Math.random() < 0.9) continue; w.upT = rand(2.2, 3.2); w.cow = 0; w.film = 0; pose(p, null); w.held = null; w.grudge = Math.max(w.grudge, 1); talk(p, pick(SEE.up)); if (!(w.reported > t)) { w.reported = t + 25; R.crime(0.35, 'Somebody seen ye wavin\' that about'); } continue;
      }
      if (c && v > 210 && d < 60 + v * 0.55 && !(p.jump > 0)) {   // he's coming this way, fast
        const ca = c.vx / v, sa = c.vy / v, lx = dx * ca + dy * sa, ly = -dx * sa + dy * ca; if (lx > 0 && Math.abs(ly) < 46) { p.jump = 0.6; w.cow = 0; p.say = null; talk(p, pick(SEE.jump), 1.4); const k = ly < 0 ? -1 : 1; p.flee = 1.4; p.fleeC = { x: p.x + sa * k * 60 + rand(-9, 9), y: p.y - ca * k * 60 }; w.fled = true; w.veer = 0; continue; }
      }
      if (w.foe || w.upT > 0 || w.cow > 0 || p.flee > 0 || p.say || w.film > 0) continue;
      if (gun && d < 170 && !w.sc?.keep && !p.gang && w.bold < 0.55 && !w.wary) { w.wary = 1; talk(p, pick(SEE.gun).replace('{x}', WNAME(gun)), 1.8); p.flee = rand(1.6, 2.6); p.fleeC = R.human(); w.fled = true; w.veer = rand(-0.4, 0.4); continue; } if (!gun) w.wary = 0;
      if (w.grudge > 0.8 && d < 170 && hushT <= 0) { hushT = 3.5; if (w.bold > 0.6 || Math.random() < 0.5) { talk(p, pick(SEE.again)); p.angry = 1.1; p.hitBy = R.human(); } else { talk(p, pick(SEE.again)); p.flee = 3; p.fleeC = R.human(); w.fled = true; w.veer = 0; } w.grudge -= 0.5; continue; }
      if (hushT > 0) continue;
      if (R.stars && d > 110 && d < 430 && filming < (few ? 2 : 4) && w.bold > 0.35 && !w.sc?.keep && Math.random() < 0.3) { filming++; w.film = rand(5, 10); hushT = 1.6; talk(p, pick(SEE.wanted)); continue; }
      if (c && v > 330 && d < 210) { hushT = 2.6; talk(p, pick(SEE.fast), 1.7); continue; }
      if (d < 130 && Math.random() < 0.16 && !w.sc?.keep) { const s = w.like > 0 ? pick(SEE.nice) : remark() || (Math.random() < 0.4 ? pick(HELLO[p.kind] || HELLO.man) : null); if (s) { hushT = rand(4, 8); talk(p, s); if (p.wait > 0 && !w.goal) p.face = undefined; } else hushT = 1.5; }
      else if (c && c.type !== 'hearse' && d < 200) continue;
    }
    // a hearse going by: they stop and bow their heads
    for (const h of G.cars) if (h.type === 'hearse' && h.convoy && h !== R.car && dist(h, hero) < 1200) for (const p of all) if (!p.gone && p.state === 'walk' && !p.w.sc && !(p.w.rest > 0) && !(p.flee > 0) && dist(p, h) < 230) { p.w.rest = 3; p.face = Math.atan2(h.y - p.y, h.x - p.x); if (Math.random() < 0.1) talk(p, pick(AMEN)); }
  }

  // ---------------------------------------------------------------- how many are about, and bringing them in where nobody's looking
  const ABOUT = [[0, 0.3], [1.5, 0.16], [3, 0.05], [5.5, 0.07], [7, 0.35], [8.5, 0.85], [10, 0.8], [12.5, 1], [15, 1], [17.5, 1], [19.5, 0.9], [21.5, 0.75], [23, 0.55], [24, 0.3]];
  const about = () => cars.curve(ABOUT, R.clock.h) * (umb > 0.5 ? 0.7 : 1);
  const suits = p => { const h = R.clock.h; return h > 5.5 && h < 21.5 || h >= 21.5 && h < 23 && p.kind !== 'priest' || ['lad', 'man', 'woman'].includes(p.kind); };
  function survey() { nearNodes.length = 0; let v = 0; for (const i of graph.about(hero.x, hero.y)) { const n = ND[i], dx = Math.abs(n.x - hero.x), dy = Math.abs(n.y - hero.y); if (dx > 1750 || dy > 1750) continue; nearNodes.push(i); v += vil[i]; } townish = nearNodes.length ? v / nearNodes.length : 0; }
  // somewhere on a footpath: in the villages mostly, and out of sight unless it's a good way off. -1: nowhere just now
  function spotFor(lo, hi, any) { for (let k = 0; k < 14; k++) { const i = nearNodes[Math.floor(Math.random() * nearNodes.length)]; if (i === undefined) return -1; if (!vil[i] && Math.random() < 0.82) continue; const q = pave(i, Math.random() < 0.5 ? 0 : 1), d = Math.hypot(PX[q] - hero.x, PY[q] - hero.y); if (d < lo || d > hi || !any && d < 1500 && R.seenByCam(PX[q], PY[q])) continue; return q; } return -1; }
  const idle = p => !p.roam && !p.w.sc && !(p.w.hurt > 0) && p.state === 'walk' && !p.w.foe;
  // somebody for a scene: of one of these kinds if there's one to spare, and not from under his nose
  function cast(kinds, x, y, face) { let b = null; for (const p of amb) { if (!idle(p) || !p.gone && vis(p.x, p.y)) continue; if (kinds.includes(p.kind)) { b = p; if (p.gone || Math.random() < 0.4) break; } else if (!b && !kinds.strict) b = b || (p.kind !== 'priest' ? p : null); } if (!b) return null; clean(b); place(b, x, y, face); return b; }
  function director(dt) {
    dirT -= dt; nearT -= dt; if (nearT <= 0) { nearT = 1.5; survey(); } if (dirT > 0) return; dirT = 0.25; umb = R.clock.wet; if (fresh) W.scenes.direct();   // (at the start the groups get first pick)
    let on = 0; for (const p of amb) if (!p.gone) on++; const want = Math.round(amb.length * about() * clamp(0.13 + townish * 1.25, 0.1, 1)); let moves = fresh ? 200 : 3;
    for (const p of amb) {
      if (moves <= 0) break; if (p.gone || !idle(p)) continue; const d = near(p); if (d > 2150 || on > want + 2 && d > 700 && !vis(p.x, p.y)) { away(p); on--; moves--; }
    }
    if (on < want) { const off = hash(Math.floor(t * 4), 9) * amb.length | 0; for (let k = 0; k < amb.length && moves > 0 && on < want; k++) { const p = amb[(k + off) % amb.length]; if (!p.gone || !idle(p) || !suits(p)) continue; const q = spotFor(fresh ? 60 : 380, fresh ? 1700 : 2050, fresh); if (q < 0) { moves--; continue; } const i = q >> 1; clean(p); place(p, PX[q], PY[q]); if (Math.random() < 0.25) { p.w.rest = rand(2, 9); p.face = p.w.yaw = Math.atan2(ND[i].y - p.y, ND[i].x - p.x); if (Math.random() < 0.5) { pose(p, 'phone'); p.w.held = 'phone'; } } on++; moves--; } }
    if (fresh) fresh = false; else W.scenes.direct();
  }

  // ---------------------------------------------------------------- a word with whoever's in front of him, or a look in their pockets
  const facing = (p, r) => dist(p, R.foot) < r && Math.abs(wrapA(Math.atan2(p.y - R.foot.y, p.x - R.foot.x) - R.me.face)) < 1;
  const inFront = r => { let b = null, bd = r; for (const p of all) if (!p.gone && p.state === 'walk' && !p.roam) { const d = dist(p, R.foot); if (d < bd && facing(p, r)) { bd = d; b = p; } } return b; };
  function rob(p) { const w = p.w; if (p.robbed) { talk(p, 'Ye\'ve took it all already!'); return; } p.robbed = true; const m = 3 + Math.floor(Math.random() * (p.kind === 'priest' ? 30 : 16)); R.earn(m, p.x, p.y); R.crime(0.8, 'Robbin\' pensioners! At YOUR age!'); w.upT = 1; w.grudge = 6; p.say = { text: pick(['Me BINGO money!', 'That was for the electric!', 'Take it! Take the mints and all!']), t: 2.4 }; }
  function use() {
    if (!R.onFoot() || R.inside) { if (R.car && cars.pay()) return true; return W.events.use(); } if (R.me.state !== 'walk') return false; if (cars.pay()) return true; if (W.events.use()) return true; if (W.scenes.use()) return true;
    const p = inFront(30); if (!p) return false; const w = p.w; if (w.upT > 0) { rob(p); return true; } if (p.gang) return W.crews.chat(p); if (w.foe || p.flee > 0 || w.cow > 0) return false;
    p.face = undefined; if (!w.goal && !(w.rest > 0)) { w.rest = 2.6; } p.face = Math.atan2(R.foot.y - p.y, R.foot.x - p.x); p.say = null; w.said = (w.said || 0) + 1;
    talk(p, w.medic ? pick(['Are ye hurt? No? Then MOVE.', 'We\'ve met before, haven\'t we. Thursday.']) : w.grudge > 0.6 ? pick(SEE.again) : w.said % 3 === 0 ? pick(GOSSIP) : w.said === 2 ? `${w.name}. ${pick(['We were at school.', 'Yer cousin\'s neighbour.', 'Ye owe me a fiver.', 'I sold ye that Polo.'])}` : pick(HELLO[p.kind] || HELLO.man), 3.4); R.synth({ type: 'triangle', f0: 260, f1: 210, t: 0.09, g: 0.05 }); return true;
  }
  function hint() {
    if (R.inside || R.down) return null; if (cars.wantsPaid()) return '{press}: give them the twenty euro'; const e = W.events.hint(); if (e) return e; if (!R.onFoot()) return null; const s = W.scenes.hint(); if (s) return s;
    const p = inFront(30); if (!p) return null; if (p.w.upT > 0 && !p.robbed) return '{press}: see what\'s in their pockets'; if (p.gang && !p.w.foe) return `{press}: a word with ${W.crews.name(p.gang)}`; return null;
  }

  // ---------------------------------------------------------------- every step, and every frame
  function update(dt) {
    t += dt; const h = R.here(); hero = h; for (const p of all) notice(p, p.w); if (!(R.down)) eyes(dt); for (const p of all) { const w = p.w; if (w.grudge > 0) w.grudge -= dt * 0.012; if (w.held === 'phone' && w.rest > 0 && !p.say && near(p) < 300 && (w.ring -= dt) <= 0) { w.ring = rand(6, 11); talk(p, pick(PHONE)); } }
    director(dt); W.scenes.update(dt); W.crews.update(dt); W.events.update(dt); cars.update(dt); aid.update(dt);
  }
  const hv = new R.THREE.Vector3(), HM = new R.THREE.Matrix4();
  function draw(dt) {   // hats, umbrellas and whatever's in their hands
    props.wearBegin(); const wet = umb > 0.45;
    for (const p of all) {
      const w = p.w; p.umb = false; if (p.gone || !(w.hat || w.held || wet && w.brolly)) continue; const d = Math.hypot(p.x - hero.x, p.y - hero.y); if (d > 1500) continue; const up = p.state === 'walk', low = w.pose === 'cower' ? 0.58 : w.pose === 'sit' ? 0.72 : 1; if (!up) continue;
      const gy = groundH(p.x, p.y) + (p.z || 0), y = w.yaw, c = Math.cos(y), s = Math.sin(y), run = p.flee > 0 || w.foe ? 1 : 0, lean = p.kind === 'granny' ? 4.5 : 0.8 + run * 2.5; w.top ||= tall(p, w.i);
      if (w.hat) props.wear(w.hat, p.x + c * lean, gy + w.top * low - (p.kind === 'granny' ? 1.6 : 0.2) - run * 0.6 + (p.jump > 0 ? Math.sin(p.jump / 0.6 * Math.PI) * 11 : 0), p.y + s * lean, y, w.hatC, -0.04 - run * 0.15, E.creatures?.boneOf?.(p, 'HEAD', HM));
      if (wet && w.brolly && !run && !w.held && low === 1 && !w.pose && !E.creatures?.wardrobeOf?.(p)?.prop && !w.sc?.keep) { p.umb = true; const q = E.creatures?.gripOf && R.moves?.hand?.(p, hv), k = q && Number.isFinite(q.x); props.wear('brolly', k ? q.x : p.x + c * 3 - s * 4, k ? q.y + 0.5 : gy + w.top - 4, k ? q.z : p.y + s * 3 + c * 4, y, w.brolly, -0.08); }
      if (w.held && d < 700) { const q = R.moves?.hand?.(p, hv); let X, H, Z; if (q && Number.isFinite(q.x)) { X = q.x; H = q.y; Z = q.z; } else { const f = w.held === 'phone' ? 6 : 4; X = p.x + c * f - s * 4; H = gy + w.top * (w.held === 'phone' ? 0.8 : w.held === 'pint' || w.held === 'chips' ? 0.62 : 0.4) * low; Z = p.y + s * f + c * 4; } if (w.held === 'shovel') { X = p.x + c * 10; Z = p.y + s * 10; H = gy + (w.dig ? Math.max(0, Math.sin(t * 2.6 + w.i)) * 7 : 0); } props.wear(w.held, X, H, Z, y, w.heldC || '#7a3a2a', w.held === 'shovel' ? (w.dig ? 0.5 : 0.12) : 0); }
    }
    R.gore?.loose(props, dt); props.wearEnd(); W.scenes.draw(dt); W.events.draw(dt); W.crews.draw?.(dt); aid.draw();
  }

  Object.defineProperties(W, Object.getOwnPropertyDescriptors({ sv, pave, PX, PY, UX, UY, by, vil, place, away, free, clean, vis, talk, near, go, run, pose, cast, spotFor, roadFree, plan, stroll, hourIn, liked, inFront, hash, get hero() { return hero; }, get amb() { return amb; }, get all() { return all; }, get few() { return few; }, get t() { return t; }, get fresh() { return fresh; }, get wet() { return umb; }, driver: () => drivers.find(p => p.gone || p !== cars.out?.p && idle(p) && !p.fighting && near(p) > 900 && !vis(p.x, p.y)) || null }));
  W.scenes = makeScenes(R, W, props); W.crews = makeCrews(R, W, props); W.events = makeEvents(R, W, props); W.busIn = W.scenes.busIn;
  const hooks = {
    mind, use, hint, update, draw, marks: () => W.events.marks(), hud: (...a) => W.crews.hud(...a), key: () => false,
    // roam.js hands these over
    trafficDrive: cars.drive, newTraffic: cars.newTraffic, tidyUp: cars.tidy, trafficMax: cars.max, park: cars.park,
    // for the other modules
    // (combat has taken somebody on: whatever they were at here is over)
    loose(p) { const w = p.w; if (!w) return; w.upT = w.cow = w.film = w.rest = 0; w.held = null; pose(p, null); p.up = 0; },
    ambulanceTo: aid.ambulanceTo, brigade: aid, talk, standing: g => sv()[g] || 0, W,
    lean, get crowd() { return W.crews.peds; }, get people_() { return all; },
    people(make) {   // (thirty at the most on a computer)
      few = E.TOUCH(); const m = (...k) => k.map(k => make(k, false)); aid.people(make); drivers = few ? m('man') : m('man', 'woman'); const c = W.crews.people(make, few);
      W.mine = few ? m('lad', 'woman', 'man', 'granny', 'farmer') : m('lad', 'lad', 'lad', 'man', 'man', 'woman', 'woman', 'woman', 'woman', 'woman', 'granny', 'farmer', 'lad', 'man', 'priest', 'granny'); return [...aid.medics, ...drivers, ...c, ...W.mine];
    },
    reset() {
      t = 0; hero = G.state === 'title' ? VILLAGES[1] : R.here(); const mine = new Set([...aid.medics, ...drivers, ...W.crews.peds]), spare = new Set(R.spares); amb = []; all = [];
      G.peds.forEach((p, i) => { if (p.me || p.roam || p.cast) { p.w = undefined; return; } p.w = blank(p, i); all.push(p); if (spare.has(p)) p.w.spare = true; else if (!mine.has(p)) { amb.push(p); away(p); } });
      few = E.TOUCH(); fresh = true; dirT = nearT = seeT = hushT = 0; umb = R.clock.wet; aid.reset(); cars.reset(); W.scenes.reset(); W.crews.reset(); W.events.reset(); survey(); fresh = true; director(0.01);
    },
  };
  R.on('shot', (x, y, owner) => { if (owner === R.foot || owner === R.me || owner === undefined || owner === 'player') for (const p of all) if (!p.gone && p.state === 'walk' && !p.gang && !p.w.medic && !(p.w.upT > 0) && Math.hypot(p.x - x, p.y - y) < 480 && !(p.flee > 0)) { p.flee = rand(3, 5.5); p.fleeC = { x, y }; } });
  R.on('enterCar', (c, had) => { if (had) for (const p of R.spares) if (p.w) { clean(p); p.w.shook = false; } });
  return hooks;
}
