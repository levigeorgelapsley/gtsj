// What the lit places look like close to: rooms behind the glass, the rest of the street lamps, and the rings that show the way.
// All of it's used by game/weather.js and game/roam.js; the light itself is game/atmos.js.

// The ring where the story wants him: bright at the foot, gone by the top, and it gets out of the way when ye're standing in it
export function ringMat(THREE) {
  const m = new THREE.MeshBasicMaterial({ color: '#ffd400', transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false, fog: true });
  m.onBeforeCompile = s => {
    s.vertexShader = 'varying float vRg, vRd;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vRg = uv.y; vRd = length(cameraPosition.xz - vec2(modelMatrix[3].x, modelMatrix[3].z)) / length(modelMatrix[0].xyz);');
    s.fragmentShader = 'varying float vRg, vRd;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n { float u = 1.0 - clamp(vRg, 0.0, 1.0); diffuseColor.a *= (u * u * u * 1.9 + smoothstep(0.86, 1.0, u) * 0.9) * smoothstep(0.6, 1.9, vRd); }');
  };
  m.customProgramCacheKey = () => 'gring'; return m;
}

// Street lamps where the engine's own rule left the street in the dark: along any road with houses at it, about one every thirty metres, turn about
// from side to side. lamps: [x, y, which way the arm points], added to
export function moreLamps(lamps, { T, SIDE, buildings, free, clear, roadEdge, onSide }) {
  const homes = buildings.filter(b => !b.prop && !b.shed && !b.church), doors = homes.filter(b => b.label && b.front).map(b => b.front), GAP = 320, TC = new Map(), at = (x, y) => Math.floor(x / 330) * 8192 + Math.floor(y / 330); let side = 1; for (const b of homes) { const k = at(b.x, b.y); if (!TC.has(k)) TC.set(k, []); TC.get(k).push(b); }
  const town = (x, y) => { let n = 0; for (const i of [-330, 0, 330]) for (const j of [-330, 0, 330]) for (const b of TC.get(at(x + i, y + j)) || []) if (Math.abs(b.x - x) < 330 && Math.abs(b.y - y) < 330 && ++n > 3) return true; return false; };
  const spot = (x, y, nx, ny, o, loop) => {
    if (!town(x, y)) return false;
    for (const s of [side, -side]) for (const out of [o, o + 5, o + 12]) { const X = x + nx * s * out, Y = y + ny * s * out; if (loop ? !free(X, Y) || roadEdge(X, Y) < 20 : !clear(X, Y) || onSide(X, Y, 4) || roadEdge(X, Y) < 24) continue; if (lamps.some(l => Math.hypot(l[0] - X, l[1] - Y) < GAP * 0.78) || doors.some(f => Math.hypot(f.x - X, f.y - Y) < 44)) continue; lamps.push([X, Y, Math.atan2(-ny * s, -nx * s)]); side = -s; return true; }
    return false; };
  const walk = (pts, hw, loop) => { let run = 60; for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i], b = pts[i + 1], L = Math.hypot(b.x - a.x, b.y - a.y); if (L < 0.01) continue; const ux = (b.x - a.x) / L, uy = (b.y - a.y) / L; for (; run < L; run += GAP / 6) if (spot(a.x + ux * run, a.y + uy * run, -uy, ux, (hw || a.hw) + (loop ? 30 : 7), loop)) run += GAP * 0.7; run -= L; } };
  walk(T, 0, true); for (const r of SIDE) if (r.code <= 3) walk(r.pts, r.hw, false);
}

// ---------------------------------------------------------------- behind the glass
// Every window in the parish is one flat quad with a drawing of a window on it. Where the drawing shows bare glass the shader works out where a line
// from his eye would land in a room behind: no room's there, but it shifts as he goes past like one. The same sums whether it's a kitchen or the pub.
// what kind of shop it is, off the sign over the door: 1 pub, 2 garda, 3 chipper and the like, 4 any other
export const shopKind = label => /PUB|SHEEP|HARRIGAN/.test(label) ? 1 : /GARDA/.test(label) ? 2 : /CHIP|COD|BUN|EGGS|TAY/.test(label) ? 3 : 4;
export const ROOM = `
  vec3 gwCol(float s) { return s < 0.25 ? vec3(0.62, 0.5, 0.32) : s < 0.45 ? vec3(0.5, 0.34, 0.26) : s < 0.65 ? vec3(0.42, 0.47, 0.36) : s < 0.85 ? vec3(0.58, 0.54, 0.46) : vec3(0.4, 0.45, 0.52); }
  float gwMan(vec2 p, float x, float h) { p.x -= x; float d = length(p - vec2(0.0, h - 2.6)) - 2.3; vec2 b = p - vec2(0.0, clamp(p.y, 8.0, h - 9.0)); d = min(d, length(b) - (3.1 + 0.9 * smoothstep(h - 13.0, h - 8.0, p.y))); return smoothstep(0.4, -0.4, d); }   // (somebody standing there)
  // p: where on the glass, in units along and up from the floor; d: the way he's looking, z into the room; W: how wide the glass is. out: how it's lit, by its own lamps
  vec3 gwRoom(vec2 p, vec3 d, float W, float s, float kind, float T) {
    d.z = max(d.z, 0.04); float D = kind > 0.5 ? 74.0 : 46.0, side = kind > 0.5 ? 7.0 : 15.0; vec2 lo = vec2(-side, 0.0), hi = vec2(W + side, 33.0); vec3 o = vec3(p, 0.0);
    float tx = ((d.x > 0.0 ? hi.x : lo.x) - p.x) / (abs(d.x) < 1e-3 ? 1e-3 * (d.x < 0.0 ? -1.0 : 1.0) : d.x), ty = ((d.y > 0.0 ? hi.y : lo.y) - p.y) / (abs(d.y) < 1e-3 ? 1e-3 * (d.y < 0.0 ? -1.0 : 1.0) : d.y), tz = D / d.z, t = min(min(tx, ty), tz); vec3 h = o + d * t, c; float r2 = fract(s * 57.3), r3 = fract(s * 131.7);
    if (kind < 0.5) {   // a room in a house: paper on the wall, a picture, something to sit on, a lamp
      vec3 L = vec3(mix(4.0, W - 4.0, r2), r3 < 0.5 ? 27.0 : 14.0, r3 < 0.5 ? 24.0 : 38.0), w = gwCol(s); float back = step(tz, min(tx, ty)); vec2 b = h.xy;
      c = t == ty ? (d.y > 0.0 ? vec3(0.66) : vec3(0.2, 0.12, 0.07)) : w * (0.9 + 0.1 * step(0.5, fract((back > 0.5 ? b.x : h.z) * 0.33))) * (h.y < 9.0 ? 0.62 : 1.0);
      if (back > 0.5) { vec2 f = abs(b - vec2(mix(2.0, W - 2.0, r3), 20.0)) - vec2(4.6, 3.4); float e = max(f.x, f.y); if (e < 0.8) c = e > 0.0 ? vec3(0.12, 0.07, 0.03) : mix(vec3(0.2, 0.32, 0.24), vec3(0.5, 0.56, 0.6), smoothstep(-2.0, 2.0, b.y - 20.0 + sin(b.x) * 0.8)); vec2 g = abs(b - vec2(W * r2, 0.0)) - vec2(11.0, 9.5); if (max(g.x, g.y) < 0.0) c = mix(vec3(0.24, 0.07, 0.06), vec3(0.09, 0.13, 0.1), step(0.5, r3)) * (g.y > -1.6 ? 1.4 : 1.0); }
      vec3 v = L - h; c *= 0.16 + 230.0 / (190.0 + dot(v, v)); vec3 m = o + d * (30.0 / d.z); if (r2 > 0.6 && 30.0 / d.z < t) c = mix(c, vec3(0.05, 0.035, 0.03), gwMan(m.xy, mix(3.0, W - 3.0, r3) + sin(T * 0.13 + s * 40.0) * 5.0, 28.0));
      vec3 q = o + d * (L.z / d.z) - L; c += vec3(1.0, 0.72, 0.36) * exp(-dot(q.xy, q.xy) * (r3 < 0.5 ? 0.16 : 0.05)) * 1.6; return c; }
    vec2 b = h.xy; float back = step(tz, min(tx, ty)); vec3 wall = kind < 1.5 ? vec3(0.3, 0.13, 0.055) : kind < 2.5 ? vec3(0.42, 0.48, 0.5) : kind < 3.5 ? vec3(0.66, 0.68, 0.62) : mix(vec3(0.6, 0.52, 0.38), vec3(0.45, 0.52, 0.46), r2), amb;
    c = t == ty ? (d.y > 0.0 ? (kind < 1.5 ? vec3(0.22, 0.12, 0.06) : vec3(0.6)) : (kind < 1.5 ? vec3(0.13, 0.05, 0.03) : kind > 2.5 && kind < 3.5 ? mix(vec3(0.12), vec3(0.5), step(1.0, mod(floor(h.x / 6.0) + floor(h.z / 6.0), 2.0))) : vec3(0.24, 0.17, 0.11))) : wall;
    if (t != ty && kind > 2.5 && kind < 3.5) { vec2 g = fract(vec2(back > 0.5 ? h.x : h.z, h.y) / 3.4); c *= 0.75 + 0.25 * step(0.09, min(g.x, g.y)); }
    float u = back > 0.5 ? b.x : h.z + 200.0;
    if (kind < 1.5 && t != ty && h.y > 13.0 && h.y < 28.0 && (back > 0.5 || h.z > 46.0)) {   // bottles, with a light behind them
      float sh = floor((b.y - 13.0) / 5.0), x = u / 1.9 + sh * 7.0, k = wxH(vec2(floor(x), sh)); vec2 g = vec2(fract(x) - 0.5, fract((b.y - 13.0) / 5.0)); c = vec3(1.0, 0.52, 0.17) * 0.75; float bt = step(abs(g.x), g.y < 0.5 ? 0.34 : 0.13) * step(g.y, 0.62 + 0.24 * k); c = mix(c, k < 0.3 ? vec3(0.06, 0.2, 0.07) : k < 0.55 ? vec3(0.5, 0.2, 0.03) : k < 0.8 ? vec3(0.62, 0.55, 0.42) : vec3(0.3, 0.05, 0.04), bt); if (g.y < 0.09) c = vec3(0.1, 0.045, 0.02); }
    else if (kind > 3.5 && t != ty && h.y > 3.0 && h.y < 27.0) {   // shelves with whatever it is they sell
      float sh = floor(h.y / 6.0), x = u / 3.6 + sh * 3.0, k = wxH(vec2(floor(x), sh + floor(s * 60.0))), g = fract(h.y / 6.0); vec3 a = 0.5 + 0.45 * cos(6.283 * (k * 1.3 + vec3(0.0, 0.36, 0.62))); c = g < 0.1 ? vec3(0.35, 0.26, 0.17) : g < 0.38 + 0.5 * fract(k * 7.7) && abs(fract(x) - 0.5) < 0.44 ? mix(vec3(dot(a, vec3(0.33))), a, 0.62) * 0.8 : vec3(0.12, 0.09, 0.07); }
    else if (kind > 2.5 && kind < 3.5 && back > 0.5 && b.y > 20.0 && b.y < 29.0) { vec2 g = vec2(fract(b.x / 17.0), (b.y - 20.0) / 9.0); if (g.x > 0.06 && g.x < 0.94) c = vec3(1.0, 0.62, 0.16) * 1.1 * (1.0 - 0.75 * step(0.5, fract(g.y * 5.0)) * step(0.14, g.x) * step(g.x, 0.5 + 0.36 * wxH(vec2(floor(g.y * 5.0), floor(b.x / 17.0)))) * step(g.y, 0.8)); }
    else if (kind > 1.5 && kind < 2.5 && back > 0.5) { vec2 g = b - vec2(W * 0.5, 19.0); if (abs(g.x) < 15.0 && abs(g.y) < 6.0) { vec2 k = floor(g / vec2(5.0, 4.0)), f = fract(g / vec2(5.0, 4.0)); c = f.x > 0.14 && f.x < 0.82 && f.y > 0.12 && f.y < 0.86 && wxH(k + 9.0) > 0.25 ? vec3(0.75, 0.75, 0.68) * (0.75 + 0.25 * step(0.4, fract(f.y * 5.0))) : vec3(0.28, 0.17, 0.08); } }
    // lamps hung over the counter: a row of warm shades in the pub, strips in the rest
    float gap = kind < 1.5 ? 17.0 : 26.0, lx = (floor(h.x / gap) + 0.5) * gap; vec3 v = vec3(lx, 27.0, 42.0) - h; amb = kind < 1.5 ? vec3(1.0, 0.56, 0.24) : kind < 2.5 ? vec3(0.85, 0.95, 1.0) : vec3(1.0, 0.85, 0.62); c *= amb * (kind < 1.5 ? 0.22 : 0.42) + amb * 330.0 / (260.0 + dot(v, v)) * (kind < 1.5 ? 1.0 : 0.75);
    float tc = 44.0 / d.z; vec3 q = o + d * tc; if (tc < t) { for (int i = 0; i < 2; i++) { float f = float(i), k = fract(r2 * 3.1 + f * 0.47); if (k > 0.25) { float m = gwMan(q.xy, W * (0.18 + 0.62 * k) + sin(T * (0.21 + 0.1 * f) + f * 2.0) * 3.0, 27.5 + 2.0 * k); c = mix(c, (i > 0 ? vec3(0.05, 0.08, 0.06) : vec3(0.1, 0.05, 0.045)) * (q.y > 22.0 ? 2.4 : 1.6), m); } }
      if (q.y < 12.5) c = (q.y > 11.3 ? vec3(0.46, 0.27, 0.12) : kind > 2.5 && kind < 3.5 ? vec3(0.4, 0.42, 0.42) : vec3(0.17, 0.08, 0.04) * (0.75 + 0.25 * step(0.12, fract(q.x / 9.0)))) * amb;   // the counter
      vec2 g = vec2(q.x - (floor(q.x / gap) + 0.5) * gap, q.y - 26.5); c += kind < 1.5 ? vec3(1.0, 0.6, 0.24) * (exp(-dot(g, g) * 0.35) * 2.6 + exp(-dot(g, g) * 0.03) * 0.3) : vec3(1.0, 0.95, 0.85) * smoothstep(1.0, 0.5, abs(g.y - 3.0)) * step(abs(g.x), 10.0) * 1.5; }
    return c; }`;
// into the material the windows are drawn with. After the lights: what's behind the glass, and what's drawn across it
export const PANES = `
      float gwG = 0.0; if (vLit > 0.5) {
        float shop = step(2.0, vLit), s = vLit - 1.0 - shop, lum = dot(diffuseColor.rgb, vec3(0.333)), r = fract(s * 7.31), r2 = fract(r * 13.7), r3 = fract(r * 37.1), kind = shop * floor(s * 10.0 + 0.001); vec2 q = fract(vMapUv * vec2(4.0, 2.0)), uq = vMapUv * vec2(4.0, 2.0);
        vec3 rel = wxP - cameraPosition, Tn = normalize(vec3(wxNw.z, 0.0, -wxNw.x) + 1e-5); vec2 du = vec2(dFdx(uq.x), dFdy(uq.x)), dv = vec2(dFdx(uq.y), dFdy(uq.y)), dt = vec2(dFdx(dot(rel, Tn)), dFdy(dot(rel, Tn))), dy = vec2(dFdx(rel.y), dFdy(rel.y)); float W = dot(dt, du) / max(dot(du, du), 1e-12), H = clamp(dot(dy, dv) / max(dot(dv, dv), 1e-12), 8.0, 40.0), sg = W < 0.0 ? -1.0 : 1.0; W = clamp(abs(W), 6.0, 160.0);
        vec2 e = min(q, 1.0 - q) * vec2(W, H); float glass = shop > 0.5 ? smoothstep(0.7, 0.9, min(min(e.x, e.y), abs(q.x - 0.5) * W)) : 1.0 - smoothstep(0.58, 0.74, lum), bare = shop > 0.5 ? glass : 1.0 - smoothstep(0.09, 0.17, lum); gwG = glass;
        float on = shop > 0.5 ? clamp(uGx[3].w * 0.8, 0.0, 1.0) : smoothstep(s, s + 0.012, uAir[4].w), tv = shop < 0.5 && r < 0.14 && r2 > 0.3 ? 1.0 : 0.0, day = 0.055 * uAir[1].w; vec3 d = rel / max(length(rel), 0.01); d = vec3(dot(d, Tn) * sg, d.y, -dot(d, wxNw));
        vec3 room = on + day > 0.002 && glass > 0.01 && dot(rel, rel) > 1.0 && (on > 0.01 || dot(rel, rel) < 640000.0) ? gwRoom(vec2(q.x * W, q.y * H + (shop > 0.5 ? 8.0 : 12.0)), d, W, shop > 0.5 ? fract(s * 10.0) : r, kind, uWet.y) : vec3(0.0), hue = shop > 0.5 ? vec3(1.0) : mix(vec3(1.0, 0.47, 0.15), vec3(1.0, 0.63, 0.3), r3), cloth = (r3 < 0.4 ? vec3(1.0, 0.47, 0.14) : r3 < 0.7 ? vec3(0.9, 0.24, 0.1) : vec3(0.85, 0.6, 0.22)) * (0.72 + 0.28 * sin(q.x * (46.0 + 20.0 * r3) + 5.0 * r2)) * (0.62 + 0.38 * smoothstep(1.0, 0.2, abs(q.y - 0.7)));
        if (tv > 0.5) { float t = uWet.y * 1.7 + r * 90.0; hue = mix(vec3(0.25, 0.45, 1.0), vec3(0.7, 0.8, 1.0), wxH(vec2(floor(t), 3.0))) * (0.45 + 0.75 * wxN(vec2(t * 2.3, r * 50.0)) * (0.6 + 0.4 * wxH(vec2(floor(t * 2.0), r)))) * 1.3; cloth *= hue * 0.8; }
        float drawn = shop > 0.5 || r2 > 0.3 ? 0.0 : 1.0; room *= hue * (shop > 0.5 ? 1.25 : 1.55 + 0.7 * r3); if (shop > 0.5) { diffuseColor.rgb *= 1.0 - glass; reflectedLight.directDiffuse *= 1.0 - glass; reflectedLight.indirectDiffuse *= 1.0 - glass; }
        totalEmissiveRadiance += mix(room * mix(day * bare, 1.0, on) * glass, cloth * 0.62 * on * glass, max(drawn, (1.0 - bare) * 0.62 * (1.0 - shop))) * 1.35;
      }`;
// and last thing: the street in the glass. Old panes aren't flat, so each one has its own notion of where the sky is
export const SHINE = `
      if (gwG > 0.01) { vec3 V = normalize(cameraPosition - wxP); vec2 pn = floor(vMapUv * vec2(8.0, 4.0)); vec3 n = normalize(wxNw + (vec3(wxH(pn + floor(vLit * 900.0)), wxH(pn + 5.0), wxH(pn + 11.0)) - 0.5) * 0.045 + (texture2D(tNoise, wxP.xz * 0.011 + wxP.y * 0.013).rgb - 0.5) * 0.05); vec3 R = reflect(-V, n); float c5 = 1.0 - clamp(dot(n, V), 0.0, 1.0), fr = 0.085 + 0.8 * c5 * c5 * c5 * c5;
        vec3 sk = gxSky(vec3(R.x, abs(R.y), R.z)); sk = mix(vec3(0.2, 0.19, 0.17) * (0.12 + uAir[1].w), sk, smoothstep(-0.02, 0.2, R.y + (texture2D(tNoise, R.xz * 0.35 + pn * 0.07).r - 0.5) * 0.3)); outgoingLight = mix(outgoingLight, sk, fr * gwG); }
      #include <opaque_fragment>`;
