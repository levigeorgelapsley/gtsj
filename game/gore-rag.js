// Bodies gone limp, for game/gore.js: thirteen points held together by sticks, thrown, dropped, dragged and driven over, and worked out again as the
// fourteen bones people/people.js draws somebody with. Everything's in the scene's terms: x, height, y. A body that's lying still costs nothing.
import { B, PIVOT, PARENT } from '../people/bodies.js';
import { roofAt } from './places.js';
import { B as N } from '../real/people-shapes.js';   // (the bones of the people in real/people.js: thirty-four, and the first fourteen are the same ones)

export const SL = 0, SR = 1, HL = 2, HR = 3, HD = 4, EL = 5, ER = 6, WL = 7, WR = 8, KL = 9, KR = 10, FL = 11, FR = 12;
const NP = 13, NB = 14, NB2 = 34, MAX = 30, STEP = 1 / 110, GRAV = 560;
const REST = [[0, 1.405, -.185], [0, 1.405, .185], [0, .915, -.088], [0, .915, .088], [0, 1.62, 0], [0, 1.135, -.2], [0, 1.135, .2], [.01, .83, -.213], [.01, .83, .213], [.004, .5, -.094], [.004, .5, .094], [-.02, .085, -.097], [-.02, .085, .097]];
const ON = [B.CHEST, B.CHEST, B.PEL, B.PEL, B.HEAD, B.ARL, B.ARR, B.FOL, B.FOR, B.THL, B.THR, B.SHL, B.SHR];   // (the bone each is a spot on)
const FAT = [2, 2, 2.1, 2.1, 1.9, .85, .85, .65, .65, 1.15, 1.15, .9, .9], LIGHT = [.8, .8, .7, .7, 1.1, 1.3, 1.3, 1.6, 1.6, 1, 1, 1.3, 1.3];
const far = (a, b) => Math.hypot(REST[a][0] - REST[b][0], REST[a][1] - REST[b][1], REST[a][2] - REST[b][2]);
const STICKS = [[SL, SR], [HL, HR], [SL, HL], [SR, HR], [SL, HR], [SR, HL], [HD, SL], [HD, SR], [SL, EL], [SR, ER], [EL, WL], [ER, WR], [HL, KL], [HR, KR], [KL, FL], [KR, FR]].map(([a, b]) => [a, b, far(a, b)]);
const APART = [[HD, HL, .60], [HD, HR, .60], [SL, KL, .36], [SR, KR, .36], [WL, SL, .2], [WR, SR, .2], [HL, FL, .34], [HR, FR, .34], [KL, KR, .13], [FL, FR, .11], [EL, ER, .3], [WL, HD, .17], [WR, HD, .17], [EL, HL, .16], [ER, HR, .16], [WL, HL, .12], [WR, HR, .12]];
const LIMB = [[B.ARL, B.CHEST, SL, EL], [B.ARR, B.CHEST, SR, ER], [B.FOL, B.ARL, EL, WL], [B.FOR, B.ARR, ER, WR], [B.THL, B.PEL, HL, KL], [B.THR, B.PEL, HR, KR], [B.SHL, B.THL, KL, FL], [B.SHR, B.THR, KR, FR]];

export function makeRags(R, on) {   // on: { thump(r, k, v): a bit of them's hit something hard, still(r): stopped, over(r, c, v): driven over }
  const { E, G, THREE, groundH, clamp } = R, V3 = () => new THREE.Vector3(), Qn = () => new THREE.Quaternion(), UP = V3().set(0, 1, 0), a = V3(), b = V3(), c = V3(), z = V3(), y = V3(), f = V3(), M = new THREE.Matrix4();
  const restDir = LIMB.map(([, , i, j]) => V3().set(REST[j][0] - REST[i][0], REST[j][1] - REST[i][1], REST[j][2] - REST[i][2]).normalize()), qs = Array.from({ length: NB }, Qn), qt = Qn(), at = Array.from({ length: NB }, V3), footQ = Qn().setFromAxisAngle(V3().set(0, 0, 1), -.55);
  const pool = Array.from({ length: MAX }, () => ({ p: null, x: new Float32Array(NP * 3), o: new Float32Array(NP * 3), m: new Float32Array(NB2 * 12), pv: null, K: null, rest: REST, L: null, fat: FAT, box: [], nb: 0, on: false }));

  // ---------------------------------------------------------------- what's solid near them
  const topOf = o => { const g = o.g0 ??= o.base ?? groundH(o.x, o.y); return o.top !== undefined ? o.top : g + (o.shed ? 48 : o.church ? 96 : 12 + (o.levels ?? 1) * 34); };
  function around(r) {
    const X = r.x[0], Y = r.x[2]; r.nb = 0; const put = (x, y, w, h, ang, lo, hi, car, o = null) => { const q = r.box[r.nb] ||= {}; r.nb++; q.x = x; q.y = y; q.c = Math.cos(ang); q.s = Math.sin(ang); q.w = w; q.h = h; q.lo = lo; q.hi = hi; q.car = car; q.o = o; };
    if (X > R.INSIDE) { const K = R.interiors?.room; r.room = K || null; if (K) for (const s of K.solids) put(K.ox + s.x, K.oy + s.y, s.hw, s.hh, s.a, -9, s.top ?? 22, null); return; } r.room = null;
    for (const o of E.bldsBy(X, Y)) { if (Math.hypot(o.x - X, o.y - Y) > Math.hypot(o.w, o.h) / 2 + 110) continue; const t = topOf(o); put(o.x, o.y, o.w / 2, o.h / 2, o.a, t - 400, t, null, o.front && !o.church ? o : null); if (r.nb > 10) break; }
    for (const o of E.treesBy(X, Y)) if (Math.abs(o.x - X) < 90 && Math.abs(o.y - Y) < 90 && r.nb < 14) { const w = Math.max(1.5, o.r * .14); put(o.x, o.y, w, w, 0, -1e4, groundH(o.x, o.y) + 70, null); }
  }
  // a car's shape, near enough: bonnet, windscreen, roof and boot. u: how far along it, -1 the back to 1 the front
  const deck = (c, u) => c.bike ? 12 : c.type === 'van' || c.type === 'tractor' || c.len > 78 ? (u > .72 ? 22 : 38) : u > .5 ? 13.5 + (1 - u) * 3 : u > .16 ? 15 + (.5 - u) * 30 : u > -.62 ? 25 : u > -.8 ? 25 - (-.62 - u) * 45 : 16.5;
  const under = c => (c.boat || c.air) && c.zz !== undefined ? c.zz : groundH(c.x, c.y) + (c.alt || 0) + (c.hopH || 0);

  // ---------------------------------------------------------------- picking them up
  function limp(p, how = {}) {   // gone from whatever they were at. how: { vx, vy, vh (their speed), spin, trip (feet go first), dead }
    let r = p.rag; if (!r) { r = pool.find(q => !q.p) || pool.filter(q => !q.p.dead && !q.p.me).sort((a, b) => b.still - a.still)[0]; if (!r) return null; if (r.p) drop(r.p); r.p = p; p.rag = r; } const src = E.creatures?.bodyOf?.(p), s = r.s = src ? src.s : 17.2; measure(r, src); const REST = r.rest, X = r.x, O = r.o, D = src && src.data, base = src ? src.at : 0;
    if (D && D[base] * D[base] + D[base + 4] * D[base + 4] + D[base + 8] * D[base + 8] > 1) for (let i = 0; i < NP; i++) { const m = base + ON[i] * 12, q = REST[i]; for (let k = 0; k < 3; k++) X[i * 3 + k] = D[m + k * 4] * q[0] + D[m + k * 4 + 1] * q[1] + D[m + k * 4 + 2] * q[2] + D[m + k * 4 + 3]; }
    if (!D || !(Math.hypot(X[0] - p.x, X[2] - p.y) < 40)) { const g = groundH(p.x, p.y) + Math.max(0, p.z || 0), A = p.face ?? 0, C = Math.cos(A), S = Math.sin(A); for (let i = 0; i < NP; i++) { const q = REST[i]; X[i * 3] = p.x + (q[0] * C - q[2] * S) * s; X[i * 3 + 1] = g + q[1] * s; X[i * 3 + 2] = p.y + (q[0] * S + q[2] * C) * s; } }
    const vx = how.vx || 0, vy = how.vy || 0, vh = how.vh || 0, l = Math.hypot(vx, vy) || 1, trip = how.trip || 0, sp = how.spin || 0; let mh = 0; for (let i = 0; i < NP; i++) mh += X[i * 3 + 1] / NP;
    for (let i = 0; i < NP; i++) { const up = (X[i * 3 + 1] - mh) / s, w = 1 - trip * up * .9, j = Math.sin(i * 7.7 + p.x) * .06, roll = up * sp; O[i * 3] = X[i * 3] - (vx * w + vx / l * roll * 60 + vy * j) * STEP; O[i * 3 + 1] = X[i * 3 + 1] - (vh + j * 60) * STEP; O[i * 3 + 2] = X[i * 3 + 2] - (vy * w + vy / l * roll * 60 - vx * j) * STEP; }
    r.on = true; r.still = 0; r.age = 0; r.acc = STEP; r.near = 0; r.turn = (Math.sin(p.x * 3.1) * .9); r.wet = false; r.car = null; r.hitT = 0; r.dx = r.dy = r.dz = 0; r.fresh = true; around(r); pose(r); return r;
  }
  function drop(p) { const r = p.rag; if (r) { r.p = null; r.on = false; p.rag = null; } }
  // a shove at a point (k), or all over (k < 0)
  function push(r, k, vx, vy, vh, wide = .35) { wake(r); const X = r.x, O = r.o; for (let i = 0; i < NP; i++) { const w = k < 0 ? 1 : i === k ? 1 : Math.max(0, wide * (1 - Math.hypot(X[i * 3] - X[k * 3], X[i * 3 + 1] - X[k * 3 + 1], X[i * 3 + 2] - X[k * 3 + 2]) / (r.s * .9))); if (w <= 0) continue; O[i * 3] -= vx * w * STEP; O[i * 3 + 1] -= vh * w * STEP; O[i * 3 + 2] -= vy * w * STEP; } }
  function wake(r) { if (r.on) return; r.on = true; r.still = 0; r.age = Math.min(r.age, 2); r.near = 0; for (let i = 0; i < NP * 3; i++) r.o[i] = r.x[i]; around(r); }
  function nearest(r, x, h, y) { let k = 0, bd = 1e9; for (let i = 0; i < NP; i++) { const d = (r.x[i * 3] - x) ** 2 + (r.x[i * 3 + 1] - h) ** 2 + (r.x[i * 3 + 2] - y) ** 2; if (d < bd) { bd = d; k = i; } } return k; }

  // ---------------------------------------------------------------- a step
  function step(r) {
    const X = r.x, O = r.o, s = r.s, keep = r.wet ? .965 : .9985, gone = r.p.severed; let most = 0;
    for (let i = 0; i < NP; i++) { const k = i * 3; let vx = (X[k] - O[k]) * keep, vh = (X[k + 1] - O[k + 1]) * keep, vy = (X[k + 2] - O[k + 2]) * keep; const v = Math.hypot(vx, vh, vy), top = 900 * STEP; if (v > top) { vx *= top / v; vh *= top / v; vy *= top / v; } if (v > most) most = v; O[k] = X[k]; O[k + 1] = X[k + 1]; O[k + 2] = X[k + 2]; X[k] += vx; X[k + 1] += vh - GRAV * STEP * STEP; X[k + 2] += vy; }
    r.v = most / STEP;
    for (let n = 0; n < 5; n++) {
      for (let q = 0; q < STICKS.length; q++) { const [i, j] = STICKS[q]; hold(X, i * 3, j * 3, r.L[q] * s, 0, LIGHT[i], LIGHT[j]); } for (const [i, j, L] of APART) hold(X, i * 3, j * 3, L * s, 1, LIGHT[i], LIGHT[j]);
      // knees bend the one way and elbows the other
      frame(r); for (const [h, k, e, d] of [[HL, KL, FL, 1], [HR, KR, FR, 1], [SL, EL, WL, -1], [SR, ER, WR, -1]]) { const H = h * 3, K = k * 3, F = e * 3, w = d * ((X[K] - (X[H] + X[F]) / 2) * f.x + (X[K + 1] - (X[H + 1] + X[F + 1]) / 2) * f.y + (X[K + 2] - (X[H + 2] + X[F + 2]) / 2) * f.z); if (w < 0) { const q = -w * d * .3; X[K] += f.x * q; X[K + 1] += f.y * q; X[K + 2] += f.z * q; X[F] -= f.x * q; X[F + 1] -= f.y * q; X[F + 2] -= f.z * q; } }
    }
    for (let i = 0; i < NP; i++) touch(r, i);
  }
  function hold(X, i, j, L, only, wi, wj) { const dx = X[j] - X[i], dy = X[j + 1] - X[i + 1], dz = X[j + 2] - X[i + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-4; if (only && d >= L) return; const k = (d - L) / d / (wi + wj), a = k * wi, b = k * wj; X[i] += dx * a; X[i + 1] += dy * a; X[i + 2] += dz * a; X[j] -= dx * b; X[j + 1] -= dy * b; X[j + 2] -= dz * b; }
  function rub(X, O, k, nx, nh, ny, pen, mu, cx = 0, cy = 0) {   // what's dragged along what it's touching: it sticks if it's barely moving. cx, cy: how fast that's going itself
    const vx = X[k] - O[k] - cx * STEP, vh = X[k + 1] - O[k + 1], vy = X[k + 2] - O[k + 2] - cy * STEP, vn = vx * nx + vh * nh + vy * ny, tx = vx - vn * nx, th = vh - vn * nh, ty = vy - vn * ny, t = Math.sqrt(tx * tx + th * th + ty * ty); if (t < 1e-6) return; const m = Math.min(1, mu * (pen + .012) / t); X[k] -= tx * m; X[k + 1] -= th * m; X[k + 2] -= ty * m;
  }
  function touch(r, i) {
    const X = r.x, O = r.o, k = i * 3, R0 = r.fat[i] * r.s / 17.2; let x = X[k], y = X[k + 2], h = X[k + 1];
    if (r.room) { const K = r.room, w = K.w / 2 - R0, d = K.d / 2 - R0, lx = x - K.ox, ly = y - K.oy; if (Math.abs(lx) > w) { x = X[k] = K.ox + Math.sign(lx) * w; knock(r, i, Math.abs(X[k] - O[k]), null, -Math.sign(lx), 0); } if (Math.abs(ly) > d) { y = X[k + 2] = K.oy + Math.sign(ly) * d; knock(r, i, Math.abs(X[k + 2] - O[k + 2]), null, 0, -Math.sign(ly)); } }
    for (let n = 0; n < r.nb; n++) {
      const q = r.box[n], dx = x - q.x, dy = y - q.y, w = q.w + R0, d = q.h + R0; if (h < q.lo) continue; const lx = dx * q.c + dy * q.s, ly = -dx * q.s + dy * q.c; if (Math.abs(lx) >= w || Math.abs(ly) >= d) continue; const roof = q.o ? roofAt(q.o, x, y) : null, top = (q.car ? q.lo + deck(q.car, lx / q.w) - 5.5 : roof ?? q.hi) + R0; if (h >= top) continue;
      const pt = top - h, px = w - Math.abs(lx), py = d - Math.abs(ly), cvx = q.car ? q.car.vx : 0, cvy = q.car ? q.car.vy : 0;
      if (roof !== null && (pt < 9 || pt < px && pt < py)) { const e = 2, sx = roof - (roofAt(q.o, x + e, y) ?? roof), sy = roof - (roofAt(q.o, x, y + e) ?? roof), l = Math.sqrt(sx * sx + sy * sy + e * e), nh = e / l, p = pt * nh; X[k] += sx / l * p; X[k + 1] = h += Math.max(nh * p, pt - 1.5); X[k + 2] += sy / l * p; if (pt > .5) knock(r, i, pt); if (X[k + 1] - O[k + 1] > 40 * STEP) O[k + 1] = X[k + 1] - 40 * STEP; rub(X, O, k, sx / l, nh, sy / l, Math.min(p, 1), .3); }   // (slates: down he slides, and off the gutter)
      else if (pt < px && pt < py || pt < (q.car ? 7 : 5)) { X[k + 1] = h = top; const v = X[k + 1] - O[k + 1]; rub(X, O, k, 0, 1, 0, Math.min(pt, 1), .5, cvx, cvy); if (pt > .5) knock(r, i, pt, q.car); { const cap = (q.car ? 70 + .16 * Math.hypot(cvx, cvy) : 30) * STEP; if (X[k + 1] - O[k + 1] > cap) O[k + 1] = X[k + 1] - cap; } if (q.car) r.car = q.car; }   // (what lifts him out of it mustn't send him to the moon)
      else if (px < py) { const g = Math.sign(lx || 1), nx = g * q.c, ny = g * q.s; X[k] = x += nx * px; X[k + 2] = y += ny * px; knock(r, i, px, q.car, nx, ny); rub(X, O, k, nx, 0, ny, Math.min(px, 1), .25, cvx, cvy); } else { const g = Math.sign(ly || 1), nx = -g * q.s, ny = g * q.c; X[k] = x += nx * py; X[k + 2] = y += ny * py; knock(r, i, py, q.car, nx, ny); rub(X, O, k, nx, 0, ny, Math.min(py, 1), .25, cvx, cvy); }
      x = X[k]; y = X[k + 2];
    }
    const g = groundH(x, y) + (r.wet ? 0 : R0 * .82), sea = r.wet ? r.sea : -1e9;
    if (r.wet && h < sea + R0 * .3) { X[k + 1] += Math.min(.5, (sea + R0 * .3 - h) * .16); O[k] += (r.fx * STEP - (X[k] - O[k])) * -.02; O[k + 2] += (r.fy * STEP - (X[k + 2] - O[k + 2])) * -.02; }
    if (X[k + 1] < g) { const pen = g - X[k + 1], e = 3, nx = groundH(x - e, y) - groundH(x + e, y), ny = groundH(x, y - e) - groundH(x, y + e), l = Math.sqrt(nx * nx + ny * ny + 4 * e * e), nh = 2 * e / l; knock(r, i, pen); X[k] += nx / l * pen * nh; X[k + 1] += nh * pen * nh; X[k + 2] += ny / l * pen * nh; rub(X, O, k, nx / l, nh, ny / l, Math.min(pen, 1.2), .72); if (X[k + 1] < g - 3) X[k + 1] = g; }
  }
  function knock(r, i, pen, car, nx = 0, ny = 0) { const v = pen / STEP; if (!car && (nx || ny) && on.wall && r.hitT <= 0 && v > 30) on.wall(r, i, v, nx, ny); if (v > 130 && r.hitT <= 0) { r.hitT = .12; on.thump(r, i, v, car); } }

  // ---------------------------------------------------------------- and as bones
  function frame(r) {   // y: up the back, z: across to the right, f: the way the chest faces
    const X = r.x, S = SL * 3, T = SR * 3, H = HL * 3, J = HR * 3; y.set(X[S] + X[T] - X[H] - X[J], X[S + 1] + X[T + 1] - X[H + 1] - X[J + 1], X[S + 2] + X[T + 2] - X[H + 2] - X[J + 2]).normalize(); z.set(X[T] - X[S] + X[J] - X[H], X[T + 1] - X[S + 1] + X[J + 1] - X[H + 1], X[T + 2] - X[S + 2] + X[J + 2] - X[H + 2]).normalize(); f.crossVectors(y, z); const l = f.length(); if (l < .05) f.set(1, 0, 0); else f.multiplyScalar(1 / l);
  }
  const vec = (t, X, i) => t.set(X[i * 3], X[i * 3 + 1], X[i * 3 + 2]);
  function basis(q, up, right) { f.crossVectors(up, right).normalize(); c.crossVectors(f, up); M.makeBasis(f, up, c); q.setFromRotationMatrix(M); }
  // somebody's own measurements: how far apart his joints are, and how thick he is about the middle
  function measure(r, src) {
    const pv = r.pv = src && src.pv || null; r.K = src ? src.K : null; r.rest = REST; r.fat = FAT; if (!r.L) r.L = new Float32Array(STICKS.length); if (pv) { if (!r.own) { r.own = REST.map(q => [...q]); r.ownFat = [...FAT]; } r.rest = r.own; r.fat = r.ownFat; const at = (i, b) => { for (let k = 0; k < 3; k++) r.own[i][k] = pv[b][k]; }; at(SL, N.ARL); at(SR, N.ARR); at(HL, N.THL); at(HR, N.THR); at(EL, N.FOL); at(ER, N.FOR); at(WL, N.HAL); at(WR, N.HAR); at(KL, N.SHL); at(KR, N.SHR); at(FL, N.FTL); at(FR, N.FTR); r.own[HD][0] = -.004; r.own[HD][1] = 1.648; r.own[HD][2] = 0; r.own[WL][1] = r.own[WR][1] = .84; const f = (r.K.belly || 0) * 9 + (r.K.f ? r.K.f.fat * .5 : 0); r.fat[HL] = r.fat[HR] = 2.15 + f; r.fat[SL] = r.fat[SR] = 2.05 + f * .3; }
    for (let q = 0; q < STICKS.length; q++) { const a = r.rest[STICKS[q][0]], b = r.rest[STICKS[q][1]]; r.L[q] = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); }
  }
  // the same thirteen points as the bones of the people in real/people.js. Every one of them hangs off the one before, so nothing's any longer than it was
  const mp = V3(), mq = V3(), mr = V3(), qn = Qn();
  function fix(m, bone, q, s, rx, ry, rz, t) { const e = M.makeRotationFromQuaternion(q).elements, o = bone * 12; for (let k = 0; k < 3; k++) { const x = e[k] * s, u = e[4 + k] * s, w = e[8 + k] * s; m[o + k * 4] = x; m[o + k * 4 + 1] = u; m[o + k * 4 + 2] = w; m[o + k * 4 + 3] = (k ? k > 1 ? t.z : t.y : t.x) - x * rx - u * ry - w * rz; } }
  const taken = (m, bone, x, u, w, out) => { const o = bone * 12; return out.set(m[o] * x + m[o + 1] * u + m[o + 2] * w + m[o + 3], m[o + 4] * x + m[o + 5] * u + m[o + 6] * w + m[o + 7], m[o + 8] * x + m[o + 9] * u + m[o + 10] * w + m[o + 11]); };
  const LIMB2 = [[N.ARL, N.CHEST, SL, EL, N.FOL], [N.ARR, N.CHEST, SR, ER, N.FOR], [N.FOL, N.ARL, EL, WL, N.HAL], [N.FOR, N.ARR, ER, WR, N.HAR], [N.THL, N.PEL, HL, KL, N.SHL], [N.THR, N.PEL, HR, KR, N.SHR], [N.SHL, N.THL, KL, FL, N.FTL], [N.SHR, N.THR, KR, FR, N.FTR]];
  function pose2(r) {
    const X = r.x, s = r.s, m = r.m, pv = r.pv, qc = qs[B.CHEST], qp = qs[B.PEL], qh = qs[B.HEAD], sh = pv[N.ARR], hp = pv[N.THR]; frame(r); a.set(X[3] - X[0], X[4] - X[1], X[5] - X[2]); basis(qc, y, a); a.set(X[9] - X[6], X[10] - X[7], X[11] - X[8]); basis(qp, y, a);
    fix(m, N.PEL, qp, s, hp[0], hp[1], 0, mp.set((X[6] + X[9]) / 2, (X[7] + X[10]) / 2, (X[8] + X[11]) / 2)); fix(m, N.CHEST, qc, s, sh[0], sh[1], 0, mp.set((X[0] + X[3]) / 2, (X[1] + X[4]) / 2, (X[2] + X[5]) / 2)); taken(m, N.PEL, -.009, 1.115, 0, mp); taken(m, N.CHEST, -.009, 1.115, 0, mq); fix(m, N.ABD, qn.copy(qp).slerp(qc, .5), s, -.009, 1.115, 0, mp.lerp(mq, .5)); for (const c of [N.CLL, N.CLR]) for (let k = 0; k < 12; k++) m[c * 12 + k] = m[N.CHEST * 12 + k];
    let P = pv[N.NECK]; taken(m, N.CHEST, P[0], P[1], P[2], mp); vec(a, X, HD).sub(mp).normalize(); b.set(.02, .173, 0).normalize().applyQuaternion(qc); qh.copy(qt.setFromUnitVectors(b, a)).multiply(qc).multiply(qt.setFromAxisAngle(UP, r.turn)); fix(m, N.NECK, qn.copy(qc).slerp(qh, .45), s, P[0], P[1], P[2], mp); P = pv[N.HEAD]; taken(m, N.NECK, P[0], P[1], P[2], mp); fix(m, N.HEAD, qh, s * (r.K.head || 1.07), P[0], P[1], P[2], mp);
    for (const [bn, par, i, j, nx] of LIMB2) { P = pv[bn]; const E2 = pv[nx]; taken(m, par, P[0], P[1], P[2], mp); vec(a, X, j).sub(mp).normalize(); b.set(E2[0] - P[0], E2[1] - P[1], E2[2] - P[2]).normalize().applyQuaternion(qs[par]); qs[bn].copy(qt.setFromUnitVectors(b, a)).multiply(qs[par]); fix(m, bn, qs[bn], s, P[0], P[1], P[2], mp); }
    for (const [k, sh] of [[N.FTL, N.SHL], [N.FTR, N.SHR]]) { P = pv[k]; taken(m, sh, P[0], P[1], P[2], mp); fix(m, k, qn.copy(qs[sh]).multiply(footQ), s, P[0], P[1], P[2], mp); }
  }
  function pose(r) {
    if (r.pv) return pose2(r);
    const X = r.x, s = r.s; frame(r); a.set(X[3] - X[0], X[4] - X[1], X[5] - X[2]); basis(qs[B.CHEST], y, a); a.set(X[9] - X[6], X[10] - X[7], X[11] - X[8]); basis(qs[B.PEL], y, a);
    at[B.PEL].set((X[6] + X[9]) / 2, (X[7] + X[10]) / 2, (X[8] + X[11]) / 2).addScaledVector(y, .035 * s); at[B.CHEST].set((X[0] + X[3]) / 2, (X[1] + X[4]) / 2, (X[2] + X[5]) / 2).addScaledVector(y, -.345 * s); at[B.HEAD].copy(at[B.CHEST]).addScaledVector(y, .415 * s);
    vec(a, X, HD).sub(at[B.HEAD]).normalize(); b.set(0, 1, 0).applyQuaternion(qs[B.CHEST]); qs[B.HEAD].copy(qt.setFromUnitVectors(b, a)).multiply(qs[B.CHEST]).multiply(qt.setFromAxisAngle(UP, r.turn));
    for (let n = 0; n < LIMB.length; n++) { const [bn, par, i, j] = LIMB[n]; vec(at[bn], X, i); vec(a, X, j).sub(at[bn]).normalize(); b.copy(restDir[n]).applyQuaternion(qs[par]); qs[bn].copy(qt.setFromUnitVectors(b, a)).multiply(qs[par]); }
    for (const [k, sh, i] of [[B.FTL, B.SHL, FL], [B.FTR, B.SHR, FR]]) { vec(at[k], X, i); qs[k].copy(qs[sh]).multiply(footQ); } qs[B.PROP].copy(qs[B.FOR]); at[B.PROP].copy(at[B.FOR]);
    for (let k = 0; k < NB; k++) { const w = k === B.PROP ? 1e-3 : k === B.HEAD ? s * (r.p.hd || 1.13) : s, e = M.compose(at[k], qs[k], c.set(w, w, w)).elements, p = PIVOT[k], o = k * 12, m = r.m; for (let q = 0; q < 3; q++) { m[o + q * 4] = e[q]; m[o + q * 4 + 1] = e[4 + q]; m[o + q * 4 + 2] = e[8 + q]; m[o + q * 4 + 3] = e[12 + q] - e[q] * p[0] - e[4 + q] * p[1] - e[8 + q] * p[2]; } }
  }
  // where a spot on them (as they were made: metres, standing) has got to
  const spot = (m, bone, q, out) => { const o = bone * 12; out.x = m[o] * q[0] + m[o + 1] * q[1] + m[o + 2] * q[2] + m[o + 3]; out.h = m[o + 4] * q[0] + m[o + 5] * q[1] + m[o + 6] * q[2] + m[o + 7]; out.y = m[o + 8] * q[0] + m[o + 9] * q[1] + m[o + 10] * q[2] + m[o + 11]; return out; };
  function shift(r, dx, dh, dy) { const X = r.x, O = r.o, m = r.m; for (let i = 0; i < NP; i++) { X[i * 3] += dx; O[i * 3] += dx; X[i * 3 + 1] += dh; O[i * 3 + 1] += dh; X[i * 3 + 2] += dy; O[i * 3 + 2] += dy; } for (let k = 0; k < NB2; k++) { m[k * 12 + 3] += dx; m[k * 12 + 7] += dh; m[k * 12 + 11] += dy; } }
  const mid = (r, out) => { const X = r.x; out.x = (X[0] + X[3] + X[6] + X[9]) / 4; out.h = (X[1] + X[4] + X[7] + X[10]) / 4; out.y = (X[2] + X[5] + X[8] + X[11]) / 4; return out; };

  // ---------------------------------------------------------------- all of them, once a frame
  const C0 = { x: 0, h: 0, y: 0 };
  function update(dt) {
    let awake = 0; for (const r of pool) {
      const p = r.p; if (!p) continue; if (p.gone && !p.me) { drop(p); continue; } if (r.hitT > 0) r.hitT -= dt;
      if (!r.on) {   // somebody's lifting them, or a car's at them
        const dx = p.x - r.px, dy = p.y - r.py, dz = (p.z || 0) - r.pz; if (Math.abs(dx) + Math.abs(dy) + Math.abs(dz) > .01) { shift(r, dx, dz + groundH(p.x, p.y) - groundH(r.px, r.py), dy); r.px = p.x; r.py = p.y; r.pz = p.z || 0; r.age = 0; }
        if (!(p.z > 8 && p.busyT)) for (const q of G.cars) { if (Math.abs(q.x - p.x) > 75 || Math.abs(q.y - p.y) > 75 || q.sunk > 0) continue; const v = Math.hypot(q.vx, q.vy); if (v < 9 && q !== r.car || !E.carHits(q, p.x, p.y, 13)) continue; if (q === r.car && v < 2) continue; wake(r); break; }
        if (!r.on) continue;
      }
      awake++; r.near -= dt; if (r.near <= 0) { r.near = .35; around(r); } const fixed = r.nb; r.car = null; r.wet = !r.room && R.inRiver(r.x[6], r.x[8], -4);
      if (r.wet) { r.sea = R.seaH ?? 0; if (E.WATER) { E.WATER.dist(r.x[6], r.x[8]); r.sea = E.WATER.z; } const q = E.riverNear(r.x[6], r.x[8]); r.fx = 0; r.fy = 0; if (q.d > 1) { r.fx = (q.x - r.x[6]) / q.d * 8; r.fy = (q.y - r.x[8]) / q.d * 8; } }
      if (!r.room) for (const q of G.cars) { if (q.sunk > 0 || Math.abs(q.x - r.x[0]) > 100 || Math.abs(q.y - r.x[2]) > 100) continue; const g = under(q), n = r.box[r.nb] ||= {}; r.nb++; n.x = q.x; n.y = q.y; n.c = Math.cos(q.angle); n.s = Math.sin(q.angle); n.w = q.len / 2 - 1; n.h = q.wid / 2 - 1.5; n.lo = g + 5.5; n.hi = g + 25; n.car = q; n.o = null; if (Math.hypot(q.vx, q.vy) > 30 && r.x[7] < g + 9 && E.carHits(q, r.x[6], r.x[8], -2)) on.over(r, q, Math.hypot(q.vx, q.vy)); }
      if (r.p !== p) { r.nb = fixed; continue; }   // (run over, and lifted for it)
      r.age += dt; r.acc = Math.min(r.acc + dt, STEP * 5); let n = 0; while (r.acc >= STEP && n++ < 5 && r.p === p) { r.acc -= STEP; step(r); } r.nb = fixed; if (r.p !== p) continue; mid(r, C0);
      if (!isFinite(C0.x)) { drop(p); p.state = 'walk'; p.z = 0; continue; }
      p.x = r.px = C0.x; p.y = r.py = C0.y; const z = C0.h - groundH(C0.x, C0.y) - 2; r.pz = p.z = p.state === 'fly' ? Math.max(4, z) : z > 7 ? z : 0; pose(r);
      if (r.v < 14 || r.age > 7 && r.v < 60) r.still += dt; else r.still = 0; if (r.still > .45 && !(r.car && Math.hypot(r.car.vx, r.car.vy) > 9)) { r.on = false; r.pz = p.z = z > 7 ? z : 0; on.still(r); }
    } return awake;
  }
  return { limp, drop, push, wake, nearest, spot, shift, mid, update, pool, REST, ON, around, reset() { for (const r of pool) { if (r.p) r.p.rag = null; r.p = null; r.on = false; } } };
}
