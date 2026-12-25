// The ambulance and the fire brigade, for game/world.js. Somebody's flattened: it comes by the road, two paramedics get out, and off they go to
// the health centre. Something's on fire: the engine comes and hoses it down.
export function makeAid(R, W, props) {
  const { E, G, ND, graph, PLACES: P, pick, rand, clamp, wrapA, sfx, dist, groundH } = R;
  const TALK = [['Can ye tell me what day it is?', 'It\'s bingo night!', 'He\'s grand. Load him up.'], ['Where does it hurt?', 'Me PRIDE.', 'There\'s no cream for that.'], ['How many fingers am I holdin\' up?', 'Is that a trick question?', 'Definitely concussed.'], ['Did ye see what hit ye?', 'It was that Dezzie Rodgers!', 'That\'s the ninth today.'], ['Any allergies?', 'Just Mondays.', 'Right. On ye get.'], ['Are ye comfortable?', 'I\'ve a wee bit put by.', 'He\'ll live.']];
  let medics = [], stretcher = null, J = null, F = null, queue = [], cd = 0, fires = [], noise = 0;
  const offs = d => { const h = R.here(); return R.offstage(d ? 700 : 900, d ? 1700 : 1900, 70); };
  // getting there in a hurry: the quickest road, round whatever's in the way; resolves to true when it's as near as it'll get
  function rush(c, to, near) {
    c.way = null; c.pathT = 0; c.there = false; c.wsiren = true; c.ai = (c, dt) => {
      const d = dist(c, to), stop = { up: false, down: c.speed > 14, steer: 0, hand: true, boost: false }; if (c.back > 0) { c.back -= dt; return { up: false, down: true, steer: -(c.st0 || 0), hand: false, boost: false }; }
      if (c.there) return stop; c.pathT -= dt; if (c.pathT <= 0 || !c.way || c.way.length < 2) { c.pathT = 2.2; const a = graph.nearest(c.x, c.y), p = graph.path(a, graph.nearest(to.x, to.y)); c.way = p.length > 1 ? p : [a, ND[a].to[0]]; c.last = p.length < 2; }
      const f = R.follow(c, false); let v = 440 * (1 - 0.62 * Math.min(1, f.bend * 1.2)); if (d < near || (c.last || f.left < 70) && d < near + 260) { c.there = true; return stop; } if (d < near + 260) v = Math.min(v, 70 + (d - near) * 1.1);
      c.seeT = (c.seeT || 0) - dt; if (c.seeT <= 0) { c.seeT = 0.1; [c.gap, c.what] = R.ahead(c, 70 + c.speed * 0.6); } const w = c.what; if (w) v = Math.min(v, w.kind || w === R.foot ? Math.max(0, (c.gap - 14) * 2) : Math.max(70, c.gap * 2.2)); c.dodge = R.lerp(c.dodge || 0, w ? 60 : 0, Math.min(1, dt * 2.6));
      if (Math.abs(c.speed) < 14 && v > 60) { c.stuck = (c.stuck || 0) + dt; if (c.stuck > 1.4) { c.stuck = 0; c.back = 0.9; } } else c.stuck = 0; c.st0 = f.steer; return { up: c.speed < v, down: c.speed > v + 25, steer: f.steer, hand: false, boost: false };
    };
  }
  const home = c => { c.wsiren = false; c.wjunk = true; c.keep = false; c.ai = R.trafficDrive; c.v0 = 230; c.maxSpeed = 440; c.jam = 0; c.crossT = 1e9; c.mood = 'meek'; const i = graph.nearest(c.x, c.y); c.way = [i, ND[i].to[0]]; c.done = true; };
  const rear = (c, back = 14, side = 0) => ({ x: c.x - Math.cos(c.angle) * (c.len / 2 + back) - Math.sin(c.angle) * side, y: c.y - Math.sin(c.angle) * (c.len / 2 + back) + Math.cos(c.angle) * side });

  // ---------------------------------------------------------------- the ambulance. True if it's coming (or already on its way to them)
  function ambulanceTo(p) {
    if (!p || p.gone || p.me || p.roam && p.gang === undefined && p.kind === 'medic') return false; if (J && J.p === p || queue.includes(p)) return true; if (queue.length > 2 || !medics.length) return false; queue.push(p); if (p.w) p.w.hurt = 60; else p.wHurt = 60; return true;
  }
  const lying = p => !p.gone && p.state === 'down';
  function ambulance(dt) {
    if (cd > 0) cd -= dt; for (const p of queue) keepDown(p, dt); for (let k = 0; k < queue.length; k++) if (queue[k].gone || queue[k].state === 'walk') queue.splice(k--, 1);
    if (!J) { if (!queue.length || cd > 0 || !lying(queue[0])) return; const i = offs(); if (i < 0) return; const p = queue.shift(), c = R.spawn('ambulance', 0, 0, 0, { len: 80, wid: 37, r: 24, mass: 2.2, maxSpeed: 560, accel: 260, turn: 2.8, name: 'the ambulance', driver: undefined }); if (!c) return; R.putOnRoad(c, i); c.keep = true; rush(c, p, 95); J = { c, p, st: 'go', t: 0 }; return; }
    const { c, p } = J; J.t += dt; const [a, b] = medics;
    if (c.dead || c === R.car || c.stolen) { if (c === R.car && !J.lost) { J.lost = true; if (!a.gone) a.say = { text: 'THE AMBULANCE! He\'s took the AMBULANCE!', t: 3 }; } J.t0 = (J.t0 || 0) + dt; release(p); if (J.t0 > 5) { for (const m of medics) W.free(m, true); stretcher.visible = false; c.keep = false; c.wsiren = false; c.stolen = true; J = null; cd = 20; } return; }
    if (J.st !== 'back') keepDown(p, dt);
    if (J.st === 'go') {
      if (p.gone || p.state === 'walk') { J.st = 'back'; J.t = 0; home(c); return; } if (dist(c, R.here()) > 3600 || J.t > 50) { release(p); R.scrap(c); J = null; cd = 5; return; }
      if (c.there && Math.abs(c.speed) < 12) { J.st = 'out'; J.t = 0; const q = rear(c, 10, -9), r = rear(c, 10, 9); W.place(a, q.x, q.y); W.place(b, r.x, r.y); sfx('bump', { x: c.x, y: c.y, g: 0.35, rate: 1.2 }); J.talk = R.gore?.talk(p) || pick(TALK); a.say = { text: pick(['Mind back there now!', 'Stand clear! ...Is that Dezzie?', 'Who done this? DEZZIE?']), t: 2.4 }; }
    } else if (J.st === 'out') {   // over to them, one either side
      let here = 0; const A = p.lie ?? 0; for (const [m, s] of [[a, 1], [b, -1]]) { if (m.gone || m.state !== 'walk' || m.fighting) { here++; continue; } const X = p.x + Math.cos(A + 1.57 * s) * 17, Y = p.y + Math.sin(A + 1.57 * s) * 17; if (Math.hypot(m.x - X, m.y - Y) < 5) { here++; m.wait = 1; m.face = Math.atan2(p.y - m.y, p.x - m.x); W.pose(m, 'cower'); } else W.go(m, X, Y, 92, dt); }
      if (here === 2 || J.t > 14) { J.st = 'mend'; J.t = 0; J.n = 0; }
    } else if (J.st === 'mend') {
      const n = Math.floor(J.t / 2.1); if (n >= J.n && J.n < 3) { const who = J.n === 1 ? null : J.n ? b : a; if (who) { if (!who.gone && who.state === 'walk') who.say = { text: J.talk[J.n], t: 2.2 }; } else R.addText(p.x, p.y, J.talk[1], '#fff8e0', 20, 2); J.n++; }
      if (J.t > 6.2) { R.gore?.mended(p); J.st = 'carry'; J.t = 0; J.k = 0; J.x = p.x; J.y = p.y; J.A = Math.atan2(rear(c).y - p.y, rear(c).x - p.x); W.pose(a, 'carry'); W.pose(b, 'carry'); }
    } else if (J.st === 'carry') {   // on the stretcher and into the back
      const q = rear(c, 4), D = Math.hypot(q.x - J.x, q.y - J.y), v = Math.min(D, 46 * dt); if (D > 1) { const g = Math.atan2(q.y - J.y, q.x - J.x); J.A += wrapA(g - J.A) * Math.min(1, dt * 4); J.x += Math.cos(g) * v; J.y += Math.sin(g) * v; }
      const ok = m => !m.gone && m.state === 'walk' && !m.fighting; for (const [m, s] of [[a, 1], [b, -1]]) if (ok(m)) { const X = J.x + Math.cos(J.A) * 23 * s, Y = J.y + Math.sin(J.A) * 23 * s; m.wait = Math.hypot(m.x - X, m.y - Y) > 0.4 ? 0 : 1; m.face = J.A; m.x += clamp(X - m.x, -110 * dt, 110 * dt); m.y += clamp(Y - m.y, -110 * dt, 110 * dt); }
      if (!ok(a) && !ok(b)) { stretcher.visible = false; p.z = 0; release(p); J.st = 'back'; J.t = 0; home(c); return; }
      p.x = J.x; p.y = J.y; p.z = 12; p.lie = p.face = J.A; stretcher.visible = true; stretcher.position.set(J.x, groundH(J.x, J.y) + 11.5, J.y); stretcher.rotation.y = -J.A;
      if (D < 3 || J.t > 20) { stretcher.visible = false; p.z = 0; if (!R.gore?.taken(p)) W.away(p); W.free(a, true); W.free(b, true); sfx('bump', { x: c.x, y: c.y, g: 0.35 }); J.st = 'back'; J.t = 0; home(c); c.wsiren = true; c.v0 = 300; }
    } else { if (J.t > 9) c.wsiren = false; for (const m of medics) if (!m.gone && J.t > 2) W.free(m, true); if (J.t > 12 || !G.cars.includes(c)) { J = null; cd = 8; } }
  }
  function keepDown(p, dt) { if (p.state === 'down') { p.lie ??= p.w ? p.w.yaw || 0 : 0; p.face = p.lie; const w = p.w || p; const k = p.w ? 'hurt' : 'wHurt'; w[k] = (w[k] || 0) - dt; if (w[k] > 0) p.downT = Math.max(p.downT, 0.9); } }
  function release(p) { if (p.w) p.w.hurt = 0; p.wHurt = 0; p.lie = p.face = undefined; if (p.state === 'down') { p.downT = Math.min(p.downT, 0.6); p.z = 0; } }

  // ---------------------------------------------------------------- the fire brigade
  R.on('bang', c => { if (fires.length < 2 && dist(c, R.here()) < 1900) fires.push({ c, t: 0 }); });
  function brigade(dt) {
    for (let k = 0; k < fires.length; k++) { const f = fires[k]; f.t += dt; if (f.c.scrapped || f.t > 75) fires.splice(k--, 1); else if (f.c.burn < 4) f.c.burn = 4; }   // (left burning till they've been)
    if (!F) { const f = fires[0]; if (!f || f.t < 3.5) return; const i = offs(1); if (i < 0) return; const c = R.spawn('fireengine', 0, 0, 0, { len: 108, wid: 39, r: 27, mass: 4, maxSpeed: 540, accel: 240, turn: 2.7, name: 'the fire engine', driver: undefined }); if (!c) return; R.putOnRoad(c, i); c.keep = true; rush(c, f.c, 150); F = { c, f, st: 'go', t: 0 }; return; }
    const { c, f } = F, b = f.c; F.t += dt; if (c.dead || c === R.car || c.stolen) { c.wsiren = false; c.keep = false; c.stolen = true; fires.length = 0; F = null; return; }
    if (F.st === 'go') { if (b.scrapped || F.t > 55) { home(c); F.st = 'back'; F.t = 0; } else if (c.there && Math.abs(c.speed) < 12) { F.st = 'hose'; F.t = 0; R.addText(c.x, c.y - 30, 'WATER ON!', '#bfe3ff', 26, 1.6); } }
    else if (F.st === 'hose') {
      const X = c.x + Math.cos(c.angle) * 22, Y = c.y + Math.sin(c.angle) * 22, d = Math.hypot(b.x - X, b.y - Y), parts = 5;   // a jet: every drop is thrown so that it lands on the fire
      if (d < 900 && G.P) for (let k = 0; k < parts; k++) { const T = 0.55 + d / 900, a = Math.atan2(b.y - Y, b.x - X) + rand(-0.045, 0.045), v = d / T * rand(0.94, 1.05), g = 300; G.P.push({ x: X, y: Y, z: 52, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: (g * T * T / 2 - 34) / T, life: T, max: T, size: rand(3, 5.5), col: Math.random() < 0.5 ? '#d8eefc' : '#a8d4f4', grav: g, type: 'drop', rot: 0 }); }
      else if (Math.random() < 0.5) R.puff(b.x, b.y, 3, '#cfe8fa', 90, 5, 0.6, 260, 'drop', 40);
      if (F.t > 1 && Math.random() < 0.4) R.puff(b.x, b.y, 1, 'rgba(230,230,235,.6)', 30, 16, 1.6, -60, 'puff', 22); if ((noise -= dt) <= 0) { noise = 0.35; R.synth({ noise: true, f0: 2600, f1: 1800, t: 0.5, g: 0.1, filter: 'bandpass' }, b.x, b.y); }
      if (F.t > 5) { b.burn = 0.2; fires = fires.filter(q => q !== f); R.addText(c.x, c.y - 30, pick(['That\'s her out. Kettle on.', 'Is that... was that a car?', 'Third one this week, lads.']), '#fff', 24, 2.4); home(c); F.st = 'back'; F.t = 0; }
    } else if (F.t > 6) F = null;
  }

  // the two-tones: short notes, only when one's near enough to hear
  let wT = 0, wk = 0;
  function wail(dt) { wT -= dt; if (wT > 0) return; wT = 0.42; wk ^= 1; for (const o of [J, F]) if (o && o.c.wsiren && !(o === J && J.st !== 'go' && J.st !== 'back')) { const f = o === F ? [520, 690] : [900, 1180]; R.synth({ type: 'triangle', f0: f[wk], f1: f[wk], t: 0.46, g: 0.13 }, o.c.x, o.c.y); } }
  const on = c => c && (c.wsiren || c.there && !c.done);
  return {
    ambulanceTo, update(dt) { ambulance(dt); brigade(dt); wail(dt); }, draw() { props.lights(on(J && J.c) || on(F && F.c), R.t); },
    people(make) { medics = [make('garda', false), make('garda', false)]; return medics; },   // (the high-visibility jacket: they stop being guards as soon as they're dressed)
    reset() { stretcher ||= props.make.stretcher(); stretcher.visible = false; J = F = null; queue = []; fires = []; cd = 0; for (const m of medics) { m.kind = 'medic'; m.w.medic = true; } },
    get medics() { return medics; }, get job() { return J; }, get fire() { return F; }, busyWith: p => J && J.p === p || queue.includes(p),
  };
}
