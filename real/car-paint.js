// What every car, van, lorry, boat and aeroplane is painted with: one Lambert shader with clear coat, metal flake, grooves you can see the
// depth of, muck that gathers low down and rinses off in the rain, water standing on the roof, lamps that light one by one, scrapes down to
// the bare metal, and (when it's gone up) a burnt-out shell. real/cars.js, real/garage-cars.js and real/craft-models.js all draw with it.
//
// The picture sheet's alpha says what a spot is: 1 solid, 0.7 to 1 a groove in something solid (how deep), about 0.5 window glass, about 0.25
// a lamp. Which lamp is told by its colour and which end it's on: orange an indicator (left or right by z), red at the tail, white a
// headlamp at the front or a reversing lamp at the back.
// aM (per corner): gloss (1 is paint; 2 to 5 paint that's been hit, the more the worse), metal, and glass: 0 see-through, 1 dark, WHEEL parts
// of a wheel (TYRE its rubber), 2 and up broken (see game/craft.js).
// Each car has its own material, but they're all one compiled program. material.userData.look is what game/carlook.js sets:
//   lamp (x headlamps, y left indicator, z right, w reversing), wear (x muck, y wet, z how rusted, w burnt: 1 cold, up to 2 still glowing)
export const TYRE = 0.3, WHEEL = 0.45;
export const FINE = { value: 1 };   // 0: the plain version, for low graphics

export function makePaint(THREE, { AIR, SKY, sunDir }) {
  return function carMat(sheet, from, to) {
    const m = new THREE.MeshLambertMaterial({ map: sheet, vertexColors: true, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide, alphaToCoverage: true,
      // plain overwrite, but keep the canvas's own alpha at 1 (the page would show through otherwise)
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor });
    const uTail = { value: 0.4 }, uFrom = { value: new THREE.Color(from || '#000') }, uTo = { value: new THREE.Color(to || '#000') }, uLamp = { value: new THREE.Vector4(0, 0, 0, 0) }, uWear = { value: new THREE.Vector4(0, 0, 0, 0) };
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, { uTail, uFrom, uTo, uLamp, uWear, uFine: FINE });
      sh.vertexShader = 'attribute vec3 aM; varying vec3 vM; varying vec3 vP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vM = aM; vP = position;');
      sh.fragmentShader = `varying vec3 vM; varying vec3 vP; uniform float uTail, uFine; uniform vec3 uFrom, uTo; uniform vec4 uLamp, uWear;
        ${AIR ? `uniform vec4 uAir[6];\n#define SUN uAir[5].xyz\n#define DAY uAir[1].w` : `const vec3 SUN = vec3(${sunDir.x.toFixed(4)}, ${sunDir.y.toFixed(4)}, ${sunDir.z.toFixed(4)});\n#define DAY 1.0`}
        float cH(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
        float cN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(cH(i), cH(i + vec2(1.0, 0.0)), f.x), mix(cH(i + vec2(0.0, 1.0)), cH(i + vec2(1.0, 1.0)), f.x), f.y); }
        vec3 carSky(vec3 d) {   // what a panel mirrors: the game's sky, soft cloud, a line of hedges and houses, the road
          float y = d.y, az = atan(d.z, d.x);
          vec3 c = mix(${SKY[0]}, ${SKY[1]}, smoothstep(0.0, 0.2, y)); c = mix(c, ${SKY[2]}, smoothstep(0.18, 0.9, y));
          vec2 q = d.xz / (max(y, 0.0) + 0.35);
          float cl = sin(q.x * 3.1 + sin(q.y * 2.3) * 1.3) * sin(q.y * 2.7 + sin(q.x * 1.9)); c = mix(c, vec3(1.0, 0.98, 0.95) * DAY, smoothstep(0.0, 0.7, cl) * 0.6 * smoothstep(0.05, 0.3, y));
          float hedge = 0.07 + 0.05 * sin(az * 5.0) + 0.03 * sin(az * 13.0 + 1.0) + 0.015 * sin(az * 41.0);
          vec3 g = mix(vec3(0.03, 0.045, 0.025), vec3(0.115, 0.11, 0.105), smoothstep(-0.02, -0.3, y));
          return mix(g * DAY, c, smoothstep(hedge - 0.02, hedge + 0.025, y));
        }
        float groove(float a) { return clamp((a - 0.72) * 3.7, 0.0, 1.0) * 0.26; }
        vec3 bumped(vec3 N, vec3 p, vec2 dh, float fd) { vec3 sx = dFdx(p), sy = dFdy(p), r1 = cross(sy, N), r2 = cross(N, sx); float det = dot(sx, r1) * fd; vec3 q = abs(det) * N - sign(det) * (dh.x * r1 + dh.y * r2); float l = dot(q, q); return l > 1e-16 ? q * inversesqrt(l) : N; }\n`
        + sh.fragmentShader.replace('#include <common>', AIR ? THREE.ShaderChunk.common.replace('uniform vec4 uAir[6];', '') : '#include <common>')
        .replace('#include <color_fragment>', `
          float tA = diffuseColor.a, lampK = 1.0 - smoothstep(0.32, 0.4, tA), glassK = (1.0 - lampK) * (1.0 - smoothstep(0.58, 0.66, tA)), near = uFine * (1.0 - smoothstep(260.0, 420.0, vViewPosition.z));
          #include <color_fragment>
          diffuseColor.a = 1.0; float gloss = vM.x, metalK = vM.y, wheelK = step(0.2, vM.z) * step(vM.z, 0.6), tyreK = wheelK * step(vM.z, 0.375), hurt = clamp((gloss - 1.9) / 3.1, 0.0, 1.0), paintK = step(0.88, gloss) * (1.0 - step(1.16, gloss) * step(gloss, 1.9)) * (1.0 - lampK) * (1.0 - glassK) * (1.0 - wheelK), bareK = 0.0, dip = 0.0;
          if (gloss > 1.9) gloss = 1.0 - 0.6 * hurt;
          if (!gl_FrontFacing) { if (glassK > 0.5) discard; diffuseColor.rgb = vec3(0.022, 0.022, 0.025); gloss = 0.0; metalK = 0.0; paintK = 0.0; hurt = 0.0; }
          gloss *= mix(0.3, 1.0, smoothstep(0.004, 0.03, max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b))));
          if (glassK > 0.5) { diffuseColor.a = vM.z > 0.5 ? 1.0 : 0.5 + min(vM.z, 0.0); diffuseColor.rgb = vec3(0.012, 0.017, 0.02); gloss = 2.4; metalK = 0.0; if (uWear.w > 0.5) discard;
            if (vM.z > 1.9) {   // hit (see game/craft.js): crazed all over, or not there any more
              if (vM.z > 2.75) discard; vec2 cp = vMapUv * 90.0, ci = floor(cp), cf = fract(cp); float d1 = 9.0, d2 = 9.0;
              for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 o = vec2(float(i), float(j)), h = fract(sin(vec2(dot(ci + o, vec2(127.1, 311.7)), dot(ci + o, vec2(269.5, 183.3)))) * 43758.5); float d = length(o + h - cf); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
              float ck = 1.0 - smoothstep(0.03, 0.11, d2 - d1); diffuseColor.rgb = mix(vec3(0.05, 0.06, 0.065), vec3(0.75, 0.8, 0.82), ck); diffuseColor.a = 0.6 + 0.4 * ck; gloss = 1.0 - 0.8 * ck; } }
          float lampOut = vM.z > 1.9 || uWear.w > 0.5 ? lampK : 0.0; if (lampOut > 0.5) { diffuseColor.rgb *= 0.12; lampK = 0.0; gloss = 0.3; }
          float fromL = uFrom.r + uFrom.g + uFrom.b;
          if (fromL > 0.0) {
            float dL = diffuseColor.r + diffuseColor.g + diffuseColor.b, same = (1.0 - smoothstep(0.08, 0.17, distance(diffuseColor.rgb / max(dL, 0.001), uFrom / fromL))) * smoothstep(0.0, 0.02, dL) * (1.0 - lampK);
            vec3 fc = uFrom / fromL - 0.3333, cc = diffuseColor.rgb / max(dL, 0.001) - 0.3333; float fs = dot(fc, fc), pale = fs > 0.12 ? clamp(1.0 - dot(cc, fc) / fs, 0.0, 1.0) : 0.0; if (fs > 0.12) same = max(same, (1.0 - smoothstep(0.05, 0.1, distance(cc, fc * (1.0 - pale)))) * (1.0 - smoothstep(0.55, 0.8, pale)) * smoothstep(0.0, 0.02, dL) * (1.0 - lampK));   // (or it with some white in it: a crease catching the light)
            float k = min(dL / fromL, 1.6); diffuseColor.rgb = mix(diffuseColor.rgb, uTo * k + pale * 0.12, same);
          }
          vec2 onP = vec2(vP.x + vP.z * 0.73, vP.y + vP.z * 0.21);
          if (tyreK > 0.5 && near > 0.0) {   // tread across the running face, and a rib or two round the wall of it
            float an = atan(vP.y, vP.x), rr = length(vP.xy), zz = abs(vP.z); vec3 fN = normalize(cross(dFdx(vP), dFdy(vP))); float flat_ = step(0.6, abs(fN.z)), w = fwidth(an) * 9.0;
            float t = step(0.5, fract(an * 6.1 + zz * 0.55)) * step(0.28, zz) + (1.0 - step(0.2, abs(zz - 0.95))); t = mix(clamp(t, 0.0, 1.0), step(0.9, sin(rr * 11.0)) + step(0.55, sin(an * 34.0)) * step(0.35, sin(rr * 7.0)) * 0.6, flat_);
            diffuseColor.rgb *= mix(1.0, 1.0 - 0.6 * t * (1.0 - flat_) + 0.35 * t * flat_, near); }
          if (paintK > 0.5) {
            float old = uWear.z; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * (0.72 + 0.28 * diffuseColor.rgb / (max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)) + 0.02)), 0.75);   // (a deeper colour than the sheet's: paint under lacquer)
            if (near > 0.0 && metalK > 0.15) { float fl = cH(floor(onP * 9.0) + floor(vP.z * 9.0)); diffuseColor.rgb *= 1.0 + (fl - 0.45) * 0.5 * metalK * near; }
            if (hurt > 0.03) {   // scraped: through the colour to the primer, and through that to the metal
              float sc = cN(vec2(onP.x * 0.3 + onP.y * 0.25, onP.y * 3.1)) * 0.5 + cN(vec2(onP.x * 0.7, onP.y * 9.0)) * 0.3 + cN(onP * 0.45 + 5.0) * 0.2, aa = 0.03 + min(0.3, fwidth(onP.y) * 1.2), k1 = smoothstep(0.66 - aa, 0.66 + aa, sc + hurt * 0.2) * 0.85, k2 = smoothstep(0.8 - aa, 0.8 + aa, sc + hurt * 0.2) * 0.8;
              diffuseColor.rgb = mix(diffuseColor.rgb * (1.0 - 0.35 * hurt), diffuseColor.rgb * 0.25 + vec3(0.075, 0.072, 0.07), k1); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.2, 0.2, 0.205), k2); bareK = max(k1 * 0.6, k2); gloss *= 1.0 - 0.6 * k1; dip = k1 * 0.05; }
            if (old > 0.02) { float r = cN(onP * 0.28 + 7.0) * 0.6 + cN(onP * 1.1) * 0.3 + cN(onP * 4.0) * 0.1, lo = 1.0 - smoothstep(3.0, 11.0, vP.y), k = smoothstep(0.76, 0.9, r + old * (0.02 + 0.42 * lo)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.085, 0.045), smoothstep(0.66, 0.8, r + old * (0.02 + 0.42 * lo)) * (0.12 + 0.3 * lo)); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.17, 0.065, 0.025), vec3(0.08, 0.034, 0.018), cN(onP * 3.0)), k * 0.9); gloss *= 1.0 - 0.95 * k; metalK *= 1.0 - k; }
          }
          // muck: up from the sills, heavier behind the wheels, in streaks; a wet car's is darker and shinier, and going
          float muck = 0.0; if (uWear.x > 0.01 && lampK + glassK < 0.5) {
            float n = uFine > 0.5 ? cN(onP * vec2(0.45, 0.8)) * 0.6 + cN(onP * vec2(1.9, 2.6)) * 0.4 : 0.5, top = 4.0 + uWear.x * 13.0;
            muck = wheelK > 0.5 ? uWear.x * (0.35 + 0.5 * n) * (1.0 - 0.45 * tyreK) : clamp(uWear.x * 1.15 * smoothstep(top, 2.0, vP.y + (n - 0.5) * 13.0) * (0.75 + 0.5 * n) + uWear.x * uWear.x * 0.35 * n, 0.0, 0.92);
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.15, 0.102, 0.06) * (1.0 - 0.45 * uWear.y) * (0.75 + 0.5 * n), muck); gloss *= 1.0 - muck * (0.95 - 0.5 * uWear.y); metalK *= 1.0 - muck; }
          if (uWear.w > 0.5) {   // burnt out
            float n = cN(onP * 0.42 + 3.0) * 0.55 + cN(onP * 1.7) * 0.3 + cN(onP * 6.0) * 0.15; float up = smoothstep(4.0, 30.0, vP.y + (n - 0.5) * 14.0); diffuseColor.rgb = mix(vec3(0.02, 0.017, 0.015), vec3(0.062, 0.03, 0.018), smoothstep(0.3, 0.75, n) * (0.35 + 0.65 * up)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.1, 0.092, 0.086), smoothstep(0.45, 0.95, cN(onP * vec2(0.3, 0.16) + 11.0) * 0.7 + cN(onP * 1.3) * 0.3) * 0.7 * up); gloss = 0.02; metalK = 0.0; paintK = 0.0; dip = cN(onP * 2.2) * 0.12; }
          diffuseColor.rgb *= 1.0 - 0.8 * metalK;
          float sunk = near * (1.0 - lampK) * (1.0 - glassK) * (1.0 - smoothstep(0.76, 0.97, tA)); diffuseColor.rgb *= 1.0 - 0.75 * sunk; gloss *= 1.0 - 0.9 * sunk;   // (no light gets down a shut line)
          vec3 lampC = vec3(0.0); if (lampK > 0.0) {
            vec3 lc = diffuseColor.rgb; float white = step(lc.r * 0.42, lc.b), amber = (1.0 - white) * step(lc.r * 0.11, lc.g) * step(0.3, lc.r), bl = dot(lc, vec3(0.333)), front = step(0.0, vP.x);
            float on = white > 0.5 ? front > 0.5 ? uLamp.x * (0.35 + 2.6 * bl * bl) * 2.2 : uLamp.w * 1.6 : amber > 0.5 ? (vP.z > 0.0 ? uLamp.z : uLamp.y) * 2.6 : uTail * (1.0 - front);
            lampC = (white > 0.5 ? mix(lc, vec3(1.0, 0.95, 0.85), 0.5 * min(on, 1.0)) : amber > 0.5 ? lc : vec3(0.32, 0.007, 0.004) * lc.r * (0.4 + 0.8 * lc.r)) * lampK * on; if (white > 0.5) diffuseColor.rgb *= mix(1.0, 0.3 + 0.7 * bl * bl * 1.3, lampK); gloss = mix(gloss, 1.7, lampK); }`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          if (near > 0.0 && glassK < 0.5) {   // shut lines, grilles, seals: how deep, from the sheet
            float h0 = groove(tA) - dip; vec2 dh = vec2(groove(texture2D(map, vMapUv + dFdx(vMapUv)).a) - dip, groove(texture2D(map, vMapUv + dFdy(vMapUv)).a) - dip) - h0; if (dip > 0.0) dh = vec2(dFdx(h0), dFdy(h0)); dh = clamp(dh, -0.9 * length(dFdx(vViewPosition)), 0.9 * length(dFdx(vViewPosition)));
            if (tA > 0.66 || dip > 0.0) normal = bumped(normal, -vViewPosition, dh * near, faceDirection); }
          if (uWear.y > 0.05 && uFine > 0.5 && wheelK < 0.5 && muck < 0.5 && gloss > 0.5 && vViewPosition.z < 230.0) {   // rain standing on it in beads
            vec2 g = vec2(vP.x + vP.z * 0.31, abs(vP.z) * 0.9 + vP.y * 0.62) * 1.55, ci = floor(g), cf = fract(g) - 0.5; vec2 o = vec2(cH(ci), cH(ci + 17.0)) - 0.5; vec2 d = cf - o * 0.6; float r = 0.1 + 0.2 * cH(ci + 5.0), q = 1.0 - smoothstep(r * 0.6, r, length(d)); q *= step(1.0 - uWear.y * 0.85, cH(ci + 31.0)) * (1.0 - smoothstep(120.0, 230.0, vViewPosition.z));
            if (q > 0.0) { vec3 T = normalize(dFdx(vViewPosition)); vec3 B2 = normalize(cross(normal, T)); normal = normalize(normal + (T * d.x + B2 * d.y) / r * q * 0.75); gloss = max(gloss, 1.3); } }`)
        .replace('#include <opaque_fragment>', `
          outgoingLight += lampC;
          if (uWear.w > 1.0) { float e0 = cN(onP * 0.55 + vec2(0.0, uWear.w * 6.0)) * 0.6 + cN(onP * 3.0) * 0.4, e = smoothstep(0.7, 0.86, e0) * (uWear.w - 1.0) * (1.0 - smoothstep(8.0, 24.0, vP.y)); outgoingLight += vec3(1.1, 0.2, 0.02) * e; }
          if (wheelK < 0.5) outgoingLight *= mix(0.62, 1.0, smoothstep(1.5, 9.0, vP.y));   // (less light gets in low down)
          if (gloss > 0.01) {
            vec3 cV = normalize(vViewPosition), cR = inverseTransformDirection(reflect(-cV, normal), viewMatrix), env = carSky(cR);
            float nv = clamp(dot(normal, cV), 0.0, 1.0), wet = uWear.y * (1.0 - wheelK), fr = min(1.0, (0.05 + 0.03 * wet + 0.95 * pow(1.0 - nv, 4.0)) * gloss), sd = max(dot(cR, SUN), 0.0);
            float chromeK = smoothstep(0.92, 1.0, metalK);   // (bumpers and hubcaps of 1975: nearly a mirror)
            float cap = min(1.0, gloss);
            if (paintK > 0.5) outgoingLight *= 1.0 + metalK * (0.55 * nv * nv - 0.28);   // (metallic paint: bright square on, dark round the edges)
            outgoingLight = outgoingLight * (1.0 - 0.7 * fr) * (1.0 - 0.6 * chromeK) * (1.0 - 0.18 * wet) + env * (fr * 0.95 + diffuseColor.rgb * metalK * 0.8 + 0.62 * chromeK + 0.12 * bareK)
              + directLight.color * gloss * (pow(sd, 350.0) * 0.9 + (pow(sd, 1400.0) * 2.2 * cap + pow(sd, 60.0) * 0.05) * step(0.6, gloss) + pow(sd, 24.0) * (0.02 + metalK * diffuseColor.rgb * 0.25 + 0.05 * bareK));
          }
          outgoingLight = min(max(outgoingLight, vec3(0.0)), vec3(6.0));   // (a bad pixel stays one bad pixel: on ultra the glow makes a firework of it)
          #include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => 'dezzie-car';
    m.userData.tail = { get emissiveIntensity() { return uTail.value; }, set emissiveIntensity(v) { uTail.value = v * 0.9 + 0.05; } };   // same handle the game already uses for brake lights
    m.userData.look = { lamp: uLamp.value, wear: uWear.value };
    return m;
  };
}
