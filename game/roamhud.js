// The screen furniture for Grand Theft St Johnston: the radar, the big map, money, stars, what to do next and who's talking.
import { makeBigMap } from './bigmap.js';
export function makeRoamHUD(R) {
  const { E, G, S, ND, graph, T, N, save, PLACES } = R, { clamp } = E, F = (n, b = '') => `${b}${n}px Impact, "Arial Black", sans-serif`, UI = (n, b = '600 ') => `${b}${n}px system-ui, sans-serif`;
  const notes = []; let over = null, veh = null, place = null, shown = save.money, last = 0;
  // the roads once, as paths in the ground's own units
  // (in squares of the map, each made the first time it's in view: there's far too much of it to draw the lot)
  const main = new Path2D(), trunk = new Path2D(), river = new Path2D(), TILE = 4000, tiles = new Map(), NB = new Map(), HB = new Map(), into = (m, x, y, o) => { const k = Math.floor(x / TILE) * 4096 + Math.floor(y / TILE); let l = m.get(k); if (!l) m.set(k, l = []); l.push(o); };
  { for (let i = 0; i <= N; i += 4) { const p = T[i % N]; i ? main.lineTo(p.x, p.y) : main.moveTo(p.x, p.y); } main.closePath();
    for (const r of E.SIDE) if (r.code < 2) r.pts.forEach((p, i) => i ? trunk.lineTo(p.x, p.y) : trunk.moveTo(p.x, p.y));
    if (E.WATER) for (const q of E.WATER.polys) for (const P of [q.P, ...q.holes]) { for (let i = 0; i < P.length; i += 2) i ? river.lineTo(P[i], P[i + 1]) : river.moveTo(P[i], P[i + 1]); river.closePath(); }
    else { const [a, b] = E.RIV_BANKS; a.forEach((p, i) => i ? river.lineTo(p.x, p.y) : river.moveTo(p.x, p.y)); for (let i = b.length - 1; i >= 0; i--) river.lineTo(b[i].x, b[i].y); river.closePath(); }
    for (const i of graph.all) if (ND[i].loop < 0) into(NB, ND[i].x, ND[i].y, i); for (const q of E.buildings) if (!q.prop) into(HB, q.x, q.y, q); }
  function tile(k) {
    let t = tiles.get(k); if (t) return t; tiles.set(k, t = { side: new Path2D(), lane: new Path2D(), houses: new Path2D() });
    for (const i of NB.get(k) || []) for (const j of ND[i].to) if (j < i || ND[j].loop >= 0) { const p = ND[i].code < 3 ? t.side : t.lane; p.moveTo(ND[i].x, ND[i].y); p.lineTo(ND[j].x, ND[j].y); }
    for (const q of HB.get(k) || []) { const c = Math.cos(q.a), s = Math.sin(q.a), w = q.w / 2, h = q.h / 2; [[-w, -h], [w, -h], [w, h], [-w, h]].forEach(([x, y], k) => { const X = q.x + x * c - y * s, Y = q.y + x * s + y * c; k ? t.houses.lineTo(X, Y) : t.houses.moveTo(X, Y); }); t.houses.closePath(); } return t;
  }
  const seen = []; function look(x0, y0, x1, y1) { seen.length = 0; for (let i = Math.floor(x0 / TILE); i <= Math.floor(x1 / TILE); i++) for (let j = Math.floor(y0 / TILE); j <= Math.floor(y1 / TILE); j++) { const k = i * 4096 + j; if (NB.has(k) || HB.has(k)) seen.push(tile(k)); } }
  const padUsed = () => E.pads.some(p => p.used), names = () => E.TOUCH() ? { inout: 'IN/OUT', press: 'USE', dig: 'HIT', map: 'MAP' } : padUsed() ? { inout: E.padName('yock'), press: E.padName(R.car ? 'use' : 'gas'), quit: E.padName('brake'), dig: E.padName('brake'), map: E.padName('reset') } : { inout: 'F', press: 'E', quit: 'X', dig: 'Q', map: 'M' };
  const fill = t => { const n = names(); return t.replace(/\{(\w+)\}/g, (_, k) => n[k] || k); };
  function text(x, t, X, Y, col = '#fff', font, align = 'left', w = 4) { x.font = font; x.textAlign = align; x.lineJoin = 'round'; x.lineWidth = w; x.strokeStyle = 'rgba(0,0,0,.85)'; x.strokeText(t, X, Y); x.fillStyle = col; x.fillText(t, X, Y); }
  function wrap(x, t, w) { const out = []; let l = ''; for (const q of t.split(' ')) { const m = l ? l + ' ' + q : q; if (x.measureText(m).width > w && l) { out.push(l); l = q; } else l = m; } out.push(l); return out; }
  function box(x, X, Y, W, H, r) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + W, Y, X + W, Y + H, r); x.arcTo(X + W, Y + H, X, Y + H, r); x.arcTo(X, Y + H, X, Y, r); x.arcTo(X, Y, X + W, Y, r); x.closePath(); }
  function star(x, X, Y, r, col, line) { x.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? r * 0.45 : r; x.lineTo(X + Math.cos(a) * q, Y + Math.sin(a) * q); } x.closePath(); x.lineWidth = 3; x.strokeStyle = line; x.stroke(); x.fillStyle = col; x.fill(); }

  const LAYERS = [['lane', 2.2, '#9a9a8c'], ['side', 3.2, '#c3c1b0'], [trunk, 4.2, '#e0c88a'], [main, 5, '#f0ead2']];
  function ground(x, k, big) {   // roads, river and houses, with the canvas already in the ground's units; k: how many pixels a unit is. (look() first)
    x.fillStyle = '#3f6f8f'; x.fill(river, 'evenodd'); if (k > 0.03) { x.fillStyle = big ? '#6b6a5c' : '#5d6455'; for (const t of seen) x.fill(t.houses); } x.lineJoin = x.lineCap = 'round'; const thin = clamp(k / 0.022, 0.45, 1);
    for (const [p, w, c] of LAYERS) { if (p === 'lane' && k < 0.011) continue; for (const q of typeof p === 'string' ? seen : [0]) { const l = q ? q[p] : p; x.strokeStyle = 'rgba(0,0,0,.5)'; x.lineWidth = (w * thin + 1.6) / k; x.stroke(l); } for (const q of typeof p === 'string' ? seen : [0]) { const l = q ? q[p] : p; x.strokeStyle = c; x.lineWidth = w * thin / k; x.stroke(l); } }
    for (const q of ways) if (q.L.length > 1) { x.beginPath(); q.L.forEach((i, n) => { const p = ND[i]; n ? x.lineTo(p.x, p.y) : x.moveTo(p.x, p.y); }); x.strokeStyle = q.col; x.lineWidth = 5 / k; x.stroke(); }
  }
  function blip(x, m, r) { x.beginPath(); if (m.car) { x.rect(-r, -r, r * 2, r * 2); } else x.arc(0, 0, r, 0, 7); x.fillStyle = m.col; x.fill(); x.lineWidth = 2; x.strokeStyle = '#000'; x.stroke(); if (m.label) { x.fillStyle = '#111'; x.font = F(r * 1.5); x.textAlign = 'center'; x.fillText(m.label, 0, r * 0.55); } }
  // the way there: gold to where the job wants him, purple to whatever he picked himself (a mark on the map, or something from the book). Nothing else
  const ways = [{ col: '#ffc21a', L: [], key: '', t: 0 }, { col: '#c56bff', L: [], key: '', t: 0 }];
  function plan(marks) {
    ways.forEach((w, k) => { const m = k ? BIG.way || marks.find(q => q.route) : marks.find(q => q.main), key = m ? Math.round(m.x / 60) + ',' + Math.round(m.y / 60) : ''; const same = key === w.key; if (same && R.t < w.t && R.t > w.t - 3) return; w.t = R.t + 1 + k * 0.1; w.key = key;
      const h = R.here(); if (m && same && w.L.length > 2) { let b = -1, bd = 200; for (let i = 0; i < Math.min(60, w.L.length); i++) { const n = ND[w.L[i]], d = Math.hypot(n.x - h.x, n.y - h.y); if (d < bd) { bd = d; b = i; } } if (b >= 0) { if (b > 1) w.L = w.L.slice(b - 1); return; } }   // (still on it: only what's behind him goes)
      w.L = m && Math.hypot(m.x - h.x, m.y - h.y) > 260 ? graph.path(graph.nearest(h.x, h.y), graph.nearest(m.x, m.y)) : []; });
  }
  function radar(x, cx, cy, r, marks) {
    const h = R.here(), k = r / (R.car ? 1700 + Math.abs(R.car.speed) * 1.3 : 1250), a = -R.cam.yaw - Math.PI / 2;
    x.save(); x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fillStyle = 'rgba(52,72,46,.88)'; x.fill(); x.save(); x.clip(); x.translate(cx, cy); x.rotate(a); x.scale(k, k); x.translate(-h.x, -h.y); look(h.x - r / k, h.y - r / k, h.x + r / k, h.y + r / k); ground(x, k); x.restore();
    if (R.stars && Math.floor(R.t * 4) % 2) { x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fillStyle = Math.floor(R.t * 2) % 2 ? 'rgba(255,40,40,.16)' : 'rgba(60,110,255,.2)'; x.fill(); }
    const put = (q, f, edge) => { const dx = (q.x - h.x) * k, dy = (q.y - h.y) * k; let X = dx * Math.cos(a) - dy * Math.sin(a), Y = dx * Math.sin(a) + dy * Math.cos(a); const l = Math.hypot(X, Y); if (l > r - 8) { if (!edge) return; X *= (r - 8) / l; Y *= (r - 8) / l; } x.save(); x.translate(cx + X, cy + Y); f(); x.restore(); };
    for (const o of R.officers) if (!o.gone) put(o, () => { x.fillStyle = '#6aa8ff'; x.beginPath(); x.arc(0, 0, 3, 0, 7); x.fill(); });
    for (const c of G.cars) if (c.copOn && !c.dead) put(c, () => { x.fillStyle = Math.floor(R.t * 6) % 2 ? '#ff5a5a' : '#6aa8ff'; x.beginPath(); x.arc(0, 0, 5, 0, 7); x.fill(); x.lineWidth = 1.5; x.strokeStyle = '#fff'; x.stroke(); });
    // where he's bound for is always on it; the rest only when it's near, and eight of them at the most
    const wee = [], shown = []; let fresh = null; for (const m of marks) { if (m.main || m.route || m.way) { shown.push(m); continue; } const D = Math.hypot(m.x - h.x, m.y - h.y); if (m.fresh && (!fresh || D < fresh.D)) fresh = { m, D }; const kind = BIG.kindOf(m); if (D < (kind === 'on' || kind === 'job' ? 2600 : kind === 'door' ? 620 : m.ring || /TO LIFT/.test(m.name || '') ? 900 : R.car ? 520 : 330)) wee.push([D, m]); }
    if (fresh && !R.activities.on) shown.push(fresh.m); wee.sort((a, b) => a[0] - b[0]); let n = 0; for (const [, m] of wee) if (n < 8 && !shown.includes(m) && !shown.some(q => Math.hypot(q.x - m.x, q.y - m.y) * k < 11)) { shown.push(m); n++; }
    for (let i = shown.length - 1; i >= 0; i--) { const m = shown[i]; put(m, () => blip(x, m, 7), m.main || m.route || m.way || m.fresh); }
    put({ x: h.x + Math.cos(-a - Math.PI / 2) * 1e7, y: h.y + Math.sin(-a - Math.PI / 2) * 1e7 }, () => {}, false); { const n = a - Math.PI / 2; text(x, 'N', cx + Math.cos(n) * (r - 1), cy + Math.sin(n) * (r - 1) + 5, '#fff', F(15), 'center', 4); }
    x.translate(cx, cy); x.rotate((R.car ? h.angle : R.me.face ?? 0) + a + Math.PI / 2); x.beginPath(); x.moveTo(0, -9); x.lineTo(7, 7); x.lineTo(0, 3); x.lineTo(-7, 7); x.closePath(); x.fillStyle = '#fff'; x.fill(); x.lineWidth = 2; x.strokeStyle = '#000'; x.stroke(); x.restore();
    // health round one side, puff (or the boost) round the other
    const arc = (f, from, dir, c) => { x.lineWidth = 7; x.lineCap = 'butt'; x.beginPath(); x.arc(cx, cy, r + 5, from, from + dir * 2.7, dir < 0); x.strokeStyle = 'rgba(0,0,0,.6)'; x.stroke(); if (f > 0.005) { x.beginPath(); x.arc(cx, cy, r + 5, from, from + dir * 2.7 * f, dir < 0); x.strokeStyle = c; x.stroke(); } };
    arc(clamp(R.hp / 100, 0, 1), Math.PI / 2 + 0.22, 1, R.hp < 30 ? '#ff5040' : '#6fd05a'); arc(R.car ? clamp(R.car.boost, 0, 1) : R.wind, Math.PI / 2 - 0.22, -1, R.car ? '#ff9a2e' : '#5ab8ff');
  }

  function draw() {
    const x = G.ctx, W = G.W, H = G.H, touch = E.TOUCH(), small = H < 520 || W < 700, now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now; if (G.state !== 'race') return;
    const st = R.story, marks = R.marks(); plan(marks); x.save(); x.globalAlpha = 1; x.textBaseline = 'alphabetic';
    if (R.map && !G.paused) { BIG.draw(x, W, H, marks); x.restore(); return; } BIG.closed();
    // over the ring on the ground: how far off it is
    const h = R.human(), m0 = marks.find(m => m.main) || BIG.way && marks.find(m => m.way) || !R.activities.on && marks.find(m => m.fresh && Math.hypot(m.x - h.x, m.y - h.y) < 4500); if (m0 && !R.down && !R.inside) { const d = Math.hypot(m0.x - h.x, m0.y - h.y), s = E.proj(m0.x, 74, m0.y); if (s && s[0] > 0 && s[0] < W && s[1] > 0 && s[1] < H && d > 70) { const y = s[1] + Math.sin(now * 0.005) * 4; x.beginPath(); x.moveTo(s[0] - 9, y - 9); x.lineTo(s[0] + 9, y - 9); x.lineTo(s[0], y + 5); x.closePath(); x.fillStyle = m0.col; x.fill(); x.lineWidth = 2.5; x.strokeStyle = '#000'; x.stroke(); text(x, Math.round(d / S / 10) * 10 + ' m', s[0], y - 15, '#fff', UI(12, 'bold '), 'center', 3); } }
    const tall = touch && H > W, r = touch ? 50 : small ? 62 : 88; radar(x, touch ? 64 : r + 22, touch ? 66 : H - r - 24, r, marks);
    // money and stars
    shown += (save.money - shown) * Math.min(1, dt * 6); if (Math.abs(shown - save.money) < 0.6) shown = save.money; const right = W - 18; text(x, '€' + String(Math.round(shown)).padStart(6, '0'), right, small ? 34 : 46, '#8fe08a', F(small ? 26 : 38), 'right', 6);
    const lose = R.stars && R.unseen > 0.8; for (let k = 0; k < 5; k++) { const on = k < R.stars, sz = small ? 9 : 13; if (!R.stars && k) break; if (!R.stars) break; star(x, right - 12 - (4 - k) * sz * 2.2, small ? 54 : 74, sz, on ? lose && Math.floor(R.t * 4) % 2 ? '#fff8d0' : '#ffd400' : 'rgba(30,30,30,.55)', '#000'); }
    if (R.stars) text(x, R.unseen > 0.8 ? 'STAY OUT OF SIGHT' : 'THE GUARDS ARE AFTER YE', right, small ? 80 : 108, R.unseen > 0.8 ? '#cfe6ff' : '#ff9a8a', UI(small ? 11 : 13, 'bold '), 'right', 3);
    if (R.getting > 0.15 && !R.down) { const w = 200, X = W / 2 - w / 2, Y = H * 0.6; text(x, R.car ? 'DRIVE!' : 'RUN!', W / 2, Y - 8, '#ff6a5a', F(28), 'center', 5); x.fillStyle = 'rgba(0,0,0,.6)'; x.fillRect(X, Y, w, 10); x.fillStyle = '#6aa8ff'; x.fillRect(X, Y, w * clamp(R.getting / (R.gettingMax || 1), 0, 1), 10); }
    // speed
    if (R.car && !touch) { text(x, Math.round(Math.abs(R.car.speed) * E.KMH) + ' km/h', right, H - 24, '#fff', F(small ? 22 : 30), 'right', 5); const k = clamp(R.car.hp / 100, 0, 1); x.fillStyle = 'rgba(0,0,0,.55)'; x.fillRect(right - 120, H - 16, 120, 6); x.fillStyle = k < 0.3 ? '#ff5040' : '#cfcfcf'; x.fillRect(right - 120, H - 16, 120 * k, 6); }
    if (veh && veh.t > 0) { veh.t -= dt; x.globalAlpha = clamp(veh.t, 0, 1); text(x, veh.text, right, touch ? tall ? 172 : 118 : H - (small ? 54 : 66), '#ffe9a0', F(small ? 18 : 24), 'right', 5); x.globalAlpha = 1; }
    if (place && place.t > 0 && !(touch && veh && veh.t > 0)) { place.t -= dt; x.globalAlpha = clamp(Math.min(place.t, 4 - place.t) * 2, 0, 1); const py = touch ? tall ? 172 : 118 : H - (small ? 78 : 104); text(x, place.name, W - 18, py, '#fff', F(small ? 24 : 36), 'right', 6); if (place.tag) text(x, place.tag, W - 18, py - (small ? 20 : 38), '#ffd400', UI(13, 'italic '), 'right', 3); x.globalAlpha = 1; }
    // notes, down the left
    let ny = touch ? (tall ? 214 : 148) + (R.armour > 0 ? 14 : 0) : 34; const lots = touch && !tall ? 2 : small ? 3 : 5; for (let i = 0; i < Math.min(lots, notes.length); i++) { const n = notes[i]; n.t -= dt; if (n.t <= 0) { notes.splice(i--, 1); continue; } x.globalAlpha = clamp(n.t * 2, 0, 1); x.font = UI(small ? 14 : 17, 'bold '); n.L ||= wrap(x, n.text, touch && tall ? W - 150 : Math.min(W - 36, Math.max(300, W * 0.42))); for (const l of n.L) { text(x, l, 18, ny, n.col, UI(small ? 14 : 17, 'bold '), 'left', 4); ny += small ? 18 : 23; } ny += 2; } x.globalAlpha = 1;
    if (st.clock > 0) { const c = Math.ceil(st.clock); text(x, `${Math.floor(c / 60)}:${String(c % 60).padStart(2, '0')}`, W / 2, small ? 40 : 52, c <= 15 && Math.floor(now / 250) % 2 ? '#ff5a4a' : '#fff', F(small ? 30 : 42), 'center', 6); }
    // what to do, and who's talking, along the bottom
    const mid = W / 2, wmax = Math.min(W - (touch ? 260 : 2 * (r * 2 + 60)), 640) > 260 ? Math.min(W - (touch ? 260 : 2 * (r * 2 + 60)), 640) : W - 40; let y = touch ? H * 0.42 : H - 30; const cardY = touch ? H * 0.6 : H * 0.36;
    const lines = (t, font, col, lh) => { x.font = font; const l = wrap(x, t, wmax); for (let i = l.length - 1; i >= 0; i--) { text(x, l[i], mid, y, col, font, 'center', 5); y -= lh; } y -= 4; };
    if (!R.down && !R.menu.open) { let hint = st.hint; if (!hint) for (const m of R.mods) { const q = m.hint && m.hint(); if (q && (!hint || /\{press\}/.test(q) && !/\{press\}/.test(hint))) hint = q; }   // (one line: whatever the button would do beats good advice)
      if (!hint && !R.inside && R.onFoot() && !R.stars) { const c = R.nearestCar(); if (c) hint = `{inout}: ${c.ai || c.copOn ? 'turf them out of' : 'get into'} ${c.name}`; } if (hint) lines(fill(hint), UI(small ? 14 : 16, 'bold '), '#ffe9a0', 20); if (st.text) lines(st.text, F(small ? 18 : 23), '#fff', 28); }
    const q = st.talk; if (q && !R.down) lines(`${q.who}: ${q.text}`, UI(small ? 15 : 19), '#d8ecff', 25);
    if (R.armour > 0) { x.fillStyle = 'rgba(0,0,0,.55)'; const X = touch ? 14 : 22, Y = touch ? 126 : H - r * 2 - 46; x.fillRect(X, Y, 90, 7); x.fillStyle = '#cfd6e6'; x.fillRect(X, Y, 90 * R.armour / 100, 7); }
    if (!R.down) for (const m of R.mods) if (m.hud) { x.save(); m.hud(x, W, H, { small, touch, text, F, UI, star, box, fill, r }); x.restore(); }
    const c = R.down ? { big: R.down.kind, sub: R.down.sub, col: '#ff5a4a', t: 2 } : st.card || over; if (over && (over.t -= dt) <= 0) over = null; if (c) { if (R.down) { x.fillStyle = `rgba(0,0,0,${clamp((3.8 - R.down.t) * 0.3, 0, R.gore ? 0.26 : 0.6)})`; x.fillRect(0, 0, W, H); } x.globalAlpha = clamp(c.t * 1.5, 0, 1); text(x, c.big, mid, cardY, c.col, F(clamp(W / (touch ? 20 : 14), 26, 84)), 'center', 9); if (c.sub) text(x, c.sub, mid, cardY + (small ? 26 : 40), '#fff', UI(small ? 14 : 20, 'bold '), 'center', 4); x.globalAlpha = 1; }
    x.restore();
  }
  const BIG = makeBigMap(R, { text, F, UI, box, fill, blip, ground, look, towns: E.MAP?.PLACE_NAMES || E.VILLAGES.map(v => [v.name, 0, v.x / S, v.y / S, v.r / S, 1]) });
  return { draw, big: BIG, marks: () => BIG.way ? [{ x: BIG.way.x, y: BIG.way.y, col: '#c56bff', name: BIG.way.name, way: true, ring: true, r: 42 }] : [], card(big, sub = '', col = '#ffd400', t = 3) { over = { big, sub, col, t }; }, note(t, col = '#fff') { if (notes.some(n => n.text === t && n.t > 3)) return; notes.push({ text: t, col, t: notes.length > 2 ? 3 : 4.5 }); if (notes.length > 7) notes.shift(); }, vehicle(n) { veh = { text: (n || '').replace(/^(a|the|yer own) /, '').toUpperCase(), t: 3 }; }, place(name, tag) { place = { name, tag: tag || '', t: 4 }; }, get route() { return ways[1].L.length ? ways[1].L : ways[0].L; }, reset() { notes.length = 0; over = veh = place = null; BIG.clear(); } };
}
