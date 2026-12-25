// What people are made of, up close: weaves, knits, tweed, leather, hair, skin, and the creases in all of it, as one stack of small tiling
// pictures (a texture array); and the paint and the wrinkles for faces, as masks, so every face can have its own colours. All of it worked
// out here when the game starts: nothing's downloaded. real/people.js puts it on them.

// the stack: red and green are which way the surface tips, blue is how deep in the dirt it is (0.5: neither), alpha how patchy the colour is
export const LAY = { FLAT: 0, SKIN: 1, KNIT: 2, WOOL: 3, TWEED: 4, DENIM: 5, SHELL: 6, COTTON: 7, LEATHER: 8, HAIR: 9, CURL: 10, CORD: 11, RUBBER: 12, CREASE: 13, DRAPE: 14, FLEECE: 15 };
const LN = 16, SZ = 256;
// how wide one tile of each is, in metres (turned into tiles a metre for the shader), and how rough the going is
export const TILE_M = [.2, .05, .055, .07, .05, .035, .3, .03, .07, .06, .07, .05, .2, .42, .5, .06], BUMP = [0, .5, 1.5, .8, .9, .8, .75, .5, .7, 1.3, 1.6, 1.3, .25, 1, 1, 1.1];

// tiling noise: a lattice that comes back round after n
const perm = new Uint8Array(512); { let s = 9176; const r = () => (s = s * 16807 % 2147483647) / 2147483647, p = Array.from({ length: 256 }, (_, i) => i); for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) perm[i] = p[i & 255]; }
const at = (x, y, k) => perm[(perm[(x + k * 57) & 255] + y) & 255] / 255;
function noise(x, y, nx, ny, k) {   // x, y in 0..1 over the tile, nx by ny cells
  x *= nx; y *= ny; const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = ((i % nx) + nx) % nx, b = ((j % ny) + ny) % ny, c = (a + 1) % nx, d = (b + 1) % ny;
  const p = at(a, b, k), q = at(c, b, k), r = at(a, d, k), s = at(c, d, k); return p + (q - p) * u + (r - p) * v + (p - q - r + s) * u * v;
}
const fbm = (x, y, nx, ny, k, o = 3) => { let v = 0, a = .5, t = 0; for (let i = 0; i < o; i++) { v += a * noise(x, y, nx << i, ny << i, k + i); t += a; a *= .5; } return v / t; };
const TAU = Math.PI * 2, frac = v => v - Math.floor(v), tri = v => Math.abs(frac(v) - .5) * 2, sm = (a, b, x) => { x = (x - a) / (b - a); x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); };

// heights (x round the body, y down it) and how patchy
const H = {
  1: (x, y) => .55 * fbm(x, y, 40, 40, 1, 2) + .35 * Math.pow(noise(x, y, 64, 64, 4), 3) + .2 * fbm(x, y, 9, 9, 2, 2),   // skin: pores
  2: (x, y) => { const c = x * 10, r = y * 13, f = frac(c) - .5, w = frac(r + Math.abs(f) * 1.1) - .5; return .8 * (1 - 3.2 * f * f) * (1 - 1.7 * w * w) + .12 * noise(x, y, 90, 90, 3); },   // stocking stitch: little Vs
  3: (x, y) => .5 * fbm(x, y, 24, 24, 5, 3) + .4 * noise(x, y, 90, 60, 6),
  4: (x, y) => { const c = Math.floor(x * 8), s = c & 1 ? 1 : -1; return .55 * tri(x * 16 + s * y * 20) + .3 * noise(x, y, 70, 70, 7) - .3 * sm(.42, .5, Math.abs(frac(x * 8) - .5)); },   // herringbone
  5: (x, y) => .6 * tri(x * 26 + y * 26) + .25 * noise(x, y, 80, 30, 8),
  6: (x, y) => { const a = fbm(x, y, 5, 5, 9, 2); return .5 * Math.abs(fbm(x + a * .12, y, 7, 6, 11, 3) - .5) * 2 + .06 * tri(x * 100); },   // nylon: crumpled a bit
  7: (x, y) => .3 * (Math.sin(x * TAU * 24) * Math.sin(y * TAU * 24) * .5 + .5) + .3 * noise(x, y, 40, 40, 12),
  8: (x, y) => { let d = 9; const n = 14; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const a = Math.floor(x * n) + i, b = Math.floor(y * n) + j, A = (a + n) % n, B = (b + n) % n; d = Math.min(d, Math.hypot(x * n - a - at(A, B, 13), y * n - b - at(A, B, 14))); } return .8 * (1 - d) + .2 * fbm(x, y, 6, 6, 15); },
  9: (x, y) => { const w = .05 * Math.sin(y * TAU) + .03 * noise(x, y, 6, 3, 16); return .55 * noise(x + w, y, 44, 2, 17) + .3 * noise(x + w, y, 110, 3, 18) + .3 * noise(x + w * 1.4, y, 13, 2, 19); },
  10: (x, y) => { const a = fbm(x, y, 5, 5, 20, 2) * 3, n = 7; let b = 0; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const p = Math.floor(x * n) + i, q = Math.floor(y * n) + j, A = (p + n) % n, B = (q + n) % n, dx = x * n - p - at(A, B, 21), dy = y * n - q - at(A, B, 22), r = Math.hypot(dx, dy); b = Math.max(b, (1 - r) * (.75 + .25 * Math.sin(r * 13 + Math.atan2(dy, dx) + a))); } return b; },
  11: (x, y) => .8 * Math.sqrt(Math.max(0, Math.sin(x * TAU * 14) * .5 + .5)) + .1 * noise(x, y, 50, 50, 23),
  12: (x, y) => .3 * fbm(x, y, 5, 5, 24, 2),
  15: (x, y) => .6 * fbm(x, y, 18, 18, 25, 3) + .3 * noise(x, y, 60, 60, 26),
};
// creases: pushed up at an elbow or the back of a knee (across), and hanging (down). Built out of strokes, each a soft ridge with a shadow
function strokes(down, n) {
  const a = new Float32Array(SZ * SZ); let q = down ? 311 : 97; const r = () => (q = q * 16807 % 2147483647) / 2147483647;
  for (let k = 0; k < n; k++) {
    const cx = r() * SZ, cy = r() * SZ, l = (down ? 60 + r() * 95 : 26 + r() * 52), w = down ? 6 + r() * 11 : 5 + r() * 8, g = (.5 + r() * .5) * (r() < .5 ? 1 : -1), t = down ? Math.PI / 2 + (r() - .5) * .34 : (r() - .5) * .9, bend = (r() - .5) * .5, c = Math.cos(t), s = Math.sin(t), R = Math.ceil(l + w * 3);
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const u = (i * c + j * s) / l; if (u < -1 || u > 1) continue; const v = (-i * s + j * c) - bend * l * u * u, d = v / w; if (d < -3 || d > 3) continue; a[(((cy + j) | 0) + SZ * 4) % SZ * SZ + (((cx + i) | 0) + SZ * 4) % SZ] += g * Math.exp(-d * d) * (1 - u * u) * (1 - u * u); }
  }
  return a;
}
export function clothStack(THREE, aniso) {
  const D = new Uint8Array(SZ * SZ * 4 * LN), h = new Float32Array(SZ * SZ);
  for (let L = 0; L < LN; L++) {
    const o = L * SZ * SZ * 4; if (L === LAY.FLAT) { for (let i = 0; i < SZ * SZ; i++) { D[o + i * 4] = D[o + i * 4 + 1] = D[o + i * 4 + 2] = D[o + i * 4 + 3] = 128; } continue; }
    if (L === LAY.CREASE || L === LAY.DRAPE) { h.set(strokes(L === LAY.DRAPE, L === LAY.DRAPE ? 26 : 34)); } else { const f = H[L]; for (let j = 0; j < SZ; j++) for (let i = 0; i < SZ; i++) h[j * SZ + i] = f(i / SZ, j / SZ); }
    let m = 0; for (let i = 0; i < SZ * SZ; i++) m += h[i]; m /= SZ * SZ; const big = L === LAY.CREASE || L === LAY.DRAPE, k = big ? 5.5 : 3.2, dk = big ? 60 : 105;
    for (let j = 0; j < SZ; j++) for (let i = 0; i < SZ; i++) {
      const q = o + (j * SZ + i) * 4, l = (i + SZ - 1) % SZ, r = (i + 1) % SZ, u = (j + SZ - 1) % SZ, d = (j + 1) % SZ, c = h[j * SZ + i], X = (h[j * SZ + l] - h[j * SZ + r]) * k, Y = (h[u * SZ + i] - h[d * SZ + i]) * k, n = Math.hypot(X, Y, 1);
      D[q] = 127.5 + 127.5 * X / n; D[q + 1] = 127.5 + 127.5 * Y / n; D[q + 2] = Math.max(0, Math.min(255, 128 + (c - m) * dk)); D[q + 3] = 255 * fbm(i / SZ, j / SZ, 4, 4, 40 + L, 3);
    }
  }
  const t = new THREE.DataArrayTexture(D, SZ, SZ, LN); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true; return t;
}

// ---------------------------------------------------------------- faces
// Painted flat: across is the angle round the head from the nose (FACE_A radians either way), up is the height over the chin (FACE_H metres).
// Layer 0: lips, eyebrows, lines that come with age, stubble. Layer 1: blush, what's always dark (nostrils, the corners of things), freckles
// and age spots, five o'clock on the scalp. Layer 2: the lines again, as bumps.
export const FACE_A = 1.7, FACE_H = .24, FZ = 512;
export function facePaint(THREE, doc = document) {
  const c = doc.createElement('canvas'); c.width = c.height = FZ; const x = c.getContext('2d', { willReadFrequently: true }), D = new Uint8Array(FZ * FZ * 4 * 3), PX = FZ / (2 * FACE_A), PY = FZ / FACE_H, X = a => FZ / 2 - a * PX, Yy = h => FZ - h * PY;
  let q = 4411; const r = () => (q = q * 16807 % 2147483647) / 2147483647;
  const mask = (layer, ch, fn) => { x.globalAlpha = 1; x.filter = 'none'; x.fillStyle = '#000'; x.fillRect(0, 0, FZ, FZ); x.strokeStyle = x.fillStyle = '#fff'; x.lineCap = 'round'; fn(); const d = x.getImageData(0, 0, FZ, FZ).data, o = layer * FZ * FZ * 4 + ch; for (let j = 0; j < FZ; j++) for (let i = 0; i < FZ; i++) D[o + ((FZ - 1 - j) * FZ + i) * 4] = d[(j * FZ + i) * 4]; };
  const curve = (w, a, ...p) => { x.globalAlpha = a; x.lineWidth = w; x.beginPath(); x.moveTo(X(p[0]), Yy(p[1])); if (p.length === 4) x.lineTo(X(p[2]), Yy(p[3])); else if (p.length === 6) x.quadraticCurveTo(X(p[2]), Yy(p[3]), X(p[4]), Yy(p[5])); else x.bezierCurveTo(X(p[2]), Yy(p[3]), X(p[4]), Yy(p[5]), X(p[6]), Yy(p[7])); x.stroke(); };
  const soft = (a, h, ra, rh, k) => { x.globalAlpha = 1; x.save(); x.translate(X(a), Yy(h)); x.scale(ra * PX, rh * PY); const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, `rgba(255,255,255,${k})`); g.addColorStop(.5, `rgba(255,255,255,${k * .55})`); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(-1, -1, 2, 2); x.restore(); x.fillStyle = '#fff'; };
  mask(0, 0, () => {   // lips: a bow on the top one
    x.filter = 'blur(1.6px)'; x.beginPath(); x.moveTo(X(-.33), Yy(.0503)); x.bezierCurveTo(X(-.2), Yy(.056), X(-.1), Yy(.0605), X(-.05), Yy(.0597)); x.quadraticCurveTo(X(0), Yy(.0575), X(.05), Yy(.0597)); x.bezierCurveTo(X(.1), Yy(.0605), X(.2), Yy(.056), X(.33), Yy(.0503)); x.bezierCurveTo(X(.22), Yy(.0425), X(.1), Yy(.0393), X(0), Yy(.0393)); x.bezierCurveTo(X(-.1), Yy(.0393), X(-.22), Yy(.0425), X(-.33), Yy(.0503)); x.fill();
  });
  mask(0, 1, () => { for (const s of [-1, 1]) for (let k = 0; k < 150; k++) { const u = r(), a = .17 + .5 * u, h = .1365 + .0075 * Math.sin(u * 2.3) - .004 * u + (r() - .5) * .0062 * (1 - .65 * u), l = .05 + .04 * r(); curve(1.6 + r(), .5 + .5 * r(), s * a, h, s * (a + l), h + (.0035 - .006 * u) * (1 + r() * .4)); } });
  const lines = (w, k) => {
    for (const s of [-1, 1]) {
      curve(w * 1.5, .6 * k, s * .22, .084, s * .4, .07, s * .43, .046); curve(w, .6 * k, s * .36, .043, s * .44, .032, s * .4, .02);   // nose to mouth, mouth to chin
      for (let j = 0; j < 4; j++) curve(w * .8, .55 * k, s * .7, .118 - j * .0035, s * .8, .119 - (j - 1.3) * .006, s * (.92 + .03 * (j % 2)), .12 - (j - 1.2) * .0095);   // crow's feet
      curve(w * 1.1, .7 * k, s * .2, .11, s * .42, .0985, s * .64, .112); curve(w * .8, .45 * k, s * .24, .106, s * .42, .0925, s * .62, .103);   // bags
      curve(w, .6 * k, s * .045, .131, s * .07, .137, s * .05, .146); for (let j = 0; j < 3; j++) curve(w * .7, .13 * k, s * (.75 + j * .07), .075 - j * .004, s * (.8 + j * .07), .055, s * (.72 + j * .08), .03);
    }
    for (let j = 0; j < 4; j++) { const h = .15 + j * .0085, a = .5 - .05 * (j % 2); curve(w, .62 * k, -a, h - .002, -a * .4, h + .004, a * .3, h - .002, a, h + .001); }
    for (let j = -4; j <= 4; j++) curve(w * .6, .3 * k, j * .055, .062, j * .058, .067, j * .06, .071);
  };
  mask(0, 2, () => { x.filter = 'blur(1px)'; lines(2.6, 1); });
  mask(0, 3, () => {   // where a beard would be
    for (const s of [-1, 1]) { soft(s * .7, .035, .75, .045, .9); soft(s * .3, .012, .6, .035, .9); soft(s * 1.05, .06, .3, .05, .6); } soft(0, .067, .3, .012, .8); soft(0, .02, .5, .025, .8);
    const g = x.getImageData(0, 0, FZ, FZ), d = g.data; for (let j = 0; j < FZ; j++) for (let i = 0; i < FZ; i++) { const k = (j * FZ + i) * 4, a = Math.abs((i / FZ - .5) * 2 * FACE_A), h = (1 - j / FZ) * FACE_H, lip = Math.max(0, 1 - Math.hypot(a / .34, (h - .05) / .0105)); d[k] = Math.max(0, d[k] * (.35 + .65 * r()) * (1 - Math.min(1, lip * 4)) * (h > .072 && a < .5 ? 0 : 1)); } x.filter = 'none'; x.putImageData(g, 0, 0);
  });
  mask(1, 0, () => { for (const s of [-1, 1]) { soft(s * .68, .082, .36, .024, .85); soft(s * 1.55, .11, .16, .04, .6); } soft(0, .086, .2, .012, .7); soft(0, .014, .24, .012, .4); });
  mask(1, 1, () => { x.filter = 'blur(1.5px)'; for (const s of [-1, 1]) { soft(s * .085, .0765, .075, .0042, 1); soft(s * .19, .083, .045, .005, .5); soft(s * .34, .05, .05, .004, .75); soft(s * .17, .1165, .05, .005, .55); soft(s * .42, .131, .3, .006, .4); } curve(2, .85, -.31, .0502, 0, .0497, .31, .0502); soft(0, .0345, .2, .004, .4); });
  mask(1, 2, () => { for (let k = 0; k < 260; k++) { const a = (r() - .5) * 1.7, h = .072 + r() * .035 + (r() < .3 ? r() * .06 : 0); x.globalAlpha = .25 + .6 * r(); x.beginPath(); x.arc(X(a), Yy(h), .8 + r() * 1.3, 0, 7); x.fill(); } });
  mask(1, 3, () => { for (let k = 0; k < 9000; k++) { x.globalAlpha = .3 + .7 * r(); x.fillRect(r() * FZ, r() * FZ * .5, 1.3, 1.6); } });
  { x.filter = 'none'; x.globalAlpha = 1; x.fillStyle = '#000'; x.fillRect(0, 0, FZ, FZ); x.strokeStyle = '#fff'; x.filter = 'blur(3.4px)'; lines(5, .85); const d = x.getImageData(0, 0, FZ, FZ).data, o = 2 * FZ * FZ * 4, g = (i, j) => d[(Math.max(0, Math.min(FZ - 1, j)) * FZ + Math.max(0, Math.min(FZ - 1, i))) * 4] / 255; x.filter = 'none';
    for (let j = 0; j < FZ; j++) for (let i = 0; i < FZ; i++) { const a = (g(i + 1, j) - g(i - 1, j)) * 4, b = (g(i, j - 1) - g(i, j + 1)) * 4, n = Math.hypot(a, b, 1), k = o + ((FZ - 1 - j) * FZ + i) * 4; D[k] = 127.5 + 127.5 * a / n; D[k + 1] = 127.5 + 127.5 * b / n; D[k + 2] = D[k + 3] = 128; } }
  const t = new THREE.DataArrayTexture(D, FZ, FZ, 3); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
