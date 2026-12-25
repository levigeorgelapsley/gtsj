// What the guards bring with them: the Armed Support van, the Reserve's slurry tanker, the helicopter and its searchlight, cones, stingers,
// batons, spuds, hoses, trays of buns. How it looks, sounds and moves; who uses it on whom is game/garda.js.
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function makeGardaKit(R) {
  const { E, G, S, THREE, scene, clamp, lerp, rand, pick, wrapA, groundH, dist, sfx, puff } = R, PI = Math.PI, HIDE = 1e7;
  // ---------------------------------------------------------------- making things: shapes, each its own colour, all in one mesh
  const paint = (g, col) => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); const n = q.attributes.position.count, a = new Float32Array(n * 3), c = new THREE.Color(col); for (let i = 0; i < n; i++) c.toArray(a, i * 3); q.setAttribute('color', new THREE.BufferAttribute(a, 3)); return q; };
  const box = (w, h, d, x, y, z, col, rz = 0, ry = 0) => paint(new THREE.BoxGeometry(w, h, d).rotateZ(rz).rotateY(ry).translate(x, y, z), col), tube = (r0, r1, l, x, y, z, col, turn = 0, n = 14) => { const g = new THREE.CylinderGeometry(r0, r1, l, n); if (turn === 'x') g.rotateZ(-PI / 2); else if (turn === 'z') g.rotateX(PI / 2); return paint(g.translate(x, y, z), col); };
  const ball = (r, x, y, z, col, sx = 1, sy = 1, sz = 1, n = 14) => paint(new THREE.SphereGeometry(r, n, Math.ceil(n * 0.7)).scale(sx, sy, sz).translate(x, y, z), col);
  const shape = p => { const s = new THREE.Shape(); p.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath(); return s; };
  const slab = (p, w, col, b = 1.6) => paint(new THREE.ExtrudeGeometry(shape(p), { depth: w - b * 2, bevelEnabled: true, bevelSize: b, bevelOffset: -b, bevelThickness: b, bevelSegments: 2, steps: 1 }).translate(0, 0, -w / 2 + b), col);   // a side view, given its width
  const sides = (p, z, col) => [paint(new THREE.ShapeGeometry(shape(p)).translate(0, 0, z), col), paint(new THREE.ShapeGeometry(shape(p.map(([x, y]) => [-x, y]).reverse())).rotateY(PI).translate(0, 0, -z), col)];
  const body = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.08 }), merged = l => mergeGeometries(l.flat(3));
  const put = (parent, geo, mat = body) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; };
  function signMat(w, h, fn, o = {}) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; return new THREE.MeshStandardMaterial(Object.assign({ map: tx, roughness: 0.5 }, o)); }
  const pair = (L, mat, w, h, x, y, z) => { for (const s of [1, -1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, y, s * z); if (s < 0) m.rotation.y = PI; L.add(m); } };
  const lamps = [new THREE.MeshBasicMaterial({ color: '#2f6bff' }), new THREE.MeshBasicMaterial({ color: '#2f6bff' })];
  const wheelGeo = {}, wheel = (r, w, hub) => { const g = wheelGeo[r + hub] ||= merged([tube(r, r, w, 0, 0, 0, '#17181a', 'z', 20), tube(r * 0.58, r * 0.58, w + 0.5, 0, 0, 0, hub, 'z', 12), tube(r * 0.2, r * 0.2, w + 1.2, 0, 0, 0, '#3a3d42', 'z', 8), [0, 1, 2, 3, 4].map(k => tube(r * 0.07, r * 0.07, w + 1, Math.cos(k * 1.2566) * r * 0.38, Math.sin(k * 1.2566) * r * 0.38, 0, '#2a2c30', 'z', 6))]); const m = new THREE.Mesh(g, body); m.castShadow = true; return m; };

  // ---------------------------------------------------------------- the Armed Support van: navy, square, and very pleased with itself
  let vanG = null, vanSign = null, lorryG = null, tankSign = null, doorSign = null;
  E.CTB.asuvan = (L, add) => {
    vanG ||= merged([
      slab([[-43, 9], [-43, 40], [-40, 43.5], [14, 43.5], [18, 42], [29, 27.5], [41, 24], [43, 21], [43, 9], [35.5, 9], [33.5, 13.5], [28, 16], [22, 13.5], [20, 9], [-19, 9], [-21, 13.5], [-27, 16], [-33, 13.5], [-35, 9]], 38, '#1a2338', 2),
      sides([[4, 27], [4, 39.5], [15, 39.5], [24.5, 27.5]], 19.06, '#0a0e14'), sides([[-36, 30], [-36, 39], [0, 39], [0, 30]], 19.06, '#0c1118'), sides([[1.4, 11], [1.4, 40.4], [2.2, 40.4], [2.2, 11]], 19.1, '#0b1020'), sides([[-17.4, 11], [-17.4, 40], [-16.6, 40], [-16.6, 11]], 19.1, '#0b1020'),
      box(18.4, 1, 33, 23.9, 35.1, 0, '#0b1016', -0.922), box(0.8, 13, 15, -44.8, 32, 8, '#0b1016'), box(0.8, 13, 15, -44.8, 32, -8, '#0b1016'), box(0.6, 32, 0.8, -45, 25, 0, '#0b1020'),
      box(1.6, 5, 24, 44.6, 18, 0, '#0c0f14'), [-1, 1].map(s => [box(1.6, 4.6, 6.4, 44.5, 19, s * 14, '#fff6d8'), box(1.2, 6, 3, -45, 22, s * 16.6, '#b3161c'), box(1.2, 2.6, 3, -45, 26.6, s * 16.6, '#e58a1c'), box(3, 6, 4, 27, 30, s * 21, '#10141c'), tube(0.7, 0.7, 3, 25, 28, s * 19.6, '#10141c', 'z', 6), box(56, 2.6, 3.4, 0, 8.6, s * 18.4, '#0d0f13')]),
      [13, 20, 27].map(y => tube(0.9, 0.9, 32, 47.6, y - 1, 0, '#23272e', 'z', 8)), [-1, 1].map(s => [box(1.8, 17, 1.8, 47.6, 19, s * 9, '#23272e'), box(6, 1.6, 1.8, 45, 12, s * 9, '#23272e')]), box(3, 5, 36, 45, 10, 0, '#0d0f13'), box(3, 5, 36, -45, 10, 0, '#0d0f13'),
      box(48, 1.2, 1.2, -16, 45.6, 14, '#30353e'), box(48, 1.2, 1.2, -16, 45.6, -14, '#30353e'), [-36, -22, -8, 6].map(x => box(1.2, 1.2, 28, x, 45.8, 0, '#30353e')), box(20, 4, 11, -26, 48, 6, '#4a3a22'), ...[0, 1, 2, 3, 4, 5, 6].map(k => ball(2.6, -33 + k * 2.4, 50.4 + (k % 2), 4 + (k % 3) * 2, k % 2 ? '#b58a52' : '#a37a44', 1.2, 0.9, 1, 7)), box(5, 1.6, 27, 12, 44.6, 0, '#dfe6ee'),
    ]);
    vanSign ||= signMat(1024, 192, (x, w, h) => { x.fillStyle = '#1a2338'; x.fillRect(0, 0, w, h); for (let k = 0; k < 16; k++) for (let j = 0; j < 2; j++) { x.fillStyle = (k + j) % 2 ? '#f6e21a' : '#123a8c'; x.fillRect(k * 64, 118 + j * 37, 64, 37); } x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = 'bold 84px Arial'; x.fillText('GARDA', 200, 88); x.font = 'bold 58px Arial'; x.fillText('ARMED SUPPORT', 690, 78); });
    put(L, vanG); pair(L, vanSign, 78, 14, -3, 21, 19.35); for (const s of [0, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(4, 3, 11), lamps[s]); m.position.set(12, 46.6, s ? 7 : -7); L.add(m); }
    for (const [x, f] of [[28, true], [-27, false]]) for (const s of [-1, 1]) { const w = wheel(8, 6.4, '#3b4048'); w.position.set(x, 8, s * 15.6); add(w, f); } return { arm: null, tail: null };
  };
  // the Reserve's: a lorry the army forgot about, with Big Packie's slurry tank on the back of it and a cannon on top
  E.CTB.slurrylorry = (L, add) => {
    lorryG ||= merged([
      box(122, 4, 16, -2, 14, 0, '#23261c'), slab([[32, 12], [32, 47], [34, 49.5], [51, 49.5], [54, 47], [59.5, 31], [61, 28], [61, 12]], 40, '#556035', 1.8), sides([[37, 31], [37, 45], [50, 45], [55, 31]], 20.06, '#10151a'), sides([[35.4, 14], [35.4, 46], [36.1, 46], [36.1, 14]], 20.1, '#39421f'),
      box(17, 1, 34, 58.6, 39.4, 0, '#0f1418', -1.24), box(1.4, 9, 26, 61.6, 21, 0, '#1b1e16'), [-1, 1].map(s => [tube(3, 3, 1.6, 62, 20, s * 15.6, '#fff3cf', 'x'), box(8, 3, 4, 46, 13, s * 20, '#23261c'), box(3, 8, 5, 57, 38, s * 22.6, '#23261c'), box(46, 5, 1.4, -34, 16, s * 19.5, '#23261c'), box(1.4, 9, 11, -63, 8, s * 14, '#141512')]), box(5, 6, 40, 62, 12.5, 0, '#2c3022'),
      tube(17, 17, 74, -23, 34, 0, '#66713f', 'x', 24), ball(17, 14, 34, 0, '#5c6638', 0.32, 1, 1, 20), ball(17, -60, 34, 0, '#5c6638', 0.32, 1, 1, 20), [-52, -30, -8, 8].map(x => tube(17.5, 17.5, 2, x, 34, 0, '#3f4826', 'x', 24)), [-46, -4].map(x => box(6, 8, 30, x, 18, 0, '#2f341f')),
      tube(5, 5.6, 5, -14, 52, 0, '#3f4826'), tube(6.4, 6.4, 1.4, -14, 55, 0, '#23261c'), tube(4, 4.6, 3, -38, 51.6, 0, '#3f4826'), box(60, 1, 6, -24, 51.6, 0, '#30351f'),
      [[-50, 12], [-41, 7], [-22, 14], [-12, 9], [3, 12]].map(([x, l]) => [box(1.6 + l * 0.1, l, 0.5, x, 43 - l / 2, 14.9, '#4a3014'), box(1.4 + l * 0.12, l * 0.8, 0.5, x + 4, 43 - l / 2, -14.9, '#4a3014')]), ball(6, -58, 47, 4, '#4a3014', 1, 0.5, 1.2, 8), box(20, 3, 24, 42, 50.6, 0, '#4b5530'), tube(1, 1, 26, 34, 40, -21.5, '#1c1e18'),
      tube(6, 7, 5, 27, 52, 0, '#30351f'), tube(2.6, 3.4, 30, 36, 58, 0, '#23261c', 'x'), tube(3.8, 3.8, 3, 51, 58, 0, '#b3161c', 'x'), box(6, 8, 7, 25, 58, 0, '#3f4826'), box(5, 1.6, 25, 46, 51.4, 0, '#dfe6ee'),
    ]);
    tankSign ||= signMat(1024, 128, (x, w, h) => { x.fillStyle = '#66713f'; x.fillRect(0, 0, w, h); x.fillStyle = '#f0ecd0'; x.textAlign = 'center'; x.font = 'bold 74px Arial'; x.fillText('NOT DRINKING WATER', w / 2, 90); x.fillStyle = 'rgba(74,48,20,.8)'; for (let k = 0; k < 26; k++) { x.beginPath(); x.arc((k * 197) % w, (k * 61) % 128, 3 + k % 9, 0, 7); x.fill(); } });
    doorSign ||= signMat(256, 128, (x, w, h) => { x.fillStyle = '#556035'; x.fillRect(0, 0, w, h); x.fillStyle = '#f0ecd0'; x.textAlign = 'center'; x.font = 'bold 40px Arial'; x.fillText('ARMY', w / 2, 54); x.fillText('RESERVE', w / 2, 100); });
    put(L, lorryG); pair(L, tankSign, 58, 7.2, -22, 35, 17.4); pair(L, doorSign, 16, 8, 46, 23, 20.3); for (const s of [0, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(4, 3, 10), lamps[s]); m.position.set(46, 53.4, s ? 7 : -7); L.add(m); }
    for (const [x, f] of [[45, true], [-30, false], [-52, false]]) for (const s of [-1, 1]) { const w = wheel(9.6, 8, '#6b7345'); w.position.set(x, 9.6, s * 15.4); add(w, f); } return { arm: null, tail: null };
  };

  // ---------------------------------------------------------------- blue light off every car that has its lamps going: one lot of points
  const dot = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const GN = 24, glowG = new THREE.BufferGeometry(), gp = new Float32Array(GN * 3).fill(HIDE), gc = new Float32Array(GN * 3); glowG.setAttribute('position', new THREE.BufferAttribute(gp, 3)); glowG.setAttribute('color', new THREE.BufferAttribute(gc, 3));
  const glow = new THREE.Points(glowG, new THREE.PointsMaterial({ size: 58, map: dot, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); glow.frustumCulled = false; glow.renderOrder = 4; scene.add(glow);
  const LAMP = { car: [-3, 29, 6], van: [12, 48, 7], lorry: [46, 55, 7] };

  // ---------------------------------------------------------------- lots of small things: cones, batons, spud guns, spuds in the air
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), V1 = new THREE.Vector3(1, 1, 1), EU = new THREE.Euler(0, 0, 0, 'YXZ'), NIL = new THREE.Matrix4().makeScale(0, 0, 0);
  function many(geo, n, mat = body) { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.castShadow = true; for (let i = 0; i < n; i++) m.setMatrixAt(i, NIL); m.visible = false; scene.add(m); return m; }
  const place = (im, i, x, h, y, rx, ry, rz, s = 1) => { EU.set(rx, ry, rz); im.setMatrixAt(i, M.compose(V.set(x, h, y), Q.setFromEuler(EU), V1.set(s, s, s))); };
  const CN = 32, coneIM = many(merged([box(9, 1.2, 9, 0, 0.6, 0, '#d9480f'), paint(new THREE.CylinderGeometry(2.9, 4, 5, 12).translate(0, 3.6, 0), '#ff5a14'), paint(new THREE.CylinderGeometry(1.9, 2.9, 4.4, 12).translate(0, 8.3, 0), '#f4f1ea'), paint(new THREE.CylinderGeometry(0.8, 1.9, 5, 12).translate(0, 13, 0), '#ff5a14')]), CN);
  const cones = Array.from({ length: CN }, () => ({ on: false, x: 0, y: 0, h: 0, vx: 0, vy: 0, vh: 0, r: 0, vr: 0, a: 0 })); let conesOn = false, stir = true;
  const sticks = many(merged([tube(0.55, 0.7, 12, 4, 0, 0, '#17181b', 'x', 8), tube(0.85, 0.85, 3.4, -1.6, 0, 0, '#2c2e33', 'x', 8)]), 12), guns = many(merged([tube(1.5, 1.5, 15, 6, 0, 0, '#c9cdd2', 'x', 10), tube(2.3, 2.3, 7, -3, 0, 0, '#e07a1a', 'x', 10), box(2, 5, 1.6, 0, -3, 0, '#1b1c1f'), ball(1.7, 13.6, 0, 0, '#b58a52', 1, 1, 1, 8)]), 12);
  const spudIM = many(paint(new THREE.IcosahedronGeometry(2.6, 1).scale(1.3, 0.9, 1), '#b08546'), 16), spuds = Array.from({ length: 16 }, () => ({ on: false, x: 0, y: 0, h: 0, vx: 0, vy: 0, vh: 0, life: 0, by: null }));
  const spudId = () => { const w = R.combat && R.combat.WEAPONS && R.combat.WEAPONS.find(w => /spud/i.test(w.id)); return w ? w.id : null; };
  const under = h => (h.boat || h.air) && h.zz !== undefined ? h.zz : groundH(h.x, h.y) + (h === R.foot ? R.me.z || 0 : h.alt || 0);
  function shoot(o, a, d) {   // the game's own spud gun if there is one yet, else ours
    if (R.combat?.shoot && spudId()) { R.combat.shoot({ x: o.x + Math.cos(a) * 14, y: o.y + Math.sin(a) * 14, h: 22 }, a, spudId(), o, Math.atan2(under(R.human()) + (R.onFoot() ? 20 : 14) - groundH(o.x, o.y) - 22, Math.max(d, 20)) + d * 0.00012); return; }   // (up or down hill to him, and a bit over for the drop)
    const s = spuds.find(s => !s.on); if (!s) return; const v = 520; Object.assign(s, { on: true, x: o.x + Math.cos(a) * 14, y: o.y + Math.sin(a) * 14, h: 22, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vh: d / v * 160 - 6, life: 1.6, by: o });
    R.synth({ type: 'triangle', f0: 240, f1: 60, t: 0.12, g: 0.3 }, o.x, o.y); R.synth({ noise: true, f0: 1800, f1: 300, t: 0.14, g: 0.18 }, o.x, o.y); puff(s.x, s.y, 3, 'rgba(230,230,230,.7)', 40, 5, 0.4, 0, 'puff', 22);
  }
  function flySpuds(dt) {
    const h = R.human(), on = R.onFoot(); let any = false; for (const s of spuds) { if (!s.on) continue; any = true; s.life -= dt; s.x += s.vx * dt; s.y += s.vy * dt; s.h += s.vh * dt; s.vh -= 320 * dt;
      const hit = !R.down && !R.inside && (on ? Math.abs(s.x - h.x) < 11 && Math.abs(s.y - h.y) < 11 && s.h < 34 : s.h < 30 && E.carHits(h, s.x, s.y, 3)); if (!hit && s.life > 0 && s.h > 0 && !R.inBuilding(s.x, s.y, 0)) continue;
      s.on = false; puff(s.x, s.y, 6, '#e8cf9a', 90, 4, 0.5, 160, 'star', Math.max(4, s.h)); if (hit) { sfx('thud', { x: s.x, y: s.y, g: 0.7, rate: 1.3 }); if (on) R.hurtPlayer(6, { by: s.by, kind: 'spud', a: Math.atan2(s.vy, s.vx) }); else R.hurtCar(h, 2.5, { by: s.by }); } }
    spudIM.visible = any; if (any) { spuds.forEach((s, i) => s.on ? place(spudIM, i, s.x, groundH(s.x, s.y) + s.h, s.y, s.life * 9, 0, s.life * 13) : spudIM.setMatrixAt(i, NIL)); spudIM.instanceMatrix.needsUpdate = true; }
  }

  // ---------------------------------------------------------------- the stinger, and what it does to a tyre
  const stingG = merged([box(74, 0.8, 7, 0, 0.6, 0, '#1a1b1e'), ...Array.from({ length: 19 }, (_, k) => [-2, 2].map(z => paint(new THREE.ConeGeometry(0.7, 4, 5).translate(-36 + k * 4, 2.6, z), '#cfd4da')))]), stings = [0, 1].map(() => { const m = put(scene, stingG); m.visible = false; return { m, on: false, x: 0, y: 0, a: 0, hl: 30 }; });
  const theirs = () => R.craft && Object.keys(R.craft).length > 0;   // (tyres are real/cars.js and craft.js's business, once they're there)
  const isFlat = c => !!c.flat && c.flat.every(Boolean);   // (game/craft.js keeps them as [front left, front right, back left, back right])
  function burst(c) {
    if (R.craft?.burst) { let n = 0; for (let i = 0; i < 4; i++) if (R.craft.burst(c, i)) n++; if (!n) return; } else if (c.flat) return; else c.flat = [1, 1, 1, 1]; sfx('valve', { x: c.x, y: c.y, g: 1.2, rate: 0.7 }); R.synth({ noise: true, f0: 2600, f1: 200, t: 0.35, g: 0.5 }, c.x, c.y); puff(c.x, c.y, 14, 'rgba(60,60,60,.7)', 120, 7, 0.8, 0, 'puff', 6); if (c === R.car) { R.HUD.note('A STINGER! There go the tyres', '#ff9a8a'); E.buzz?.(60, c); } R.emit('flat', c);
  }
  function tyres(dt, t) {
    for (const s of stings) if (s.on) { const ca = Math.cos(s.a), sa = Math.sin(s.a); for (const c of G.cars) { if (isFlat(c) || c.bike && c.fall > 0 || c.alt > 6 || c.boat || c.garda && c !== R.car) continue; const dx = c.x - s.x, dy = c.y - s.y; if (Math.abs(dx) > 90 || Math.abs(dy) > 90 || Math.hypot(c.vx, c.vy) < 30) continue; if (Math.abs(dx * ca + dy * sa) < c.len / 2 && Math.abs(-dx * sa + dy * ca) < s.hl + c.wid / 2 - 5) burst(c); } }
    if (theirs()) return;
    for (const c of G.cars) { if (!c.flat) continue; const v = Math.abs(c.speed); if (v > 330) c.speed -= Math.sign(c.speed) * (v - 330) * 1.5 * dt; if (v > 60) { c.angle += (0.1 + Math.sin(t * 8) * 0.16) * dt * Math.min(1, v / 200); if (Math.random() < dt * 14) puff(c.x - Math.cos(c.angle) * 22, c.y - Math.sin(c.angle) * 22, 1, Math.random() < 0.5 ? '#ffd36a' : 'rgba(70,70,70,.6)', 70, 4, 0.4, 0, 'star', 3); if (c === R.car && (c.flubT = (c.flubT || 0) - dt) <= 0) { c.flubT = clamp(26 / v, 0.08, 0.4); R.synth({ type: 'sine', f0: 92, f1: 48, t: 0.07, g: 0.22 }); } } }
  }
  R.on('money', n => { const c = R.car, g = R.PLACES.garage; if (n === -50 && c && c.flat && g && dist(g, c) < 120) c.flat = null; });   // (Hughie's fifty covers tyres)

  // a road closed: cones in from the edges, and the stinger over one side of it. at(along, across) gives a point
  function lay(b, at, hw) {
    const s = stings.find(s => !s.on); b.cones = []; const side = b.way; if (s) { const p = at(-150, side * hw * 0.42); Object.assign(s, { on: true, x: p.x, y: p.y, a: b.a, hl: hw * 0.62 }); s.m.position.set(p.x, groundH(p.x, p.y), p.y); s.m.rotation.y = -b.a - PI / 2; s.m.scale.set(hw * 1.24 / 74, 1, 1); s.m.visible = true; b.sting = s; }
    for (const [f, k] of [[-330, 1.02], [-275, 0.98], [-220, 0.92], [-165, 1.05], [-95, 0.7], [-95, 0.25]]) for (const e of [-1, 1]) { const c = cones.find(c => !c.on); if (!c) break; const p = at(f, e * hw * k); Object.assign(c, { on: true, x: p.x, y: p.y, h: 0, vx: 0, vy: 0, vh: 0, r: 0, vr: 0, a: b.a }); b.cones.push(c); } stir = true;
  }
  const lifted = []; function lift(b) { b.liftT = 14; lifted.push(b); }   // (somebody comes along later and gathers them up)
  function coneStep(dt) {
    for (let i = lifted.length - 1; i >= 0; i--) { const b = lifted[i]; b.liftT -= dt; if (b.liftT > 0 || b.liftT > -60 && (dist(b, R.here()) < 900 || R.seenByCam(b.x, b.y))) continue; for (const c of b.cones) c.on = false; if (b.sting) { b.sting.on = false; b.sting.m.visible = false; } lifted.splice(i, 1); stir = true; }
    conesOn = false; for (const c of cones) { if (!c.on) continue; conesOn = true;
      for (const q of G.cars) { if (Math.abs(q.x - c.x) > 60 || Math.abs(q.y - c.y) > 60 || c.h > 14) continue; const v = Math.hypot(q.vx, q.vy); if (v > 30 && E.carHits(q, c.x, c.y, 4)) { const a = Math.atan2(q.vy, q.vx) + rand(-0.6, 0.6); c.vx = Math.cos(a) * v * 0.9; c.vy = Math.sin(a) * v * 0.9; c.vh = 90 + v * 0.4; c.vr = rand(-14, 14); c.h = Math.max(c.h, 0.1); sfx('straw', { x: c.x, y: c.y, g: 0.5, rate: 1.5 }); } }
      if (c.h > 0) { stir = true; c.x += c.vx * dt; c.y += c.vy * dt; c.h += c.vh * dt; c.vh -= 700 * dt; c.r += c.vr * dt; if (c.h <= 0) { if (c.vh < -120) { c.vh *= -0.35; c.vx *= 0.5; c.vy *= 0.5; c.h = 0.1; } else { c.h = 0; c.r = PI / 2 * Math.sign(c.r || 1); } } } }
    coneIM.visible = conesOn; if (stir) { stir = false; cones.forEach((c, i) => c.on ? place(coneIM, i, c.x, groundH(c.x, c.y) + c.h + Math.abs(Math.sin(c.r)) * 4, c.y, 0, -c.a, c.r) : coneIM.setMatrixAt(i, NIL)); coneIM.instanceMatrix.needsUpdate = true; }
  }

  // ---------------------------------------------------------------- hoses and the slurry cannon: a stream of drops along an arc
  const dropG = new THREE.IcosahedronGeometry(1.9, 1).scale(1.7, 1, 1), jetG = new THREE.IcosahedronGeometry(1.2, 1).scale(4.2, 0.75, 0.75), DN = 64;
  const stream = (col, op) => { const m = new THREE.InstancedMesh(op < 1 ? jetG : dropG, new THREE.MeshStandardMaterial({ color: col, roughness: op < 1 ? 0.15 : 0.6, transparent: op < 1, opacity: op }), DN); m.frustumCulled = false; m.visible = false; scene.add(m); return { m, live: 0, by: null, ax: 0, ay: 0, ah: 0, x: 0, y: 0, tx: 0, ty: 0, hitT: 0, hissT: 0 }; };
  const water = [stream('#bfe0f5', 0.75), stream('#bfe0f5', 0.75)], muck = stream('#38260e', 1), streams = [...water, muck], splat = [];
  function squirt(s, dt, big) { s.live = 0.12; s.hissT -= dt; if (s.hissT <= 0) { s.hissT = 0.22; R.synth({ noise: true, f0: big ? 700 : 2400, f1: big ? 500 : 1900, t: 0.3, g: big ? 0.3 : 0.14 }, s.x, s.y); } if (Math.random() < dt * 20) puff(s.tx, s.ty, 2, big ? '#5a3a16' : '#cfeaff', 90, 4, 0.5, 300, 'drop', 2); }
  function hose(o, h, dt) {   // the fire brigade's good hose, on loan
    const s = water.find(s => s.by === o) || water.find(s => s.live <= 0); if (!s) return; if (s.by !== o) { s.by = o; s.tx = o.x + Math.cos(o.face) * 60; s.ty = o.y + Math.sin(o.face) * 60; } const k = Math.min(1, dt * 2.6); s.tx += (h.x - s.tx) * k; s.ty += (h.y - s.ty) * k; s.x = o.x + Math.cos(o.face) * 14; s.y = o.y + Math.sin(o.face) * 14; s.h = 20; squirt(s, dt); soak(s, h, dt, 20, 190, 1.5, 'hose');
  }
  function spray(c, aim, h, dt) { const s = muck, a = Math.atan2(aim.y - c.y, aim.x - c.x); s.x = c.x + Math.cos(c.angle) * 34 + Math.cos(a) * 16; s.y = c.y + Math.sin(c.angle) * 34 + Math.sin(a) * 16; s.h = 58; s.tx = aim.x; s.ty = aim.y; squirt(s, dt, true); soak(s, h, dt, 34, 240, 3, 'slurry'); }
  function soak(s, h, dt, near, push, hurt, kind) {
    if (R.down || R.inside || Math.hypot(s.tx - h.x, s.ty - h.y) > near + (R.car ? 14 : 0)) return; const a = Math.atan2(h.y - s.y, h.x - s.x); s.hitT += dt;
    if (R.car) { const c = R.car; c.vx += Math.cos(a) * push * dt; c.vy += Math.sin(a) * push * dt; c.speed *= 1 - 0.35 * dt; } else if (R.me.state === 'walk') { const p = { x: h.x, y: h.y }; R.step(p, Math.cos(a) * push * 0.28 * dt, Math.sin(a) * push * 0.28 * dt, 7); h.x = R.me.x = p.x; h.y = R.me.y = p.y; }
    if (kind === 'slurry' && splat.length < 10 && Math.random() < dt * 7) splat.push({ x: Math.random(), y: Math.random() * 0.8, r: rand(0.03, 0.1), t: rand(3, 6), k: Math.random() * 9 });
    if (s.hitT > 0.6) { s.hitT = 0; R.hurtPlayer(R.car ? hurt * 0.4 : hurt, { kind, a, v: !R.car && Math.random() < 0.22 ? 110 : 0 }); }
  }
  function drawStreams(dt, t) { for (const s of streams) { if (s.live > 0) s.live -= dt; s.m.visible = s.live > 0; if (!s.m.visible) continue; const z0 = groundH(s.x, s.y) + s.h, z1 = groundH(s.tx, s.ty) + 8, d = Math.hypot(s.tx - s.x, s.ty - s.y), a = Math.atan2(s.ty - s.y, s.tx - s.x), up = d * 0.16, big = s === muck ? 1.3 : 1;
    for (let i = 0; i < DN; i++) { const u = (i / DN + t * 420 / Math.max(90, d)) % 1, j = Math.sin(i * 12.9) * u * (big > 1 ? 9 : 4), q = Math.cos(i * 7.7) * u * (big > 1 ? 6 : 3); place(s.m, i, lerp(s.x, s.tx, u) - Math.sin(a) * j, lerp(z0, z1, u) + 4 * up * u * (1 - u) + q, lerp(s.y, s.ty, u) + Math.cos(a) * j, 0, -a, (1 - 2 * u) * up * 4 / Math.max(60, d), big * (0.7 + u * 0.9)); } s.m.instanceMatrix.needsUpdate = true; } }

  // ---------------------------------------------------------------- the helicopter
  const chopper = new THREE.Group(), tilt = new THREE.Group(); chopper.add(tilt); chopper.visible = false; scene.add(chopper);
  put(tilt, merged([
    ball(20, 6, 0, 0, '#eef2f6', 1.5, 0.95, 0.88, 22), ball(18, 17, 2.5, 0, '#10161e', 1.22, 0.86, 0.86, 18), box(1.2, 26, 1, 14, 4, 0, '#eef2f6', 0.5), tube(8, 2.8, 74, -52, 6, 0, '#eef2f6', 'x', 12).rotateX(0), slab([[-94, 4], [-100, 30], [-91, 30], [-80, 7]], 2.4, '#123a8c', 0.5), slab([[-92, 4], [-95, -9], [-90, -9], [-84, 3]], 2, '#123a8c', 0.4), box(8, 1.2, 30, -78, 7, 0, '#f6e21a'),
    box(24, 8, 14, -3, 19, 0, '#dfe5ea'), tube(2.2, 2.2, 10, -1, 26, 0, '#3a3f46'), [-1, 1].map(s => [tube(1.1, 1.1, 58, 4, -25, s * 15, '#2a2e34', 'x', 8), box(1.4, 12, 1.4, 16, -19, s * 13, '#2a2e34'), box(1.4, 12, 1.4, -8, -19, s * 13, '#2a2e34'), ball(3, 34, -24.4, s * 15, '#2a2e34', 1, 0.5, 0.5, 6)]), tube(4, 5, 6, 24, -19, 0, '#23272e'),
  ]));
  pair(tilt, signMat(512, 96, (x, w, h) => { x.fillStyle = '#123a8c'; x.fillRect(0, 0, w, h); x.fillStyle = '#f6e21a'; x.fillRect(0, 0, w, 12); x.fillRect(0, h - 12, w, 12); x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = 'bold 66px Arial'; x.fillText('GARDA AIR', w / 2, 72); }), 32, 6, -7, -3, 17.4);
  const rotor = put(tilt, merged([box(150, 0.8, 5, 0, 0, 0, '#23272e'), box(5, 0.8, 150, 0, 0, 0, '#23272e'), tube(3.4, 3.4, 3, 0, 0, 0, '#4a5058')])), tail = put(tilt, merged([box(1, 26, 2.6, 0, 0, 0, '#23272e', 0).rotateY(PI / 2), box(1, 2.6, 26, 0, 0, 0, '#23272e').rotateY(PI / 2)])); rotor.position.set(-1, 31, 0); tail.position.set(-95, 14, 3);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(75, 32).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: '#30363e', transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide })); disc.position.copy(rotor.position); tilt.add(disc);
  // its light: a pool on the ground that follows the lie of it, and the beam down to there. No real light, so it costs nothing
  const RN = 5, AN = 28, poolG = new THREE.BufferGeometry(), pp = new Float32Array((RN * AN + 1) * 3), pc = new Float32Array((RN * AN + 1) * 3), pi = []; pc[0] = pc[1] = pc[2] = 1;
  for (let r = 0; r < RN; r++) for (let a = 0; a < AN; a++) { const i = 1 + r * AN + a, k = r === RN - 1 ? 0 : [1, 0.95, 0.85, 0.7][r]; pc[i * 3] = pc[i * 3 + 1] = pc[i * 3 + 2] = k; const b = (a + 1) % AN; if (!r) pi.push(0, 1 + b, 1 + a); else { const p = 1 + (r - 1) * AN; pi.push(p + a, p + b, i, i, p + b, 1 + r * AN + b); } }
  poolG.setAttribute('position', new THREE.BufferAttribute(pp, 3)); poolG.setAttribute('color', new THREE.BufferAttribute(pc, 3)); poolG.setIndex(pi); const poolM = new THREE.MeshBasicMaterial({ color: '#dfeaff', vertexColors: true, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }), pool = new THREE.Mesh(poolG, poolM); pool.frustumCulled = false; pool.renderOrder = 2; pool.visible = false; scene.add(pool);
  const beamG = (() => { const g = new THREE.CylinderGeometry(0.06, 1, 1, 26, 1, true).translate(0, -0.5, 0), n = g.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.fill(g.attributes.position.getY(i) > -0.5 ? 1 : 0.12, i * 3, i * 3 + 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; })(), beamM = new THREE.MeshBasicMaterial({ color: '#cfe0ff', vertexColors: true, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }), beam = new THREE.Mesh(beamG, beamM); beam.frustumCulled = false; beam.renderOrder = 5; beam.visible = false; scene.add(beam);
  const RAD = 92, rocket = put(scene, merged([tube(1.6, 1.6, 9, 0, 0, 0, '#d92b3a', 'x', 8), paint(new THREE.ConeGeometry(2.2, 4, 8).rotateZ(-PI / 2).translate(6, 0, 0), '#ffd400')])); rocket.visible = false; let RK = null;
  const heli = {
    state: 'off', x: 0, y: 0, h: 0, vx: 0, vy: 0, a: 0, hp: 100, sx: 0, sy: 0, r: 26, wreckT: 0, up: 0,
    launch(x, y) { Object.assign(this, { state: 'on', x, y, vx: 0, vy: 0, hp: 100, h: groundH(x, y) + 420, sx: x, sy: y, up: 0, t: rand(0, 9) }); tilt.rotation.set(0, 0, 0); },
    sees(h) { return !this.cover && (Math.hypot(this.sx - h.x, this.sy - h.y) < RAD + 14 || (R.clock.dark || 0) < 0.5 && dist(this, h) < 330); },
    hurt(n) { if (this.state !== 'on' && this.state !== 'away' || this.hurtT > 0) return; this.hurtT = 0.5; this.hp -= n; puff(this.x, this.y, 12, '#ff8a10', 160, 9, 0.7, 0, 'flame', this.h - groundH(this.x, this.y)); sfx('crash', { x: this.x, y: this.y, g: 0.9, rate: 1.2 }); if (this.hp <= 0) { this.state = 'down'; this.vh = 40; if (this.onDown) this.onDown(); } else R.HUD.note('A HIT! One more\'ll do it', '#ffb04a'); },
    rocket(x, y) { if (!RK) RK = { x, y, h: groundH(x, y) + 30, t: 0 }; },
    fly(dt, tgt, hunt, cover, h, r) {
      this.t += dt; if (this.hurtT > 0) this.hurtT -= dt; const gy = groundH(this.x, this.y); let wx, wy, wh = 330;
      if (this.state === 'down') { this.vh = Math.max(-230, this.vh - 190 * dt); this.h += this.vh * dt; this.a += 5.5 * dt; this.x += (this.vx *= 1 - 0.4 * dt) * dt; this.y += (this.vy *= 1 - 0.4 * dt) * dt; tilt.rotation.z = lerp(tilt.rotation.z, -0.35, dt); tilt.rotation.x = Math.sin(this.t * 5) * 0.25; if (Math.random() < 0.8) puff(this.x, this.y, 1, Math.random() < 0.3 ? '#ff8a10' : 'rgba(35,32,30,.7)', 40, 15, 1.4, 0, 'puff', this.h - gy);
        if (this.h < gy + 24) { this.h = gy + 22; this.state = 'wreck'; this.wreckT = 40; tilt.rotation.set(0.3, 0, -0.12); puff(this.x, this.y, 40, '#ff8a10', 260, 14, 0.9, -40, 'flame', 20); puff(this.x, this.y, 26, 'rgba(40,36,34,.7)', 160, 18, 1.8, -50, 'puff', 24); sfx('crash', { x: this.x, y: this.y, g: 1.4, rate: 0.5 }); R.scare(this, 600); if (dist(this, h) < 110 && !R.inside) R.hurtPlayer(40, { kind: 'bang', a: Math.atan2(h.y - this.y, h.x - this.x), v: 200 }); R.addText(this.x, this.y, pick(['We\'re grand! WE\'RE GRAND!', 'Who\'s tellin\' Lifford?', 'That\'s comin\' out of me wages']), '#fff', 24, 3); } return; }
      if (this.state === 'wreck') { this.wreckT -= dt; if (Math.random() < dt * 8 && dist(this, h) < 1800) puff(this.x, this.y, 1, 'rgba(50,46,44,.6)', 30, 14, 1.6, -40, 'puff', 24); if (this.wreckT < 0 && (dist(this, h) > 1500 || !R.seenByCam(this.x, this.y))) this.state = 'off'; return; }
      if (this.state === 'away') { const a = Math.atan2(this.y - h.y, this.x - h.x); wx = this.x + Math.cos(a) * 900; wy = this.y + Math.sin(a) * 900; wh = 560; if (dist(this, h) > 3300) { this.state = 'off'; return; } }
      else if (hunt) { wx = tgt.x + Math.cos(this.t * 0.31) * r * 0.55; wy = tgt.y + Math.sin(this.t * 0.47) * r * 0.55; } else { wx = tgt.x + (h.vx || 0) * 0.5 + Math.cos(this.t * 0.3) * 190; wy = tgt.y + (h.vy || 0) * 0.5 + Math.sin(this.t * 0.3) * 190; }
      const dx = wx - this.x, dy = wy - this.y, d = Math.hypot(dx, dy) || 1, v = Math.min(690, d * 1.1), k = Math.min(1, dt * 1.3), ox = this.vx, oy = this.vy; this.vx += (dx / d * v - this.vx) * k; this.vy += (dy / d * v - this.vy) * k; this.x += this.vx * dt; this.y += this.vy * dt; this.h += (gy + wh + Math.sin(this.t) * 8 - this.h) * Math.min(1, dt * 0.9);
      const sp = Math.hypot(this.vx, this.vy), face = sp > 90 ? Math.atan2(this.vy, this.vx) : Math.atan2(tgt.y - this.y, tgt.x - this.x); this.a += clamp(wrapA(face - this.a), -1.4 * dt, 1.4 * dt); const fx = ((this.vx - ox) * Math.cos(this.a) + (this.vy - oy) * Math.sin(this.a)) / Math.max(dt, 1e-3); tilt.rotation.z = lerp(tilt.rotation.z, clamp(-sp * 0.0004 - fx * 0.0005, -0.35, 0.25), Math.min(1, dt * 2)); tilt.rotation.x = lerp(tilt.rotation.x, clamp(wrapA(face - this.a), -0.3, 0.3), Math.min(1, dt * 2));
      const lx = hunt || cover ? tgt.x + Math.cos(this.t * 0.9) * (hunt ? r * 0.7 : 130) : h.x + (h.vx || 0) * 0.12, ly = hunt || cover ? tgt.y + Math.sin(this.t * 1.27) * (hunt ? r * 0.7 : 130) : h.y + (h.vy || 0) * 0.12, q = Math.min(1, dt * (hunt ? 1.1 : 3.2)); this.sx += (lx - this.sx) * q; this.sy += (ly - this.sy) * q;
      const far = Math.hypot(this.sx - this.x, this.sy - this.y); if (far > 520) { this.sx = this.x + (this.sx - this.x) / far * 520; this.sy = this.y + (this.sy - this.y) / far * 520; }
    },
  };
  function flyRocket(dt) {
    if (!RK) return; const H = heli, dx = H.x - RK.x, dy = H.y - RK.y, dh = H.h - RK.h, d = Math.hypot(dx, dy, dh) || 1; RK.t += dt; const v = 260 + RK.t * 420; RK.x += dx / d * v * dt; RK.y += dy / d * v * dt; RK.h += dh / d * v * dt; rocket.position.set(RK.x, RK.h, RK.y); rocket.rotation.set(0, -Math.atan2(dy, dx), Math.asin(clamp(dh / d, -1, 1)), 'YXZ'); rocket.visible = true;
    puff(RK.x, RK.y, 1, Math.random() < 0.5 ? '#ffd36a' : '#ff6a5a', 30, 4, 0.5, 0, 'star', RK.h - groundH(RK.x, RK.y)); if (d < 26 || RK.t > 4 || H.state !== 'on') { if (d < 60) { for (const c of ['#ff4a6a', '#ffd400', '#5ad0ff', '#8aff7a']) puff(H.x, H.y, 12, c, 330, 5, 0.9, 0, 'star', H.h - groundH(H.x, H.y)); H.hurt(55); } RK = null; rocket.visible = false; }
  }
  // the rotor: hiss, chopped eleven times a second
  let RS = null; function rotorSound(on) {
    const { AC, master } = E.sound(); if (!AC || AC.state !== 'running') return; const h = R.here(), d = Math.hypot(heli.x - h.x, heli.y - h.y), g = on ? clamp(1 - d / 2300, 0, 1) ** 2 * (R.inside ? 0.12 : 0.34) : 0;
    if (!RS) { if (!g) return; const b = AC.createBuffer(1, AC.sampleRate, AC.sampleRate), x = b.getChannelData(0); for (let i = 0; i < x.length; i++) { const p = i / x.length * 11 % 1; x[i] = (Math.random() * 2 - 1) * (0.25 + Math.exp(-p * 7)) + Math.sin(p * 9) * Math.exp(-p * 5) * 0.8; } const s = AC.createBufferSource(), f = AC.createBiquadFilter(), a = AC.createGain(); s.buffer = b; s.loop = true; f.type = 'lowpass'; f.frequency.value = 700; a.gain.value = 0; s.connect(f); f.connect(a); a.connect(master); s.start(); RS = { s, f, a }; }
    RS.a.gain.setTargetAtTime(g, AC.currentTime, 0.12); RS.f.frequency.setTargetAtTime(d < 700 ? 900 : 420, AC.currentTime, 0.2); RS.s.playbackRate.setTargetAtTime(heli.state === 'down' ? 0.6 : 1, AC.currentTime, 0.3);
  }
  function drawHeli(dt, t) {
    const H = heli, on = H.state !== 'off', h = R.here(), near = on && Math.hypot(H.x - h.x, H.y - h.y) < 3600; chopper.visible = near; const lit = near && (H.state === 'on' || H.state === 'away') && !(R.inside); pool.visible = lit && H.state === 'on'; beam.visible = pool.visible; rotorSound(on && H.state !== 'wreck' && !G.paused && G.state === 'race'); if (!near) return;
    chopper.position.set(H.x, H.h, H.y); chopper.rotation.y = -H.a; if (H.state !== 'wreck') { rotor.rotation.y += dt * 27; tail.rotation.z += dt * 41; } disc.visible = H.state !== 'wreck'; if (!pool.visible) return;
    const dark = R.clock.dark || 0, ph = H.cover ? 0.75 : 1; poolM.opacity = lerp(0.24, 0.42, dark) * ph; beamM.opacity = lerp(0.07, 0.17, dark) * ph; pp[0] = H.sx; pp[1] = groundH(H.sx, H.sy) + 1.6; pp[2] = H.sy;
    for (let r = 0; r < RN; r++) { const d = RAD * [0.3, 0.55, 0.78, 0.93, 1.06][r]; for (let a = 0; a < AN; a++) { const i = (1 + r * AN + a) * 3, x = H.sx + Math.cos(a / AN * 2 * PI) * d, y = H.sy + Math.sin(a / AN * 2 * PI) * d; pp[i] = x; pp[i + 1] = groundH(x, y) + 1.6; pp[i + 2] = y; } } poolG.attributes.position.needsUpdate = true;
    const bx = H.x + Math.cos(H.a) * 24, by = H.y + Math.sin(H.a) * 24, bz = H.h - 21; V.set(H.sx - bx, pp[1] - bz, H.sy - by); const l = V.length(); V.divideScalar(-l); beam.position.set(bx, bz, by); beam.quaternion.setFromUnitVectors(UP, V); beam.scale.set(RAD * 0.92, l, RAD * 0.92);
  }
  const UP = new THREE.Vector3(0, 1, 0);

  // ---------------------------------------------------------------- the buns
  let trayList = [], trayM = [], trayG = null;
  function trays(list) { trayList = list; trayG = merged([box(26, 1.6, 18, 0, 0, 0, '#8a5a2c'), box(26, 3, 1.2, 0, 1.6, 9, '#a06a36'), box(26, 3, 1.2, 0, 1.6, -9, '#a06a36'), box(1.2, 3, 18, 13, 1.6, 0, '#a06a36'), box(1.2, 3, 18, -13, 1.6, 0, '#a06a36'), [-8, 0, 8].flatMap(x => [-4.4, 4.4].map(z => [ball(4, x, 3.4, z, '#d8964a', 1, 0.8, 1, 10), ball(3.3, x, 5.2, z, x ? '#ffd0e0' : '#fff6e6', 1, 0.6, 1, 10), ball(0.9, x, 7.4, z, '#d9233a', 1, 1, 1, 6)]))]); trayM = list.map(q => { const m = put(scene, trayG); m.position.set(q.x, groundH(q.x, q.y) + 16, q.y); m.scale.setScalar(1.15); m.visible = false; return m; }); }

  // ---------------------------------------------------------------- once a step, and once a frame
  function update(dt, t) { flySpuds(dt); tyres(dt, t); coneStep(dt); flyRocket(dt); for (let i = splat.length - 1; i >= 0; i--) if ((splat[i].t -= dt) <= 0) splat.splice(i, 1); }
  function hand(o, i, im, up) {   // in his right hand: where moves.js says that is, or near enough
    const p = R.moves?.hand && R.moves.hand(o), f = o.face ?? 0, c = Math.cos(f), s = Math.sin(f), j = o.swing > 0 ? Math.sin(Math.min(1, (0.34 - o.swing) / 0.34) * PI) : 0, z = groundH(o.x, o.y); if (up) { if (p) place(im, i, p.x, p.y, p.z, 0, -f, 0, 0.8); else place(im, i, o.x + c * 8 - s * 6, z + 17, o.y + s * 8 + c * 6, 0, -f, 0.05, 0.8); return; }
    if (p) place(im, i, p.x, p.y, p.z, 0, -f, j ? 0.9 - j * 1.4 : 0.9); else place(im, i, o.x + c * (4 + 9 * j) - s * 5.6, z + 13 + 9 * j, o.y + s * (4 + 9 * j) + c * 5.6, 0, -f, 0.95 - 1.2 * j);
  }
  function draw(dt, t, stars, fleet, men) {
    if (G.paused) dt = 0; const h = R.here(), on = Math.floor(t * 5) % 2; let g = 0, st = false, gn = false;
    if (men) men.forEach((o, i) => { const live = !o.gone && o.state === 'walk' && Math.abs(o.x - h.x) < 1500 && Math.abs(o.y - h.y) < 1500, ours = !(R.combat?.WEAPONS && spudId()) || o.hose, gun = live && o.pose === 'aim' && ours, bat = live && !gun && o.pose !== 'aim' && o.mode === 'chase' && stars > 1; if (gun) { hand(o, i, guns, true); gn = true; } else guns.setMatrixAt(i, NIL); if (bat) { hand(o, i, sticks); st = true; } else sticks.setMatrixAt(i, NIL); });
    if (guns.visible = gn) guns.instanceMatrix.needsUpdate = true; if (sticks.visible = st) sticks.instanceMatrix.needsUpdate = true;
    for (const c of fleet()) { if (!(c.lit || c.copOn || stars && (c.law.out.length || c.law.mode === 'block')) || g > GN - 2 || Math.abs(c.x - h.x) > 2600 || Math.abs(c.y - h.y) > 2600) continue; const L = LAMP[c.law.kind], ca = Math.cos(c.angle), sa = Math.sin(c.angle), z = (c.z ?? groundH(c.x, c.y)) + L[1], k = lerp(0.55, 1, R.clock.dark || 0); for (const s of [-1, 1]) { const b = (s > 0) === !!on ? k : 0.05; gp[g * 3] = c.x + ca * L[0] - sa * L[2] * s; gp[g * 3 + 1] = z; gp[g * 3 + 2] = c.y + sa * L[0] + ca * L[2] * s; gc[g * 3] = 0.16 * b; gc[g * 3 + 1] = 0.36 * b; gc[g * 3 + 2] = b; g++; } }
    if (heli.state === 'on' && chopper.visible && g < GN) { const b = Math.floor(t * 2.5) % 2; gp[g * 3] = heli.x; gp[g * 3 + 1] = heli.h - 24; gp[g * 3 + 2] = heli.y; gc[g * 3] = b; gc[g * 3 + 1] = gc[g * 3 + 2] = b * 0.1; g++; }
    glow.visible = g > 0; if (g) { glowG.setDrawRange(0, g); glowG.attributes.position.needsUpdate = glowG.attributes.color.needsUpdate = true; } lamps[0].color.set(stars ? on ? '#5a9bff' : '#0a1a4a' : '#24509a'); lamps[1].color.set(stars ? on ? '#0a1a4a' : '#5a9bff' : '#24509a');
    drawStreams(dt, t); drawHeli(dt, t); trayList.forEach((q, i) => { const m = trayM[i]; m.visible = q.wait <= 0 && Math.abs(q.x - h.x) < 1300 && Math.abs(q.y - h.y) < 1300; if (m.visible) { m.rotation.y = t * 1.4; m.position.y = groundH(q.x, q.y) + 17 + Math.sin(t * 2.6 + i) * 2.5; } });
  }
  // on the radar (the same turn and scale as roamhud's own): where they're looking, how far they can see, and the helicopter
  function radar(x, W, HH, { touch, small, r }, sr, at, cars, men) {
    const cx = touch ? 64 : r + 22, cy = touch ? 66 : HH - r - 24, h = R.here(), k = r / (R.car ? 1700 + Math.abs(R.car.speed) * 1.3 : 1250), a = -R.cam.yaw - PI / 2, ca = Math.cos(a), sa = Math.sin(a), X = q => ((q.x - h.x) * ca - (q.y - h.y) * sa) * k, Y = q => ((q.x - h.x) * sa + (q.y - h.y) * ca) * k;
    x.save(); x.beginPath(); x.arc(cx, cy, r, 0, 7); x.clip(); x.translate(cx, cy);
    if (sr && at) { const f = 0.5 + 0.5 * Math.sin(R.t * 6), px = X(at), py = Y(at); x.beginPath(); x.arc(px, py, sr * k, 0, 7); x.fillStyle = `rgba(255,70,50,${0.12 + f * 0.16})`; x.fill(); x.lineWidth = 2.5; x.strokeStyle = `rgba(255,120,90,${0.5 + f * 0.5})`; x.setLineDash([7, 5]); x.stroke(); x.setLineDash([]);
      for (const [l, d, w] of [[cars, 480, 0.5], [men, 330, 0.55]]) for (const c of l) { if (c.copOn === false && l === cars) continue; const A = (l === cars ? c.angle : c.face || 0) + a; x.beginPath(); x.moveTo(X(c), Y(c)); x.arc(X(c), Y(c), d * k, A - w, A + w); x.closePath(); x.fillStyle = 'rgba(140,190,255,.3)'; x.fill(); } }
    if (heli.state !== 'off') { const wreck = heli.state === 'wreck'; if (heli.state === 'on') { x.beginPath(); x.arc(X({ x: heli.sx, y: heli.sy }), Y({ x: heli.sx, y: heli.sy }), Math.max(4, RAD * k), 0, 7); x.fillStyle = 'rgba(255,255,220,.45)'; x.fill(); } x.save(); x.translate(clamp(X(heli), -r + 9, r - 9), clamp(Y(heli), -r + 9, r - 9)); x.rotate(wreck ? 0.6 : R.t * 9); for (const [c, w] of [['#000', 5], [wreck ? '#888' : '#ff6a5a', 2.6]]) { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.moveTo(-7, 0); x.lineTo(7, 0); x.moveTo(0, -7); x.lineTo(0, 7); x.stroke(); } x.restore(); }
    x.restore();
  }
  function mess(x, W, HH) {   // slurry on the glass: a blob, a few flecks round it, and it runs
    const disc = (X, Y, r) => { x.moveTo(X + r, Y); x.arc(X, Y, r, 0, 7); }; x.lineCap = 'round';
    for (const s of splat) { const X = s.x * W, Y = s.y * HH, r = s.r * HH * 0.75, run = Math.max(0, 6 - s.t) * r * 0.4; x.globalAlpha = clamp(s.t * 0.7, 0, 0.92); x.fillStyle = x.strokeStyle = '#4a2f12'; x.beginPath(); disc(X, Y, r * 0.78);
      for (let k = 0; k < 9; k++) { const a = k * 0.698 + s.k, q = 0.5 + 0.5 * Math.sin(k * 5.3 + s.k * 3); disc(X + Math.cos(a) * r * 0.72, Y + Math.sin(a) * r * 0.72, r * (0.24 + q * 0.2)); disc(X + Math.cos(a + 0.3) * r * (1.35 + q * 0.7), Y + Math.sin(a + 0.3) * r * (1.35 + q * 0.7), r * (0.05 + q * 0.09)); } x.fill();
      for (const [o, w, l] of [[-0.45, 0.2, 0.9], [0.1, 0.13, 1.5], [0.5, 0.16, 0.6]]) { x.lineWidth = r * w; x.beginPath(); x.moveTo(X + r * o, Y); x.lineTo(X + r * o, Y + r * 0.8 + run * l); x.stroke(); x.beginPath(); disc(X + r * o, Y + r * 0.8 + run * l, r * w * 0.72); x.fill(); } x.fillStyle = 'rgba(160,120,66,.45)'; x.beginPath(); disc(X - r * 0.28, Y - r * 0.32, r * 0.2); disc(X + r * 0.1, Y - r * 0.45, r * 0.08); x.fill(); } x.globalAlpha = 1;
  }
  function reset() { heli.state = 'off'; heli.told = false; RK = null; rocket.visible = false; splat.length = 0; lifted.length = 0; for (const c of cones) c.on = false; for (const s of stings) { s.on = false; s.m.visible = false; } for (const s of spuds) s.on = false; for (const s of streams) { s.live = 0; s.m.visible = false; } stir = true; }
  return { heli, spuds, cones, stings, splat, spudId, shoot, hose, spray, lay, lift, update, draw, radar, mess, trays, reset, burst };
}
