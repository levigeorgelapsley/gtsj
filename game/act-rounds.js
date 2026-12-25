// Work done from behind the wheel, started with T: taxi, ambulance, chips, papers and milk, ice cream, funerals, slurry, and a bit of unofficial policing
// in a borrowed Garda car. Run by game/activities.js, which says what an act is.
export function makeRounds(A) {
  const { R, sv, dist, speed, spot, road, take, put, free, walkTo, say, win, lose, mat, mesh, sign } = A, { E, G, S, PLACES: P, THREE, scene, groundH } = R, { clamp, rand, pick, sfx } = E;
  const id = c => c.veh?.id || c.type, KM = 0.19, shuffle = L => L.map(v => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(v => v[1]);
  const near = (c, q, r, v = 48) => dist(c, q) < r && speed(c) < v, pullUp = (c, q, r) => dist(c, q) < r + 45 && speed(c) >= 48 ? 'Pull up' : null;
  const bump = (a, c) => { const d = (a.hp ?? c.hp) - c.hp; a.hp = c.hp; return d > 1.2 ? d : 0; };   // (how hard he's just hit something)
  const beside = (c, k = 1, far = 14) => ({ x: c.x - Math.sin(c.angle) * k * (c.wid / 2 + far), y: c.y + Math.cos(c.angle) * k * (c.wid / 2 + far) });

  // ---- signs that go on the vehicle while it's working
  const taxiTex = sign(128, 48, (x, w, h) => { x.fillStyle = '#ffd400'; x.fillRect(0, 0, w, h); x.fillStyle = '#111'; x.font = 'bold 38px Impact, Arial'; x.textAlign = 'center'; x.fillText('TAXI', w / 2, 39); });
  const taxiSign = new THREE.Mesh(new THREE.BoxGeometry(5, 5, 14), (() => { const s = new THREE.MeshStandardMaterial({ map: taxiTex, emissiveMap: taxiTex, emissive: '#fff', emissiveIntensity: 0.55 }), p = mat('#ffd400'); return [s, s, p, p, p, p]; })());
  const box3 = new THREE.Box3(); let signOn = null;
  function wearSign(c) { const v = G.R.cars.get(c); if (!v || taxiSign.parent === v.L) return; if (signOn !== c) { box3.setFromObject(v.L); taxiSign.position.set(-3, Math.max(20, Math.min(44, box3.max.y - v.G.position.y)) + 2.2, 0); signOn = c; } v.L.add(taxiSign); }
  const signOff = () => { taxiSign.parent?.remove(taxiSign); signOn = null; };

  // ================================================================ taxi
  const FOLK = { granny: 'The granny', priest: 'The priest', farmer: 'The farmer', lad: 'The lad', woman: 'The woman', man: 'The man in the back' };
  const T = {
    hail: ['TAXI!', 'Hi! HI! Over here!', 'Are ye workin\'?', 'Stop, will ye!', 'Me feet are killin\' me!'],
    in: { granny: ['And no goin\' over thirty.', 'I\'ll sit in the front, son, I get sick in the back.'], priest: ['God bless ye. Ye\'ll need it.', 'Is that a dabber on the dashboard, Dezzie?'], farmer: ['Mind the seat, I\'ve been at the calvin\'.', 'I\'ve left the tractor in the pub.'], lad: ['Put the foot down, granda.', 'Have ye a charger?'], woman: ['I\'m late, I\'m late, GO!', 'Is this a real taxi?'], man: ['Were ye busy the night?', 'Ye see that weather? Shockin\'.'] },
    fast: ['HOLY MOTHER O\' GOD!', 'WHEEEE!', 'Is there a fire?!', 'I can see me house from here! There it goes!', 'Me teeth are in the back windee!'],
    skim: ['Ye could\'ve posted a letter through that gap!', 'I felt the breeze aff him!', 'DO THAT AGAIN!', 'That was me cousin!'],
    air: ['WE\'RE FLYIN\'! JOHN, WE\'RE FLYIN\'!', 'I left me stomach back there!', 'Are we allowed to do that?!'],
    crash: ['That\'s comin\' off the tip.', 'ME NECK!', 'Is this yer first day?', 'I\'ve been in safer washin\' machines.', 'Did ye find yer licence in a cracker?'],
    slow: ['There\'s a snail overtakin\' us.', 'I could\'ve walked. I\'m 91.', 'Is the handbrake on?'], person: ['That was a PERSON, Dezzie!', 'Ye hit Mickey! ...He\'s grand, he\'s up.'],
    late: ['Hurry up, would ye!', 'I\'m goin\' to miss it!'], bye: ['Keep the change. All of it. Please.', 'Never again. See ye Friday.', 'That was better than bingo.', 'I\'ll say a prayer for ye.'], angry: ['I\'ll walk from here!', 'Worst taxi in Donegal. And I\'ve been in the other one.'],
  };
  const seats = c => c && !c.bike && !c.garda && !amb(c) && ['polo', 'micra', 'subaru', 'hatch', 'estate', 'jeep', 'saloon', 'pickup', 'corolla', 'beetle', 'valiant', 'cortina', 'kombi', 'landy', 'bakkie'].includes(id(c));
  function taxi(c) {
    const s = { hail: [], who: null, to: null, tip: 0, talkT: 0, streak: 0, strikes: 0, n: 0, money: 0, slowT: 0, best: 0 };
    const mult = () => 1 + Math.min(10, s.streak) * 0.1;
    const hailers = () => { for (let i = 0; i < 3; i++) { const q = s.hail[i]; if (q && dist(q.p, c) < 2700) continue; if (q) free(q.p); s.hail[i] = null; const w = spot(i ? 700 : 350, i ? 2100 : 1300, { from: c, gap: 17, apart: s.hail.filter(Boolean).map(h => h.p), by: 420 }), p = w && take(); if (p) { put(p, w.x, w.y, Math.atan2(w.ry - w.y, w.rx - w.x)); s.hail[i] = { p, x: w.x, y: w.y, t: rand(0, 2) }; } } };
    function ride(p) {
      s.who = { kind: p.kind, p }; s.hail.forEach((q, i) => { if (q && q.p !== p) free(q.p); s.hail[i] = null; }); free(p); p.used = true;
      const L = Object.values(P).filter(q => q.name && !q.water).map(q => [q, dist(q, c)]).filter(q => q[1] > 1400 && q[1] < 6500 + s.n * 700), q = A.byRoad((pick(L) || [P.home])[0]), l = road(c, q); s.to = { x: q.x, y: q.y, a: q.a, rx: q.rx, ry: q.ry, name: q.name };
      s.fare = Math.round(6 + l / 800); s.tip = 0; act.clock = l / clamp(250 + s.streak * 7, 250, 330) + 13; say(FOLK[p.kind] || 'The passenger', pick(T.in[p.kind] || T.in.man)); s.talkT = 5; sfx('tick'); sfx('bump', { g: 0.3, rate: 1.3 });
    }
    const chat = k => { if (s.talkT > 0) return; s.talkT = 4.2; say(FOLK[s.who.kind], pick(T[k])); };
    const out = (happy) => { const p = s.who.p, q = beside(c, dist(beside(c, 1), s.to) < dist(beside(c, -1), s.to) ? 1 : -1); put(p, q.x, q.y, c.angle); s.gone = { p, to: s.to, t: 5 }; p.say = { text: pick(happy ? T.bye : T.angry), t: 3 }; if (!happy) p.angry = 1.5; s.who = null; act.clock = undefined; };
    const act = {
      id: 'taxi', name: 'DEZZIE\'S TAXIS', sub: 'Find somebody with their hand out', car: c, col: '#ffd400', begin() { hailers(); },
      goal: () => s.who ? `Take ${s.who.kind === 'granny' || s.who.kind === 'woman' ? 'her' : 'him'} to ${s.to.name}` : R.stars ? 'Nobody\'ll get in with the guards after ye' : 'Pick somebody up',
      lines: () => [s.who ? `Fare €${s.fare}${s.tip ? ` + €${Math.round(s.tip)} tip` : ''}` : `Fares ${s.n}`, `Takings €${s.money}`, s.streak > 1 ? `Combo x${mult().toFixed(1)}` : ''],
      hint: () => s.who ? pullUp(c, s.to, 85) : s.hail.some(q => q && pullUp(c, q.p, 85)) ? 'Pull up' : null,
      marks: () => s.who ? [{ ...s.to, r: 80, ring: true, main: true, col: '#ffd400', name: s.to.name }] : s.hail.filter(Boolean).map((q, i, L) => ({ x: q.p.x, y: q.p.y, r: 60, ring: true, col: '#5ad0ff', label: '!', main: q.p === L.reduce((a, b) => dist(a.p, c) < dist(b.p, c) ? a : b).p, name: '' })),
      air(t, d) { if (s.who && t > 0.35) { s.tip += 2 + t * 4; chat('air'); } },
      update(dt) {
        s.talkT -= dt; wearSign(c); if (s.gone) { const g = s.gone; g.t -= dt; if (g.p.state === 'walk' && g.p.angry <= 0) walkTo(g.p, g.to.x, g.to.y, 48, dt); if (g.t <= 0) { free(g.p); s.gone = null; } }
        if (!s.who) {
          s.lookT = (s.lookT || 0) - dt; if (s.lookT <= 0) { s.lookT = 1; hailers(); }
          for (const q of s.hail) { if (!q) continue; const p = q.p, d = dist(p, c); if (p.state !== 'walk') continue;
            if (R.car === c && !R.stars && d < 105 && speed(c) < 50) { q.go = true; const b = beside(c, dist(p, beside(c, 1)) < dist(p, beside(c, -1)) ? 1 : -1, 5); if (walkTo(p, b.x, b.y, 95, dt) || dist(p, c) < c.wid / 2 + 16) { ride(p); return; } }
            else if (dist(p, q) > 40 && d > 130) walkTo(p, q.x, q.y, 60, dt, true);   // (sent flying: back to the roadside)
            else { p.wait = 1; p.face = Math.atan2(c.y - p.y, c.x - p.x); q.t -= dt; if (q.t <= 0) { q.t = rand(1.1, 2); if (d < 900) { p.jump = 0.6; if (d < 600 && Math.random() < 0.6) p.say = { text: pick(T.hail), t: 1.4 }; } } } }
          return;
        }
        const v = speed(c), hit = bump(s, c), k = A.skims(c); if (k) { s.tip += 1.5 * k; R.addText(c.x, c.y, `CLOSE! +€${(1.5 * k).toFixed(0)}`, '#a8f0a0', 22, 1); chat('skim'); }
        if (hit > 2) { s.tip = Math.max(0, s.tip - hit * 0.7); chat('crash'); } else if (v > 560) { s.tip += dt * 0.7; chat('fast'); } else if (act.clock < 9) chat('late'); s.slowT = v < 90 ? s.slowT + dt : 0; if (s.slowT > 6) { s.slowT = 0; chat('slow'); }
        if (R.save.knocked > (s.kn ?? R.save.knocked)) chat('person'); s.kn = R.save.knocked;
        if (R.car === c && near(c, s.to, 85)) { const quick = Math.max(0, act.clock) * 0.45, m = mult(), pay = Math.round((s.fare + s.tip + quick) * m); s.n++; s.streak++; s.money += pay; sv().fares++; out(true); R.earn(pay); R.HUD.note(`Fare €${s.fare}, tip €${Math.round(s.tip)}, quick €${Math.round(quick)}${m > 1 ? `, x${m.toFixed(1)}` : ''}`, '#a8f0a0'); if (s.n % 5 === 0) { R.HUD.card(`${s.n} FARES!`, 'A €50 bonus from nobody in particular', '#ffd400', 3); R.earn(50); s.money += 50; } if (sv().fares === 25) { R.HUD.card('TAXI MAN OF THE YEAR', 'There were two entries', '#ffd400', 4); R.earn(400); } }
      },
      timeUp() { s.strikes++; s.streak = 0; out(false); if (s.strikes >= 3) { act.over(); return; } R.HUD.card('NO FARE', `${3 - s.strikes} more like that and they'll ring the council`, '#ff6a5a', 2.6); sfx('bump'); },
      over() { const rec = s.money && A.best('taxi', s.money); A.lose(`${s.n} fare${s.n === 1 ? '' : 's'}, €${s.money}${rec ? '. A record!' : ''}`, 'SHIFT OVER'); },
      quit() { act.done = true; return s.n ? 'SHIFT OVER' : 'BACK TO BEIN\' RETIRED'; },
      tidy() { if (s.money) A.best('taxi', s.money); if (s.n) R.HUD.note(`Taxi: ${s.n} fare${s.n === 1 ? '' : 's'}, €${s.money}. Best €${sv().best.taxi || 0}`, '#ffe9a0'); for (const q of s.hail) if (q) free(q.p); if (s.who) free(s.who.p); if (s.gone) free(s.gone.p); signOff(); },
    }; return act;
  }

  // ================================================================ ambulance
  const amb = c => !!(c.amb || c.ambulance || /ambulance/i.test(c.name || ''));
  const HURT = ['Fell aff a gate', 'Sat on a hurl', 'Slipped on a chip', 'Two pints and a trampoline', 'Lost an argument with a ram', 'Tried to lift the wife', 'Bingo elbow', 'Reversed over himself', 'Swallied a dabber', 'Danced at a christenin\''];
  function ambulance(c, L = Math.min(12, (sv().lvl.amb || 0) + 1)) {
    const H = P.health, s = { list: [], in: [], saved: 0, load: 0, money: 0 };
    function level(first) {
      const n = Math.min(10, 1 + L); s.list = []; let far = 0; for (let i = 0; i < n; i++) { const q = spot(420, 1500 + L * 330, { from: H, gap: 19, apart: s.list, by: 260 }), p = q && take(); if (!p) break; put(p, q.x, q.y, rand(0, 6)); Object.assign(p, { state: 'down', downT: 1e9, lieA: i % 2 ? 1.57 : -1.57 }); s.list.push({ p, x: q.x, y: q.y, what: HURT[(i * 3 + L) % HURT.length] }); far += dist(q, H); }
      const t = 26 + far * (n > 3 ? 1.55 : 2.3) / 270 * Math.max(0.72, 1.12 - L * 0.035) + n * 5; if (s.list.length) act.clock = first ? t + Math.min(35, dist(c, H) / 300) : act.clock + t; s.lit = true;
    }
    const act = {
      id: 'ambulance', name: 'AMBULANCE, SORT OF', sub: `Level ${L}: fetch them in to the health centre`, car: c, col: '#8fe08a', begin() { level(true); }, get level() { return L; },
      goal: () => s.in.length >= 3 || (!s.list.length && s.in.length) ? 'Get them to the health centre!' : `Pick up the flattened: ${s.list.length} to go`,
      lines: () => [`Level ${L}`, `In the back ${s.in.length}/3`, `Saved ${s.saved}`], hint: () => { const q = s.list.find(q => dist(q, c) < 125) || (s.in.length && dist(c, H) < 140 ? H : null); return q && s.in.length >= 3 && q !== H ? 'Full up! Health centre first' : q ? pullUp(c, q, 85) : null; },
      marks() { const full = s.in.length >= 3 || !s.list.length, L = full ? [] : [...s.list].sort((a, b) => dist(a, c) - dist(b, c)).map((q, i) => ({ x: q.x, y: q.y, r: 55, ring: true, col: '#ff6a5a', label: '+', main: !i, name: q.what })); if (s.in.length) L.push({ x: H.x, y: H.y, r: 80, ring: true, col: '#8fe08a', label: 'H', main: full, name: H.name }); return L; },
      update(dt) {
        if (!s.list.length && !s.in.length && A.pool.some(p => !p.used)) level();   // (nobody to spare a moment ago)
        const hit = bump(s, c); if (hit > 3 && s.in.length) { act.clock -= Math.min(6, hit * 0.35); R.addText(c.x, c.y, pick(['MIND ME LEG!', 'WE\'RE SICK BACK HERE!', 'EASY!']), '#ff9a8a', 24, 1.3); }
        s.moan = (s.moan || 0) - dt; if (s.moan <= 0) { s.moan = 1.6; const q = pick(s.list); if (q && dist(q, c) < 900) R.addText(q.x, q.y, pick(['Ohhh...', 'HELP!', 'Nurse!', 'Is that a van?', 'Me hip!']), '#fff', 20, 1.4); }
        if (R.car !== c) return; const q = s.in.length < 3 && s.list.find(q => near(c, q, 85, 50));
        if (q) { s.load += dt; if (s.load > 0.7) { s.load = 0; s.list.splice(s.list.indexOf(q), 1); free(q.p); q.p.used = true; s.in.push(q); sfx('bump', { g: 0.4 }); say(FOLK[q.p.kind] || 'Him', `${q.what}. Don't laugh.`); act.clock += 3; } return; } s.load = 0;
        if (s.in.length && near(c, H, 95, 60)) { const pay = s.in.length * (8 + L * 4); for (const q of s.in) { const b = beside(c, 1, 10 + Math.random() * 20); put(q.p, b.x, b.y, 0); q.p.say = { text: pick(['I\'m grand now!', 'Is there a queue?', 'That was worse than the fall.']), t: 2 }; (s.out ||= []).push({ p: q.p, t: 4 }); s.saved++; sv().saved++; } s.in = []; s.money += pay; R.earn(pay);
          if (!s.list.length) { const bonus = L * 25; sv().lvl.amb = Math.max(sv().lvl.amb || 0, L); R.earn(bonus); s.money += bonus; sfx('cheer', { g: 0.6 }); if (L === 6 && !sv().medic) { sv().medic = 1; R.HUD.card('HONORARY PARAMEDIC', 'The health centre\'ll never charge ye again', '#8fe08a', 5); R.earn(750); } else R.HUD.card(`LEVEL ${L} DONE!`, `+€${bonus}. They keep fallin\' over`, '#8fe08a', 3); L++; if (L > 12) { win('THERE\'S NOBODY LEFT TO SAVE', `${s.saved} saved`, 1000); return; } level(); } }
        if (s.out) s.out = s.out.filter(o => { o.t -= dt; if (o.p.state === 'walk') walkTo(o.p, H.x + 20, H.y, 46, dt); if (o.t > 0) return true; free(o.p); return false; });
      },
      timeUp() { const rec = s.saved && A.best('ambulance', s.saved); lose(`${s.saved} saved, €${s.money}${rec ? '. A record!' : ''}. The rest hopped it themselves`, 'TOO LATE!'); },
      tidy() { if (s.saved) A.best('ambulance', s.saved); for (const q of [...s.list, ...s.in, ...(s.out || [])]) free(q.p); s.lit = false; },
    }; act.s = s; return act;
  }
  // the ambulance itself lives outside the health centre: the builder's van with stripes and a light on
  const blue = [new THREE.MeshBasicMaterial({ color: '#24509a' }), new THREE.MeshBasicMaterial({ color: '#24509a' })], ambTex = sign(512, 112, (x, w, h) => { x.fillStyle = '#f4e23a'; x.fillRect(0, 0, w, h); x.fillStyle = '#1f7a3a'; for (let k = 0; k < 16; k++) for (let j = 0; j < 2; j++) if ((k + j) % 2) x.fillRect(k * 32, j * 28 + 56, 32, 28); x.fillStyle = '#1f7a3a'; x.font = 'bold 46px Arial'; x.textAlign = 'center'; x.fillText('AMBULANCE', w / 2, 46); });
  const ambSide = new THREE.MeshStandardMaterial({ map: ambTex, roughness: 0.5 }), sideG = new THREE.PlaneGeometry(50, 9.5), lampG = new THREE.BoxGeometry(4, 2.6, 9), barG = new THREE.BoxGeometry(5, 1.2, 24);
  function dress(c) {
    const v = G.R.cars.get(c); if (!v || v.amb) return; v.amb = true; box3.setFromObject(v.L); const top = Math.min(46, box3.max.y - v.G.position.y);
    for (const s of [-1, 1]) { const m = mesh(sideG, ambSide, -6, 15.5, s * (c.wid / 2 + 0.9), v.L); m.castShadow = false; if (s < 0) m.rotation.y = Math.PI; mesh(lampG, blue[s < 0 ? 0 : 1], 14, top + 1.6, s * 6.4, v.L); } mesh(barG, '#dfe6ee', 14, top + 0.4, 0, v.L);
  }
  let ours = null, run = 0;
  function park() {
    const go = ++run, H = P.health; ours = null; if (!H) return; const q = parkAt ||= R.kerb(H.x / S + 14, H.y / S + 10, 22); if (!q) return;
    const make = () => { ours = R.spawn('hiace', q.x, q.y, q.a, { name: 'the ambulance', amb: true, paint: '#f2f2ec', maxSpeed: 640, accel: 270 }); if (ours) ours.home = { x: q.x, y: q.y, a: q.a }; return ours; };
    if (!make()) E.loadVeh(E.vehById('hiace').model).then(ok => { if (ok && go === run) make(); });
  }
  let parkAt = null, lampT = 0;

  // ================================================================ things thrown from a vehicle at doorsteps
  const itemG = { chips: new THREE.BoxGeometry(6, 4, 5), paper: new THREE.CylinderGeometry(1.7, 1.7, 9, 8).rotateX(Math.PI / 2), milk: new THREE.CylinderGeometry(1.4, 1.9, 8, 8) }, itemM = { chips: mat('#d8b27a'), paper: mat('#f0ede2'), milk: mat('#ffffff', 0.15) };
  const shots = Array.from({ length: 8 }, () => { const m = mesh(itemG.chips, itemM.chips); m.visible = false; scene.add(m); return { m, on: false }; }); let shotN = 0;
  // front doors: the side of a house that faces the road it's on, if it's near enough to reach from a van
  const doors = new Map(), allDoors = v => { if (!doors.has(v)) doors.set(v, doorsBy(v)); return doors.get(v); }, doorsBy = v => E.buildings.filter(b => dist(b, v) < 2300 && !b.shed && !b.church && !b.prop && b.w < 330 && b.h < 330 && R.graph.nearest(b.x, b.y) >= 0).map(b => { const i = R.graph.nearest(b.x, b.y), n = R.ND[i], d = dist(n, b), a = Math.atan2(n.y - b.y, n.x - b.x), p = { x: b.x, y: b.y }; for (let k = 0; k < d; k += 6) { p.x = b.x + Math.cos(a) * k; p.y = b.y + Math.sin(a) * k; if (!R.inBuilding(p.x, p.y, 9)) break; } return { ...p, a, gap: dist(p, n) - n.hw, ok: !R.inRiver(p.x, p.y, 10) }; }).filter(d => d.ok && d.gap > -4 && d.gap < 210);
  const ROUNDS = {
    chips: { name: 'HOT CHIPS, COMIN\' THROUGH', item: 'chips', what: 'chip', unit: 'dinners', base: 4, per: 9, secs: 13, folk: true, btn: 'CHIPS', got: ['Lovely!', 'Is that the vinegar?', 'I said CURRY!', 'About time!', 'In me hand! IN ME HAND!'] },
    papers: { name: 'THE PAPER ROUND', item: 'paper', what: 'paper', unit: 'papers', base: 6, per: 6, secs: 9.5, btn: 'ROUND', got: ['Special delivery!', 'Thump!', 'On the mat!', 'Read all about it!'] },
    milk: { name: 'THE MILK ROUND', item: 'milk', what: 'pint', unit: 'pints', base: 6, per: 7, secs: 9.5, btn: 'ROUND', got: ['Clink!', 'Fresh!', 'Two pints, no smash!', 'Moo!'] },
  };
  function round(c, kind) {
    const D = ROUNDS[kind], L = Math.min(10, (sv().lvl[kind] || 0) + 1), s = { left: [], done: 0, streak: 0, folk: [] }, n = Math.min(D.folk ? 10 : 14, D.base + L);
    const act = {
      id: kind, name: D.name, sub: `Round ${L}: ${n} ${D.unit}`, car: c, col: '#ffd400',
      begin() {
        const v = E.VILLAGES.reduce((a, b) => dist(a, c) < dist(b, c) ? a : b), all = shuffle(allDoors(v).filter(d => dist(d, v) < 2100)); for (const d of all) if (s.left.length < n && !s.left.some(q => dist(q, d) < 170)) s.left.push({ x: d.x, y: d.y, a: d.a });
        s.n = s.left.length; if (!s.n) { A.off('Nobody\'s hungry'); return; }
        // the longest it should take: the nearest door each time, by road
        let at = c, l = 0; const L2 = [...s.left]; while (L2.length) { L2.sort((a, b) => dist(a, at) - dist(b, at)); l += dist(at, L2[0]) * 1.35; at = L2.shift(); } act.clock = Math.max(35, l / 235 + s.n * D.secs * 0.42) * Math.max(0.72, 1.06 - L * 0.035); s.ammo = s.n + 3 + Math.ceil(s.n * 0.3);
        if (D.folk) for (const q of s.left) { const p = take(); if (p) { put(p, q.x + Math.cos(q.a) * 8, q.y + Math.sin(q.a) * 8, q.a); q.p = p; } }
      },
      goal: () => `Throw one to every ring: ${s.left.length} left`, lines: () => [`${D.what[0].toUpperCase() + D.what.slice(1)}${D.what === 'chip' ? ' bags' : 's'} ${s.ammo}`, `Done ${s.done}/${s.n}`, s.streak > 1 ? `${s.streak} in a row` : ''],
      hint: () => act.age < 14 || s.left.some(q => dist(q, c) < 230) ? E.TOUCH() ? 'HIT: throw one' : '{horn}: throw one'.replace('{horn}', E.pads.some(p => p.used) ? E.padName('shoot') : 'Q or click') : null,
      marks: () => [...s.left].sort((a, b) => dist(a, c) - dist(b, c)).map((q, i) => ({ x: q.x, y: q.y, r: 40, ring: true, col: i ? '#ffb84a' : '#ffd400', main: !i, name: '' })),
      fire() {
        if (s.cd > 0) return; if (!s.ammo) { R.HUD.note('None left!', '#ff9a8a'); return; } s.cd = 0.4; s.ammo--; const q = shots[shotN++ % shots.length], t = s.left.map(q => [dist(q, c), q]).sort((a, b) => a[0] - b[0])[0], T = 0.55, v = speed(c);
        // it helps him aim, less the faster he's going; with nobody in reach it goes out of the window on the side they're on
        let x, y; if (t && t[0] < 290) { const e = clamp((v - 150) * 0.1, 0, 38) + Math.max(0, t[0] - 180) * 0.22; const a = Math.random() * 6.3, r = Math.sqrt(Math.random()) * e; x = t[1].x + Math.cos(a) * r; y = t[1].y + Math.sin(a) * r; } else { const side = t && (t[1].x - c.x) * -Math.sin(c.angle) + (t[1].y - c.y) * Math.cos(c.angle) < 0 ? -1 : 1; x = c.x + c.vx * T - Math.sin(c.angle) * side * 130; y = c.y + c.vy * T + Math.cos(c.angle) * side * 130; }
        Object.assign(q, { on: true, x0: c.x, y0: c.y, x, y, t: 0, T, act }); q.m.geometry = itemG[D.item]; q.m.material = itemM[D.item]; q.m.visible = true; R.synth({ noise: true, f0: 900, f1: 2600, t: 0.16, g: 0.12, filter: 'bandpass' });
      },
      land(q) {
        const t = s.left.find(o => dist(o, q) < 34); if (!t) { s.streak = 0; if (D.item === 'milk') { R.synth({ noise: true, f0: 5200, f1: 2500, t: 0.25, g: 0.2, filter: 'highpass' }, q.x, q.y); R.puff(q.x, q.y, 10, '#ffffff', 90, 4, 0.5, 300, 'puff', 6); } R.addText(q.x, q.y, pick(['MISSED!', 'In the hedge!', 'The dog has it!']), '#ff9a8a', 24, 1.1); if (s.ammo <= 0 && s.left.length && !shots.some(o => o.on)) lose('Not a one left to throw.'); return; }
        s.left.splice(s.left.indexOf(t), 1); s.done++; s.streak++; const pay = D.per + Math.min(8, s.streak); s.money = (s.money || 0) + pay; R.earn(pay, t.x, t.y); if (t.p) { t.p.say = { text: pick(D.got), t: 2 }; t.p.jump = 0.6; s.folk.push({ p: t.p, t: 2.6 }); } else R.addText(t.x, t.y - 26, pick(D.got), '#ffe9a0', 22, 1.3);
        if (!s.left.length) { const extra = Math.round(act.clock * 1.5 + s.ammo * 3 + L * 10); sv().lvl[kind] = Math.max(sv().lvl[kind] || 0, L); const rec = A.best(kind, s.money + extra); win('ROUND DONE!', `${s.n} ${D.unit}, €${s.money + extra}${rec ? '. Yer best yet!' : ''}  ·  Round ${Math.min(10, L + 1)} next`, extra); } else if (s.ammo <= 0 && !shots.some(o => o.on)) lose('Not a one left to throw.');
      },
      update(dt) { if (s.cd > 0) s.cd -= dt; s.folk = s.folk.filter(o => { o.t -= dt; if (o.t > 0) return true; free(o.p); return false; }); for (const q of s.left) if (q.p && q.p.state === 'walk') { if (dist(q.p, q) > 26) walkTo(q.p, q.x, q.y, 50, dt); else { q.p.wait = 1; if (dist(q.p, c) < 500) q.p.face = Math.atan2(c.y - q.p.y, c.x - q.p.x); } } },
      timeUp() { lose(`${s.done} of ${s.n}. ${D.folk ? 'The rest are stone cold' : 'The rest is yesterday\'s'}`, 'TOO SLOW!'); },
      tidy() { for (const q of s.left) if (q.p) free(q.p); for (const o of s.folk) free(o.p); for (const q of shots) if (q.act === act) { q.on = false; q.m.visible = false; } },
    }; return act;
  }
  function flying(dt) {
    for (const q of shots) if (q.on) { q.t += dt; const f = Math.min(1, q.t / q.T), x = q.x0 + (q.x - q.x0) * f, y = q.y0 + (q.y - q.y0) * f; q.m.position.set(x, (1 - f) * (groundH(q.x0, q.y0) + 20) + f * (groundH(q.x, q.y) + 3) + Math.sin(f * Math.PI) * 26, y); q.m.rotation.set(q.t * 9, q.t * 7, 0); if (f >= 1) { q.on = false; q.m.visible = false; sfx('thud', { x: q.x, y: q.y, g: 0.35, rate: 1.6 }); if (A.cur === q.act) q.act.land(q); } }
  }

  // ================================================================ ice cream
  function pokes(c) {
    const s = { n: 0, money: 0, at: 0, q: [], perfect: 0, m: 0, dry: new Set() }, SPOTS = ['school', 'church', 'chapel', 'post', 'bingo', 'foyle', 'pub', 'bridie', 'packie', 'home', 'station'].map(k => P[k]).filter(Boolean), ORDER = ['a poke', 'a double poke', 'a slider', 'a wee tub', 'a poke with a flake', 'a poke, no poke'];
    const pitch = () => { const L = SPOTS.filter(q => !s.dry.has(q)).sort((a, b) => dist(a, c) - dist(b, c)); if (!L.length) { s.dry.clear(); return SPOTS[0]; } return L[Math.min(L.length - 1, Math.floor(Math.random() * 2))]; };
    const queue = (i) => { const b = beside(c, -1, 22), a = c.angle; return { x: b.x - Math.cos(a) * i * 19, y: b.y - Math.sin(a) * i * 19 }; };
    const act = {
      id: 'icecream', name: 'POKES! GET YER POKES!', sub: 'It\'s all meltin\'. Sell what ye can', car: c, clock: 110, col: '#ffb3d1', begin() { s.to = pitch(); act.clock += Math.min(40, dist(c, s.to) / 260); },
      goal: () => s.q.length ? s.ready ? 'Stop the swirl in the pink!' : 'Here they come...' : dist(c, s.to) < 170 ? 'Pull up and sound the chime' : `Drive to ${s.to.name}`,
      lines: () => [`Sold ${s.n}`, `€${s.money}`, s.perfect ? `Perfect ${s.perfect}` : ''], bar: () => s.ready ? { label: `${FOLK[s.q[0].p.kind]} wants ${s.q[0].what}`, v: s.m, zone: [0.69, 0.87], col: '#ffe3ee' } : null,
      hint: () => { const b = E.TOUCH() ? 'HIT' : E.pads.some(p => p.used) ? E.padName('shoot') : 'Q or click'; return s.ready ? `${b}: hand it over` : !s.q.length && dist(c, s.to) < 170 ? speed(c) < 30 ? `${b}: chime` : 'Pull up' : null; },
      marks: () => [{ x: s.to.x, y: s.to.y, r: 90, ring: !s.q.length, main: true, col: '#ff8fbd', name: s.to.name }],
      fire() {
        if (s.ready) { const e = Math.abs(s.m - 0.78), q = s.q.shift(), good = e < 0.09, ok = e < 0.24, pay = good ? 8 : ok ? 4 : 1; s.ready = false; s.n++; s.money += pay; if (good) s.perfect++; R.earn(pay, q.p.x, q.p.y); q.p.say = { text: pick(good ? ['Would ye look at that!', 'It\'s a work of art!', 'That\'s a POKE!'] : ok ? ['Grand.', 'That\'ll do rightly.'] : ['It\'s on me shoe!', 'There\'s more on the road!', 'Is that it?']), t: 2.2 }; sfx(good ? 'ok' : 'tick'); (s.off ||= []).push({ p: q.p, t: 3.5, a: Math.random() * 6.3 }); if (good) act.clock += 2; if (!s.q.length) { s.dry.add(s.to); s.to = pitch(); act.clock += 10; R.HUD.note('That\'s them fed. On to the next', '#ffb3d1'); } return; }
        E.playHorn('chime', { AC: E.sound().AC, out: E.sound().master, sfx: () => {} }); if (s.q.length || dist(c, s.to) > 170 || speed(c) > 30) return;
        const n = 3 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) { const p = take(); if (!p) break; let x, y, k = 0; do { const a = Math.random() * 6.3, d = rand(190, 330); x = c.x + Math.cos(a) * d; y = c.y + Math.sin(a) * d; } while (!A.clear(x, y, -30) && ++k < 20); put(p, x, y, 0); p.jump = 0.6; if (i < 2) p.say = { text: pick(['POKES!', 'ICE CREAM!', 'Wait for me!', 'I was here first!']), t: 1.6 }; s.q.push({ p, what: pick(ORDER) }); }
        act.stop = { x: c.x, y: c.y };
      },
      update(dt) {
        if (s.off) s.off = s.off.filter(o => { o.t -= dt; walkTo(o.p, o.p.x + Math.cos(o.a) * 50, o.p.y + Math.sin(o.a) * 50, 44, dt, true); if (o.t > 0) return true; free(o.p); return false; });
        if (s.q.length && (dist(act.stop, c) > 60 || R.car !== c)) { for (const q of s.q) { q.p.say = { text: 'HI! COME BACK!', t: 2 }; (s.off ||= []).push({ p: q.p, t: 3, a: Math.random() * 6 }); } s.q = []; s.ready = false; s.dry.add(s.to); s.to = pitch(); return; }
        s.q.forEach((q, i) => { const w = queue(i); if (walkTo(q.p, w.x, w.y, 105, dt)) { q.p.face = Math.atan2(c.y - q.p.y, c.x - q.p.x); if (!i && !s.ready) { s.ready = true; s.ph = -1.57; s.v = rand(2.6, 3.4) + s.n * 0.05; } } }); if (s.ready) { s.ph += dt * s.v; s.m = 0.5 + 0.5 * Math.sin(s.ph); }
      },
      timeUp() { const rec = s.money && A.best('icecream', s.money); if (s.n) win('SOLD OUT!', `${s.n} sold, €${s.money}${rec ? '. A record!' : ''}. The rest is soup`, Math.round(s.n * 2)); else lose('Three gallons of soup and nobody fed.', 'ALL MELTED'); },
      tidy() { for (const q of s.q) free(q.p); for (const o of s.off || []) free(o.p); },
    }; return act;
  }

  // ================================================================ a funeral, at the right speed
  function funeral(c) {
    const s = { v: 1, trail: [], cars: [], nagT: 3 }, WHO = pick(['Oul\' Barney McGinty (103)', 'Big Teresa from the crossroads', 'Wee Hughie\'s Uncle Hughie', 'The man who knew the bishop']), LO = 105, HI = 205;   // (20 to 39 km/h)
    const from = c, L = ['church', 'chapel', 'monreagh', 'home', 'bridie', 'packie', 'south', 'west', 'foyle'].map(k => P[k]).filter(q => q && dist(q, c) > 2100).sort((a, b) => dist(a, c) - dist(b, c)).slice(0, 3);
    const act = {
      id: 'funeral', name: 'THE LAST LAP', sub: `${WHO}. Dignity, Dezzie`, car: c, col: '#cfd6e6', leash: 8,
      begin() {
        s.to = A.byRoad(pick(L) || P.chapel); act.len = road(from, s.to); act.clock = act.len / 158 + 16; const L2 = [['micra', 'bridie', '#30343a'], ['polo', 'packie', '#20242a']];
        L2.forEach(([k, d, paint], i) => { const a = c.angle, q = R.spawn(k, c.x - Math.cos(a) * (115 + i * 100), c.y - Math.sin(a) * (115 + i * 100), a, { driver: d, paint, name: 'the mourners', maxSpeed: 380 }); if (!q) return; if (R.inBuilding(q.x, q.y, 20) || R.inRiver(q.x, q.y, 20)) { R.scrap(q); return; } q.story = true; q.ai = (o, dt) => follow(o, i, dt); s.cars.push(q); });
        say('The undertaker', 'Not too fast. Not too slow. And NO HORN.');
      },
      goal: () => `Bring ${WHO.split(' (')[0]} to ${s.to.name}, nice and steady`, lines: () => { const k = Math.round(speed(c) * KM); return [`${k} km/h`, speed(c) > HI ? 'TOO FAST!' : speed(c) < LO ? 'Too slow' : 'Lovely']; }, bar: () => ({ label: 'DIGNITY  (keep between 20 and 38 km/h)', v: s.v }),
      hint: () => pullUp(c, s.to, 75), marks: () => [{ x: s.to.x, y: s.to.y, r: 80, ring: true, main: true, col: '#cfd6e6', name: s.to.name }],
      fire() { s.v -= 0.08; E.playHorn('toll', { AC: E.sound().AC, out: E.sound().master, sfx: () => {} }); say('The undertaker', pick(['What did I SAY about the horn?', 'He was deaf anyway. But still.'])); },
      update(dt) {
        const l = s.trail[s.trail.length - 1]; if (!l || dist(l, c) > 24) { s.trail.push({ x: c.x, y: c.y }); if (s.trail.length > 40) s.trail.shift(); }
        const v = speed(c), hit = bump(s, c); if (act.age > 7) { if (v > HI) s.v -= dt * (0.05 + (v - HI) * 0.0009); else if (v < LO && dist(c, s.to) > 260) s.v -= dt * 0.035; else s.v = Math.min(1, s.v + dt * 0.018); } if (hit) s.v -= Math.min(0.3, hit * 0.03); if (hit > 2) say('A mourner', pick(['He\'s movin\' about in there!', 'Careful! He\'s only just settled!', 'That\'s the lid!']));
        s.nagT -= dt; if (s.nagT <= 0 && (v > HI || s.v < 0.45)) { s.nagT = 5; say(v > HI ? 'A mourner' : 'The undertaker', pick(v > HI ? ['It\'s a FUNERAL, not a rally!', 'He\'ll be early for once!', 'The flowers are away over the hedge!'] : ['We\'ll be buryin\' ME at this rate.', 'Show some respect!'])); }
        if (s.v <= 0) { lose('The family want a word. And their deposit.', 'A DISGRACE!'); return; } if (R.car === c && near(c, s.to, 80)) { const pay = Math.round(50 + s.v * 90 + act.len / 200), k = Math.round(s.v * 100), rec = A.best('funeral', k); win('A LOVELY SEND-OFF', `Dignity ${k}%${rec ? ', yer best yet' : ''}. Sandwiches in the hall`, pay); }
      },
      timeUp() { lose('The priest had a match to go to.', 'LATE FOR HIS OWN FUNERAL'); },
      tidy() { for (const q of s.cars) { q.story = false; q.driver = 'nobody'; q.ai = null; q.stolen = true; if (!q.dead && !q.scrapped) { q.ai = R.trafficDrive; q.v0 = 180; q.driver = undefined; q.jam = q.seeT = 0; q.gap = Infinity; const i = R.graph.nearest(q.x, q.y); q.way = [i, R.ND[i].to[0]]; } } },
    };
    function follow(o, i) { const back = 4 + i * 4, t = s.trail[Math.max(0, s.trail.length - back)] || c, d = dist(o, i ? s.cars[0] || c : c), a = R.wrapA(Math.atan2(t.y - o.y, t.x - o.x) - o.angle), v = clamp((d - 92) * 3.2, 0, 330); return { up: o.speed < v, down: o.speed > v + 14, steer: clamp(a * 2.4, -1, 1), hand: false, boost: false }; }
    return act;
  }

  // ================================================================ slurry
  const crow = (() => { const g = new THREE.Group(); mesh(new THREE.CylinderGeometry(1.1, 1.1, 34, 6), '#6b4a2c', 0, 17, 0, g); mesh(new THREE.BoxGeometry(2, 2, 30), '#6b4a2c', 0, 24, 0, g); mesh(new THREE.CylinderGeometry(5, 6.5, 15, 8), '#9a3b2a', 0, 20, 0, g); mesh(new THREE.BoxGeometry(4.6, 4.6, 26), '#9a3b2a', 0, 24, 0, g); mesh(new THREE.SphereGeometry(5, 10, 8), '#d9c28a', 0, 32, 0, g); mesh(new THREE.CylinderGeometry(4.6, 4.9, 5, 10), '#22252b', 0, 38, 0, g); mesh(new THREE.CylinderGeometry(8, 8, 0.8, 12), '#22252b', 0, 36, 0, g); mesh(new THREE.ConeGeometry(1, 4, 6).rotateZ(-Math.PI / 2), '#e8752a', 6, 32, 0, g); return g; })();
  const crows = Array.from({ length: 8 }, () => { const m = crow.clone(); m.visible = false; scene.add(m); return m; }), muck = mat('#4a3414');
  function slurry(c) {
    const s = { left: [], tank: 1, n: 0, spT: 0 }, L = Math.min(6, (sv().lvl.slurry || 0) + 1), N = Math.min(8, 3 + L);
    const act = {
      id: 'slurry', name: 'THE SCARECROW FESTIVAL', sub: 'Packie came second. AGAIN. Slurry the lot', car: c, col: '#c9a06a',
      begin() { let at = c, l = 0; for (let i = 0; i < N; i++) { const q = spot(300, 1700 + L * 250, { from: c, gap: 34, apart: s.left, by: 280 }); if (!q) break; const m = crows[i]; m.traverse(o => { if (o.isMesh && o.userData.m) o.material = o.userData.m; }); A.stand(m, q.x, q.y, Math.atan2(q.ry - q.y, q.rx - q.x)); m.visible = true; s.left.push({ x: q.x, y: q.y, m, f: 0 }); } const Q = [...s.left]; while (Q.length) { Q.sort((a, b) => dist(a, at) - dist(b, at)); l += dist(at, Q[0]) * 1.4; at = Q.shift(); } act.clock = l / 190 + s.left.length * 9; },
      goal: () => `Slurry the scarecrows: ${s.left.length} still clean`, lines: () => [`Done ${s.n}`], bar: () => ({ label: 'SLURRY', v: s.tank, col: '#8a6230' }), hint: () => s.left.some(q => dist(q, c) < 260) || act.age < 9 ? `Hold ${E.TOUCH() ? 'HIT' : E.pads.some(p => p.used) ? E.padName('shoot') : 'Q or click'}: it goes out the back` : null,
      marks: () => [...s.left].sort((a, b) => dist(a, c) - dist(b, c)).map((q, i) => ({ x: q.x, y: q.y, r: 34, ring: true, main: !i, col: '#c9a06a', label: 'S', name: '' })), fire() {},
      update(dt) {
        const on = R.car === c && A.held() && s.tank > 0; if (!on) { s.tank = Math.min(1, s.tank + dt * 0.05); return; } s.tank -= dt * 0.13; const ca = Math.cos(c.angle), sa = Math.sin(c.angle);
        for (let k = 0; k < 2; k++) { const d = rand(40, 170), w = rand(-1, 1) * (16 + d * 0.33); R.puff(c.x - ca * d - sa * w, c.y - sa * d + ca * w, 1, Math.random() < 0.5 ? '#5a3f1a' : '#6f5226', 50, 8, 0.6, 200, 'puff', 16); } s.spT -= dt; if (s.spT <= 0) { s.spT = 0.22; R.synth({ noise: true, f0: 500, f1: 900, t: 0.3, g: 0.16, filter: 'bandpass' }); }
        const inIt = p => { const dx = p.x - c.x, dy = p.y - c.y, b = -(dx * ca + dy * sa), w = Math.abs(-dx * sa + dy * ca); return b > -10 && b < 190 && w < 34 + b * 0.36; };
        for (const q of [...s.left]) if (inIt(q)) { q.f += dt; if (q.f > 0.55) { s.left.splice(s.left.indexOf(q), 1); s.n++; q.m.traverse(o => { if (o.isMesh) { o.userData.m ||= o.material; o.material = muck; } }); R.earn(12 + L * 2, q.x, q.y); R.addText(q.x, q.y - 20, pick(['CLABBERED!', 'SECOND PLACE NOW!', 'POOEY!', 'Best in show, me eye!']), '#e0b060', 28, 1.5); sfx('splash', { g: 0.5, rate: 1.4 }); if (!s.left.length) { sv().lvl.slurry = Math.max(sv().lvl.slurry || 0, L); const t = Math.round(act.clock), rec = A.best('slurry', t); win('FIRST PRIZE!', `${s.n} scarecrows with ${t}s to spare${rec ? ', a record' : ''}. Ye can smell it in Lifford`, 40 + L * 20 + t); return; } } }
        for (const p of G.peds) if (!p.gone && !p.me && p.state === 'walk' && !(p.pooT > R.t) && inIt(p)) { p.pooT = R.t + 5; p.say = { text: pick(['ME GOOD COAT!', 'AW, DEZZIE!', 'It\'s in me MOUTH!', 'I\'d just washed!']), t: 2 }; if (!p.roam) { p.flee = 3; p.fleeC = c; p.wait = 0; } R.crime(0.25); s.folk = (s.folk || 0) + 1; }
      },
      timeUp() { lose(`${s.left.length} of them still standin' there, laughin'`); }, tidy(how) { for (const q of s.left) q.m.visible = false; setTimeout(() => { if (A.cur !== act && A.cur?.id !== 'slurry') for (const m of crows) m.visible = false; }, how === 'won' ? 12000 : 0); },
    }; return act;
  }

  // ================================================================ in a Garda car: lifting other people, for a change
  const ROGUES = [['a lad with no tax', 'ciaran'], ['the man who parks at the chapel gates', 'packie'], ['a caravan thief', 'local0'], ['somebody\'s granda, no licence', 'local1'], ['Bridie, 74 in a 50', 'bridie']];
  function collar(c, L = 1) {
    const s = { n: 0, money: 0, hp: 1, gapT: 0 };
    function next() { const i = R.offstage(700, 1900, 90); if (i < 0) return false; const [name, driver] = ROGUES[(s.n + Math.floor(Math.random() * 2)) % ROGUES.length], q = R.spawn(pick(['micra', 'polo', 'subaru']), 0, 0, 0, { driver, name, paint: pick(['#c07a2a', '#8a1f24', '#2b4a7a', '#5d2a4a']), maxSpeed: 640, turn: 2.8 }); R.putOnRoad(q, i); q.story = true; q.jam = 0; q.v0 = 330 + s.n * 16; q.ai = (o, dt) => { const near = dist(o, c) < 1100, was = o.v0; if (near) o.v0 = Math.min(560, was + 70); const inp = R.trafficDrive(o, dt); o.v0 = was; return inp; }; s.t = q; s.name = name; s.hp = 1; s.hpWas = q.hp; act.clock = (act.clock || 0) + (s.n ? 45 : 95); say('The radio', `All units: ${name}. Oh, it's you, Dezzie. Well, ye're nearest.`); return true; }
    const act = {
      id: 'collar', name: 'NEIGHBOURHOOD WATCH', sub: 'Ye\'ve the car. Ye may as well do the job', car: c, col: '#8fb8ff', begin() { if (!next()) A.off('A quiet night'); },
      goal: () => `Batter ${s.name} aff the road`, lines: () => [`Lifted ${s.n}`, `€${s.money}`], bar: () => ({ label: 'THEIR NERVE', v: s.hp, col: '#8fb8ff' }), marks: () => s.t ? [{ x: s.t.x, y: s.t.y, main: true, car: true, col: '#ff5a4a', name: s.name.toUpperCase() }] : [],
      update(dt) {
        const q = s.t; if (!q) return; if (q.scrapped) { next(); return; } const d = dist(q, c), lost = s.hpWas - q.hp; s.hpWas = q.hp; c.siren = true; s.gapT -= dt; if (d < 110 && s.gapT <= 0 && Math.hypot(q.vx - c.vx, q.vy - c.vy) > 60 && d < c.r + q.r + 14) { s.gapT = 0.7; s.hp -= 0.24; } if (lost > 1) s.hp -= lost * 0.02;
        if (d < 260 && !(q.bubble)) { q.sayT = (q.sayT || 1) - dt; if (q.sayT <= 0) { q.sayT = 4; R.addText(q.x, q.y, pick(['Ye\'re not even a guard!', 'I\'ll tell the REAL ones!', 'It was only a wee bit stolen!', 'Is that Dezzie?!']), '#fff', 22, 1.8); } }
        if (s.hp <= 0 || q.dead) { s.n++; const pay = 30 + s.n * 10; s.money += pay; R.earn(pay); R.HUD.card('LIFTED!', `${s.name}. €${pay} from the biscuit fund`, '#8fb8ff', 2.6); drop(q); s.t = null; if (s.n === 10) { win('SERGEANT DEZZIE', 'Ten lifted. The real ones are ragin\'', 800); return; } next() || A.off('A quiet night'); }
      },
      timeUp() { const rec = s.n && A.best('collar', s.n); lose(`${s.n} lifted, €${s.money}${rec ? '. A record!' : ''}`, 'THEY GOT AWAY'); }, tidy() { if (s.n) A.best('collar', s.n); c.siren = false; if (s.t) drop(s.t); },
    };
    const drop = q => { q.story = false; if (q.scrapped || q.dead) return; if (s.hp <= 0) { q.ai = null; q.stolen = true; } else { q.ai = R.trafficDrive; q.v0 = 230; q.jam = q.seeT = 0; q.gap = Infinity; } };
    return act;
  }

  // ---------------------------------------------------------------- which job goes with which vehicle
  A.jobs.push({ fits: amb, hint: 'ambulance work', btn: '999', make: c => ambulance(c) }, { fits: c => c.garda, hint: 'a bit of unofficial policing', btn: 'COLLAR', make: c => collar(c) }, { fits: c => ['honda50', 'racer', 'tourer', 'vintage'].includes(id(c)), hint: 'deliver chips', btn: 'CHIPS', make: c => round(c, 'chips') },
    { fits: c => id(c) === 'van' || id(c) === 'hiace', hint: 'do a delivery round', btn: 'ROUND', make: c => round(c, R.clock.h > 4 && R.clock.h < 11 ? 'milk' : (sv().lvl.papers || 0) > (sv().lvl.milk || 0) ? 'milk' : 'papers') },
    { fits: c => id(c) === 'icecream', hint: 'sell pokes', btn: 'POKES', make: pokes }, { fits: c => id(c) === 'hearse', hint: 'do a funeral', btn: 'FUNERAL', make: funeral }, { fits: c => id(c) === 'tractor', hint: 'spread slurry', btn: 'MUCK', make: slurry }, { fits: seats, hint: 'taxi work', btn: 'TAXI', make: taxi });

  let owed = false; R.on('flattened', () => { owed = !!sv().medic; }); R.on('backUp', () => { if (owed) { owed = false; R.earn(40); R.HUD.note('"No charge for a colleague."', '#8fe08a'); } });
  return {
    reset() { park(); for (const m of crows) m.visible = false; for (const q of shots) { q.on = false; q.m.visible = false; } },
    update: flying,
    draw(dt) {
      lampT -= dt; if (lampT <= 0) { lampT = 0.4; for (const c of G.cars) if (c === ours) dress(c); }
      const on = A.cur?.id === 'ambulance' || A.cur?.id === 'collar', k = Math.floor(R.t * 6) % 2; blue[0].color.set(on ? k ? '#6ab0ff' : '#0a1a4a' : '#24509a'); blue[1].color.set(on ? k ? '#0a1a4a' : '#6ab0ff' : '#24509a');
    },
  };
}
