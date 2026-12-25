// The guards: what they do at every star, and what they're at when there's none. roam.js keeps the count (R.law: heat, stars, unseen, seenAt);
// everybody in a yellow jacket is run from here. think(dt) is called once a step, steer(c, dt) for each car that has its siren on.
//
//   0  a pair on the beat, a patrol car or two about: they say hello, pull over speeders and lift brawlers
//   1  one car. A word in his ear: pay the fine on the spot, walk away quietly, or run for it
//   2  three cars that box him in and ram him, and guards on foot with batons
//   3  roadblocks ahead of him on the road: cars, cones, a stinger, spud guns and a hose
//   4  the Armed Support van, and the helicopter
//   5  the Army Reserve, with a slurry tanker
//
// A car of theirs has c.law = { kind, mode, role, out: [who's got out of it], ... }: mode 'chase' | 'block' | 'patrol' | 'stop' | 'leave'.
// A guard on foot has o.mode: 'beat' | 'chase' | 'back' (to his car) | 'talk' | 'stop' (a speeder) | 'nab' (a brawler) | 'block', and o.car.
import { makeGardaKit } from './gardakit.js';

const UNITS = ['', '', '', '', '', '', 'asu', 'asu', 'asu', 'army', 'army', 'army'];   // the pool of people: it never grows
const FINE = 20, WANT = [0, 1, 3, 3, 4, 4], TOP = [400, 460, 490, 515, 595, 660], RUN = [100, 102, 106, 110, 114, 116], GAP = [4, 4, 7, 5, 3, 2.2];
const SAY = {
  hello: ['Evenin\', Dezzie.', 'Behavin\' yerself, Dezzie?', 'Soft day, thank God.', 'I\'ve me eye on you, Dezzie.', 'Any sign o\' me hat?', 'Is that car taxed, Dezzie?'],
  armed: ['What\'s that ye have there, Dezzie?', 'Put that away, Dezzie, good man.', 'I hope ye\'ve a licence for thon.'],
  stop: ['Stop right there, Dezzie!', 'Ah Dezzie, not again.', 'Have ye tax on that?', 'Would ye ever stop!', 'Come here to me, you!', 'I\'ve bad knees, Dezzie!'],
  word: ['A word, Dezzie.', 'Now, Dezzie. What\'s all this?', 'Somebody rang about ye, Dezzie.'],
  ran: ['Hi! Come back here!', 'He\'s away! He\'s AWAY!', 'Right, that\'s it!'],
  paid: ['That\'ll do for the biscuit fund.', 'We\'ll say no more about it.', 'Mind yerself now, Dezzie.'],
  broke: ['Ye haven\'t it? God love ye. Away home.', 'Moths in it, Dezzie. Go on, away.'],
  baton: ['Take that!', 'Stay DOWN!', 'Ye oul\' rip!', 'That\'s for the hat!'],
  puffed: ['Hold on... stitch...', 'I\'m not built for this!', 'I\'d a big dinner...'],
  look: ['He was here a minute ago.', 'Check behind the bins!', 'Dezzie? DEZZIE!', 'He can\'t have got far, he\'s 84.', 'Did ye see him?', 'Try the chipper.'],
  asu: ['ARMED SUPPORT! ARMED WITH SPUDS!', 'Spuds loaded!', 'Go go go!', 'On the ground, granda!'],
  army: ['The Reserve\'s here!', 'I\'ve to be back for milkin\'!', 'Fix... spuds!', 'Is this the right parish?'],
  block: ['Here he comes!', 'Hold the line, lads!', 'Mind me good cones!'],
  speed: [['Do ye know what speed ye were doin\'?', 'The needle fell off it, guard.'], ['Where\'s the fire?', 'In me microwave, guard.'], ['Is this yer own car?', 'It\'s me mother\'s. Don\'t tell her.'], ['Licence?', 'I thought YOU had it.']],
  nab: ['Break it up! BREAK IT UP!', 'That\'s enough o\' that!', 'Ye\'re lifted, hi!'],
  car: ['Me car! ME CAR!', 'The flask was in that!', 'Lifford\'ll kill me!'],
  radio: [null, 'Lifford: "Have a word with Dezzie Rodgers, would yez?"', 'Lifford: "All cars. It\'s Dezzie Rodgers. Aye, AGAIN."', 'Lifford: "Get the good cones out. ROADBLOCK."', 'Lifford: "Send Armed Support. And the helicopter, it\'s paid for."', 'Lifford: "Ring the Army Reserve. Tell them bring the slurry."'],
  heli: ['Helicopter: "Dezzie Rodgers, we can see yer bald patch"', 'Helicopter: "Stay where ye are! We\'re only insured till six"', 'Helicopter: "He\'s goin\' left. No, MY left"'],
};

export function makeGarda(R) {
  const { E, G, S, ND, graph, PLACES, T, clamp, lerp, rand, pick, wrapA, groundH, dist, sfx, puff, inRiver, inBuilding } = R, L = R.law, KIT = makeGardaKit(R), save = R.slot('garda', { best: 0, buns: 0, slipped: 0 });
  const { heli: H, spuds, cones, stings, splat } = KIT, TAU = Math.PI * 2, few = () => E.TOUCH(), clip = (o, list, t = 2) => { if (!o.say) o.say = { text: pick(list), t }; };
  let t = 0, sightT = 0, seen = false, warn = null, warned = false, known = null, swapped = false, chaseT = 0, topStars = 0, tipT = 0, blockT = 0, beatT = 2, speedT = 25, helloT = 0, heliT = 0, clockT = 0, bumpT = 0, contact = false, lit = false, S1 = null, slow = 0;
  const blocks = [], lastSeen = { x: 0, y: 0 };
  const men = () => R.officers.filter(o => !o.gone), free = u => R.officers.find(o => o.gone && !o.busy && (o.unit || '') === u) || R.gore?.spare(u), fleet = () => G.cars.filter(c => c.law && !c.dead && c !== R.car);
  const hid = c => !R.seenByCam(c.x, c.y), spd = o => Math.hypot(o.vx || 0, o.vy || 0), stopIn = c => ({ up: false, down: Math.abs(c.speed) > 14, steer: 0, hand: Math.abs(c.speed) < 60, boost: false });

  // ---------------------------------------------------------------- the cars
  const KIND = {
    car: { type: 'polo', unit: '', crew: 2, spec: { paint: '#f1f4f6', name: 'the Garda car', maxSpeed: 680, accel: 300, turn: 2.8, mass: 1.25 } },
    van: { type: 'asuvan', unit: 'asu', crew: 3, spec: { name: 'the Armed Support van', eng: 'van', maxSpeed: 650, accel: 300, turn: 2.5, mass: 2.6, len: 88, wid: 40, r: 27, hp: 260 } },
    lorry: { type: 'slurrylorry', unit: 'army', crew: 3, spec: { name: 'the Reserve\'s tanker', eng: 'tractor', maxSpeed: 580, accel: 230, turn: 2.2, mass: 5, len: 128, wid: 42, r: 33, hp: 420, off: 0.8 } },
  };
  function muster(kind, i, mode = 'chase') {
    const K = KIND[kind], c = R.spawn(K.type, ND[i].x, ND[i].y, 0, Object.assign({ garda: true, driver: 'garda' }, K.spec)); if (!c) return null;
    R.putOnRoad(c, i); c.law = { kind, mode, role: 0, out: [], ramT: rand(2, 4), t: 0 }; if (mode === 'chase') c.copOn = c.siren = true; return c;
  }
  // back on patrol, or away home: like anybody else on the road
  function patrolling(c, mode = 'patrol') { c.law ||= { kind: 'car', out: [] }; c.law.mode = mode; c.copOn = false; c.siren = false; c.lit = false; c.keep = false; c.v0 = mode === 'patrol' ? 200 : 260; c.jam = 0; c.back = 0; c.law.spot = null; if (c.law.out.length) return; if (c.driver !== 'garda') { c.driver = 'garda'; R.fit(c); } const i = graph.nearest(c.x, c.y); if (!c.way || c.way.length < 2 || dist(ND[c.way[0]], c) > 300) c.way = [i, ND[i].to[0]]; c.ai = patrolAI; }
  function after(c) { c.law.mode = 'chase'; c.keep = false; c.ai = null; c.lit = false; if (!c.law.out.length) { c.copOn = c.siren = true; c.pathT = 0; c.back = 0; if (c.driver !== 'garda') { c.driver = 'garda'; R.fit(c); } } }
  const patrolAI = (c, dt) => { if (c.law && c.law.mode === 'stop' && S1) return stopAI(c, dt); return R.trafficDrive(c, dt); };

  // who's got a sight of him: nobody sees through a gable wall
  function clear(ax, ay, bx, by) { const n = Math.ceil(Math.hypot(bx - ax, by - ay) / 48); for (let k = 1; k < n; k++) if (inBuilding(lerp(ax, bx, k / n), lerp(ay, by, k / n), -4)) return false; return true; }
  function underTree(h) { for (const q of E.treesBy(h.x, h.y)) if (Math.abs(q.x - h.x) < 60 && Math.abs(q.y - h.y) < 60 && Math.hypot(q.x - h.x, q.y - h.y) < q.r + 8) return true; return false; }
  function sees(o, h, range) { const d = dist(o, h); return d < range && (d < 70 || clear(o.x, o.y, h.x, h.y)); }

  // to his door side: a, b along and across the car
  const beside = (c, a, b) => { const s = Math.sin(c.angle), k = Math.cos(c.angle); return { x: c.x + k * a - s * b, y: c.y + s * a + k * b }; };
  function getOut(c, n, mode = 'chase') {
    const u = c.law, K = KIND[u.kind]; let any = false;
    for (let k = 0; k < Math.min(n, K.crew); k++) {
      const o = free(K.unit); if (!o) break; const q = beside(c, k > 1 ? -c.len / 2 - 14 : 6, k > 1 ? 0 : (k ? -1 : 1) * (c.wid / 2 + 12)); any = true;
      Object.assign(o, { gone: false, state: 'walk', z: 0, x: q.x, y: q.y, wait: 1, mode, car: c, from: c, face: c.angle + (k ? -1 : 1) * Math.PI / 2, cd: 0.7, puffed: 0, ran: 0, stuckT: 0, sideT: 0, hits: 0, flee: 0, say: null, up: 0, side: k, backT: 0, gun: u.kind !== 'car', maxHp: K.unit === 'asu' ? 140 : K.unit === 'army' ? 110 : undefined, hp: undefined, pose: undefined, item: undefined }); u.out.push(o);
      if (R.step) R.step(o, 0, 0, 7); if (!k) clip(o, K.unit ? SAY[K.unit] : mode === 'stop' ? SAY.word : SAY.stop);
    }
    if (any) { c.copOn = false; c.ai = null; c.driver = 'nobody'; R.fit(c); door(c); } return any;
  }
  const door = c => { sfx('bump', { x: c.x, y: c.y, g: 0.35, rate: 1.4 }); R.craft?.opens?.(c); };
  function getIn(o) {
    const c = o.car, u = c.law; u.out = u.out.filter(q => q !== o); home(o); door(c); if (u.out.length) return;
    if (u.mode === 'block' && L.stars) return; if (L.stars) after(c); else patrolling(c, u.kind === 'car' && fleet().filter(q => q.law.mode === 'patrol').length < 2 ? 'patrol' : 'leave'); if (c.driver !== 'garda') { c.driver = 'garda'; R.fit(c); }
  }
  function home(o) { const c = o.car; if (c && c.law) c.law.out = c.law.out.filter(q => q !== o); o.car = null; o.mode = null; o.pose = o.item = undefined; o.face = undefined; R.sendHome(o); }
  const off = o => { const c = o.car; if (c && c.law && !c.dead && !c.scrapped && c !== R.car) getIn(o); else home(o); };   // (nobody's looking: he made it back, so his car isn't left sitting there with nobody in it)

  // ---------------------------------------------------------------- driving after him
  // follow the road to a point
  function toward(c, dt, x, y, v, h) {
    c.pathT = (c.pathT || 0) - dt; if (c.pathT <= 0 || !c.way || c.way.length < 2) { c.pathT = 1.3 + Math.random() * 0.5; const a = graph.nearest(c.x, c.y), b = graph.nearest(x, y), p = graph.path(a, b); c.way = p.length > 1 ? p : [a, ND[a].to[0]]; }
    const f = R.follow(c, false); v *= 1 - 0.6 * Math.min(1, f.bend * 1.15); c.left = f.left; if (f.left < 120) v = Math.min(v, 90);
    const [gap, what] = R.ahead(c, 60 + c.speed * 0.35); if (what && what !== h && !what.garda) v = Math.min(v, Math.max(60, gap * 2.4)); c.dodge = lerp(c.dodge || 0, what && what !== h ? 50 : 0, Math.min(1, dt * 3)); return [f.steer, v];
  }
  function unstick(c, dt, steer, v, time = 1.3) { if (Math.abs(c.speed) < 14 && v > 60) { c.stuck = (c.stuck || 0) + dt; if (c.stuck > time) { c.stuck = 0; c.back = 0.9; c.backS = -Math.sign(steer || 1); } } else c.stuck = 0; }
  function somewhere(r) { const q = L.seenAt || R.here(); let b = -1; for (let k = 0; k < 8; k++) { const a = Math.random() * TAU, d = r * Math.sqrt(Math.random()), i = graph.nearest(q.x + Math.cos(a) * d, q.y + Math.sin(a) * d); if (i >= 0 && Math.hypot(ND[i].x - q.x, ND[i].y - q.y) < r * 1.2) { b = i; break; } } return b < 0 ? { x: q.x, y: q.y } : { x: ND[b].x, y: ND[b].y }; }
  const hunting = () => L.stars > 0 && L.unseen > (contact ? 1.4 : 7), searchR = () => clamp(330 + (L.unseen - 1.4) * 60, 330, 1300);
  const ROLE = [[-8, 0], [130, -30], [70, 40], [-30, -40], [150, 30]];   // where each of them wants to be round his car: up his back, across his nose, alongside
  function steer(c, dt) {
    const u = c.law ||= { kind: 'car', mode: 'chase', role: 0, out: [], ramT: 3, t: 0 }, h = R.here(), hu = R.human(), n = L.stars, d = dist(c, h), hv = spd(hu); u.t += dt; c.siren = !(hunting() && L.unseen > 5);
    if (c.back > 0) { c.back -= dt; return { up: false, down: true, steer: c.backS || 0, hand: false, boost: false }; }
    if (R.down || u.far > 5) return stopIn(c);
    const look = 110 + Math.max(0, c.speed) * 0.35; if (inRiver(c.x + Math.cos(c.angle) * look, c.y + Math.sin(c.angle) * look, 0)) { if (Math.abs(c.speed) < 30) { c.back = 0.9; c.backS = u.role % 2 ? 1 : -1; } return stopIn(c); }   // (not in after him, thanks)
    let st, v;
    if (hunting()) {   // last known place first, then all over
      if (!u.spot || c.left < 150 && dist(c, u.spot) < 260 || (u.spotT -= dt) < 0) { u.spot = L.unseen < 5 && u.role < 2 ? { x: L.seenAt.x, y: L.seenAt.y } : somewhere(searchR()); u.spotT = 12; c.pathT = 0; }
      [st, v] = toward(c, dt, u.spot.x, u.spot.y, 330, null); unstick(c, dt, st, v); return go2(c, st, v, 40);
    }
    u.spot = null; const reach = u.kind === 'lorry' ? 300 : 330;
    if (d < reach && !R.inside && clearT(c, u, h, dt)) {
      if (!R.car) { const w = Math.atan2(h.y + (h.vy || 0) * 0.3 - c.y, h.x + (h.vx || 0) * 0.3 - c.x), df = wrapA(w - c.angle); st = clamp(df * 2.4, -1, 1); v = d < (u.kind === 'lorry' ? 270 : 165) ? 0 : 200; if (Math.abs(df) > 1.1) v = Math.min(v, 130); return go2(c, st, v, 10); }
      const k = clamp(d / 500, 0, 0.5); let tx = h.x + (h.vx || 0) * k, ty = h.y + (h.vy || 0) * k, top = TOP[n] + (u.kind === 'van' ? -15 : u.kind === 'lorry' ? -90 : 0);
      if (hv < 40 && d < 170) v = 0;   // he's stopped, and so are they
      else if (n < 2) { v = Math.min(top, Math.max(0, hv + (d - 125) * 0.9)); if (hv < 40) v = Math.min(v, 150); }   // one star: up behind him with the lights on, and no more than that
      else {
        const ram = u.ramT < 0.9, q = ROLE[u.role % ROLE.length], s = ram ? 0 : clamp(hv / 320, 0.15, 1), ca = Math.cos(hu.angle), sa = Math.sin(hu.angle); if ((u.ramT -= dt) < 0) u.ramT = rand(6, 10) - n * 0.9;
        tx += (ca * q[0] - sa * q[1]) * s; ty += (sa * q[0] + ca * q[1]) * s; v = Math.min(top + (ram ? 45 : 0), hv + (ram ? 35 + n * 14 : 55) + d * 0.28); v = Math.max(v, 150);
        if (n < 4) { u.keen = (u.keen ?? rand(8, 14)) - dt; if (u.keen < 0) { v = Math.min(v, hv * 0.72); if (u.keen < -4) u.keen = rand(9, 15); } }   // (nobody keeps their foot down for ever: that's when to lose them)
      }
      const df = wrapA(Math.atan2(ty - c.y, tx - c.x) - c.angle); st = clamp(df * 2.4, -1, 1); if (Math.abs(df) > 1.1) v = Math.min(v, 130); unstick(c, dt, st, v); return go2(c, st, v, 10);
    }
    const q = L.seenAt || h; [st, v] = toward(c, dt, q.x, q.y, TOP[n] + (u.kind === 'lorry' ? -90 : 0), hu); if (R.inside && d < 260) v = 0; unstick(c, dt, st, v); return go2(c, st, v, 40);
  }
  const go2 = (c, steer, v, slack) => ({ up: c.speed < v, down: c.speed > v + slack, steer, hand: false, boost: false });
  // (looked at now and then, not every step: is there a house between them?)
  function clearT(c, u, h, dt) { u.losT = (u.losT || 0) - dt; if (u.losT <= 0) { u.losT = 0.4; u.los = dist(c, h) < 90 || clear(c.x, c.y, h.x, h.y); } return u.los; }

  // ---------------------------------------------------------------- after him: who's sent, and when
  function pursue(dt) {
    const h = R.here(), hu = R.human(), n = L.stars, hunt = hunting(), all = fleet(); chaseT += dt; topStars = Math.max(topStars, n);
    let k = 0; for (const c of all) if (c.law.mode === 'chase') c.law.role = k++;
    // patrol cars nearby drop what they're at
    for (const c of all) if ((c.law.mode === 'patrol' || c.law.mode === 'leave') && k < Math.min(WANT[n], few() ? 3 : 9) && dist(c, h) < 1700 && !hunt) { after(c); c.law.role = k++; }
    L.copT -= dt;
    if (L.copT <= 0 && (!hunt || n > 2 && L.unseen < 14)) {
      const has = q => all.some(c => c.law.kind === q), want = n >= 5 && !has('lorry') ? 'lorry' : n >= 4 && !has('van') ? 'van' : all.filter(c => c.law.mode === 'chase' && c.law.kind === 'car').length < Math.min(WANT[n], few() ? 2 : 9) && all.length < 8 ? 'car' : null; L.copT = GAP[n];
      if (want) { const i = R.offstage(900, n > 2 ? 1900 : 2200, 90); if (i >= 0) { const c = muster(want, i); if (c && want !== 'car' && (tipT <= 0)) R.HUD.note(want === 'van' ? 'ARMED SUPPORT\'S ON THE ROAD' : 'THE ARMY RESERVE\'S BROUGHT THE SLURRY', '#ffb0a0'); } }
    }
    const stopped = R.onFoot() ? !R.inside : spd(hu) < 42; slow = stopped ? slow + dt : 0;
    for (const c of all) {
      const u = c.law, d = dist(c, h); if (u.mode !== 'chase') continue;
      if (!R.onFoot() || R.inside || hunt || !c.copOn || u.out.length || d < 270 || d > 1100 || d < (u.best ?? 1e9) - 20) { u.best = d; u.far = 0; } else u.far = (u.far || 0) + dt;   // (up a lane or out in a field, and that's as near as the road goes: they get out and walk)
      if (d > (n > 2 ? 2700 : 3300) && !hunt && !u.out.length && hid(c)) { const i = R.offstage(1100, 2100, 50); if (i >= 0) { R.putOnRoad(c, i); c.pathT = 0; } }   // (too far off to matter: they turn up somewhere nearer)
      if (!u.out.length && c.copOn && Math.abs(c.speed) < 45 && !hunt && !R.down && (R.onFoot() && !R.inside ? d < (u.kind === 'lorry' ? 330 : 270) || u.far > 5 && d < 1100 : R.car && slow > 0.7 && d < 190)) getOut(c, n < 2 ? 1 : 9);
      if (u.kind === 'lorry') slurry(c, u, d, dt);
    }
    roadblocks(dt);
  }

  // ---------------------------------------------------------------- the ones on foot
  function walkTo(o, x, y, v, dt) {
    const dx = x - o.x, dy = y - o.y, d = Math.hypot(dx, dy) || 1, s = Math.min(d, v * dt), x0 = o.x, y0 = o.y; if (o.sideT > 0) o.sideT -= dt; const a = Math.atan2(dy, dx) + (o.sideT > 0 ? o.sideA : 0);
    R.step(o, Math.cos(a) * s, Math.sin(a) * s, 7); if (inRiver(o.x, o.y, 4)) { o.x = x0; o.y = y0; } o.wait = 0; o.face = a; o.pose = o.item = undefined;
    if (Math.hypot(o.x - x0, o.y - y0) < s * 0.4) { o.stuckT = (o.stuckT || 0) + dt; if (o.stuckT > 0.3) { o.stuckT = 0; o.sideT = rand(0.7, 1.3); o.sideA = (o.sideA > 0 ? -1 : 1) * rand(1.1, 1.8); } } else o.stuckT = 0; return d;
  }
  const stand = (o, q) => { o.wait = 1; if (q) o.face = Math.atan2(q.y - o.y, q.x - o.x); };
  // to the nearest door (and if he can't find the way, he manages it while nobody's looking)
  function toCar(o, dt, v) { const c = o.car, own = (o.x - c.x) * -Math.sin(c.angle) + (o.y - c.y) * Math.cos(c.angle) > 0 ? 1 : -1, q = beside(c, o.side > 1 ? -c.len / 2 - 14 : 6, o.side > 1 ? 0 : own * (c.wid / 2 + 12)); o.backT = (o.backT || 0) + dt; if (o.backT > 14 && !R.seenByCam(o.x, o.y)) { getIn(o); return true; } const d = walkTo(o, q.x, q.y, v, dt); if (d < 13 || d < 26 && dist(o, c) < c.wid / 2 + 24) { getIn(o); return true; } return false; }
  let arrest = false, batT = 0, close = 0;   // (batT: they take their turns with the batons. close: how many are on top of him)
  function guard(o, dt) {
    if (o.gone || o.busy) return; if (o.swing > 0) o.swing -= dt; if (o.cd > 0) o.cd -= dt; if (o.state !== 'walk' || o.angry > 0) { o.pose = undefined; return; }
    const h = R.here(), hu = R.human(), n = L.stars, d = dist(o, h), hv = spd(hu); if (o.car && (o.car.dead || o.car.scrapped || o.car === R.car || !o.car.law)) o.car = null;
    if (R.down) { stand(o, d < 700 ? h : null); if (!o.say && d < 200 && Math.random() < dt * 0.3) clip(o, ['Ye\'re nicked, Dezzie.', 'Mind his hip, lads.', 'In ye get. There\'s tea.']); return; }
    if (d > 2300 && !R.seenByCam(o.x, o.y)) { off(o); return; }
    if (o.mode === 'beat') return beat(o, h, d, dt); if (o.mode === 'nab') return nab(o, dt); if (o.mode === 'stop') return booking(o, dt); if (o.mode === 'block') return manning(o, h, d, dt); if (o.mode === 'talk') return talking(o, h, d, dt);
    if (!n || o.mode === 'back') {   // home we go
      if (n && o.mode === 'back' && R.onFoot() && !R.inside && d < 420 && !hunting()) { o.mode = 'chase'; return; }
      if (o.car && dist(o.car, o) < 1100) toCar(o, dt, n ? 124 : 60); else if (d > 700 && !R.seenByCam(o.x, o.y)) off(o); else if (!n && !o.unit) { o.mode = 'beat'; o.way = null; } else { const q = o.off ||= somewhere(600); if (walkTo(o, q.x, q.y, 60, dt) < 30) o.off = null; } return;
    }
    // chasing
    const eager = hunting(); if (eager) {
      if (o.car && (L.unseen > 7 || R.car && L.unseen > 2.5)) { o.mode = 'back'; return; }
      if (!o.off || o.offT < t) { o.off = L.unseen < 3 ? { x: L.seenAt.x + rand(-40, 40), y: L.seenAt.y + rand(-40, 40) } : spread(o); o.offT = t + rand(4, 8); if (Math.random() < 0.5) clip(o, SAY.look); }
      if (dist(o, o.off) < 16) stand(o, { x: o.x + Math.cos(t * 1.3 + (o.side || 0) * 2), y: o.y + Math.sin(t * 1.3 + (o.side || 0) * 2) }); else walkTo(o, o.off.x, o.off.y, 72, dt); return;
    }
    o.off = null; if (R.car && (hv > 130 || d > 300) && o.car) { o.mode = 'back'; return; } if (R.car && !o.car && hv > 130 && d > 700 && !R.seenByCam(o.x, o.y)) { home(o); return; }
    if (R.inside) { if (walkTo(o, h.x + (o.side || 0) * 22 - 14, h.y + 16, 100, dt) < 24) stand(o, h); return; }
    if (n < 2 && !warned && !warn && d < 95) { warn = { t: 11, o, ran: 0 }; o.mode = 'talk'; o.say = { text: pick(SAY.word), t: 3 }; return; }
    const cold = R.gore && n > 3; if (o.gun && d > (cold ? 34 : 80) && d < 420 && gunning(o, h, d, dt)) return; if (cold && o.gun && d > 34 && d < 150 && o.restT > 0 && clear(o.x, o.y, h.x, h.y)) { stand(o, h); return; }   // (a man with a real one stays back and uses it)
    if (R.gore && n === 4 && !R.car && d > 55 && d < 230 && close > 1 && clear(o.x, o.y, h.x, h.y)) { stand(o, h); return; }   // (two at a time: the rest hold the ring, and at five they all come)
    // on he comes, till he's out of puff
    const near = R.car ? 46 : 20; if (d > near) {
      if (o.puffed > 0) { o.puffed -= dt; walkTo(o, h.x, h.y, 46, dt); } else { o.ran = (o.ran || 0) + dt; walkTo(o, h.x + (o.side ? 12 : 0), h.y, d > 120 || hv > 70 ? RUN[n] + (o.unit ? 3 : 0) : 100, dt); if (o.ran > (n > 3 ? 20 : 12)) { o.ran = 0; o.puffed = n > 3 ? 2.2 : 4; clip(o, SAY.puffed); } }
    } else { stand(o, h); if (hv < 60) arrest = true; }
    if (R.onFoot() && d < 27 && n > 1 && o.cd <= 0 && batT < t && R.me.state === 'walk' && (hv > 60 || R.me.swing > 0 || Math.random() < 0.3)) { o.cd = rand(1.1, 1.7) * (cold ? 1.8 : 1); batT = t + (n > 4 ? 0.7 : 1.15); o.swing = 0.34; o.hand = 1; o.face = Math.atan2(h.y - o.y, h.x - o.x); if (Math.random() < 0.4) clip(o, SAY.baton, 1.4); sfx('thud', { x: o.x, y: o.y, g: 0.6, rate: 1.3 }); R.hurtPlayer(n > 4 ? 11 : 5, { by: o, kind: 'baton', a: o.face }); puff(h.x, h.y, 3, '#fff6a0', 80, 3, 0.4, 0, 'star', 24); }
  }
  const spread = o => { const a = Math.random() * TAU, r = Math.min(520, searchR() * 0.6) * Math.sqrt(Math.random()); return { x: L.seenAt.x + Math.cos(a) * r, y: L.seenAt.y + Math.sin(a) * r }; };
  // stop, take aim, a couple of spuds, and on again
  function gunning(o, h, d, dt) {
    if (!(o.aimT > 0)) { if (o.restT > 0) { o.restT -= dt; return false; } if (!clear(o.x, o.y, h.x, h.y)) { o.restT = 0.8; return false; } if (R.gore && L.stars === 4) { let k = 0; for (const q of R.officers) if (q.aimT > 0 && !q.gone && q.state === 'walk') k++; if (k > 1) { o.restT = 0.7; return false; } } o.aimT = 2.3; o.cd = Math.max(o.cd || 0, 0.8); }
    o.aimT -= dt; if (o.aimT <= 0) o.restT = L.stars > 4 ? 1 : 1.7; stand(o, h); o.pose = 'aim'; o.item = R.gore && L.stars > 3 ? o.unit ? 'carbine' : 'pistol' : KIT.spudId() || undefined;
    if (o.cd <= 0) { o.cd = rand(0.8, 1.3); shoot(o, h, d); } return true;
  }
  function shoot(o, h, d) {   // not much of a shot, any of them: worse the faster he's going
    const v = 520, k = d / v * 0.6, a = Math.atan2(h.y + (R.human().vy || 0) * k - o.y, h.x + (R.human().vx || 0) * k - o.x) + rand(-1, 1) * (0.05 + spd(R.human()) * 0.0002); o.face = a; if (R.gore?.armed(o, a, d)) return;
    KIT.shoot(o, a, d);
  }

  // ---------------------------------------------------------------- one star: a word in his ear
  function talking(o, h, d, dt) {
    if (!warn || warn.o !== o) { o.mode = 'chase'; return; } if (d > 40) walkTo(o, h.x, h.y, R.car ? 80 : 66, dt); else stand(o, h);
  }
  function theWord(dt) {
    const W = warn; if (!W) return; const o = W.o, h = R.here(), hv = spd(R.human()), d = dist(o, h); W.t -= dt;
    if (L.stars > 1 || o.gone || o.state !== 'walk' || R.down) { warn = null; warned = L.stars > 0; return; }
    if (R.car ? hv > 150 && d > 130 : hv > 90) W.ran += dt; if (W.ran > 0.7) { warn = null; warned = true; o.mode = 'chase'; o.say = { text: pick(SAY.ran), t: 2 }; sfx('horn_polo', { x: o.x, y: o.y, g: 0.3 }); return; }
    if (d > 165) { warn = null; o.say = { text: 'Aye, keep walkin\', Dezzie.', t: 3 }; R.clearHeat('LET OFF WITH A WARNING'); return; }
    if (W.t < 5 && !W.told) { W.told = true; o.say = { text: `Twenty euro, or away with ye. I'm countin'.`, t: 3 }; }
    if (W.t <= 0) { warn = null; warned = true; o.mode = 'chase'; o.say = { text: 'Right. Hands out, Dezzie.', t: 2 }; }
  }
  function use() {
    if (!warn || R.down || dist(warn.o, R.here()) > 130) return false; const o = warn.o, poor = R.save.money < FINE; warn = null;
    if (poor) o.say = { text: pick(SAY.broke), t: 3 }; else { R.earn(-FINE); o.say = { text: pick(SAY.paid), t: 3 }; } R.clearHeat(poor ? 'LET OFF. HE FELT SORRY FOR YE' : 'FINE PAID. NO MORE ABOUT IT'); return true;
  }

  // ---------------------------------------------------------------- the road closed ahead of him
  function roadblocks(dt) {
    for (const b of [...blocks]) tendBlock(b, dt); const n = L.stars, c = R.car; if (n < 3 || hunting()) return; blockT -= dt; if (blockT > 0 || !c || spd(c) < 170 || blocks.length >= (n > 4 && !few() ? 2 : 1) || c.alt > 20 || c.boat) return; blockT = 1.5;
    const all = fleet(); if (all.length > 7) return; const i = roadAhead(c, rand(1500, 2000)); if (i < 0) return; setBlock(i[0], i[1]); blockT = [0, 0, 0, 26, 19, 13][n];
  }
  // along the road he's on, the way he's going: [node, which way the road goes there]
  function roadAhead(c, far) {
    let i = graph.nearest(c.x, c.y), a = Math.atan2(c.vy, c.vx), go = 0; const been = new Set([i]);
    for (let g = 0; g < 90; g++) { const n = ND[i]; let b = -1, bd = 1.5; for (const j of n.to) { if (been.has(j)) continue; const q = Math.abs(wrapA(Math.atan2(ND[j].y - n.y, ND[j].x - n.x) - a)); if (q < bd) { bd = q; b = j; } } if (b < 0) return -1;
      const m = ND[b]; a = Math.atan2(m.y - n.y, m.x - n.x); go += Math.hypot(m.x - n.x, m.y - n.y); been.add(b); i = b; if (go > far + 900) return -1;
      if (go > far && m.to.length === 2 && m.code < 4 && Math.hypot(m.x - c.x, m.y - c.y) > 1000 && !inBuilding(m.x, m.y, 60) && !inRiver(m.x, m.y, 70) && !G.cars.some(q => Math.hypot(q.x - m.x, q.y - m.y) < 150)) return [b, a]; } return -1;
  }
  function setBlock(i, a) {
    const n = ND[i], ca = Math.cos(a), sa = Math.sin(a), hw = Math.min(n.hw, 74), way = Math.random() < 0.5 ? 1 : -1, at = (f, s) => ({ x: n.x + ca * f - sa * s, y: n.y + sa * f + ca * s }), b = { x: n.x, y: n.y, a, t: 0, cars: [], men: [], near: 1e9, way };
    const two = hw > 34; for (const s of two ? [-1, 1] : [0]) { const c = muster('car', i, 'block'), q = at(s * 16, s * (hw * 0.52)); if (!c) continue; Object.assign(c, { x: q.x, y: q.y, angle: a + Math.PI / 2 + s * 0.28 + (s > 0 ? Math.PI : 0), driver: 'nobody', copOn: false, keep: true, lit: true, siren: false, vx: 0, vy: 0, speed: 0 }); R.locate(c, true); R.fit(c); b.cars.push(c); }
    b.cars.forEach((c, k) => { for (let j = 0; j < (two ? 1 : 2); j++) { const o = free(''); if (!o) return; const q = at(58 + j * 8, (two ? (k ? 1 : -1) : j ? 1 : -1) * hw * 0.42); Object.assign(o, { gone: false, state: 'walk', z: 0, x: q.x, y: q.y, wait: 1, mode: 'block', car: c, from: c, side: k, backT: 0, post: q, gun: true, hose: k + j === 0, face: a + Math.PI, cd: 1, hits: 0, say: null, up: 0, puffed: 0, ran: 0, aimT: 0, restT: 0 }); c.law.out.push(o); b.men.push(o); } });
    KIT.lay(b, at, hw); blocks.push(b); return b;
  }
  function manning(o, h, d, dt) {   // behind their own cars, with what they were given
    if (!L.stars) { o.mode = 'back'; return; } if (o.post && dist(o, o.post) > 12) { walkTo(o, o.post.x, o.post.y, 90, dt); return; }
    stand(o, d < 1200 ? h : null); o.pose = d < 700 ? 'aim' : undefined; if (d < 600) clip(o, SAY.block, 1.5 + (o.said ? 1e9 : 0)); if (o.hose) { o.item = undefined; if (d < 260) KIT.hose(o, h, dt); return; }
    o.item = R.gore && L.stars > 3 ? o.unit ? 'carbine' : 'pistol' : KIT.spudId() || undefined; if (d < 460 && o.cd <= 0) { o.cd = rand(0.7, 1.1); shoot(o, h, d); }
  }
  function tendBlock(b, dt) {
    const h = R.here(), d = dist(b, h); b.t += dt; b.near = Math.min(b.near, d); const past = b.near < 420 && d > 620, stale = b.t > 30 && d > 700 || b.t > 75 || d > 3400; if (!past && !stale && L.stars) return;
    blocks.splice(blocks.indexOf(b), 1); b.done = true; b.fade = 25; KIT.lift(b);
    for (const c of b.cars) if (c.dead) c.keep = false; else if (c.law && c !== R.car) { c.keep = false; c.law.mode = 'chase'; if (d > 900 && hid(c)) { for (const o of [...c.law.out]) home(o); if (stale || fleet().length > 5) R.scrap(c); else after(c); } else if (!c.law.out.length) after(c); }
    for (const o of b.men) if (!o.gone && o.mode === 'block') { o.mode = R.onFoot() && d < 500 ? 'chase' : 'back'; o.hose = false; o.gun = false; }
  }

  // ---------------------------------------------------------------- the slurry cannon on the lorry: it swings round after him, a bit behind
  function slurry(c, u, d, dt) {
    const h = R.here(); if (d > 470 || R.inside || R.down || hunting() || u.dry > 0) { u.dry = Math.max(0, (u.dry || 0) - dt); u.aim = null; return; } u.aim ||= { x: c.x + Math.cos(c.angle) * 200, y: c.y + Math.sin(c.angle) * 200, t: 0 };
    const k = Math.min(1, dt * 1.9); u.aim.x += (h.x - u.aim.x) * k; u.aim.y += (h.y - u.aim.y) * k; u.aim.t += dt; if (u.aim.t > 6) { u.dry = 2.6; u.aim = null; return; }
    if (u.aim.t > 0.5) KIT.spray(c, u.aim, h, dt);
  }

  // ---------------------------------------------------------------- nobody after him: about their business
  function peace(dt) {
    const h = R.here(), all = fleet(), out = R.inside; lit = all.some(c => c.lit); for (const b of [...blocks]) tendBlock(b, dt);
    for (const c of all) { if (c.law.mode === 'leave' && (dist(c, h) > 1500 && hid(c) || dist(c, h) > 3000)) { for (const o of [...c.law.out]) home(o); R.scrap(c); } else if (c.law.mode === 'patrol' && dist(c, h) > 3300 && !c.law.out.length) { const i = R.offstage(1500, 2800); if (i >= 0) R.putOnRoad(c, i); } }
    beatT -= dt; if (beatT <= 0) { beatT = 3; if (all.filter(c => c.law.mode === 'patrol').length < (few() ? 1 : 2)) { const i = R.offstage(1200, 2800); if (i >= 0) { const c = muster('car', i, 'patrol'); if (c) patrolling(c); } }
      if (!out && !R.officers.some(o => o.mode === 'beat')) walkABeat(h); }
    // a patrol car takes a run into the back of, and a boy racer of 84
    const c = R.car; if (bumpT > 0) bumpT -= dt; if (clockT > 0) clockT -= dt; if (c && !R.down && !R.story.immune) for (const o of all) { const d = dist(o, c); if (d > 320) continue;
      if (d < o.r + c.r + 7 && bumpT <= 0 && Math.hypot(c.vx - o.vx, c.vy - o.vy) > 90) { bumpT = 6; L.crime(1.05, 'Ye drove into the GUARDS'); break; }
      if (clockT <= 0 && !R.story.job && spd(c) > 640 && !o.law.out.length && clear(o.x, o.y, c.x, c.y)) { clockT = 150; R.HUD.note(`Clocked at ${Math.round(spd(c) * R.KMH)} in a 50`, '#8fb8ff'); L.crime(1.05); break; } }
    speeders(dt, all, h);
  }
  function walkABeat(h) {   // a pair on the pavement in whichever village he's near
    let best = -1; for (let k = 0; k < 60; k++) { const i = graph.any(), n = ND[i]; if (n.loop < 0 || T[n.loop].vil < 0) continue; const d = Math.hypot(n.x - h.x, n.y - h.y); if (d < 420 || d > 1800 || R.seenByCam(n.x, n.y) && d < 1400) continue; best = i; break; } if (best < 0) return;
    const s = Math.random() < 0.5 ? 1 : -1; for (let k = 0; k < 2; k++) { const o = free(''); if (!o) return; const j = ND[best].to[0], q = pave(best, j, s, k * 16); Object.assign(o, { gone: false, state: 'walk', z: 0, x: q.x, y: q.y, wait: 0, mode: 'beat', car: null, side: k, way: [best, j], kerb: s, say: null, hits: 0, up: 0, gun: false, hose: false, puffed: 0, hp: undefined }); }
  }
  const pave = (i, j, s, extra = 0) => { const a = ND[i], b = ND[j], an = Math.atan2(b.y - a.y, b.x - a.x), w = b.hw + 15 + extra; return { x: b.x - Math.sin(an) * w * s, y: b.y + Math.cos(an) * w * s }; };
  function beat(o, h, d, dt) {
    if (L.stars && !R.inside && d < 900 && !hunting()) { o.mode = 'chase'; if (sees(o, h, 600)) L.unseen = 0; return; } if (d > 2000 && !R.seenByCam(o.x, o.y)) { off(o); return; }
    if (d < 85 && R.onFoot() && !R.inside) { stand(o, h); if (helloT <= 0) { helloT = 14; o.say = { text: pick(R.combat?.current && R.combat.current() !== 'fists' ? SAY.armed : SAY.hello), t: 2.6 }; } return; }
    if (!o.way) { const i = graph.nearest(o.x, o.y); o.way = [i, ND[i].to[0]]; o.kerb ||= 1; o.side ||= 0; } const q = pave(o.way[0], o.way[1], o.kerb, o.side * 16); o.beatT = (o.beatT || 0) + dt;
    if (walkTo(o, q.x, q.y, 40, dt) < 20 || o.beatT > 7) { o.beatT = 0; const j = graph.onward(o.way[0], o.way[1]), n = ND[j]; o.way = n.loop >= 0 && T[n.loop].vil < 0 ? [o.way[1], o.way[0]] : [o.way[1], j]; }   // (to the last house, and back)
  }
  // somebody else's trouble: a speeder pulled over. S1 = { cop, car, t, phase }
  function speeders(dt, all, h) {
    if (S1) {
      const { cop, car } = S1; S1.t += dt; if (cop.dead || cop.scrapped || !cop.law || cop.law.mode !== 'stop' || car.dead || car.scrapped || car === R.car || cop === R.car || S1.t > 75 || dist(cop, h) > 3000) { endStop(); return; }
      if (S1.phase === 0 && (S1.t > 5 && dist(cop, car) < 260 || S1.t > 13)) S1.phase = 1; else if (S1.phase === 1 && Math.abs(car.speed) < 8 && dist(cop, car) < 150 && Math.abs(cop.speed) < 8) { S1.phase = 2; S1.lines = pick(SAY.speed); getOut(cop, 1, 'stop'); if (!cop.law.out.length) endStop(); } return;
    }
    speedT -= dt; if (speedT > 0) return; speedT = 5; const cop = all.find(c => c.law.mode === 'patrol' && !c.law.out.length && dist(c, h) < 1900 && Math.abs(c.speed) > 30); if (!cop) return;
    const w = cop.way; for (let k = 0; k < 6; k++) w.push(graph.onward(w[w.length - 2], w[w.length - 1])); const at = ND[w[6]], nx = ND[w[7]]; if (R.seenByCam(at.x, at.y) && dist(at, h) < 1500 || G.cars.some(c => dist(c, at) < 110)) return;
    const car = G.cars.find(c => c.ai === R.trafficDrive && !c.garda && !c.story && c.type !== 'tractor' && hid(c) && dist(c, h) > 1000); if (!car) return; R.putOnRoad(car, w[6]);   // (one that nobody's looking at is put on the road in front of it)
    { const a = Math.atan2(nx.y - at.y, nx.x - at.x), l = R.laneOf(at.hw); car.x = at.x + Math.sin(a) * l; car.y = at.y - Math.cos(a) * l; car.angle = a; car.way = w.slice(6); car.speed = 200; car.vx = Math.cos(a) * 200; car.vy = Math.sin(a) * 200; R.locate(car, true); }
    S1 = { cop, car, t: 0, phase: 0, v0: car.v0 }; car.ai = pulled; cop.law.mode = 'stop'; cop.lit = true; speedT = rand(50, 100);
  }
  const pulled = (c, dt) => { if (!S1 || S1.car !== c) { c.ai = R.trafficDrive; return R.trafficDrive(c, dt); } if (!S1.phase) { c.v0 = 390; return R.trafficDrive(c, dt); } const f = R.follow(c, true); c.dodge = lerp(c.dodge || 0, -17, Math.min(1, dt)); const v = Math.abs(c.speed) > 170 ? 120 : S1.side > 2.2 ? 0 : 70; S1.side = (S1.side || 0) + (Math.abs(c.speed) < 170 ? dt : 0); return go2(c, f.steer, v, 4); };
  function stopAI(c, dt) { const q = S1.car, d = dist(c, q); if (c.back > 0) { c.back -= dt; return { up: false, down: true, steer: 0, hand: false, boost: false }; } if (S1.phase > 1) return stopIn(c); const [st, v] = toward(c, dt, q.x, q.y, 470, q), w = d < 380 ? Math.max(0, spd(q) + (d - 108) * 0.8) : 470; c.dodge = lerp(c.dodge || 0, d < 300 ? -15 : 0, dt); unstick(c, dt, st, Math.min(v, w), 2.5); return go2(c, st, d < 380 ? Math.min(470, w) : v, 6); }
  function booking(o, dt) {
    if (L.stars) { o.mode = 'chase'; endStop(); return; } if (!S1 || S1.phase < 2) { o.mode = 'back'; return; } const q = beside(S1.car, 4, S1.car.wid / 2 + 13); if (S1.phase === 2) { if (walkTo(o, q.x, q.y, 52, dt) < 12) { S1.phase = 3; S1.t = 40; o.say = { text: S1.lines[0], t: 3 }; } return; }
    stand(o, S1.car); if (S1.t > 43 && !S1.said) { S1.said = true; R.addText(S1.car.x, S1.car.y - 10, S1.lines[1], '#ffe9a0', 20, 3); } if (S1.t > 47) { o.say = { text: 'Eighty euro. Safe home.', t: 2.5 }; o.mode = 'back'; endStop(); }
  }
  function endStop() { if (!S1) return; const { cop, car, v0 } = S1; S1 = null; if (car.ai === pulled) { car.ai = R.trafficDrive; car.dodge = 0; car.v0 = v0; } if (cop.law && cop.law.mode === 'stop') { cop.lit = false; for (const o of cop.law.out) if (o.mode === 'stop') o.mode = 'back'; if (!cop.law.out.length && !L.stars) patrolling(cop); else if (L.stars) after(cop); else cop.law.mode = 'patrol'; } }
  // somebody else fighting: whoever's nearest runs over and puts a stop to it
  function trouble(x, y, who) {
    if (L.stars || R.down || R.officers.some(q => !q.gone && q.mode === 'nab')) return; const at = { x, y }; let o = null, bd = 950; for (const q of R.officers) if (!q.gone && q.mode === 'beat' && q.state === 'walk' && dist(q, at) < bd) { bd = dist(q, at); o = q; }
    if (!o) { const c = fleet().filter(c => c.law.mode === 'patrol' && !c.law.out.length && dist(c, at) < 420)[0]; if (c && getOut(c, 1, 'nab')) o = c.law.out[0]; } if (!o) return;
    o.mode = 'nab'; o.at = at; o.perp = who; o.nabT = 18; o.say = { text: SAY.nab[0], t: 2 };
  }
  function nab(o, dt) {
    if (L.stars) { o.mode = 'chase'; return; } o.nabT -= dt; const w = o.perp, over = () => { o.perp = null; o.mode = o.car ? 'back' : 'beat'; o.way = null; };
    if (o.nabT <= 0 || w && w.gone || !w && !o.at) { over(); return; } if (o.nabbed > 0) { o.nabbed -= dt; stand(o, w || o.at); if (o.nabbed <= 0) over(); return; }
    if (!w) { let b = null, bd = 130; for (const p of G.peds) if (!p.me && !p.gone && p.kind !== 'garda' && (p.swing > 0 || p.gang || p.angry > 0) && dist(p, o.at) < bd) { bd = dist(p, o.at); b = p; } if (b) o.perp = b; }
    const q = o.perp || o.at; if (walkTo(o, q.x, q.y, 118, dt) > 24) return; o.nabbed = 2.6; o.say = { text: SAY.nab[o.perp ? 2 : 1], t: 2.4 }; o.swing = 0.34; sfx('thud', { x: o.x, y: o.y, g: 0.5 });
    if (o.perp) { R.hurtPed(o.perp, 200, { by: o, kind: 'baton', a: o.face, v: 60 }); R.emit('nabbed', o.perp, o); } else R.scare(o.at, 200);
  }

  // ---------------------------------------------------------------- the helicopter
  function helicopter(dt) {
    const h = R.here(), n = L.stars, hunt = hunting(); if (heliT > 0) heliT -= dt;
    if (H.state === 'off') { if (n >= 4 && heliT <= 0 && !R.down) { const a = Math.random() * TAU; H.launch(h.x + Math.cos(a) * 2600, h.y + Math.sin(a) * 2600); if (!H.told) R.HUD.note(pick(SAY.heli), '#cfe6ff'); H.told = true; } return; }
    if (H.state === 'on' && n < 4) H.state = 'away'; else if (H.state === 'away' && n >= 4) H.state = 'on'; H.coverT = (H.coverT || 0) - dt; if (H.coverT <= 0) { H.coverT = 0.3; H.cover = !!R.inside || !R.car && underTree(h); } const cover = H.cover;   // (under a tree is as good as under a roof)
    H.fly(dt, hunt ? L.seenAt : h, hunt, cover, h, searchR()); if (H.state === 'on' && Math.random() < dt / 16) R.HUD.note(pick(SAY.heli), '#cfe6ff');
  }
  function downed() { heliT = 55; R.HUD.card('CHOPPER DOWN!', 'The crew\'s grand. The insurance isn\'t', '#ffb04a', 3); if (L.stars) L.crime(1.5, 'THAT HELICOPTER WAS ON LOAN'); }

  // ---------------------------------------------------------------- can any of them see him? and if not, for how long
  const plate = c => c ? c.type + (c.paint || '') + (c.look || '') : null;
  function watch(dt) {
    if (!L.stars) return; const h = R.here(), hunt = hunting(); sightT -= dt;
    if (sightT <= 0) {
      sightT = 0.22; seen = false; const foxed = !!R.moves?.fooled, ear = hunt && R.onFoot() && !foxed ? 30 + 170 * (R.moves?.loud || 0) : 0;   // (in the uniform he's one of their own till they're up close; and they'll hear him if he comes runnin' past)
      swapped = !!(hunt && R.car && known && known !== plate(R.car) && L.stars < 5);
      const f = (hunt ? 0.72 : 1) * (R.moves?.crouched ? 0.55 : 1) * (1 - 0.28 * (R.clock.dark || 0)) * (swapped ? 0.35 : 1) * (foxed ? 0.22 : 1); let hidden = !!R.inside; if (!hidden && R.moves?.crouched && R.onFoot() && underTree(h)) hidden = 'bush';
      if (hidden !== true) { const q = hidden ? 0.15 : f; for (const c of G.cars) if (c.law && c.copOn && !c.dead && sees(c, h, 700 * q)) { seen = true; break; } if (!seen) for (const o of R.officers) if (!o.gone && o.state === 'walk' && (sees(o, h, (o.mode === 'block' ? 700 : 480) * q) || dist(o, h) < ear)) { seen = true; break; } if (!seen && !hidden && !foxed && H.state === 'on' && H.sees(h)) seen = true; }
      if (!seen && R.first('sees')) seen = true;
    }
    if (seen) { contact = true; if (L.unseen > 4) R.HUD.note(swapped ? 'They\'ve copped the new car' : 'THEY\'VE SEEN YE', '#ff9a8a'); L.unseen = 0; lastSeen.x = h.x; lastSeen.y = h.y; L.seenAt = lastSeen; known = plate(R.car); }
    else { L.unseen += dt * (swapped ? 2 : contact ? 1 : L.stars < 3 ? 0.4 : 0.28);   // (nobody's got there yet: it takes longer to blow over)
      if (swapped && !warned2) { warned2 = true; R.HUD.note('That\'s not the car they\'re lookin\' for...', '#9fe8a0'); } if (L.unseen > 10 + L.stars * 5) { save.slipped++; const m = Math.floor(chaseT / 60), s = String(Math.floor(chaseT % 60)).padStart(2, '0'); if (topStars > 2 && chaseT > save.best) { save.best = Math.round(chaseT); R.HUD.note(`${m}:${s} on the run. That's a record`, '#ffd400'); } R.keep(); R.clearHeat('YE LOST THEM'); } }
  }
  let warned2 = false;

  // ---------------------------------------------------------------- the lot, once a step
  function think(dt) {
    t += dt; if (tipT > 0) tipT -= dt; if (helloT > 0) helloT -= dt; if (!L.stars) L.heat = Math.max(0, L.heat - dt * 0.03);   // (people forget)
    if (L.stars && !R.down) pursue(dt); else if (!R.down) peace(dt);
    arrest = false; close = 0; for (const o of R.officers) if (!o.gone && o.state === 'walk' && o.mode === 'chase' && dist(o, R.me) < 55) close++; for (const o of R.officers) guard(o, dt); theWord(dt); helicopter(dt); KIT.update(dt, t); trays(dt);
    // hands on him
    const c = R.car, on = c && L.stars && spd(c) < (L.stars < 4 ? 17 : 26) && !warn && (L.stars > 1 || warned); if (on && G.cars.some(q => q.law && q.law.mode === 'chase' && !q.dead && q !== c && dist(q, c) < 105)) arrest = true;
    if (!c && !R.inside && R.me.state !== 'walk' && L.stars > 1 && R.officers.some(o => !o.gone && o.state === 'walk' && dist(o, R.me) < 50)) arrest = true; if (warn || !L.stars) arrest = false;
    L.getting = arrest && !R.down ? L.getting + dt * (c && L.stars < 4 ? 0.75 : 1) : Math.max(0, L.getting - dt * 1.5); R.gettingMax = (c ? 2.8 : 1) * (R.gore && L.stars > 3 ? c ? 1.6 : 3.4 : 1); if (L.getting > R.gettingMax) {   // (with four up they're not so quick to lay hands on him)
       L.getting = 0; R.lifted(); return; }
    if (!R.down) watch(dt);
  }
  function standDown() {   // it's all off: back to the cars, a couple stay about, the rest go home
    let n = 0; warn = null; warned = warned2 = false; chaseT = topStars = 0; contact = false; known = null; endStop(); for (const b of [...blocks]) tendBlock(b, 0);
    for (const c of fleet()) { if (c.law.mode === 'patrol') { n++; continue; } patrolling(c, c.law.kind === 'car' && n++ < 2 ? 'patrol' : 'leave'); } for (const o of R.officers) if (!o.gone && o.mode !== 'beat') { o.mode = o.car ? 'back' : o.unit ? 'back' : 'beat'; o.way = null; o.off = null; o.pose = undefined; }
  }
  R.on('stars', n => { if (!n) { standDown(); return; } if (n > 1) warned = true; if (n > topStars) { topStars = n; tipT = 5; R.HUD.note(SAY.radio[n], '#cfe6ff'); } if (n === 3) blockT = Math.min(blockT, 9); if (n > 1) L.copT = Math.min(L.copT, 0.6); });
  R.on('lifted', () => { R.combat?.strip?.(); warn = null; }); R.on('backUp', () => { for (const o of R.officers) off(o); });
  R.on('enterCar', (c, had) => { if (!c.law && !(c.garda && had)) return; const crew = c.law ? c.law.out : [], patrol = c.law && c.law.mode !== 'chase'; for (const o of crew) { o.car = null; if (!o.say) o.say = { text: pick(SAY.car), t: 2.5 }; } const was = c.law; c.law = null; c.lit = c.keep = false; if (S1 && S1.cop === c) endStop(); if (was && (crew.length || patrol)) L.crime(crew.length ? 3 : 2.8, 'Ye stole a GARDA CAR'); });
  R.on('brawl', (x, y) => trouble(x, y, null)); R.on('pedHurt', (p, n, o) => { const w = o && o.by; if (w && w.kind && w.state && !w.me && w.kind !== 'garda' && p.kind !== 'garda' && w !== R.foot) trouble(p.x, p.y, w); });
  // a firework, or anything like one, let off at the helicopter: if it's pointed about right, it goes for the noise
  R.on('shot', (x, y, owner, id) => { if (!/fire|rocket|bang|roman/i.test(id || '') || owner && owner !== R.me && owner !== R.foot && owner !== R.car && owner !== 'dezzie') return; if (H.state === 'on' && Math.hypot(H.x - x, H.y - y) < 1000 && Math.abs(wrapA(Math.atan2(H.y - y, H.x - x) - R.cam.yaw)) < 0.45) H.rocket(x, y); });
  H.onDown = downed;

  // ---------------------------------------------------------------- a tray of buns, left somewhere handy: a star off. (Every guard has his price)
  const TRAYS = []; for (const id of ['school', 'bingo', 'church', 'foyle', 'monreagh', 'south', 'west', 'hills', 'packie']) { const p = PLACES[id], q = p && R.kerb(p.x / S + 14, p.y / S + 10, 24); if (q) TRAYS.push({ x: q.x, y: q.y, wait: 0, id }); } KIT.trays(TRAYS);
  function trays(dt) {
    const h = R.human(); if (R.inside || R.down) return; for (const q of TRAYS) { if (q.wait > 0) { q.wait -= dt; continue; } if (Math.abs(q.x - h.x) > 60 || dist(q, h) > (R.car ? 42 : 24)) continue;
      if (!L.stars) { if (!(q.tip > t)) { q.tip = t + 20; R.HUD.note('A tray of buns. Handy for squarin\' a guard', '#ffd9a0'); } continue; }
      q.wait = 200; save.buns++; sfx('ok'); puff(q.x, q.y, 14, '#ffd9a0', 120, 5, 0.7, 200, 'star', 16); L.dropStar('BUNS FOR THE STATION! A STAR OFF'); R.keep(); }
  }
  function reset() { for (const o of R.officers || []) home(o); blocks.length = 0; warn = null; warned = warned2 = false; S1 = null; known = null; chaseT = topStars = heliT = 0; contact = false; beatT = 1; speedT = 20; blockT = 6; for (const q of TRAYS) q.wait = 0; KIT.reset(); }

  function marks() { const h = R.here(), out = []; for (const q of TRAYS) if (q.wait <= 0 && (L.stars || dist(q, h) < 900)) out.push({ x: q.x, y: q.y, col: '#ffb36b', label: 'B', name: L.stars ? 'BUNS: A STAR OFF' : 'A TRAY OF BUNS' }); return out; }
  const hint = () => warn && dist(warn.o, R.here()) < 130 ? R.save.money < FINE ? '{press}: show him yer empty pockets · or walk away quietly' : `{press}: pay the €${FINE} fine · or ${R.car ? 'drive off slowly' : 'walk away quietly'}` : null;
  function hud(x, W, HH, o) {
    if (H.state !== 'off' || hunting()) KIT.radar(x, W, HH, o, hunting() ? searchR() : 0, L.seenAt, fleet(), men()); KIT.mess(x, W, HH);
    if (L.stars === 1 && R.car && !warned && !warn && !R.down && fleet().some(c => c.copOn && dist(c, R.car) < 330) && spd(R.car) > 40) o.text(x, 'PULL OVER!', W / 2, HH * 0.6, Math.floor(t * 4) % 2 ? '#8fb8ff' : '#fff', o.F(o.small ? 20 : 28), 'center', 5);
  }
  return { UNITS, think, steer, reset, use, hint, marks, hud, draw: dt => KIT.draw(dt, t, L.stars, fleet, R.officers), cars: fleet, men, get lit() { return lit || blocks.length > 0 || !!S1; }, get heli() { return H; }, trouble, blocks, get warning() { return warn; }, setBlock, roadAhead, muster, TRAYS, get searching() { return hunting() ? { x: L.seenAt.x, y: L.seenAt.y, r: searchR() } : null; } };
}
