// Everything Dezzie can drive that isn't a car: three boats, a gyrocopter, a biplane, the ambulance, the guards' big jeep, an army lorry,
// a mobility scooter and a shopping trolley. Made of the same parts and the same paint as real/cars.js (its `tools`), all from code.
//
// makeCraft(THREE, tools, tex) returns { kind: (L, addWheel, c) => { arm, tail } }, to go in the engine's table of models.
// Frames are the cars': +x forward, +y up, +z right. Wheels stand on y = 0; for a boat y = 0 is the waterline.
// Things that turn are left on the car as c.parts = { prop, disc, rotor, rdisc, blue: [...] }: game/craft.js turns them.
import { SEATS } from './seats.js';
export function makeCraft(THREE, T) {
  const { Kit, place, box, ball, tube, rbox, bar, person, people, wheel, carMat } = T, PI = Math.PI, V2 = (x, y) => new THREE.Vector2(x, y);

  // ---- signs: one sheet for the lot
  const SC = {}, cv = document.createElement('canvas'); cv.width = cv.height = 1024; const cx = cv.getContext('2d');
  const sign = (n, x, y, w, h, fn) => { SC[n] = [x / 1024, 1 - (y + h) / 1024, w / 1024, h / 1024]; cx.save(); cx.translate(x, y); cx.beginPath(); cx.rect(0, 0, w, h); cx.clip(); fn(w, h); cx.restore(); };
  const words = (t, x, y, px, c, font = 'Arial', max) => { cx.font = `bold ${px}px ${font}`; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillStyle = c; cx.fillText(t, x, y, max); };
  const checks = (w, h, a, b, n) => { for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { cx.fillStyle = (i + j) % 2 ? a : b; cx.fillRect(i * w / n, j * h / 2, w / n + 1, h / 2 + 1); } };
  sign('amb', 0, 0, 640, 300, (w, h) => { cx.fillStyle = '#f4f3ea'; cx.fillRect(0, 0, w, h); cx.save(); cx.translate(0, 150); checks(w, 120, '#ffe21a', '#0e7a3c', 9); cx.restore(); words('AMBULANCE', w / 2, 78, 76, '#c01820', 'Arial', 420); words('sit up straight, ye\'ll be grand', w / 2, 132, 22, '#33424a', 'Arial'); });
  sign('ambF', 0, 310, 400, 70, (w, h) => { cx.fillStyle = '#f4f3ea'; cx.fillRect(0, 0, w, h); cx.translate(w, 0); cx.scale(-1, 1); words('AMBULANCE', w / 2, h / 2 + 2, 58, '#c01820'); });   // (backwards, for mirrors)
  sign('ambR', 650, 0, 360, 300, (w, h) => { cx.fillStyle = '#f4f3ea'; cx.fillRect(0, 0, w, h); for (let i = -4; i < 8; i++) { cx.fillStyle = i % 2 ? '#e0281e' : '#ffe21a'; cx.beginPath(); cx.moveTo(i * 60, h); cx.lineTo(i * 60 + 60, h); cx.lineTo(i * 60 + 160, 140); cx.lineTo(i * 60 + 100, 140); cx.fill(); } cx.fillStyle = '#18222a'; cx.fillRect(40, 20, 120, 80); cx.fillRect(200, 20, 120, 80); cx.fillStyle = 'rgba(0,0,0,.4)'; cx.fillRect(w / 2 - 2, 0, 4, h); words('24 HRS*', w / 2, 122, 26, '#c01820'); });
  sign('asu', 0, 390, 640, 110, (w, h) => { cx.fillStyle = '#17264a'; cx.fillRect(0, 0, w, h); cx.save(); cx.translate(0, 74); checks(w, 36, '#ffe21a', '#17264a', 20); cx.restore(); words('GARDA', 150, 40, 58, '#fff'); words('BIG JEEP UNIT', 430, 42, 40, '#ffe21a'); });
  sign('asuF', 650, 310, 300, 60, (w, h) => { cx.fillStyle = '#17264a'; cx.fillRect(0, 0, w, h); words('GARDA', w / 2, h / 2 + 2, 50, '#fff'); });
  sign('patience', 0, 510, 500, 70, (w, h) => { cx.fillStyle = '#1f5a94'; cx.fillRect(0, 0, w, h); words('BRIDIE\'S PATIENCE', w / 2, 30, 40, '#fff', 'Georgia, serif'); words('LK 84', w / 2, 57, 20, '#ffd84a'); });
  sign('loan', 510, 510, 500, 70, (w, h) => { cx.fillStyle = '#f6f6f2'; cx.fillRect(0, 0, w, h); words('Loan Approved', w / 2, h / 2 + 2, 50, '#e0541a', '"Brush Script MT", "Segoe Script", cursive'); });
  sign('reg', 0, 590, 400, 90, (w, h) => { cx.fillStyle = '#eab92c'; cx.fillRect(0, 0, w, h); words('EI-EIO', w / 2, h / 2 + 4, 78, '#20242a'); });
  sign('slurry', 410, 590, 600, 90, (w, h) => { cx.fillStyle = '#eab92c'; cx.fillRect(0, 0, w, h); words('GALLAGHER AGRI-AIR', w / 2, 32, 46, '#8a2016'); words('"what goes up"', w / 2, 72, 28, '#20242a', 'Georgia, serif'); });
  sign('gy', 0, 690, 300, 80, (w, h) => { cx.fillStyle = '#c8202a'; cx.fillRect(0, 0, w, h); words('EI-JIT', w / 2, h / 2 + 4, 62, '#fff'); });
  sign('mil', 310, 690, 200, 60, (w, h) => { cx.fillStyle = '#4b5a37'; cx.fillRect(0, 0, w, h); words('72-D-41', w / 2, h / 2 + 2, 40, '#dfe0d0', 'monospace'); });
  sign('basket', 520, 690, 300, 80, (w, h) => { cx.fillStyle = '#1f8a4a'; cx.fillRect(0, 0, w, h); words('SPUDS & MORE', w / 2, 30, 32, '#fff'); words('return me', w / 2, 62, 22, '#ffe9a0'); });
  sign('plate', 830, 690, 180, 44, (w, h) => { cx.fillStyle = '#f2f2ec'; cx.fillRect(0, 0, w, h); words('26-DL-999', w / 2, h / 2 + 2, 32, '#111'); });
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; const signMat = new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide });
  const glassMat = new THREE.MeshLambertMaterial({ color: '#bcd8e4', transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false }), blurMat = new THREE.MeshBasicMaterial({ color: '#2a2c30', transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false });
  const lamp = c => new THREE.MeshBasicMaterial({ color: c });

  // ---- more shapes
  const extr = (pts, depth, bev = 1) => { const s = new THREE.Shape(pts.map(p => V2(...p))), g = new THREE.ExtrudeGeometry(s, { depth: depth - bev * 2, bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelOffset: -bev, bevelSegments: 2, curveSegments: 8 }); return g.translate(0, 0, -(depth - bev * 2) / 2); };   // a side view, given a width
  const pane = (a, b, c, d, from = [0, 10, 0]) => {   // (its face turned away from `from`)
    const u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], m = a.map((v, i) => (v + c[i]) / 2 - from[i]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute((n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < 0 ? [a, c, b, a, d, c] : [a, b, c, a, c, d]).flat(), 3)); g.computeVertexNormals(); return g; };
  const GLASS = ['#0d1319', { g: 2.2 }];
  // a hull: half beam B, keel K and gunwale G, each by t (-1 the stern .. 1 the bow). inner: the same seen from inside
  function hull(L, B, K, G, p, inner) {
    const n = 22, m = 14, P = [], I = []; for (let i = 0; i <= n; i++) { const t = -1 + 2 * i / n; for (let j = 0; j <= m; j++) { const v = -1 + 2 * j / m; P.push(t * L / 2, K(t) + (G(t) - K(t)) * Math.abs(v) ** p, B(t) * Math.sign(v) * Math.abs(v) ** 0.75); } }
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; if (inner) I.push(a, a + 1, b, b, a + 1, b + 1); else I.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
    if ((g.attributes.normal.getY(Math.floor(n / 2) * (m + 1) + m / 2) < 0) === !!inner) { for (let k = 0; k < I.length; k += 3) [I[k + 1], I[k + 2]] = [I[k + 2], I[k + 1]]; g.setIndex(I); g.computeVertexNormals(); } return g;
  }
  const rail = (K, L, B, G, y, r, c, o, n = 12) => { for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const a = -1 + 2 * i / n, b = -1 + 2 * (i + 1) / n; K.put(bar([a * L / 2, G(a) + y, s * B(a)], [b * L / 2, G(b) + y, s * B(b)], r, r, 6), c, o); } };
  // somebody sitting where ye can see all of them
  function sitter(K, who, x, y, z, k = 1.3, wh = [6, 3], knee = 5) {
    if (!who) return; if (who.empty) { const P = (a, b, c) => [x + a * k, y + b * k, z + c * k]; K.sat = { hip: P(-0.6, 0.5, 0), a0: 0, a1: 0.12, hand: wh[0] < 0 ? P(knee - 0.8, 2, 2.2) : P(wh[0] - 0.4, wh[1] + 0.2, 1.9), handL: wh[0] < 0 ? P(wh[0] - 1.8, wh[1] - 1, -1.4) : P(wh[0] - 0.4, wh[1] + 0.2, -1.9), foot: P(knee + 0.9, -5.4, 2), footL: P(knee + 0.9, -5.4, -2), knee: 0.15, piv: [0, 0], turn: 0 }; return; }
    const Q = new Kit(); person(Q, 0, 0, 0, Object.assign({ wheel: wh, nowheel: true }, who));
    for (const s of [-1, 1]) { Q.put(bar([-0.6, 0.4, s * 1.7], [knee, 0.9, s * 2], 1.35, 1.1, 7), '#3b4046', { g: 0.05 }); Q.put(bar([knee, 0.9, s * 2], [knee + 0.7, -5, s * 2], 1.05, 0.8, 7), '#3b4046', { g: 0.05 }); Q.put(place(rbox(3, 1.3, 1.6, 0.5), knee + 1.5, -5.4, s * 2), '#1b1a19', { g: 0.3 }); }
    for (let i = 0; i < Q.p.length; i += 3) { K.p.push(Q.p[i] * k + x, Q.p[i + 1] * k + y, Q.p[i + 2] * k + z); K.n.push(Q.n[i], Q.n[i + 1], Q.n[i + 2]); } K.t.push(...Q.t); K.c.push(...Q.c); K.m.push(...Q.m);
  }
  const S = K => (g, c, o = {}) => K.put(g, c, Object.assign({ g: 0.35 }, o));

  // ---- the signs of one model, in one mesh
  function board() { const p = [], n = [], u = []; return {
    add(name, w, h, x, y, z, ry = 0, rx = 0) { const g = place(new THREE.PlaneGeometry(w, h).toNonIndexed(), x, y, z, rx, ry), [U, V, W, H] = SC[name]; p.push(...g.attributes.position.array); n.push(...g.attributes.normal.array); for (let i = 0; i < 6; i++) u.push(U + g.attributes.uv.getX(i) * W, V + g.attributes.uv.getY(i) * H); },
    both(name, w, h, x, y, z) { this.add(name, w, h, x, y, z); this.add(name, w, h, x, y, -z, PI); },
    geo() { if (!p.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); return g; } }; }

  // ================================================================ each of them: (K, B (signs), who, paint) => { wheels: [[x, R, z, width, front?]], glass, moving parts }
  const MAKE = {
    currach(K, B, who) {   // tarred canvas over laths, as they've always been. The outboard's newer
      const s = S(K), L = 88, b = t => t < -0.2 ? 9.6 + (t + 1) * 2 : 11.2 * Math.max(0.16, 1 - Math.max(0, (t + 0.2) / 1.2) ** 2.2), k = t => -3 + 15 * Math.max(0, (t - 0.25) / 0.75) ** 2, g = t => 9 + 11 * Math.max(0, (t - 0.1) / 0.9) ** 2;
      s(hull(L, b, k, g, 2.1), '#17181a', { g: 0.7 }); s(hull(L - 1.4, t => b(t) - 0.7, t => Math.max(1.8, k(t) + 1), g, 3.2, true), '#8a6a42');
      s(place(box(0.8, 12, 19), -43.4, 3.2, 0), '#6d4f2c'); rail(K, L, b, g, 0.3, 0.95, '#a67c48', { g: 0.3 });
      for (const x of [-30, -22, -14, -6, 2, 10, 18, 26]) { const t = x / 44, w = b(t) - 1; for (const z of [-1, 1]) s(bar([x, 2.4, 0], [x, 2.9, z * w * 0.72], 0.45), '#c39a5e'); for (const z of [-1, 1]) s(bar([x, 2.9, z * w * 0.72], [x, g(t), z * w], 0.45), '#c39a5e'); }
      for (const x of [-24, 0, 20]) s(place(rbox(6, 1.2, b(x / 44) * 2 - 1.4, 0.4), x, 7, 0), '#b98b50');
      for (const z of [-1, 1]) s(bar([-14, 8.8, z * 6.6], [36, 11.4, z * 5], 0.6, 0.45), '#d2ab6c');   // the oars, in case
      s(place(tube(4.4, 4.4, 4.6, 16), 12, 5, 4), '#c96a2c'); s(place(tube(3.2, 3.2, 4.8, 12), 12, 5.1, 4), '#3a2a1c'); s(place(rbox(6, 5, 7, 0.8), 10, 4.8, -4), '#3f8f6a'); s(place(ball(8, 6), 8.8, 8, -4, 0, 0, 0, 2, 1, 2.6), '#c0c8cc', { g: 0.9 });
      s(place(rbox(5.4, 6.4, 5.6, 1.6), -47.4, 14.4, 0), '#c03a28', { g: 1 }); s(place(rbox(5.5, 1.4, 5.7, 0.4), -47.4, 11, 0), '#e6e4dc', { g: 0.8 }); s(place(rbox(2.6, 16, 2, 0.8), -47, 4, 0), '#3a3f45', { g: 0.8 }); s(bar([-45, 14, 0], [-34, 14.6, 1.5], 0.65), '#26282b');
      sitter(K, who, -25, 9, 0, 1.35, [-5, 4.4], 5); return {};
    },
    trawler(K, B, who) {   // a wee half-decker: wheelhouse for'ard of the middle, a gallows and a winch behind it, and every box ever lifted
      const s = S(K), L = 130, b = t => t < 0 ? 19 + (t + 1) * 2.4 : 21.4 * Math.max(0.1, 1 - t ** 2.6), k = t => -9 + 14 * Math.max(0, (t - 0.45) / 0.55) ** 2, g = t => 15 + 13 * Math.max(0, t) ** 2 + 2 * Math.max(0, -t) ** 2;
      s(hull(L, b, k, g, 3), '#1f5a94', { g: 0.8 }); s(hull(L + 0.6, t => b(t) * 1.012 - 0.2, k, t => Math.min(g(t), 3), 3), '#8a2a22', { g: 0.5 }); s(place(box(1.2, 24, 37), -64.6, 4, 0), '#1f5a94', { g: 0.8 });
      { const d = [], n = 14; for (let i = 0; i < n; i++) { const t0 = -1 + 2 * i / n, t1 = -1 + 2 * (i + 1) / n, y = t => 8 + 12 * Math.max(0, t) ** 2; d.push([[t0 * 65, y(t0), -b(t0) + 0.8], [t0 * 65, y(t0), b(t0) - 0.8], [t1 * 65, y(t1), b(t1) - 0.8], [t1 * 65, y(t1), -b(t1) + 0.8]]); } for (const q of d) s(pane(...q, [0, -200, 0]), '#8f7a58'); }
      s(hull(L - 2, t => b(t) - 1, t => 7 + 12 * Math.max(0, t) ** 2, g, 12, true), '#e9e6da'); rail(K, L, b, g, 0.4, 1.1, '#f1ede0', { g: 0.6 }); rail(K, L, t => b(t) + 0.3, g, -4, 0.7, '#e8a92c', { g: 0.5 });
      s(place(rbox(30, 34, 26, 1.6), 14, 27, 0), '#f2efe4', { g: 0.7 }); s(place(rbox(36, 2.4, 30, 1), 14, 45, 0), '#1f5a94', { g: 0.7 }); s(pane([29.3, 31, -10], [29.3, 31, 10], [29.3, 42, 10], [29.3, 42, -10]), ...GLASS); for (const z of [-1, 1]) { s(place(box(0.5, 11, 0.8), 29.4, 36.5, z * 3.4), '#f2efe4'); s(pane([4, 31, z * 13.2], [24, 31, z * 13.2], [24, 41.5, z * 13.2], [4, 41.5, z * 13.2]), ...GLASS); s(place(box(1, 11, 0.5), 14, 36.5, z * 13.3), '#f2efe4'); }
      s(place(box(0.6, 26, 9), -1.2, 23, 5), '#7c5a34'); s(bar([16, 46, 0], [14, 76, 0], 1, 0.6), '#e8e4d8'); s(bar([8, 66, 0], [20, 66, 0], 0.4), '#e8e4d8'); s(place(rbox(3, 2, 11, 0.8), 16, 56, 0), '#d8dde0', { g: 1 }); s(place(ball(8, 6), 14, 77, 0, 0, 0, 0, 1.4, 1.6, 1.4), '#fff6c0', { g: 1 });
      for (const z of [-1, 1]) s(bar([-50, 10, z * 14], [-50, 40, z * 12], 1.3), '#e8a92c', { g: 0.6 }); s(bar([-50, 40, -13], [-50, 40, 13], 1.4), '#e8a92c', { g: 0.6 }); s(bar([-50, 40, 0], [-58, 30, 0], 0.5), '#55585c');
      s(place(tube(5, 5, 13, 14).rotateX(PI / 2), -22, 15, 0), '#5a6066', { g: 0.7 }); for (const z of [-7, 7]) s(place(tube(7, 7, 1.2, 16).rotateX(PI / 2), -22, 15, z), '#c0392b', { g: 0.6 });
      for (const [x, y, z, c, a] of [[-38, 10.4, 11, '#2f7fc0', 0], [-38, 14.8, 11, '#e0662a', 0.1], [-38, 19.2, 10.6, '#2f7fc0', -0.08], [-36, 10.4, -11, '#3f9a5a', 0.05], [-36, 14.8, -11, '#d8d4c8', -0.1], [-52, 10.4, 5, '#d8d4c8', 0.3]]) { s(place(rbox(14, 4.2, 9, 0.6), x, y, z, 0, a), c); s(place(box(12.6, 0.6, 7.6), x, y + 1.9, z, 0, a), '#23282c'); }
      for (let i = 0; i < 9; i++) s(place(ball(8, 5), -56 + (i % 3) * 5, 10 + (i % 2) * 2, -8 + i * 1.1, 0, i, 0, 4.4, 2.2, 3.4), i % 2 ? '#2f8f86' : '#36746c'); s(place(ball(10, 8), -56, 14, -12, 0, 0, 0, 3, 3, 3), '#ff7a1a', { g: 0.9 });
      for (const [x, z] of [[-34, 1], [4, 1], [34, 1], [-14, -1], [24, -1]]) s(place(new THREE.TorusGeometry(4, 1.6, 7, 16), x, 6.5, z * (b(x / 65) + 1.4)), '#17181a');
      B.both('patience', 36, 5, 26, 17, 21.6); B.add('patience', 30, 4.2, -65.4, 10, 0, -PI / 2);
      if (who) { s(place(rbox(9, 7.6, 10, 0.6), -9.4, 11.8, -5), '#e0662a'); s(place(box(9.2, 1, 10.2), -9.4, 12.6, -5), '#a8481a'); s(place(new THREE.TorusGeometry(3.6, 0.4, 6, 20), -2.4, 23.4, -5, 0, PI / 2), '#5a3a20', { g: 0.6 }); for (let i = 0; i < 3; i++) s(place(box(0.5, 9, 0.5), -2.4, 23.4, -5, i * PI / 3), '#5a3a20'); }   // (the helm's out the back: ye can smoke at it)
      if (who) sitter(K, who, -8, 16.5, -5, 1.4, [5, 5], 4.6); return {};
    },
    speedboat(K, B, who) {   // white, orange, and nowhere near paid for
      const s = S(K), L = 86, b = t => t < -0.1 ? 15.6 + (t + 1) * 1 : 16.5 * Math.max(0.05, 1 - Math.max(0, (t + 0.1) / 1.1) ** 2.4), k = t => -5 + 13 * Math.max(0, (t - 0.2) / 0.8) ** 2, g = t => 11 + 4 * Math.max(0, t) ** 1.5;
      s(hull(L, b, k, g, 1.5), '#f6f6f2', { g: 1.2 }); for (const y of [-1.6, -2.8, -4]) rail(K, L, t => b(t) * (1 + y * 0.012) + 0.1, g, y, 0.9, '#e0541a', { g: 0.8 }); s(place(box(1, 13, 31), -42.6, 4.6, 0), '#f6f6f2', { g: 1 }); rail(K, L, b, g, 0.2, 0.7, '#d5dadd', { g: 1.6, m: 0.8 });
      { const y = t => g(t) + 0.2 + 1.6 * (1 - Math.min(1, Math.abs(t))), n = 10, c = [0.02, 0.99], q = i => c[0] + (c[1] - c[0]) * i / n; for (let i = 0; i < n; i++) { const a = q(i), e = q(i + 1); for (const z of [-1, 1]) s(pane([a * 43, y(a) + 1, 0], [e * 43, y(e) + 1, 0], [e * 43, g(e), z * b(e)], [a * 43, g(a), z * b(a)], [0, -200, 0]), '#f6f6f2', { g: 1.1 }); } }
      s(place(box(48, 0.6, 27), -18, 2.6, 0), '#8d9aa2'); s(hull(L - 2, t => b(t) - 1, t => Math.max(2.4, k(t) + 1), t => t > 0.05 ? 3 : g(t), 5, true), '#dfe2e0', { g: 0.4 }); s(place(rbox(4, 9, 28, 1.4), 0.6, 8.6, 0), '#e9ebea', { g: 0.8 });
      s(pane([4, 12.6, -13], [4, 12.6, 13], [-3, 20, 11], [-3, 20, -11]), '#101a22', { g: 2.4 }); s(bar([-3, 20, -11], [-3, 20, 11], 0.45), '#d5dadd', { g: 1.6, m: 0.8 });
      for (const z of [-7, 7]) { s(place(rbox(8, 3.4, 9, 1.2), -13, 5.6, z), '#e0541a', { g: 0.6 }); s(place(rbox(2.6, 11, 9, 1.2), -17.6, 10.6, z, 0, 0, 0.12), '#f6f6f2', { g: 0.6 }); } s(place(rbox(9, 4, 27, 1.4), -33, 6, 0), '#e0541a', { g: 0.6 }); s(place(new THREE.TorusGeometry(2.9, 0.35, 6, 18), -5.4, 13.6, 7, 0, PI / 2), '#17181a');
      s(place(rbox(9, 11, 9, 2.6), -47.6, 17.6, 0), '#1b1d21', { g: 1.4 }); s(place(rbox(9.1, 1.4, 9.1, 0.5), -47.6, 14, 0), '#e0541a', { g: 1 }); s(place(rbox(4.6, 20, 3, 1), -47.4, 4, 0), '#24272b', { g: 1 });
      B.both('loan', 30, 4.2, -14, 8, 17); sitter(K, who, -13, 8, 7, 1.3, [5.4, 3.6], 5); return {};
    },
    gyro(K, B, who) {   // a lawn chair under a windmill
      const s = S(K), R = '#b00d18';
      s(bar([-34, 9, 0], [16, 7.4, 0], 1.6), '#3a3f45', { g: 0.8 }); s(place(ball(18, 12), 14, 13, 0, 0, 0, 0.06, 15, 7, 7.6), R, { g: 1.2, keep: (x, y) => y < 14.5 || x > 17 }); s(place(ball(18, 12), 14, 13, 0, 0, 0, 0.06, 14.4, 6.4, 7), '#22252a', { keep: (x, y) => y < 14 }); s(place(ball(10, 8), 28, 11.6, 0, 0, 0, 0, 2.4, 2, 2.6), '#f4f1e6', { g: 1 });
      s(place(rbox(9, 2.4, 9, 1), 0, 13, 0), '#22252a'); s(place(rbox(2.4, 13, 9, 1), -5, 19, 0, 0, 0, 0.14), '#22252a'); for (const z of [-1, 1]) s(bar([-9, 9, z * 1.4], [-11, 52, 0], 1.1, 0.9), '#d8dcdf', { g: 1.4, m: 0.6 }); s(place(rbox(5, 4, 4, 1), -11, 52, 0), '#3a3f45', { g: 0.8 });
      s(place(rbox(11, 9, 11, 1.4), -19, 20, 0), '#4a4f55', { g: 0.8 }); for (const z of [-1, 1]) { s(place(tube(2, 2, 6, 10).rotateX(PI / 2), -19, 22, z * 8), '#8d9298', { g: 0.8 }); s(bar([-17, 16, z * 6], [-27, 12, z * 7], 0.8), '#6a4a3a'); } s(place(rbox(9, 6, 9, 2), -10, 33, 0), '#eab92c', { g: 0.8 });
      s(bar([-34, 9, 0], [-50, 11, 0], 1.3), '#3a3f45', { g: 0.8 }); s(extrAt([[-54, 9], [-42, 9], [-45, 34], [-55, 34]], 1.4), R, { g: 1.1 }); s(place(rbox(9, 0.9, 30, 0.4), -48, 13, 0), '#f4f1e6', { g: 0.8 }); for (const z of [-1, 1]) s(place(extrAt([[-53, 8], [-43, 8], [-46, 22], [-53, 22]], 1), 0, 0, z * 15), R, { g: 1.1 });
      for (const z of [-1, 1]) s(bar([-8, 8, 0], [-11, 4.4, z * 17], 1, 0.8), '#d8dcdf', { g: 1.2 }); s(bar([20, 7, 0], [22, 3.4, 0], 0.9), '#d8dcdf', { g: 1.2 });
      B.both('gy', 13, 3.6, -49, 26, 0.95); if (who) sitter(K, who, -1, 14.6, 0, 1.3, [5.6, 2.8], 6);
      const rot = new Kit(), q = S(rot); for (const a of [0, PI]) q(place(rbox(66, 0.6, 4.4, 0.25), Math.cos(a) * 34, 0, 0), '#e8e6de', { g: 0.8 }); for (const a of [-1, 1]) q(place(box(6, 0.7, 4.5), a * 64, 0, 0), R); q(place(tube(2, 2, 2, 10), 0, 0, 0), '#3a3f45');
      const pr = new Kit(), w = S(pr); for (let k = 0; k < 3; k++) w(place(rbox(0.8, 15, 2.4, 0.3).translate(0, 7.5, 0), 0, 0, 0, k * 2.094), '#1b1d21', { g: 0.8 });
      return { wheels: [[-11, 4.4, 17, 2.6], [22, 3.4, 0, 2.4, true]], glass: place(ball(16, 8, 0, PI, 0, PI * 0.5), 15, 15, 0, 0, PI / 2, 0, 7, 9, 12), rotor: [rot.geo(), -11, 56, 0, 68], prop: [pr.geo(), -26.5, 20, 0, 15.5] };
    },
    duster(K, B, who) {   // two wings, one engine, no licence
      const s = S(K), Y = '#e09a0c', RD = '#8a2016', H = 24, body = [[40, 6, 0], [38, 8.4, 0], [20, 9.2, 0.2], [0, 9, 0.6], [-20, 6.6, 1.6], [-46, 2.4, 3.4], [-52, 1.4, 4]];
      for (let i = 0; i < body.length - 1; i++) { const [a, r, u] = body[i], [b, q, v] = body[i + 1], g = tube(q, r, a - b, 18, true).rotateZ(PI / 2); /* r at +x */ s(place(g, (a + b) / 2, H + (u + v) / 2, 0), i < 2 ? RD : Y, { g: 0.9 }); }
      s(place(ball(18, 8), 40, H, 0, 0, 0, 0, 2.4, 6, 6), RD, { g: 1 }); for (let k = 0; k < 9; k++) { const a = k / 9 * 2 * PI; s(place(rbox(4, 3, 2.6, 0.6), 41.5, H + Math.cos(a) * 6.4, Math.sin(a) * 6.4, a), '#33373b', { g: 0.7 }); } s(bar([38, H - 7, 6], [16, H - 9, 9.4], 1, 0.8), '#6a4a3a');
      const wing = (y, x, span, c) => { for (const z of [-1, 1]) { const g = extrAt([[-9.5, -0.4], [-5, 1.1], [4, 1.9], [8.6, 1], [9.5, 0], [8, -0.8], [0, -0.9]], span, 0.3); s(place(g, x, y + span * 0.022, z * span / 2, z * -0.045), c, { g: 0.8 }); s(place(ball(12, 8), x, y + span * 0.045 + 0.4, z * span, 0, 0, 0, 9.4, 1.4, 4), c, { g: 0.8 }); s(place(box(5, 2.4, span * 0.3), x - 8, y + span * 0.036, z * span * 0.72, z * -0.045), RD, { g: 0.6 }); } };
      wing(H + 21, 15, 73, Y); wing(H - 6, 9, 66, Y);
      for (const z of [-1, 1]) { for (const x of [4, 15]) s(bar([x, H - 3.6, z * 48], [x + 6, H + 23, z * 49], 0.8), '#d9d4c4', { g: 0.6 }); for (const x of [8, 19]) s(bar([x, H + 7, z * 6], [x + 1, H + 21, z * 9], 0.7), '#d9d4c4', { g: 0.6 }); s(bar([10, H - 3.6, z * 10], [17, H + 22, z * 47], 0.25), '#c8ccd0', { g: 1 }); s(bar([10, H + 21, z * 10], [10, H - 3.4, z * 47], 0.25), '#c8ccd0', { g: 1 });
        s(bar([20, H - 7, z * 5], [22, 7, z * 15], 1.2), RD, { g: 0.7 }); s(bar([10, H - 7, z * 5], [22, 7, z * 15], 0.9), RD, { g: 0.7 }); }
      s(extrAt([[-55, H + 2], [-40, H + 5], [-45, H + 21], [-51, H + 24], [-56, H + 20]], 1.6), RD, { g: 0.9 }); s(place(rbox(11, 1, 44, 0.45), -48, H + 5, 0), Y, { g: 0.8 }); s(bar([-46, H + 1, 0], [-51, 4, 0], 0.8), '#3a3f45');
      s(place(rbox(13, 6, 10, 2), 4, H + 9, 0), '#cfd3d6', { g: 1.2, m: 0.4 }); s(place(new THREE.TorusGeometry(5.4, 1, 7, 18), -11, H + 9, 0, PI / 2, 0, 0, 1.25), '#4a2f22'); s(pane([-3, H + 9, -4.6], [-3, H + 9, 4.6], [-6, H + 15, 3.6], [-6, H + 15, -3.6]), '#101a22', { g: 2.2 });
      s(bar([2, H - 9, -46], [2, H - 9, 46], 0.7), '#8d9298', { g: 0.9 }); for (let k = -4; k <= 4; k++) s(bar([2, H - 9, k * 10], [0, H - 12, k * 10], 0.5), '#8d9298');   // the spray bar
      B.both('reg', 21, 4.8, -26, H + 3, 6.6); B.add('slurry', 60, 9, 13, H + 25, 37, -PI / 2, -PI / 2); B.add('slurry', 60, 9, 13, H + 25, -37, -PI / 2, -PI / 2);
      if (who) sitter(K, who, -12, H + 3, 0, 1.25, [5, 2.4], 3);
      const pr = new Kit(), w = S(pr); for (const a of [0, PI]) { w(place(rbox(1.2, 21, 3.6, 0.5).translate(0, 10.5, 0), 0, 0, 0, a, 0, 0), '#5a3a20', { g: 0.8 }); w(place(box(1.3, 3, 3.7).translate(0, 20, 0), 0, 0, 0, a), '#ffd400'); } w(place(ball(10, 8), 1, 0, 0, 0, 0, 0, 4, 2.6, 2.6), RD, { g: 1.2 });
      return { wheels: [[22, 7, 16.5, 3.4]], prop: [pr.geo(), 44, H, 0, 21.5] };
    },
    ambulance(K, B, who, p) {
      const s = S(K), W = '#f4f3ea';
      s(place(rbox(80, 6, 32, 1.4), 0, 7.6, 0), '#24262a'); s(place(rbox(53, 35, 36, 2.4), -14.5, 26.5, 0), W, { g: 1 }); s(extrAt([[10, 8], [40, 8], [41.4, 10], [41, 17], [38.6, 21.4], [31.6, 23.2], [23, 39.4], [21, 41], [10, 41]], 33.6, 1.6), W, { g: 1.1 });
      s(pane([32.2, 23.6, -13], [32.2, 23.6, 13], [24.2, 38.6, 12.4], [24.2, 38.6, -12.4]), ...GLASS); for (const z of [-1, 1]) { s(pane([14, 23, z * 17], [29.6, 23, z * 17], [22.6, 36.6, z * 17], [14, 36.6, z * 17]), ...GLASS); s(place(rbox(2.4, 5, 3.6, 0.8), 28.6, 25, z * 19.4), '#24262a', { g: 0.7 }); s(place(rbox(1.4, 4, 6.4, 0.6), 40.7, 16, z * 11.4), '#f8f6e0', { g: 1.8 }); s(place(rbox(1, 5, 3, 0.4), -41.2, 13, z * 15.4), '#c01818', { g: 1 }); s(place(box(24, 0.5, 0.3), 23, 14, z * 17), '#9a9a92'); s(place(tube(7.6, 7.6, 1, 18).rotateX(PI / 2), 25.4, 7, z * 16.6), '#111214'); s(place(tube(7.6, 7.6, 1.2, 18).rotateX(PI / 2), -23, 7, z * 17.8), '#111214'); }
      s(place(rbox(1.2, 4.6, 14, 0.5), 41, 15.6, 0), '#1a1c1f', { g: 0.8 }); s(place(rbox(3.4, 5, 34, 1.2), 40.6, 7.6, 0), '#c8ccc8', { g: 0.6 }); s(place(rbox(3, 4, 34, 1), -41.4, 6.4, 0), '#3a3f45'); s(place(rbox(8, 6, 30, 2), 18, 42.6, 0), W, { g: 1 }); s(place(rbox(10, 3.4, 12, 1), -22, 45, 0), '#d8dbd8');
      B.both('amb', 47, 22, -14.6, 27, 18.12); B.add('ambF', 17, 3, 36.4, 22.55, 0, PI / 2, -1.2); B.add('ambR', 32, 30, -41.2, 27, 0, -PI / 2); B.add('plate', 9, 2.2, 42.5, 7.6, 0, PI / 2); B.add('plate', 9, 2.2, -43, 6.6, 0, -PI / 2);
      return { wheels: [[25.4, 6.6, 14.6, 4.4, true], [-23, 6.6, 15, 4.4]], blue: [[17, 46, 11], [17, 46, -11], [-37, 44.4, 14], [-37, 44.4, -14]] };
    },
    asu(K, B) {   // the guards' big jeep. They were very excited about it
      const s = S(K), N = '#17264a';
      s(place(rbox(76, 6, 33, 1.4), 0, 9.4, 0), '#1b1d21'); s(extrAt([[-37, 11], [36, 11], [38, 14], [37.4, 23.4], [35, 25.4], [15, 27.4], [7, 41], [4, 42.6], [-35, 42.6], [-37.4, 40]], 34, 1.8), N, { g: 1.1 });
      s(pane([15.6, 27.8, -13.6], [15.6, 27.8, 13.6], [7.8, 40.6, 12.8], [7.8, 40.6, -12.8]), ...GLASS); s(pane([-37.9, 28, 13], [-37.9, 28, -13], [-37.6, 38.6, -12.6], [-37.6, 38.6, 12.6]), ...GLASS);
      for (const z of [-1, 1]) { s(pane([-8, 27.4, z * 17.2], [12.4, 27.4, z * 17.2], [5, 39.4, z * 17.2], [-8, 39.4, z * 17.2]), ...GLASS); s(pane([-34, 27.4, z * 17.2], [-11, 27.4, z * 17.2], [-11, 39.4, z * 17.2], [-34, 39.4, z * 17.2]), ...GLASS); s(place(rbox(2.4, 5, 3.6, 0.8), 13, 29, z * 19), '#1b1d21', { g: 0.7 }); s(place(rbox(1.4, 4.6, 6, 1), 37.4, 19.6, z * 11.6), '#f8f6e0', { g: 1.8 }); s(place(rbox(1, 6, 3, 0.4), -37.6, 20, z * 14.6), '#c01818'); for (const x of [23.5, -22.5]) { s(place(tube(9.6, 9.6, 1.4, 20).rotateX(PI / 2), x, 9, z * 16.8), '#0e0f11'); s(place(new THREE.TorusGeometry(9.6, 1.3, 6, 16, PI), x, 9, z * 17), '#26292d'); } s(place(rbox(38, 1.4, 3.4, 0.6), 0.5, 6.6, z * 17.4), '#33373b', { g: 0.6 }); }
      s(place(rbox(1.2, 5, 14, 0.5), 38, 19.4, 0), '#0e0f11', { g: 0.8 }); for (const z of [-7, 7]) s(bar([40.6, 7, z], [41, 23, z], 1.1), '#33373b', { g: 0.8 }); for (const y of [12, 22]) s(bar([40.9, y, -14], [40.9, y, 14], 1.1), '#33373b', { g: 0.8 }); s(place(tube(8.4, 8.4, 5, 20).rotateZ(PI / 2), -40.6, 23, -2), '#111214'); s(place(tube(5, 5, 5.4, 16).rotateZ(PI / 2), -40.7, 23, -2), '#b8bcc0', { g: 1 });
      for (const z of [-1, 1]) s(bar([-33, 45.4, z * 13], [2, 45.4, z * 13], 0.7), '#33373b'); for (const x of [-30, -14]) s(bar([x, 45.4, -13], [x, 45.4, 13], 0.7), '#33373b'); s(place(rbox(6, 2, 26, 0.7), -1, 44.4, 0), '#d8dde0', { g: 1 });
      B.both('asu', 50, 8.6, -8, 20, 17.12); B.add('asuF', 16, 3.2, 26, 26.7, 0, PI / 2, -1.46); B.add('plate', 9, 2.2, 38.8, 13, 0, PI / 2); B.add('plate', 9, 2.2, -38.4, 14, 9, -PI / 2);
      return { wheels: [[23.5, 8, 15, 5.4, true], [-22.5, 8, 15, 5.4]], blue: [[-1, 46.6, 8.6], [-1, 46.6, -8.6]] };
    },
    lorry(K, B) {
      const s = S(K), G = '#4b5a37', C = '#6a6a48';
      s(place(rbox(104, 5, 20, 1), -1, 12, 0), '#1f2220'); s(extrAt([[24, 13], [50, 13], [51.4, 16], [51, 29], [48, 31], [44, 31.4], [40, 47], [38, 48.6], [24, 48.6]], 36, 1.4), G, { g: 0.35 }); s(pane([44.6, 31.8, -14.6], [44.6, 31.8, 14.6], [40.7, 46, 14.2], [40.7, 46, -14.2]), ...GLASS); s(place(box(0.8, 15, 1.2), 42.9, 39, 0, 0, 0, 0.26), G);
      for (const z of [-1, 1]) { s(pane([28, 31, z * 18.2], [41.6, 31, z * 18.2], [38.6, 44.6, z * 18.2], [28, 44.6, z * 18.2]), ...GLASS); s(place(tube(3, 3, 1.6, 14).rotateZ(PI / 2), 51.6, 21, z * 12), '#f8f6e0', { g: 1.8 }); s(bar([40, 34, z * 18], [42, 40, z * 23], 0.5), '#1f2220'); s(place(rbox(1, 7, 3.4, 0.4), 42, 40, z * 23), '#1f2220'); s(place(rbox(1, 4, 4, 0.4), -52.6, 14, z * 14), '#c01818'); s(place(rbox(17, 1.6, 7, 0.6), 34, 19, z * 17), G); s(place(rbox(12, 7, 6, 1), 6, 10, z * 14), '#39452b'); }
      s(place(rbox(4, 6, 37, 1), 51.6, 11.6, 0), '#39452b'); for (let k = -4; k <= 4; k++) s(place(box(0.8, 11, 1.2), 51.7, 23, k * 1.9), '#1f2220');
      s(place(rbox(73, 13, 38, 1), -15.5, 21, 0), G, { g: 0.35 }); { const a = []; for (let i = 0; i <= 12; i++) { const t = -1 + i / 6; a.push([t * 18.4, 27 + 25 * (1 - Math.abs(t) ** 5)]); } s(place(extr([[-18.4, 26], ...a, [18.4, 26]], 71, 0.6), -15.5, 0, 0, 0, PI / 2), C, { g: 0.05 }); }
      for (const x of [-50, -33, -16, 1, 18]) { const y = t => 27.6 + 25 * (1 - Math.abs(t) ** 5); for (let i = 0; i < 10; i++) { const a = -1 + i / 5, b = a + 0.2; s(bar([x, y(a), a * 18.7], [x, y(b), b * 18.7], 0.6, 0.6, 5), '#575838', { g: 0.05 }); } }
      s(pane([-51.4, 29, 13], [-51.4, 29, -13], [-51.4, 48, -13], [-51.4, 48, 13]), '#0d0f0c', { g: 0 }); B.add('mil', 11, 3.4, 53.7, 11.8, 0, PI / 2); B.add('mil', 11, 3.4, -52.1, 20, 0, -PI / 2);
      return { wheels: [[34, 9.4, 14.6, 6, true], [-24, 9.4, 14.6, 7], [-43.5, 9.4, 14.6, 7]] };
    },
    scooter(K, B, who, paint) {   // four mile an hour, it says in the book
      const s = S(K), P = paint || '#b3202c';
      s(place(rbox(26, 3, 12, 1.2), 0, 5.4, 0), '#2a2d31', { g: 0.5 }); s(place(rbox(13, 6, 13, 2.4), -8, 9.4, 0), P, { g: 1.2 }); s(place(rbox(6, 8, 9, 2), 13, 9, 0, 0, 0, 0.25), P, { g: 1.2 }); s(bar([12, 9, 0], [7, 24, 0], 1.1), '#2a2d31', { g: 0.8 }); s(place(rbox(4, 3, 9, 1), 7, 24, 0, 0, 0, 0.4), '#2a2d31', { g: 0.7 }); s(bar([6, 24.6, -7], [6, 24.6, 7], 0.6), '#17181a');
      s(place(ball(8, 6), 15.6, 14, 0, 0, 0, 0, 1.6, 1.6, 1.6), '#fff8d8', { g: 1.6 }); s(place(rbox(9.6, 2.6, 10.4, 1.1), -7, 15.2, 0), '#26282c'); s(place(rbox(2.6, 13, 10.4, 1.1), -12.6, 21, 0, 0, 0, 0.12), '#26282c'); for (const z of [-1, 1]) s(place(rbox(8, 1.2, 1.8, 0.5), -7.4, 20, z * 5.8), '#26282c');
      for (let i = 0; i < 4; i++) for (const z of [-4, 4]) s(bar([11.4 + (i % 2) * 5.4, 15, z * (i < 2 ? 1 : -1)], [11.4 + (i % 2) * 5.4, 20.6, z * (i < 2 ? 1 : -1)], 0.3), '#c8ccd0', { g: 1 }); s(place(box(6, 4.4, 8.6), 14.2, 17.6, 0), '#c8a86a'); s(place(ball(8, 6), 14, 20.4, 1, 0, 0, 0, 2.2, 1.7, 2.8), '#6fae4a');   // a cabbage
      s(bar([-14, 8, -5], [-16, 42, -5], 0.35), '#e8e8e8'); s(pane([-16, 42, -5], [-15.7, 36, -5], [-24, 38.6, -5], [-24, 39, -5]), '#ff7a1a'); s(place(rbox(7, 2.4, 10.8, 0.8), -5, 17, 0), '#8a2f3a');
      sitter(K, who, -8, 17.4, 0, 1.3, [10.4, 4.4], 6); return { wheels: [[10.4, 3.6, 5, 2.6, true], [-9.6, 3.6, 5.4, 2.6]] };
    },
    trolley(K, B, who) {   // the one with the bad wheel
      const s = S(K), M = '#b9c0c6', o = { g: 1.3, m: 0.7 }, X = [-11, 12], y0 = 11, y1 = 23, zb = x => 5.4 + (12 - x) * 0.1;
      for (const y of [y0, 15, 19, y1]) { for (const z of [-1, 1]) s(bar([X[0], y, z * (zb(X[0]) + (y - y0) * 0.1)], [X[1] + (y - y0) * 0.2, y, z * (zb(X[1]) + (y - y0) * 0.1)], y === y1 ? 0.6 : 0.3), M, o); s(bar([X[1] + (y - y0) * 0.2, y, -6 - (y - y0) * 0.1], [X[1] + (y - y0) * 0.2, y, 6 + (y - y0) * 0.1], 0.4), M, o); s(bar([X[0], y, -8], [X[0], y, 8], 0.3), M, o); }
      for (let i = 0; i <= 7; i++) { const x = X[0] + i * 3.3; for (const z of [-1, 1]) s(bar([x, y0, z * zb(x)], [x + (i / 7) * 2.4, y1, z * (zb(x) + 1.2)], 0.25), M, o); s(bar([x, y0, -zb(x)], [x, y0, zb(x)], 0.25), M, o); } for (let i = -2; i <= 2; i++) s(bar([12, y0, i * 2.4], [14.4, y1, i * 2.8], 0.25), M, o);
      for (const z of [-1, 1]) { s(bar([-11, y0, z * 6.8], [-9, 4.6, z * 6.4], 0.7), M, o); s(bar([-9, 4.6, z * 6.4], [11, 4.6, z * 4.6], 0.7), M, o); s(bar([-11, y1, z * 8.4], [-15.4, 27, z * 8], 0.6), M, o); } s(bar([-15.4, 27, -8], [-15.4, 27, 8], 1), '#1f8a4a');
      B.add('basket', 11, 3, 14.4, 18.6, 0, PI / 2, -0.2); if (who) sitter(K, who, -4, 13.6, 0, 1.3, [8, 4], 6.4); else { s(place(rbox(5, 6, 4, 1), 4, 14.4, 1), '#c96a2c'); s(place(ball(8, 6), -4, 13.4, -2, 0, 0, 0, 3, 2.4, 3), '#c9a36a'); }
      return { wheels: [[10.6, 2.2, 4.6, 1.4, true], [-9, 2.2, 6.4, 1.4]] };
    },
  };
  function extrAt(pts, w, bev = 0.4) { return extr(pts, w, Math.min(bev, w * 0.4)); }

  // ================================================================ build
  const cache = {}, mats = {}, wheels = {}, bulb = new THREE.SphereGeometry(2, 10, 8), tail = new THREE.CircleGeometry(1, 40).rotateX(-PI / 2);
  const wheelGeo = (R, w) => wheels[R + '/' + w] ||= wheel(R, w, T.rim, { lip: '#8a9096', dish: 0.8, dish2: 1, n: 20 }).geo();
  const out = {}, SIT = { currach: 1, trawler: 1, speedboat: 1, gyro: 1, duster: 1, scooter: 1, trolley: 1 };   // (the ones where ye can see all of him)
  for (const n of Object.keys(MAKE)) out[n] = (L, add, c = {}) => {
    const own = SEATS.on && c.player && c.driver === 'dezzie' && SIT[n], d = own ? 'empty' : c.driver === 'nobody' ? '' : people[c.driver] ? c.driver : n === 'asu' ? 'garda' : 'local0', key = n + '~' + d + '~' + (c.paint || ''), mat = mats[n] ||= carMat();
    if (!cache[key]) { const K = new Kit(), B = board(); K.solid = 1; const q = MAKE[n](K, B, own ? { empty: true } : d ? people[d] : null, c.paint); cache[key] = Object.assign(q, { sat: K.sat, body: K.geo(), signs: B.geo() }); }
    const G = cache[key], m = new THREE.Mesh(G.body, mat); m.receiveShadow = true; L.add(m); if (G.signs) { const s = new THREE.Mesh(G.signs, signMat); s.receiveShadow = true; L.add(s); }
    if (G.glass) { const g = new THREE.Mesh(G.glass, glassMat); g.renderOrder = 2; L.add(g); }
    for (const [x, R, z, w, front] of G.wheels || []) for (const k of z ? [-1, 1] : [1]) { const W = new THREE.Mesh(wheelGeo(R, w), mat); W.receiveShadow = true; W.position.set(x, R, z * k); if (k < 0) W.scale.z = -1; add(W, !!front); }
    const P = c.parts = {}; if (own && G.sat) { P.sat = { mesh: new THREE.Object3D(), seat: G.sat }; L.add(P.sat.mesh); }
    if (G.prop) { const [g, x, y, z, r] = G.prop, p = P.prop = new THREE.Mesh(g, mat); p.position.set(x, y, z); L.add(p); const b = P.disc = new THREE.Mesh(tail, blurMat); b.rotation.z = PI / 2; b.scale.setScalar(r); b.position.set(x, y, z); b.renderOrder = 3; L.add(b); b.visible = false; }
    if (G.rotor) { const [g, x, y, z, r] = G.rotor, p = P.rotor = new THREE.Mesh(g, mat); p.position.set(x, y, z); p.rotation.z = -0.07; L.add(p); const b = P.rdisc = new THREE.Mesh(tail, blurMat); b.scale.setScalar(r); b.position.set(x, y, z); b.rotation.z = 0.07; b.renderOrder = 3; L.add(b); b.visible = false; }
    if (G.blue) P.blue = G.blue.map(([x, y, z], i) => { const b = new THREE.Mesh(bulb, lamp('#2450a0')); b.position.set(x, y, z); b.scale.set(1.3, 1, 1.6); b.userData.k = i; L.add(b); return b; });
    return { arm: null, tail: mat.userData.tail };
  };
  return out;
}
