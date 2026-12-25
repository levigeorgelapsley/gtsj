// What other people have on their cars: their own number plates, L plates, a roof rack with something daft roped to it, a county flag, a sticker,
// a dog in the back. Two small meshes a car (plates and stickers; the big things), cut from one shared picture and shared by every car with the
// same shape and the same number out of 24, so there's never more than a handful of them. For game/carlook.js; only cars out on the road have any.

const LIFT = 0.7, COUNTY = ['DL', 'DL', 'DL', 'LK', 'TN', 'SO', 'DL', 'D', 'MO', 'DL', 'G', 'CN'];
// front plate x, y; back plate x, y; the roof's height and its two bars; the back window (x, y, how it leans); where a dog sits
const AT = {
  polo: { p: [34.32, 9, -34.3, 9], roof: [24.9, 4, -13, 9.4], win: [-25.4, 20.2, 0.42] }, micra: { p: [30.32, 8.9, -30.3, 8.7], roof: [26.6, 3, -11, 9], win: [-25, 20.4, 0.32] },
  estate: { p: [33.8, 8.2, -33.7, 10], roof: [25.5, 0, -19, 9], win: [-32, 19.4, 0.33], dog: [-24.6, 17.6, 3.6] }, jeep: { p: [32.3, 9.8, -32.3, 12], roof: [29.8, -1, -18, 9], win: [-30.9, 22, 0.26], dog: [-22.4, 21.4, -3.4] },
  saloon: { p: [34.3, 6.4, -33.5, 11.2], roof: [23.9, 1.6, -10, 8.8], win: [-20.6, 18.4, 0.72] }, pickup: { p: [36.4, 8.1, -36.7, 6.4], roof: null, win: null },
};

export function makeExtras(R) {
  const { THREE } = R, { PI } = Math; let mat = null; const cache = new Map();
  const W = 1024, cell = (x, y, w, h) => [x / W, 1 - (y + h) / W, (x + w) / W, 1 - y / W], plateAt = n => cell((n % 4) * 256 + 1, (n >> 2) * 56 + 1, 254, 54), WHITE = [1000 / W, 0.01, 1010 / W, 0.02], EL = cell(0, 700, 128, 128), STICK = [0, 1, 2, 3, 4, 5].map(k => cell((k % 3) * 340, 840 + (k > 2 ? 72 : 0), 336, 70)), FLAG = cell(140, 700, 190, 128), CHECK = cell(340, 700, 128, 128);
  function sheet() {
    const cv = document.createElement('canvas'); cv.width = cv.height = W; const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, W, W); x.textBaseline = 'middle'; x.textAlign = 'center';
    for (let n = 0; n < 48; n++) {   // the plates: the year, the county, whatever number came up
      const X = (n % 4) * 256, Y = (n >> 2) * 56, co = COUNTY[n % COUNTY.length], y = [131, 142, 151, 161, 171, 182, 191, 202, 211, 222, '06', '03', '99', '08', '10', '97'][(n * 7 + 3) % 16]; x.fillStyle = '#111'; x.fillRect(X, Y, 256, 56); x.fillStyle = '#f1f1ec'; x.fillRect(X + 3, Y + 3, 250, 50); x.fillStyle = '#0b3fa8'; x.fillRect(X + 3, Y + 3, 28, 50); x.fillStyle = '#ffd400'; x.beginPath(); x.arc(X + 17, Y + 17, 6, 0, 7); x.fill(); x.fillStyle = '#fff'; x.font = 'bold 13px Arial'; x.fillText('IRL', X + 17, Y + 42); x.fillStyle = '#15161a'; x.font = 'bold 39px Arial'; x.fillText(`${y}-${co}-${(n * 7919 + 1213) % 9000 + 100}`, X + 142, Y + 30, 210);
    }
    x.fillStyle = '#fff'; x.fillRect(0, 700, 128, 128); x.fillStyle = '#d3161c'; x.fillRect(34, 716, 24, 96); x.fillRect(34, 788, 62, 24);
    x.fillStyle = '#0c7a3c'; x.fillRect(140, 700, 95, 128); x.fillStyle = '#f2c21a'; x.fillRect(235, 700, 95, 128);   // green and gold
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = ['#8fa7c4', '#e6e2d6', '#c98f8a'][(i * 3 + j * 5 + (i & j)) % 3]; x.fillRect(340 + i * 16, 700 + j * 16, 16, 16); }
    [['LAGGAN BUSES', '#9c1d22', '#f4efe0', 480, 700, 500, 64, 50], ['LIFFORD (MAYBE)', '#101113', '#ffb52a', 480, 766, 250, 34, 27], ['BINGO BUS · MIND THE GRANNIES', '#f7d21c', '#15161a', 732, 766, 250, 62, 25]].forEach(([t, a, b, X, Y, w, h, s]) => { x.fillStyle = a; x.fillRect(X, Y, w, h); x.fillStyle = b; x.font = `bold ${s}px Arial`; x.fillText(t, X + w / 2, Y + h / 2 + 2, w - 14); });
    [['MY OTHER CAR IS A TRACTOR', '#f7d21c', '#15161a'], ['NO TOOLS LEFT IN THIS CAR (OR EVER)', '#15161a', '#fff'], ['UP THE PARISH', '#0c7a3c', '#f2c21a'], ['IF YE CAN READ THIS I\'M LOST', '#f4f4ee', '#b3161c'], ['I BRAKE FOR CHIPS', '#1c4fa0', '#fff'], ['FOR SALE €400 (WITH DOG €350)', '#f4f4ee', '#15161a']].forEach(([t, a, b], k) => { const X = (k % 3) * 340, Y = 840 + (k > 2 ? 72 : 0); x.fillStyle = a; x.fillRect(X, Y, 336, 70); x.fillStyle = b; x.font = 'bold 30px Arial'; x.fillText(t, X + 168, Y + 37, 318); });
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; mat = new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: 0.6, side: THREE.DoubleSide });
  }
  // a list of pieces into one geometry: [geometry, colour, place on the sheet or nothing]
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S = new THREE.Vector3(), at = (g, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => g.applyMatrix4(M.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), S.set(sx, sy, sz)));
  const box = (a, b, c) => new THREE.BoxGeometry(a, b, c), rod = (r, l, n = 7) => new THREE.CylinderGeometry(r, r, l, n), ball = (w = 10, h = 7) => new THREE.SphereGeometry(1, w, h), card = (w, h) => new THREE.PlaneGeometry(w, h);
  function join(L) {
    const p = [], n = [], u = [], c = [], C = new THREE.Color(); for (const [g0, col, uv = WHITE] of L) { const g = g0.index ? g0.toNonIndexed() : g0, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv; C.set(col); for (let i = 0; i < P.count; i++) { p.push(P.getX(i), P.getY(i) + LIFT, P.getZ(i)); n.push(N.getX(i), N.getY(i), N.getZ(i)); u.push(uv[0] + (uv[2] - uv[0]) * U.getX(i), uv[1] + (uv[3] - uv[1]) * U.getY(i)); c.push(C.r, C.g, C.b); } }
    const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', p, 3], ['normal', n, 3], ['uv', u, 2], ['color', c, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); return g;
  }
  const LOADS = {
    box: (L, y, a, b) => { const g = box(b - a + 13, 5.4, 11.6), P = g.attributes.position; for (let i = 0; i < P.count; i++) if (P.getY(i) > 0) { P.setX(i, P.getX(i) * (P.getX(i) > 0 ? 0.74 : 0.92)); P.setZ(i, P.getZ(i) * 0.86); } g.computeVertexNormals(); L.push([at(g, (a + b) / 2, y + 3.4, 1.6), '#24272c'], [at(box(b - a + 13.3, 0.5, 11.9), (a + b) / 2, y + 2, 1.6), '#5a5f66']); },
    kayak: (L, y, a, b) => { L.push([at(ball(16, 8), (a + b) / 2, y + 3, -2, 0, 0, 0, 27, 2.7, 3.9), '#f0701a'], [at(new THREE.TorusGeometry(1, 0.16, 5, 14), (a + b) / 2, y + 5.4, -2, PI / 2, 0, 0, 5, 2.6, 2), '#17181a'], [at(rod(0.35, 34, 5), (a + b) / 2, y + 1.4, 5, 0, 0, PI / 2), '#e8d21c'], [at(box(5, 0.4, 2.6), a - 12, y + 1.4, 5), '#17181a']); },
    ladder: (L, y, a, b) => { for (const k of [-1, 1]) L.push([at(box(b - a + 28, 1.3, 0.7), (a + b) / 2 - 3, y + 1.4, 3 + k * 3.3), '#c3c8cc']); for (let i = 0; i < 11; i++) L.push([at(rod(0.34, 6.6, 5), a - 14 + i * (b - a + 24) / 10, y + 1.4, 3, PI / 2), '#c3c8cc']); },
    bed: (L, y, a, b) => { L.push([at(box(30, 4, 19), (a + b) / 2 - 1, y + 2.6, 0, 0, 0.05, 0.03), '#fff', CHECK]); for (const x of [a - 1, b + 1]) L.push([at(box(0.5, 4.5, 19.8), x, y + 2.6, 0, 0, 0.05), '#2f6fd0']); },   // (tied on with blue rope, as is right)
    couch: (L, y, a, b) => { const m = (a + b) / 2, c = '#7a3a34'; L.push([at(box(9, 4, 21), m, y + 2.6, 0), c], [at(box(3, 9, 21), m - 5.6, y + 5, 0, 0, 0, 0.12), c], [at(box(10, 6.4, 3), m, y + 3.8, 10.6), '#8c463e'], [at(box(10, 6.4, 3), m, y + 3.8, -10.6), '#8c463e'], [at(box(8, 1.4, 9), m + 0.4, y + 5.2, 4.7), '#9a5248'], [at(box(8, 1.4, 9), m + 0.4, y + 5.2, -4.7), '#9a5248'], ...[-7, 7].map(z => [at(box(4, 0.4, 0.5), m - 5.8, y + 9.6, z, 0, 0, 0.12), '#2f6fd0']), ...[-7, 7].map(z => [at(box(0.3, 10.4, 0.5), m - 7.6, y + 4.8, z, 0, 0, 0.12), '#2f6fd0'])); },
  };
  const kinds = Object.keys(LOADS);
  function make(shape, n) {
    const A = AT[shape], P = [], B = [], p = A.p, r = q => ((n * 37 + q * 53 + shape.length * 11) % 100) / 100, pl = plateAt((n * 2 + shape.charCodeAt(1)) % 48); P.push([at(card(8.9, 1.94), p[0], p[1], 0, 0, PI / 2), '#fff', pl], [at(card(8.9, 1.94), p[2], p[3], 0, 0, -PI / 2), '#fff', pl]);
    if (r(1) < 0.13) P.push([at(card(3, 3), p[0] - (shape === 'saloon' ? 1.6 : 0.5), p[1] + 3, 7.6, -0.1, PI / 2), '#fff', EL], [at(card(3, 3), p[2], p[3] + 2.4, 7.4, 0, -PI / 2), '#fff', EL]);
    if (A.win && r(2) < 0.34) P.push([at(card(9, 1.9), A.win[0] - 0.6, A.win[1], -4.4, -A.win[2], -PI / 2), '#fff', STICK[n % 6]]);
    if (r(3) < 0.2 && A.roof) for (const k of [-1, 1]) B.push([at(rod(0.14, 7, 5), 0.6, A.roof[0] + 0.6, k * 11.6, k * 0.1), '#e8e8e4'], [at(card(5, 3.3), -2, A.roof[0] + 2.4, k * 12, 0, 0.12), '#fff', FLAG]);
    if (A.dog && r(4) < 0.45) { const [x, y, z] = A.dog, c = ['#2a2522', '#c49a5c', '#e9e4d8', '#6a4326'][n % 4], d = n % 4 === 0 ? '#efeae0' : c; B.push([at(ball(8, 6), x, y, z, 0, 0, 0.2, 3, 3.6, 2.2), c], [at(ball(9, 7), x - 1, y + 4, z, 0, 0, 0, 1.9, 1.8, 1.7), c], [at(ball(7, 5), x - 2.9, y + 3.6, z, 0, 0, 0, 1.4, 0.8, 0.9), d], [at(ball(5, 4), x - 4.2, y + 3.8, z, 0, 0, 0, 0.35, 0.35, 0.4), '#111'], [at(box(0.5, 0.25, 0.8), x - 3.6, y + 2.8, z), '#d8606a'], ...[-1, 1].map(k => [at(ball(6, 4), x - 0.6, y + 4.4, z + k * 1.7, k * 0.3, 0, 0, 0.8, 1.5, 0.4), c])); }
    if (A.roof && r(5) < 0.24) { const [y, b, a, w] = A.roof, L = kinds[(n + shape.length) % kinds.length]; for (const x of [a, b]) { B.push([at(box(1, 0.6, w * 2 + 2), x, y + 0.7, 0), '#1c1e21']); for (const k of [-1, 1]) B.push([at(box(1.2, 1.6, 0.9), x, y, k * (w + 0.6)), '#1c1e21']); } LOADS[L](B, y + 0.4, a, b); }
    return { flat: join(P), big: B.length ? join(B) : null };
  }
  // the bus has its name down the side, somewhere it's going, and who it's for
  const BUS = [cell(480, 700, 500, 64), cell(480, 766, 250, 34), cell(732, 766, 250, 62)]; let bus = null;
  const busBits = () => ({ flat: join([...[-1, 1].map(k => [at(card(44, 5.6), -8 + k * 3, 21.2, k * 18.5, 0, k > 0 ? 0 : PI), '#fff', BUS[0]]), [at(box(0.8, 6, 17), 61.2, 21.6, 0), '#17181b'], ...[0, 1, 2].map(k => [at(box(0.5, 0.6, 16.4), 61.7, 20 + k * 1.6, 0), '#c6cbd0']), [at(box(0.4, 0.5, 34), 60.9, 26.4, 0), '#9c1d22'], ...[-1, 1].map(k => [at(box(100, 0.5, 0.3), -4, 47.6, k * 17.5), '#9c1d22']), [at(card(24, 3.4), 56.4, 51.9, 0, -0.3, PI / 2), '#fff', BUS[1]], [at(card(19, 6.6), -61.7, 28.6, 0, 0, -PI / 2), '#fff', BUS[2]]]) });
  return function fit(c, v) {
    if (c.type === 'bus' && v.L && !c.dead) { if (!mat) sheet(); v.plates = new THREE.Mesh((bus ||= busBits()).flat, mat); v.L.add(v.plates); return; }   // its extras, on a car's new model
    if (!c.shape || !AT[c.shape] || c.dead || c.garda || !v.L) return; if (!mat) sheet(); const n = (c.look || 0) % 24, k = c.shape + n; let q = cache.get(k); if (!q) cache.set(k, q = make(c.shape, n));
    v.plates = new THREE.Mesh(q.flat, mat); v.L.add(v.plates); if (q.big) { v.extra = new THREE.Mesh(q.big, mat); v.extra.castShadow = true; v.L.add(v.extra); }
  };
}
