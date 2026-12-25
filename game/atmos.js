// What makes the air look like air, for every tier: a few pictures of the whole parish from above, made once in code, that any shader can look
// things up in for the price of one or two texture reads.
// How high the ground is there's one picture of for the whole map. The rest are of a window ten thousand units across that goes about with him.
//   tLand   how high the ground is
//   tMap    R: street lamps' light on the ground (house walls stop it), G: light out of the windows, B: out of shop and pub fronts, A: how built-up it is
//   tFar    how high the shade reaches at each spot, worked out from tLand and the heights of houses and trees, a strip of it each frame
//   tNoise  noise that tiles (clouds and their shade on the ground, foam, flames); tWave: a tile of open water
// With those: corners and the feet of walls are darker, every lamp in the parish lights its own bit of road however many there are, the shade of
// houses, trees and hills reaches out to the haze, clouds drag theirs over the fields, and mist lies on the Foyle of a morning.
// And the grade: the last touch of colour and contrast, by the hour and the weather, on everything after the haze.
// game/weather.js calls all of this; game/conditions.js has the hours. uGx, thirteen vectors every shader sees:
//   0 where the pictures lie; 1 strength of corners, lamps, cloud shade, far shade; 2 cloud: offset x z, from, to; 3 mist: how thick, 1 / how deep; windows, shops
//   4-7 two passing lights (a blast, a fire, a shot): x y z 1/reach², colour; 8, 9 the grade: tint of the darks, contrast; tint of the lights, colour; 10 where tFar lies; 11 the tier, the clouds; 12 the middle of the window
export const NG = 13;
export const GRADE = `vec3 gxGrade(vec3 c) { c = clamp(c, 0.0, 1.0); c = mix(c, c * c * (3.0 - 2.0 * c), uGx[8].w); float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); return max(mix(vec3(l), c, 1.0 + uGx[9].w), 0.0) * (1.0 + mix(uGx[8].rgb, uGx[9].rgb, smoothstep(0.02, 0.7, l))); }`;
export const FXLIGHT = 'vec3 gxFx(vec4 L, vec3 c, vec3 P, vec3 N) { vec3 d = L.xyz - P; float d2 = dot(d, d), f = max(1.0 - d2 * L.w, 0.0); return c * f * f * (0.3 + 0.7 * max(dot(N, d) * inversesqrt(d2 + 1.0), 0.0)); }';

export function makeAtmos({ THREE, renderer, world, hash, groundH }) {
  const G = new Float32Array(NG * 4), { TH, TNX, TNY, TX0, TY0, TG } = world, LW = TNX * TG, LH = TNY * TG, X0 = TX0 - TG / 2, Z0 = TY0 - TG / 2; G.set([X0, Z0, 1 / LW, 1 / LH]);
  const hf = THREE.DataUtils.toHalfFloat, MN = world.small ? 1024 : 2048, TILE = 1280, WN = 8, NODECK = -9000, clamp = (v, a, b) => v < a ? a : v > b ? b : v, ss = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
  // (three copies a material's textures as it copies its uniforms, and these have to stay the one thing: so it isn't told what they are)
  const shared = t => { t.isTexture = false; return t; };
  const tex = (d, w, h, f, type, o = {}) => { const t = new THREE.DataTexture(d, w, h, f, type); t.magFilter = t.minFilter = THREE.LinearFilter; t.unpackAlignment = 1; Object.assign(t, o); t.needsUpdate = true; return shared(t); };

  const land = new Uint16Array(TNX * TNY); for (let i = 0; i < land.length; i++) land[i] = hf(TH[i]); const tLand = tex(land, TNX, TNY, THREE.RedFormat, THREE.HalfFloatType, { unpackAlignment: 2 });
  const tNoise = noiseTex(), tWave = waveTex(), gx = { value: G }, uniforms = { tLand: { value: tLand }, tMap: { value: null }, tFar: { value: null }, tNoise: { value: tNoise }, tTop: { value: null } };

  // ---------------------------------------------------------------- noise and waves
  function noiseTex() {   // R: billowy, for the bodies of clouds; G: finer and rounder; B: fine; A: grain
    const n = 256, d = new Uint8Array(n * n * 4), perm = (x, y, p, s) => hash(((x % p) + p) % p + s * 57, ((y % p) + p) % p + s * 131), F = new Float32Array(n * n * 3);
    const vn = (x, y, p, s) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, a = f * f * f * (f * (f * 6 - 15) + 10), b = g * g * g * (g * (g * 6 - 15) + 10), dot = (q, r) => { const t = perm(i + q, j + r, p, s) * 6.2832; return Math.cos(t) * (f - q) + Math.sin(t) * (g - r); }; const u = dot(0, 0), v = dot(1, 0), w = dot(0, 1), z = dot(1, 1); return (u + (v - u) * a) * (1 - b) + (w + (z - w) * a) * b; };
    const fb = (x, y, p, oct, s, fold) => { let v = 0, a = 0.5; for (let k = 0; k < oct; k++) { const q = vn(x * p / n, y * p / n, p, s + k); v += a * (fold ? 0.3 - Math.abs(q) * 1.6 : q); p *= 2; a *= 0.5; } return v; };
    for (let y = 0, k = 0; y < n; y++) for (let x = 0; x < n; x++) { F[k++] = fb(x, y, 4, 6, 1) + 0.35 * fb(x, y, 8, 4, 9, true); F[k++] = fb(x, y, 8, 5, 21, true); F[k++] = fb(x, y, 16, 4, 33); }
    for (let c = 0; c < 3; c++) { let m = 0, q = 0; for (let i = c; i < F.length; i += 3) m += F[i]; m /= n * n; for (let i = c; i < F.length; i += 3) q += (F[i] - m) ** 2; q = Math.sqrt(q / n / n); for (let i = c, k = c; i < F.length; i += 3, k += 4) d[k] = clamp(0.5 + (F[i] - m) / q * 0.17, 0, 1) * 255; }
    for (let k = 3, i = 0; k < d.length; k += 4, i++) d[k] = hash(i % n, 77 + (i / n | 0)) * 255;
    return tex(d, n, n, THREE.RGBAFormat, THREE.UnsignedByteType, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 4 });
  }
  function waveTex() {   // slope x, slope z, height: a sum of waves that each fit the tile a whole number of times
    const n = 256, d = new Uint8Array(n * n * 4), W = []; let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
    for (let k = 0; k < 40; k++) { const a = rnd() * 6.283, f = 1.5 + Math.pow(rnd(), 1.4) * 17, i = Math.round(Math.cos(a) * f), j = Math.round(Math.sin(a) * f); if (i || j) W.push([i, j, rnd() * 6.283, 1 / Math.pow(Math.hypot(i, j), 1.1)]); }
    const A = W.reduce((s, w) => s + w[3] * w[3] / 2, 0) ** 0.5, S = 0.022 / A; let q = 0; const sn = new Float32Array(n + 1), cs = new Float32Array(n + 1); for (let i = 0; i <= n; i++) { sn[i] = Math.sin(i / n * 6.28318); cs[i] = Math.cos(i / n * 6.28318); }
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let h = 0, sx = 0, sy = 0; for (const [i, j, p, a] of W) { const e = ((i * x + j * y) % n + n) % n, P = Math.sin(p), Q = Math.cos(p), s = sn[e] * Q + cs[e] * P, c = (cs[e] * Q - sn[e] * P) * a; h += s * a; sx += i * c; sy += j * c; } d[q++] = clamp(127.5 + sx * S * 255, 0, 255); d[q++] = clamp(127.5 + sy * S * 255, 0, 255); d[q++] = clamp(127.5 + h / A * 44, 0, 255); d[q++] = 255; }
    return tex(d, n, n, THREE.RGBAFormat, THREE.UnsignedByteType, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 4 });
  }

  // ---------------------------------------------------------------- the country round him from above: a window ten thousand units across that goes where he goes
  // tMap and tTop are drawn by the graphics chip, a tile at a time, out of what's kept here by tile (houses, trees, hedges, bridges, lamps, lit windows, each lot with
  // an owner, so a chunk of country can take its own away again). The pictures wrap round: a tile that comes into reach takes the place of the one that has gone out of
  // it at the other side, and nothing else moves. Shaders read them with gxWin, which has them gone by 4200 off, so no edge is ever seen.
  const RES = MN / WN, OWN = new Map(), BIN = new Map(), dirty = new Set(), slot = new Int32Array(WN * WN).fill(-1), tk = (i, j) => (i + 4096) * 8192 + j + 4096; let done = false, drawn = 0;
  const tall = b => b.prop ? Math.min(60, (b.top ?? 20) - (b.base ?? 0) > 0 && b.top !== undefined && b.base !== undefined ? b.top - b.base : 14) : b.church ? 130 : b.shed ? 48 : b.levels > 1 ? 24 + Math.min(3, b.levels) * 34 : 56;
  // what it's all kept as: ten numbers for a box or a round thing (x z, cos sin, half its length and width, round?, how built-up, height, deck)
  const thick = v => Math.tanh(1.2 * v / 41);   // (a thin thing blurred is a faint thing)
  function rec(own, i, j) { const k = tk(i, j); let o = OWN.get(own); if (!o) OWN.set(own, o = new Map()); let r = o.get(k); if (!r) { o.set(k, r = { A: [], M: [], l: [], w: [] }); let b = BIN.get(k); if (!b) BIN.set(k, b = new Map()); b.set(own, r); } dirty.add(k); return r; }
  const each = (own, x, z, r, f) => { for (let i = Math.floor((x - r) / TILE), I = Math.floor((x + r) / TILE); i <= I; i++) for (let j = Math.floor((z - r) / TILE), J = Math.floor((z + r) / TILE); j <= J; j++) f(rec(own, i, j)); };
  function store(own, { hedges = [], trees = [], blds = [], decks = [], lamps = [], wins = [] }) {   // wins: [x, y (height), z, nx, nz, across, shop]
    for (const h of hedges) { const dx = h.bx - h.ax, dy = h.by - h.ay, L = Math.hypot(dx, dy) || 1, x = (h.ax + h.bx) / 2, z = (h.ay + h.by) / 2; each(own, x, z, L / 2 + 60, r => r.M.push(x, z, dx / L, dy / L, L / 2, 8, 0, 0.59 * thick(12), 22, NODECK)); }
    for (const t of trees) each(own, t.x, t.y, t.r + 56, r => r.M.push(t.x, t.y, 1, 0, t.r * 0.9, t.r * 0.9, 1, 0.59 * thick(t.r) ** 1.5, Math.min(150, t.r * 2.6), NODECK));
    for (const b of blds) { if (b.span) continue; const thin = b.prop && Math.min(b.w, b.h) < 14, k = thin ? 0 : (b.low ? 0.5 : 1) * thick(Math.min(b.w, b.h) / 2); each(own, b.x, b.y, Math.hypot(b.w, b.h) / 2 + 56, r => r.A.push(b.x, b.y, Math.cos(b.a || 0), Math.sin(b.a || 0), b.w / 2, b.h / 2, 0, k, b.low ? 0 : tall(b), NODECK)); }
    for (const d of decks) each(own, d.x, d.y, Math.hypot(d.l, d.w) / 2 + 56, r => r.M.push(d.x, d.y, Math.cos(d.a), Math.sin(d.a), d.l / 2, d.w / 2, 0, d.dark ?? 0.7, 0, d.z));   // (z: how high the deck is, from the sea)
    for (const l of lamps) each(own, l.x, l.z, l.r || 300, r => r.l.push(l));
    for (const w of wins) { const up = w[1] - groundH(w[0], w[2]); if (up < 62) { const D = w[6] ? 150 : 74 + up * 0.7; each(own, w[0] + w[3] * D / 2, w[2] + w[4] * D / 2, D * 0.9 + w[5], r => r.w.push(w[0], w[2], w[3], w[4], Math.max(16, w[5]) * (w[6] ? 1.5 : 1.25) * 0.6, D, w[6] ? 0.95 : 0.8 / (1 + up * 0.03), w[6] ? 2 : 1)); } }
  }
  function drop(own) { const o = OWN.get(own); if (!o) return; OWN.delete(own); for (const k of o.keys()) { const b = BIN.get(k); b.delete(own); if (!b.size) BIN.delete(k); dirty.add(k); } }
  // a lamp's round of light, as far as the first wall in every direction: 64 distances, worked out the first time it's wanted
  const RAYS = 64, RC = new Float32Array(RAYS + 1), RS = new Float32Array(RAYS + 1); for (let i = 0; i <= RAYS; i++) { RC[i] = Math.cos(i / RAYS * 6.283185); RS[i] = Math.sin(i / RAYS * 6.283185); }
  function round(l) {
    const R = l.r || 300, d = new Float32Array(RAYS).fill(R), seen = new Set(), n = Math.ceil(R / 256); l.fan = d;
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) for (const b of world.near(l.x + i * 256, l.z + j * 256)) {
      if (seen.has(b)) continue; seen.add(b); if (b.low || b.span || b.prop && Math.min(b.w, b.h) < 14 || tall(b) < 41) continue; const dx = b.x - l.x, dz = b.y - l.z, D = Math.hypot(dx, dz), br = Math.hypot(b.w, b.h) / 2; if (D > R + br) continue;
      const c = Math.cos(b.a || 0), s = Math.sin(b.a || 0), ox = -(dx * c + dz * s), oz = -(-dx * s + dz * c), w = b.w / 2, h = b.h / 2; if (Math.abs(ox) < w && Math.abs(oz) < h) continue;
      const a0 = Math.atan2(dz, dx) / 6.283185 * RAYS, sp = D > br ? Math.ceil(Math.asin(br / D) / 6.283185 * RAYS) + 1 : RAYS / 2; for (let q = Math.floor(a0 - sp); q <= a0 + sp; q++) {
        const e = ((q % RAYS) + RAYS) % RAYS, vx = RC[e] * c + RS[e] * s, vz = -RC[e] * s + RS[e] * c, ix = 1 / (Math.abs(vx) < 1e-6 ? 1e-6 : vx), iz = 1 / (Math.abs(vz) < 1e-6 ? 1e-6 : vz), x0 = (-w - ox) * ix, x1 = (w - ox) * ix, z0 = (-h - oz) * iz, z1 = (h - oz) * iz, t = Math.max(Math.min(x0, x1), Math.min(z0, z1)); if (t > 0 && t < Math.min(Math.max(x0, x1), Math.max(z0, z1)) && t + 7 < d[e]) d[e] = t + 7; }
    }
    return d;
  }
  const target = f => { const t = new THREE.WebGLRenderTarget(MN, MN, { format: f, type: THREE.UnsignedByteType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: false }); t.scissorTest = true; shared(t.texture); return t; }, rMap = target(THREE.RGBAFormat), rTop = target(THREE.RGFormat), tMap = rMap.texture, tTop = rTop.texture;
  uniforms.tMap.value = tMap; uniforms.tTop.value = tTop;
  const uT = { value: new THREE.Vector4() }, ST = 10, blend = (e, a) => ({ depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor, blendEquation: e, blendEquationAlpha: a });
  const BV = grow => `attribute vec4 aP, aQ; attribute vec2 aT; uniform vec4 uT; varying vec2 vL, vH, vW; varying vec4 vK; void main() { vH = aQ.xy; vec2 l = position.xy * (aQ.xy + ${grow}); vL = l; vW = aP.xy + vec2(l.x * aP.z - l.y * aP.w, l.x * aP.w + l.y * aP.z); vK = vec4(aQ.zw, aT); gl_Position = vec4((vW - uT.xy) * uT.z * 2.0 - 1.0, 0.0, 1.0); }`, SD = 'varying vec2 vL, vH, vW; varying vec4 vK; float sd() { if (vK.x > 0.5) return length(vL) - vH.x; vec2 q = abs(vL) - vH; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0); }\n';
  const topMat = new THREE.ShaderMaterial({ ...blend(THREE.MaxEquation, THREE.MaxEquation), side: THREE.DoubleSide, uniforms: { uT, tLand: { value: tLand } }, vertexShader: BV('0.0'), fragmentShader: SD + `uniform sampler2D tLand; void main() { if (vK.x > 0.5 && sd() > 0.0) discard; gl_FragColor = vec4(vK.z / 306.0, vK.w > ${NODECK + 1}.0 ? (vK.w - texture2D(tLand, (vW - vec2(${X0.toFixed(1)}, ${Z0.toFixed(1)})) * vec2(${1 / LW}, ${1 / LH})).r) / 306.0 : 0.0, 0.0, 1.0); }` });
  const occMat = a => new THREE.ShaderMaterial({ ...blend(THREE.AddEquation, a), side: THREE.DoubleSide, uniforms: { uT }, vertexShader: BV('54.0'), fragmentShader: SD + 'void main() { gl_FragColor = vec4(0.0, 0.0, 0.0, vK.y * (1.0 - smoothstep(-52.0, 52.0, sd()))); }' });
  const boxes = cap => { const g = new THREE.InstancedBufferGeometry(), b = new THREE.InstancedInterleavedBuffer(new Float32Array(cap * ST), ST).setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aP', new THREE.InterleavedBufferAttribute(b, 4, 0)); g.setAttribute('aQ', new THREE.InterleavedBufferAttribute(b, 4, 4)); g.setAttribute('aT', new THREE.InterleavedBufferAttribute(b, 2, 8)); return { g, b, cap, n: 0 }; }, gA = boxes(1400), gM = boxes(3000);
  const LCAP = 24000, gl = new THREE.InterleavedBuffer(new Float32Array(LCAP * 6), 6).setUsage(THREE.DynamicDrawUsage), gL = new THREE.BufferGeometry(); gL.setAttribute('position', new THREE.InterleavedBufferAttribute(gl, 3, 0)); gL.setAttribute('aV', new THREE.InterleavedBufferAttribute(gl, 3, 3));
  const litMat = new THREE.ShaderMaterial({ ...blend(THREE.AddEquation, THREE.MaxEquation), side: THREE.DoubleSide, uniforms: { uT }, vertexShader: 'attribute vec3 aV; uniform vec4 uT; varying vec4 vK; void main() { vK = vec4(position.z, aV); gl_Position = vec4((position.xy - uT.xy) * uT.z * 2.0 - 1.0, 0.0, 1.0); }', fragmentShader: 'varying vec4 vK; void main() { float s = pow(max(1.0 - dot(vK.xy, vK.xy), 0.0), 2.6) * vK.z; gl_FragColor = vec4(vK.w < 0.5 ? s : 0.0, abs(vK.w - 1.0) < 0.5 ? s : 0.0, vK.w > 1.5 ? s : 0.0, 0.0); }' });
  const sTop = new THREE.Scene(), sMap = new THREE.Scene(), wcam = new THREE.OrthographicCamera(), clr = new THREE.Color(); { const m = (s, g, k, o) => { const q = new THREE.Mesh(g, k); q.frustumCulled = false; q.renderOrder = o; s.add(q); }; m(sTop, gA.g, topMat, 0); m(sTop, gM.g, topMat, 1); m(sMap, gA.g, occMat(THREE.AddEquation), 0); m(sMap, gM.g, occMat(THREE.MaxEquation), 1); m(sMap, gL, litMat, 2); sTop.matrixWorldAutoUpdate = sMap.matrixWorldAutoUpdate = false; }
  function tile(i, j) {   // one of them drawn
    const k = tk(i, j), b = BIN.get(k), s = ((j % WN) + WN) % WN * WN + ((i % WN) + WN) % WN; slot[s] = k; dirty.delete(k); drawn++; let v = 0; gA.n = gM.n = 0; const V = gl.array;
    if (b) for (const r of b.values()) {
      for (const [q, l] of [[gA, r.A], [gM, r.M]]) { const n = Math.min(l.length / ST, q.cap - q.n); for (let e = 0, o = q.n * ST; e < n * ST; e++) q.b.array[o + e] = l[e]; q.n += n; }
      for (const l of r.l) { if (v + RAYS * 3 > LCAP) break; const R = l.r || 300, d = l.fan || round(l), K = l.k || 0.72; for (let e = 0; e < RAYS; e++) { const f = (e + 1) % RAYS, p = d[e], q = d[f]; let o = v * 6; V[o] = l.x; V[o + 1] = l.z; V[o + 2] = V[o + 3] = 0; V[o + 6] = l.x + RC[e] * p; V[o + 7] = l.z + RS[e] * p; V[o + 8] = RC[e] * p / R; V[o + 9] = RS[e] * p / R; V[o + 12] = l.x + RC[f] * q; V[o + 13] = l.z + RS[f] * q; V[o + 14] = RC[f] * q / R; V[o + 15] = RS[f] * q / R; for (let c = 0; c < 3; c++, o += 6) { V[o + 4] = K; V[o + 5] = 0; } v += 3; } }
      for (let e = 0, l = r.w; e < l.length; e += 8) { if (v + 6 > LCAP) break; const [x, z, nx, nz, h, D, K, ch] = [l[e], l[e + 1], l[e + 2], l[e + 3], l[e + 4], l[e + 5], l[e + 6], l[e + 7]], H = h + D * 0.62; for (const [a, c] of [[-4, -h], [-4, h], [D, H], [-4, -h], [D, H], [D, -H]]) { const o = v++ * 6; V[o] = x + nx * a - nz * c; V[o + 1] = z + nz * a + nx * c; V[o + 2] = a / D; V[o + 3] = c / D / 0.95; V[o + 4] = K; V[o + 5] = ch; } }
    }
    for (const [q, n] of [[gA.b, gA.n * ST], [gM.b, gM.n * ST], [gl, v * 6]]) if (n) { q.clearUpdateRanges(); q.addUpdateRange(0, n); q.needsUpdate = true; } gA.g.instanceCount = gA.n; gM.g.instanceCount = gM.n; gL.setDrawRange(0, v); sTop.children[0].visible = sMap.children[0].visible = gA.n > 0; sTop.children[1].visible = sMap.children[1].visible = gM.n > 0; sMap.children[2].visible = v > 0;
    uT.value.set(i * TILE, j * TILE, 1 / TILE, 0); const X = s % WN * RES, Y = (s / WN | 0) * RES; for (const [t, sc] of [[rTop, sTop], [rMap, sMap]]) { t.viewport.set(X, Y, RES, RES); t.scissor.set(X, Y, RES, RES); renderer.setRenderTarget(t); renderer.clear(true, false, false); renderer.render(sc, wcam); }
  }
  // once a frame: whatever has come into reach, or been built or taken away, the nearest first. All of what's round him at once if he has been put down somewhere new
  function follow(x, z) {
    if (!done) return; G[48] = x; G[49] = z; let a = null, da = 1e9, b = null, db = 1e9, n = 0, near = null;
    for (let i = Math.floor((x - 4470) / TILE), I = Math.floor((x + 4470) / TILE); i <= I; i++) for (let j = Math.floor((z - 4470) / TILE), J = Math.floor((z + 4470) / TILE); j <= J; j++) {
      const k = tk(i, j), old = slot[((j % WN) + WN) % WN * WN + ((i % WN) + WN) % WN] !== k; if (!old && !dirty.has(k)) continue; n++; const d = Math.max(i * TILE - x, x - i * TILE - TILE, j * TILE - z, z - j * TILE - TILE, 0) + (old ? 0 : 900); if (old && d < 1500) (near ||= []).push([i, j]); if (d < da) { b = a; db = da; a = [i, j]; da = d; } else if (d < db) { b = [i, j]; db = d; } }
    if (!n) { if (dirty.size > 400) dirty.clear(); return; } const was = renderer.getRenderTarget(), auto = renderer.autoClear, al = renderer.getClearAlpha(); renderer.getClearColor(clr); renderer.setClearColor(0, 0); renderer.autoClear = false;
    if (near) for (const [i, j] of near) tile(i, j); else { tile(...a); if (b && n > 5) tile(...b); }
    renderer.setRenderTarget(was); renderer.setClearColor(clr, al); renderer.autoClear = auto;
  }
  function bake(lamps, wins) {   // the world is built: what's there for good
    if (done) return; done = true; store('all', { hedges: world.hedges, trees: world.trees, blds: world.buildings, decks: [...(world.decks || []).map(d => ({ x: d.x, y: d.y, a: d.a, l: d.l, w: d.w, z: d.z })), ...(world.bridges?.() || [])], lamps, wins });
  }

  // ---------------------------------------------------------------- the far shade: how high the dark reaches at each spot round him, drawn again a strip at a time as the sun goes round
  const FN = 1024, FE = 8400, STRIPS = 24; let strip = 0, fill = false, skip = 0; const far = [0, 1].map(() => { const t = new THREE.WebGLRenderTarget(FN, FN, { type: THREE.HalfFloatType, format: THREE.RGFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); shared(t.texture); return t; }), fc = { x: 0, z: 0, X: 1e9, Z: 1e9 }, fdir = new THREE.Vector3(0, 1, 0);
  const fq = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: { tLand: { value: tLand }, tTop: { value: tTop }, uB: { value: new THREE.Vector4() }, uC: { value: new THREE.Vector4() }, uW: { value: new THREE.Vector2() }, uS: { value: new THREE.Vector3() } },
    vertexShader: 'varying vec2 vU; void main() { vU = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `varying vec2 vU; uniform sampler2D tLand, tTop; uniform vec4 uB, uC; uniform vec2 uW; uniform vec3 uS;
      void main() { vec2 p = uC.xy + vU * uC.z, s = uS.xy; float t = 13.0, m = -2000.0, at = 0.0; for (int i = 0; i < 40; i++) { vec2 q = p + s * t, w = abs(q - uW); float h = textureLod(tLand, (q - uB.xy) * uB.zw, 0.0).r - t * uS.z; if (max(w.x, w.y) < 4200.0) h += textureLod(tTop, q / 10240.0, 0.0).r * 306.0; if (h > m) { m = h; at = t; } t = t * 1.085 + 6.0; } gl_FragColor = vec4(m, at, 0.0, 1.0); }` })), fcopy = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: { t: { value: far[0].texture } }, vertexShader: fq.material.vertexShader, fragmentShader: 'varying vec2 vU; uniform sampler2D t; void main() { gl_FragColor = texture2D(t, vU); }' }), fs = new THREE.Scene(), fcam = new THREE.OrthographicCamera(); fq.frustumCulled = false; const fmarch = fq.material; fs.add(fq); fs.matrixWorldAutoUpdate = false;
  uniforms.tFar.value = far[1].texture;
  function farShade(x, z, dir, ex = x, ez = z) {   // once a frame. ex, ez: where the eye is, which is what the window goes by
    if (!done) return; fmarch.uniforms.uW.value.set(ex, ez);
    const u = fmarch.uniforms, all = Math.hypot(x - fc.X, z - fc.Z) > 1500 || !fill || dir.dot(fdir) < 0.9; if (all) strip = 0; else if (G[44] < 1 && (skip = (skip + 1) % 4)) return;   // (low takes its time over it)
    if (strip === 0) { const T = FE / FN * 8; fc.x = Math.round(x / T) * T; fc.z = Math.round(z / T) * T; fdir.copy(dir); const l = Math.hypot(dir.x, dir.z) || 1e-3; u.uB.value.set(X0, Z0, 1 / LW, 1 / LH); u.uC.value.set(fc.x - FE / 2, fc.z - FE / 2, FE, 0); u.uS.value.set(dir.x / l, dir.z / l, dir.y / l); }
    fq.material = fmarch; const t = far[0], auto = renderer.autoClear, was = renderer.getRenderTarget(), h = all ? FN : Math.ceil(FN / STRIPS); renderer.autoClear = false; t.scissorTest = true; t.scissor.set(0, strip * h, FN, h); renderer.setRenderTarget(t); renderer.render(fs, fcam);
    if (all || ++strip >= STRIPS) { strip = 0; fill = true; fq.material = fcopy; renderer.setRenderTarget(far[1]); renderer.render(fs, fcam); fc.X = fc.x; fc.Z = fc.z; G[40] = fc.x - FE / 2; G[41] = fc.z - FE / 2; G[42] = 1 / FE; G[43] = 1; }   // (finished: over to the one the world reads)
    renderer.setRenderTarget(was); renderer.autoClear = auto;
  }

  // ---------------------------------------------------------------- the shaders' part
  const PARS = `uniform sampler2D tLand, tMap, tFar, tNoise, tTop;\n#define gxWin(t, p) (textureLod(t, (p) * 9.765625e-5, 0.0) * gxNear(p))\nfloat gxNear(vec2 p) { vec2 d = abs(p - uGx[12].xy); return 1.0 - smoothstep(3500.0, 4200.0, max(d.x, d.y)); }\n${FXLIGHT}\nfloat gxSun = 1.0; float gxCap(float v) { return 0.5 * v / (0.5 + v); }\n`;
  // the sky as water mirrors it, clouds and all (goes after the wet's own numbers)
  const MIRROR = `
  vec3 gxSky(vec3 d) { float y = max(d.y, 0.0); vec3 c = mix(mix(uWSky[0], uWSky[1], smoothstep(0.0, 0.16, y)), uAir[4].rgb, smoothstep(0.12, 0.85, y)); vec2 p = d.xz / (y + 0.11) * 1.75 + vec2(1.0, 0.4) * uGx[11].w * 2.0;
    float n = texture2D(tNoise, p * 0.052, 1.0).r * 0.62 + texture2D(tNoise, p * 0.171 + 0.37, 1.0).r * 0.29 + 0.045, cl = smoothstep(uGx[11].y, uGx[11].y + mix(0.13, 0.26, uGx[11].z), n) * smoothstep(0.0, 0.1, y); return mix(c, uWSky[2] * (0.78 - 0.3 * uGx[11].z), cl * 0.9) + uWet.w * vec3(0.5, 0.55, 0.7); }`;
  // after the sun and the sky have been added up, before any lamps. wxP: where it is, wxNw: which way it faces
  const LIGHT = `
  vec2 gxU = (wxP.xz - uGx[0].xy) * uGx[0].zw; float gxH = wxP.y - textureLod(tLand, gxU, 0.0).r; vec4 gxM = gxWin(tMap, wxP.xz + wxNw.xz * 24.0);
  { float up = max(wxNw.y, 0.0), h = max(gxH, 0.0), ao = gxM.a * 0.8 * exp(-h / 38.0) + (1.0 - up) * 0.34 * exp(-h / 8.0) + max(-wxNw.y, 0.0) * 0.34; ao = min(ao * uGx[1].x, 0.78);
    vec3 a3 = pow(vec3(1.0 - ao), vec3(1.0, 1.05, 1.12)); float sh = 1.0;
    if (uGx[1].w > 0.0) {   // the far shade, where the shadow map doesn't reach
      float w = 1.0;
      #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
        vec3 q = abs(vDirectionalShadowCoord[0].xyz - 0.5); w = receiveShadow ? smoothstep(0.44, 0.495, max(q.x, max(q.y, q.z - 0.02))) : 1.0;
      #endif
      vec2 f = (wxP.xz - uGx[10].xy) * uGx[10].z; vec2 e = abs(f - 0.5); if (w > 0.0 && max(e.x, e.y) < 0.5) { vec2 s = textureLod(tFar, f, 0.0).rg; sh = 1.0 - w * uGx[1].w * (1.0 - smoothstep(-3.0 - s.y * 0.02, 4.0 + s.y * 0.05, wxP.y - s.x)) * (1.0 - smoothstep(0.44, 0.5, max(e.x, e.y))); }
    }
    if (uGx[1].z > 0.0) { vec2 c = (wxP.xz + uGx[2].xy) / 7200.0; sh *= 1.0 - uGx[1].z * smoothstep(uGx[2].z, uGx[2].w, texture2D(tNoise, c).r * 0.75 + texture2D(tNoise, c * 3.7).r * 0.25); }
    gxSun = sh; reflectedLight.indirectDiffuse *= a3; reflectedLight.directDiffuse *= sh * (1.0 - ao * 0.4); reflectedLight.directSpecular *= sh; reflectedLight.indirectSpecular *= 1.0 - ao;
  }`;
  const LAMPS = `
  if (uGx[1].y > 0.0) { float dk = gxWin(tTop, wxP.xz).g * 306.0, lh = dk > 0.0 ? mix(gxH, abs(gxH - dk), smoothstep(-26.0, -4.0, gxH - dk)) : gxH, up = 0.36 + 0.64 * max(wxNw.y, 0.0), wl = 1.0 - max(wxNw.y, 0.0), lr = (gxM.r * gxM.r * 2.9 + gxM.r * 0.45) * uGx[1].y * up * (1.0 - smoothstep(34.0, 104.0, lh)); lr /= 1.0 + 1.1 * wl * lr;   // (lh: up from the road, on a bridge too. A wall right beside one keeps its own colour)
    reflectedLight.directDiffuse += diffuseColor.rgb * (mix(vec3(1.0, 0.53, 0.19), vec3(0.95, 0.57, 0.27), wl) * lr
    + vec3(1.0, 0.6, 0.27) * gxM.g * uGx[3].z * up * (1.0 - smoothstep(6.0, 64.0, lh)) + vec3(1.0, 0.74, 0.45) * gxM.b * uGx[3].w * up * (1.0 - smoothstep(14.0, 84.0, lh))); }
  if (uGx[5].w > 0.0) reflectedLight.directDiffuse += diffuseColor.rgb * gxFx(uGx[4], uGx[5].rgb, wxP, wxNw);
  if (uGx[7].w > 0.0) reflectedLight.directDiffuse += diffuseColor.rgb * gxFx(uGx[6], uGx[7].rgb, wxP, wxNw);`;
  // the haze: mist that lies in the low ground, thicker the lower it is
  const MIST = `
    if (uGx[3].x > 0.0) { float y0 = cameraPosition.y * uGx[3].y, y1 = vGxY * uGx[3].y, dy = y1 - y0, k = abs(dy) < 0.02 ? exp(-y0) : (exp(-y0) - exp(-y1)) / dy; fogFactor = 1.0 - (1.0 - fogFactor) * exp(-min(k, 3.0) * vFogDepth * uGx[3].x); }`;
  function chunks(C) {
    C.common += `\nuniform vec4 uGx[${NG}];\n`; C.fog_pars_vertex = '#ifdef USE_FOG\nvarying float vGxY;\n#endif\n' + C.fog_pars_vertex; C.fog_vertex += '\n#ifdef USE_FOG\n vGxY = cameraPosition.y + dot(viewMatrix[1].xyz, mvPosition.xyz);\n#endif\n';
    C.fog_pars_fragment = `#ifdef USE_FOG\nvarying float vGxY;\n#endif\n${GRADE}\n` + C.fog_pars_fragment; C.fog_fragment = C.fog_fragment.replace('gl_FragColor.rgb = mix(', MIST + '\n gl_FragColor.rgb = mix(') + '\n#ifdef TONE_MAPPING\n gl_FragColor.rgb = gxGrade(gl_FragColor.rgb);\n#endif\n';
  }

  // ---------------------------------------------------------------- the sky: two layers of cloud with light through them, small stars, the same moon
  const SKY = `
  uniform vec3 uTop, uMid, uHor, uGround, uSun, uGlow, uCl0, uCl1, uMoon; uniform vec3 uSunDir, uSunAt, uMoonAt; uniform float uTime, uClouds, uStars, uFlash, uMist; uniform vec2 uCover, uDrift; uniform sampler2D tNoise; uniform vec4 uGx[${NG}];
  varying vec3 vDir;
  #define SKYQ 1
  ${GRADE}
  float h3(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
  float cld(vec2 p) { return texture2D(tNoise, p * 0.052).r * 0.58 + texture2D(tNoise, p * 0.171 + 0.37).r * 0.27 + texture2D(tNoise, p * 0.53 + 0.11).g * 0.11 + texture2D(tNoise, p * 1.7).g * 0.04; }
  void main() {
    vec3 d = normalize(vDir); float y = d.y;
    vec3 c = y > 0.0 ? mix(uHor, uMid, smoothstep(0.0, 0.16, y)) : mix(uHor, uGround, smoothstep(0.0, -0.08, y)); c = mix(c, uTop, smoothstep(0.12, 0.85, y));
    float sd = max(dot(d, uSunAt), 0.0), md = max(dot(d, uMoonAt), 0.0), over = 1.0 - smoothstep(0.2, 0.42, uCover.x);
    c = mix(c, uGlow, pow(sd, 3.0) * 0.9 * exp(-max(y, 0.0) * 5.0)); c += uSun * (pow(sd, 32.0) * 0.25 + pow(sd, 4.0) * 0.06); vec3 disc = uSun * (pow(sd, 2600.0) * 14.0 + pow(sd, 700.0) * 2.5);
    #if SKYQ > 1
    disc = uSun * (smoothstep(0.99955, 0.99985, sd) * 26.0 + pow(sd, 900.0) * 5.0);
    #endif
    if (uStars > 0.01 && uClouds > 0.5 && y > 0.0) {   // stars, most of them faint, and the Milky Way if you squint
      vec3 g = d * 210.0, id = floor(g), f = fract(g) - 0.5; float r = h3(id), m = h3(id + 7.0), s = smoothstep(0.1 + 0.2 * m * m * m, 0.0, length(f - (vec3(h3(id + 1.0), h3(id + 2.0), h3(id + 4.0)) - 0.5) * 0.5)) * step(0.972, r), band = exp(-pow(dot(d, normalize(vec3(0.45, 0.5, -0.74))) * 3.6, 2.0));
      c += uStars * (s * (0.25 + 2.6 * m * m * m) * (0.75 + 0.25 * sin(uTime * (2.0 + 5.0 * m) + r * 900.0)) * mix(vec3(0.72, 0.84, 1.0), vec3(1.0, 0.84, 0.66), h3(id + 3.0)) + band * vec3(0.035, 0.04, 0.062) * smoothstep(0.3, 0.8, texture2D(tNoise, d.xz * 0.7 + d.y * 0.3).r)) * smoothstep(0.02, 0.3, y);
    }
    if (uMoon.b > 0.001 && uClouds > 0.5 && md > 0.9) {   // the moon, with its seas
      vec3 mu = normalize(cross(uMoonAt, vec3(0.0, 1.0, 0.0))), mv = cross(mu, uMoonAt); vec2 q = vec2(dot(d, mu), dot(d, mv)) / 0.03; float l = length(q);
      c = mix(c, vec3(1.5, 1.52, 1.42) * (0.6 + 0.6 * smoothstep(0.62, 0.36, texture2D(tNoise, q * 0.16 + 0.4).r)) * (1.0 - 0.35 * l * l), smoothstep(1.0, 0.95, l) * uMoon.b);
    }
    c += uMoon * (pow(md, 420.0) * 0.3 + pow(md, 40.0) * 0.07 + pow(md, 7.0) * 0.02);
    if (uClouds > 0.5 && y > 0.0) {
      float up = smoothstep(0.0, 0.1, y);
      // high up, thin and combed by the wind
      vec2 q = d.xz / (y + 0.3); q = vec2(q.x * 0.8 + q.y * 0.6, q.y * 0.8 - q.x * 0.6); float ci = smoothstep(0.46, 0.86, texture2D(tNoise, q * vec2(0.035, 0.13) + uDrift * 0.03).r * 0.7 + texture2D(tNoise, q * vec2(0.09, 0.5) + 0.3).r * 0.3) * (1.0 - over);
      c = mix(c, mix(uCl1, uGlow, 0.25 * pow(sd, 2.0)) * (0.95 + 0.5 * pow(sd, 8.0)), ci * 0.42 * up);
      // and the heavy ones below them: bright towards the sun, their undersides in their own shade
      vec2 p = d.xz / (y + 0.11) * 1.75 + uDrift * 2.0, tw = (dot(uSunAt.xz, uSunAt.xz) > 0.0 && uSunAt.y > -0.12 ? normalize(uSunAt.xz) : normalize(uMoonAt.xz)) * 0.55; float d0 = cld(p), lo = uCover.x + 0.045, cl = smoothstep(lo, lo + mix(0.115, 0.26, over), d0);
      if (cl > 0.0) {
        float dn = cld(p + tw), lit = 0.62 + (d0 - dn) * 3.4 - smoothstep(lo + 0.05, lo + 0.34, d0) * 0.42;
        #if SKYQ > 1
        lit = 0.66 + (d0 * 3.0 - dn - cld(p + tw * 0.45) - cld(p + tw * 1.9)) * 1.35 - smoothstep(lo + 0.05, lo + 0.34, d0) * 0.42;
        #endif
        lit = mix(lit, 0.45 + (d0 - 0.5) * 1.3 + (d0 - dn) * 1.2, over); lit = clamp(lit + pow(md, 8.0) * uMoon.b * 0.5, 0.0, 1.25);
        vec3 cc = mix(uCl0, uCl1, min(lit, 1.0)) * (0.86 + 0.22 * lit) + (uGlow * 0.5 + uSun * 0.5) * pow(sd, 10.0) * cl * (1.0 - cl) * 2.6;   // (thin edges near the sun burn)
        c = mix(c, cc, cl * up * 0.96); disc *= 1.0 - cl * up;
      }
      c += uFlash * vec3(0.55, 0.6, 0.8) * (0.25 + 2.4 * max(d0 - 0.45, 0.0)) * smoothstep(-0.05, 0.25, y);   // (lightning is up behind the cloud, not in it)
    }
    c += disc; c = mix(c, uHor, max(uMist * (1.0 - 0.45 * smoothstep(0.2, 0.9, y)), clamp(uGx[3].x * 900.0, 0.0, 0.8) * exp(-max(y, 0.0) * 26.0)));
    gl_FragColor = vec4(c, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #ifdef TONE_MAPPING
    gl_FragColor.rgb = gxGrade(gl_FragColor.rgb); gl_FragColor.rgb += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0;
    #endif
  }`;

  // ---------------------------------------------------------------- how it is now. a: see game/weather.js; g: the grade out of conditions.js
  let flick = 0;
  function air(a, g, ql) {
    const inn = a.inside ? 0 : 1, day = 1 - a.night; G[44] = ql; { const cx = a.cover < 0.35 ? 0.64 - 0.16 * a.cover / 0.35 : 0.48 - 0.36 * (a.cover - 0.35) / 0.65; G[45] = cx + 0.045; G[46] = a.over; G[47] = a.drift; } G[4] = ql ? 1 : 0.8; G[5] = (a.lamps || 0) * inn; G[7] = inn * (1 - 0.9 * a.over) * (1 - a.fog) * (done && fill ? 0.94 : 0);
    // clouds drag their shade over the place when there are some and there's sun to be kept out
    G[6] = (ql ? 1 : 0) * inn * 0.72 * ss(0.12, 0.4, a.cover) * (1 - a.over) * ss(0.02, 0.2, a.sun.y); G[8] = a.drift * 1700; G[9] = a.drift * 900; G[10] = 0.62 - 0.12 * a.cover; G[11] = G[10] + 0.09;
    // mist off the Foyle: before breakfast on a dry morning, a wisp at dusk, more of it in the wet
    const h = a.h ?? 12, m = ss(3.5, 5.6, h) * (1 - ss(7.4, 9.6, h)) + 0.22 * ss(20, 21.6, h) + (h < 3.5 ? 0.22 : 0); G[12] = inn * (0.00075 * m * (1 - 0.6 * a.wind) + 0.00016 * a.rain + 0.0004 * a.fog); G[13] = 1 / 46;
    G[14] = inn * (a.win || 0) * 2.1; G[15] = inn * (a.shops || 0) * 1.25 * (a.night01 || 0); for (let i = 0; i < 8; i++) G[32 + i] = g[i] * (a.inside ? 0.6 : 1);
  }
  function tick(now) { flick = now; }
  // the passing lights: [x, y, z, reach, r, g, b] or null
  function passing(k, l) { const i = 16 + k * 8; if (!l) { G[i + 7] = 0; return; } G[i] = l.x; G[i + 1] = l.y; G[i + 2] = l.z; G[i + 3] = 1 / l.reach / l.reach; G[i + 4] = l.r; G[i + 5] = l.g; G[i + 6] = l.b; G[i + 7] = 1; }
  return { store, drop, follow, get drawn() { return drawn; }, get left() { return dirty.size; }, gx, G, decks: world.decks, uniforms, PARS, MIRROR, LIGHT, LAMPS, SKY, chunks, bake, farShade, air, tick, passing, tNoise, tWave, tLand, tMap, tTop, X0, Z0, LW, LH, get baked() { return done; } };
}
