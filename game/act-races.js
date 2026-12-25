// Races round the side roads, checkpoints on foot, by quad, boat and air, and mad fits (a glowing flat cap: so many of something in so many seconds).
// Run by game/activities.js, which says what an act is.
export function makeRaces(A) {
  const { R, sv, dist, speed, take, put, free, say, win, lose, mat, mesh, sign, mms } = A, { E, G, S, ND, graph, PLACES: P, THREE, scene, groundH } = R, { clamp, rand, pick, sfx, wrapA } = E, id = c => c.veh?.id || c.type;

  // ---------------------------------------------------------------- gates over the road, and an arrow to the one after
  const gateG = new THREE.TorusGeometry(1, 0.055, 8, 36, Math.PI), hoopG = new THREE.TorusGeometry(1, 0.06, 8, 40), arrowG = new THREE.ConeGeometry(9, 24, 5).rotateZ(-Math.PI / 2), glow = (c, o = 0.85) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o });
  const checks = sign(256, 32, (x, w, h) => { for (let i = 0; i < 32; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#111' : '#fff'; x.fillRect(i * 8, j * 8, 8, 8); } }); checks.wrapS = THREE.RepeatWrapping;
  const gates = [glow('#ffd400'), glow('#ff9a2e', 0.4)].map(m => { const g = new THREE.Mesh(gateG, m); g.visible = false; g.renderOrder = 3; scene.add(g); return g; }), arrow = new THREE.Mesh(arrowG, glow('#ffffff', 0.95)), finishM = new THREE.MeshBasicMaterial({ map: checks }), yellow = gates[0].material; arrow.visible = false; scene.add(arrow);
  function showGates(a, b, hoop, last) {
    [a, b].forEach((q, i) => { const g = gates[i]; g.visible = !!q; if (!q) return; g.geometry = hoop ? hoopG : gateG; if (!i) g.material = last && !hoop ? finishM : yellow; const r = hoop ? q.r : q.r * 0.62; g.position.set(q.x, (q.h ?? groundH(q.x, q.y)) + (hoop ? 0 : 0), q.y); g.scale.set(r, hoop ? r : r * 0.72, r); g.rotation.y = Math.PI / 2 - q.a; });
    arrow.visible = !!(a && b); if (a && b) { const d = Math.atan2(b.y - a.y, b.x - a.x); arrow.position.set(a.x, (a.h ?? groundH(a.x, a.y)) + a.r * (hoop ? 1.2 : 0.55) + 4 * Math.sin(G.now * 0.006), a.y); arrow.rotation.y = -d; }
  }
  const noGates = () => { for (const g of gates) g.visible = false; arrow.visible = false; };

  // ---------------------------------------------------------------- the races
  const small = c => ['honda50'].includes(id(c)), trac = c => id(c) === 'tractor', wheels = c => !c.boat && !c.air && !trac(c), anyV = ['micra', 'polo', 'subaru'];
  // at: metres on the map, near where its flag stands. via: the places it goes by. v: how quick the others are
  const RACES = [
    { id: 'burnup', name: 'THE BACK ROAD BURN-UP', sub: 'Over the back road, down through the village and out the Lifford side', at: P.west, via: ['west', 'health', 'school', 'church', 'ciaran', 'south'], fee: 10, prize: 80, v: 440, field: [['micra', 'bridie', 'Bridie'], ['polo', 'local0', 'Mickey the Post'], ['subaru', 'ciaran', 'Young Ciarán']] },
    { id: 'village', name: 'TWICE ROUND THE VILLAGE', sub: 'Two laps of St Johnston. Mind the bollards', at: P.health, via: ['health', 'station', 'garage', 'church', 'health'], laps: 2, fee: 15, prize: 110, v: 450, field: [['polo', 'local1', 'The Sexton'], ['micra', 'nuala', 'Nuala'], ['corolla', 'ciaran', 'Young Ciarán']] },
    { id: 'chipper', name: 'CHIPPER TO THE BINGO', sub: 'The long road to Carrigans. Last one there calls the numbers', at: P.chipper, via: ['chipper', 'foyle', 'home', 'bingo'], fee: 40, prize: 300, v: 500, field: [['van', 'nuala', 'Nuala'], ['subaru', 'ciaran', 'Young Ciarán'], ['corolla', 'local0', 'Twin Cam Tam']] },
    { id: 'hills', name: 'THE HILL CLIMB', sub: 'From the Foyle shore to the top of the hill road, by Packie\'s', at: P.foyle, via: ['foyle', 'packie', 'hills'], fee: 25, prize: 180, v: 460, field: [['landy', 'packie', 'Big Packie'], ['micra', 'bridie', 'Bridie'], ['subaru', 'local1', 'The Curate']] },
    { id: 'derby', name: 'THE CARRIGANS DERBY', sub: 'Bingo hall to the upper school, by the front doors', at: P.bingo, via: ['bingo', 'chapel', 'home', 'monreagh'], fee: 30, prize: 220, v: 490, field: [['polo', 'nuala', 'Nuala'], ['corolla', 'ciaran', 'Young Ciarán'], ['micra', 'local0', 'Mickey the Post']] },
    { id: 'long', name: 'THE LONG WAY ROUND', sub: 'The whole parish in one go: Carrigans, Packie\'s, the Foyle shore and home', at: P.home, via: ['post', 'packie', 'foyle', 'home', 'post'], laps: 1, fee: 50, prize: 500, v: 505, field: [['subaru', 'ciaran', 'Young Ciarán'], ['corolla', 'local0', 'Twin Cam Tam'], ['landy', 'packie', 'Big Packie']] },
    { id: 'tractors', name: 'THE GRAND PRIX (TRACTORS)', sub: 'Tractors only. No loads, no trailers, no mercy', at: P.south, via: ['south', 'garage', 'school', 'health', 'west'], fee: 10, prize: 120, v: 325, need: trac, loan: 'tractor', loanName: 'a tractor', field: [['tractor', 'packie', 'Big Packie'], ['tractor', 'local0', 'The boy on the back road'], ['tractor', 'bridie', 'Bridie']] },
    { id: 'fifties', name: 'THE OUL\' FIFTY CUP', sub: 'Mopeds only. There\'s eggs in some of them', at: P.bridie, via: ['bridie', 'chipper', 'health', 'west'], fee: 10, prize: 110, v: 405, need: small, loan: 'honda50', loanName: 'a moped', field: [['honda50', 'nuala', 'Nuala'], ['honda50', 'nuala', 'Nuala\'s sister'], ['honda50', 'nuala', 'Nuala\'s other sister']] },
  ].filter(d => d.at && d.via.every(k => P[k]));
  // the road it takes: every point of it, with any wee there-and-back at a place off the road taken out
  function route(d) {
    if (d.way) return d.way; let w = []; for (let k = 1; k < d.via.length; k++) { const p = graph.path(A.near(P[d.via[k - 1]]), A.near(P[d.via[k]])); w = w.concat(k > 1 ? p.slice(1) : p); }
    for (let go = true; go;) { go = false; for (let i = 1; i + 1 < w.length; i++) if (w[i - 1] === w[i + 1] || w[i] === w[i + 1]) { w.splice(i, w[i] === w[i + 1] ? 1 : 2); go = true; i = Math.max(0, i - 2); } }
    if (d.laps && w[0] === w[w.length - 1]) { while (w.length > 6 && w[1] === w[w.length - 2]) w = w.slice(1, -1);   // (a lap joins up without turning round in the road)
      const lap = w.slice(1); for (let k = 1; k < d.laps; k++) w = w.concat(lap); }
    let l = 0; d.cum = w.map((n, i) => i ? l += dist(ND[n], ND[w[i - 1]]) : 0); d.len = l; return d.way = w;
  }
  const along = (d, s, lat = 0) => { const w = d.way; let i = 1; while (i < w.length - 1 && d.cum[i] < s) i++; const a = ND[w[i - 1]], b = ND[w[i]], f = clamp((s - d.cum[i - 1]) / Math.max(1, d.cum[i] - d.cum[i - 1]), 0, 1), h = Math.atan2(b.y - a.y, b.x - a.x), x = a.x + (b.x - a.x) * f, y = a.y + (b.y - a.y) * f; return { x: x - Math.sin(h) * lat, y: y + Math.cos(h) * lat, a: h, hw: Math.min(a.hw, b.hw), i }; };

  function offer(d) {
    route(d); const c = R.car, ok = c && !c.dead && (d.need ? d.need(c) : wheels(c)), rec = sv().races[d.id] || {}, close = () => {};
    R.menu.show({ title: d.name, sub: `${d.sub}\n${(d.len / S / 1000).toFixed(1)} km${d.laps > 1 ? `, ${d.laps} laps` : ''}  ·  first prize €${d.prize}${rec.t ? `\nYer best: ${mms(rec.t)}${rec.won ? `, won ${rec.won} time${rec.won > 1 ? 's' : ''}` : ''}` : ''}\nAgainst ${d.field.map(f => f[2]).join(', ')}`, leave: 'Not the day', close,
      items: [{ label: ok ? `Race in ${c.name}` : c ? 'Not in that thing' : 'Ye\'ve nothing to race in', price: d.fee, off: !ok, run: () => { go(d, c); return true; } }, { label: `Borrow ${d.loanName || 'a wee hatchback'} for it`, price: d.fee + 10, off: !!ok && !!d.need, run: () => { go(d, null); return true; } }] });
  }
  async function go(d, c) {   // (every sort of vehicle in it has to have its model before anybody can line up)
    const kinds = [...new Set([...d.field.map(f => f[0]), d.loan || 'micra'])]; R.HUD.note('Linin\' them up...', '#ffe9a0'); await Promise.all(kinds.map(k => R.SPEC[k] ? 1 : E.loadVeh(E.vehById(k).model))); await 0;
    const paid = c ? d.fee : d.fee + 10; if (G.state !== 'race' || !A.able() || (c && R.car !== c)) { R.earn(paid); return; }
    if (!c) { const q = along(d, 200, -20); c = R.spawn(d.loan || 'micra', q.x, q.y, q.a, { name: d.loanName || 'a wee hatchback', paint: d.loan ? undefined : '#c07a2a' }); if (!c) { R.earn(paid); return; } c.story = true; c.lent = true; if (R.car) R.leave(true); R.enter(c); }
    if (!A.begin(race(d, c))) R.earn(paid);
  }
  function race(d, c) {
    const w = route(d), cps = [], n = Math.max(2, Math.round((d.len - 230) / 760)), rivals = []; for (let k = 1; k <= n; k++) { const q = along(d, 230 + (d.len - 260) * k / n); cps.push({ ...q, r: q.hw + 58 }); }
    let at = 0, mine = 0, over = 0, lastN = 4;
    const place = () => 1 + rivals.filter(q => q.fin || q.idx2 > mine + 0.5).length, TH = ['', '1st', '2nd', '3rd', '4th'];
    const act = {
      id: 'race', name: d.name, sub: `${rivals.length || d.field.length} others. First home takes €${d.prize}`, car: c, leash: 12, freeze: true, timer: 0, col: '#ffd400',
      begin() {
        const grid = (o, k) => { const q = along(d, 225 - Math.floor(k / 2) * 88, k % 2 ? 20 : -20); Object.assign(o, { x: q.x, y: q.y, angle: q.a, speed: 0, vx: 0, vy: 0, pvx: 0, pvy: 0, steer: 0, sunk: 0 }); R.locate(o, true); };
        for (const o of [...G.cars]) if (o !== c && !o.story && !o.home && o.ai && dist(o, along(d, 180)) < 330) { const i = R.offstage(1400, 2900); if (i >= 0) R.putOnRoad(o, i); }   // (a bit of room at the line)
        d.field.forEach(([kind, driver, name], k) => { const o = R.spawn(kind, 0, 0, 0, { driver, name, maxSpeed: d.v + 170, turn: 2.8, paint: d.need ? ['#2f6f3a', '#1d5fa8', '#e07a1a'][k] : undefined }); if (!o) return; grid(o, k); o.way = [...w]; o.story = true; o.rv = d.v - 22 + k * 20; o.idx2 = 0; o.ai = drive; rivals.push(o); });
        grid(c, 3); c.fall = c.wob = 0; E.VIEWS[0].yaw = null; c.boost = Math.max(c.boost, 0.7); act.count = 3.6;
      },
      goal: () => act.freeze ? 'Get ready...' : at >= cps.length - 1 ? 'The finish! GO ON!' : null, lines: () => act.freeze ? null : [`${TH[place()] || ''} of ${rivals.length + 1}`, `Checkpoint ${at}/${cps.length}`, sv().races[d.id]?.t ? `Best ${mms(sv().races[d.id].t)}` : ''],
      marks() { const q = cps[at], L = q ? [{ x: q.x, y: q.y, main: true, col: '#ffd400', name: '' }] : []; for (const o of rivals) if (!o.fin && !o.dead) L.push({ x: o.x, y: o.y, col: '#ff7a5a', label: o.name[0], name: o.name.toUpperCase() }); return L; },
      update(dt) {
        if (act.freeze) { const n0 = Math.ceil(act.count); act.count -= dt; const n1 = Math.ceil(act.count); if (n1 !== n0 && n1 > 0 && n1 < 4) sfx('count'); if (act.count <= 0) { act.freeze = false; sfx('go'); R.HUD.card('AWAY YE GO!', '', '#8fe08a', 1.2); } return; }
        act.timer += dt; let bi = mine, bd = Infinity; for (let i = Math.max(0, mine - 4); i < Math.min(w.length, mine + 22); i++) { const q = ND[w[i]], e = Math.hypot(q.x - c.x, q.y - c.y); if (e < bd) { bd = e; bi = i; } } mine = bi;
        const p = place(); if (p !== lastN && act.timer > 3) { if (p < lastN) R.addText(c.x, c.y - 30, p === 1 ? 'IN FRONT!' : `${TH[p]}!`, '#a8f0a0', 30, 1.2); lastN = p; } else if (act.timer <= 3) lastN = p;
        const q = cps[at]; if (R.car === c && dist(q, c) < q.r) { at++; sfx('tick'); if (at === cps.length) { done(); return; } }
        else if (mine > q.i + 7 && !(act.miss > 0)) { act.miss = 6; R.HUD.note('Ye missed a gate! Back for it!', '#ff9a8a'); } if (act.miss > 0) act.miss -= dt;
        if (rivals.length && rivals.every(o => o.fin || o.dead)) { over += dt; if (over > 20) lose('They\'ve all gone home for their tea.', 'LAST BY A DAY'); }
      },
      draw() { showGates(cps[at], cps[at + 1], false, at === cps.length - 1); if (at === cps.length - 1) gates[0].material.map.offset.x = G.now * 0.0004; },
      hud(x, W, H, o) { if (act.freeze && act.count < 3) o.text(x, String(Math.ceil(act.count)), W / 2, H * 0.5, '#ffd400', o.F(o.small ? 70 : 120), 'center', 10); },
      tidy() { noGates(); for (const o of rivals) { o.story = false; if (!o.dead && !o.scrapped) { o.ai = R.trafficDrive; o.v0 = trac(o) ? 130 : 230; o.maxSpeed = Math.min(o.maxSpeed, 420); o.jam = o.seeT = 0; o.gap = Infinity; if (!o.way || o.way.length < 2) { const i = graph.nearest(o.x, o.y); o.way = [i, ND[i].to[0]]; } } } if (c.lent) c.story = false; },
    };
    function done() {
      const p = place(), t = act.timer, rec = sv().races[d.id] ||= {}, best = !rec.t || t < rec.t; if (best) rec.t = t; const bit = `${mms(t)}${best ? ', yer best yet' : ''}`;
      if (p === 1) { const first = !rec.won; rec.won = (rec.won || 0) + 1; const all = first && RACES.every(q => sv().races[q.id]?.won); win('FIRST! THE PENSIONER!', `${bit}  ·  €${d.prize}`, d.prize); if (all) { R.earn(1500); R.HUD.note('EVERY RACE IN THE PARISH WON! +€1500', '#ffd400'); } }
      else A.lose(`${bit}. ${p === 2 ? 'They gave ye yer entry back' : 'Nothing for ye'}`, `${TH[p] ? TH[p].toUpperCase() : 'LAST'}!`), p === 2 && R.earn(d.fee);
    }
    function drive(o, dt) {   // ahead by a lot they ease off, well behind they find something
      if (act.freeze) return { up: false, down: false, steer: 0, hand: true, boost: false }; const f = R.follow(o, false); o.idx2 = w.length - o.way.length;
      if (o.way.length <= 3 && f.left < 90) { if (!o.fin) { o.fin = act.timer; if (rivals.filter(q => q.fin).length === 1) R.HUD.note(`${o.name} has it won`, '#ff9a8a'); } return { up: false, down: o.speed > 10, steer: f.steer, hand: false, boost: false }; }
      const gap = (o.idx2 - mine) * 66; let v = clamp(o.rv - gap * 0.09, o.rv * 0.74, o.rv * 1.24) * (1 - 0.6 * Math.min(1, f.bend)); if (o.back > 0) { o.back -= dt; return { up: false, down: true, steer: -f.steer, hand: false, boost: false }; }
      const [g, what] = R.ahead(o, 60 + o.speed * 0.4), side = what && (what.x - o.x) * -Math.sin(o.angle) + (what.y - o.y) * Math.cos(o.angle) > 0 ? 1 : -1; o.dodge = E.lerp(o.dodge || 0, what ? 44 * (o.dodge ? Math.sign(o.dodge) : side) : 0, Math.min(1, dt * 3)); if (what && g < 40) v = Math.min(v, Math.max(150, speed(what) + 20));
      if (Math.abs(o.speed) < 12) { o.stuck = (o.stuck || 0) + dt; if (o.stuck > 1.3) { o.stuck = 0; o.back = 0.9; o.jams = (o.jams || 0) + 1; if ((o.jams > 2 || f.off > 200) && !R.seenByCam(o.x, o.y)) { const q = ND[o.way[0]], m = ND[o.way[1]]; o.jams = 0; o.x = q.x; o.y = q.y; o.angle = Math.atan2(m.y - q.y, m.x - q.x); o.speed = o.vx = o.vy = 0; o.back = 0; } } } else o.stuck = 0;
      return { up: o.speed < v, down: o.speed > v + 40, steer: f.steer, hand: false, boost: false };
    }
    act.rivals = rivals; act.cps = cps; return act;
  }
  // a flag by the road at every start
  const flagTex = sign(128, 80, (x, w, h) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 5; j++) { x.fillStyle = (i + j) % 2 ? '#151515' : '#f4f4f0'; x.fillRect(i * 16, j * 16, 16, 16); } x.fillStyle = '#c8102e'; x.fillRect(0, 26, w, 28); x.fillStyle = '#fff'; x.font = 'bold 25px Impact, Arial'; x.textAlign = 'center'; x.fillText('RACE', w / 2, 49); });
  const flagM = new THREE.MeshStandardMaterial({ map: flagTex, side: THREE.DoubleSide, roughness: 0.8 }), flagG = new THREE.PlaneGeometry(34, 21, 8, 1), poleG = new THREE.CylinderGeometry(0.8, 0.8, 58, 6), flags = [];
  for (const d of RACES) {
    const q = d.pos = R.kerb(d.at.x / S + 14, d.at.y / S + 14, 24); if (!q) continue; const g = new THREE.Group(); mesh(poleG, '#e8e4da', 0, 29, 0, g); mesh(poleG, '#e8e4da', 0, 1, 0, g).scale.set(4, 0.05, 4); const f = mesh(flagG, flagM, 17.5, 46, 0, g); f.castShadow = false; flags.push(f); A.prop(g, q.x, q.y, q.a + 0.5, 1700);
    A.starters.push({ x: q.x, y: q.y, r: 46, hint: () => `{press}: ${d.name.toLowerCase().replace(/^./, c => c.toUpperCase())}`, run: () => offer(d) });
  }

  // ---------------------------------------------------------------- checkpoints against the clock
  // o: { id, name, sub, pts [{ x, y, a, r, h? }], clock, car, per (seconds more at each), pay, hoop }
  function course(o) {
    let at = 0; const c = o.car, n = o.pts.length, act = {
      id: o.id, name: o.name, sub: o.sub, car: c, clock: o.clock, col: '#8fe0ff', goal: () => at === n - 1 ? 'Last one!' : o.goal || 'Through the gates!', lines: () => [`${at}/${n}`, sv().best[o.id] ? `Best ${mms(sv().best[o.id])}` : ''], timer: 0,
      marks: () => o.pts.slice(at, at + 3).map((q, i) => ({ x: q.x, y: q.y, main: !i, r: q.r, col: i ? '#ff9a2e' : '#ffd400', name: '' })),
      update(dt) { act.timer += dt; const h = c || R.human(), q = o.pts[at]; if (c ? R.car !== c : R.car) { if (!c) lose('On foot, it said.', 'CHEATIN\'!'); return; } if (Math.hypot(q.x - h.x, q.y - h.y) < q.r && (q.h === undefined || Math.abs(groundH(h.x, h.y) + (h.alt || 0) - q.h) < q.r * 1.1)) { at++; sfx('tick'); R.puff(q.x, q.y, 10, '#ffd400', 120, 4, 0.5, 0, 'star', 30); act.clock += o.per || 0; if (at === n) { const t = act.timer, rec = A.best(o.id, t, true); win('MADE IT!', `${mms(t)}${rec ? ', yer best yet' : ''}`, o.pay + Math.round(act.clock)); } } },
      draw() { showGates(o.pts[at], o.pts[at + 1], !!o.hoop, at === n - 1); }, tidy: noGates,
    }; return act;
  }
  const RUNS = [
    { id: 'funrun', name: 'THE PARISH FUN RUN', sub: 'Round the village on yer own two feet', at: P.school, via: ['school', 'church', 'garage'], pay: 60 },
    { id: 'dash', name: 'THE PENSIONERS\' DASH', sub: 'Post office to the house. The kettle\'s on', at: P.chapel, via: ['chapel', 'post', 'home'], pay: 60 },
  ].filter(d => d.at && d.via.every(k => P[k]));
  const vestTex = sign(96, 96, (x, w, h) => { x.fillStyle = '#f4f4f0'; x.fillRect(0, 0, w, h); x.strokeStyle = '#1d5fa8'; x.lineWidth = 6; x.strokeRect(3, 3, w - 6, h - 6); x.fillStyle = '#1d5fa8'; x.font = 'bold 20px Arial'; x.textAlign = 'center'; x.fillText('FUN RUN', w / 2, 30); x.fillStyle = '#111'; x.font = 'bold 46px Impact, Arial'; x.fillText('84', w / 2, 80); }), vestM = new THREE.MeshStandardMaterial({ map: vestTex, side: THREE.DoubleSide, roughness: 0.8 }), vestG = new THREE.PlaneGeometry(20, 20);
  for (const d of RUNS) {
    const q = R.kerb(d.at.x / S - 13, d.at.y / S - 13, 24); if (!q) continue; const g = new THREE.Group(); mesh(poleG, '#8a6a44', -11, 14, 0, g).scale.y = 0.5; mesh(poleG, '#8a6a44', 11, 14, 0, g).scale.y = 0.5; mesh(vestG, vestM, 0, 18, 0, g); A.prop(g, q.x, q.y, q.a, 1300);
    A.starters.push({ x: q.x, y: q.y, r: 34, foot: true, hint: () => `{press}: ${d.name.toLowerCase()}`, run() { d.way ||= route(d); const pts = []; let len = d.len; if (len > 4200) len = 4200; for (let s = 260; s <= len; s += 240) { const p = along(d, s, 0); pts.push({ x: p.x, y: p.y, a: p.a, r: 52 }); } const st = pts[0]; A.begin(course({ id: d.id, name: d.name, sub: d.sub, pts, clock: (len + dist(st, R.foot)) / 82 + 8, pay: d.pay, goal: 'Run! Shift, and mind yer chest' })); } });
  }
  // off across the fields on the quad: the same gates every time from the same bit of country
  function scramble(c) {
    const X = Math.floor(c.x / 1400), Y = Math.floor(c.y / 1400), pts = []; let p = { x: c.x, y: c.y }; for (let k = 0; k < 900 && pts.length < 10; k++) { const a = E.hash(X * 31 + Y, k * 2) * 6.283, d = 330 + E.hash(X * 31 + Y, k * 2 + 1) * 320, x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d; if (!R.inB(x, y) || R.inBuilding(x, y, 70) || R.inRiver(x, y, 130) || pts.some(q => Math.hypot(q.x - x, q.y - y) < 280) || E.treesBy(x, y).some(t => Math.hypot(t.x - x, t.y - y) < 50)) continue; pts.push(p = { x, y, a, r: 74 }); }
    if (pts.length < 5) return null; let l = 0; pts.forEach((q, i) => l += dist(q, pts[i - 1] || c)); return course({ id: 'scramble', name: 'THE BACK FIELD GRAND PRIX', sub: `${pts.length} gates, no road`, pts, car: c, clock: l / 250 + 14, pay: 70, goal: 'Through the gates, never mind the hedges' });
  }
  function regatta(c) { const L = E.RIV_BANKS[0].map(p => { const r = E.riverNear(p.x, p.y); return { x: r.x, y: r.y }; }).filter(p => R.inB(p.x, p.y) && R.inRiver(p.x, p.y, -90)); if (L.length < 4) return null; let i = L.reduce((b, p, k) => dist(p, c) < dist(L[b], c) ? k : b, 0), s = i < L.length / 2 ? 1 : -1, last = c; const pts = []; for (let k = 0; k < 400 && pts.length < 12; k++) { i += s; if (!L[i]) { s = -s; i += s * 2; if (!L[i]) break; } if (dist(L[i], last) > 620) { pts.push(last = { ...L[i], a: Math.atan2(L[i].y - last.y, L[i].x - last.x), r: 120, h: 6 }); } } for (const p of pts) p.h = undefined; if (pts.length < 3) return null; let l = 0; pts.forEach((q, k) => l += dist(q, pts[k - 1] || c)); return course({ id: 'regatta', name: 'THE FOYLE REGATTA', sub: `${pts.length} gates. Mind the salmon`, pts, car: c, clock: l / Math.max(170, c.maxSpeed * 0.62) + 16, pay: 90, goal: 'Between the gates!' }); }
  function airshow(c) { const pts = [], n = 9; let a = c.angle, p = { x: c.x, y: c.y }; for (let k = 0; k < n; k++) { a += k ? rand(-0.7, 0.7) : 0; let x, y, g = 0; do { x = p.x + Math.cos(a) * 1050; y = p.y + Math.sin(a) * 1050; if (R.inB(x, y)) break; a += 0.6; } while (++g < 11); const h = groundH(x, y) + 170 + (k % 3) * 80 + k * 10; pts.push(p = { x, y, a, r: 95, h }); } return course({ id: 'airshow', name: 'THE CARRIGANS AIR SHOW', sub: 'Through the hoops. No loopin\' the loop', pts, car: c, clock: 40, per: 11, pay: 150, hoop: true, goal: 'Through the hoops!' }); }
  const tryJob = f => c => f(c) || { id: 'none', name: 'NOT HERE', begin() { A.off('No room for it here'); } };
  A.jobs.unshift({ fits: c => !!c.boat, hint: 'the regatta', btn: 'GATES', make: tryJob(regatta) }, { fits: c => !!c.air, hint: 'the air show', btn: 'HOOPS', make: tryJob(airshow) }, { fits: c => id(c) === 'quad', hint: 'race the back fields', btn: 'GATES', make: tryJob(scramble) });

  // ---------------------------------------------------------------- mad fits. What takes him, for how long, and with what
  const MAD = [
    { id: 'fists', name: 'HANDBAGS', sub: 'Flatten 8 people with yer bare hands', kind: 'people', n: 8, secs: 80, at: [-975, 700] },
    { id: 'hurl', name: 'A PUCK ABOUT', sub: 'Flatten 12 with the hurl', kind: 'people', n: 12, secs: 80, weapon: /hurl|hurley/i, at: [-1190, 790] },
    { id: 'spuds', name: 'THE SPUD FAMINE\'S OVER', sub: 'Flatten 12 with the spud gun', kind: 'people', n: 12, secs: 85, weapon: /spud|potato/i, ammo: 120, at: [1190, -1230] },
    { id: 'slurrygun', name: 'SPREADIN\' SEASON', sub: 'Clabber 14 with the slurry gun', kind: 'people', n: 14, secs: 85, weapon: /slurry/i, ammo: 480, at: [1010, -1160] },
    { id: 'muck', name: 'THE SILAGE RUN', sub: 'Skittle 14 with the tractor. They\'ll be grand', kind: 'people', n: 14, secs: 90, car: 'tractor', at: [-880, 520] },
    { id: 'mint', name: 'MINT SAUCE', sub: 'Launch 14 sheep with the quad', kind: 'sheep', n: 14, secs: 80, car: 'quad', at: [-210, -1470] },
    { id: 'dodgems', name: 'THE DODGEMS', sub: 'Dunt other people\'s cars 12 times with the van', kind: 'cars', n: 12, secs: 90, car: 'van', at: [-1290, 1100] },
    { id: 'trade', name: 'DRUMMIN\' UP TRADE', sub: 'Skittle 12 with the hearse. Business is slow', kind: 'people', n: 12, secs: 85, car: 'hearse', at: [1330, -1140] },
  ];
  const capM = new THREE.MeshStandardMaterial({ color: '#c79a4a', emissive: '#ff9a20', emissiveIntensity: 0.75, roughness: 0.8 }), capD = new THREE.MeshStandardMaterial({ color: '#7a6848', roughness: 0.9 }), domeG = new THREE.SphereGeometry(9, 16, 8, 0, 6.3, 0, 1.57).scale(1.1, 0.55, 1), brimG = new THREE.CylinderGeometry(7, 7, 1.2, 16, 1, false).scale(1, 1, 1.15), bobG = new THREE.SphereGeometry(1.4, 8, 6), haloG = new THREE.RingGeometry(10, 14, 28).rotateX(-Math.PI / 2), haloM = new THREE.MeshBasicMaterial({ color: '#ffb030', transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false }), caps = [];
  for (const m of MAD) {
    const q = R.kerb(m.at[0], m.at[1], 30); if (!q) continue; m.x = q.x; m.y = q.y; const g = new THREE.Group(), cap = m.cap = new THREE.Group(); mesh(domeG, capM, 0, 0, 0, cap); mesh(brimG, capM, 6.5, 0.4, 0, cap); mesh(bobG, capM, 0, 5.2, 0, cap); cap.position.y = 20; g.add(cap); const h = new THREE.Mesh(haloG, haloM); h.position.y = 1.5; g.add(h); A.prop(g, q.x, q.y, 0, 1300).show = () => A.cur?.id !== 'mad'; caps.push(cap);
    A.starters.push({ x: q.x, y: q.y, r: 30, hint: () => `{press}: a mad fit. ${m.sub}`, run: () => rage(m) });
  }
  async function rage(m) {
    if (m.car && !R.SPEC[m.car]) await E.loadVeh(E.vehById(m.car).model); if (!A.able()) return; let c = null;
    if (m.car) { const i = graph.nearest(m.x, m.y), n = ND[i], t = ND[n.to[0]]; if (R.car && id(R.car) === m.car) c = R.car; else { if (R.car) R.leave(true); c = R.spawn(m.car, n.x, n.y, Math.atan2(t.y - n.y, t.x - n.x), {}); if (!c) return; c.story = true; c.lent = true; R.enter(c); } }
    else if (R.car) R.leave(true);
    A.begin(mad(m, c));
  }
  function mad(m, c) {
    const s = { n: 0, crowd: [], seen: new Set(), hits: new Map() }, W = m.weapon && R.combat?.WEAPONS?.find(w => m.weapon.test(w.id) || m.weapon.test(w.name || '')), near = () => R.human();
    const drop = (o, first) => { const h = near(), v = Math.hypot(h.vx || 0, h.vy || 0) > 60 ? Math.atan2(h.vy, h.vx) : Math.random() * 6.3; for (let k = 0; k < 26; k++) { const a = c && !first ? v + rand(-0.9, 0.9) : Math.random() * 6.3, d = first ? rand(90, 380) : c ? rand(430, 850) : rand(210, 420), x = h.x + Math.cos(a) * d, y = h.y + Math.sin(a) * d; if (!R.inB(x, y) || R.inBuilding(x, y, 14) || R.inRiver(x, y, 20) || (!first && d < 300 && R.seenByCam(x, y) && k < 18)) continue; put(o.p, x, y, Math.random() * 6); o.t = 0; o.a = Math.random() * 6.3; o.brave = !c && Math.random() < 0.45; o.down = false; s.seen.delete(o.p); return; } free(o.p); o.p.used = true; o.t = 1; o.down = true; };
    const hit = q => { s.n++; R.addText(q.x, q.y - 30, String(m.n - s.n > 0 ? m.n - s.n : 'THAT\'S THE LOT!'), '#ffd400', 34, 1); };
    const act = {
      id: 'mad', name: m.name, sub: m.weapon && !W ? m.sub.replace(/ with the .*/, ', any way ye like') : m.sub, car: c, leash: 7, clock: m.secs, col: '#ff9a2e',
      begin() {
        if (W) { try { R.combat.give(W.id, m.ammo || 40); } catch (_) {} }
        if (m.kind === 'people') for (let k = 0; k < 10; k++) { const p = take(); if (!p) break; const o = { p }; s.crowd.push(o); drop(o, true); }
        if (m.kind === 'sheep') { const h = near(); G.sheep.filter(q => !q.herd).slice(0, 15).forEach((q, i) => sheepAt(q, h, i < 6 ? rand(130, 330) : rand(330, 700))); }
        for (const p of G.peds) if (p.state !== 'walk') s.seen.add(p);
      },
      goal: () => `${m.kind === 'cars' ? 'Dunts' : m.kind === 'sheep' ? 'Sheep' : 'People'} to go: ${Math.max(0, m.n - s.n)}`, lines: () => [m.sub], hint: () => null, marks: () => s.crowd.filter(o => !o.down && o.p.state === 'walk').map(o => ({ x: o.p.x, y: o.p.y, col: '#ff9a2e', name: '' })),
      update(dt) {
        const h = near(); if (R.stars > 1) R.clearHeat(); if (c) c.hp = Math.max(c.hp, 45); if (R.hp < 25) R.hp = 25;   // (one guard's all that's on. The rest are at their tea)
        if (m.kind === 'people') for (const p of G.peds) {
          if (p.me || p.gone) continue; if (p.state === 'walk') { s.seen.delete(p); continue; } if (s.seen.has(p)) continue; s.seen.add(p); if (p.state === 'fly' && (p.hitBy === R.foot || (R.car && p.hitBy === R.car) || (!p.hitBy && dist(p, h) < 260))) hit(p);
        }
        if (m.kind === 'sheep') for (const q of G.sheep) { if (q.state === 'walk') { if (s.seen.has(q)) { s.seen.delete(q); if (!q.herd) sheepAt(q, h, rand(420, 760)); } } else if (!s.seen.has(q)) { s.seen.add(q); if (dist(q, h) < 200) hit(q); } }
        if (m.kind === 'cars' && R.car) for (const o of G.cars) { if (o === R.car) continue; const L = s.hits.get(o) || 0; if (L < R.t && dist(o, R.car) < o.r + R.car.r + 6 && Math.hypot((o.pvx ?? o.vx) - R.car.vx, (o.pvy ?? o.vy) - R.car.vy) > 55) { s.hits.set(o, R.t + 1.3); hit(o); } }
        if (s.n >= m.n) { const first = !sv().caps.includes(m.id); if (first) sv().caps.push(m.id); const t = Math.round(act.clock), rec = A.best('mad-' + m.id, t), all = first && sv().caps.length === caps.length; R.clearHeat(); win('GOT THAT OUT OF YER SYSTEM', `${t}s to spare${rec && !first ? ', a record' : ''}  ·  fit ${sv().caps.length} of ${caps.length}`, (first ? 100 : 45) + t + (all ? 1200 : 0)); if (all) R.HUD.note('Every mad fit in the parish! +€1200', '#ffd400'); return; }
        for (const o of s.crowd) {
          const p = o.p; if (o.down) { o.t += dt; if (o.t > 2.4) drop(o); continue; } if (p.state !== 'walk') { o.down = true; o.t = 0; continue; } const d = dist(p, h) || 1; if (d > (c ? 1100 : 620)) { drop(o); continue; }
          let a = o.a, v = 46; if (o.brave && !R.car && d < 330) { a = Math.atan2(h.y - p.y, h.x - p.x); v = d > 20 ? 88 : 0; o.cd = (o.cd || 0) - dt; if (d < 26 && o.cd <= 0) { o.cd = 1.5; p.swing = 0.34; p.hand = -(p.hand || 1); if (R.me.state === 'walk') { R.hurtPlayer(4, { by: p, kind: 'fist' }); sfx('thud', { g: 0.5 }); } if (!p.say && Math.random() < 0.5) p.say = { text: pick(['COME ON THEN!', 'I\'ll box yer ears!', 'Ye oul\' goat!']), t: 1.4 }; } }
          else if (d < (c ? 260 : 150)) { a = Math.atan2(p.y - h.y, p.x - h.x) + (o.a % 1) - 0.5; v = c ? 95 : 84; if (!p.say && Math.random() < dt * 0.5) p.say = { text: pick(['He\'s lost it!', 'RUN!', 'Not me good coat!', 'Somebody ring his sister!']), t: 1.3 }; } else { o.turn = (o.turn || 0) - dt; if (o.turn <= 0) { o.turn = rand(1.5, 4); o.a += rand(-1.2, 1.2); } }
          if (p.swing > 0) p.swing -= dt; if (v) { const x = p.x, y = p.y; R.step(p, Math.cos(a) * v * dt, Math.sin(a) * v * dt, 7); if (R.inRiver(p.x, p.y, 8)) { p.x = x; p.y = y; o.a += 2; } p.wait = 0; p.face = a; if (Math.hypot(p.x - x, p.y - y) < v * dt * 0.3) o.a += 1.5; } else { p.wait = 1; p.face = a; }
        }
      },
      timeUp() { lose(`${s.n} of ${m.n}. Ye're not the man ye were`, 'THE FIT PASSED'); }, tidy() { for (const o of s.crowd) free(o.p); if (c && c.lent) c.story = false; },
    }; act.s = s; return act;
  }
  function sheepAt(q, h, d) { for (let k = 0; k < 20; k++) { const a = Math.random() * 6.3, x = h.x + Math.cos(a) * d, y = h.y + Math.sin(a) * d; if (R.inB(x, y) && !R.inBuilding(x, y, 30) && !R.inRiver(x, y, 40)) { Object.assign(q, { x, y, hx: x, hy: y, tx: x, ty: y, state: 'walk', z: 0, rot: 0, wait: rand(0, 2) }); return; } } }

  A.races = RACES; A.route = route; A.mad = MAD;
  return {
    reset: noGates,
    draw() { const t = G.now * 0.001; for (const c of caps) { c.rotation.y = t * 1.4; c.position.y = 20 + Math.sin(t * 2.2) * 2.5; } for (let i = 0; i < flags.length; i++) { flags[i].rotation.y = Math.sin(t * 2 + i) * 0.16; } for (const m of MAD) if (m.cap) { const done = sv().caps.includes(m.id); if (m.was !== done) { m.was = done; for (const o of m.cap.children) o.material = done ? capD : capM; } } },
    marks: () => [...RACES.filter(d => d.pos).map(d => ({ x: d.pos.x, y: d.pos.y, col: sv().races[d.id]?.won ? '#b8b8a8' : '#ffffff', label: 'R', name: d.name })), ...MAD.filter(m => m.x).map(m => ({ x: m.x, y: m.y, col: sv().caps.includes(m.id) ? '#8a7448' : '#ff9a2e', label: 'X', name: '' }))],
  };
}
