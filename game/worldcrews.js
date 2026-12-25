// The two crowds, for game/world.js: the St Johnston lads (gang 'stj', yellow hats) and the Carrigans crowd ('carr', purple). Each hangs about on
// its own patch; now and then the others come over to say what they think of it, and halfway between the villages there's a sign where both
// turn up. It's all shouting and a scrap: nobody's hurt but their feelings. What each thinks of Dezzie is kept, -100 to 100.
import { CREW } from './worldtalk.js';

export function makeCrews(R, W, props) {
  const { G, ND, graph, PLACES: P, pick, rand, clamp, dist } = R, { talk, near, by } = W, other = g => g === 'stj' ? 'carr' : 'stj', sv = W.sv;
  const C = { stj: { peds: [] }, carr: { peds: [] } }, at = p => { const f = Math.atan2(p.ry - p.y, p.rx - p.x); return { x: p.x, y: p.y, face: f, rx: p.rx, ry: p.ry, a: p.a }; };
  // where each of them hangs about, and the spot halfway along the road between
  const homes = { stj: P.garage && R.kerb(P.chipper.x / R.S - 45, P.chipper.y / R.S + 25, 44) || P.chipper, carr: P.bingo && R.kerb(P.bingo.x / R.S - 22, P.bingo.y / R.S - 14, 44) || P.post };
  const edge = (() => { const A = homes.stj, B = homes.carr, w = graph.path(graph.nearest(A.rx, A.ry), graph.nearest(B.rx, B.ry)); let L = 0; const l = w.map((i, k) => k ? L += Math.hypot(ND[i].x - ND[w[k - 1]].x, ND[i].y - ND[w[k - 1]].y) : 0), k = Math.max(1, l.findIndex(v => v > L / 2)); for (let d = 0; d < 40; d++) for (const s of [1, -1]) { const i = w[k + d * s]; if (i === undefined || W.vil[i]) continue; const n = ND[i]; const q = R.kerb(n.x / R.S, n.y / R.S, 34); if (q && Math.hypot(q.x - n.x, q.y - n.y) < 400) { const m = ND[w[k + d * s + 1]] || n, to = Math.atan2(m.y - n.y, m.x - n.x); return { ...q, to }; } } return null; })();   // to: the way to Carrigans
  if (edge) { const g = props.make.edge(); g.position.set(edge.x, R.groundH(edge.x, edge.y), edge.y); g.rotation.y = -(edge.to + Math.PI); edge.g = g; }
  let site = null, sT = 0, act = null, actT = 0, showT = 0, showG = 'stj', pals = [], palT = 0, told = {}, sayT = 0, egg = 0;
  const up = p => !p.gone && p.state === 'walk', able = p => !p.gone && !p.w.broke, stand = g => sv()[g] || 0;
  const name = g => CREW[g].short;

  function shift(g, n, quiet) {
    const s = sv(), a = s[g] || 0, b = s[g] = clamp(a + n, -100, 100); showG = g; showT = 5; if (Math.abs(n) >= 1) s.dirty = true;
    if (quiet) return; if (a > -20 && b <= -20) R.HUD.note(`${CREW[g].short.replace(/^the/, 'The')} are out to get ye`, '#ff8a7a'); else if (a < 20 && b >= 20) R.HUD.note(`Ye\'re well in with ${CREW[g].short}`, CREW[g].col); else if (a < 60 && b >= 60) { R.HUD.note(`${CREW[g].name}: that\'s you family now. +€50`, CREW[g].col); R.earn(50); }
  }
  // ---- where they stand
  function lounge(g, q, now, sp = 58) { const L = C[g].peds; L.forEach((p, i) => { if (pals.includes(p) || p.w.foe) return; const f = q.face ?? Math.atan2(q.ry - q.y, q.rx - q.x), a = f + (i - (L.length - 1) / 2) * 0.62, r = 17 + (i % 2) * 11, x = q.x + Math.cos(a) * r - Math.cos(f) * 18, y = q.y + Math.sin(a) * r - Math.sin(f) * 18, face = i % 2 ? a + Math.PI : f + (i - 2) * 0.35; if (now) bring(p, x, y, face); p.w.goal = { x, y, sp, face }; }); }
  function bring(p, x, y, f) { const g = p.gang; W.clean(p); W.place(p, x, y, f); dress(p); p.w.broke = 0; p.w.floors = 0; p.hp = undefined; p.gang = g; }
  function dress(p) { p.w.hat = 'bucket'; p.w.hatC = CREW[p.gang].col; }
  const hide = g => { for (const p of C[g].peds) if (!p.gone && !(p.w.hurt > 0)) W.away(p); }, seen = g => C[g].peds.some(p => !p.gone && (near(p) < 500 || R.seenByCam(p.x, p.y) && near(p) < 1700));
  const sides = d => { const s = Math.sin(edge.to), c = Math.cos(edge.to), rx = edge.x - edge.rx, ry = edge.y - edge.ry, l = Math.hypot(rx, ry) || 1; return [-1, 1].map(k => ({ x: edge.x + c * k * d, y: edge.y + s * k * d, face: Math.atan2(s * -k, c * -k), rx: edge.rx, ry: edge.ry })); };
  function settle() {   // which of the three places is he near?
    const opts = [['stj', homes.stj], ['carr', homes.carr], ['edge', edge]].filter(o => o[1]).map(([k, q]) => [k, Math.hypot(q.x - W.hero.x, q.y - W.hero.y), q]).sort((a, b) => a[1] - b[1]), [k, d, q] = opts[0]; const want = d < 1900 ? k : null; if (want === site || pals.length) return;   // (not while two of them are away with him: they'd be lost out of the back of the car)
    if (!W.fresh && (seen('stj') || seen('carr'))) return; if (want && !W.fresh && d < 1500 && R.seenByCam(q.x, q.y)) return;
    act = null; for (const g of ['stj', 'carr']) hide(g); pals = []; site = want; if (!want) return; actT = want === 'edge' ? rand(7, 12) : rand(50, 100); told = {};
    if (want === 'edge') { const [A, B] = sides(95); lounge('stj', A, true); lounge('carr', B, true); } else lounge(want, homes[want], true);
  }
  // ---- the others come over
  function raid() {
    const g = other(site), h = homes[site], i0 = graph.nearest(h.rx, h.ry); let best = -1; for (let k = 0; k < 40 && best < 0; k++) { const q = W.spotFor(300, 1500); if (q < 0) continue; const d = Math.hypot(W.PX[q] - h.x, W.PY[q] - h.y); if (d > 330 && d < 1000) { const w = graph.path(q >> 1, i0); let L = 0; for (let j = 1; j < w.length; j++) L += Math.hypot(ND[w[j]].x - ND[w[j - 1]].x, ND[w[j]].y - ND[w[j - 1]].y); if (w.length > 1 && L < 1700) best = q; } } if (best < 0) return false;
    C[g].peds.forEach((p, i) => bring(p, W.PX[best] + (i % 2) * 14, W.PY[best] + i * 12)); const way = graph.path(best >> 1, i0); act = { st: 'march', g, t: 0, way }; for (const p of C[g].peds) { p.w.way = way.slice(); p.w.k = 0; p.w.goal = null; p.w.sp = 74 + rand(-4, 4); } if (near(h) < 900) R.HUD.note(`Here comes ${CREW[g].short}, lookin\' for bother`, CREW[g].col); return true;
  }
  const mockers = dt => { sayT -= dt; if (sayT > 0) return; sayT = rand(0.9, 1.7); act.n = (act.n || 0) + 1; const g = act.n % 2 ? 'stj' : 'carr', p = pick(C[g].peds.filter(up)); if (p) { talk(p, pick(CREW[g].mock), 1.9); if (Math.random() < 0.5) p.jump = 0.5; } };
  function brawl() {
    act.st = 'brawl'; act.t = 0; act.hits = 0; const c = middle(); act.x = c.x; act.y = c.y; R.emit('brawl', c.x, c.y); for (const g of ['stj', 'carr']) for (const p of C[g].peds) { p.w.goal = null; p.w.broke = 0; p.w.floors = 0; p.w.way = null; } if (near(c) < 1200) { R.sfx('scream', { x: c.x, y: c.y, g: 0.35 }); R.addText(c.x, c.y - 30, 'SCRAP!', '#ffd400', 34, 1.6); } R.scare(c, 260);
  }
  const middle = () => { let x = 0, y = 0, n = 0; for (const g of ['stj', 'carr']) for (const p of C[g].peds) if (!p.gone) { x += p.x; y += p.y; n++; } return n ? { x: x / n, y: y / n } : { x: W.hero.x, y: W.hero.y }; };
  function scrap(dt) {
    act.t += dt; act.pT = (act.pT || 0) - dt; const left = {}; for (const g of ['stj', 'carr']) left[g] = C[g].peds.filter(p => able(p)).length;
    if (act.pT <= 0) { act.pT = 0.4; for (const g of ['stj', 'carr']) for (const p of C[g].peds) if (up(p) && able(p) && (!p.w.foe || p.w.foe !== R.me && (!up(p.w.foe) || !able(p.w.foe)))) { let b = null, bd = 700; for (const o of C[other(g)].peds) { if (!up(o) || !able(o)) continue; const crowd = C[g].peds.filter(q => q !== p && q.w.foe === o).length, d = dist(o, p) + crowd * 90; if (d < bd) { bd = d; b = o; } } if (b) { p.w.foe = b; p.w.foeT = 0; } } }
    if (Math.random() < dt * 0.8) { const p = pick([...C.stj.peds, ...C.carr.peds].filter(up)); if (p) talk(p, pick(['Me HAT!', 'Not the shins!', 'Hold me coat!', 'That\'s for the raffle!', 'OW! Me tooth!', 'Is this a fight or a dance?'])); }
    if (left.stj < 1 || left.carr < 1 || act.t > 34) over(left.stj === left.carr ? null : left.stj > left.carr ? 'stj' : 'carr');
  }
  function over(win) {
    act.st = 'after'; act.t = 0; act.win = win; for (const g of ['stj', 'carr']) for (const p of C[g].peds) if (p.w.foe !== R.me) p.w.foe = null; if (near(act) < 900) R.HUD.note(win ? `${CREW[win].name} have it!` : 'They\'ve called it a draw. For now.', win ? CREW[win].col : '#fff'); if (!win) return;
    for (const p of C[win].peds) if (up(p)) { p.jump = 0.6; if (Math.random() < 0.6) talk(p, pick(['YEOOOO!', 'And STAY out!', 'Who\'s next? ...Nobody? Good.', 'Did ye see me? DID YE SEE ME?'])); W.pose(p, 'dance'); } if (act.help === win) { shift(win, 6); const p = C[win].peds.find(up); if (p) { p.say = null; talk(p, 'Good man, Dezzie! Get yerself chips.'); } R.earn(15); } const sore = C[other(win)].peds.find(p => p.state === 'down'); if (sore && Math.random() < 0.5) W.aid.ambulanceTo(sore);
  }
  // away they go: walkers till they're out of sight
  function leave(g) { for (const p of C[g].peds) if (!p.gone && !pals.includes(p)) { p.w.goal = null; p.w.foe = null; p.w.sp = 70; p.w.leaving = true; if (up(p)) { p.flee = 0; W.plan(p); } } }

  function floored(p, his) {
    const g = p.gang; if (!g) return; p.w.floors = (p.w.floors || 0) + 1; if (p.w.floors >= 2) { p.w.broke = 1; p.w.foe = null; } if (his) { const war = act && act.st === 'brawl'; shift(g, war ? -9 : -7, false); shift(other(g), war ? 8 : 3, false); if (war) act.help = other(g); else rouse(p); }
  }
  function hit(p) { const g = p.gang; if (!g || p.w.hitT > R.t) return; p.w.hitT = R.t + 0.4; shift(g, -4); if (act && act.st === 'brawl') { shift(other(g), 2); act.help = other(g); } rouse(p); }
  // he's laid a hand on one of them: the rest take it up with him
  function rouse(p) { let n = 0; for (const q of C[p.gang].peds) if (up(q) && !pals.includes(q) && dist(q, W.hero) < 420 && !q.w.broke && n < (W.few ? 2 : 3)) { if (q.w.foe && q.w.foe !== R.me) continue; q.w.foe = R.me; q.w.foeT = 0; n++; if (n === 1) talk(q, pick(CREW[p.gang].sore)); } }
  function threat(p) { if (p.w.threatT > R.t) return; p.w.threatT = R.t + 6; shift(p.gang, -3); if (stand(p.gang) < 0) rouse(p); }

  // ---------------------------------------------------------------- a word with them
  function chat(p) {
    const g = p.gang, s = stand(g), D = CREW[g], o = CREW[other(g)]; if (act && act.st === 'brawl') { talk(p, 'I\'m a wee bit BUSY, Dezzie!'); return true; } if (p.w.foe) return false; p.face = Math.atan2(R.foot.y - p.y, R.foot.x - p.x); if (p.w.goal) p.w.goal.face = p.face; const say = (t, k = 3) => { p.say = null; talk(p, t, k); };
    const items = [
      { label: 'Buy them a feed o\' chips', note: 'They\'ll think the more of ye', price: 15, off: R.save.money < 15, run: () => { if (R.save.money < 15) return; R.earn(-15); shift(g, 12); shift(other(g), -4); for (const q of C[g].peds) if (up(q)) q.w.held = 'chips'; say(pick(['Curry AND cheese? Yer a saint.', 'Ye can come again.', 'I take back what I said about yer jumper.'])); } },
      { label: 'Slag off ' + o.short, note: 'Costs nothin\'. Somebody\'ll tell them', off: p.w.slagT > R.t, run: () => { p.w.slagT = R.t + 60; shift(g, 5); shift(other(g), -5); for (const q of C[g].peds) if (up(q) && Math.random() < 0.6) q.jump = 0.5; say(pick(['HA! Tell them that to their FACE!', 'That\'s the best yet!', 'Yer wild, Dezzie!'])); } },
      { label: pals.length ? 'Send them home' : 'Come on with me, lads', note: s >= 20 ? 'Two of them, for a few minutes' : 'They\'d need to like ye better', off: s < 20 && !pals.length, run: () => { if (pals.length) { dismiss(); return; } if (stand(g) < 20) return; pals = C[g].peds.filter(q => up(q) && !q.w.foe).sort((a, b) => near(a) - near(b)).slice(0, 2); palT = 200; for (const q of pals) q.w.goal = null; say('Right behind ye! ...Not too fast.'); R.HUD.note('Two of the crowd are with ye', D.col); } },
      { label: 'Call them eejits', note: 'Ye\'ll be wantin\' to run', run: () => { shift(g, -14); shift(other(g), 5); rouse(p); say(pick(['WHAT did he say?!', 'Say that again. SLOWLY.'])); } },
    ];
    say(s >= 20 ? pick(D.sound) : s <= -20 ? pick(D.sore) : pick(['What do YOU want?', 'Well, granda.', 'Are ye lost?', 'Dezzie, is it?'])); if (s <= -45) { rouse(p); return true; }
    R.menu.show({ title: D.name, sub: s >= 60 ? 'Ye\'re family' : s >= 20 ? 'Ye\'re well in with them' : s > -20 ? 'They don\'t mind ye' : 'They can\'t stand ye', items }); return true;
  }
  function dismiss() { for (const p of pals) { if (p.gone) { const h = W.hero; W.place(p, h.x + rand(-40, 40), h.y + rand(-40, 40)); dress(p); } p.w.goal = null; p.w.foe = null; p.w.inCar = false; } pals = []; settle(); if (site && site !== 'edge') lounge(site, homes[site], false); }
  // the two that are along with him: at his heels, in the back of the car, and into whoever he's fighting
  function follow(dt) {
    if (!pals.length) return; palT -= dt; pals = pals.filter(p => p.gang); if (palT <= 0 || R.down) { const p = pals.find(up); if (p) talk(p, 'That\'s us, Dezzie. Mammy has the dinner on.'); dismiss(); return; }
    const c = R.car, roomy = c && !c.bike && c.type !== 'tractor' && c.type !== 'quad'; pals.forEach((p, i) => {
      if (roomy) { if (!p.w.inCar && up(p) && dist(p, c) < 260) { W.away(p); p.w.inCar = true; if (i === 0) R.HUD.note('SHOTGUN! ...I\'m in the back? Again?', CREW[p.gang].col); } return; }
      if (p.w.inCar && !c) { p.w.inCar = false; const h = R.foot; W.place(p, h.x - Math.cos(h.angle + i) * 34, h.y - Math.sin(h.angle + i) * 34); dress(p); }
      if (!up(p) || p.w.foe) return; const h = W.hero, d = dist(p, h), k = (R.me.face || 0) + Math.PI + (i ? 0.7 : -0.7), run = d > 75; p.w.goal = { x: h.x + Math.cos(k) * 30, y: h.y + Math.sin(k) * 30, sp: run ? 128 : 60, face: R.me.face }; if (d > 1500 && !R.inside) { const q = W.spotFor(200, 600); if (q >= 0) { W.place(p, W.PX[q], W.PY[q]); dress(p); } }
    });
  }
  // whoever hurts him, or gets hurt by him, has them to deal with
  const sic = q => { if (!pals.length || !q || q === R.me || !q.w || pals.includes(q) || q.w.medic || q.kind === 'garda') return; for (const p of pals) if (up(p) && !p.w.foe && dist(p, q) < 400) { p.w.foe = q; p.w.foeT = 0; } };
  R.on('hurt', (n, o) => { if (o && o.by && o.by.kind) sic(o.by); }); R.on('pedHurt', (p, n, o) => { if (!o?.by || o.by === R.foot || o.by === R.me) { sic(p); if (p.gang && p.state === 'walk') hit(p); } });
  R.on('flattened', () => { for (const g of ['stj', 'carr']) for (const p of C[g].peds) if (p.w && p.w.foe === R.me) p.w.foe = null; });

  function update(dt) {
    if (showT > 0) showT -= dt; follow(dt); sT -= dt; if (sT <= 0) { sT = 1; settle(); const s = sv(); if (s.dirty) { delete s.dirty; R.keep(); } } if (!site) return; const war = act && act.st === 'brawl';
    if (!act) {
      actT -= dt; if (actT <= 0) { if (site === 'edge') { act = { st: 'mock', g: 'carr', t: 0 }; const [A, B] = sides(34); lounge('stj', A); lounge('carr', B); } else if (R.stars || R.story.job || R.activities?.on || near(homes[site]) > 1300 || !raid()) actT = 15; }
      // passing the time
      if (site !== 'edge') yarn(site, dt); else mockLight(dt);
      for (const g of site === 'edge' ? ['stj', 'carr'] : [site]) mind(g, dt);
    } else {
      act.t += dt; const g = act.g;
      if (act.st === 'march') { const L = C[g].peds, h = homes[site], lead = L.find(up); if (!lead || act.t > 50) { leave(g); act = null; actT = rand(60, 120); return; } for (const p of L) if (up(p) && !p.w.goal && dist(p, h) < 480 && (!p.w.way || p.w.k >= p.w.way.length - 1)) p.w.goal = { x: h.rx, y: h.ry, sp: 74 };
        if (dist(lead, h) < 230) { act.st = 'mock'; act.t = 0; const f = Math.atan2(lead.y - h.y, lead.x - h.x), q = { x: h.x + Math.cos(f) * 92, y: h.y + Math.sin(f) * 92, face: f + Math.PI }; lounge(g, q, false, 66); lounge(site, { x: h.x + Math.cos(f) * 12, y: h.y + Math.sin(f) * 12, face: f }); } }
      else if (act.st === 'mock') { mockers(dt); if (act.t > 7.5) brawl(); }
      else if (war) scrap(dt);
      else if (act.st === 'after') { if (act.t > 4.5) { for (const g of ['stj', 'carr']) for (const p of C[g].peds) { W.pose(p, null); if (up(p)) p.w.goal = null; p.w.broke = 0; } if (site === 'edge') { const [A, B] = sides(95); lounge('stj', A); lounge('carr', B); } else { leave(other(site)); lounge(site, homes[site]); } act = null; actT = site === 'edge' ? rand(35, 60) : rand(110, 190); } }
    }
    // the ones going home: gone once nobody's looking. And hats back on
    for (const g of ['stj', 'carr']) for (const p of C[g].peds) { if (p.gone) continue; if (p.w.leaving && !W.vis(p.x, p.y)) { W.away(p); p.w.leaving = false; } if (!p.w.hat) dress(p); }
  }
  function mind(g, dt) {   // what they make of him turning up
    const L = C[g].peds, d = Math.min(...L.map(p => p.gone ? 1e9 : near(p))); if (d > 300 || R.down) { if (d > 700) told[g] = 0; return; } if (!told[g]) { told[g] = 1; showG = g; showT = 6; const p = pick(L.filter(up)), s = stand(g); if (p && s >= 20) { talk(p, pick(CREW[g].sound)); p.jump = 0.6; } else if (p && s <= -20) { talk(p, pick(CREW[g].sore)); if (R.onFoot() && s <= -30) rouse(p); } }
    if (stand(g) <= -30 && !R.onFoot() && d < 210 && (egg -= dt) <= 0) { egg = rand(2, 4); const p = pick(L.filter(up)), c = R.car; if (p) { p.swing = 0.34; p.hand = 1; p.w.goal && (p.w.goal.face = Math.atan2(c.y - p.y, c.x - p.x)); R.puff(c.x, c.y, 6, '#ffd84a', 60, 4, 0.7, 200, 'drop', 26); R.sfx('splash', { x: c.x, y: c.y, g: 0.25, rate: 2 }); R.addText(c.x, c.y - 26, 'EGGED!', '#ffe680', 22, 1); R.hurtCar(c, 1, { by: p, kind: 'egg' }); } } else if (stand(g) <= -45 && R.onFoot() && d < 220 && !L.some(p => p.w.foe) && Math.random() < dt * 0.4) rouse(L.find(up) || L[0]);
  }
  const Y = {}; function yarn(g, dt) { Y.t = (Y.t ?? 3) - dt; if (Y.t > 0) return; const L = C[g].peds.filter(p => up(p) && !p.w.foe && !pals.includes(p)); if (!Y.l || Y.n >= Y.l.length) { Y.l = pick(CREW[g].chat); Y.n = 0; Y.t = rand(5, 11); return; } if (L.length > 1 && near(L[0]) < 450) talk(L[Y.n % L.length], Y.l[Y.n], 2.6); Y.n++; Y.t = 2.9; }
  function mockLight(dt) { sayT -= dt; if (sayT > 0) return; sayT = rand(3, 5); const g = pick(['stj', 'carr']), p = pick(C[g].peds.filter(up)); if (p) talk(p, pick(CREW[g].mock), 2.2); }

  function hud(x, W2, H, o) {   // how he stands with them, while it matters
    if (showT <= 0 || R.inside || o.small && R.car) return; const w = o.small ? 150 : 210, X = W2 / 2 - w / 2, Y0 = (o.small ? 64 : 82) + (R.activities?.on ? 44 : 0), k = stand(showG) / 100, D = CREW[showG]; x.globalAlpha = clamp(showT, 0, 1); o.text(x, D.name, W2 / 2, Y0, D.col, o.F(o.small ? 14 : 18), 'center', 4);
    x.fillStyle = 'rgba(0,0,0,.6)'; o.box(x, X - 2, Y0 + 7, w + 4, 11, 5); x.fill(); x.fillStyle = k < 0 ? '#e0523f' : '#6fd05a'; const l = Math.abs(k) * w / 2; if (l > 1) x.fillRect(k < 0 ? W2 / 2 - l : W2 / 2, Y0 + 9, l, 7); x.fillStyle = '#fff'; x.fillRect(W2 / 2 - 1, Y0 + 6, 2, 13); x.globalAlpha = 1;
  }
  return {
    update, hud, floored, hit, threat, chat, name, stand, shift, get peds() { return [...C.stj.peds, ...C.carr.peds]; }, C, homes, edge, get site() { return site; }, get act() { return act; }, get pals() { return pals; }, raid, soon() { actT = 0; },
    draw() { if (edge) edge.g.visible = Math.hypot(edge.x - W.hero.x, edge.y - W.hero.y) < 1800; },
    people(make, few) { const n = few ? 3 : 5; for (const g of ['stj', 'carr']) C[g].peds = Array.from({ length: n }, (_, i) => { const p = make(i === n - 1 ? 'man' : 'lad', false); p.gang = g; p.shirt = g === 'stj' ? '#c9a21a' : '#6a4ab0'; p.crowd = true; return p; }); return [...C.stj.peds, ...C.carr.peds]; },
    reset() { site = null; act = null; pals = []; showT = 0; sT = 0; told = {}; for (const g of ['stj', 'carr']) for (const p of C[g].peds) W.away(p); settle(); },
  };
}
