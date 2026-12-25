// Smoke, dust, fire, sparks, water in the air, bangs and what they leave behind. All of it stands in the world: lit by the sun, the sky and the
// nearest lamps, behind what's in front of it, thinning out where it meets the ground instead of being cut off by it. Everything's pooled and
// there are five draws in all: things that float (one instanced mesh, sorted back to front), things that lie on the ground (scorch marks, froth,
// shock rings and the soft dark under cars and people), lumps that fly off, headlight beams, and drops on the lens.
// The engine's own puff() comes through here (index.html), so everybody's puffs get it: a big 'flame' one is taken for an explosion.
// Others: R.fx.blast(x, y, height, size), fire(x, y, height, size, dt) each step while it burns, light(x, h, y, reach, r, g, b, seconds),
// smoke(...), scorch(x, y, r), foam(x, y, r).
import { NG, GRADE, FXLIGHT } from './atmos.js';

const SMOKE = 0, FLAME = 1, SPARK = 2, DROP = 3, CHIP = 4, GLOW = 5;   // kinds of thing that float
const MAX = [260, 520, 900, 1500], W = 20;   // most at once, by tier; numbers to each

export function makeFx({ THREE, scene, renderer, groundH, inRiver, level, ATM, now, WL, LIGHT_PARS, uWet, fogU, sun, hemi, SUN_DIR, tier, CALM }) {
  const rand = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => v < a ? a : v > b ? b : v, TL = { tLand: { value: ATM.tLand }, tNoise: { value: ATM.tNoise }, uGx: ATM.gx }, amb = { value: new THREE.Color() }, sunC = { value: new THREE.Color() }, sunD = { value: SUN_DIR };
  const quad = () => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = 0; return g; };
  const inst = (g, list, arr, stride) => { const b = new THREE.InstancedInterleavedBuffer(arr, stride).setUsage(THREE.DynamicDrawUsage); let o = 0; for (const [k, n] of list) { g.setAttribute(k, new THREE.InterleavedBufferAttribute(b, n, o)); o += n; } return b; };
  const PRE = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide };
  // premultiplied: rgb is what's added, a is how much of what's behind goes. Haze and grade as for everything else
  const OUT = `vec4 fin(vec3 lit, vec3 glow, float a, float d) { float f = smoothstep(uFogR.x, uFogR.y, d); vec4 o = vec4(lit, 1.0); gl_FragColor = vec4(lit + glow, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      #ifdef TONE_MAPPING
      gl_FragColor.rgb = gxGrade(gl_FragColor.rgb);
      #endif
      return vec4(mix(gl_FragColor.rgb, uFogC, f), a); }`;
  // the light at a spot in the air: lamps, headlights, and whatever's just gone bang
  const LIT = `${LIGHT_PARS} ${FXLIGHT} uniform vec4 uGx[${NG}]; vec3 near(vec3 p) { vec3 u = vec3(0.0, 1.0, 0.0), c = min(wxLights(p, u), vec3(4.0)) * 0.6; if (uGx[5].w > 0.0) c += gxFx(uGx[4], uGx[5].rgb, p, u); if (uGx[7].w > 0.0) c += gxFx(uGx[6], uGx[7].rgb, p, u); return c; }`;

  // ---------------------------------------------------------------- floating things
  // x, h, y, size | turn, kind, how far through its life, heat | r g b a | vx vh vy, seed ... and, not sent: grow, life, gravity, drag
  const CAP = MAX[3], D = new Float32Array(CAP * W), buf = new Float32Array(CAP * 16); let next = 0, live = 0;
  const pg = quad(), pb = inst(pg, [['aP', 4], ['aK', 4], ['aC', 4], ['aV', 4]], buf, 16);
  const pm = new THREE.ShaderMaterial({ ...PRE, uniforms: { ...TL, ...WL, ...fogU, uAmb: amb, uSunC: sunC, uSunD: sunD, uWet },
    vertexShader: `attribute vec4 aP, aK, aC, aV; ${LIT} uniform sampler2D tLand; uniform vec3 uAmb, uSunC, uSunD; varying vec2 vU; varying vec4 vC, vK; varying vec3 vL, vS, vD; varying float vH, vZ, vSeed;
      void main() {
        vU = position.xy; vC = aC; vK = aK; vSeed = aV.w; vec3 c = aP.xyz; vec4 mv = viewMatrix * vec4(c, 1.0); vec3 R = vec3(viewMatrix[0].x, viewMatrix[1].x, viewMatrix[2].x), U = vec3(viewMatrix[0].y, viewMatrix[1].y, viewMatrix[2].y), F = vec3(viewMatrix[0].z, viewMatrix[1].z, viewMatrix[2].z); vec3 w; float s = aP.w;
        if (aK.y > 1.5 && aK.y < 3.5) {   // sparks and drops are drawn out along the way they go
          vec3 v = aV.xyz, t = cameraPosition - c; float sp = length(v); vec3 a = sp > 1.0 ? v / sp : vec3(0.0, 1.0, 0.0), b = normalize(cross(a, t) + 1e-4); w = c + b * position.x * max(s, -mv.z * 0.0011) + a * (position.y * (s + sp * (aK.y < 2.5 ? 0.028 : 0.016)));
        } else { float q = aK.x, cs = cos(q), sn = sin(q); vec2 r = vec2(cs * position.x - sn * position.y, sn * position.x + cs * position.y); w = c + (R * r.x + (aK.y > 0.5 && aK.y < 1.5 ? vec3(0.0, 1.0, 0.0) : U) * r.y * (aK.y > 0.5 && aK.y < 1.5 ? 1.45 : 1.0)) * s; vS = vec3(dot(uSunD, R * cs + U * sn), dot(uSunD, U * cs - R * sn), dot(uSunD, F)); }
        vH = w.y - max(textureLod(tLand, (w.xz - uGx[0].xy) * uGx[0].zw, 0.0).r, 0.0); vL = uAmb + near(c); vD = uSunC; mv = viewMatrix * vec4(w, 1.0); vZ = -mv.z; gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `varying vec2 vU; varying vec4 vC, vK; varying vec3 vL, vS, vD; varying float vH, vZ, vSeed; uniform sampler2D tNoise; uniform vec3 uFogC; uniform vec2 uFogR; uniform vec4 uGx[${NG}]; uniform vec4 uWet; ${GRADE} ${OUT}
      vec3 hot(float t) { return vec3(1.0, 0.17, 0.012) * smoothstep(0.0, 0.45, t) * 0.75 + vec3(1.0, 0.24, 0.012) * smoothstep(0.3, 0.8, t) * 1.25 + vec3(1.0, 0.44, 0.07) * smoothstep(0.78, 1.4, t) * 2.0; }
      void main() {
        float r = length(vU), soft = smoothstep(16.0, 60.0, vZ);
        if (vK.y < 0.5) {   // smoke, dust, steam, and a fireball while it's still hot
          if (r > 1.0) discard; vec2 q = vU * 0.19 + vSeed; float e = vK.z * 0.05; float n = texture2D(tNoise, q + vec2(e, -e)).r, n2 = texture2D(tNoise, q * 2.7 - e).g, nx = texture2D(tNoise, q + vec2(e + 0.012, -e)).r - n, ny = texture2D(tNoise, q + vec2(e, -e + 0.012)).r - n;
          float hk = min(vK.w, 1.0), d = 1.0 - r * r + (n - 0.5) * 2.1 + (n2 - 0.5) * (0.8 - 0.4 * hk) - 0.22 - vK.z * 0.25, k = smoothstep(0.0, 0.62, d) * (1.0 - smoothstep(0.72, 1.0, r)); if (k < 0.004) discard;
          vec3 N = normalize(vec3(vU * 0.9 - vec2(nx, ny) * 6.0, 0.75)); float l = dot(N, vS); vec3 c = vC.rgb * (vL * (0.72 + 0.28 * N.y) + vD * (max(l * 0.62 + 0.38, 0.0) * (0.55 + 0.45 * (1.0 - k)) + 0.35 * pow(max(-vS.z, 0.0), 3.0) * (1.0 - k)));
          float a = k * vC.a * soft * smoothstep(-2.0, max(6.0, 9.0), vH); vec3 g = vec3(0.0); if (vK.w > 0.0) { float t = vK.w * (0.5 + (n - 0.5) * 1.9 + (n2 - 0.5) * 0.45 + 0.3 * (1.0 - r * r)) - vK.z * 1.3; g = hot(t); c *= 1.0 - 0.7 * smoothstep(0.0, 0.5, t); }
          vec4 o = fin(c, g, a, vZ); gl_FragColor = vec4(o.rgb * a, a); return;
        }
        if (vK.y < 1.5) {   // a tongue of flame: broad at the foot, torn at the top, always climbing
          float y = vU.y * 0.5 + 0.5, t = uWet.y * 1.15 + vSeed * 7.0; float n = texture2D(tNoise, vec2(vU.x * 0.17 + vSeed, y * 0.24 - t)).r, n2 = texture2D(tNoise, vec2(vU.x * 0.42 + vSeed * 3.0, y * 0.5 - t * 1.9)).g; vec2 u = vec2(vU.x + (n - 0.5) * 1.5 * y, y);
          float w = 0.74 * pow(1.0 - y, 0.55) * smoothstep(-0.06, 0.16, y) + 0.02, f = 1.0 - abs(u.x) / w; f = f + (n2 - 0.5) * 1.5 * (0.35 + y) - y * 0.35; float a = smoothstep(0.0, 0.5, f) * vC.a * soft * (1.0 - smoothstep(0.8, 1.0, y)) * (1.0 - smoothstep(0.85, 1.0, abs(vU.x))); if (a < 0.004) discard;
          vec4 o = fin(vec3(0.0), hot(0.26 + f * 0.95 - y * 0.34), a, vZ); gl_FragColor = vec4(o.rgb * a, a * 0.45); return;
        }
        if (vK.y < 2.5) { float a = (1.0 - abs(vU.x)) * smoothstep(1.0, 0.4, abs(vU.y)) * vC.a * soft; vec4 o = fin(vec3(0.0), vC.rgb * 7.0, a, vZ); gl_FragColor = vec4(o.rgb * a, 0.0); return; }
        if (vK.y < 3.5) { float a = smoothstep(1.0, 0.45, r) * vC.a * smoothstep(-1.0, 1.0, vH); if (a < 0.01) discard; vec3 c = vC.rgb * (vL + vD * 0.55) + (vL * 0.25 + vD * 0.5) * smoothstep(0.5, 0.0, length(vU - vec2(-0.25, 0.3))) * vK.w; vec4 o = fin(c, vec3(0.0), a, vZ); gl_FragColor = vec4(o.rgb * a, a); return; }
        if (vK.y < 4.5) { vec2 b = abs(vU) * vec2(1.0, 3.2 - 2.0 * fract(vSeed * 9.0)); if (max(b.x, b.y) > 1.0) discard; vec4 o = fin(vC.rgb * (vL + vD * (0.5 + 0.5 * sin(vSeed * 40.0 + vK.x * 2.0))), vec3(0.0), 1.0, vZ); gl_FragColor = vec4(o.rgb, 1.0) * smoothstep(0.0, 0.1, vC.a); return; }
        float a = pow(max(1.0 - r, 0.0), 2.2) * vC.a; vec4 o = fin(vec3(0.0), vC.rgb * 5.0, a, vZ); gl_FragColor = vec4(o.rgb * a, 0.0);   // a glow in the air
      }` });
  const pmesh = new THREE.Mesh(pg, pm); pmesh.frustumCulled = false; pmesh.renderOrder = 206; pmesh.visible = false; scene.add(pmesh);
  // one more of them. The oldest gives up its place when there are too many
  function add(kind, x, h, y, vx, vh, vy, size, grow, life, c, a = 1, grav = 0, drag = 1, heat = 0) {
    const n = MAX[tier()], i = (next = (next + 1) % n) * W; D[i] = x; D[i + 1] = h; D[i + 2] = y; D[i + 3] = size; D[i + 4] = kind === FLAME ? rand(-0.15, 0.15) : kind === GLOW ? 0 : Math.random() * 6.283; D[i + 5] = kind; D[i + 6] = 0; D[i + 7] = heat; D[i + 8] = c[0]; D[i + 9] = c[1]; D[i + 10] = c[2]; D[i + 11] = a; D[i + 12] = vx; D[i + 13] = vh; D[i + 14] = vy; D[i + 15] = Math.random(); D[i + 16] = grow; D[i + 17] = life; D[i + 18] = grav; D[i + 19] = drag; return i;
  }
  const BK = 96, heads = new Int16Array(BK), links = new Int16Array(CAP);
  function sortOut(dt, cam) {   // move them all, then put them in order: far ones first (by the bucket, which is near enough)
    const e = cam.matrixWorldInverse.elements, wx = now.wind * 26 + 5, wz = now.wind * 14 + 3; heads.fill(-1); live = 0; const n = MAX[tier()];
    for (let k = 0; k < CAP; k++) {
      const i = k * W, T = D[i + 17]; if (!(T > 0)) continue; if (k >= n) { D[i + 17] = 0; continue; } const u = D[i + 6] += dt / T; if (u >= 1) { D[i + 17] = 0; continue; } const kind = D[i + 5];
      if (dt > 0 && u > 0) { const dr = Math.max(0, 1 - D[i + 19] * dt); D[i + 12] *= dr; D[i + 14] *= dr; D[i + 13] = D[i + 13] * dr - D[i + 18] * dt; D[i] += (D[i + 12] + (kind === SMOKE ? wx * Math.min(1, u * 3) : 0)) * dt; D[i + 1] += D[i + 13] * dt; D[i + 2] += (D[i + 14] + (kind === SMOKE ? wz * Math.min(1, u * 3) : 0)) * dt; D[i + 3] += D[i + 16] * dt / (1 + u * 2); if (kind === SMOKE) D[i + 4] += (D[i + 15] - 0.5) * dt * 0.7; if (kind === CHIP) D[i + 4] += dt * 9 * (D[i + 15] - 0.5);
        if ((kind === DROP || kind === CHIP || kind === SPARK) && D[i + 18] > 0 && D[i + 13] < 0) { const g = Math.max(0, groundH(D[i], D[i + 2])); if (D[i + 1] < g + 0.5) { if (kind === SPARK && D[i + 13] < -40) { D[i + 1] = g + 0.6; D[i + 13] *= -0.35; D[i + 12] *= 0.6; D[i + 14] *= 0.6; } else if (kind === CHIP) { D[i + 1] = g + 0.5; D[i + 12] = D[i + 14] = D[i + 13] = 0; } else { D[i + 17] = 0; continue; } } } }
      const z = -(e[2] * D[i] + e[6] * D[i + 1] + e[10] * D[i + 2] + e[14]); if (z < 4 || z > 4400) continue; const b = Math.min(BK - 1, Math.log2(z) * 8 | 0); links[k] = heads[b]; heads[b] = k;
    }
    let j = 0; for (let b = BK - 1; b >= 0; b--) for (let k = heads[b]; k >= 0; k = links[k]) {
      const i = k * W, o = j++ * 16, u = D[i + 6], kind = D[i + 5]; for (let q = 0; q < 16; q++) buf[o + q] = D[i + q];
      const a = D[i + 11]; buf[o + 11] = kind === SMOKE ? a * Math.min(1, u * 9 + 0.12) * (1 - u) * (1.5 - 0.5 * u) : kind === FLAME ? a * Math.min(1, u * 8) * (1 - u * u) : kind === GLOW ? a * (1 - u) * (1 - u) : kind === SPARK ? a * (1 - u * u) : a * Math.min(1, (1 - u) * 4);
    }
    live = j; pmesh.visible = j > 0; pg.instanceCount = j; if (j) { pb.clearUpdateRanges(); pb.addUpdateRange(0, j * 16); pb.needsUpdate = true; }
  }

  // ---------------------------------------------------------------- things that lie on the ground
  const SCORCH = 0, FOAM = 1, RING = 2, UNDER = 3, POOL = 4, FN = 560, FW = 12, F = new Float32Array(260 * FW), fbuf = new Float32Array(FN * 12); let fnext = 0, fcount = 0;   // x, h, y, size | turn, kind, through its life, seed or length / width | slope x z, strength, life ... grow is worked out from the kind
  const fg = new THREE.InstancedBufferGeometry(); { const p = [], ix = [], n = 4; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) p.push(i / n * 2 - 1, 0, j / n * 2 - 1); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; ix.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); } fg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); fg.setIndex(ix); fg.instanceCount = 0; }
  const fb = inst(fg, [['aP', 4], ['aK', 4], ['aN', 4]], fbuf, 12);
  const fm = new THREE.ShaderMaterial({ ...PRE, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -10, uniforms: { ...TL, ...WL, ...fogU, uAmb: amb, uSunC: sunC, uSunD: sunD },
    vertexShader: `attribute vec4 aP, aK, aN; ${LIT} varying vec2 vU, vW; varying vec4 vK; varying float vA, vZ, vS; varying vec3 vL; uniform vec3 uAmb, uSunC, uSunD;
      void main() { vU = position.xz; vK = aK; vA = aN.z; vS = aP.w; float c = cos(aK.x), s = sin(aK.x); vec2 l = position.xz * aP.w; if (aK.y > 2.5 && aK.y < 3.5) l.y *= aK.w; vec2 q = vec2(c * l.x - s * l.y, s * l.x + c * l.y); vec3 w = vec3(aP.x + q.x, aP.y - dot(q, aN.xy), aP.z + q.y); vW = w.xz; vL = (uAmb * 1.15 + uSunC * max(uSunD.y, 0.0)) + near(w); vec4 mv = viewMatrix * vec4(w, 1.0); vZ = -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec2 vU, vW; varying vec4 vK; varying float vA, vZ, vS; varying vec3 vL; uniform sampler2D tNoise; uniform vec3 uFogC; uniform vec2 uFogR; uniform vec4 uGx[${NG}]; ${GRADE} ${OUT}
      void main() { float r = length(vU), n = texture2D(tNoise, vU * 0.2 + vK.w).r, f = 1.0 - smoothstep(uFogR.x, uFogR.y, vZ);
        if (vK.y < 0.5) { float a = smoothstep(0.98, 0.25, r + (n - 0.5) * 0.9) * vA * f; a *= 0.72 + 0.28 * texture2D(tNoise, vU * 0.9 + vK.w).b * 2.0; if (a < 0.004) discard; vec4 o = fin(vec3(0.012, 0.011, 0.01) * vL, vec3(1.0, 0.2, 0.02) * 0.7 * smoothstep(0.68, 0.84, texture2D(tNoise, vU * 0.7 + vK.w).g) * max(0.0, 1.0 - vK.z * 16.0), 1.0, vZ); gl_FragColor = vec4(o.rgb * min(a, 0.94), min(a, 0.94)); }
        else if (vK.y < 1.5) { float l = texture2D(tNoise, vW / 70.0 + vK.w).b * 0.6 + texture2D(tNoise, vW / 23.0).g * 0.4, a = smoothstep(1.0, 0.2, r) * smoothstep(0.36 + vK.z * 0.28, 0.62 + vK.z * 0.2, l) * vA * (1.0 - vK.z) * f; if (a < 0.004) discard; vec4 o = fin(vec3(0.62, 0.65, 0.63) * vL, vec3(0.0), 1.0, vZ); gl_FragColor = vec4(o.rgb * a, a); }
        else if (vK.y < 2.5) { float w = abs(r - 0.86 + (n - 0.5) * 0.05), a = smoothstep(0.13, 0.0, w) * (1.0 - vK.z) * vA * f; gl_FragColor = vec4(vec3(1.0, 0.93, 0.8) * a * 0.55, a * 0.25); }
        else if (vK.y < 3.5) { vec2 q = max(abs(vU) - vec2(0.62, 0.5), 0.0) / vec2(0.38, 0.5); float a = 1.0 - smoothstep(0.0, 1.0, length(q)); a *= vA * f; gl_FragColor = vec4(0.0, 0.0, 0.0, a); }
        else { float a = pow(max(1.0 - r, 0.0), 1.6) * vA * f; gl_FragColor = vec4(vec3(1.0, 0.05, 0.02) * a, 0.0); } }` });
  const fmesh = new THREE.Mesh(fg, fm); fmesh.frustumCulled = false; fmesh.renderOrder = 1; scene.add(fmesh);
  function lay(kind, x, y, size, a, life, turn = Math.random() * 6.283) { const i = (kind === SCORCH ? fnext = (fnext + 1) % 40 : 40 + (lay.n = ((lay.n || 0) + 1) % 220)) * FW, wet = inRiver(x, y, 0), e = Math.min(40, size * 0.6); F[i] = x; F[i + 1] = wet ? 1.1 + level(x, y) : groundH(x, y) + 0.9; F[i + 2] = y; F[i + 3] = size; F[i + 4] = turn; F[i + 5] = kind; F[i + 6] = 0; F[i + 7] = Math.random(); F[i + 8] = wet ? 0 : (groundH(x - e, y) - groundH(x + e, y)) / 2 / e; F[i + 9] = wet ? 0 : (groundH(x, y - e) - groundH(x, y + e)) / 2 / e; F[i + 10] = a; F[i + 11] = life; return i; }
  function shade(x, h, y, len, wid, turn, sx, sy, a, kind = UNDER) { if (fcount >= FN) return; const o = fcount++ * 12; fbuf[o] = x; fbuf[o + 1] = h + 0.6; fbuf[o + 2] = y; fbuf[o + 3] = len; fbuf[o + 4] = turn; fbuf[o + 5] = kind; fbuf[o + 6] = 0; fbuf[o + 7] = wid / len; fbuf[o + 8] = sx; fbuf[o + 9] = sy; fbuf[o + 10] = a; fbuf[o + 11] = 0; }
  function ground(dt, cars, peds, cam) {
    fcount = 0; const cx = cam.position.x, cz = cam.position.z, R = tier() ? 1500 : 700;
    if (!now.inside) {   // the soft dark under everything that stands or rolls: what holds it to the ground
      const k = (0.62 - 0.22 * now.dark) * (1 - 0.35 * now.wet); for (const c of cars) { if (!c.len || c.type === 'foot' || c.sunk > 0 || c.boat || c.alt > 30) continue; const dx = c.x - cx, dy = c.y - cz; if (dx * dx + dy * dy > R * R) continue; const ca = Math.cos(c.angle), sa = Math.sin(c.angle), h = c.z ?? groundH(c.x, c.y), q = c.len * 0.42, sl = (groundH(c.x - ca * q, c.y - sa * q) - groundH(c.x + ca * q, c.y + sa * q)) / 2 / q, w = c.wid * 0.42, st = (groundH(c.x + sa * w, c.y - ca * w) - groundH(c.x - sa * w, c.y + ca * w)) / 2 / w; shade(c.x, h, c.y, c.len * 0.6, c.wid * (c.bike ? 0.45 : 0.72), c.angle, sl * ca - st * sa, sl * sa + st * ca, k * 1.25 * (1 - clamp((c.alt || 0) / 30, 0, 1)));
        if (c.lit > 0 && now.dark > 0.2 && tier() && !c.dead) shade(c.x - ca * (c.len * 0.5 + 24), h, c.y - sa * (c.len * 0.5 + 24), 40, 40, 0, sl * ca, sl * sa, c.lit * now.dark * (c.braking ? 0.62 : 0.14) * (1 + now.wet * 0.6), POOL); }
      if (peds) for (let i = 0; i < peds.length; i++) { const p = peds[i]; if (p.gone || p.pose === 'swim') continue; const dx = p.x - cx, dy = p.y - cz; if (dx * dx + dy * dy > (tier() ? 810000 : 250000)) continue; const h = groundH(p.x, p.y), z = p.z || 0, a = k * (1 - clamp(z / 60, 0, 1)); if (a <= 0 || h < -2) continue; const lie = p.state === 'down'; shade(p.x, h, p.y, lie ? 18 : 8, lie ? 10 : 7.6, lie ? p.lieA || 0 : p.face || 0, 0, 0, a * 0.85); }
    }
    for (let i = 0; i < F.length; i += FW) { const T = F[i + 11]; if (!(T > 0)) continue; const u = F[i + 6] += dt / T; if (u >= 1) { F[i + 11] = 0; continue; } if (fcount >= FN) break; const o = fcount++ * 12, kind = F[i + 5]; for (let q = 0; q < 12; q++) fbuf[o + q] = F[i + q]; if (kind === FOAM) fbuf[o + 3] *= 0.55 + 1.6 * Math.sqrt(u); else if (kind === RING) fbuf[o + 3] *= 0.12 + 0.88 * Math.sqrt(u); else fbuf[o + 10] *= Math.min(1, (1 - u) * 5); }
    fmesh.visible = fcount > 0; fg.instanceCount = fcount; if (fcount) { fb.clearUpdateRanges(); fb.addUpdateRange(0, fcount * 12); fb.needsUpdate = true; }
  }

  // ---------------------------------------------------------------- lumps: bits of car, glass and wall that fly off, bounce and lie about for a while
  const LN = 72, lumps = Array.from({ length: LN }, () => ({ t: 0 })), lgeo = new THREE.BoxGeometry(1, 0.32, 0.7, 1, 1, 1); { const p = lgeo.attributes.position; for (let i = 0; i < p.count; i++) { const s = Math.sin(p.getX(i) * 12.9 + p.getY(i) * 78.2 + p.getZ(i) * 37.7) * 43758.5, f = s - Math.floor(s); p.setXYZ(i, p.getX(i) * (0.7 + f * 0.6), p.getY(i) * (0.6 + f), p.getZ(i) * (0.6 + f * 0.7)); } lgeo.computeVertexNormals(); }
  const lmesh = new THREE.InstancedMesh(lgeo, new THREE.MeshLambertMaterial(), LN), M4 = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), E3 = new THREE.Euler(), V3 = new THREE.Vector3(), S3 = new THREE.Vector3(), C3 = new THREE.Color(); lmesh.setColorAt(0, C3.set('#fff')); lmesh.count = 0; lmesh.visible = false; lmesh.frustumCulled = false; lmesh.castShadow = true; scene.add(lmesh); let lnext = 0, lany = false;
  function lump(x, h, y, v, size, col, smoky) { const q = lumps[lnext = (lnext + 1) % LN], a = Math.random() * 6.283, s = rand(0.25, 1) * v; q.x = x; q.h = h; q.y = y; q.vx = Math.cos(a) * s; q.vy = Math.sin(a) * s; q.vh = rand(0.5, 1.3) * v; q.s = size * rand(0.5, 1.5); q.a = Math.random() * 6; q.b = Math.random() * 6; q.wa = rand(-14, 14); q.wb = rand(-14, 14); q.t = rand(9, 14); q.col = col; q.smoky = smoky; lany = true; }
  function drawLumps(dt) {
    if (!lany) return; let n = 0; for (const q of lumps) { if (q.t <= 0) continue; q.t -= dt; const g = Math.max(-6, groundH(q.x, q.y)) + q.s * 0.2; if (q.wa || q.vh) { q.vh -= 620 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.h += q.vh * dt; q.a += q.wa * dt; q.b += q.wb * dt; if (q.h < g) { q.h = g; if (q.vh < -70) { q.vh *= -0.34; q.vx *= 0.55; q.vy *= 0.55; q.wa *= 0.5; q.wb *= 0.5; } else { q.vh = q.vx = q.vy = q.wa = q.wb = 0; q.b = Math.round(q.b / Math.PI) * Math.PI; } } else if (q.smoky && dt > 0 && Math.random() < dt * 34) add(SMOKE, q.x, q.h, q.y, 0, 10, 0, 4, 12, 0.9, DARK, 0.4, -10, 1, Math.random() < 0.5 ? 0.7 : 0); }
      const sink = Math.min(1, q.t / 1.5); lmesh.setMatrixAt(n, M4.compose(V3.set(q.x, q.h - (1 - sink) * q.s, q.y), Q4.setFromEuler(E3.set(q.b, q.a, q.b * 0.6)), S3.setScalar(q.s))); lmesh.setColorAt(n++, q.col); }
    lmesh.count = n; lmesh.visible = lany = n > 0; if (n) lmesh.instanceMatrix.needsUpdate = lmesh.instanceColor.needsUpdate = true;
  }

  // ---------------------------------------------------------------- headlight beams: only to be seen where there's something in the air, or it's properly dark
  const BN = 16, bbuf = new Float32Array(BN * 8), bg = quad(), bb = inst(bg, [['aP', 4], ['aD', 4]], bbuf, 8), bm = new THREE.ShaderMaterial({ ...PRE, uniforms: { ...fogU }, vertexShader: `attribute vec4 aP, aD; varying vec2 vU; varying float vA; void main() { vU = vec2(position.x, position.y * 0.5 + 0.5); vec3 a = aD.xyz, c = aP.xyz + a * vU.y * aD.w, s = normalize(cross(a, cameraPosition - c) + 1e-4); vec3 w = c + s * position.x * (3.0 + vU.y * aD.w * 0.24); vA = aP.w * (1.0 - 0.75 * abs(dot(normalize(cameraPosition - aP.xyz), a))); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }`,
    fragmentShader: 'varying vec2 vU; varying float vA; void main() { float e = 1.0 - vU.x * vU.x, y = vU.y; float a = e * e * pow(1.0 - y, 1.7) * smoothstep(0.0, 0.03, y) * vA; gl_FragColor = vec4(vec3(1.0, 0.94, 0.8) * a, 0.0); }' }), bmesh = new THREE.Mesh(bg, bm); bmesh.frustumCulled = false; bmesh.renderOrder = 208; bmesh.visible = false; scene.add(bmesh);
  function beams(cars, cam) {
    let n = 0; const k = now.dark * (0.05 + 0.13 * now.rain + 0.2 * Math.min(1, ATM.G[12] * 1600)); if (tier() && k > 0.012 && !now.inside) for (const c of cars) { if (!(c.lit > 0.05) || !c.len || c.type === 'foot' || c.boat || c.alt > 4 || c.dead || c.sunk > 0) continue; const d = Math.hypot(c.x - cam.position.x, c.y - cam.position.z); if (d > 1100) continue; const ca = Math.cos(c.angle), sa = Math.sin(c.angle), h = (c.z ?? groundH(c.x, c.y)) + (c.type === 'tractor' ? 24 : 14.5), rise = (groundH(c.x + ca * 60, c.y + sa * 60) - groundH(c.x - ca * 20, c.y - sa * 20)) / 80, l = Math.hypot(1, rise - 0.03);
      for (const s of c.bike ? NONE : BOTH) { if (n >= BN) break; const o = n++ * 8; bbuf[o] = c.x + ca * c.len * 0.5 - sa * s * c.wid * 0.31; bbuf[o + 1] = h + rise * c.len * 0.5; bbuf[o + 2] = c.y + sa * c.len * 0.5 + ca * s * c.wid * 0.31; bbuf[o + 3] = k * c.lit * (1 - d / 1100); bbuf[o + 4] = ca / l; bbuf[o + 5] = (rise - 0.03) / l; bbuf[o + 6] = sa / l; bbuf[o + 7] = 230; } }
    bmesh.visible = n > 0; bg.instanceCount = n; if (n) bb.needsUpdate = true;
  }
  const NONE = [0], BOTH = [-1, 1];

  // ---------------------------------------------------------------- passing lights: a bang, a fire, a shot. The two that matter most from where he is
  const lights = Array.from({ length: 14 }, () => ({ x: 0, y: 0, z: 0, reach: 1, r: 0, g: 0, b: 0, R: 0, G: 0, B: 0, t: 0, T: 1, on: 0 })); let lat = 0;
  function light(x, h, y, reach, r, g, b, T = 0.4) { const q = 0.45 + 0.55 * now.dark; r *= q; g *= q; b *= q; const l = lights[lat = (lat + 1) % lights.length]; l.x = x; l.y = h; l.z = y; l.reach = reach; l.R = r; l.G = g; l.B = b; l.t = l.T = T; }
  function pickLights(dt, cam) { let a = null, b = null, av = 0, bv = 0; const p = cam.position; for (const l of lights) { if (l.t <= 0) continue; l.t -= dt; const k = Math.max(0, l.t / l.T); l.r = l.R * k; l.g = l.G * k; l.b = l.B * k; const v = (l.r + l.g + l.b) * l.reach / (300 + Math.hypot(l.x - p.x, l.z - p.z)); if (v > av) { b = a; bv = av; a = l; av = v; } else if (v > bv) { b = l; bv = v; } } ATM.passing(0, now.inside ? null : a); ATM.passing(1, now.inside ? null : b); }

  // ---------------------------------------------------------------- what they're put together into
  const lin = v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4, seen = new Map(), DARK = [0.018, 0.017, 0.016], SOOT = [0.045, 0.042, 0.04], GREY = [0.3, 0.3, 0.3], DUST = [0.32, 0.26, 0.18], WHITE = [0.8, 0.8, 0.8], ORANGE = [1, 0.42, 0.1], WARM = [1, 0.62, 0.3], MUD = [0.075, 0.05, 0.026], WATER = [0.5, 0.56, 0.58], FOAMC = [0.75, 0.78, 0.78];
  const PAINT = ['#8a8f94', '#3a3d40', '#1c1d1f', '#5b6066', '#2a2320', '#4a4d50'].map(c => new THREE.Color(c));
  // (dust's never as orange as it's painted)
  function colour(s) { let c = seen.get(s); if (c) return c; const m = /^rgba?\(([^)]+)\)/.exec(s); if (m) { const v = m[1].split(',').map(Number); c = [lin(v[0] / 255), lin(v[1] / 255), lin(v[2] / 255), v[3] ?? 1]; } else { C3.set(s); c = [C3.r, C3.g, C3.b, 1]; } c.hot = c[0] > 0.7 && c[1] > 0.05 && c[1] < 0.62 && c[2] < 0.12; c.blue = c[2] > c[0] * 1.15 && c[2] > 0.3; c.brown = c[0] > c[2] * 1.7 && c[0] < 0.4; if (c.brown) { const l = c[0] * 0.35 + c[1] * 0.55 + c[2] * 0.1; for (let k = 0; k < 3; k++) c[k] += (l * [1.12, 1, 0.82][k] - c[k]) * 0.55; } if (seen.size < 200) seen.set(s, c); return c; }
  const less = n => { const q = n * [0.4, 0.7, 1, 1.4][tier()], k = Math.floor(q); return k + (Math.random() < q - k ? 1 : 0); };
  let focus = { x: 0, y: 0 };
  function smoke(x, h, y, size, c, a, life, rise = 20, spd = 12, heat = 0, grow = 1.4) { const q = Math.random() * 6.283, v = Math.random() * spd; add(SMOKE, x, h, y, Math.cos(q) * v, rise * rand(0.7, 1.3), Math.sin(q) * v, size * rand(0.7, 1.3), size * grow / life * 1.6, life * rand(0.75, 1.25), c, a, 0, 0.9, heat); }
  // the engine's puff(), done properly. True: it's been dealt with
  function puff(x, y, n, col, spd, size, life, grav, type, z0) {
    if (type !== 'puff' && type !== 'flame' && type !== 'star' && type !== 'drop' && type !== 'straw') return false; if (now.inside) return false; if (Math.abs(x - focus.x) + Math.abs(y - focus.y) > 5200) return true; const c = colour(col), g = groundH(x, y), h = Math.max(g, 0) + z0;
    if (type === 'flame' && n >= 12 && size >= 8) { blast(x, y, h, n >= 30 ? 1 : 0.55); return true; }
    if (type === 'puff' && n >= 20 && size >= 16) return true;   // (the smoke that goes with one of those: it has its own)
    if (type === 'star' && n >= 12 && spd >= 280) return true;
    if (type === 'puff' && c.hot) type = 'flame'; if (type === 'puff' && grav >= 100 && !(c[0] > 0.7 && c[2] > 0.7)) type = c.blue || c.brown ? 'drop' : 'straw'; if (type === 'puff' && grav >= 200) type = 'drop';
    if (type === 'puff' && c.brown && now.wet > 0.45 && size > 5 && z0 > 10) { for (let k = less(3); k > 0; k--) { const q = Math.random() * 6.3, v = rand(20, 80); add(DROP, x, g + 5, y, Math.cos(q) * v, rand(50, 150), Math.sin(q) * v, rand(0.7, 1.9), 0, 0.9, MUD, 1, 420, 0.4, 0.2); } if (Math.random() < 0.5) return true; }   // (wet ground throws muck, not dust)
    for (let k = less(n); k > 0; k--) {
      const q = Math.random() * 6.283, v = Math.random() * spd, s = size * rand(0.6, 1.4), T = life * rand(0.6, 1.2), X = Math.cos(q) * v, Y = Math.sin(q) * v;
      if (type === 'puff') add(SMOKE, x, h, y, X, rand(8, 30) + (grav < 0 ? -grav * 0.5 : 0), Y, s * 1.5, s * 3.4 / Math.max(0.5, life), T * 1.7, c, c[3] * (s > 5 ? 0.62 : 0.8), 0, 1.1, 0);
      else if (type === 'flame') { add(FLAME, x + X * 0.06, h, y + Y * 0.06, X * 0.5, rand(20, 60), Y * 0.5, s * 1.3, -s * 0.5, T * 1.2, c, 0.95, -40, 1.5, 1); }
      else if (type === 'star') { const e = rand(-0.4, 1); add(SPARK, x, h, y, X * 1.4, spd * e * 0.9, Y * 1.4, clamp(s * 0.13, 0.35, 0.9), 0, T * 1.1, c, 1, grav > 0 ? grav * 1.2 : 240, 1.1); }
      else if (type === 'drop') add(DROP, x, h, y, X, (c.blue ? rand(50, 190) : rand(120, 340)) * Math.min(1, spd / 110 + 0.2) * (grav ? 1 : 0.3), Y, c.blue ? clamp(s * 0.16, 0.4, 1) : clamp(s * 0.34, 0.5, 2.6), 0, T * 1.5, c, c.blue ? 0.7 : 1, Math.max(grav, 260), 0.3, c.blue ? 1 : 0.4);
      else add(CHIP, x, h, y, X, rand(60, 240), Y, clamp(s * 0.45, 0.8, 2.6), 0, T * 2, c, 1, Math.max(grav, 320), 1.2);
    }
    if (type === 'star' && n >= 3) { add(GLOW, x, h, y, 0, 0, 0, 8 + size * 2, 0, 0.12, c, 0.5); if (n < 12 && spd > 70 && spd < 130) for (let k = less(2); k > 0; k--) smoke(x, h, y, 3, GREY, 0.3, 0.5, 12, 20); }
    if (type === 'drop' && c.blue && n >= 14) splash(x, y, clamp(n / 26, 0.5, 1.5), h);
    return true;
  }
  function splash(x, y, s, h = 2 + level(x, y)) { for (let k = less(12 * s); k > 0; k--) { const q = Math.random() * 6.283, v = rand(20, 80) * s; add(SMOKE, x + Math.cos(q) * 8 * s, h, y + Math.sin(q) * 8 * s, Math.cos(q) * v, rand(60, 170) * s, Math.sin(q) * v, rand(6, 11) * s, 16 * s, rand(0.6, 1.1), FOAMC, 0.5, 240, 0.8); } if (inRiver(x, y, 0)) { lay(FOAM, x, y, 34 * s, 0.9, 5); lay(FOAM, x + rand(-9, 9), y + rand(-9, 9), 55 * s, 0.6, 7); lay(RING, x, y, 70 * s, 0.35, 1.3); } }
  // a proper bang: a white flash, a ball of fire that rolls up and goes black, a ring running out along the ground, sparks, lumps, and a burnt patch
  function blast(x, y, h, s = 1, lumpy = true) {
    const g = Math.max(0, groundH(x, y)), low = h - g < 90, rich = tier(); light(x, h + 30, y, 760 * s, 7 * s, 3.4 * s, 1.2 * s, 0.4); light(x, h + 14, y, 420 * s, 3, 1.15, 0.26, 2); add(GLOW, x, h + 10, y, 0, 0, 0, 260 * s, 0, 0.16, WARM, CALM ? 0.35 : 0.9); add(GLOW, x, h + 10, y, 0, 30, 0, 130 * s, 40, 0.5, ORANGE, 0.55);
    for (let k = less(22); k > 0; k--) { const u = rand(-0.15, 1), a = Math.random() * 6.283, q = Math.sqrt(1 - u * u), v = rand(50, 210) * s; add(SMOKE, x + Math.cos(a) * 9 * s, h + rand(0, 14), y + Math.sin(a) * 9 * s, Math.cos(a) * q * v, u * v * 0.9 + 50, Math.sin(a) * q * v, rand(12, 22) * s, 62 * s, rand(0.7, 1.7), DARK, 0.96, -26, 2.4, rand(1.15, 1.7)); }
    for (let k = less(16); k > 0; k--) { const a = Math.random() * 6.283, v = rand(8, 46) * s; const i = add(SMOKE, x + Math.cos(a) * v * 0.5, h + rand(6, 40) * s, y + Math.sin(a) * v * 0.5, Math.cos(a) * v, rand(50, 120) * s, Math.sin(a) * v, rand(20, 32) * s, 52 * s, rand(2.4, 5), SOOT, 0.8, -4, 0.7, 0); D[i + 6] = -rand(0.02, 0.1); }
    if (low) { for (let k = less(20); k > 0; k--) { const a = k * 0.3142 + rand(-0.2, 0.2), v = rand(210, 330) * s; add(SMOKE, x + Math.cos(a) * 14, g + 5, y + Math.sin(a) * 14, Math.cos(a) * v, rand(4, 22), Math.sin(a) * v, rand(7, 12) * s, 40 * s, rand(0.8, 1.6), inRiver(x, y, 0) ? FOAMC : DUST, 0.5, 0, 2.6); } lay(RING, x, y, 230 * s, 0.9, 0.45); if (inRiver(x, y, 0)) splash(x, y, 1.6 * s, 4); else { lay(SCORCH, x, y, 112 * s, 1.15, 75); } }
    for (let k = less(46); k > 0; k--) { const u = rand(0, 1), a = Math.random() * 6.283, q = Math.sqrt(1 - u * u * 0.8), v = rand(160, 430) * s; add(SPARK, x, h + 6, y, Math.cos(a) * q * v, u * v + 40, Math.sin(a) * q * v, rand(0.5, 1.1), 0, rand(0.5, 1.5), Math.random() < 0.4 ? WARM : ORANGE, 1, 380, 0.7); }
    if (lumpy) for (let k = less(20 * s); k > 0; k--) lump(x + rand(-14, 14), h + 6, y + rand(-10, 10), rand(150, 330) * s, rand(3, 9), PAINT[Math.random() * PAINT.length | 0], k % 3 === 0 && rich > 0);
  }
  // something burning: called each step (or each frame) while it does
  function fire(x, y, h, s, dt, key = null) {
    const r = tier() ? 1 : 0.55; let k; if ((k = roll(24 * s * r, dt))) while (k--) add(FLAME, x + rand(-13, 13) * s, h + rand(-4, 5) * s, y + rand(-13, 13) * s, 0, rand(20, 46), 0, rand(13, 26) * s, 6, rand(0.45, 0.95), ORANGE, 0.95, -20, 0.6, 1); if ((k = roll(6 * s * r, dt))) while (k--) add(SMOKE, x + rand(-8, 8) * s, h + rand(46, 60) * s, y + rand(-8, 8) * s, rand(-8, 8), rand(62, 94), rand(-8, 8), rand(7, 12) * s, 24 * s, rand(2.4, 4.6), Math.random() < 0.5 ? DARK : SOOT, 0.56, -5, 0.35, Math.random() < 0.35 ? 0.65 : 0);
    if ((k = roll(8 * s * r, dt))) while (k--) add(SPARK, x + rand(-10, 10) * s, h + 14 * s, y + rand(-10, 10) * s, rand(-34, 34), rand(60, 150), rand(-34, 34), rand(0.35, 0.7), 0, rand(0.8, 2), ORANGE, 1, -24, 0.9); const o = key || fireL; o.flT = (o.flT || 0) - dt; if (o.flT <= 0) { o.flT = 0.09; const f = rand(0.75, 1.15) * s; light(x + rand(-5, 5), h + 24 * s, y + rand(-5, 5), 320 * Math.sqrt(s), 3.6 * f, 1.35 * f, 0.3 * f, 0.22); }
  }
  const fireL = {}, roll = (rate, dt) => { const q = rate * dt, k = Math.floor(q); return k + (Math.random() < q - k ? 1 : 0); };

  // ---------------------------------------------------------------- the world's own: what cars, boats and chimneys give off without being asked
  const CK = (x, y) => Math.floor(x / 1500) * 8192 + Math.floor(y / 1500); let R = null, peds = null, chims = null, chimT = 0, near = [];
  function frame(dt, cars, on) {
    const x = focus.x, y = focus.y; peds = on && R ? R.G.peds : null; list = cars; if (!on || dt <= 0 || now.inside) return; const cold = now.dark > 0.3 || now.wet > 0.5 ? 1 : 0.45;
    for (const c of cars) {
      if (!c.len || c.type === 'foot') continue; const d = Math.abs(c.x - x) + Math.abs(c.y - y); if (d > 2000) continue; const v = Math.hypot(c.vx, c.vy), ca = Math.cos(c.angle), sa = Math.sin(c.angle);
      if (c.boat) { wake(c, v, ca, sa, dt); continue; }
      if (c.dead || c.sunk > 0 || c.alt > 6) continue; const h = c.z ?? groundH(c.x, c.y);
      if (d < 900 && !c.bike && (c === R?.car || c.ai) && c.type !== 'tractor') for (let k = roll((v < 60 ? 5 : v < 260 ? 7 : 2) * cold * (tier() ? 1 : 0.4), dt); k > 0; k--) add(SMOKE, c.x - ca * c.len * 0.52 + sa * c.wid * 0.28, h + 6, c.y - sa * c.len * 0.52 - ca * c.wid * 0.28, c.vx * 0.35 - ca * 16, 5, c.vy * 0.35 - sa * 16, 2.2, 9, 0.9, GREY, 0.2 * cold + 0.05, -6, 1.6);
      if (v > 170 && now.wet > 0.25 && d < 1300) for (let k = roll(Math.min(1, v / 600) * 26 * now.wet * (tier() ? 1 : 0.4), dt); k > 0; k--) { const s = Math.random() < 0.5 ? -1 : 1; add(DROP, c.x - ca * c.len * 0.4 - sa * s * c.wid * 0.38, h + 3, c.y - sa * c.len * 0.4 + ca * s * c.wid * 0.38, c.vx * 0.4 - sa * s * rand(10, 50), rand(30, 110), c.vy * 0.4 + ca * s * rand(10, 50), rand(0.4, 1), 0, 0.6, WATER, 0.55, 380, 0.5, 1); }
    }
    if (chims && tier() && (chimT -= dt) < 0) { chimT = 1.5; near.length = 0; for (const i of [-1500, 0, 1500]) for (const j of [-1500, 0, 1500]) for (const c of chims.get(CK(x + i, y + j)) || []) if (Math.abs(c.x - x) + Math.abs(c.y - y) < 1500 && near.length < 7) near.push(c); }   // turf smoke from a few of the chimneys, mornings and evenings
    if (near.length && tier() && now.chim > 0) for (const c of near) for (let k = roll(1.5 * now.chim, dt); k > 0; k--) add(SMOKE, c.x, c.h, c.y, rand(-3, 3), rand(16, 26), rand(-3, 3), 5, 10, rand(3, 5.5), GREY, 0.26, -2, 0.3);
  }
  let list = [];
  function wake(c, v, ca, sa, dt) {   // froth off the stern and both shoulders, spray off the bow when she's shifting
    if (v < 18) return; c.wakeD = (c.wakeD || 0) + v * dt; const s = clamp(v / 330, 0.25, 1.4), w = c.wid / 34; while (c.wakeD > 13) { c.wakeD -= 13; const i = lay(FOAM, c.x - ca * c.len * 0.5, c.y - sa * c.len * 0.5, 15 * w + 9 * s, 0.85 * Math.min(1, s), 3.4 + 2 * s); F[i + 4] = c.angle; for (const q of BOTH) lay(FOAM, c.x + ca * c.len * 0.1 - sa * q * c.wid * 0.55, c.y + sa * c.len * 0.1 + ca * q * c.wid * 0.55, 9 + 8 * s, 0.55 * Math.min(1, s), 2.6); }
    const lv = level(c.x, c.y) + 3; if (v > 120) for (let k = roll(30 * s, dt); k > 0; k--) { const q = Math.random() < 0.5 ? -1 : 1; if (Math.random() < 0.35) add(SMOKE, c.x + ca * c.len * 0.3 - sa * q * c.wid * 0.45, lv, c.y + sa * c.len * 0.3 + ca * q * c.wid * 0.45, c.vx * 0.5 - sa * q * 40 * s, 34 * s, c.vy * 0.5 + ca * q * 40 * s, 4, 20, 0.6, FOAMC, 0.4, 90, 1); else add(DROP, c.x + ca * c.len * 0.34 - sa * q * c.wid * 0.45, lv, c.y + sa * c.len * 0.34 + ca * q * c.wid * 0.45, c.vx * 0.6 - sa * q * rand(30, 90) * s, rand(40, 120) * s, c.vy * 0.6 + ca * q * rand(30, 90) * s, rand(0.25, 0.6), 0, 0.6, WATER, 0.45, 330, 0.4, 1); }
  }
  let last = 0; const dtOf = () => { const t = uWet.value[1], d = t - last; last = t; return d > 0 && d < 0.2 ? d : 0; };
  function view(cam, car) {   // just before it's drawn
    focus.x = car.x; focus.y = car.y; const dt = dtOf(); amb.value.copy(hemi.color).multiplyScalar(hemi.intensity * 0.31); C3.copy(sun.color).multiplyScalar(sun.intensity / Math.PI); sunC.value.copy(C3); cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
    pickLights(dt, cam); drawLumps(dt); sortOut(dt, cam); ground(dt, list, peds, cam); beams(list, cam);
  }

  // ---------------------------------------------------------------- drops on the lens: the picture itself, upside down and small in each, as a real drop shows it
  let lensT = null, LW = 0, LH = 0, drops = null; const LD = 46, lbuf = new Float32Array(LD * 4), lg = quad(), lb = inst(lg, [['aP', 4]], lbuf, 4), ls = new THREE.Scene(), lc = new THREE.OrthographicCamera(), uL = { t: { value: null }, uAsp: { value: 1.7 } };
  const lm = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false, uniforms: uL, vertexShader: 'attribute vec4 aP; varying vec2 vU, vP; varying float vA; uniform float uAsp; void main() { vU = position.xy; vA = aP.w; vec2 s = vec2(aP.z / uAsp, aP.z * 1.15); vP = aP.xy; gl_Position = vec4((aP.xy + position.xy * s) * 2.0 - 1.0, 0.0, 1.0); }',
    fragmentShader: `varying vec2 vU, vP; varying float vA; uniform sampler2D t; void main() { vec2 u = vU; u.x *= 1.0 + 0.22 * u.y; float r = length(u); if (r > 1.0) discard; vec2 q = clamp(vP - u * (0.1 + 0.12 * r * r), 0.002, 0.998); vec3 c = texture2D(t, q).rgb; c *= 1.16 - 0.26 * smoothstep(0.62, 1.0, r) * (0.6 + 0.4 * u.y); c = max(c, texture2D(t, vP).rgb * 0.72) + 0.02; c += 0.3 * smoothstep(0.24, 0.0, length(u - vec2(-0.34, 0.42))); gl_FragColor = vec4(c, smoothstep(1.0, 0.8, r) * vA); }` });
  { const m = new THREE.Mesh(lg, lm); m.frustumCulled = false; ls.add(m); }
  function lens(cam, car, dt) {
    if (tier() < 2 || CALM || now.inside) { if (lensT && drops?.length) drops.length = 0; return; } const wet = now.rain > 0.12, v = Math.hypot(car.vx || 0, car.vy || 0), driving = car.type !== 'foot'; drops ||= []; if (!wet && !drops.length) return;
    dt = Math.min(dt, 0.05); const top = (tier() > 2 ? 44 : 30) * (driving ? 1 : 0.35); if (wet && drops.length < top && Math.random() < dt * (driving ? 5 + v / 55 : 1.6) * (0.4 + now.rain)) drops.push({ x: Math.random(), y: 0.12 + Math.random() * 0.9, s: 0.004 + Math.random() ** 3 * 0.021, a: 0, v: 0, t: rand(1.5, 5) });
    let n = 0; for (let i = drops.length - 1; i >= 0; i--) { const d = drops[i]; d.t -= dt; d.a = Math.min(1, d.a + dt * 9); if (d.s > 0.011 || d.v > 0) { d.v += (d.s * (driving ? 9 + v * 0.02 : 7) * (0.4 + Math.random() * 1.5) - d.v) * dt * 1.6; d.y -= d.v * dt; d.x += (d.x - 0.5) * v * 0.00035 * dt * 6 + (Math.random() - 0.5) * d.v * dt * 0.5; d.s -= d.v * dt * 0.02; } if (d.t < 0) d.s -= dt * 0.008; if (d.s < 0.0022 || d.y < -0.05) { drops[i] = drops[drops.length - 1]; drops.pop(); continue; } }
    for (const d of drops) { const o = n++ * 4; lbuf[o] = d.x; lbuf[o + 1] = d.y; lbuf[o + 2] = d.s; lbuf[o + 3] = d.a; if (n >= LD) break; } if (!n) return;
    const s = renderer.getDrawingBufferSize(SZ); if (!lensT || LW !== s.x || LH !== s.y) { lensT?.dispose(); LW = s.x; LH = s.y; lensT = new THREE.FramebufferTexture(LW, LH); lensT.minFilter = lensT.magFilter = THREE.LinearFilter; uL.t.value = lensT; } uL.uAsp.value = LW / LH;
    renderer.copyFramebufferToTexture(lensT); lg.instanceCount = n; lb.needsUpdate = true; const auto = renderer.autoClear; renderer.autoClear = false; renderer.render(ls, lc); renderer.autoClear = auto;
  }
  const SZ = new THREE.Vector2();

  // the game: what goes bang and who's shooting (called once by game/roam.js)
  function attach(r) {
    R = r; const bs = r.E.buildings; chims = new Map(); for (let i = 0; i < bs.length; i++) { const b = bs[i], f = b.front; if (!f || b.shed || b.church || b.label || (i * 7919) % 5) continue; const two = b.levels > 1, hw = two ? 10 + Math.min(3, b.levels) * 34 : 43, dp = f.D > 104 ? 80 : f.D; { const q = { x: f.x + f.tx * 9 - f.nx * dp / 2, y: f.y + f.ty * 9 - f.ny * dp / 2, h: f.base + hw + Math.min(two ? 34 : 30, dp * 0.37) + 17 }, k = CK(q.x, q.y); if (!chims.has(k)) chims.set(k, []); chims.get(k).push(q); } }
    r.on('shot', (x, y, owner, id) => { if (id === 'fists' || id === 'eggs' || id === 'hurl' || id === 'pan') return; const c = owner && owner.angle !== undefined ? owner.face ?? owner.angle : 0, h = groundH(x, y) + 24; light(x, h, y, 170, 3.4, 2, 0.8, 0.09); add(GLOW, x, h, y, Math.cos(c) * 40, 0, Math.sin(c) * 40, 13, 0, 0.08, WARM, 0.9); smoke(x, h, y, 3, GREY, 0.4, 0.7, 12, 10); });
    return api;
  }
  // game/combat-gear.js's own smoke and sparks, put through here as well (called once by game/combat.js)
  function takeOver(gear) {
    const s0 = gear.smoke.add, p0 = gear.spark.add; gear.smoke.add = (x, h, y, vx, vh, vy, size, grow, life, col, a = 1, g = 0, drag = 1.2) => { if (now.inside) return s0(x, h, y, vx, vh, vy, size, grow, life, col, a, g, drag); add(SMOKE, x, h, y, vx, vh, vy, size * 1.25, grow * 1.5, life * 1.25, colour(col), a, g, drag); };
    gear.spark.add = (x, h, y, vx, vh, vy, size, grow, life, col, a = 1, g = 0, drag = 1.2) => { if (now.inside) return p0(x, h, y, vx, vh, vy, size, grow, life, col, a, g, drag); if (size > 9 || Math.abs(vx) + Math.abs(vh) + Math.abs(vy) < 5) add(GLOW, x, h, y, vx, vh, vy, size * 1.4, grow, life, colour(col), a * 0.7); else add(SPARK, x, h, y, vx, vh, vy, clamp(size * 0.17, 0.35, 1), 0, life, colour(col), a, g, drag); };
  }
  function clear() { for (let i = 17; i < D.length; i += W) D[i] = 0; for (let i = 11; i < F.length; i += FW) F[i] = 0; for (const q of lumps) q.t = 0; for (const l of lights) l.t = 0; if (drops) drops.length = 0; }
  const api = { puff, blast, fire, smoke, light, splash, lump, frame, view, lens, attach, takeOver, clear, add, scorch: (x, y, r, a = 0.9, T = 60) => lay(SCORCH, x, y, r, a, T), foam: (x, y, r, a = 0.8, T = 4) => lay(FOAM, x, y, r, a, T), KIND: { SMOKE, FLAME, SPARK, DROP, CHIP, GLOW }, get live() { return live; } };
  return api;
}
