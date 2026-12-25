// Blood, and people dying of it. Everybody has a life (p.gore.life, 100) beside what it takes to knock them down (p.hp): fists mostly only do the one, a
// shotgun does the other. The badly hurt limp, hold it, crawl and beg; the dead stay where they fell till they're lifted. Who does what about it is here:
// who saw, who rings, who stands over them, who comes back in a bandage. The bodies are gore-rag.js, what comes out of them gore-blood.js, the
// weapons gore-gear.js and gore-guns.js, the wounds people/gore-skin.js. "Less" on the pause menu is the game as it was: a bit of blood and nothing comes off.
import { B, PIVOT, PARENT } from '../people/bodies.js';
import { HEAD_AT, WOUNDS } from '../people/gore-skin.js';
import { PARENT as PARENT2, NB as NB2 } from '../real/people-shapes.js';
import { makeRags, HD } from './gore-rag.js';
import { makeStains, CELL } from './gore-blood.js';
import { makeGuns } from './gore-guns.js';
import { makeFire } from './gore-fire.js';

const NB = 14, MOST = 20, GONE = 99999, REST_M = 8;   // (REST_M: game hours before somebody with a name is back on his feet)
const DEADLY = { fists: 0.2, fist: 0.2, hurl: 0.8, sliotar: 0.7, stick: 0.8, pan: 0.6, spud: 0.18, eggs: 0, egg: 0, slurry: 0, flour: 0, silage: 0.04, rocket: 1.5, baton: 0.25, handbag: 0.05, hatchet: 1.25, chainsaw: 1, shotgun: 1, rifle: 1, nailgun: 1, pistol: 1, carbine: 1, car: 1, fall: 1, fire: 1, bang: 1.4 };
const SHOTS = { shotgun: 1, rifle: 1, nailgun: 1, pistol: 1, carbine: 1 }, BLUNT = { fists: 1, fist: 1, hurl: 1, sliotar: 1, stick: 1, pan: 1, baton: 1 }, TOUGH = { garda: 1.2, farmer: 1.2, granny: 0.75, priest: 0.9 };
// spots on a body as it was made, and how thick it is there: which bit's been hit
const PART = [[B.HEAD, [0, 1.58, 0], [0, 1.72, 0], .115, 'head'], [B.CHEST, [0, 1.14, 0], [0, 1.4, 0], .15, 'chest'], [B.PEL, [0, .9, 0], [0, 1.08, 0], .145, 'belly'], [B.ARL, [0, 1.38, -.185], [0, 1.15, -.2], .05, 'arm'], [B.ARR, [0, 1.38, .185], [0, 1.15, .2], .05, 'arm'], [B.FOL, [0, 1.1, -.2], [.01, .84, -.213], .042, 'arm'], [B.FOR, [0, 1.1, .2], [.01, .84, .213], .042, 'arm'], [B.THL, [0, .86, -.088], [0, .54, -.093], .08, 'leg'], [B.THR, [0, .86, .088], [0, .54, .093], .08, 'leg'], [B.SHL, [0, .47, -.094], [-.01, .12, -.097], .058, 'leg'], [B.SHR, [0, .47, .094], [-.01, .12, .097], .058, 'leg']];
const TIP = { [B.ARL]: 5, [B.ARR]: 6, [B.FOL]: 7, [B.FOR]: 8, [B.THL]: 9, [B.THR]: 10, [B.SHL]: 11, [B.SHR]: 12, [B.HEAD]: 4, [B.CHEST]: 0, [B.PEL]: 2 };   // (and the point of a limp body nearest its end)
const below = P => { const o = {}; for (let r = 0; r < P.length; r++) o[r] = []; for (let b = 0; b < P.length; b++) for (let k = b; k >= 0; k = P[k]) o[k].push(b); return o; };   // (what goes with it)
const BONE = Object.keys(B);
const pickMe = {
  beg: ['Please. PLEASE. I\'ve cattle to feed.', 'Take the wallet! TAKE IT!', 'I never done nothin\' on ye!', 'Not the face, Dezzie!', 'I\'ll tell nobody! I hardly know ye!', 'I\'ve a wee dog at home!', 'Is this about the hedge?', 'I bought ye a pint in 1988!'],
  crawl: ['Help me... somebody...', 'I can\'t feel me legs...', 'Tell the wife... the oven...', 'Get the... get the priest...', 'It\'s only a scratch... it\'s not only a scratch...', 'I\'m... cold...', 'Oh Mammy...'],
  hurt: ['I\'m bleedin\'! I\'M BLEEDIN\'!', 'Is that MINE?', 'Somebody ring somebody!', 'That\'s me good shirt...', 'Ah no. Ah no no no.'],
  see: ['HE\'S DEAD! HE\'S DEAD!', 'MURDER! MURDER!', 'Oh Jesus, Mary and Joseph!', 'Dezzie Rodgers has KILLED somebody!', 'Run! RUN! He\'s lost the head!', 'Holy God, the BLOOD!'],
  find: ['There\'s a... oh God. OH GOD.', 'Is he... is he sleepin\'? HE\'S NOT SLEEPIN\'!', 'There\'s a BODY!'], pass: ['Don\'t look. Don\'t look.', 'God rest him.', 'That\'ll never come out o\' the road.', 'I\'d only seen him yesterday.', 'Cross over. Cross over.'],
  guard: ['Move along now. Nothin\' to see.', 'Nothin\' to see. Well. There is. Move along.', 'Did anybody see anything? Anybody? ...Anybody?', 'Stand back please. Mind yer shoes.', 'It\'ll be a long night, this.'],
  gone: [['Hello? Can ye hear me?', '...', 'He\'s gone. Get the sheet.'], ['Any pulse?', '...', 'Not unless ye count me own.'], ['Can ye tell me what day it is?', '...', 'It\'s the last one, anyway.'], ['Right, on three.', '...', 'Aye. No hurry.']], save: [['Stay with me! Stay with me now!', 'Is this... Letterkenny?', 'No. It only feels like it.'], ['Press there. HARD.', 'That\'s sore!', 'Good. Sore\'s good.'], ['Don\'t go near the light!', 'It\'s the van. The light\'s on the van.', 'He\'ll live.']],
  back: { post: ['Nuala, post office', 'Fourteen stitches, Dezzie. FOURTEEN. And I still have to sell ye a stamp.'], packie: ['Packie', 'I seen the light, Dezzie. Me own father was in it. He says ye\'re a hallion.'], bridie: ['Bridie', 'They had the sandwiches made for me wake, ye brute. EGG AND ONION.'], ciaran: ['Ciaran', 'I was DEAD, like. For four minutes. Mad craic. I\'ll sue ye.'], chipper: ['Mairead', 'Ye put me in the ground, Dezzie. I\'m puttin\' the price of a fish up.'], pub: ['Francie', 'I\'m barrin\' ye. I\'m barrin\' ye for LIFE. Mine, I mean. I\'d two of them.'] },
  staff: ['Ye have some cheek comin\' back in here.', 'The doctor says no heavy liftin\' and no Dezzies.', 'I\'m only out o\' the hospital. Buy somethin\' or get out.', 'I got the last rites off ye, and I\'m chargin\' ye for them.'],
};
const CARD = ['YE\'RE BROWN BREAD', 'YE\'RE A GONER', 'THAT\'S YOU DEAD'], SUBS = ['They\'ve the ham cut for yer wake already', 'It\'ll be on Highland Radio after the farm prices', 'Four people at the funeral, and one was lost', 'The parish will manage. The parish will thrive', 'Ye\'ll be sadly missed by the bookies', 'Yer last words were not suitable for the stone'], BILL = f => f ? ` · €${f} for the paddles` : ' · The paddles were on the house';

export function makeGore(R) {
  const { E, G, THREE, scene, groundH, rand, pick, clamp, wrapA, sfx } = R, NEW = !!E.creatures?.rigOf, DAD = NEW ? PARENT2 : PARENT, BELOW = below(DAD), hyp = Math.hypot, quality = { low: () => E.gfxNow ? E.gfxNow() < 1 : /[?&](q|gfx)=low/.test(location.search) };
  const ST = makeStains(R, quality), HP = { x: 0, h: 0, y: 0 }, H2 = { x: 0, h: 0, y: 0 }, N0 = [0, 0, 0], all = new Set(); let less = false; try { less = localStorage.getItem('gtsj.blood') === 'less'; } catch (_) {}
  let SV = R.slot('gore', { dead: 0, guards: 0, died: 0, heads: 0, out: {} }), dead = [], t = 0;

  // ---------------------------------------------------------------- what's known about somebody's insides
  class Body {
    constructor(p) { this.p = p; this.w = new Float32Array(WOUNDS * 4); this.from = new Float32Array(NB2 * 12); this.from2 = NEW; this.clear(); }
    clear() { if (this.off && NEW) this.p.lost = null; this.life = 100; this.pale = 0; this.n = 0; this.nw = 0; this.soak = 0; this.band = 0; this.burn = 0; this.fire = 0; this.off = null; this.mix = 0; this.st = null; this.stT = 0; this.bleed = 0; this.dripT = 0; this.path = 0; this.said = 0; this.prints = 0; this.seen = false; this.at = 0; this.head = false; this.pool = null; this.stand = null; this.how = null; this.last = 0; }
    get marked() { return this.n || this.soak || this.band || this.burn || this.off; }
    // the body's own row, while he's limp. False: he's holding himself up
    hold(data, at, o) { const r = this.p.rag; if (!r) return false; data.set(r.m.subarray(0, NB * 12), at); data[at + NB * 12] = !this.p.dead && (r.on || this.life < 50) ? 1 : 0; this.finish(data, at); const g = o.grip; g.seen = -9; return true; }
    paint(data, at) { if (this.mix > 0) { const k = this.mix * this.mix * (3 - 2 * this.mix), f = this.from; for (let i = 0; i < NB * 12; i++) data[at + i] += (f[i] - data[at + i]) * k; } this.finish(data, at); }
    marks(data, o) { data[o] = less ? 0 : this.n; data[o + 1] = less ? 0 : this.soak; data[o + 2] = this.band; data[o + 3] = this.burn; if (!less) for (let i = 0; i < WOUNDS * 4; i++) data[o + 4 + i] = this.w[i]; }
    finish(data, at) {
      if (this.off) for (const b of this.off) { const o = at + b * 12, q = PIVOT[b], m = at + PARENT[b] * 12, x = data[m] * q[0] + data[m + 1] * q[1] + data[m + 2] * q[2] + data[m + 3], h = data[m + 4] * q[0] + data[m + 5] * q[1] + data[m + 6] * q[2] + data[m + 7], y = data[m + 8] * q[0] + data[m + 9] * q[1] + data[m + 10] * q[2] + data[m + 11]; for (const c of BELOW[b]) { const e = at + c * 12; for (let i = 0; i < 12; i++) data[e + i] = 0; data[e + 3] = x; data[e + 7] = h; data[e + 11] = y; } }
      this.marks(data, at + HEAD_AT * 4);
    }
    wound(q, r) { let k = this.nw++ % WOUNDS; const w = this.w; if (this.n === WOUNDS && r < 9) { for (let j = 0; j < WOUNDS && w[k * 4 + 3] > 9; j++) k = (k + 1) % WOUNDS; } w[k * 4] = q[0]; w[k * 4 + 1] = q[1]; w[k * 4 + 2] = q[2]; w[k * 4 + 3] = r; if (this.n < WOUNDS) this.n++; }
  }
  const of = p => { let g = p.gore; if (!g) { g = new Body(p); Object.defineProperty(p, 'gore', { value: g, enumerable: false, writable: true }); all.add(p); } return g; };
  const human = p => p && p.kind !== undefined && !p.len && (p.w || p.roam !== undefined || p.me || p.state);

  // ---------------------------------------------------------------- where on them it went in. From x, h, y along dx, dh, dy; or just the nearest bit to a spot
  const rowOf = p => p.rag ? [p.rag.m, 0] : (() => { const s = E.creatures?.bodyOf?.(p); return s && s.data && s.data[s.at] ** 2 + s.data[s.at + 4] ** 2 + s.data[s.at + 8] ** 2 > 1 ? [s.data, s.at] : null; })();
  const pivotOf = p => p.rag?.pv || E.creatures?.bodyOf?.(p)?.pv || PIVOT;
  const PH = { part: null, x: 0, h: 0, y: 0, q: [0, 0, 0], d: 0 }, put = (m, o, q, out) => { out.x = m[o] * q[0] + m[o + 1] * q[1] + m[o + 2] * q[2] + m[o + 3]; out.h = m[o + 4] * q[0] + m[o + 5] * q[1] + m[o + 6] * q[2] + m[o + 7]; out.y = m[o + 8] * q[0] + m[o + 9] * q[1] + m[o + 10] * q[2] + m[o + 11]; return out; };
  function where(p, x, h, y, dx, dh, dy) {   // the answer's in PH: which part, where in the world, and where on the body as it was made
    const row = rowOf(p), gone = p.gore?.off; PH.part = PART[1]; PH.d = 9; PH.x = x; PH.h = h; PH.y = y; if (!row) { const u = (h - groundH(p.x, p.y) - (p.z || 0)) / 17.2; PH.part = u > 1.5 ? PART[0] : u > 1.1 ? PART[1] : u > .88 ? PART[2] : PART[7 + (Math.random() < .5 ? 1 : 0)]; const c = PH.part; PH.q[0] = c[3]; PH.q[1] = (c[1][1] + c[2][1]) / 2; PH.q[2] = c[1][2]; return PH; }
    const [m, at] = row, pv = NEW ? pivotOf(p) : PIVOT, dz = c => pv[c[0]] ? pv[c[0]][2] - PIVOT[c[0]][2] : 0; let best = 1e9, bu = .5, bs = 0; for (const c of PART) { if (gone && gone.some(b => BELOW[b].includes(c[0]))) continue; const o = at + c[0] * 12; for (let k = 0; k < 4; k++) { const u = k / 3; for (let i = 0; i < 3; i++) N0[i] = c[1][i] + (c[2][i] - c[1][i]) * u; N0[2] += dz(c); put(m, o, N0, H2); const ex = H2.x - x, eh = H2.h - h, ey = H2.y - y, s = Math.max(-6, ex * dx + eh * dh + ey * dy), d = hyp(ex - dx * s, eh - dh * s, ey - dy * s) / 17.2 / c[3] + Math.max(0, s) * .012; if (d < best) { best = d; PH.part = c; bu = u; bs = s; } } }
    const c = PH.part, o = at + c[0] * 12, S2 = m[o] ** 2 + m[o + 4] ** 2 + m[o + 8] ** 2; for (let i = 0; i < 3; i++) N0[i] = c[1][i] + (c[2][i] - c[1][i]) * bu; N0[2] += dz(c); put(m, o, N0, H2); PH.d = best; const back = c[3] * 17.2; let wx = x + dx * bs - dx * back - H2.x, wh = h + dh * bs - dh * back - H2.h, wy = y + dy * bs - dy * back - H2.y; const l = hyp(wx, wh, wy) || 1; wx /= l; wh /= l; wy /= l; PH.x = H2.x + wx * back; PH.h = H2.h + wh * back; PH.y = H2.y + wy * back;
    const s = Math.sqrt(S2); PH.q[0] = N0[0] + (m[o] * wx + m[o + 4] * wh + m[o + 8] * wy) / s * c[3]; PH.q[1] = N0[1] + (m[o + 1] * wx + m[o + 5] * wh + m[o + 9] * wy) / s * c[3]; PH.q[2] = N0[2] + (m[o + 2] * wx + m[o + 6] * wh + m[o + 10] * wy) / s * c[3]; return PH;
  }

  // ---------------------------------------------------------------- blood
  const near = (x, y, d = 1500) => Math.abs(x - R.cam.x) < d && Math.abs(y - R.cam.y) < d;
  // out it comes at x, h, y, going dx, dh, dy. k: how much (1: a bullet's worth). Behind them, whatever's there gets it
  function spray(x, h, y, dx, dh, dy, k, by) {
    if (!near(x, y)) return; if (less) { if (E.blood) E.blood(x, y, Math.atan2(dy, dx), 160); return; } const n = Math.round((quality.low() ? 5 : 11) * k); for (let i = 0; i < n; i++) { const v = rand(40, 230) * (.6 + k * .4), a = .55; ST.drip(x, h, y, (dx + rand(-a, a)) * v, (dh + rand(-a * .7, a)) * v + rand(20, 70), (dy + rand(-a, a)) * v, rand(.35, 1.05), .55); }
    const sm = R.combat.gear.smoke; for (let i = 0; i < Math.min(14, 4 * k); i++) { const v = rand(15, 210), s = v * .28; sm.add(x, h, y, dx * v + rand(-s, s), dh * 40 + rand(-s, s) + 8, dy * v + rand(-s, s), rand(.9, 1.7), rand(5, 9), rand(.16, .4), '#3a0103', .4, 60, 4); };
    const T = R.combat.trace, HIT = R.combat.HIT, L = 62 + 26 * Math.min(k, 2.5); if (T(x + dx * 3, y + dy * 3, h + dh * 3, x + dx * L, y + dy * L, h + dh * L - 12, by || null, 0)) { const u = HIT.t, X = x + dx * L * u, Y = y + dy * L * u, Hh = h + (dh * L - 12) * u, sz = clamp(5 + 9 * k * (1 - u * .4), 4, 22); if (HIT.kind === 'wall') { ST.stain(CELL.splat + (Math.random() * 4 | 0), X, Hh, Y, HIT.nx, HIT.nh, HIT.ny, sz * .8, dx, dh, dy, { big: true, cut: .18 }); ST.stain(CELL.mist, X, Hh, Y, HIT.nx, HIT.nh, HIT.ny, sz * 1.25, dx, dh, dy, {}); if (k > .7) ST.stain(CELL.drip, X, Hh - sz * .5, Y, HIT.nx, HIT.nh, HIT.ny, sz * .35, 0, -1, 0, { to: sz * rand(.8, 1.2), in: 5, len: .8, cut: .3, big: true }); } else if (HIT.kind === 'car') ST.onCar(HIT.it, x, h, y, dx, dh, dy, CELL.splat + (Math.random() * 4 | 0), sz * .75); else if (HIT.kind === 'ped' && HIT.it) { const g = of(HIT.it); g.soak = Math.min(.9, g.soak + .2 * k); } }
    ST.ground(CELL.spray + (Math.random() * 2 | 0), x + dx * 12, y + dy * 12, rand(11, 17) * clamp(k, .5, 1.7), Math.atan2(dy, dx) + rand(-.15, .15), { len: rand(.45, .8), big: k > .8 });
    const m = R.me, f = R.foot; if (R.onFoot() && by !== m) { const d = hyp(f.x - x, f.y - y); if (d < 46) { const g = of(m); g.soak = Math.min(.85, g.soak + (1 - d / 46) * .16 * k); } }
  }
  const puddles = [];   // the ones wet enough to walk through
  function pool(p, x, y, size, time = 15) { if (less) { ST.ground(CELL.splat, x, y, 9, rand(0, 6), { life: 16 }); return null; } const n = x > R.INSIDE ? [0, 1, 0] : ST.up(x, y), s = ST.ground(CELL.pool + (Math.random() * 2 | 0), x, y, 2.5, Math.atan2(n[2], n[0]), { to: size, in: time, big: true, cut: .2, life: 420, len: clamp(1 - hyp(n[0], n[2]) * 1.6, .45, .95) }); if (!s) return null; const v = size / time; s.flow = [n[0] * v * 2.6, n[2] * v * 2.6]; puddles.push({ s, until: t + 95, life: s.full }); if (puddles.length > 14) puddles.shift(); return s; }
  function feet(p, dt) {   // through a puddle and on: it's on his soles for a while
    const g = p.gore; if (!g || !(g.prints > 0)) { if (!puddles.length) return; for (const q of puddles) { const s = q.s; if (Math.abs(s.x - p.x) < s.size * .7 && Math.abs(s.y - p.y) < s.size * .7) { of(p).prints = 13; break; } } return; }
    const d = hyp(p.x - g.fx, p.y - g.fy); if (!(d < 40)) { g.fx = p.x; g.fy = p.y; return; } if (d < 11) return; const a = Math.atan2(p.y - g.fy, p.x - g.fx); g.fx = p.x; g.fy = p.y; g.side = -(g.side || 1); ST.ground(CELL.sole, p.x - Math.sin(a) * 2.1 * g.side, p.y + Math.cos(a) * 2.1 * g.side, 2.5, a, { str: clamp(g.prints / 10, .12, .85), cut: .2 + .3 * (1 - g.prints / 13), life: 170 }); g.prints--;
  }
  function tyres(c, dt) {
    const v = hyp(c.vx, c.vy); if (v < 15) return; if (!(c.gory > 0)) { if (puddles.length && !c.boat && !c.air) for (const q of puddles) if (Math.abs(q.s.x - c.x) < c.len / 2 && Math.abs(q.s.y - c.y) < c.len / 2) { c.gory = 230; c.gx = c.x; c.gy = c.y; break; } return; }
    const d = hyp(c.x - c.gx, c.y - c.gy); if (d < 12) return; if (d > 60) { c.gx = c.x; c.gy = c.y; return; } const a = Math.atan2(c.y - c.gy, c.x - c.gx), s = Math.sin(c.angle), k = Math.cos(c.angle), b = c.len * .32, w = c.wid / 2 - 4, u = c.gory / 230; c.gx = c.x; c.gy = c.y; for (const q of c.bike ? [0] : [-1, 1]) ST.ground(CELL.tyre, c.x - k * b - s * w * q, c.y - s * b + k * w * q, d * .55, a, { len: 3.1 / d / .55, str: clamp(u * 1.1, .1, .85), cut: .2 + .35 * (1 - u), life: 200 }); c.gory -= d;
  }

  // ---------------------------------------------------------------- things coming off
  const JOINT = { [B.ARL]: 'arm', [B.ARR]: 'arm', [B.FOL]: 'arm', [B.FOR]: 'arm', [B.THL]: 'leg', [B.THR]: 'leg', [B.SHL]: 'leg', [B.SHR]: 'leg', [B.HEAD]: 'head' };
  function sever(p, b, vx = 0, vy = 0, vh = 120) {
    const g = of(p); if (less || !JOINT[b] || p.me && !R.down || g.off && (g.off.length > 3 || g.off.some(q => BELOW[q].includes(b)))) return false; const row = rowOf(p); if (!row) return false; const [m, at] = row, q = pivotOf(p)[b]; put(m, at + DAD[b] * 12, q, HP); const x = HP.x, h = HP.h, y = HP.y;
    if (b === B.HEAD) { if (g.head) return false; g.head = true; } else { const bones = []; for (const c of BELOW[b]) bones[c] = true; for (const o of g.off || []) for (const c of BELOW[o]) bones[c] = false; const mm = m.subarray(at + b * 12, at + b * 12 + 12); ST.limb(p, bones, q, HP, mm, vx * .7 + rand(-50, 50), vh * rand(.8, 1.3), vy * .7 + rand(-50, 50), NEW ? WIDE[b] : 0); }
    g.off = (g.off || []).filter(o => !BELOW[b].includes(o)); g.off.push(b); if (NEW) { p.lost = {}; for (const o of g.off) p.lost[BONE[o]] = 1; } g.wound(q, 10 + (b === B.HEAD ? .1 : JOINT[b] === 'leg' ? .115 : .085)); g.bleed = 6; g.at = TIP[PARENT[b]] ?? 0; g.cut = t; for (let i = 0; i < 12; i++) ST.drip(x, h, y, rand(-60, 60) + vx * .2, rand(40, 190), rand(-60, 60) + vy * .2, rand(.6, 1.4), .7); R.synth({ noise: true, f0: 900, f1: 130, t: .16, g: .5 }, x, y); return true;
  }
  // the raw ends, on everybody who's short of something (a head's worth of neck, the top of a leg)
  const WIDE = { [B.ARL]: .054, [B.ARR]: .054, [B.FOL]: .045, [B.FOR]: .045, [B.THL]: .086, [B.THR]: .086, [B.SHL]: .062, [B.SHR]: .062, [B.HEAD]: .056 };
  function ends(p, g) {
    const row = rowOf(p); if (!row) return; const [m, at] = row, pv = pivotOf(p), s = (p.rag ? p.rag.s : E.creatures.bodyOf(p).s); for (const b of g.off) { const o = at + DAD[b] * 12, side = b === B.ARL ? -1 : b === B.ARR ? 1 : 0, up = b === B.HEAD ? 1 : side ? -.55 : -1; put(m, o, pv[b], HP); const ux = (m[o + 1] * up + m[o + 2] * side) / s, uh = (m[o + 5] * up + m[o + 6] * side) / s, uy = (m[o + 9] * up + m[o + 10] * side) / s, r = WIDE[b] * s; if (ux * ux + uh * uh + uy * uy < .01) continue; ST.stump(HP.x + ux * r * .2, HP.h + uh * r * .2, HP.y + uy * r * .2, ux, uh, uy, r); }
  }
  function burst(p, dx, dy, k = 1) {
   // there goes the head
    const row = rowOf(p); if (!row || less) return false; put(row[0], row[1] + B.HEAD * 12, [0, 1.64, 0], H2); const { x, h, y } = H2; if (!sever(p, B.HEAD)) return false; if (!p.me) SV.heads++;
    for (let i = 0; i < 11; i++) ST.lump(x + rand(-1, 1), h + rand(-1, 1), y + rand(-1, 1), dx * rand(20, 170) + rand(-70, 70), rand(40, 210), dy * rand(20, 170) + rand(-70, 70), rand(.45, 1.25)); for (let i = 0; i < 26 * k; i++) ST.drip(x, h, y, dx * rand(0, 200) + rand(-120, 120), rand(20, 260), dy * rand(0, 200) + rand(-120, 120), rand(.5, 1.5), .7);
    const sm = R.combat.gear.smoke; for (let i = 0; i < 20; i++) sm.add(x, h, y, dx * rand(5, 190) + rand(-60, 60), rand(-30, 120), dy * rand(5, 190) + rand(-60, 60), rand(1.3, 2.6), rand(6, 11), rand(.2, .55), '#3a0103', .46, 110, 3.6); spray(x, h, y, dx, .1, dy, 2, p); R.synth({ noise: true, f0: 1700, f1: 90, t: .22, g: .8 }, x, y); R.synth({ type: 'sine', f0: 190, f1: 40, t: .16, g: .5 }, x, y); return true;
  }

  // ---------------------------------------------------------------- harm. n: how much of a hundred. o: { by, kind, a, v }; at: a spot already worked out (PH), if there is one
  const mine = by => by === undefined || by === null || by === R.foot || by === R.me || by === R.car && !!R.car;
  function harm(p, n, o = {}, at = null) {
    if (p.gone && !p.me || p.cast && R.story.immune) return false; const g = of(p), kind = o.kind || 'fists', a = o.a ?? 0, dx = Math.cos(a), dy = Math.sin(a), big = n > 45; n /= TOUGH[p.kind] || 1; if (p.unit) n *= .72; if (o.by !== undefined || o.kind) { g.by = o.by === undefined ? R.foot : o.by; g.kind = kind; g.a = a; } if (n <= 0) return false; g.last = t;
    if (!at) { const c = BLUNT[kind] ? rand(24, 28) : rand(13, 25), z = groundH(p.x, p.y) + (p.rag || p.state === 'down' ? (p.z || 0) + 4 : c); at = where(p, p.x - dx * 12 + rand(-1.5, 1.5), z, p.y - dy * 12 + rand(-1.5, 1.5), dx, 0, dy); }
    const c = at.part, zone = c[4], q = at.q; if (kind !== 'fall' || n > 25) { const r = SHOTS[kind] ? (kind === 'nailgun' ? .055 : kind === 'rifle' ? .15 : .1) : kind === 'hatchet' || kind === 'chainsaw' ? 10.075 : kind === 'rocket' ? .16 : clamp(n / 260, .03, .13); if (n > 2.2 || !BLUNT[kind]) g.wound(q, r); g.at = TIP[c[0]] ?? 0; const k = clamp(n / 34, .1, 2.2) * (SHOTS[kind] || kind === 'hatchet' ? 1.15 : kind === 'chainsaw' ? 1.3 : .75); if (n > 2.2) spray(at.x, at.h, at.y, dx, SHOTS[kind] ? .02 : .25, dy, k, p); }
    if (!p.dead) { g.life -= n; if (g.life < 60 && !p.me) { g.bleed = Math.max(g.bleed, 5); p.clutch = zone === 'arm' ? 1 : zone === 'head' ? 2 : 3; } if (zone === 'leg' && n > 12) p.limp = true; } else if (p.rag) { g.bleed = Math.max(g.bleed, 1.5); }
    if (kind === 'rocket' && Math.random() < .4) FIRE.light(p, rand(4, 7), o.by === undefined ? R.foot : o.by); if (big && zone === 'head' && (kind === 'shotgun' || kind === 'rifle' || kind === 'rocket') && g.life <= 0) burst(p, dx, dy); else if (kind === 'hatchet' && (p.dead || g.life <= 0) && Math.random() < (p.dead ? .45 : .3) && c[0] !== B.CHEST && c[0] !== B.PEL) { if (zone === 'head') burst(p, dx, dy, .6); else sever(p, c[0], dx * 60, dy * 60, 110); }
    if (g.life <= 0 && !p.dead && !p.me) die(p, o); return true;
  }
  const wasHurt = R.hurtPed, wasMe = R.hurtPlayer, wasHit = R.hit;
  R.hurtPed = (p, n, o = {}) => {
    if (p.me) return wasHurt(p, n, o); if (p.gone) return false; const k = o.kind || 'fists', L = (DEADLY[k] ?? .6) * (o.gun ? 1 : 1); if (p.dead) { harm(p, n * L, o, o.at); shove(p, o); return false; }
    const up = p.state === 'walk', down = up ? wasHurt(p, n, o) : false; if (down) of(p).how = { shot: SHOTS[k], v: o.v || 95 }; harm(p, n * L * rand(.85, 1.15), { ...o, by: o.by || R.foot }, o.at); if (!up) shove(p, o); return down || !!p.dead;
  };
  function shove(p, o) { const r = p.rag; if (!r) return; const a = o.a ?? 0, v = Math.min(260, (o.v || 90) * .8), k = o.at ? RG.nearest(r, o.at.x, o.at.h, o.at.y) : TIP[PH.part[0]] ?? 0; RG.push(r, k, Math.cos(a) * v, Math.sin(a) * v, 40 + v * .25, .4); }
  R.hurtPlayer = (n, o = {}) => {
    if (R.down || R.god) return; const b4 = R.hp + R.armour; wasMe(n, o); const lost = b4 - R.hp - R.armour, m = R.me, k = o.kind; if (o.a !== undefined) lastHit = { a: o.a, v: o.v || 90, k }; if (lost > 2 && R.onFoot() && k !== 'silage' && (SHOTS[k] || k === 'rocket' || k === 'hatchet' || lost > 7)) { const a = o.a ?? rand(0, 6); of(m).kind = k; harm(m, lost * (SHOTS[k] ? 1.4 : .8), { by: o.by || null, kind: k || 'fists', a }); of(m).life = 100; hurtT = 1; }
  };
  let lastHit = null, hurtT = 0;
  // a car's hit somebody: ROAM.hit, from index.html. c: which, sp: how fast
  R.hit = (p, c, sp) => {
    wasHit(p, c, sp); if (p.me) return; const g = of(p), a = Math.atan2(c.vy, c.vx), m = c.mass || 1, n = Math.max(0, sp - 95) * .31 * Math.pow(m, .3) * rand(.8, 1.2) * (c.bike ? .6 : 1), low = p.kind === 'granny' ? .9 : 1; g.how = { car: c, sp }; if (sp > 120) g.how.dir = a;
    if (p.dead) { limp(p); return; } where(p, p.x - Math.cos(a) * 14, groundH(p.x, p.y) + rand(7, 15), p.y - Math.sin(a) * 14, Math.cos(a), 0, Math.sin(a)); harm(p, n, { by: c === R.car ? R.foot : c, kind: 'car', a }, PH); limp(p);
    if (n > 14 && !less) { const h = groundH(p.x, p.y), cx = Math.cos(a), cy = Math.sin(a); ST.onCar(c, p.x, h + rand(9, 13), p.y, -cx, 0, -cy, CELL.splat + (Math.random() * 4 | 0), clamp(sp / 48, 3.5, 9)); if (n > 40) { ST.onCar(c, c.x + cx * 14 + rand(-6, 6), h + 40, c.y + cy * 14 + rand(-6, 6), -cx * .35, -1, -cy * .35, CELL.splat + (Math.random() * 4 | 0), rand(5, 8.5), { dx: -cx, dy: -cy }); ST.onCar(c, c.x + cx * 8, h + 38, c.y + cy * 8 + rand(-5, 5), -cx * .5, -1, -cy * .5, CELL.drip, rand(4, 7), { dx: -cx, dy: -cy, dh: .4, cut: .3 }); } }
    if (sp > 430 * low / Math.pow(m, .2) && Math.random() < .55) sever(p, pick([B.SHL, B.SHR, B.THL, B.THR, B.FOL, B.FOR]), c.vx, c.vy, 170); if (c === R.car && sp > 200) E.buzz?.(90, c);
  };

  // ---------------------------------------------------------------- going limp
  const RG = makeRags(R, {
    thump(r, i, v, car) {   // something of theirs has hit something hard
      const p = r.p, g = of(p), k = i * 3, x = r.x[k], h = r.x[k + 1], y = r.x[k + 2]; if (!near(x, y, 900)) return; if (v > 150) { sfx('thud', { x, y, g: clamp(v / 700, .15, .8), rate: rand(.75, 1.1) }); if (car) R.craft?.dent?.(car, x, y, Math.min(60, v * .12)); } const bad = i < 5 ? 1 : .35, n = (v - 270) * .1 * bad; if (n > 2 && !p.me) { harm(p, Math.min(n, 45), { by: g.by, kind: 'fall', a: g.a }); if (i === HD && v > 480 && p.dead && Math.random() < .3) burst(p, 0, 0, .7); }
      if (g.n && v > 170 && !less) { if (car) ST.onCar(car, x, h + 6, y, 0, -1, .01, CELL.smear, rand(3, 6), { dx: car.vx, dy: car.vy }); else ST.ground(CELL.splat + (i & 3), x, y, clamp(v / 55, 2, 7), rand(0, 6)); }
    },
    wall(r, i, v, nx, ny) {   // up against a wall, and down it: a dunt of blood where he hit and a long smear to where he sat down
      const g = of(r.p); if (less || i > 4 || !g.n || g.wallT > t) return; g.wallT = t + (v > 120 ? .5 : .22); const k = i * 3, f = 2.2, x = r.x[k] - nx * f, h = r.x[k + 1], y = r.x[k + 2] - ny * f; if (h - groundH(x, y) < 5) return; if (v > 120) ST.stain(CELL.splat + (i & 3), x, h, y, nx, 0, ny, clamp(v / 34, 5, 11), 0, -1, 0, { big: true }); ST.stain(CELL.smear, x, h - 4, y, nx, 0, ny, rand(6, 9), 0, -1, 0, { len: .5, str: .85, big: true });
    },
    over(r, c, v) {   // a car's gone over them
      const p = r.p, g = of(p); if (g.overT > t) { return; } g.overT = t + .3; const a = Math.atan2(c.vy, c.vx), n = v * .16 * Math.pow(c.mass || 1, .4); c.shake = Math.max(c.shake || 0, c.player ? 5 : 0); c.speed *= .97; RG.push(r, Math.random() * 13 | 0, Math.cos(a) * v * .3, Math.sin(a) * v * .3, 60 + v * .12, .6); sfx('thud', { x: p.x, y: p.y, g: .9, rate: .7 }); R.synth({ noise: true, f0: 500, f1: 90, t: .18, g: .6 }, p.x, p.y);
      if (p.me) return; where(p, p.x, groundH(p.x, p.y) + 14, p.y, 0, -1, 0); harm(p, n, { by: c === R.car ? R.foot : c, kind: 'car', a }, PH); if (less) return; c.gory = 230; c.gx = c.x; c.gy = c.y; ST.ground(CELL.smear, p.x + Math.cos(a) * 16, p.y + Math.sin(a) * 16, rand(15, 24), a, { len: .42, big: true }); if (p.dead && v > 330 && Math.random() < .3 + (c.mass > 2 ? .4 : 0)) { if (Math.random() < .3) burst(p, Math.cos(a), Math.sin(a), .8); else sever(p, pick([B.SHL, B.SHR, B.FOL, B.FOR]), c.vx, c.vy, 120); }
    },
    still(r) {
      const p = r.p, g = of(p); if (p.state === 'fly') { p.state = 'down'; p.vx = p.vy = p.vz = 0; p.lieA = -Math.PI / 2; p.downT = p.dead ? 1e9 : p.me ? rand(.9, 1.5) : rand(1.7, 3) + (100 - g.life) * .03; } if (p.dead) p.downT = 1e9;
      if ((p.dead || g.life < 40) && g.marked && !g.pool && !p.z && !(R.inRiver(p.x, p.y, 0) && (E.WATER || groundH(p.x, p.y) < 0))) { const i = (g.at || 0) * 3; g.pool = pool(p, r.x[i], r.x[i + 2], p.dead ? rand(16, 25) + (g.off ? 6 : 0) : 9); }
      if (p.dead && !p.me && !p.aided && R.world?.ambulanceTo && R.dist(p, R.here()) < 1700) { p.aided = true; g.ambAt = t + rand(3, 9); }
    },
  });
  function limp(p, extra = {}) {   // whatever way he's going, he's going that way like a bag of spuds
    const g = of(p), w = g.how || {}; let vx = p.vx || 0, vy = p.vy || 0, vh = (p.vz || 0) * .5, trip = 0, spin = 0; g.how = null; if (w.car) { const c = w.car, tall = c.type === 'van' || c.type === 'tractor' || c.mass > 2, k = tall ? .95 : w.sp < 180 ? .9 : .66; vx = c.vx * k + rand(-20, 20); vy = c.vy * k + rand(-20, 20); vh = 40 + w.sp * (tall ? .1 : .23); trip = tall ? .15 : clamp(w.sp / 380, .3, .85); spin = 0; } else if (w.shot) { vx *= .75; vy *= .75; vh = 30 + rand(0, 30); trip = -.25; } else { const l = hyp(vx, vy); if (l > 240) { vx *= .72; vy *= .72; } spin = extra.spin ?? rand(-.6, 1.1); vh = Math.min(vh, 230); }
    p.pose = p.pose === 'sit' ? undefined : p.pose; const r = RG.limp(p, { vx, vy, vh, trip, spin, ...extra }); if (r) { p.vx = p.vy = p.vz = 0; p.z = Math.max(4, p.z || 0); p.up = 0; if (p.state === 'walk') p.state = 'fly'; shed(p); } return r;
  }
  // the hat, the umbrella and the chips go their own way (game/world.js draws them with everybody else's)
  const LOOSE = []; function shed(p) {
    const w = p.w; if (!w || g0(p) > t) return; of(p).shedT = t + 20; const h = groundH(p.x, p.y) + (p.z || 0), s = p.rag ? p.rag.s : 17.2, add = (k, c, up2, lie, v) => { if (LOOSE.length > 15) LOOSE.shift(); LOOSE.push({ k, c, p, x: p.x, y: p.y, h: h + up2, vx: (p.vx || 0) * .4 + rand(-v, v), vy: (p.vy || 0) * .4 + rand(-v, v), vh: rand(40, 110), yaw: rand(0, 6), lean: 0, lie, spin: rand(-9, 9), t: 60, wind: k === 'brolly' ? 1 : 0 }); };
    if (w.hat) add(w.hat, w.hatC, s * 1.72, Math.random() < .5 ? .12 : 2.9, 45); if (p.umb && w.brolly) add('brolly', w.brolly, s * 1.2, 1.85, 30); if (w.held && w.held !== 'shovel') { add(w.held, w.heldC || '#7a3a2a', s, 1.5, 40); w.held = null; }
  }
  const g0 = p => p.gore?.shedT || 0;   // (up again, and the hat's back on him)
  function loose(props, dt) {
    for (let i = LOOSE.length - 1; i >= 0; i--) { const o = LOOSE[i]; if ((o.t -= dt) <= 0 || o.p.state === 'walk' && !o.p.dead && o.k !== 'chips' && o.k !== 'cup') { LOOSE.splice(i, 1); continue; } const g = groundH(o.x, o.y), rest = o.wind ? 4.5 : o.lie > 2 ? 1.4 : .8; if (o.h > g + rest || o.vh > 0) { o.vh -= (o.wind ? 170 : 520) * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.h += o.vh * dt; o.yaw += o.spin * dt; o.lean += (o.lie - o.lean) * Math.min(1, dt * 3); if (o.h <= g + rest) { o.h = g + rest; o.vh = o.vh < -60 ? o.vh * -.25 : 0; o.vx *= .5; o.vy *= .5; o.spin *= .3; } } else { o.h = g + rest; o.vh = 0; o.lean += (o.lie - o.lean) * Math.min(1, dt * 8); if (o.wind && o.t > 20) { o.yaw += Math.sin(t * 1.3 + i) * dt * .8; const v = 9 * (1 + Math.sin(t * .7 + i)); if (!R.inBuilding(o.x + 14, o.y, 8)) o.x += v * dt; } } if (near(o.x, o.y, 900)) props.wear(o.k, o.x, o.h, o.y, o.yaw, o.c, o.lean, 'off'); }
  }
  function up(p) {   // and on his feet again, by way of wherever he was lying
    const r = p.rag, g = of(p); if (!r) return; g.from.set(r.m); g.mix = 1; RG.drop(p); g.pool = null; if (!p.me) { p.z = 0; } else if (!(p.z > 8)) p.z = 0;
  }

  // ---------------------------------------------------------------- dying
  const kills = [];   // when, lately
  function die(p, o = {}) {
    if (p.dead) return; const g = of(p), by = o.by === undefined ? g.by : o.by, his = mine(by), was = p.state; p.dead = true; g.life = 0; g.st = null; g.diedAt = t; p.say = null; p.angry = 0; p.up = 0; p.swing = 0; p.pose = null; p.limp = false; p.hits = 0; p.flee = 0; p.aided = false; if (R.combat.fighting(p)) { if (p.item) drops(p); R.combat.calm(p); } else if (p.item) drops(p); p.item = undefined; p.face = undefined; if (p.home?.c && R.inside) SV.out[R.inside.id + '/' + (p.home.c.name || p.kind)] = clock();
    if (was === 'walk') { p.vx = Math.cos(g.a || 0) * 34; p.vy = Math.sin(g.a || 0) * 34; p.vz = 10; p.state = 'fly'; } if (p.state === 'fly' && !p.rag && !limp(p, was === 'walk' ? { spin: rand(-.3, .3) } : {})) { p.state = 'down'; p.z = 0; p.lieA = 1; } p.downT = 1e9; dead.push(p); p.robbed = p.robbed || !his; p.corpse = true;
    if (R.officers.includes(p)) { const c = p.car; if (c && c.law) c.law.out = c.law.out.filter(q => q !== p); p.car = null; p.mode = null; p.busy = false; } if (p.w) { p.w.hurt = 0; p.w.goal = null; } if (p.cast) { const k = castOf(p); if (k) SV.out['cast/' + k] = clock(); }
    if (dead.length > MOST) thin(); if (Math.random() < .6 && o.kind !== 'fall') sfx('scream', { x: p.x, y: p.y, g: .45, rate: rand(.8, 1.15) }); R.emit('pedDead', p, { by, kind: g.kind }); if (his && !R.down) heat(p); R.keep();
  }
  const clock = () => R.clock.day * 24 + R.clock.h, castOf = p => R.story.cast ? Object.keys(R.story.cast).find(k => R.story.cast[k] === p) : null;
  function drops(p) { const id = p.item; if (!R.combat.gear.models[id] || !['pistol', 'carbine', 'shotgun', 'hurl', 'pan', 'spud', 'hatchet'].includes(id)) return; R.combat.drop(id, p.x + rand(-12, 12), p.y + rand(-12, 12), id === 'pistol' ? 12 : id === 'carbine' ? 24 : id === 'shotgun' ? 6 : undefined); }
  function lookers(x, y, r) { let n = 0; for (const q of G.peds) if (!q.me && !q.gone && !q.dead && q.state === 'walk' && Math.abs(q.x - x) < r && Math.abs(q.y - y) < r) n++; return n; }
  function heat(p) {   // the first one's two stars; it's when he goes on that they lose the rag altogether
    SV.dead++; if (p.kind === 'garda' && !p.w?.medic) SV.guards++; while (kills.length && t - kills[0] > 100) kills.shift(); kills.push(t); const n = kills.length, L = R.law, cop = p.kind === 'garda' && R.officers.includes(p), saw = lookers(p.x, p.y, 520) + (R.stars ? 1 : 0), cap = cop ? n > 2 ? 18 : 8.3 : n < 2 ? 4.4 : n < 4 ? 7.8 : n < 9 ? 12.6 : 18; if (!saw && !cop) { of(p).secret = true; return; }
    const add = Math.min(cop ? 3.4 : n < 2 ? 2 : 1.7, Math.max(0, cap - L.heat)); if (add > 0) R.crime(add, cop ? 'Ye\'ve KILLED A GUARD' : n < 2 ? 'Somebody\'s dead. The guards know' : n < 5 ? 'They\'re callin\' it a massacre' : 'THE WHOLE COUNTY\'S OUT LOOKIN\' FOR YE'); panic(p, 470);
  }
  function panic(p, r) { let said = 0; const f = R.human(); for (const q of G.peds) { if (q === p || q.me || q.gone || q.dead || q.state !== 'walk' || q.kind === 'garda' && q.roam) continue; const d = hyp(q.x - p.x, q.y - p.y); if (d > r) continue; if (!q.roam) { q.flee = rand(5, 9); q.fleeC = f; q.wait = 0; q.up = 0; if (q.w && q.w.film) q.w.film = 0; } if (said < 3 && (!q.say || Math.random() < .5) && Math.random() < .55 && !q.cast) { said++; q.say = { text: pick(pickMe.see), t: rand(1.8, 2.8) }; } } if (said) sfx('scream', { x: p.x + 60, y: p.y, g: .5, rate: rand(.9, 1.25), wait: .35 }); }
  function bury(p) { const g = p.gore; RG.drop(p); if (g) { if (g.stand) relieve(g.stand); g.clear(); } p.dead = false; p.corpse = false; p.aided = false; p.limp = false; p.clutch = 0; p.hp = undefined; p.busyT = 0; if (p.crawling) { p.crawling = false; p.roam = p.wasRoam; } const i = dead.indexOf(p); if (i >= 0) dead.splice(i, 1); for (const s of sheets) if (s.p === p) { s.p = null; s.m.visible = false; } }
  function lift(p) {   // the body's away: back to whoever keeps them
    if (p.cast) { p.gone = true; p.state = 'walk'; p.x = p.y = GONE; p.z = 0; bury(p); return; } if (R.officers.includes(p)) { bury(p); R.sendHome(p); return; } bury(p); if (p.w) R.world.W.away(p); else Object.assign(p, { gone: true, state: 'walk', x: GONE, y: GONE, z: 0, wait: 1, say: null, face: undefined });
  }
  function thin() { let b = null, bs = -1; for (const p of dead) { if (R.world.brigade?.busyWith?.(p)) continue; const s = (t - of(p).diedAt) + (R.seenByCam(p.x, p.y) ? 0 : 1000) + R.dist(p, R.here()) * .1; if (s > bs) { bs = s; b = p; } } if (b) lift(b); }

  // ---------------------------------------------------------------- hurt, but not dead
  function ailing(p, g, dt) {
    if (g.mix > 0) g.mix = Math.max(0, g.mix - dt * 3); if (g.bleed > 0 && !less) { g.bleed -= dt; g.dripT -= dt; if (g.dripT <= 0 && near(p.x, p.y, 900)) { g.dripT = rand(.12, .4); const r = p.rag; if (r) { const i = (g.at || 0) * 3; ST.drip(r.x[i], r.x[i + 1], r.x[i + 2], rand(-8, 8), g.off ? rand(20, 90) : rand(0, 20), rand(-8, 8), rand(.5, .9), .6); } else ST.drip(p.x + rand(-2, 2), groundH(p.x, p.y) + (p.z || 0) + 14, p.y + rand(-2, 2), 0, 0, 0, rand(.5, .85), .75); } }
    if (p.me) return; const f = R.human(), d = R.dist(p, R.here()), helped = R.world?.brigade?.job?.p === p && ['out', 'mend', 'carry'].includes(R.world.brigade.job.st);
    if (g.life < 45 && !helped && !p.gone && t - g.last > 1 && p.x < R.INSIDE) { g.life -= dt * (p.state === 'down' ? .7 : g.st === 'crawl' ? 1.5 : .35); if (g.life <= 0) { die(p, { by: g.by, kind: 'bled' }); return; } } else if (g.life < 100 && t - g.last > 25 && g.life >= 45) g.life = Math.min(100, g.life + dt * .8);
    if (p.state !== 'walk') { if (p.crawling) stopCrawl(p); g.st = null; return; } if (p.fighting && g.life < 55) R.combat.calm(p); if (p.fighting) return; if (g.life >= 62) { if (g.st) { g.st = null; p.limp = false; p.clutch = 0; if (p.pose === 'clutch') p.pose = null; } return; }
    const helpless = p.home || p.cast || p.busy || R.officers.includes(p) && p.car, armed = R.combat.current() !== 'fists' && (R.ctl.aim || R.combat.aiming); g.stT -= dt;
    if (g.life < 30 && !helpless) { if (!p.crawling) { p.crawling = true; p.wasRoam = p.roam; p.roam = true; R.world?.loose?.(p); p.w && (p.w.goal = null); p.flee = 0; g.st = 'crawl'; g.stT = rand(5, 9); g.dir = Math.atan2(p.y - f.y, p.x - f.x) + rand(-.5, .5); g.px = p.x; g.py = p.y; p.gait = 0; }
      const beg = d < 95 && R.onFoot() && !R.down && (armed || d < 50); if (beg !== (g.st === 'beg') && g.stT < 8) { g.st = beg ? 'beg' : 'crawl'; } p.pose = g.st; p.swing = 0; if (g.st === 'beg') { p.wait = 1; p.face = Math.atan2(f.y - p.y, f.x - p.x); g.stT += dt * .7; } else { p.wait = 0; const v = 7 + 5 * Math.sin(t * 3 + g.dir); R.step(p, Math.cos(g.dir) * v * dt, Math.sin(g.dir) * v * dt, 7); if (R.inRiver(p.x, p.y, 4)) g.dir += 1; p.face = g.dir; if (!less && hyp(p.x - g.px, p.y - g.py) > 9) { ST.ground(CELL.smear, (p.x + g.px) / 2, (p.y + g.py) / 2, 8, g.dir + Math.PI, { len: .42, str: .8, cut: .2 }); g.px = p.x; g.py = p.y; } }
      if (t > g.said && d < 420) { g.said = t + rand(3, 5.5); p.say = { text: pick(g.st === 'beg' ? pickMe.beg : pickMe.crawl), t: 2.6 }; if (Math.random() < .4) sfx('scream', { x: p.x, y: p.y, g: .2, rate: .7 }); } if (g.stT <= 0) { stopCrawl(p); p.state = 'fly'; p.vx = p.vy = 0; p.vz = 0; limp(p, { vx: 0, vy: 0, vh: 0, spin: 0 }); p.downT = 40; g.life = Math.min(g.life, 22); g.collapsed = true; R.world?.ambulanceTo?.(p); } return; }
    // still on his feet: bent over it, and away home
    g.st = 'limp'; p.limp = true; if (!p.pose || p.pose === 'clutch') p.pose = 'clutch'; if (t > g.said && d < 380 && !p.cast) { g.said = t + rand(5, 9); p.say = { text: pick(pickMe.hurt), t: 2.2 }; } if (!p.roam && !(p.flee > 0) && !p.home) { p.flee = 4; p.fleeC = f; p.wait = 0; }
  }
  function stopCrawl(p) { p.crawling = false; p.roam = p.wasRoam; if (p.pose === 'crawl' || p.pose === 'beg') p.pose = null; p.face = undefined; }

  // ---------------------------------------------------------------- drivers: shot through the glass, he's down on the horn and she rolls on
  const slumped = [];
  function driver(c, o) {
    if (!c || c === R.car || c.drvDead || !(c.ai || c.copOn) || c.air || c.boat) return false; c.drvDead = { by: o.by, garda: !!c.copOn }; const v = G.R.cars.get(c), cop = c.copOn; c.ai = null; c.copOn = false; c.siren = false; c.gasOff = true; slumped.push({ c, t: 0, honk: rand(3.5, 7), way: rand(-.5, .5) }); if (v && v.rider) { v.rider.mesh.rotation.z -= .55; v.rider.mesh.position.y -= 1.5; }
    if (!less) for (let k = 0; k < 2; k++) ST.onCar(c, c.x + Math.cos(c.angle) * rand(4, 16), groundH(c.x, c.y) + 40, c.y + Math.sin(c.angle) * rand(4, 16), rand(-.2, .2), -1, rand(-.2, .2), CELL.splat + (Math.random() * 4 | 0), rand(4, 7)); if (mine(o.by)) { const p = { x: c.x, y: c.y, kind: cop ? 'garda' : 'man', w: null }; of(p).clear(); all.delete(p); if (cop) { R.crime(3, 'Ye\'ve KILLED A GUARD'); SV.dead++; SV.guards++; kills.push(t); panic(p, 470); } else heat(p); } return true;
  }
  function rolling(dt) { for (let k = slumped.length - 1; k >= 0; k--) { const s = slumped[k], c = s.c; s.t += dt; if (c.scrapped || c.dead || c === R.car || s.t > 40) { slumped.splice(k, 1); continue; } if (s.t < 2.6 && !(Math.abs(c.speed) < 5 && s.t > 1)) { c.speed = Math.min(260, c.speed + 60 * dt); c.angle += s.way * dt * Math.min(1, Math.abs(c.speed) / 120); c.vx = Math.cos(c.angle) * c.speed; c.vy = Math.sin(c.angle) * c.speed; } s.next = (s.next || 0) - dt; if (s.t < s.honk && s.next <= 0) { s.next = .26; for (const f of [392, 494]) R.synth({ type: 'sawtooth', f0: f, f1: f * .995, t: .32, g: .11 }, c.x, c.y); } } }
  R.on('enterCar', c => { if (!c.drvDead) return; c.drvDead = null; body(c.x - Math.sin(c.angle) * (c.wid / 2 + 12), c.y + Math.cos(c.angle) * (c.wid / 2 + 12), c.garda ? 'garda' : null, c.angle); });
  // a body out of nowhere: whoever was in it. One of the core's spares
  function body(x, y, kind, a = 0) { const p = R.spares.find(p => p.gone) || R.spares.find(p => p.dead); if (!p) return null; if (p.dead) bury(p); Object.assign(p, { gone: false, state: 'walk', x, y, z: 6, vx: 0, vy: 0, vz: 0, robbed: false, say: null, hits: 0, face: a, wait: 1, hp: undefined }); const g = of(p); g.clear(); g.wound([.1, 1.3, .03], .13); g.wound([.09, 1.62, .02], .1); g.a = a + 1.57; g.by = null; die(p, { by: null, kind: 'bled' }); return p; }

  // ---------------------------------------------------------------- bangs
  function blasted(x, y, h, foe, size = 1) {
    if (!near(x, y, 1400)) return; for (const p of G.peds) { if (p.gone || p.me && !p.rag) continue; const z = groundH(p.x, p.y) + (p.z || 0) + 10, d = hyp(p.x - x, p.y - y, (z - h) * .6); if (d > 125 * size) continue; const k = 1 - d / (125 * size), g = of(p), a = Math.atan2(p.y - y, p.x - x), live = !p.dead; if (!p.me) { if (p.state !== 'walk' && p.state !== 'fly' || size > 1) harm(p, 130 * k * size, { by: foe, kind: 'bang', a }); g.burn = Math.max(g.burn, clamp(k * 1.3 - .25, 0, 1)); if (k > .2 && Math.random() < .3 + k * .5) FIRE.light(p, rand(5, 8), foe); }
      if (k > .55 && (p.dead || g.life <= 0) && !p.me) { const n = k > .8 ? 3 : 1 + (Math.random() < .5 ? 1 : 0); for (let i = 0; i < n; i++) sever(p, pick([B.ARL, B.ARR, B.FOL, B.FOR, B.THL, B.THR, B.SHL, B.SHR]), Math.cos(a) * 190 * k, Math.sin(a) * 190 * k, 260 * k); for (let i = 0; i < 6; i++) if (!less) ST.lump(p.x, z + 8, p.y, Math.cos(a) * rand(30, 200) + rand(-60, 60), rand(80, 300), Math.sin(a) * rand(30, 200) + rand(-60, 60), rand(.5, 1.5)); }
      if (p.state === 'walk' && !live) continue; if (p.rag) RG.push(p.rag, -1, Math.cos(a) * 260 * k, Math.sin(a) * 260 * k, 230 * k); else if (p.state === 'fly') { p.vx = Math.cos(a) * 300 * k; p.vy = Math.sin(a) * 300 * k; p.vz = 420 * k; } }
  }
  R.on('bang', c => blasted(c.x, c.y, groundH(c.x, c.y) + 8, c === R.car || c.lastBy === R.foot ? R.foot : null, 1.15));

  // ---------------------------------------------------------------- the beasts. Quickly, and no more said about it
  function beast(b, kind, n, a, x, h, y) { b.life = (b.life ?? (kind === 'cow' ? 220 : 45)) - n; spray(x ?? b.x, h ?? groundH(b.x, b.y) + (b.z || 0) + 11, y ?? b.y, Math.cos(a), .1, Math.sin(a), clamp(n / 60, .3, 1.4), null); if (b.life > 0 || b.dead) return; b.dead = true; b.deadT = 75; if (kind === 'cow') { b.mooT = 0; sfx('cow', { x: b.x, y: b.y, rate: .7 }); pool(null, b.x + rand(-9, 9), b.y + rand(-9, 9), 24); } else b.pool = false; }
  function beasts(dt) { for (const b of G.sheep) if (b.dead) { b.deadT -= dt; if (b.state === 'walk' && !b.pool) { b.state = 'down'; } if (b.state === 'down') { b.downT = 9; if (!b.pool) { b.pool = true; pool(null, b.x, b.y, 12); } if (b.deadT <= 0 && !R.seenByCam(b.x, b.y)) { b.dead = false; b.life = undefined; b.downT = 0; b.x = b.hx; b.y = b.hy; } } } for (const b of G.cows) if (b.dead) { b.wait = 2; b.mooT = 0; b.deadT -= dt; if (b.deadT <= 0 && !R.seenByCam(b.x, b.y)) { b.dead = false; b.life = undefined; } } }

  // ---------------------------------------------------------------- a sheet over them, and a guard beside them
  // the sheet's laid on what's there: every bit of it hangs off whichever part of him is nearest, and it goes where he goes
  const SX = 44, SZ = 26, sheets = [0, 1, 2, 3].map(() => { const g = new THREE.PlaneGeometry(1, 1, SX, SZ).rotateX(-Math.PI / 2); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array((SX + 1) * (SZ + 1) * 3), 3)); const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: '#a3a49f', vertexColors: true, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.visible = false; scene.add(m); return { m, p: null, x: 0, y: 0, h: 0, z: 0 }; }), BULK = [[0, 1, 2.6], [2, 3, 2.7], [0, 2, 2.6], [1, 3, 2.6], [4, 4, 2.7], [0, 5, 1.4], [1, 6, 1.4], [5, 7, 1.2], [6, 8, 1.2], [2, 9, 1.9], [3, 10, 1.9], [9, 11, 1.4], [10, 12, 1.4], [11, 11, 2.2], [12, 12, 2.2]];
  function cover(p) {
    const s = sheets.find(s => !s.p), r = p.rag; if (!s || !p.dead || !r || sheets.some(s => s.p === p)) return; const X = r.x, a = Math.atan2(X[14] - (X[35] + X[38]) / 2, X[12] - (X[33] + X[36]) / 2), k = Math.cos(a), n = Math.sin(a); let lo = 1e9, hi = -1e9, sl = 1e9, sh = -1e9; for (let i = 0; i < 39; i += 3) { const u = X[i] * k + X[i + 2] * n, v = X[i + 2] * k - X[i] * n; lo = Math.min(lo, u); hi = Math.max(hi, u); sl = Math.min(sl, v); sh = Math.max(sh, v); }
    const cu = (lo + hi) / 2, cv = (sl + sh) / 2, L = hi - lo + 10.5, D = sh - sl + 10, ox = cu * k - cv * n, oy = cu * n + cv * k, flat = (p.z || 0) > 7, g0 = flat ? p.z + groundH(p.x, p.y) : 0, q = s.m.geometry.attributes.position, C3 = s.m.geometry.attributes.color, W3 = (of(p).at || 0) * 3; for (let j = 0, i = 0; j <= SZ; j++) for (let c = 0; c <= SX; c++, i++) {
      const u = (c / SX - .5) * L, v = (j / SZ - .5) * D, x = ox + u * k - v * n, y = oy + u * n + v * k, g = flat ? g0 : groundH(x, y); let h = .6; for (const [A, B2, w] of BULK) { const ax = X[A * 3], ay = X[A * 3 + 2], bx = X[B2 * 3] - ax, by = X[B2 * 3 + 2] - ay, t = clamp(((x - ax) * bx + (y - ay) * by) / (bx * bx + by * by || 1), 0, 1), d = hyp(x - ax - bx * t, y - ay - by * t), top = X[A * 3 + 1] + (X[B2 * 3 + 1] - X[A * 3 + 1]) * t - g + w + 1; if (top > h) { const q = Math.max(0, d - w); h = Math.max(h, d < w ? top - .32 * w * (d / w) ** 4 : (top - .32 * w) * Math.exp(-q * .52)); } }
      const edge = Math.min(c, SX - c, j, SZ - j); q.setXYZ(i, u + (edge ? 0 : .7 * Math.sin(v * .9 + 1)), g - (flat ? g0 : groundH(ox, oy)) + h + (edge ? .55 * Math.abs(Math.sin(u * .6 + v * .42 + Math.sin(v * .5) * 1.4)) * Math.min(1, h * .4) + .12 * Math.sin(u * 1.3 - v * .9) : .12 * Math.sin(u * .8 + v * .7)), v + (edge ? 0 : .7 * Math.sin(u * .55)));
      const wx = X[W3], wy = X[W3 + 2], w = less || !of(p).n ? 0 : clamp((3.6 + 1.8 * Math.sin(u * 1.9 + 1) * Math.cos(v * 1.6) - hyp(x - wx, y - wy)) / 1.9, 0, 1) * clamp((h - .8) / 1.2, 0, 1); C3.setXYZ(i, 1 - w * .72, 1 - w * .985, 1 - w * .98); }
    q.needsUpdate = C3.needsUpdate = true; s.m.geometry.computeVertexNormals(); s.p = p; RG.mid(r, HP); s.x = ox - HP.x; s.y = oy - HP.y; s.h = (flat ? g0 : groundH(ox, oy)) - HP.h; s.m.rotation.y = -a; s.m.visible = true; sheeting();
  }
  function sheeting() { for (const s of sheets) { if (!s.p) continue; const r = s.p.rag; if (!r || s.p.gone) { s.p = null; s.m.visible = false; continue; } RG.mid(r, HP); s.m.position.set(HP.x + s.x, HP.h + s.h, HP.y + s.y); } }
  let watchT = 5; function relieve(o) { o.over = null; o.busy = false; if (!o.gone && !o.dead) { if (R.stars) o.mode = 'chase'; else { o.mode = 'beat'; o.way = null; } } }
  function standBy(dt) {
    watchT -= dt; if (watchT <= 0) { watchT = 2.5; if (!R.stars && !R.down) for (const p of dead) { const g = of(p); if (g.stand || p.x > R.INSIDE || t - g.diedAt < 14 || R.dist(p, R.here()) > 1300) continue; let o = R.officers.find(o => !o.gone && o.mode === 'beat' && o.state === 'walk' && !o.busy && !o.dead && R.dist(o, p) < 900); if (!o) { o = R.officers.find(o => o.gone && !o.busy && !o.unit); const i = o ? R.offstage(260, 900, 30) : -1; if (i < 0) continue; Object.assign(o, { gone: false, state: 'walk', x: R.ND[i].x, y: R.ND[i].y, z: 0, wait: 0, say: null, hp: undefined, up: 0, car: null, pose: undefined, item: undefined, gun: false }); } if (R.officers.filter(q => q.over).length > 1) break; o.busy = true; o.over = p; o.mode = 'over'; o.sayT = 2; g.stand = o; break; } }
    for (const o of R.officers) { const p = o.over; if (!p) continue; if (o.gone || o.dead || p.gone || !p.dead || R.stars) { if (p.gore) p.gore.stand = null; relieve(o); continue; } if (o.state !== 'walk') continue; const d = R.dist(o, p); if (d > 30) { const a = Math.atan2(p.y - o.y, p.x - o.x); o.wait = 0; o.face = undefined; R.step(o, Math.cos(a) * 58 * dt, Math.sin(a) * 58 * dt, 7); } else { o.wait = 1; const h = R.here(); o.face = Math.atan2(h.y - o.y, h.x - o.x); if ((o.sayT -= dt) <= 0) { o.sayT = rand(6, 12); if (R.dist(o, h) < 420) o.say = { text: pick(pickMe.guard), t: 2.8 }; } } }
  }
  let passT = 0; function passing(dt) {   // nobody walks by one as if it wasn't there
    passT -= dt; if (passT > 0 || !dead.length) return; passT = .4; for (const p of dead) { const g = of(p); for (const q of G.peds) { if (q.me || q.gone || q.dead || q.roam || q.state !== 'walk' || q.passT > t || Math.abs(q.x - p.x) > 95 || Math.abs(q.y - p.y) > 95) continue; const d = hyp(q.x - p.x, q.y - p.y); if (d > 95) continue; q.passT = t + rand(9, 20); if (g.secret) { g.secret = false; q.say = { text: pick(pickMe.find), t: 2.6 }; sfx('scream', { x: q.x, y: q.y, g: .6 }); R.crime(Math.max(.2, Math.min(1.6, 4 - R.law.heat)), 'Somebody\'s found a body'); if (R.law.seenAt) { R.law.seenAt = { x: p.x, y: p.y }; } } else if (Math.random() < .45) q.say = { text: pick(pickMe.pass), t: 2.2 }; q.flee = rand(1.2, 2.6); q.fleeC = { x: p.x, y: p.y }; q.wait = 0; } }
  }

  // ---------------------------------------------------------------- people with names come back: bandaged, and not one bit pleased
  let castT = 0; const homes = new Map(), greeted = {};
  function returning(dt) {
    castT -= dt; if (castT > 0) return; castT = 1; const C = R.story.cast || {}, h = R.here(), now = clock(); for (const k in C) { const p = C[k]; if (!homes.has(p) && !p.gone && !p.dead) homes.set(p, { x: p.x, y: p.y, face: p.face }); const at = SV.out['cast/' + k]; if (at === undefined) continue; const g = of(p);
      if (p.gone || p.dead) { const due = now - at > REST_M || now < at || !!R.story.job, q = homes.get(p) || p.post; if (!due || !q || R.seenByCam(q.x, q.y) && R.dist(q, h) < 500 && !R.story.job) continue; bury(p); Object.assign(p, { gone: false, state: 'walk', x: q.x, y: q.y, z: 0, face: q.face, wait: 1, say: null, robbed: false, hp: undefined }); g.band = 1; g.until = now + 24; g.raging = true; } else { g.band = 1; if (now - at > 34 || now < at) { delete SV.out['cast/' + k]; g.band = 0; } else if (g.raging !== false && p.state === 'walk' && R.dist(p, h) < 150 && !p.say) { g.raging = false; const [who, text] = pickMe.back[k] || ['', '']; p.say = { text, t: 5.5 }; if (who) R.HUD.note(`${who} is back from the dead`, '#ffd9a0'); } } }
  }
  R.on('inside', id => { for (const p of R.interiors.room?.here || []) { const key = id + '/' + (p.home?.c?.name || p.kind), at = SV.out[key]; if (at === undefined) continue; const now = clock(), g = of(p); if (now >= at && now - at < REST_M && !R.story.job) { p.gone = true; p.x = p.y = GONE; p.state = 'down'; if (p.home?.c?.staff) R.HUD.note('A page in the window: CLOSED OWIN\' TO A BEREAVEMENT', '#ffd9a0'); } else if (now >= at && now - at < 36) { g.band = 1; if (greeted[key] !== at) { greeted[key] = at; const q = p; R.later?.(1); g.tell = t + 1.2; q.tellIt = pick(pickMe.staff); } } else delete SV.out[key]; } });

  // ---------------------------------------------------------------- the end of him
  const gl = document.getElementById('gl'); let gray = false, slow = 0, deadT = 0, deadA = 0;
  R.on('flattened', () => { SV.died++; deadT = 0; deadA = R.cam.yaw; const m = R.me, h = lastHit || { a: rand(0, 6), v: 90 }; slow = 1.05; if (R.onFoot()) { if (!m.rag) { m.vx = Math.cos(h.a) * Math.min(200, h.v); m.vy = Math.sin(h.a) * Math.min(200, h.v); m.vz = 60; if (m.state === 'walk') m.state = 'fly'; limp(m); } const g = of(m); if (!g.n && !less) g.wound([.1, 1.28, .04], .12); g.bleed = 5; if ((h.k === 'rocket' || h.k === 'bang') && !less) g.burn = .7; } m.say = null; R.synth({ type: 'sine', f0: 98, f1: 41, t: 2.6, g: .5 }); R.synth({ type: 'triangle', f0: 233, f1: 116, t: 2.2, g: .12, at: .1 }); });
  R.on('backUp', () => { const m = R.me; lastAt.on = false; up(m); of(m).clear(); gray = false; gl.style.transition = 'filter .3s'; gl.style.filter = ''; slow = 0; lastHit = null; for (const p of [...dead]) if (!R.seenByCam(p.x, p.y) || R.officers.includes(p)) lift(p); });
  function dying(dt) {
    const D = R.down; if (!D) { if (gray) { gray = false; gl.style.filter = ''; } return; } if (D.kind === 'FLATTENED!') { D.kind = pick(CARD); D.sub = pick(SUBS) + BILL(D.fine); D.t = 3; }
    if (D.at !== 'health') return; if (!gray) { gray = true; gl.style.transition = 'filter 1.6s ease-out'; gl.style.filter = 'grayscale(.82) contrast(1.14) brightness(.9)'; } if (slow > 0) { slow -= dt; R.time = .3; } deadT += dt;
  }

  // the last look at him: down close, then up and slowly round, and never through a wall
  function lastLook(dt, v) {
    const D = R.down, r = R.me?.rag; if (!D || D.at !== 'health' || !R.onFoot()) return false; const c = R.cam, m = R.me, z = r ? r.x[7] : groundH(m.x, m.y) + 5, x = r ? (r.x[0] + r.x[6]) / 2 : m.x, y = r ? (r.x[2] + r.x[8]) / 2 : m.y, u = 1 - Math.exp(-deadT * 1.9), a = deadA + deadT * .3, p = .3 + .62 * u; let d = 62 + 34 * u; if (x < R.INSIDE) { for (let q = 14; q <= d; q += 8) if (R.inBuilding(x - Math.cos(a) * Math.cos(p) * q, y - Math.sin(a) * Math.cos(p) * q, 6)) { d = Math.max(20, q - 10); break; } } else if (R.interiors?.room) return false;
    const X = x - Math.cos(a) * Math.cos(p) * d, Y = y - Math.sin(a) * Math.cos(p) * d, h = Math.max(z + 5 + Math.sin(p) * d, groundH(X, Y) + 6); if (deadT < .05 || !lastAt.on) lastAt.set(v.cam.position.x, v.cam.position.y, v.cam.position.z), lastAt.on = true; const k = Math.min(1, dt * 5); lastAt.x += (X - lastAt.x) * k; lastAt.y += (h - lastAt.y) * k; lastAt.z += (Y - lastAt.z) * k; v.cam.position.copy(lastAt); v.cam.lookAt(x, z + 9, y); v.fov = v.cam.fov = 44; v.cam.aspect = v.w / v.h; v.cam.updateProjectionMatrix(); E.skyFollow(v.cam); E.placeSun(x, y, 950); c.x = lastAt.x; c.y = lastAt.z; c.gx = x; c.gz = y; c.gy = z; c.yaw = a; c.init = true; return true;
  }
  const lastAt = new THREE.Vector3();

  // ---------------------------------------------------------------- once a frame
  const GUN = makeGuns(R, { of, harm, where, PH, spray, burst, sever, driver, beast, ST, CELL, RG, limp, shove, mine, BELOW, get less() { return less; }, get dead() { return dead; }, near, quality });
  const FIRE = makeFire(R, { of, die: (p, o) => die(p, o), near, quality, rowOf, NEW });
  let washed = null, ambT = 0;
  function people(dt) {
    const h = R.here(); let full = 0; for (const p of G.peds) {
      const g = p.gore; if (p.gone && !p.me) { if (p.rag || g && (p.dead || g.marked && !g.band || g.life < 100)) bury(p); continue; }
      if (p.dead) { if (p.state === 'walk' || !p.corpse || p.state === 'fly' && !p.rag) { bury(p); if (p.state !== 'fly') continue; } else { p.downT = 1e9; p.say = null; if (g.pale < .5) g.pale += dt * .03; if (g.ambAt && t > g.ambAt) { g.ambAt = 0; if (R.world?.ambulanceTo && p.x < R.INSIDE) R.world.ambulanceTo(p); } } }
      if (p.state === 'fly') { if (!p.rag) { if (Math.abs(p.x - h.x) < 1300 && Math.abs(p.y - h.y) < 1300 || p.me) limp(p); } else { p.vz = 0; if (!(p.z > 3)) p.z = 4; if (p.rag.wet && !p.dead && p.rag.age > 2.2) ashore(p); } } else if (p.rag) { if (p.state === 'down' && p.rag.on && !p.dead) p.downT = Math.max(p.downT, .7); if (p.state === 'walk' || !p.dead && p.state === 'down' && p.downT < .5) { if (R.down && p.me) p.downT = 9; else up(p); } }
      if (p.me && R.down && p.state === 'down') p.downT = 9;
      if (g) { if (g.mix > 0 || g.bleed > 0 || g.life < 100 && !p.dead || g.st) ailing(p, g, dt); if (g.tell && t > g.tell) { g.tell = 0; p.say = { text: p.tellIt, t: 4 }; } } if (p.state === 'walk' && (puddles.length || g && g.prints > 0) && !(p.me && R.car)) feet(p, dt);
    }
  }
  function ashore(p) { const g = of(p); if (g.life < 45) { harm(p, 60, { by: g.by, kind: 'fall' }); return; } if (p.me) { RG.drop(p); p.state = 'walk'; p.z = 0; return; } R.addText(p.x, p.y - 30, 'SPLOOSH', '#bfe3ff', 26); const q = E.riverNear(p.x, p.y), k = (q.h + 30) / Math.max(1, q.d), X = q.x + (p.x - q.x) * k, Y = q.y + (p.y - q.y) * k; RG.drop(p); p.x = X; p.y = Y; p.z = 0; p.state = 'down'; p.downT = 2; p.lieA = 1; g.soak *= .2; }
  function update(dt) {
    if (G.state !== 'race') return; t += dt; dying(dt); people(dt); RG.update(dt); GUN.update(dt); FIRE.update(dt); rolling(dt); beasts(dt); standBy(dt); passing(dt); returning(dt); for (const c of G.cars) if (!(c.sunk > 0)) tyres(c, dt);
    for (let k = puddles.length - 1; k >= 0; k--) if (puddles[k].until < t || puddles[k].s.full !== puddles[k].life) puddles.splice(k, 1);
    for (const c of G.cars) if (c.burn > 0 && c.dead) for (const p of G.peds) if (!p.gone && !p.me && Math.abs(p.x - c.x) < 34 && Math.abs(p.y - c.y) < 34) { if (!FIRE.light(p, rand(5, 8)) && !(p.gore.fire > 0)) { const g = of(p); g.burn = Math.min(1, g.burn + dt * .35); if (!p.dead) { g.life -= dt * 16; g.last = t; if (g.life <= 0) die(p, { by: g.by, kind: 'fire' }); } } }
    // what's on himself: the rain takes it slowly, the river at once, and a change of clothes altogether
    const m = R.me, g = m.gore; if (g && !R.down) { if (washed !== m.outfit) { washed = m.outfit; g.soak = 0; g.n = g.nw = 0; g.burn = 0; } const wet = R.moves?.swimming ? .7 : !R.inside && R.clock.rain > .2 ? R.clock.rain * .02 : 0; if (wet && g.soak > 0) { g.soak = Math.max(0, g.soak - wet * dt); if (R.moves?.swimming && Math.random() < dt * 5) R.puff(m.x, m.y, 2, '#7a1010', 20, 5, .9, 0, 'puff', 1); } if (R.hp > 88 && g.n && t - g.last > 14) { g.n--; } if (g.burn > 0) g.burn = Math.max(0, g.burn - dt * .02); } if (hurtT > 0) hurtT -= dt * .8;
    if ((ambT -= dt) <= 0) { ambT = 3; for (const p of [...dead]) if (R.dist(p, R.here()) > 2600 && t - of(p).diedAt > 40 && !R.world?.brigade?.busyWith?.(p)) lift(p); }
  }
  function draw(dt) { if (G.paused) dt = 0; ST.update(dt); if (NEW && !less) { for (const p of all) { const g = p.gore; if (!g || p.gone) continue; if (g.off && near(p.x, p.y, 1200)) ends(p, g); if (p.rag?.wet && g.marked && dt > 0 && !(g.seaT > t) && (g.seaN = (g.seaN || 0) + 1) < 16) { g.seaT = t + .9; const X = p.rag.x, a = rand(0, 6); ST.stain(CELL.pool, X[18] + rand(-3, 3), p.rag.sea + .4, X[20] + rand(-3, 3), 0, 1, 0, 6, Math.cos(a), 0, Math.sin(a), { to: rand(20, 34), in: 9, life: 14, str: .42, kind: -1, len: rand(.6, .95) }); } } ST.stumps(); } sheeting(); GUN.draw(dt); FIRE.draw(dt); }
  function hud(x, W, H, o) { if (hurtT > 0 && !less) { const g = x.createRadialGradient(W / 2, H / 2, H * .42, W / 2, H / 2, H * .85); g.addColorStop(0, 'rgba(120,0,0,0)'); g.addColorStop(1, `rgba(120,0,0,${.42 * Math.min(1, hurtT)})`); x.fillStyle = g; x.fillRect(0, 0, W, H); } GUN.hud(x, W, H, o); }

  // ---------------------------------------------------------------- Blood: Full or Less, on the pause menu
  const row = document.createElement('div'), bs = [['FULL', false], ['LESS', true]].map(([n, v]) => { const b = document.createElement('button'); b.className = 'small'; b.textContent = n; b.dataset.blood = n.toLowerCase(); b.addEventListener('click', e => { e.stopPropagation(); setLess(v); }); return b; }); row.className = 'mappick gfxpick bloodpick'; row.append('BLOOD: ', bs[0], ' ', bs[1]); document.querySelector('#pause .gfxpick')?.after(row);
  function setLess(v) { less = v; try { localStorage.setItem('gtsj.blood', v ? 'less' : 'full'); } catch (_) {} bs[0].classList.toggle('on', !v); bs[1].classList.toggle('on', v); for (const b of bs) b.style.outline = b.classList.contains('on') ? '3px solid #ffd400' : ''; if (v) { ST.clear(); puddles.length = 0; for (const p of all) if (p.gore) { p.gore.off = null; if (NEW) p.lost = null; p.gore.soak = 0; } } } setLess(less);

  return {
    update, draw, hud, loose, key: k => GUN.key(k), camera: (dt, v) => lastLook(dt, v) || GUN.camera(dt, v), people: () => [],
    reset() { SV = R.slot('gore', { dead: 0, guards: 0, died: 0, heads: 0, out: {} }); RG.reset(); ST.clear(); GUN.reset(); FIRE.reset(); for (const p of all) if (p.gore) { p.gore.clear(); p.dead = false; p.corpse = false; p.rag = null; } dead = []; kills.length = puddles.length = slumped.length = LOOSE.length = 0; homes.clear(); for (const s of sheets) { s.p = null; s.m.visible = false; } for (const o of R.officers || []) { o.busy = false; o.over = null; } gray = false; gl.style.filter = ''; slow = 0; lastHit = null; washed = null; for (const b of [...(G.sheep || []), ...(G.cows || [])]) b.dead = false; },
    // for the others. bleed: index.html's own; true: it's been seen to here. ray: combat.js's straight shots. talk, taken: the ambulance's (worldaid.js). spare: garda.js, when it's out of men
    bleed(o, c, sp) { if (less) return false; if (o.state === 'fly' && o.hx !== undefined) { const a = Math.atan2(c.vy, c.vx); beast(o, 'sheep', Math.max(6, sp * .25), a); ST.onCar(c, o.x, groundH(o.x, o.y) + 10, o.y, -Math.cos(a), 0, -Math.sin(a), CELL.splat, clamp(sp / 60, 3, 7)); } return true; },
    ray: GUN.ray, cocked: GUN.cocked, get sawing() { return GUN.sawing; }, finish: GUN.finish, armed: GUN.armed, backRoom: GUN.backRoom, get sens() { return GUN.sens; }, blasted, harm, die, body, light: FIRE.light, sever, burst, spray, pool, limp, bury, of, driver, beast, cover, RG, ST, setLess, get less() { return less; }, get dead() { return dead; }, get count() { return SV; }, isDead: p => !!p.dead, stats: () => SV,
    talk(p) { return p.dead ? pick(pickMe.gone) : of(p).life < 60 ? pick(pickMe.save) : null; }, mended(p) { if (p.dead) cover(p); }, taken(p) { if (p.dead) { lift(p); return true; } const g = p.gore; if (g) { bury(p); } if (!p.w) { if (p.cast) { p.state = 'walk'; p.z = 0; return true; } Object.assign(p, { gone: true, state: 'walk', x: GONE, y: GONE, z: 0 }); return true; } return false; },
    spare(u) { const o = R.officers.filter(o => o.dead && (o.unit || '') === u).sort((a, b) => of(a).diedAt - of(b).diedAt)[0]; if (!o || t - of(o).diedAt < 25 && dead.length < 14) return undefined; lift(o); return o; },
  };
}
