// Bakes the real map into maps/foyle.js. Runs in a browser (there is no node or python on the PC it was made on):
//   1. put the raw data in tools/_osm/ (not committed): bld.json roads.json water.json land.json things.json (Overpass, bbox
//      54.82,-7.56,54.985,-7.38, "out geom tags": way["building"], way["highway"], water, land use, and everything else of interest)
//      and N54W008.tif (Copernicus GLO-30, see tools/bake_dem.py for where from)
//      and the same five in tools/_osm/city/ for Derry (bbox 54.955,-7.42,55.055,-7.23), and in tools/_osm/gap/ for the corner between them (54.930,-7.385,54.958,-7.335), with N55W008.tif: latitude 55 goes through the middle of the city
//   2. perl tools/bake-recv.pl OUTDIR   (this page can't write to disk, so it posts what it makes to that, on port 8301)
//   3. open tools/bake-map.html on any local web server; foyle.js, log.txt and the check pictures land in OUTDIR
// Map data © OpenStreetMap contributors (ODbL). Heights: Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018.
import * as OLD from '../maps/donegal.js';
import { NAMES, CITY_NAMES, KIND_OF } from './bake-names.js';

const out = [], log = (...a) => { const s = a.map(v => typeof v === 'string' ? v : JSON.stringify(v)).join(' '); out.push(s); document.getElementById('log').textContent += s + '\n'; };
const post = (n, b) => fetch('http://127.0.0.1:8301/' + n, { method: 'POST', body: b, mode: 'no-cors' });
const KX = 111320 * Math.cos(54.94 * Math.PI / 180), KY = 110574, X = lon => (lon + 7.445) * KX, Y = lat => (54.94 - lat) * KY;
const { hypot, abs, min, max, round, floor, ceil, PI } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v, G = 7.5;   // G: game units to the metre
const hash = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - floor(v); };

// ------------------------------------------------------------ what's in and what's out
// The heights cover the whole rectangle; roads and houses stop at LIMIT: all of the Donegal side, and on the other bank a strip along the A5. Derry: the middle of the city, both sides of the river, and the roads in to it from Killea, Carrigans and Newbuildings
const LIMIT = [[-7260, -4860], [2900, -4860], [2900, -5500], [4500, -6250], [6000, -6650], [6100, -7300], [7000, -7600], [8400, -7600], [9300, -7100], [9350, -5000], [8700, -4700], [7400, -3700], [6300, -1700], [5900, -1200], [5000, 700], [4060, 700], [3000, 2300], [2600, 6900], [1950, 8300], [1750, 10200], [900, 11250], [620, 12200], [-250, 13180], [-7260, 13180]];
// Strabane: only what's round the bridges and the middle of the town. In these two the estates go, the main roads and the houses along them stay
const THIN = [[[-1040, 13300], [-1250, 12930], [-1560, 12690], [-2100, 12420], [-2500, 13300]], [[-820, 12600], [-700, 12050], [-880, 11600], [-640, 10900], [-200, 10500], [1000, 10900], [900, 12600], [-100, 13300], [-760, 13300]]];
const BOX = { x0: -7850, y0: -8275, x1: 10150, y1: 13775, step: 25 };
const GAME_HW = [85, 72, 60, 46, 32, 26], DRIVE_HW = 18;   // half widths the game draws the classes at, game units (index.html's SIDE_HW), and a private lane's
const F = { START: 1, END: 2, PRI0: 4, PRI1: 8, PRIVATE: 16, TRUNK: 32, BRIDGE: 64, ONEWAY: 128, LIT: 256, TOWN: 512, ROUND: 1024, ROUGH: 2048, NORTH: 4096 };

// ------------------------------------------------------------ geometry
const inPoly = (x, y, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [d, e] = P[j]; if ((b > y) !== (e > y) && x < (d - a) * (y - b) / (e - b) + a) c = !c; } return c; };
const area = P => { let s = 0; for (let i = 0, j = P.length - 1; i < P.length; j = i++) s += P[j][0] * P[i][1] - P[i][0] * P[j][1]; return s / 2; };
const segNear = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1), px = a[0] + dx * t, py = a[1] + dy * t; return { d: hypot(px - x, py - y), t, x: px, y: py }; };
const len = P => { let s = 0; for (let i = 1; i < P.length; i++) s += hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return s; };
function rdp(P, e) {
  if (P.length < 3) return P; const keep = new Uint8Array(P.length); keep[0] = keep[P.length - 1] = 1; const st = [[0, P.length - 1]];
  while (st.length) { const [a, b] = st.pop(); let bd = e, bi = -1; for (let i = a + 1; i < b; i++) { const d = segNear(P[i][0], P[i][1], P[a], P[b]).d; if (d > bd) { bd = d; bi = i; } } if (bi > 0) { keep[bi] = 1; st.push([a, bi], [bi, b]); } }
  return P.filter((_, i) => keep[i]);
}
const rdpRing = (P, e) => { if (P.length < 5) return P; let k = 0, bd = 0; P.forEach((p, i) => { const d = hypot(p[0] - P[0][0], p[1] - P[0][1]); if (d > bd) { bd = d; k = i; } }); return [...rdp(P.slice(0, k + 1), e).slice(0, -1), ...rdp([...P.slice(k), P[0]], e).slice(0, -1)]; };
function dense(P, step) { const o = [P[0]]; for (let i = 1; i < P.length; i++) { const [a, b] = [P[i - 1], P[i]], n = ceil(hypot(b[0] - a[0], b[1] - a[1]) / step); for (let k = 1; k <= n; k++) o.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } return o; }
class Index {   // things by the 50 m square they're in
  constructor(c = 50) { this.c = c; this.m = new Map(); } key(i, j) { return i * 65536 + j; }
  add(x0, y0, x1, y1, o) { const c = this.c; for (let i = floor(x0 / c); i <= floor(x1 / c); i++) for (let j = floor(y0 / c); j <= floor(y1 / c); j++) { const k = this.key(i, j), l = this.m.get(k); l ? l.push(o) : this.m.set(k, [o]); } }
  at(x, y, r = 0) { const c = this.c, s = new Set(); for (let i = floor((x - r) / c); i <= floor((x + r) / c); i++) for (let j = floor((y - r) / c); j <= floor((y + r) / c); j++) for (const o of this.m.get(this.key(i, j)) || []) s.add(o); return s; }
}
const geo = e => (e.geometry || []).filter(Boolean).map(p => [X(p.lon), Y(p.lat)]);
const mid = e => { if (e.lat) return [X(e.lon), Y(e.lat)]; const g = geo(e); if (!g.length) return null; const s = g.reduce((a, p) => [a[0] + p[0], a[1] + p[1]], [0, 0]); return [s[0] / g.length, s[1] / g.length]; };
const inside = (x, y) => inPoly(x, y, LIMIT), thin = (x, y) => THIN.some(P => inPoly(x, y, P));

// ------------------------------------------------------------ the raw data
async function tiff(url) {   // a tiled, deflated, floating point GeoTIFF
  const b = await (await fetch(url)).arrayBuffer(), v = new DataView(b), le = v.getUint16(0) === 0x4949, u16 = o => v.getUint16(o, le), u32 = o => v.getUint32(o, le), at = u32(4), T = {};
  for (let i = 0; i < u16(at); i++) { const e = at + 2 + i * 12, ty = u16(e + 2), c = u32(e + 4), sz = { 3: 2, 4: 4, 12: 8 }[ty] || 1, p = sz * c > 4 ? u32(e + 8) : e + 8; T[u16(e)] = Array.from({ length: min(c, 9999) }, (_, k) => ty === 3 ? u16(p + k * 2) : ty === 4 ? u32(p + k * 4) : ty === 12 ? v.getFloat64(p + k * 8, le) : v.getUint8(p + k)); }
  const [W] = T[256], [H] = T[257], [tw] = T[322], [th] = T[323], A = new Float32Array(W * H), nx = ceil(W / tw); if (T[317][0] !== 3) throw Error('predictor ' + T[317]);
  for (let k = 0; k < T[324].length; k++) {
    const d = new Uint8Array(await new Response(new Blob([new Uint8Array(b, T[324][k], T[325][k])]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()), tx = k % nx * tw, ty = floor(k / nx) * th, q = new Uint8Array(tw * 4), f = new Float32Array(q.buffer);
    for (let r = 0; r < th && ty + r < H; r++) { const R = r * tw * 4; for (let i = 1; i < tw * 4; i++) d[R + i] += d[R + i - 1]; for (let i = 0; i < tw; i++) for (let j = 0; j < 4; j++) q[i * 4 + 3 - j] = d[R + j * tw + i]; for (let i = 0; i < tw && tx + i < W; i++) A[(ty + r) * W + tx + i] = f[i]; }
  }
  return { W, H, A, lon0: T[33922][3], lat0: T[33922][4], dx: T[33550][0], dy: T[33550][1] };
}

async function bake() {
const J = async n => (await (await fetch('_osm/' + n + '.json')).json()).elements;
// the city's data goes after the valley's, so that everything in the valley comes out as it was. A big building drawn as a relation counts by its outer walls
const whole = e => e.type !== 'relation' ? [e] : (e.members || []).filter(m => m.role === 'outer' && m.geometry && m.geometry.length > 3 && m.geometry[0].lat === m.geometry.at(-1).lat && m.geometry[0].lon === m.geometry.at(-1).lon).map((m, i) => ({ type: 'way', id: e.id * 10 + i, tags: e.tags, geometry: m.geometry }));
const CITY = new Set(), [BLD, HWY, WAT, LND, THG] = await Promise.all(['bld', 'roads', 'water', 'land', 'things'].map(async n => { const a = await J(n), had = new Set(a.map(e => e.type + e.id)), b = [...await J('city/' + n), ...await J('gap/' + n)].filter(e => { const k = e.type + e.id; return !had.has(k) && had.add(k); }).flatMap(whole); for (const e of b) CITY.add(e); return [...a, ...b]; }));
log('raw: buildings', BLD.length, 'highways', HWY.length, 'water', WAT.length, 'land', LND.length, 'things', THG.length);

// ------------------------------------------------------------ the circuit: kept exactly as it was
const RAW = OLD.RAW_M, N = RAW.length / 2, LP = Array.from({ length: N }, (_, i) => [RAW[i * 2], RAW[i * 2 + 1]]), LI = new Index();
for (let i = 0; i < N; i++) { const a = LP[i], b = LP[(i + 1) % N]; LI.add(min(a[0], b[0]) - 40, min(a[1], b[1]) - 40, max(a[0], b[0]) + 40, max(a[1], b[1]) + 40, { a, b, i }); }
const loopNear = (x, y) => { let r = { d: 1e9 }; for (const s of LI.at(x, y)) { const q = segNear(x, y, s.a, s.b); if (q.d < r.d) { r = q; r.s = s; } } return r; };
const loopH = q => { const a = OLD.ROAD_HDM[q.s.i], b = OLD.ROAD_HDM[(q.s.i + 1) % N]; return (a + (b - a) * q.t) / 10; };
const JUNC = OLD.ROAD_JUNC.map(([x, y, , , code, f]) => { const P = []; for (let i = 0; i < f.length; i += 2) P.push([f[i], f[i + 1]]); const k = P.findIndex(p => hypot(p[0] - x, p[1] - y) < 1.5), n = P[k + 1]; return { x, y, code, a: Math.atan2(n[1] - y, n[0] - x) }; });

// ------------------------------------------------------------ roads
const CODE = { trunk: 0, primary: 0, secondary: 0, trunk_link: 1, primary_link: 1, secondary_link: 1, tertiary: 1, tertiary_link: 2, unclassified: 2, residential: 3, living_street: 3, service: 4, track: 5 };
const strs = [''], str = s => { s = s || ''; let i = strs.indexOf(s); if (i < 0) i = strs.push(s) - 1; return i; };
const RES = LND.filter(e => e.type === 'way' && e.tags.landuse === 'residential').map(geo), inRes = (x, y) => RES.some(P => inPoly(x, y, P));
const VPLACE = THG.filter(e => e.type === 'node' && /^(town|village)$/.test(e.tags.place || '')).map(mid);
let nodes = [], nid = new Map(); const node = (x, y) => { const k = x.toFixed(2) + ',' + y.toFixed(2); let i = nid.get(k); if (i === undefined) { i = nodes.push({ x, y, to: [] }) - 1; nid.set(k, i); } return i; };
let segs = [], loopSegs = 0; const covered = new Uint8Array(N), devs = [];
const speed = t => { const m = /^(\d+)( mph)?$/.exec(t.maxspeed || ''); return m ? (m[2] ? round(+m[1] * 1.609 / 10) * 10 : +m[1]) : 0; };
for (const e of HWY) {
  const t = e.tags, code = CODE[t.highway]; if (e.id === 42963555 /* the lower deck of the Craigavon Bridge: right under the upper one */ || code === undefined || e.type !== 'way' || t.area === 'yes' || t.access === 'no' || /parking_aisle|drive-through|emergency/.test(t.service || '')) continue;
  let fl = 0; const drive = t.service === 'driveway' || (code >= 4 && t.access === 'private'); if (drive) fl |= F.PRIVATE; if (/^trunk|^primary/.test(t.highway)) fl |= F.TRUNK; if (t.bridge) fl |= F.BRIDGE; if (t.oneway === 'yes' || t.junction === 'roundabout') fl |= F.ONEWAY; if (t.lit === 'yes') fl |= F.LIT; if (t.junction === 'roundabout') fl |= F.ROUND;
  if (/unpaved|ground|gravel|grass|dirt|compacted/.test(t.surface || '')) fl |= F.ROUGH;
  const g = geo(e), name = str([t.ref, t.name].filter(Boolean).join('|')), kmh = speed(t);
  for (let i = 1; i < g.length; i++) {
    let a = g[i - 1], b = g[i]; if (hypot(a[0] - b[0], a[1] - b[1]) < 0.01) continue; const ia = inside(...a), ib = inside(...b); if (!ia && !ib) continue; let cut = 0;
    if (ia !== ib) { let lo = ia ? a : b, hi = ia ? b : a; for (let k = 0; k < 24; k++) { const m = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2]; inside(...m) ? lo = m : hi = m; } if (ia) { b = lo; cut = 2; } else { a = lo; cut = 1; } }
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; if (code >= 3 && thin(mx, my) && !(fl & F.BRIDGE)) continue;
    // is this a bit of the circuit itself?
    if (code <= 3) { let on = true, worst = 0; for (const p of dense([a, b], 4)) { const q = loopNear(...p); if (q.d > 9) { on = false; break; } worst = max(worst, q.d); } if (on) { const q = loopNear(mx, my), c = ((q.s.b[0] - q.s.a[0]) * (b[0] - a[0]) + (q.s.b[1] - q.s.a[1]) * (b[1] - a[1])) / hypot(q.s.b[0] - q.s.a[0], q.s.b[1] - q.s.a[1]) / hypot(b[0] - a[0], b[1] - a[1]); if (abs(c) > 0.8 || hypot(a[0] - b[0], a[1] - b[1]) < 9 && abs(c) > 0.5) { loopSegs++; for (const p of dense([a, b], 1)) { const r = loopNear(...p); covered[r.s.i] = 1; devs.push(r.d); } nodes[node(...a)].loop = nodes[node(...b)].loop = true; continue; } } }
    segs.push({ a: node(...a), b: node(...b), code, fl, name, kmh }); if (cut) nodes[cut === 2 ? segs.at(-1).b : segs.at(-1).a].edge = true;
  }
}
devs.sort((a, b) => a - b); const un = []; for (let i = 0; i < N; i++) if (!covered[i] && !covered[(i + 1) % N] && !covered[(i + N - 1) % N]) un.push(LP[i].map(round));
log('circuit: OSM segments on it', loopSegs, 'metres from it: median', devs[devs.length >> 1].toFixed(2), '90%', devs[devs.length * .9 | 0].toFixed(2), 'max', devs.at(-1).toFixed(2), 'points with no OSM road under them', un.length, un.slice(0, 12));
const link = () => { for (const n of nodes) n.to = []; segs.forEach((s, i) => { nodes[s.a].to.push(i); nodes[s.b].to.push(i); }); }; link();
// a circuit node goes on the circuit's own (eased) line, and the road up to it bends to meet it
nodes.forEach(n => { if (!n.loop || !n.to.length) return; const j = JUNC.find(j => hypot(j.x - n.x, j.y - n.y) < 15), q = loopNear(n.x, n.y); n.ox = n.x; n.oy = n.y; n.mv = j ? [j.x - n.x, j.y - n.y] : [q.x - n.x, q.y - n.y]; });
// only what can be got to from the circuit
function flood() { const seen = new Uint8Array(nodes.length), q = []; nodes.forEach((n, i) => { if (n.loop) { seen[i] = 1; q.push(i); } }); while (q.length) for (const k of nodes[q.pop()].to) for (const j of [segs[k].a, segs[k].b]) if (!seen[j]) { seen[j] = 1; q.push(j); } return seen; }
{ const s = flood(), lost = segs.filter(e => !s[e.a]); log('road segments', segs.length, 'cut off from the circuit and dropped:', lost.length, 'metres', round(lost.reduce((a, e) => a + hypot(nodes[e.a].x - nodes[e.b].x, nodes[e.a].y - nodes[e.b].y), 0)), 'by class', lost.reduce((a, e) => (a[e.code]++, a), [0, 0, 0, 0, 0, 0])); segs = segs.filter(e => s[e.a]); link(); }
// strings of segments between junctions become one road
const same = (p, q) => p.code === q.code && p.fl === q.fl && p.name === q.name && p.kmh === q.kmh, ONE = F.ONEWAY;
const isEnd = i => { const n = nodes[i]; if (n.loop || n.edge || n.to.length !== 2) return true; const [p, q] = n.to.map(k => segs[k]); return !same(p, q) || !!(p.fl & ONE) && (p.a === i) === (q.a === i); };
let roads = []; { const used = new Uint8Array(segs.length);
  const walk = (k, from) => { const s0 = segs[k], ids = [from]; let at = from; for (;;) { used[k] = 1; const s = segs[k]; at = s.a === at ? s.b : s.a; ids.push(at); if (at === from || isEnd(at)) break; const n = nodes[at].to.find(j => !used[j]); if (n === undefined) break; k = n; }
    roads.push({ a: from, b: at, ids, code: s0.code, fl: s0.fl, name: s0.name, kmh: s0.kmh, P: ids.map(i => [nodes[i].x, nodes[i].y]) }); };
  nodes.forEach((n, i) => { if (n.to.length && isEnd(i)) for (const k of n.to) if (!used[k] && !(segs[k].fl & ONE && segs[k].a !== i)) walk(k, i); }); segs.forEach((s, k) => { if (!used[k]) walk(k, s.a); }); }
for (const r of roads) for (const e of [0, 1]) { const n = nodes[e ? r.b : r.a]; if (!n.mv) continue; const P = r.P, L = len(P), R = min(30, L * 0.6); let s = 0; for (let k = 0; k < P.length; k++) { const i = e ? P.length - 1 - k : k; if (k) { const j = e ? i + 1 : i - 1; s += hypot(nodes[r.ids[i]].x - nodes[r.ids[j]].x, nodes[r.ids[i]].y - nodes[r.ids[j]].y); } if (s > R) break; const w = 1 - s / R; P[i] = [P[i][0] + n.mv[0] * w, P[i][1] + n.mv[1] * w]; } r.fl |= e ? F.END : F.START; }
for (const n of nodes) if (n.mv) { n.x += n.mv[0]; n.y += n.mv[1]; }
// stubs of lanes and drives that go nowhere aren't worth having
const deg = () => { const d = new Uint16Array(nodes.length); for (const r of roads) { d[r.a]++; d[r.b]++; } return d; };
{ const d = deg(), n0 = roads.length; roads = roads.filter(r => !(r.code >= 4 && len(r.P) < 14 && (d[r.a] === 1 || d[r.b] === 1) && !(nodes[r.a].loop && nodes[r.b].loop))); log('stubs dropped', n0 - roads.length); }
// priority where the circuit turns off a main road: the arm that carries straight on
for (const j of JUNC) { let best = null, bd = 0.9; for (const r of roads) if (r.code <= j.code + 1) for (const e of [0, 1]) { const P = e ? r.P.slice().reverse() : r.P; if (hypot(P[0][0] - j.x, P[0][1] - j.y) > 0.5) continue; const q = P.find(p => hypot(p[0] - j.x, p[1] - j.y) > 5) || P.at(-1), d = abs(Math.atan2(Math.sin(Math.atan2(q[1] - j.y, q[0] - j.x) - j.a), Math.cos(Math.atan2(q[1] - j.y, q[0] - j.x) - j.a))); if (d < bd) { bd = d; best = [r, e]; } } if (best) best[0].fl |= best[1] ? F.PRI1 : F.PRI0; else log('no arm for the junction at', j.x, j.y); }
for (const r of roads) { r.hw = (r.fl & F.PRIVATE ? DRIVE_HW : GAME_HW[r.code]) / G; const m = r.P[r.P.length >> 1]; if (r.code <= 3 && (inRes(...m) || r.kmh && r.kmh <= 50 && r.code === 3)) r.fl |= F.TOWN; }
// one-way roads: nobody may be able to get in and not out again (they can end at the edge of the map)
{ const reach = back => { const s = new Uint8Array(nodes.length), q = [], A = nodes.map(() => []); for (const r of roads) { const o = r.fl & ONE; if (!o || !back) A[r.a].push(r.b); if (!o || back) A[r.b].push(r.a); } nodes.forEach((n, i) => { if (n.loop) { s[i] = 1; q.push(i); } }); while (q.length) for (const j of A[q.pop()]) if (!s[j]) { s[j] = 1; q.push(j); } return s; };
  for (let k = 0; k < 9; k++) { const f = reach(false), b = reach(true); let c = 0; for (const r of roads) if (r.fl & ONE && !(f[r.a] && b[r.b])) { r.fl &= ~ONE; c++; } if (!c) break; log('one-way roads opened up (they led nowhere)', c); } }

// ------------------------------------------------------------ heights: the tile, with the houses and trees taken out
const D = await tiff('_osm/N54W008.tif'); { const n = await tiff('_osm/city/N55W008.tif'); if (n.W !== D.W || abs(n.lat0 - n.H * n.dy - D.lat0) > n.dy / 9 || abs(n.lon0 - D.lon0) > n.dx / 9) throw Error('the two height tiles do not meet'); const A = new Float32Array(D.W * (n.H + D.H)); A.set(n.A); A.set(D.A, n.A.length); D.A = A; D.H += n.H; D.lat0 = n.lat0; }
const rc = (x, y) => [(D.lat0 - (54.94 - y / KY)) / D.dy, ((x / KX - 7.445) - D.lon0) / D.dx];
const [r0, c0] = rc(BOX.x0, BOX.y0).map(v => floor(v) - 8), [r1, c1] = rc(BOX.x1, BOX.y1).map(v => ceil(v) + 8), CW = c1 - c0, CH = r1 - r0, crop = new Float32Array(CW * CH); for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) crop[j * CW + i] = D.A[min(D.H - 1, r0 + j) * D.W + c0 + i];
const filt = (A, f) => { const o = new Float32Array(A.length); for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) { let v = null; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const q = A[clamp(j + a, 0, CH - 1) * CW + clamp(i + b, 0, CW - 1)]; v = v === null ? q : f(v, q); } o[j * CW + i] = v; } return o; };
const blur = A => { const o = new Float32Array(A.length); for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) { let v = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) v += A[clamp(j + a, 0, CH - 1) * CW + clamp(i + b, 0, CW - 1)] * (2 - abs(a)) * (2 - abs(b)) / 16; o[j * CW + i] = v; } return o; };
const terr = blur(filt(filt(crop, min), max));
// the tile's makers levelled the rivers: water is where neighbours are exactly alike
const wet0 = new Float32Array(CW * CH); { const eq = (a, b) => a === b; for (let j = 1; j < CH - 1; j++) for (let i = 1; i < CW - 1; i++) { const k = j * CW + i, z = crop[k]; if (z > 6) continue; let n = 0; for (const d of [1, -1, CW, -CW, CW + 1, CW - 1, -CW + 1, -CW - 1]) if (eq(crop[k + d], z)) n++; if (n >= 2) wet0[k] = 1; } }
const wet = blur(wet0), bil = (A, x, y) => { let [r, c] = rc(x, y); r = clamp(r - r0, 0, CH - 1.001); c = clamp(c - c0, 0, CW - 1.001); const j = r | 0, i = c | 0, v = r - j, u = c - i, k = j * CW + i; return (A[k] * (1 - u) + A[k + 1] * u) * (1 - v) + (A[k + CW] * (1 - u) + A[k + CW + 1] * u) * v; };

// ------------------------------------------------------------ rivers, streams, islands
const WHW = { Foyle: 32, Finn: 21, Mourne: 27, Deele: 7, 'Burndennett River': 8, 'Glenmornan River': 4, 'Strabane Canal': 6, 'Swilly Burn': 4 }, inBox = p => p[0] > BOX.x0 && p[0] < BOX.x1 && p[1] > BOX.y0 && p[1] < BOX.y1;
let rivers = WAT.filter(e => e.type === 'way' && e.tags.waterway && e.tags.tunnel !== 'culvert').map(e => ({ name: e.tags.name || '', kind: e.tags.waterway, P: geo(e) }));
// (the way in behind Islandmore: water in the height tile, but nobody has drawn a line down it)
rivers.push({ name: 'Foyle', kind: 'river', side: true, P: [[-1600, 11110], [-1650, 10960], [-1760, 10800], [-1815, 10700], [-1755, 10515], [-1650, 10400], [-1551, 10312], [-1500, 10210], [-1575, 10115], [-1626, 10126]] });
for (let go = true; go;) { go = false; outer: for (const p of rivers) for (const q of rivers) if (p !== q && !p.side && !q.side && p.name === q.name && p.kind === q.kind && hypot(p.P.at(-1)[0] - q.P[0][0], p.P.at(-1)[1] - q.P[0][1]) < 0.5 && rivers.filter(r => r.name === p.name && [r.P[0], r.P.at(-1)].some(z => hypot(z[0] - q.P[0][0], z[1] - q.P[0][1]) < 0.5)).length === 2) { p.P = [...p.P, ...q.P.slice(1)]; rivers.splice(rivers.indexOf(q), 1); go = true; break outer; } }
for (const r of rivers) {
  r.P = dense(rdp(r.P, 1), 40); const def = WHW[r.name] || (r.kind === 'river' ? 2.5 : 1.5), big = /Foyle|Finn|Mourne|Deele/.test(r.name);
  let H = r.P.map(() => def); if (big) { const off = r.P.map(() => 0); H = r.P.map((p, i) => { const a = r.P[max(0, i - 1)], b = r.P[min(r.P.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l; let w = 0; for (const s of [-1, 1]) { let d = 0; while (d < 330 && bil(wet, p[0] + nx * s * d, p[1] + ny * s * d) > 0.5) d += 4; w += d; off[i] += s * d / 2; } if (w < 120) off[i] = 0; return clamp(w / 2, def, 330); }); for (let k = 0; k < 4; k++) for (let i = 1; i < off.length - 1; i++) off[i] = (off[i - 1] + 2 * off[i] + off[i + 1]) / 4;
    r.M = r.P.map((p, i) => { const a = r.P[max(0, i - 1)], b = r.P[min(r.P.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[0] - (b[1] - a[1]) / l * off[i], p[1] + (b[0] - a[0]) / l * off[i]]; }); for (let k = 0; k < 3; k++) H = H.map((h, i) => (H[max(0, i - 1)] + 2 * h + H[min(H.length - 1, i + 1)]) / 4); }
  let Z = r.P.map(p => min(...[-15, 0, 15].flatMap(a => [-15, 0, 15].map(b => bil(crop, p[0] + a, p[1] + b))))); for (let i = 1; i < Z.length; i++) Z[i] = min(Z[i], Z[i - 1]); { const last = Z.at(-1); for (let k = 0; k < 6; k++) Z = Z.map((z, i) => i === Z.length - 1 ? last : (Z[max(0, i - 1)] + 2 * z + Z[i + 1]) / 4); } if (r.M) { r.P0 = r.P; r.P = r.M; } r.H = H; r.Z = Z.map(z => max(0, z));
}
rivers = rivers.filter(r => r.P.some(inBox)); log('rivers', rivers.length, rivers.filter(r => WHW[r.name]).map(r => `${r.name} ${(len(r.P) / 1000).toFixed(1)}km hw ${round(min(...r.H))}-${round(max(...r.H))} level ${r.Z[0].toFixed(1)}>${r.Z.at(-1).toFixed(1)}`));
// the big water's banks: a line round everything wet, on a 10 m grid (the tile's water, and the narrower rivers from their centre lines)
const Q = 10, QW = (BOX.x1 - BOX.x0) / Q + 1, QH = (BOX.y1 - BOX.y0) / Q + 1, fld = new Float32Array(QW * QH), riverLv = new Float32Array(QW * QH).fill(1e9);
for (let j = 0; j < QH; j++) for (let i = 0; i < QW; i++) fld[j * QW + i] = 0;
const bigR = rivers.filter(r => /Foyle|Finn|Mourne|Deele/.test(r.name));
for (const r of bigR) for (let s = 1; s < r.P.length; s++) { const a = r.P[s - 1], b = r.P[s], R = max(r.H[s], r.H[s - 1]) + 130; for (let j = max(1, ceil((min(a[1], b[1]) - R - BOX.y0) / Q)); j <= min(QH - 2, (max(a[1], b[1]) + R - BOX.y0) / Q); j++) for (let i = max(1, ceil((min(a[0], b[0]) - R - BOX.x0) / Q)); i <= min(QW - 2, (max(a[0], b[0]) + R - BOX.x0) / Q); i++) {
  const x = BOX.x0 + i * Q, y = BOX.y0 + j * Q, q = segNear(x, y, a, b), k = j * QW + i; if (q.d > R) continue; const deele = r.name === "Deele", nar = r.name === "Foyle" ? min(r.H[s], 26) : deele ? 13 : WHW[r.name]; if (deele && r.H[s] < 11) continue; fld[k] = max(fld[k], clamp(0.5 + (nar - q.d) / 30, 0, 1), bil(wet, x, y)); const lv = r.Z[s - 1] + (r.Z[s] - r.Z[s - 1]) * q.t; if (q.d < R - 100 || riverLv[k] > 1e8) riverLv[k] = min(riverLv[k], lv); } }
function contours(A, W, H, lv) {   // marching squares, joined into rings; the wet side is always on the same hand, so islands go round the other way
  const next = new Map(), pt = (k, d) => { const e = d ? W : 1, a = A[k], b = A[k + e], t = (lv - a) / (b - a); return [BOX.x0 + (k % W + (d ? 0 : t)) * Q, BOX.y0 + (floor(k / W) + (d ? t : 0)) * Q]; }, id = (k, d) => k * 2 + d;
  for (let j = 0; j < H - 1; j++) for (let i = 0; i < W - 1; i++) { const k = j * W + i, c = [A[k], A[k + 1], A[k + W + 1], A[k + W]].map(v => v > lv), e = [id(k, 0), id(k + 1, 1), id(k + W, 0), id(k, 1)]; for (let s = 0; s < 4; s++) if (!c[s] && c[(s + 1) % 4]) { let t = s; do t = (t + 1) % 4; while (c[(t + 1) % 4]); next.set(e[s], e[t]); } }
  const rings = []; while (next.size) { const [s] = next.keys(); let k = s; const P = []; while (next.has(k)) { P.push(pt(k >> 1, k & 1)); const n = next.get(k); next.delete(k); k = n; } if (P.length > 6) rings.push(P); } return rings;
}
const water = [], isles = []; { const R = contours(fld, QW, QH, 0.5).map(P => { for (let k = 0; k < 2; k++) P = P.map((p, i) => { const a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length]; return [(a[0] + 2 * p[0] + b[0]) / 4, (a[1] + 2 * p[1] + b[1]) / 4]; }); return rdpRing(P, 2.5); }), sg = Math.sign(area(R.reduce((a, b) => abs(area(a)) > abs(area(b)) ? a : b))); for (const P of R) { const A = area(P); if (sg * A > 0) { if (A * sg > 3000) water.push({ kind: 0, P, lv: 0 }); } else if (abs(A) > 700) isles.push(P); } }
log('big water rings', water.length, 'km2', (water.reduce((a, w) => a + abs(area(w.P)), 0) / 1e6).toFixed(2), 'islands (hectares)', isles.map(P => round(abs(area(P)) / 1000) / 10));
{ // against the banks the old map had (the real riverbank polygons, for the 7 km by the circuit)
  const M = OLD.RIVER_M, dd = [], ring = water.map(w => [...w.P, w.P[0]]); for (let i = 3; i + 5 < M.length; i += 3) { const x = M[i], y = M[i + 1], dx = M[i + 3] - M[i - 3], dy = M[i + 4] - M[i - 2], l = hypot(dx, dy); if (y > 3900 || x > 3000) continue; for (const s of [-1, 1]) { const px = x - dy / l * s * M[i + 2], py = y + dx / l * s * M[i + 2]; let b = 1e9; for (const P of ring) for (let k = 1; k < P.length; k++) if (abs(P[k][0] - px) < 400 && abs(P[k][1] - py) < 400) b = min(b, segNear(px, py, P[k - 1], P[k]).d); dd.push(b); } } dd.sort((a, b) => a - b); log('banks against the old map (m): median', round(dd[dd.length >> 1]), '90%', round(dd[dd.length * .9 | 0]), 'max', round(dd.at(-1))); }
const ponds = WAT.filter(e => e.type === 'way' && e.tags.natural === 'water').map(e => ({ kind: e.tags.water === 'river' ? 1 : e.tags.water === 'wastewater' ? 3 : 2, P: rdpRing(geo(e).slice(0, -1), 1) })).filter(w => w.P.length > 2 && w.P.some(p => inside(...p))); for (const w of ponds) { w.lv = max(0, min(...w.P.map(p => bil(terr, ...p)))); water.push(w); }
const wetAt = (x, y) => { const i = round((x - BOX.x0) / Q), j = round((y - BOX.y0) / Q); return i >= 0 && j >= 0 && i < QW && j < QH ? fld[j * QW + i] : 0; };

// ------------------------------------------------------------ the height grid
const ST = BOX.step, NX = (BOX.x1 - BOX.x0) / ST + 1, NY = (BOX.y1 - BOX.y0) / ST + 1, Z = new Float32Array(NX * NY), WETN = new Uint8Array(NX * NY);
for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const x = BOX.x0 + i * ST, y = BOX.y0 + j * ST, k = j * NX + i, f = wetAt(x, y), q = clamp(round((y - BOX.y0) / Q), 0, QH - 1) * QW + clamp(round((x - BOX.x0) / Q), 0, QW - 1), lv = riverLv[q]; let z = bil(terr, x, y); if (f > 0.5) { z = lv - 0.4 - 2.4 * clamp((f - 0.5) * 3, 0, 1); WETN[k] = 1; } else if (lv < 1e8) z = max(z, lv + 0.5); Z[k] = z; }
for (const r of rivers) if (!bigR.includes(r) || r.name === "Deele") for (let s = 1; s < r.P.length; s++) { const a = r.P[s - 1], b = r.P[s], R = r.H[s] + 14; for (let j = max(0, ceil((min(a[1], b[1]) - R - BOX.y0) / ST)); j <= min(NY - 1, (max(a[1], b[1]) + R - BOX.y0) / ST); j++) for (let i = max(0, ceil((min(a[0], b[0]) - R - BOX.x0) / ST)); i <= min(NX - 1, (max(a[0], b[0]) + R - BOX.x0) / ST); i++) { const k = j * NX + i, q = segNear(BOX.x0 + i * ST, BOX.y0 + j * ST, a, b); if (WETN[k] || q.d > R) continue; const lv = r.Z[s - 1] + (r.Z[s] - r.Z[s - 1]) * q.t; Z[k] = max(Z[k] - 3, min(Z[k], lv + (r.H[s] >= 4 ? -0.9 : 0))); } }
for (const w of ponds) if (w.kind >= 2) for (let j = 0; j < NY; j++) { const y = BOX.y0 + j * ST; if (y < min(...w.P.map(p => p[1])) || y > max(...w.P.map(p => p[1]))) continue; for (let i = 0; i < NX; i++) if (inPoly(BOX.x0 + i * ST, y, w.P)) Z[j * NX + i] = w.lv - 1; }
const gridH = (x, y) => { const c = clamp((x - BOX.x0) / ST, 0, NX - 1.001), r = clamp((y - BOX.y0) / ST, 0, NY - 1.001), i = c | 0, j = r | 0, u = c - i, v = r - j, k = j * NX + i; return (Z[k] * (1 - u) + Z[k + 1] * u) * (1 - v) + (Z[k + NX] * (1 - u) + Z[k + NX + 1] * u) * v; };
{ let s = 0, m = 0, n = 0; for (let j = 0; j < OLD.DEM_GRID.ny; j += 3) for (let i = 0; i < OLD.DEM_GRID.nx; i += 3) { const b = OLDH[j * OLD.DEM_GRID.nx + i], x = OLD.DEM_GRID.x0 + i * 25, y = OLD.DEM_GRID.y0 + j * 25; if (b < 0.6 || wetAt(x, y) > 0.05) continue; const d = abs(gridH(x, y) - b); s += d; m = max(m, d); n++; } log('heights against the old grid (m): mean', (s / n).toFixed(2), 'max', m.toFixed(1)); }
// the roads' own heights: smoothed along the road network, level with each other where they meet, and with the circuit where they join it
{ const S = [], at = new Map(), joinS = (a, b, d) => { S[a].to.push([b, d]); S[b].to.push([a, d]); };
  const endS = i => { if (!at.has(i)) { const n = nodes[i]; at.set(i, S.push({ x: n.x, y: n.y, z: gridH(n.x, n.y), to: [], fix: false }) - 1); if (n.loop) { const q = loopNear(n.x, n.y); S[at.get(i)].z = loopH(q); S[at.get(i)].fix = true; } } return at.get(i); };
  for (const r of roads) { const D = dense(r.P, 12); r.S = D.map((p, i) => i === 0 ? endS(r.a) : i === D.length - 1 ? endS(r.b) : S.push({ x: p[0], y: p[1], z: gridH(...p), to: [], fix: false }) - 1); for (let i = 1; i < D.length; i++) joinS(r.S[i - 1], r.S[i], hypot(D[i][0] - D[i - 1][0], D[i][1] - D[i - 1][1]) || 1); if (r.fl & F.BRIDGE) for (const s of r.S) S[s].br = true; }
  const overWater = s => { let lv = -1; if (wetAt(s.x, s.y) > 0.3) { const q = clamp(round((s.y - BOX.y0) / Q), 0, QH - 1) * QW + clamp(round((s.x - BOX.x0) / Q), 0, QW - 1); lv = riverLv[q] < 1e8 ? riverLv[q] : 0; } return lv; };
  // across water, and on any bridge: straight from one side to the other
  for (const s of S) { s.lv = overWater(s); if (s.lv >= 0) s.br = true; }
  for (let k = 0; k < 400; k++) for (const s of S) if (s.br && !s.fix && s.to.length) { let w = 0, z = 0; for (const [j, d] of s.to) { w += 1 / d; z += S[j].z / d; } s.z = z / w; }
  for (let k = 0; k < 9; k++) { const z = S.map(s => { if (s.fix || !s.to.length) return s.z; let a = 0, w = 0; for (const [j, d] of s.to) { a += S[j].z / d; w += 1 / d; } return s.z * 0.4 + a / w * 0.6; }); S.forEach((s, i) => s.z = z[i]); }
  for (const s of S) if (s.lv >= 0 && !s.fix) s.z = max(s.z, s.lv + 3.6);
  for (let k = 0; k < 40; k++) for (const s of S) if (!s.fix) for (const [j, d] of s.to) if (s.z < S[j].z - 0.07 * d && S[j].br) { s.z = S[j].z - 0.07 * d; s.br = s.br || 2; }
  const W = new Float32Array(Z.length), V = new Float32Array(Z.length), M = new Float32Array(Z.length); const steeps = [];
  for (const r of roads) { r.z = r.S.map(i => S[i].z); for (let i = 1; i < r.S.length; i++) { const a = S[r.S[i - 1]], b = S[r.S[i]]; if (r.code <= 3 && hypot(a.x - b.x, a.y - b.y) > 4) steeps.push([abs(a.z - b.z) / (hypot(a.x - b.x, a.y - b.y) || 1), round(a.x), round(a.y), +a.z.toFixed(1), +b.z.toFixed(1), r.code, r.fl, a.fix, b.fix, a.br, b.br]); if (a.br === true && b.br === true) continue; const flat = r.hw + 8, R = flat + 22; for (let j = max(0, ceil((min(a.y, b.y) - R - BOX.y0) / ST)); j <= min(NY - 1, (max(a.y, b.y) + R - BOX.y0) / ST); j++) for (let c = max(0, ceil((min(a.x, b.x) - R - BOX.x0) / ST)); c <= min(NX - 1, (max(a.x, b.x) + R - BOX.x0) / ST); c++) { const k = j * NX + c, q = segNear(BOX.x0 + c * ST, BOX.y0 + j * ST, [a.x, a.y], [b.x, b.y]); if (q.d > R || WETN[k]) continue; const w = q.d < flat ? 1 : 1 - (q.d - flat) / 22, w4 = w ** 4 + 1e-4; W[k] += w4; V[k] += w4 * (a.z + (b.z - a.z) * q.t); M[k] = max(M[k], w); } } }
  for (let k = 0; k < Z.length; k++) if (M[k]) { const e = M[k] * M[k] * (3 - 2 * M[k]); Z[k] += (V[k] / W[k] - Z[k]) * e; }
  let worst = 0, sum = 0, n = 0; for (const r of roads) if (r.code <= 3) for (const i of r.S) if (!S[i].br && !S[i].fix) { const d = abs(gridH(S[i].x, S[i].y) - S[i].z); worst = max(worst, d); sum += d; n++; } steeps.sort((a, b) => b[0] - a[0]); log("steepest roads", steeps.slice(0, 12), "over 15%", steeps.filter(s => s[0] > 0.15).length, "of", steeps.length); log( 'ground against the roads (m): mean', (sum / n).toFixed(2), 'max', worst.toFixed(1)); }

// ------------------------------------------------------------ towns, roads for asking about
const RI = new Index(), addRoad = r => { r.on = []; for (let i = 1; i < r.P.length; i++) { const a = r.P[i - 1], b = r.P[i], s = { a, b, r }; RI.add(min(a[0], b[0]) - 35, min(a[1], b[1]) - 35, max(a[0], b[0]) + 35, max(a[1], b[1]) + 35, s); } }; roads.forEach(addRoad);
const LOOP = { hw: 85 / G, code: 0, fl: 0 }; for (let i = 0; i < N; i++) { const a = LP[i], b = LP[(i + 1) % N]; RI.add(min(a[0], b[0]) - 35, min(a[1], b[1]) - 35, max(a[0], b[0]) + 35, max(a[1], b[1]) + 35, { a, b, r: LOOP, hw: OLD.ROAD_HW[i] / G }); }
// how much further from the road's middle a point has to be, and which way. kind 0: houses; 1: hedges, trees and poles
let SQUEEZE = 0; function tooNear(x, y, kind, only = () => true) { let b = null, bd = 0.02; for (const s of RI.at(x, y)) { if (!only(s.r)) continue; const q = segNear(x, y, s.a, s.b), hw = s.hw || s.r.hw, need = hw + (kind ? 1.2 : s.r === LOOP ? 6.2 - SQUEEZE * 1.4 : s.r.fl & F.TOWN ? 5.2 - SQUEEZE * 1.4 : s.r.code <= 3 ? 1.6 : 0.5); if (need - q.d > bd) { bd = need - q.d; b = { by: bd, q, s }; } } return b; }

// ------------------------------------------------------------ buildings: rectangles, or a few of them together
const shops = LND.filter(e => e.type === 'way' && /retail|commercial/.test(e.tags.landuse || '')).map(geo), farmyards = LND.filter(e => e.type === 'way' && e.tags.landuse === 'farmyard').map(geo), works = LND.filter(e => e.type === 'way' && /industrial/.test(e.tags.landuse || '')).map(geo), schools = THG.filter(e => e.type === 'way' && /school|college/.test(e.tags.amenity || '')).map(geo), inAny = (x, y, L) => L.some(P => P.length > 2 && inPoly(x, y, P));
const COL = []; { const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); var hex = c => { if (!c) return -1; cv.fillStyle = '#123456'; cv.fillStyle = c; const h = cv.fillStyle; if (h === '#123456') return -1; const q = '#' + [1, 3, 5].map(i => round(parseInt(h.slice(i, i + 2), 16) / 17).toString(16)).join(''); let i = COL.indexOf(q); if (i < 0) i = COL.push(q) - 1; return i; }; }
function rects(g) {   // the footprint in its own directions: one rectangle if that's near enough, or up to four
  const A = abs(area(g)); let ba = 0, bs = 1e18; for (let i = 0; i < g.length; i++) { const p = g[i], q = g[(i + 1) % g.length], l = hypot(q[0] - p[0], q[1] - p[1]); if (l < 1) continue; const a = Math.atan2(q[1] - p[1], q[0] - p[0]), c = Math.cos(a), s = Math.sin(a); let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; for (const [x, y] of g) { const u = x * c + y * s, v = -x * s + y * c; u0 = min(u0, u); u1 = max(u1, u); v0 = min(v0, v); v1 = max(v1, v); } const sc = (u1 - u0) * (v1 - v0) - l * 0.01; if (sc < bs) { bs = sc; ba = a; } }
  let c = Math.cos(ba), s = Math.sin(ba); let L = g.map(([x, y]) => [x * c + y * s, -x * s + y * c]); const us = L.map(p => p[0]), vs = L.map(p => p[1]); let u0 = min(...us), u1 = max(...us), v0 = min(...vs), v1 = max(...vs);
  if (v1 - v0 > u1 - u0) { ba += PI / 2; [u0, u1, v0, v1] = [v0, v1, -u1, -u0]; L = L.map(([u, v]) => [v, -u]); c = Math.cos(ba); s = Math.sin(ba); }
  const back = (a, b, d, e) => ({ x: (a + b) / 2 * c - (d + e) / 2 * s, y: (a + b) / 2 * s + (d + e) / 2 * c, w: b - a, h: e - d, a: Math.atan2(s, c) }), full = (u1 - u0) * (v1 - v0);
  if (A / full > 0.86 || A < 45) { const k = Math.sqrt(clamp(A / full, 0.7, 1)), mu = (u0 + u1) / 2, mv = (v0 + v1) / 2; return [back(mu - (u1 - u0) / 2 * k, mu + (u1 - u0) / 2 * k, mv - (v1 - v0) / 2 * k, mv + (v1 - v0) / 2 * k)]; }
  const lines = V => { const o = []; for (const v of [...V].sort((a, b) => a - b)) if (!o.length || v - o.at(-1) > 0.9) o.push(v); return o; }; let U = lines(L.map(p => p[0])), V = lines(L.map(p => p[1])); const thinL = O => { while (O.length > 26) O = O.filter((_, i) => i % 2 === 0 || i === O.length - 1); return O; }; U = thinL(U); V = thinL(V);
  const cell = V.slice(1).map((v, j) => U.slice(1).map((u, i) => inPoly((U[i] + u) / 2, (V[j] + v) / 2, L) ? 1 : 0)), o = []; let got = 0;
  while (o.length < 4 && got < A * 0.93) { let b = null, bA = 5; for (let j = 0; j < cell.length; j++) for (let i = 0; i < cell[0].length; i++) { let lim = cell[0].length; for (let k = j; k < cell.length; k++) { let e = i; while (e < lim && cell[k][e]) e++; lim = e; if (e === i) break; const a = (U[e] - U[i]) * (V[k + 1] - V[j]); if (a > bA && min(U[e] - U[i], V[k + 1] - V[j]) > 1.6) { bA = a; b = [i, e, j, k + 1]; } } } if (!b) break; for (let j = b[2]; j < b[3]; j++) for (let i = b[0]; i < b[1]; i++) cell[j][i] = 0; got += bA; o.push(back(U[b[0]], U[b[1]], V[b[2]], V[b[3]])); }
  return o.length ? o : [back(u0, u1, v0, v1)];
}
let blds = []; const drop = { small: 0, edge: 0, thin: 0, road: 0, bld: 0, odd: 0, wet: 0 }; const lostAt = [], OLDSQ = c => c[0] > -1471 && c[0] < 1599 && c[1] > -2433 && c[1] < 1327; log("OSM buildings in the old map's own area", BLD.filter(e => OLDSQ(mid(e))).length);
const ROOF = { hipped: 1, pyramidal: 1, gabled: 0, saltbox: 0, double_saltbox: 0, flat: 2, skillion: 3 };
for (const e of BLD) { const t = e.tags, b = t.building; let g = geo(e); if (g.length > 1 && hypot(g[0][0] - g.at(-1)[0], g[0][1] - g.at(-1)[1]) < 0.1) g = g.slice(0, -1); if (g.length < 3) { drop.odd++; continue; } const A = abs(area(g)), c = mid({ geometry: e.geometry.slice(0, -1) }); if (!inside(...c)) { drop.edge++; continue; } if (/construction|roof/.test(b) || t.layer < 0) { drop.odd++; continue; } if (A < 8) { drop.small++; continue; } if (wetAt(...c) > 0.6) { drop.wet++; continue; }
  const R = rects(g), farm = inAny(...c, farmyards); let kind = '';
  if (b === 'church' || b === 'chapel' || t.amenity === 'place_of_worship') kind = 'church'; else if (/school|college|kindergarten/.test(b) || t.amenity === 'school' || (A > 90 && inAny(...c, schools))) kind = 'school';
  else if (b === 'ruins' || t.historic === 'ruins' || t.ruins === 'yes') kind = 'ruin'; else if (b === 'greenhouse') kind = 'glass'; else if (/tank|digester/.test(b + (t.man_made || ''))) kind = 'tank'; else if (/silo/.test(b + (t.man_made || ''))) kind = 'silo';
  else if (/industrial|warehouse|works/.test(b + (t.man_made || '')) || A > 260 && inAny(...c, works)) kind = 'factory'; else if (b === 'apartments') kind = 'flats'; else if (/farm_aux|shed|garage|barn|livestock|hut|cowshed|stable/.test(b)) kind = 'shed'; else if (/civic|public|hospital/.test(b) || /townhall|library|hospital|clinic|community_centre|courthouse|police|fire_station|theatre|cinema/.test(t.amenity || '')) kind = 'public';
  else if (/retail|commercial|office|kiosk|supermarket/.test(b)) kind = 'shop'; else if (b === 'yes' && (A > 330 || A < 38 || farm && A > 120)) kind = 'shed';
  blds.push({ id: e.id, c, A, R, kind, t, lv: clamp(round(+t['building:levels'] || 0), 0, 6), roof: ROOF[t['roof:shape']] ?? -1, wall: hex(t['building:colour']), rcol: hex(t['roof:colour'] ), label: '', farm, city: CITY.has(e) }); }
{ const nr = (x, y) => { let b = 1e9; for (const s of RI.at(x, y, 40)) if (s.r.code <= 3) b = min(b, segNear(x, y, s.a, s.b).d); return b; }; const n0 = blds.length; blds = blds.filter(b => !thin(...b.c) || [...RI.at(...b.c)].some(s => s.r.code <= 2 && segNear(...b.c, s.a, s.b).d < 40) || (b.kind === "church" || b.kind === "school") && nr(...b.c) < 90); drop.thin = n0 - blds.length; for (const b of blds) if (b.kind === "shed" && b.t.building === "yes" && b.A > 330 && !b.farm && nr(...b.c) < 45 && (inAny(...b.c, shops) || hypot(b.c[0] + 2300, b.c[1] - 11890) < 220 || hypot(b.c[0] + 1180, b.c[1] - 12520) < 330)) b.kind = "shop"; for (const b of blds) if (b.kind === 'shed' && b.t.building === 'yes' && b.A > 330 && !b.farm && b.R[0].h < 14 && b.R[0].w > 1.8 * b.R[0].h && nr(...b.c) < 60) { b.kind = ''; b.lv = 2; }
  const c = blds.reduce((a, b) => hypot(b.c[0] + 2150, b.c[1] - 11821) < hypot(a.c[0] + 2150, a.c[1] - 11821) ? b : a); c.kind = "public"; c.label = "THE OLD COURTHOUSE"; c.court = true; }
log('buildings kept', blds.length, 'left out', drop, 'pieces', blds.reduce((a, b) => a + b.R.length, 0), 'kinds', count(blds.map(b => b.kind || 'house')));
const BI = new Index(); blds.forEach(b => BI.add(b.c[0], b.c[1], b.c[0], b.c[1], b));
// shops, pubs and the rest: the building it's on gets a made-up front (see bake-names.js). Real trade names are never copied out
const turn = {}, front = t => { let k = null; for (const [re, f] of KIND_OF) if (re.test(['shop', 'amenity', 'office', 'leisure', 'tourism', 'healthcare', 'emergency'].filter(q => t[q]).map(q => q + '=' + t[q]).join(' '))) { k = f; break; } return k; };
const inB = (x, y, b) => b.R.some(r => { const dx = x - r.x, dy = y - r.y, c = Math.cos(r.a), s = Math.sin(r.a); return abs(dx * c + dy * s) < r.w / 2 + 0.5 && abs(-dx * s + dy * c) < r.h / 2 + 0.5; }); let homeless = 0, fronts = 0;
const give = (b, k) => { const city = b.city, [kind, own] = NAMES[k], list = city ? [...(CITY_NAMES[k] || []), ...own] : own, tk = city ? 'city ' + k : k, n = turn[tk] = (turn[tk] ?? -1) + 1; b.kind = kind; b.label = list[n % list.length]; fronts++; };
const old = OLD.OSM_BUILDINGS.filter(b => b[6]); for (const o of old) if (/POST OFFICE/.test(o[6])) { const b = [...BI.at(o[0], o[1], 40)].sort((p, q) => hypot(p.c[0] - o[0], p.c[1] - o[1]) - hypot(q.c[0] - o[0], q.c[1] - o[1]))[0]; if (b) { b.kind = 'po'; b.label = o[6]; } }
// (Lifford's old courthouse has no tag of its own: it's the big one on the Diamond, by the county house)
for (const b of blds) { if (b.label) continue; const n = (b.t.name || '').toUpperCase(); if (b.kind === 'church') b.label = b.R.some(r => r.w > 9) ? /CHURCH|CHAPEL/.test(n) && n.length < 40 ? n : b.t.denomination === 'roman_catholic' ? 'CHAPEL' : 'CHURCH' : ''; else if (b.kind === 'school') b.label = b.A > 250 ? 'SCHOOL' : ''; else { const k = front(b.t); if (k) give(b, k); } }
for (const e of THG) { const t = e.tags; if (e.type !== 'node' || t.building) continue; const k = front(t); if (!k) continue; const [x, y] = mid(e); if (!inside(x, y)) continue; const near = [...BI.at(x, y, 45)].filter(b => b.A > 24 && !['church', 'school', 'ruin'].includes(b.kind)), hit = near.find(b => inB(x, y, b)) || near.filter(b => hypot(b.c[0] - x, b.c[1] - y) < 32 && !b.label).sort((p, q) => hypot(p.c[0] - x, p.c[1] - y) - hypot(q.c[0] - x, q.c[1] - y))[0]; if (!hit) { homeless++; continue; } if (!hit.label) give(hit, k); }
log('fronts', fronts, turn, 'tagged shops with no building', homeless);
for (const b of blds) { const h = hash(b.id % 99991, 3), town = b.kind === 'shop' || b.kind === 'pub' || b.t.building === 'terrace'; if (!b.lv) b.lv = b.kind === 'flats' ? 3 : b.kind === 'shed' || b.kind === 'church' || b.kind === 'tank' || b.kind === 'silo' || b.kind === 'glass' || b.kind === 'factory' || b.kind === 'ruin' ? 1 : b.kind === 'school' ? (b.A > 500 && h < 0.5 ? 2 : 1) : town ? (b.A > 700 ? 1 : 2) : b.kind === 'public' ? 2 : b.A > 170 ? (h < 0.35 ? 2 : 1) : b.A < 75 ? (h < 0.6 ? 2 : 1) : (h < 0.55 ? 2 : 1); if (b.roof < 0) b.roof = b.kind === 'flats' || b.kind === 'shop' && b.A > 500 || b.kind === 'factory' && h < 0.5 ? 2 : b.lv === 1 && !b.kind && h > 0.62 ? 1 : 0; }

// the game's roads are twice as wide as the real ones: a house that would be standing in one goes straight back from it, and what was behind it makes way
const corners = r => { const c = Math.cos(r.a), s = Math.sin(r.a), o = []; for (const u of [-1, -0.5, 0, 0.5, 1]) for (const v of [-1, 0, 1]) if (abs(u) === 1 || v) o.push([r.x + u * r.w / 2 * c - v * r.h / 2 * s, r.y + u * r.w / 2 * s + v * r.h / 2 * c]); return o; };
const PUB = r => r === LOOP || r.code <= 3;
function clash(b, only) { let w = null; for (const r of b.R) { const pts = corners(r); if (max(r.w, r.h) > 25) pts.push(...dense([pts[0], pts.at(-2)], 8)); for (const p of pts) { const q = tooNear(p[0] + b.dx, p[1] + b.dy, 0, only); if (q && (!w || q.by > w.by)) w = q; } } return w; }
const overlap = (p, q, P, R, pad) => { for (const a of [p.a, p.a + PI / 2, q.a, q.a + PI / 2]) { const c = Math.cos(a), s = Math.sin(a), e = r => abs(Math.cos(r.a - a)) * r.w / 2 + abs(Math.sin(r.a - a)) * r.h / 2; if (abs((q.x + R.dx - p.x - P.dx) * c + (q.y + R.dy - p.y - P.dy) * s) > e(p) + e(q) - pad) return false; } return true; }, hits = (P, R, pad) => P.R.some(p => R.R.some(q => overlap(p, q, P, R, pad)));
for (const b of blds) { b.dx = b.dy = 0; let best = 1e9; for (const s of RI.at(...b.c)) if (PUB(s.r)) best = min(best, segNear(...b.c, s.a, s.b).d); b.rd = best; }
blds.sort((a, b) => a.rd - b.rd); const PI2 = new Index(30), kept = []; let moved = 0, far = 0; const moves = [];
const place = b => { let ok = false, w = null, dir = null, why = 'road'; b.dx = b.dy = 0;
  for (let k = 0; k < 16; k++) { w = clash(b, PUB); if (!w) { ok = true; break; } let ux = b.c[0] + b.dx - w.q.x, uy = b.c[1] + b.dy - w.q.y; const vx = w.s.b[0] - w.s.a[0], vy = w.s.b[1] - w.s.a[1], l = hypot(vx, vy) || 1; let nx = -vy / l, ny = vx / l; if (nx * ux + ny * uy < 0) { nx = -nx; ny = -ny; } if (w.q.t === 0 || w.q.t === 1) { const m = hypot(ux, uy) || 1; nx = ux / m; ny = uy / m; } b.dx += nx * (w.by + 0.05); b.dy += ny * (w.by + 0.05); dir = [nx, ny]; if (hypot(b.dx, b.dy) > 26) break; }
  if (!ok) return why; why = 'bld';
  const near = () => [...PI2.at(b.c[0] + b.dx, b.c[1] + b.dy, 45)].filter(o => hits(b, o, 0.9) && !(o.zero = false, (() => { const p = { R: b.R, dx: 0, dy: 0 }, q = { R: o.R, dx: 0, dy: 0 }; return hits(p, q, 0.9); })()));
  for (let k = 0; k < 8 && ok; k++) { const o = near(); if (!o.length) break; ok = false; if (b.kind === 'shed' && b.A < 60 || k === 7) break; const f = o[0], m = hypot(f.dx, f.dy); let ux = m > 0.2 ? f.dx / m : dir ? dir[0] : b.c[0] - f.c[0], uy = m > 0.2 ? f.dy / m : dir ? dir[1] : b.c[1] - f.c[1]; const l = hypot(ux, uy) || 1; b.dx += ux / l * 2.5; b.dy += uy / l * 2.5; ok = !clash(b, PUB); }
  return ok ? '' : why; };
let tight = 0, shrunk = 0; for (const b of blds) { let why = place(b); if (why && !(b.kind === 'shed' && b.A < 60)) { SQUEEZE = 2; why = place(b); if (!why) tight++; else { const R0 = b.R; b.R = R0.map(r => ({ ...r, x: b.c[0] + (r.x - b.c[0]) * 0.8, y: b.c[1] + (r.y - b.c[1]) * 0.8, w: r.w * 0.8, h: r.h * 0.8 })); why = place(b); if (!why) shrunk++; } SQUEEZE = 0; }
  if (why) { drop[why]++; lostAt.push([why, b]); continue; } const m = hypot(b.dx, b.dy); if (m > 0.05) { moved++; moves.push(m); } kept.push(b); const R = max(...b.R.map(r => hypot(r.x - b.c[0], r.y - b.c[1]) + hypot(r.w, r.h) / 2)); b.rad = R; PI2.add(b.c[0] + b.dx - R, b.c[1] + b.dy - R, b.c[0] + b.dx + R, b.c[1] + b.dy + R, b); }
moves.sort((a, b) => a - b); blds = kept; log('placed', blds.length, 'moved back from the road', moved, 'by (m) median', moves[moves.length >> 1]?.toFixed(1), '90%', moves[moves.length * .9 | 0]?.toFixed(1), 'no room for: road', drop.road, 'other houses', drop.bld, 'closer to the road than they should be', tight, 'and a fifth smaller', shrunk);
const bldAt = (x, y, pad = 0) => { for (const b of PI2.at(x, y)) for (const r of b.R) { const dx = x - r.x - b.dx, dy = y - r.y - b.dy, c = Math.cos(r.a), s = Math.sin(r.a); if (abs(dx * c + dy * s) < r.w / 2 + pad && abs(-dx * s + dy * c) < r.h / 2 + pad) return b; } return null; };
// drives and lanes that end in a building stop at its door; one that goes through a wee shed loses the shed
{ const d = deg(); let cut = 0, gone = new Set(), sheds = new Set(), through = 0; for (const r of roads) if (r.code >= 4) { for (const e of [0, 1]) if (d[e ? r.b : r.a] === 1 && !nodes[e ? r.b : r.a].edge) { const P = dense(r.P, 2); if (e) P.reverse(); let k = 0; for (let i = 0; i < P.length && i < 14; i++) if (bldAt(...P[i], r.hw + 0.4)) k = i + 1; if (!k) continue; if (P.length - k < 5) { gone.add(r); break; } const rest = P.slice(k); if (e) rest.reverse(); r.P = rdp(rest, 0.4); const n = nodes.push({ x: rest[e ? rest.length - 1 : 0][0], y: rest[e ? rest.length - 1 : 0][1], to: [] }) - 1; if (e) r.b = n; else r.a = n; cut++; } if (!gone.has(r)) for (const p of dense(r.P, 3)) { const b = bldAt(...p, r.hw * 0.7); if (b) { if (b.kind === 'shed' && b.A < 90) sheds.add(b); else { through++; break; } } } }
  roads = roads.filter(r => !gone.has(r)); blds = blds.filter(b => !sheds.has(b)); log('lanes shortened', cut, 'gone', gone.size, 'sheds in the way of a lane', sheds.size, 'lanes still tight past a building', through); }
{ const s = new Set(roads.flatMap(r => [r.a, r.b])), A = new Map(); for (const r of roads) { (A.get(r.a) || A.set(r.a, []).get(r.a)).push(r.b); (A.get(r.b) || A.set(r.b, []).get(r.b)).push(r.a); } const seen = new Set([...s].filter(i => nodes[i].loop)), q = [...seen]; while (q.length) for (const j of A.get(q.pop()) || []) if (!seen.has(j)) { seen.add(j); q.push(j); } const n0 = roads.length; roads = roads.filter(r => seen.has(r.a)); log('roads after that cut off', n0 - roads.length); }

// ------------------------------------------------------------ which side of the border
const REFS = roads.filter(r => r.code <= 1), at2 = (re1, re2) => { for (const p of REFS) if (re1.test(strs[p.name])) for (const q of REFS) if (re2.test(strs[q.name])) for (const i of [p.a, p.b]) if (i === q.a || i === q.b) return [nodes[i].x, nodes[i].y]; return null; };
const foyle = rivers.filter(r => r.name === 'Foyle'), xA40 = at2(/^R236/, /^A40/), xKil = at2(/^R237/, /^B193/); log('the roads change number at', xA40, xKil);
const BORDER = [[2784, -5475], [2784, -5091], [2735, -3813], [2760, -3729], [2856, -3557], ...(xA40 ? [xA40] : []), [3368, -603]];
{ const L = WAT.filter(e => e.type === 'way' && e.tags.boundary && /Foyle|Finn/.test(e.tags.name || '')).map(geo); while (L.length) { const [x, y] = BORDER.at(-1); let b = null, bd = 60; for (const P of L) for (const rev of [0, 1]) { const p = rev ? P.at(-1) : P[0], d = hypot(p[0] - x, p[1] - y); if (d < bd) { bd = d; b = [P, rev]; } } if (!b) break; L.splice(L.indexOf(b[0]), 1); BORDER.push(...(b[1] ? b[0].slice().reverse() : b[0]).slice(1)); } log('border ends at', BORDER.at(-1).map(round), 'pieces not used', L.length); BORDER.splice(0, BORDER.length, ...rdp(BORDER, 4)); }
const NORTHERN = [...BORDER, [16000, 14000], [16000, -12000], [2784, -12000]], north = (x, y) => inPoly(x, y, NORTHERN); for (const r of roads) if (north(...r.P[r.P.length >> 1])) r.fl |= F.NORTH;

// ------------------------------------------------------------ ground: 1 houses, 2 grass, 3 wood, 4 farmyard, 5 graveyard, 6 pitch, 7 car park (as the old map); new: 10 tilled, 11 scrub, 12 works, 13 quarry, 14 bog, 15 shops, 16 park or playground
const LK = { residential: 1, grass: 2, meadow: 2, village_green: 2, religious: 2, recreation_ground: 2, grassland: 2, forest: 3, wood: 3, farmyard: 4, cemetery: 5, grave_yard: 5, pitch: 6, track: 6, parking: 7, farmland: 10, scrub: 11, heath: 11, industrial: 12, quarry: 13, brownfield: 13, construction: 13, wetland: 14, retail: 15, commercial: 15, park: 16, playground: 16, garden: 16 };
const land = []; const seenW = new Set(); for (const e of [...LND, ...THG]) { if (e.type !== 'way' || seenW.has(e.id)) continue; const t = e.tags, k = [t.landuse, t.natural, t.leisure, t.amenity].find(v => LK[v]); if (!k || t.building) continue; let g = geo(e); if (g.length < 4 || hypot(g[0][0] - g.at(-1)[0], g[0][1] - g.at(-1)[1]) > 1) continue; g = rdpRing(g.slice(0, -1), LK[k] === 6 ? 0.5 : 1.6); if (g.length < 3 || abs(area(g)) < 60 || !g.some(p => inside(...p))) continue; seenW.add(e.id); const c = mid(e); if (LK[k] === 1 && thin(...c)) { /* thinned estates are grass now */ land.push({ k: 2, sp: '', g }); continue; } land.push({ k: LK[k], sp: t.leisure === 'track' ? 'greyhound' : t.sport || '', g }); }
land.sort((a, b) => abs(area(b.g)) - abs(area(a.g))); log('land', land.length, count(land.map(l => l.k)));

// ------------------------------------------------------------ hedges, walls, fences, rows of trees, the old railway
const LINE = t => t.barrier === 'city_wall' || t.historic === 'citywalls' ? -1 : t.railway && /abandoned|dismantled|razed|disused/.test(t.railway) ? 4 : t.barrier === 'hedge' ? 1 : /wall/.test(t.barrier || '') ? 0 : t.barrier === 'fence' ? 2 : t.natural === 'tree_row' ? 3 : -1, lines = [], seenL = new Set();
for (const e of [...THG, ...LND]) { if (e.type !== 'way' || seenL.has(e.id)) continue; const k = LINE(e.tags); if (k < 0) continue; seenL.add(e.id); let cur = []; const flush = () => { if (cur.length > 1 && len(cur) > 4) lines.push({ k, P: rdp(cur, k === 4 ? 1.5 : 0.7) }); cur = []; };
  if (k === 4) { for (const p of dense(geo(e), 15)) if (inside(...p)) cur.push(p); else flush(); flush(); continue; }
  const D = dense(geo(e), 5); D.forEach((p, i) => { if (!inside(...p) || wetAt(...p) > 0.5) { flush(); return; } let q = p; for (let n = 0; n < 4; n++) { const w = tooNear(...q, 1); if (!w) break; const a = D[max(0, i - 1)], b = D[min(D.length - 1, i + 1)], vx = w.s.b[0] - w.s.a[0], vy = w.s.b[1] - w.s.a[1], c = abs((b[0] - a[0]) * vx + (b[1] - a[1]) * vy) / (hypot(b[0] - a[0], b[1] - a[1]) * hypot(vx, vy) || 1); if (c < 0.7 || w.q.d < 0.5) { q = null; break; } q = [q[0] + (q[0] - w.q.x) / w.q.d * (w.by + 0.1), q[1] + (q[1] - w.q.y) / w.q.d * (w.by + 0.1)]; } if (!q || tooNear(...q, 1) || bldAt(...q, 0.2)) flush(); else cur.push(q); }); flush(); }
log('lines', lines.length, 'wall hedge fence trees rail', [0, 1, 2, 3, 4].map(k => `${lines.filter(l => l.k === k).length} (${(lines.filter(l => l.k === k).reduce((a, l) => a + len(l.P), 0) / 1000).toFixed(1)} km)`));
// things that stand by the road: out of the (wider) road, or left out
const clearOf = (x, y, pad) => { for (let n = 0; n < 5; n++) { const w = tooNear(x, y, 1); if (!w) break; if (w.q.d < 0.4) return null; x += (x - w.q.x) / w.q.d * (w.by + 0.1); y += (y - w.q.y) / w.q.d * (w.by + 0.1); } return tooNear(x, y, 1) || bldAt(x, y, pad) || wetAt(x, y) > 0.5 || !inside(x, y) ? null : [x, y]; };
const nodesOf = f => THG.filter(e => e.type === 'node' && f(e.tags)).map(e => ({ t: e.tags, p: mid(e) })).filter(o => inside(...o.p));
const trees = nodesOf(t => t.natural === 'tree').map(o => clearOf(...o.p, 1.5)).filter(Boolean), poles = nodesOf(t => t.power === 'pole' || t.man_made === 'utility_pole').map(o => clearOf(...o.p, 0.5)).filter(Boolean), pylons = nodesOf(t => t.power === 'tower').map(o => clearOf(...o.p, 1)).filter(Boolean);
const wires = THG.filter(e => e.type === 'way' && /^(line|minor_line)$/.test(e.tags.power || '')).flatMap(e => { const o = []; let c = []; for (const p of geo(e)) if (inside(...p)) c.push(p); else { if (c.length > 1) o.push(c); c = []; } if (c.length > 1) o.push(c); return o.map(P => ({ k: e.tags.power === 'line' ? 1 : 0, P })); });
// signs and the like on a road: where, and which way the driver it's for is going
const roadAt = (x, y, r = 14, f = () => true) => { let b = null, bd = r; for (const s of RI.at(x, y)) if (s.r !== LOOP && s.r.code <= 3 && f(s)) { const q = segNear(x, y, s.a, s.b); if (q.d < bd) { bd = q.d; b = { ...q, s, a: Math.atan2(s.b[1] - s.a[1], s.b[0] - s.a[0]) }; } } return b; };
const facing = (x, y) => { const q = roadAt(x, y, 8); if (!q) return null; const r = q.s.r, A = nodes[r.a], B = nodes[r.b], da = hypot(A.x - x, A.y - y), db = hypot(B.x - x, B.y - y); return +(db <= da ? q.a : q.a + PI > PI ? q.a - PI : q.a + PI).toFixed(2); };
const stops = nodesOf(t => t.highway === 'stop').map(o => [...o.p, facing(...o.p)]).filter(o => o[2] !== null), yields = nodesOf(t => t.highway === 'give_way').map(o => [...o.p, facing(...o.p)]).filter(o => o[2] !== null);
const lights = nodesOf(t => t.highway === 'traffic_signals').map(o => [...o.p, facing(...o.p)]).filter(o => o[2] !== null), cross = nodesOf(t => t.highway === 'crossing').map(o => { const q = roadAt(...o.p, 6); return q && [q.x, q.y, +q.a.toFixed(2), /signals|toucan|pelican/.test(o.t.crossing || '') ? 2 : /zebra/.test((o.t.crossing || '') + (o.t.crossing_ref || '')) ? 1 : 0]; }).filter(Boolean);
const bus = nodesOf(t => t.highway === 'bus_stop').map(o => clearOf(...o.p, 0.5)).filter(Boolean);
const BIT = { post_box: 0, telephone: 1, bench: 2, waste_basket: 3 }, bits = nodesOf(t => t.amenity in BIT).map(o => { const p = clearOf(...o.p, 0); return p && [...p, BIT[o.t.amenity]]; }).filter(Boolean);
const masts = nodesOf(t => /mast|antenna|chimney|tower|flagpole/.test(t.man_made || '')).map(o => [...o.p, /chimney/.test(o.t.man_made) ? 1 : /flag/.test(o.t.man_made) ? 2 : 0]);
const lamps = nodesOf(t => t.highway === 'street_lamp').map(o => clearOf(...o.p, 0)).filter(Boolean).map(p => { const q = roadAt(...p, 25); return [...p, q ? +Math.atan2(q.y - p[1], q.x - p[0]).toFixed(2) : 0]; }); const mappedLamps = lamps.length;
for (const r of roads) if (r.code <= 3 && r.fl & (F.TOWN | F.LIT) && !(r.fl & F.BRIDGE)) { let s = 14, side = 1; const D = dense(r.P, 2); let run = 0; for (let i = 1; i < D.length; i++) { run += hypot(D[i][0] - D[i - 1][0], D[i][1] - D[i - 1][1]); if (run < s) continue; s = run + 34; side = -side; const a = Math.atan2(D[i][1] - D[i - 1][1], D[i][0] - D[i - 1][0]), x = D[i][0] - Math.sin(a) * side * (r.hw + 1.4), y = D[i][1] + Math.cos(a) * side * (r.hw + 1.4); if (tooNear(x, y, 1) || bldAt(x, y, 0.3) || lamps.some(l => abs(l[0] - x) < 18 && abs(l[1] - y) < 18)) continue; lamps.push([x, y, +Math.atan2(-Math.cos(a) * side, Math.sin(a) * side).toFixed(2)]); } }
log('trees', trees.length, 'poles', poles.length, 'pylons', pylons.length, 'wires', wires.length, 'stop', stops.length, 'yield', yields.length, 'lights', lights.length, 'crossings', cross.length, 'bus stops', bus.length, 'lamps', lamps.length, 'of them mapped', mappedLamps, 'bits', bits.length, 'masts', masts.length);
const PK = { path: 0, footway: 1, cycleway: 1, pedestrian: 2, steps: 3 }, paths = []; for (const e of HWY) { const k = PK[e.tags.highway]; if (k === undefined || e.tags.footway || e.tags.area === 'yes') continue; let c = []; const fl = () => { if (c.length > 1 && len(c) > 10) paths.push({ k, P: rdp(c, 1) }); c = []; }; for (const p of dense(geo(e), 10)) if (inside(...p) && !thin(...p)) c.push(p); else fl(); fl(); }

// ------------------------------------------------------------ places
const VR = { DERRY: 1500, LIFFORD: 900, STRABANE: 1000, 'ST JOHNSTON': 430, CARRIGANS: 380, KILLEA: 420, BALLINDRAIT: 330, BALLYMAGORRY: 430, MAGHERAMASON: 430, BREADY: 300, ARTIGARVAN: 400 }, PT = { town: 0, village: 1, hamlet: 2, suburb: 3, neighbourhood: 3, locality: 4, isolated_dwelling: 4, farm: 4, islet: 5, island: 5 };
const places = []; for (const e of [...THG, ...LND]) { const t = e.tags || {}; if (PT[t.place] === undefined || !t.name && !t['name:en']) continue; const p = mid(e); if (!p || !inside(...p)) continue; const n = (t['name:en'] || t.name).toUpperCase().replace(/^SAINT /, 'ST '); if (/STREET|ROAD|PARK\b/.test(n) && PT[t.place] === 4) continue; if (places.some(q => q.n === n && hypot(q.x - p[0], q.y - p[1]) < 900)) continue; places.push({ n, ga: (t['name:ga'] || '').toUpperCase(), x: p[0], y: p[1], k: PT[t.place], r: VR[n] || 0 }); }
{ // Porthall isn't in the data as a place: it's the houses along the R265 between Carrickmore and Glenfad
  const H = blds.filter(b => !b.kind && b.c[0] > -1600 && b.c[0] < -500 && b.c[1] > 6400 && b.c[1] < 7900); let b = null, bn = 0; for (const h of H) { const n = H.filter(o => hypot(o.c[0] - h.c[0], o.c[1] - h.c[1]) < 300).length; if (n > bn) { bn = n; b = h; } } if (b) places.push({ n: 'PORTHALL', ga: 'PORT AN HALLA', x: b.c[0], y: b.c[1], k: 1, r: 400 }); log('Porthall put at', b && b.c.map(round), 'houses', bn); }
for (const p of places) if (!p.r) { let d = 1e9; for (const q of places) if (q !== p) d = min(d, hypot(p.x - q.x, p.y - q.y)); p.r = clamp(d * 0.55, 90, 420); }
places.push({ n: 'DERRY', ga: 'DOIRE', x: 7909, y: -6150, k: 0, r: VR.DERRY }); places.sort((a, b) => a.k - b.k); log('places', count(places.map(p => p.k)), places.filter(p => p.k < 4).map(p => `${p.n} ${round(p.x)},${round(p.y)} r${round(p.r)}`));

// where the roads leave the map
const edges = []; roads.forEach((r, i) => { for (const e of [0, 1]) if (nodes[e ? r.b : r.a].edge) { const P = e ? r.P : r.P.slice().reverse(), p = P.at(-1), q = P.at(-2); edges.push({ i, e, x: p[0], y: p[1], a: Math.atan2(p[1] - q[1], p[0] - q[0]), code: r.code, n: strs[r.name], len: len(r.P) }); } });
log('edges', edges.length, edges.filter(e => e.code <= 1).map(e => `${e.n}@${round(e.x)},${round(e.y)}`));

// ------------------------------------------------------------ write it
const TOL = [0.5, 0.5, 0.7, 0.6, 0.8, 1.5]; for (const r of roads) r.P = rdp(r.P, TOL[r.code]);
const used = new Map(); const nn = i => { if (!used.has(i)) used.set(i, used.size); return used.get(i); }; for (const r of roads) { r.na = nn(r.a); r.nb = nn(r.b); }
const f1 = v => { const s = (round(v * 10) / 10).toString(); return s === '-0' ? '0' : s.replace(/^(-?)0\./, '$1.'); }, f2 = v => { const s = (round(v * 100) / 100).toString(); return s === '-0' ? '0' : s.replace(/^(-?)0\./, '$1.'); }, pl = P => '[' + P.map(p => f1(p[0]) + ',' + f1(p[1])).join() + ']', pts = L => L.map(p => p.map((v, i) => i < 2 ? f1(v) : f2(v)).join()).join(), q = s => s ? JSON.stringify(s) : '0';
const bridges = []; roads.forEach((r, i) => { if (r.fl & F.BRIDGE) { let ov = 0; for (const p of dense(r.P, 5)) if (wetAt(...p) > 0.3) ov = 1; if (!ov) for (const v of rivers) for (let s = 1; s < v.P.length && !ov; s++) for (const p of r.P) if (segNear(...p, v.P[s - 1], v.P[s]).d < 12) { ov = 1; break; } bridges.push([i, f1(r.z[0]), f1(r.z.at(-1)), ov]); } });
// a building: which of its sides the road is on (0 along its angle, then round clockwise as the map's seen from above)
const face = b => { const r = b.R[0], x = r.x + b.dx, y = r.y + b.dy; let bq = null, bd = 90; for (const s of RI.at(x, y, 40)) { if (s.r !== LOOP && s.r.code > 4) continue; const q = segNear(x, y, s.a, s.b), d = q.d + (PUB(s.r) ? 0 : 15); if (d < bd) { bd = d; bq = q; } } if (!bq) return r.w >= r.h ? 1 : 0; const c = Math.cos(r.a), s = Math.sin(r.a), u = ((bq.x - x) * c + (bq.y - y) * s) / r.w, v = (-(bq.x - x) * s + (bq.y - y) * c) / r.h; return abs(u) > abs(v) * 1.4 ? (u > 0 ? 0 : 2) : v > 0 ? 1 : 3; };
blds.sort((a, b) => (floor((a.c[1] + 5000) / 500) * 100 + floor((a.c[0] + 7500) / 500)) - (floor((b.c[1] + 5000) / 500) * 100 + floor((b.c[0] + 7500) / 500)));
const rows = []; for (const b of blds) b.R.forEach((r, k) => { const v = [f1(r.x), f1(r.y), f1(r.w), f1(r.h), f2(Math.atan2(Math.sin(r.a), Math.cos(r.a))), b.kind ? `'${b.kind}'` : 0, k ? 0 : q(b.label), b.lv, b.roof, f1(b.dx), f1(b.dy), k ? 0 : face(b), k, b.wall + 1, b.rcol + 1]; while (v.length > 9 && !+v.at(-1)) v.pop(); rows.push('[' + v.join() + ']'); });
// heights: each one is told as how far it is from what its three neighbours suggest, one byte where that will do
const dm = Int16Array.from(Z, v => round(v * 10)), by = []; for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i, p = j ? i ? dm[k - 1] + dm[k - NX] - dm[k - NX - 1] : dm[k - NX] : i ? dm[k - 1] : 0, d = dm[k] - p, z = d < 0 ? -2 * d - 1 : 2 * d; if (z < 255) by.push(z); else by.push(255, z & 255, z >> 8); }
let bin = ''; for (let i = 0; i < by.length; i += 8192) bin += String.fromCharCode(...by.slice(i, i + 8192)); const b64 = btoa(bin); log('heights', NX, 'x', NY, 'highest', round(max(...Array.from({ length: NY }, (_, j) => max(...Z.subarray(j * NX, j * NX + NX))))), 'escapes', by.filter(v => v === 255).length);
const keep = n => `export const ${n} = ${JSON.stringify(OLD[n])};`, LMK = [['tinnies', 'LET THE DANCE BEGIN', -1746, 12185], ['dogs', 'LIFFORD GREYHOUND STADIUM', -2629, 11683], ['court', 'THE OLD COURTHOUSE', ...COURT(blds)], ['council', 'THE COUNTY HOUSE', -2221, 11793], ['abbey', 'CLONLEIGH ABBEY', -2420, 10250], ['liffbridge', 'LIFFORD BRIDGE', ...BRG(roads, strs, dense, wetAt)]];
const js = `// The Foyle valley from the middle of Derry to Lifford: the whole map of Grand Theft St Johnston. Made by tools/bake-map.js: change that, not this.
// Map data © OpenStreetMap contributors, available under the Open Database Licence (ODbL). Shop fronts are made up.
// Everything is in metres east (x) and south (y) of 54.94 N, 7.445 W, as in maps/donegal.js.
// ---- the racing circuit, exactly as it was
${['RAW_M', 'ROAD_HW', 'MARKS', 'ROAD_JUNC', 'ROAD_HDM', 'CARRIGANS_M', 'STJOHNSTON_M'].map(keep).join('\n')}
// the area the heights cover, and the line that roads and houses stop at: [x, y, ...]
export const BOUNDS = [${[BOX.x0, BOX.y0, BOX.x1, BOX.y1]}], LIMIT = ${pl(LIMIT)};
// the border (exact down the river; roughly right between the Derry road and the shore), north to south
export const BORDER = ${pl(BORDER)};
export const FLAG = ${JSON.stringify(F)};
// ---- roads. [class, flags, [x, y, ...], name (in STR: "ref|name"), speed limit km/h (0 not known), from node, to node]
// class: 0 main road, 1 tertiary, 2 local road, 3 street, 4 lane or service road, 5 track. Two roads meet only where they have a node in common, and then their
// points are exactly the same. flags: START / END it starts / ends on the circuit, PRI0 / PRI1 it has priority there, PRIVATE a drive (narrow), TRUNK, BRIDGE,
// ONEWAY (in the order of its points), LIT, TOWN built up (a footpath each side), ROUND a roundabout, ROUGH unpaved, NORTH the far side of the border.
export const STR = ${JSON.stringify(strs)};
export const ROADS = [${roads.map(r => `[${r.code},${r.fl},${pl(r.P)},${r.name},${r.kmh},${r.na},${r.nb}]`).join()}];
// bridges: [road, height of its start, of its end (m), over water?]. The ground under them has been left as it is
export const BRIDGES = [${bridges.map(b => `[${b}]`).join()}];
// where a road leaves the map: [x, y, heading outwards, road, class, the next town that way (main roads)]
export const EDGES = [${edges.map(e => `[${f1(e.x)},${f1(e.y)},${f2(e.a)},${e.i},${e.code},${q((e.code <= 1 && TO.find(t => hypot(t[0] - e.x, t[1] - e.y) < 60) || [])[2])}]`).join()}];
// footpaths: [0 path, 1 footway, 2 pedestrian street, 3 steps, points]
export const PATHS = [${paths.map(p => `[${p.k},${pl(p.P)}]`).join()}];
// ---- buildings: [x, y, w, h, angle, kind, label, levels, roof (0 gable, 1 hipped, 2 flat, 3 lean-to), dx, dy, face, part, wall colour, roof colour], 0s at the end left off.
// x, y is where it really stands; x + dx, y + dy is where there's room for it beside the game's wider roads. part > 0: another wing of the building before it.
// face: the side the road is on (0 +x of its own, 1 +y, 2 -x, 3 -y). Colours: 1 + index in COLOURS, 0 not known. In order of 500 m squares.
// kind: 0 house, shed, shop, pub, po, church, school, public, garda, police, fire, hospital, fuel, factory, flats, tank, silo, glass, ruin
export const COLOURS = ${JSON.stringify(COL)};
export const BUILDINGS = [${rows.join()}];
// ---- ground, biggest first: [kind, sport, points]. 1 houses, 2 grass, 3 wood, 4 farmyard, 5 graveyard, 6 pitch, 7 car park, 10 tilled field, 11 scrub, 12 works, 13 quarry, 14 bog, 15 shops, 16 park
export const LAND = [${land.map(l => `[${l.k},${q(l.sp)},${pl(l.g)}]`).join()}];
// ---- water: WATER [kind (0 the big rivers, 1 river, 2 pond, 3 tank), level (m), bank], ISLANDS in it; RIVERS [name, kind, [x, y, half width, level, ...]] in the direction it flows
export const WATER = [${water.map(w => `[${w.kind},${f1(w.lv)},${pl(w.P)}]`).join()}];
export const ISLANDS = [${isles.map(pl).join()}];
export const RIVERS = [${rivers.map(r => `[${q(r.name)},'${r.kind}',[${r.P.map((p, i) => [f1(p[0]), f1(p[1]), f1(r.H[i]), f1(r.Z[i])].join()).join()}]]`).join()}];
// ---- lines: [0 wall, 1 hedge, 2 fence, 3 row of trees, 4 old railway, points]
export const LINES = [${lines.map(l => `[${l.k},${pl(l.P)}]`).join()}];
// ---- single things. TREES, POLES, PYLONS, BUS: x, y. LAMPS: x, y, angle to the road. STOPS, YIELDS, LIGHTS: x, y, heading of the driver it's for. CROSSINGS: x, y, heading of the road,
// 0 plain, 1 zebra, 2 lights. BITS: x, y, 0 post box, 1 phone, 2 bench, 3 bin. MASTS: x, y, 0 mast, 1 chimney, 2 flagpole. WIRES: [0 on poles, 1 on pylons, points]
export const TREES = [${trees.map(p => round(p[0]) + ',' + round(p[1])).join()}];
export const POLES = [${pts(poles)}], PYLONS = [${pts(pylons)}], BUS = [${pts(bus)}], MASTS = [${pts(masts)}], BITS = [${pts(bits)}];
export const LAMPS = [${pts(lamps)}];
export const STOPS = [${pts(stops)}], YIELDS = [${pts(yields)}], LIGHTS = [${pts(lights)}], CROSSINGS = [${pts(cross)}];
export const WIRES = [${wires.map(w => `[${w.k},${pl(w.P)}]`).join()}];
// ---- the walls of Derry, which aren't among the lines above: [closed?, name, points]
export const CITY_WALLS = [${THG.filter(e => e.type === 'way' && (e.tags.barrier === 'city_wall' || /citywalls|city_gate/.test(e.tags.historic || ''))).map(e => { const g = geo(e), c = hypot(g[0][0] - g.at(-1)[0], g[0][1] - g.at(-1)[1]) < 0.1; return `[${c ? 1 : 0},${q(e.tags.name || '')},${pl(g)}]`; }).join()}];
// ---- places: [name, Irish, x, y, radius, 0 town, 1 village, 2 hamlet, 3 part of a town, 4 townland, 5 island]; landmarks: [id, name, x, y]
export const PLACE_NAMES = [${places.map(p => `[${q(p.n)},${q(p.ga)},${round(p.x)},${round(p.y)},${round(p.r)},${p.k}]`).join()}];
export const LANDMARKS = [${LMK.map(l => `['${l[0]}',${q(l[1])},${f1(l[2])},${f1(l[3])}]`).join()}];
// ---- terrain heights, from the Copernicus GLO-30 DEM. Produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under
// COPERNICUS by the European Union and ESA. Houses and trees taken out, rivers levelled and given a bed, the ground under the roads smoothed.
// h: metres, row by row going south, from x0, y0; packed as decimetres, each less what the three before it lead you to expect
const unpack = (s, nx, ny) => { const b = atob(s), d = new Int16Array(nx * ny); let at = 0; for (let j = 0, k = 0; j < ny; j++) for (let i = 0; i < nx; i++, k++) { let z = b.charCodeAt(at++); if (z === 255) z = b.charCodeAt(at++) | b.charCodeAt(at++) << 8; d[k] = (j ? i ? d[k - 1] + d[k - nx] - d[k - nx - 1] : d[k - nx] : i ? d[k - 1] : 0) + (z & 1 ? -(z + 1) / 2 : z / 2); } return Float32Array.from(d, v => v / 10); };
export const DEM_GRID = { x0: ${BOX.x0}, y0: ${BOX.y0}, step: ${ST}, nx: ${NX}, ny: ${NY}, wl: 0, h: unpack('${b64}', ${NX}, ${NY}) };
`;
await post('foyle.js', js); log('foyle.js', js.length, 'characters', new Blob([js]).size, 'bytes'); for (const m of js.matchAll(/^export const (\w+) = [\s\S]*?;$/gm)) if (m[0].length > 9000) log('  ', m[1], round(m[0].length / 1024), 'KB');
log('roads', roads.length, 'nodes', used.size, 'km by class', [0, 1, 2, 3, 4, 5].map(c => round(roads.filter(r => r.code === c).reduce((a, r) => a + len(r.P), 0) / 100) / 10), 'one way', roads.filter(r => r.fl & ONE).length, 'bridges', bridges.length, 'joining the circuit', roads.filter(r => r.fl & 3).length, 'paths', paths.length);
log('buildings', blds.length, 'rectangles', rows.length, count(blds.map(b => b.kind || 'house')), 'in the old area', blds.filter(b => OLDSQ(b.c)).length, "left out there", lostAt.filter(l => OLDSQ(l[1].c)).map(l => [l[0], round(l[1].c[0]), round(l[1].c[1]), round(l[1].A), l[1].kind]));
{ // is every building the old map had still here?
  let ok = 0, d = []; const miss = []; for (const o of OLD.OSM_BUILDINGS) { let b = 1e9; for (const n of blds) if (abs(n.c[0] - o[0]) < 90 && abs(n.c[1] - o[1]) < 90) { for (const r of n.R) b = min(b, hypot(r.x - o[0], r.y - o[1])); const ps = n.R.flatMap(corners), c = Math.cos(o[4]), s = Math.sin(o[4]), us = ps.map(p => (p[0] - o[0]) * c + (p[1] - o[1]) * s), vs = ps.map(p => -(p[0] - o[0]) * s + (p[1] - o[1]) * c); b = min(b, max(abs(max(...us) - o[2] / 2), abs(min(...us) + o[2] / 2), abs(max(...vs) - o[3] / 2), abs(min(...vs) + o[3] / 2))); } if (b < 6) { ok++; d.push(b); } else miss.push([round(o[0]), round(o[1]), round(o[2]), round(o[3]), round(b)]); } d.sort((a, b) => a - b); log('old buildings', OLD.OSM_BUILDINGS.length, 'found again within 6 m', ok, 'median', d[d.length >> 1].toFixed(2), 'not', miss.length, miss.slice(0, 40)); }
{ // and its side roads: how far each is from a new one
  const d = [], bad = []; for (const [c, , f] of OLD.OSM_SIDE) { const P = []; for (let i = 0; i < f.length; i += 2) P.push([f[i], f[i + 1]]); for (const p of dense(P, 5)) { let b = 1e9; for (const s of RI.at(...p)) b = min(b, segNear(...p, s.a, s.b).d); d.push(b); if (b > 4) bad.push([c, ...p.map(round), round(min(b, 999))]); } } d.sort((a, b) => a - b); log('old side roads against the new (m): median', d[d.length >> 1].toFixed(2), '95%', d[d.length * .95 | 0].toFixed(2), 'over 2 m', d.filter(v => v > 2).length, 'of', d.length, bad.filter((_, i) => i % ceil(bad.length / 12) === 0)); }
return { strs, nodes };
}
const TO = [[9335, -5636, 'DUNGIVEN'], [9305, -6907, 'LIMAVADY'], [8062, -7600, 'MOVILLE'], [-7260, 5157, 'LETTERKENNY'], [4060, -3696, 'DERRY'], [4060, -230, 'DERRY'], [4060, -4136, 'DERRY'], [-7260, 4331, 'RAPHOE'], [-7260, 8420, 'RAPHOE'], [-3675, 13180, 'STRANORLAR'], [-2192, 13180, 'OMAGH'], [-2638, 13180, 'CASTLEDERG'], [1816, 9577, 'DUNNAMANAGH'], [2851, 4019, 'DUNNAMANAGH']];
const count = L => L.reduce((o, k) => (o[k] = (o[k] || 0) + 1, o), {});
const COURT = B => { let b = null; for (const o of B) if (o.court) b = o; log('the courthouse', b && [b.c.map(round), round(b.A), b.kind, b.label, b.t.name || '']); return b ? b.c : [-2190, 11833]; };
const BRG = (roads, strs, dense, wetAt) => { let s = [0, 0, 0]; for (const r of roads) if (r.fl & 64 && r.code === 0) for (const p of dense(r.P, 4)) if (p[1] > 11900 && p[1] < 12330 && p[0] < -2150 && p[0] > -2500 && wetAt(...p) > 0.4) s = [s[0] + p[0], s[1] + p[1], s[2] + 1]; log('Lifford bridge', s); return s[2] ? [s[0] / s[2], s[1] / s[2]] : [-2310, 12150]; };
const OLDH = (() => { const b = atob(OLD.DEM_GRID.b64), a = new Float32Array(b.length / 2); for (let i = 0; i < a.length; i++) { const v = b.charCodeAt(i * 2) | b.charCodeAt(i * 2 + 1) << 8; a[i] = (v > 32767 ? v - 65536 : v) / 10; } return a; })();
const t0 = performance.now(); try { await bake(); log('seconds', round((performance.now() - t0) / 1000)); } catch (e) { log('ERR ' + e.stack); }
await post('log.txt', out.join('\n')); await post('done', '1');
