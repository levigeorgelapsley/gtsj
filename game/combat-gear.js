// What the fighting looks like: the weapons' models and their pictures for the HUD, things in the air, splats that fade, smoke and sparks.
// Everything's pooled: one instanced mesh for each sort of thing, made once and reused.
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { goreModels } from './gore-gear.js';

export function makeGear({ THREE, scene, groundH }) {
  const V = new THREE.Vector3(), Q = new THREE.Quaternion(), Sc = new THREE.Vector3(), M = new THREE.Matrix4(), E3 = new THREE.Euler(), UP = new THREE.Vector3(0, 1, 0), Nv = new THREE.Vector3(), C = new THREE.Color();

  // ---------------------------------------------------------------- models: held at the origin, pointing along +x, up is +y
  // one painted piece: at x, y, z, turned rx, ry, rz, stretched sx, sy, sz
  const bit = (g, col, [x, y, z] = [0, 0, 0], [rx, ry, rz] = [0, 0, 0], [sx, sy, sz] = [1, 1, 1]) => {
    if (g.index) g = g.toNonIndexed(); g.applyMatrix4(M.compose(V.set(x, y, z), Q.setFromEuler(E3.set(rx, ry, rz)), Sc.set(sx, sy, sz))); g.deleteAttribute('uv'); C.set(col);
    const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = C.r; a[i * 3 + 1] = C.g; a[i * 3 + 2] = C.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
  };
  const H = Math.PI / 2, tube = (r, l, r2 = r, n = 12) => new THREE.CylinderGeometry(r2, r, l, n), box = (a, b, c) => new THREE.BoxGeometry(a, b, c), ball = (r, a = 10, b = 7) => new THREE.SphereGeometry(r, a, b), hoop = (r, t) => new THREE.TorusGeometry(r, t, 6, 14);
  const along = [0, 0, -H];   // (cylinders stand up: this lays them along x, the top forwards)
  function hurl() {
    const s = new THREE.Shape(); s.moveTo(-2.5, -0.55); s.lineTo(8.5, -0.55); s.quadraticCurveTo(11, -0.9, 13, -2.1); s.quadraticCurveTo(16.4, -3.4, 17.6, -1.1); s.quadraticCurveTo(18, 1.3, 15.2, 1.7); s.quadraticCurveTo(11.5, 1.6, 8.5, 0.6); s.lineTo(-2.5, 0.55); s.closePath();
    const wood = new THREE.ExtrudeGeometry(s, { depth: 0.9, bevelEnabled: true, bevelSize: 0.16, bevelThickness: 0.16, bevelSegments: 1, curveSegments: 8 });
    return [bit(wood, '#dcb878', [0, 0, -0.45]), bit(box(5.4, 1.45, 1.4), '#1d5a35', [0.2, 0, 0]), bit(box(0.5, 1.6, 1.55), '#f2f2ea', [3.1, 0, 0]), bit(box(0.55, 4.5, 1.4), '#aeb4b8', [13.9, -0.5, 0], [0, 0, 0.12]), bit(box(0.5, 3.8, 1.4), '#aeb4b8', [15.8, -0.8, 0], [0, 0, 0.2])];
  }
  function pan() {
    const bowl = new THREE.LatheGeometry([[0, 0], [3.7, 0], [4.7, 1.5], [4.95, 1.5], [4, -0.4], [0, -0.4]].map(p => new THREE.Vector2(...p)), 20); bowl.computeVertexNormals();
    return [bit(bowl, '#34373b', [11.2, 0, 0], [H, 0, 0]), bit(tube(3.4, 0.1, 3.4, 18), '#60656a', [11.2, 0, 0.12], [H, 0, 0]), bit(tube(0.55, 3), '#8b9196', [5.6, 0, 0], along), bit(box(6.6, 1.2, 1), '#141414', [1.4, 0, 0]), bit(hoop(0.5, 0.18), '#8b9196', [-2.2, 0, 0])];
  }
  function spudgun() {   // a length of drainpipe, a gas bottle and a hopper of Kerr's Pinks
    const l = [bit(tube(1.05, 15, 1.05, 14), '#e9e7de', [9, 0.7, 0], along), bit(tube(1.35, 1.6, 1.35, 14), '#8d9298', [15.8, 0.7, 0], along), bit(tube(0.85, 0.2, 0.85, 14), '#141414', [16.65, 0.7, 0], along), bit(tube(1.9, 6.4, 1.9, 14), '#c9612b', [-0.6, 0.7, 0], along), bit(ball(1.9), '#c9612b', [-3.8, 0.7, 0]), bit(tube(1.95, 0.9, 1.95, 14), '#f2d21a', [-0.6, 0.7, 0], along),
      bit(box(1.1, 3.4, 1), '#2b2b2b', [0.6, -2, 0], [0, 0, -0.25]), bit(box(1, 2.6, 0.9), '#2b2b2b', [8.4, -1.2, 0]), bit(hoop(1.15, 0.25), '#7b8086', [6.5, 0.7, 0], [0, H, 0]), bit(hoop(1.15, 0.25), '#7b8086', [11.5, 0.7, 0], [0, H, 0]), bit(tube(1, 2.6, 2.3, 10), '#4a7a3a', [3.6, 3.3, 0])];
    for (const [x, y, z] of [[3, 5, 0.6], [4.4, 5.1, -0.5], [3.5, 5.8, -0.2]]) l.push(bit(ball(1.15, 7, 5), '#b98d52', [x, y, z], [x, y, z], [1.2, 0.9, 1])); return l;
  }
  function slurrygun() {
    return [bit(tube(0.55, 13, 0.55, 10), '#b9bec2', [9, 0.4, 0], along), bit(tube(1.2, 2.6, 0.6, 12), '#d9a514', [16, 0.4, 0], along), bit(tube(0.9, 0.3, 0.9, 10), '#3a2a12', [17.4, 0.4, 0], along), bit(tube(2.5, 6.6, 2.5, 14), '#2f7a3c', [-0.5, -1.4, 0], along), bit(ball(2.5, 12, 6), '#2f7a3c', [2.8, -1.4, 0], [0, 0, 0], [0.5, 1, 1]), bit(tube(2.56, 1.4, 2.56, 14), '#efe9d6', [-0.6, -1.4, 0], along),
      bit(box(2, 1.5, 1.2), '#22262a', [2.8, 1, 0]), bit(hoop(2.2, 0.34), '#1b1b1b', [5.2, -0.8, 0], [0, 0, 0], [1, 0.8, 1]), bit(tube(0.9, 0.7, 0.9, 10), '#e23b2e', [-1, 1.4, 0]), bit(ball(0.8, 6, 5), '#5b4119', [16.6, -0.6, 0], [0, 0, 0], [0.8, 1.5, 0.8]), bit(ball(0.6, 6, 5), '#5b4119', [1.2, -3.8, 1], [0, 0, 0], [1.6, 0.7, 1])];
  }
  const egg = () => [bit(ball(1.7, 12, 9), '#f0d9b8', [1, 0.4, 0], [0, 0, 0], [1.28, 1, 1])], spud = () => [bit(ball(1.7, 8, 6), '#b98d52', [0, 0, 0], [0.4, 0.3, 0.2], [1.3, 0.95, 1.05]), bit(ball(0.4, 5, 4), '#7d5a2e', [1.4, 0.9, 0.7]), bit(ball(0.35, 5, 4), '#7d5a2e', [-0.9, 0.7, -1.2])];
  const sliotar = () => [bit(ball(1.5, 12, 9), '#f6f4ea'), bit(hoop(1.42, 0.15), '#23231f', [0, 0, 0], [0.5, 0.4, 0]), bit(hoop(1.42, 0.15), '#23231f', [0, 0, 0], [1.9, 0.7, 0])], blob = () => [bit(ball(1.5, 7, 5), '#5b4119', [0, 0, 0], [0, 0, 0], [1.5, 0.9, 0.9])];
  const flour = () => [bit(box(5, 6.4, 3.4), '#efe6d2', [2, 1.2, 0]), bit(box(5.1, 2.4, 3.5), '#2d5fae', [2, 1.2, 0]), bit(box(3.4, 1, 3.6), '#fff6d8', [2, 1.2, 0]), bit(box(4.4, 1, 1.4), '#e2d7be', [2, 4.8, 0], [0.1, 0, 0.04])];
  const silage = () => [bit(tube(3.5, 5.6, 3.5, 16), '#17191b', [2, 0.6, 0], [H, 0, 0]), bit(tube(3.58, 0.7, 3.58, 16), '#5fa83a', [2, 0.6, 1.3], [H, 0, 0]), bit(tube(3.58, 0.7, 3.58, 16), '#5fa83a', [2, 0.6, -1.3], [H, 0, 0]), bit(tube(2.2, 0.1, 2.2, 10), '#9fb84a', [2, 0.6, 2.83], [H, 0, 0]), bit(tube(0.18, 2.6), '#e9e0c0', [3.8, 4.6, 0], [0, 0, -0.5]), bit(ball(0.5, 6, 5), '#ff7a18', [4.4, 5.8, 0])];
  const rocket = () => [bit(tube(1.5, 8, 1.5, 12), '#d4262c', [5, 0.8, 0], along), bit(tube(1.75, 3, 0.05, 12), '#ffd21a', [10.4, 0.8, 0], along), bit(tube(1.56, 1.1, 1.56, 12), '#fff', [3.4, 0.8, 0], along), bit(tube(1.56, 1.1, 1.56, 12), '#2a58c8', [6.4, 0.8, 0], along), bit(tube(0.28, 17, 0.28, 6), '#d9b06a', [-1.5, -0.9, 0], along), bit(tube(0.9, 1, 1.3, 10), '#2b2b2b', [0.6, 0.8, 0], along)];
  const fists = () => { const s = '#e8b48f', l = [bit(box(4.4, 4.2, 5.4), s, [2, 0, 0]), bit(tube(2.1, 5, 2.4), '#6a5590', [-3, -0.3, 0], along)]; for (let k = 0; k < 4; k++) l.push(bit(ball(0.95, 7, 5), k % 2 ? '#dda582' : s, [4.3, 1, -2 + k * 1.34], [0, 0, 0], [1, 1.7, 0.95])); l.push(bit(ball(1, 7, 5), '#dda582', [2.8, 2.2, -1.2], [0, 0.5, 0], [2, 0.8, 1])); return l; };
  const tea = () => [bit(tube(2.6, 5, 2.9, 14), '#f4f1e8', [0, 2.6, 0]), bit(tube(2.55, 0.1, 2.55, 14), '#8a5526', [0, 5, 0]), bit(hoop(1.5, 0.42), '#f4f1e8', [3.6, 2.7, 0]), bit(tube(2.75, 1, 2.8, 14), '#2f8a4a', [0, 2.6, 0]), bit(tube(4.4, 0.5, 4.8, 16), '#e6e0d0', [0, 0, 0]), bit(tube(1.5, 1.3, 1.6, 9), '#d8a25a', [-3.9, 0.9, 1.4])];
  const jumper = () => [bit(box(2.6, 7.4, 6.6), '#e8dfc4', [0, 3.4, 0]), bit(box(2.2, 6, 2.2), '#ddd2b2', [0, 3.6, 4], [0.45, 0, 0]), bit(box(2.2, 6, 2.2), '#ddd2b2', [0, 3.6, -4], [-0.45, 0, 0]), bit(hoop(1.5, 0.55), '#d3c6a2', [0, 7.2, 0], [H, 0, 0]), bit(box(2.8, 0.9, 6.7), '#cfc19a', [0, 0.1, 0]), ...[-2, 0, 2].map(z => bit(tube(0.38, 6.6), '#f6efd8', [1.3, 3.6, z]))];
  const cash = () => [bit(box(6.4, 0.35, 3.2), '#4a9a5a', [0, 0, 0], [0.2, 0.2, 0]), bit(box(6.4, 0.35, 3.2), '#e8954a', [0.3, 0.6, 0.2], [-0.1, -0.3, 0.05]), bit(box(1.7, 0.5, 3.3), '#f6f0dc', [0, 0.45, 0.1], [0, -0.1, 0])];
  const eggbox = () => { const l = [bit(box(11, 2.6, 7.4), '#8b9a86', [0, 1.3, 0]), bit(box(11, 7, 0.6), '#7d8c78', [0, 5.6, -4.4], [-0.35, 0, 0]), bit(box(6, 3, 0.7), '#f2e6b8', [0, 5.8, -4.2], [-0.35, 0, 0])]; for (let k = 0; k < 6; k++) l.push(bit(ball(1.6, 10, 7), k % 2 ? '#e9c79c' : '#f3dfc2', [-3.4 + (k % 3) * 3.4, 3.1, k < 3 ? -1.7 : 1.7], [0, 0, 0], [0.92, 1.25, 0.92])); return l; };
  const make = { fists, eggbox, hurl, pan, spud: spudgun, slurry: slurrygun, eggs: egg, rocket, flour, silage, tea, jumper, cash, ...goreModels({ bit, tube, box, ball, hoop, along, THREE }) }, models = {}, fly = { egg, spud, sliotar, blob, rocket, flour, silage };
  for (const k in make) { const g = mergeGeometries(make[k]()); g.computeBoundingSphere(); models[k] = g; }
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.05, side: THREE.DoubleSide });

  // a picture of one, for the HUD: its own triangles, drawn flat from a bit above
  const pics = {};
  function pic(k) {
    if (k === 'eggs') k = 'eggbox';
    if (pics[k]) return pics[k]; const g = models[k], p = g.attributes.position.array, c = g.attributes.color.array, cv = document.createElement('canvas'); cv.width = 176; cv.height = 96; const x = cv.getContext('2d'), rot = M.makeRotationFromEuler(E3.set(0.42, k === 'fists' ? -0.9 : -0.4, k === 'fists' || k === 'tea' || k === 'jumper' || k === 'eggbox' ? 0 : 0.2)), P = [], tris = [];
    let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (let i = 0; i < p.length; i += 3) { V.set(p[i], p[i + 1], p[i + 2]).applyMatrix4(rot); P.push(V.x, V.y, V.z); a0 = Math.min(a0, V.x); a1 = Math.max(a1, V.x); b0 = Math.min(b0, V.y); b1 = Math.max(b1, V.y); }
    const s = Math.min(164 / (a1 - a0), 84 / (b1 - b0)), ox = 88 - (a0 + a1) / 2 * s, oy = 48 + (b0 + b1) / 2 * s;
    for (let i = 0; i < P.length; i += 9) { const ux = P[i + 3] - P[i], uy = P[i + 4] - P[i + 1], uz = P[i + 5] - P[i + 2], vx = P[i + 6] - P[i], vy = P[i + 7] - P[i + 1], vz = P[i + 8] - P[i + 2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; if (nz < 0) { nx = -nx; ny = -ny; nz = -nz; } tris.push([P[i + 2] + P[i + 5] + P[i + 8], i, 0.5 + 0.62 * Math.max(0, (nx * -0.35 + ny * 0.75 + nz * 0.55) / l)]); }
    tris.sort((a, b) => a[0] - b[0]); x.lineJoin = 'round';
    for (const [, i, sh] of tris) { C.setRGB(Math.min(1, c[i] * sh * sh), Math.min(1, c[i + 1] * sh * sh), Math.min(1, c[i + 2] * sh * sh)); x.fillStyle = x.strokeStyle = '#' + C.getHexString(); x.lineWidth = 1; x.beginPath(); for (let j = 0; j < 9; j += 3) x[j ? 'lineTo' : 'moveTo'](P[i + j] * s + ox, oy - P[i + j + 1] * s); x.closePath(); x.fill(); x.stroke(); }
    const o = document.createElement('canvas'); o.width = 176; o.height = 96; const y = o.getContext('2d'); y.filter = 'none'; for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2], [2, 2], [-2, 2]]) y.drawImage(cv, dx, dy); y.globalCompositeOperation = 'source-in'; y.fillStyle = '#000'; y.fillRect(0, 0, 176, 96); y.globalCompositeOperation = 'source-over'; y.drawImage(cv, 0, 0); return pics[k] = o;   // (a black line round it)
  }

  // ---------------------------------------------------------------- things in the air
  const air = {}; for (const k in fly) { const m = new THREE.InstancedMesh(mergeGeometries(fly[k]()), mat, k === 'blob' ? 56 : 20); m.count = 0; m.frustumCulled = false; m.castShadow = k !== 'blob'; scene.add(m); air[k] = m; }
  const airStart = () => { for (const k in air) air[k].count = 0; }, airAdd = (k, x, h, y, yaw, pitch, roll, s = 1) => { const m = air[k]; if (m.count >= m.instanceMatrix.count) return; m.setMatrixAt(m.count++, M.compose(V.set(x, h, y), Q.setFromEuler(E3.set(roll, -yaw, pitch, 'YZX')), Sc.set(s, s, s))); }, airEnd = () => { for (const k in air) { air[k].visible = air[k].count > 0; if (air[k].count) air[k].instanceMatrix.needsUpdate = true; } };

  // ---------------------------------------------------------------- splats: on the ground, on walls, on cars and on people. The oldest goes when there are too many
  const rnd = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
  const splatTex = (() => {
    const n = 128, c = document.createElement('canvas'); c.width = c.height = n * 2; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, n * 2, n * 2); x.fillStyle = '#fff';
    for (let k = 0; k < 4; k++) { const cx = (k % 2 + 0.5) * n, cy = ((k >> 1) + 0.5) * n, dot = (a, d, r) => { x.beginPath(); x.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, r, 0, 7); x.fill(); }; for (let i = 0; i < 11; i++) dot(rnd(k, i) * 6.3, rnd(k, i + 20) * 14, 9 + rnd(k, i + 40) * 9);
      for (let i = 0; i < 15; i++) { const a = rnd(k, i + 60) * 6.3, d = 26 + rnd(k, i + 80) * 30, r = 1.6 + rnd(k, i + 100) * 4; dot(a, d, r); x.beginPath(); x.moveTo(cx + Math.cos(a + 0.2) * 14, cy + Math.sin(a + 0.2) * 14); x.lineTo(cx + Math.cos(a) * d, cy + Math.sin(a) * d); x.lineTo(cx + Math.cos(a - 0.2) * 14, cy + Math.sin(a - 0.2) * 14); x.fill(); } }
    return new THREE.CanvasTexture(c);
  })();
  const withStrength = (m, which) => { m.onBeforeCompile = s => { s.vertexShader = 'attribute vec2 aInfo; varying float vStrong;\n' + s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvStrong = aInfo.y;' + (which ? ' vAlphaMapUv = (uv + vec2(mod(aInfo.x, 2.0), floor(aInfo.x / 2.0))) * 0.5;' : '')); s.fragmentShader = 'varying float vStrong;\n' + s.fragmentShader.replace('#include <alphamap_fragment>', '#include <alphamap_fragment>\ndiffuseColor.a *= vStrong;'); }; m.customProgramCacheKey = () => 'gear' + which; return m; };
  const flat = (geo, m, n, order) => { const g = geo.clone(), info = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2); g.setAttribute('aInfo', info); const q = new THREE.InstancedMesh(g, m, n); q.setColorAt(0, C.set('#fff')); q.count = 0; q.frustumCulled = false; q.renderOrder = order; q.userData.info = info; scene.add(q); return q; };
  const NS = 110, splats = Array.from({ length: NS }, (_, k) => ({ k, life: 0 })); let nextS = 0;
  const splatM = flat(new THREE.PlaneGeometry(2, 2).rotateX(-H), withStrength(new THREE.MeshLambertMaterial({ alphaMap: splatTex, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -10 }), 1), NS, 2);
  // at x, h, y facing nx, nh, ny. on: { x, y, angle } a car or a person it's stuck to (then x, h, y and the way it faces are kept in its terms)
  function splat(x, h, y, nx, nh, ny, size, col, life = 22, on = null) {
    const s = splats[nextS = (nextS + 1) % NS]; if (on) { const a = on.angle ?? on.face ?? 0, c = Math.cos(a), q = Math.sin(a), dx = x - on.x, dy = y - on.y; s.x = dx * c + dy * q; s.y = -dx * q + dy * c; s.nx = nx * c + ny * q; s.ny = -nx * q + ny * c; s.h = h - groundH(on.x, on.y); } else { s.x = x; s.y = y; s.h = h; s.nx = nx; s.ny = ny; }
    s.nh = nh; s.size = size; s.col = col; s.life = s.full = life; s.on = on; s.turn = Math.random() * 6.3; s.pic = Math.floor(Math.random() * 4);
  }
  function ground(x, y, size, col, life) { const e = 5, h = groundH(x, y), a = groundH(x - e, y) - groundH(x + e, y), b = groundH(x, y - e) - groundH(x, y + e), l = Math.hypot(a, 2 * e, b); splat(x, h + 0.7, y, a / l, 2 * e / l, b / l, size, col, life); }
  function drawSplats(dt) {
    let n = 0; const info = splatM.userData.info; for (const s of splats) {
      if (s.life <= 0) continue; s.life -= dt; let { x, y, h, nx, ny } = s; const o = s.on;
      if (o) { if (o.gone || o.scrapped || o.sunk > 0) { s.life = 0; continue; } const a = o.angle ?? o.face ?? 0, c = Math.cos(a), q = Math.sin(a); x = o.x + s.x * c - s.y * q; y = o.y + s.x * q + s.y * c; nx = s.nx * c - s.ny * q; ny = s.nx * q + s.ny * c; h = s.h + groundH(o.x, o.y) + (o.alt || 0) + (o.hopH || 0); if (o.state === 'fly' || o.state === 'down') continue; }
      Nv.set(nx, s.nh, ny); Q.setFromUnitVectors(UP, Nv); const g = s.size * Math.min(1, 0.35 + (s.full - s.life) * 7); splatM.setMatrixAt(n, M.compose(V.set(x, h, y), Q.multiply(turn.setFromAxisAngle(UP, s.turn)), Sc.set(g, 1, g))); splatM.setColorAt(n, C.set(s.col)); info.setXY(n++, s.pic, 0.92 * Math.min(1, s.life / 5));
    }
    splatM.count = n; splatM.visible = n > 0; if (n) { splatM.instanceMatrix.needsUpdate = splatM.instanceColor.needsUpdate = info.needsUpdate = true; }
  }
  const turn = new THREE.Quaternion();

  // ---------------------------------------------------------------- smoke (and flour, and worse), and sparks: always facing the camera
  const soft = (hot) => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 1, 32, 32, 31); g.addColorStop(0, '#fff'); g.addColorStop(hot ? 0.25 : 0.45, hot ? '#999' : '#a8a8a8'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); if (!hot) for (let k = 0; k < 16; k++) { const a = k * 2.4, d = 7 + (k % 4) * 4, r = 7, q = x.createRadialGradient(32 + Math.cos(a) * d, 32 + Math.sin(a) * d, 0, 32 + Math.cos(a) * d, 32 + Math.sin(a) * d, r); q.addColorStop(0, k % 2 ? 'rgba(255,255,255,.2)' : 'rgba(0,0,0,.2)'); q.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = q; x.fillRect(0, 0, 64, 64); } return new THREE.CanvasTexture(c); };
  const plane = new THREE.PlaneGeometry(2, 2);
  function sprites(n, hot) {
    const m = flat(plane, withStrength(new THREE.MeshBasicMaterial({ alphaMap: soft(hot), transparent: true, depthWrite: false, toneMapped: !hot }), 0), n, hot ? 6 : 5), list = Array.from({ length: n }, () => ({ life: 0 })); let next = 0;
    return {
      add(x, h, y, vx, vh, vy, size, grow, life, col, a = 1, g = 0, drag = 1.2) { const p = list[next = (next + 1) % n]; p.x = x; p.h = h; p.y = y; p.vx = vx; p.vh = vh; p.vy = vy; p.size = size; p.grow = grow; p.life = p.full = life; p.col = col; p.a = a; p.g = g; p.drag = drag; p.turn = Math.random() * 6.3; },
      draw(dt, cam, dark) {
        let k = 0; const info = m.userData.info; for (const p of list) { if (p.life <= 0) continue; p.life -= dt; if (p.life <= 0) continue; const d = Math.max(0, 1 - p.drag * dt); p.vx *= d; p.vy *= d; p.vh = p.vh * d - p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.h += p.vh * dt; p.size += p.grow * dt; const f = p.life / p.full;
          Q.copy(cam.quaternion).multiply(turn.setFromAxisAngle(Nv.set(0, 0, 1), p.turn)); const s = hot ? p.size * (0.4 + 0.6 * f) : p.size; m.setMatrixAt(k, M.compose(V.set(p.x, p.h, p.y), Q, Sc.set(s, s, s))); C.set(p.col); if (!hot) C.multiplyScalar(1 - 0.72 * dark); m.setColorAt(k, C); info.setXY(k++, 0, p.a * (hot ? f : Math.min(1, f * 1.6, (1 - f) * 9 + 0.25))); }
        m.count = k; m.visible = k > 0; if (k) { m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = info.needsUpdate = true; }
      },
      clear() { for (const p of list) p.life = 0; },
    };
  }
  const smoke = sprites(300, false), spark = sprites(330, true);
  // the light a thing lying on the ground sits in
  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 20, 64, 64, 63); g.addColorStop(0, 'rgba(255,255,255,.28)'); g.addColorStop(0.62, 'rgba(255,255,255,.2)'); g.addColorStop(0.78, 'rgba(255,255,255,.95)'); g.addColorStop(0.86, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
  const glowGeo = new THREE.PlaneGeometry(2, 2).rotateX(-H), glowMat = col => new THREE.MeshBasicMaterial({ map: glowTex, color: col, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -12 });
  const clear = () => { for (const s of splats) s.life = 0; smoke.clear(); spark.clear(); };
  return { models, mat, pic, airStart, airAdd, airEnd, splat, ground, drawSplats, smoke, spark, glowGeo, glowMat, clear, splats, rnd };
}
