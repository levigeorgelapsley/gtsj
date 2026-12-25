// Other people's driving, for game/world.js: what's on the road at what hour, how each of them drives (keeping left, giving way, overtaking,
// pulling in for a siren), the cars left parked in the villages, and what a driver does when Dezzie runs into them.
// roam.js's trafficDrive, newTraffic and tidy come straight here.
export function makeCars(R, W) {
  const { E, G, ND, graph, T, S, SPEC, PLACES: P, pick, rand, clamp, lerp, wrapA, sfx, dist, addText } = R, { VILLAGES } = E, STOP = { up: false, down: true, steer: 0, hand: false, boost: false };
  const PAINT = ['#b8bcc0', '#8a1f24', '#2b4a7a', '#e8e6de', '#2f5a3a', '#30343a', '#c07a2a', '#5d2a4a', '#7fa3b8', '#d8cfa8', '#1f6f6a', '#9a9da2'];
  const HONK = ['Move it!', 'Are ye right there?', 'Get aff the road!', 'Some eejit!', 'I\'ve a cake in the oven!', 'Any day now!', 'It\'s green! It\'s ALWAYS green!'];
  // how busy the roads are by the hour, 0..1: [hour, how busy]
  const BUSY = [[0, 0.25], [2, 0.1], [4.5, 0.08], [6.5, 0.35], [8, 0.95], [9.2, 1], [10.5, 0.6], [12.5, 0.75], [14, 0.7], [15.2, 1], [17, 1], [18.3, 0.85], [20, 0.65], [22, 0.5], [24, 0.25]];
  const curve = (L, h) => { for (let i = 1; i < L.length; i++) if (h <= L[i][0]) { const a = L[i - 1], b = L[i]; return a[1] + (b[1] - a[1]) * (h - a[0]) / (b[0] - a[0]); } return L[L.length - 1][1]; };
  const inVil = (x, y) => VILLAGES.some(v => Math.hypot(x - v.x, y - v.y) < v.r * 0.75);

  // ---------------------------------------------------------------- kinds. w: how likely, by the hour
  const between = (h, a, b) => a < b ? h >= a && h < b : h >= a || h < b, KINDS = [
    { type: 'hatch', w: () => 9 }, { type: 'micra', w: h => between(h, 7, 21) ? 2 : 0.5, name: 'the Micra' }, { type: 'van', w: h => between(h, 7, 18) ? 2 : 0.3, name: 'a van', paint: ['#e9e7df', '#1d47c9', '#b3122a', '#f2d21b', '#22252b'] },
    { type: 'subaru', w: h => between(h, 20, 4) ? 4 : 0.7, name: 'the boy racer', v: [260, 330], paint: ['#1d47c9', '#b3122a', '#e9e7df', '#22252b'] }, { type: 'tractor', w: h => between(h, 6, 21) ? 1.6 : 0.2, name: 'the tractor', v: [105, 135], max: 1 },
    { type: 'silage', w: h => between(h, 7, 21) ? 1.5 : 0, name: 'the tractor and bales', v: [105, 140], max: 1, big: { len: 132, wid: 38, r: 27, mass: 5, accel: 130, turn: 2.3 } }, { type: 'bus', w: h => between(h, 7, 23) ? 2.6 : 0, name: 'the bus', v: [175, 205], max: 1, big: { len: 124, wid: 38, r: 27, mass: 4.5, accel: 150, turn: 2.4 } },
    { type: 'hiace', w: h => between(h, 6.5, 9) || between(h, 16, 18.5) ? 3 : 0.8, name: 'a builder\'s van' }, { type: 'landy', w: h => between(h, 6, 22) ? 1.2 : 0.3, name: 'a farmer\'s jeep', v: [150, 200] }, { type: 'corolla', w: h => between(h, 19, 3) ? 1.6 : 0.4, name: 'a Twin Cam', v: [230, 300] },
    { type: 'honda50', w: h => between(h, 8, 20) ? 1.3 : 0.1, name: 'an oul\' moped', v: [120, 160], max: 1 }, { type: 'tourer', w: h => between(h, 9, 21) ? 1 : 0, name: 'a motorbike', v: [240, 300], max: 1 }, { type: 'quad', w: h => between(h, 7, 20) ? 0.5 : 0, name: 'a farm quad', v: [130, 180], max: 1 },
    { type: 'boxlorry', w: h => between(h, 5, 21) ? 2.2 : 0.8, name: 'the box lorry', paint: ['#1d56a8', '#b3202c', '#e8e6de', '#2c5a40', '#33373c'], v: [150, 185], max: 2, big: { len: 110, wid: 40, r: 26, mass: 4.5, accel: 135, turn: 2.3 } }, { type: 'tanker', w: h => between(h, 5, 14) ? 1.6 : 0.5, name: 'the milk tanker', paint: ['#1f7a4a', '#e8e6de', '#1d56a8'], v: [145, 175], max: 1, big: { len: 110, wid: 40, r: 26, mass: 5.5, accel: 125, turn: 2.3 } },
    { type: 'icecream', w: h => between(h, 13, 19) ? 0.6 : 0, name: 'the ice cream van', v: [120, 150], max: 1 }];
  const traffic = () => G.cars.filter(c => c.ai === R.trafficDrive && !c.dead);
  function kind(h) { const on = traffic(); let sum = 0; const L = KINDS.filter(k => { if (!SPEC[k.type] && !E.CTB[k.type] || k.max && on.filter(c => c.type === k.type).length >= k.max) return false; k.n = k.w(h) / (1 + (k.type === 'hatch' ? 0 : on.filter(c => c.type === k.type).length * 1.5)); sum += k.n; return true; }); let q = Math.random() * sum; for (const k of L) if ((q -= k.n) <= 0) return k; return KINDS[0]; }
  let made = 0;
  function make(k) {
    const n = made++, h = R.clock.h, hatch = k.type === 'hatch', v = k.v || [165, 245], c = R.spawn(hatch ? 'micra' : k.type, 0, 0, 0, Object.assign({ type: k.type, look: n, driver: undefined, paint: hatch ? pick(PAINT) : k.paint ? pick(k.paint) : undefined, maxSpeed: 440, turn: 2.7, name: hatch ? 'a hatchback' : k.name, v0: rand(v[0], v[1]) }, k.big));
    if (!c) return make(KINDS[0]); c.ai = R.trafficDrive; c.jam = 0; c.seeT = Math.random() * 0.1; c.gap = Infinity; const m = Math.random(); c.mood = k.type === 'subaru' || k.type === 'corolla' ? 'mad' : k.type === 'bus' || k.type === 'icecream' ? 'meek' : m < 0.4 ? 'cross' : m < 0.6 ? 'mad' : 'meek'; return c;
  }
  const newTraffic = () => make(kind(R.clock.h));

  // ---------------------------------------------------------------- driving
  const onto = (c, i) => { R.putOnRoad(c, i); c.seeT = 0; c.gap = Infinity; c.what = null; c.pass = null; c.giveT = 0; c.wx = c.wy = 0; c.slowT = 0; c.dodge = 0; };
  let sirens = [], sheepNear = false, sT = 0;
  const siren = c => c.wsiren || c.copOn && c.siren && R.stars;
  // what he can see, ten times a second: the thing in front, whether the other lane's free, somebody he should give way to, a siren
  function look(c, f) {
    const ca = Math.cos(c.angle), sa = Math.sin(c.angle), v = Math.abs(c.speed); let [gap, what] = R.ahead(c, 70 + v * 0.75);
    if (sheepNear) for (const s of G.sheep) { const dx = s.x - c.x, dy = s.y - c.y; if (Math.abs(dx) > 260 || Math.abs(dy) > 260) continue; const lx = dx * ca + dy * sa - c.len / 2, ly = Math.abs(-dx * sa + dy * ca); if (lx > -10 && lx < 70 + v * 0.7 && ly < c.wid / 2 + 14 && lx < gap) { gap = lx; what = s; } }
    c.gap = gap; c.what = what; c.pull = false; for (const o of sirens) if (o !== c && dist(o, c) < 520) c.pull = true;
    const w = c.way, a = ND[w[0]];
    // pulling out round something: is the other side of the road clear for long enough?
    c.free = true; for (const o of G.cars) { if (o === c || o === (c.pass ? c.pass.o : what)) continue; const dx = o.x - c.x, dy = o.y - c.y; if (Math.abs(dx) > 620 || Math.abs(dy) > 620) continue; const lx = dx * ca + dy * sa, ly = -dx * sa + dy * ca + (c.dodge || 0); if (lx > -c.len && lx < (Math.cos(o.angle - c.angle) < 0 ? 600 : 260) && ly > 14 && ly < 100) { c.free = false; break; } }
    // coming out of a side road onto a bigger one: let them past first (but not for ever)
    c.give = false; if (c.giveT < 4 && a.code > 0) for (let k = 1; k < Math.min(4, w.length); k++) { const n = ND[w[k]]; if (n.code >= a.code || n.to.length < 3 && n.code) continue; const d = Math.hypot(n.x - c.x, n.y - c.y); if (d > 60 && d < 190) for (const o of G.cars) { if (o === c || Math.hypot(o.vx, o.vy) < 60) continue; const dx = n.x - o.x, dy = n.y - o.y, od = Math.hypot(dx, dy); if (od < 340 && od > 20 && (dx * o.vx + dy * o.vy) > 0 && ND[(o.way || [w[k]])[0]].code < a.code) { c.give = true; break; } } break; }
    if (c.give && !c.give0) { c.give0 = true; } else if (!c.give) c.give0 = false;
  }
  function drive(c, dt) {
    if (c.rage > 0) return chase(c, dt);
    const f = R.follow(c, true), here = R.human(); if (f.off > 260) { const i = graph.nearest(c.x, c.y); c.way = [i, ND[i].to[0]]; c.pass = null; }
    // run into? The speed doesn't change that much in one step any other way
    const jolt = c.wx === undefined ? 0 : Math.hypot(c.vx - c.wx, c.vy - c.wy); c.wx = c.vx; c.wy = c.vy;
    if (jolt > 55 && R.car && !(c.crossT > 0) && Math.hypot(c.x - R.car.x, c.y - R.car.y) < (c.len + R.car.len) / 2 + 26) crash(c, jolt); if (c.crossT > 0) c.crossT -= dt;
    if (c.back > 0) { c.back -= dt; return { up: false, down: true, steer: -f.steer, hand: false, boost: false }; }
    c.seeT -= dt; if (!(c.seeT > 0)) { c.seeT = 0.1 + Math.random() * 0.03; look(c, f); } else c.gap -= Math.max(0, c.speed) * dt * 0.5;
    if (c.haltT > 0) { c.haltT -= dt; return STOP; }
    const lane = R.laneOf(ND[c.way[0]].hw), hw = ND[c.way[0]].hw, what = c.what, gap = c.gap, near = Math.hypot(c.x - here.x, c.y - here.y); let v = (c.v0 || 230) * (1 - 0.62 * Math.min(1, f.bend * 1.25)), side = 0;
    if (inVil(c.x, c.y) && v > 190 && c.mood !== 'mad') v = 190;
    if (c.lead) {   // the cars behind the hearse: nobody passes a hearse
      const l = c.lead, d = dist(c, l); if (l.dead || l.ai !== R.trafficDrive || d > 900) c.lead = null; else v = Math.min(v, clamp((d - (l.len + c.len) / 2 - 22) * 1.4 + Math.abs(l.speed) * 0.6, 0, 170));
    }
    if (c.type === 'bus') v = busStops(c, dt, v);
    if (c.pass) {   // out and round
      const o = c.pass.o, dx = o.x - c.x, dy = o.y - c.y, lx = dx * Math.cos(c.angle) + dy * Math.sin(c.angle); c.pass.t -= dt; side = Math.min(lane * 2, 64) * (hw < 50 ? 0.9 : 1); v = Math.max(v * 1.3, 150); if (f.bend > 0.45) v *= 0.7;
      if (c.what && c.what !== o && !(c.what === here && near > 90)) v = gap < 26 ? 0 : Math.min(v, gap * 1.6); if (c.dodge < side * 0.55) v = Math.min(v, Math.max(o.speed || 0, lx < c.len * 0.75 + 30 ? 60 : 90));
      if (lx < -(c.len + (o.len || 20)) / 2 - 22 - (o.trail ? o.trail.len : 0) || c.pass.t <= 0 || !c.free && lx > c.len + 20 && !c.pass.must) c.pass = null;
    } else if (what) {
      const ov = Math.max(0, what.speed || 0) * Math.max(0, Math.cos((what.angle ?? c.angle) - c.angle)), person = what === R.foot || what.kind || what.wait !== undefined;
      v = gap < 16 ? 0 : Math.min(v, ov * 0.85 + (gap - 12) * 1.7);
      if (person && what.w && c.jam > 0.7 && what.state === 'walk') {   // in the road, are they? They get out of the way
        const px = Math.sin(c.angle), py = -Math.cos(c.angle), k = ((what.x - c.x) * px + (what.y - c.y) * py + (c.dodge || 0) * 0.5 >= -6 ? 1 : -1) * 62 * dt; what.x += px * k; what.y += py * k; }
      if (Math.abs(c.speed) < 14) { c.jam += dt; if (c.jam > 1.6 && !(c.tootT > 0) && !c.lead) { c.tootT = rand(3, 7); if (near < 900) { sfx(c.type === 'bus' || c.type === 'silage' ? 'horn_big' : c.type === 'van' || c.type === 'hiace' ? 'horn_van' : 'horn_polo', { x: c.x, y: c.y, g: 0.6, rate: rand(0.9, 1.15) }); if (Math.random() < 0.45) addText(c.x, c.y, pick(HONK), '#fff', 20, 1.2); } } }
      // stuck behind something slow, or something that's stopped for good
      const slow = !c.lead && ov < c.v0 * 0.66 && !what.lead && what.type !== 'hearse'; c.slowT = slow ? (c.slowT || 0) + dt : 0;
      if (hw > 40 && c.slowT > (person ? 5 : ov > 30 ? c.mood === 'mad' ? 1.2 : 3 : 2.4) && f.bend < 0.3 && (c.free || c.jam > 9)) c.pass = { o: what, t: ov > 30 ? 9 : 7, must: c.jam > 9 };
    } else { c.slowT = 0; if (Math.abs(c.speed) > 40) c.jam = Math.max(0, c.jam - dt * 2); }
    if (c.give) { c.giveT = (c.giveT || 0) + dt; v = 0; } else if (c.giveT > 0) c.giveT = Math.max(0, c.giveT - dt * 0.4);
    if (c.pull && !c.lead) { side = -Math.max(0, hw - lane - 20); v = Math.min(v, 45); c.pass = null; }
    if (c.tootT > 0) c.tootT -= dt; c.dodge = lerp(c.dodge || 0, side, Math.min(1, dt * 1.8));
    if (Math.abs(c.speed) < 9 && v > 40) { c.stuck = (c.stuck || 0) + dt; if (c.stuck > 2.4) { c.stuck = 0; c.back = 1.1; c.jam += 3; } } else c.stuck = 0;
    if (c.jam > 8 && !R.seenByCam(c.x, c.y) && !c.convoy) { const i = R.offstage(1300, 3200); if (i >= 0) { onto(c, i); c.jam = 0; } } else if (c.jam > 17) { c.jam = 4; const [a, b] = c.way; if (a !== undefined && b !== undefined) c.way = [b, a]; c.back = 1; }   // (no way through at all: back the way they came)
    if (c.scared > 0) { c.scared -= dt; v = Math.max(v * 1.7, 200); }
    return { up: c.speed < v, down: c.speed > v + (v < 5 ? 2 : 25), steer: f.steer, hand: false, boost: false };
  }

  // ---------------------------------------------------------------- the bus, and where it stops
  const stops = []; for (const id of ['post', 'chipper', 'school', 'bingo']) if (P[id]) { const i = graph.nearest(P[id].rx, P[id].ry); if (i >= 0) stops.push({ i, x: ND[i].x, y: ND[i].y, id, t: 0 }); }
  function busStops(c, dt, v) {
    if (c.stopT > 0) { c.stopT -= dt; if (c.stopT <= 0) c.stopCd = 25; return 0; } if (c.stopCd > 0) { c.stopCd -= dt; return v; }
    for (const s of stops) { const d = Math.hypot(s.x - c.x, s.y - c.y); if (d > 330 || (s.x - c.x) * Math.cos(c.angle) + (s.y - c.y) * Math.sin(c.angle) < -10) continue; if (d < 85) { c.stopT = 5.5; W.busIn?.(c, s); sfx('tick', { x: c.x, y: c.y }); if (dist(c, R.human()) < 700) R.synth({ noise: true, f0: 3000, f1: 700, t: 0.6, g: 0.08, filter: 'highpass' }, c.x, c.y); return 0; } return Math.min(v, Math.max(55, d * 0.75)); }
    return v;
  }

  // ---------------------------------------------------------------- Dezzie's run into them
  const RANT = [['Would ye LOOK at me bumper!', 'That bumper was a CHRISTENIN\' present!', 'Twenty euro and we\'ll say no more.'], ['Where did ye get yer licence? A cornflakes box?', 'I\'ve a perfect record! HAD a perfect record!', 'Twenty euro, Dezzie. Cash.'], ['Ye didn\'t indicate. Ye didn\'t even LOOK.', 'I\'ve me mother-in-law in the back! ...Was she in the back?', 'That\'ll be twenty euro.'], ['I only had it washed! In 2019!', 'Thon\'s goin\' to need filler. And so are you.', 'Twenty euro. For the filler.']];
  const RAGE = ['I\'LL PUT YE IN THE FOYLE!', 'COME BACK HERE DEZZIE!', 'NOBODY HITS THE SUBARU!', 'PULL OVER YE OUL\' GOAT!', 'I\'VE ALL DAY! I\'VE NO JOB!'];
  let out = null;   // whoever's out of their car giving off: { c, p, t, n, lines, said }
  function crash(c, v) {
    c.crossT = 9; const m = c.mood; if (R.stars || c.lead) { addText(c.x, c.y - 30, 'HI!', '#fff', 22, 1); return; }
    if (m === 'mad' && v > 75) { c.rage = 17; c.rageT = 0; c.maxSpeed = 640; c.pass = null; addText(c.x, c.y - 30, pick(RAGE), '#ff6a4a', 26, 1.8); sfx('horn_polo', { x: c.x, y: c.y, rate: 0.85 }); R.HUD.note('Road rage! Lose them, or let them have their say', '#ff9a8a'); return; }
    const p = m !== 'meek' && !out && W.driver && W.driver(); if (p && !c.bike) { c.haltT = 0.9; c.crossT = 30; out = { c, p, t: 0, n: 0, lines: pick(RANT), st: 'wait' }; return; }
    addText(c.x, c.y - 30, pick(['Ach, no harm done!', 'Sorry! Wait, YOU hit ME!', 'It was like that already!', 'Mind yerself, Dezzie!']), '#fff', 22, 1.6);
  }
  // out of the car, over to him, has his say, wants twenty euro
  function giveOff(dt) {
    const o = out; if (!o) return; const { c, p } = o, h = R.human(), w = p.w; o.t += dt;
    if (o.st === 'wait') { if (o.t > 0.8) { if (c.dead || c === R.car || c.ai !== R.trafficDrive) { out = null; return; } const s = Math.sin(c.angle), k = Math.cos(c.angle); c.ai = null; c.driver = 'nobody'; c.keep = true; c.what = null; R.fit(c); W.place(p, c.x + s * 30, c.y - k * 30); if (E.inBuilding(p.x, p.y, 6)) { p.x = c.x - s * 30; p.y = c.y + k * 30; } sfx('bump', { x: c.x, y: c.y, g: 0.3, rate: 1.3 }); R.craft?.opens?.(c); o.st = 'go'; o.t = 0; } return; }
    const d = dist(p, h), gone = p.gone, wrecked = c.dead || c === R.car || c.stolen;
    if (gone) { finish(); return; }
    if (p.state !== 'walk' || p.fighting) { o.hit = true; return; }
    if (wrecked) { if (!o.lost) { o.lost = true; o.t = 0; p.say = { text: pick(['ME CAR! Me GOOD car!', 'He took the CAR! With me LUNCH in it!']), t: 3 }; p.angry = 3; } if (o.t > 4) { c.keep = false; W.free(p); out = null; } return; }
    if (o.hit && !o.gaveUp) { o.gaveUp = true; o.st = 'home'; p.say = { text: 'Forget it! FORGET the twenty!', t: 2.4 }; }
    if (o.st === 'go') {
      w.goal = null; if (d > 700) { o.st = 'home'; p.say = { text: 'That\'s right! Drive off! I KNOW YER SISTER!', t: 3 }; R.crime(0.6, 'Hit and run: somebody took yer number'); return; }
      const reach = R.car ? 52 : 30; if (d > reach) W.go(p, h.x, h.y, 62, dt); else { p.wait = 1; p.face = Math.atan2(h.y - p.y, h.x - p.x); if (!p.say) { if (o.n < 3) { p.say = { text: o.lines[o.n], t: 2.9 }; o.n++; } else if (o.n === 3) { o.n = 4; o.t = 0; } else if (o.t > 9) { o.st = 'home'; p.say = { text: 'I\'ll see ye in the small claims court!', t: 2.6 }; } } }
    } else { const s = Math.sin(c.angle), k = Math.cos(c.angle), X = c.x + s * 30, Y = c.y - k * 30; if (Math.hypot(p.x - X, p.y - Y) > 16 && o.t < 40) W.go(p, X, Y, 60, dt); else finish(); }
  }
  function finish() { const { c, p } = out; out = null; W.free(p, true); c.keep = false; if (!c.dead && c !== R.car && !c.stolen) { c.driver = undefined; c.ai = R.trafficDrive; c.jam = 0; c.crossT = 12; const i = graph.nearest(c.x, c.y), n = ND[i], j = n.to.slice().sort((a, b) => Math.cos(Math.atan2(ND[b].y - n.y, ND[b].x - n.x) - c.angle) - Math.cos(Math.atan2(ND[a].y - n.y, ND[a].x - n.x) - c.angle))[0]; c.way = [i, j]; R.fit(c); } }
  const wantsPaid = () => out && out.st === 'go' && out.n >= 3 && !out.p.gone && out.p.state === 'walk' && dist(out.p, R.human()) < 80 ? out : null;
  function pay() { const o = wantsPaid(); if (!o) return false; if (R.save.money < 20) { o.p.say = { text: 'Ye haven\'t TWENTY EURO? Ach, God love ye. Go on.', t: 3 }; } else { R.earn(-20); W.liked(o.p, 2); o.p.say = { text: pick(['Yer a gentleman. The brakes were gone anyway.', 'Grand so. It\'s me brother\'s car.', 'Sound. Hit it again any time.']), t: 3 }; } o.st = 'home'; o.t = 0; return true; }
  // road rage: right after him, till they've lost him or got it out of their system
  function chase(c, dt) {
    c.rage -= dt; const h = R.here(), d = dist(c, h); let steer, v; if (c.rage <= 0 || d > 1300 || R.inside || R.down) { c.rage = 0; c.maxSpeed = 440; c.crossT = 20; const i = graph.nearest(c.x, c.y); c.way = [i, ND[i].to[0]]; if (d < 1300) addText(c.x, c.y - 30, pick(['Ach, me tea\'s ready.', 'And STAY hit!', 'That\'s that told.']), '#fff', 22, 1.6); return STOP; }
    if (c.back > 0) { c.back -= dt; return { up: false, down: true, steer: -(c.st0 || 0), hand: false, boost: false }; }
    if ((c.rageT -= dt) <= 0 && d < 600) { c.rageT = rand(2.5, 4.5); addText(c.x, c.y - 30, pick(RAGE), '#ff6a4a', 22, 1.5); sfx('horn_polo', { x: c.x, y: c.y, g: 0.8, rate: 0.85 }); }
    if (d < 420) { const k = clamp(d / 500, 0, 0.5), q = wrapA(Math.atan2(h.y + (h.vy || 0) * k - c.y, h.x + (h.vx || 0) * k - c.x) - c.angle); steer = clamp(q * 2.4, -1, 1); v = R.car ? Math.max(170, Math.hypot(h.vx, h.vy) + 70) : d < 100 ? 0 : 150; if (Math.abs(q) > 1.1) v = Math.min(v, 130); }
    else { c.pathT = (c.pathT || 0) - dt; if (c.pathT <= 0 || c.way.length < 2) { c.pathT = 1.6; const p = graph.path(graph.nearest(c.x, c.y), graph.nearest(h.x, h.y)); if (p.length > 1) c.way = p; } const f = R.follow(c, false); steer = f.steer; v = 520 * (1 - 0.6 * Math.min(1, f.bend * 1.1)); }
    c.st0 = steer; c.dodge = 0; if (Math.abs(c.speed) < 12 && v > 60) { c.stuck = (c.stuck || 0) + dt; if (c.stuck > 1.2) { c.stuck = 0; c.back = 0.8; } } else c.stuck = 0; c.wx = c.vx; c.wy = c.vy;
    return { up: c.speed < v, down: c.speed > v + 30, steer, hand: false, boost: false };
  }

  // ---------------------------------------------------------------- parked cars: a few, moved about to wherever he is
  const spots = (() => { const L = []; for (const i of graph.all) { const n = ND[i]; if (n.hw < 55 || n.to.length !== 2 || !inVil(n.x, n.y) || E.hash(i, 401) < 0.45) continue; const m = ND[n.to[0]], a = Math.atan2(m.y - n.y, m.x - n.x); if (Math.cos(a - Math.atan2(n.y - ND[n.to[1]].y, n.x - ND[n.to[1]].x)) < 0.97) continue; if (n.to.concat(...n.to.map(j => ND[j].to)).some(j => ND[j].to.length > 2)) continue;
    const s = E.hash(i, 402) < 0.5 ? -1 : 1, off = n.hw - 1, x = n.x - Math.sin(a) * s * off, y = n.y + Math.cos(a) * s * off; if (R.inBuilding(x, y, 24) || R.inRiver(x, y, 30) || Object.values(P).some(p => Math.hypot(p.x - x, p.y - y) < 130) || E.treesBy(x, y).some(t => Math.hypot(t.x - x, t.y - y) < t.r + 30)) continue; if (L.some(q => Math.hypot(q.x - x, q.y - y) < 85)) continue; L.push({ x, y, a: s > 0 ? a + Math.PI : a, c: null }); } return L; })();
  let parked = [];
  const PARK = ['hatch', 'hatch', 'micra', 'hatch', 'van', 'hatch', 'hatch', 'micra', 'hatch', 'hiace'];
  function park(few) {   // (called at the start, while the scene's being built)
    parked = []; for (const s of spots) s.c = null; for (let k = 0; k < (few ? 5 : 9); k++) { const t = PARK[k % PARK.length], hatch = t === 'hatch', c = R.spawn(hatch ? 'micra' : t, 0, 0, 0, { type: t, look: k + 3, paint: hatch ? pick(PAINT) : undefined, name: hatch ? 'a parked hatchback' : 'somebody\'s ' + (t === 'micra' ? 'Micra' : 'van') }); if (!c) continue; c.parkd = true; c.keep = true; parked.push(c); repark(c, true); }
  }
  function repark(c, any) {
    const h = R.here(), L = spots.filter(s => { if (s.c && s.c !== c) return false; const d = Math.hypot(s.x - h.x, s.y - h.y); return d < 2500 && (any && d > 120 || d > 500 && !R.seenByCam(s.x, s.y)) && !G.cars.some(o => o !== c && Math.hypot(o.x - s.x, o.y - s.y) < 85); }); const s = pick(L); if (!s) { if (any) { const q = pick(spots); if (q && !q.c) set(c, q); } return; } set(c, s);
  }
  function set(c, s) { for (const q of spots) if (q.c === c) q.c = null; s.c = c; c.spot = s; Object.assign(c, { x: s.x, y: s.y, angle: s.a, vx: 0, vy: 0, pvx: 0, pvy: 0, speed: 0, hp: 100, fuse: undefined, sunk: 0 }); R.locate(c, true); }

  // ---------------------------------------------------------------- now and then: enough traffic for the hour, near him, and what's been left miles away cleared up
  let swapT = 0, hearseT = 90, few = false;
  const want = () => { const h = R.here(), town = Math.max(...VILLAGES.map(v => clamp(1.5 - Math.hypot(h.x - v.x, h.y - v.y) / v.r / 1.4, 0, 1))); return Math.round((few ? 7 : 15) * curve(BUSY, R.clock.h) * (0.62 + 0.38 * town)); };
  function tidy() {
    const h = R.here(), tr = traffic(), n = Math.max(2, want()); swapT -= 0.8; hearseT -= 0.8;
    let far = 3300; for (const c of tr) { if (c.convoy && dist(c, h) < 4200) continue; c.convoy = false; if (dist(c, h) > far || c.hp <= 0 && dist(c, h) > 1200) { c.lead = null; const i = tr.length > n ? -1 : R.offstage(1500, 2900); if (i >= 0) { if (swapT <= 0 && Math.random() < 0.5) { swapT = 7; R.scrap(c); const q = newTraffic(); onto(q, i); } else { onto(c, i); c.hp = 100; c.fuse = undefined; c.jam = 0; if (c.dents || c.flat) R.fit(c); } } else if (tr.length > n) R.scrap(c); break; } }   // (one at a time: making one takes a moment)
    if (tr.length > n + 1) { const c = tr.find(c => c !== R.car && !c.convoy && dist(c, h) > 1200 && !R.seenByCam(c.x, c.y)); if (c) R.scrap(c); }
    else if (tr.length < n) { const i = R.offstage(1300, 2900); if (i >= 0) onto(newTraffic(), i); }
    if (hearseT <= 0 && R.clock.h > 9.5 && R.clock.h < 16 && !few && E.CTB.hearse) { hearseT = rand(260, 420); cortege(tr); }
    const junk = G.cars.filter(c => c !== R.car && !c.ai && !c.story && !c.keep && !c.home && !c.copOn && (c.dead ? c.burn < 0 : c.stolen || c.garda || c.wjunk) && dist(c, h) > 1500 && !R.seenByCam(c.x, c.y)); for (const c of junk) R.scrap(c);
    for (const c of G.cars) if (c.home && c !== R.car && !c.story && dist(c, h) > 2600 && Math.hypot(c.home.x - h.x, c.home.y - h.y) > 1600 && (c.dead || dist(c, c.home) > 60)) { const dead = c.dead; Object.assign(c, { x: c.home.x, y: c.home.y, angle: c.home.a, speed: 0, vx: 0, vy: 0, hp: 100, dead: false, burn: 0, fuse: undefined, warned: false, stolen: false, sunk: 0 }); if (dead || c.dents || c.flat) R.fit(c); }
    for (let k = 0; k < parked.length; k++) { const c = parked[k]; if (c === R.car || c.stolen || c.dead) { c.parkd = c.keep = false; c.stolen = true; if (c.spot) c.spot.c = null; parked.splice(k--, 1); continue; } if (dist(c, h) > 2600) { repark(c); break; } }
    if (parked.length < (few ? 5 : 9) && Math.random() < 0.1) { const t = pick(PARK), hatch = t === 'hatch', c = R.spawn(hatch ? 'micra' : t, 0, 0, 0, { type: t, look: made++, paint: hatch ? pick(PAINT) : undefined, name: hatch ? 'a parked hatchback' : 'somebody\'s van' }); if (c) { c.parkd = c.keep = true; const L = spots.filter(s => !s.c && Math.hypot(s.x - h.x, s.y - h.y) > 700 && !R.seenByCam(s.x, s.y)); if (L.length) { set(c, pick(L)); parked.push(c); } else R.scrap(c); } }
  }
  // a funeral: the hearse, and everybody behind it at the same pace
  function cortege(tr) {
    const i = R.offstage(900, 1900, 90); if (i < 0) return; const c = R.spawn('hearse', 0, 0, 0, { driver: undefined, maxSpeed: 300, turn: 2.6, name: 'the hearse', v0: 82 }); if (!c) return; c.ai = R.trafficDrive; c.jam = 0; c.mood = 'meek'; onto(c, i); c.convoy = true; let l = c; const back = [c.way[0]], used = new Set(c.way);
    for (let k = 0; k < 5; k++) { const j = ND[back[0]].to.find(j => !used.has(j)); if (j === undefined) break; used.add(j); back.unshift(j); }   // (the road behind it, for the others to line up on)
    const more = tr.filter(q => q.type === 'hatch' && !R.seenByCam(q.x, q.y) && dist(q, R.here()) > 700).slice(0, 3); more.forEach((q, k) => { const n = back.length - 2 - k; if (n < 0) return; q.lead = l; q.convoy = true; onto(q, back[n]); q.way = [...back.slice(n), c.way[1]]; const a = ND[q.way[0]], b = ND[q.way[1]], g = Math.atan2(b.y - a.y, b.x - a.x), o = R.laneOf(a.hw); q.angle = g; q.x = a.x + Math.sin(g) * o; q.y = a.y - Math.cos(g) * o; l = q; });
  }

  R.on('enterCar', c => { if (c.parkd) { c.parkd = false; if (Math.random() < 0.4) c.alarmT = 7; } });
  function update(dt) {
    sT -= dt; if (sT <= 0) { sT = 0.25; sirens = G.cars.filter(siren); const h = R.here(); sheepNear = G.sheep.some(s => Math.abs(s.x - h.x) < 1800 && Math.abs(s.y - h.y) < 1800 && (R.roadEdge(s.x, s.y) < 10)); }
    giveOff(dt); const c = R.car; if (c && c.alarmT > 0) { const k = Math.floor(c.alarmT * 4); c.alarmT -= dt; if (Math.floor(c.alarmT * 4) !== k) R.synth({ type: 'square', f0: k % 2 ? 1150 : 860, f1: k % 2 ? 1150 : 860, t: 0.2, g: 0.05 }, c.x, c.y); }
  }
  function reset() { out = null; few = E.TOUCH(); swapT = 0; hearseT = rand(70, 160); sirens = []; }
  return { drive, newTraffic, tidy, park, update, reset, max: f => f ? 5 : 11, wantsPaid, pay, onto, stops, curve, inVil, between, get out() { return out; }, get parked() { return parked; }, crash };
}
