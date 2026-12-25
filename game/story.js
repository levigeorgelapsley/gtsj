// The story: who's got a job for Dezzie, and each job a step at a time. Also the chipper (food) and Wee Hughie's garage (a respray).
// A job: { id, name, place, after: [jobs to do first], pay, again (pay for doing it over), intro: [[who, line]..], outro, steps }
// A step: { text, to: d => { x, y }, r, car (has to be in one), is: d => car (has to be in that one), foot, slow, time (seconds: starts the clock),
//           on(d) as it starts, tick(d, dt) => true when it's done (otherwise it's done on reaching `to`), say: [[who, line]..] as it starts }
export function makeStory(R) {
  const { E, G, PLACES: P, S, save, ND, graph } = R, { pick, rand, clamp, sfx } = E;
  const road = f => { const [x, y] = R.at(f); return { x: x * S, y: y * S }; }, spot = id => () => P[id];
  let cur = null, armed = {}, talk = [], card = null, cast = {}, grannies = [], svcT = 0, hintTxt = '';
  const say = l => { talk.push(...l.map(([who, text]) => ({ who, text, t: Math.max(2.4, 1.1 + text.length * 0.058) }))); };

  const parcels = d => { d.left = ['bingo', 'school', 'pub', 'chapel', 'station', 'foyle', 'bridie', 'packie'].filter(k => P[k]).sort(() => Math.random() - 0.5).slice(0, 4); };
  const JOBS = [
    { id: 'pension', name: 'THE PENSION RUN', place: 'home', pay: 60,
      intro: [['Dezzie', 'Pension day. And they\'ve cut it. AGAIN.'], ['Dezzie', 'I\'ll away to the post office and have it out with Nuala.']],
      steps: [
        { text: 'Get into yer Polo', on: d => { d.c = G.cars.find(c => c.mine && !c.dead); if (d.c) d.c.story = true; }, to: d => d.c && !d.c.dead ? d.c : R.nearestSeat(), ring: false, tick: d => !!R.car, after: d => { if (d.c) d.c.story = false; d.c = null; }, hint: 'Walk up to it and press {inout}' },
        { text: 'Drive to the post office in Carrigans', to: spot('post'), car: true, slow: true },
        { text: 'Take the bad news home to yer house', to: spot('home'), slow: true, on: () => { R.earn(20); }, say: [['Nuala', 'Twenty euro, Dezzie. That\'s all that\'s in it.'], ['Dezzie', 'TWENTY? I\'ve biscuits cost more than that!'], ['Nuala', 'Come back to me if ye want work. I\'m a van short of a driver.']] },
      ], outro: [['Dezzie', 'Right. If the government won\'t pay me, St Johnston will.']] },
    { id: 'parcels', name: 'SIGNED FOR', place: 'post', after: ['pension'], pay: 150, again: 70,
      intro: [['Nuala', 'Four parcels, one van, no questions.'], ['Dezzie', 'What\'s in them?'], ['Nuala', 'That\'s a question, Dezzie.']],
      steps: [
        { text: 'Get into the post van', on: d => { parcels(d); d.c = R.nearVan(); }, to: d => d.c, ring: false, tick: d => R.car === d.c, hint: 'It\'s parked beside the post office' },
        ...[0, 1, 2, 3].map(k => ({ text: d => `Drop parcel ${k + 1} of 4: ${P[d.left[k]].name}`, time: k ? 0 : 230, to: d => P[d.left[k]], r: 60, is: d => d.c, slow: true, say: k ? [[pick(['A wee woman', 'A man in his vest', 'Somebody\'s granda']), pick(['Is it me knees? The new knees?', 'I never ordered a goat.', 'It\'s tickin\', Dezzie. Is it meant to tick?', 'About time. I was in short trousers when I sent for that.'])]] : null })),
      ], outro: [['Nuala', 'All signed for? Good man. If anybody asks, ye were never here.']] },
    { id: 'tractor', name: 'A LOAN OF A TRACTOR', place: 'packie', after: ['pension'], pay: 220,
      intro: [['Big Packie', 'Thon boy on the back road has me tractor since 1994.'], ['Dezzie', 'And ye want it back?'], ['Big Packie', 'I want it back before he notices.']],
      steps: [
        { text: 'Go up the back road and find the tractor', on: d => { const p = P.west; d.c = R.spawn('tractor', p.x, p.y, p.a, { paint: '#2f5a3a', name: 'Packie\'s tractor' }); d.c.story = true; d.mine = true; }, to: d => d.c, ring: false, tick: d => R.car === d.c },
        { text: 'Bring the tractor back to Big Packie', to: spot('packie'), is: d => d.c, r: 65, slow: true, on: () => { R.crime(2.5, 'He noticed.'); R.headStart(8); }, say: [['The boy on the back road', 'HI! THAT\'S MY TRACTOR!'], ['Dezzie', 'It\'s Packie\'s!'], ['The boy on the back road', 'I\'m ringin\' the guards! I\'m ringin\' me MOTHER!']] },
      ], outro: [['Big Packie', 'There she is. Smell of him all over her.'], ['Big Packie', 'I\'ll give ye two hundred and a dozen eggs.']] },
    { id: 'bingo', name: 'EYES DOWN', place: 'bridie', after: ['parcels'], pay: 200, again: 90,
      intro: [['Bridie', 'The bingo bus is broke down and there\'s three of us stranded!'], ['Bridie', 'Eyes down in four minutes, Dezzie. FOUR. MINUTES.']],
      steps: [
        { text: 'Get a car with room for three grannies', on: d => { d.at = ['health', 'garage', 'station'].map(k => P[k]).filter(Boolean); d.at.forEach((p, i) => R.stand(grannies[i], { ...p, x: p.x + Math.cos(p.a) * 40, y: p.y + Math.sin(p.a) * 40 })); }, to: () => R.nearestSeat(), ring: false, tick: () => roomy(R.car) },
        ...[0, 1, 2].map(k => ({ text: `Pick up granny ${k + 1} of 3`, time: k ? 0 : 215, to: d => d.at[k], r: 60, seat: true, slow: true, after: () => R.hide(grannies[k]), say: k ? [['Granny ' + k, pick(['Mind the bumps, me hip\'s only new.', 'Is this thing taxed?', 'Ye drive like yer father, and he\'s dead.', 'Put on Highland Radio there, son.'])]] : null })),
        { text: 'Get them to the bingo hall in Carrigans!', to: spot('bingo'), r: 65, seat: true, slow: true, say: [['All of them', 'GO ON, DEZZIE! PUT THE FOOT DOWN!']] },
      ], outro: [['Granny 2', 'I\'ve been sick in me handbag.'], ['Bridie', 'Two fat ladies and one good driver. Here\'s yer cut.']] },
    { id: 'race', name: 'BOY RACER', place: 'ciaran', after: ['tractor'], pay: 300, again: 120,
      intro: [['Young Ciarán', 'That oul\' Polo couldn\'t beat an egg.'], ['Dezzie', 'Carrigans. Last one there\'s a guard.']],
      steps: [
        { text: 'Get into a car and pull up at the line', to: () => road(0.415), r: 90, car: true, slow: true, on: d => { d.pts = [0.33, 0.24, 0.15, 0.06, 0.005].map(road); } },
        ...[0, 1, 2, 3, 4].map(k => ({ text: k < 4 ? `Beat Ciarán to Carrigans: checkpoint ${k + 1} of 5` : 'The finish line! GO ON!', to: d => d.pts[k], r: 125, car: true, on: d => { if (!k) rival(d); }, tick2: d => { if (d.c && !d.c.dead && d.c.ai && Math.hypot(d.c.x - d.pts[4].x, d.c.y - d.pts[4].y) < 130) fail('Ciarán got there first. He\'ll be unbearable.'); }, say: k === 0 ? [['Young Ciarán', 'Eat me dust, granda!']] : null })),
      ], outro: [['Young Ciarán', 'Ye went over a flowerbed!'], ['Dezzie', 'And I\'d go over it again.']] },
    { id: 'chips', name: 'HOT CHIPS', place: 'chipper', after: ['pension'], pay: 130, again: 60,
      intro: [['Mairead in the chipper', 'Curry chip for the Foyle shore. If it\'s cold he\'ll cry.'], ['Mairead in the chipper', 'The moped\'s outside if ye\'re feelin\' young.']],
      steps: [
        { text: 'Get the chips to the Foyle shore while they\'re hot', time: 100, to: spot('foyle'), r: 60, slow: true },
        { text: 'He forgot the salt. Up the hill road!', time: 170, to: spot('hills'), r: 60, slow: true, say: [['The man at the shore', 'There\'s no salt on them.'], ['The man at the shore', 'Give them to me brother up the hills, he\'s no taste buds.']] },
      ], outro: [['The brother', 'Lovely. What are they, turnip?']] },
    { id: 'biscuits', name: 'THE BISCUIT FUND', place: 'pub', after: ['bingo', 'race', 'chips'], pay: 1500,
      intro: [['Big Packie', 'Every fine in this parish goes to one thing. Biscuits.'], ['Bridie', 'Forty year of fines. There\'s a FORTUNE in Kimberleys in the back of thon Garda car.'], ['Dezzie', 'Then we\'ll be havin\' them back.']],
      steps: [
        { text: 'Take the Garda car from outside the station', on: d => { d.c = G.cars.find(c => c.garda && c.home && !c.dead); if (d.c && dist(d.c, d.c.home) > 60 && R.car !== d.c) Object.assign(d.c, { x: d.c.home.x, y: d.c.home.y, angle: d.c.home.a, vx: 0, vy: 0, speed: 0 }); if (!d.c) { const p = P.station; d.c = R.spawn('polo', p.x, p.y, p.a, { paint: '#f1f4f6', garda: true, name: 'the Garda car', maxSpeed: 680, accel: 300 }); d.mine = true; } d.c.story = true; d.c.hp = 100; }, to: d => d.c, ring: false, tick: d => R.car === d.c },
        { text: 'LOSE THE GUARDS! (Wee Hughie does a quick respray)', to: d => P.garage, ring: false, is: d => d.c, on: () => { R.crime(5, 'THE BISCUITS! THEY\'VE THE BISCUITS!'); R.headStart(7); }, tick: d => R.car === d.c && !R.stars, say: [['The radio', 'All units! ALL UNITS! He\'s got the BISCUITS!']] },
        { text: 'Bring the biscuits home', to: spot('home'), is: d => d.c, r: 60, slow: true, say: [['Dezzie', 'Kimberley, Mikado AND Coconut Creams. God forgive me.']] },
      ], outro: [['Nuala', 'Fifteen hundred euro in biscuits, Dezzie. What\'ll ye do with it all?'], ['Dezzie', 'Put the kettle on.']] },
  ];
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const roomy = c => !!c && !c.bike && !c.boat && !c.air && c.type !== 'scooter' && c.type !== 'trolley' && c.type !== 'tractor' && !(c.veh && ['racer', 'tourer', 'vintage', 'quad', 'honda50', 'tractor'].includes(c.veh.id));
  R.nearVan = () => { const v = G.cars.filter(c => c.type === 'van' && !c.ai && !c.copOn && !c.dead).sort((a, b) => dist(a, P.post) - dist(b, P.post))[0]; const c = v && dist(v, P.post) < 700 ? v : (() => { const k = R.kerb(P.post.x / S, P.post.y / S, 21); const c = R.spawn('van', k.x, k.y, k.a, {}); return c; })(); c.story = true; return c; };
  R.nearestSeat = () => { const h = R.human(); return G.cars.filter(c => roomy(c) && !c.dead && !c.ai && !c.copOn && !(c.sunk > 0)).sort((a, b) => dist(a, h) - dist(b, h))[0] || h; };
  R.stand = (p, k) => { if (p && k) Object.assign(p, { gone: false, x: k.x, y: k.y, post: { x: k.x, y: k.y }, state: 'walk', z: 0, wait: 1, face: Math.atan2(k.ry - k.y, k.rx - k.x), say: null, hits: 0 }); };
  R.hide = p => { if (p) { p.gone = true; p.x = p.y = 1e6; } };

  // Young Ciarán, against the clock and Dezzie
  function rival(d) {
    const s = road(0.415), a = graph.nearest(s.x, s.y); let way = [a]; for (const q of d.pts) { const p = graph.path(way[way.length - 1], graph.nearest(q.x, q.y)); way = way.concat(p.slice(1)); }
    const c = R.spawn('subaru', 0, 0, 0, { driver: 'ciaran', name: 'Young Ciarán', maxSpeed: 640, turn: 2.8 }); R.putOnRoad(c, a); c.way = way; c.story = true; d.mine = true; d.c = c;
    const n = ND[way[0]], m = ND[way[1]]; c.angle = Math.atan2(m.y - n.y, m.x - n.x); c.x = n.x + Math.cos(c.angle) * 60 - Math.sin(c.angle) * 20; c.y = n.y + Math.sin(c.angle) * 60 + Math.cos(c.angle) * 20;
    c.ai = (c, dt) => {
      const f = R.follow(c, false), h = R.human(), gap = dist(h, d.pts[4]) - dist(c, d.pts[4]);   // ahead by a lot, he eases off; well behind, he finds something
      let v = clamp(500 - gap * 0.11, 380, 600) * (1 - 0.6 * Math.min(1, f.bend)); if (c.back > 0) { c.back -= dt; return { up: false, down: true, steer: -f.steer, hand: false, boost: false }; }
      const [g, what] = R.ahead(c, 60 + c.speed * 0.4); c.dodge = E.lerp(c.dodge || 0, what ? 46 : 0, Math.min(1, dt * 3)); if (what && g < 40) v = Math.min(v, 160);
      if (Math.abs(c.speed) < 12) { c.stuck = (c.stuck || 0) + dt; if (c.stuck > 1.4) { c.stuck = 0; c.back = 0.9; } } else c.stuck = 0;
      return { up: c.speed < v, down: c.speed > v + 40, steer: f.steer, hand: false, boost: false };
    };
  }

  const done = id => save.done.includes(id), open = () => cur ? [] : JOBS.filter(j => P[j.place] && (!done(j.id) || j.again) && (j.after || []).every(done));
  const LETTER = { pension: '€', parcels: 'N', tractor: 'P', bingo: 'B', race: 'C', chips: 'M', biscuits: 'D' };
  function begin(j) { cur = { j, k: -1, d: {}, clock: 0 }; talk = []; card = { t: 3.2, big: j.name, sub: '', col: '#ffd400' }; say(j.intro || []); sfx('go'); next(); }
  function next() {
    const s0 = cur.j.steps[cur.k]; if (s0?.after) s0.after(cur.d); cur.k++; const s = cur.j.steps[cur.k]; if (!s) { win(); return; }
    if (s.on) s.on(cur.d); if (!cur) return; if (s.time) cur.clock = s.time; if (s.say) say(s.say); if (cur.k) sfx('tick');
  }
  function tidy() { const d = cur.d; for (const g of grannies) R.hide(g); if (d.c) { d.c.story = false; if (d.c.ai && d.c.driver === 'ciaran') { d.c.ai = R.trafficDrive; d.c.v0 = 260; } else if (d.mine) d.c.stolen = true; } for (const j of JOBS) if (P[j.place] && dist(P[j.place], R.human()) < 140) armed[j.id] = false;   // (whoever's place he's at has to wait till he's been away and back)
    armed[cur.j.id] = false; cur = null; }
  function win() { const j = cur.j, first = !done(j.id), pay = first ? j.pay : j.again || 0; if (first) save.done.push(j.id); tidy(); talk = []; say(j.outro || []); if (pay) R.earn(pay); card = { t: 5, big: j.id === 'biscuits' && first ? 'THE END. OR IS IT?' : 'JOB DONE!', sub: `RESPECT +  ·  €${pay}`, col: '#ffd400' }; sfx('cheer', { g: 0.8 }); R.keep(); }
  function fail(why) { if (!cur) return; tidy(); talk = []; card = { t: 4.2, big: 'JOB FAILED', sub: why, col: '#ff6a5a' }; sfx('bump'); }

  function update(dt) {
    if (talk.length) { talk[0].t -= dt; if (talk[0].t <= 0) talk.shift(); } if (card) { card.t -= dt; if (card.t <= 0) card = null; }
    const h = R.human(), v = Math.hypot(h.vx || 0, h.vy || 0); hintTxt = '';
    for (const p of [...Object.values(cast), ...grannies]) if (!p.gone && p.state === 'walk') {   // (knocked for six, they come back to where they were)
      const d = dist(p, p.post), a = Math.atan2(p.post.y - p.y, p.post.x - p.x); if (d > 6) { p.wait = 0; p.face = a; const v = Math.min(d, 55 * dt); p.x += Math.cos(a) * v; p.y += Math.sin(a) * v; } else { p.wait = 1; if (dist(p, h) < 300) p.face = Math.atan2(h.y - p.y, h.x - p.x); }
    }
    if (R.down) return;
    if (!cur) {
      for (const j of open()) { const p = P[j.place], d = dist(p, h); if (d > 130) armed[j.id] = true; else if (d < 52 && armed[j.id] !== false && v < 90 && !(R.onFoot() && R.me.state !== 'walk')) { if (R.stars) { hintTxt = 'Lose the guards first'; continue; } begin(j); return; } }
    } else {
      const s = cur.j.steps[cur.k], d = cur.d;
      if (cur.clock > 0) { const c0 = Math.ceil(cur.clock); cur.clock -= dt; if (cur.clock < 10 && Math.ceil(cur.clock) !== c0) sfx('tick'); if (cur.clock <= 0) { fail('Too slow. Ye\'ll be late for yer own funeral.'); return; } }
      if (s.tick2) { s.tick2(d); if (!cur) return; }
      if (s.tick) { if (s.tick(d, dt)) next(); }
      else {
        const q = s.to(d), ok = (!s.car || R.car) && (!s.is || R.car === s.is(d)) && (!s.seat || roomy(R.car));
        if (q && ok && dist(q, h) < (s.r || 50) + (R.car ? 12 : 0) && (!s.slow || v < 60)) next(); else if (q && ok && s.slow && dist(q, h) < (s.r || 50) + 12) hintTxt = 'Pull up';
      }
      if (cur && s === cur.j.steps[cur.k] && s.hint) hintTxt = s.hint;
    }
    // the chipper and the garage
    svcT -= dt; if (!hintTxt) {
      if (R.onFoot() && P.chipper && dist(P.chipper, h) < 60 && R.hp < 99) hintTxt = 'Press {press} for a bag of chips (€6)';
      const c = R.car; if (c && P.garage && dist(P.garage, c) < 62 && svcT <= 0) {
        const need = c.hp < 92 || R.stars; if (!need) { /* nothing doing */ } else if (v > 30) hintTxt = 'Pull in for a respray (€50)'; else if (R.officers.some(o => !o.gone) || G.cars.some(o => o.copOn && !o.dead && dist(o, c) < 260)) hintTxt = 'Not with the guards lookin\' at me!';
        else if (save.money < 50) hintTxt = 'Fifty euro, Dezzie. Cash.'; else spray(c);
      }
    }
  }
  function spray(c) { svcT = 6; R.earn(-50); c.hp = 100; c.fuse = undefined; c.warned = false; c.stolen = true; const PAINTS = ['#2b6fc0', '#c02b4a', '#2f8f55', '#e0b020', '#7a4ab0', '#f0f0ea', '#20242a']; if (!c.garda) { c.paint = pick(PAINTS.filter(p => p !== c.paint)); R.fit(c); } sfx('ok'); E.puff(c.x, c.y, 26, c.paint || '#fff', 90, 12, 1.2, -30, 'puff', 20); R.clearHeat(); R.HUD.note('Wee Hughie: "Never seen ye."', '#9fe8a0'); }
  function press() { if (R.onFoot() && P.chipper && dist(P.chipper, R.foot) < 60 && R.hp < 99 && !R.down) { if (save.money < 6) { R.HUD.note('No money, no chips', '#ff9a8a'); return true; } R.earn(-6); R.hp = 100; sfx('ok'); R.HUD.note('Salt and vinegar? Of course.', '#9fe8a0'); return true; } return false; }

  function marks() {
    const out = [], h = R.human();
    if (cur) {
      const s = cur.j.steps[cur.k], d = cur.d, need = s.is && R.car !== s.is(d) ? s.is(d) : (s.car && !R.car) || (s.seat && !roomy(R.car)) ? R.nearestSeat() : null, q = need || (s.to && s.to(d));
      if (q) out.push({ x: q.x, y: q.y, r: s.r || 50, ring: !need && s.ring !== false, col: need || s.ring === false ? '#5ad0ff' : '#ffd400', main: true, car: !!need || s.ring === false, name: '' });
      if (d.c && d.c.driver === 'ciaran' && !d.c.dead) out.push({ x: d.c.x, y: d.c.y, col: '#ff5a4a', label: 'C', name: 'CIARÁN' });
    } else for (const j of open()) out.push({ x: P[j.place].x, y: P[j.place].y, r: 50, ring: true, col: done(j.id) ? '#c9a94a' : '#ffd400', label: LETTER[j.id], name: j.name, job: true, fresh: !done(j.id) });
    if (P.garage) out.push({ x: P.garage.x, y: P.garage.y, r: 50, ring: true, col: '#5ad08a', label: 'H', name: 'RESPRAY €50' });
    if (P.chipper) out.push({ x: P.chipper.x, y: P.chipper.y, r: 40, ring: true, col: '#ff9a4a', label: 'F', name: 'THE CHIPPER €6' });
    return out.sort((a, b) => !!b.main - !!a.main || dist(a, h) - dist(b, h));
  }
  return {
    JOBS, update, marks, press, fail, get immune() { return !!cur && cur.j.id === 'pension'; }, done, begin, open,
    // who stands about waiting on him, made with the rest of the people
    people(make) {
      cast = {}; for (const [k, kind] of [['post', 'woman'], ['packie', 'farmer'], ['bridie', 'granny'], ['ciaran', 'lad'], ['chipper', 'woman'], ['pub', 'farmer']]) if (P[k]) { const p = make(kind), q = P[k], a = q.a; R.stand(p, { ...q, x: q.x + Math.cos(a) * 34, y: q.y + Math.sin(a) * 34 }); cast[k] = p; }
      grannies = [0, 1, 2].map(() => { const p = make('granny'); R.hide(p); return p; }); const all = [...Object.values(cast), ...grannies]; for (const p of all) p.cast = true; return all;
    },
    reset() { cur = null; talk = []; card = null; armed = {}; svcT = 0; },
    got() {}, wrecked(c) { if (cur && cur.d.c === c && c.driver !== 'ciaran') fail(c.garda ? 'The biscuits went up with it.' : 'Ye wrecked it.'); },
    skip() { if (!talk.length) return false; talk.shift(); return true; },
    get talk() { return talk[0]; }, get card() { return card; }, get hint() { return hintTxt; }, get clock() { return cur ? cur.clock : 0; }, get job() { return cur; },
    get text() { if (!cur) return ''; const s = cur.j.steps[cur.k], d = cur.d; if (s.is && R.car !== s.is(d)) return 'Get back in!'; if ((s.car || s.seat) && !R.car) return 'Get into a car'; if (s.seat && !roomy(R.car)) return 'Three grannies won\'t fit on that. Get a car'; return typeof s.text === 'function' ? s.text(d) : s.text; },
  };
}
