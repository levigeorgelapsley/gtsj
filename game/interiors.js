// Buildings he can walk into: the doors out in the street, the rooms behind them (made in game/rooms.js, kept far off the map at
// x > R.INSIDE), whoever's in them, and what there is to do: use a counter, read the walls, hold up the till, throw darts.
import { ROOMS, makeRooms } from './rooms.js';

// ---------------------------------------------------------------- the buildings themselves: put up before the world's baked (from index.html), so the
// houses' own builder, the hedges, the footpaths and the map all know about them
const PREMISES = [   // [room, metres east, metres south (as roam.js's PLACES), front, depth, the building]
  ['home', 960, -1190, 96, 60, { levels: 1, roofShape: 0, paint: '#f3ead0' }],
  ['station', -905, 720, 124, 66, { levels: 2, roofShape: 0, label: 'GARDA STATION', wall: '#1c3a7c', paint: '#e9e7de' }],
  ['pub', -905, 650, 118, 68, { levels: 2, roofShape: 0, label: 'THE PUB', wall: '#1f4a34', paint: '#efe0b4' }],
  ['chipper', -850, 560, 84, 58, { levels: 2, roofShape: 0, label: 'THE CHIPPER', wall: '#c2491d', paint: '#f1efe8' }],
  ['hughies', -1100, 850, 118, 76, { levels: 1, roofShape: 0, shed: true }],
  ['bingo', 1340, -1090, 134, 80, { levels: 1, roofShape: 0, label: 'BINGO HALL', wall: '#8c1d62', paint: '#f0e3ea' }],
];
export function addPremises({ buildings, T, N, S, SIDE, rectClash }) {
  // the real post office, and the shop at the top of the St Johnston street
  const near = (l, x, y) => buildings.filter(b => b.label === l).sort((a, b) => Math.hypot(a.x - x * S, a.y - y * S) - Math.hypot(b.x - x * S, b.y - y * S))[0];
  const po = near('CARRIGANS POST OFFICE', 1127, -1212), sh = near('SHOP', -880, 560) || near('KNIT WITS', -809, 465) || buildings.filter(b => b.big && b.front?.street && !b.shed && !b.church && !b.label && !b.kind && b.w > 80 && Math.hypot(b.x + 880 * S, b.y - 560 * S) < 400).sort((a, b) => Math.hypot(a.x + 880 * S, a.y - 560 * S) - Math.hypot(b.x + 880 * S, b.y - 560 * S))[0]; if (po) po.room = 'post'; if (sh) { sh.room = 'shop'; sh.label = 'HARRIGAN & DAUGHTERS'; sh.wall = '#5a2340'; sh.special = true; }
  for (const [room, xm, ym, w, h, o] of PREMISES) {
    let best = null, bd = 150; const X = xm * S, Y = ym * S;
    const look = (x, y, a, hw) => { if (Math.abs(x - X) > 800 || Math.abs(y - Y) > 800) return; for (const s of [-1, 1]) {   // 58 back from the road: room for the footpath, and for whoever waits outside
      const nx = -Math.sin(a) * s, ny = Math.cos(a) * s, d = Math.hypot(x + nx * (hw + 26) - X, y + ny * (hw + 26) - Y); if (d >= bd) continue;
      const g = hw + 58 + h / 2, b = { x: x + nx * g, y: y + ny * g, w, h, a, roof: '#8f959c', wall: '#e9e3d3', label: null, special: true, church: false, shed: false, room, ...o }; if (!rectClash(b, 54, 12)) { bd = d; best = b; }
    } };
    for (let i = 0; i < N; i++) { const p = T[i], q = T[(i + 1) % N]; look(p.x, p.y, Math.atan2(q.y - p.y, q.x - p.x), p.hw); }
    for (const r of SIDE) if (r.code < 5) for (let i = 1; i < r.pts.length; i++) { const p = r.pts[i - 1], q = r.pts[i], l = Math.hypot(q.x - p.x, q.y - p.y), a = Math.atan2(q.y - p.y, q.x - p.x); for (let u = 0; u < l; u += 30) look(p.x + (q.x - p.x) * u / l, p.y + (q.y - p.y) * u / l, a, r.hw); }
    if (best) buildings.push(best); else { const b = buildings.filter(b => !b.shed && !b.label && Math.hypot(b.x - X, b.y - Y) < 260).sort((p, q) => Math.hypot(p.x - X, p.y - Y) - Math.hypot(q.x - X, q.y - Y))[0]; if (b) Object.assign(b, { room, label: o.label || null, wall: o.wall || b.wall }); }   // (no room: the nearest house gets the sign)
  }
}
export function makeInteriors(R) {
  const { THREE, scene, E, G, S, ctl, PLACES, clamp, pick, rand, wrapA, sfx } = R, HR = Math.PI / 2, GONE = 1e6;
  const shop = makeRooms({ THREE, INSIDE: R.INSIDE }), rooms = {}, info = Object.fromEntries(ROOMS.map(r => [r.id, r]));
  let cur = null, fade = null, near = null, spot = null, look = null, hold = null, game = null, drunk = 0, burst = null, pool = [], staff = {}, spent = {}, chatT = 4, tuneT = 0, tuneK = 0, called = null, callT = 3, wasBusy = 0, doneT = 0;
  const S0 = { visible: [], fog: [0, 0], bg: null, sun: 0, hemi: 0 }, slotv = () => R.slot('interiors', { darts: 0, arm: 0, tills: 0 });

  // ---------------------------------------------------------------- the doors
  // where the front of a building is: its corner, the way along it, the way out of it (as index.html works it out for the houses' builder)
  function front(b) {
    if (b.front) { const f = b.front; return { x: f.ox + f.tx * f.L / 2, y: f.oz + f.tz * f.L / 2, nx: f.nx, ny: f.nz, L: f.L, b }; }
    const ca = Math.cos(b.a), sa = Math.sin(b.a); let rp = null, rd = Infinity; const p = R.T[E.nearestIdx(b.x, b.y)[0]]; rp = p; rd = Math.hypot(p.x - b.x, p.y - b.y);
    for (const r of E.SIDE) for (const q of r.pts) { const d = Math.hypot(q.x - b.x, q.y - b.y); if (d < rd) { rd = d; rp = q; } }
    const dx = (rp.x - b.x) * ca + (rp.y - b.y) * sa, dy = -(rp.x - b.x) * sa + (rp.y - b.y) * ca, along = Math.abs(dx) / b.w > Math.abs(dy) / b.h, s = Math.sign(along ? dx : dy) || 1;
    return side(b, along, s);
  }
  function side(b, along, s) { const ca = Math.cos(b.a), sa = Math.sin(b.a), n = along ? [ca * s, sa * s] : [-sa * s, ca * s], g = (along ? b.w : b.h) / 2; return { x: b.x + n[0] * g, y: b.y + n[1] * g, nx: n[0], ny: n[1], L: along ? b.h : b.w, b }; }
  function findDoor(r) {
    const mine = E.buildings.find(b => b.room === r.id), p = PLACES[r.place] || mine; if (!p) return null; let f = null, bd = 300;
    if (mine) { f = front(mine); if (mine.shed) { f.x -= f.ny * (f.L / 2 - 13); f.y += f.nx * (f.L / 2 - 13); } }   // (beside the big sliding door)
    else for (const b of E.buildings) { if (b.shed && r.id !== 'hughies' || b.church || Math.abs(b.x - p.x) > 500 || Math.abs(b.y - p.y) > 500) continue; for (const al of [true, false]) for (const s of [-1, 1]) { const q = side(b, al, s), d = Math.hypot(q.x - p.x, q.y - p.y), X = q.x + q.nx * 20, Y = q.y + q.ny * 20; if (d < bd && (p.x - q.x) * q.nx + (p.y - q.y) * q.ny > 0 && !R.inBuilding(X, Y, 8) && E.roadEdge(X, Y) > 6) { bd = d; f = q; } } }
    if (!f) { const a = Math.atan2(p.ry - p.y, p.rx - p.x) || 0; f = { x: p.x - Math.cos(a) * 26, y: p.y - Math.sin(a) * 26, nx: Math.cos(a), ny: Math.sin(a), L: 30, loose: true }; }   // (nothing near: a door on its own, like a portaloo)
    const h = f.b && f.b.base !== undefined ? f.b.base : R.groundH(f.x + f.nx * 8, f.y + f.ny * 8), sx = f.x + f.nx * 19, sy = f.y + f.ny * 19;
    return { id: r.id, r, x: f.x, y: f.y, nx: f.nx, ny: f.ny, h, a: Math.atan2(f.ny, f.nx), sx, sy, sh: R.groundH(sx, sy), named: !!(mine && mine.label), sign: { home: 'DEZZIE\'S', post: 'POST OFFICE', chipper: 'CHIPPER', pub: 'THE PUB', station: 'GARDA', shop: 'HARRIGAN\'S', bingo: 'BINGO', hughies: 'WEE HUGHIE\'S' }[r.id], col: { home: '#2f5a4a', post: '#1d6a43', chipper: '#c2491d', pub: '#1f4a34', station: '#1c3a7c', shop: '#5a2340', bingo: '#8c1d62', hughies: '#3f7a4a' }[r.id] };
  }
  const doors = ROOMS.map(findDoor).filter(Boolean), doorOf = Object.fromEntries(doors.map(d => [d.id, d]));
  {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 1024; const x = c.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle';
    const fit = (t, X, Y, w, px, col, f = 'Georgia, serif') => { x.font = `bold ${px}px ${f}`; const m = x.measureText(t).width; if (m > w) x.font = `bold ${px * w / m}px ${f}`; x.fillStyle = col; x.fillText(t, X, Y); };
    const hrs = h => (h % 12 || 12) % 1 ? `${Math.floor(h % 12 || 12)}.30` : String(h % 24 % 12 || 12);
    doors.forEach((d, i) => {   // a row each: the name over the door, the sign that hangs out, the lit glass, and the card that says SHUT
      const Y = i * 128; x.fillStyle = d.col; x.fillRect(0, Y, 384, 128); x.strokeStyle = '#e8c878'; x.lineWidth = 6; x.strokeRect(8, Y + 8, 368, 112); fit(d.sign, 192, Y + 66, 340, 74, '#fff0c8');
      x.fillStyle = d.col; x.fillRect(384, Y, 192, 128); x.strokeRect(390, Y + 6, 180, 116); fit(d.sign, 480, Y + 44, 160, 40, '#fff0c8'); fit(d.r.hours ? `${hrs(d.r.hours[0])} till ${hrs(d.r.hours[1])}` : d.id === 'home' ? 'NO HAWKERS' : 'ALWAYS OPEN', 480, Y + 90, 160, 26, '#e8c878', 'system-ui');
      const g = x.createLinearGradient(0, Y, 0, Y + 128); g.addColorStop(0, '#ffe9b0'); g.addColorStop(1, '#f0a850'); x.fillStyle = g; x.fillRect(576, Y, 128, 128); x.fillStyle = 'rgba(120,60,20,.35)'; x.beginPath(); x.ellipse(610, Y + 110, 16, 40, 0, 0, 7); x.fill(); x.beginPath(); x.ellipse(668, Y + 118, 20, 34, 0, 0, 7); x.fill(); x.fillStyle = d.col; x.fillRect(637, Y, 6, 128); x.fillRect(576, Y + 60, 128, 6);
      x.fillStyle = '#10161a'; x.fillRect(704, Y, 128, 128); x.fillStyle = '#1c262c'; x.fillRect(704, Y, 128, 60); x.fillStyle = d.col; x.fillRect(765, Y, 6, 128); x.save(); x.translate(768, Y + 74); x.rotate(-0.12); x.fillStyle = '#f4ecd4'; x.fillRect(-44, -20, 88, 40); fit('SHUT', 0, 2, 78, 32, '#b8242a', 'Impact'); x.restore();
    });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const signs = new THREE.MeshLambertMaterial({ map: t, emissiveMap: t, emissive: '#fff', emissiveIntensity: 0.35 }), litGlass = new THREE.MeshBasicMaterial({ map: t }), dull = new THREE.MeshLambertMaterial({ map: t }), wood = new THREE.MeshLambertMaterial({ vertexColors: true });
    const g0 = document.createElement('canvas'); g0.width = g0.height = 128; { const q = g0.getContext('2d'), g = q.createRadialGradient(64, 64, 2, 64, 64, 64); g.addColorStop(0, 'rgba(255,214,140,1)'); g.addColorStop(0.35, 'rgba(255,190,100,.42)'); g.addColorStop(1, 'rgba(255,170,80,0)'); q.fillStyle = g; q.fillRect(0, 0, 128, 128); } const gt = new THREE.CanvasTexture(g0); gt.colorSpace = THREE.SRGBColorSpace;
    const add = o => new THREE.MeshBasicMaterial(Object.assign({ map: gt, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: true }, o)); doors.glow = add({ opacity: 0.4 }); doors.pool = add({ opacity: 0.5, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }); doors.ring = new THREE.MeshBasicMaterial({ color: '#ffe2a0', transparent: true, opacity: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, side: THREE.DoubleSide });
    const ringG = new THREE.RingGeometry(8.6, 10.6, 28).rotateX(-HR), poolG = new THREE.PlaneGeometry(58, 46).rotateX(-HR), haloG = new THREE.PlaneGeometry(26, 26), wedgeG = new THREE.ConeGeometry(2.6, 4.4, 4).rotateX(Math.PI), wedgeM = new THREE.MeshBasicMaterial({ color: '#ffd880' });
    const box = (P, cx, cy, cz, w, h, d, col) => { const g = new THREE.BoxGeometry(w, h, d).toNonIndexed().translate(cx, cy, cz), q = new THREE.Color(col), a = new Float32Array(108); for (let k = 0; k < 36; k++) { a[k * 3] = q.r; a[k * 3 + 1] = q.g; a[k * 3 + 2] = q.b; } P.push([g, a]); };
    const join = P => { const n = P.reduce((s, [g]) => s + g.attributes.position.count, 0), p = new Float32Array(n * 3), m = new Float32Array(n * 3), c = new Float32Array(n * 3); let o = 0; for (const [g, a] of P) { p.set(g.attributes.position.array, o); m.set(g.attributes.normal.array, o); c.set(a, o); o += a.length; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(m, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; };
    const cell = (w, h, u, v, uw) => { const g = new THREE.PlaneGeometry(w, h), a = g.attributes.uv; for (let k = 0; k < 4; k++) a.setXY(k, (u + a.getX(k) * uw) / 1024, 1 - (v + (1 - a.getY(k)) * 128) / 1024); return g; };
    doors.forEach((d, i) => {   // its own frame: x along the wall (right, as he looks at it, is -x), y up, z out from the wall
      const g = new THREE.Group(), P = [], Y = i * 128, dark = new THREE.Color(d.col).multiplyScalar(0.62).getStyle(), light = '#e9e2d0'; g.name = 'door-' + d.id; g.position.set(d.x, d.h, d.y); g.rotation.y = HR - d.a;
      box(P, 0, 15.6, 0.7, 15, 31, 1.4, d.col); for (const s of [-1, 1]) { box(P, s * 8.8, 16.5, 1.2, 2.6, 33, 2.8, light); box(P, s * 3.6, 7, 1.6, 5.4, 9, 0.7, dark); } box(P, 0, 33.6, 1.5, 21.6, 2.6, 3.6, light); box(P, 0, 0.1, 5, 22, 1.4, 10, '#a9a69d'); box(P, -5.4, 14.6, 2.1, 1.2, 2.4, 1.4, '#e0b050'); box(P, 0, 10.6, 1.7, 6, 1.3, 0.5, '#c8a050');
      box(P, 0, 39.4, 3, 1, 1, 6, '#26282a'); box(P, 0, 38.2, 6.2, 4.6, 1.8, 4.6, '#26282a');   // the lamp over it
      box(P, 14.6, (d.sh2 = d.named ? 23 : 32) + 6, 6.4, 0.9, 0.9, 13, '#26282a'); box(P, 14.6, d.sh2, 7.4, 1, 10.4, 15, dark);   // and the sign on its bracket
      if (d.loose) { box(P, 0, 18, -8, 24, 38, 16, d.col); box(P, 0, 37.6, -8, 27, 2, 19, light); } if (!d.named) box(P, 0, 46.6, 1, 47, 11, 2, dark);
      const m = new THREE.Mesh(join(P), wood); m.castShadow = m.receiveShadow = true; g.add(m); if (!d.named) { const q = new THREE.Mesh(cell(45, 9.4, 0, Y, 384), signs); q.position.set(0, 46.6, 2.1); g.add(q); }
      for (const s of [-1, 1]) { const q = new THREE.Mesh(cell(14, 9.4, 384, Y, 192), signs); q.position.set(14.6 + s * 0.6, d.sh2, 7.4); q.rotation.y = s * HR; g.add(q); }
      d.lit = new THREE.Mesh(cell(11, 13, 576, Y, 128), litGlass); d.dull = new THREE.Mesh(cell(11, 13, 704, Y, 128), dull); for (const q of [d.lit, d.dull]) { q.position.set(0, 21.6, 1.7); g.add(q); }
      d.halo = new THREE.Mesh(haloG, doors.glow); d.halo.position.set(0, 35, 9.4); d.halo.renderOrder = 4; g.add(d.halo); d.bulb = new THREE.Mesh(new THREE.BoxGeometry(3, 1.4, 3), litGlass); d.bulb.geometry.attributes.uv.array.fill(0).forEach((_, k, a) => { a[k] = k % 2 ? 1 - (Y + 6) / 1024 : 590 / 1024; }); d.bulb.position.set(0, 36.8, 6.2); g.add(d.bulb);
      d.pool = new THREE.Mesh(poolG, doors.pool); d.pool.position.set(0, d.sh - d.h + 1.6, 21); d.ring = new THREE.Mesh(ringG, doors.ring); d.ring.position.set(0, d.sh - d.h + 2, 19); d.wedge = new THREE.Mesh(wedgeG, wedgeM); d.wedge.position.set(0, 44, 19); for (const q of [d.pool, d.ring]) { q.renderOrder = 2; g.add(q); } g.add(d.wedge); d.g = g; g.visible = false; scene.add(g);
    });
  }
  const isOpen = r => { if (!r.hours) return true; const h = R.clock.h; return h >= r.hours[0] && h < r.hours[1] || h + 24 < r.hours[1]; };
  const oclock = h => { const n = h % 24, m = n % 1 ? '.30' : ''; return `${Math.floor(n % 12) || 12}${m} ${n < 12 ? 'in the mornin\'' : n < 18 ? 'in the day' : 'at night'}`; };

  // ---------------------------------------------------------------- one light for indoors, just while the room's being drawn. (The room itself is painted already lit; this is for the people)
  const sun = scene.children.find(o => o.isDirectionalLight), hemi = scene.children.find(o => o.isHemisphereLight), creatures = scene.children.find(o => o.name === 'creatures'), out = (R.outdoors || []).filter(o => o !== creatures && !o.isLight && o !== sun?.target), black = new THREE.Color('#0d0a09'), sunC = new THREE.Color(), hemiC = new THREE.Color(), hemiG = new THREE.Color(), sunP = new THREE.Vector3();
  let drawn = false; const b0 = scene.onBeforeRender, a0 = scene.onAfterRender;
  scene.onBeforeRender = function (...a) {
    b0.apply(this, a); if (!cur || !R.inside || G.state !== 'race' || drawn) return; drawn = true; S0.n = out.length; for (let i = 0; i < out.length; i++) { S0.visible[i] = out[i].visible; out[i].visible = false; }
    if (scene.fog) { S0.fog[0] = scene.fog.near; S0.fog[1] = scene.fog.far; scene.fog.near = 4000; scene.fog.far = 9000; } S0.bg = scene.background; scene.background = black;
    S0.sun = sun.intensity; S0.shadow = sun.shadow.intensity; sunC.copy(sun.color); sunP.copy(sun.position); sun.color.set(cur.sun || '#ffe4c0'); sun.intensity = cur.lit?.[0] ?? 1.5; sun.shadow.intensity = 0; sun.position.set(sun.target.position.x + 500, 1500, sun.target.position.z + 1100); sun.updateMatrixWorld();
    S0.hemi = hemi.intensity; hemiC.copy(hemi.color); hemiG.copy(hemi.groundColor); hemi.color.set(cur.sun || '#ffe4c0'); hemi.groundColor.set('#8a6a50'); hemi.intensity = cur.lit?.[1] ?? 1.5;
  };
  scene.onAfterRender = function (...a) {
    if (drawn) { drawn = false; for (let i = 0; i < S0.n; i++) out[i].visible = S0.visible[i]; if (scene.fog) { scene.fog.near = S0.fog[0]; scene.fog.far = S0.fog[1]; } scene.background = S0.bg; sun.intensity = S0.sun; sun.shadow.intensity = S0.shadow; sun.color.copy(sunC); sun.position.copy(sunP); sun.updateMatrixWorld(); hemi.intensity = S0.hemi; hemi.color.copy(hemiC); hemi.groundColor.copy(hemiG); }
    a0.apply(this, a);
  };
  // everybody's bit of shade on the floor
  const shade = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 3, 32, 32, 31); g.addColorStop(0, 'rgba(0,0,0,.62)'); g.addColorStop(0.6, 'rgba(0,0,0,.3)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(24, 24).rotateX(-HR), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, fog: false }), 18); m.frustumCulled = false; m.visible = false; m.renderOrder = 1; scene.add(m); return m; })(), M4 = new THREE.Matrix4();
  // things that move: the dog, a frying pan, the darts, the fire, the bingo screen, and the rings that show where to stand
  const flat = c => new THREE.MeshLambertMaterial({ color: c }), B = (w, h, d, c, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), c); m.position.set(x, y, z); return m; };
  const dog = (() => { const g = new THREE.Group(), a = flat('#5a3a22'), b = flat('#7a5230'), k = flat('#17110d'), w = flat('#f4efe0'), r = flat('#c4242c'); const body = B(16, 6.6, 6.4, a, 0, 9.4), head = new THREE.Group(); head.position.set(9.5, 13, 0); head.add(B(6, 5.6, 5.6, b), B(5, 3, 3.6, a, 4.4, -1), B(1.4, 1.4, 1.8, k, 7, 0.2), B(3.4, 0.7, 2.6, w, 4.8, -2.8), B(1, 1.1, 1.1, w, 3, 1.4, 1.6), B(1, 1.1, 1.1, w, 3, 1.4, -1.6), B(0.6, 0.6, 0.6, k, 3.5, 1.4, 1.7), B(0.6, 0.6, 0.6, k, 3.5, 1.4, -1.7), B(2.6, 4.6, 1, a, -1.4, 0.4, 3.2), B(2.6, 4.6, 1, a, -1.4, 0.4, -3.2)); g.add(body, head, B(4.6, 5.4, 7, b, 5.6, 9.8), B(1.4, 5.8, 6.2, r, 7.2, 11.4)); const tail = B(7, 1.5, 1.5, a, -10.4, 13); tail.rotation.z = -0.7; g.add(tail); g.legs = [[6, 2.2], [6, -2.2], [-6, 2.2], [-6, -2.2]].map(([x, z]) => { const l = new THREE.Group(); l.position.set(x, 7, z); l.add(B(1.9, 7, 1.9, a, 0, -3.5), B(2.6, 1.2, 2.1, b, 0.4, -6.4)); g.add(l); return l; }); Object.assign(g, { head, tail, visible: false }); scene.add(g); return g; })();
  const pan = (() => { const g = new THREE.Group(), a = flat('#26282b'), b = flat('#4a4e52'); const d = new THREE.Mesh(new THREE.CylinderGeometry(5, 4.2, 1.6, 16), a), e = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.2, 0.2, 16), b); d.rotation.z = e.rotation.z = HR; e.position.x = 0.8; d.position.y = e.position.y = 9.6; g.add(d, e, B(1.1, 7, 1.1, flat('#6a4426'), 0, 2)); g.visible = false; scene.add(g); return g; })();
  const dartG = [0, 1, 2].map(k => { const g = new THREE.Group(); const f = flat('#f4efe0'); g.add(B(3.4, 0.35, 0.35, flat('#c8a840'), 1.7), B(1.6, 1.3, 0.12, f, 4), B(1.6, 0.12, 1.3, f, 4)); g.visible = false; scene.add(g); return g; });
  const fire = (() => { const g = new THREE.Group(); g.flames = ['#ff5a12', '#ff8a1c', '#ffd048', '#ff7414', '#ffb030'].map((c, k) => { const m = new THREE.Mesh(new THREE.ConeGeometry(2.6 - k * 0.25, 11 - k, 7).translate(0, (11 - k) / 2, 0), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.85, fog: false, blending: THREE.AdditiveBlending, depthWrite: false })); m.position.set(k === 2 ? -0.8 : 0.4, 3, -8 + k * 4); m.renderOrder = 4; g.add(m); return m; }); g.visible = false; scene.add(g); return g; })();
  const arms = (() => { const g = new THREE.Group(), a = [flat('#6a5590'), flat('#7a3f2c')], sk = flat('#e0a888'); g.lean = new THREE.Group(); for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.7, 9.5, 10), a[s < 0 ? 0 : 1]); m.position.set(s * 4.6, 4.2, 0); m.rotation.z = s * 0.75; const h = new THREE.Mesh(new THREE.SphereGeometry(1.75, 10, 8), sk); h.position.set(s * 0.8, 8.8, s * 0.4); h.scale.set(0.85, 1.1, 1); g.lean.add(m, h); } g.add(g.lean); g.visible = false; scene.add(g); return g; })();
  const board = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 192; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: t, fog: false, color: new THREE.Color(1.3, 1.3, 1.3) })); m.visible = false; scene.add(m); m.write = (big, small) => { const x = c.getContext('2d'); x.fillStyle = '#160a14'; x.fillRect(0, 0, 512, 192); for (let i = 0; i < 512; i += 8) { x.fillStyle = 'rgba(255,255,255,.025)'; x.fillRect(i, 0, 4, 192); } x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#ffd84a'; x.font = '104px Impact'; x.fillText(big, 256, 72); x.fillStyle = '#ff8ac8'; let s = 38; do { x.font = `${s--}px Impact`; } while (x.measureText(small).width > 480); x.fillText(small, 256, 156); t.needsUpdate = true; }; return m; })();
  const marks3 = [0, 1, 2, 3, 4, 5].map(() => { const m = new THREE.Mesh(new THREE.RingGeometry(6.2, 7.6, 26).rotateX(-HR), new THREE.MeshBasicMaterial({ color: '#ffd86a', transparent: true, opacity: 0.6, depthWrite: false, fog: false })); m.visible = false; m.renderOrder = 2; scene.add(m); return m; });
  const props = [dog, pan, fire, board, shade, arms, ...dartG, ...marks3], hideProps = () => { for (const m of props) m.visible = false; };

  // ---------------------------------------------------------------- who's in
  const KINDS = ['woman', 'woman', 'man', 'man', 'farmer', 'farmer', 'granny', 'granny', 'granny', 'lad', 'priest', 'garda', 'garda'], sits = () => !!R.moves?.OUTFITS;   // (people can only sit down once the module that taught them to is in)
  function away(p) { Object.assign(p, { gone: true, x: GONE, y: GONE, z: 0, state: 'walk', wait: 1, say: null, up: 0, swing: 0, hits: 0, pose: undefined, item: undefined, job: null, task: null, face: 0 }); }
  function fill(K) {
    for (const p of pool) away(p); const left = pool.slice(), take = k => { const i = left.findIndex(p => p.kind === k); return left.splice(i < 0 ? 0 : i, 1)[0]; }; staff[K.id] = null; K.here = [];
    for (const c of K.cast) { const p = take(c.kind); if (!p) break; const s = c.sit && sits(), at = c.sit && !s ? c.stand || [c.x + Math.cos(c.a) * -13, c.y + Math.sin(c.a) * -13] : [c.x, c.y]; p.home = { x: K.ox + at[0], y: K.oy + at[1], a: c.a, z: c.z || (s && c.sit > 9 ? c.sit - 9 : 0), c }; Object.assign(p, { gone: false, hp: undefined, x: p.home.x, y: p.home.y, z: p.home.z, face: c.a, down0: 0, seen: 0 }); rest(p); K.here.push(p); if (c.staff) { staff[K.id] = p; p.maxHp = 45; } else p.maxHp = undefined; }
    K.guards = [take('garda'), take('garda')].filter(p => p && p.kind === 'garda' && p.gone);
  }
  function rest(p) { const c = p.home.c; p.wait = 1; p.pose = c.sit && sits() ? 'sit' : c.music ? 'hold' : undefined; }
  function go(p, x, y, v, dt) { const dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy); if (d > 24) { walkTo(p, x, y, v, dt); return false; } if (d < 3) { p.wait = 1; return true; } const s = Math.min(d, v * dt); p.x += dx / d * s; p.y += dy / d * s; p.face = Math.atan2(dy, dx); p.wait = 0; return false; }
  const say = (p, text, t = 2.6) => { if (p && !p.gone && p.state === 'walk') p.say = { text, t }; }, dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  // ---------------------------------------------------------------- in and out
  function black1(mid, end) { if (fade) return; fade = { t: 0, mid, end }; }
  function show(id) { let K = rooms[id]; if (!K) { K = rooms[id] = shop.build(id); K.r = info[id]; scene.add(K.root); } for (const q of Object.values(rooms)) q.root.visible = q === K; return K; }
  function arrive(id) {
    const d = doorOf[id], K = cur = show(id); hideProps(); hold = null; game = null; burst = null; called = null; callT = 3; chatT = 3; spot = look = null; if (R.car) R.leave(true); R.inside = { id, door: { x: d ? d.sx : R.foot.x, y: d ? d.sy : R.foot.y, vx: 0, vy: 0 } };
    R.moveTo(K.ox + K.door, K.oy + K.d / 2 - 20, -HR); R.cam.pitch = 0.34; fill(K); const n = R.clock.dark || 0; shop.viewMat.color.setRGB(1 - n * 0.93, 1 - n * 0.9, 1 - n * 0.8);
    if (K.fire) { fire.visible = true; fire.position.set(K.ox + K.fire.x, K.fire.z, K.oy + K.fire.y); } if (K.screen) { const q = K.screen; board.visible = true; board.position.set(K.ox + q.x, q.z, K.oy + q.y); board.scale.set(q.w, q.h, 1); board.write('EYES DOWN', 'NEXT GAME IN A MINUTE'); }
    R.HUD.place(K.r.name, K.r.tag); if (K.guards.length && R.stars >= (id === 'station' ? 1 : 3)) burst = { t: id === 'station' ? 6 : rand(6, 10), grab: 0 }; R.emit('inside', id);
  }
  function tidy() { const was = cur; cur = null; hold = null; game = null; burst = null; called = null; near = null; for (const p of pool) away(p); dog.on = 0; dog.off = 0; for (const k in rooms) rooms[k].root.visible = false; hideProps(); return was; }
  function depart() {
    if (!cur) return; const K = cur, d = doorOf[K.id], H = hold, h = R.inside?.door; if (H && H.bag > 0.25 && !H.done) { const n = Math.round(H.take * H.bag); spend(K.id); R.earn(n); R.HUD.note(`Ye got away with €${n} of it`, '#8fe08a'); }
    tidy(); R.inside = null; const q = { x: d ? d.sx + d.nx * 6 : h.x, y: d ? d.sy + d.ny * 6 : h.y }; R.step(q, 0, 0, 7); R.moveTo(q.x, q.y, d ? d.a : 0); R.cam.pitch = 0.28;
    if (d) { const room = s => { let n = 0; for (let l = 20; l <= 90; l += 10) { if (R.inBuilding(q.x - Math.cos(d.a + s) * l, q.y - Math.sin(d.a + s) * l, 9)) break; n = l; } return n; }, l = room(-1.35), r = room(1.35); R.cam.yaw = d.a + (l > 60 || l > r ? -1.35 : 1.35); }   // (looking along the street: straight out, there'd be a wall at the camera's back)
    const f = R.foot; f.lastVillage = f.rd < 900 ? R.T[f.idx].vil : -2; R.emit('outside', K.id);
    if (R.stars > 1) R.HUD.note('They\'ll be waitin\' for ye...', '#8fb8ff');
  }
  function enter(id) { if (!info[id] || fade || R.down || R.inside?.id === id) return false; sfx('bump', { g: 0.25, rate: 0.8 }); R.synth({ type: 'triangle', f0: 1568, f1: 1500, t: 0.5, g: 0.07, at: 0.15 }); R.synth({ type: 'triangle', f0: 1175, f1: 1150, t: 0.7, g: 0.06, at: 0.3 }); black1(() => arrive(id)); return true; }
  function leave() { if (!cur || fade || R.down) return false; sfx('bump', { g: 0.25, rate: 0.9 }); black1(depart); return true; }
  function atDoor() { if (R.inside || !R.onFoot() || R.down || R.me.state !== 'walk') return null; const f = R.foot; for (const d of doors) if (Math.abs(d.sx - f.x) < 26 && Math.abs(d.sy - f.y) < 26 && Math.hypot(d.sx - f.x, d.sy - f.y) < 23) return d; return null; }
  function use() {
    if (fade || R.down || R.busy()) return false;
    if (!cur) { const d = atDoor(); if (!d) return false; if (!isOpen(d.r)) { sfx('bump', { g: 0.4 }); R.synth({ noise: true, f0: 500, t: 0.12, g: 0.2 }); R.HUD.note(`Shut. Opens at ${oclock(d.r.hours[0])}`, '#ffd0a0'); return true; } return enter(d.id); }
    if (hold && !hold.over) return true; if (spot) { useSpot(spot); return true; } if (byDoor()) return leave(); return false;
  }
  const byDoor = () => cur && Math.abs(R.foot.x - cur.ox - cur.door) < 15 && R.foot.y - cur.oy > cur.d / 2 - 27;

  // ---------------------------------------------------------------- the counters
  function useSpot(s) {
    const K = cur, p = staff[K.id]; if (s.id === 'counter' || s.id === 'bar' || s.id === 'desk' || s.id === 'table') { if (p && (p.gone || p.state !== 'walk')) { R.HUD.note('There\'s nobody standin\' to serve ye', '#ffd0a0'); return; } if (burst?.on) return; }
    if (R.me) R.me.wait = 1; R.foot.vx = R.foot.vy = R.foot.speed = 0; if (OWN[s.id] && s.own) { OWN[s.id](s); return; }
    const h0 = R.clock.h, hp0 = R.hp, m0 = R.save.money; R.emit('counter', K.id, s.id); if (R.menu.open || R.busy() || R.clock.h !== h0 || R.hp > hp0 + 1 || R.save.money !== m0) return;   // (whoever sells things has dealt with it)
    (OWN[s.id] || (() => say(p, pick(p?.home.c.lines || ['Aye?']))))(s);
  }
  const menu = (title, sub, items) => R.menu.show({ title, sub, items });
  const OWN = {
    cat() { const p = rand(0, 1); if (p < 0.35) { R.me.say = { text: 'Ow! Ye wee...', t: 2 }; R.synth({ type: 'sawtooth', f0: 900, f1: 400, t: 0.25, g: 0.08 }); R.addText(R.foot.x, R.foot.y, 'SCRAB!', '#ff9a5a', 26, 1.2); } else { R.me.say = { text: pick(['Who\'s a good wee burglar?', 'Aye, Bertie. Ragin\', aye.', 'Ye\'re the only one listens, Bertie.']), t: 2.4 }; for (let k = 0; k < 8; k++) R.synth({ type: 'sawtooth', f0: 46, f1: 40, t: 0.11, g: 0.09, at: k * 0.13 }); } },
    bed() { if (R.stars) { R.HUD.note("Not with the guards at the window", "#ffd0a0"); return; } black1(() => { R.hp = 100; R.wind = 1; drunk = 0; if (R.clock2?.skip) R.clock2.skip(8); else R.clock.h = (R.clock.h + 8) % 24; R.keep(); const n = R.clock.dark || 0; shop.viewMat.color.setRGB(1 - n * 0.93, 1 - n * 0.9, 1 - n * 0.8); }, () => { R.HUD.card('EIGHT HOURS LATER', pick(['Saved. Ye dreamt about biscuits.', 'Saved. The cat had yer pillow.', 'Saved. Up for the toilet only four times.']), '#cfe6ff', 3); }); fade.slow = true; },
    wardrobe() { const O = R.moves?.OUTFITS; menu('THE WARDROBE', 'Everything\'s clean. Ish.', O ? O.filter(o => !o.price).map(o => ({ label: o.name, note: o.note, on: R.moves.wearing?.() === o.id, run: () => { R.moves.wear(o.id); } })) : [{ label: 'The purple jumper', note: 'It\'s on ye', on: true, run: () => {} }, { label: 'The funeral suit', note: 'It shrunk. That\'s the story, anyway', off: true }]); },
    stash() { menu('THE BOX MARKED "NOT MONEY"', () => `There\'s €${R.save.money} in it. And a button. And a Mass card for somebody still alive.`, []); },
    counter() { const K = cur; if (K.id !== 'chipper') { say(staff[K.id], pick(staff[K.id]?.home.c.lines || ['Aye?'])); return; } menu('THE CHIPPER', 'Mairead: "What\'ll it be, hi?"', [{ label: 'A bag of chips', note: 'Fixes everything but the arteries', price: 6, run: () => eat(100) }, { label: 'A battered sausage', note: 'Half a dinner', price: 4, run: () => eat(45) }, { label: 'A pickled egg', note: 'Nobody ever has', price: 2, run: () => { R.hurtPlayer(6, { kind: 'egg' }); R.me.say = { text: 'Oh. Oh no.', t: 2.5 }; } }]); },
    bar() { menu('THE PUB', 'Francie: "The usual, Dezzie?"', [{ label: 'A pint', note: 'Good for ye. Bad for yer drivin\'', price: 5, run: () => pint() }, { label: 'A wee half \'un', note: 'Smaller. Worse', price: 4, run: () => pint(0.45) }, { label: 'A toastie', note: 'Hotter than the sun', price: 5, run: () => eat(40) }]); },
    table() { menu('EYES DOWN', 'Six numbers on yer card. Dab each one as it\'s called.', [{ label: 'Buy a book', note: 'Full house pays €25', price: 5, run: () => { startBingo(); return true; } }]); },
    darts() { menu('OUL\' MICKEY', '"First to nothin\' from 101. Straight out. Loser cries."', [{ label: 'Just for the craic', run: () => { startDarts(0); return true; } }, { label: 'For a tenner', off: R.save.money < 10, run: () => { startDarts(10); return true; } }, { label: 'For fifty', note: '"Oh, the big man"', off: R.save.money < 50, run: () => { startDarts(50); return true; } }]); },
    arm() { const p = cur.here.find(q => q.home.c.name === 'Big Eamon'); if (!p || p.state !== 'walk') return; menu('BIG EAMON', '"Sit down there till I embarrass ye."', [{ label: 'For the honour of it', run: () => { startArm(p, 0); return true; } }, { label: 'For twenty', off: R.save.money < 20, run: () => { startArm(p, 20); return true; } }, { label: 'For a hundred', note: 'He\'s been eatin\' eggs', off: R.save.money < 100, run: () => { startArm(p, 100); return true; } }]); },
    session() { if (R.save.money < 12) { R.HUD.note('Twelve euro, Dezzie. They\'re dry', '#ff9a8a'); return; } R.earn(-12); sfx('cheer', { g: 0.7 }); for (const p of cur.here) if (p.home.c.music) say(p, pick(['Sláinte, Dezzie!', 'Good man yerself!', 'Hup, Dezzie!'])); pint(); R.HUD.note('They got ye one too', '#9fe8a0'); tuneT = 0; },
    biscuits() { const g = staff.station; if (R.hp < 100) R.hp = Math.min(100, R.hp + 25); R.me.say = { text: pick(['Mmf. Evidence.', 'It was stale when I got here, yer honour.', 'That\'s wan for each of me pension cuts.']), t: 2.2 }; for (let k = 0; k < 4; k++) R.synth({ noise: true, f0: 2600, f1: 900, t: 0.07, g: 0.12, at: k * 0.17 }); if (g && g.state === 'walk') { say(g, pick(['HI! THAT\'S EVIDENCE!', 'I COUNTED THOSE!'])); g.face = Math.atan2(R.foot.y - g.y, R.foot.x - g.x); } R.crime(1, 'Ye ate the evidence'); if (!burst && R.stars) burst = { t: 2.5, grab: 0 }; },
  };
  function eat(n) { R.hp = Math.min(100, R.hp + n); sfx('ok'); R.addText(R.foot.x, R.foot.y, 'NYOM', '#ffe08a', 26, 1); }
  function pint(k = 1) { drunk = Math.min(1.25, drunk + 0.34 * k); R.hp = Math.min(100, R.hp + 12 * k); for (let q = 0; q < 5; q++) R.synth({ type: 'sine', f0: 170 + q * 26, f1: 120 + q * 22, t: 0.11, g: 0.12, at: q * 0.19 }); R.me.pose = 'drink'; R.me.say = { text: drunk > 0.9 ? pick(['I love yis. I love yis all.', 'The floor\'s movin\'. Is the floor movin\'?']) : pick(['Ahhh.', 'That\'s the medicine.', 'Just the wan.']), t: 2.2 }; R.emit('pint', drunk); }

  // ---------------------------------------------------------------- holding up the till. need: how many seconds it takes to stuff the bag
  const HOW = {
    panic: { need: 5, open: ['TAKE IT! TAKE THE STAMPS! TAKE THE SCALES!', 'I KNOW YER SISTER, DEZZIE!'], mid: ['There\'s a fiver! There\'s a button! There\'s another button!', 'I\'m puttin\' this in the parish newsletter!'], end: 'That\'s everybody\'s pension! ...Includin\' yours!' },
    pan: { need: 6.5, open: ['Are ye SERIOUS, Dezzie Rodgers?', 'Yer mother would be MORTIFIED.'], mid: ['RIGHT. That\'s it. Where\'s me good pan?'], end: 'Ye\'re barred! Till Friday!' },
    dog: { need: 6.5, open: ['Easy now. Easy. I\'m gettin\' it.', 'Ye could\'ve just asked for a lend.'], mid: ['Oh, and Dezzie? Meet BRUISER.'], end: 'Yer tab\'s still open, mind.' },
    faint: { need: 6, open: ['Oh! Oh, Daddy! Oh, the CARDIGANS!'], mid: ['Oh... I\'ve come over all...'], end: 'I seen nothin\'. I was on the floor.' },
    mob: { need: 7.5, open: ['The TICKET MONEY? Have ye no shame?', 'It\'s for the ROOF, Dezzie!'], mid: ['LADIES! HE\'S TAKIN\' THE JACKPOT!'], end: 'God\'s watchin\'. So\'s Bridget.' },
    cool: { need: 4.5, open: ['Hah! Is that thing loaded? Mine is.', 'A robbery! Finally, a bit of class.'], mid: ['Mind the float. It\'s mostly washers.', 'Ye want a receipt? I don\'t do them.'], end: 'Same time next week?' },
  };
  const armed = () => { const w = R.combat?.current?.(); return !!w && w !== 'fists'; }, facing = (p, r, w = 0.5) => { const dx = p.x - R.foot.x, dy = p.y - R.foot.y; return Math.hypot(dx, dy) < r && Math.abs(wrapA(Math.atan2(dy, dx) - (ctl.aim ? R.cam.yaw : R.me.face ?? R.cam.yaw))) < w; };
  const now = () => R.clock.day * 24 + R.clock.h, spend = id => { spent[id] = { h: now(), t: R.t }; }, empty = id => { const e = spent[id]; if (!e) return false; const gone = now() - e.h; if (gone >= 2 || gone < 0 || R.t - e.t > 360) { delete spent[id]; return false; } return true; };
  function threat(K, p) {
    if (!K.till || game || fade || R.down) return; const biz = { chipper: 'chipper', pub: 'pub', shop: 'shop', bingo: 'bingo', post: 'post', hughies: 'garage' }[K.id];
    if (R.economy?.owned?.(K.id) || R.economy?.owned?.(biz)) { if (!(K.own > R.t)) { K.own = R.t + 6; say(p, 'It\'s yer own till, ye eejit!'); } return; }
    if (hold) { if (!hold.over) hold.threat = armed() && ctl.aim ? 1.2 : 4; return; }
    if (empty(K.id)) { if (!(K.own > R.t)) { K.own = R.t + 6; say(p, pick(['Ye cleaned us out already, ye clown!', 'There\'s a button and a prayer in it, Dezzie.'])); } return; }
    const h = HOW[K.how]; hold = { K, p, how: h, t: 0, bag: 0, threat: 4, take: Math.round(rand(...K.till.take)), mid: false, line: 0 }; say(p, pick(h.open), 2.6); sfx('scream', { x: p.x, y: p.y, g: 0.5 }); R.crime(2.5, `${{ post: 'Nuala', chipper: 'Mairead', pub: 'Francie', shop: 'Miss Harrigan', bingo: 'Concepta', hughies: 'Hughie' }[K.id]} hit the button under the counter`); R.emit('holdup', K.id);
    for (const q of K.here) if (q !== p && q.state === 'walk') { if (!q.home.c.fight) q.scared = 99; if (Math.random() < 0.6) say(q, pick(['HE\'S ROBBIN\' THE PLACE!', 'I\'m not here! I was never here!', 'Not me handbag!', 'Is this on the telly?', 'Ah Dezzie, no.', 'Somebody ring somebody!']), 2.4); }
  }
  function holding(dt) {
    const H = hold, K = H.K, p = H.p, W = { x: K.ox + K.till.x, y: K.oy + K.till.y }, up = p.state === 'walk', d = dist(R.foot, W); H.t += dt;
    if (H.over) { H.over -= dt; if (H.over <= 0) { hold = null; for (const q of K.here) q.scared = 0; if (dog.on) dog.on = 2; } return; }
    if (up && armed() && ctl.aim && facing(p, 170)) H.threat = 1.2; else H.threat -= dt; const self = !up || p.task === 'fight' || H.faint, on = self ? d < 34 : H.threat > 0 && d < 190; H.self = self; H.stop = !on;
    if (on) { H.bag = Math.min(1, H.bag + dt / (self ? 5 : H.how.need)); H.idle = 0; H.rust = (H.rust || 0) - dt; if (H.rust <= 0) { H.rust = 0.34; R.synth({ noise: true, f0: 3200, f1: 1400, t: 0.09, g: 0.07 }); if (Math.random() < 0.5) { R.synth({ type: 'triangle', f0: rand(1800, 2600), t: 0.08, g: 0.05 }); R.puff(W.x, W.y - 8, 1, pick(['#8fe08a', '#e8d8a0', '#a8c8f0']), 50, 3, 0.6, 120, 'puff', 26); } } } else H.idle = (H.idle || 0) + dt;
    p.up = !on && up ? 0 : self ? 0 : 0.3; if (on && !self) { p.face = p.home.a; p.swing = 0; if (Math.floor(H.t * 3) % 2) p.up = 0; }
    if (!H.mid && H.bag > (K.how === 'faint' ? 0.2 : K.how === 'dog' ? 0.35 : 0.45)) { H.mid = true; if (up) say(p, pick(H.how.mid), 3); TURN[K.how]?.(H); }
    if (H.idle > 4 && !self) { say(p, 'Right. I\'m ringin\' Lifford. AGAIN.'); H.over = 3; R.HUD.note('Ye lost yer nerve', '#ffd0a0'); p.up = 0; return; }
    if (H.idle > 12) { H.over = 1; return; }
    if (H.bag >= 1) { H.done = true; H.over = 6; p.up = 0; spend(K.id); slotv().tills++; R.earn(H.take); R.HUD.card(`€${H.take} OFF THE COUNTER`, pick(['Straight intil the pension fund', 'That\'s four weeks\' pension, near enough', 'Walk out like ye own the place']), '#8fe08a', 3); if (up && !H.faint) say(p, H.how.end, 3); R.crime(2.3, 'Every guard in Lifford\'s put down his bun'); if (!burst) burst = { t: rand(8, 12), grab: 0 }; R.emit('till', K.id, H.take); }
  }
  const TURN = {
    pan(H) { H.p.task = 'fight'; H.p.tough = 2; }, faint(H) { const p = H.p; Object.assign(p, { state: 'down', downT: 14, lieA: 1.57, up: 0 }); H.faint = true; sfx('thud', { x: p.x, y: p.y }); R.HUD.note('She\'s fainted. Get in there yerself', '#ffe0a0'); },
    dog(H) { dog.on = 1; dog.position.set(H.K.ox + 86, 0, H.K.oy - 74); dog.cd = 1; dog.run = 0; R.synth({ type: 'sawtooth', f0: 210, f1: 120, t: 0.2, g: 0.2 }); }, mob(H) { for (const q of H.K.here) if (q.home.c.fight) { q.task = 'fight'; q.tough = 1; say(q, pick(['GET HIM, GIRLS!', 'ME HAM MONEY!', 'HAVE AT YE!']), 2.4); } },
  };
  // somebody who's had enough: over they come, round the furniture, and hit him a dunt
  function fighter(p, dt) {
    const f = R.foot, d = dist(p, f); p.cd = (p.cd || 0) - dt; if (p.swing > 0) p.swing -= dt; if (d > 24) { walkTo(p, f.x, f.y, p.home.c.fight ? 62 : 84, dt); return; }
    p.wait = 1; p.face = Math.atan2(f.y - p.y, f.x - p.x); if (p.cd <= 0 && R.me.state === 'walk' && !R.down) { p.cd = p.home.c.fight ? 1.5 : 1.15; p.swing = 0.34; const n = p.home.c.fight ? 6 : 13; sfx(p.home.c.fight ? 'bump' : 'thud', { x: p.x, y: p.y, g: 0.8, rate: p.home.c.fight ? 1.4 : 1.8 }); if (!p.home.c.fight) R.synth({ type: 'triangle', f0: 620, f1: 560, t: 0.5, g: 0.2 }); R.addText(f.x, f.y, p.home.c.fight ? pick(['HANDBAG!', 'BOOF!', 'WALLOP!']) : pick(['CLANG!', 'BONGGG!']), '#ffd84a', 28, 1); R.hurtPlayer(n, { by: p, kind: p.home.c.fight ? 'handbag' : 'pan', a: p.face }); if (Math.random() < 0.5) say(p, pick(p.home.c.fight ? ['And THAT\'s for the ham!', 'Shame on ye!', 'I\'ve another bag at home!'] : ['Barred!', 'And that\'s for the pickled egg!', 'I\'ve fed ye since 1987!'])); }
  }
  // the way round the furniture: a map of steps to wherever they're going, out from there over every bit of clear floor (kept till he moves off that spot)
  const CELL = 10, NB = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  function route(p, x, y) {
    const K = cur, W = Math.floor(K.w / CELL), H = Math.floor(K.d / CELL), X0 = K.ox - W * CELL / 2 + CELL / 2, Y0 = K.oy - H * CELL / 2 + CELL / 2; if (!K.open) { K.open = new Uint8Array(W * H); K.maps = new Map(); for (let i = 0; i < W * H; i++) { const q = { x: X0 + (i % W) * CELL, y: Y0 + Math.floor(i / W) * CELL }, a = q.x, b = q.y; solid(q, 6); K.open[i] = Math.hypot(q.x - a, q.y - b) < 2.5 ? 1 : 0; } }
    const at = (x, y) => { let c = Math.round((x - X0) / CELL), r = Math.round((y - Y0) / CELL), best = -1, bd = 1e9; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const C = c + i, Q = r + j; if (C < 0 || Q < 0 || C >= W || Q >= H || !K.open[Q * W + C]) continue; const d = Math.hypot(X0 + C * CELL - x, Y0 + Q * CELL - y); if (d < bd) { bd = d; best = Q * W + C; } } return best; };
    const to = at(x, y), from = at(p.x, p.y); if (to < 0 || from < 0 || to === from) return null; let m = K.maps.get(to);
    if (!m) { if (K.maps.size > 24) K.maps.clear(); m = new Int16Array(W * H).fill(-1); m[to] = 0; const Q = [to]; for (let h = 0; h < Q.length; h++) { const i = Q[h], c = i % W, r = (i - c) / W; for (let k = 0; k < 4; k++) { const C = c + NB[k][0], R2 = r + NB[k][1], j = R2 * W + C; if (C < 0 || R2 < 0 || C >= W || R2 >= H || m[j] >= 0 || !K.open[j]) continue; m[j] = m[i] + 1; Q.push(j); } } K.maps.set(to, m); }
    let i = from; if (m[i] < 0) return null; for (let n = 0; n < 2 && m[i] > 0; n++) { const c = i % W, r = (i - c) / W; let b = i; for (const [u, v] of NB) { const C = c + u, Q = r + v, j = Q * W + C; if (C < 0 || Q < 0 || C >= W || Q >= H || m[j] < 0 || (u && v && !(K.open[r * W + C] && K.open[Q * W + c]))) continue; if (m[j] < m[b]) b = j; } i = b; }
    return [X0 + (i % W) * CELL, Y0 + Math.floor(i / W) * CELL];
  }
  function walkTo(p, x, y, v, dt) {
    const d = Math.hypot(x - p.x, y - p.y) || 1, x0 = p.x, y0 = p.y, w = d > 16 ? route(p, x, y) : null; let a = w ? Math.atan2(w[1] - p.y, w[0] - p.x) : Math.atan2(y - p.y, x - p.x); if (p.veer > 0) { p.veer -= dt; a += p.vs * 1.2; } const q = { x: p.x + Math.cos(a) * v * dt, y: p.y + Math.sin(a) * v * dt }; solid(q, 6); p.x = q.x; p.y = q.y;
    if (Math.hypot(p.x - x0, p.y - y0) < v * dt * 0.4 && d > 20) { p.jam = (p.jam || 0) + dt; if (p.jam > 0.2) { p.jam = 0; p.vs = Math.random() < 0.5 ? 1 : -1; p.veer = 0.25; } } else p.jam = 0; p.face = p.x !== x0 || p.y !== y0 ? Math.atan2(p.y - y0, p.x - x0) : a; p.wait = 0;
  }
  function dogDo(dt) {
    const f = R.foot, dx = f.x - dog.position.x, dy = f.y - dog.position.z, d = Math.hypot(dx, dy) || 1; dog.cd -= dt; dog.visible = true;
    if (dog.on === 2) { dog.run += dt; const q = dog.position; q.x += Math.cos(dog.ang) * 90 * dt; q.z += Math.sin(dog.ang) * 90 * dt; if (dog.run > 1.4) { dog.on = 0; dog.visible = false; } }
    else if (dog.off > 0) { dog.off -= dt; move(-dx / d, -dy / d, 100); if ((dog.off * 2 | 0) !== ((dog.off + dt) * 2 | 0)) R.synth({ type: 'triangle', f0: 900, f1: 500, t: 0.12, g: 0.08 }); }
    else if (d > 22) { const w = route({ x: dog.position.x, y: dog.position.z }, f.x, f.y), a = w ? Math.atan2(w[1] - dog.position.z, w[0] - dog.position.x) : Math.atan2(dy, dx); move(Math.cos(a), Math.sin(a), 98); } else if (dog.cd <= 0 && R.me.state === 'walk' && !R.down) { dog.cd = 1.05; R.synth({ type: 'sawtooth', f0: 190, f1: 90, t: 0.18, g: 0.2 }); R.addText(f.x, f.y, pick(['CHOMP!', 'GRRRR!', 'THE ARSE OF ME TROUSERS!']), '#ff9a5a', 24, 1.1); R.hurtPlayer(8, { by: { x: dog.position.x, y: dog.position.z }, kind: 'dog' }); }
    if (dog.on === 1 && !(dog.off > 0) && d < 42 && (ctl.melee || ctl.fireHit)) { dog.off = 3.4; R.synth({ type: 'triangle', f0: 1300, f1: 600, t: 0.3, g: 0.16 }); R.addText(dog.position.x, dog.position.z, 'YELP!', '#ffe08a', 26, 1); }
    function move(cx, cy, v) { const q = { x: dog.position.x + cx * v * dt, y: dog.position.z + cy * v * dt }; solid(q, 7); dog.position.x = q.x; dog.position.z = q.y; const a = Math.atan2(cy, cx); dog.ang = (dog.ang || 0) + wrapA(a - (dog.ang || 0)) * Math.min(1, dt * 10); dog.gait = (dog.gait || 0) + dt * 17; }
  }
  // the guards come in after him
  function raid(dt) {
    const K = cur; if (!R.stars) { if (!burst.on) { burst = null; return; } if (burst.end === undefined) { burst.end = 2; for (const p of K.guards) { p.wait = 1; say(p, "Must've been the wind."); } } burst.end -= dt; if (burst.end <= 0) { for (const p of K.guards) away(p); burst = null; } return; }
    if (!burst.on) { if (K.id !== 'station' && R.stars < 3 || R.menu.open) return; burst.t -= dt; if (burst.t > 0) { if (burst.t < 2.4 && !burst.knock) { burst.knock = true; for (let k = 0; k < 3; k++) R.synth({ noise: true, f0: 240, t: 0.13, g: 0.5, at: k * 0.24 }); R.HUD.note('OPEN UP! IT\'S THE GUARDS!', '#8fb8ff'); } return; }
      burst.on = true; sfx('crash', { g: 0.5, rate: 1.3 }); K.guards.forEach((p, i) => { Object.assign(p, { gone: false, state: 'walk', z: 0, x: K.ox + K.door + (i ? 9 : -9), y: K.oy + K.d / 2 - 12 - i * 5, face: -HR, wait: 1, hits: 0, hp: undefined, cd: i * 0.7, home: { c: {}, a: -HR } }); }); say(K.guards[0], pick(['NOBODY MOVE! ...Except you, Mrs. Doherty.', 'Dezzie! The bun was only out of the packet!', 'Right, Dezzie. Hands where I can see the biscuits.']), 3); }
    burst.see = (burst.see || 0) - dt; if (burst.see <= 0) { burst.see = 2; R.crime(0); }   // (they can see him: no losing them in here)
    let hand = false; for (const p of K.guards) { if (p.gone || p.state !== 'walk') continue; const d = dist(p, R.foot); if (d > 21) walkTo(p, R.foot.x, R.foot.y, 98 + R.stars * 3, dt); else { p.wait = 1; p.face = Math.atan2(R.foot.y - p.y, R.foot.x - p.x); if (Math.hypot(R.foot.vx, R.foot.vy) < 70 || R.me.state !== 'walk') hand = true; } }
    burst.grab = hand && !R.down ? burst.grab + dt : Math.max(0, burst.grab - dt * 1.5); if (burst.grab > 1.1) { burst.grab = 0; R.lifted(); }
  }
  R.on('pedHurt', (p, n, o) => { if (burst?.on && cur?.guards.includes(p)) burst.grab = Math.max(0, burst.grab - 0.7);   // (a dunt loosens his grip)
    if (cur && p === staff[cur.id] && (!o || !o.by || o.by === R.foot || o.by === R.me)) threat(cur, p); });

  // ---------------------------------------------------------------- games. Each: { quit, act (the button), update(dt), cam(v), hud(x, W, H, o) }; he can't walk about while one's on
  const stick = () => { const k = E.keys; let x = (k.d || k.arrowright ? 1 : 0) - (k.a || k.arrowleft ? 1 : 0), y = (k.w || k.arrowup ? 1 : 0) - (k.s || k.arrowdown ? 1 : 0); for (const P of E.pads) { const g = E.padOf(P); if (!g) continue; const v = g.axes[1] || 0; x += P.steer; if (Math.abs(v) > 0.2 && Math.abs(v) <= 1.01) y -= v; if (g.mapping === 'standard') { for (const [i, X, Y] of [[12, 0, 1], [13, 0, -1], [14, -1, 0], [15, 1, 0]]) if (g.buttons[i]?.pressed) { x += X; y += Y; } } } if (E.TOUCH()) x += E.touchSteer(); return [clamp(x, -1, 1), clamp(y, -1, 1)]; };
  const over = (won, stake, big, sub) => { if (won && stake) R.earn(stake); else if (!won && stake) R.earn(-Math.min(stake, R.save.money)); R.HUD.card(big, sub, won ? '#8fe08a' : '#ff9a8a', 3); sfx(won ? 'cheer' : 'bump', { g: 0.7 }); game = null; for (const g of dartG) g.visible = false; arms.visible = false; };
  const drift = { x: 0, y: 0 };   // the mouse, or a thumb dragged about, since last looked at
  addEventListener('mousemove', e => { if (game && document.pointerLockElement) { drift.x += e.movementX; drift.y += e.movementY; } }); let thumb = null;
  addEventListener('touchstart', e => { const t = e.changedTouches[0]; if (!game || !t) return; if (game.x && t.clientX > game.x[0] && t.clientX < game.x[2] && t.clientY > game.x[1] && t.clientY < game.x[3]) { quit(); return; } if (!e.target.closest?.('.tb,.ped,button')) thumb = [t.clientX, t.clientY]; }, { passive: true });
  addEventListener('touchmove', e => { const t = e.changedTouches[0]; if (!game || !thumb || !t) return; drift.x += (t.clientX - thumb[0]) * 2; drift.y += (t.clientY - thumb[1]) * 2; thumb = [t.clientX, t.clientY]; }, { passive: true }); addEventListener('touchend', () => { thumb = null; });
  function quit() { if (!game) return; const g = game; if (g.stake) over(false, g.stake, 'YE WALKED AWAY', 'That counts as losin\''); else { game = null; for (const d of dartG) d.visible = false; arms.visible = false; } }
  const quitX = (g, x, W, H, o) => { o.text(x, o.touch ? '✕ LEAVE' : o.fill('{quit}: give up'), W - 18, o.touch ? 150 : 150, '#ffe9a0', o.UI(o.touch ? 18 : 14, 'bold '), 'right', 4); g.x = o.touch ? [W - 130, 120, W, 175] : null; };
  const world = (x, z, y) => E.proj(x, z, y);

  function startDarts(stake) {
    const K = cur, D = K.dart, bx = K.ox + D.x, by = K.oy + D.y, foe = K.here.find(p => p.home.c.name === 'Oul\' Mickey'), g = { stake, kind: 'darts', mine: true, me: 101, foe: 101, from: 101, n: 0, x0: 0, y0: 0, t: 0, wait: 0, last: '', sum: 0, fly: null, log: [] }; game = g; drift.x = drift.y = 0; R.menu.close(); say(foe, 'Yerself first. Mind the wall.');
    const stickIn = (k, x, y) => { const m = dartG[k]; m.visible = true; m.position.set(bx + 0.4, D.z + y * D.r, by - x * D.r); m.rotation.set(0, (x * 0.2), 0.12); };
    const swing = () => { const a = 0.15 * (1 + drunk * 1.9); return [g.x0 + a * (Math.sin(g.t * 1.9) + 0.55 * Math.sin(g.t * 3.1 + 1)), g.y0 + a * (Math.cos(g.t * 1.5) + 0.55 * Math.sin(g.t * 2.7))]; }, gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) * 1.15;
    function land(x, y) { const [n, w] = shop.score(x, y), key = g.mine ? 'me' : 'foe'; stickIn(g.n, x, y); g.n++; sfx('tick', { g: 1, rate: 0.7 }); R.synth({ noise: true, f0: 700, f1: 200, t: 0.07, g: 0.3 }); g.last = w; g.sum += n; g[key] -= n;
      if (g[key] === 0) { if (g.mine) slotv().darts++; R.keep(); over(g.mine, stake, g.mine ? 'GAME SHOT!' : 'MICKEY WINS', g.mine ? stake ? `Mickey's lookin' for his glasses. +€${stake}` : 'Mickey says the light was in his eyes' : 'He\'ll be tellin\' this one till Easter'); say(foe, g.mine ? 'Me elbow. It was me elbow.' : 'Off ye go now, wee man.'); return; }
      if (g[key] < 0) { g[key] = g.from; g.last = 'BUST!'; sfx('bump'); g.n = 3; } else if (g.sum >= 60 && g.n === 3) { sfx('cheer', { g: 0.6 }); g.last = g.sum + '!'; } if (n === 0 && g.mine) R.synth({ type: 'square', f0: 140, f1: 90, t: 0.15, g: 0.1 }); if (g.n >= 3) g.wait = 1.5; else g.wait = g.mine ? 0.25 : 0.9; }
    g.act = () => { if (!g.mine || g.fly || g.wait > 0 || g.n >= 3 || g.t < 0.5) return; const [x, y] = swing(); g.fly = { t: 0, x: x + gauss() * 0.03, y: y + gauss() * 0.03 }; R.me.swing = 0.34; R.synth({ noise: true, f0: 1800, f1: 600, t: 0.12, g: 0.06 }); };
    g.update = dt => { g.t += dt; const [ax, ay] = stick(); if (g.mine) { g.x0 = clamp(g.x0 + ax * dt * 0.95 + drift.x * 0.0024, -1.15, 1.15); g.y0 = clamp(g.y0 + ay * dt * 0.95 - drift.y * 0.0024, -1.15, 1.15); } drift.x = drift.y = 0;
      if (g.fly) { g.fly.t += dt * 4.6; const u = Math.min(1, g.fly.t), m = dartG[g.n]; m.visible = true; m.position.set(bx + 34 * (1 - u), D.z + g.fly.y * D.r * u + Math.sin(u * Math.PI) * 2 - (1 - u) * 4, by - g.fly.x * D.r * u); m.rotation.set(0, 0, 0.1); if (u >= 1) { const f = g.fly; g.fly = null; land(f.x, f.y); } return; }
      if (g.wait > 0) { g.wait -= dt; if (g.wait <= 0 && g.n >= 3) { g.mine = !g.mine; g.n = 0; g.sum = 0; g.from = g.mine ? g.me : g.foe; for (const m of dartG) m.visible = false; g.wait = g.mine ? 0.2 : 1; if (g.mine && g.me <= 60) say(foe, pick(['Pressure. Pressure.', 'Don\'t think about it.', 'Yer hand\'s shakin\'.'])); } return; }
      if (!g.mine) { const want = g.foe, ORD = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5], n = want > 40 ? 20 : want > 20 ? (want % 2 ? 19 : want / 2) : want, r = want > 60 ? 0.6 : want > 20 && want <= 40 && want % 2 === 0 ? 0.945 : 0.76, a = ORD.indexOf(n) * Math.PI / 10, e = 0.17; g.fly = { t: 0, x: Math.sin(a) * r + gauss() * e, y: Math.cos(a) * r + gauss() * e }; if (foe) foe.swing = 0.34; } };
    g.cam = v => { const s = drunk * 0.8, t = g.t; v.cam.position.set(bx + 37, D.z + 1.5 + Math.sin(t * 0.9) * (0.4 + s), by + Math.cos(t * 0.7) * (0.6 + s)); v.cam.lookAt(bx, D.z, by); return 36; };
    g.hud = (x, W, H, o) => { const { text, F, UI, small } = o, s = small ? 0.72 : 1; x.fillStyle = 'rgba(16,30,24,.9)'; o.box(x, W / 2 - 432 * s, 26, 210 * s, 122 * s, 10); x.fill(); x.lineWidth = 5; x.strokeStyle = '#7a5230'; x.stroke(); const X = W / 2 - 414 * s; text(x, 'DEZZIE', X, 26 + 36 * s, g.mine ? '#ffd84a' : '#ddd', F(25 * s), 'left', 3); text(x, String(g.me), X + 172 * s, 26 + 36 * s, '#fff', F(30 * s), 'right', 3); text(x, 'MICKEY', X, 26 + 74 * s, g.mine ? '#ddd' : '#ffd84a', F(25 * s), 'left', 3); text(x, String(g.foe), X + 172 * s, 26 + 74 * s, '#fff', F(30 * s), 'right', 3); text(x, stake ? `€${stake} on it` : 'for the craic', X, 26 + 106 * s, '#cfe0d4', UI(15 * s, 'bold '), 'left', 3);
      if (g.last) text(x, g.last, W / 2 + 215 * s, 26 + 46 * s, g.last === 'BUST!' || g.last === 'MISSED' ? '#ff9a8a' : '#ffd84a', F(38 * s), 'center', 6); text(x, '● '.repeat(3 - Math.min(3, g.n)) || ' ', W / 2 + 215 * s, 26 + 84 * s, '#fff', UI(20 * s), 'center', 3);
      if (g.mine && !g.fly && g.n < 3 && g.wait <= 0) { const [a, b] = swing(), p = world(bx + 0.5, D.z + b * D.r, by - a * D.r); if (p) { x.strokeStyle = '#000'; x.lineWidth = 6; for (let k = 0; k < 2; k++) { x.beginPath(); x.arc(p[0], p[1], 15, 0, 7); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { x.moveTo(p[0] + i * 9, p[1] + j * 9); x.lineTo(p[0] + i * 24, p[1] + j * 24); } x.stroke(); x.strokeStyle = '#ffe060'; x.lineWidth = 2.5; } } text(x, o.fill(o.touch ? 'Drag to steady yer hand, USE to throw' : 'Steady yer hand, then {press} (or click) to throw'), W / 2, H - 30, '#ffe9a0', UI(16, 'bold '), 'center', 4); } else if (!g.mine) text(x, 'Mickey\'s throwin\'...', W / 2, H - 30, '#ffe9a0', UI(16, 'bold '), 'center', 4); quitX(g, x, W, H, o); };
  }
  function startArm(foe, stake) {
    const K = cur, g = { kind: 'arm', stake, v: 0, t: 0, grit: 0.22 + stake / 900 }; game = g; R.menu.close(); const tx = K.ox + 62, ty = K.oy + 58; R.foot.x = R.me.x = tx - 17; R.foot.y = R.me.y = ty; foe.x = tx + 17; foe.y = ty; foe.z = sits() ? 0 : 0; say(foe, 'Whenever ye\'re ready. I\'m ready since 1971.');
    g.act = () => { if (g.t < 1.6) return; g.v += 0.07 + drunk * 0.008; g.kick = 1; if (Math.random() < 0.3) R.synth({ type: 'sawtooth', f0: 95, f1: 80, t: 0.1, g: 0.07 }); };
    arms.visible = true; arms.position.set(tx, 12, ty);
    g.update = dt => { g.t += dt; arms.lean.rotation.x = clamp(g.v, -1, 1) * 1.15 + Math.sin(g.t * 23) * 0.02 * (g.t > 1.6); g.kick = Math.max(0, (g.kick || 0) - dt * 6); R.me.face = 0; R.me.wait = foe.wait = 1; foe.face = Math.PI; R.me.pose = foe.pose = sits() ? 'sit' : undefined; if (g.t < 1.6) return; g.v -= (g.grit + 0.17 * Math.sin(g.t * 1.9) + Math.min(0.08, g.t * 0.005)) * dt; if (!R.me.say && g.v < -0.4) R.me.say = { text: pick(['Hnnnng!', 'Me shoulder!', 'It\'s the damp!']), t: 1.2 }; if (!foe.say && g.v > 0.4) say(foe, pick(['What in the...', 'He\'s cheatin\'! He\'s STRONG!', 'I\'d a sore elbow!']), 1.4); if (Math.abs(g.v) >= 1) { const w = g.v > 0; if (w) slotv().arm++; R.keep(); sfx('thud', { g: 1 }); say(foe, w ? 'Best of three.' : 'Tell yer friends. If ye\'ve any.'); over(w, stake, w ? 'YE FLATTENED HIM!' : 'YER ARM\'S FLATTENED', w ? stake ? `+€${stake} and a free sit down` : 'Seventy-four years old and arms like cables' : 'The whole pub seen it'); } };
    g.cam = v => { v.cam.position.set(tx + Math.sin(g.t * 0.4) * 6, 37, ty + 47); v.cam.lookAt(tx, 20, ty); return 44; };
    g.hud = (x, W, H, o) => { const { text, F, UI } = o, w = Math.min(460, W - 60), X = W / 2 - w / 2, Y = H * 0.17; x.fillStyle = 'rgba(0,0,0,.65)'; o.box(x, X - 6, Y - 6, w + 12, 36, 10); x.fill(); x.fillStyle = '#c23a2a'; x.fillRect(X, Y, w, 24); x.fillStyle = '#4fae52'; x.fillRect(X, Y, w * clamp((g.v + 1) / 2, 0, 1), 24); x.fillStyle = '#fff'; x.fillRect(X + w * clamp((g.v + 1) / 2, 0, 1) - 3, Y - 5, 6, 34); text(x, 'DEZZIE', X, Y - 14, '#8fe08a', F(24), 'left', 4); text(x, 'BIG EAMON', X + w, Y - 14, '#ff9a8a', F(24), 'right', 4); text(x, g.t < 1.6 ? `${Math.ceil(1.6 - g.t) > 1 ? 'READY...' : 'STEADY...'}` : o.fill('{press}! {press}! {press}!'), W / 2, Y + 74 + g.kick * 3, '#ffd84a', F(34 + g.kick * 6), 'center', 6); quitX(g, x, W, H, o); };
  }
  const NICK = { 1: 'GARDA STAR', 2: 'WEE DUCK', 3: 'CUP O\' TEA', 4: 'KNOCK AT THE DOOR', 5: 'MAN ALIVE', 6: 'HALF A DOZEN EGGS', 7: 'LUCKY FOR SOME', 8: 'GARDEN GATE', 9: 'DOCTOR\'S ORDERS', 10: 'PENSION\'S GONE AGAIN', 11: 'LEGS', 12: 'A DOZEN SCONES', 13: 'DEZZIE\'S LUCK', 14: 'RED PETROL', 15: 'YOUNG AND KEEN', 16: 'NEVER BEEN TO DERRY', 17: 'DANCIN\' QUEEN', 18: 'COMIN\' OF AGE', 19: 'GOODBYE TEENS', 20: 'ONE SCORE', 21: 'KEY OF THE POLO', 22: 'TWO WEE DUCKS', 23: 'THE LORD\'S MY SHEPHERD', 24: 'TWO DOZEN', 25: 'DUCK AND DIVE', 26: 'BED AND BREAKFAST', 27: 'GATEWAY TO RAPHOE', 28: 'OVERWEIGHT', 29: 'RISE AND SHINE', 30: 'DIRTY GERTIE' };
  const call = n => { called = n; board.write(String(n), NICK[n]); const c = cur.here.find(p => p.home.c.caller); say(c, `${NICK[n]}, ${n}!`, 2); R.synth({ type: 'sine', f0: 880, t: 0.14, g: 0.07 }); R.synth({ type: 'sine', f0: 1175, t: 0.2, g: 0.07, at: 0.13 }); };
  function startBingo() {
    const nums = []; while (nums.length < 6) { const n = 1 + Math.floor(Math.random() * 30); if (!nums.includes(n)) nums.push(n); } nums.sort((a, b) => a - b); const seat = cur.here.find(p => p.home.c.fight), g = { kind: 'bingo', nums, hit: new Set(), done: new Set(), t: 0, n: 0, next: 2.2, rival: 19 + Math.floor(Math.random() * 6), miss: 0, note: 'Eyes down...' }; game = g; R.menu.close(); called = null; board.write('EYES DOWN', 'FOR A FULL HOUSE');
    R.foot.x = R.me.x = cur.ox - 90; R.foot.y = R.me.y = cur.oy + (sits() ? 47 : 60); R.me.face = -HR;
    g.act = () => { if (!called || g.used === g.n) return; g.used = g.n; if (nums.includes(called) && !g.hit.has(called)) { g.hit.add(called); g.note = 'DABBED!'; sfx('ok'); R.synth({ noise: true, f0: 900, f1: 300, t: 0.08, g: 0.3 }); if (g.hit.size === 6) { over(true, 25, 'HOUSE! HOUSE!!', 'Twenty-five euro, and the slightly smaller ham'); called = null; callT = 6; } } else { g.note = 'Ye dabbed the table!'; sfx('bump', { g: 0.5 }); say(seat, 'SHHH!'); } };
    g.update = dt => { g.t += dt; R.me.wait = 1; R.me.face = -HR; R.me.pose = sits() ? 'sit' : undefined; g.next -= dt; if (g.next > 0) return; if (called && nums.includes(called) && !g.hit.has(called)) { g.miss++; g.done.delete(called); g.note = `Ye missed ${called}! It'll come round again`; } g.next = Math.max(1.35, 2.2 - g.n * 0.035); g.n++; if (g.n > g.rival) { over(false, 0, '"HOUSE!"', 'Bridget got it. Bridget always gets it.'); say(seat, 'HOUSE! HOUSE! Read it and weep!'); called = null; callT = 6; return; }
      const left = nums.filter(n => !g.hit.has(n) && n !== called); let n; if (Math.random() < 0.44 && left.length) n = pick(left); else { do n = 1 + Math.floor(Math.random() * 30); while (g.done.has(n) || g.hit.has(n) || n === called); } g.done.add(n); if (g.done.size > 22) g.done.clear(); call(n); };
    g.cam = v => { v.cam.position.set(cur.ox - 84, 44, cur.oy + 92); v.cam.lookAt(cur.ox - 20, 26, cur.oy - 70); return 52; };
    g.hud = (x, W, H, o) => { const { text, F, UI } = o, s = o.small ? 0.7 : 1, w = 96 * s, X = W / 2 - w * 1.5, Y = H - 40 - w * 2 - (o.touch ? 40 : 0); x.fillStyle = '#fff'; o.box(x, X - 12, Y - 42 * s, w * 3 + 24, w * 2 + 54 * s, 12); x.fill(); x.lineWidth = 6; x.strokeStyle = '#8c1d62'; x.stroke(); x.textAlign = 'center'; x.fillStyle = '#8c1d62'; x.font = F(26 * s); x.fillText('FULL HOUSE €25', W / 2, Y - 14 * s); nums.forEach((n, i) => { const cx = X + (i % 3 + 0.5) * w, cy = Y + ((i / 3 | 0) + 0.5) * w; x.lineWidth = 2; x.strokeRect(cx - w / 2, cy - w / 2, w, w); x.fillStyle = '#222'; x.font = F(46 * s); x.fillText(n, cx, cy + 16 * s); if (g.hit.has(n)) { x.fillStyle = 'rgba(240,40,140,.6)'; x.beginPath(); x.arc(cx, cy, w * 0.38, 0, 7); x.fill(); } });
      if (called) { text(x, String(called), W / 2, H * 0.2, '#ffd84a', F(84 * s), 'center', 9); text(x, NICK[called], W / 2, H * 0.2 + 30 * s, '#fff', F(24 * s), 'center', 5); } text(x, g.note, W / 2, Y - 54 * s, '#ffe9a0', UI(16, 'bold '), 'center', 4); text(x, o.fill('{press}: dab it, if ye have it'), W / 2, H - 14, '#ffe9a0', UI(15, 'bold '), 'center', 4); quitX(g, x, W, H, o); };
  }

  // ---------------------------------------------------------------- the session: a jig older than anybody in it
  const N0 = { D: 293.66, E: 329.63, F: 369.99, G: 392, A: 440, B: 493.88, c: 523.25, d: 587.33, e: 659.26, f: 739.99, g: 783.99, a: 880, b: 987.77 };
  const JIG = 'BGG DGG|BGB dcB|cAA EAA|cAc edc|BGG DGG|BGB dcB|cBc Adc|BGG Gdc|BGG DGG|BGB dcB|cAA EAA|cAc edc|BGG DGG|BGB dcB|cBc Adc|BGG Gga|gdd Bdd|gdg bag|fdd Add|fdf agf|ecc Gcc|ece gfe|dBd cBA|BGG Gga|gdd Bdd|gdg bag|fdd Add|fdf agf|egf edc|Bcd efg|cBc Adc|BGG G  '.split('|');
  function session(dt) {
    const L = cur.here.filter(p => p.home.c.music && p.state === 'walk' && !p.scared); if (!L.length || hold) { tuneK = 0; tuneT = 2.5; return; } tuneT -= dt; if (tuneT > 0) return; const has = m => L.some(p => p.home.c.music === m), e = 0.137, bar = JIG[tuneK % JIG.length].replace(' ', ''); tuneT += e * 6; if (tuneT < 0) tuneT = e * 5; const g = game ? 0.5 : 1;
    [...bar].forEach((n, i) => { const f = N0[n]; if (!f) return; if (has('fiddle')) R.synth({ type: 'sawtooth', f0: f * 0.996, f1: f, t: i % 3 ? 0.15 : 0.23, g: 0.028 * g, at: i * e }); if (has('box')) { R.synth({ type: 'square', f0: f / 2, t: 0.16, g: 0.013 * g, at: i * e }); if (i % 3 === 0) R.synth({ type: 'triangle', f0: { c: 130.8, e: 130.8, A: 110, f: 146.8, d: 146.8 }[bar[0]] || 98, t: 0.32, g: 0.05 * g, at: i * e }); } if (has('drum')) R.synth({ noise: true, f0: i % 3 ? 210 : 130, f1: 70, t: i % 3 ? 0.05 : 0.12, g: (i % 3 ? 0.08 : 0.24) * g, at: i * e }); });
    tuneK++; if (tuneK % (JIG.length * 2) === 0) { tuneT = 7; sfx('cheer', { g: 0.25 }); }
  }

  // ---------------------------------------------------------------- each step
  function solid(p, r) {
    if (!cur || !(p.x > R.INSIDE)) return; const K = cur, w = K.w / 2 - r, h = K.d / 2 - r;
    for (const s of K.solids) { const X = p.x - K.ox - s.x, Y = p.y - K.oy - s.y; if (X > 110 || X < -110 || Y > 110 || Y < -110) continue; R.pushOut(p, K.ox + s.x, K.oy + s.y, s.hw, s.hh, s.a, r - 1.5); }
    p.x = clamp(p.x, K.ox - w, K.ox + w); p.y = clamp(p.y, K.oy - h, K.oy + h);
  }
  function wallsIn(p, K) { const w = K.w / 2 - 9, h = K.d / 2 - 9, x = p.x - K.ox, y = p.y - K.oy; if (Math.abs(x) > w) { p.x = K.ox + Math.sign(x) * w; p.vx = -(p.vx || 0) * 0.4; } if (Math.abs(y) > h) { p.y = K.oy + Math.sign(y) * h; p.vy = -(p.vy || 0) * 0.4; } }
  let swaying = false; const gl = document.getElementById('gl');
  function update(dt) {
    if (fade) { const f = fade, T = f.slow ? 0.9 : 0.26; f.t += dt; if (!f.done && f.t >= T) { f.done = true; f.mid(); } if (f.done && f.t >= T * 2.1) { fade = null; f.end?.(); } }
    if (drunk > 0) { drunk = Math.max(0, drunk - dt / 75); R.cam.yaw += Math.sin(R.t * 0.9) * drunk * 0.32 * dt + Math.sin(R.t * 2.3) * drunk * 0.16 * dt; }
    if (cur && !R.inside) { tidy(); return; } if (!cur) { near = atDoor(); return; }
    const K = cur, f = R.foot, me = R.me, s = staff[K.id]; if (me.state === 'fly') wallsIn(me, K); if (R.down) { spot = look = null; return; }
    // what's in front of him
    spot = look = null; let bd = 1e9; if (!fade && !game && me.state === 'walk') { for (const q of K.spots) { const d = Math.hypot(K.ox + q.x - f.x, K.oy + q.y - f.y); if (d < q.r && d < bd) { bd = d; spot = q; } } if (!spot) for (const q of K.looks) { const d = Math.hypot(K.ox + q.x - f.x, K.oy + q.y - f.y); if (d < q.r && d < bd) { bd = d; look = q; } } }
    if (me.pose === 'drink') { K.sup = (K.sup || 0) + dt; if (K.sup > 1.6 || f.speed > 5) { K.sup = 0; me.pose = undefined; } } else if (me.pose === 'sit' && !game) me.pose = undefined;
    // is he threatening anybody?
    if (s && K.till && !game && !fade) { if (s.hits && s.hits !== s.seen) threat(K, s); s.seen = s.hits || 0; if (s.state === 'fly' && s.was === 'walk') threat(K, s); s.was = s.state;
      if (armed()) { if (ctl.aim && facing(s, 165) || (ctl.fireHit || ctl.melee) && facing(s, 90, 0.8)) { K.aimT = (K.aimT || 0) + dt; if (K.aimT > 0.3 || ctl.fireHit || ctl.melee) threat(K, s); } else K.aimT = 0; } else if ((ctl.melee || ctl.fireHit) && facing(s, 66, 1)) { K.thump = R.t - (K.thumpAt || -9) < 3 ? (K.thump || 0) + 1 : 1; K.thumpAt = R.t; if (K.thump >= 2) threat(K, s); else say(s, 'HI! Mind the counter!'); } }
    if (hold) holding(dt); if (dog.on) dogDo(dt); if (burst) raid(dt); if (!cur) return;
    // the rest of them
    for (const p of K.here) {
      if (p.state === 'fly') { wallsIn(p, K); p.z = Math.min(p.z, K.h - 26); } if (p.state !== 'walk') { if (p.state === 'down') p.pose = undefined; p.fell = true; continue; } if (p.fell) { p.fell = false; if (p.task && --p.tough < 0) { p.task = null; p.scared = 9; say(p, 'All right! ALL RIGHT!'); } }
      if (p.say && p.say.t > 0 === false) p.say = null; if (p.task === 'fight') { if (!hold && !K.guards.some(g => !g.gone)) { p.task = null; continue; } p.pose = undefined; p.z = 0; p.up = 0; fighter(p, dt); continue; } if (p.swing > 0) p.swing -= dt;
      if (p.scared > 0) { p.scared -= dt; p.wait = 1; p.z = p.home.z; p.pose = 'cower'; p.up = 1; if (p.scared <= 0) { p.up = 0; rest(p); } continue; } if (game?.kind === 'arm' && p.home.c.name === 'Big Eamon') continue;
      const h = p.home; if (Math.hypot(p.x - h.x, p.y - h.y) > 3) { p.pose = undefined; p.z = 0; if (go(p, h.x, h.y, 46, dt)) { p.x = h.x; p.y = h.y; } } else { p.x = h.x; p.y = h.y; p.z = h.z; if (p.pose === undefined || p.pose === 'cower') rest(p); const d = dist(p, f); p.wait = 1; p.face = !h.c.sit && !h.c.music && d < 70 && !(hold && p === hold.p) ? Math.atan2(f.y - p.y, f.x - p.x) : h.a; if (p !== hold?.p) p.up = 0; if (h.c.item && sits() && p.pose !== 'cower') p.pose = (R.t * 0.13 + h.x) % 1 < 0.16 ? 'drink' : 'sit'; }
    }
    // talk, tunes, and numbers
    if (!hold && !burst?.on) { chatT -= dt; if (chatT <= 0) { chatT = rand(4.5, 8); const L = K.here.filter(p => p.state === 'walk' && !p.say && dist(p, f) < 130 && !p.home.c.caller); if (L.length) { const p = pick(L), l = p.home.c.lines || K.chat; p.li = ((p.li ?? Math.floor(Math.random() * l.length)) + 1) % l.length; say(p, l[p.li], 1.5 + l[p.li].length * 0.055); } } }
    if (K.id === 'pub') session(dt); if (K.id === 'bingo' && game?.kind !== 'bingo' && !hold && !R.busy()) { callT -= dt; if (callT <= 0) { callT = rand(5, 6.5); call(1 + Math.floor(Math.random() * 30)); } } if (game && ctl.fireHit) game.act(); if (game) game.update(dt);
  }
  function draw(dt) {
    const t = R.t, on = G.state === 'race' && cur && R.inside, cx = R.inside ? 0 : R.cam.x, cy = R.cam.y, dark = R.clock.dark || 0;
    for (const d of doors) { const q = Math.hypot(d.x - cx, d.y - cy), v = !on && q < 1700; if (d.g.visible !== v) d.g.visible = v; if (!v) continue; const o = isOpen(d.r); d.lit.visible = d.halo.visible = d.bulb.visible = d.pool.visible = o; d.dull.visible = !o; d.ring.visible = d.wedge.visible = o && q < 700; if (d.wedge.visible) { d.wedge.position.y = 43 + Math.sin(t * 3) * 1.6; d.wedge.rotation.y = t * 1.6; } }
    doors.glow.opacity = 0.34 + dark * 0.5; doors.pool.opacity = 0.2 + dark * 0.4 + 0.04 * Math.sin(t * 2.4); doors.ring.opacity = 0.45 + 0.25 * Math.sin(t * 3); doors.signs = 0;
    const tilt = drunk > 0.05 && G.state === 'race' && !E.CALM; if (tilt || swaying) { gl.style.transform = tilt ? `rotate(${(Math.sin(t * 0.8) * 2.6 * drunk).toFixed(2)}deg) translate(${(Math.sin(t * 1.3) * 9 * drunk).toFixed(1)}px,${(Math.cos(t * 1.05) * 7 * drunk).toFixed(1)}px) scale(${(1 + 0.09 * Math.min(1, drunk)).toFixed(3)})` : ''; swaying = tilt; }
    if (!on) { if (shade.visible) hideProps(); return; } const K = cur; shade.visible = true; let n = 0; const put = (x, y, k, z = 0) => { if (n < 18) shade.setMatrixAt(n++, M4.makeScale(k, 1, k).setPosition(x, 0.7 + z, y)); }; if (!R.me.gone) put(R.foot.x, R.foot.y, R.me.state === 'walk' ? 1 : 1.3); for (const p of K.here) if (!p.gone) put(p.x, p.y, p.state === 'walk' ? 1 : 1.3, p.z > 5 && p.home.c.z ? p.z : 0); for (const p of K.guards) if (!p.gone) put(p.x, p.y, 1); if (dog.visible) put(dog.position.x, dog.position.z, 1.1); shade.count = n; shade.instanceMatrix.needsUpdate = true;
    marks3.forEach((m, i) => { const q = K.spots[i]; m.visible = !!q && !game && !(hold && !hold.over); if (m.visible) { m.position.set(K.ox + q.x, 0.9, K.oy + q.y); const k = 1 + 0.07 * Math.sin(t * 3 + i); m.scale.set(k, 1, k); m.material.opacity = q === spot ? 0.95 : 0.4 + 0.14 * Math.sin(t * 3 + i); } });
    if (fire.visible) fire.flames.forEach((m, i) => { m.scale.set(1, 0.75 + 0.3 * Math.sin(t * (7 + i * 1.7) + i * 2) + 0.15 * Math.sin(t * 19 + i), 1); m.rotation.x = Math.sin(t * 5 + i) * 0.12; });
    if (dog.visible) { dog.rotation.y = -(dog.ang || 0); dog.legs.forEach((l, i) => { l.rotation.z = Math.sin((dog.gait || 0) + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.7; }); dog.tail.rotation.x = Math.sin(t * 16) * 0.5; dog.head.rotation.z = Math.sin(t * 9) * 0.12; dog.position.y = Math.abs(Math.sin(dog.gait || 0)) * 1.4; }
    const c = K.here.find(p => p.task === 'fight' && !p.home.c.fight && p.state === 'walk'); pan.visible = !!c; if (c) { const hnd = R.moves?.hand?.(c), a = c.face || 0, sw = c.swing > 0 ? Math.sin((0.34 - c.swing) / 0.34 * Math.PI) : 0; if (hnd) pan.position.set(hnd.x, hnd.y - 1, hnd.z); else pan.position.set(c.x + Math.cos(a) * (7 + sw * 6) - Math.sin(a) * 5, 14 + sw * 6, c.y + Math.sin(a) * (7 + sw * 6) + Math.cos(a) * 5); pan.rotation.set(0, -a, -0.2 - sw * 1.4, 'YXZ'); }
  }
  // behind his shoulder as it is outdoors, but the walls are only painted on their insides: from out past one, it's a doll's house
  function camera(dt, v) {
    if (!cur || !R.inside) return false; const C = R.cam, K = cur, me = R.me; let fov;
    if (game) { fov = game.cam(v); C.init = false; }
    else {
      const px = me.x, py = me.y, gy = (me.z || 0) * 0.6; if (!C.init) { C.init = true; C.gx = px; C.gy = gy; C.gz = py; C.d = 92; } const k = Math.min(1, dt * 14); C.gx += (px - C.gx) * k; C.gz += (py - C.gz) * k; C.gy += (gy - C.gy) * Math.min(1, dt * 9);
      C.side = (C.side ?? 9) + (C.want.side - (C.side ?? 9)) * Math.min(1, dt * 10); C.fov = (C.fov ?? 62) + (C.want.fov - (C.fov ?? 62)) * Math.min(1, dt * 10); const cy = Math.cos(C.yaw), sy = Math.sin(C.yaw), p = Math.max(0.08, C.pitch), cp = Math.cos(p), sp = Math.sin(p), want = C.want.d + (C.want.d > 80 ? 8 : 0), lim = 46;
      let d = want; const X0 = C.gx - K.ox, Z0 = C.gz - K.oy, dx = -cy * cp, dz = -sy * cp; if (Math.abs(dx) > 1e-3) d = Math.min(d, ((dx > 0 ? K.w / 2 + lim : -K.w / 2 - lim) - X0) / dx); if (Math.abs(dz) > 1e-3) d = Math.min(d, ((dz > 0 ? K.d / 2 + lim : -K.d / 2 - lim) - Z0) / dz);
      C.d += (Math.max(20, d) - C.d) * Math.min(1, dt * (d < C.d ? 14 : 4)); const X = C.gx + dx * C.d - sy * C.side, Z = C.gz + dz * C.d + cy * C.side, Y = C.gy + 30 + sp * C.d; v.cam.position.set(X, Y, Z); v.cam.lookAt(C.gx + cy * 60 - sy * C.side, C.gy + 29 - Math.sin(C.pitch) * 40, C.gz + sy * 60 + cy * C.side); fov = C.fov;
    }
    const P = v.cam.position, x = P.x - K.ox, z = P.z - K.oy; for (const [n, o] of [['n', z > -K.d / 2 + 3], ['s', z < K.d / 2 - 3], ['e', x < K.w / 2 - 3], ['w', x > -K.w / 2 + 3]]) if (K.parts[n]) K.parts[n].visible = o; if (K.parts.top) K.parts.top.visible = P.y < K.h - 6;
    C.x = P.x; C.y = P.z; v.fov = fov + (v.h > v.w ? 14 : 0); v.cam.fov = v.fov; v.cam.aspect = v.w / v.h; v.cam.updateProjectionMatrix(); E.skyFollow(v.cam); E.placeSun(K.ox, K.oy, 950); return true;
  }
  function hud(x, W, H, o) {
    const { text, F, UI } = o; if (game) game.hud(x, W, H, o);
    if (hold && !hold.over) { const w = Math.min(320, W - 60), X = W / 2 - w / 2, Y = H * 0.2, h = hold; text(x, h.self ? h.stop ? 'GET IN BY THE TILL!' : 'FILLIN\' YER POCKETS' : h.stop ? armed() ? 'KEEP IT POINTED!' : 'SHOW THEM YE MEAN IT!' : 'STUFFIN\' THE BAG', W / 2, Y - 12, h.stop ? '#ff9a5a' : '#ffd84a', F(28), 'center', 5); x.fillStyle = 'rgba(0,0,0,.65)'; o.box(x, X - 4, Y - 4, w + 8, 24, 7); x.fill(); x.fillStyle = h.stop ? '#a8603a' : '#6fc86a'; x.fillRect(X, Y, w * h.bag, 16); text(x, `€${Math.round(h.take * h.bag)}`, W / 2, Y + 14, '#fff', UI(14, 'bold '), 'center', 3); }
    if (burst?.on && burst.grab > 0.1) { const w = 200, X = W / 2 - w / 2, Y = H * 0.6; text(x, 'RUN!', W / 2, Y - 8, '#ff6a5a', F(28), 'center', 5); x.fillStyle = 'rgba(0,0,0,.6)'; x.fillRect(X, Y, w, 10); x.fillStyle = '#6aa8ff'; x.fillRect(X, Y, w * clamp(burst.grab / 1.1, 0, 1), 10); }
    if (fade) { const T = fade.slow ? 0.9 : 0.26, a = fade.t < T ? fade.t / T : 1 - (fade.t - T) / (T * 1.1); x.globalAlpha = clamp(a, 0, 1); x.fillStyle = '#000'; x.fillRect(0, 0, W, H); x.globalAlpha = 1; }
  }
  function hint() {
    if (R.busy()) return null; if (!cur) return near ? isOpen(near.r) ? `{press}: go in. ${near.r.name}` : `Shut. Opens at ${oclock(near.r.hours[0])}` : null;
    if (hold && !hold.over) return null; if (spot) return `{press}: ${spot.label}`; if (byDoor()) return '{press}: back out to the street'; return look ? look.text : null;
  }
  function key(k) {
    if (game) { if (k === 'e' || k === ' ' || k === 'q' || k === 'h') { game.act(); return true; } if (k === 'x' || k === 'backspace') { quit(); return true; } return !/^(n|v|code:)/.test(k); }
    if (k === 'e' && !cur && near && !R.busy()) return use(); return false;   // (before the story gets a look in: he's standing at the door)
  }
  function pad(hit, down1) { if (game) { if (hit('gas') || down1(7)) game.act(); else if (hit('brake') || hit('yock')) quit(); return true; } if (!cur && near && !R.busy() && hit('gas')) return use(); return false; }
  const icons = doors.map(d => ({ x: d.sx, y: d.sy, col: '#ffe9b8', label: '', name: d.r.name, r: 20 })), few = [];
  function marks() { few.length = 0; if (!R.map) { const h = R.here(); for (const m of icons) if (Math.hypot(m.x - h.x, m.y - h.y) < 1100) few.push(m); return few; } return icons; }
  R.on('backUp', () => { tidy(); fade = null; drunk = 0; }); R.on('hour', () => { if (!cur) return; const n = R.clock.dark || 0; shop.viewMat.color.setRGB(1 - n * 0.93, 1 - n * 0.9, 1 - n * 0.8); });   // (what's out the window)
  return {
    ROOMS, enter, leave, staff, doors, pint, sway: k => { drunk = clamp(drunk + k, 0, 1.25); }, get drunk() { return drunk; }, get room() { return cur; }, get game() { return game; }, get called() { return called; }, get holdup() { return hold; }, get raid() { return burst; }, darts: startDarts, bingo: startBingo, empty,
    reset() { tidy(); fade = null; drunk = 0; for (const k in spent) delete spent[k]; dog.on = 0; }, people(make) { pool = KINDS.map(k => make(k)); return pool; }, busy: () => !!fade || !!game, sees: () => !!(burst && burst.on && cur && cur.guards.some(p => !p.gone && p.state === 'walk')),
    update, draw, camera, hud, hint, key, pad, use, marks, solid,
  };
}
