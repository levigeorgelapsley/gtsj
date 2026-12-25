// The shapes of people: a head with a face in it, hands with fingers, and clothes that hang off whoever's wearing them. In metres, feet at
// y = 0, facing +x, his right hand side +z, about 1.754 m tall (real/people.js makes them taller or shorter). q: how near they are, 0 close
// up, 1 across the street, 2 down the road. Everything is a grid of points bent into shape, with up to four bones to a point.
import { TILE, SHEET_H } from '../people/sheet.js';
import { lin } from '../people/bodies.js';
import { LAY, TILE_M, FACE_A, FACE_H } from './people-cloth.js';

const TAU = Math.PI * 2, PI = Math.PI, abs = Math.abs, sin = Math.sin, cos = Math.cos, min = Math.min, max = Math.max, mix = (a, b, t) => a + (b - a) * t, pw = (v, e) => v < 0 ? -Math.pow(-v, e) : Math.pow(v, e);
export const sm = (a, b, x) => { x = (x - a) / (b - a); x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); };

// The bones. The first fourteen are the same ones, in the same order, as people/bodies.js has
export const B = { PEL: 0, CHEST: 1, HEAD: 2, ARL: 3, ARR: 4, FOL: 5, FOR: 6, THL: 7, THR: 8, SHL: 9, SHR: 10, FTL: 11, FTR: 12, PROP: 13, ABD: 14, NECK: 15, CLL: 16, CLR: 17, HAL: 18, HAR: 19, FIL: 20, FIR: 21, FJL: 22, FJR: 23, TML: 24, TMR: 25, TOL: 26, TOR: 27, JAW: 28, LDL: 29, LDR: 30, BROW: 31, SKF: 32, SKB: 33 };
export const NB = 34;
export const PARENT = [-1, 14, 15, 16, 17, 3, 4, 0, 0, 7, 8, 9, 10, 19, 0, 1, 1, 1, 5, 6, 18, 19, 20, 21, 18, 19, 11, 12, 2, 2, 2, 2, 0, 0];
export const ORDER = [0, 14, 1, 15, 2, 16, 17, 3, 4, 5, 6, 18, 19, 20, 21, 22, 23, 24, 25, 7, 8, 9, 10, 11, 12, 26, 27, 32, 33, 13, 28, 29, 30, 31];   // (parents first; the face last, and only for those near enough to see it)
const HY = 1.518, EYE = { a: .43, h: .118 };
// where each joint is, for a body with shoulders and hips like K's
export function pivots(K) {
  const s = .174 * mix(1, K.sh ?? 1, .9), h = mix(1, K.hip ?? 1, .6), w = s + .014;
  return [[0, .95, 0], [-.012, 1.18, 0], [-.012, 1.545, 0], [-.006, 1.408, -s], [-.006, 1.408, s], [0, 1.128, -w], [0, 1.128, w], [0, .915, -.088 * h], [0, .915, .088 * h], [.004, .5, -.094 * h], [.004, .5, .094 * h], [-.018, .082, -.097 * h], [-.018, .082, .097 * h], [.022, .795, w + .006],
    [-.006, 1.05, 0], [-.024, 1.475, 0], [-.012, 1.43, -.03], [-.012, 1.43, .03], [.004, .878, -w - .008], [.004, .878, w + .008], [.012, .793, -w - .008], [.012, .793, w + .008], [.016, .755, -w - .005], [.016, .755, w + .005], [.026, .862, -w - .004], [.026, .862, w + .004], [.1, .03, -.1 * h], [.1, .03, .1 * h],
    [.004, HY + .078, 0], [.0575, HY + EYE.h, -.0325], [.0575, HY + EYE.h, .0325], [.07, HY + .14, 0], [.02, .93, 0], [-.02, .93, 0]];
}

// ---------------------------------------------------------------- the clay
const MV = 15000, MI = 78000;
const v = { x: 0, y: 0, z: 0, u: 0, w: 0, d: NaN, e: 0, s: 1, k: 0, r: 1, g: 1, b: 1, n: 0, b0: 0, b1: 0, b2: 0, b3: 0, w0: 1, w1: 0, w2: 0, w3: 0 };
const one = b => { v.b0 = b; v.w0 = 1; v.w1 = v.w2 = v.w3 = 0; }, two = (a, b, t) => { v.b0 = a; v.b1 = b; v.w0 = 1 - t; v.w1 = t; v.w2 = v.w3 = 0; }, three = (a, b, c, t, r) => { v.b0 = a; v.b1 = b; v.b2 = c; v.w1 = t; v.w2 = r; v.w0 = 1 - t - r; v.w3 = 0; };
export class Cast {
  constructor() {
    this.p = new Float32Array(MV * 3); this.nn = new Float32Array(MV * 3); this.n = new Int8Array(MV * 4); this.t = new Float32Array(MV * 2); this.c = new Uint8Array(MV * 4); this.d = new Float32Array(MV * 2); this.bi = new Uint8Array(MV * 4); this.bw = new Uint8Array(MV * 4); this.m = new Uint8Array(MV * 4); this.i = new Uint32Array(MI); this.begin();
  }
  begin() { this.nv = this.ni = 0; this.mat(0); this.tint([1, 1, 1]); this.art(); return this; }
  // what it's made of. kind: 0 cloth, 1 skin, 2 hair, 3 smooth (leather, rubber, metal), 4 a face, 5 an eye. fold: how creased, down (drape) or across
  mat(layer, kind = 0, rough = .9, fold = 0, down = 0) { this.L = layer; this.K = kind; this.R = rough; this.F = fold; this.Dn = down; return this; }
  tint(c, k = 1) { this.T0 = c[0] * k; this.T1 = c[1] * k; this.T2 = c[2] * k; return this; }
  art(name) { this.A = name ? TILE[name] : null; return this; }
  // a sheet of nu by nv squares. f(a, b, i, j) says where each corner is (in v). o.in: a point inside it. o.wide, o.long: its size for the weave
  grid(nu, nv, f, o = {}) {
    const m = nu + 1, base = this.nv, N = m * (nv + 1), P = this.p, A = this.A || TILE.plain, plain = !this.A; if (base + N > MV || this.ni + nu * nv * 6 > MI) return this;
    let cx = 0, cy = 0, cz = 0;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const k = base + j * m + i, a = i / nu, b = j / nv; v.d = NaN; v.e = 0; v.s = 1; v.r = v.g = v.b = 1; v.n = this.F; v.u = a; v.w = b; f(a, b, i, j);
      P[k * 3] = v.x; P[k * 3 + 1] = v.y; P[k * 3 + 2] = v.z; cx += v.x; cy += v.y; cz += v.z;
      if (plain) { this.t[k * 2] = (A[0] + 32) / 1024; this.t[k * 2 + 1] = 1 - (A[1] + 32) / SHEET_H; } else { this.t[k * 2] = (A[0] + 1.5 + (A[2] - 3) * v.u) / 1024; this.t[k * 2 + 1] = 1 - (A[1] + 1.5 + (A[3] - 3) * min(1, max(0, v.w))) / SHEET_H; }
      const c = k * 4, q = x => x <= 0 ? 0 : min(255, Math.sqrt(x * .5) * 255); this.c[c] = q(this.T0 * v.r); this.c[c + 1] = q(this.T1 * v.g); this.c[c + 2] = q(this.T2 * v.b); this.c[c + 3] = max(0, min(1, v.s)) * 255;
      this.d[k * 2] = v.d; this.d[k * 2 + 1] = v.e; this.bi[c] = v.b0; this.bi[c + 1] = v.b1; this.bi[c + 2] = v.b2; this.bi[c + 3] = v.b3; const W = 255 / (v.w0 + v.w1 + v.w2 + v.w3); this.bw[c + 1] = v.w1 * W; this.bw[c + 2] = v.w2 * W; this.bw[c + 3] = v.w3 * W; this.bw[c] = 255 - this.bw[c + 1] - this.bw[c + 2] - this.bw[c + 3];
      this.m[c] = this.L + (this.Dn ? 32 : 0); this.m[c + 1] = this.K; this.m[c + 2] = this.R * 255; this.m[c + 3] = max(0, min(1, v.n)) * 255;
    }
    // how the weave lies on it: so many metres round and so many along
    if (isNaN(this.d[base * 2])) {
      let wide = o.wide || 0, long = o.long || 0, r = (nv >> 1) * m + base, c = base + (nu >> 2); if (!wide) for (let i = 0; i < nu; i++) wide += Math.hypot(P[(r + i) * 3] - P[(r + i + 1) * 3], P[(r + i) * 3 + 1] - P[(r + i + 1) * 3 + 1], P[(r + i) * 3 + 2] - P[(r + i + 1) * 3 + 2]); if (!long) for (let j = 0; j < nv; j++) { const k = c + j * m; long += Math.hypot(P[k * 3] - P[(k + m) * 3], P[k * 3 + 1] - P[(k + m) * 3 + 1], P[k * 3 + 2] - P[(k + m) * 3 + 2]); }
      const T = TILE_M[this.L], W = max(1, Math.round(wide / T)) * T, off = (base % 97) * .013; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const k = base + j * m + i; this.d[k * 2] = i / nu * W; this.d[k * 2 + 1] = j / nv * long + off; }
    }
    // which way it's facing
    const G = this.nn; G.fill(0, base * 3, (base + N) * 3); cx /= N; cy /= N; cz /= N; if (o.in) [cx, cy, cz] = o.in; let sum = 0;
    const tri = (a, b, c) => { const ax = P[a * 3], ay = P[a * 3 + 1], az = P[a * 3 + 2], ux = P[b * 3] - ax, uy = P[b * 3 + 1] - ay, uz = P[b * 3 + 2] - az, wx = P[c * 3] - ax, wy = P[c * 3 + 1] - ay, wz = P[c * 3 + 2] - az, x = uy * wz - uz * wy, y = uz * wx - ux * wz, z = ux * wy - uy * wx; if (x * x + y * y + z * z < 1e-16) return; sum += x * (ax - cx) + y * (ay - cy) + z * (az - cz); for (const q of [a, b, c]) { G[q * 3] += x; G[q * 3 + 1] += y; G[q * 3 + 2] += z; } this.i[this.ni++] = a; this.i[this.ni++] = b; this.i[this.ni++] = c; };
    const i0 = this.ni; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { if (o.hole && o.hole(i, j)) continue; const a = base + j * m + i; tri(a, a + 1, a + m); tri(a + 1, a + m + 1, a + m); }
    const near = (a, b) => abs(P[a * 3] - P[b * 3]) + abs(P[a * 3 + 1] - P[b * 3 + 1]) + abs(P[a * 3 + 2] - P[b * 3 + 2]) < 1e-5;
    for (let j = 0; j <= nv; j++) { const a = base + j * m, b = a + nu; if (near(a, a + (nu >> 1)) && near(a, a + (nu >> 2))) { let x = 0, y = 0, z = 0; for (let i = 0; i <= nu; i++) { x += G[(a + i) * 3]; y += G[(a + i) * 3 + 1]; z += G[(a + i) * 3 + 2]; } for (let i = 0; i <= nu; i++) { G[(a + i) * 3] = x; G[(a + i) * 3 + 1] = y; G[(a + i) * 3 + 2] = z; } } else if (near(a, b)) for (let d = 0; d < 3; d++) G[a * 3 + d] = G[b * 3 + d] = G[a * 3 + d] + G[b * 3 + d]; }
    let sg = sum < 0 ? -1 : 1; if (o.flip) sg = -sg; if (sg < 0) for (let k = i0; k < this.ni; k += 3) { const t = this.i[k + 1]; this.i[k + 1] = this.i[k + 2]; this.i[k + 2] = t; }
    for (let k = base; k < base + N; k++) { const x = G[k * 3], y = G[k * 3 + 1], z = G[k * 3 + 2], l = 127 * sg / (Math.hypot(x, y, z) || 1); this.n[k * 4] = x * l; this.n[k * 4 + 1] = y * l; this.n[k * 4 + 2] = z * l; }
    this.nv += N; return this;
  }
  // a tube through rings [x, y, z, a, b, shade], a and b its half widths along A and Z. bone: a number, or fn(y, th, k)
  tube(R, n, bone, o = {}) {
    const A = o.A || [1, 0, 0], Z = o.B || [0, 0, 1], e = o.e || 1; let Y0 = 0; for (const r of R) Y0 += abs(r[1] - R[0][1]);
    return this.grid(n, R.length - 1, (a, b, i, j) => { const r = R[j], th = (a - .5) * TAU, c = pw(cos(th), e) * r[3], s = pw(sin(th), e) * r[4]; v.x = r[0] + A[0] * c + Z[0] * s; v.y = r[1] + A[1] * c + Z[1] * s; v.z = r[2] + A[2] * c + Z[2] * s; v.s = r[5] ?? 1; v.u = 1 - a; if (typeof bone === 'number') one(bone); else bone(v.y, th, j); if (o.f) o.f(th, j); }, o);
  }
  ball(x, y, z, a, b, c, bone, nu = 8, nv = 5, o) { return this.grid(nu, nv, (p, q) => { const t = q * PI, r = sin(t), th = (p - .5) * TAU; v.x = x + cos(th) * r * a; v.y = y + cos(t) * b; v.z = z + sin(th) * r * c; one(bone); if (o) o(); }); }
  box(x, y, z, a, b, c, bone, turn) { a /= 2; b /= 2; c /= 2; const t = turn || 0, C = cos(t), S = sin(t); const F = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]; for (const [i, j, k] of F) this.grid(1, 1, (p, q) => { const s = p * 2 - 1, r = 1 - q * 2, X = i ? i * a : j ? s * a : s * a * k, Y = j ? j * b : r * b, Z = k ? k * c : j ? r * c : -s * c * i; v.x = x + X * C - Y * S; v.y = y + X * S + Y * C; v.z = z + Z; one(bone); }, { in: [x, y, z] }); return this; }
}

// a curve through a few numbers, looked up quickly: rows of [y, a, b, ...], y going either way
function table(rows) {
  const n = 160, w = rows[0].length - 1, up = rows[rows.length - 1][0] > rows[0][0], R = up ? rows : rows.slice().reverse(), lo = R[0][0], hi = R[R.length - 1][0], D = new Float32Array((n + 1) * w); let k = 0;
  for (let i = 0; i <= n; i++) { const y = lo + (hi - lo) * i / n; while (k + 2 < R.length && R[k + 1][0] < y) k++; const a = R[max(0, k - 1)], b = R[k], c = R[k + 1], d = R[min(R.length - 1, k + 2)], h = c[0] - b[0], t = (y - b[0]) / h; for (let q = 1; q <= w; q++) { const m0 = (c[q] - a[q]) / ((c[0] - a[0]) || h) * h, m1 = (d[q] - b[q]) / ((d[0] - b[0]) || h) * h, t2 = t * t, t3 = t2 * t; D[i * w + q - 1] = (2 * t3 - 3 * t2 + 1) * b[q] + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * c[q] + (t3 - t2) * m1; } }
  return (y, q) => { let f = (y - lo) / (hi - lo) * n; f = f < 0 ? 0 : f > n - .001 ? n - .001 : f; const i = f | 0; f -= i; return D[i * w + q] * (1 - f) + D[(i + 1) * w + q] * f; };
}

// ---------------------------------------------------------------- the head
// height over the chin: front, back, half width
const SKULL = table([[-.012, .03, -.02, .012], [-.004, .056, .012, .028], [.004, .067, .036, .037], [.014, .0735, .052, .0445], [.03, .0775, .064, .0525], [.05, .0785, .074, .0595], [.07, .0785, .082, .0645], [.09, .079, .088, .068], [.11, .0795, .094, .0705], [.13, .083, .098, .073], [.15, .0855, .1, .0752], [.17, .0835, .099, .075], [.19, .0755, .092, .0695], [.206, .061, .077, .0585], [.219, .041, .055, .0415], [.228, .02, .03, .022], [.232, 0, 0, 0]]);
const H1 = { x: 0, y: 0, z: 0 };
function faceOf(K) {   // the lumps that make it whose it is: [angle, height, how wide, how tall, how far out]
  const F = K.f, o = F.age, m = F.male, L = [];
  const g = (a, h, sa, shh, k) => L.push([a, h, 1 / sa, 1 / shh, k]);
  g(.43, .119, .2, .0135, -.0098); g(.3, .137, .28, .0075, .0012 + .0034 * m + F.brow * .002); g(0, .125, .12, .012, -.0035);
  g(0, .0562, .19, .0042, .0036 + F.lip * .0022); g(0, .0437, .17, .0046, .0042 + F.lip * .0024); g(0, .05, .27, .0022, -.0032); g(.31, .0495, .07, .007, -.0032); g(0, .0325, .2, .0055, -.0042);
  g(0, .012, .2, .012, .0055 + F.chin * .005); g(.14, .009, .12, .01, m * .0016); g(.86, .096, .28, .017, .0046 + F.cheek * .003); g(.85, .056, .26, .02, F.fat * .011 - F.lean * .0065); g(1.02, .15, .22, .02, -.0025 - F.lean * .002);
  g(1.28, .03, .3, .02, .0015 + m * .0026 + F.jaw * .0032); g(.7, .012, .2, .013, o * .0062 + F.fat * .004); g(.25, .005, .3, .012, F.fat * .009); g(.43, .1035, .14, .0045, o * .0028); g(.43, .0965, .16, .004, -o * .0018); g(.2, .066, .1, .012, .0012);
  return L;
}
const NOSE = table([[.07, 0, .1], [.0735, .0025, .1], [.0765, .0092, .088], [.0795, .016, .092], [.083, .0205, .098], [.0875, .0222, .094], [.0925, .0202, .084], [.1, .0152, .074], [.11, .0095, .072], [.12, .0052, .07], [.13, .002, .09], [.138, 0, .1]]);
function skin(K, L, th, h, grow) {   // a point on it, into H1
  const F = K.f, a = abs(th), c = cos(th), s = sin(th), pr = sq && h > .155 ? 1 - .1 * sm(.155, .2, h) : 1, f = SKULL(h, 0) * pr, b = SKULL(h, 1) * pr, w = SKULL(h, 2) * pr * (1 + F.wide * .06 + F.fat * .07 * sm(.12, .02, h)); let d = grow, X = 0;
  if (a < 1.9 && h < .175) { for (let i = 0; i < L.length; i++) { const q = L[i], u = (a - q[0]) * q[2], t = (h - q[1]) * q[3], e = u * u + t * t; if (e < 7) d += q[4] * Math.exp(-e); }
    if (o9 && a > .2 && a < .5 && h > .03 && h < .088) { const t = (h - .088) / -.045, m = a - (.21 + .2 * Math.sqrt(max(0, t))); d += o9 * sm(.03, .045, h) * sm(.088, .076, h) * (-.0011 * Math.exp(-m * m * 260) + .0021 * Math.exp(-(m - .1) * (m - .1) * 120)); }
    if (a < .5 && h > .07 && h < .138) { const n = NOSE(h, 0) * (1 + F.nose * .28), W = NOSE(h, 1) * (1 + F.noseW * .3), u = a / W; X = n * Math.exp(-u * u); const y = (h - .0835) / .0062, z = (a - .17 - F.noseW * .025) / .066; d += .0066 * (1 + F.noseW * .4) * Math.exp(-y * y - z * z); } }
  H1.x = (c >= 0 ? pw(c, .84) * f : pw(c, .92) * b) + c * d + X; H1.z = pw(s, mix(.97, .92, sm(.05, .13, h))) * w + s * d; H1.y = HY + (pr < 1 ? .155 + (h - .155) * .62 : h); return H1;
}
let o9 = 0, sq = 0;
const JAWW = (a, h) => { const r = sm(1.5, .75, a), t = h > .05 ? sm(.078, .05, h) * .5 : 1; return (h > .05 ? t * sm(.1, .37, a) * .62 : mix(1, .31, sm(.12, .37, a) * sm(.018, .05, h))) * r * sm(.09, .05, h * .9); };
const COLS0 = [0, .06, .12, .18, .24, .3, .36, .42, .48, .55, .63, .72, .82, .94, 1.08, 1.24, 1.42, 1.62, 1.85, 2.1, 2.4, 2.75, PI], COLS1 = [0, .1, .2, .31, .43, .58, .8, 1.1, 1.5, 2, 2.55, PI], COLS2 = [0, .22, .5, .95, 1.5, 2.2, PI];
const ROWS0 = [-.012, -.004, .004, .012, .02, .028, .0345, .0395, .0435, .047, .0498, .0502, .0535, .057, .0605, .065, .0695, .0735, .0765, .0795, .083, .087, .0915, .0965, .102, .1075, .1125, .118, .1235, .129, .1345, .14, .147, .156, .167, .18, .194, .207, .219, .228, .232], ROWS1 = [-.012, 0, .012, .025, .037, .044, .0498, .0502, .056, .064, .072, .078, .085, .093, .102, .111, .119, .127, .136, .148, .165, .187, .208, .224, .232], ROWS2 = [-.012, .008, .03, .05, .068, .085, .105, .122, .14, .17, .205, .232];
export const EYES = EYE;
// which line each cut follows, so the skin under the edge of it can be the colour of the hair: no wigs
const LINE = { set: 'set', recede: 'recede', slick: 'recede', mop: 'fringe', bob: 'fringe', long: 'long', bald: 'bald', comb: 'bald' };
// how thick a beard is at a spot: a moustache that comes down round the mouth, and the rest of it up to the ears
const beardAt = (A, h) => { const lip = Math.hypot(A / .33, (h - .0495) / .0098), top = A < .4 ? .0742 - .0135 * Math.pow(A / .4, 1.7) : mix(.0607, .12, sm(.4, 1.2, A)); return sm(.9, 1.3, lip) * sm(1.52, 1.1, A) * sm(top + .0035, top - (A < .4 ? .004 : .012), h) * (1 - .35 * Math.exp(-A * A * 900) * sm(.058, .064, h)); };
function head(m, K, q, col) {
  const C = q === 0 ? COLS0 : q === 1 ? COLS1 : COLS2, R = q === 0 ? ROWS0 : q === 1 ? ROWS1 : ROWS2, n = C.length - 1, L = faceOf(K), F = K.f, lip = R.indexOf(.0502), hl = HL[LINE[K.hair?.kind] || 'short'], over = c => c.map((v, k) => v / max(.02, col[k])), hc = K.hair && !K.nohair && K.hat !== 'scarf' ? over(K.hair.col.map(v => v * .72)) : null, bc = K.beard && q < 2 ? over(K.beard.col.map(v => v * .8)) : null; o9 = F.age * .9 + F.fat * .35 + .12;
  m.mat(LAY.SKIN, 4, .52, 0).tint(col).art();
  m.grid(n * 2, R.length - 1, (a, b, i, j) => {
    const th = i < n ? -C[n - i] : C[i - n], h = R[j], A = abs(th), p = skin(K, L, th, h, 0); v.x = p.x; v.y = p.y; v.z = p.z; if (h < .05 && h > .03 && A < .35) v.x -= .0005;
    v.d = .5 - th / (2 * FACE_A); v.e = h / FACE_H; v.s = 1 - .3 * Math.exp(-((A - 1.62) ** 2) * 14) * sm(.075, .035, h) - .25 * sm(.008, -.01, h); v.s *= 1 - .35 * Math.exp(-((A - .43) ** 2) * 30 - ((h - .124) ** 2) * 9000);
    if (hc) { const k = sm(hl(A) - .011, hl(A) + .007, h) * .88 * (hl === HL.bald ? sm(BALD(A) + .012, BALD(A) - .012, h) * sm(1.05, 1.3, A) : 1); v.r *= mix(1, hc[0], k); v.g *= mix(1, hc[1], k); v.b *= mix(1, hc[2], k); } if (bc) { const k = beardAt(A, h) * .8; v.r *= mix(1, bc[0], k); v.g *= mix(1, bc[1], k); v.b *= mix(1, bc[2], k); }
    const w = lip > 0 && j === lip && A < .34 ? .31 * sm(.12, .34, A) : lip > 0 && j === lip - 1 && A < .34 ? mix(1, .31, sm(.12, .34, A)) : JAWW(A, h), br = q ? 0 : sm(.125, .137, h) * sm(.168, .145, h) * sm(.95, .6, A); if (h < .125) two(B.HEAD, B.JAW, w); else two(B.HEAD, B.BROW, br);
  }, { in: [0, HY + .12, 0], hole: q ? null : (i, j) => j === lip - 1 && i >= n - 5 && i < n + 5 });   // (his mouth's a hole, for opening)
  if (q < 2) for (const s of [-1, 1]) {   // ears
    const nu = q ? 7 : 14, nv = q ? 2 : 5, e = .84 + F.ear * .09 + F.age * .07; m.mat(LAY.SKIN, 1, .55).tint(col, .96);
    m.grid(nu, nv, (a, b) => {
      const t = a * TAU, r = 1 - b, up = cos(t), fw = sin(t), wd = .0178 * e * (up > 0 ? 1 : 1 + .42 * up), hh = .032 * e, rim = b < .05 ? 0 : b < .3 ? .0065 : b < .55 ? .003 : b < .85 ? -.001 : -.003, X = fw * wd * r - .003 * up, Yp = up * hh * r - (up < 0 ? .002 : 0), out = .009 - X * .36 + rim * (fw > .75 && up < .5 ? .3 : 1) - (b < .05 ? .011 : 0);
      v.x = -.004 + X * .93 - Yp * .16; v.y = HY + .1125 + Yp; v.z = s * (.0705 + F.wide * .004 + out); v.s = b > .5 && b < .95 ? .6 : 1; v.g = v.b = .9; one(B.HEAD);
    }, { in: [0, HY + .1125, s * .06] });
  }
  // eyes: an egg on its side in each socket (the shader paints what's on it), and lids that shut over it. Down the road, only a dark spot
  for (const s of [-1, 1]) {
    const cx = .0575 + F.deep * -.0015, cy = HY + EYE.h, cz = s * .0325, Y = s * .2, cyw = cos(Y), syw = sin(Y), pop = 1 + (F.age > .6 ? -.02 : 0), put = (px, py, pz) => { v.x = cx + px * cyw - pz * syw; v.y = cy + py; v.z = cz + px * syw + pz * cyw; };
    if (q < 2) { m.mat(LAY.FLAT, 5, .1).tint([1, 1, 1]); m.grid(q ? 5 : 10, q ? 4 : 7, (a, b) => { const f = (a - .5) * 2.7, e = (.5 - b) * 2.1, x = cos(e) * cos(f) * .0137, y = sin(e) * .0137, z = cos(e) * sin(f) * .0178; put(x * pop, y * pop, z); v.d = z / .0178 * s; v.e = y / .0137; one(B.HEAD); }, { in: [cx - .02, cy, cz] }); }
    if (q < 2) { const nu = q ? 6 : 12, nv = q ? 2 : 5, open = F.open, g = 1.075 + F.age * .02; m.mat(LAY.SKIN, 1, .5).tint(col, .97);
      for (const top of [1, 0]) m.grid(nu, nv, (a, b) => { const f = (a - .5) * 2.86, k = 1 - Math.pow(abs(a - .5) * 2, 2.2), droop = F.age * .1 * sm(-.2, 1.2, f * s) + .06 * (f * s), e0 = top ? (.36 * open - droop) * k + .02 - .06 * f * s : (-.27 * k) - .06 * f * s + .02, e1 = top ? 1.45 : -1.2, t = max(0, (b * nv - 1) / (nv - 1)), e = mix(e0, e1, t), r = b === 0 ? g - .055 : g + .022 * sin(min(1, t * 2.4) * PI) * (top ? 1 : .8 + F.age); put(cos(e) * cos(f) * .0137 * r, sin(e) * .0137 * r, cos(e) * sin(f) * .0178 * (r * .5 + .52)); const l = b < 1.5 / nv && top; v.r = l ? .1 : .97; v.g = l ? .06 : .91; v.b = l ? .055 : .89; if (F.male < .5 && b < 1.5 / nv && !top) v.r = .6, v.g = v.b = .5; one(top ? s < 0 ? B.LDL : B.LDR : B.HEAD); }, { in: [cx - .02, cy, cz] }); }
  }
  if (q === 0 && (F.male > .5 || F.age > .7) && K.browC) { const big = (.55 + F.age * .5 + F.brow * .35) * (F.male > .5 ? 1 : .5) * (K.bushy || 1); m.mat(LAY.HAIR, 2, .7).tint(K.browC, 1.1);   // eyebrows with something to them
    for (const s of [-1, 1]) m.grid(12, 4, (a, b, i) => { const t = (b - .5) * 2, A = .155 + a * .54, h = .1372 + .0075 * sin(a * 2.3) - .0045 * a + t * (.0046 + .0012 * big) * (1 - .5 * a) + (t > 0 ? .0011 * big * sin(i * 2.7) : 0), p = skin(K, L, s * A, h, .0006 + .0036 * big * (1 - t * t) * sm(1, .6, a)); v.x = p.x; v.y = p.y; v.z = p.z; v.d = b * .03; v.e = a * .05 + .3; v.n = (.42 + .4 * (1 - t * t)) * sm(0, .12, a) * sm(1.02, .8, a); two(B.HEAD, B.BROW, .9); }, { in: [0, HY + .13, 0] }); }
  if (q === 0) {   // what's behind the lips
    m.mat(LAY.FLAT, 3, .5).tint([.05, .012, .012]); m.grid(8, 4, (a, b) => { const t = (a - .5) * 1.1, r = sin(b * PI); v.x = .068 - (1 - r) * .004 - .02 * r + cos(t) * .008 - .007; v.y = HY + .051 + cos(b * PI) * .0105; v.z = sin(t) * .034; two(B.HEAD, B.JAW, b); v.s = .4; }, { in: [.3, HY + .05, 0] });
    m.mat(LAY.FLAT, 3, .25).tint(F.age > .6 ? [.62, .53, .36] : [.8, .76, .66]); for (const u of [1, 0]) m.grid(12, 1, (a, b, i) => { const t = (a - .5) * .92; v.x = .0705 + cos(t) * .011 - .0115; v.z = sin(t) * .036; v.y = HY + (u ? .0575 - b * .0072 : .0435 + b * .0052) - abs(t) * .0012 * (u ? -1 : 1); v.s = i % 2 ? .75 : .95; one(u ? B.HEAD : B.JAW); }, { in: [0, HY + .05, 0] });
  }
  // the neck, with the cords of it, down into the collar
  const nk = K.neck ?? 1, ag = F.age; m.mat(LAY.SKIN, 1, .58).tint(col); const NR = q === 0 ? 7 : q === 1 ? 4 : 2;
  m.grid([18, 10, 6][q], NR, (a, b) => { const th = (a - .5) * TAU, c = cos(th), s = sin(th), y = mix(1.585, 1.43, b), w = (.056 + .02 * b * b) * nk, dw = F.fat * .012 * sm(1.5, 1.54, y) * max(0, c); v.x = mix(-.012, -.03, b) + c * (w + dw) + (c > .9 ? .002 + .004 * F.male * Math.exp(-((y - 1.505) ** 2) * 9000) : 0) - ag * .003 * Math.exp(-((abs(th) - .7) ** 2) * 20); v.y = y; v.z = s * w * .97; v.s = mix(.5, .85, sm(1.55, 1.47, y)); const t = sm(1.55, 1.45, y); three(B.HEAD, B.NECK, B.CHEST, min(t * 2, 2 - t * 2) * .9, max(0, t * 2 - 1)); });
}

// ---------------------------------------------------------------- hair
const HL = {   // how far down it comes, by the angle round from the nose
  short: a => a < .7 ? .189 - a * .012 : a < 1.3 ? mix(.18, .1, (a - .7) / .6) : a < 1.75 ? .102 : mix(.112, .026, min(1, (a - 1.75) / .8)),
  fade: a => a < .7 ? .19 : a < 1.3 ? mix(.186, .115, (a - .7) / .6) : a < 1.75 ? .115 : mix(.12, .045, min(1, (a - 1.75) / .8)),
  bald: a => a < 1.1 ? .19 : a < 1.65 ? mix(.184, .105, (a - 1.1) / .55) : mix(.128, .03, min(1, (a - 1.65) / .8)),
  recede: a => a < .5 ? .2 + (.5 - a) * -.02 : a < .95 ? mix(.205, .206, (a - .5) / .45) : a < 1.35 ? mix(.2, .1, (a - .95) / .4) : a < 1.75 ? .102 : mix(.112, .026, min(1, (a - 1.75) / .8)),
  long: a => a < .4 ? .192 : a < 1.15 ? mix(.19, .06, sm(.4, 1.15, a)) : mix(.055, -.005, min(1, (a - 1.15) / .5)),
  fringe: a => a < .55 ? .15 : a < 1.1 ? mix(.15, .075, (a - .55) / .55) : mix(.075, -.002, min(1, (a - 1.1) / .6)),
  set: a => a < .7 ? .178 : a < 1.3 ? mix(.175, .078, (a - .7) / .6) : mix(.075, .012, min(1, a - 1.3)),
};
const BALD = a => a < 1.1 ? .19 : mix(.19, .178, min(1, (a - 1.1) / 1.2));   // and how far up, on a man with a shine to him
// a skin of hair over the skull, thicker as it goes up, ragged at the edge (k: how much of it there is, for the shader to nibble at)
function shell(m, K, q, L, col, line, thick, o = {}) {
  const nu = [40, 22, 10][q], nv = [14, 8, 4][q], hat = K.hat && !o.under; m.mat(o.layer ?? LAY.HAIR, 2, .55).tint(col);
  m.grid(nu, nv, (a, b, i) => {
    const th = (a - .5) * TAU, A = abs(th), l = o.jag ? line(A) + o.jag * (sin(i * 2.4) * .5 + sin(i * 5.1 + 1) * .5) : line(A), t = Math.pow(b, .8), h = o.hi ? mix(l, max(l, o.hi(A)), b) : mix(l, .2318, t), up = sm(0, .22, t) * (o.hi ? sm(1, .6, b) : 1), g = (hat ? min(.004, thick) : thick * (o.tex ? 1 + o.tex * (sin(i * 1.7 + b * 9) * sin(b * 14 + i * .9)) : 1)) * up + .0008, p = skin(K, L, th, min(h, .2318), o.hi && o.hi(A) - l < .004 ? -.005 : g * (1 - sm(.8, 1, b)));
    v.x = p.x; v.z = p.z; v.y = p.y + (hat ? 0 : (o.top || 0) * sm(.12, .2, h) + thick * sm(.17, .232, h) * .8); if (o.shape && !hat) o.shape(th, h, t, sm(1, .72, b)); v.d = a * .48; v.e = o.flow ? (1 - t) * .2 + th * .02 : (.232 - h) * 1.1 + b * .05; v.n = sm(0, o.soft ?? .16, t) * (o.hi ? sm(1, .62, b) : 1); v.s = .55 + .45 * up; one(B.HEAD);
  }, { in: [0, HY + .12, 0] });
}
// hair that hangs: down from the crown and over the edge of the head to a height y, open at the face
function curtain(m, K, q, L, col, y1, o = {}) {
  const nu = [32, 18, 9][q], nv = [15, 8, 4][q], A0 = o.open ?? .95, B0 = HY + .085, front = HL[o.line || 'long']; m.mat(LAY.HAIR, 2, .5).tint(col);
  m.grid(nu, nv, (a, b, i) => {
    const s = a < .5 ? -1 : 1, f = abs(a - .5) * 2, th = s * (A0 + (PI - A0) * (1 - f)) * (a === .5 ? 1 : 1), A = abs(th), wig = .004 * sin(i * 2.1 + b * 7) + .003 * sin(i * 4.7 + 2), hs = .2, tt = b * nv <= 3 ? b * nv / 3 : 1, end = y1 + .02 * sin(i * 1.9) + (o.angle || 0) * f;
    if (b * nv <= 3) { const p = skin(K, L, th, mix(hs, .1, tt), .003 + .021 * tt); v.x = p.x - .003; v.y = p.y; v.z = p.z; two(B.HEAD, B.HEAD, 0); }
    else { const t = (b * nv - 3) / (nv - 3), y = mix(B0 + .013, end, t), p = skin(K, L, th, .1, .024 + wig + .006 * sin(t * PI)), sh = sm(1.47, 1.4, y); v.x = p.x - .004 - .02 * t * (1 - f) - (f > .55 ? .012 * t : 0); v.z = p.z * mix(1, o.in ?? .92, t) + s * sh * .03; v.y = y; two(B.HEAD, y < 1.5 ? B.CHEST : B.NECK, sm(HY + .03, 1.36, y) * .8); }
    v.d = a * .42; v.e = b * .3; v.n = b > .99 ? .25 : f > .96 ? .3 : 1; v.s = .6 + .4 * (1 - b * .5);
  }, { in: [.02, HY + .02, 0] });
}
function beard(m, K, q, L, col, long) {
  if (q > 1) return; m.mat(LAY.CURL, 2, .75).tint(col); const nu = q ? 16 : 42, nv = q ? 8 : 20;
  m.grid(nu, nv, (a, b) => { const th = (a - .5) * 3, A = abs(th), h = mix(-.012, mix(.075, .1, sm(.7, 1.4, A)), b), n = beardAt(A, h), p = skin(K, L, th, h, .0008 + (.0065 + long * .4 * sm(.05, 0, h)) * sm(0, .8, n)); v.x = p.x; v.y = p.y - long * sm(.03, -.01, h) * cos(th * .8); v.z = p.z * (1 - long * 1.6 * sm(.03, -.01, h)); v.d = a * .3; v.e = b * .14; v.n = n * 1.05; v.s = .8; two(B.HEAD, B.JAW, JAWW(A, h)); }, { in: [0, HY + .1, 0] });
}
function hair(m, K, q, L) {
  const H = K.hair; if (!H) return; const c = H.col, k = H.kind, hs = (t, l, o) => shell(m, K, q, L, c, l, t, o), hat = !!K.hat;
  if (k === 'set') hs(.026, HL.set, { layer: LAY.CURL, tex: .35, top: .008, soft: .06 });
  else if (k === 'curly') hs(.03, HL.short, { layer: LAY.CURL, tex: .4, top: .006, soft: .08 });
  else if (k === 'bald') { if (!K.nohair) hs(.0075, HL.bald, { soft: .3, hi: BALD }); }
  else if (k === 'comb') { hs(.0075, HL.bald, { soft: .3, hi: BALD }); if (!hat) m.mat(LAY.HAIR, 2, .5).tint(c).grid(q ? 5 : 9, q ? 6 : 14, (a, b) => { const th = mix(-1.35, 1.0, b), h = .205 + .022 * sin(b * PI), p = skin(K, L, th * .9, min(.23, h + (a - .5) * .01), .003); v.x = p.x * .55 + (a - .5) * .11 - .01; v.y = HY + .184 + .052 * Math.sqrt(max(0, 1 - ((th) / 1.55) ** 2)) - ((a - .5) ** 2) * .035; v.z = sin(th) * .068; v.d = a * .1; v.e = b * .2; v.n = .16 + .5 * sin(a * PI) * sin(b * PI); one(B.HEAD); }, { in: [0, HY + .1, 0] }); }
  else if (k === 'fade') { shell(m, K, q, L, [mix(c[0], K.skinC[0], .35), mix(c[1], K.skinC[1], .35), mix(c[2], K.skinC[2], .35)], HL.short, .0015, { soft: .3 }); hs(.015, a => a < .9 ? .186 : .16, { top: .012, tex: .25, soft: .2, shape: (t, h) => { v.x += .008 * sm(.17, .22, h) * cos(t); } }); }
  else if (k === 'crop') hs(.006, HL.short, { soft: .22 });
  else if (k === 'side') hs(.013, HL.short, { top: .012, tex: .12, flow: 1, shape: (t, h, _, e) => { const p = sm(.165, .2, h); v.y += .011 * p * mix(.75, sm(-.62, -.2, t) * .9 + .1, e); v.x += .008 * p * mix(.5, max(0, cos(t * .5)), e); } });
  else if (k === 'recede') hs(.011, HL.recede, { top: .005, tex: .15 });
  else if (k === 'slick') hs(.012, HL.recede, { top: .004, tex: .06, flow: 1, shape: (t, h) => { if (abs(t) > 2) v.x -= .012 * sm(.09, .03, h); } });
  else if (k === 'short') hs(.0115, HL.short, { top: .007, tex: .22 });
  else if (k === 'mop') hs(.021, HL.fringe, { top: .008, tex: .34, jag: .006, soft: .1 });
  else if (k === 'bun') { hs(.012, HL.short, { top: .006, flow: 1 }); if (!hat) m.mat(LAY.HAIR, 2, .5).tint(c).ball(-.098, HY + .185, 0, .036, .036, .038, B.HEAD, 10, 7, () => { v.n = 1; }); }
  else if (k === 'tail') { hs(.012, HL.short, { top: .006, flow: 1 }); m.mat(LAY.HAIR, 2, .5).tint(c).tube([[-.09, 1.688, 0, .012, .012], [-.112, 1.69, 0, .021, .021], [-.142, 1.655, 0, .025, .026], [-.152, 1.59, 0, .025, .029], [-.146, 1.52, .003, .021, .026], [-.137, 1.455, .006, .014, .018], [-.132, 1.41, .008, .002, .003]], q ? 6 : 10, (y) => two(B.HEAD, B.NECK, sm(1.6, 1.42, y) * .7), { f: () => { v.n = .9; } }); }
  else { const bob = k === 'bob'; hs(.0125, bob ? HL.fringe : HL.long, { top: .007, tex: .1, soft: .1, jag: bob ? .003 : 0 }); curtain(m, K, q, L, c, bob ? 1.5 : H.len ?? 1.345, bob ? { in: .98, open: .85 } : { open: .9 }); }
}

// ---------------------------------------------------------------- hands
function hand(m, K, q, s, z0, glove) {
  const HA = s < 0 ? B.HAL : B.HAR, FI = s < 0 ? B.FIL : B.FIR, FJ = s < 0 ? B.FJL : B.FJR, TM = s < 0 ? B.TML : B.TMR, FO = s < 0 ? B.FOL : B.FOR, k = (K.f.male > .5 ? 1.04 : .92) * (glove ? 1.1 : 1), z = z0 + s * .008;
  m.mat(glove ? LAY.LEATHER : LAY.SKIN, glove ? 3 : 1, glove ? .7 : .55).tint(glove || K.skinC);
  if (q === 2) { m.tube([[.004, .905, z, .02, .016], [.008, .85, z, .036, .016], [.013, .77, z - s * .004, .034, .015], [.018, .71, z - s * .012, .004, .004]], 6, HA, { e: .8 }); return; }
  // wrist and palm. (the palm faces his leg, the thumb's to the front)
  m.tube([[.003, .925, z, .0235, .019], [.003, .895, z, .0235, .018], [.004, .875, z, .0275 * k, .0168], [.006, .845, z, .037 * k, .0165], [.009, .818, z, .0405 * k, .0155], [.011, .797, z, .0405 * k, .0125], [.012, .786, z, .036 * k, .006, .8]], q ? 7 : 12, y => two(HA, FO, sm(.875, .915, y)), { e: .78, f: (th, j) => { if (j > 1 && j < 5 && sin(th) * s > .2) v.z += s * .0022 * (1 + cos(th * 8)) * (j > 3 ? 1 : .4); if (cos(th) > .5 && j === 3) v.x += .006; } });
  const n = q ? 4 : 7, W = [[.0315, .082, .0083], [.0125, .09, .0086], [-.0065, .084, .0082], [-.0245, .066, .0072]];
  for (const [fx, len, r0] of W) { const l = len * k, r = r0 * k; m.tube([0, .1, .3, .42, .55, .7, .85, .97, 1].filter((_, i) => !q || i % 2 === 0).map((t, i, a) => { const bend = t * t * .020; return [.012 + fx * k * (1 - .08 * t), .8 - l * t * (1 - .03 * t), z - s * (bend + .001), t === 1 ? r * .25 : r * (1 - .24 * t + (abs(t - .42) < .03 || abs(t - .7) < .03 ? .05 : 0)) * (t > .95 ? .72 : 1), t === 1 ? r * .25 : r * (1 - .26 * t) * (t > .95 ? .7 : 1), t < .05 ? .7 : 1]; }), n, y => { const t = (.8 - y) / l; if (t < .1) two(HA, FI, .4 + t * 6); else two(FI, FJ, sm(.34, .52, t)); }); }
  m.tube([[.012, .868, z - s * .004, .014, .012], [.026 * k, .85, z - s * .007, .0135, .0125], [.038 * k, .828, z - s * .011, .0115, .0108], [.045 * k, .808, z - s * .014, .0108, .0098], [.048 * k, .787, z - s * .016, .0088, .008], [.0485 * k, .777, z - s * .017, .0025, .0025]], n, y => two(HA, TM, sm(.875, .84, y)), { A: [.85, .5, 0] });
}

// ---------------------------------------------------------------- the body in the clothes
// height: middle, front, back, half width, and how square
const TRUNK = table([[1.51, -.024, .054, .056, .057, 1], [1.485, -.022, .056, .062, .074, 1], [1.468, -.02, .061, .07, .1, .98], [1.45, -.017, .068, .078, .13, .96], [1.43, -.014, .077, .086, .15, .94], [1.405, -.01, .087, .094, .161, .93], [1.37, -.006, .099, .1, .165, .92], [1.32, -.002, .111, .102, .165, .92], [1.27, 0, .114, .099, .162, .92], [1.21, 0, .109, .092, .156, .93], [1.15, 0, .103, .084, .147, .94], [1.09, 0, .1, .081, .143, .95], [1.03, 0, .101, .087, .149, .95], [.97, 0, .102, .1, .162, .94], [.92, -.002, .099, .11, .17, .93], [.87, -.003, .093, .111, .171, .93], [.8, -.002, .088, .1, .167, .94], [.7, 0, .084, .092, .16, .95], [.45, 0, .084, .092, .16, .95], [.2, 0, .084, .092, .16, .95]]);
const SF = { x: 0, y: 0, z: 0 };
// what's worn on top, as something to ask for points on: th round from the front, y the height, off how far out from the cloth
function trunk(K, T, q) {
  const sh = K.sh ?? 1, hip = K.hip ?? 1, wst = K.waist ?? 1, bel = K.belly ?? 0, bust = K.bust ?? 0, lo = T.lo, hem = T.hem, N = 48, F = new Float32Array(N + 1), Bk = new Float32Array(N + 1), Wd = new Float32Array(N + 1), top = 1.51, st = (top - hem) / N, hang = T.hang, m = K.f.male; let f0 = 0, b0 = 0, w0 = 0;
  for (let i = 0; i <= N; i++) {
    const y = top - st * i, W = y > 1.25 ? sh : y > 1.1 ? mix(wst, sh, (y - 1.1) / .15) : y > .97 ? mix(hip, wst, (y - .97) / .13) : hip, L = lo * sm(1.5, 1.42, y), pec = m * .006 * Math.exp(-((y - 1.33) ** 2) * 500);
    let f = TRUNK(y, 1) + L + bel * Math.exp(-((y - 1.045) ** 2) / .017) * 1.15 + bust * .7 * Math.exp(-((y - (1.285 - bust * .3)) ** 2) / .0042) + pec, b = TRUNK(y, 2) + L + (hip - 1) * .12 * Math.exp(-((y - .9) ** 2) / .01) + bel * .12, w = TRUNK(y, 3) * (y > 1.44 ? mix(1, sh, sm(1.5, 1.44, y)) : W) + L + bel * .42 * Math.exp(-((y - 1.05) ** 2) / .02);
    if (i && y < 1.36) { f = max(f, f0 - hang * st); b = max(b, b0 - hang * st * .8); w = max(w, w0 - hang * st * .9); } f0 = f; b0 = b; w0 = w;
    const fl = y < .98 && T.flare !== 1 ? 1 + (T.flare - 1) * 1.5 * (.98 - y) / (.98 - hem) : 1; F[i] = f * fl; Bk[i] = b * fl; Wd[i] = w * fl;
    if (T.rib && y < hem + .05) { const r = sm(hem + .05, hem + .015, y) * T.rib; F[i] -= r * .8; Bk[i] -= r; Wd[i] -= r; }
  }
  const get = (A, y) => { let f = (top - y) / st; f = f < 0 ? 0 : f > N - .001 ? N - .001 : f; const i = f | 0; f -= i; return A[i] * (1 - f) + A[i + 1] * f; };
  const wave = T.wave || 0, wn = T.waves || 7, pf = T.puff || 0, seed = K.seed * 40;
  const S = (th, y, off = 0) => {
    const c = cos(th), s = sin(th), e = TRUNK(y, 4), f = get(F, y), b = get(Bk, y), w = get(Wd, y); let d = off; if (hem > .75 && y < hem + .09) d += .011 * sm(hem + .09, hem + .02, y);
    if (bust && y < 1.36 && y > 1.16 && c > 0) { const a = abs(th) - .46, g = Math.exp(-((y - (1.28 - bust * .3)) ** 2) / .0055); d += bust * g * (.26 * Math.exp(-a * a * 7) - .3 * Math.exp(-th * th * 26)); }
    if (wave && y < 1.02) { const t = (1.02 - y) / (1.02 - min(hem, .9)); d += wave * t * (sin(th * wn + seed) * .6 + sin(th * (wn + 4) + seed * 2 + y * 3) * .4); }
    if (pf && y < 1.44) { const u = (1.44 - y) / pf, g = u - Math.floor(u); d += .013 * Math.pow(sin(g * PI), .55) - .006 + .002 * sin(th * 9 + Math.floor(u) * 3); }
    if (T.gather && y > .98 && y < 1.1) d -= T.gather * Math.exp(-((y - 1.04) ** 2) * 1800);
    SF.x = TRUNK(y, 0) + pw(c, e) * (c > 0 ? f : b) + c * d; SF.y = y; SF.z = pw(s, e) * w + s * d; return SF;
  };
  S.skirt = hem < .84; S.hem = hem; S.off = lo; return S;
}
function boneTrunk(y, th, z, skirt) {
  const az = abs(z);
  if (y > 1.455) three(B.CHEST, B.NECK, z < 0 ? B.CLL : B.CLR, sm(1.46, 1.5, y) * .75, sm(.06, .14, az) * .35);
  else if (y > 1.3) three(B.CHEST, z < 0 ? B.CLL : B.CLR, z < 0 ? B.ARL : B.ARR, sm(.06, .16, az) * .62 * sm(1.29, 1.4, y), sm(.13, .19, az) * .3 * sm(1.29, 1.36, y));
  else if (y > 1.1) two(B.CHEST, B.ABD, sm(1.27, 1.12, y));
  else if (y > .97) two(B.ABD, B.PEL, sm(1.08, .985, y));
  else { const t = (skirt ? sm(.97, .74, y) : sm(.985, .82, y) * .95), c = cos(th), s = abs(sin(th)), side = z > 0 ? B.THR : B.THL; v.b0 = B.PEL; v.b1 = c > 0 ? B.SKF : B.SKB; v.b2 = side; v.b3 = z > 0 ? B.THL : B.THR; v.w1 = t * abs(c) * .72; v.w2 = t * (s * .45 + .12); v.w3 = 0; v.w0 = max(0, 1 - v.w1 - v.w2); }
}
// a patch lying on the cloth: between angles a0..a1(b) and heights y0..y1
function patch(m, S, nu, nv, A0, A1, y0, y1, off, o = {}) {
  const f = (a, b, i, j) => { const y = typeof y0 === 'function' ? mix(y0(a), y1(a), b) : mix(y0, y1, b), a0 = typeof A0 === 'function' ? A0(b, y) : A0, a1 = typeof A1 === 'function' ? A1(b, y) : A1, th = mix(a0, a1, a), edge = o.flat ? 1 : (i === 0 || i === nu || j === 0 || j === nv) ? .1 : 1, p = S(th, y, (typeof off === 'function' ? off(a, b) : off) * edge); v.x = p.x; v.y = p.y; v.z = p.z; if (o.uv) o.uv(a, b); v.s = o.s ? o.s(a, b) : edge < 1 ? .5 : 1; boneTrunk(y, th, p.z, S.skirt); if (o.bone !== undefined) one(o.bone); };
  return m.grid(nu, nv, f, { in: [0, mix(typeof y0 === 'function' ? y0(.5) : y0, typeof y1 === 'function' ? y1(.5) : y1, .5), 0] });
}
function button(m, S, th, y, r, off) { const p = S(th, y, off), X = p.x, Y = p.y, Z = p.z; m.grid(6, 2, (a, b) => { const t = a * TAU; v.x = X + (b < .4 ? -.002 : b < .9 ? .0025 : .002) ; const R = b < .4 ? r * 1.05 : b < .9 ? r * .9 : 0; v.y = Y + sin(t) * R; v.z = Z + cos(t) * R; boneTrunk(Y, th, Z, S.skirt); }, { in: [X - .05, Y, Z] }); }

// what each of the wardrobe's tops (people/people.js) is, as a garment: what it's cut from and how it hangs
const CUT = {
  t_coat: { pl: 1, lapel: 3, l: LAY.WOOL, r: .95, lo: .028, hang: .42, wave: .009, fold: .36, collar: 'coat', buttons: [1.27, 1.17, 1.07, .96], big: 1, cuff: 1 }, t_jersey: { l: LAY.COTTON, r: .8, lo: .014, hang: .75, fold: .6, wave: .003, collar: 'rib' }, t_wax: { pl: 1, l: LAY.COTTON, r: .62, lo: .032, hang: .4, wave: .005, fold: .75, collar: 'cord', zip: 1, pockets: 1 },
  t_priest: { pl: 1, col: [.017, .017, .019], l: LAY.WOOL, r: .85, lo: .022, hang: .5, wave: .004, fold: .45, collar: 'priest', lapel: 1, buttons: [1.1] }, t_puffer: { pl: 1, l: LAY.SHELL, r: .62, lo: .03, hang: .6, puff: .062, fold: .55, collar: 'puff', zip: 1, rib: .012 }, t_knit: { pl: 1, l: LAY.KNIT, r: .95, lo: .018, hang: .6, fold: .35, rib: .016, collar: 'crew' },
  t_shell: { l: LAY.SHELL, r: .66, lo: .026, hang: .45, wave: .004, fold: .85, rib: .014, collar: 'stand', zip: 1 }, t_kidcoat: { l: LAY.SHELL, r: .5, lo: .028, hang: .5, fold: .7, zip: 1 }, t_suit: { pl: 1, l: LAY.WOOL, r: .82, lo: .022, hang: .5, wave: .004, fold: .45, lapel: 1, shirt: 1, tie: 1, buttons: [1.13, 1.05], collar: 'shirt' },
  t_tux: { pl: 1, col: [.012, .012, .015], l: LAY.WOOL, r: .75, lo: .02, hang: .5, wave: .003, fold: .4, lapel: 2, shirt: 1, buttons: [1.1], collar: 'shirt' }, t_santa: { l: LAY.WOOL, r: .95, lo: .034, hang: .4, wave: .007, fold: .5, belt: 1.03, trim: 1, collar: 'fur' }, t_dress: { l: LAY.COTTON, r: .85, lo: .014, hang: .75, wave: .014, waves: 9, fold: .6, gather: .012, collar: 'v' },
  t_hoops: { l: LAY.COTTON, r: .8, lo: .016, hang: .7, fold: .6, wave: .003, collar: 'shirt' }, t_shirt: { l: LAY.COTTON, r: .85, lo: .016, hang: .7, fold: .6, wave: .003, collar: 'shirt', buttons: [1.36, 1.27, 1.18, 1.09, 1.0], small: 1 }, t_hivis: { cc: [.95, .22, .02], l: LAY.SHELL, r: .6, lo: .03, hang: .4, wave: .005, fold: .75, collar: 'stand', zip: 1 },
  t_boiler: { pl: 1, l: LAY.COTTON, r: .85, lo: .026, hang: .55, fold: .8, wave: .004, collar: 'shirt', pockets: 2, zip: 1, gather: .008 }, t_garda: { l: LAY.SHELL, r: .55, lo: .03, hang: .5, fold: .6, rib: .008, collar: 'stand', zip: 1, belt: .985, kit: 1 }, t_gaa: { l: LAY.COTTON, r: .7, lo: .016, hang: .7, fold: .65, wave: .003, collar: 'rib' },
  t_cardi: { pl: 1, l: LAY.KNIT, r: .96, lo: .019, hang: .55, fold: .4, rib: .013, wave: .003, shirt: 2, tie: 1, buttons: [1.17, 1.08, .99, .91], collar: 'shirt', pockets: 3, band: 1 }, t_medic: { l: LAY.SHELL, r: .55, lo: .028, hang: .45, fold: .7, collar: 'stand', zip: 1, rib: .008, kit: 2 }, t_hen: { l: LAY.COTTON, r: .8, lo: .012, hang: .8, wave: .01, fold: .5, collar: 'v' },
  t_check: { l: LAY.COTTON, r: .88, lo: .017, hang: .65, fold: .6, wave: .004, collar: 'shirt', buttons: [1.36, 1.27, 1.18, 1.09, 1.0, .92], small: 1, pockets: 3 }, t_waist: { pl: 1, col: [.018, .017, .02], sleeveC: [.8, .8, .78], l: LAY.WOOL, r: .8, lo: .016, hang: .7, fold: .25, collar: 'shirt', shirt: 1, buttons: [1.17, 1.1, 1.03], sleeveL: LAY.COTTON }, t_pyj: { l: LAY.COTTON, r: .9, lo: .024, hang: .5, wave: .006, fold: .75, collar: 'shirt', buttons: [1.25, 1.14, 1.03], small: 1 }, t_camo: { l: LAY.COTTON, r: .85, lo: .026, hang: .5, fold: .75, collar: 'stand', pockets: 1, belt: .985 },
};
export const cutOf = t => CUT[t] || CUT.t_knit;
const SLEEVES = { s_tights: [LAY.COTTON, .7, .1], s_jeans: [LAY.DENIM, .88, .75], s_work: [LAY.COTTON, .88, .8], s_track: [LAY.SHELL, .55, .8], s_suit: [LAY.WOOL, .85, .45], s_school: [LAY.WOOL, .88, .45], s_boiler: [LAY.COTTON, .86, .8], s_camo: [LAY.COTTON, .86, .8], s_pyj: [LAY.COTTON, .9, .8], s_santa: [LAY.WOOL, .95, .6], s_fish: [LAY.FLAT, .6, 0], skin: [LAY.SKIN, .55, 0], s_wax: [LAY.COTTON, .62, .8] };

function collarOn(m, K, T, S, q, tint) {
  const kind = T.collar, nu = [22, 12, 8][q], lo = T.lo * .4; if (q === 2 && kind !== 'fur' && kind !== 'puff' && kind !== 'coat' && kind !== 'cord') return;
  // a band round the neck, folded over (or not): rows of [height, how far out from the neck, how far it dips at the front]
  const band = (rows, gap, c, o = {}) => m.tint(c).grid(nu, rows.length - 1, (a, b, i, j) => { const th = mix(gap, TAU - gap, a), k = cos(th), s = sin(th), r = rows[j], f = max(0, k), y = r[0] - r[2] * f * f - (o.back || 0) * max(0, -k), R = .058 + r[1]; v.x = -.022 + k * R * 1.03 - (y > 1.5 ? (y - 1.5) * .12 : 0) + (o.point && j === rows.length - 1 ? o.point * Math.exp(-((min(th, TAU - th) - gap) ** 2) * 14) : 0); v.y = y - (o.point && j === rows.length - 1 ? o.point * 1.1 * Math.exp(-((min(th, TAU - th) - gap) ** 2) * 10) : 0); v.z = s * R; v.s = j === 0 ? .55 : 1; three(B.CHEST, B.NECK, z2(v.z), sm(1.46, 1.53, v.y) * .6, .12); }, { in: [-.02, 1.4, 0] });
  const z2 = z => z < 0 ? B.CLL : B.CLR, W = [.86, .86, .84];
  if (kind === 'coat') { m.mat(T.l, 0, T.r, .1); band([[1.5, .006, .03], [1.523, .013, .045], [1.522, .021, .05], [1.488, .036, .055], [1.462, .058, .062], [1.462, .054, .062]], .5, tint, { point: .018 }); }
  else if (kind === 'cord') { m.mat(LAY.CORD, 0, .95); band([[1.495, .006, .02], [1.52, .013, .03], [1.519, .02, .034], [1.488, .035, .04], [1.464, .054, .046], [1.465, .05, .046]], .34, tint, { point: .02 }); }
  else if (kind === 'stand') { m.mat(T.l, 0, T.r, .3); band([[1.47, .008, .012], [1.52, .009, .02], [1.528, .014, .022], [1.52, .019, .022], [1.462, .024, .016]], .2, tint); }
  else if (kind === 'puff') { m.mat(T.l, 0, T.r, .4); band([[1.47, .006, .01], [1.525, .007, .02], [1.538, .018, .022], [1.525, .029, .022], [1.503, .022, .018], [1.49, .033, .016], [1.462, .032, .012]], .16, tint); }
  else if (kind === 'crew') { m.mat(LAY.CORD, 0, .95); band([[1.485, .004, .018], [1.514, .005, .024], [1.517, .010, .026], [1.51, .0155, .026], [1.488, .021, .024], [1.474, .024, .022]], 0, tint.map(c => c * .9)); }
  else if (kind === 'rib') { m.mat(LAY.CORD, 0, .9); band([[1.48, .004, .036], [1.503, .008, .04], [1.504, .0125, .042], [1.486, .02, .044], [1.474, .023, .042]], 0, [tint[0] * .8, tint[1] * .75, tint[2] * .4]); }
  else if (kind === 'fur') { m.mat(LAY.CURL, 0, 1); band([[1.47, .006, .02], [1.52, .012, .03], [1.52, .035, .035], [1.485, .048, .04], [1.455, .036, .035]], .1, [1.3, 1.3, 1.28]); }
  else if (kind === 'priest') { m.mat(LAY.WOOL, 0, .85); band([[1.468, .004, .01], [1.507, .007, .014], [1.508, .011, .014], [1.468, .014, .01]], 0, [.02, .02, .022]); m.mat(LAY.COTTON, 0, .6).tint([1.2, 1.2, 1.18]).grid(4, 2, (a, b) => { const th = (a - .5) * .5; v.x = -.022 + cos(th) * (b ? .0775 : .072); v.y = mix(1.497, 1.462, b); v.z = sin(th) * .078; two(B.CHEST, B.NECK, .4); }, { in: [-.02, 1.48, 0] }); }
  else if (kind === 'shirt') { const c = T.shirt ? K.shirtC || W : tint; m.mat(LAY.COTTON, 0, .8, .1); band([[1.475, .003, .012], [1.505, .006, .02], [1.51, .009, .024], [1.504, .014, .026], [1.474, .024, .024], [1.474, .021, .024]], .16, c, { point: .016 }); }
}

const topC = T => { const C = cutOf(T.tile); return C.col || (C.pl ? T.tint.map(c => c * .62) : T.tint); };
function top(m, K, q) {
  const T0 = K.top, C = cutOf(T0.tile), T = { ...C, lo: max(C.lo, T0.loose ?? 0) * (K.f.male > .5 ? 1 : .85), hem: T0.hem ?? .86, flare: T0.flare ?? (T0.hem < .7 ? 1.08 : 1), collar: T0.neck || C.collar }; if (T0.hem < .7 && T.wave) T.wave *= 1.5; if (T.rib && T.hem < .8) T.rib = 0;
  const S = trunk(K, T, q), tint = topC(T0), nu = [36, 20, 10][q], nv = [T.puff ? 44 : 30, 15, 7][q], hem = T.hem, v1 = 1.475 - min(.86, hem), dn = hem < .84 ? 1 : 0, ct = T0.collarTint || C.cc || (T0.tile === 't_shell' || T0.tile === 't_kidcoat' ? tint.map(c => c * .36) : tint); T.tile = T0.tile;
  const open = T.lapel && T.lapel !== 3 || T.shirt || T.collar === 'v';   // (a V at the front, with whatever's under it)
  const vee = open ? (T.tile === 't_waist' || T.lapel ? 1.2 : 1.24) : 0, vw = y => vee && y > vee ? .5 * Math.pow((y - vee) / (1.47 - vee), .8) + .03 : 0;
  m.mat(T.l, 0, T.r, T.fold, 1).art(T.pl ? null : T0.tile).tint(tint);
  m.grid(nu, nv + 1, (a, b, i, j) => {
    const th = (a - .5) * TAU, t = j / nv, y = j > nv ? hem + .004 : mix(1.497, hem, Math.pow(t, .93)), dip = max(0, cos(th)) ** 2 * (T.collar === 'v' || T.collar === 'rib' ? .035 : .018) * sm(1.44, 1.497, y), p = S(th, y - dip, j > nv ? -.012 : 0); v.x = p.x; v.y = p.y; v.z = p.z; v.u = 1 - a; v.w = min(.985, (1.478 - y) / v1);
    const az = abs(p.z), arm = sm(.1, .16, az) * Math.exp(-((y - 1.31) ** 2) * 160) * .45, und = K.bust ? .2 * Math.exp(-((y - 1.22) ** 2) * 900) * max(0, cos(th)) : 0; v.s = j > nv ? .3 : j === 0 ? .6 : 1 - arm - und - (K.belly > .03 ? .2 * sm(.98, .9, y) * max(0, cos(th)) : 0); v.n = T.fold * (y > 1.33 ? .45 * sm(1.47, 1.36, y) + .4 * sm(.08, .16, az) : y < 1.12 ? 1 : .75);
    boneTrunk(y, th, p.z, S.skirt);
  }, { in: [0, 1.1, 0] });
  m.art();
  if (S.skirt && q < 2) m.mat(LAY.FLAT, 0, 1).tint([.02, .02, .02]).grid(q ? 8 : 14, 2, (a, b) => { const th = (a - .5) * TAU, p = S(th, hem + .02 + b * .05, -.014); v.x = p.x * (1 - b * .85); v.z = p.z * (1 - b * .85); v.y = p.y; v.s = .3; boneTrunk(p.y, th, p.z, true); }, { flip: false, in: [0, 3, 0] });
  // what shows in the V
  if (open && q < 2 && T.collar !== 'v') {
    const base = T.shirt ? K.shirtC || [.84, .84, .82] : tint, x1 = b => vw(mix(1.485, vee - .01, b)); m.mat(LAY.COTTON, 0, .82, .2, 1).tint(base); patch(m, S, 6, 6, b => -x1(b) - .02, b => x1(b) + .02, 1.485, vee - .01, .0035, { flat: 1, s: a => .75 + .25 * sin(a * PI) });
    if (T.tie && K.tie !== null) { m.mat(LAY.TWEED, 0, .65).tint(K.tie || lin('#6a2430')); patch(m, S, 4, 9, b => -mix(.08, .165, b), b => mix(.08, .165, b), 1.462, vee + .012, (a, b) => .012 + .006 * sin(a * PI)); const p = S(0, 1.462, .0065); m.tube([[p.x - .004, 1.473, 0, .001, .003], [p.x, 1.474, 0, .006, .015], [p.x + .001, 1.466, 0, .01, .0165], [p.x + .003, 1.452, 0, .009, .012], [p.x + .003, 1.446, 0, .004, .008]], 8, B.CHEST); }
  }
  if (T.lapel === 3 && q < 2) for (const s of [-1, 1]) { m.mat(T.l, 0, T.r).tint(tint, 1.05); patch(m, S, 4, 8, (b, y) => s * .03, (b, y) => s * (.08 + .5 * Math.pow(1 - b, .8) * (b < .3 ? .72 : 1)), 1.455, 1.25, (a, b) => .011 + .006 * a); if (s < 0) patch(m, S, 1, 14, .1, .125, 1.26, hem + .01, .004); }
  if (T.lapel && T.lapel < 3 && q < 2) for (const s of [-1, 1]) {   // lapels, with a notch in them
    m.mat(T.lapel === 2 ? LAY.FLAT : T.l, 0, T.lapel === 2 ? .35 : T.r).tint(tint, T.lapel === 2 ? 1.6 : 1.06);
    patch(m, S, 4, 9, (b, y) => s * max(.02, vw(y) - .015), (b, y) => s * (vw(y) + .03 + (b < .33 ? .3 * (b / .33) + .16 : .46 * Math.pow(1 - (b - .33) / .67, .75) * (b < .42 ? .82 : 1))), 1.47, vee - .015, (a, b) => .009 + .005 * a);
  }
  if (T.band && q < 2) for (const s of [-1, 1]) { m.mat(LAY.CORD, 0, .95).tint(tint, .86); patch(m, S, 2, 14, (b, y) => s * max(.0, vw(y) - .03) + (s < 0 ? -.03 : 0), (b, y) => s * (max(.0, vw(y) - .03) + .13) , 1.47, hem + .012, .0055); }
  if (T.zip && q < 2) { m.mat(T.l, 0, T.r, .2).tint(tint, .82); patch(m, S, 2, 10, -.09, .09, 1.45, hem + .015, .004); if (!q) { m.mat(LAY.CORD, 3, .3).tint([.35, .35, .36]); patch(m, S, 1, 10, -.016, .016, 1.45, hem + .016, .0055, { flat: 1 }); } }
  if (T.buttons && q === 0) { m.mat(LAY.FLAT, 3, .35).tint(T.small ? [.7, .69, .64] : T.band ? [.2, .11, .06] : [tint[0] * .3 + .01, tint[1] * .3 + .01, tint[2] * .3 + .01]); for (const y of T.buttons) if (y > hem + .02) button(m, S, T.small ? 0 : T.band ? .05 : -.07, y, T.big ? .0125 : T.small ? .0055 : .0088, T.band ? .008 : .003); }
  if (T.pockets && q < 2) { const P = T.pockets; m.mat(T.l, 0, T.r, .2).tint(tint, .93); for (const s of [-1, 1]) { if (P !== 3 || T.band) patch(m, S, 4, 4, s * .42, s * .95, P === 3 ? 1.0 : 1.02, P === 3 ? .91 : max(hem + .02, .89), .009); if (P < 3) { patch(m, S, 4, 2, s * .4, s * .97, 1.035, .993, .015); patch(m, S, 4, 3, s * .3, s * .74, 1.335, 1.25, .007); patch(m, S, 4, 2, s * .28, s * .76, 1.345, 1.312, .012); } } if (P === 3 && !T.band) patch(m, S, 3, 3, -.28, -.68, 1.33, 1.24, .005); }
  if (T.cuff && q === 0 && hem < .7) { m.mat(T.l, 0, T.r).tint(tint, .9); patch(m, S, 1, 8, Math.PI - .02, Math.PI + .02, 1.05, hem + .01, .004); }
  if (T.trim) { m.mat(LAY.CURL, 0, 1).tint([1.3, 1.3, 1.27]); patch(m, S, [24, 14, 8][q], 3, -PI, PI, hem + .055, hem - .01, .017); patch(m, S, 3, 8, -.2, .2, 1.45, hem + .03, .013); }
  if (T.belt) { const y = T.belt, bl = T.trim ? .03 : .021; m.mat(LAY.LEATHER, 3, .5).tint([.02, .02, .022]); patch(m, S, [28, 16, 8][q], 2, -PI, PI, y + bl, y - bl, .009); if (q < 2) { m.mat(LAY.FLAT, 3, .25).tint([.75, .55, .2]); patch(m, S, 3, 2, -.17, .17, y + bl + .006, y - bl - .006, .014); } }
  // a guard's (or an ambulance crew's) kit: a vest with pouches on it, a radio, a torch, cuffs
  if (T.kit === 1 || K.vest) {
    const vc = K.vest || [.012, .016, .03]; m.mat(LAY.COTTON, 0, .8, .25).tint(vc); const V = (th, y, off) => S(th, y, off + .016); V.skirt = false;
    for (const f of [0, PI]) patch(m, V, [14, 8, 4][q], [10, 6, 3][q], (b, y) => f - (y > 1.36 ? mix(1.05, .62, sm(1.36, 1.45, y)) : 1.32), (b, y) => f + (y > 1.36 ? mix(1.05, .62, sm(1.36, 1.45, y)) : 1.32), 1.452, 1.03, .004);
    if (q < 2) { for (const s of [-1, 1]) { patch(m, V, 3, 1, s * 1.25, s * 1.9, 1.27, 1.22, .003); patch(m, V, 3, 1, s * 1.25, s * 1.9, 1.12, 1.07, .003); m.tint(vc, 1.5); patch(m, V, 3, 3, s * .3, s * .62, 1.2, 1.09, .024); patch(m, V, 3, 3, s * .68, s * 1.02, 1.21, 1.1, .02); m.tint(vc); }
      m.mat(LAY.CORD, 0, .5).tint([1.1, 1.15, 1.15]); patch(m, V, 8, 1, PI - .9, PI + .9, 1.33, 1.285, .006); patch(m, V, 5, 1, -.85, -.2, 1.33, 1.295, .007);
      m.mat(LAY.FLAT, 3, .4).tint([.014, .014, .016]); let p = V(.62, 1.36, .016); m.box(p.x, p.y, p.z, .03, .085, .045, B.CHEST, -.18); p = V(.62, 1.42, .02); m.box(p.x, p.y + .02, p.z + .015, .008, .07, .008, B.CHEST); }
  }
  if (T.kit === 2 && q < 2) { m.mat(LAY.FLAT, 3, .4).tint([.014, .014, .016]); const p = S(-.6, 1.33, .014); m.box(p.x, p.y, p.z, .028, .075, .042, B.CHEST, -.1); }
  if (K.unit && q < 2) { m.mat(LAY.FLAT, 3, .5).tint([.02, .021, .024]); for (const s of [-1, 1]) m.ball(.0, 1.428, s * (.175 * (K.sh ?? 1)), .062, .042, .05, s < 0 ? B.CLL : B.CLR, 10, 6); }
  if (T0.hood) { m.mat(T.l, 0, T.r, .6).tint(tint, .92); const n = q ? 8 : 14; m.grid(n, q ? 5 : 8, (a, b) => { const t = (a - .5) * PI * 1.3, r = (b - .5) * TAU, w = cos(t * .72), R = .045 * (.35 + .65 * w); v.x = -.03 - cos(t) * (.085 + cos(r) * R * .75); v.y = 1.462 + sin(r) * R * 1.05 + cos(t) * .012; v.z = sin(t) * (.1 + cos(r) * R * .5); v.s = .75 + .25 * sin(r); three(B.CHEST, B.NECK, v.z < 0 ? B.CLL : B.CLR, .2, .2); }, { in: [-.09, 1.455, 0] }); if (!q) { m.mat(LAY.CORD, 0, .8).tint([.8, .8, .78]); for (const s of [-1, 1]) { const p = S(s * .24, 1.4, .012); m.tube([[p.x - .012, 1.455, s * .036, .003, .003], [p.x, 1.4, p.z, .003, .003], [p.x + .003, 1.33, p.z, .0035, .0035], [p.x + .003, 1.325, p.z, .001, .001]], 4, B.CHEST); } } }
  if (T.collar) collarOn(m, K, T, S, q, ct);
  if (T0.scarf && q < 2) { m.mat(LAY.KNIT, 0, .95, .3).tint(T0.scarf); m.grid(q ? 12 : 22, q ? 5 : 8, (a, b) => { const t = a * TAU, r = (b - .5) * TAU, R = .026 + .004 * sin(t * 5 + 1) + .003 * sin(t * 9 + r * 2); v.x = -.012 + cos(t) * (.076 + cos(r) * R); v.y = 1.488 - max(0, cos(t)) * .03 + sin(r) * R * 1.25; v.z = sin(t) * (.08 + cos(r) * R); v.s = .8 + .2 * sin(r); two(B.CHEST, B.NECK, .5); }, { in: [-.01, 1.485, 0] }); for (const [a, l] of [[.12, .3], [.34, .22]]) patch(m, S, 3, 7, b => a - .1, b => a + .1 + b * .04, 1.45, 1.45 - l, .022); }
  if (K.apron) { m.mat(LAY.COTTON, 0, .85, .5, 1).tint(K.apron); patch(m, S, 10, 14, (b, y) => -(y > 1.12 ? .5 : 1.35), (b, y) => y > 1.12 ? .5 : 1.35, 1.36, .62, .012); patch(m, S, 14, 1, 1.3, TAU - 1.3, 1.085, 1.065, .01); }
  if (K.tieBow && q < 2) for (const s of [-1, 1]) m.mat(LAY.FLAT, 3, .4).tint(K.tieBow).tube([[.055 + T.lo, 1.458, s * .003, .007, .008], [.056 + T.lo, 1.458, s * .022, .007, .016], [.054 + T.lo, 1.458, s * .042, .008, .021], [.054 + T.lo, 1.458, s * .044, .002, .003]], 6, B.CHEST, { A: [1, 0, 0], B: [0, 1, 0] });
  return S;
}

function arms(m, K, q, S, P) {
  const T0 = K.top, C = cutOf(T0.tile), at = K.arm ?? 1, lo = max(C.lo, T0.loose ?? 0) * .6 * (K.f.male > .5 ? 1 : .8), short = T0.short, muscle = K.f.male > .5 ? 1 : .86, L = C.sleeveL ?? C.l, sC = T0.sleeveTint || C.sleeveC || topC(T0);
  for (const s of [-1, 1]) {
    const sx = s < 0 ? 0 : 1, CL = B.CLL + sx, AR = B.ARL + sx, FO = B.FOL + sx, HA = B.HAL + sx, S0 = P[AR][2], E0 = P[FO][2], H0 = P[HA][2], zAt = y => y > 1.128 ? mix(E0, S0, (y - 1.128) / .28) : mix(H0, E0, (y - .878) / .25);
    // rings from the shoulder: the first few come round the corner off the top of it, so it's a shoulder and not a drainpipe
    const wr = short ? .03 : .029, ring = (t, off, bare) => {   // t 0..1 down the arm: middle, half widths, tip of the ring
      if (t < .16) { const k = t / .16, a = mix(.35, 1.4, k); return [mix(-.012, -.008, k), 1.368 + .034 * cos(a) + (1 - k) * .006, S0 + s * (-.058 + .058 * sin(a)), mix(.044, .053, k) * at * muscle + off * mix(.5, 1, k), mix(.026, .046, k) * at * muscle + off * mix(.4, .9, k), a]; }
      const y = mix(1.385, bare ? .9 : .885, (t - .16) / .84), u = sm(1.36, 1.15, y), f = sm(1.128, .9, y), be = Math.exp(-((y - 1.27) ** 2) * 180) * .004, r = mix(mix(.052, .0415, u), wr, f) + be * muscle + Math.exp(-((y - 1.06) ** 2) * 250) * .0035; return [mix(-.006, .001, u) + .004 * f, y, zAt(y), r * at * muscle * 1.02 + off * mix(1, .75, f), r * .93 * at * muscle + off * mix(1, .7, f), 1.5708];
    };
    const tube = (off, t0, t1, nu, nv, bare, o = {}) => m.grid(nu, nv + (bare ? 0 : 1), (a, b, i, j) => {
      const inn = j > nv, t = inn ? t1 - .005 : mix(t0, t1, j / nv), R = ring(t, off, bare), th = (a - .5) * TAU, y0 = R[1], el = Math.exp(-((y0 - 1.128) ** 2) * 260), pf = !bare && C.puff ? .011 * Math.pow(abs(sin(y0 / .062 * PI)), .6) - .004 : 0, wrk = bare ? 0 : (o.wr ?? 1) * C.fold * .0042 * (el * sin(y0 * 230 + th * 1.3) * (cos(th) > -.2 ? 1 : .35) + Math.exp(-((y0 - .925) ** 2) * 900) * sin(y0 * 330 + th)), sag = bare ? 0 : off * .35 * -cos(th) * sm(1.38, 1.2, y0) * sm(.92, 1, y0), ra = (inn ? .7 : 1) * (R[3] + pf + wrk), rb = (inn ? .7 : 1) * (R[4] + pf + wrk), c = cos(th), sn = sin(th), aa = R[5];
      const cuff = !bare && C.rib && !short && t > .955 ? .8 : 1; v.x = R[0] + c * ra * cuff + (bare ? 0 : -sag); v.y = y0 + (t < .16 ? sn * s * rb * cos(aa) : 0); v.z = R[2] + sn * rb * cuff * (t < .16 ? max(.12, sin(aa)) : 1);
      v.u = 1 - a; v.w = t; v.s = inn ? .3 : 1 - .4 * max(0, -sn * s) * sm(1.12, 1.36, y0); v.n = bare ? 0 : C.fold * (.5 + .5 * el + .3 * sm(1, .9, y0));
      const y = y0; if (y > 1.3) { const k = sm(1.43, 1.35, t < .16 ? 1.43 - t * .5 : y); three(CL, AR, FO, .45 + .55 * k, 0); } else if (y > 1.0) two(AR, FO, sm(1.165, 1.09, y)); else two(FO, HA, sm(.9, .876, y) * .8);
    }, { in: [0, 1.15, zAt(1.15)] });
    const nu = [16, 9, 6][q], nv = [C.puff ? 34 : 24, 11, 5][q];
    if (short) { m.mat(LAY.SKIN, 1, .56).tint(K.skinC).art(); tube(0, .3, 1, [14, 8, 6][q], [18, 9, 4][q], true); m.mat(L, 0, C.r, C.fold).art(C.pl ? null : T0.sleeve).tint(sC); tube(lo + .007, 0, .44, nu, q ? 5 : 10, false, { wr: .4 }); }
    else { m.mat(L, 0, C.r, C.fold).art(C.pl ? null : T0.sleeve).tint(sC); tube(lo + .003, 0, 1, nu, nv, false);
      m.art(); if (q === 0 && (C.shirt || C.lapel) && C.collar !== 'priest') m.mat(LAY.COTTON, 0, .8).tint(K.shirtC || [.84, .84, .82]).tube([[.004, .9, H0, .032 * at, .03 * at], [.004, .872, H0, .031 * at, .029 * at], [.004, .872, H0, .027 * at, .025 * at, .4]], 10, HA); if (C.rib && q < 2) m.mat(LAY.CORD, 0, .95).tint(sC, .88).tube([[.004, .925, H0, .034 * at, .032 * at], [.004, .9, H0, .035 * at, .033 * at], [.004, .88, H0, .033 * at, .031 * at], [.004, .884, H0, .024 * at, .022 * at, .4]], q ? 8 : 12, FO); if (C.trim) m.mat(LAY.CURL, 0, 1).tint([1.3, 1.3, 1.27]).tube([[.004, .94, H0, .036, .034], [.004, .932, H0, .05, .048], [.004, .895, H0, .05, .048], [.004, .885, H0, .03, .03]], 10, FO); }
    m.art(); hand(m, K, q, s, E0, K.glove);
    if (K.watch && s < 0 && q === 0) m.mat(LAY.FLAT, 3, .25).tint([.6, .45, .16]).tube([[.004, .9, H0, .034, .032], [.004, .897, H0, .036, .034], [.004, .888, H0, .036, .034], [.004, .885, H0, .034, .032]], 12, FO);
  }
}

function legs(m, K, q, P) {
  const G = K.legs, lw = G.w ?? 1, fl = G.flare ?? 1, bell = G.bell ?? 1, boot = K.shoes.boot, hip = K.hip ?? 1, bare = G.tile === 'skin', M = SLEEVES[G.tile] || SLEEVES.s_work, tight = G.tile === 's_tights' || G.tile === 's_fish' || bare, hj = K.top.hem ?? .86, jag = K.seed * 9;
  const LEG = LEGT, bottom = boot === 'wellie' ? .22 : boot === 'sock' ? .3 : bare || tight ? .07 : .034;
  for (const s of [-1, 1]) {
    const sx = s < 0 ? 0 : 1, TH = B.THL + sx, SH = B.SHL + sx, FT = B.FTL + sx, z0 = y => s * mix(1, hip, .6) * (y > .5 ? mix(.094, .088, (y - .5) / .4) : .096);
    const one1 = (off, y0, y1, nu, nv, cloth, o = {}) => m.grid(nu, nv + (cloth ? 1 : 0), (a, b, i, j) => {
      const inn = j > nv, y = inn ? y1 + .006 : mix(y0, y1, j / nv), th = (a - .5) * TAU, c = cos(th), sn = sin(th), w0 = o.w ?? lw, fr = LEG(y, 1), bk = LEG(y, 2), wd = LEG(y, 3), kn = Math.exp(-((y - .5) ** 2) * 240), an = Math.exp(-((y - y1 - .035) ** 2) * 1100);
      let f = fr * mix(1, w0, .8), b2 = bk * mix(1, w0, .8), w = wd * w0 * (y > .8 ? mix(1, hip, .7) : 1); let X = LEG(y, 0);
      if (cloth) { { const g = hj < .82 ? sm(hj - .03, hj + .06, y) * .16 : sm(hj - .05, hj + .005, y) * .3; f *= 1 - g; b2 *= 1 - g; w *= 1 - g; } const hangR = sm(.8, .35, y), base = .055 * w0 * mix(1, fl * (y < .18 ? bell : 1), sm(.5, .1, y)); f = max(f + off, base * mix(1, 1.02, hangR)) ; b2 = max(b2 + off, base * 1.1); w = max(w + off, base * .98); const wr = M[2] * .0055 * (kn * sin(y * 190 + th * 1.5 + jag) * (c < .3 ? 1 : .4) + an * sin(y * 210 + th * .8 + jag) * 1.5 * (o.brk ?? 1) + .25 * sin(y * 60 + th * 2 + jag)); f += wr + (o.crease ? .006 : 0); b2 += wr; w += wr; if (o.crease && abs(th) < .2) X += .004; }
      const k = inn ? .72 : 1; v.x = X + (c > 0 ? c * f : c * b2) * k; v.y = y + (cloth && j === nv ? -.012 * -c - .004 : 0); v.z = z0(y) + pw(sn, .96) * w * k; if (y > .8 && sn * s < 0) v.z = s * max(.001, v.z * s); v.u = 1 - a; v.w = (.96 - y) / .9; v.s = inn ? .25 : 1 - .45 * sm(.72, .86, y) * max(0, -sn * s) - .25 * sm(.9, .8, y) * (hj > .8 ? 1 : 0) ; if (hj < .8) v.s *= mix(.55, 1, sm(hj + .02, hj - .1, y)); v.n = M[2] * (.22 + .7 * max(kn, an)); 
      if (y > .8) two(B.PEL, TH, sm(.98, .83, y)); else if (y > .3) two(TH, SH, sm(.555, .445, y)); else two(SH, FT, sm(.13, .05, y) * (cloth && !tight ? .35 : 1));
    }, { in: [0, .5, z0(.5)] });
    const nu = [16, 9, 6][q], nv = [26, 12, 5][q]; m.mat(M[0], bare ? 1 : 0, M[1], M[2]).art(bare || G.tile === 's_tights' ? null : G.tile).tint(bare ? K.skinC : G.tint);
    one1(tight ? .001 : .008, G.short && bare ? .75 : .97, bottom, nu, nv, !tight, { crease: M[0] === LAY.WOOL && G.tile === 's_suit', brk: boot === 'wellie' ? .3 : 1 }); m.art();
    if (G.short) { m.mat(LAY.COTTON, 0, .8, .7, 1).tint(G.shortTint || [.86, .86, .84]); one1(.024, .985, G.short, nu, q ? 5 : 9, true, { w: 1.08, brk: .5 }); }
    shoe(m, K, q, s, z0(.08), SH, FT, B.TOL + sx, lw);
  }
  // the seat, under a short jacket or a jumper
  if (hj > .74) { m.mat(M[0], 0, M[1], M[2] * .7).tint(G.short ? G.shortTint || [.86, .86, .84] : bare ? [.86, .86, .84] : G.tint); const c = TRUNK; m.grid([20, 12, 8][q], [6, 4, 2][q], (a, b) => { const th = (a - .5) * TAU, y = mix(1.03, .775, b), k = b > .6 ? 1 - .45 * ((b - .6) / .4) ** 2 : 1, cs = cos(th), sn = sin(th), ins = y > hj - .02 ? -.008 : .006; v.x = (cs > 0 ? cs * (c(y, 1) + ins) : cs * (c(y, 2) * mix(1, hip, .6) + ins)) * k; v.y = y + .02 * abs(sn) * b; v.z = pw(sn, .93) * (c(y, 3) * hip + ins) * (b > .6 ? k * k : 1); v.s = mix(.85, .5, b); two(B.PEL, v.z > 0 ? B.THR : B.THL, sm(.9, .78, y) * .5 * min(1, abs(sn) * 1.5)); }, { in: [0, .9, 0] }); }
}
const LEGT = table([[.98, -.004, .092, .098, .078], [.92, -.004, .09, .104, .083], [.86, -.004, .087, .101, .084], [.78, 0, .083, .089, .078], [.68, .004, .077, .076, .07], [.58, .007, .066, .062, .06], [.52, .008, .061, .054, .056], [.47, .006, .057, .051, .053], [.42, 0, .052, .057, .052], [.35, -.006, .048, .065, .052], [.27, -.012, .043, .056, .046], [.18, -.015, .037, .041, .037], [.11, -.015, .036, .036, .034], [.06, -.013, .04, .04, .035], [.02, -.013, .04, .04, .035]]);

function shoe(m, K, q, s, z, SH, FT, TO, lw) {
  const Q = K.shoes, k = (Q.size ?? 1) * (K.f.male > .5 ? 1 : .93), tr = Q.tile === 'trainer', boot = Q.boot, w = (boot === 'wellie' ? 1.08 : 1) * k, nu = [12, 8, 5][q], heel = !tr && boot !== 'wellie' && K.f.male < .5 && K.f.age < .5 && boot === 'ankle' ? .03 : .012;
  const X = [-.078, -.074, -.055, -.02, .02, .06, .1, .138, .165, .183, .188], top = [.045, .07, .082, .086, .078, .062, .05, .044, .037, .025, .018], wd = [.012, .026, .034, .036, .037, .042, .046, .043, .033, .017, .003], n = X.length - 1, bone = x => x > .06 ? two(FT, TO, sm(.075, .125, x)) : two(SH, FT, 1);
  const pick = q === 2 ? [0, 2, 5, 8, 10] : q === 1 ? [0, 1, 3, 5, 7, 9, 10] : X.map((_, i) => i), sole = tr ? .026 : boot === 'wellie' ? .022 : .014, side = x => s * (x > 0 ? .006 * sin(x * 14) : 0);
  const shine = tr ? .75 : boot === 'wellie' ? .4 : .38; m.mat(tr ? LAY.LEATHER : boot === 'wellie' ? LAY.RUBBER : LAY.LEATHER, 3, shine).art(tr ? 'trainer' : null).tint(Q.tint);
  m.grid(nu, pick.length - 1, (a, b, i, j) => { const e = pick[j], x = X[e] * k, th = (a - .5) * TAU, c = cos(th), sn = sin(th), h = top[e] * (tr ? 1.08 : 1), y0 = sole * .6; v.x = x - .012; v.y = y0 + (c * .5 + .5) * (h - y0) * (1 + .1 * sin(th * 2) * 0); v.z = z + side(X[e]) + pw(sn, .8) * wd[e] * w * (c > 0 ? 1 - c * .25 : 1); v.u = b; v.w = .5 - c * .4; v.s = c < -.5 ? .5 : 1; bone(X[e]); }, { in: [.05, .03, z] });
  // the sole, a bit proud of it, and a heel
  m.mat(LAY.RUBBER, 3, .8).art().tint(tr ? [.8, .8, .78] : boot === 'wellie' ? [Q.tint[0] * .5, Q.tint[1] * .5, Q.tint[2] * .5] : [.035, .025, .02]);
  if (q < 2) m.grid(nu, pick.length - 1, (a, b, i, j) => { const e = pick[j], x = X[e] * (1 + .02 / 1) * k, th = (a - .5) * TAU, c = cos(th), sn = sin(th), hh = X[e] < -.02 ? sole + (heel > .02 ? .004 : 0) : sole * .8; v.x = x - .012; v.y = max(.001, (c > 0 ? hh : 0) + (X[e] > .15 ? .006 * sm(.15, .188, X[e]) : 0)); v.z = z + side(X[e]) + Math.sign(sn) * Math.pow(abs(sn), .5) * (wd[e] + .003) * w; bone(X[e]); }, { in: [.05, sole * .4, z] });
  if (tr && q === 0) { m.mat(LAY.CORD, 0, .8).tint([.9, .9, .9]); for (let i = 0; i < 4; i++) { const x = .01 + i * .02; m.tube([[x, .083 - i * .009, z - .022, .003, .003], [x, .089 - i * .0092, z, .003, .003], [x, .083 - i * .009, z + .022, .003, .003]], 4, FT, { A: [1, 0, 0], B: [0, 1, 0] }); } }
  if (boot === 'wellie') { m.mat(LAY.RUBBER, 3, .38).tint(Q.tint); m.tube([[-.013, .372, z, .055, .05, .3], [-.012, .378, z, .066, .061], [-.013, .36, z, .067, .062], [-.013, .352, z, .063, .058], [-.017, .28, z, .062, .055], [-.017, .2, z, .054, .048], [-.014, .14, z, .05, .045], [-.008, .1, z, .053, .044], [-.002, .06, z, .058, .042], [0, .03, z, .056, .04]].filter((_, i) => q < 2 || i % 3 === 1), [14, 9, 6][q], y => two(SH, FT, sm(.16, .09, y)), { f: (th, j) => { const y = v.y, d = .0035 * Math.exp(-((y - .14) ** 2) * 700) * sin(y * 260); v.x += cos(th) * d; v.z += sin(th) * d; } }); }
  else if (boot === 'sock') { m.mat(LAY.CORD, 0, .95).art().tint(K.sock || [.02, .3, .08]); m.tube([[-.004, .425, z, .05, .046, .5], [-.004, .432, z, .063 * lw + .004, .06 * lw + .002], [-.005, .4, z, .066 * lw + .004, .061 * lw + .002], [-.012, .34, z, .068 * lw + .002, .06 * lw + .002], [-.014, .29, z, .0625 * lw, .056 * lw], [-.0145, .22, z, .053 * lw, .049 * lw], [-.015, .16, z, .042, .04], [-.013, .07, z, .041, .037]], [12, 8, 5][q], y => two(SH, FT, sm(.13, .07, y))); }
  else if (boot) m.mat(LAY.LEATHER, 3, .45).tint(Q.tint).tube((cover => cover ? A => A.slice(3) : A => A)(!/^(s_tights|s_fish|skin)$/.test(K.legs.tile))([[-.014, .172, z, .042, .038, .4], [-.014, .178, z, .049, .045], [-.014, .14, z, .046, .042], [-.012, .1, z, .046, .041], [-.004, .065, z, .052, .038], [0, .04, z, .05, .036]]), [12, 8, 5][q], y => two(SH, FT, sm(.13, .07, y)));
}

// ---------------------------------------------------------------- hats and the like
function hats(m, K, q, L) {
  const h = K.hat, c = K.hatTint, n = [22, 13, 8][q], H = B.HEAD, G = o => (th, j) => { if (o) o(th, j); };
  const lat = (R, o = {}) => m.tube(R.map(r => [r[1], HY + r[0], r[4] || 0, r[2], r[3], r[5]]), n, H, o), skullAt = (th, y, g) => skin(K, L, th, y, g);
  if (h === 'cap') {   // a flat cap: low, full at the sides, dropped over a stiff peak, a button on the crown
    m.mat(LAY.TWEED, 0, .95, .25).tint(c); m.grid(n, q === 2 ? 4 : q ? 6 : 10, (a, b, i, j) => { const nv = q === 2 ? 4 : q ? 6 : 10, th = (a - .5) * TAU, cs = cos(th), sn = sin(th), t = j / nv; if (t < .14) { const p = skullAt(th, .15 + (cs > 0 ? .002 : -.02 * -cs), .004); v.x = p.x; v.z = p.z; v.y = p.y - .002 + t * .05; v.s = .6; } else { const u = (t - .14) / .86, r = cos(Math.pow(u, 1.25) * PI / 2), puffy = sin(min(1, u * 1.6) * PI) * .009; v.x = -.002 + (cs > 0 ? cs * (.126 + puffy * .4) : cs * (.107 + puffy)) * r - .012 * (1 - r); v.z = sn * (.088 + puffy) * r; v.y = HY + .158 + (cs > 0 ? .0 : .018 * cs) * (1 - u) + .058 * sin(Math.pow(u, .85) * PI / 2) - max(0, cs) * .03 * r * u * 1.3 + (cs < 0 ? .012 * u * -cs * r : 0); v.s = 1 - .25 * sm(.25, 0, u); } one(H); }, { in: [0, HY + .16, 0] });
    if (q < 2) { m.ball(-.016, HY + .2155, 0, .0055, .0025, .0055, H, 6, 3); }
    m.tint(c, .9); m.grid(q === 2 ? 5 : 12, 5, (a, b, i, j) => { const th = (a - .5) * 1.86, r = j < 3 ? j / 2 : (5 - j) / 2, p = skullAt(th, .158, .004), o = .05 * Math.pow(max(0, cos(th * 1.68)), .6) * min(1, r); v.x = p.x + o; v.z = p.z * (1 + .05 * r); v.y = HY + .166 - r * .009 - (p.z * p.z) * 1.2 * (.4 + r * .5) - (j >= 3 ? .0055 : 0) + (j === 2 ? -.002 : 0); v.s = j >= 3 ? .5 : 1; one(H); }, { in: [.1, HY + .15, 0] });
  } else if (h === 'beanie' || h === 'bobble') {
    const ears = K.earsUnder === false ? 0 : .03; m.mat(LAY.CORD, 0, .97).tint(c); m.grid(n, q ? 7 : 12, (a, b, i, j) => { const nv = q ? 7 : 12, th = (a - .5) * TAU, t = j / nv, back = max(0, -cos(th)), y0 = .148 - ears * abs(sin(th)) - .03 * back, y = t < .3 ? mix(y0, y0 + .042, t / .3) : mix(y0 + .036, .2318, Math.pow((t - .3) / .7, .75)), g = t < .3 ? .0125 + .004 * sin(t / .3 * PI) : .0085 + .013 * sm(.17, .235, y), p = skullAt(th, min(.2318, y), g * (1 - sm(.84, 1, t))); v.x = p.x; v.z = p.z; v.y = p.y + g * sm(.18, .232, y) * 1.3; v.s = t === 0 ? .5 : 1; one(H); }, { in: [0, HY + .12, 0] });
    if (h === 'bobble') m.mat(LAY.CURL, 0, 1).tint(K.bobTint || [.9, .9, .9]).ball(-.004, HY + .283, 0, .036, .034, .036, H, q ? 7 : 12, q ? 5 : 8);
  } else if (h === 'peak') {   // a guard's: a band, a wide flat crown, a shiny peak, a badge
    m.mat(LAY.WOOL, 0, .8).tint(c); m.grid(n, q ? 7 : 11, (a, b, i, j) => { const nv = q ? 7 : 11, th = (a - .5) * TAU, cs = cos(th), sn = sin(th), T = PK, y = T(j / nv, 0), f = T(j / nv, 1), w = T(j / nv, 2); v.x = -.004 + cs * f + .004; v.z = sn * w; v.y = HY + y + .012 * cs * sm(.17, .2, y) * f / .1; v.s = j === 0 ? .4 : 1; one(H); }, { in: [0, HY + .19, 0] });
    m.mat(LAY.FLAT, 0, .7).tint([.03, .05, .14]); lat([[.147, .001, .107, .094], [.172, .001, .1075, .0945]]); m.mat(LAY.FLAT, 3, .12).tint([.012, .012, .015]); peak(m, L, K, q, .05, .02, 1.5, .15); m.mat(LAY.FLAT, 3, .2).tint([.8, .62, .22]); m.ball(.113, HY + .185, 0, .006, .016, .013, H, 7, 4);
  } else if (h === 'santa') {
    m.mat(LAY.CURL, 0, 1).tint([1.3, 1.3, 1.28]); lat([[.134, -.002, .1, .087], [.136, -.002, .118, .104], [.155, -.002, .125, .111], [.176, -.002, .118, .104], [.182, -.002, .09, .08]]); m.mat(LAY.WOOL, 0, .95, .5).tint(c); m.tube([[-.002, 1.693, 0, .102, .09], [-.012, 1.74, .005, .09, .08], [-.038, 1.79, .02, .068, .06], [-.082, 1.815, .05, .045, .043], [-.12, 1.785, .08, .03, .03], [-.14, 1.73, .098, .02, .02]], n, H); m.mat(LAY.CURL, 0, 1).tint([1.3, 1.3, 1.28]).ball(-.142, HY + .19, .1, .036, .036, .036, H, 10, 7);
  } else if (h === 'hard') {
    m.mat(LAY.FLAT, 3, .3).tint(c); lat([[.135, .012, .134, .112, 0, .4], [.14, .014, .137, .115], [.146, .012, .13, .112], [.15, -.002, .112, .099], [.175, -.002, .114, .101], [.2, -.002, .109, .096], [.225, -.003, .094, .082], [.244, -.004, .067, .058], [.256, -.004, .03, .027], [.259, -.004, 0, 0]]); if (q < 2) for (const z of [-.034, 0, .034]) m.tint(c, .92).tube([[-.085, HY + .215, z, .001, .004], [-.05, HY + .2505 - abs(z) * .16, z, .005, .007], [0, HY + .263 - abs(z) * .16, z, .006, .008], [.05, HY + .247 - abs(z) * .16, z, .005, .007], [.085, HY + .212, z, .001, .004]], 6, H, { A: [0, 1, 0] });
  } else if (h === 'cowboy') {
    m.mat(LAY.LEATHER, 3, .8).tint(c); const cu = () => { const d = abs(v.z); if (d > .085) v.y += (d - .085) * .75; v.y -= max(0, abs(v.x) - .12) * .25; }; m.tube([[0, HY + .144, 0, .1, .088, .4], [0, HY + .147, 0, .15, .13, .5], [0, HY + .147, 0, .205, .178, .7], [0, HY + .152, 0, .207, .18], [0, HY + .155, 0, .15, .13], [0, HY + .16, 0, .109, .095]], n + 4, H, { f: cu });
    m.grid(n, q ? 6 : 10, (a, b) => { const th = (a - .5) * TAU, cs = cos(th), sn = sin(th), y = b < .75 ? b / .75 : 1, r = b < .75 ? 1 - .14 * y * y : (1 - b) / .25 * .86, pinch = b > .4 ? .24 * max(0, cs) * abs(sn) : 0; v.x = cs * .107 * r; v.z = sn * .093 * r * (1 - pinch); v.y = HY + .155 + .118 * y - (b > .75 ? .022 * sin((b - .75) / .25 * PI / 2) * (1 - abs(sn) * .2) : 0) + (cs > 0 ? 0 : .004); one(H); }, { in: [0, HY + .2, 0] }); m.mat(LAY.FLAT, 0, .6).tint(K.bandTint || [.02, .015, .01]); lat([[.158, 0, .109, .095], [.16, 0, .112, .098], [.18, 0, .11, .096], [.182, 0, .106, .092]]);
  } else if (h === 'beret') {
    m.mat(LAY.WOOL, 0, .95).tint(c); m.tube([[-.004, 1.662, 0, .1, .087, .5], [-.004, 1.668, 0, .107, .094], [-.004, 1.685, 0, .109, .096], [-.002, 1.708, .02, .126, .12], [-.004, 1.727, .03, .115, .112], [-.004, 1.738, .026, .062, .062], [-.004, 1.739, .022, 0, 0]], n, H); m.mat(LAY.FLAT, 3, .25).tint([.8, .62, .22]).ball(.105, HY + .172, -.036, .005, .013, .011, H, 6, 4);
  } else if (h === 'band') { m.mat(LAY.CORD, 0, .95).tint(c); m.grid(n, 4, (a, b) => { const th = (a - .5) * TAU, y = .15 + .034 * b - .012 * max(0, -cos(th)), p = skullAt(th, y, .012 + .004 * sin(b * PI)); v.x = p.x; v.y = p.y; v.z = p.z; one(H); }, { in: [0, HY + .16, 0] }); }
  else if (h === 'scarf') {   // a headscarf, knotted under the chin
    m.mat(LAY.COTTON, 0, .75, .5, 1).art('t_dress').tint(c || [1, 1, 1]); m.grid([28, 16, 9][q], [10, 7, 4][q], (a, b, i, j) => { const th = (a - .5) * TAU, A = abs(th), l = A < .8 ? .188 : A < 1.35 ? mix(.188, .035, (A - .8) / .55) : mix(.035, -.035, min(1, (A - 1.35) / .8)), y = mix(l, .2318, Math.pow(b, .85)), p = skullAt(th, max(y, 0), (.019 + .004 * sin(th * 7) * (1 - b)) * (1 - sm(.85, 1, b))); v.x = p.x - (y < 0 ? .012 : 0); v.y = HY + y + .014 * sm(.18, .232, y); v.z = p.z; v.u = a; v.w = 1 - b; v.s = b === 0 ? .6 : 1; two(B.HEAD, B.NECK, sm(.02, -.03, y) * .6); }, { in: [0, HY + .12, 0] });
    for (const s of [-1, 1]) m.tube([[-.012, 1.565, s * .073, .014, .006], [.03, 1.527, s * .055, .015, .006], [.066, 1.505, s * .022, .013, .007], [.074, 1.5, s * .002, .008, .006]], 6, B.HEAD); m.ball(.076, 1.498, 0, .012, .013, .015, B.HEAD, 7, 5); m.tube([[.074, 1.497, 0, .005, .01], [.083, 1.475, .008, .006, .022], [.082, 1.442, .013, .004, .027], [.081, 1.44, .013, .001, .02]], 6, y => two(B.HEAD, B.CHEST, sm(1.49, 1.44, y) * .6)).art();
  }
}
const PK = table([[0, .146, .1, .087], [.05, .147, .107, .094], [.3, .178, .108, .095], [.45, .194, .124, .11], [.58, .207, .137, .123], [.68, .215, .137, .123], [.8, .221, .118, .106], [.92, .224, .06, .054], [1, .225, 0, 0]]);
function peak(m, L, K, q, out, drop, wide, y) { m.grid(q ? 8 : 14, 5, (a, b, i, j) => { const th = (a - .5) * wide, r = j < 3 ? j / 2 : (5 - j) / 2, p = skin(K, L, th, y, .008); v.x = p.x + out * Math.pow(max(0, cos(th * 3.1 / wide)), .6) * min(1, r); v.z = p.z * (1 + .04 * r); v.y = HY + y + .004 - r * drop - p.z * p.z * 1.6 * r - (j >= 3 ? .003 : 0); v.s = j >= 3 ? .5 : 1; one(B.HEAD); }, { in: [.1, HY + y - .01, 0] }); }
function glasses(m, K, q) {
  if (q > 1) return; m.mat(LAY.FLAT, 3, .3).tint(K.glasses); const y = HY + .1165, n = q ? 8 : 16, cw = .0235, ch = K.f.male > .5 ? .0165 : .0185;
  for (const s of [-1, 1]) { m.grid(n, 4, (a, b) => { const t = a * TAU, r = b * TAU, R = .00135 * (q ? 1.4 : 1), ca = pw(cos(t), .8), sa = pw(sin(t), .8), k = 1 + cos(r) * R / cw; v.z = s * .0325 + ca * cw * k; v.y = y + sa * ch * k; v.x = .0855 + sin(r) * R - (v.z * s - .01) * .2; one(B.HEAD); }, { in: [.0835, y, s * .0325] }); m.tube([[.0775, y + .006, s * .056, .0016, .0022], [.05, y + .006, s * .0765, .0016, .0022], [.0, y + .004, s * .0805, .0016, .0022], [-.02, y - .012, s * .079, .0015, .002]], 4, B.HEAD, { A: [0, 0, 1], B: [0, 1, 0] }); }
  m.tube([[.087, y + .003, -.0095, .0015, .0015], [.091, y + .005, 0, .0015, .0018], [.087, y + .003, .0095, .0015, .0015]], 4, B.HEAD, { A: [1, 0, 0], B: [0, 1, 0] });
}

// ---------------------------------------------------------------- what they carry
function things(m, K, q, P, S) {
  const [px, py, pz] = P[B.PROP], pr = B.PROP, bel = K.belly || 0, c = K.propTint || [.1, .06, .04];
  const strap = (l, w) => { m.mat(LAY.LEATHER, 3, .5).tint(c, .8); for (const s of [-1, 1]) m.tube([[px + s * w, py - l, pz, .005, .005], [px + s * w * .85, py - l * .45, pz, .005, .005], [px, py - .004, pz, .005, .005]], 4, pr); };
  if (K.prop === 'handbag') { strap(.15, .055); m.mat(LAY.LEATHER, 3, .45).art('bag').tint(c); m.tube([[px, py - .145, pz, 0, 0], [px, py - .147, pz, .1, .022], [px, py - .16, pz, .108, .034], [px, py - .24, pz, .126, .05], [px, py - .3, pz, .128, .052], [px, py - .312, pz, .115, .044, .6], [px, py - .314, pz, 0, 0, .5]], q ? 8 : 14, pr, { e: .6 }).art(); if (!q) m.mat(LAY.FLAT, 3, .2).tint([.8, .62, .25]).ball(px + .0, py - .155, pz + .037, .012, .008, .005, pr, 6, 4); }
  else if (K.prop === 'shopping') { strap(.19, .07); m.mat(LAY.SHELL, 0, .5, .8, 1).art('bag').tint(c).tube([[px, py - .195, pz, 0, 0], [px, py - .197, pz, .12, .045, .5], [px, py - .21, pz, .125, .05], [px, py - .33, pz, .142, .07], [px, py - .43, pz, .138, .072], [px, py - .455, pz, .12, .06, .6], [px, py - .458, pz, 0, 0, .5]], q ? 8 : 14, pr, { e: .6 }).art(); m.mat(LAY.FLAT, 0, .7).tint([.1, .28, .05]).ball(px + .045, py - .185, pz + .01, .032, .045, .028, pr, 7, 5).tint([.62, .4, .16]).ball(px - .045, py - .175, pz, .02, .08, .02, pr, 7, 5); }
  else if (K.prop === 'stick') { m.mat(LAY.LEATHER, 3, .4).tint([.3, .17, .08]).tube([[px + .03, py + .028, pz, .006, .006], [px + .03, py + .02, pz, .012, .012], [px + .024, py - .05, pz, .011, .011], [px + .03, .03, pz, .0085, .0085]], q ? 5 : 8, pr).tube([[px - .078, py - .015, pz, 0, 0], [px - .074, py + .002, pz, .011, .011], [px - .036, py + .028, pz, .013, .013], [px + .008, py + .035, pz, .0135, .0135], [px + .031, py + .02, pz, .0125, .0125], [px + .034, py, pz, .009, .009]], q ? 5 : 8, pr, { A: [0, 1, 0], B: [0, 0, 1] }).mat(LAY.RUBBER, 3, .8).tint([.03, .03, .03]).tube([[px + .03, .032, pz, .012, .012], [px + .03, .004, pz, .013, .013], [px + .03, .003, pz, 0, 0]], 7, pr); }
  else if (K.prop === 'phone') { m.mat(LAY.FLAT, 3, .2).tint([.015, .015, .018]).box(px + .034, py - .012, pz - .014, .07, .14, .0095, pr).tint([.35, .55, .8]).box(px + .034, py - .012, pz - .0195, .062, .128, .001, pr); }
  else if (K.prop === 'cup') m.mat(LAY.FLAT, 3, .5).art('cup').tint([1, 1, 1]).tube([[px + .03, py + .078, pz - .01, 0, 0], [px + .03, py + .079, pz - .01, .036, .036], [px + .03, py + .058, pz - .01, .037, .037], [px + .03, py - .046, pz - .01, .027, .027], [px + .03, py - .048, pz - .01, 0, 0]], q ? 7 : 12, pr).art();
  else if (K.prop === 'cig' && q < 2) { m.mat(LAY.FLAT, 0, .9).tint([.95, .93, .88]).tube([[px + .018, py - .062, pz - .012, .0036, .0036], [px + .05, py - .066, pz - .014, .0036, .0036]], 5, pr, { A: [0, 1, 0] }).tint([1.9, .5, .06]).tube([[px + .05, py - .066, pz - .014, .0038, .0038], [px + .057, py - .0668, pz - .0145, .003, .003], [px + .058, py - .067, pz - .0145, 0, 0]], 5, pr, { A: [0, 1, 0] }); }
  if (K.instr === 'accordion') m.mat(LAY.FLAT, 3, .35).art('accordion').tint([1, 1, 1]).tube([[.235 + bel, 1.345, 0, .001, .001], [.235 + bel, 1.342, 0, .085, .17], [.235 + bel, 1.04, 0, .085, .17], [.235 + bel, 1.037, 0, 0, 0]], 16, B.CHEST, { e: .35 }).art();
  else if (K.instr === 'guitar') {
    const D = [0, .34, -.94], U = [0, .94, .34], at = (d, u = 0, x = .165) => [x + bel, 1.1 + D[1] * d + U[1] * u, .05 + D[2] * d + U[2] * u]; m.mat(LAY.FLAT, 3, .22).art('guitar').tint([1, 1, 1]);
    m.tube([[-.25, 0, 0], [-.247, .1, .04], [-.21, .152, .048], [-.15, .163, .05], [-.09, .138, .05], [-.05, .12, .05], [0, .126, .05], [.06, .135, .05], [.11, .112, .047], [.132, .06, .04], [.135, 0, 0]].map(([d, a, b]) => [...at(d), b, a]), q ? 10 : 18, B.CHEST, { A: [1, 0, 0], B: U, f: (th, j) => { v.w = min(1, j / 10); } }).art();
    m.mat(LAY.LEATHER, 3, .35).tint([.13, .06, .03]).tube([[.12, .02, .026], [.5, .016, .022], [.51, .018, .035], [.6, .014, .04], [.605, 0, 0]].map(([d, a, b]) => [...at(d, 0, .193), a, b]), 6, B.CHEST, { A: [1, 0, 0], B: U }); patchStrap(m, S, q);
  }
  if (K.rucksack && q < 2) { m.mat(LAY.SHELL, 0, .7, .4).tint(K.rucksack); m.tube([[-.15, 1.43, 0, 0, 0], [-.15, 1.425, 0, .05, .1], [-.165, 1.35, 0, .075, .13], [-.17, 1.18, 0, .085, .138], [-.165, 1.07, 0, .07, .125], [-.165, 1.06, 0, 0, 0]], q ? 9 : 16, B.CHEST, { e: .65 }); for (const s of [-1, 1]) { m.tint(K.rucksack, .5); patch(m, S, 2, 8, s * .55, s * .78, 1.44, 1.16, .012); } }
  if (K.tote) { const h = K.hip ?? 1, z = -.24 * h; m.mat(LAY.LEATHER, 3, .55, .3).art('bag').tint(K.tote).tube([[-.01, 1.02, z, 0, 0], [-.01, 1.018, z, .125, .03, .6], [-.01, .9, z, .145, .052], [-.01, .78, z, .138, .054], [-.01, .762, z, .12, .045, .6], [-.01, .76, z, 0, 0]], q ? 8 : 14, y => two(B.PEL, B.ABD, .4), { e: .6 }).art(); m.tint(K.tote, .6); for (const x of [-.06, .06]) m.tube([[x, 1.01, z, .005, .008], [x * .8, 1.2, z + .004, .005, .008], [x * .35, 1.4, z + .045, .005, .008], [x * .2, 1.468, -.12, .005, .008], [x * .2, 1.478, -.09, .005, .008]], 4, B.CHEST); }
  if (K.veil) m.mat(LAY.COTTON, 0, .7, .6, 1).tint(K.veil).tube([[-.075, HY + .235, 0, .02, .05], [-.1, HY + .2, 0, .028, .1], [-.13, HY + .1, 0, .026, .125], [-.15, HY - .06, 0, .024, .15], [-.17, HY - .2, 0, .02, .165], [-.17, HY - .205, 0, .001, .15]], q ? 9 : 16, y => two(B.HEAD, B.CHEST, sm(1.5, 1.35, y) * .7));
  if (K.earring && q === 0) for (const s of [-1, 1]) m.mat(LAY.FLAT, 3, .15).tint([.85, .65, .25]).ball(.002, HY + .078, s * .082, .004, .006, .004, B.HEAD, 6, 4);
}
function patchStrap(m, S, q) { m.mat(LAY.LEATHER, 3, .6).tint([.05, .03, .02]); patch(m, S, 2, 10, b => mix(-.95, .75, b), b => mix(-.95, .75, b) + .22, 1.44, 1.06, .011); }

// ---------------------------------------------------------------- all of it
export function castPerson(m, K, q, P) {
  m.begin(); const L = faceOf(K); sq = K.hat && K.hat !== 'band' ? 1 : 0; head(m, K, q, K.skinC); if (!(K.hat === 'scarf')) hair(m, K, q, L); if (K.beard) beard(m, K, q, L, K.beard.col, K.beard.long || 0); sq = 0; if (K.hat) hats(m, K, q, L); if (K.glasses) glasses(m, K, q);
  const S = top(m, K, q); arms(m, K, q, S, P); legs(m, K, q, P); things(m, K, q, P, S); return m;
}
