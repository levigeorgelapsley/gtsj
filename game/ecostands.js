// What the money side of things looks like outdoors: the sheds he keeps his motors in, the signs outside what's for sale, and the caravan.
// It's all boxes in one geometry each, hidden when it's far off. game/economy.js says what's owned; this only shows it and keeps people out of the walls.
export const SHED = { L: 102, W: 76, H: 50, BACK: -27 };   // (BACK: where the inside stops. There may be a bit of somebody's hedge behind that)
export function makeStands(R, own) {   // own: { owned(id), site(id) → does he have the use of it, till(id) → 0..1 how full }
  const { THREE, scene, E, S, groundH } = R, BACK = SHED.BACK, L = SHED.L, W = SHED.W, H = SHED.H, SHOW = 2300, GAP = 74, sheds = [], signs = []; let van = null;

  // ---------------------------------------------------------------- odds and ends for making things
  const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const tin = canvas(256, 256, (x, w, h) => { for (let i = 0; i < 24; i++) { const g = x.createLinearGradient(i * w / 24, 0, (i + 1) * w / 24, 0); g.addColorStop(0, '#8a8a8a'); g.addColorStop(0.35, '#ffffff'); g.addColorStop(0.7, '#c4c4c4'); g.addColorStop(1, '#7c7c7c'); x.fillStyle = g; x.fillRect(i * w / 24, 0, w / 24 + 1, h); }
    for (let k = 0; k < 240; k++) { x.fillStyle = `rgba(${90 + k % 60},${50 + k % 20},20,${0.04 + E.hash(k, 5) * 0.12})`; x.fillRect(E.hash(k, 1) * w, E.hash(k, 2) * h, 2 + E.hash(k, 3) * 6, 6 + E.hash(k, 4) * 34); } });
  const tinMat = new THREE.MeshStandardMaterial({ map: tin, vertexColors: true, roughness: 0.75, metalness: 0.15 }), plain = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
  // boxes: [x, y, z, sizeX, sizeY, sizeZ, colour, turn about z, turn about x]
  function boxes(list, mat) {
    const p = [], n = [], u = [], c = [], col = new THREE.Color(), m = new THREE.Matrix4(), e = new THREE.Euler();
    for (const [x, y, z, a, b, d, hue, rz = 0, rx = 0] of list) { const g = new THREE.BoxGeometry(a, b, d).toNonIndexed(); m.makeRotationFromEuler(e.set(rx, 0, rz)); m.setPosition(x, y, z); g.applyMatrix4(m); p.push(...g.attributes.position.array); n.push(...g.attributes.normal.array); u.push(...g.attributes.uv.array); col.set(hue); for (let k = 0; k < 36; k++) c.push(col.r, col.g, col.b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    const o = new THREE.Mesh(g, mat); o.castShadow = o.receiveShadow = true; return o;
  }
  const fitText = (x, t, w, px) => { do { x.font = `${px}px Impact, "Arial Black", sans-serif`; px -= 3; } while (x.measureText(t).width > w && px > 12); };
  // is there room for something this big here, on ground that's near enough level?
  const roomFor = (r, slope, apart) => (x, y) => {
    if (apart && Object.values(R.PLACES).some(p => Math.hypot(p.x - x, p.y - y) < apart)) return false;   // (the camera needs elbow room behind whoever's stopped at one)
    for (let k = 0; k < 8; k++) if (R.inBuilding(x + Math.cos(k * Math.PI / 4) * r * 0.55, y + Math.sin(k * Math.PI / 4) * r * 0.55, 14)) return false;   // (a bench, or a wall no bigger than one)
    let lo = 1e9, hi = -1e9; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, X = x + Math.cos(a) * r, Y = y + Math.sin(a) * r, h = groundH(X, Y); if (R.inBuilding(X, Y, 12) || R.inRiver(X, Y, 26) || R.roadEdge(X, Y) < 4 || R.onSide(X, Y, 4)) return false; lo = Math.min(lo, h); hi = Math.max(hi, h); }
    return hi - lo < slope && !E.treesBy(x, y).some(t => Math.hypot(t.x - x, t.y - y) < t.r * 0.5 + r);
  };
  const space = (xm, ym, gap, r, apart) => { for (const s of [9, 16, 30]) { const q = R.kerb(xm, ym, gap, roomFor(r, s, apart)); if (q) return q; } return null; };

  // ---------------------------------------------------------------- a shed: the open end faces the road, with a roller door
  // (built in its own axes: +x is out of the door)
  function addShed(id, name, xm, ym, wall = '#5d7f62') {
    const q = space(xm, ym, GAP, 68, 200); if (!q) return null; const f = Math.atan2(q.ry - q.y, q.rx - q.x), cx = Math.cos(f), sx = Math.sin(f), at = (u, v) => [q.x + cx * u - sx * v, q.y + sx * u + cx * v];
    let gy = -1e9; for (const u of [-L / 2, 0, L / 2]) for (const v of [-W / 2, 0, W / 2]) gy = Math.max(gy, groundH(...at(u, v)));
    const G = new THREE.Group(); G.position.set(q.x, gy, q.y); G.rotation.y = -f; const cream = '#d8d2bd', rust = '#9a5b3c', a = Math.atan2(15, W / 2 + 5), slope = Math.hypot(15, W / 2 + 5);
    G.add(boxes([[-L / 2, H / 2 - 12, 0, 3, H + 24, W, wall], [BACK, H / 2, 0, 2, H + 6, W - 2, wall], [0, H / 2 - 12, -W / 2, L, H + 24, 3, wall], [0, H / 2 - 12, W / 2, L, H + 24, 3, wall],
      [0, H + 7, -(W / 2 + 5) / 2, L + 10, 2, slope, rust, 0, -a], [0, H + 7, (W / 2 + 5) / 2, L + 10, 2, slope, rust, 0, a], [L / 2, H + 1.5, 0, 3, 9, W, wall], [-L / 2, H + 3, 0, 3, 8, W * 0.62, wall], [L / 2 - 0.4, H + 7, 0, 2.6, 8, W * 0.5, wall]], tinMat));
    G.add(boxes([[0, -10, 0, L, 21.4, W - 2, '#77746c'], [L / 2 + 0.6, H / 2 - 4, -W / 2, 6, H + 8, 7, cream], [L / 2 + 0.6, H / 2 - 4, W / 2, 6, H + 8, 7, cream],
      // a shelf of paint and whatever else is in every shed in Donegal
      [BACK + 7, 26, 0, 12, 1.4, W - 12, '#8a6a44'], [BACK + 7, 30, -22, 7, 7, 7, '#c0392b'], [BACK + 7, 29.6, -12, 6, 6, 6, '#2f6fb5'], [BACK + 7, 31, 4, 8, 9, 12, '#d9b26a'], [BACK + 7, 29.6, 20, 6, 6, 6, '#e0b020'], [BACK + 8, 8, 24, 12, 16, 15, '#7a5a38'],
      [BACK + 8, 6, -22, 9, 12, 9, '#2c6a4a'], [0, H + 3, 0, 24, 1.6, 3, '#fff6d8']], plain));
    const door = new THREE.Group(); door.position.set(L / 2 - 1, H - 2, 0); const slats = boxes([[0, -(H - 2) / 2, 0, 1.8, H - 2, W - 7, '#c9cdd0'], [1.2, -H + 5, 0, 1.4, 3, 12, '#33363a']], tinMat); slats.geometry.attributes.uv.array.forEach((v, i, A) => { if (i % 2) { const t = A[i - 1]; A[i - 1] = v * 0.7; A[i] = t; } }); door.add(slats); G.add(door);
    const board = canvas(512, 96, (x, w, h) => { x.fillStyle = '#20382a'; x.fillRect(0, 0, w, h); x.strokeStyle = '#ffd400'; x.lineWidth = 6; x.strokeRect(5, 5, w - 10, h - 10); x.fillStyle = '#fff3cf'; x.textAlign = 'center'; fitText(x, name, w - 40, 62); x.fillText(name, w / 2, 70); });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(50, 9.4), new THREE.MeshStandardMaterial({ map: board, roughness: 0.6 })); sign.position.set(L / 2 + 2.6, H + 6.5, 0); sign.rotation.y = Math.PI / 2; G.add(sign);
    // the drive: a strip of gravel lying on the ground from the door to the road
    { const n = 7, u0 = L / 2 - 3, u1 = GAP + 3, p = [], c = [], ix = [], hue = new THREE.Color(); for (let i = 0; i <= n; i++) for (const s of [-1, 1]) { const u = u0 + (u1 - u0) * i / n, v = s * (W / 2 - 6 + i * 1.6), [X, Y] = at(u, v); p.push(u, Math.max(groundH(X, Y) + 1.4, i ? -99 : gy + 0.8) - gy, v); hue.set(i % 2 ? '#8f897c' : '#878173'); c.push(hue.r, hue.g, hue.b); }
      for (let i = 0; i < n; i++) { const k = i * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals(); const m = new THREE.Mesh(g, plain); m.receiveShadow = true; G.add(m); }
    scene.add(G); const shut = { x: 0, y: 0, w: 4, h: W, a: f, shed: true }, [dx, dy] = at(L / 2, 0); shut.x = dx; shut.y = dy;
    // (the walls join the village's: the engine bounces cars off them, people walk round them and the camera keeps out)
    for (const [u, v, w, h] of [[(BACK - L / 2) / 2, 0, BACK + L / 2 + 4, W], [0, -W / 2, L, 4], [0, W / 2, L, 4]]) { const [x, y] = at(u, v); E.buildings.push({ x, y, w, h, a: f, shed: true }); } E.buildings.push(shut);
    const o = { id, name, q, f, G, door, shut, dx, dy, at, open: 0, want: 0, hold: 0, mouth: at(L / 2 + 34, 0), in: at(8, 0), road: at(L / 2 + 60, 0), local: p => { const X = p.x - q.x, Y = p.y - q.y; return [X * cx + Y * sx, -X * sx + Y * cx]; } };
    sheds.push(o); return o;
  }

  // ---------------------------------------------------------------- a sign outside something that's for sale (or his): two boards in a V on a post
  const postGeo = boxes([[0, 22, 0, 3, 60, 3, '#f2efe6'], [0, 53, 0, 5, 3, 5, '#c0392b']], plain).geometry, boardGeo = new THREE.BoxGeometry(46, 30, 1.4), coinGeo = new THREE.CylinderGeometry(7.5, 7.5, 1.8, 22);
  const coinFace = canvas(128, 128, x => { x.fillStyle = '#e0a81c'; x.fillRect(0, 0, 128, 128); x.beginPath(); x.arc(64, 64, 56, 0, 7); x.fillStyle = '#ffd84a'; x.fill(); x.fillStyle = '#8a5a08'; x.font = '92px Impact, sans-serif'; x.textAlign = 'center'; x.fillText('€', 62, 98); });
  const gold = new THREE.MeshStandardMaterial({ color: '#e0a81c', emissive: '#a06a00', emissiveIntensity: 0.5, roughness: 0.4 }), face = new THREE.MeshStandardMaterial({ map: coinFace, emissive: '#8a6200', emissiveIntensity: 0.45, roughness: 0.4 });
  function addSign(b) {   // b: { id, name, price, q }
    const { q } = b, G = new THREE.Group(), f = Math.atan2(q.ry - q.y, q.rx - q.x), cv = document.createElement('canvas'); cv.width = 384; cv.height = 256; const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
    const mat = new THREE.MeshStandardMaterial({ map: tx, roughness: 0.6 }), edge = new THREE.MeshStandardMaterial({ color: '#d9d4c4', roughness: 0.8 }); G.position.set(q.x, groundH(q.x, q.y), q.y); G.rotation.y = -f;
    const post = new THREE.Mesh(postGeo, plain); post.castShadow = true; G.add(post);
    for (const s of [-1, 1]) { const m = new THREE.Mesh(boardGeo, [edge, edge, edge, edge, mat, mat]); m.position.set(-9.6, 39, s * 20.5); m.rotation.y = Math.PI / 2 - s * 0.42; m.castShadow = true; G.add(m); }
    const coin = new THREE.Mesh(coinGeo, [gold, face, face]); coin.rotation.z = Math.PI / 2; coin.rotation.order = 'YXZ'; coin.position.set(8, 74, 0); G.add(coin); scene.add(G);
    const o = { b, G, coin, mat, dirty: true, draw() {
      o.dirty = false; const x = cv.getContext('2d'), w = 384, h = 256, mine = own.owned(b.id); x.fillStyle = mine ? '#1f4a2e' : '#fbf8ee'; x.fillRect(0, 0, w, h); x.fillStyle = mine ? '#ffd400' : '#c0281e'; x.fillRect(0, 0, w, 74); x.textAlign = 'center'; x.fillStyle = mine ? '#1f3324' : '#fff'; fitText(x, mine ? 'UNDER NEW MANAGEMENT' : 'FOR SALE', w - 24, 62); x.fillText(mine ? 'UNDER NEW MANAGEMENT' : 'FOR SALE', w / 2, 57);
      x.fillStyle = mine ? '#fff3cf' : '#20302a'; fitText(x, b.name, w - 30, 58); x.fillText(b.name, w / 2, 142); if (mine) { fitText(x, 'PROP. D. RODGERS, ESQ.', w - 60, 34); x.fillStyle = '#cfe8c8'; x.fillText('PROP. D. RODGERS, ESQ.', w / 2, 196); x.font = 'italic 22px Georgia, serif'; x.fillText('(mind the step)', w / 2, 234); }
      else { x.fillStyle = '#c0281e'; fitText(x, '€' + b.price, 240, 66); x.fillText('€' + b.price, w / 2, 212); x.fillStyle = '#6a6a5c'; x.font = 'italic 19px Georgia, serif'; x.fillText('one careful owner. no reasonable offer', w / 2, 242); }
      x.strokeStyle = mine ? '#ffd400' : '#20302a'; x.lineWidth = 6; x.strokeRect(3, 3, w - 6, h - 6); tx.needsUpdate = true;
    } }; signs.push(o); return o;
  }

  // ---------------------------------------------------------------- the caravan (only if the scenery hasn't one of its own)
  function addCaravan(q) {
    const G = new THREE.Group(), gy = Math.max(groundH(q.x, q.y), groundH(q.x + Math.cos(q.a) * 40, q.y + Math.sin(q.a) * 40), groundH(q.x - Math.cos(q.a) * 40, q.y - Math.sin(q.a) * 40)); G.position.set(q.x, gy, q.y); const out = Math.atan2(q.ry - q.y, q.rx - q.x); G.rotation.y = -(out - Math.PI / 2);   // (+z looks at the road)
    const sh = new THREE.Shape(); sh.moveTo(-44, 0); sh.lineTo(44, 0); sh.lineTo(48, 14); sh.quadraticCurveTo(50, 36, 36, 41); sh.lineTo(-36, 41); sh.quadraticCurveTo(-50, 36, -48, 14); sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: 40, bevelEnabled: true, bevelSize: 1.6, bevelThickness: 1.6, bevelSegments: 2, curveSegments: 8 }), body = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#efe8d2', roughness: 0.55 })); body.position.set(0, 9, -20); body.castShadow = body.receiveShadow = true; G.add(body);
    const o = []; for (const s of [-1, 1]) o.push([0, 21, s * 21.8, 95, 5, 0.6, '#d8893a'], [0, 16.6, s * 21.8, 95.5, 1.6, 0.6, '#7a3f1c']);
    o.push([-27, 35, 21.8, 24, 12, 0.8, '#24323c'], [27, 35, 21.8, 24, 12, 0.8, '#24323c'], [-20, 35, -21.8, 40, 12, 0.8, '#24323c'], [-33, 35, 22.3, 6, 12, 0.5, '#e8c9c0'], [-21, 35, 22.3, 6, 12, 0.5, '#e8c9c0'], [21, 35, 22.3, 6, 12, 0.5, '#e8c9c0'], [33, 35, 22.3, 6, 12, 0.5, '#e8c9c0'], [2, 28, 22, 15, 32, 1, '#c9bf9f'], [2, 36, 22.7, 9, 9, 0.5, '#24323c'], [7, 27, 23, 1.4, 3, 1, '#8a8a8a'],
      [2, 4, 29, 18, 5, 10, '#7a7469'], [50, 8, 0, 16, 2.4, 3, '#444a4e'], [58, 5, 0, 3, 14, 3, '#444a4e'], [44, 13, 26, 7, 17, 7, '#e07a1f'], [44, 22.5, 26, 3, 3, 3, '#a9a9a9'], [-52, 2, 24, 9, 4, 9, '#8a5a3a'], [-52, 8, 24, 7, 9, 7, '#4f9a4a'], [-52, 14, 24, 5, 5, 5, '#d64a7a'], [0, 53.4, 0, 14, 3, 12, '#d9d2ba'], [-30, 57, -8, 0.8, 14, 0.8, '#9a9a9a'], [-30, 63, -8, 0.8, 0.8, 16, '#9a9a9a'], [-26, 61, -8, 0.8, 0.8, 11, '#9a9a9a']);
    for (const x of [-38, 38]) o.push([x, 4, 14, 3, 14, 3, '#5a5f63'], [x, 4, -14, 3, 14, 3, '#5a5f63']); G.add(boxes(o, plain));
    const wg = new THREE.CylinderGeometry(7.5, 7.5, 4, 16), wm = new THREE.MeshStandardMaterial({ color: '#1c1c1e', roughness: 0.9 }); for (const s of [-1, 1]) { const w = new THREE.Mesh(wg, wm); w.rotation.x = Math.PI / 2; w.position.set(-8, 7, s * 21); G.add(w); }
    // what he can put to it: an awning, and a slurry tank with notions
    const stripes = canvas(128, 64, x => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#f6f1e2' : '#2f7a56'; x.fillRect(i * 16, 0, 16, 64); } }), awn = new THREE.Group(), top = new THREE.Mesh(new THREE.BoxGeometry(56, 1, 30), new THREE.MeshStandardMaterial({ map: stripes, roughness: 0.9 })); top.position.set(-22, 43, 36); top.rotation.x = 0.16; top.castShadow = true; awn.add(top, boxes([[-49, 18, 50, 1.4, 44, 1.4, '#cfcfcf'], [5, 18, 50, 1.4, 44, 1.4, '#cfcfcf'], [-30, 9, 40, 14, 1.4, 14, '#f4f0e4'], [-30, 4, 40, 2, 10, 2, '#cfcabb'], [-44, 7, 40, 8, 1.4, 9, '#d64a3a'], [-48, 13, 40, 1.4, 12, 9, '#d64a3a']], plain)); G.add(awn);
    const tub = new THREE.Group(), tank = new THREE.Mesh(new THREE.CylinderGeometry(19, 19, 15, 24, 1, true), new THREE.MeshStandardMaterial({ map: tin, color: '#9fb4bd', roughness: 0.6, side: THREE.DoubleSide })), water = new THREE.Mesh(new THREE.CircleGeometry(18.6, 24), new THREE.MeshStandardMaterial({ color: '#5fc9d8', emissive: '#2f8fa0', emissiveIntensity: 0.5, roughness: 0.1 })); tank.position.y = 7; tank.castShadow = true; water.rotation.x = -Math.PI / 2; water.position.y = 11.5; tub.add(tank, water, boxes([[6, 13, 4, 5, 4, 5, '#ffd23a'], [9, 16, 4, 3, 3, 3, '#ffd23a'], [11, 16, 4, 2, 1, 2, '#ff8a2a']], plain)); tub.position.set(74, 0, 34); G.add(tub);
    scene.add(G); E.buildings.push({ x: q.x, y: q.y, w: 98, h: 44, a: q.a, shed: true, label: 'caravan' }); van = { G, awn, tub, q };
  }

  // ---------------------------------------------------------------- each frame: what's near enough to show, doors going up and down
  let tick = 0;
  function step(dt) {   // the doors (part of the game's own clock, since a shut one is solid)
    const h = R.here(), car = R.car; for (const s of sheds) {
      if (Math.abs(s.q.x - h.x) > SHOW || Math.abs(s.q.y - h.y) > SHOW) continue; s.hold -= dt; s.want = own.site(s.id) && (s.hold > 0 || car && Math.hypot(s.dx - car.x, s.dy - car.y) < 230) ? 1 : 0;
      if (s.want !== s.was) { if (s.was !== undefined) R.synth({ noise: true, f0: 900, f1: 500, t: 0.7, g: 0.12 }, s.dx, s.dy); s.was = s.want; }
      s.open += (s.want - s.open) * Math.min(1, dt * 5); if (s.want) s.shut.x = 1e7; else if (s.open < 0.3) s.shut.x = s.dx;
    }
  }
  function draw() {
    const h = R.here(); tick++;
    for (const s of sheds) { s.G.visible = Math.hypot(s.q.x - h.x, s.q.y - h.y) < SHOW; s.door.scale.y = 1 - s.open * 0.93; }
    for (const o of signs) { const near = Math.hypot(o.b.q.x - h.x, o.b.q.y - h.y); o.G.visible = near < SHOW; if (near > SHOW) continue; if (o.dirty) o.draw(); o.coin.visible = own.owned(o.b.id) && own.till(o.b.id) > 0.04; if (o.coin.visible) { o.coin.rotation.y = R.G.now * 0.003; o.coin.position.y = 74 + Math.sin(R.G.now * 0.004) * 3; const k = 0.75 + 0.6 * Math.min(1, own.till(o.b.id)); o.coin.scale.set(k, k, k); } }
    if (van) { van.G.visible = Math.hypot(van.q.x - h.x, van.q.y - h.y) < SHOW; if (tick % 20 === 0) { van.awn.visible = own.has('caravan', 'awning'); van.tub.visible = own.has('caravan', 'tub'); } }
  }
  return { sheds, signs, addShed, addSign, addCaravan, space, step, draw };
}
