// The big map (maps/foyle.js: Killea to Lifford, 11 x 18 km), a bit at a time. What's near the player is built in full,
// chunk by chunk, a few milliseconds a frame, and thrown away again once he's well past it; everything beyond that is one
// coarse, cheap version of the whole map: hills, fields, roads and house-shaped houses, so the view from up a hill is the real one.
//   adapt(F)        the new map's data under the names the engine has always used
//   makeWater(...)  how far any point is from the water, and whose water it is
//   makeBridges()   decks to drive over, with the river still going by below
//   makeStream()    trees, chunks and the far country. See each one
// The racing circuit and what hangs off it (game/places.js) are still built whole at the start, in index.html, as they were.
export const INSIDE = 90000;   // further east than anywhere: where the insides of buildings are kept (game/interiors.js)
const S = 7.5, PI = Math.PI, NONE = [];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
export const CHUNK = 2560, FAR = 10240;

// ---------------------------------------------------------------- the data
// towns and villages besides the two the game started with: name in PLACE_NAMES, and what it says under it when ye arrive
const MORE = { LIFFORD: 'The county town. Mind the council', KILLEA: 'One foot in Derry', PORTHALL: 'Down by the water', BALLINDRAIT: 'Home o\' the wee bridge', BALLYMAGORRY: 'Straight on through', BREADY: 'Halfway to somewhere', MAGHERAMASON: 'Last hill before the city', STRABANE: 'Over the bridge' };
export function adapt(F) {
  const gs = F.BUILDINGS.find(b => Math.hypot(b[0] + 2204.8, b[1] - 11807.8) < 2); if (gs) gs[5] = 'garda';   // (Lifford's guards: next the courthouse, handy)
  const L = F.FLAG, foyle = F.RIVERS.find(r => r[0] === 'Foyle')[2], RIVER_M = []; for (let i = 0; i < foyle.length; i += 4) RIVER_M.push(foyle[i], foyle[i + 1], foyle[i + 2]);
  const near = (x, y) => [F.CARRIGANS_M, F.STJOHNSTON_M].some(c => Math.hypot(c[0] - x, c[1] - y) < 900);
  const villages = F.PLACE_NAMES.filter(p => MORE[p[0]]).sort((a, b) => Object.keys(MORE).indexOf(a[0]) - Object.keys(MORE).indexOf(b[0])).map(([name, ga, x, y, r]) => ({ name, ga: ga || '', x, y, r, tag: MORE[name] }));
  return Object.assign({}, F, { RIVER_M, villages, OSM_SIDE: F.ROADS.map(r => [r[0], r[1], r[2]]), OSM_LANDUSE: F.LAND.map(l => l.slice()), OSM_WALLS: [], OSM_STOPS: F.STOPS, OSM_POLES: [],
    OSM_BUILDINGS: F.BUILDINGS.filter(b => near(b[0], b[1])).map(b => [b[0], b[1], b[2], b[3], b[4], b[5] || null]) });
}
// a grid of lists: put things in by box, and get the ones that might be at a point
export class Grid {
  constructor(cell) { this.c = cell; this.m = new Map(); }
  put(o, x0, y0, x1, y1) { const c = this.c; for (let i = Math.floor(x0 / c); i <= Math.floor(x1 / c); i++) for (let j = Math.floor(y0 / c); j <= Math.floor(y1 / c); j++) { const k = i * 8192 + j; let l = this.m.get(k); if (!l) this.m.set(k, l = []); l.push(o); } }
  at(x, y) { return this.m.get(Math.floor(x / this.c) * 8192 + Math.floor(y / this.c)) || NONE; }
  cut(f) { for (const [k, l] of this.m) { const q = l.filter(o => !f(o)); if (q.length === l.length) continue; if (q.length) this.m.set(k, q); else this.m.delete(k); } }
}
const segT = (x, y, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay; return clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1); };
function inside(x, y, P) { let c = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if ((P[i + 1] > y) !== (P[j + 1] > y) && x < (P[j] - P[i]) * (y - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c; return c; }

// ---------------------------------------------------------------- the water: signed distance to the nearest bank, below 0 in the water
export function makeWater(F, HS, x0, y0, w, h) {
  const flat = p => { const a = new Float64Array(p.length); for (let i = 0; i < p.length; i++) a[i] = p[i] * S; let A = 0; for (let i = 0, j = a.length - 2; i < a.length; j = i, i += 2) A += a[j] * a[i + 1] - a[i] * a[j + 1]; if (A < 0) for (let i = 0, j = a.length - 2; i < j; i += 2, j -= 2) { [a[i], a[j]] = [a[j], a[i]]; [a[i + 1], a[j + 1]] = [a[j + 1], a[i + 1]]; } return a; };
  const box = p => { const b = [1e9, 1e9, -1e9, -1e9]; for (let i = 0; i < p.length; i += 2) { b[0] = Math.min(b[0], p[i]); b[1] = Math.min(b[1], p[i + 1]); b[2] = Math.max(b[2], p[i]); b[3] = Math.max(b[3], p[i + 1]); } return b; };
  const polys = F.WATER.map(([kind, level, p]) => { const P = flat(p); return { kind, z: level <= 3 && kind < 3 ? 0 : level * HS, P, box: box(P), holes: [] }; });
  const isles = F.ISLANDS.map(p => { const P = flat(p); return { P, box: box(P) }; });
  for (const i of isles) { const o = polys.find(q => inside(i.P[0], i.P[1], q.P)); if (o) o.holes.push(i.P); }
  const inBox = (x, y, b) => x > b[0] && x < b[2] && y > b[1] && y < b[3], wet = (x, y, not) => polys.find(q => q !== not && inBox(x, y, q.box) && inside(x, y, q.P));
  // the banks: the edges with water on one side only. (All wound the same way, so the water's always on the same hand)
  const edges = [], EG = new Grid(400);
  const bank = (P, q, sg) => { for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) { const ax = P[j], ay = P[j + 1], bx = P[i], by = P[i + 1], l = Math.hypot(bx - ax, by - ay); if (l < 0.1) continue; const nx = (by - ay) / l * sg, ny = -(bx - ax) / l * sg;
    if (sg > 0 && wet((ax + bx) / 2 + nx * 6, (ay + by) / 2 + ny * 6, q)) continue; const e = { ax, ay, bx, by, nx, ny, z: q.z }; edges.push(e); EG.put(e, Math.min(ax, bx) - 260, Math.min(ay, by) - 260, Math.max(ax, bx) + 260, Math.max(ay, by) + 260); } };
  for (const q of polys) { bank(q.P, q, 1); for (const o of q.holes) bank(o, q, -1); }
  const C = 100, nx = Math.ceil(w / C) + 1, ny = Math.ceil(h / C) + 1, D = new Int16Array(nx * ny).fill(3200), IN = new Uint8Array(nx * ny);
  const fill = (P, b, v) => { for (let j = Math.max(0, Math.ceil((b[1] - y0) / C)); j < ny && y0 + j * C < b[3]; j++) { const y = y0 + j * C, xs = []; for (let i = 0, k = P.length - 2; i < P.length; k = i, i += 2) if ((P[i + 1] > y) !== (P[k + 1] > y)) xs.push((P[k] - P[i]) * (y - P[i + 1]) / (P[k + 1] - P[i + 1]) + P[i]); xs.sort((a, b) => a - b); for (let k = 0; k + 1 < xs.length; k += 2) for (let i = Math.max(0, Math.ceil((xs[k] - x0) / C)); i < nx && x0 + i * C <= xs[k + 1]; i++) IN[j * nx + i] = v; } };
  for (const q of polys) fill(q.P, q.box, 1); for (const i of isles) fill(i.P, i.box, 0);
  for (const e of edges) for (let j = Math.max(0, Math.floor((Math.min(e.ay, e.by) - 220 - y0) / C)); j < ny && y0 + j * C < Math.max(e.ay, e.by) + 220; j++) for (let i = Math.max(0, Math.floor((Math.min(e.ax, e.bx) - 220 - x0) / C)); i < nx && x0 + i * C < Math.max(e.ax, e.bx) + 220; i++) {
    const x = x0 + i * C, y = y0 + j * C, t = segT(x, y, e.ax, e.ay, e.bx, e.by), d = Math.hypot(e.ax + (e.bx - e.ax) * t - x, e.ay + (e.by - e.ay) * t - y), k = j * nx + i; if (d < D[k]) D[k] = d; }
  for (let j = 1; j < ny; j++) for (let i = 1; i < nx - 1; i++) { const k = j * nx + i, d = Math.min(D[k - 1] + 100, D[k - nx] + 100, D[k - nx - 1] + 141, D[k - nx + 1] + 141); if (d < D[k]) D[k] = d; }
  for (let j = ny - 2; j >= 0; j--) for (let i = nx - 2; i > 0; i--) { const k = j * nx + i, d = Math.min(D[k + 1] + 100, D[k + nx] + 100, D[k + nx + 1] + 141, D[k + nx - 1] + 141); if (d < D[k]) D[k] = d; }
  for (let k = 0; k < D.length; k++) if (IN[k]) D[k] = -D[k];
  let hit = null;
  function dist(x, y) {
    const c = clamp((x - x0) / C, 0, nx - 1.001), r = clamp((y - y0) / C, 0, ny - 1.001), i = c | 0, j = r | 0, u = c - i, v = r - j, k = j * nx + i, a = D[k], b = D[k + 1], e = D[k + nx], f = D[k + nx + 1]; hit = null;
    if (Math.min(a < 0 ? -a : a, b < 0 ? -b : b, e < 0 ? -e : e, f < 0 ? -f : f) > 210) return (a * (1 - u) + b * u) * (1 - v) + (e * (1 - u) + f * u) * v;
    let bd = 1e9, s = 0; for (const q of EG.at(x, y)) { const t = segT(x, y, q.ax, q.ay, q.bx, q.by), dx = x - q.ax - (q.bx - q.ax) * t, dy = y - q.ay - (q.by - q.ay) * t, d = Math.hypot(dx, dy), o = dx * q.nx + dy * q.ny; if (d < bd - 0.01 || d < bd + 0.01 && Math.abs(o) > Math.abs(s)) { bd = d; s = o; hit = q; } }
    return bd > 1e8 ? a : s < 0 ? -bd : bd;
  }
  return { polys, dist, get z() { return hit ? hit.z : 0; } };   // (z: the level of the water whose bank it last measured to)
}

// wires are a pixel wide however far off they are: they thin out, or they'd be a black smear along every far road
export function wireMat(THREE) { const m = new THREE.LineBasicMaterial({ color: "#222", transparent: true, depthWrite: false }); m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace("#include <fog_fragment>", "#include <fog_fragment>\n#ifdef USE_FOG\n gl_FragColor.a *= 1.0 - smoothstep(350.0, 2000.0, vFogDepth);\n#endif"); }; return m; }

// ---------------------------------------------------------------- the bridges
// does a road (one that's to be driven on) go across this bit of road, not just meet the end of it? There's one height to the ground anywhere, so those have to be crossroads
function crossed(SIDE, b) { const p = b.pts[0], q = b.pts[b.pts.length - 1], side = (a, c, e) => (c.x - a.x) * (e.y - a.y) - (c.y - a.y) * (e.x - a.x) > 0; return SIDE.some(r => { if (r === b || r.code > 4) return false; for (let i = 1; i < r.pts.length; i++) { const a = r.pts[i - 1], c = r.pts[i]; if ([a, c].some(v => Math.hypot(v.x - p.x, v.y - p.y) < 8 || Math.hypot(v.x - q.x, v.y - q.y) < 8)) continue; if (side(p, q, a) !== side(p, q, c) && side(a, c, p) !== side(a, c, q)) return true; } return false; }); }
export function makeBridges(F, SIDE, HS) {
  const G = new Grid(512), list = F.BRIDGES.filter(([ri, , , over]) => over || !crossed(SIDE, SIDE[ri])).map(([ri, h0, h1, over]) => {
    const r = SIDE[ri], w = r.hw + (r.foot ? 34 : 12); let L = 0; const run = [0]; for (let i = 1; i < r.pts.length; i++) run.push(L += Math.hypot(r.pts[i].x - r.pts[i - 1].x, r.pts[i].y - r.pts[i - 1].y));
    const b = { r, w, L, run, z0: h0 * HS, z1: h1 * HS, over }; r.bridge = b;
    for (let i = 1; i < r.pts.length; i++) { const a = r.pts[i - 1], q = r.pts[i]; G.put({ a, q, b, s: run[i - 1], l: run[i] - run[i - 1] }, Math.min(a.x, q.x) - w, Math.min(a.y, q.y) - w, Math.max(a.x, q.x) + w, Math.max(a.y, q.y) + w); } return b;
  });
  const topH = (b, s) => { const t = clamp(s / b.L, 0, 1), e = Math.min(260, b.L * 0.45); return lerp(b.z0, b.z1, t) + (b.d0 ? b.d0 * Math.max(0, 1 - t * b.L / e) : 0) + (b.d1 ? b.d1 * Math.max(0, 1 - (1 - t) * b.L / e) : 0); };
  // each end brought to the height of the road it meets, and no ground coming up through the deck
  function meet(meshH, TH, TNX, TNY, TG, TX0, TY0) {
    for (const b of list) { const P = b.r.pts, n = P.length - 1, out = (p, q) => { const l = Math.hypot(p.x - q.x, p.y - q.y) || 1, x = p.x + (p.x - q.x) / l * 5, y = p.y + (p.y - q.y) / l * 5; return list.some(o => o !== b && [o.r.pts[0], o.r.pts[o.r.pts.length - 1]].some(e => Math.hypot(e.x - p.x, e.y - p.y) < 12)) ? null : meshH(x, y); }; const h0 = out(P[0], P[1]), h1 = out(P[n], P[n - 1]); b.d0 = h0 === null ? 0 : h0 - b.z0; b.d1 = h1 === null ? 0 : h1 - b.z1; }
    for (const [, l] of G.m) for (const g of l) for (let j = Math.ceil((Math.min(g.a.y, g.q.y) - g.b.w - TY0) / TG); TY0 + j * TG < Math.max(g.a.y, g.q.y) + g.b.w; j++) for (let i = Math.ceil((Math.min(g.a.x, g.q.x) - g.b.w - TX0) / TG); TX0 + i * TG < Math.max(g.a.x, g.q.x) + g.b.w; i++) { const h = deckH(TX0 + i * TG, TY0 + j * TG), k = j * TNX + i; if (h > -1e8 && TH[k] > h - 1) TH[k] = h - 1; }
  }
  function deckH(x, y) { let h = -1e9; for (const g of G.at(x, y)) { const dx = g.q.x - g.a.x, dy = g.q.y - g.a.y, l = g.l || 1, u = ((x - g.a.x) * dx + (y - g.a.y) * dy) / l, v = Math.abs((x - g.a.x) * dy - (y - g.a.y) * dx) / l; if (v > g.b.w || u < -3 || u > l + 3) continue; h = Math.max(h, topH(g.b, g.s + u)); } return h; }
  // what they're made of: a deck, a parapet each side (solid) and piers down to the river bed
  const piers = [], pierAt = (x, y, r) => piers.find(p => { const X = x - p.x, Y = y - p.y, u = X * p.c + Y * p.s, v = Y * p.c - X * p.s; return Math.abs(u) < 8 + r && Math.abs(v) < p.w + r; });
  function body(m, col, meshH, buildings, onSide) {
    const st = col('#a39d90'), dk = col('#7d786e'), tp = col('#8a8984'), cp = col('#b8b2a4');
    for (const b of list) { const P = b.r.pts, w = b.w, big = b.r.code < 2; for (let i = 1; i < P.length; i++) { const a = P[i - 1], q = P[i], L = b.run[i] - b.run[i - 1]; if (L < 1) continue; const ux = (q.x - a.x) / L, uy = (q.y - a.y) / L, n = Math.max(1, Math.round(L / 90));
        for (let k = 0; k < n; k++) { const s0 = L * k / n - (k || i > 1 ? 1 : 0), s1 = L * (k + 1) / n + (k + 1 < n || i + 1 < P.length ? 1 : 0), h0 = topH(b, b.run[i - 1] + s0), h1 = topH(b, b.run[i - 1] + s1), at = (s, o, h) => [a.x + ux * s - uy * o, h, a.y + uy * s + ux * o];
          const d0 = k || i > 1 ? 0.6 : 15, d1 = k + 1 < n || i + 1 < P.length ? 0.6 : 15; m.quad(at(s0, -w, h0 - d0), at(s1, -w, h1 - d1), at(s1, w, h1 - d1), at(s0, w, h0 - d0), tp); m.quad(at(s0, -w, h0 - 16), at(s1, -w, h1 - 16), at(s1, w, h1 - 16), at(s0, w, h0 - 16), dk);
          for (const o of [-1, 1]) { const A = w * o, B = (w + 7) * o, t = 17, sm = (s0 + s1) / 2, wx = a.x + ux * sm - uy * (w + 3.5) * o, wy = a.y + uy * sm + ux * (w + 3.5) * o; if (onSide(wx, wy, 3, b.r)) continue;   // (no wall down the middle of the bridge beside it)
            buildings.push({ x: wx, y: wy, w: s1 - s0, h: 7, a: Math.atan2(uy, ux), own: true, prop: true, span: true, levels: 0, label: null, low: true, base: (h0 + h1) / 2 - 20, top: (h0 + h1) / 2 + t }); m.quad(at(s0, B, h0 - 20), at(s1, B, h1 - 20), at(s1, B, h1 + t), at(s0, B, h0 + t), st); m.quad(at(s0, A, h0 - 1), at(s1, A, h1 - 1), at(s1, A, h1 + t), at(s0, A, h0 + t), st); m.quad(at(s0, A - o, h0 + t), at(s1, A - o, h1 + t), at(s1, B + o, h1 + t), at(s0, B + o, h0 + t), cp); } } }
      if (b.over && b.L > 260) { const n = Math.round(b.L / 230); for (let k = 1; k < n; k++) { const s = b.L * k / n; let i = 1; while (i < P.length - 1 && b.run[i] < s) i++; const a = P[i - 1], q = P[i], l = b.run[i] - b.run[i - 1] || 1, t = (s - b.run[i - 1]) / l, x = lerp(a.x, q.x, t), y = lerp(a.y, q.y, t), an = Math.atan2(q.y - a.y, q.x - a.x), ca = Math.cos(an), sa = Math.sin(an), top = topH(b, s) - 14, bot = Math.min(meshH(x, y), -10) - 10; m.xf = v => [x + v[0] * ca - v[2] * sa, v[1], y + v[0] * sa + v[2] * ca]; m.box(0, (top + bot) / 2, 0, 16, top - bot, w * 2, st); m.box(0, top - 5, 0, 24, 10, w * 2 + 8, st); m.xf = null; piers.push({ x, y, c: ca, s: sa, w }); } } }
  }
  return { list, meet, deckH, topH, body, pierAt, onDeck: (x, y) => G.at(x, y).length > 0 && deckH(x, y) > -1e8 };
}

// the ground made to suit the roads: nothing steeper than a car can take, up to the height of the bridge at a bridge, out of the
// water beside it, and not leaning over sideways. Only touches what's wrong. (TH0: the ground before the rivers were cut into it)
export function gradeRoads({ F, SIDE, bridges, water, TH, TH0, TNX, TNY, TG, TX0, TY0, meshH, roadEdge }) {
  const G = 0.3, STEP = 40, X = [], Y = [], H = [], R = [], FIX = [], NX = [], NY = [], runs = [], ends = new Map();
  const was = (x, y) => { const c = clamp((x - TX0) / TG, 0, TNX - 1.001), r = clamp((y - TY0) / TG, 0, TNY - 1.001), i = c | 0, j = r | 0, u = c - i, v = r - j, k = j * TNX + i; return (TH0[k] * (1 - u) + TH0[k + 1] * u) * (1 - v) + (TH0[k + TNX] * (1 - u) + TH0[k + TNX + 1] * u) * v; };
  const z = new Map(); for (const b of bridges.list) { const r = F.ROADS[SIDE.indexOf(b.r)]; z.set(r[5], b.z0); z.set(r[6], b.z1); }
  SIDE.forEach((r, ri) => {
    if (r.bridge || r.code > 4) return; const run = [], Q = F.ROADS[ri] || NONE, n = r.pts.length;
    for (let i = 0; i < n; i++) { const a = r.pts[i], b = r.pts[Math.min(n - 1, i + 1)], p = r.pts[Math.max(0, i - 1)], L = Math.hypot(b.x - a.x, b.y - a.y), l = Math.hypot(b.x - p.x, b.y - p.y) || 1, m = i < n - 1 ? Math.max(1, Math.ceil(L / STEP)) : 1;
      for (let k = 0; k < m; k++) { const x = lerp(a.x, b.x, k / m), y = lerp(a.y, b.y, k / m), wet = water.dist(x, y) < r.hw + 110, id = (i ? i === n - 1 ? Q[6] : -1 : Q[5]) ?? -1, fz = id >= 0 && !k ? z.get(id) : undefined; run.push(X.length); if (id >= 0 && !k) { const e = ends.get(id); if (e) e.push(X.length); else ends.set(id, [X.length]); }
        X.push(x); Y.push(y); R.push(r); NX.push(-(b.y - p.y) / l); NY.push((b.x - p.x) / l); const on = roadEdge(x, y) < 20; FIX.push(on || fz !== undefined ? 1 : 0); H.push(on ? meshH(x, y) : fz !== undefined ? fz : wet ? Math.max(was(x, y), water.z + 7) : meshH(x, y)); } }
    if (run.length > 1) runs.push(run);
  });
  const N = X.length, lo = Float64Array.from(H), hi = Float64Array.from(H), a = Float64Array.from(H, (h, i) => FIX[i] ? h : -1e9), b = Float64Array.from(H, (h, i) => FIX[i] ? h : 1e9);
  const spread = (V, s) => { for (let t = 0; t < 12; t++) { let ch = 0; const to = (i, j, d) => { const v = V[i] + s * d; if (s > 0 ? v < V[j] - 0.05 : v > V[j] + 0.05) { V[j] = v; ch++; } };
      for (const r of runs) { for (let k = 1; k < r.length; k++) to(r[k - 1], r[k], G * Math.hypot(X[r[k]] - X[r[k - 1]], Y[r[k]] - Y[r[k - 1]])); for (let k = r.length - 1; k; k--) to(r[k], r[k - 1], G * Math.hypot(X[r[k]] - X[r[k - 1]], Y[r[k]] - Y[r[k - 1]])); } for (const l of ends.values()) for (const i of l) for (const j of l) if (i !== j) to(i, j, 0); if (!ch) break; } };
  spread(lo, 1); spread(hi, -1); spread(a, -1); spread(b, 1);
  const P = new Float64Array(N); for (let i = 0; i < N; i++) P[i] = FIX[i] ? H[i] : clamp((lo[i] + hi[i]) / 2, a[i], Math.max(a[i], b[i]));
  const W = new Float32Array(TH.length), D = new Float32Array(TH.length), M = new Float32Array(TH.length); let most = 0;
  for (let t = 0; t < 7; t++) { const hit = new Set(); most = 0;
    for (let i = 0; i < N; i++) { const r = R[i]; for (const o of [0, -r.hw, r.hw]) { const x = X[i] + NX[i] * o, y = Y[i] + NY[i] * o; if (o && roadEdge(x, y) < 30) continue; let d = P[i] - meshH(x, y); const slack = o ? r.hw * 0.2 : 1.2; if (Math.abs(d) < slack) continue; if (o) d -= Math.sign(d) * slack; most = Math.max(most, Math.abs(d));
        const c = 210, i0 = Math.max(0, Math.ceil((x - c - TX0) / TG)), i1 = Math.min(TNX - 1, Math.floor((x + c - TX0) / TG)), j0 = Math.max(0, Math.ceil((y - c - TY0) / TG)), j1 = Math.min(TNY - 1, Math.floor((y + c - TY0) / TG));
        for (let j = j0; j <= j1; j++) for (let q = i0; q <= i1; q++) { const e = Math.hypot(TX0 + q * TG - x, TY0 + j * TG - y); if (e > c) continue; const w = e < 100 ? 1 : (c - e) / (c - 100), k = j * TNX + q; if (!hit.has(k)) { hit.add(k); W[k] = D[k] = M[k] = 0; } const w2 = w * w / (1 + e / 40); W[k] += w2; D[k] += w2 * d; if (w > M[k]) M[k] = w; } } }
    for (const k of hit) { const q = k % TNX, x = TX0 + q * TG, y = TY0 + (k - q) / TNX * TG; if (roadEdge(x, y) < 60 || water.dist(x, y) < -12 && M[k] < 0.9) continue; TH[k] += D[k] / W[k] * M[k]; } if (!hit.size) break; }
  return { P, most };
}

// ---------------------------------------------------------------- the buildings, as the engine wants them, each with its front worked out
const RF = ['#5b6470', '#4a4f57', '#6d6f73', '#58606a', '#3f4650', '#7b4334'], SHOPS = ['#1f4d3a', '#7a1d1d', '#23395d', '#5a2340', '#2f5d62', '#8a4b1c', '#3d3d3d', '#6b5a1e', '#244f7a', '#74335c'];
export function makeHouses({ F, SIDE, water, buildings, WALLS, hash, groundH, roadEdge, sideClear, onSide, inRiver }) {
  const C = F.COLOURS, PLAIN = [0, 0, 1, 0, 0, 0];
  // the roads are drawn wider than they are, so a house hard by one is moved back off it (a few yards at most; if that won't do, it's cut down to suit)
  const RG = new Grid(400); for (const r of SIDE) if (r.code <= 4) for (let i = 1; i < r.pts.length; i++) { const a = r.pts[i - 1], q = r.pts[i], m = r.hw + 4; RG.put({ a, q, r, e0: i === 1, e1: i === r.pts.length - 1 }, Math.min(a.x, q.x) - m, Math.min(a.y, q.y) - m, Math.max(a.x, q.x) + m, Math.max(a.y, q.y) + m); }
  const dry = o => { const c = Math.cos(o.a), s = Math.sin(o.a); for (let t = 0; t < 5; t++) { let w = 3, X = 0, Y = 0; for (const [u, v] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]) { const x = o.x + u * o.w * c - v * o.h * s, y = o.y + u * o.w * s + v * o.h * c, d = water.dist(x, y); if (d < w) { w = d; X = x; Y = y; } } if (w >= 3) return t; const gx = water.dist(X + 8, Y) - water.dist(X - 8, Y), gy = water.dist(X, Y + 8) - water.dist(X, Y - 8), l = Math.hypot(gx, gy) || 1, m = Math.min(20, 6 - w); o.x += gx / l * m; o.y += gy / l * m; } return 1; };   // (and in off the river)
  const near = o => roadEdge(o.x, o.y) < 200;   // (what's by the old circuit was placed by hand)
  function fit(o, cut) {
    const c = Math.cos(o.a), s = Math.sin(o.a), X = o.x, Y = o.y, worst = () => { let w = 2, best = null; const nu = Math.max(2, Math.ceil(o.w / 12)), nv = Math.max(2, Math.ceil(o.h / 12)); for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = (i / nu - 0.5) * o.w, v = (j / nv - 0.5) * o.h, x = o.x + u * c - v * s, y = o.y + u * s + v * c;
          for (const g of RG.at(x, y)) { const dx = g.q.x - g.a.x, dy = g.q.y - g.a.y, L2 = dx * dx + dy * dy || 1, t = ((x - g.a.x) * dx + (y - g.a.y) * dy) / L2, k = clamp(t, 0, 1), px = g.a.x + dx * k, py = g.a.y + dy * k, m = g.r.hw + 3; if (Math.hypot(x - px, y - py) >= m) continue; let nx, ny; if (t < 0 || t > 1) { nx = x - px; ny = y - py; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l; } else { const l = Math.sqrt(L2); nx = -dy / l; ny = dx / l; if ((o.x - px) * nx + (o.y - py) * ny < 0) { nx = -nx; ny = -ny; } }
            const d = m - ((x - px) * nx + (y - py) * ny); if (d > w) { w = d; best = [nx, ny, d]; } } } return best; };
    for (let t = 0; t < 12; t++) { const b = worst(); if (!b) return; const nx = b[0], ny = b[1], d = Math.min(b[2], 30); if (!cut && Math.hypot(o.x + nx * d - X, o.y + ny * d - Y) < 46) { o.x += nx * d; o.y += ny * d; continue; }
      const u = nx * c + ny * s, v = -nx * s + ny * c; if (Math.abs(u) * o.h > Math.abs(v) * o.w * 0.7 ? o.w > 60 : o.h <= 60 && o.w > 60) { const q = Math.min(d, o.w - 34) * Math.sign(u || 1); o.w -= Math.abs(q); o.x += c * q / 2; o.y += s * q / 2; } else if (o.h > 44) { const q = Math.min(d, o.h - 30) * Math.sign(v || 1); o.h -= Math.abs(q); o.x -= s * q / 2; o.y += c * q / 2; } else break; }
  }
  F.BUILDINGS.forEach((q, k) => {
    const [x0, y0, w0, h0, a, kind = 0, label = 0, lv = 0, rf = 0, dx = 0, dy = 0, face = 0, part = 0, wc = 0, rc = 0] = q, shed = kind === 'shed' || kind === 'factory', odd = ['tank', 'silo', 'glass', 'ruin'].includes(kind) ? kind : null, church = kind === 'church' && !part;
    const O = { x: (x0 + dx) * S, y: (y0 + dy) * S, w: clamp(w0 * S, shed ? 22 : 28, 690), h: clamp(h0 * S, shed ? 20 : 26, 690), a }; if (!near(O)) { fit(O); if (dry(O)) fit(O, true); } const { x, y, w, h } = O, big = kind && !shed && !church, levels = church || shed || odd ? 1 : lv || (big ? 2 : hash(k, 11) < 0.35 ? 2 : 1), name = part ? null : label || (kind === 'garda' ? 'GARDA SÍOCHÁNA' : kind === 'police' ? 'POLICE' : kind === 'fire' ? 'FIRE STATION' : null);
    const wall = kind === 'po' ? '#1d7a4c' : kind === 'garda' ? '#23395d' : kind === 'police' ? '#33413a' : kind === 'fire' ? '#8a1f1f' : name && !church ? SHOPS[Math.floor(hash(k, 14) * SHOPS.length)] : WALLS[Math.floor(hash(k, 13) * WALLS.length)];
    const flat = rf === 2 || rf === 3 && Math.min(w, h) > 120 || Math.min(w, h) > 150;
    const b = { x, y, w, h, a, plain: ['public', 'school', 'garda', 'police', 'fire', 'hospital'].includes(kind) || undefined, roof: rc ? C[rc - 1] : RF[Math.floor(hash(k, 12) * RF.length)], wall, paint: wc ? soften(C[wc - 1]) : undefined, slate: rc ? soften(C[rc - 1], 0.45) : undefined, label: name, special: !!name, church, shed, levels, roofShape: shed || church ? 0 : flat ? 2 : rf === 1 ? 1 : 0, big: true, kind };
    if (part) b.wing = true; if (odd) { b.odd = odd; b.shed = odd !== 'ruin'; } if (kind === 'flats' || kind === 'hospital') b.tall = true;
    const ca = Math.cos(a), sa = Math.sin(a), hx = w / 2, hz = h / 2, [lx, lz, tx, tz, nx, nz, L, D] = [[hx, hz, 0, -1, 1, 0, h, w], [-hx, hz, 1, 0, 0, 1, w, h], [-hx, -hz, 0, 1, -1, 0, h, w], [hx, -hz, -1, 0, 0, -1, w, h]][face];
    const rot = (u, v) => [u * ca - v * sa, u * sa + v * ca], [ox, oz] = rot(lx, lz), [Tx, Tz] = rot(tx, tz), [Nx, Nz] = rot(nx, nz), X = x + ox, Y = y + oz; let hi = -1e9, lo = 1e9; for (const [u, v] of [[0, 0], [L, 0], [L, -D], [0, -D], [L / 2, -D / 2]]) { const g = groundH(X + Tx * u + Nx * v, Y + Tz * u + Nz * v); hi = Math.max(hi, g); lo = Math.min(lo, g); }
    b.base = hi; let yard = 0; const mx = X + Tx * L / 2, my = Y + Tz * L / 2, e = roadEdge(mx, my) - 38; if (e < 110) yard = Math.max(0, e); else if (sideClear(mx + Nx * 60, my + Nz * 60) < 80) for (let g = 0; g < 112; g += 7) if (onSide(mx + Nx * g, my + Nz * g, 27)) { yard = onSide(mx + Nx * g, my + Nz * g, 27) ? Math.max(g, 0.01) : 0; break; }
    const street = yard > 0 && !odd; b.front = { x: X, y: Y, ty: Tz, ny: Nz, b, ox: X, oz: Y, tx: Tx, tz: Tz, nx: Nx, nz: Nz, L, D, base: hi, lo: lo - 3 - hi, street: street && (e < 110 || !!name || yard < 26), yard: street && !shed && (yard < 60 || !!name) ? yard : 0 };
    b.face = face; buildings.push(b);
  });
}
// a colour out of the map is only ever 'red': take the edge off it
function soften(c, k = 0.55) { const h = c.length === 4 ? [...c.slice(1)].map(v => parseInt(v + v, 16)) : [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), g = [214, 208, 194]; return '#' + h.map((v, i) => Math.round(v * (1 - k) + g[i] * k).toString(16).padStart(2, '0')).join(''); }

// ---------------------------------------------------------------- the rest of it. c: what index.html draws with
export function makeStream(c) {
  const { THREE, F, scene, TH, TNX, TNY, TG, TX0, TY0, SIDE, LANDUSE, buildings, groundH, meshH, normAt, clipPoly, drape, groundMat, realGround, once, gOrd, Mesher, col, vcMat, stdM, photo, grassTex, asphaltTex, wallBuilder, housesInTurn, roadEdge, sideClear, onSide, inRiver, inBuilding, landAt, inPoly, PLX, WX, water, bridges, STATIC, fieldCol, furrow, tmats, depthM, HS, VILLAGES, demH, signs } = c;
  const NX = Math.ceil((TNX - 1) / 32), NY = Math.ceil((TNY - 1) / 32), key = (x, y) => clamp(Math.floor((x - TX0) / CHUNK), 0, NX - 1) * 256 + clamp(Math.floor((y - TY0) / CHUNK), 0, NY - 1), FL = F.FLAG;
  // ---- what's in each chunk
  const BY = new Map(), bin = k => { let b = BY.get(k); if (!b) BY.set(k, b = { road: [], ends: [], land: [], bld: [], line: [], lamp: [], pole: [], pylon: [], wire: [], bit: [], bus: [], stop: [], mast: [], brook: [], cross: [], gate: [], name: [], foot: [], mark: [] }); return b; }, put = (kind, x, y, o) => bin(key(x, y))[kind].push(o);
  const NODE = new Map(); F.ROADS.forEach((r, i) => { for (const e of [5, 6]) { const l = NODE.get(r[e]) || []; l.push(SIDE[i]); NODE.set(r[e], l); } });
  SIDE.forEach((r, ri) => {
    const n = r.pts.length, nx = r.mx = new Float32Array(n), ny = r.my = new Float32Array(n), R = F.ROADS[ri]; let run = 0;
    for (let i = 0; i < n; i++) { const a = r.pts[Math.max(0, i - 1)], b = r.pts[Math.min(n - 1, i + 1)], l = Math.hypot(b.x - a.x, b.y - a.y) || 1; let ux = -(b.y - a.y) / l, uy = (b.x - a.x) / l; if (i && i < n - 1) { const p = r.pts[i - 1], q = r.pts[i], m = Math.hypot(q.x - p.x, q.y - p.y) || 1, k = 1 / Math.max(0.5, ux * -(q.y - p.y) / m + uy * (q.x - p.x) / m); ux *= k; uy *= k; } nx[i] = ux; ny[i] = uy; }
    for (let i = 0; i < n - 1; i++) { const a = r.pts[i], b = r.pts[i + 1], L = Math.hypot(b.x - a.x, b.y - a.y), m = Math.max(1, Math.ceil(L / 640)); for (let k = 0; k < m; k++) put('road', lerp(a.x, b.x, (k + 0.5) / m), lerp(a.y, b.y, (k + 0.5) / m), { r, i, t0: k / m, t1: (k + 1) / m, L, run }); run += L; }
    for (const e of [0, 1]) { const p = r.pts[e ? n - 1 : 0], l = R ? NODE.get(R[5 + e]) : NONE, wait = R && r.code <= 3 && !(r.fl & (e ? 2 : 1)) && !(r.fl & 16) && l.some(o => o !== r && o.code < r.code && !(o.fl & 16)); put('ends', p.x, p.y, { r, e, wait }); }
  });
  for (const l of LANDUSE) { if (l.kind === 1 || l.kind === 15 && false) l.soft = true; const [x0, y0, x1, y1] = l.box; for (let i = Math.max(0, Math.floor((x0 - TX0) / CHUNK)); i <= Math.min(NX - 1, Math.floor((x1 - TX0) / CHUNK)); i++) for (let j = Math.max(0, Math.floor((y0 - TY0) / CHUNK)); j <= Math.min(NY - 1, Math.floor((y1 - TY0) / CHUNK)); j++) bin(i * 256 + j).land.push(l); }
  for (const b of buildings) if (b.big) put('bld', b.x, b.y, b);
  const cut = (f, kind, t, extra) => { for (let i = 0; i + 3 < f.length; i += 2) { const ax = f[i] * S, ay = f[i + 1] * S, bx = f[i + 2] * S, by = f[i + 3] * S, L = Math.hypot(bx - ax, by - ay); if (L < 2) continue; const n = Math.max(1, Math.ceil(L / 400)); for (let k = 0; k < n; k++) put(kind, lerp(ax, bx, (k + 0.5) / n), lerp(ay, by, (k + 0.5) / n), { t, ax: lerp(ax, bx, k / n), ay: lerp(ay, by, k / n), bx: lerp(ax, bx, (k + 1) / n), by: lerp(ay, by, (k + 1) / n), ...extra }); } };
  for (const [t, f] of F.LINES) cut(f, 'line', t);
  for (const [, kind, f] of F.RIVERS.slice(1)) for (let i = 0; i + 7 < f.length; i += 4) { const ax = f[i] * S, ay = f[i + 1] * S, bx = f[i + 4] * S, by = f[i + 5] * S; if (f[i + 2] > 20 || water.dist((ax + bx) / 2, (ay + by) / 2) < -10) continue; put('brook', (ax + bx) / 2, (ay + by) / 2, { ax, ay, bx, by, w: inBuilding((ax + bx) / 2, (ay + by) / 2, 45) ? 6 : clamp(f[i + 2] * S * 1.3, 11, 60) }); }
  for (const [t, f] of F.WIRES) for (let i = 0; i + 3 < f.length; i += 2) { const ax = f[i] * S, ay = f[i + 1] * S, bx = f[i + 2] * S, by = f[i + 3] * S; put('wire', (ax + bx) / 2, (ay + by) / 2, { t, ax, ay, bx, by }); }
  for (const [n, kind, st] of [['POLES', 'pole', 2], ['PYLONS', 'pylon', 2], ['BUS', 'bus', 2], ['BITS', 'bit', 3], ['MASTS', 'mast', 3], ['CROSSINGS', 'cross', 4]]) { const f = F[n] || NONE; for (let i = 0; i + st <= f.length; i += st) put(kind, f[i] * S, f[i + 1] * S, [f[i] * S, f[i + 1] * S, f[i + 2], f[i + 3]]); }
  for (const [n, t] of [['STOPS', 0], ['YIELDS', 1], ['LIGHTS', 2]]) { const f = F[n] || NONE; for (let i = 0; i + 2 < f.length; i += 3) if (t) put('stop', f[i] * S, f[i + 1] * S, { x: f[i] * S, y: f[i + 1] * S, a: f[i + 2], t }); }
  for (const e of F.EDGES) put('gate', e[0] * S, e[1] * S, e);
  // the board with the name on it at each road into a place
  VILLAGES.forEach((v, vi) => { if (vi < 2) return; const had = [], R = v.r * 0.93; for (const r of SIDE) { if (r.code > 2 || r.fl & 16 || r.bridge) continue; for (let i = 1; i < r.pts.length; i++) { const a = r.pts[i - 1], b = r.pts[i], da = Math.hypot(a.x - v.x, a.y - v.y), db = Math.hypot(b.x - v.x, b.y - v.y); if ((da < R) === (db < R)) continue; const u = (R - da) / (db - da), x = lerp(a.x, b.x, u), y = lerp(a.y, b.y, u); if (had.some(q => Math.hypot(q[0] - x, q[1] - y) < 500)) continue; had.push([x, y]); const an = da < R ? Math.atan2(a.y - b.y, a.x - b.x) : Math.atan2(b.y - a.y, b.x - a.x); for (const o of [r.hw + 34, r.hw + 48, r.hw + 66, r.hw + 90]) { const X = x + Math.sin(an) * o, Y = y - Math.cos(an) * o; if (roadEdge(X, Y) < 14 || onSide(X, Y, 14) || inBuilding(X, Y, 16) || inRiver(X, Y, 20)) continue; put('name', X, Y, { x: X, y: Y, a: an, v, north: !!(r.fl & FL.NORTH) }); break; } } } });
  for (const [t, f] of F.PATHS) cut(f, 'foot', t);
  // what people come to see. The dogs get the nearest clear field to where they were
  const KEPT = [], zone = (x, y, r) => PLX.zone(x, y, r) || KEPT.some(q => Math.hypot(q.x - x, q.y - y) < q.r + r);
  for (const [id, , xm, ym] of F.LANDMARKS) { let x = xm * S, y = ym * S; if (id === 'dogs') { let b = null; for (let r = 0; r < 2600 && !b; r += 60) for (let k = 0; k < 24 && !b; k++) { const X = x + Math.cos(k / 24 * 6.283) * r, Y = y + Math.sin(k / 24 * 6.283) * r; let ok = true; for (let u = -300; ok && u <= 300; u += 50) for (let w = -170; ok && w <= 190; w += 45) if (roadEdge(X + u, Y + w) < 50 || onSide(X + u, Y + w, 30) || inBuilding(X + u, Y + w, 14) || inRiver(X + u, Y + w, 60)) ok = false; if (ok) b = [X, Y]; } if (!b) continue; [x, y] = b; for (const u of [-150, 0, 150]) KEPT.push({ x: x + u, y, r: 175 }); } else if (id === 'tinnies') KEPT.push({ x, y, r: 100 }); else if (id !== 'court') continue; const o = { id, x, y }; put('mark', x, y, o); }
  // street lamps, one set of them. The ones already up along the loop (c.lamps) stand; then the map's own, off the road if they're drawn on it; then,
  // where there are none, along the footpaths of the towns and any road it says is lit. None in a house, in the water or in front of somebody's door
  { const LG = new Grid(300), have = (x, y) => LG.put([x, y], x - 250, y - 250, x + 250, y + 250), dark = (x, y, r) => !LG.at(x, y).some(q => Math.hypot(q[0] - x, q[1] - y) < r); for (const [x, y] of c.lamps || []) have(x, y);
    const door = (x, y) => PLX.nearBlds(buildings, x, y).some(b => { const f = b.front; if (!f || b.shed) return false; const dx = x - f.x, dy = y - f.y, out = dx * f.nx + dy * f.nz; return out > -4 && out < 26 && Math.abs(dx * f.tx + dy * f.tz - (b.label || f.L > 74 ? 0 : -0.23 * f.L)) < 17; }), ok = (x, y, gap) => roadEdge(x, y) > 12 && !onSide(x, y, 5) && !inBuilding(x, y, 8) && !inRiver(x, y, 10) && !door(x, y) && dark(x, y, gap);
    for (let i = 0; i < F.LAMPS.length; i += 3) { const x = F.LAMPS[i] * S, y = F.LAMPS[i + 1] * S, a = F.LAMPS[i + 2]; for (const [o, s] of [[0, 0], [13, 0], [26, 0], [40, 0], [6, 30], [6, -30], [20, 52], [20, -52]]) { const X = x - Math.cos(a) * o - Math.sin(a) * s, Y = y - Math.sin(a) * o + Math.cos(a) * s; if (!ok(X, Y, 120)) continue; have(X, Y); put('lamp', X, Y, [X, Y, a]); break; } }
    SIDE.forEach(r => { if (!r.foot && !(r.fl & (FL.TOWN | FL.LIT)) || r.code > 3 || r.bridge) return; let all = 0; for (let i = 1; i < r.pts.length; i++) all += Math.hypot(r.pts[i].x - r.pts[i - 1].x, r.pts[i].y - r.pts[i - 1].y); let run = Math.min(130, all * 0.4), sd = 1; for (let i = 0; i < r.pts.length - 1; i++) { const a = r.pts[i], b = r.pts[i + 1], L = Math.hypot(b.x - a.x, b.y - a.y), ux = (b.x - a.x) / (L || 1), uy = (b.y - a.y) / (L || 1);
      for (; run < L; run += 45) for (const sg of [sd, -sd]) { const o = (r.hw + (r.foot ? 20 : 24)) * sg, x = a.x + ux * run - uy * o, y = a.y + uy * run + ux * o; if (!ok(x, y, 240) || onSide(x, y, 9)) continue; have(x, y); put('lamp', x, y, [x, y, Math.atan2(-ux * sg, uy * sg)]); run += 225; if (r.code < 2) sd = -sg; break; } run -= L; } }); }

  // ================================================================ trees: worked out for a chunk the first time anybody asks what's there, always the same ones
  const CELLS = new Map(), TG2 = 320, TB = new Map(), wood = [...LANDUSE].filter(l => l.kind === 3 || l.kind === 11 || l.kind === 16);
  const SOLO = new Map(); for (let i = 0; i < F.TREES.length; i += 2) { const x = F.TREES[i] * S, y = F.TREES[i + 1] * S, k = key(x, y); if (!SOLO.has(k)) SOLO.set(k, []); SOLO.get(k).push(x, y); }
  const TC = ['#2f6b2a', '#3a7a30', '#2a5d27', '#46853a', '#336f2c'];
  function cell(k) {
    let l = CELLS.get(k); if (l) return l; CELLS.set(k, l = []); const cx = k >> 8, cy = k & 255, x0 = TX0 + cx * CHUNK, y0 = TY0 + cy * CHUNK, b = bin(k), H = (n, s) => hash(k * 7.13 + n, s);
    const own = new Grid(160), add = (x, y, r, pack, road = 40) => { if (x < x0 || y < y0 || x >= x0 + CHUNK || y >= y0 + CHUNK) return; if (roadEdge(x, y) < road + r || sideClear(x, y) < 13 + r * 0.45 || inRiver(x, y, 26) || inBuilding(x, y, r * 0.55 + 6) || zone(x, y, 20)) return; for (const o of own.at(x, y)) if (Math.hypot(o.x - x, o.y - y) < (o.r + r) * pack) return; const t = { x, y, r, c: TC[l.length % 5] }; l.push(t); own.put(t, x - 90, y - 90, x + 90, y + 90); };
    const solo = SOLO.get(k); if (solo) for (let i = 0; i < solo.length; i += 2) add(solo[i], solo[i + 1], 20 + H(i, 1) * 18, 0.4, 14);
    for (const s of b.line) if (s.t === 3) { const L = Math.hypot(s.bx - s.ax, s.by - s.ay), n = Math.max(1, Math.round(L / 80)); for (let i = 0; i < n; i++) { const u = (i + H(i, s.ax | 0) * 0.5) / n; add(lerp(s.ax, s.bx, u), lerp(s.ay, s.by, u), 22 + H(i, s.ay | 0) * 16, 0.5, 20); } }
    for (const a of b.land) if (a.kind === 3 || a.kind === 11 || a.kind === 16) { const st = a.kind === 3 ? 118 : a.kind === 11 ? 230 : 380, bx = a.box; for (let i = Math.floor(Math.max(bx[0], x0) / st); i <= Math.min(bx[2], x0 + CHUNK) / st; i++) for (let j = Math.floor(Math.max(bx[1], y0) / st); j <= Math.min(bx[3], y0 + CHUNK) / st; j++) { const x = (i + hash(i, j) * 0.9) * st, y = (j + hash(j, i + 9) * 0.9) * st; if (inPoly(x, y, a.pts)) add(x, y, a.kind === 11 ? 12 + hash(i, j + 3) * 12 : 24 + hash(i, j + 3) * 20, 0.5); } }
    for (let i = 0; i < 15; i++) {   // hedgerow trees, on the field lines
      const across = H(i, 11) < 0.5, u = H(i, 12) * CHUNK, v = Math.floor(H(i, 13) * 4) * 640 + (H(i, 14) - 0.5) * 16, x = x0 + (across ? u : v), y = y0 + (across ? v : u), g = landAt(x, y); if (g && g !== 2 && g !== 10) continue; add(x, y, 22 + H(i, 15) * 20, 0.8, 80);
    }
    for (const e of b.road) if (e.r.code <= 3 && !e.r.foot && !(e.r.fl & 16) && H(e.i + e.t0, e.r.pts.length) < 0.5) { const a = e.r.pts[e.i], q = e.r.pts[e.i + 1], u = lerp(e.t0, e.t1, H(e.i, 21)), sd = H(e.i, 22) < 0.5 ? -1 : 1, r = 22 + H(e.i, 23) * 18, o = (e.r.hw + 40 + r * 0.6) * sd; add(lerp(a.x, q.x, u) + e.r.mx[e.i] * o, lerp(a.y, q.y, u) + e.r.my[e.i] * o, r, 0.8, 70); }
    return l;
  }
  // the trees that could be touching anything round about x, y
  function treesBy(x, y) {
    const i = Math.floor(x / TG2), j = Math.floor(y / TG2), k = i * 8192 + j; let l = TB.get(k); if (l) return l; if (x > INSIDE) return NONE; l = []; const x0 = i * TG2 - 95, y0 = j * TG2 - 95, x1 = x0 + TG2 + 190, y1 = y0 + TG2 + 190, ks = new Set([key(x0, y0), key(x1, y0), key(x0, y1), key(x1, y1)]);
    for (const q of ks) for (const t of cell(q)) if (t.x > x0 && t.x < x1 && t.y > y0 && t.y < y1) l.push(t); for (const t of STATIC.trees) if (t.x > x0 && t.x < x1 && t.y > y0 && t.y < y1) l.push(t);
    if (TB.size > 1500) TB.clear(); TB.set(k, l); return l;
  }

  // ================================================================ a chunk, drawn in full
  const mats = {}, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), Eu = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1);
  // (the ground's layers, top down, as index.html's own. Within the land the small things lie on the big ones)
  const layer = (n, order, color, map, ph, tile, tint, vary) => { const m = groundMat(color, order, { map }); if (ph) realGround(m, ph, tile, tint, vary); once(m); mats[n] = { m, o: gOrd(order) }; };
  const LAND = { 6: ['#5daf45', -18.1, 'grass', '#7a966c'], 7: ['#6f6f72', -18.2, 'tarmac', '#8f8f8d'], 5: ['#6f9757', -18.3, 'grass', '#7a966c'], 4: ['#8f8b74', -18.4, 'tarmac', '#b9b6ae'], 16: ['#7fbc58', -18.5, 'grass', '#82a070'], 13: ['#8d897e', -18.6, 'tarmac', '#c6c0b0'], 15: ['#7a7a7a', -18.7, 'tarmac', '#a3a09a'], 12: ['#7c7a72', -18.8, 'tarmac', '#aaa69c'], 11: ['#6a7d42', -18.9, 'grass', '#74804e'], 14: ['#7a6a48', -19, 'grass', '#8a7850'], 3: ['#41702f', -19.1, 'grass', '#586a50'], 2: ['#80b85a', -19.2, 'grass', '#7a966c'], 1: ['#7aa857', -19.3, 'grass', '#7a966c'], 10: ['#8a7048', -19.4, 'grass', '#a08a58'] };
  for (const k in LAND) { const [co, o, ph, tint] = LAND[k]; layer('l' + k, o, co, ph === 'grass' ? grassTex : asphaltTex, ph, ph === 'grass' ? 58 : 120, tint); }
  layer('kerb', -9.78, '#cfcabd', asphaltTex, 'tarmac', 60, '#e0dbcf', 0.3); layer('path', -9.8, '#a5a198', asphaltTex, 'paving', 34, '#a0a09d', 0.4); layer('asph', -9.5, '#7a7b7f', asphaltTex, 'tarmac', 120, '#767b83'); layer('lane', -9.7, '#8a8478', asphaltTex, 'tarmac', 90, '#9c9486', 0.6); layer('dirt', -9.75, '#8b7a5a', asphaltTex, 'tarmac', 90, '#a08c68', 0.7);
  layer('white', -9.3, '#dddbd1'); layer('yellow', -9.2, '#d9b64a'); layer('stopL', -7.9, '#ecebe4'); layer('yard', -11.5, '#b5b2a8', asphaltTex, 'tarmac', 90, '#9a9a96', 0.35); layer('track', -11, '#8f8a7c', asphaltTex, 'tarmac', 90, '#a59f90', 0.6);
  layer('brook', -12.6, '#3f6a7c');
  const solid = vcMat({ flatShading: true, roughness: 0.9 }), glassM = stdM({ color: '#cfe3df', roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.45, side: THREE.DoubleSide }), wireM = c.STREET?.wireM || wireMat(THREE);
  const { lampG, lampM, poleG, poleM } = c.street, kit = makeKit(THREE, Mesher, col, vcMat, stdM);
  const blocked = [1, 4, 5, 6, 7, 12, 13, 15, 16], fence = (x, y) => roadEdge(x, y) > 70 && !zone(x, y, 20) && !inRiver(x, y, 45) && !inBuilding(x, y, 20) && sideClear(x, y) > 25 && !blocked.includes(landAt(x, y));
  const chunks = new Map(), LOW = new Map(), LC = 160;
  function lowPut(q, own) { const n = Math.max(1, Math.ceil(Math.hypot(q.bx - q.ax, q.by - q.ay) / 80)); let last = null; for (let k = 0; k <= n; k++) { const i = Math.floor(lerp(q.ax, q.bx, k / n) / LC) * 8192 + Math.floor(lerp(q.ay, q.by, k / n) / LC); if (i === last) continue; last = i; let l = LOW.get(i); if (!l) LOW.set(i, l = []); if (!l.includes(q)) { l.push(q); if (own) own.push(i); } } }

  function* build(k, C) {
    const cx = k >> 8, cy = k & 255, x0 = TX0 + cx * CHUNK, y0 = TY0 + cy * CHUNK, x1 = x0 + CHUNK, y1 = y0 + CHUNK, b = bin(k), G = C.g;
    const mesh = (g, m, o, cast) => { if (!g.boundingSphere) g.computeBoundingSphere(); const q = new THREE.Mesh(g, m); q.renderOrder = o || 0; q.receiveShadow = true; q.castShadow = !!cast; q.matrixAutoUpdate = false; G.add(q); return q; };
    function* lay(n, tris) { if (tris.length) mesh(yield* drape(tris, 0.5), mats[n].m, mats[n].o); }
    // the fields
    { const pos = [], nrm = [], cl = [], uv = [], idx = [[], []], nn = [0, 1, 0], fx0 = cx * 4, fy0 = cy * 4, FX = (TNX - 1) / 8, FY = (TNY - 1) / 8;
      for (let fy = fy0; fy < Math.min(FY, fy0 + 4); fy++) for (let fx = fx0; fx < Math.min(FX, fx0 + 4); fx++) {
        const gx = Math.round(TX0 / 640) + fx, gy = Math.round(TY0 / 640) + fy, f = fieldCol(gx, gy), base = pos.length / 3;
        for (let j = 0; j <= 8; j++) for (let i = 0; i <= 8; i++) { const ni = fx * 8 + i, nj = fy * 8 + j, x = TX0 + ni * TG, z = TY0 + nj * TG; normAt(ni, nj, nn); pos.push(x, TH[nj * TNX + ni], z); nrm.push(nn[0], nn[1], nn[2]); cl.push(f.r, f.g, f.b); uv.push(x / 320, z / 320); }
        const L = idx[furrow(gx, gy) ? 1 : 0]; for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const a = base + j * 9 + i; L.push(a, a + 10, a + 1, a, a + 9, a + 10); }
        // (a skirt round the edge of the chunk, so ye never see daylight between it and the coarse land beyond)
        const skirt = (a, q, flip) => { const n = pos.length / 3; for (const v of [a, q]) { pos.push(pos[v * 3], pos[v * 3 + 1] - 70, pos[v * 3 + 2]); nrm.push(nrm[v * 3], nrm[v * 3 + 1], nrm[v * 3 + 2]); cl.push(f.r, f.g, f.b); uv.push(uv[v * 2], uv[v * 2 + 1]); } if (flip) idx[0].push(a, n, q, q, n, n + 1); else idx[0].push(a, q, n, q, n + 1, n); };
        for (let i = 0; i < 8; i++) { if (fy === fy0) skirt(base + i, base + i + 1, false); if (fy === fy0 + 3) skirt(base + 72 + i, base + 73 + i, true); if (fx === fx0) skirt(base + i * 9, base + i * 9 + 9, true); if (fx === fx0 + 3) skirt(base + i * 9 + 8, base + i * 9 + 17, false); }
      }
      const g = new THREE.BufferGeometry(); for (const [n, a, s] of [['position', pos, 3], ['normal', nrm, 3], ['color', cl, 3], ['uv', uv, 2]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); g.setIndex(idx.flat()); g.addGroup(0, idx[0].length, 0); if (idx[1].length) g.addGroup(idx[0].length, idx[1].length, 1);
      mesh(g, tmats, gOrd(-25)); mesh(g, depthM, -50).receiveShadow = false; }
    yield;
    // woods, yards, pitches: cut to the chunk, then laid on the ground
    { const kinds = {}; for (const l of b.land) {
        if (!l.tri) { const v = l.pts.map(p => new THREE.Vector2(p[0], p[1])); l.tri = []; for (const t of THREE.ShapeUtils.triangulateShape(v, [])) for (const i of t) l.tri.push(v[i].x, v[i].y); yield; }
        const t = l.tri, out = kinds[l.kind] ||= []; for (let i = 0; i < t.length; i += 6) { if (Math.max(t[i], t[i + 2], t[i + 4]) < x0 || Math.min(t[i], t[i + 2], t[i + 4]) > x1 || Math.max(t[i + 1], t[i + 3], t[i + 5]) < y0 || Math.min(t[i + 1], t[i + 3], t[i + 5]) > y1) continue;
          let p = [t[i], t[i + 1], t[i + 2], t[i + 3], t[i + 4], t[i + 5]]; for (const f of [x => x - x0, x => x1 - x, (x, y) => y - y0, (x, y) => y1 - y]) { p = clipPoly(p, f); if (p.length < 6) break; } for (let q = 2; q + 3 < p.length; q += 2) out.push(p[0], 0, p[1], p[q], 0, p[q + 1], p[q + 2], 0, p[q + 3]); }
      }
      for (const n in kinds) if (mats['l' + n]) yield* lay('l' + n, kinds[n]); }
    // headstones
    if (b.land.some(l => l.kind === 5)) { const hs = new Mesher(), st = [col('#9a9a96'), col('#b4b2aa'), col('#7f8080')]; for (const l of b.land) if (l.kind === 5) for (let x = Math.max(l.box[0], x0); x < Math.min(l.box[2], x1); x += 28) for (let y = Math.max(l.box[1], y0); y < Math.min(l.box[3], y1); y += 36) { const jx = x + (hash(x | 0, y | 0) - 0.5) * 8, jy = y + (hash(y | 0, x | 0) - 0.5) * 8; if (!inPoly(jx, jy, l.pts) || hash(jx | 0, 7) < 0.3 || roadEdge(jx, jy) < 40 || sideClear(jx, jy) < 10 || inBuilding(jx, jy, 8)) continue; const h = 8 + hash(jx | 0, 9) * 8; hs.box(jx, h / 2 + groundH(jx, jy) - 1.5, jy, 7, h + 3, 2.5, st[Math.floor(hash(jy | 0, 3) * 3)]); } if (hs.p.length) mesh(hs.geo(), solid, 0, true); yield; }
    // burns and sheughs
    if (b.brook.length) { const t = []; for (const s of b.brook) { const l = Math.hypot(s.bx - s.ax, s.by - s.ay) || 1, nx = -(s.by - s.ay) / l * s.w, ny = (s.bx - s.ax) / l * s.w, ex = (s.bx - s.ax) / l * s.w * 0.4, ey = (s.by - s.ay) / l * s.w * 0.4, ax = s.ax - ex, ay = s.ay - ey, qx = s.bx + ex, qy = s.by + ey; t.push(ax - nx, 0, ay - ny, qx - nx, 0, qy - ny, qx + nx, 0, qy + ny, ax - nx, 0, ay - ny, qx + nx, 0, qy + ny, ax + nx, 0, ay + ny); } yield* lay('brook', t); }
    // the roads
    yield* roads(b, lay);
    // houses
    yield* houses(b, G, mesh, lay, k);
    // hedges: the ones on the map, round the fields, and along the roads
    const hedge = [], verge = [], walls = wallBuilder({ THREE, hash, tex: photo.stone }), fm = new Mesher(), low = q => { q.own = k; lowPut(q, C.low); }; let wn = 0, rn = 0;
    const wall = (ax, ay, bx, by, run) => { const L = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / L, uy = (by - ay) / L; walls.add((s, h, o) => { const x = ax + ux * s - uy * o, z = ay + uy * s + ux * o; return [x, h + groundH(x, z) - 1.5, z]; }, L, run, 7000 + Math.round(run), true); wn++; low({ ax, ay, bx, by, h: 16, w: 9 }); };
    const rails = (ax, ay, bx, by, wire) => { const L = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.round(L / 40)), pc = col('#7b6a54'), y = u => groundH(lerp(ax, bx, u), lerp(ay, by, u)); for (let i = 0; i < n; i++) { const u = i / n, v = (i + 1) / n, X = lerp(ax, bx, u), Y = lerp(ay, by, u), Z = lerp(ax, bx, v), W = lerp(ay, by, v), h = y(u), g = y(v); fm.box(X, h + 6, Y, 2.4, 15, 2.4, pc); for (const r of wire ? [6, 11] : [4, 8, 12]) { const t = wire ? 0.3 : 1; fm.quad([X, h + r, Y], [Z, g + r, W], [Z, g + r + t, W], [X, h + r + t, Y], wire ? col('#8c9094') : pc); } } low({ ax, ay, bx, by, h: 13, w: 3 }); };
    const sprout = (ax, ay, bx, by, kind, u, det) => hedge.push({ ax, ay, bx, by, kind, u, det });
    for (const s of b.line) { if (++rn % 16 === 0) yield; if (s.t > 2) continue; const L = Math.hypot(s.bx - s.ax, s.by - s.ay), n = Math.max(1, Math.round(L / 80)); for (let i = 0; i < n; i++) { const ax = lerp(s.ax, s.bx, i / n), ay = lerp(s.ay, s.by, i / n), bx = lerp(s.ax, s.bx, (i + 1) / n), by = lerp(s.ay, s.by, (i + 1) / n), mx = (ax + bx) / 2, my = (ay + by) / 2; if (roadEdge(mx, my) < 45 || sideClear(mx, my) < 9 || inBuilding(mx, my, 6) || inRiver(mx, my, 8)) continue; if (s.t === 1) sprout(ax, ay, bx, by, 'field', i * 80, sideClear(mx, my) < 500); else if (s.t === 0) wall(ax, ay, bx, by, i * 80); else rails(ax, ay, bx, by, true); } }
    for (let fx = 0; fx < 4; fx++) for (let fy = 0; fy < 4; fy++) { const gx = x0 + fx * 640, gy = y0 + fy * 640; for (const [bx, by] of [[gx + 640, gy], [gx, gy + 640]]) { let was = fence(gx, gy); for (let s = 0; s < 8; s++) { const ax = lerp(gx, bx, s / 8), ay = lerp(gy, by, s / 8), qx = lerp(gx, bx, (s + 1) / 8), qy = lerp(gy, by, (s + 1) / 8), ok = fence(qx, qy); if (was && ok && fence((ax + qx) / 2, (ay + qy) / 2)) sprout(ax, ay, qx, qy, 'field', s * 80, sideClear(ax, ay) < 400); was = ok; } } yield; }
    for (const e of b.road) { const r = e.r; if (r.foot || r.bridge || r.code > 3 || r.fl & (16 | FL.ROUND)) continue; const a = r.pts[e.i], q = r.pts[e.i + 1], len = e.L * (e.t1 - e.t0), n = Math.max(1, Math.round(len / 64)); if (++rn % 6 === 0) yield;
      for (const sd of [-1, 1]) { const o = (r.hw + 36) * sd, P = u => { const f = u; return [lerp(a.x + r.mx[e.i] * o, q.x + r.mx[e.i + 1] * o, f), lerp(a.y + r.my[e.i] * o, q.y + r.my[e.i + 1] * o, f)]; };
        for (let i = 0; i < n; i++) { const [ax, ay] = P(lerp(e.t0, e.t1, i / n)), [bx, by] = P(lerp(e.t0, e.t1, (i + 1) / n)), mx = (ax + bx) / 2, my = (ay + by) / 2, run = e.run + e.L * lerp(e.t0, e.t1, i / n), z = hash(Math.floor(run / 420) + r.pts.length * 3, sd + 5);
          if (z > 0.86 || roadEdge(mx, my) < 60 || sideClear(ax, ay) < 24 || sideClear(bx, by) < 24 || inBuilding(mx, my, 24) || inRiver(mx, my, 60) || zone(mx, my, 10)) continue; const g = landAt(mx, my); if (g > 3 && g !== 10 && g !== 11 && g !== 14) continue;
          if (z < 0.14) wall(ax, ay, bx, by, run); else if (z < 0.2) rails(ax, ay, bx, by, false); else sprout(ax, ay, bx, by, 'road', run);
          if (hash(run | 0, sd + 31) < 0.4) verge.push({ x: mx - r.mx[e.i] * sd * (10 + hash(run | 0, 3) * 16), y: my - r.my[e.i] * sd * (10 + hash(run | 0, 3) * 16) }); } } }
    if (wn) for (const w of walls.meshes()) { w.matrixAutoUpdate = false; w.receiveShadow = true; G.add(w); } if (fm.p.length) mesh(fm.geo(), solid, 0, false); yield;
    for (const h of hedge) low({ ax: h.ax, ay: h.ay, bx: h.bx, by: h.by, h: h.kind === 'field' ? 17 : 22, w: h.kind === 'field' ? 11 : 14, leafy: true });
    WX.lay(k, { hedges: hedge }); if (c.foliage()) yield* c.foliage().addHedges(hedge, verge, k); yield;
    // lamps, poles, wires and the bits and pieces
    const inst = (g, m, list, at) => { if (!list.length) return; const im = new THREE.InstancedMesh(g, m, list.length); list.forEach((q, i) => { const [x, y, a, h = 0, s = 1] = at(q); M.compose(V.set(x, groundH(x, y) + h, y), Q.setFromEuler(Eu.set(0, -a, 0)), one).scale(V.set(s, s, s)); im.setMatrixAt(i, M); }); im.castShadow = true; im.matrixAutoUpdate = false; im.computeBoundingSphere(); G.add(im); };
    const aside = (x, y) => { for (let r = 0; r < 130; r += 9) for (let a = 0; a < 6.28; a += r ? 0.52 : 7) { const X = x + Math.cos(a) * r, Y = y + Math.sin(a) * r; if (!onSide(X, Y, 8) && roadEdge(X, Y) > 8 && !inBuilding(X, Y, 6)) return [X, Y]; } return null; }, beside = l => l.map(q => aside(q[0], q[1])).filter(q => q);   // (stood at the side of the road, not out on it)
    inst(lampG, lampM, b.lamp, q => q); if (b.lamp.length) WX.addLamps(k, b.lamp);
    inst(poleG, poleM, b.pole, q => [q[0], q[1], hash(q[0] | 0, 3) * 6]); inst(kit.pylon, kit.vc, b.pylon, q => [q[0], q[1], 0]); inst(kit.bus, kit.vc, beside(b.bus), q => [q[0], q[1], 0]); for (let t = 0; t < 4; t++) inst(kit.bits[t], kit.vc, b.bit.filter(q => q[2] === t && !onSide(q[0], q[1], 2) && roadEdge(q[0], q[1]) > 2), q => [q[0], q[1], facing(q[0], q[1])]); for (let t = 0; t < 3; t++) inst(kit.masts[t], kit.vc, beside(b.mast.filter(q => q[2] === t)), q => [q[0], q[1], 0]);
    for (const t of [1, 2]) inst(kit.signs[t], kit.vc, b.stop.filter(s => s.t === t).map(s => { let o = 60; while (o < 140 && (onSide(s.x + Math.sin(s.a) * o, s.y - Math.cos(s.a) * o, 14) || roadEdge(s.x + Math.sin(s.a) * o, s.y - Math.cos(s.a) * o) < 14)) o += 8; const p = aside(s.x + Math.sin(s.a) * o - Math.cos(s.a) * 20, s.y - Math.cos(s.a) * o - Math.sin(s.a) * 20); return p && [p[0], p[1], s.a]; }).filter(q => q), q => q);
    if (b.wire.length) { const p = [], line = (ax, ay, ha, bx, by, hb, sg) => { for (let i = 0; i < 6; i++) { const u = i / 6, v = (i + 1) / 6; p.push(lerp(ax, bx, u), lerp(ha, hb, u) - sg * 4 * u * (1 - u), lerp(ay, by, u), lerp(ax, bx, v), lerp(ha, hb, v) - sg * 4 * v * (1 - v), lerp(ay, by, v)); } };
      for (const w of b.wire) { const L = Math.hypot(w.bx - w.ax, w.by - w.ay) || 1, nx = -(w.by - w.ay) / L, ny = (w.bx - w.ax) / L, ga = groundH(w.ax, w.ay), gb = groundH(w.bx, w.by); for (const [o, h] of w.t ? [[-52, 176], [52, 176], [-40, 214], [40, 214]] : [[-14, 74], [0, 70], [14, 74]]) line(w.ax + nx * o, w.ay + ny * o, ga + h, w.bx + nx * o, w.by + ny * o, gb + h, w.t ? L * 0.035 : Math.min(14, L * 0.02)); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeBoundingSphere(); const l = new THREE.LineSegments(g, wireM); l.matrixAutoUpdate = false; G.add(l); }
    if (b.gate.length) edges(b.gate, G); for (const q of b.name) board(q, G); for (const q of b.mark) mark(q, G, lay);
    yield; }
  const facing = (x, y) => { for (let r = 30; r < 170; r += 14) for (let a = 0; a < 6.28; a += 0.52) if (onSide(x + Math.cos(a) * r, y + Math.sin(a) * r, 0)) return a; return 0; };

  // the tarmac, the footpaths and the paint, for the bits of road in a chunk
  function* roads(b, lay) {
    const T = { path: [], kerb: [], asph: [], lane: [], dirt: [], white: [], yellow: [], stopL: [], track: [] };
    const strip = (t, e, o0, o1, u0 = e.t0, u1 = e.t1) => { const r = e.r, a = r.pts[e.i], q = r.pts[e.i + 1], mx = lerp(r.mx[e.i], r.mx[e.i + 1], u0), my = lerp(r.my[e.i], r.my[e.i + 1], u0), nx = lerp(r.mx[e.i], r.mx[e.i + 1], u1), ny = lerp(r.my[e.i], r.my[e.i + 1], u1), ax = lerp(a.x, q.x, u0), ay = lerp(a.y, q.y, u0), bx = lerp(a.x, q.x, u1), by = lerp(a.y, q.y, u1); t.push(ax + mx * o0, 0, ay + my * o0, bx + nx * o0, 0, by + ny * o0, bx + nx * o1, 0, by + ny * o1, ax + mx * o0, 0, ay + my * o0, bx + nx * o1, 0, by + ny * o1, ax + mx * o1, 0, ay + my * o1); };
    const disc = (t, p, r) => { for (let k = 0; k < 14; k++) { const a = k / 14 * 6.2832, q = (k + 1) / 14 * 6.2832; t.push(p.x, 0, p.y, p.x + Math.cos(a) * r, 0, p.y + Math.sin(a) * r, p.x + Math.cos(q) * r, 0, p.y + Math.sin(q) * r); } };
    const surface = r => r.code === 5 || r.fl & FL.ROUGH ? T.dirt : r.code === 4 || r.fl & 16 ? T.lane : T.asph; let n = 0;
    for (const e of b.road) { const r = e.r; if (++n % 12 === 0) yield; if (r.foot) { strip(T.path, e, -r.hw - 28, r.hw + 28); strip(T.kerb, e, -r.hw - 3.6, r.hw + 3.6); } strip(surface(r), e, -r.hw, r.hw); if (r.code > 1 || r.fl & (16 | FL.ROUND)) continue;
      // the lines: down the middle, and a broken yellow one at each side of a main road out the country (solid white across the border)
      const run = e.run + e.L * e.t0, len = e.L * (e.t1 - e.t0), step = r.code ? 72 : 96, on = r.code ? 26 : 46, a = r.pts[e.i], q = r.pts[e.i + 1], at = (u, o) => [lerp(a.x, q.x, u) + lerp(r.mx[e.i], r.mx[e.i + 1], u) * o, lerp(a.y, q.y, u) + lerp(r.my[e.i], r.my[e.i + 1], u) * o], north = r.fl & FL.NORTH, clear = (u, v, o) => { for (const w of [u, v]) { const [x, y] = at(w, o); if (onSide(x, y, -1, r) || roadEdge(x, y) < 1) return false; } return true; };
      for (let s = Math.floor(run / step) * step; s < run + len; s += step) { const u = clamp((s - e.run) / e.L, e.t0, e.t1), v = clamp((s + on - e.run) / e.L, e.t0, e.t1); if (v - u < 1e-5) continue; if (!(r.fl & FL.ONEWAY) && clear(u, v, 0)) strip(T.white, e, -1.5, 1.5, u, v);
        if (r.code === 0 && !r.foot) for (const o of [-r.hw + 6, r.hw - 6]) { const w = north ? clamp((s + step - e.run) / e.L, e.t0, e.t1) : v; if (clear(u, w, o)) strip(north ? T.white : T.yellow, e, o - 1.5, o + 1.5, u, w); } } }
    for (const q of b.ends) { const r = q.r, p = r.pts[q.e ? r.pts.length - 1 : 0]; if (r.bridge) continue; const on = r.fl & (q.e ? 2 : 1); if (r.foot && !on) { disc(T.path, p, r.hw + 28); disc(T.kerb, p, r.hw + 3.6); } disc(surface(r), p, r.hw);
      if (q.wait) {   // give way: a broken line across the waiting driver's half
        const P = q.e ? r.pts.slice().reverse() : r.pts; let done = false; for (let i = 0; i < P.length - 1 && !done; i++) { const a = P[i], z = P[i + 1], L = Math.hypot(z.x - a.x, z.y - a.y) || 1, ux = (z.x - a.x) / L, uy = (z.y - a.y) / L; for (let s = 0; s < L; s += 5) { const x = a.x + ux * s, y = a.y + uy * s; if ([3, r.hw - 4].some(o => onSide(x - uy * o, y + ux * o, 7, r) || roadEdge(x - uy * o, y + ux * o) < 7)) continue; for (let o = 3; o < r.hw - 6; o += 17) { const o1 = Math.min(r.hw - 4, o + 10), A = [x - uy * o, y + ux * o], B = [x - uy * o1, y + ux * o1]; T.stopL.push(A[0], 0, A[1], B[0], 0, B[1], B[0] + ux * 5, 0, B[1] + uy * 5, A[0], 0, A[1], B[0] + ux * 5, 0, B[1] + uy * 5, A[0] + ux * 5, 0, A[1] + uy * 5); } done = true; break; } } } }
    for (const [x, y, a, t] of b.cross) if (t === 1) { const ux = Math.cos(a), uy = Math.sin(a); for (let o = -60; o < 60; o += 15) { const X = x - uy * (o + 4), Y = y + ux * (o + 4); if (!onSide(X, Y, -2) && roadEdge(X, Y) > -2) continue; const c4 = [[-14, o], [14, o], [14, o + 8], [-14, o + 8]].map(([u, v]) => [x + ux * u - uy * v, y + uy * u + ux * v]); T.stopL.push(c4[0][0], 0, c4[0][1], c4[1][0], 0, c4[1][1], c4[2][0], 0, c4[2][1], c4[0][0], 0, c4[0][1], c4[2][0], 0, c4[2][1], c4[3][0], 0, c4[3][1]); } }
    for (const w of b.foot) { const L = Math.hypot(w.bx - w.ax, w.by - w.ay); if (L < 1 || water.dist(lerp(w.ax, w.bx, 0.5), lerp(w.ay, w.by, 0.5)) < 4) continue; const nx = -(w.by - w.ay) / L * 7, ny = (w.bx - w.ax) / L * 7, l = w.t === 1 ? T.dirt : T.path; l.push(w.ax - nx, 0, w.ay - ny, w.bx - nx, 0, w.by - ny, w.bx + nx, 0, w.by + ny, w.ax - nx, 0, w.ay - ny, w.bx + nx, 0, w.by + ny, w.ax + nx, 0, w.ay + ny); }
    for (const n of ['stopL', 'yellow', 'white', 'asph', 'lane', 'dirt', 'kerb', 'path']) { yield; yield* lay(n, T[n]); }
  }

  // the houses, and what stands in for the sheds, tanks and glasshouses
  function* houses(b, G, mesh, lay, k) {
    const list = [], yards = [], m = new Mesher(), gm = new Mesher();
    for (const h of b.bld) { const f = h.front; if (h.church) continue; if (h.odd) { odd(h, m, gm); continue; } list.push(f);
      if (f.yard > 2) { const q = (u, v) => [f.ox + f.tx * u + f.nx * v, 0, f.oz + f.tz * u + f.nz * v], g = f.yard + 4; yards.push(...q(0, -2), ...q(f.L, -2), ...q(f.L, g), ...q(0, -2), ...q(f.L, g), ...q(0, g)); } }
    if (list.length) { const g = housesInTurn({ THREE, list, groundH, hash, tex: photo, scene: G, signW: 512 }); let r; while (!(r = g.next()).done) yield; for (const o of r.value) { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); if (o.name === 'real-open') WX.lit(o, k); if (o.userData.sign && o.material.map) o.material.map.anisotropy = 2; } }
    if (m.p.length) mesh(m.geo(), solid, 0, true); if (gm.p.length) mesh(gm.geo(), glassM, 1); yield; yield* lay('yard', yards);
  }
  function odd(b, m, gm) {
    const ca = Math.cos(b.a), sa = Math.sin(b.a), g = b.base, W = (x, h, z) => [b.x + x * ca - z * sa, g + h, b.y + x * sa + z * ca], hw = b.w / 2, hh = b.h / 2;
    const round = (r, h, c1, dome) => { const n = 16, p = (k, R) => [Math.cos(k / n * 2 * PI) * R, Math.sin(k / n * 2 * PI) * R]; for (let k = 0; k < n; k++) { const [x, z] = p(k, r), [u, v] = p(k + 1, r); m.quad(W(x, -20, z), W(u, -20, v), W(u, h, v), W(x, h, z), c1); if (dome) { const [a, e] = p(k, r * 0.6), [i, o] = p(k + 1, r * 0.6), t = r * 0.35; m.quad(W(x, h, z), W(u, h, v), W(i, h + t, o), W(a, h + t, e), c1); m.tri(W(a, h + t, e), W(i, h + t, o), W(0, h + t * 1.3, 0), c1); } else m.tri(W(x, h, z), W(u, h, v), W(0, h + 3, 0), c1); } };
    if (b.odd === 'silo') return round(Math.min(hw, hh), 130 + hash(b.x | 0, 4) * 50, col('#b9bdc0'), true); if (b.odd === 'tank') return round(Math.min(hw, hh), clamp(Math.min(hw, hh) * 0.9, 24, 70), col('#8fa0a0'), Math.min(hw, hh) < 60);
    m.xf = p => W(p[0], p[1], p[2]);
    if (b.odd === 'ruin') { const st = col('#8d8a82'); for (const [x, z, w, d, h] of [[0, -hh, b.w, 6, 30], [0, hh, b.w, 6, 22], [-hw, 0, 6, b.h, 46], [hw, 0, 6, b.h, 34]]) m.box(x, h / 2 - 8, z, w, h + 16, d, st); m.xf = null; return; }
    const h = 34, r = Math.min(26, hh * 0.5); gm.xf = m.xf; gm.box(0, h / 2, 0, b.w, h, b.h, col('#ffffff'), false); gm.quad([-hw, h, -hh], [hw, h, -hh], [hw, h + r, 0], [-hw, h + r, 0], col('#ffffff')); gm.quad([-hw, h, hh], [hw, h, hh], [hw, h + r, 0], [-hw, h + r, 0], col('#ffffff')); m.box(0, 2, 0, b.w + 2, 6, b.h + 2, col('#9a968c')); for (let x = -hw; x <= hw + 1; x += Math.max(30, b.w / 8)) { m.box(x, h / 2, -hh, 1.5, h, 1.5, col('#e8e8e4')); m.box(x, h / 2, hh, 1.5, h, 1.5, col('#e8e8e4')); } gm.xf = m.xf = null;
  }
  // the name of the place, as ye come in
  function board({ x, y, a, v, north }, G) {
    const c2 = document.createElement('canvas'); c2.width = 512; c2.height = 176; const q = c2.getContext('2d'), g = new THREE.Group(), m = new Mesher(); q.fillStyle = '#fdfdf8'; q.fillRect(0, 0, 512, 176); q.strokeStyle = q.fillStyle = '#15171a'; q.lineWidth = 7; q.strokeRect(9, 9, 494, 158); q.textAlign = 'center'; q.textBaseline = 'middle';
    if (v.ga && !north) { q.font = 'italic 44px Georgia, serif'; q.fillText(v.ga.toLowerCase().replace(/(^|[ -])(.)/g, (_, p, l) => p + l.toUpperCase()), 256, 46, 470); } q.font = 'bold 58px Arial'; q.fillText(v.name, 256, v.ga && !north ? 98 : 74, 470); q.font = '27px Arial'; q.fillText(v.tag || '', 256, 143, 470);
    const t = new THREE.CanvasTexture(c2); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Mesh(new THREE.PlaneGeometry(76, 26), stdM({ map: t })); s.userData.sign = true; s.position.set(-1.6, 38, 0); s.rotation.y = -PI / 2; g.add(s); for (const z of [-28, 28]) m.box(0, 24, z, 2.4, 52, 2.4, col('#8d9296')); m.box(0, 38, 0, 1.4, 27, 77, col('#70767a')); g.add(new THREE.Mesh(m.geo(), solid)); g.position.set(x, groundH(x, y), y); g.rotation.y = -a; g.traverse(o => { o.castShadow = o.isMesh; }); G.add(g);
  }
  function mark({ id, x, y }, G, lay) {
    const m = new Mesher(), done = () => { m.xf = null; const g = new THREE.Mesh(m.geo(), id === 'tinnies' ? stdM({ vertexColors: true, metalness: 0.75, roughness: 0.32, flatShading: true }) : solid); g.castShadow = g.receiveShadow = true; g.matrixAutoUpdate = false; g.name = id; G.add(g); };
    if (id === 'court') {   // four pillars, a pediment and a clock that's been wrong since the Flight of the Earls
      const f = buildings.find(b => b.label === 'THE OLD COURTHOUSE')?.front; if (!f) return; const st = col('#d3c9b0'), dk = col('#a89d84'), M0 = f.L / 2, W = Math.min(46, f.L / 2 - 4); m.xf = v => [f.ox + f.tx * v[0] + f.nx * v[2], f.base + v[1], f.oz + f.tz * v[0] + f.nz * v[2]];
      for (let k = 0; k < 3; k++) m.box(M0, 1 + k * 2.4 - 3, 9 - k * 2.2, W * 2 + 14 - k * 4, 6, 22 - k * 4.4, dk); for (const u of [-1, -0.36, 0.36, 1]) { const X = M0 + u * (W - 5); m.box(X, 6, 12, 9, 4, 9, dk); m.box(X, 34, 12, 6.4, 54, 6.4, st); m.box(X, 62, 12, 9, 4, 9, st); }
      m.box(M0, 67, 8, W * 2 + 6, 8, 18, st); m.box(M0, 72, 8, W * 2 + 10, 2, 21, dk); const P = [[M0 - W - 5, 73, 18], [M0 + W + 5, 73, 18], [M0, 95, 18]], Q = P.map(p => [p[0], p[1], -4]); m.tri(...P, st); m.quad(P[0], P[2], Q[2], Q[0], dk); m.quad(P[2], P[1], Q[1], Q[2], dk);
      m.box(M0, 104, 2, 20, 36, 18, st); m.box(M0, 123, 2, 24, 3, 22, dk); const r = 7; for (let k = 0; k < 12; k++) { const a = k / 6 * PI, e = (k + 1) / 6 * PI; m.tri([M0, 111, 11.4], [M0 + Math.cos(a) * r, 111 + Math.sin(a) * r, 11.4], [M0 + Math.cos(e) * r, 111 + Math.sin(e) * r, 11.4], col('#f6f3e6')); } m.box(M0, 114, 11.8, 0.9, 6, 0.6, col('#181818')); m.box(M0 + 2.2, 111, 11.8, 4.4, 0.9, 0.6, col('#181818')); m.box(M0, 131, 2, 10, 14, 10, dk); m.box(M0, 146, 2, 1.2, 18, 1.2, col('#c9a53a')); return done(); }
    if (id === 'tinnies') {   // five big tin people, dancing
      const steel = col('#cfd6da'), cop = col('#c07a3f'), g0 = groundH(x, y); for (let k = 0; k < 5; k++) { const a = k / 5 * 2 * PI + 0.3, X = x + Math.cos(a) * 62, Y = y + Math.sin(a) * 62, h0 = groundH(X, Y), f = a + PI, c = Math.cos(f), s = Math.sin(f), at = p => [X + p[0] * c - p[2] * s, h0 + p[1] * 1.18, Y + p[0] * s + p[2] * c];
        const limb = (p, q, r, t, co) => { const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = Math.hypot(...d), u = Math.abs(d[1]) > l * 0.8 ? [1, 0, 0] : [0, 1, 0], e = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]], el = Math.hypot(...e), i = e.map(v => v / el), j = [(d[1] * i[2] - d[2] * i[1]) / l, (d[2] * i[0] - d[0] * i[2]) / l, (d[0] * i[1] - d[1] * i[0]) / l], n = 7, pt = (b, R, w) => [b[0] + (i[0] * Math.cos(w) + j[0] * Math.sin(w)) * R, b[1] + (i[1] * Math.cos(w) + j[1] * Math.sin(w)) * R, b[2] + (i[2] * Math.cos(w) + j[2] * Math.sin(w)) * R]; for (let z = 0; z < n; z++) { const w = z / n * 2 * PI, v = (z + 1) / n * 2 * PI; m.quad(at(pt(p, r, w)), at(pt(p, r, v)), at(pt(q, t, v)), at(pt(q, t, w)), co); m.tri(at(pt(q, t, w)), at(pt(q, t, v)), at(q), co); } }, up = k === 1 || k === 4 ? 16 : 5, skirt = k === 1 || k === 4;
        m.xf = null; limb([0, 0, 5], [0, 36, 3], 3.4, 4.2, steel); limb([up, up * 0.9, -7], [2, 36, -3], 3, 4.2, steel); if (skirt) limb([0, 24, 0], [0, 48, 0], 15, 5.5, cop); limb([0, 36, 0], [-1.5, 66, 0], 6.5, 8.5, steel); limb([-1.5, 66, 0], [0, 71, 0], 5, 3, steel); limb([0.5, 71, 0], [1, 82, 0], 4.6, 4, cop); limb([1, 82, 0], [1, 84, 0], k === 2 ? 9 : 4, 2, steel);
        if (k === 0) { limb([-1, 63, 8], [13, 56, 10], 2.4, 2, steel); limb([13, 56, 10], [16, 66, 3], 2, 1.6, steel); limb([4, 68, 1], [24, 66, 9], 3.6, 1.4, cop); limb([-1, 63, -8], [16, 58, -9], 2.4, 1.8, steel); limb([16, 56, -12], [17, 76, 14], 0.7, 0.7, steel); } else if (k === 2) { limb([-1, 63, 8], [12, 62, 14], 2.4, 1.8, steel); limb([-1, 63, -8], [12, 63, 2], 2.4, 1.8, steel); limb([8, 72, -4], [10, 60, 24], 1.2, 1.2, cop); } else if (k === 3) { limb([-1, 63, 8], [14, 50, 8], 2.4, 1.8, steel); limb([-1, 63, -8], [14, 54, -4], 2.4, 1.8, steel); limb([10, 46, 0], [18, 46, 0], 11, 11, cop); } else { limb([-1, 63, 8], [4, 80, 17], 2.4, 1.6, steel); limb([-1, 63, -8], [6, 82, -16], 2.4, 1.6, steel); } }
      return done(); }
    // the dog track: sand, rails, a stand, lights, and a hare on a stick
    const oval = (r, k) => { const L = 130, a = k / 48 * 2 * PI, c = Math.cos(a), s = Math.sin(a); return [x + Math.sign(c) * (Math.abs(c) > 1e-6 ? L : 0) + c * r, y + s * r]; }, sand = []; for (let k = 0; k < 48; k++) { const a = oval(98, k), b = oval(142, k), e = oval(98, k + 1), d = oval(142, k + 1); sand.push(a[0], 0, a[1], b[0], 0, b[1], d[0], 0, d[1], a[0], 0, a[1], d[0], 0, d[1], e[0], 0, e[1]); }
    for (const _ of lay('dirt', sand)) ; const wh = col('#f2f2ee'), red = col('#b3261e'), gr = col('#6f767a'); for (const r of [96, 145]) for (let k = 0; k < 48; k++) { const p = oval(r, k), q = oval(r, k + 1), L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, ux = (q[0] - p[0]) / L, uy = (q[1] - p[1]) / L; m.xf = v => { const X = p[0] + ux * v[0] - uy * v[2], Y = p[1] + uy * v[0] + ux * v[2]; return [X, groundH(X, Y) + v[1], Y]; }; m.box(L / 2, 13, 0, L, 1.6, 1.6, wh); m.box(0, 6, 0, 1.6, 13, 1.6, wh); }
    { const b0 = groundH(x, y + 172); m.xf = v => [x + v[0], b0 + v[1], y + 158 + v[2]]; for (let k = 0; k < 4; k++) m.box(0, 3 + k * 5 - 4, 8 + k * 9, 190, 12 + k * 10 > 40 ? 40 : 12 + k * 4, 9, col('#a7a39a')); m.box(0, 34, 44, 194, 70, 3, col('#3d5f86')); m.quad([-98, 62, 2], [98, 62, 2], [98, 70, 46], [-98, 70, 46], red); for (const u of [-94, -32, 32, 94]) m.box(u, 30, 4, 2.4, 62, 2.4, gr); }
    for (const [u, v] of [[-240, -120], [240, -120], [-240, 130], [240, 130]]) { const X = x + u, Y = y + v, h = groundH(X, Y); m.xf = p => [X + p[0], h + p[1], Y + p[2]]; m.box(0, 60, 0, 3, 124, 3, gr); m.box(0, 122, 0, 26, 9, 4, wh); } { const p = oval(120, 30), h = groundH(p[0], p[1]); m.xf = v => [p[0] + v[0], h + v[1], p[1] + v[2]]; m.box(0, 7, 0, 10, 5, 4, col('#e8e2d4')); m.box(6, 10, 0, 4, 4, 3, col('#e8e2d4')); m.box(6, 15, 0.8, 1, 7, 0.8, col('#e8e2d4')); m.box(0, 3, 0, 1, 6, 1, gr); } done();
  }
  // where the map stops
  const EDGE_SAY = ['NO ROAD BEYOND THIS POINT', 'THAT\'S FAR ENOUGH', 'ROAD UP. SINCE 1987', 'AWAY HOME, DEZZIE', 'BRIDGE OUT. PROBABLY'];
  function edges(list, G) { for (const [xm, ym, a, ri, code, town] of list) { const x = xm * S - Math.cos(a) * 40, y = ym * S - Math.sin(a) * 40, r = SIDE[ri], hw = (r ? r.hw : 60) + 30, g = new THREE.Group(), m = new Mesher(), red = col('#d01010'), wh = col('#f4f4f4');
      for (let k = -Math.ceil(hw / 20); k <= hw / 20; k++) for (const h of [16, 36]) m.box(0, h, k * 20, 3, 11, 20, k & 1 ? red : wh); for (const z of [-hw, 0, hw]) m.box(3, 20, z, 4, 48, 4, col('#777777')); g.add(new THREE.Mesh(m.geo(), solid));
      const c2 = document.createElement('canvas'); c2.width = 512; c2.height = 160; const q = c2.getContext('2d'); q.fillStyle = '#f39a1d'; q.fillRect(0, 0, 512, 160); q.strokeStyle = q.fillStyle = '#111'; q.lineWidth = 8; q.strokeRect(6, 6, 500, 148); q.font = 'bold 46px Arial'; q.textAlign = 'center'; q.fillText(town ? town + ' ↑' : 'ROAD CLOSED', 256, 66, 480); q.font = 'bold 30px Arial'; q.fillText(EDGE_SAY[Math.floor(hash(ri, 5) * 5)], 256, 122, 480);
      const t = new THREE.CanvasTexture(c2); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Mesh(new THREE.PlaneGeometry(130, 40), stdM({ map: t })); s.userData.sign = true; s.position.set(-3, 72, 0); s.rotation.y = -PI / 2; g.add(s); g.position.set(x, groundH(x, y), y); g.rotation.y = -a; G.add(g); } }

  // ================================================================ keeping up with him
  const queue = []; let now = null, R1 = 4300, R2 = 5500, lastX = 1e9, lastY = 0, treeT = 0, done = 0; const grown = new Set(), sown = [];
  const gap = (k, x, y) => { const X = TX0 + (k >> 8) * CHUNK, Y = TY0 + (k & 255) * CHUNK; return Math.hypot(Math.max(X - x, 0, x - X - CHUNK), Math.max(Y - y, 0, y - Y - CHUNK)); };
  const KEEP = new Set(); for (const o of [lampG, poleG, kit.pylon, kit.bus, ...kit.bits, ...kit.masts, kit.signs[1], kit.signs[2]]) KEEP.add(o);
  function drop(k, C) { chunks.delete(k); mask(k, 0); scene.remove(C.g); C.g.removeFromParent(); C.g.traverse(o => { if (o.isInstancedMesh) o.dispose(); if (o.geometry && !KEEP.has(o.geometry)) o.geometry.dispose(); if (o.userData.sign && o.material.map) { o.material.map.dispose(); o.material.dispose(); } }); c.foliage()?.dropHedges(k); WX.lift(k); for (const i of C.low) { const l = LOW.get(i); if (!l) continue; const m = l.filter(q => q.own !== k); if (m.length) LOW.set(i, m); else LOW.delete(i); } }
  function start(k) { const g = new THREE.Group(); g.matrixAutoUpdate = false; g.visible = false; ROOT.add(g); const C = { g, k, cx: k >> 8, cy: k & 255, low: [], ready: false }; chunks.set(k, C); C.gen = build(k, C); return C; }
  function finish(C) { C.gen = null; C.ready = true; C.g.visible = true; mask(C.k, 1); done++; }
  const ROOT = new THREE.Group(); ROOT.name = 'country'; ROOT.matrixAutoUpdate = false; scene.add(ROOT);
  function plan(x, y) { queue.length = 0; const n = Math.ceil(R1 / CHUNK) + 1, cx = Math.floor((x - TX0) / CHUNK), cy = Math.floor((y - TY0) / CHUNK); for (let i = cx - n; i <= cx + n; i++) for (let j = cy - n; j <= cy + n; j++) { if (i < 0 || j < 0 || i >= NX || j >= NY) continue; const k = i * 256 + j, d = gap(k, x, y); if (d < R1 && !chunks.get(k)?.ready && now?.k !== k) queue.push([d, k]); } queue.sort((a, b) => b[0] - a[0]); }
  function trees(x, y, all) { const f = c.foliage(); if (!f) return; const TR = 8200; sown.length = 0; const n = Math.ceil(TR / CHUNK) + 1, cx = Math.floor((x - TX0) / CHUNK), cy = Math.floor((y - TY0) / CHUNK); for (let i = Math.max(0, cx - n); i <= Math.min(NX - 1, cx + n); i++) for (let j = Math.max(0, cy - n); j <= Math.min(NY - 1, cy + n); j++) { const k = i * 256 + j, d = gap(k, x, y); if (d < TR && !grown.has(k) && (all === undefined || d < all)) sown.push([d, k]); } for (const k of grown) if (gap(k, x, y) > TR + 1500) { grown.delete(k); f.dropTrees('t' + k); WX.lift('t' + k); } sown.sort((a, b) => b[0] - a[0]); }
  const sow = () => { const [, k] = sown.pop(); if (grown.has(k)) return; grown.add(k); c.foliage().addTrees(cell(k), 't' + k); WX.lay('t' + k, { trees: cell(k) }); };
  // x, y: where he is; up: how high; ms: how long there is for it this frame
  function update(x, y, up = 0, ms = 3.2) {
    if (x > INSIDE) return; const t0 = performance.now(); R1 = up > 500 ? 3400 : 4300;
    const under = chunks.get(key(x, y)), jump = Math.hypot(x - lastX, y - lastY) > 3000 && !(under && under.ready);
    if (jump) { fill(x, y, up > 900 ? 300 : 1500); }
    if (Math.hypot(x - lastX, y - lastY) > 240 || !queue.length && !now && (treeT -= 1) < 0) { lastX = x; lastY = y; treeT = 90; plan(x, y); trees(x, y); let n = 0; for (const [k, C] of chunks) if (C.ready && gap(k, x, y) > R1 + 1200) { drop(k, C); treeT = 8; if (++n > 1) break; } }
    do {
      if (!now && queue.length) { const [, k] = queue.pop(); if (chunks.get(k)?.ready) continue; now = start(k); }
      else if (!now && sown.length) sow(); else if (!now) break;
      if (now && now.gen.next().done) { finish(now); now = null; }
    } while (performance.now() - t0 < ms);
    fade();
  }
  // everything within r of somewhere, there and then
  function fill(x, y, r = 1500) { lastX = x; lastY = y; plan(x, y); if (now) { while (!now.gen.next().done); finish(now); now = null; } while (queue.length && queue[queue.length - 1][0] < r) { const [, k] = queue.pop(); if (chunks.get(k)?.ready) continue; const C = start(k); while (!C.gen.next().done); finish(C); } trees(x, y); while (sown.length && sown[sown.length - 1][0] < r) sow(); }

  // ================================================================ the far country: all of it, all the time, and cheap
  // where a chunk's drawn in full its piece of this is dithered away. MASK: one texel a chunk
  const MK = new Uint8Array(NX * NY), WANT = new Uint8Array(NX * NY), maskT = new THREE.DataTexture(MK, NX, NY, THREE.RedFormat); maskT.minFilter = maskT.magFilter = THREE.NearestFilter; maskT.unpackAlignment = 1; maskT.needsUpdate = true; let fading = false;
  function mask(k, on) { WANT[(k & 255) * NX + (k >> 8)] = on ? 255 : 0; if (!on) { MK[(k & 255) * NX + (k >> 8)] = 0; maskT.needsUpdate = true; } fading = true; }
  function fade() { if (!fading) return; fading = false; for (let i = 0; i < MK.length; i++) if (MK[i] !== WANT[i]) { MK[i] = Math.min(255, MK[i] + 16); fading = true; } maskT.needsUpdate = true; }
  const U = { uMask: { value: maskT }, uBox: { value: new THREE.Vector4(TX0, TY0, 1 / (NX * CHUNK), 1 / (NY * CHUNK)) }, uOver: { value: null }, uPh: { value: photo.grass } }, far = new THREE.Group(); far.name = 'far country';
  const over = paint(); U.uOver.value = over.tex;
  { const n = 64, vn = n + 1, idx = {}; const topo = s => { const l = [], at = (i, j) => j * vn + i; for (let j = 0; j < n; j += s) for (let i = 0; i < n; i += s) l.push(at(i, j), at(i + s, j + s), at(i + s, j), at(i, j), at(i, j + s), at(i + s, j + s)); const sk = vn * vn, edge = [[i => at(i, 0), 0, 0], [i => at(i, n), 1, 1], [i => at(0, i), 2, 1], [i => at(n, i), 3, 0]]; for (const [f, e, flip] of edge) for (let i = 0; i < n; i += s) { const a = f(i), b = f(i + s), c1 = sk + e * vn + i, d = c1 + s; if (flip) l.push(a, c1, b, b, c1, d); else l.push(a, b, c1, b, d, c1); } return new THREE.BufferAttribute(new Uint16Array(l), 1); };
    for (const s of [1, 2, 4, 8]) idx[s] = topo(s);
    const mat = new THREE.MeshLambertMaterial({ color: '#ffffff', polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 6 });
    mat.onBeforeCompile = sh => { Object.assign(sh.uniforms, U); sh.vertexShader = 'varying vec2 vWP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWP = position.xz;');
      sh.fragmentShader = 'varying vec2 vWP; uniform sampler2D uMask, uOver, uPh; uniform vec4 uBox;\n' + sh.fragmentShader.replace('#include <color_fragment>', `
        vec2 fu = (vWP - uBox.xy) * uBox.zw; if (fu.x > 0.0 && fu.y > 0.0 && fu.x < 1.0 && fu.y < 1.0) { float mk = texture2D(uMask, fu).r; if (mk > 0.0 && mk > fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(0.0671, 0.00583))))) discard; }
        vec3 oc = texture2D(uOver, fu).rgb, ph = texture2D(uPh, vWP / 58.0, 2.0).rgb; float gy = 1.0 - smoothstep(0.02, 0.09, max(oc.r, max(oc.g, oc.b)) - min(oc.r, min(oc.g, oc.b)));
        vec3 g3 = ph * vec3(0.174, 0.279, 0.144) * (0.72 + 0.75 * oc.g); g3 = mix(g3, oc * (dot(g3, vec3(0.2126, 0.7152, 0.0722)) * 1.5 / max(oc.g, 0.05)), 0.35 + 0.4 * smoothstep(0.95, 1.2, oc.r / max(oc.g, 0.01)));
        diffuseColor.rgb = mix(g3, oc * 0.8, gy);`); };
    c.farMat = mat; const tiles = [], TNi = 10, TNj = 15;
    const H = (x, y) => { const i = Math.round((x - TX0) / TG), j = Math.round((y - TY0) / TG); if (i < 0 || j < 0 || i >= TNX || j >= TNY) return demH(clamp(x, TX0, TX0 + (TNX - 1) * TG), clamp(y, TY0, TY0 + (TNY - 1) * TG)); let h = TH[j * TNX + i]; const d = water.dist(x, y); if (d < 60) h = Math.min(h, water.z - (d < 0 ? 24 : 3)); return h; };
    const tile = (X, Y, w, coarse) => { const st = w / n, P = new Float32Array((vn * vn + 4 * vn) * 3), N = new Int8Array((vn * vn + 4 * vn) * 4), hs = new Float32Array(vn * vn); for (let j = 0; j < vn; j++) for (let i = 0; i < vn; i++) hs[j * vn + i] = H(X + i * st, Y + j * st);
      const set = (k, i, j, dn) => { const h = hs[j * vn + i], a = hs[j * vn + Math.max(0, i - 1)], b = hs[j * vn + Math.min(n, i + 1)], e = hs[Math.max(0, j - 1) * vn + i], f = hs[Math.min(n, j + 1) * vn + i]; let x = -(b - a) / (2 * st), z = -(f - e) / (2 * st); const l = Math.hypot(x, 1, z); P[k * 3] = X + i * st; P[k * 3 + 1] = h - dn; P[k * 3 + 2] = Y + j * st; N[k * 4] = x / l * 127; N[k * 4 + 1] = 127 / l; N[k * 4 + 2] = z / l * 127; };
      for (let j = 0; j < vn; j++) for (let i = 0; i < vn; i++) set(j * vn + i, i, j, 0); const sk = vn * vn; for (let i = 0; i < vn; i++) { set(sk + i, i, 0, 160); set(sk + vn + i, i, n, 160); set(sk + 2 * vn + i, 0, i, 160); set(sk + 3 * vn + i, n, i, 160); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.renderOrder = -49; m.matrixAutoUpdate = false; far.add(m); const e = { m, x: X + w / 2, y: Y + w / 2, w, lod: 0, coarse }; tiles.push(e); return e; };
    for (let i = 0; i < TNi; i++) for (let j = 0; j < TNj; j++) tile(TX0 + i * FAR, TY0 + j * FAR, FAR); for (let i = -1; i < 3; i++) for (let j = -1; j < TNj / 5 + 1; j++) if (i < 0 || i > 1 || j < 0 || j >= TNj / 5) tile(TX0 + i * 51200, TY0 + j * 51200, 51200, true);   // (and the land past the edge of the map: the height it had there, carried on)
    c.lod = cam => { for (const t of tiles) { const d = Math.max(Math.abs(cam.x - t.x), Math.abs(cam.z - t.y)) - t.w / 2, l = t.coarse ? 4 : d < 7000 ? 1 : d < 17000 ? 2 : d < 40000 ? 4 : 8; if (l !== t.lod) { t.lod = l; t.m.geometry.setIndex(idx[l]); } } };
    c.lod({ x: 0, z: 0 });
  }
  // the houses: a box and a roof each
  { const g = new Mesher(), wh = col('#ffffff'), rf = col('#565a60'); g.box(0, 0.35, 0, 1, 0.7, 1, wh, false); g.quad([-0.5, 0.7, -0.5], [0.5, 0.7, -0.5], [0.5, 1, 0], [-0.5, 1, 0], rf); g.quad([-0.5, 0.7, 0.5], [0.5, 0.7, 0.5], [0.5, 1, 0], [-0.5, 1, 0], rf); g.tri([-0.5, 0.7, -0.5], [-0.5, 0.7, 0.5], [-0.5, 1, 0], wh); g.tri([0.5, 0.7, -0.5], [0.5, 0.7, 0.5], [0.5, 1, 0], wh); const box = g.geo();
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); mat.onBeforeCompile = sh => { Object.assign(sh.uniforms, U); sh.vertexShader = 'uniform sampler2D uMask; uniform vec4 uBox;\n' + sh.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n if (color.r < 0.5) vColor = color;').replace('#include <project_vertex>', '#include <project_vertex>\n if (texture2D(uMask, (instanceMatrix[3].xz - uBox.xy) * uBox.zw).r > 0.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);'); };
    const by = new Map(); for (const b of buildings) if (b.big && !b.church && b.w * b.h > 1400) { const k = Math.floor((b.x - TX0) / FAR) * 64 + Math.floor((b.y - TY0) / FAR); if (!by.has(k)) by.set(k, []); by.get(k).push(b); }
    const cc = new THREE.Color(); for (const l of by.values()) { const im = new THREE.InstancedMesh(box, mat, l.length); l.forEach((b, i) => { const hw = b.shed ? 48 : 10 + b.levels * 34, h = hw / 0.7, al = b.w >= b.h; M.compose(V.set(b.x, b.base - 6, b.y), Q.setFromEuler(Eu.set(0, -b.a - (al ? 0 : PI / 2), 0)), new THREE.Vector3(al ? b.w : b.h, h, al ? b.h : b.w)); im.setMatrixAt(i, M); im.setColorAt(i, cc.set(b.shed ? '#8f9aa3' : b.wall).multiplyScalar(0.8)); }); im.computeBoundingSphere(); im.matrixAutoUpdate = false; far.add(im); } }
  scene.add(far);

  { const l = (c.lamps || []).map(([x, y]) => [x, groundH(x, y) + 95, y, 1]); for (const b of BY.values()) for (const [x, y] of b.lamp) l.push([x, groundH(x, y) + 95, y, 1]); buildings.forEach((b, i) => { if (!b.prop && !b.shed && !b.church && hash(i, 77) < 0.6) l.push([b.x, (b.base ?? groundH(b.x, b.y)) + (b.levels > 1 ? 46 : 24), b.y, 0]); }); WX.distant(l); }

  // the whole map as a picture: the fields in their colours, the land, the water and the roads. For the far country, and the map when it's zoomed right out
  function paint() {
    const K = 1 / 92, w = Math.round(NX * CHUNK * K), h = Math.round(NY * CHUNK * K), cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d'), fx = NX * 4, fy = NY * 4, f = document.createElement('canvas'); f.width = fx; f.height = fy; const g = f.getContext('2d'), im = g.createImageData(fx, fy), gx = Math.round(TX0 / 640), gy = Math.round(TY0 / 640), t = new THREE.Color();
    for (let j = 0; j < fy; j++) for (let i = 0; i < fx; i++) { t.copy(fieldCol(gx + i, gy + j)).convertLinearToSRGB(); im.data.set([t.r * 255, t.g * 255, t.b * 255, 255], (j * fx + i) * 4); } g.putImageData(im, 0, 0); x.imageSmoothingEnabled = false; x.drawImage(f, 0, 0, w, h); x.imageSmoothingEnabled = true;
    x.setTransform(w / (NX * CHUNK), 0, 0, h / (NY * CHUNK), -TX0 * w / (NX * CHUNK), -TY0 * h / (NY * CHUNK)); x.strokeStyle = 'rgba(38,62,26,.55)'; x.lineWidth = 34; x.beginPath(); for (let i = 0; i <= fx; i++) { x.moveTo(TX0 + i * 640, TY0); x.lineTo(TX0 + i * 640, TY0 + fy * 640); } for (let j = 0; j <= fy; j++) { x.moveTo(TX0, TY0 + j * 640); x.lineTo(TX0 + fx * 640, TY0 + j * 640); } x.stroke();
    const LC2 = { 1: '#7f9a66', 2: '#80b85a', 3: '#2f5524', 4: '#8f8b74', 5: '#6f9757', 6: '#5daf45', 7: '#6f6f72', 10: '#9a7f55', 11: '#5f7340', 12: '#85837c', 13: '#928e84', 14: '#75653f', 15: '#858580', 16: '#78b552' };
    for (const l of LANDUSE) { x.fillStyle = LC2[l.kind] || '#80b85a'; x.beginPath(); for (const p of l.pts) x.lineTo(p[0], p[1]); x.fill(); }
    x.fillStyle = '#35617c'; for (const q of water.polys) { x.beginPath(); for (const P of [q.P, ...q.holes]) { for (let i = 0; i < P.length; i += 2) i ? x.lineTo(P[i], P[i + 1]) : x.moveTo(P[i], P[i + 1]); x.closePath(); } x.fill('evenodd'); }
    x.strokeStyle = '#77787b'; x.lineJoin = x.lineCap = 'round'; for (const r of [...SIDE, STATIC.loop]) if (r.code < 5 && !(r.fl & 16)) { x.lineWidth = Math.max(80, r.hw * 2); x.beginPath(); for (const p of r.pts) x.lineTo(p.x, p.y); x.stroke(); }
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.flipY = false; tex.anisotropy = 4; tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping; return { tex, cv };
  }
  // the shaders of every layer there is, got ready one after another behind the scenes: the first bit of lane or tarmacked yard he came to used to stop the game for a second, and so did the first drop of blood (hidden till it's wanted)
  function warm(renderer, cam) {
    const l = [...Object.values(mats).map(q => q.m), ...scene.children.filter(o => o.isInstancedMesh && !o.visible)], g = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * 3), n));
    const next = () => { const m = l.shift(); if (!m) return g.dispose(); const q = m.isMaterial ? new THREE.Mesh(g, m) : m; if (m.isMaterial) q.receiveShadow = true; renderer.compileAsync(q, cam, scene).then(() => setTimeout(next, 40), () => {}); }; setTimeout(next, 800);
  }
  return { warm, update, fill, marks: KEPT, treesBy, lod: cam => c.lod(cam), lowsAt: (x, y) => LOW.get(Math.floor(x / LC) * 8192 + Math.floor(y / LC)) || NONE, addLow: q => lowPut(q, null), chunks, mats: Object.values(mats).map(q => q.m), picture: over.cv, box: [TX0, TY0, NX * CHUNK, NY * CHUNK], get busy() { return queue.length + (now ? 1 : 0); }, get count() { return done; }, far, root: ROOT, cell };
}

// ---------------------------------------------------------------- the small things that stand about, one shape of each
function makeKit(THREE, Mesher, col, vcMat, stdM) {
  const vc = vcMat({ flatShading: true, roughness: 0.8 }), made = f => { const m = new Mesher(); f(m); return m.geo(); }, grey = col('#9aa0a4'), dark = col('#3c4043'), grn = col('#1d6b3f'), wood = col('#7b5a3a');
  const beam = (m, a, b, w, c) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d), u = Math.abs(d[1]) > l * 0.9 ? [1, 0, 0] : [0, 1, 0], s = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]], k = Math.hypot(...s), p = s.map(v => v / k * w), q = [(d[1] * p[2] - d[2] * p[1]) / l, (d[2] * p[0] - d[0] * p[2]) / l, (d[0] * p[1] - d[1] * p[0]) / l], at = (e, i, j) => [e[0] + p[0] * i + q[0] * j, e[1] + p[1] * i + q[1] * j, e[2] + p[2] * i + q[2] * j]; for (const [i, j, g, h] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) m.quad(at(a, i, j), at(a, g, h), at(b, g, h), at(b, i, j), c); };
  const pylon = made(m => { for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { beam(m, [sx * 26, 0, sz * 26], [sx * 8, 150, sz * 8], 1.3, grey); beam(m, [sx * 8, 150, sz * 8], [0, 248, 0], 1.1, grey); } for (const y of [0, 45, 85, 120]) { const r = 26 - 18 * y / 150, h = Math.min(150, y + 42), q = 26 - 18 * h / 150; for (const [a, b, c, d] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) beam(m, [a * r, y, b * r], [c * q, h, d * q], 0.8, grey); } for (const [y, w] of [[180, 54], [218, 42]]) for (const s of [-1, 1]) { beam(m, [0, y, 0], [s * w, y, 0], 1, grey); beam(m, [0, y + 14, 0], [s * w, y, 0], 0.8, grey); beam(m, [0, y, 0], [0, y, s * w], 1, grey); beam(m, [0, y + 14, 0], [0, y, s * w], 0.8, grey); } });
  const bus = made(m => { m.box(0, 26, 0, 1.6, 52, 1.6, grey); m.box(0, 48, 7, 1.2, 13, 13, col('#f4f4f0')); m.box(0.2, 50, 7, 1.4, 5, 10, col('#1d8a4a')); });
  const cyl = (m, r0, r1, y0, y1, c, n = 10, x = 0, z = 0) => { for (let k = 0; k < n; k++) { const a = k / n * 6.2832, b = (k + 1) / n * 6.2832; m.quad([x + Math.cos(a) * r0, y0, z + Math.sin(a) * r0], [x + Math.cos(b) * r0, y0, z + Math.sin(b) * r0], [x + Math.cos(b) * r1, y1, z + Math.sin(b) * r1], [x + Math.cos(a) * r1, y1, z + Math.sin(a) * r1], c); m.tri([x + Math.cos(a) * r1, y1, z + Math.sin(a) * r1], [x + Math.cos(b) * r1, y1, z + Math.sin(b) * r1], [x, y1 + r1 * 0.25, z], c); } };
  const bits = [made(m => { cyl(m, 6, 6, 0, 22, grn); cyl(m, 7, 6, 22, 25, grn); m.box(6, 17, 0, 1, 2, 6, dark); }), made(m => { m.box(0, 1.5, 0, 17, 3, 17, dark); m.box(0, 45, 0, 18, 6, 18, grn); for (const [x, z] of [[-8, -8], [8, -8], [8, 8], [-8, 8]]) m.box(x, 22, z, 1.6, 42, 1.6, grn); m.box(-7, 24, 0, 3, 12, 8, dark); }), made(m => { for (const z of [-11, 11]) { m.box(0, 4, z, 8, 8, 1.5, dark); } for (const x of [-2.5, 0.2, 2.9]) m.box(x, 8.4, 0, 2.2, 1, 28, wood); for (const y of [12, 15]) m.box(-4.4, y, 0, 0.9, 2.2, 28, wood); }), made(m => { cyl(m, 4, 4.4, 0, 14, dark); cyl(m, 4.8, 4, 14, 17, grn); })];
  const masts = [made(m => { for (const [sx, sz] of [[-1, -1], [1, -1], [0, 1]]) { beam(m, [sx * 9, 0, sz * 9], [sx * 4, 300, sz * 4], 1, grey); } for (let y = 0; y < 290; y += 28) { const r = 9 - 5 * y / 300, q = 9 - 5 * (y + 28) / 300; beam(m, [-r, y, -r], [q, y + 28, -q], 0.6, grey); beam(m, [r, y, -r], [0, y + 28, q], 0.6, grey); beam(m, [0, y, r], [-q, y + 28, -q], 0.6, grey); } for (const a of [0, 2.1, 4.2]) m.box(Math.cos(a) * 8, 282, Math.sin(a) * 8, 4, 30, 4, col('#e8e8e8')); }), made(m => { cyl(m, 14, 9, 0, 260, col('#8f5a45'), 12); cyl(m, 10, 10, 250, 262, col('#6f4536'), 12); }), made(m => { cyl(m, 1.6, 0.9, 0, 110, col('#e8e8e8'), 6); m.box(12, 100, 0, 22, 13, 0.6, col('#169b62')); m.box(12, 100, 0, 8, 13.2, 0.8, col('#ffffff')); m.box(19.5, 100, 0, 7.4, 13.2, 0.8, col('#ff883e')); })];
  const signs = [null, made(m => { m.box(0, 20, 0, 1.6, 40, 1.6, grey); const w = col('#c8161d'), y = [[-0.6, 52, -11], [-0.6, 52, 11], [-0.6, 33, 0]]; m.tri(...y, w); m.tri([-0.9, 50, -7.4], [-0.9, 50, 7.4], [-0.9, 37.5, 0], col('#ffffff')); m.tri([0.4, 52, -11], [0.4, 52, 11], [0.4, 33, 0], grey); }), made(m => { m.box(0, 24, 0, 2.2, 48, 2.2, dark); m.box(0, 50, 0, 6, 21, 8, dark); for (const [y, c] of [[56, '#ff3b30'], [50, '#5a4a10'], [44, '#0f4a22']]) m.box(-3.3, y, 0, 0.8, 4.6, 4.6, col(c)); })];
  return { vc, pylon, bus, bits, masts, signs };
}
