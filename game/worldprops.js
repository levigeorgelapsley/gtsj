// What game/world.js needs that nobody else makes: hats, umbrellas, dogs, a lawnmower, a bench, the roadworks, an accordion, a stretcher,
// and two vehicles of our own (the ambulance and the fire engine). All plain shapes and canvas pictures, one shared material.
import { makeService, BLUES } from '../real/service-cars.js';

export function makeProps(R) {
  const { THREE, scene, groundH, E } = R, mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }), P2 = Math.PI / 2;
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), cyl = (a, b, h, n = 10, open = false) => new THREE.CylinderGeometry(a, b, h, n, 1, open), ball = (r, a = 10, b = 7, ...q) => new THREE.SphereGeometry(r, a, b, ...q);
  // several shapes made into one: [shape, colour, x, y, z, turns x y z, stretch x y z]
  function join(parts) {
    const P = [], N = [], C = [], c = new THREE.Color(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), e = new THREE.Euler();
    for (const [g0, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1] of parts) {
      const g = g0.index ? g0.toNonIndexed() : g0.clone(); g.applyMatrix4(M.compose(new THREE.Vector3(x, y, z), Q.setFromEuler(e.set(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)));
      const p = g.attributes.position.array, n = g.attributes.normal.array; c.set(col); for (let i = 0; i < p.length; i += 3) { P.push(p[i], p[i + 1], p[i + 2]); N.push(n[i], n[i + 1], n[i + 2]); C.push(c.r, c.g, c.b); }
    }
    const g = new THREE.BufferGeometry(), f = (a, k) => new THREE.Float32BufferAttribute(a, k); g.setAttribute('position', f(P, 3)); g.setAttribute('normal', f(N, 3)); g.setAttribute('color', f(C, 3)); return g;
  }
  const thing = (parts, m = mat) => { const o = new THREE.Mesh(join(parts), m); o.castShadow = o.receiveShadow = true; o.visible = false; scene.add(o); return o; };

  // ---------------------------------------------------------------- on people's heads (and over them): one draw a shape. Asked for afresh every frame
  // y = 0 is the top of the head, white bits take the colour asked for
  const W = '#ffffff', shapes = {
    bucket: [[cyl(2.5, 3, 3.4, 14), W, 0, 0.1, 0], [cyl(3, 4.4, 1.5, 16), W, 0, -2.2, 0]],
    cowboy: [[cyl(2.1, 2.8, 3.2, 12), W, 0, 0.5, 0, 0, 0, 0, 1.25, 1, 0.95], [cyl(5.4, 5.2, 0.5, 18), W, 0, -1.2, 0, 0, 0, 0, 1, 1, 0.8], [cyl(2.9, 2.95, 0.7, 12), '#c9c9c9', 0, -0.7, 0, 0, 0, 0, 1.22, 1, 0.95]],
    cone: [[cyl(0.6, 2.9, 8.4, 12), '#ff6a1a', 0, 3, 0], [cyl(1.35, 2.1, 2.4, 12, true), '#f4f4ee', 0, 3.6, 0, 0, 0, 0, 1.06, 1, 1.06], [box(7.4, 0.8, 7.4), '#ff6a1a', 0, -1.2, 0]],
    hard: [[ball(3.1, 12, 7, 0, 7, 0, P2), W, 0, -1.9, 0, 0, 0, 0, 1.12, 1.05, 1], [cyl(3.5, 3.7, 0.5, 16), W, 0.6, -1.9, 0, 0, 0, 0, 1.15, 1, 1], [box(6.4, 0.6, 1.1), W, 0, 1.1, 0]],
    brolly: [[cyl(0.4, 14, 5.4, 10, true), W, 0, 14, 0], [cyl(0.4, 13.6, 5, 10, true), '#33363c', 0, 13.9, 0, 0, 0, 0, 1, 1, 1], [cyl(0.35, 0.35, 24, 5), '#2a2a2e', 0, 5, 0], [ball(0.8, 6, 5), '#2a2a2e', 0, 17, 0]],
    shovel: [[cyl(0.5, 0.5, 20, 6), '#a97c4a', 0, 12, 0], [box(0.7, 6.5, 5.4), '#8b9299', 0, 2.6, 0], [box(0.9, 0.9, 4), '#a97c4a', 0, 22, 0]],
    bag: [[box(5.6, 4.4, 2.4), W, 0, -3, 0], [new THREE.TorusGeometry(2, 0.35, 5, 10, Math.PI), W, 0, -0.9, 0], [box(1, 0.9, 2.7), '#e8c860', 0, -2, 0]],
    phone: [[box(0.5, 3.2, 1.7), '#15161a', 0, 0, 0], [box(0.12, 2.7, 1.4), '#bfe4ff', -0.32, 0, 0]],
    chips: [[box(2.6, 3, 3.6), '#f0ead8', 0, 0, 0], [box(2, 1.4, 3), '#e8b84a', 0, 1.8, 0]],
    pint: [[cyl(1.15, 0.9, 3.4, 9), '#1a1210', 0, 0, 0], [cyl(1.18, 1.16, 0.8, 9), '#f2e8cf', 0, 2, 0]],
  }, CAP = 28, hats = {}, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), V = new THREE.Vector3(), Sv = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), col = new THREE.Color();
  const twoSided = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide });
  for (const k in shapes) { const m = new THREE.InstancedMesh(join(shapes[k]), k === 'brolly' ? twoSided : mat, CAP); m.setColorAt(0, col.set('#fff')); m.count = 0; m.visible = false; m.castShadow = true; m.frustumCulled = false; scene.add(m); hats[k] = m; }
  function wearBegin() { for (const k in hats) hats[k].userData.n = 0; }
  function wear(k, x, h, y, yaw, colour, lean = 0) { const m = hats[k], n = m.userData.n; if (n >= CAP) return; Q.setFromAxisAngle(Y, -yaw).multiply(Q2.setFromAxisAngle(Z, lean)); m.setMatrixAt(n, M.compose(V.set(x, h, y), Q, Sv.set(1, 1, 1))); m.setColorAt(n, col.set(colour || '#fff')); m.userData.n = n + 1; }
  function wearEnd() { for (const k in hats) { const m = hats[k], n = m.userData.n; m.visible = n > 0; m.count = n; if (n) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } } }

  // ---------------------------------------------------------------- dogs: a body, a tail that goes, and two pairs of legs
  const BREEDS = [
    { name: 'Shep', s: 1, body: '#23211f', bib: '#efece4', ear: '#1a1817', long: 1, tail: '#23211f' }, { name: 'Scratcher', s: 0.68, body: '#ece7db', bib: '#ece7db', ear: '#a9713c', long: 0.85, tail: '#ece7db' },
    { name: 'Biscuit', s: 1.08, body: '#c99a55', bib: '#dcb77c', ear: '#a87a3c', long: 1.05, tail: '#c99a55' }, { name: 'The Bishop', s: 0.8, body: '#6b4426', bib: '#8a5c38', ear: '#4a2d18', long: 1.55, tail: '#6b4426', low: 0.55 }];
  function dog(k) {
    const b = BREEDS[k % BREEDS.length], g = new THREE.Group(), L = 6.4 * b.long, add = (parts, y = 0, x = 0) => { const m = new THREE.Mesh(join(parts), mat); m.castShadow = true; m.position.set(x, y, 0); g.add(m); return m; }, hip = 6.2 * (b.low || 1);
    const body = add([[ball(3, 10, 8), b.body, 0, 0, 0, 0, 0, 0, L / 3 * 1.05, 0.95, 0.85], [ball(2.7, 9, 7), b.bib, L * 0.72, -0.2, 0, 0, 0, 0, 0.9, 1.05, 0.82], [cyl(1.5, 2.1, 4, 8), b.bib, L + 0.6, 2.4, 0, 0, 0, -0.75], [cyl(2.2, 2.25, 0.7, 9), '#c0353a', L + 0.9, 2.7, 0, 0, 0, -0.75]], hip + 1.8);
    const hd = add([[ball(2.2, 9, 7), b.body, 0.6, 0, 0, 0, 0, 0, 1.05, 0.95, 0.9], [box(2.8, 1.5, 1.7), b.bib, 2.9, -0.6, 0], [ball(0.55, 6, 5), '#111', 4.4, -0.1, 0], [box(0.9, 2.4, 0.7), b.ear, -0.2, 1.5, 1.7, 0.5], [box(0.9, 2.4, 0.7), b.ear, -0.2, 1.5, -1.7, -0.5], [ball(0.35, 5, 4), '#111', 1.9, 0.7, 1.2], [ball(0.35, 5, 4), '#111', 1.9, 0.7, -1.2]], hip + 6, L + 2.2);
    const tail = add([[cyl(0.35, 0.7, 6, 6), b.tail, -2, 2.4, 0, 0, 0, 0.7]], hip + 2.4, -L - 0.2);
    const legs = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([f, r]) => { const m = add([[cyl(0.95, 0.6, hip + 1, 6), b.body, 0, -hip / 2, 0], [ball(0.9, 6, 4), b.bib, 0.3, -hip + 0.5, 0, 0, 0, 0, 1.2, 0.6, 1]], hip, f * L * 0.72); m.position.z = r * 1.6; return m; });   // (each from its own hip)
    b.s *= 0.86; g.scale.setScalar(b.s); g.visible = false; scene.add(g); return { g, b, body, hd, tail, legs, x: 0, y: 0, yaw: 0, ph: 0, v: 0, sit: 0, neck: (hip + 4) * b.s };
  }
  const lead = () => { const m = new THREE.Mesh(cyl(0.18, 0.18, 1, 4), new THREE.MeshBasicMaterial({ color: '#7a2226' })); m.visible = false; scene.add(m); return m; };
  const dV = new THREE.Vector3();
  function stretch(m, ax, ah, ay, bx, bh, by) { dV.set(bx - ax, bh - ah, by - ay); const l = dV.length() || 1; m.position.set((ax + bx) / 2, (ah + bh) / 2, (ay + by) / 2); m.quaternion.setFromUnitVectors(Y, dV.divideScalar(l)); m.scale.set(1, l, 1); }

  // ---------------------------------------------------------------- odds and ends
  const grass = '#4f7a33', wood = '#8a6238', iron = '#3a3d42';
  const sign = (lines, bg, fg, w = 256, h = 160) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = fg; x.textAlign = 'center'; lines.forEach(([t, y, s, f]) => { x.font = f || `bold ${s}px "Comic Sans MS", "Chalkboard SE", cursive`; x.fillText(t, w / 2, y, w - 16); }); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 }); };
  const make = {
    mower: () => thing([[box(11, 3.4, 8), '#c0392b', 0, 3.2, 0], [cyl(2.2, 2.4, 3, 9), '#22242a', 0.6, 6.2, 0], [cyl(1.7, 1.7, 1.2, 10), '#111', 4.4, 1.8, 4.4, P2], [cyl(1.7, 1.7, 1.2, 10), '#111', 4.4, 1.8, -4.4, P2], [cyl(2, 2, 1.2, 10), '#111', -4.4, 2, 4.4, P2], [cyl(2, 2, 1.2, 10), '#111', -4.4, 2, -4.4, P2], [cyl(0.4, 0.4, 17, 5), iron, -9.4, 9.6, 3.2, 0, 0, 0.75], [cyl(0.4, 0.4, 17, 5), iron, -9.4, 9.6, -3.2, 0, 0, 0.75], [cyl(0.5, 0.5, 7.6, 6), '#111', -15, 15.6, 0, P2], [box(6, 5, 7), grass, -7.4, 4.6, 0]]),
    lolly: () => thing([[cyl(0.55, 0.55, 40, 7), '#f2f2ee', 0, 20, 0], [cyl(6.6, 6.6, 0.9, 20), '#f7e21c', 0, 45, 0, 0, 0, P2], [cyl(5.2, 5.2, 1.1, 20), '#d8232a', 0, 45, 0, 0, 0, P2], [box(1.3, 2.2, 8), '#f7f7f0', 0, 45, 0]]),
    ball: () => thing([[ball(2.7, 12, 9), '#f4f2ea'], [ball(1.2, 6, 5), '#23262c', 1.8, 0.4, 0], [ball(1.2, 6, 5), '#23262c', -1.2, 1.4, 0.7], [ball(1.2, 6, 5), '#23262c', 0, -1, 1.7], [ball(1.2, 6, 5), '#23262c', -0.4, 0.4, -1.9]]),
    goal: () => thing([[cyl(0.8, 0.8, 24, 8), '#f2f2ee', 0, 12, -30], [cyl(0.8, 0.8, 24, 8), '#f2f2ee', 0, 12, 30], [cyl(0.8, 0.8, 61, 8), '#f2f2ee', 0, 24, 0, P2]]),
    stretcher: () => thing([[box(32, 1, 10), '#f28a1c', 0, 0, 0], [box(29, 1.2, 9), '#ece8dc', 0, 0.8, 0], [cyl(0.5, 0.5, 40, 6), iron, 0, 0, 5, 0, 0, P2], [cyl(0.5, 0.5, 40, 6), iron, 0, 0, -5, 0, 0, P2]]),
    bench: () => thing([[box(9, 1.3, 40), wood, 0, 7.4, 0], [box(1.2, 5, 40), wood, -4.8, 13, 0, 0, 0, 0.16], [box(8, 7, 2), iron, 0, 3.4, 15], [box(8, 7, 2), iron, 0, 3.4, -15], [box(1.4, 10, 2), iron, -4.4, 10, 15, 0, 0, 0.16], [box(1.4, 10, 2), iron, -4.4, 10, -15, 0, 0, 0.16]]),
    stop: () => thing([[cyl(0.7, 0.7, 40, 8), '#d9dce0', 0, 20, 0], [box(1, 9, 12), '#f7c91c', 0, 42, 0], [box(1.2, 3, 9), '#1c2430', 0, 43, 0]]),
    case: () => thing([[box(9, 2.4, 22), '#241a15', 0, 1.2, 0], [box(7.6, 0.6, 20), '#8a2a3a', 0, 2.3, 0], [box(1.2, 9, 22), '#241a15', -5, 5.4, 0, 0, 0, 0.3], ...[[1, 4], [2, -3], [-1, 1], [0, 7], [2.4, 2], [-1.6, -7]].map(([x, z]) => [cyl(0.6, 0.6, 0.25, 7), '#e8c860', x, 2.75, z])]),
    // (the bellows are made one unit wide, to be pulled out and pushed in; the ends go with them)
    box: () => { const g = new THREE.Group(), b = new THREE.Mesh(join([0, 1, 2, 3, 4].map(k => [box(4.6, 7.6 - (k % 2) * 0.9, 0.2), k % 2 ? '#e9dfc8' : '#7a1c22', 0, 0, -0.4 + k * 0.2])), mat), e = [-1, 1].map(s => { const m = new THREE.Mesh(join([[box(5.2, 8.6, 1.8), '#8f1f28'], [box(0.6, 7, 1), '#f4f0e4', 2.7, 0, 0], [box(5.4, 0.7, 1.9), '#e8c860', 0, 3.6, 0]]), mat); m.userData.s = s; g.add(m); return m; }); g.add(b); g.visible = false; scene.add(g); g.userData = { b, e }; return g; },
    // a hole, a heap, a sign, cones and a barrier, and nobody in any hurry
    works: () => { const g = new THREE.Group(), cone = (x, z) => [[cyl(0.6, 3.2, 11, 10), '#ff6a1a', x, 6, z], [cyl(1.45, 2.15, 2.8, 10, true), '#f4f4ee', x, 6.6, z, 0, 0, 0, 1.05, 1, 1.05], [box(8, 0.9, 8), '#e85a10', x, 0.5, z]];
      const m = new THREE.Mesh(join([[cyl(12, 12, 0.5, 14), '#17120d', 0, 0.5, 0, 0, 0, 0, 1.2, 1, 0.8], [ball(9, 9, 6, 0, 7, 0, P2), '#5b4630', -25, -0.5, 3, 0, 0, 0, 1.2, 0.9, 1], [ball(5, 8, 5, 0, 7, 0, P2), '#6b5238', -19, -0.3, -7], ...cone(28, 17), ...cone(28, -17), ...cone(-40, 17), ...cone(-40, -17),
        [box(1.6, 5, 32), '#f4f4ee', 20, 15, 0], ...[-12, -4, 4, 12].map(z => [box(1.8, 5.1, 4), '#d8232a', 20, 15, z]), [box(1.4, 17, 1.4), iron, 20, 8, 14], [box(1.4, 17, 1.4), iron, 20, 8, -14], [cyl(3, 2.6, 7, 9), '#d9d4c4', -8, 3.5, 17], [box(1.2, 16, 1.2), iron, 42, 8, 0]]), mat), s = new THREE.Mesh(new THREE.PlaneGeometry(26, 17), sign([['FIR ÓIR', 40, 26], ['MEN AT WORK', 84, 32, 'bold 32px Arial'], ['(IN THEORY)', 128, 28]], '#ff8a1c', '#111')); s.position.set(43, 21, 0); s.rotation.y = P2; const b = new THREE.Mesh(new THREE.PlaneGeometry(26, 17), new THREE.MeshStandardMaterial({ color: '#77797c' })); b.position.set(42.9, 21, 0); b.rotation.y = -P2; m.castShadow = m.receiveShadow = s.castShadow = true; g.add(m, s, b); g.visible = false; scene.add(g); return g; },
    // the one sign everybody agrees on: half each
    edge: () => { const g = new THREE.Group(), m = new THREE.Mesh(join([[box(2.4, 40, 2.4), wood, 0, 18, 21], [box(2.4, 40, 2.4), wood, 0, 18, -21], [box(1.4, 22, 50), '#6d4c2a', 0, 31, 0]]), mat), A = new THREE.Mesh(new THREE.PlaneGeometry(48, 20), sign([['CARRIGANS CROWD', 48, 27], ['TURN BACK NOW', 92, 30], ['the chips here are ours', 132, 20]], '#e8e2cf', '#7a2a1a')), B = new THREE.Mesh(new THREE.PlaneGeometry(48, 20), sign([['ST JOHNSTON LADS', 48, 27], ['YER BINGO IS RIGGED', 92, 26], ['no offence', 132, 20]], '#e8e2cf', '#1d4a5a')); A.position.set(0.9, 31, 0); A.rotation.y = P2; B.position.set(-0.9, 31, 0); B.rotation.y = -P2; m.castShadow = true; g.add(m, A, B); g.visible = false; scene.add(g); return g; },
  };

  // ---------------------------------------------------------------- the ambulance and the fire engine, as kinds of vehicle: R.spawn('ambulance', ...)
  const lampA = new THREE.MeshBasicMaterial({ color: '#2f6bff' }), lampB = new THREE.MeshBasicMaterial({ color: '#2f6bff' });
  const halo = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(140,190,255,.9)'); g.addColorStop(0.3, 'rgba(60,120,255,.35)'); g.addColorStop(1, 'rgba(40,90,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }); })();
  const pic = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.42, metalness: 0.05 }); };
  const glass = (x, X, Y, W, H) => { const g = x.createLinearGradient(X, Y, X, Y + H); g.addColorStop(0, '#5a7486'); g.addColorStop(0.55, '#22303a'); g.addColorStop(1, '#141c22'); x.fillStyle = '#0c0e10'; x.fillRect(X - 3, Y - 3, W + 6, H + 6); x.fillStyle = g; x.fillRect(X, Y, W, H); x.fillStyle = 'rgba(255,255,255,.18)'; x.beginPath(); x.moveTo(X + W * 0.2, Y); x.lineTo(X + W * 0.42, Y); x.lineTo(X + W * 0.2, Y + H); x.lineTo(X, Y + H); x.fill(); };
  const tyre = new Map();
  function wheel(r, w) { const k = r + ',' + w; if (!tyre.has(k)) tyre.set(k, join([[cyl(r, r, w, 18), '#17181a', 0, 0, 0, P2], [cyl(r * 0.62, r * 0.62, w + 0.3, 14), '#b9bec4', 0, 0, 0, P2], [cyl(r * 0.24, r * 0.24, w + 1, 8), '#6b7076', 0, 0, 0, P2], ...[0, 1, 2, 3, 4].map(i => [cyl(r * 0.09, r * 0.09, w + 0.7, 5), '#4a4d52', Math.cos(i * 1.2566) * r * 0.42, Math.sin(i * 1.2566) * r * 0.42, 0, P2])])); const m = new THREE.Mesh(tyre.get(k), mat); m.castShadow = true; return m; }
  let kit = null;   // (made the first time one's needed)
  function build() {
    const paint = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.38, metalness: 0.08 }), dark = new THREE.MeshStandardMaterial({ color: '#17191c', roughness: 0.7 });
    // the shell: a side view, as thick as the van is wide, with its edges taken off
    const shell = (pts, wid, bev) => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: wid - bev * 2, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 2, curveSegments: 1 }); g.translate(0, 0, -(wid - bev * 2) / 2); return g; };
    const batt = (x, X, Y, W, H, n, a, b) => { for (let r = 0; r < 2; r++) for (let k = 0; k < n; k++) { x.fillStyle = (k + r) % 2 ? a : b; x.fillRect(X + k * W / n, Y + r * H / 2, W / n + 1, H / 2 + 1); } };
    const YEL = '#f3ea1a', GRN = '#0f8a43';
    const ambSide = flip => pic(768, 340, (x, w, h) => { if (flip) { x.translate(w, 0); x.scale(-1, 1); } x.fillStyle = YEL; x.fillRect(0, 0, w, h); batt(x, 0, 176, w, 104, 9, YEL, GRN); x.fillStyle = '#c4bd12'; x.fillRect(0, 318, w, 22); x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 3; x.strokeRect(300, 26, 170, 282); x.fillStyle = '#26282c'; x.fillRect(446, 196, 16, 26); if (flip) { x.translate(w, 0); x.scale(-1, 1); }
      const X = flip ? 24 : 482; x.fillStyle = '#fff'; x.fillRect(X, 40, 262, 108); x.fillStyle = GRN; x.textAlign = 'center'; x.font = 'bold 44px Arial'; x.fillText('AMBULANCE', X + 131, 88, 248); x.font = 'italic bold 30px Arial'; x.fillText('otharcharr', X + 131, 128); const L = flip ? 520 : 26; x.fillStyle = '#fff'; x.beginPath(); x.arc(L + 110, 92, 58, 0, 7); x.fill(); x.fillStyle = '#d8232a'; x.fillRect(L + 94, 50, 32, 84); x.fillRect(L + 68, 76, 84, 32); });
    const ambBack = pic(360, 340, (x, w, h) => { x.fillStyle = YEL; x.fillRect(0, 0, w, h); x.save(); x.beginPath(); x.rect(0, 150, w, 150); x.clip(); for (let k = -6; k < 12; k++) { x.fillStyle = k % 2 ? '#d8232a' : YEL; x.save(); x.translate(w / 2, 300); x.transform(1, 0, 0, 1, 0, 0); x.beginPath(); x.moveTo(k * 40, 0); x.lineTo(k * 40 + 40, 0); x.lineTo(k * 40 + 40 - Math.sign(k + 0.5) * 90, -160); x.lineTo(k * 40 - Math.sign(k + 0.5) * 90, -160); x.fill(); x.restore(); } x.restore(); glass(x, 50, 34, 110, 86); glass(x, 200, 34, 110, 86); x.strokeStyle = '#111'; x.lineWidth = 4; x.beginPath(); x.moveTo(w / 2, 14); x.lineTo(w / 2, 320); x.stroke(); x.fillStyle = '#e02a1a'; x.fillRect(8, 180, 26, 70); x.fillRect(w - 34, 180, 26, 70); x.fillStyle = '#17191c'; x.fillRect(0, 318, w, 22); });
    const cabSide = (bg, lo) => pic(300, 340, (x, w, h) => { x.fillStyle = bg; x.fillRect(0, 0, w, h); glass(x, 60, lo ? 60 : 80, 150, 96); x.strokeStyle = 'rgba(0,0,0,.4)'; x.lineWidth = 3; x.strokeRect(44, lo ? 40 : 62, 184, 250); x.fillStyle = '#222'; x.fillRect(64, 206, 26, 10); if (!lo) { x.fillStyle = GRN; x.fillRect(0, 246, w, 40); } });
    const front = (bg, txt, tc) => pic(360, 340, (x, w, h) => { x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = tc; x.font = 'bold 44px Arial'; x.textAlign = 'center'; x.save(); x.translate(w, 0); x.scale(-1, 1); x.fillText(txt, w / 2, 48, 330); x.restore(); x.fillStyle = '#1b1d20'; x.fillRect(100, 74, 160, 92); x.fillStyle = '#3c4046'; for (let k = 0; k < 6; k++) x.fillRect(104, 82 + k * 14, 152, 4); for (const X of [18, 272]) { x.fillStyle = '#0f1113'; x.fillRect(X - 4, 84, 78, 70); x.fillStyle = '#f8f4dc'; x.beginPath(); x.arc(X + 35, 118, 28, 0, 7); x.fill(); x.fillStyle = '#ff9a2a'; x.fillRect(X, 158, 70, 14); } x.fillStyle = '#17191c'; x.fillRect(0, 196, w, 110); x.fillStyle = '#f4f4ee'; x.fillRect(110, 216, 140, 36); x.fillStyle = '#1b1b1b'; x.font = 'bold 26px Arial'; x.fillText(bg === YEL ? '09-DL-999' : '84-DL-112', w / 2, 243); });
    const RED = '#c4161c', fireSide = flip => pic(900, 360, (x, w, h) => { x.fillStyle = RED; x.fillRect(0, 0, w, h); x.fillStyle = '#f2ee2a'; x.fillRect(0, 196, w, 26); x.fillStyle = '#f4f4ee'; x.fillRect(0, 226, w, 8);
      for (let k = 0; k < 4; k++) { const X = 24 + k * 216; x.fillStyle = '#c9ccd0'; x.fillRect(X, 40, 196, 142); x.fillStyle = '#a4a8ad'; for (let j = 0; j < 9; j++) x.fillRect(X, 46 + j * 15, 196, 3); x.fillStyle = '#55595f'; x.fillRect(X + 74, 170, 48, 8); } x.fillStyle = '#f7d21c'; x.textAlign = 'center'; x.font = 'bold 54px Georgia, serif'; x.fillText('FIRE BRIGADE', w / 2, 288, 600); x.font = 'italic bold 26px Georgia, serif'; x.fillText('briogáid dóiteáin · we get there eventually', w / 2, 326, 700); });
    const fireBack = pic(360, 360, (x, w, h) => { x.fillStyle = RED; x.fillRect(0, 0, w, h); x.fillStyle = '#c9ccd0'; x.fillRect(60, 40, 240, 180); x.fillStyle = '#a4a8ad'; for (let j = 0; j < 11; j++) x.fillRect(60, 48 + j * 16, 240, 4); for (let k = 0; k < 9; k++) { x.fillStyle = k % 2 ? '#f2ee2a' : '#c4161c'; x.fillRect(k * 40, 240, 40, 56); } x.fillStyle = '#ff3a2a'; x.fillRect(10, 170, 34, 50); x.fillRect(w - 44, 170, 34, 50); });
    const screen = pic(360, 130, (x, w, h) => { glass(x, 4, 4, w - 8, h - 8); x.strokeStyle = '#0a0a0a'; x.lineWidth = 5; x.beginPath(); x.moveTo(60, h - 8); x.lineTo(170, h * 0.55); x.moveTo(200, h - 8); x.lineTo(310, h * 0.55); x.stroke(); });
    const face = (g, m, w, h, x, y, z, ry, rx = 0) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.position.set(x, y, z); p.rotation.set(rx, ry, 0, 'YXZ'); g.push(p); };
    // each: pieces to be copied into every one that's built
    const amb = [], yel = paint(YEL), body = new THREE.Mesh(shell([[-39, 7], [15, 7], [15, 41], [-39, 41]], 35, 1.2), yel), cab = new THREE.Mesh(shell([[14, 7], [39, 7], [39.5, 18], [36, 21.5], [27, 35], [14, 35]], 33, 1.1), yel);
    amb.push(body, cab); face(amb, ambSide(false), 53, 31, -12, 24.6, 17.62, 0); face(amb, ambSide(true), 53, 31, -12, 24.6, -17.62, Math.PI); face(amb, ambBack, 33, 32, -40.3, 24.4, 0, -P2); face(amb, front(YEL, 'AMBULANCE', GRN), 31, 14, 40.75, 12.6, 0, P2); face(amb, screen, 29, 15.4, 32.6, 28.6, 0, P2, -0.61);
    { const cs = cabSide(YEL, false); face(amb, cs, 13, 25, 21.4, 21, 16.62, 0); face(amb, cs, 13, 25, 21.4, 21, -16.62, Math.PI); amb.push(new THREE.Mesh(join([[box(76, 4, 28), '#1b1d20', 0, 6, 0], [box(3, 5, 34), '#1b1d20', 40, 7.5, 0], [box(3, 3, 34), '#1b1d20', -40, 7.5, 0], [box(2, 5, 3), '#1b1d20', 29, 22, 18.4], [box(2, 5, 3), '#1b1d20', 29, 22, -18.4]]), mat)); }
    const fire = [], red = paint(RED); fire.push(new THREE.Mesh(shell([[-53, 8], [20, 8], [20, 42], [-53, 42]], 37, 1), red), new THREE.Mesh(shell([[21, 8], [52, 8], [53, 24], [50.5, 43], [21, 43]], 36, 1.6), red));
    face(fire, fireSide(), 72, 32, -16.5, 25.4, 18.62, 0); face(fire, fireSide(), 72, 32, -16.5, 25.4, -18.62, Math.PI); face(fire, fireBack, 35, 33, -54.2, 25, 0, -P2); face(fire, front(RED, 'FIRE', '#f7d21c'), 32, 17, 54.3, 16, 0, P2); face(fire, screen, 31, 16, 53.7, 34, 0, P2, -0.13); { const cs = cabSide(RED, true); face(fire, cs, 26, 32, 37, 26, 18.1, 0); face(fire, cs, 26, 32, 37, 26, -18.1, Math.PI); }
    fire.push(new THREE.Mesh(join([[box(104, 5, 30), '#1b1d20', 0, 7, 0], [box(3, 5, 36), '#b9bec4', 54.5, 9.5, 0], ...[-6, 6].map(z => [box(74, 2, 1.6), '#c9ccd0', -20, 46.4, z]), ...[...Array(11)].map((_, k) => [box(1.2, 1.4, 12), '#c9ccd0', -54 + k * 6.8, 46.4, 0]), [cyl(2.4, 3, 4, 8), '#3a3d42', 12, 44.6, 0], [cyl(1.1, 1.5, 15, 8), '#c9ccd0', 18, 48.6, 0, 0, 0, -1.2], [box(1.6, 5, 3), '#1b1d20', 48, 30, 20], [box(1.6, 5, 3), '#1b1d20', 48, 30, -20], [cyl(4.4, 4.4, 2.4, 14), '#8a6a3a', -53, 14, 0, 0, 0, P2]]), mat));
    return kit = { amb, fire };
  }
  const bar = new Map();
  function put(L, add, pieces, wheels, lamps, r, w, tr) {
    for (const p of pieces) { const m = new THREE.Mesh(p.geometry, p.material); m.position.copy(p.position); m.rotation.copy(p.rotation); L.add(m); }
    for (const [x, z, f] of wheels) { const o = wheel(r, w); o.position.set(x, r, z); add(o, f); }
    blues(L, lamps);
    const g = new THREE.MeshStandardMaterial({ color: '#7a0d0d', emissive: '#ff1a10', emissiveIntensity: 0.4 }); for (const s of [-1, 1]) { const m = new THREE.Mesh(box(0.8, 5, 3), g); m.position.set(tr, 17, s * 15); L.add(m); } return { arm: null, tail: g, rider: null };
  }
  function blues(L, lamps) { for (const [x, y, z, k] of lamps) { const m = new THREE.Mesh(bar.get('l') || bar.set('l', box(5, 3, 9)).get('l'), k ? lampB : lampA); m.position.set(x, y, z); L.add(m); const s = new THREE.Sprite(halo); s.scale.setScalar(46); s.position.set(x, y + 1, z); s.userData.halo = k; L.add(s); } }
  const svc = E.CTB.tools && makeService(E.CTB.tools), nice = n => (L, add, c) => { const r = svc[n](L, add, c); blues(L, BLUES[n]); return r; };   // (real/service-cars.js; the plain ones below are for the maps without it)
  E.CTB.ambulance = svc ? nice('ambulance') : (L, add) => put(L, add, (kit || build()).amb, [[25, 14.5, true], [25, -14.5, true], [-24, 14.5, false], [-24, -14.5, false]], [[17, 43.4, 8, 0], [17, 43.4, -8, 1], [-37, 43, 12, 1], [-37, 43, -12, 0]], 7.4, 5, -40.9);
  E.CTB.fireengine = svc ? nice('fireengine') : (L, add) => put(L, add, (kit || build()).fire, [[33, 15.5, true], [33, -15.5, true], [-31, 15.5, false], [-31, -15.5, false]], [[42, 46.4, 10, 0], [42, 46.4, -10, 1]], 8.8, 6, -54.8);
  function lights(on, t) { const k = on ? Math.floor(t * 7) % 2 : -1; lampA.color.set(k === 0 ? '#9cc4ff' : k < 0 ? '#2a57b8' : '#0a1c55'); lampB.color.set(k === 1 ? '#9cc4ff' : k < 0 ? '#2a57b8' : '#0a1c55'); halo.opacity = on ? 0.55 + 0.4 * Math.abs(Math.sin(t * 22)) : 0; }

  return { make, dog, lead, stretch, wear, wearBegin, wearEnd, lights, thing, join, mat, box, cyl, ball };
}
