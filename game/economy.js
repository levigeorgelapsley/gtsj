// Something to earn for and something to spend it on: what every counter in the parish sells, Wee Hughie's (paint, parts and the boat to
// foreign parts), sheds that keep his motors between visits, businesses that pay, the post office's savings, and the wee black book (J).
// The sheds and signs themselves are in game/ecostands.js, the bingo and darts in game/ecogames.js, the book in game/ecobook.js.
//
// Prices are set against what he can earn: a job 60 to 1500, robbing people 2 to 15, a till 100 to 400, odd jobs 20 to 200. A business pays
// for itself in an hour or so of playing, and only holds half an hour's takings, so it's worth going round to collect.
import { makeStands, SHED } from './ecostands.js';
import { makeGames } from './ecogames.js';
import { makeBook } from './ecobook.js';

export function makeEconomy(R) {
  const { E, G, S, save, PLACES: P, HUD } = R, { pick, clamp, sfx } = E, dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), rnd = (a, b) => Math.round(a + Math.random() * (b - a));
  const GOOD = '#9fe8a0', BAD = '#ff9a8a', say = (t, c = GOOD) => HUD.note(t, c);

  // ---------------------------------------------------------------- what's for sale. rate: euro a minute. bays: motors its shed holds
  const PROPS = [
    { id: 'caravan', name: 'THE CARAVAN', short: 'Caravan', price: 450, rate: 5, perk: 'A bed by the Foyle and a shed for one motor', ups: [{ id: 'awning', name: 'An awning', note: 'Lets it as a "chalet"', price: 220, rate: 4 }, { id: 'tub', name: 'A hot tub', note: 'It was a slurry tank. It\'s been hosed', price: 520, rate: 8 }], bed: 'Ye woke up in the caravan. It was rockin\'' },
    { id: 'icecream', name: 'THE ICE CREAM ROUND', short: 'Ice cream', price: 900, rate: 12, perk: 'The van\'s yours, parked and waitin\'', ups: [{ id: 'flake', name: 'Bigger flakes', note: 'Same price. Smaller cone', price: 320, rate: 6 }, { id: 'chime', name: 'A louder chime', note: 'They can hear it in Strabane', price: 640, rate: 10 }] },
    { id: 'chipper', name: 'THE CHIPPER', short: 'Chipper', price: 1800, rate: 22, perk: 'Free chips for life', ups: [{ id: 'fryer', name: 'A new fryer', note: 'The oul\' one was the original', price: 700, rate: 11 }, { id: 'neon', name: 'A neon sign', note: 'It says CHIPER. It was cheaper', price: 1200, rate: 17 }] },
    { id: 'bingo', name: 'THE BINGO HALL', short: 'Bingo hall', price: 2600, rate: 31, perk: 'Yer bingo stakes back, win or lose', ups: [{ id: 'cushions', name: 'Cushions', note: 'They\'ll sit for hours', price: 850, rate: 13 }, { id: 'jackpot', name: 'The National Jackpot', note: 'National meanin\' Carrigans', price: 1500, rate: 21 }] },
    { id: 'hughies', name: 'WEE HUGHIE\'S', short: 'Hughie\'s', price: 3500, rate: 38, perk: 'Free resprays, a third off parts and a shed for three', ups: [{ id: 'lift', name: 'A car lift', note: 'Till now it was a cousin', price: 1100, rate: 16 }, { id: 'nct', name: 'A test centre', note: 'Everything passes', price: 1900, rate: 25 }] },
    { id: 'pub', name: 'THE PUB', short: 'Pub', price: 4200, rate: 46, perk: 'Free pints and a bed up the stairs', ups: [{ id: 'music', name: 'Live music', note: 'Two lads and a drum machine', price: 1300, rate: 18 }, { id: 'garden', name: 'A beer garden', note: 'A bench and a gas heater', price: 2200, rate: 28 }], bed: 'Ye woke up over the pub, under a coat' },
    { id: 'quarry', name: 'THE QUARRY', short: 'Quarry', price: 5500, rate: 58, perk: 'The oul\' four by four, and Hughie pays a fifth more for exports', ups: [{ id: 'crusher', name: 'A bigger crusher', note: 'It crushes more', price: 1700, rate: 24 }, { id: 'nights', name: 'A night shift', note: 'Don\'t tell the hill', price: 2900, rate: 36 }] },
    { id: 'bighouse', name: 'THE BIG HOUSE', short: 'Big house', price: 12000, rate: 80, perk: 'Four poster bed, a shed for four, and notions', ups: [{ id: 'tours', name: 'Guided tours', note: '"This is where he keeps the biscuits"', price: 2600, rate: 38 }, { id: 'weddings', name: 'Weddings', note: 'Chicken or beef', price: 4800, rate: 64 }], bed: 'Ye woke up in the four poster like a lord' },
  ], propOf = id => PROPS.find(b => b.id === id);
  const SITES = [{ id: 'home', name: 'yer own shed', board: 'DEZZIE\'S SHED', cap: 3 }, { id: 'caravan', name: 'the lean-to at the caravan', board: 'CARAVAN PARKING', cap: 1 }, { id: 'hughies', name: 'Hughie\'s back shed', board: 'HUGHIE\'S BACK SHED', cap: 3 }, { id: 'bighouse', name: 'the coach house', board: 'THE COACH HOUSE', cap: 4 }];
  // vehicles: what they're called, what they're worth, and (where the model has no colours of its own to pick from) the paint to swap
  const V = { polo: ['Polo', 400], van: ['post van', 500], micra: ['Micra', 300], subaru: ['boy racer', 800], tractor: ['tractor', 700], corolla: ['Twin Cam', 900, '#a6e000'], hiace: ['builder\'s van', 600, '#e4e1d6'], landy: ['oul\' four by four', 750, '#5f7a56'], icecream: ['ice cream van', 800, '#ff8fbd'], hearse: ['hearse', 850, '#202127'], estate: ['estate', 380], jeep: ['crossover', 650], saloon: ['oul\' saloon', 220], pickup: ['pickup', 620], boxlorry: ['box lorry', 1100], tanker: ['milk tanker', 1050],
    beetle: ['Beetle', 950, '#8fc0dc'], valiant: ['big sedan', 1100, '#7a1a2c'], bakkie: ['bakkie', 650, '#eeece4'], kombi: ['camper', 1300, '#4f9fd2'], cortina: ['Cortina', 1000, '#d9a014'], honda50: ['oul\' fifty', 250], racer: ['crotch rocket', 1200], tourer: ['grand tourer', 950], vintage: ['combination', 1050], quad: ['farm quad', 500],
    ambulance: ['ambulance', 900], asu: ['big Garda jeep', 1400], lorry: ['army lorry', 1200], scooter: ['mobility scooter', 200], trolley: ['shopping trolley', 50] };
  const STOCK = { polo: '#ff6c00', van: '#13893a', micra: '#c58fd8', subaru: '#1d47c9', tractor: '#c8302a', honda50: '#6cc4ff', racer: '#ff3b5c', tourer: '#c9a36a', vintage: '#8a1f24', quad: '#c8302a', ambulance: '#f0d020', asu: '#f1f4f6', lorry: '#5a6242', scooter: '#b3271e', trolley: '#c9cdd0' }, SALES = ['quad', 'bakkie', 'tourer', 'beetle', 'cortina', 'vintage', 'valiant', 'racer', 'kombi'];
  const WANTED = [['micra', 'A Micra (one lady owner)', 60], ['van', 'A post van', 110], ['tractor', 'A tractor', 130], ['landy', 'An oul\' four by four', 140], ['hiace', 'A builder\'s van', 120], ['subaru', 'A boy racer', 160], ['corolla', 'A Twin Cam', 170], ['icecream', 'An ice cream van', 180], ['hearse', 'A hearse (empty)', 220], ['garda', 'A Garda car', 320]].map(([id, name, pay]) => ({ id, name, pay })), LOT = 1500;
  const PAINTS = [['Mass-goin\' silver', '#c3c9ce'], ['Undertaker black', '#1c1e22'], ['Post office green', '#1f7a3a'], ['Bingo pink', '#ff5fa8'], ['Holy blue', '#2b6fc0'], ['Tractor red', '#c02b2b'], ['Custard', '#f0c93a'], ['Cough mixture purple', '#7a4ab0'], ['Baler twine orange', '#f0761e'], ['Bathroom avocado', '#9db55a'], ['Wedding white', '#f3f1ea']];
  const HORNS = [['fanfare', 'The fanfare', 'Five notes. Clears the road', 60], ['cow', 'A cow', 'A real cow. It was recorded, not harmed', 45], ['donkey', 'A donkey', 'Ask for him by name', 45], ['ceili', 'The céilí', 'Eight bars of a reel and no brakes', 80], ['doorbell', 'A doorbell', 'They all get up to answer it', 50]];
  const FETCH = 25, WRECK = 90, RANKS = [[0, 'PENSIONER'], [4, 'NUISANCE'], [9, 'CHANCER'], [16, 'RASCAL OF THE PARISH'], [25, 'BAD EGG'], [35, 'TERROR OF THE TOWNLAND'], [47, 'HARD MAN OF ST JOHNSTON'], [60, 'BIG NOISE IN CARRIGANS'], [74, 'LORD OF THE LAGGAN'], [90, 'GODFATHER OF THE FOYLE']];

  // ---------------------------------------------------------------- his bit of the save
  const BLANK = { made: 0, spent: 0, bank: 0, tin: 0, bonds: 0, standing: 5, cover: 0, pocket: 0, played: 0, rank: 0, at: 0, props: {}, cars: [], polo: {}, exp: { done: [], round: 0 }, bills: [], outfits: [], lost: [], n: {}, T: { bill: 420, draw: 480, interest: 300, pension: 0 } };
  let d = R.slot('economy', BLANK);
  const owned = id => !!d.props[id], has = (id, up) => owned(id) && d.props[id].ups.includes(up), stat = k => { d.n[k] = (d.n[k] || 0) + 1; }, stand = n => { d.standing = clamp(d.standing + n, 0, 100); };
  const slow = () => d.bills.length > 2 ? 0.5 : 1, rate = b => (b.rate + b.ups.reduce((a, u) => a + (has(b.id, u.id) ? u.rate : 0), 0)) * slow(), cap = b => Math.round(rate(b) / slow() * 30), till = id => owned(id) ? d.props[id].till / cap(propOf(id)) : 0;
  const siteUse = id => id === 'home' || owned(id), inSite = id => d.cars.filter(e => e.site === id).length, siteOf = id => SITES.find(s => s.id === id), room = () => SITES.find(s => s.shed && siteUse(s.id) && inSite(s.id) < s.cap);
  const move = n => { save.money += n; R.keep(); };   // money changing pockets: neither earned nor spent
  R.on('money', n => { if (n > 0) d.made += n; else d.spent -= n; });

  // ---------------------------------------------------------------- where it all is
  const stands = makeStands(R, { owned, till, has, site: siteUse });
  { const near = (id, x, y) => P[id] ? [P[id].x / S, P[id].y / S] : [x, y], put = (id, name, q) => { if (q && !P[id]) P[id] = Object.assign({ id, name }, q); return q; };
    const hall = (() => { let b = null; for (const q of E.buildings) if (!q.shed && !q.church && !q.label && q.w * q.h > (b ? b.w * b.h : 0) && !q.odd && !E.VILLAGES.some(v => dist(v, q) < 1500) && (!E.STR || dist(q, E.VILLAGES[1]) < 14000) && R.inB(q.x, q.y)) b = q; return b ? [b.x / S, b.y / S] : R.at(0.55); })();
    if (!P.caravan) { const [x, y] = P.foyle ? near('foyle') : R.at(0.2), q = stands.space(x, y, 74, 58); if (q) { const f = Math.atan2(q.ry - q.y, q.rx - q.x); put('caravan', 'THE CARAVAN', Object.assign({}, q, { x: q.x + Math.cos(f) * 44, y: q.y + Math.sin(f) * 44 })); stands.addCaravan(q); } }
    if (!P.quarry) put('quarry', 'THE QUARRY', R.kerb(...R.at(0.63), 30)); if (!P.shop) { const b = E.STR && E.buildings.find(b => b.room === 'shop'); put('shop', 'THE SHOP', R.kerb(...(b ? [b.x / S, b.y / S] : near('post', 1127, -1212)), 26)); } if (!P.bighouse) put('bighouse', 'THE BIG HOUSE', R.kerb(...hall, 30)); if (!P.icecream) put('icecream', 'THE ICE CREAM ROUND', R.kerb(...near('health', -1040, 600), 24));
    const at = { hughies: 'garage' }; for (const s of SITES) { const p = P[at[s.id] || s.id]; if (p) { s.p = p; s.shed = stands.addShed(s.id, s.board, p.x / S, p.y / S, { home: '#5d7f62', caravan: '#7d8f9c', hughies: '#8a5a4a', bighouse: '#6c6a58' }[s.id]); } }
    for (const b of PROPS) { const p = P[at[b.id] || b.id]; if (!p) continue; b.p = p; b.q = R.kerb(p.x / S, p.y / S, 27, (x, y) => Math.hypot(x - p.x, y - p.y) > 150) || p; b.sign = stands.addSign(b); }
    for (const [id, kind] of [['icecream', 'icecream'], ['quarry', 'landy']]) { const b = propOf(id); if (b.q) { b.park = R.kerb(b.q.x / S, b.q.y / S, 21); b.kind = kind; } }
  }
  const signs = () => { for (const o of stands.signs) o.dirty = true; };

  // ---------------------------------------------------------------- vehicles that are his: { site, kind, garda, paint, up, hp, wreck }
  // up: { engine 0-3, tyres 0-2, plate 0-2, nitro 0/1, horn: id }: on the car as c.up, and in the save with it
  const out = new Map(), coming = new Set();   // entry → the car itself, while it's out of the shed. coming: the ones whose model's still on the way
  const isOut = e => out.has(e) || coming.has(e), fits = c => !c.boat && !c.air && (c.garda || !!R.SPEC[kindOf(c)] || !!E.vehById(kindOf(c)));   // (nobody's ever kept a fire engine)
  const kindOf = c => c.garda ? 'garda' : c.veh ? c.veh.id : c.type === 'hatch' ? c.shape || (c.look % 2 ? 'micra' : 'polo') : c.type, name = k => k === 'garda' ? 'Garda car' : (V[k] || ['motor'])[0], worth = k => k === 'garda' ? 1000 : (V[k] || [0, 300])[1], bikeish = c => !!c.bike || ['quad', 'vintage'].includes(kindOf(c));
  function tune(c) {   // what's been done to it, put on the car. (Getting into one takes `fx` off it, so this is done every time)
    const u = c.up; if (!u) return; const b = c.stock ||= { v: c.maxSpeed, a: c.accel }; c.maxSpeed = b.v * (1 + 0.05 * (u.engine || 0)); c.accel = b.a * (1 + 0.11 * (u.engine || 0));
    c.fx = u.tyres || u.nitro || u.horn ? { horn: u.horn ? 2 : 1, grip: 1 + 0.13 * (u.tyres || 0), boost_cap: u.nitro ? 1.6 : 1, boost_power: u.nitro ? 1.3 : 1 } : null;
  }
  async function make(e, x, y, a, o = {}) {   // the car for an entry, wherever it's wanted
    const k = e.garda ? 'polo' : e.kind, run = go; if (!R.SPEC[k]) { coming.add(e); try { await E.loadVeh(E.vehById(k).model); } finally { coming.delete(e); } } if (run !== go || !E.CTB[R.SPEC[k] ? k : E.vehById(k).model]) return null;
    const c = R.spawn(k, x, y, a, Object.assign({ paint: e.paint || undefined, name: 'yer ' + name(e.garda ? 'garda' : k) }, e.garda ? { paint: '#f1f4f6', garda: true, maxSpeed: 680, accel: 300, turn: 2.2, mass: 1.25 } : {}, o));
    if (c) { c.up = e.up ||= {}; c.entry = e; c.mine = c.keep = true; c.hp = e.hp || 100; tune(c); out.set(e, c); } return c;
  }
  const letGo = e => { const c = out.get(e); out.delete(e); if (c) { c.entry = null; c.keep = c.mine = false; } };
  function store(c, s) {   // driven in through the door
    const e = c.entry; if (e) { e.site = s.id; e.hp = Math.max(40, Math.round(c.hp)); out.delete(e); } else d.cars.push({ site: s.id, kind: c.garda ? 'polo' : kindOf(c), garda: !!c.garda, paint: c.garda ? null : c.paint || null, up: c.up || {}, hp: Math.max(40, Math.round(c.hp)) });
    R.leave(true); R.scrap(c); const [x, y] = s.shed.mouth; R.moveTo(x, y, s.shed.f); s.shed.hold = 0.5; sfx('ok', { g: 0.6 }); say(`In she goes. ${inSite(s.id)} of ${s.cap} in ${s.name}`); if (!e) stat('stored'); R.keep();
  }
  async function takeOut(e, s) {
    if (isOut(e)) return; const [x, y] = s.shed.in; s.shed.hold = 6; const c = await make(e, x, y, s.shed.f); if (!c) { say('It won\'t start. Try again in a minute', BAD); return; } c.fresh = s; sfx('ok', { g: 0.5 }); if (R.onFoot() && !R.down && !R.inside && dist(R.foot, c) < 200) { R.enter(c); E.VIEWS[0].yaw = null; }
  }
  // sent for: a young fella drives it to wherever he is
  async function fetch(e) {
    if (isOut(e) || e.wreck) return; if (save.money < FETCH) { say('He wants €' + FETCH + ' for the petrol', BAD); return; } const i = R.offstage(900, 2000, 90); if (i < 0) { say('Nobody\'s answerin\'. Try again', BAD); return; }
    const c = await make(e, 0, 0, 0, { driver: undefined }); if (!c) return; R.earn(-FETCH); R.putOnRoad(c, i); c.locked = true; c.T = 0; c.ai = chauffeur; say(`"Right ye be. I'll bring the ${name(e.garda ? 'garda' : e.kind)} round."`);
  }
  function chauffeur(c, dt) {
    const h = R.here(), D = dist(c, h); c.T += dt; const park = () => { c.ai = null; c.locked = false; c.driver = 'nobody'; c.way = null; c.dodge = 0; R.fit(c); if (!R.down) say(`Yer ${name(kindOf(c))}'s here. He's away home on the bus`); sfx('horn_polo', { x: c.x, y: c.y, g: 0.6 }); };
    if (c.T > 55 || c.hp < 15) { if (c.T > 90 || !R.seenByCam(c.x, c.y)) { const i = R.graph.nearest(h.x, h.y); R.putOnRoad(c, i); c.hp = Math.max(c.hp, 40); park(); } }
    if (!c.ai) return { up: false, down: false, steer: 0, hand: true, boost: false }; if (D < 210) { if (Math.abs(c.speed) < 14) park(); return { up: false, down: c.speed > 8, steer: 0, hand: false, boost: false }; }
    c.pathT = (c.pathT || 0) - dt; if (c.pathT <= 0) { c.pathT = 1.6; const p = R.graph.path(R.graph.nearest(c.x, c.y), R.graph.nearest(h.x, h.y)); if (p.length > 1) c.way = p; } if (!c.way || c.way.length < 2) c.way = [R.graph.nearest(c.x, c.y), R.ND[R.graph.nearest(c.x, c.y)].to[0]];
    if (c.back > 0) { c.back -= dt; return { up: false, down: true, steer: c.backS, hand: false, boost: false }; } const f = R.follow(c, false), [gap, what] = R.ahead(c, 60 + c.speed * 0.4); let v = 360 * (1 - 0.6 * Math.min(1, f.bend * 1.15)); if (what) v = Math.min(v, Math.max(50, gap * 2)); c.dodge = E.lerp(c.dodge || 0, what ? 50 : 0, Math.min(1, dt * 3)); if (f.left < 60) v = 0;
    if (Math.abs(c.speed) < 12) { c.stuck = (c.stuck || 0) + dt; if (c.stuck > 1.4) { c.stuck = 0; c.back = 0.9; c.backS = -Math.sign(f.steer || 1); if (f.left < 60) park(); } } else c.stuck = 0; return { up: c.speed < v, down: c.speed > v + 30, steer: f.steer, hand: false, boost: false };
  }
  // paint for the ones that only come in one colour: their own material again, with that colour swapped for his
  function repaint(c, v) {
    const from = V[kindOf(c)]?.[2]; c.seenBy = v; if (!from || !c.paint || c.dead) return; const made = new Map();
    v.G.traverse(o => { const m = o.material; if (!m || Array.isArray(m) || !m.customProgramCacheKey || !String(m.customProgramCacheKey()).startsWith('dezzie-car')) return; let q = made.get(m); if (!q) { q = m.clone(); q.userData = Object.assign({}, m.userData, { dz: true }); q.userData.tail = m.userData.tail; q.onBeforeCompile = (sh, r) => { m.onBeforeCompile(sh, r); sh.uniforms.uFrom = { value: new R.THREE.Color(from) }; sh.uniforms.uTo = { value: new R.THREE.Color(c.paint) }; }; q.customProgramCacheKey = () => m.customProgramCacheKey(); made.set(m, q); } o.material = q; });
  }

  // ---------------------------------------------------------------- menus: a list of things to do, and a way back
  const M = (title, sub, items) => { R.menu.show({ title, sub, items }); }, back = (label, run) => ({ label: '‹ ' + label, run }), note = (t, c) => () => { say(t, c); };
  const eat = (h, t, c) => { R.hp = Math.min(100, R.hp + h); if (R.wind < 1) R.wind = 1; R.synth({ noise: true, f0: 2400, f1: 900, t: 0.12, g: 0.12 }); R.synth({ noise: true, f0: 2000, f1: 800, t: 0.12, g: 0.12, at: 0.2 }); if (t) say(t, c); };
  let curry = 0, drunk = 0, drunkT = 0, blackT = 0, loose = null, loose3 = null, tip = null, seek = null, routeTo = null;

  const chipper = () => { const own = owned('chipper'), k = p => own ? 0 : p, f = (label, note, price, h, t, more) => ({ label, note: `${note}  (+${h} health)`, price: k(price), run: () => { stat('chips'); eat(h, t); if (more) more(); } });
    M('THE CHIPPER', own ? 'Yer own chipper. Mairead: "Boss! The usual?"' : 'Mairead: "What\'ll it be, Dezzie? And don\'t say credit."', () => [
      f('A pickled egg', 'From the jar. The jar\'s older than Mairead', 1, 5, 'It squeaked.'), f('Mushy peas', 'In a cup. With a fork, for some reason', 3, 15, 'Very green.'), f('Battered sausage', 'Hot as the sun in the middle', 4, 25, 'Ow. Ow. Lovely. Ow.'), f('A bag of chips', 'Salt and vinegar', 6, 45, 'Salt and vinegar? Of course.'),
      f('Garlic cheese chip', 'The wife\'s not to know', 9, 70, 'Ye\'ll be sleepin\' in the shed.'), f('Fish supper', 'Cod, or its cousin', 11, 100, 'Now ye\'re talkin\'.'),
      f('CURRY CHIP', 'Extra hot. Ye\'ll run like a young fella for 45 seconds', 10, 40, 'HOLY GOD. RUN!', () => { curry = 45; R.synth({ type: 'sawtooth', f0: 200, f1: 900, t: 0.5, g: 0.1 }); }),
      { label: 'A bag for yer pocket', note: d.pocket >= 5 ? 'Yer pockets are full of chips' : `Eat it when ye need it: B, or from yer book (J). Ye have ${d.pocket} of 5`, price: k(8), off: d.pocket >= 5, run: () => { d.pocket++; stat('chips'); say('Chips in the pocket. Ye\'ll regret that'); R.keep(); } }]); };
  function eatPocket() { if (!d.pocket || R.down) return false; if (R.hp > 98) { say('Ye\'re full to the neck'); return true; } d.pocket--; eat(50, `Cold chips out of a coat pocket. Heaven. (${d.pocket} left)`); if (R.onFoot()) R.puff(R.foot.x, R.foot.y, 5, '#ffd84a', 40, 3, 0.6, 60, 'puff', 24); R.keep(); return true; }

  const dabber = () => { const h = R.here(); return R.TAPES.filter(t => !save.tapes.includes(t.id)).sort((a, b) => dist(a, h) - dist(b, h))[0]; };
  function gossip() {   // something true that he didn't know, and a mark on the map to go with it
    const l = [], t = dabber(), w = WANTED.find(w => !d.exp.done.includes(w.id) && find(w.id)), b = PROPS.filter(b => !owned(b.id) && b.q).sort((a, b) => a.price - b.price)[0];
    if (t && !(tip && tip.dab)) l.push(() => { tip = { x: t.x, y: t.y, name: 'A BINGO DABBER?', dab: t.id }; return '"Somebody seen one o\' yer dabbers lyin\' about. I\'ve marked it on yer map."'; });
    if (!loose) l.push(() => { hide(); return '"A fella dropped a bag o\' money and he\'s too embarrassed to go back for it."'; }, () => { hide(); return '"Packie buried his savin\'s and forgot where. I didn\'t forget."'; });
    if (w) l.push(() => { seek = w.id; return `"Hughie has a boy in foreign parts mad for ${w.name.toLowerCase()}. I know where there's one sittin'."`; });
    if (b && b.id !== routeTo) l.push(() => { routeTo = b.id; return `"They say ${b.name.toLowerCase()} is goin' for €${b.price}. ${b.perk}."`; });
    return l.length ? pick(l)() : '"I\'ve nothin\' for ye. Ye know more than I do now."';
  }
  function hide() { const h = R.here(); for (let k = 0; k < 40; k++) { const i = R.graph.any(), n = R.ND[i], D = dist(n, h); if (D < 900 || D > 3600) continue; const q = R.kerb(n.x / S, n.y / S, 44); if (q) { loose = { x: q.x, y: q.y, n: rnd(8, 20) * 10, name: 'SOMEBODY\'S MONEY' }; return; } } }
  const sup = n => { stat('pints'); drunk += n; drunkT = 40; if (drunk < 7 || blackT > 0) return false; blackT = 1.6; R.menu.close(); HUD.card('OH DEAR', 'That was one too many', '#ffd400', 2.4); return true; }, sober = () => { drunk = 0; R.interiors?.sway?.(-9); };
  R.on('pint', () => sup(1));   // (the musicians stood him one)
  const pub = () => { const own = owned('pub'), k = p => own ? 0 : p, drink = (n, what) => { R.synth({ type: 'sine', f0: 240, f1: 520, t: 0.35, g: 0.12 }); if (R.inside) R.me.pose = 'drink'; R.interiors?.sway?.(0.16 * n); if (!sup(n)) say(what); };
    M('THE PUB', own ? 'Yer own pub. The regulars are bein\' very nice to ye.' : '"Dezzie. Ye still owe for the Christmas o\' 1987."', () => [
      { label: 'A pint', note: 'Dutch courage: ye feel a third less o\' what hits ye. Ye steer a third worse as well', price: k(6), run: () => drink(1, pick(['Grand drop.', 'That didn\'t touch the sides.', 'One more won\'t hurt.'])) }, { label: 'A hot whiskey', note: 'Cloves, lemon, +25 health and legs like jelly', price: k(8), run: () => { R.hp = Math.min(100, R.hp + 25); drink(1.8, 'It\'s medicinal.'); } }, { label: 'A pot of tea', note: 'Sobers ye up', price: k(3), run: () => { sober(); eat(8, 'Sober as a priest. Soberer.'); } }, { label: 'Crisps and a toastie', note: '+30 health', price: k(7), run: () => { stat('toasties'); eat(30, 'The roof\'s off yer mouth.'); } },
      { label: 'What\'s the news?', note: 'Buy the corner stool a half, and listen', price: 10, run: () => { say(gossip(), '#ffe9a0'); R.keep(); } },
      { label: 'A round for the regulars', note: d.cover >= 3 ? 'They\'ll already swear to anything ye like' : `They'll swear ye were here all night: the next first star's forgiven (${d.cover} of 3 saved up)`, price: 40, off: d.cover >= 3, run: () => { d.cover++; stand(6); stat('rounds'); sfx('cheer', { g: 0.6 }); say('"DEZZIE RODGERS, EVERYBODY!"', '#ffe9a0'); R.keep(); } },
      { label: 'A game of darts', note: 'For money, against somebody', run: () => dartsMenu() }]); };
  const dartsMenu = () => M('THE DARTBOARD', `Three goes of three. Highest score takes it.${drunk > 1 ? '\nThe board\'s movin\' more than it should be.' : ''}`, () => [['Big Packie', 26, 10, 'Throws like he\'s feedin\' hens'], ['Bridie', 38, 25, 'Bifocals. Deadly'], ['The priest', 50, 60, 'Has help'], ['Dead-Eye Assumpta', 62, 150, 'County champion, 1974 to date']].map(([n, avg, stake, t]) => ({ label: n, note: `${t}. Win and ye get €${stake * 2}`, price: stake, run: () => { R.menu.close(); games.darts(stake, { name: n, avg }, (won, me, them, quit) => { if (won) { R.earn(stake * 2); stat('darts'); stand(1); } say(won ? `${n} pays up. €${stake * 2}` : quit ? 'Ye walked away. So did yer money' : me === them ? 'A draw. Ye get yer stake back' : `${me} to ${them}. ${n} says nothin', loudly`, won ? GOOD : BAD); if (!won && !quit && me === them) R.earn(stake); }); } })));

  const armour = (label, t, price, n, w) => ({ label, note: `${t}  (+${n} padding)`, price, off: R.armour > 99, run: () => { R.armour = R.armour + n; say(w); sfx('ok', { g: 0.5 }); } });
  const shop = () => M('THE SHOP', '"Are ye buyin\' or are ye warmin\' yerself, Dezzie?"', () => [
    { label: 'A pan loaf and ham', note: '+35 health', price: 5, run: () => eat(35, 'A sandwich the size of a hymn book.') }, { label: 'A litre of milk', note: 'Straight from the carton. +20 health', price: 2, run: () => eat(20, 'Ye\'ve a moustache.') }, { label: 'A packet of ginger nuts', note: 'The good ones. +12 health', price: 2, run: () => eat(12, 'Ye dunked them in the milk.') },
    armour('A hot water bottle', 'Down the front of the jumper', 20, 30, 'Warm AND bulletproof. Well, hurl-proof.'), armour('A body warmer', 'Quilted. There\'s a mart programme in the pocket', 45, 60, 'Ye\'re as broad as ye\'re long.'), armour('The lid of a biscuit tin', 'Strapped on with baler twine', 80, 100, 'Clang. Lovely.'),
    { label: 'A scratch card', note: 'The Parish Hall Roof Fund. Top prize €500', price: 5, run: () => { stat('cards'); const r = Math.random(), n = r < 0.003 ? 500 : r < 0.03 ? 50 : r < 0.12 ? 10 : r < 0.3 ? 5 : 0; if (n) { R.earn(n); say(`€${n}! Ye're buyin'!`); if (n > 40) sfx('cheer'); } else say(pick(['Nothin\'. The roof thanks ye.', 'Two bells and a sheep. Nothin\'.', 'Ye scratched it too hard.']), '#ddd'); } },
    { label: 'Have a look at the clothes', note: 'Down the back, past the wellies', run: () => clothes() }]);
  const hasOutfit = o => !o.price || d.outfits.includes(o.id), wear = o => { R.moves.wear?.(o.id); say(`${o.name}. ${pick(['Very smart.', 'Ye\'d hardly know ye.', 'The priest will faint.', 'It takes years off ye. Two.'])}`); };
  const clothes = () => { const O = R.moves?.OUTFITS; if (!O) { M('THE CLOTHES RAIL', 'One cardigan. It\'s the one ye\'re wearin\'.\n"The new stock\'s comin\' Thursday."', []); return; } M('THE CLOTHES RAIL', '"There\'s a mirror. Mind it, it\'s honest."', () => O.map(o => hasOutfit(o) ? { label: o.name, note: 'Ye own it. ' + (o.note || ''), on: R.moves.wearing?.() === o.id, run: () => wear(o) } : { label: o.name, note: o.note, price: o.price, run: () => { d.outfits.push(o.id); wear(o); R.keep(); } })); };
  const wardrobe = () => { const O = (R.moves?.OUTFITS || []).filter(hasOutfit); M('THE WARDROBE', O.length > 1 ? 'Mothballs and good intentions.' : 'The one cardigan. The shop has more.', () => O.map(o => ({ label: o.name, note: o.note, on: R.moves.wearing?.() === o.id, run: () => wear(o) }))); };

  // the parcels nobody collected: that's where the daft weapons come from
  const full = w => !!w.most && R.combat.ammo?.(w.id) >= w.most;
  const parcels = () => { const W = (R.combat?.WEAPONS || []).filter(w => w.price > 0); M('UNDELIVERED PARCELS', 'Nuala lifts a flap in the counter. "Somebody ordered these and never came for them. Ye didn\'t get them from me."', () => [...W.map(w => { const h = R.combat.has?.(w.id); return h && !w.ammo ? { label: w.name, note: 'Ye have one', off: true } : { label: h ? `More for the ${w.name.toLowerCase()}` : w.name, note: h ? full(w) ? 'Ye can\'t carry any more' : `${w.ammo} more` : w.note + (w.ammo ? ` (with ${w.ammo})` : ''), off: h && full(w), price: h ? w.ammoPrice || w.price : w.price, run: () => { R.combat.give(w.id, w.ammo); say(h ? 'Topped up.' : `${w.name}. Fragile, this way up.`); sfx('ok', { g: 0.5 }); } }; }),
    { label: 'A mystery parcel', note: 'No address. Somethin\'s movin\' in it', price: 15, run: () => { stat('parcels'); const w = pick(W); pick([() => { R.earn(rnd(3, 9) * 5); say('Somebody\'s birthday money! Happy birthday, Dezzie'); }, () => { R.armour = R.armour + 50; say('A goose-down gilet. Ye put it on'); }, () => { d.bonds++; say('A prize bond, stuck to the lid of a biscuit tin'); }, () => say('A brick. Signed for.', '#ddd'), () => say('Forty-eight left-footed slippers.', '#ddd'), () => { eat(60, 'A fruit cake from Boston, 1996. Still moist'); }, () => { if (!w) { R.earn(20); return; } R.combat.give(w.id, w.ammo); say(`${w.name}! Well now.`); }])(); R.keep(); } }, back('Back to the counter', () => post())]); };
  const cashIn = (title, who, key, keep2) => M(title, who, () => { const c = save.money, b = d[key], amts = [50, 200, 1000].filter(n => n < c), outs = [50, 200, 1000].filter(n => n < b), go = n => () => { d[key] += n; move(-n); sfx('ok', { g: 0.4 }); }; return [{ label: `In it: €${b}`, note: `In yer pocket: €${c}`, off: true }, ...amts.map(n => ({ label: `Put in €${n}`, run: go(n) })), { label: `Put in the lot (€${c})`, off: !c, run: go(c) }, ...outs.map(n => ({ label: `Take out €${n}`, run: go(-n) })), { label: `Take out the lot (€${b})`, off: !b, run: go(-b) }, back('Back', keep2)]; });
  const post = () => M('CARRIGANS POST OFFICE', 'Nuala: "Next! ...Oh. It\'s you."', () => { const owe = d.bills.reduce((a, b) => a + b.n, 0); return [
    { label: 'Collect yer pension', note: !R.story.done('pension') ? 'Not till ye\'ve seen what\'s left of it' : d.T.pension > 0 ? `Not due for another ${Math.ceil(d.T.pension / 60)} minutes` : 'All €25 of it', off: !R.story.done('pension') || d.T.pension > 0, run: () => { d.T.pension = 900; R.earn(25); } },
    { label: 'The savin\'s book', note: `€${d.bank} in it. 2% interest every five minutes, and the guards can't touch it`, run: () => cashIn('THE SAVIN\'S BOOK', '"Two per cent. It\'s robbery, but it\'s OUR robbery."', 'bank', post) },
    { label: d.bills.length ? `Pay the bills (${d.bills.length})` : 'No bills', note: d.bills.length ? d.bills.map(b => `${b.what} €${b.n}`).join(', ') + (d.bills.length > 2 ? '. Yer businesses are at half pace till it\'s paid' : '') : 'Enjoy it while it lasts', price: owe || 0, off: !d.bills.length, run: () => { d.bills = []; stand(4); say('All paid up. Ye feel lighter'); R.keep(); } },
    { label: 'A prize bond', note: `Ye have ${d.bonds}. A draw every eight minutes: €25, €250, or the big one, €5000`, price: 20, off: d.bonds >= 50, run: () => { d.bonds++; say(`Bond number ${1000 + d.bonds * 37}. That's a lucky one`); R.keep(); } }, d.bonds ? { label: 'Cash in a bond', note: 'Yer €20 back', run: () => { d.bonds--; move(20); say('€20 back'); } } : null,
    { label: 'Undelivered parcels...', note: 'She looks both ways first', run: () => parcels() }]; });

  const station = () => { const C = [0, 60, 150, 320, 650, 1100]; M('GARDA STATION', R.stars ? 'The sergeant: "Well, if it isn\'t himself. Is that a tin of biscuits, or are ye just pleased to see me?"' : 'The sergeant: "We were just talkin\' about ye, Dezzie."', () => [
    { label: R.stars ? `Biscuits for the lads (${R.stars} star${R.stars > 1 ? 's' : ''})` : 'Ye\'re not wanted for anything', note: R.stars ? 'And we\'ll say no more about it' : 'Don\'t look so proud', price: C[R.stars], off: !R.stars, run: () => { R.clearHeat('"Off ye go. And wipe yer feet."'); stat('bribes'); } },
    d.lost.length && R.combat?.give ? { label: 'Lost property', note: d.lost.map(id => R.combat.WEAPONS.find(w => w.id === id)?.name).filter(Boolean).join(', '), price: 30 + 20 * d.lost.length, run: () => { for (const id of d.lost) R.combat.give(id, Math.ceil((R.combat.WEAPONS.find(w => w.id === id)?.ammo || 0) / 2)); d.lost = []; say('"Sign here. And here. And don\'t."'); R.keep(); } } : null,
    { label: 'Have a look at yer record', note: 'There\'s a drawer just for ye', run: () => M('RODGERS, D. (84)', `Known as: ${progress().title}\nLifted: ${save.lifted} times\nPeople floored: ${save.knocked}\nPints taken: ${d.n.pints || 0}\nMotors sent abroad: ${d.n.exports || 0} (alleged)\nBiscuits bought for this station: ${d.n.bribes || 0} tins\nStanding in the parish: ${d.standing} out of 100\n\nRemarks: "${pick(['Claims the car was like that.', 'Says he\'s eighty-four. Runs like he\'s sixty.', 'Asked for a solicitor, then asked was there tea.', 'Wouldn\'t give his name. We all know his name.'])}"`, [back('Give it back', () => station())]) }]); };
  const bingo = () => M('THE BINGO HALL', `Quick bingo: twelve numbers, twenty-four balls. Dab yer own when they're called. A line pays one and a half times yer stake, a full house four.${owned('bingo') ? '\nIt\'s yer hall: ye get yer stake back.' : ''}`, () => [5, 20, 50, 100, 250].map(n => ({ label: `A card for €${n}`, note: `Line €${Math.round(n * 1.5)}, full house €${n * 4}`, price: n, run: () => { R.menu.close(); games.bingo(n, (won, who) => { if (owned('bingo')) R.earn(n); say(won ? `Ye're up €${won}` : who === 'nobody' ? 'Nobody won. That\'s a first' : `${who} takes the pot. Next time`, won ? GOOD : '#ddd'); }); } })));

  const sleep = () => { if (R.stars) { say('Ye can\'t sleep with thon siren', BAD); return; } R.hp = 100; R.wind = 1; sober(); R.clock2?.skip?.(8); HUD.card('EIGHT HOURS LATER', 'Ye slept like a baby. Up every two hours', '#cfe6ff', 3); d.T.pension = Math.max(0, d.T.pension - 300); R.keep(); return true; };
  const tin = () => cashIn('THE BISCUIT TIN', 'Under the floorboard, under the rug, under the dog. Nobody can fine ye for what they can\'t find.', 'tin', home);
  const home = () => M('HOME', 'The kettle\'s never cold.', () => [{ label: 'Lie down for eight hours', note: 'Full health, and the game\'s saved', run: sleep }, { label: 'The wardrobe', run: () => wardrobe() }, { label: 'The biscuit tin', note: `€${d.tin} in it, safe from the guards`, run: () => tin() }, { label: 'Read yer book', note: 'What ye own and how ye\'re doin\'', run: () => { R.menu.close(); book.open(); } }]);

  // ---------------------------------------------------------------- Wee Hughie's
  let lastCar = null; const cut = p => owned('hughies') ? Math.round(p * 0.65 / 5) * 5 : p, HP = () => P.garage, polo = c => c.own;
  const inBay = () => { const g = HP(), ok = c => c && !c.scrapped && !c.dead && !c.ai && !c.copOn && dist(c, g) < 330; if (ok(R.car)) return R.car; if (R.car) return null; if (ok(lastCar)) return lastCar; return G.cars.filter(c => ok(c) && (c.mine || c.stolen)).sort((a, b) => dist(a, g) - dist(b, g))[0] || null; };
  const book2 = c => { if (c.entry) { c.entry.paint = c.garda ? null : c.paint; c.entry.up = c.up; } else if (polo(c)) { d.polo.paint = c.paint; d.polo.up = c.up; } R.keep(); }, seen = c => R.officers.some(o => !o.gone && dist(o, c) < 300) || G.cars.some(o => o.copOn && !o.dead && dist(o, c) < 300);
  function colour(c, col) { if (!c.garda && !bikeish(c)) { c.paint = col; R.fit(c); } R.puff(c.x, c.y, 26, col, 90, 12, 1.2, -30, 'puff', 20); R.synth({ noise: true, filter: 'highpass', f0: 3000, f1: 5000, t: 0.6, g: 0.15 }); c.stolen = c.stolen || !c.mine; if (R.stars) R.clearHeat(); book2(c); }
  const mend = c => { c.hp = 100; c.fuse = undefined; c.warned = false; R.fit(c); };
  // pulling in with the guards after him: no chat, any colour, straight out the other side
  function spray(c) { sprayT = 6; if (!owned('hughies')) R.earn(-50); mend(c); colour(c, pick(PAINTS.filter(p => p[1] !== c.paint))[1]); sfx('ok'); say('Wee Hughie: "Never seen ye."'); }
  let sprayT = 0;
  const find = id => G.cars.filter(c => !c.dead && !c.scrapped && !c.mine && !c.story && !c.copOn && kindOf(c) === id && !(c.sunk > 0)).sort((a, b) => dist(a, R.here()) - dist(b, R.here()))[0];
  function ship(c, w) {
    const n = Math.round(w.pay * (owned('quarry') ? 1.2 : 1) * (c.hp < 60 ? 0.7 : 1)), h = c.home; if (R.car === c) R.leave(true); if (c === lastCar) lastCar = null; if (h) gone.push({ kind: c.garda ? 'garda' : kindOf(c), home: h, t: 240 }); R.puff(c.x, c.y, 20, '#c9c0a8', 90, 12, 1, -20, 'puff', 14); R.scrap(c); d.exp.done.push(w.id); stat('exports'); if (seek === w.id) seek = null; R.earn(n); say(`"${w.name}. Grand. She'll be in ${pick(['Lagos', 'Lithuania', 'the Isle of Man', 'Cyprus', 'Leitrim'])} by Friday." +€${n}`);
    if (d.exp.done.length === WANTED.length) { const lot = d.exp.round ? LOT / 2 : LOT; d.exp.round++; d.exp.done = []; R.earn(lot); HUD.card('THE FULL BOATLOAD', `€${lot} for the lot, and there's another boat comin'`, '#ffd400', 5); sfx('cheer'); } R.keep();
  }
  const gone = [];   // what he's exported from outside people's houses: they get another one in the end
  const exportsMenu = () => M('THE EXPORT LIST', `"I've a man with a boat." Ten motors, cash for each, €${d.exp.round ? LOT / 2 : LOT} on top for the lot. Leave any one of them in to me here. Pick one to have it marked on yer map.`, () => [...WANTED.map(w => { const done = d.exp.done.includes(w.id), at = !done && find(w.id); return { label: w.name, note: done ? 'Away on the boat' : `€${Math.round(w.pay * (owned('quarry') ? 1.2 : 1))}${w.id === 'garda' ? '. They park one outside the station. Good luck' : at ? '. There\'s one about ' + Math.max(50, Math.round(dist(at, R.here()) / S / 50) * 50) + ' m away' : '. None about the day'}`, on: done || seek === w.id, off: done || !at, run: () => { seek = seek === w.id ? null : w.id; } }; }), back('Back to Hughie', () => hughie())]);
  const LV = { engine: ['Engine', ['A good clean', 'Twin carburettors', 'Somethin\' out of a helicopter'], [150, 380, 750], 'Faster, and quicker to get there'], tyres: ['Tyres', ['Four that match', 'Rally tyres off a man in Raphoe'], [120, 320], 'Holds the road'], plate: ['Plating', ['Roofin\' tin', 'The door of a safe'], [180, 450], 'Takes the knocks'], nitro: ['The good petrol', ['Out of a blue drum'], [420], 'Boost goes further and lasts longer'] };
  const parts = c => M('PARTS', `For ${c.name}. ${c.entry || polo(c) ? 'It\'s yers, so they\'re on it for good.' : 'Mind, it isn\'t yers: put it in a shed if ye want to keep them.'}`, () => { const u = c.up ||= {}; return [...Object.entries(LV).map(([k, [n, names, prices, t]]) => { const l = u[k] || 0, max = l >= names.length; return { label: max ? `${n}: ${names[l - 1]}` : `${n}: ${names[l]}`, note: `${t}. ${l ? `Fitted ${l} of ${names.length}` : 'As she came'}`, on: max, off: max, price: max ? 0 : cut(prices[l]), run: () => { u[k] = l + 1; tune(c); book2(c); sfx('ok'); R.synth({ type: 'square', f0: 90, f1: 60, t: 0.25, g: 0.1 }); say('"Don\'t tell the insurance."'); } }; }), { label: 'Horns...', note: u.horn ? HORNS.find(h => h[0] === u.horn)[1] : 'The one she came with', run: () => horns(c) }, back('Back to Hughie', () => hughie())]; });
  const horns = c => M('HORNS', 'Try before ye buy. Everybody else has to.', () => { const u = c.up ||= {}; return [...HORNS.map(([id, n, t, p]) => ({ label: n, note: t, on: u.horn === id, price: u.horn === id ? 0 : cut(p), run: () => { u.horn = id; tune(c); book2(c); toot(id); } })), u.horn ? { label: 'Put the oul\' one back', run: () => { delete u.horn; tune(c); book2(c); } } : null, back('Back to parts', () => parts(c))]; });
  const respray = c => M('A RESPRAY', bikeish(c) ? '"I don\'t do bikes. It comes off on yer trousers."' : '"What colour? And don\'t say the same."', () => [...(bikeish(c) || c.garda ? [] : PAINTS.map(([n, col]) => ({ label: n, on: c.paint === col, price: owned('hughies') ? 0 : 50, off: c.paint === col, run: () => { colour(c, col); say('"Mind, it\'s wet."'); } }))), back('Back to Hughie', () => hughie())]);
  const showroom = () => { const s = room(); M('MOTORS FOR SALE', s ? `"All of them legal. Near enough." He'll leave it in ${s.name} for ye.` : 'Yer sheds are full. Sell somethin\', or buy somewhere with a shed.', () => [...SALES.map(k => ({ label: 'The ' + name(k), note: E.vehById(k)?.blurb, price: V[k][1], off: !room(), run: () => { const s = room(); d.cars.push({ site: s.id, kind: k, paint: null, up: {}, hp: 100 }); stat('bought'); say(`It's in ${s.name}. Mind the clutch.`); R.keep(); } })), back('Back to Hughie', () => hughie())]); };
  const hughie = () => { M('WEE HUGHIE\'S', () => { const c = inBay(); return c ? `Lookin' at: ${c.name}` : '"Bring me somethin\' to look at, Dezzie. I can\'t spray a man."'; }, () => {
    const c = inBay(), w = c && !c.mine && !c.story && WANTED.find(w => w.id === kindOf(c) && !d.exp.done.includes(w.id)), rims = c && c.flat ? c.flat.filter(Boolean).length : 0, fix = c && (c.hp < 98 || rims) ? cut(Math.max(10, Math.round((100 - c.hp) * 1.2) + rims * 10)) : 0;
    return [w ? { label: `Put ${c.name} on the boat`, note: `It's on the list. €${Math.round(w.pay * (owned('quarry') ? 1.2 : 1) * (c.hp < 60 ? 0.7 : 1))} in yer hand${c.hp < 60 ? ' (he\'d give more if ye hadn\'t bate it)' : ''}`, run: () => { ship(c, w); } } : null,
      c && R.stars ? { label: 'Quick, before they see me', note: seen(c) ? 'Not with the guards lookin\' at me!' : 'Any colour, and the guards forget ye', price: owned('hughies') ? 0 : 50, off: seen(c), run: () => { mend(c); colour(c, pick(PAINTS)[1]); say('Wee Hughie: "Never seen ye."'); } } : null,
      { label: 'Fix it up', note: fix ? `She's at ${Math.round(Math.max(0, c.hp))}%${rims ? `, and ${rims > 1 ? rims + ' tyres' : 'a tyre'} down` : ''}` : 'Nothin\' wrong with it', price: fix, off: !fix, run: () => { mend(c); sfx('ok'); say('"Good as new. New-ish."'); } }, { label: 'A respray...', note: 'Any colour ye like', off: !c, run: () => respray(c) }, { label: 'Parts...', note: 'Engine, tyres, plating, horns', off: !c || !!c.boat || !!c.air, run: () => parts(c) }, { label: 'The export list...', note: `${d.exp.done.length} of ${WANTED.length} on the boat`, run: () => exportsMenu() }, { label: 'Motors for sale...', note: 'Left in to yer shed', run: () => showroom() }, R.gore ? { label: 'The back room...', note: 'Shut the door behind ye', run: () => R.gore.backRoom(M, back, () => hughie()) } : null]; }); };

  // ---------------------------------------------------------------- the sheds and the signs
  const shedMenu = s => M(s.board, `${inSite(s.id)} of ${s.cap} in it. Drive a motor in through the door to keep it.`, () => d.cars.filter(e => e.site === s.id).map(e => { const n = name(e.garda ? 'garda' : e.kind), u = Object.values(e.up || {}).filter(Boolean).length; return { label: 'Yer ' + n, note: isOut(e) ? 'It\'s out' : e.wreck ? `A wreck. €${WRECK} to have her put right` : `${Math.round(e.hp || 100)}%${u ? `, ${u} thing${u > 1 ? 's' : ''} done to it` : ''}`, off: isOut(e), run: () => M('YER ' + n.toUpperCase(), e.wreck ? '"I\'ve seen worse. Not often."' : 'She\'s dry, anyway.', [e.wreck ? { label: 'Have her put right', price: WRECK, run: () => { e.wreck = false; e.hp = 100; R.keep(); shedMenu(s); } } : { label: 'Take her out', run: () => { R.menu.close(); takeOut(e, s); } }, { label: 'Sell her', note: `€${Math.round(worth(e.garda ? 'garda' : e.kind) * (e.wreck ? 0.03 : 0.1) / 5) * 5}, and don't ask who to`, run: () => { d.cars.splice(d.cars.indexOf(e), 1); R.earn(Math.round(worth(e.garda ? 'garda' : e.kind) * (e.wreck ? 0.03 : 0.1) / 5) * 5); shedMenu(s); } }, back('Back', () => shedMenu(s))]) }; }));
  function collect(b) { const q = d.props[b.id], n = Math.floor(q.till); if (n < 1) return; q.till -= n; R.earn(n); say(`${b.name}: €${n} from the till`); R.synth({ type: 'triangle', f0: 1180, t: 0.12, g: 0.18 }); R.synth({ type: 'triangle', f0: 1570, t: 0.35, g: 0.18, at: 0.1 }); }
  function buy(b) { d.props[b.id] = { till: 0, ups: [] }; stand(5); if (routeTo === b.id) routeTo = null; signs(); sfx('cheer'); HUD.card('IT\'S YERS!', `${b.name}: ${b.perk}`, '#ffd400', 5); R.puff(b.q.x, b.q.y, 40, '#ffd84a', 160, 6, 1.4, 160, 'star', 50); perk(b); R.keep(); }
  const propMenu = b => { if (!owned(b.id)) { M(b.name, `For sale. It'd bring in about €${b.rate} a minute, to be lifted at this sign.\n${b.perk}.`, () => owned(b.id) ? [] : [{ label: 'Buy it', note: save.money < b.price ? `Ye're €${b.price - save.money} short` : 'Spit on yer hand and shake', price: b.price, run: () => { buy(b); return true; } }]); return; }
    collect(b); M(b.name, () => `Yers. €${Math.round(rate(b))} a minute, and the till holds €${cap(b)}.${slow() < 1 ? '\nHalf pace till the bills are paid at the post office.' : ''}`, () => b.ups.map(u => has(b.id, u.id) ? { label: u.name, note: `Done. +€${u.rate} a minute`, on: true, off: true } : { label: u.name, note: `${u.note}. +€${u.rate} a minute`, price: u.price, run: () => { d.props[b.id].ups.push(u.id); sfx('ok'); say(`${u.name}. Very fancy`); R.keep(); } })); };
  let go = 0;
  async function perk(b) {   // what comes parked outside it
    if (!b.kind || !b.park || !owned(b.id)) return; const run = go; await E.loadVeh(E.vehById(b.kind).model); if (run !== go || G.cars.some(c => c.perk === b.id && !c.scrapped)) return; const c = R.spawn(b.kind, b.park.x, b.park.y, b.park.a, { name: 'yer ' + name(b.kind) }); if (c) { c.home = { x: b.park.x, y: b.park.y, a: b.park.a }; c.mine = true; c.perk = b.id; }
  }
  R.on('start', () => { go++; const c = G.cars.find(c => c.mine && !c.perk && c.type === 'polo'); if (c) { c.own = true; c.up = d.polo.up || {}; if (d.polo.paint) { c.paint = d.polo.paint; R.fit(c); } tune(c); } for (const b of PROPS) perk(b); signs(); });

  // ---------------------------------------------------------------- how he's getting on
  function progress() {
    const part = (name, w, a, b) => ({ name, w, f: b ? Math.min(1, a / b) : 0, text: `${a} of ${b}` }), ups = PROPS.flatMap(b => b.ups.map(u => has(b.id, u.id))), O = (R.moves?.OUTFITS || []).filter(o => o.price > 0), W = (R.combat?.WEAPONS || []).filter(w => w.price > 0), A = R.activities?.percent?.();
    const parts = [part('Jobs done', 26, save.done.length, R.story.JOBS.length), part('Places bought', 22, PROPS.filter(b => owned(b.id)).length, PROPS.length), part('Improvements', 10, ups.filter(Boolean).length, ups.length), d.exp.round ? { name: 'Exports', w: 10, f: 1, text: `${d.exp.round} boatload${d.exp.round > 1 ? 's' : ''}` } : part('Exports', 10, d.exp.done.length, WANTED.length), part('Bingo dabbers', 10, save.tapes.length, R.TAPES.length), O.length ? part('Outfits', 6, O.filter(o => d.outfits.includes(o.id)).length, O.length) : null, W.length ? part('Weapons', 6, W.filter(w => R.combat.has?.(w.id)).length, W.length) : null, A !== undefined && A !== null ? { name: 'Odd jobs and larks', w: 12, f: A > 1 ? A / 100 : A } : null].filter(Boolean);
    const pct = Math.floor(parts.reduce((a, p) => a + p.f * p.w, 0) / parts.reduce((a, p) => a + p.w, 0) * 100 + 1e-6); let k = 0; while (RANKS[k + 1] && pct >= RANKS[k + 1][0]) k++; return { pct, parts, rank: k, title: RANKS[k][1], at: RANKS[k][0], next: RANKS[k + 1] };
  }

  // ---------------------------------------------------------------- horns with notions
  let tootT = 0;
  function toot(id, h) {
    if (R.t < tootT) return; const c = h || R.here(), n = (f0, f1, at, t, type = 'square', g = 0.16) => R.synth({ type, f0, f1, at, t, g }, c.x, c.y); tootT = R.t + 0.9;
    if (id === 'cow') { n(150, 210, 0, 0.25, 'sawtooth', 0.2); n(210, 118, 0.2, 1, 'sawtooth', 0.22); tootT += 0.3; } else if (id === 'donkey') for (let k = 0; k < 3; k++) { n(620, 700, k * 0.42, 0.2, 'sawtooth', 0.13); n(230, 170, k * 0.42 + 0.2, 0.22, 'sawtooth', 0.18); } else if (id === 'ceili') { [0, 4, 7, 12, 11, 7, 9, 5, 7, 4, 5, 2, 4, 0, 2, 7].forEach((s, k) => n(440 * 2 ** (s / 12), 0, k * 0.11, 0.13, 'square', 0.1)); tootT = R.t + 1.8; } else if (id === 'doorbell') { n(784, 780, 0, 0.7, 'sine', 0.3); n(622, 618, 0.38, 1, 'sine', 0.3); } else sfx('horn_big', { x: c.x, y: c.y });
  }

  // ---------------------------------------------------------------- the panel the book, the bingo and the darts are shown in
  const el = document.createElement('div'); el.id = 'eco'; el.className = 'hidden'; document.body.append(el); const nav = E.makeNav(el); let ov = null, had = false;
  el.addEventListener('mouseover', e => { const b = e.target.closest('button'); if (b && !b.disabled) nav.select(b); }); el.addEventListener('click', e => { e.stopPropagation(); document.activeElement?.blur?.(); });
  function panel(o) { el.innerHTML = `<div class="pan ${o.cls || ''}">${o.html}</div>`; el.classList.remove('hidden'); if (!ov) had = !!document.pointerLockElement; ov = o; if (document.pointerLockElement) R.unlock(); return el; }
  function shut() { const was = ov; ov = null; el.classList.add('hidden'); el.innerHTML = ''; if (was && had && G.state === 'race' && !G.paused) R.grab(); }
  const stepBack = () => { if (!ov) return false; if (!(ov.back && ov.back())) shut(); return true; };
  const eco = { panel, shut, nav, stat, stand, drunk: () => drunk, PROPS, WANTED, FETCH, owned, rate, cap, progress, eatPocket, fetch, get data() { return d; }, isOut, carName: e => name(e.garda ? 'garda' : e.kind), siteName: id => siteOf(id)?.name || '', shade: e => e.garda ? '#f1f4f6' : V[e.kind]?.[2] || STOCK[e.kind] || '#888', route(id) { if (id !== undefined) routeTo = id; return routeTo; } };
  const games = makeGames(R, eco), book = makeBook(R, eco);

  // ---------------------------------------------------------------- the counters
  const C = { 'chipper/counter': chipper, 'pub/bar': pub, 'pub/darts': dartsMenu, 'shop/counter': shop, 'shop/clothes': clothes, 'post/counter': post, 'station/desk': station, 'bingo/table': bingo, 'hughies/desk': hughie, 'hughies/bench': () => { const c = inBay(); c ? parts(c) : exportsMenu(); }, 'home/wardrobe': wardrobe, 'home/bed': home, 'home/stash': tin };
  R.on('counter', (r, c) => { const f = C[r + '/' + c]; if (f && !R.menu.open && !ov) f(); });
  // and from the street, for any of them that hasn't an inside to go into
  const OUT = [['chipper', 'chipper', chipper, 'the chipper'], ['pub', 'pub', pub, 'the pub'], ['shop', 'shop', shop, 'the shop'], ['post', 'post', post, 'the post office'], ['station', 'station', station, 'the Garda station'], ['bingo', 'bingo', bingo, 'the bingo'], ['garage', 'hughies', hughie, 'Wee Hughie'], ['home', 'home', home, 'the house']], indoors = id => !!R.interiors?.enter && (!R.interiors.ROOMS || R.interiors.ROOMS.some(r => r.id === id));

  // what's in front of him: the nearest thing of ours he could press the button at
  let spot = null, spotT = 0;
  function look() {
    const h = R.human(), c = R.car, v = Math.hypot(h.vx || 0, h.vy || 0); spot = null; if (R.inside || R.down) return; let best = 1e9; const offer = (D, r, hint, run) => { if (D < r && D < best) { best = D; spot = { hint, run }; } };
    const g = HP(); if (c && g) { const D = dist(c, g); if (D < 74) { if (R.stars) offer(1, 9, seen(c) ? 'Not with the guards lookin\' at me!' : owned('hughies') || save.money >= 50 ? v > 30 ? `Pull in for a respray (${owned('hughies') ? 'free' : '€50'})` : '' : 'Fifty euro, Dezzie. Cash.', () => hughie()); else offer(1, 9, v > 30 ? 'Pull in and see Wee Hughie' : '{press}: see what Wee Hughie can do', () => hughie()); } }
    for (const b of PROPS) if (b.q) offer(dist(b.q, h), c ? 70 : 46, owned(b.id) ? `${b.name}, yers: €${Math.floor(d.props[b.id].till)} in the till. {press}: see to it` : `${b.name}, for sale: €${b.price}. {press}: have a look`, () => propMenu(b));
    for (const s of SITES) if (s.shed && siteUse(s.id)) { const [x, y] = s.shed.mouth, D = Math.hypot(x - h.x, y - h.y); if (!c) offer(D, 48, `{press}: ${s.name}`, () => shedMenu(s)); else if (D < 170 && !c.fresh) offer(D, 170, c.story ? 'Not in the middle of a job' : c.own ? 'Yer Polo lives outside. It likes the air' : c.perk ? 'That one has its own place' : !fits(c) ? 'That\'ll not fit in a shed' : inSite(s.id) >= s.cap && !(c.entry && c.entry.site === s.id) ? `No room: ${s.cap} of ${s.cap} in it already` : c.entry ? 'Drive in to put her away' : `Drive in to keep her (${inSite(s.id)} of ${s.cap})`, null); }
    if (!c) for (const [p, r, f, n] of OUT) if (P[p] && !indoors(r)) offer(dist(P[p], h), 46, `{press}: ${n}`, f);
  }

  function minute(s) {   // everything that goes by the clock, once a second
    d.played += s; d.at = Date.now(); for (const b of PROPS) if (owned(b.id)) { const q = d.props[b.id]; q.till = Math.min(cap(b), q.till + rate(b) * s / 60); }
    const T = d.T, due = (k, every) => { T[k] = (T[k] ?? every) - s; if (T[k] <= 0) { T[k] = every; return true; } return false; }; if (T.pension > 0) T.pension -= s;
    if (due('interest', 300) && d.bank >= 50) { const n = Math.min(60, Math.floor(d.bank * 0.02)); d.bank += n; d.made += n; say(`€${n} interest in the savin's book`); }
    if (due('bill', 540) && d.made > 150 && d.bills.length < 5) { const n = 8 + PROPS.filter(b => owned(b.id)).length * 6 + rnd(0, 14), what = pick(['The electric', 'The TV licence', 'The hedge tax', 'Water that fell on ye', 'The parish magazine', 'A fine for whistlin\'', 'The bins', 'The bins again']); d.bills.push({ what, n }); say(`A bill: ${what.toLowerCase()}, €${n}. (Post office)`, '#ffd9a0'); if (d.bills.length === 3) say('RED LETTERS! Yer businesses are at half pace till ye pay', BAD); }
    if (due('draw', 480) && d.bonds) { let w = 0; for (let k = 0; k < d.bonds; k++) { const r = Math.random(); w += r < 0.0001 ? 5000 : r < 0.0026 ? 250 : r < 0.03 ? 25 : 0; } if (w) { R.earn(w); say(`THE PRIZE BONDS! €${w}!`); sfx('cheer'); } else say('The prize bond draw: nothin\'. It\'s fixed', '#ddd'); }
    for (const q of [...gone]) if ((q.t -= s) <= 0 && Math.hypot(q.home.x - R.here().x, q.home.y - R.here().y) > 1500) { gone.splice(gone.indexOf(q), 1); const run = go, k = q.kind === 'garda' ? 'polo' : q.kind, put = () => { if (run !== go) return; const c = R.spawn(k, q.home.x, q.home.y, q.home.a, q.kind === 'garda' ? { paint: '#f1f4f6', garda: true, name: 'the Garda car', maxSpeed: 680, accel: 300, turn: 2.8, mass: 1.25 } : {}); if (c) c.home = q.home; }; R.SPEC[k] ? put() : E.loadVeh(E.vehById(k).model).then(put); }
    // his own motors that are out: wrecked, they go home in bits; left behind somewhere, somebody drops them back
    for (const [e, c] of out) { if (c.dead) { if (c.burn < 6) { letGo(e); e.wreck = true; say(`Yer ${name(e.garda ? 'garda' : e.kind)}'s a wreck. What's left of it is in the shed`, BAD); R.keep(); } } else if (c.scrapped) out.delete(e); else if (c !== R.car && !c.ai && !c.story && dist(c, R.here()) > 2300 && !R.seenByCam(c.x, c.y)) { e.hp = Math.max(40, Math.round(c.hp)); out.delete(e); R.scrap(c); say(`Somebody left yer ${name(e.garda ? 'garda' : e.kind)} back to the shed`); } }
    if (R.combat?.has && !R.down) arms = R.combat.WEAPONS.filter(w => w.price > 0 && R.combat.has(w.id)).map(w => w.id);
    const p = progress(); if (p.rank > d.rank) { d.rank = p.rank; if (!R.story.card) { HUD.card(p.title, 'Ye\'ve gone up in the world', '#ffd400', 4.5); R.synth({ type: 'triangle', f0: 523, t: 0.2, g: 0.15 }); R.synth({ type: 'triangle', f0: 784, t: 0.5, g: 0.15, at: 0.18 }); } }
    if ((keepT -= s) <= 0) { keepT = 20; R.keep(); }
  }
  let secT = 0, woozy = false, keepT = 20, arms = [], cover = 0, scanT = 0, away = 0;
  for (const e of ['lifted', 'flattened']) R.on(e, () => { R.menu.close(); shut(); });   // (or he'd still be at the counter when he comes round in the health centre)
  R.on('lifted', () => { d.lost = [...new Set([...d.lost, ...arms])]; if (!R.combat?.strip) d.lost = []; });
  R.on('hurt', n => { if (drunk > 0.5) R.hp = Math.min(100, R.hp + n * 0.33); });   // Dutch courage
  R.on('stars', n => { if (n === 1 && d.cover > 0 && !R.story.job) cover = 2.2; });
  R.on('enterCar', (c, had) => { if (had) c.stock = null; if (!c.ai) lastCar = c; tune(c); c.hpWas = c.hp; });

  function update(dt) {
    if (save.ext.economy !== d) d = R.slot('economy', BLANK);   // (a new game was started)
    if (away) { if (away >= 5) say(`Yer businesses took in €${Math.round(away)} while ye were away`); away = 0; }   // (said once he's playing: nobody sees it at the title)
    stands.step(dt); if (ov?.tick) ov.tick(dt); secT += dt; if (secT >= 1) { minute(secT); secT = 0; } if (sprayT > 0) sprayT -= dt;
    if ((spotT -= dt) <= 0) { spotT = 0.12; look(); }
    const h = R.human(), c = R.car, v = Math.hypot(h.vx || 0, h.vy || 0);
    // back on his feet somewhere of his own, if that's nearer than the health centre
    if (R.down && !R.down.eco) { R.down.eco = true; if (R.down.at === 'health') { const at = R.here(); let b = P.health ? dist(P.health, at) : 1e9; for (const q of PROPS) if (q.bed && owned(q.id) && q.p && dist(q.p, at) < b) { b = dist(q.p, at); R.down.at = q.id === 'hughies' ? 'garage' : q.id; R.down.fine = Math.min(R.down.fine, 10); R.down.sub = q.bed; } } }
    if (R.down) { curry = 0; drunk = 0; blackT = 0; return; }
    if (cover > 0 && (cover -= dt) <= 0) { if (R.stars === 1) { d.cover--; R.clearHeat('"He was in the pub all night, Guard. Ask anybody."'); R.keep(); } }
    // the till at the door
    if (!R.busy() && !R.inside) for (const b of PROPS) if (b.q && owned(b.id)) { const D = dist(b.q, h); if (D > 170) b.ready = true; else if (b.ready && D < (c ? 62 : 44) && v < 240 && d.props[b.id].till >= 1) { b.ready = false; collect(b); } }   // (once a visit)
    if (loose) { if (!R.inside && dist(loose, h) < (c ? 40 : 26)) { R.earn(loose.n); say(`Finders keepers. €${loose.n}`); loose = null; } } if (tip && tip.dab !== undefined && save.tapes.includes(tip.dab)) tip = null;
    if (c) {
      const g = HP(); if (R.stars && g && dist(g, c) < 66 && v < 30 && sprayT <= 0 && !seen(c) && (owned('hughies') || save.money >= 50)) spray(c);
      if (c.up?.plate && !c.dead) { if (c.hp < c.hpWas && c.hp > 0) c.hp += (c.hpWas - c.hp) * 0.27 * c.up.plate; c.hpWas = c.hp; }
      for (const s of SITES) if (s.shed) { const D = dist(c, s.shed.q); if (c.fresh === s && D > 230) c.fresh = null; if (D < 90 && !c.fresh && siteUse(s.id) && !c.story && !c.own && !c.perk && fits(c) && (inSite(s.id) < s.cap || c.entry && c.entry.site === s.id)) { const [lx, ly] = s.shed.local(c); if (Math.abs(ly) < SHED.W / 2 - 6 && lx < SHED.L / 2 - 22 && lx > -SHED.L / 2) { store(c, s); break; } } }
      if (drunk > 0.5 && !c.air) c.angle += Math.sin(R.t * 1.7) * 0.13 * Math.min(4, drunk) * dt * clamp(v / 260, 0, 1.2);
    } else {
      if (drunk > 0.5 && !R.ctl.aim) { R.cam.want.fov = 62 + Math.sin(R.t * 0.9) * 2.4 * Math.min(5, drunk); woozy = true; } else if (woozy) { woozy = false; R.cam.want.fov = 62; }
      if (drunk > 0.5) R.cam.yaw += Math.sin(R.t * 1.25) * 0.11 * Math.min(5, drunk) * dt;
      if (curry > 0 && !R.busy()) { R.wind = 1; const f = R.foot; if (R.me.state === 'walk' && f.speed > 90 && !R.moves?.swimming && !R.moves?.crouched) { const q = { x: f.x, y: f.y }; R.step(q, f.vx * 0.42 * dt, f.vy * 0.42 * dt, 7); if (!R.inRiver(q.x, q.y, 4) && R.inB(q.x, q.y)) { f.x = R.me.x = q.x; f.y = R.me.y = q.y; } if (Math.random() < dt * 14) R.puff(f.x - Math.cos(R.me.face) * 9, f.y - Math.sin(R.me.face) * 9, 1, pick(['#ff8a10', '#ffc02e']), 24, 4, 0.5, -40, 'flame', 12); } }
    }
    if (curry > 0 && (curry -= dt) <= 0) say('The curry\'s wearin\' off. Ye\'re eighty-four again', '#ffd9a0'); if (drunk > 0) { drunkT -= dt; if (drunkT <= 0) { drunkT = 40; drunk = Math.max(0, drunk - 1); } }
    if (blackT > 0 && (blackT -= dt) <= 0) blackout();
  }
  function blackout() {   // seven pints: he wakes up somewhere else, with less in his pocket
    sober(); R.inside = null; const n = Math.min(save.money, rnd(10, 40)), q = pick([P.packie, P.hills, P.west, P.foyle, P.chapel, P.home].filter(Boolean)); if (R.car) R.leave(true); R.clock2?.skip?.(7); R.moveTo(q.x, q.y, q.a - Math.PI / 2); R.hp = Math.min(R.hp, 45); if (n) R.earn(-n); stat('blackouts');
    HUD.card('THE NEXT MORNIN\'', `${pick(['Ye woke up in a ditch', 'Ye woke up wearin\' a traffic cone', 'Ye woke up with a sheep'])}. There's €${n} missin' and ye don't want to know`, '#cfe6ff', 5); R.keep();
  }

  // ---------------------------------------------------------------- on the map, and the bits of screen
  // Rings only where he drives in, and only when he's near: jobs keep the yellow ones. The rest are letters on the map.
  const mk = { list: [], t: 0 };
  function marks() {
    if (R.t < mk.t && R.t > mk.t - 1 && mk.map === R.map) return mk.list; mk.t = R.t + 0.25; mk.map = R.map; const L = mk.list = [], h = R.here(), near = (q, r) => Math.hypot(q.x - h.x, q.y - h.y) < r;
    if (P.garage) L.push({ x: P.garage.x, y: P.garage.y, r: 50, ring: near(P.garage, 1500), col: '#5ad08a', label: 'H', name: 'WEE HUGHIE\'S' }); for (const [p, r, , ] of OUT) if (P[p] && !indoors(r) && !['garage', 'home'].includes(p)) L.push({ x: P[p].x, y: P[p].y, r: 34, ring: false, col: { chipper: '#ff9a4a', pub: '#d8a24a', shop: '#7ad0c8', post: '#6fd05a', station: '#8fb8ff', bingo: '#ff8ac8' }[p], label: { chipper: 'F', pub: 'P', shop: 'S', post: 'O', station: 'G', bingo: 'B' }[p], name: '' });
    for (const b of PROPS) if (b.q) { const o = owned(b.id), n = o ? Math.floor(d.props[b.id].till) : 0; L.push({ x: b.q.x, y: b.q.y, col: o ? n >= 20 ? '#8fe08a' : '#5f8f62' : '#e9e2c6', label: '⌂', name: o ? n >= 20 ? `${b.short.toUpperCase()}: €${n} TO LIFT` : '' : `${b.short.toUpperCase()} €${b.price}`, route: routeTo === b.id }); }
    for (const s of SITES) if (s.shed && siteUse(s.id)) { const [x, y] = s.shed.in; L.push({ x, y, r: 40, ring: !!R.car && near({ x, y }, 700), col: '#b9a8ff', label: 'S', name: '' }); }
    if (seek && !d.exp.done.includes(seek)) { const c = find(seek); if (c && c !== R.car) L.push({ x: c.x, y: c.y, col: '#ff5ad0', car: true, label: '!', name: 'FOR EXPORT', route: true }); else if (c && P.garage) L[0].route = true; } if (loose) L.push({ x: loose.x, y: loose.y, col: '#ffe04a', label: '€', name: loose.name, route: !seek }); if (tip) L.push({ x: tip.x, y: tip.y, col: '#ff3fa0', label: '?', name: tip.name, route: !seek && !loose });
    for (const [, c] of out) if (c !== R.car && !c.dead) L.push({ x: c.x, y: c.y, col: '#b9a8ff', car: true, name: '' });
    return L;
  }
  function draw() {
    stands.draw(); el.style.display = ov && (G.paused || G.state !== 'race' || R.map) ? 'none' : ''; if (ov && G.state !== 'race') shut();
    for (const c of G.cars) if (c.paint && c.veh) { const v = G.R.cars.get(c); if (v && c.seenBy !== v) repaint(c, v); }
    if (loose) { if (!loose3) { const m = new R.THREE.MeshStandardMaterial({ color: '#3a7a4a', emissive: '#1a5a2a', emissiveIntensity: 0.6, roughness: 0.9 }), a = new R.THREE.Mesh(new R.THREE.SphereGeometry(8, 12, 9), m), b = new R.THREE.Mesh(new R.THREE.ConeGeometry(5, 7, 10), m); b.position.y = 9; loose3 = new R.THREE.Group(); loose3.add(a, b); R.scene.add(loose3); } loose3.position.set(loose.x, R.groundH(loose.x, loose.y) + 16 + Math.sin(G.now * 0.004) * 3, loose.y); loose3.rotation.y = G.now * 0.002; } if (loose3) loose3.visible = !!loose && dist(loose, R.here()) < 1500;
  }
  function hud(x, W, H, { small, touch, text, UI, box }) {   // what he's under the influence of: wee tags over the radar (beside it on a phone)
    const L = []; if (curry > 0) L.push(['CURRY ' + Math.ceil(curry), '#ff9a2e', curry / 45]); if (drunk > 0.5) L.push([drunk > 4 ? 'STOCIOUS' : drunk > 2 ? 'WELL ON' : 'MERRY', '#ffd84a', Math.min(1, drunk / 7)]); if (d.cover) L.push([`ALIBI ×${d.cover}`, '#9fe8a0', 0]); if (d.pocket) L.push([`CHIPS ×${d.pocket}${touch ? '' : ' (B)'}`, '#ffe9a0', 0]); if (d.bills.length > 2) L.push(['BILLS!', '#ff8a7a', 0]); if (R.down) return;
    const r = touch ? 50 : small ? 62 : 88; let X = touch ? 128 : 22, Y = touch ? 24 : H - r * 2 - 62; for (const [t, col, f] of L) { x.font = UI(12, 'bold '); const w = x.measureText(t).width + 16; box(x, X, Y - 9, w, 18, 6); x.fillStyle = 'rgba(0,0,0,.6)'; x.fill(); if (f) { x.fillStyle = col; x.fillRect(X + 5, Y + 6, (w - 10) * f, 2); } text(x, t, X + 8, Y + 4, col, UI(12, 'bold '), 'left', 2); if (touch) Y += 21; else Y -= 21; }
  }
  return {
    owned, garage: { get cars() { return d.cars; }, SITES, take: takeOut, fetch }, PROPS, get data() { return d; }, progress, tune, open: (r, c) => C[r + '/' + c]?.(), sheds: stands.sheds, panel, shut, games,
    reset() {
      d = R.slot('economy', BLANK); out.clear(); gone.length = 0; shut(); curry = drunk = blackT = cover = 0; loose = tip = seek = routeTo = lastCar = null; spot = null; d.rank = Math.max(d.rank, progress().rank); const m = d.at ? (Date.now() - d.at) / 60000 : 0; d.at = Date.now();
      if (m > 3) { let n = 0; for (const b of PROPS) if (owned(b.id)) { const q = d.props[b.id], t = Math.max(q.till, Math.min(cap(b) * 0.6, q.till + rate(b) * 0.25 * Math.min(m, 360))); n += t - q.till; q.till = t; } away += n; }   // (a quarter of the pace, and never more than a good half of what the till holds)
    },
    update, draw, marks, hud, busy: () => !!ov, hint: () => ov || R.menu.open ? null : spot && spot.hint || null, use() { if (ov) return true; if (!spot || !spot.run) return false; if (R.car && Math.hypot(R.car.vx, R.car.vy) > 60) return false; spot.run(); return true; },
    horn(c) { const u = c && c.up; if (!u || !u.horn) return false; toot(u.horn, c); R.scare(c, 650); for (const o of G.cars) if (!o.player && o.ai && dist(o, c) < 420) o.wobble = 0.6; return true; },
    book: () => book.open(), back: stepBack,
    key(k) {
      if (ov) { if (k === 'j' && ov.cls === 'book') shut(); else if (k === 'enter' || k === 'e' || k === ' ') nav.press(); else { const m = { arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1], arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0] }[k]; if (m) nav.move(...m); } return true; }
      if (k === 'j') return book.open(); if (k === 'b') return eatPocket(); return false;
    },
    pad(hit, down1, dx = 0, dy = 0) { if (!ov) return false; if (hit('gas')) nav.press(); else if (hit('brake') || hit('yock')) stepBack(); else if (dx || dy) nav.move(dx, dy); return true; },
  };
}
