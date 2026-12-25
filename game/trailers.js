// What some of them are pulling: a wee galvanised trailer with half a house on it, a stock trailer with sheep looking out, a caravan on its way to
// Bundoran, a boat that's never been wet. It swings along behind on its hitch (c.trail), is solid to people and to his car, and its lamps are
// the car's. For game/craft.js, by way of game/carlook.js. One draw each, plain colours, no picture of its own.
export function makeTrailers(R) {
  const { E, G, THREE, wrapA, groundH, clamp, sfx } = R, { cos, sin, hypot, atan2, abs, min, max, PI } = Math, T = E.CTB.tools, HITCH = 7.4, geos = {}, live = new Set();
  // len: how long behind the hitch; axle: how far back its wheels are; wid. x = 0 is the hitch, y = 0 the ground
  const KIND = {
    box: { len: 43, axle: 28, wid: 24, make(K, S, { place, box, rbox, bar, tube, ball }) {
      S(place(box(29, 1, 21), -27, 7.6, 0), '#8f969b', { g: 0.7, m: 0.3 }); for (const z of [-1, 1]) { S(place(box(29, 6, 0.6), -27, 11, z * 10.6), '#b4babf', { g: 0.8, m: 0.35 }); for (const x of [-41, -31.6, -22.4, -12.8]) S(place(box(0.8, 6.4, 0.9), x, 11, z * 11), '#8d9298', { g: 0.7, m: 0.3 }); } for (const x of [-41.4, -12.6]) S(place(box(0.6, 6, 21), x, 11, 0), '#aab0b5', { g: 0.8, m: 0.35 });
      S(place(rbox(9, 15, 9.4, 0.6), -19, 15.6, -4.6), '#f1f2f0', { g: 0.9 }); S(place(box(0.4, 0.4, 9), -14.4, 18, -4.6), '#9aa0a5'); S(place(rbox(3.4, 11, 20, 1), -26, 14.4, 0, 0, 0, 0.3), '#d9cdb4'); for (let i = -2; i <= 2; i++) S(place(box(3.7, 11.2, 0.5), -26, 14.4, i * 3.6, 0, 0, 0.3), '#8fa7c4');   // a fridge, a mattress
      S(place(rbox(9, 5, 9, 1.4), -35, 12, -3), '#26282b'); S(place(rbox(7, 7, 7, 0.4), -34, 12, 5.4, 0, 0.3), '#b98a52'); S(bar([-40, 13, 8], [-14, 23, 9], 0.5), '#a9793f'); S(place(tube(4.8, 4.8, 3, 14).rotateX(1.2), -33, 17.6, -3), '#17181a'); S(bar([-13, 14, 10.4], [-41, 14.6, -10.4], 0.3), '#2f6fd0'); S(bar([-13, 14.6, -10.4], [-41, 14, 10.4], 0.3), '#2f6fd0'); } },
    stock: { len: 58, axle: 37, wid: 27, make(K, S, { place, box, rbox, ball, bar }) {
      const A = '#b9bfc3', o = { g: 0.85, m: 0.4 }; S(place(box(44, 1.4, 24), -35, 8, 0), '#5a6066'); S(place(rbox(45, 1.6, 25.4, 0.8), -35, 30, 0), '#d5d9dc', { g: 0.8, m: 0.3 }); S(place(box(0.8, 21, 24), -13, 19, 0), A, o); for (const z of [-1, 1]) { S(place(box(44, 8.6, 0.7), -35, 12.6, z * 12.2), A, o); for (const y of [19.4, 23.6]) S(place(box(44, 1, 0.7), -35, y, z * 12.2), A, o); S(place(box(44, 2.6, 0.7), -35, 28, z * 12.2), A, o); for (const x of [-56.6, -46, -35, -24, -13.4]) S(place(box(1.1, 21, 1), x, 19, z * 12.4), '#8d9298', o); }
      S(place(box(0.8, 12, 24), -57, 14, 0), '#9aa0a5', o); for (const y of [22, 26]) S(place(box(0.8, 1, 24), -57, y, 0), A, o); for (const z of [-1, 1]) S(place(rbox(21, 1, 5, 0.5), -37, 10.8, z * 13.6), '#33363a');
      for (const [x, z, d, c] of [[-20, 8, 1, 0], [-28, -7.6, -1, 1], [-31, 8, 1, 1], [-40, -8, -1, 0], [-45, 7.4, 1, 0], [-51, -5, 0, 1], [-51.6, 5, 0, 0]]) { S(place(ball(8, 6), x, 15.6, z * 0.6, 0, 0, 0, 5.4, 4, 3.6), c ? '#efebdf' : '#e4dfd0'); const f = c ? '#1d1b1a' : '#efe8da', hx = d ? x + 1.5 : -55.6, hz = d ? d * 11.6 : z; S(place(ball(8, 6), hx, 20.8, hz, 0, 0, 0, d ? 1.5 : 2.4, 1.7, d ? 2.4 : 1.5), f); for (const k of [-1, 1]) S(place(ball(5, 4), hx + (d ? k * 1.8 : 0.6), 21.6, hz - (d ? d * 0.8 : -k * 1.8), 0, 0, 0, d ? 1 : 0.5, 0.45, d ? 0.5 : 1), f); if (d) for (const k of [-1, 1]) S(place(ball(4, 3), hx + k * 1.05, 21.3, hz + d * 1.3, 0, 0, 0, 0.35, 0.35, 0.3), c ? '#d8c060' : '#17181a'); } } },   // (the sheep have opinions)
    caravan: { len: 74, axle: 43, wid: 33, make(K, S, { place, box, rbox, tube }) {
      const g = rbox(58, 30, 31, 4.6), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), x = p.getX(i); if (x > 20) p.setX(i, x - max(0, y + 2) * 0.28); else if (x < -24) p.setX(i, x + max(0, y) * 0.14); } g.computeVertexNormals(); S(place(g, -45, 21.6, 0), '#efece0', { g: 0.9 }); S(place(box(56, 2, 29), -45, 6.8, 0), '#2a2c30');
      for (const z of [-1, 1]) { S(place(box(56, 2.6, 0.3), -45, 13.4, z * 15.55), '#a5522a', { g: 0.8 }); S(place(box(56, 1.1, 0.3), -45, 16, z * 15.55), '#d99a3a', { g: 0.8 }); for (const [x, w] of z > 0 ? [[-59, 14], [-33, 12]] : [[-62, 13], [-28, 12]]) { S(place(rbox(w + 1.6, 9.6, 0.5, 0.2), x, 25, z * 15.5), '#c9ccc9'); S(place(box(w, 8.2, 0.5), x, 25, z * 15.6), '#12181d', { g: 1.7 }); S(place(box(w * 0.22, 8, 0.6), x - w * 0.38, 25, z * 15.62), '#8a4a52'); S(place(box(w * 0.22, 8, 0.6), x + w * 0.38, 25, z * 15.62), '#8a4a52'); } }
      S(place(rbox(10, 23, 0.6, 0.3), -46, 19.6, -15.5), '#e2dfd2', { g: 0.8 }); S(place(box(1.6, 0.7, 0.8), -42.4, 19, -15.9), '#55585c'); S(place(box(0.5, 9, 22), -17.3, 25.6, 0, 0, 0, 0.27), '#12181d', { g: 1.7 }); S(place(box(0.5, 9, 20), -72.9, 26, 0, 0, 0, -0.12), '#12181d', { g: 1.7 });
      for (const z of [-3.4, 3.4]) S(place(tube(2.2, 2.2, 7.4, 10), -9, 11.6, z), z < 0 ? '#c8642a' : '#d8c23a', { g: 0.8 }); S(place(rbox(9, 1.6, 9, 0.6), -48, 37.2, 0), '#d8d6cc'); S(place(rbox(16, 0.9, 1.6, 0.3), -43, 10.6, 16), '#2a2c30'); } },
    boat: { len: 66, axle: 42, wid: 25, make(K, S, { place, box, rbox, bar, ball }) {
      for (const z of [-1, 1]) { S(bar([-12, 7.4, z * 4], [-62, 7.4, z * 9], 0.9), '#b4babf', { g: 0.9, m: 0.4 }); S(bar([-28, 7.4, z * 6], [-28, 11.4, z * 7], 0.7), '#b4babf', { g: 0.9, m: 0.4 }); } S(bar([-50, 7.4, -11], [-50, 7.4, 11], 0.9), '#b4babf', { g: 0.9, m: 0.4 });
      const g = ball(20, 12), p = g.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (x < -0.3) x = -0.3 - (-0.3 - x) * 0.55; if (y > 0.25) y = 0.25; const k = x > 0 ? 1 - x * x * 0.4 : 1.05; p.setXYZ(i, x * 34, y * 11 + max(0, x) * 2.6 * (y > 0 ? 1 : 0.4), z * 11.6 * k); } g.computeVertexNormals(); S(place(g, -44, 19, 0), '#e9ebea', { g: 1.2 }); S(place(rbox(24, 0.8, 17, 0.4), -48, 22, 0), '#3a7ab0'); S(place(box(1.1, 6, 13), -36, 24.8, 0, 0, 0, 0.4), '#12181d', { g: 1.7 });
      for (const x of [-46, -55]) S(place(rbox(4, 2, 16, 0.7), x, 23.4, 0), '#b9834a'); S(place(rbox(5, 7, 5, 1.4), -64, 26, 0), '#1b1d20', { g: 1 }); S(place(rbox(2, 12, 2, 0.6), -64, 18, 0), '#3a3e43'); S(bar([-40, 26, 9.4], [-66, 27, 6], 0.4), '#c9a26a'); } },
  };
  const NAMES = Object.keys(KIND);
  function geo(n) {
    if (geos[n]) return geos[n]; const K = new T.Kit(), q = KIND[n], S = (g, c, o = {}) => K.put(g, c, Object.assign({ g: 0.2 }, o)); K.solid = 1; q.make(K, S, T);
    S(T.bar([0, HITCH, 0], [-13, HITCH, 0], 0.9), '#5a5f64', { g: 0.5 }); for (const z of [-1, 1]) S(T.bar([-5, HITCH, 0], [-15, HITCH, z * q.wid * 0.36], 0.7), '#5a5f64', { g: 0.5 }); S(T.place(T.rbox(4, 2, 2.4, 0.7), -1, HITCH + 0.4, 0), '#1b1c1f'); S(T.bar([-7, HITCH - 1, 1.8], [-7, HITCH + 6, 1.8], 0.55), '#8d9298', { g: 0.8 });   // the drawbar, the hitch, the jockey wheel's stalk
    const b = -q.len + 0.6; for (const z of [-1, 1]) T.card(K, T.pic.trLamp, 2, 4, b - 0.7, 10.6, z * (q.wid / 2 - 2.6), -PI / 2, 0, 1); S(T.place(T.box(0.5, 1.9, 8.4), b - 0.5, 8.6, 0), '#eeeee8'); S(T.place(T.box(0.7, 2.6, q.wid - 2), b, 8.6, 0), '#26282b');
    // its wheels don't turn (there's nothing on them to see turning): made in with the rest
    for (const x of n === 'stock' ? [-q.axle - 5, -q.axle + 5] : [-q.axle]) for (const s of [-1, 1]) { const w = T.wheel(4.7, 4, T.rim, { lo: true, n: 16 }); for (let v = 0; v < w.at; v += 3) for (const j of s > 0 ? [0, 1, 2] : [0, 2, 1]) { const i = v + j; K.p.push(w.p[i * 3] + x, w.p[i * 3 + 1] + 4.7, w.p[i * 3 + 2] * s + s * (q.wid / 2 - (n === 'box' || n === 'boat' ? -1.4 : 1.2))); K.n.push(w.n[i * 3], w.n[i * 3 + 1], w.n[i * 3 + 2] * s); K.t.push(w.t[i * 2], w.t[i * 2 + 1]); for (const a of ['c', 'm']) K[a].push(w[a][i * 3], w[a][i * 3 + 1], w[a][i * 3 + 2]); } }
    return geos[n] = K.geo();
  }
  const TOWS = { jeep: 0.34, pickup: 0.3, estate: 0.16, landy: 0.45, hiace: 0.22 };
  function wants(c) {   // decided the once, for cars out on the road
    c.trail = null; if (!T || !c.ai || c.garda || live.size > 4) return; const k = TOWS[c.shape || c.type]; if (!k || Math.random() > k) return; give(c, c.type === 'hiace' ? 'box' : c.type === 'landy' ? Math.random() < 0.7 ? 'stock' : 'box' : NAMES[Math.random() * NAMES.length | 0]);
  }
  function give(c, name) { const q = KIND[name]; c.trail = { name, len: q.len, wid: q.wid, axle: q.axle, x: 0, y: 0, a: c.angle, ax: NaN, ay: 0, cx: 0, cy: 0, v: null }; return c.trail; }
  // each frame, for a car that's near enough to be drawn
  function sync(c, v, st) {
    if (c.trail === undefined) wants(c); const t = c.trail; if (!t) return;
    if (t.v !== v) { t.v = v; const m = t.m = new THREE.Mesh(geo(t.name), T.skin(c, 'trailer')); m.castShadow = m.receiveShadow = true; m.rotation.order = 'YXZ'; v.G.add(m); t.tail = m.material.userData.tail; live.add(c); }
    const h = c.len / 2 + 1.5, ca = cos(c.angle), sa = sin(c.angle), hx = c.x - ca * h, hy = c.y - sa * h; let dx = hx - t.ax, dy = hy - t.ay, d = hypot(dx, dy); if (!(d < t.axle * 2.2)) { dx = ca; dy = sa; d = 1; }
    const rel = clamp(wrapA(atan2(dy, dx) - c.angle), -1.15, 1.15), a = c.angle + rel, k = cos(a), s = sin(a); t.at = G.now; t.ax = hx - k * t.axle; t.ay = hy - s * t.axle; t.a = a; t.cx = hx - k * t.len * 0.54; t.cy = hy - s * t.len * 0.54;
    const gh = groundH(hx, hy), pitch = atan2(gh - groundH(t.ax, t.ay), t.axle), P = v.pitch || 0; t.m.position.set(-h, gh - v.gz + h * sin(P) + 0.7, 0); t.m.rotation.set(-(v.roll || 0) * cos(rel), -rel, pitch - P * cos(rel)); if (t.tail && v.tail) t.tail.emissiveIntensity = v.tail.emissiveIntensity;
    t.m.visible = !(c.alt > 6) && !(c.sunk > 0) && abs(c.x - R.cam.x) + abs(c.y - R.cam.y) < 2300;
  }
  const near = (t, p, r) => G.now - t.at < 250 && abs(t.cx - p.x) < r && abs(t.cy - p.y) < r;   // (one that hasn't been drawn lately isn't where it says it is)
  function solid(p, r) { for (const c of live) { const t = c.trail; if (t && c.trail.m.visible && near(t, p, 80)) R.pushOut(p, t.cx, t.cy, t.len * 0.44, t.wid / 2, t.a, r); } }
  const Q = { x: 0, y: 0 };
  function step(dt) {
    for (const c of live) if (c.scrapped || !G.cars.includes(c)) live.delete(c);
    const o = R.car; if (!o || o.boat || o.alt > 20) return;   // his own car into the side of one
    for (const c of live) { const t = c.trail; if (!t || c === o || !near(t, o, 130) || !t.m.visible) continue; let mx = 0, my = 0;
      for (const f of [0.34, 0, -0.34]) { Q.x = o.x + cos(o.angle) * o.len * f + mx; Q.y = o.y + sin(o.angle) * o.len * f + my; const x = Q.x, y = Q.y; R.pushOut(Q, t.cx, t.cy, t.len * 0.44, t.wid / 2, t.a, o.wid * 0.46); mx += Q.x - x; my += Q.y - y; }
      const l = hypot(mx, my); if (l < 0.05) continue; o.x += mx; o.y += my; const nx = mx / l, ny = my / l, vn = (o.vx - c.vx) * nx + (o.vy - c.vy) * ny; if (vn >= 0) continue; o.vx -= nx * vn * 1.25; o.vy -= ny * vn * 1.25; o.speed = o.vx * cos(o.angle) + o.vy * sin(o.angle); c.vx += nx * vn * 0.25 / max(1, c.mass || 1); c.vy += ny * vn * 0.25 / max(1, c.mass || 1);
      if (vn < -50) { sfx(vn < -230 ? 'crash' : 'bump', { x: o.x, y: o.y, g: clamp(-vn / 350, 0.3, 1), gap: 0.2 }); o.shake = max(o.shake || 0, min(14, -vn / 30)); } }
  }
  return { sync, solid, step, give, KIND };
}
