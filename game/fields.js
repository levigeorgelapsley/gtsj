// The fields. The whole valley cut up into fields that suit the ground: first along what's really there (roads, burns, the hedges
// and walls on the map, the edges of the woods and the houses), then what's left is split across, over and over, along the slope and the
// run of the place, till every piece is the size of a field in those parts. Each gets something growing in it.
// One picture of who owns what (40 units a dot) is read by the ground near by, the far hills and the big map alike, so a
// field is the same shape and colour from wherever ye look at it.
//   makeFields(c)  { at(x, y), kindAt, colAt, rowsAt, edgeAt, segs(chunk), material, glsl... }
// Nothing here knows about hedges as plants: `segs` says where one goes and game/stream.js grows it.
const C = 40, PI = Math.PI;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
// what's in a field. Colours are what it comes to seen from a way off (two or three of each: one's picked and shaded a bit)
export const CROP = { pasture: 0, ley: 1, stubble: 2, plough: 3, barley: 4, spuds: 5, rushes: 6, heath: 7, meadow: 8, lawn: 9, wood: 10, scrub: 11, bog: 12, hard: 13, mud: 14, corn: 15 };
const COL = [
  ['#5f7a35', '#6b8439', '#56722f', '#728a41', '#667c3a', '#7c8f47', '#52702f', '#6e8038'], ['#83a045', '#7a9b42', '#8faa52'], ['#b3a562', '#a89a5c', '#bcae6c'], ['#6a4c35', '#735439', '#5e4430'], ['#c2a555', '#b99a4c', '#ccb065'],
  ['#4d6a33', '#587338'], ['#66703a', '#5d6936', '#707640'], ['#6d6242', '#625b3c', '#776a49', '#5b5a3a'], ['#8b9650', '#7d8c47', '#979b58'], ['#66853c', '#6d8a42', '#5e7d38'], ['#4a4a2c', '#434729'], ['#5c6436', '#666a3a'], ['#5f5438', '#685a3c'], ['#86837a', '#7d7b73'], ['#6d6149', '#655a45'], ['#567637', '#5e7d3c'],
];

export function makeFields(c) {
  const { THREE, F, S, HS, TH, TNX, TNY, TG, TX0, TY0, SIDE, LANDUSE, VILLAGES, water, hash, STATIC, photo, photoLo, once, gOrd, hedges, NX, NY, CHUNK, landAt } = c, REAL = !!photo.grass;
  const t0 = performance.now(), W = NX * CHUNK / C, H = NY * CHUNK / C, N = W * H, lab = new Uint16Array(N), LAND0 = 65400;
  const cell = (x, y) => { const i = Math.floor((x - TX0) / C), j = Math.floor((y - TY0) / C); return i < 0 || j < 0 || i >= W || j >= H ? -1 : j * W + i; };
  // ---- what's there already
  const line = (ax, ay, bx, by, v, w = 0) => { const L = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.ceil(L / 19)), nx = -(by - ay) / (L || 1), ny = (bx - ax) / (L || 1); for (let o = -w; o <= w; o += 28) for (let k = 0; k <= n; k++) { const q = cell(lerp(ax, bx, k / n) + nx * o, lerp(ay, by, k / n) + ny * o); if (q >= 0) lab[q] = v; } };
  const fillPoly = (P, n, X, Y, v) => { let y0 = 1e9, y1 = -1e9; for (let i = 0; i < n; i++) { const y = Y(i); if (y < y0) y0 = y; if (y > y1) y1 = y; } const xs = []; for (let j = Math.max(0, Math.ceil((y0 - TY0) / C - 0.5)); j < H; j++) { const y = TY0 + (j + 0.5) * C; if (y > y1) break; xs.length = 0; for (let i = 0, k = n - 1; i < n; k = i++) { const a = Y(i), b = Y(k); if ((a > y) !== (b > y)) xs.push((X(k) - X(i)) * (y - a) / (b - a) + X(i)); } xs.sort((a, b) => a - b); for (let q = 0; q + 1 < xs.length; q += 2) { const e = Math.min(W - 1, Math.floor((xs[q + 1] - TX0) / C - 0.5)); for (let i = Math.max(0, Math.ceil((xs[q] - TX0) / C - 0.5)); i <= e; i++) lab[j * W + i] = v; } } };
  const KIND = { 1: CROP.lawn, 3: CROP.wood, 4: CROP.hard, 5: CROP.lawn, 6: CROP.lawn, 7: CROP.hard, 11: CROP.scrub, 12: CROP.hard, 13: CROP.hard, 15: CROP.hard, 16: CROP.lawn };
  const edgeOf = (P, v) => { for (let i = 0, j = P.length - 1; i < P.length; j = i++) line(P[j][0], P[j][1], P[i][0], P[i][1], v); };
  for (const l of LANDUSE) if (KIND[l.kind] !== undefined) fillPoly(0, l.pts.length, i => l.pts[i][0], i => l.pts[i][1], LAND0 + l.kind);
  for (const [id, , xm, ym] of F.LANDMARKS) if (id === 'tinnies') fillPoly(0, 24, i => xm * S + Math.cos(i / 24 * 6.2832) * 230, i => ym * S + Math.sin(i / 24 * 6.2832) * 230, LAND0 + 1);   // (kept mown, for the tin people)
  const BAR = 65500; for (const l of LANDUSE) if (KIND[l.kind] === undefined) edgeOf(l.pts, BAR);
  for (const [t, f] of F.LINES) for (let i = 0; i + 3 < f.length; i += 2) line(f[i] * S, f[i + 1] * S, f[i + 2] * S, f[i + 3] * S, BAR);
  for (const [, , f] of F.RIVERS.slice(1)) for (let i = 0; i + 7 < f.length; i += 4) line(f[i] * S, f[i + 1] * S, f[i + 4] * S, f[i + 5] * S, BAR);
  for (const q of water.polys) fillPoly(0, q.P.length / 2, i => q.P[i * 2], i => q.P[i * 2 + 1], 65501);
  for (const q of water.polys) for (const h of q.holes) fillPoly(0, h.length / 2, i => h[i * 2], i => h[i * 2 + 1], 0);
  const roads = [...SIDE.filter(r => !r.bridge), STATIC.loop]; for (const r of roads) if (r.code < 5) for (let i = 1; i < r.pts.length; i++) line(r.pts[i - 1].x, r.pts[i - 1].y, r.pts[i].x, r.pts[i].y, BAR, r.code < 4 ? Math.max(0, r.hw - 20) : 0);

  // ---- the fields: each stretch of open ground, split till it's small enough. `ord` holds the dots of one piece side by side
  let ord = new Int32Array(N), tmp = new Int32Array(N), stamp = new Uint16Array(N); const info = []; let at = 0, turn = 1, SG = new Float32Array(1 << 21), nS = 0;   // (SG: six numbers to a length of hedge: its ends, how far along it is, and what it is)
  const HM = k => { const i = Math.min(TNX - 1, (k & 4095) >> 1), j = Math.min(TNY - 1, k >> 13); return j * TNX + i; }, WOB = new Float32Array(1024); for (let i = 0; i < 1024; i++) WOB[i] = Math.sin(i / 1024 * 2 * PI);
  const vil = (x, y) => VILLAGES.some(v => Math.hypot(x - v.x, y - v.y) < v.r * 0.85);
  function done(a, b) {
    const n = b - a; let X = 0, Y = 0; const st = Math.max(1, Math.floor(n / 60)); let m = 0, h = 0, lo = 1e9, sx = 0, sy = 0; for (let i = a; i < b; i += st) { const k = ord[i], q = HM(k), z = TH[q]; X += k & 4095; Y += k >> 12; h += z; if (z < lo) lo = z; const e = q % TNX < TNX - 1 ? 1 : -1, f = q + TNX < TH.length ? TNX : -TNX; sx += (TH[q + e] - z) * e; sy += (TH[q + f] - z) * Math.sign(f); m++; }
    const x = TX0 + (X / m + 0.5) * C, y = TY0 + (Y / m + 0.5) * C, id = info.length + 1; if (id >= 65000) { for (let i = a; i < b; i++) lab[(ord[i] >> 12) * W + (ord[i] & 4095)] = id - 1; return; } h = h / m / HS; const slope = Math.hypot(sx, sy) / m / TG, area = n * C * C, H1 = s => hash(Math.round(x / 7) + s * 31, Math.round(y / 7) - s * 17), r = H1(1), w = H1(2), land = landAt(x, y), wet = water.dist(x, y);
    // high ground: rough grazing, heather and whins; low and flat: tillage, hay and silage; wet hollows: rushes
    let t = CROP.pasture; const hi = clamp((h - 95) / 90, 0, 1), flat = clamp(1 - slope / 0.16, 0, 1);
    if (land === 14) t = CROP.bog; else if (land === 10) t = r < 0.34 ? CROP.barley : r < 0.6 ? CROP.plough : r < 0.85 ? CROP.spuds : CROP.corn;
    else if (vil(x, y) || area < 60000) t = r < 0.75 ? CROP.pasture : CROP.meadow;
    else if (h > 70 && r < hi * 0.85) t = w < 0.6 ? CROP.heath : w < 0.85 ? CROP.rushes : CROP.scrub;
    else { const till = flat * (1 - hi) * (wet > 3000 ? 0.85 : 1); if (r < 0.13 * till) t = CROP.barley; else if (r < 0.2 * till) t = CROP.spuds; else if (r < 0.28 * till) t = CROP.plough; else if (r < 0.36 * till) t = CROP.stubble; else if (r < 0.42 * till) t = CROP.corn; else if (r < 0.6) t = CROP.ley; else if (r < 0.66) t = CROP.meadow; else if (r > 0.9 - hi * 0.15 || slope < 0.02 && r > 0.86) t = CROP.rushes; }
    info.push({ x, y, t, area, h, s: w, tone: H1(3), a: 0 }); for (let i = a; i < b; i++) lab[(ord[i] >> 12) * W + (ord[i] & 4095)] = id;
    // which way the rows run: along its length
    let cxx = 0, cxy = 0, cyy = 0; const mx = X / m, my = Y / m; for (let i = a; i < b; i += st) { const u = (ord[i] & 4095) - mx, v = (ord[i] >> 12) - my; cxx += u * u; cxy += u * v; cyy += v * v; } info[id - 1].a = ((0.5 * Math.atan2(2 * cxy, cxx - cyy) + PI) % PI);
  }
  function split(a, b, deep) {
    const n = b - a; if (n < 40) return done(a, b);
    const st = Math.max(1, Math.floor(n / 240)); let m = 0, X = 0, Y = 0, h = 0, gx = 0, gy = 0; for (let i = a; i < b; i += st) { const k = ord[i], q = HM(k), z = TH[q]; X += k & 4095; Y += k >> 12; h += z; const e = q % TNX < TNX - 1 ? 1 : -1, f = q + TNX < TH.length ? TNX : -TNX; gx += (TH[q + e] - z) * e; gy += (TH[q + f] - z) * Math.sign(f); m++; }
    X /= m; Y /= m; h = h / m / HS; const x = TX0 + (X + 0.5) * C, y = TY0 + (Y + 0.5) * C, r = hash(Math.round(X * 3), Math.round(Y * 3)), r2 = hash(Math.round(Y * 5), Math.round(X * 5)), want = (h < 25 ? 760 : h < 90 ? 500 : h < 150 ? 620 : 1400) * (0.55 + 1.0 * r * r + 0.35 * r2);   // (dots: 625 is a million square units, about four acres)
    if (n < want || deep > 16) return done(a, b);
    let cxx = 0, cxy = 0, cyy = 0; for (let i = a; i < b; i += st) { const u = (ord[i] & 4095) - X, v = (ord[i] >> 12) - Y; cxx += u * u; cxy += u * v; cyy += v * v; } cxx /= m; cxy /= m; cyy /= m;
    // across the long way of it; on open ground, along or straight up the slope, whichever is nearer to that
    const d = Math.hypot(cxx - cyy, 2 * cxy), l0 = (cxx + cyy + d) / 2, l1 = Math.max(0.01, (cxx + cyy - d) / 2), long = 0.5 * Math.atan2(2 * cxy, cxx - cyy), lie = Math.hypot(gx, gy) > m * 1.2 ? Math.atan2(gy, gx) : 0.42 + (hash(Math.floor(x / 9000), Math.floor(y / 9000)) - 0.5) * 1.5;
    let e = long; { let q = lie; while (q - long > PI / 4) q -= PI / 2; while (long - q > PI / 4) q += PI / 2; e = lerp(long, q, Math.sqrt(l0 / l1) > 2.3 ? 0.25 : n > 6000 ? 1 : 0.75) + (r2 - 0.5) * 0.24; }
    const nx = Math.cos(e), ny = Math.sin(e), tx = -ny, ty = nx, sd = Math.sqrt(cxx * nx * nx + 2 * cxy * nx * ny + cyy * ny * ny), len = Math.sqrt(cxx * tx * tx + 2 * cxy * tx * ty + cyy * ty * ty) * 1.75, off = (r - 0.5) * sd * 0.9, bend = (hash(Math.round(X), 9) - 0.5) * Math.min(len, 60) * 0.32, wob = Math.min(2.2, len * 0.05), ph = r2 * 6.28, wl = 1024 / (6.2832 * (9 + r * 14)), ph2 = ph * 163 + 1048576, l2 = 1 / (len * len);
    const g = t => off + bend * (t * t * l2 - 0.3) + wob * WOB[(t * wl + ph2) & 1023];
    if (++turn > 65000) { stamp.fill(0); turn = 1; } let p = a, q = 0; for (let i = a; i < b; i++) { const k = ord[i], I = k & 4095, J = k >> 12, u = I - X, v = J - Y; stamp[J * W + I] = turn; if (u * nx + v * ny < g(u * tx + v * ty)) ord[p++] = k; else tmp[q++] = k; } for (let i = 0; i < q; i++) ord[p + i] = tmp[i];
    if (p - a < 30 || b - p < 30) return done(a, b);
    // what's planted on the line, wherever the ground on both sides of it is this piece's own
    const own = (u, v) => { const i = Math.round(X + u), j = Math.round(Y + v); return i >= 0 && j >= 0 && i < W && j < H && stamp[j * W + i] === turn; }, on = t => { const o = g(t), u = nx * o + tx * t, v = ny * o + ty * t; return own(u + nx * 0.7, v + ny * 0.7) && own(u - nx * 0.7, v - ny * 0.7); };
    const hh = hash(Math.round(X * 7), Math.round(Y * 7)), T = h > 160 ? (hh < 0.45 ? 0 : hh < 0.8 ? 2 : 3) : h > 90 ? (hh < 0.16 ? 0 : hh < 0.34 ? 2 : hh < 0.4 ? 3 : 1) : (hh < 0.04 ? 0 : hh < 0.12 ? 2 : hh < 0.17 ? 3 : 1), top = len * 1.6 + 3, STEP = 1.8, row = [];
    let was = null; for (let t = -top; t <= top + STEP; t += STEP) { const ok = t <= top && on(t), o = g(t), P = ok ? [TX0 + (X + 0.5 + nx * o + tx * t) * C, TY0 + (Y + 0.5 + ny * o + ty * t) * C] : null; if (P && was) row.push([was, P]); else if (!P && row.length) lay(row, T, hh); was = P; } if (row.length) lay(row, T, hh);
    split(a, p, deep + 1); split(p, b, deep + 1);
  }
  // a hedge, wall or fence along a line: t: 0 wall, 1 hedge, 2 fence, 3 a sheugh and rushes; g: a gate there (1), or just a gap (2)
  function lay(row, t, hh) { const n = row.length, gate = n > 5 ? 2 + Math.floor(hash(Math.round(row[0][0][0]), 3) * (n - 4)) : -1; if ((nS + n) * 6 > SG.length) { const o = SG; SG = new Float32Array(o.length * 2); SG.set(o); }
    for (let i = 0; i < n; i++) { const [p, q] = row[i], g = i === gate ? hash(Math.round(p[0]), 5) < 0.6 ? 1 : 2 : 0, o = nS++ * 6; SG[o] = p[0]; SG[o + 1] = p[1]; SG[o + 2] = q[0]; SG[o + 3] = q[1]; SG[o + 4] = i * 72; SG[o + 5] = t + g * 4 + (t === 1 && hash(i, Math.round(hh * 1e4)) < 0.07 ? 16 : 0) + hh * 0.99; } row.length = 0; }
  // (maps/west.js: the fields that lie over the join with the valley are the valley's own, shape, crop, hedges and all. See VFLD in tools/export/valley.js)
  if (F.JOIN) { const J = F.JOIN, i0 = Math.round((J.x0 - TX0) / C), seam = Math.round((J.seam - TX0) / C), to = new Map(); for (const [id, f] of J.info) { info.push(f); to.set(id, info.length); }
    for (let j = 0; j < H; j++) for (let i = i0; i < W && i - i0 < J.w; i++) { const v = J.lab[j * J.w + i - i0], id = to.get(v); if (id) lab[j * W + i] = id; else if (i >= seam) lab[j * W + i] = v; }
    while (nS * 6 + J.segs.length > SG.length) { const o = SG; SG = new Float32Array(o.length * 2); SG.set(o); } SG.set(J.segs, nS * 6); nS += J.segs.length / 6; }
  // flood each piece of open ground
  for (let s = 0; s < N; s++) { if (lab[s]) continue; const a = at; let e = at; ord[e++] = (s / W | 0) << 12 | s % W; lab[s] = 65502; for (let i = a; i < e; i++) { const p = ord[i], x = p & 4095, k = (p >> 12) * W + x; if (x > 0 && !lab[k - 1]) { lab[k - 1] = 65502; ord[e++] = p - 1; } if (x < W - 1 && !lab[k + 1]) { lab[k + 1] = 65502; ord[e++] = p + 1; } if (k >= W && !lab[k - W]) { lab[k - W] = 65502; ord[e++] = p - 4096; } if (k < N - W && !lab[k + W]) { lab[k + W] = 65502; ord[e++] = p + 4096; } } at = e; split(a, e, 0); }
  // the lines between take the field next to them, so the verge of a road is the grass of the field beside it
  for (let pass = 0; pass < 5; pass++) { let left = 0; for (let k = W; k < N - W; k++) if (lab[k] >= 65500 && lab[k] !== 65501) { const o = (k + pass) & 1 ? [k - 1, k + 1, k - W, k + W] : [k - W, k + W, k + 1, k - 1]; let v = 0; for (const q of o) if (lab[q] < 65500 && lab[q]) { v = lab[q]; break; } if (v) lab[k] = v; else left++; } if (!left) break; }
  for (let k = 0; k < N; k++) if (lab[k] >= 65500) lab[k] = lab[k] === 65501 ? 65401 + 13 : LAND0 + 1;
  ord = tmp = stamp = null; const t1 = performance.now();

  // ---- how near the hedges are (0: on one), and where the road is: a second picture, that can be read between its dots
  const near = new Uint8Array(N * 2); for (let i = 0; i < N; i++) near[i * 2] = 255;
  const SD = (ax, ay, bx, by, w, ch) => { const R = ch ? w + 24 : 74, i0 = Math.max(0, Math.floor((Math.min(ax, bx) - R - TX0) / C)), i1 = Math.min(W - 1, Math.floor((Math.max(ax, bx) + R - TX0) / C)), j0 = Math.max(0, Math.floor((Math.min(ay, by) - R - TY0) / C)), j1 = Math.min(H - 1, Math.floor((Math.max(ay, by) + R - TY0) / C)), dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1;
    for (let j = j0; j <= j1; j++) { const y = TY0 + (j + 0.5) * C; for (let i = i0; i <= i1; i++) { const x = TX0 + (i + 0.5) * C, t = clamp(((x - ax) * dx + (y - ay) * dy) / l2, 0, 1), d = Math.hypot(ax + dx * t - x, ay + dy * t - y), k = (j * W + i) * 2 + ch; if (ch) { const v = clamp((w - d) / 44 + 0.5, 0, 1) * 255; if (v > near[k]) near[k] = v; } else { const v = d * 2.3; if (v < near[k]) near[k] = v; } } } };
  for (let i = 0; i < nS * 6; i += 6) if (SG[i + 5] < 2) SD(SG[i], SG[i + 1], SG[i + 2], SG[i + 3], 0, 0);
  for (const [t, f] of F.LINES) if (t < 2) for (let i = 0; i + 3 < f.length; i += 2) SD(f[i] * S, f[i + 1] * S, f[i + 2] * S, f[i + 3] * S, 0, 0);
  for (const q of hedges) SD(q.ax, q.ay, q.bx, q.by, 0, 0);
  for (const r of roads) if (r.code < 5) { let run = 0; for (let i = 1; i < r.pts.length; i++) { const a = r.pts[i - 1], b = r.pts[i], L = Math.hypot(b.x - a.x, b.y - a.y); SD(a.x, a.y, b.x, b.y, r.hw, 1); if (r.code <= 3 && !r.foot && !(r.fl & (16 | c.ROUND)) && r !== STATIC.loop && L > 30) for (const sd of [-1, 1]) { const n = Math.max(1, Math.round(L / 210)), ox = -(b.y - a.y) / L * (r.hw + 36) * sd, oy = (b.x - a.x) / L * (r.hw + 36) * sd; for (let k = 0; k < n; k++) { if (hash(Math.floor((run + L * (k + 0.5) / n) / 420) + r.pts.length * 3, sd + 5) > 0.86) continue; const u = k ? k / n : Math.min(0.4, i === 1 ? 70 / L : 0), v = k < n - 1 ? (k + 1) / n : 1 - (i === r.pts.length - 1 ? Math.min(0.4, 70 / L) : 0); SD(lerp(a.x, b.x, u) + ox, lerp(a.y, b.y, u) + oy, lerp(a.x, b.x, v) + ox, lerp(a.y, b.y, v) + oy, 0, 0); } } run += L; } }
  // which lengths of hedge are in which square of the map
  SG = SG.slice(0, nS * 6); const first = new Int32Array(NX * NY + 1), inSq = new Int32Array(nS), sq = i => clamp(Math.floor(((SG[i] + SG[i + 2]) / 2 - TX0) / CHUNK), 0, NX - 1) * NY + clamp(Math.floor(((SG[i + 1] + SG[i + 3]) / 2 - TY0) / CHUNK), 0, NY - 1); for (let i = 0; i < nS; i++) first[sq(i * 6) + 1]++; for (let i = 0; i < NX * NY; i++) first[i + 1] += first[i]; { const a = first.slice(); for (let i = 0; i < nS; i++) inSq[a[sq(i * 6)]++] = i * 6; }
  const segs = k => { const s = (k >> 8) * NY + (k & 255), l = []; for (let i = first[s]; i < first[s + 1]; i++) { const o = inSq[i], f = Math.floor(SG[o + 5]); l.push({ ax: SG[o], ay: SG[o + 1], bx: SG[o + 2], by: SG[o + 3], u: SG[o + 4], t: f & 3, g: f >> 2 & 3, thin: f > 15, id: SG[o + 5] - f }); } return l; };
  const t2 = performance.now();

  // ---- the book of fields: two dots each (what it is; its colour)
  const BK = new Uint8Array(256 * 512 * 4), rgb = new Uint8Array(65536 * 3), hx = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const note = (id, t, tone, a, s) => { const l = COL[t], q = hx(l[Math.floor(s * l.length) % l.length]), k = 0.9 + tone * 0.2, wa = (((tone * 7.3) % 1) - 0.5) * 0.1, v = [q[0] * k * (1 + wa), q[1] * k, q[2] * k * (1 - wa)];
    const u = id * 4, w = (65536 + id) * 4; BK[u] = t * 16; BK[u + 1] = tone * 255; BK[u + 2] = a / PI * 255; BK[u + 3] = s * 255; for (let i = 0; i < 3; i++) { BK[w + i] = clamp(v[i], 0, 255); rgb[id * 3 + i] = BK[w + i]; } BK[w + 3] = 255; };
  info.forEach((f, i) => note(i + 1, f.t, f.tone, f.a, f.s)); for (const k in KIND) note(LAND0 + +k, KIND[k], +k === 6 ? 0.9 : 0.4 + (+k % 3) * 0.2, 0, 0.3); note(LAND0 + 14, CROP.mud, 0.5, 0, 0.3); note(0, CROP.lawn, 0.5, 0, 0.3);
  const tex = (d, w, h, f, lin) => { const t = new THREE.DataTexture(d, w, h, f); t.minFilter = t.magFilter = lin ? THREE.LinearFilter : THREE.NearestFilter; t.generateMipmaps = false; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
  const labT = tex(new Uint8Array(lab.buffer), W, H, THREE.RGFormat, false), nearT = tex(near, W, H, THREE.RGFormat, true), bookT = tex(BK, 256, 512, THREE.RGBAFormat, false);
  // a bit of noise to break things up: four sizes of it, repeating
  const nz = (() => { const n = 256, d = new Uint8Array(n * n * 4), v = (x, y, p, s) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g), h = (q, r) => hash((q % p + p) % p + s * 71, (r % p + p) % p + s * 13); return lerp(lerp(h(i, j), h(i + 1, j), a), lerp(h(i, j + 1), h(i + 1, j + 1), a), b); };
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = (j * n + i) * 4, u = i / n, w = j / n; d[o] = 255 * (v(u * 8, w * 8, 8, 1) * 0.55 + v(u * 16, w * 16, 16, 2) * 0.3 + v(u * 32, w * 32, 32, 3) * 0.15); d[o + 1] = 255 * (v(u * 32, w * 32, 32, 4) * 0.6 + v(u * 64, w * 64, 64, 5) * 0.4); d[o + 2] = 255 * v(u * 64, w * 64, 64, 6); d[o + 3] = 255 * (v(u * 128, w * 128, 128, 7) * 0.6 + hash(i, j + 400) * 0.4); }
    const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; })();

  // ---- the drawing of it. fields(p, px, n): the colour of the ground at p, px: how big a dot on the screen is there, n: pushed about by furrows
  const U = { uFLab: { value: labT }, uFNear: { value: nearT }, uFBook: { value: bookT }, uFNz: { value: nz }, uFBox: { value: new THREE.Vector4(TX0, TY0, 1 / C, 0) }, uFSize: { value: new THREE.Vector2(W, H) }, uFPh: { value: photo.grass }, uFLo: { value: photoLo.grass }, uFTar: { value: photo.tarmac || photo.grass }, uFTarLo: { value: photoLo.tarmac || photoLo.grass } };
  const GLSL = `
    uniform sampler2D uFLab, uFNear, uFBook, uFNz, uFPh, uFLo, uFTar, uFTarLo; uniform vec4 uFBox; uniform vec2 uFSize;
    vec2 fLab(ivec2 i) { return texelFetch(uFLab, clamp(i, ivec2(0), ivec2(uFSize) - 1), 0).rg; }
    float fRow(float s, float per, float px) { return cos(s * 6.2832 / per) * (1.0 - smoothstep(per * 0.1, per * 0.3, px)); }
    // near 1 and right in what it averages: a photo without its own colour
    vec3 fGrain(sampler2D t, sampler2D lo, vec2 u, float b) { return texture2D(t, u, b).rgb / textureLod(lo, vec2(0.5), 7.0).rgb; }
    vec3 fields(vec2 p, float px, out vec2 push) {
      push = vec2(0.0); vec4 n1 = texture2D(uFNz, p / 5200.0), n2 = texture2D(uFNz, p.yx / 760.0 + 0.37); vec2 wv = (n2.rg - 0.5) * 30.0 * (1.0 - smoothstep(20.0, 60.0, px));
      vec2 g = (p + wv - uFBox.xy) * uFBox.z - 0.5, f = fract(g); ivec2 i = ivec2(floor(g)); vec2 a = fLab(i), b = fLab(i + ivec2(1, 0)), c = fLab(i + ivec2(0, 1)), d = fLab(i + ivec2(1, 1));
      float wa = (1.0 - f.x) * (1.0 - f.y), wb = f.x * (1.0 - f.y), wc = (1.0 - f.x) * f.y, wd = f.x * f.y, A = wa + (b == a ? wb : 0.0) + (c == a ? wc : 0.0) + (d == a ? wd : 0.0), B = wb + (c == b ? wc : 0.0) + (d == b ? wd : 0.0), D = wc + (d == c ? wd : 0.0);
      vec2 id = a; float w = A; if (B > w) { id = b; w = B; } if (D > w) { id = c; w = D; } if (wd > w) id = d;
      ivec2 q = ivec2(id * 255.0 + 0.5); vec4 k = texelFetch(uFBook, q, 0); vec3 col = texelFetch(uFBook, q + ivec2(0, 256), 0).rgb; col = pow(col, vec3(2.2)) * vec3(0.53, 0.6, 0.5); int t = int(k.r * 15.94);
      vec2 nr = texture2D(uFNear, (p - uFBox.xy) * uFBox.z / uFSize).rg; float e = nr.r * 110.0, fine = 1.0 - smoothstep(3.0, 14.0, px);
      vec3 gr = fGrain(uFPh, uFLo, p / 58.0, 0.0), g2 = fGrain(uFPh, uFLo, p.yx / 47.0 + 0.3, 1.0); gr = mix(gr, g2, smoothstep(0.35, 0.65, n2.r)); float an = k.b * 3.1416; vec2 dr = vec2(-sin(an), cos(an)); float s = dot(p, dr) + (n1.g - 0.5) * 60.0, hd = 1.0 - smoothstep(34.0, 44.0, e); s = mix(s, e, step(0.5, hd)); vec2 rd = dr;
      float big = n1.r * 0.6 + n2.r * 0.4;
      if (t == 3 || t == 5 || t == 15) {          // ploughed, potatoes, young corn: earth, in ridges
        float per = t == 3 ? 8.5 : t == 5 ? 17.0 : 7.0, r = fRow(s, per, px), r2 = sin(s * 6.2832 / per) * (1.0 - smoothstep(per * 0.1, per * 0.28, px)); vec3 dirt = vec3(0.118, 0.074, 0.043) * (0.75 + 0.5 * big) * (0.8 + 0.4 * n2.a * fine + 0.2 * (1.0 - fine)), gn = dirt;
        dirt *= mix(vec3(1.0), fGrain(uFTar, uFTarLo, p / 40.0, 0.0), 0.7);
        if (t == 3) col = dirt * (1.0 + 0.3 * r); else { float lf = t == 5 ? smoothstep(-0.35, 0.25, r + (n2.b - 0.5) * 1.6 * fine + 0.05) : smoothstep(0.1, 0.6, r + (n2.a - 0.5) * fine); float fl = smoothstep(per * 0.1, per * 0.28, px); lf = mix(lf, 0.72, fl); col = mix(dirt, col * mix(vec3(1.0), gr, 0.9) * (0.85 + 0.35 * big), lf); if (t == 5) col += vec3(0.5, 0.45, 0.5) * step(0.965, n2.a * lf) * 0.7 * fine * (1.0 - smoothstep(1.0, 3.0, px)); }
        push = rd * r2 * (t == 15 ? 0.25 : 0.62) * (1.0 - hd);
      } else if (t == 2 || t == 4) {              // stubble and barley: straw, in lines, with the wheel marks of the sprayer through it
        float r = fRow(s, t == 2 ? 6.0 : 4.6, px), tr = abs(mod(s, 220.0) - 110.0), tl = 1.0 - smoothstep(2.0, 5.0 + px, abs(tr - 9.0)); col *= mix(vec3(1.0), gr * vec3(1.02, 0.95, 0.95), 0.55) * (0.84 + 0.34 * big); col *= 1.0 + 0.2 * r; if (t == 2) { col = mix(col, vec3(0.13, 0.19, 0.055), 0.35 * smoothstep(0.45, 0.7, n2.r)); col *= 1.0 + 0.1 * fRow(s, 130.0, px); } else { col *= 1.0 - 0.45 * tl * (1.0 - hd) * (1.0 - smoothstep(6.0, 22.0, px)); col *= 0.93 + 0.14 * n2.g; }
        push = rd * r * 0.12;
      } else if (t == 13 || t == 14) {            // yards and mud
        col *= mix(vec3(1.0), fGrain(uFTar, uFTarLo, p / 90.0, 0.0), 0.85) * (0.8 + 0.4 * big);
      } else {                                    // grass, of one sort or another
        vec3 G = mix(vec3(1.0), gr, t == 10 ? 0.7 : 0.88) * (0.8 + 0.4 * big); col *= G;
        if (t == 0) { float cl = smoothstep(0.56, 0.7, n2.g * 0.6 + n1.b * 0.4); col = mix(col, col * vec3(0.72, 0.86, 0.62), cl * 0.6); col = mix(col, col * vec3(1.35, 1.12, 0.95), smoothstep(0.58, 0.8, n1.g) * 0.55); }
        else if (t == 1) col *= 1.0 + 0.075 * fRow(s, 118.0, px);
        else if (t == 9) col *= 1.0 + 0.03 * fRow(s, 64.0, px);
        else if (t == 6) { float cl = smoothstep(0.5, 0.6, texture2D(uFNz, p / 410.0).b * 0.55 + n2.b * 0.25 + n1.r * 0.25); col = mix(col, vec3(0.075, 0.088, 0.03) * (0.7 + 0.6 * n2.a), cl * 0.75 * (0.4 + 0.6 * fine)); }
        else if (t == 8) { col = mix(col, vec3(0.36, 0.30, 0.13), 0.35 * smoothstep(0.4, 0.7, n2.r)); col += vec3(0.22, 0.17, 0.02) * step(0.86, n2.a) * fine; }
        else if (t == 7 || t == 11 || t == 12) { vec3 he = t == 12 ? vec3(0.09, 0.062, 0.035) : vec3(0.125, 0.066, 0.075), ta = vec3(0.26, 0.205, 0.095); col = mix(col, he * (0.7 + 0.7 * n2.g), 0.85 * smoothstep(0.42, 0.6, n1.g * 0.5 + n2.r * 0.5)); col = mix(col, ta, 0.55 * smoothstep(0.5, 0.72, n1.b * 0.55 + n2.g * 0.45)); if (t != 12) col = mix(col, vec3(0.42, 0.29, 0.02), 0.7 * smoothstep(0.66, 0.78, n2.b * 0.4 + n1.g * 0.6) * (0.5 + 0.5 * step(0.5, n2.a))); col = mix(col, vec3(0.18), 0.6 * smoothstep(0.74, 0.8, n2.g * 0.7 + n1.a * 0.3) * fine); }
        else if (t == 10) col = mix(col, vec3(0.105, 0.062, 0.028) * (0.6 + 0.8 * n2.a), 0.65 * smoothstep(0.35, 0.6, n2.g));
      }
      // rank grass along the hedge, and the dark under it. (Far off, that's all of the hedge there is)
      float hw = 11.0 + px * 0.55; vec3 rank = vec3(0.075, 0.098, 0.028) * mix(vec3(1.0), gr, 0.8) * (0.8 + 0.5 * n2.g); col = mix(col, rank, 0.72 * (1.0 - smoothstep(16.0, 32.0 + 14.0 * n2.r, e)) * (t == 13 ? 0.2 : 1.0));
      col = mix(col, vec3(0.022, 0.032, 0.011), (1.0 - smoothstep(hw * 0.55, hw * 1.15, e)) * 0.9 * min(1.0, 26.0 / hw));
      return col;
    }`;
  const material = far => { const m = new THREE.MeshLambertMaterial({ color: '#ffffff', polygonOffset: true, polygonOffsetFactor: far ? 1 : -0.5, polygonOffsetUnits: far ? 6 : -1 }); m.userData.fields = true; if (!far) once(m); m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U, m.userData.uni); sh.vertexShader = 'varying vec2 vWP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWP = position.xz;');
      sh.fragmentShader = 'varying vec2 vWP;\n' + (m.userData.head || '') + GLSL + '\n' + sh.fragmentShader.replace('#include <color_fragment>', `${m.userData.first || ''}
        vec2 fPush, fP = vWP; float fPx = max(length(dFdx(vWP)), length(dFdy(vWP))); ${m.userData.where || ''} vec3 fCol = fields(fP, fPx, fPush); ${m.userData.last || ''} diffuseColor.rgb = fCol;`).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = normalize(normal + (viewMatrix * vec4(fPush.x, 0.0, fPush.y, 0.0)).xyz);'); }; m.customProgramCacheKey = () => 'fields' + (far ? 'Far' : ''); return m; };

  // ---- the valley from above, two dots of the ground to one of the picture. Everything that isn't a field is painted on top of this in game/stream.js
  function picture() { const w = W >> 1, h = H >> 1, im = new ImageData(w, h), d = im.data; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let r = 0, g = 0, b = 0, e = 255; for (const k of [(j * 2 * W + i * 2), (j * 2 * W + i * 2 + 1), (j * 2 + 1) * W + i * 2, (j * 2 + 1) * W + i * 2 + 1]) { const q = lab[k] * 3; r += rgb[q]; g += rgb[q + 1]; b += rgb[q + 2]; if (near[k * 2] < e) e = near[k * 2]; } const s = e < 70 ? 0.125 : e < 110 ? 0.17 : 0.205, o = (j * w + i) * 4; d[o] = r * s * 0.93; d[o + 1] = g * s * 0.965; d[o + 2] = b * s * 0.9; d[o + 3] = 255; } return im; }
  const idAt = (x, y) => { const k = cell(x, y); return k < 0 ? 0 : lab[k]; }, tAt = id => BK[id * 4] >> 4, col = new THREE.Color();
  return { C, W, H, info, segs, lab, hedges: SG, get lengths() { return nS; }, idAt, kindAt: (x, y) => tAt(idAt(x, y)), rowsAt: (x, y) => BK[idAt(x, y) * 4 + 2] / 255 * PI, edgeAt: (x, y) => { const k = cell(x, y); return k < 0 ? 110 : near[k * 2] / 2.3; }, roadAt: (x, y) => { const k = cell(x, y); return k < 0 ? 0 : near[k * 2 + 1]; },
    colAt: (x, y) => { const i = idAt(x, y) * 3; return col.setRGB(rgb[i] / 255, rgb[i + 1] / 255, rgb[i + 2] / 255, THREE.SRGBColorSpace); }, material, U, noise: nz, picture, ms: [t1 - t0, t2 - t1, performance.now() - t2].map(Math.round) };
}
