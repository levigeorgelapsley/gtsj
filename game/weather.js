// The sky, the falling rain, spray, the wet road, headlights, street lamps, lit windows, lightning and their sounds, whatever the hour
// and the weather. game/clock.js says what it's like, sixty times a second if it likes: air() puts that into the lights, the haze and a
// handful of numbers every shader can see, so the day goes by without anything being built again. What isn't wanted (lamps at noon, puddles
// in the dry) is behind an `if` on one of those numbers, which costs a graphics chip next to nothing.
//
// The lights: real three.js lights cost every pixel on the screen, and there are dozens of lamps and cars. Instead the nearest ones
// (4 pairs of headlights, 8 street lamps, 4 pairs of tail lamps) are picked on the processor for each view, and a few lines added to
// three's own shader chunks shine them on everything that takes light at all: road, houses, trees, people and cars alike. They are
// packed four to a vector (all the x's, all the y's...), so the graphics chip works out four at once and there are no loops: loops made
// the shaders take four times as long to compile, and each frame half as long again.
import { AT, gradeAt } from './conditions.js';
import { makeAtmos } from './atmos.js';
import { makeRiver } from './river.js';
import { makeFx } from './fx.js';
import { ROOM, PANES, SHINE, shopKind, moreLamps } from './glow.js';

const NB = 4, NP = 8, NT = 4, NV = 23;   // vectors 0-7: headlights x y z 1/reach, way they point x y z, strength; then three lots of lamps, each x y z 1/reach² strength
const v3 = c => `vec3(${c.map(v => v.toFixed(3))})`;
const lightPars = (col, lamps = true) => `
uniform vec4 uWL[${NV}];
float wxG(vec4 X, vec4 Y, vec4 Z, vec4 R, vec4 K, vec3 N, float down) {   // four lamps
  vec4 d2 = X * X + Y * Y + Z * Z, f = max(1.0 - d2 * R, 0.0), q = inversesqrt(d2 + 0.01);
  return dot(f * f * f * (1.0 - down * (1.0 - max(Y * q, 0.0))) * (0.3 + 0.7 * max((N.x * X + N.y * Y + N.z * Z) * q, 0.0)), K);
}
vec3 wxLights(vec3 P, vec3 N) {
  // dipped headlights: a hot middle, a wide spill, and not much above the line of the lamps
  vec4 X = uWL[0] - P.x, Y = uWL[1] - P.y, Z = uWL[2] - P.z, al = -(X * uWL[4] + Y * uWL[5] + Z * uWL[6]), a = (Z * uWL[4] - X * uWL[6]) / (abs(al) + 9.0), up = max(-Y - al * uWL[5] - 2.0, 0.0);
  a *= a; vec4 w = 1.0 / (1.0 + a * 9.0), h = 1.0 / (1.0 + a * 70.0);
  vec4 f = max(1.0 - al * uWL[3], 0.0) * (0.4 * w * w + 0.9 * h * h) * clamp(al / 60.0, 0.0, 1.0) * (0.3 + 210.0 / (abs(al) + 210.0)) * (0.13 + 0.87 / (1.0 + up * up * 0.006)) * (0.62 - 0.38 * min(N.x * uWL[4] + N.y * uWL[5] + N.z * uWL[6], 0.0));
  return ${v3(col.head)} * dot(f, uWL[7])${lamps ? ` + ${v3(col.lamp)} * (wxG(uWL[8] - P.x, uWL[9] - P.y, uWL[10] - P.z, uWL[11], uWL[12], N, 0.85) + wxG(uWL[13] - P.x, uWL[14] - P.y, uWL[15] - P.z, uWL[16], uWL[17], N, 0.85))` : ''}
    + ${v3(col.tail)} * wxG(uWL[18] - P.x, uWL[19] - P.y, uWL[20] - P.z, uWL[21], uWL[22], N, 0.85);
}
// the same lamps in a wet road: long streaks towards you. R: the way the road mirrors, r: 1 / how flat that is
float wxS(vec4 X, vec4 Y, vec4 Z, vec4 R, vec4 K, vec3 rf, float r) {
  vec4 h2 = X * X + Z * Z + 1.0, d2 = h2 + Y * Y, s = clamp(((rf.x * X + rf.z * Z) * inversesqrt(h2) * r - 0.982) / 0.018, 0.0, 1.0), dy = (rf.y - Y * inversesqrt(d2)) * 1.25;
  return dot(s * s * s * exp2(-dy * dy * 20.0) * max(1.0 - d2 * R * 0.14, 0.0), K);
}
vec3 wxStreaks(vec3 P, vec3 rf, vec3 V) {
  float r = inversesqrt(rf.x * rf.x + rf.z * rf.z + 1e-4); vec4 face = smoothstep(0.1, 0.8, V.x * uWL[4] + V.y * uWL[5] + V.z * uWL[6]);
  return ${v3(col.head)} * wxS(uWL[0] - P.x, uWL[1] - P.y, uWL[2] - P.z, uWL[3] * uWL[3], uWL[7] * face, rf, r) + ${v3(col.lamp)} * (wxS(uWL[8] - P.x, uWL[9] - P.y, uWL[10] - P.z, uWL[11], uWL[12], rf, r)
    + wxS(uWL[13] - P.x, uWL[14] - P.y, uWL[15] - P.z, uWL[16], uWL[17], rf, r)) + ${v3(col.tail)} * wxS(uWL[18] - P.x, uWL[19] - P.y, uWL[20] - P.z, uWL[21], uWL[22], rf, r);
}`;
const WET_PARS = `
uniform vec4 uWet; uniform vec3 uWSky[3];   // uWet: how wet, the time, whether any lamp is lit, the lightning
float wxH(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float wxN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(wxH(i), wxH(i + vec2(1, 0)), f.x), mix(wxH(i + vec2(0, 1)), wxH(i + vec2(1, 1)), f.x), f.y); }`;

export function makeWeather(o) {
  const { THREE, scene, renderer, SUN_DIR, HORIZON, hemi, sun, groundH, CALM } = o, ATM = o.world ? makeAtmos(o) : null;   // (ATM: the parish seen from above. Only where the game is played: the racer's other maps do without)
  const lin = h => new THREE.Color(h), clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  // how things are now (0..1 each). night: how dark, before the weather's had its say; dark: after; lamps: the street lights
  const now = { night: 0, dark: 0, wet: 0, rain: 0, storm: 0, wind: 0, inside: false }; let NIGHT = 0, hemi0 = hemi.intensity;
  // what every shader can see (it's in three's 'common' chunk): the sun (x y z) and how dark it is; the haze's glow and how much daylight there
  // is; the sky at the horizon, higher up and overhead, and how many windows are lit; the light that's casting shadows (the sun, or the moon)
  const airF = new Float32Array(24);

  // ---- three's own shaders: the light loop, the wet, and (materials with the WETROAD define) a mirror of the sky and the lamps
  const col3 = { lamp: [1.0, 0.58, 0.24], head: [1.0, 0.95, 0.84], tail: [1.0, 0.07, 0.03] };
  const WL = new Float32Array(NV * 4), LU = { uWL: { value: WL } }, LIGHT_PARS = lightPars(col3);
  const wetF = new Float32Array(4), skyF = new Float32Array(9);   // uWet: how wet, the time, whether any lamp is lit, the lightning
  // (typed arrays aren't copied when three makes a material's own uniforms, so one set here drives every material)
  for (const s of ['lambert', 'standard', 'physical', 'phong']) Object.assign(THREE.ShaderLib[s].uniforms, { ...LU, uWet: { value: wetF }, uWSky: { value: skyF } });
  for (const s in THREE.ShaderLib) { THREE.ShaderLib[s].uniforms.uAir = { value: airF }; if (ATM) THREE.ShaderLib[s].uniforms.uGx = ATM.gx; }
  const C = THREE.ShaderChunk; C.common += '\nuniform vec4 uAir[6];\n';
  if (ATM) { ATM.chunks(C); for (const s of ['lambert', 'standard', 'physical', 'phong']) Object.assign(THREE.ShaderLib[s].uniforms, ATM.uniforms); }
  C.lights_pars_begin += (ATM ? lightPars(col3, false) + ATM.PARS : LIGHT_PARS) + WET_PARS + (ATM ? ATM.MIRROR : '');   // (the parish's lamps are all in one picture: see game/atmos.js)
  C.lights_fragment_end += `
  vec3 wxP = cameraPosition - (vec4(vViewPosition, 0.0) * viewMatrix).xyz, wxNw = normalize((vec4(normal, 0.0) * viewMatrix).xyz);
  if (uAir[0].w > 0.01) { float nk = 0.6 * uAir[0].w, g = dot(reflectedLight.indirectDiffuse, vec3(0.3, 0.6, 0.1)); reflectedLight.indirectDiffuse = mix(reflectedLight.indirectDiffuse, vec3(0.75, 0.95, 1.4) * g, nk); g = dot(reflectedLight.directDiffuse, vec3(0.3, 0.6, 0.1)); reflectedLight.directDiffuse = mix(reflectedLight.directDiffuse, vec3(0.75, 0.95, 1.35) * g, nk); }   // (little colour by moonlight)
  ${ATM ? ATM.LIGHT : ''}
  if (uWet.z > 0.0) reflectedLight.directDiffuse += wxLights(wxP, wxNw) * diffuseColor.rgb;
  ${ATM ? ATM.LAMPS : ''}
  if (uWet.x > 0.0) {
    reflectedLight.indirectDiffuse = mix(reflectedLight.indirectDiffuse, vec3(dot(reflectedLight.indirectDiffuse, vec3(0.3, 0.6, 0.1))), 0.28 * uWet.x * (1.0 - uAir[0].w));
    float w = 1.0 - uWet.x * (0.14 + 0.3 * max(wxNw.y, 0.0)); reflectedLight.directDiffuse *= w; reflectedLight.indirectDiffuse *= w; }`;
  C.opaque_fragment = `
  #ifdef WETROAD
  if (uWet.x > 0.004) {
    vec3 V = normalize(cameraPosition - wxP); float dist = length(cameraPosition - wxP);
    float pud = smoothstep(0.5, 0.64, wxN(wxP.xz / 105.0) * 0.65 + wxN(wxP.xz / 31.0 + 7.0) * 0.35);   // where the water lies
    ${ATM ? `pud = smoothstep(0.52, 0.6, texture2D(tNoise, wxP.xz / 1150.0).r * 0.66 + texture2D(tNoise, wxP.xz / 260.0).r * 0.34 - 0.04 + 0.05 * uWet.x) * smoothstep(0.975, 0.995, wxNw.y); vec2 rp = vec2(0.0);
    if (uAir[5].w > 0.01 && dist < 620.0 && uGx[11].x > 0.5) for (int k = 0; k < 2; k++) {   // rings where the drops land
      vec2 q = wxP.xz / 11.0 + float(k) * 17.3, i = floor(q); float r = wxH(i + 3.0), t = uWet.y * 1.6 + r * 7.0, a = fract(t); vec2 d = fract(q) - 0.5 - (vec2(wxH(i + floor(t)), wxH(i + 9.0 + floor(t))) - 0.5) * 0.5; float l = length(d), w = l - a * 0.4; rp += d / max(l, 0.01) * sin(w * 44.0) * exp(-w * w * 240.0) * (1.0 - a); }
    vec3 n = normalize(wxNw + vec3(rp.x, 0.0, rp.y) * uAir[5].w * mix(0.1, 0.16, pud) * (1.0 - smoothstep(200.0, 620.0, dist)) + vec3(texture2D(tNoise, wxP.xz / 90.0).b - 0.5, 0.0, texture2D(tNoise, wxP.zx / 90.0 + 0.5).b - 0.5) * mix(0.14, 0.012, pud));` : `vec2 rp = vec2(wxN(wxP.xz * 0.45 + uWet.y * 3.1), wxN(wxP.zx * 0.45 - uWet.y * 2.7)) - 0.5;           // stippled by the drops, less so far off
    vec3 n = normalize(wxNw + vec3(rp.x, 0.0, rp.y) * mix(0.2, 0.035, pud) * (1.0 - smoothstep(150.0, 900.0, dist)));`}
    vec3 Rf = reflect(-V, n); Rf.y = abs(Rf.y); float c5 = 1.0 - max(dot(n, V), 0.0); c5 = c5 * c5 * c5 * c5 * c5;
    float fr = (0.035 + 0.965 * c5) * mix(0.4, 1.5, pud) * uWet.x;
    // the sky in it, with the dark line of hedges and hills along the bottom
    ${ATM ? 'vec3 sk = gxSky(Rf);' : ''}
    ${ATM ? '#if 0' : '#if 1'}
    vec3 sk = mix(uWSky[0], uWSky[1], smoothstep(0.05, 0.5, Rf.y)); sk = mix(sk, uWSky[2], (wxN(Rf.xz * 3.0 / (Rf.y + 0.3)) - 0.35) * 0.7 * smoothstep(0.05, 0.3, Rf.y));
    sk *= mix(0.5, 1.0, smoothstep(0.02, 0.16, Rf.y)); sk += uWet.w * vec3(0.5, 0.55, 0.7);
    #endif
    ${ATM ? `if (fr > 0.05 && dist < 1500.0 && uGx[11].x > 0.5) {   // houses, hedges and trees standing in it, dark against the sky, a lit window here and there
      vec3 rr = reflect(-V, wxNw); rr = normalize(vec3(rr.x, abs(rr.y) + 0.02, rr.z) + (Rf - rr) * 0.25 * pud); float t = 14.0, hit = 0.0; for (int k = 0; k < 9; k++) { vec3 q = wxP + rr * t; vec2 u = (q.xz - uGx[0].xy) * uGx[0].zw; float top = textureLod(tLand, u, 0.0).r + gxWin(tTop, q.xz).r * 306.0; if (top > q.y) { hit = smoothstep(-2.0, 10.0, top - q.y); break; } t *= 1.55; }
      vec4 m = gxWin(tMap, wxP.xz + rr.xz * max(t - 26.0, 8.0)); sk = mix(sk, sk * 0.3 + vec3(1.0, 0.6, 0.28) * gxCap(m.g * uGx[3].z * 0.6 + m.b * uGx[3].w * 0.5 + m.r * m.r * uGx[1].y * 0.6), hit * (1.0 - smoothstep(900.0, 1500.0, dist))); }` : ''}
    outgoingLight = mix(outgoingLight * mix(1.0, 0.62, pud * uWet.x), sk, min(fr, 0.85));
    // lamps in it: long streaks towards you, as they are on a wet road
    if (uWet.z > 0.0) { vec3 ws = wxStreaks(wxP, Rf, V) * (0.26 + 1.3 * fr) * uWet.x; ${ATM ? 'ws *= (0.35 + 1.3 * texture2D(tNoise, wxP.xz / 150.0).a) * mix(0.27, 0.62, pud); outgoingLight += ws / (1.0 + 2.4 * ws.r);' : 'outgoingLight += ws / (1.0 + 1.3 * ws.r);'} }   // (never a white-out right under one)
  }
  #endif
  ` + C.opaque_fragment;

  const uFlash = { value: 0 };

  // ---- which roads shine, and once the world is built, which windows are lit
  function road(m) { { m.defines = Object.assign({}, m.defines, { WETROAD: 1 }); m.needsUpdate = true; } }
  let wins = [];   // (the windows of whatever's being gone through: where each is, which way it looks, how wide, and whether it's a shop's)
  function built() {
    for (const m of scene.children.slice()) if (m.name === 'real-open' || m.name === 'old-houses') litWindows(m); if (!ATM) return;
    for (const [d, us, v] of (o.world.decks || []).slice(0, 1).map(d => [d, [110, 330, 550], -26])) for (const u of us) { const x = d.x + d.ca * (u - d.l / 2) - d.sa * v, z = d.y + d.sa * (u - d.l / 2) + d.ca * v; lamps.push({ x, y: groundH(x, z) + 73, z, at: 0.3, on: 0 }); }   // (the pier's three)
    for (const s of o.world.bright || []) lamps.push({ x: s[0], y: groundH(s[0], s[1]) + s[2], z: s[1], at: 0.3, on: 0, r: s[3], k: s[4], dim: true }); for (const b of o.world.buildings) if (b.label && b.front && !b.church) { const f = b.front; wins.push([f.x, groundH(f.x, f.y) + 18, f.y, f.nx, f.ny, Math.min(70, f.L * 0.7), true]); }   // (every shop and pub throws a bit out of its door)
    ATM.bake(lamps.filter(l => l.own === undefined), wins); wins = [];
  }
  // each flat window is a quad of its own: aLit = 0, or 1 and how early its light goes on (and what colour it is). uAir[4].w: how many are on now
  const litDone = new Set(); const SHOPS = new Map(), kindAt = (x, z) => { if (!SHOPS.size) { SHOPS.set('', []); for (const b of o.world?.buildings || []) if (b.label && b.front) { const f = b.front; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const q = Math.floor(f.x / 160) + i + ',' + (Math.floor(f.y / 160) + j); if (!SHOPS.has(q)) SHOPS.set(q, []); SHOPS.get(q).push(b); } } } let k = 4, m = 160; for (const b of SHOPS.get(Math.floor(x / 160) + ',' + Math.floor(z / 160)) || []) { const d = Math.hypot(b.front.x - x, b.front.y - z); if (d < m) { m = d; k = shopKind(b.label); } } return k; };
  function litWindows(mesh, own) {   // own: the chunk of country it belongs to, which takes its light away with it
    const g = mesh.geometry, p = g.attributes.position, u = g.attributes.uv, c = g.attributes.color, sheet = mesh.name === 'real-open', idx = g.index;
    const a = new Float32Array(p.count), n = idx ? idx.count : p.count, at = k => idx ? idx.getX(k) : k, win = lin('#2b3a4a');
    for (let k = 0; k + 5 < n; k += 3) {
      const v = [0, 1, 2, 3, 4, 5].map(j => at(k + j)); let x = 0, z = 0, y = 0; for (const i of v) { x += p.getX(i) / 6; y += p.getY(i) / 6; z += p.getZ(i) / 6; }
      if (sheet) { let mu = 0, mv = 0; for (const i of v) { mu += u.getX(i) / 6; mv += u.getY(i) / 6; } const cell = Math.floor(mu * 4) + (mv < 0.5 ? 4 : 0); if (cell === 5 || cell === 7) { k += 3; continue; } }   // (not the doors)
      else if (Math.abs(c.getX(v[0]) - win.r) + Math.abs(c.getY(v[0]) - win.g) + Math.abs(c.getZ(v[0]) - win.b) > 0.004) continue;
      const shop = sheet && Math.floor(u.getX(v[0]) * 4.001) % 4 + (Math.min(...v.map(i => u.getY(i))) < 0.4 ? 4 : 0) === 4, r = shop ? 0.1 * kindAt(x, z) + 0.09 * o.hash(Math.round(x), Math.round(z)) : o.hash(Math.round(x), Math.round(z) + Math.round(y) * 7), s = 1 + r + (shop ? 1 : 0); for (const i of v) a[i] = s; k += 3;   // (a quad: two triangles)
      if (ATM && g.attributes.normal) { const ng = g.attributes.normal, w = Math.max(...v.map(i => Math.hypot(p.getX(i) - x, p.getZ(i) - z))) * 2; if (mesh.position.lengthSq() < 1 && w > 5 && (shop || r < 0.62)) wins.push([x, y, z, ng.getX(v[0]), ng.getZ(v[0]), w, shop]); }
    }
    g.setAttribute('aLit', new THREE.BufferAttribute(a, 1)); if (own !== undefined && ATM) { ATM.store('c' + own, { wins }); wins = []; }
    const m = mesh.material; if (litDone.has(m)) return; litDone.add(m);
    const old = m.onBeforeCompile, key = m.customProgramCacheKey?.() || '';
    m.onBeforeCompile = sh => {
      old?.call(m, sh);
      if (ATM && sheet) { sh.vertexShader = 'attribute float aLit; varying float vLit;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vLit = aLit;'); sh.fragmentShader = 'varying float vLit;\n' + sh.fragmentShader.replace('void main() {', ROOM + '\nvoid main() {').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + PANES).replace('#include <opaque_fragment>', SHINE); return; }   // (rooms behind the glass: game/glow.js)
      sh.vertexShader = 'attribute float aLit; varying float vLit;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vLit = aLit;');
      sh.fragmentShader = 'varying float vLit;\n' + sh.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      if (vLit > 0.5 && uAir[4].w > 0.0) {
        float shop = step(2.0, vLit), r = vLit - 1.0 - shop, on = 1.0, wk = mix(smoothstep(r, r + 0.012, uAir[4].w), 1.0, shop); r = fract(r * 7.31);
        ${sheet ? 'on = (1.0 - smoothstep(0.58, 0.74, dot(diffuseColor.rgb, vec3(0.333)))) * (0.4 + 1.6 * dot(diffuseColor.rgb, vec3(0.333)));' : `
        // Sea Point's flats: long strips of glass, a room every few metres, each lit or not
        vec3 T0 = normalize(vec3(wxNw.z, 0.0, -wxNw.x) + 1e-5); float s = dot(wxP, T0) / 38.0, cell = floor(s), lv = floor(wxP.y / 17.0), e = fract(s);
        r = wxH(vec2(cell + floor(vLit * 977.0), lv * 3.0)); on = step(0.52, r) * step(0.05, e) * step(e, 0.95) * (0.72 + 0.28 * smoothstep(0.1, 0.5, abs(e - 0.5) * 2.0)); r = fract(r * 7.3);`}
        vec3 wm = r < 0.12 ? vec3(0.35, 0.55, 1.0) : mix(vec3(1.0, 0.45, 0.13), vec3(1.0, 0.66, 0.3), r);   // (a telly in the odd one)
        totalEmissiveRadiance += wm * on * wk * ${sheet ? '1.7' : '0.8'} * (0.25 + 0.75 * uAir[0].w);
      }`);
    };
    m.customProgramCacheKey = () => key + 'lit' + sheet; m.needsUpdate = true;
  }

  // ---- lamps you look straight at: a soft glow over each street lamp, headlight and tail lamp (one draw)
  let lamps = [], glow = null, nStatic = 0; const GMAX = 1400, gp = new Float32Array(GMAX * 3), gc = new Float32Array(GMAX * 4), gd = new Float32Array(GMAX * 3);
  // the big map's come and go with the bit of country they're in (own): game/stream.js. list null: put them out
  let headAt = [18.5, 95.4]; function addLamps(own, list) { if (!list) { lamps = lamps.filter(l => l.own !== own); return; } const L = list.map(([x, y, a]) => ({ x: x + Math.cos(a) * headAt[0], y: groundH(x, y) + headAt[1], z: y + Math.sin(a) * headAt[0], at: 0.24 + 0.2 * o.hash(Math.round(x), Math.round(y)), on: now.dark > 0.45 ? 1 : 0, own })); lamps.push(...L); ATM?.store('c' + own, { lamps: L }); }
  // what else a chunk brings (hedges, trees), and all of it gone again
  function lay(own, what) { ATM?.store('c' + own, what); } function lift(own) { if (lamps.some(l => l.own === own)) addLamps(own, null); ATM?.drop('c' + own); }
  function setLamps(list, head) { headAt = head;   // list: [x, y, angle] of the street lamps, head: [out along the arm, up]
    lamps = list.map(([x, y, a]) => ({ x: x + Math.cos(a) * head[0], y: groundH(x, y) + head[1], z: y + Math.sin(a) * head[0], at: 0.24 + 0.2 * o.hash(Math.round(x), Math.round(y)), on: 0 }));   // at: how dark it has to be before this one comes on
  }
  function put(i, x, y, z, c, size, dx = 0, dz = 0) { gp[i * 3] = x; gp[i * 3 + 1] = y; gp[i * 3 + 2] = z; gc.set(c, i * 4); gc[i * 4 + 3] = size; gd[i * 3] = dx; gd[i * 3 + 1] = dz; gd[i * 3 + 2] = dx || dz ? 1 : 0; }
  const uView = { value: new THREE.Vector2(600, 1) }, fogU = { uFogC: { value: scene.fog.color }, uFogR: { value: new THREE.Vector2(scene.fog.near, scene.fog.far) } };
  {
    const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', gp, 3], ['aC', gc, 4], ['aD', gd, 3]]) g.setAttribute(k, new THREE.BufferAttribute(a, n).setUsage(THREE.DynamicDrawUsage));
    glow = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uView, ...fogU },
      vertexShader: `attribute vec4 aC; attribute vec3 aD; varying vec3 vC; uniform vec2 uView, uFogR;
        void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); float d = -mv.z; vec3 toC = normalize(cameraPosition - position); float f = aD.z > 0.5 ? smoothstep(-0.05, 0.8, dot(toC.xz, aD.xy)) : 1.0;
          vC = aC.rgb * f * exp(-d / (uFogR.y * 0.55)); mv.xyz *= 1.0 - min(9.0 / max(d, 1.0), 0.5); gl_Position = projectionMatrix * mv; gl_PointSize = f < 0.01 ? 0.0 : clamp(aC.w * uView.x / max(d, 1.0) * (0.75 + 0.25 * f) + 1.5, 2.0, 220.0); }`,
      fragmentShader: `varying vec3 vC; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard; float k = pow(1.0 - r, 2.6); gl_FragColor = vec4(vC * (k * 0.55 + smoothstep(0.2, 0.05, r) * 1.3), 1.0);
        #include <colorspace_fragment>
      }` }));
    glow.frustumCulled = false; glow.renderOrder = 210; scene.add(glow);
  }

  // ---- every lamp and lit window in the country beyond the haze, as one lot of points: on a clear night the towns lie out there in the dark. What's
  // near enough to be the real thing has its own light, and these are gone by then. list: [x, height, z, lamp?]
  let away = null; function distant(list) {
    const n = list.length, p = new Float32Array(n * 3), k = new Float32Array(n * 2); list.forEach((l, i) => { p[i * 3] = l[0]; p[i * 3 + 1] = l[1]; p[i * 3 + 2] = l[2]; k[i * 2] = l[3] ? 2 : 0; k[i * 2 + 1] = o.hash(Math.round(l[0]), Math.round(l[2]) + 5); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aK', new THREE.BufferAttribute(k, 2));
    away = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uView, uAir: { value: airF }, ...fogU },
      vertexShader: `attribute vec2 aK; varying vec3 vC; uniform vec2 uView, uFogR; uniform vec4 uAir[6];
        void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); float d = length(mv.xyz), lamp = step(1.0, aK.x), r = aK.y; vC = mix(mix(vec3(1.0, 0.62, 0.3), vec3(1.0, 0.8, 0.55), fract(r * 7.3)) * step(r * 1.15, uAir[4].w) * 0.8, vec3(1.0, 0.55, 0.22) * smoothstep(0.24, 0.44, uAir[0].w), lamp);
          vC *= smoothstep(2900.0, 4300.0, d) * exp(-d / 30000.0) * smoothstep(0.2, 0.6, uAir[0].w) * smoothstep(2800.0, 4100.0, uFogR.y) * (0.6 + 0.5 * fract(r * 31.0)); mv.xyz *= 0.985; gl_Position = projectionMatrix * mv; gl_PointSize = vC.r < 0.01 ? 0.0 : clamp((lamp * 5.0 + 9.0) * uView.x / d, 1.3 * uView.y, 5.0 * uView.y); }`,
      fragmentShader: `varying vec3 vC; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; if (vC.r < 0.01) discard; gl_FragColor = vec4(vC * (1.0 - 0.75 * r * r), 1.0);
        #include <colorspace_fragment>
      }` })); away.frustumCulled = false; away.renderOrder = 209; away.visible = false; away.matrixAutoUpdate = false; scene.add(away);
  }

  // ---- rain: streaks and splashes in one instanced draw. The drops fill a box that goes round with the camera
  const RN = 3600; let rain = null; const uR = { uOff: { value: new THREE.Vector3() }, uCam: { value: new THREE.Vector3() }, uMid: { value: new THREE.Vector3() }, uVel: { value: new THREE.Vector3() }, uPl: { value: new THREE.Vector4() }, uPlC: { value: new THREE.Vector2() },
    uTime: { value: 0 }, uCol: { value: new THREE.Color() }, uK: { value: 1 }, ...LU, uView };
  const quad = () => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };
  {
    const g = quad(), r = new Float32Array(RN * 4); for (let i = 0; i < r.length; i++) r[i] = o.hash(i, 9071); g.setAttribute('aR', new THREE.InstancedBufferAttribute(r, 4)); g.instanceCount = RN;
    rain = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: uR,
      vertexShader: LIGHT_PARS + `attribute vec4 aR; uniform vec3 uOff, uCam, uMid, uVel, uCol; uniform vec4 uPl; uniform vec2 uPlC, uView; uniform float uTime, uK; varying vec4 vC; varying vec2 vU;
        const vec3 B = vec3(1000.0, 560.0, 1000.0); float h(float a) { return fract(sin(a * 91.7) * 43758.5453); }
        void main() {
          vU = vec2(position.x * 2.0, position.y); vec3 p; float a;
          if (aR.w > 0.3) {   // a drop, drawn out along the way it seems to go past
            p = mod(aR.xyz * B + uOff - uMid, B) - B * 0.5 + uMid; vec3 dir = normalize(uVel), toC = uCam - p; float d = length(toC);
            vec3 sd = normalize(cross(dir, toC)); float w = max(0.42, d * 1.15 / uView.x);
            a = 0.55 * smoothstep(25.0, 90.0, d) * (1.0 - smoothstep(330.0, 500.0, d)); a *= min(1.0, 0.7 * uView.x / d / 1.15 + 0.25);
            p += sd * position.x * w + dir * position.y * (17.0 + 15.0 * aR.w);
          } else {   // a splash on the road: a little crown that opens and is gone
            float t = uTime * 2.6 + aR.x * 9.0, k = floor(t), f = fract(t); vec2 q = vec2(h(aR.y + k * 0.013), h(aR.z + k * 0.017)) - 0.5; q = uPlC + q * 620.0;
            p = vec3(q.x, uPl.x + uPl.y * (q.x - uPlC.x) + uPl.z * (q.y - uPlC.y) + 0.8, q.y); vec3 toC = uCam - p; float d = length(toC); vec3 sd = normalize(cross(vec3(0.0, 1.0, 0.0), toC));
            p += sd * position.x * (0.7 + 1.5 * f) + vec3(0.0, position.y * (1.7 - 1.2 * f), 0.0); a = 0.3 * (1.0 - f) * smoothstep(20.0, 70.0, d) * (1.0 - smoothstep(170.0, 380.0, d)); vU.x += 3.0;
          }
          vC = vec4(uCol + min(wxLights(p, vec3(0.0, 1.0, 0.0)), vec3(3.0)) * 0.55, a * uK); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: `varying vec4 vC; varying vec2 vU; void main() { float a = vC.a; if (vU.x > 1.5) { float x = vU.x - 3.0; a *= smoothstep(0.75, 0.0, abs(vU.y - 0.75 * x * x)) * smoothstep(1.0, 0.7, abs(x)); } else a *= (1.0 - abs(vU.x)) * smoothstep(0.0, 0.5, vU.y) * smoothstep(1.0, 0.8, vU.y);
        gl_FragColor = vec4(vC.rgb, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
    rain.frustumCulled = false; rain.renderOrder = 220; scene.add(rain);
  }
  // spray off the wheels: soft puffs, moved on the processor, drawn in one go and lit like everything else
  const SN = 260; let spray = null, sAt = 0; const sp = new Float32Array(SN * 4), sa = new Float32Array(SN), sv = Array.from({ length: SN }, () => ({ t: 0, T: 1, vx: 0, vy: 0, vz: 0, s: 0, k: 0 }));
  {
    const g = quad(); g.setAttribute('aP', new THREE.InstancedBufferAttribute(sp, 4).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aA', new THREE.InstancedBufferAttribute(sa, 1).setUsage(THREE.DynamicDrawUsage)); g.instanceCount = SN;
    spray = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uCol: { value: new THREE.Color() }, ...LU, ...fogU },
      vertexShader: LIGHT_PARS + `attribute vec4 aP; attribute float aA; uniform vec3 uCol; varying vec4 vC; varying vec2 vU; varying float vD;
        void main() { vU = vec2(position.x * 2.0, position.y * 2.0 - 1.0); vec4 mv = viewMatrix * vec4(aP.xyz, 1.0); mv.xy += vU * aP.w; vD = -mv.z; vC = vec4(uCol + min(wxLights(aP.xyz, vec3(0.0, 1.0, 0.0)), vec3(2.0)) * 0.4, aA * smoothstep(60.0, 140.0, vD)); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying vec4 vC; varying vec2 vU; varying float vD; uniform vec3 uFogC; uniform vec2 uFogR; void main() { float r = dot(vU, vU); if (r > 1.0 || vC.a < 0.004) discard; float a = (1.0 - r); gl_FragColor = vec4(mix(vC.rgb, uFogC, smoothstep(uFogR.x, uFogR.y, vD)), vC.a * a * a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
    spray.frustumCulled = false; spray.renderOrder = 205; scene.add(spray);
  }
  const V3 = new THREE.Vector3(), last = [];
  function emit(c, dt) {
    const v = Math.hypot(c.vx, c.vy); if (v < 150 || c.sunk > 0 || c.boat || c.alt > 4) return;
    c.sprayN = Math.min(3, (c.sprayN || 0) + dt * Math.min(1, (v - 130) / 420) * 34 * now.wet);
    for (; c.sprayN >= 1; c.sprayN--) {
      const q = sv[sAt], i = sAt; sAt = (sAt + 1) % SN; const s = Math.random() < 0.5 ? -1 : 1, ca = Math.cos(c.angle), sn = Math.sin(c.angle), b = -c.len * 0.4;
      const x = c.x + ca * b - sn * s * c.wid * 0.36, y = c.y + sn * b + ca * s * c.wid * 0.36; sp[i * 4] = x; sp[i * 4 + 1] = groundH(x, y) + 5; sp[i * 4 + 2] = y; sp[i * 4 + 3] = 5;
      const kv = 0.28 + Math.random() * 0.2; Object.assign(q, { t: 0, T: 0.55 + Math.random() * 0.45, vx: c.vx * kv - sn * s * 22, vy: c.vy * kv + ca * s * 22, vz: 22 + Math.random() * 34, s: 5, k: Math.min(1, v / 600) * (0.35 + 0.65 * now.wet) });
    }
  }
  // ---- once a frame: the clock, the lightning, the spray and every lamp's glow
  let sAny = 0, time = 0, flT = 6 + Math.random() * 6, flA = 0, flV = 0, boom = 0, snd = null; const plan = { wx: 40, wz: 25 };
  function frame(dt, cars, humans, live, wind) {
    if (dt > 0) time += dt; wetF[1] = time % 997; uR.uTime.value = time % 997;
    if (now.storm > 0.5 && !CALM && !now.inside || flV > 0.001) {   // one soft flash every ten to twenty-five seconds, up in a tenth of a second and slowly away: nothing that flickers
      if (now.storm > 0.5) flT -= dt; if (flT <= 0) { flT = 10 + Math.random() * 15; flA = 0.55 + Math.random() * 0.45; boom = 1.1 + Math.random() * 2.4; }
      flA = Math.max(0, flA - dt * (0.75)); flV += (flA * flA - flV) * Math.min(1, dt * 9); uFlash.value = flV; wetF[3] = flV * 0.5; hemi.intensity = hemi0 * (1 + flV * 2.6);
      if (boom > 0 && (boom -= dt) <= 0) snd?.thunder();
    }
    if (rain.visible) { const wx = wind ? wind.x * 210 + 60 : 40, wz = wind ? wind.y * 210 + 40 : 25, O = uR.uOff.value; plan.wx = wx; plan.wz = wz; O.set((O.x + wx * dt) % 1000, (O.y - 1050 * dt) % 560, (O.z + wz * dt) % 1000); }
    if (live && now.wet > 0.2 && !now.inside) for (const c of cars) if (c.len) emit(c, dt), sAny = 1.2;
    if (spray.visible = (sAny -= dt) > 0) {
      for (let i = 0; i < SN; i++) { const q = sv[i]; q.t += dt; const u = q.t / q.T; if (u >= 1) { sa[i] = 0; sp[i * 4 + 3] = 0; continue; } const k = 1 - 2.2 * dt; q.vx *= k; q.vy *= k; q.vz -= 50 * dt; sp[i * 4] += q.vx * dt; sp[i * 4 + 1] += q.vz * dt; sp[i * 4 + 2] += q.vy * dt; sp[i * 4 + 3] = 5 + 27 * Math.sqrt(u) * (0.6 + 0.4 * q.k); sa[i] = 0.42 * (1 - u) * q.k; }
      spray.geometry.attributes.aP.needsUpdate = spray.geometry.attributes.aA.needsUpdate = true;
    }
    // each street lamp comes on in its own time, and each car's lights (in heavy rain too, though they light nothing up by day)
    let any = 0; for (const l of lamps) { const w = now.dark > l.at && !now.inside ? 1 : 0; if (l.on !== w) l.on += clamp(w - l.on, -dt * 1.4, dt * 1.4) || 0; if (l.on > 0) any = 1; }
    for (const c of cars) { const w = !now.inside && (now.dark > 0.2 + (c.lampAt ??= Math.random() * 0.16) || now.rain > 0.35 + c.lampAt) ? 1 : 0; c.lit = c.lit === undefined ? w : c.lit + clamp(w - c.lit, -dt * 4, dt * 4); if (c.lit > 0) any = 1; }
    lampK = 0.6 + 0.4 * now.dark; if (glow.visible = !!any) {
      let n = 0; const sz = 34 + 10 * now.rain; for (const l of lamps) if (l.on > 0 && n < GMAX - 200 && Math.abs(l.x - eye.x) < 5200 && Math.abs(l.z - eye.z) < 5200) put(n++, l.x, l.y - 1, l.z, scaled(col3.lamp, l.on * (0.35 + 0.65 * now.dark)), sz);
      for (const c of cars) { if (!(c.lit > 0) || !c.len || c.type === 'foot' || c.boat || c.alt > 4 || c.dead) continue; const gk = c.lit * (0.45 + 0.55 * now.dark); if (c.sunk > 0 || n > GMAX - 8) continue; const ca = Math.cos(c.angle), sn = Math.sin(c.angle), g = c.z ?? groundH(c.x, c.y), tall = c.type === 'tractor' || c.type === 'silage' ? 24 : 14.5, wd = c.wid * 0.31;
        const rise = (groundH(c.x + ca * 22, c.y + sn * 22) - groundH(c.x - ca * 22, c.y - sn * 22)) / 44, br = c.braking ? 1.35 : 0.5;
        for (const s of c.bike ? [0] : [-1, 1]) { const f = c.len * 0.5, x = c.x - sn * s * wd, z = c.y + ca * s * wd;
          put(n++, x + ca * f, g + tall + rise * f, z + sn * f, scaled(col3.head, gk), 22, ca, sn);
          put(n++, x - ca * f, g + tall + 2 - rise * f, z - sn * f, scaled(col3.tail, br * gk), c.braking ? 17 : 11, -ca, -sn); } }
      glow.geometry.setDrawRange(0, n); for (const k of ['position', 'aC', 'aD']) glow.geometry.attributes[k].needsUpdate = true;
    }
    FX?.frame(dt, cars, live); snd?.frame(live, wind ? wind.g : 0, now.rain, now.inside);
  }
  // ---- for each view, just before it is drawn: the lights that matter there, and the rain around that camera
  const reach = [900, 1250, 1500], nl = Array.from({ length: NP + 1 }, () => [0, null]), beams = [], points = [], tails = [], T3 = [0, 0, 0], scaled = (c, k) => { T3[0] = c[0] * k; T3[1] = c[1] * k; T3[2] = c[2] * k; return T3; }; let lampK = 1; const eye = new THREE.Vector3();
  function view(cam, car, cars, humans, ql, vh) {
    uView.value.set(vh / 2 / Math.tan(cam.fov * Math.PI / 360) * renderer.getPixelRatio(), renderer.getPixelRatio()); eye.copy(cam.position); if (ATM && !now.inside && car === humans[0]) { cam.getWorldDirection(V3); const b = humans[1], near = b && b.type !== 'foot' && Math.hypot(b.x - car.x, b.y - car.y) < 5600, wx = near ? (car.x + b.x) / 2 : eye.x, wz = near ? (car.y + b.y) / 2 : eye.z; ATM.follow(wx, wz); ATM.farShade(eye.x + V3.x * 1500, eye.z + V3.z * 1500, SUN_DIR, wx, wz); }   // (two of them racing: the window lies between them)
    wetF[2] = 0; if (now.dark > 0.12 && glow.visible) {
      beams.length = points.length = tails.length = 0;
      const beam = (c, k) => { const ca = Math.cos(c.angle), sn = Math.sin(c.angle), f = c.len * 0.42, rise = (groundH(c.x + ca * 30, c.y + sn * 30) - groundH(c.x - ca * 30, c.y - sn * 30)) / 60; beams.push([c.x + ca * f, (c.z ?? groundH(c.x, c.y)) + 16 + rise * f, c.y + sn * f, 1 / (c.player ? reach[ql] : 760), ca, rise, sn, k]); };
      const day = clamp((now.dark - 0.12) / 0.3, 0, 1), tail = (c, k) => { const f = c.len * 0.62, r = c.braking ? 150 : 95; tails.push([c.x - Math.cos(c.angle) * f, (c.z ?? 0) + 13, c.y - Math.sin(c.angle) * f, 1 / r / r, k * (c.braking ? 1.2 : 0.3)]); };
      for (const h of humans) if (h.type !== 'foot' && !h.boat && !(h.alt > 4) && !h.dead) if (h === car || Math.hypot(h.x - car.x, h.y - car.y) < 1900) { beam(h, (13 + 6 * now.wet) * lampK * day * (h.lit ?? 1)); tail(h, day); }
      // the rest by how near they are to a spot a bit down the road, fading in as they come (so none of them pops on)
      cam.getWorldDirection(V3); const fx = car.x + V3.x * 330, fz = car.y + V3.z * 330, near = [], fade = (d, far) => 1 - clamp((d - far * 0.6) / (far * 0.4), 0, 1);
      for (const c of cars) if (c.lit > 0 && !humans.includes(c) && !(c.sunk > 0) && !c.boat && !(c.alt > 4) && !c.dead) near.push([Math.hypot(c.x - fx, c.y - fz), c]);
      near.sort((a, b) => a[0] - b[0]); const farB = Math.min(1500, near[NB - beams.length]?.[0] ?? 1500);   // (the first one left out sets how far off they've faded away)
      for (const [d, c] of near) { const k = fade(d, farB); if (k > 0 && beams.length < NB) beam(c, 8 * k * day * c.lit); if (d < 500 && tails.length < NT) tail(c, fade(d, 500) * day); }
      let nn = 0; for (const l of lamps) if (l.on > 0 && Math.abs(l.x - fx) < 1500 && Math.abs(l.z - fz) < 1500) { const d = Math.hypot(l.x - fx, l.z - fz); if (d >= (nn > NP ? nl[NP][0] : 1500)) continue; let k = nn > NP ? NP : nn++; const q = nl[k]; for (; k > 0 && nl[k - 1][0] > d; k--) nl[k] = nl[k - 1]; q[0] = d; q[1] = l; nl[k] = q; }   // (the nine nearest, in order: the ninth only says where they fade)
      const farL = nn > NP ? nl[NP][0] : 1500; for (let i = 0; i < nn && i < NP; i++) { const [d, l] = nl[i]; points.push([l.x, l.y, l.z, 1 / 360 / 360, 3.9 * fade(d, farL) * lampK * l.on * day]); }
      wetF[2] = beams.length + points.length ? 1 : 0; WL.fill(0); beams.slice(0, NB).forEach((l, i) => { for (let k = 0; k < 8; k++) WL[k * 4 + i] = l[k]; }); points.concat(Array(NP - points.length).fill(null), tails.slice(0, NT)).forEach((l, i) => { if (l) for (let k = 0; k < 5; k++) WL[(8 + (i >> 2) * 5 + k) * 4 + (i & 3)] = l[k]; });
    }
    if (rain.visible = now.rain > 0.02 && !now.inside) {
      cam.getWorldDirection(V3); const c = cam.position, i = humans.indexOf(car), O = last[i] || (last[i] = { x: car.vx, y: car.vy }); O.x += (car.vx - O.x) * 0.2; O.y += (car.vy - O.y) * 0.2;
      uR.uCam.value.copy(c); uR.uMid.value.set(c.x + V3.x * 330, c.y + 60, c.z + V3.z * 330); uR.uVel.value.set(plan.wx - O.x * 0.55, -1050, plan.wz - O.y * 0.55);
      const X = car.x + V3.x * 130, Z = car.y + V3.z * 130, h = groundH(X, Z); uR.uPlC.value.set(X, Z); uR.uPl.value.set(h, (groundH(X + 90, Z) - groundH(X - 90, Z)) / 180, (groundH(X, Z + 90) - groundH(X, Z - 90)) / 180, 0);
      rain.geometry.instanceCount = [1200, 2300, RN][ql] * (0.2 + 0.8 * now.rain) | 0; uR.uK.value = Math.min(1, now.rain * 6) * (0.6 + 0.4 * now.rain); rain.material.uniformsNeedUpdate = true;
    }
    if (away && (away.visible = now.dark > 0.2 && !now.inside && fogU.uFogR.value.y > 2800)) away.material.uniformsNeedUpdate = true; FX?.view(cam, car, ql); if (spray.visible) spray.material.uniformsNeedUpdate = true; if (glow.visible) glow.material.uniformsNeedUpdate = true;
  }
  // how lit a spot is (for the flat drawings of people, which take no light of their own)
  const L3 = [0, 0, 0];
  function at(x, y) {
    L3[0] = 0.95 - 0.75 * NIGHT; L3[1] = 0.95 - 0.7 * NIGHT; L3[2] = 0.95 - 0.59 * NIGHT;
    const lit = (c, k) => { for (let i = 0; i < 3; i++) L3[i] = Math.min(1.1, L3[i] + c[i] * k); };
    for (const b of beams) { const dx = x - b[0], dz = y - b[2], al = dx * b[4] + dz * b[6], a = (dz * b[4] - dx * b[6]) / Math.max(al, 1); if (al > 0) lit(col3.head, b[7] * Math.max(0, 1 - al * b[3]) * Math.exp(-a * a * 9) * 0.25); }
    for (const l of points) { const f = Math.max(0, 1 - ((x - l[0]) ** 2 + (y - l[2]) ** 2) * l[3]); lit(col3.lamp, l[4] * f * f * 0.3); }
    return L3;
  }

  // ---- sounds: rain on the roof, the wind getting up, thunder a good way off. All made from one bit of noise
  function sound(AC, out) {
    if (snd || !AC) return;
    const len = AC.sampleRate * 3, buf = AC.createBuffer(1, len, AC.sampleRate), d = buf.getChannelData(0); let b = 0; const br = new Float32Array(len);
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; d[i] = w; b = (b + 0.02 * w) / 1.02; br[i] = b * 3.5; }
    for (let i = 0; i < 4000; i++) { const k = i / 4000; d[i] = d[i] * k + d[len - 4000 + i] * (1 - k); br[i] = br[i] * k + br[len - 4000 + i] * (1 - k); }   // (no click where it goes round)
    const brown = AC.createBuffer(1, len, AC.sampleRate); brown.getChannelData(0).set(br);
    const loop = (bf, type, f, q) => { const s = AC.createBufferSource(), l = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = bf; s.loop = true; s.loopEnd = (len - 4000) / AC.sampleRate; l.type = type; l.frequency.value = f; l.Q.value = q; g.gain.value = 0; s.connect(l); l.connect(g); g.connect(out); s.start(); return { g: g.gain, f: l.frequency }; };
    const hiss = loop(buf, 'highpass', 2600, 0.3), roof = loop(buf, 'bandpass', 620, 0.6), wd = loop(brown, 'bandpass', 420, 1.6);
    let quiet = false; snd = {
      frame(on, g, r, inside) { const t = AC.currentTime, k = on ? inside ? 0.25 : 1 : 0; if (k + r + g === 0 && quiet) return; quiet = k * (r + g) === 0;   // (indoors it's only on the roof)
        hiss.g.setTargetAtTime(inside ? 0 : 0.035 * k * r, t, 0.4); roof.g.setTargetAtTime(0.05 * r * (on ? inside ? 0.7 : 1 : 0), t, 0.4); wd.g.setTargetAtTime(k * Math.max(0.1 * now.wind, 0) + 0.5 * g * k, t, 0.25); wd.f.setTargetAtTime(330 + 420 * g, t, 0.3); },
      thunder() { const t = AC.currentTime, s = AC.createBufferSource(), l = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = brown; s.playbackRate.value = 0.6; l.type = 'lowpass'; l.frequency.setValueAtTime(420, t); l.frequency.exponentialRampToValueAtTime(90, t + 3.6);
        g.gain.setValueAtTime(0.0001, t); for (const [a, v] of [[0.12, 0.9], [0.5, 0.4], [0.8, 0.75], [1.5, 0.35], [2.0, 0.45], [4.2, 0.0001]]) g.gain.exponentialRampToValueAtTime(v, t + a); s.connect(l); l.connect(g); g.connect(out); s.start(t); s.stop(t + 4.3); },
    };
  }
  // ---- how it is now, into everything that shows it. a: { L (a look: see conditions.js), sun, moon (which way they are), night, dark, wet, rain, storm,
  // wind, cover, fog, win (how many windows are lit), inside, ultra, drift (how far the clouds have gone) }
  const GRD = new Float32Array(8), ss = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }, MOON = lin('#a9c4ff'), MOONSKY = lin('#cfdcff');
  // the haze is mixed in after the tone curve, the sky before it, so thick fog would stand out against the sky behind it. This is the light
  // that comes out of the curve (AgX, as index.html has it) as the colour v
  const curve = v => { const x = clamp((Math.log2(Math.max(v, 1e-6)) + 12.47393) / 16.5, 0, 1), x2 = x * x, x4 = x2 * x2; return Math.max(0, 15.5 * x4 * x2 - 40.14 * x4 * x + 31.96 * x4 - 6.868 * x2 * x + 0.4298 * x2 + 0.1191 * x - 0.00232) ** (1.18 * 2.2); };
  const before = (v, exp) => { let a = 0, b = 8; for (let i = 0; i < 16; i++) { const m = (a + b) / 2; if (curve(m) < v) a = m; else b = m; } return a / exp; };
  let S = null, envWas = new Float32Array(9), envT = 0; const link = q => { S = q; if (ATM && q.water) makeRiver({ THREE, water: q.water, ATM }); };   // q: { sky (its uniforms), hills (theirs), glint, bake() }
  function air(a, dt) {
    const L = a.L, su = S.sky, C3 = (c, k, m = 1) => c.setRGB(L[AT[k]] * m, L[AT[k] + 1] * m, L[AT[k] + 2] * m), up = a.sun.y > 0;
    for (const k of ['night', 'dark', 'wet', 'rain', 'storm', 'wind', 'inside']) now[k] = a[k]; now.chim = a.h === undefined || a.rain > 0.5 ? 0 : a.h < 10 ? ss(5.5, 7, a.h) * (1 - ss(8.5, 10, a.h)) : ss(16.5, 18.5, a.h) * 0.9; NIGHT = a.night;
    // the sun hands over to the moon while neither of them is giving any light. (Never quite flat along the ground: a shadow has to end somewhere)
    const D = up ? a.sun : a.moon; SUN_DIR.set(D.x, Math.max(D.y, 0.085), D.z).normalize();
    if (up) { C3(sun.color, 'light'); sun.intensity = L[AT.power] * ss(0, 0.07, a.sun.y); } else { sun.color.copy(MOON); sun.intensity = (ATM ? 1.6 : 1.15) * ss(0.03, 0.17, -a.sun.y) * (1 - 0.72 * a.over) * (1 - 0.5 * a.fog); }
    C3(hemi.color, 'shade'); C3(hemi.groundColor, 'bounce'); hemi.intensity = hemi0 = L[AT.fill]; if (flV > 0.001) hemi.intensity *= 1 + flV * 2.6;
    if (ATM) ATM.air(a, gradeAt(a.h ?? 12, a.over, a.fog, GRD), o.tier?.() ?? 2); renderer.toneMappingExposure = L[AT.exp]; C3(HORIZON, 'haze'); scene.fog.color.copy(HORIZON); scene.fog.near = L[AT.near]; scene.fog.far = L[AT.solid]; fogU.uFogR.value.set(L[AT.near], L[AT.solid]);
    // the sky
    C3(su.uTop.value, 'top'); C3(su.uMid.value, 'mid'); su.uHor.value.copy(HORIZON); if (a.fog > 0.02 && !a.ultra) { const q = su.uHor.value, f = a.fog, e = L[AT.exp]; q.setRGB(q.r + (before(q.r, e) - q.r) * f, q.g + (before(q.g, e) - q.g) * f, q.b + (before(q.b, e) - q.b) * f); } C3(su.uGlow.value, 'glow'); C3(su.uCl0.value, 'cl0'); C3(su.uCl1.value, 'cl1'); C3(su.uGround.value, 'bounce', 0.6);
    su.uSunAt.value.copy(a.sun); su.uMoonAt.value.copy(a.moon); su.uStars.value = L[AT.stars] * (1 - a.fog); const veil = (1 - 0.94 * a.over) * (1 - 0.85 * a.fog), sv = ss(-0.03, 0.05, a.sun.y) * veil, mv = ss(0.03, 0.17, -a.sun.y) * veil;
    su.uSun.value.setRGB((0.2 + 0.8 * L[0]) * sv, (0.2 + 0.8 * L[1]) * sv, (0.2 + 0.8 * L[2]) * sv); su.uMoon.value.setRGB(MOONSKY.r * mv, MOONSKY.g * mv, MOONSKY.b * mv);
    const cx = a.cover < 0.35 ? 0.64 - 0.16 * a.cover / 0.35 : 0.48 - 0.36 * (a.cover - 0.35) / 0.65; su.uCover.value.set(cx, cx + 0.3 + 0.08 * a.over); su.uMist.value = a.fog; su.uDrift.value.set(a.drift, a.drift * 0.4);
    // the numbers the shaders see
    airF[0] = a.sun.x; airF[1] = a.sun.y; airF[2] = a.sun.z; airF[3] = a.night; const G = a.ultra ? AT.glow : AT.fglow, day = clamp(L[AT.fill] / 2.4, 0, 1);
    for (let i = 0; i < 3; i++) { airF[4 + i] = L[G + i]; airF[8 + i] = skyF[i] = L[AT.haze + i]; airF[12 + i] = skyF[3 + i] = L[AT.mid + i]; airF[16 + i] = L[AT.top + i]; skyF[6 + i] = L[AT.cl1 + i]; }
    airF[7] = day; airF[19] = a.win; airF[20] = SUN_DIR.x; airF[21] = SUN_DIR.y; airF[22] = SUN_DIR.z; airF[23] = a.rain; wetF[0] = a.wet;
    const H = S.hills; H.uHHaze.value.copy(su.uHor.value); C3(H.uHGlow.value, 'glow'); C3(H.uHTint.value, 'far'); H.uHK.value.set(L[AT.hillD], L[AT.hillM]);
    if (S.glint) { const g = S.glint; for (const [k, i] of [['r', 0], ['g', 1], ['b', 2]]) g[k] = (L[AT.glow + i] * 0.6 + L[AT.haze + i] * 0.4) * (0.9 + 0.7 * a.night); }
    const d = 1 - a.dark, uk = a.ultra ? 0.6 : 1; uR.uCol.value.setRGB((0.26 + 0.46 * d) * uk, (0.31 + 0.45 * d) * uk, (0.4 + 0.4 * d) * uk); spray.material.uniforms.uCol.value.setRGB(0.13 + 0.37 * d, 0.16 + 0.38 * d, 0.2 + 0.38 * d);
    // what paint and glass mirror is a picture of the sky: taken again when that's changed enough to notice
    scene.environmentIntensity = 0.4 + 0.15 * a.night; envT -= dt; if (envT <= 0) { let e = 0, t = 0; for (let i = 0; i < 9; i++) { const v = L[AT.haze + (i > 2 ? AT.mid - AT.haze + i - 3 : i)]; e += Math.abs(v - envWas[i]); t += v; } if (e > t * 0.1) { for (let i = 0; i < 9; i++) envWas[i] = L[AT.haze + (i > 2 ? AT.mid - AT.haze + i - 3 : i)]; envT = 2.5; S.bake(); } }
  }
  const FX = ATM ? makeFx({ THREE, scene, renderer, groundH, inRiver: o.world.inRiver, level: o.world.level || (() => 0), ATM, now, WL: LU, LIGHT_PARS, uWet: { value: wetF }, fogU, sun, hemi, hash: o.hash, SUN_DIR, tier: () => o.tier?.() ?? 2, CALM }) : null;
  return { ATM, FX, get lamps() { return lamps; }, moreLamps, road, built, lit: litWindows, addLamps, setLamps, lay, lift, distant, frame, view, at, sound, link, air, now, uFlash, get wet() { return now.wet; }, get night() { return NIGHT; }, get flash() { return flV; }, get lights() { return [beams.length, points.length, tails.length]; }, flashNow() { flT = 0; }, thunder() { snd?.thunder(); } };
}
