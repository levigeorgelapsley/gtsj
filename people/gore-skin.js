// Wounds, for game/gore.js: what a body's row of the bone texture says about it, painted on in the people's own shader. Every wound's kept as a spot on
// the body as it was made (standing, arms by its sides), so the blood stays on the coat however it's lying, and runs down it.
// The row's last texels: 43 = [how many wounds, how much of other people's blood is on them, a bandage, scorched], 44 to 49 = the wounds: x, y, z, and size
// (+10: a gash or a stump, raw all over). All noughts, which is nearly everybody, costs one look at the texture.
export const HEAD_AT = 43, WOUNDS = 6, ROW = HEAD_AT + 1 + WOUNDS;

// more: { at: the first of the seven texels, look: it's for the people in real/people.js, whose cloth soaks and shines }
export function bloody(mat, uniforms, more = {}) {
  const HEAD_AT = more.at ?? 43, L = more.look, was = mat.onBeforeCompile; mat.onBeforeCompile = (s, r) => {
    was(s, r); Object.assign(s.uniforms, uniforms);
    s.vertexShader = 'varying vec3 vRest; varying float vRow;\n' + s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n vRest = position; vRow = aWho;');
    s.fragmentShader = `varying vec3 vRest; varying float vRow; uniform highp sampler2D uBones;${L ? ' float gWet = 0.0;' : ''}
float gHash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float gNoise(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(gHash(i), gHash(i + vec3(1, 0, 0)), f.x), mix(gHash(i + vec3(0, 1, 0)), gHash(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(gHash(i + vec3(0, 0, 1)), gHash(i + vec3(1, 0, 1)), f.x), mix(gHash(i + vec3(0, 1, 1)), gHash(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
{ int gy = int(vRow + 0.5); vec4 gH = texelFetch(uBones, ivec2(${HEAD_AT}, gy), 0);
  if (gH.x + gH.y + gH.z + gH.w > 0.001) {
    vec3 q = vRest + 3.7; float n = gNoise(q * 34.0) * 0.62 + gNoise(q * 81.0) * 0.38, wet = 0.0, raw = 0.0${L ? ', damp = 0.0' : ''};
    if (gH.w > 0.0) { float c = smoothstep(1.0 - gH.w, 1.15 - gH.w, gNoise(q * 11.0) * 0.6 + n * 0.4); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.012, 0.010, 0.009), c * 0.93); }
    if (gH.z > 0.5) { vec3 b = vRest - vec3(-0.005, ${L ? '1.683' : '1.655'}, 0.0); float t = abs(b.y - b.x * 0.16 + b.z * 0.1); if (t < 0.036 && vRest.y > 1.5) { float w = 0.74 + 0.16 * step(0.5, fract((b.y + b.z * 0.3) * 62.0)); diffuseColor.rgb = vec3(w, w * 0.97, w * 0.9); } wet = max(wet, (1.0 - smoothstep(0.02, 0.05, distance(vRest, vec3(${L ? '0.075, 1.675, 0.045' : '0.08, 1.665, 0.06'})) + n * 0.012)) * 0.85); }
    if (gH.y > 0.0) { float d = gNoise(q * 27.0) * 0.55 + gNoise(q * 63.0) * 0.45; wet = max(wet, smoothstep(0.93 - gH.y * 0.62, 0.97 - gH.y * 0.6, d)); }
    for (int i = 0; i < ${WOUNDS}; i++) { if (float(i) >= gH.x) break; vec4 w = texelFetch(uBones, ivec2(${HEAD_AT + 1} + i, gy), 0); float gash = step(9.0, w.w), r = w.w - gash * 10.0; vec3 d = vRest - w.xyz; float core = length(d) / r;
      if (d.y < 0.0) { d.y *= 0.42; d.xz *= 1.0 + 0.55 * smoothstep(0.0, r * 2.2, -d.y); } float l = length(d) / r + (n - 0.5) * 0.95;
      wet = max(wet, 1.0 - smoothstep(0.86, 1.02, l));${L ? ' if (kind == 0) damp = max(damp, 1.0 - smoothstep(0.98, 1.5, l + (n - 0.5) * 0.2));' : ''} raw = max(raw, 1.0 - smoothstep(gash > 0.5 ? 0.62 : 0.13, gash > 0.5 ? 0.8 : 0.2, core + (n - 0.5) * (gash > 0.5 ? 0.35 : 0.08))); }
    ${L ? 'diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.30, 0.09, 0.08) + vec3(0.022, 0.0003, 0.0005), damp * 0.85); gWet = max(wet, raw);' : ''}
    diffuseColor.rgb = mix(diffuseColor.rgb, mix(${L ? 'vec3(0.044, 0.0006, 0.0009), vec3(0.016, 0.0002, 0.0004)' : 'vec3(0.075, 0.001, 0.0015), vec3(0.028, 0.0003, 0.0006)'}, n) + diffuseColor.rgb * vec3(${L ? '0.05' : '0.10'}, 0.0, 0.0), wet * 0.95);
    diffuseColor.rgb = mix(diffuseColor.rgb, n > 0.56 ? vec3(${L ? '0.20, 0.012, 0.010' : '0.42, 0.035, 0.03'}) : vec3(0.035, 0.0, 0.001), raw);
  } }`); if (L) s.fragmentShader = s.fragmentShader.replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, kind == 0 ? 0.5 : 0.3, gWet);');   // (it shines while it's wet)
  };
  return mat;
}

// a piece of somebody: the triangles of these bones and nothing else, in its own space, with the joint it came off at as the middle. src: creatures.bodyOf(p)
export function cutOff(THREE, src, bones, pivot) {
  if (src.a) return cutNew(THREE, src, bones, pivot); const { P, N, Tx, C, S, Ix, i0, i1 } = src, map = new Map(), p = [], n = [], t = [], c = [], ix = [], has = v => bones[Math.round(S[v * 4 + (S[v * 4 + 2] > 0.5 ? 1 : 0)])];
  for (let i = i0; i < i1; i += 3) { const a = Ix[i], b = Ix[i + 1], d = Ix[i + 2]; if (a === b || b === d || !has(a) && !has(b) && !has(d)) continue; for (const v of [a, b, d]) { let k = map.get(v); if (k === undefined) { map.set(v, k = p.length / 3); const on = has(v), f = on ? 1 : 0.0; p.push((P[v * 3] - pivot[0]) * f, (P[v * 3 + 1] - pivot[1]) * f, (P[v * 3 + 2] - pivot[2]) * f); n.push(N[v * 3], N[v * 3 + 1], N[v * 3 + 2]); t.push(Tx[v * 2], Tx[v * 2 + 1]); const near = Math.hypot(p[k * 3], p[k * 3 + 1], p[k * 3 + 2]), w = Math.max(0, Math.min(1, (near - 0.035) / 0.05)), h = Math.abs(Math.sin(v * 12.98)) * 0.5 + 0.5; c.push(C[v * 3] * w + (1 - w) * 0.42 * h, C[v * 3 + 1] * w + (1 - w) * 0.012, C[v * 3 + 2] * w + (1 - w) * 0.012); } ix.push(k); } }
  if (!ix.length) return null; const g = new THREE.BufferGeometry(), at = (k, a, s) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); at('position', p, 3); at('normal', n, 3); at('uv', t, 2); at('color', c, 3); g.setIndex(ix); g.computeBoundingSphere(); return g;
}
// (the same from the people in real/people.js, whose points are packed smaller and hang off four bones each)
function cutNew(THREE, src, bones, pivot) {
  const { a, Ix, i0, i1 } = src, P = a.position.array, N = a.normal.array, T = a.uv.array, C = a.aCol.array, BI = a.aBi.array, BW = a.aBw.array, MT = a.aMt.array, map = new Map(), p = [], n = [], t = [], c = [], ix = []; if (!P) return null;
  const has = v => { let k = v * 4, b = 0, w = -1; for (let i = 0; i < 4; i++) if (BW[k + i] > w) { w = BW[k + i]; b = BI[k + i]; } return !!bones[b]; };
  for (let i = i0; i < i1; i += 3) { const q = [Ix[i], Ix[i + 1], Ix[i + 2]]; if (q[0] === q[1] || q[1] === q[2] || !has(q[0]) && !has(q[1]) && !has(q[2])) continue; for (const v of q) { let k = map.get(v); if (k === undefined) { map.set(v, k = p.length / 3); const f = has(v) ? 1 : 0, u = v * 4; for (let j = 0; j < 3; j++) p.push((P[v * 3 + j] - pivot[j]) * f); n.push(N[u] / 127, N[u + 1] / 127, N[u + 2] / 127); t.push(T[v * 2], T[v * 2 + 1]);
    const near = Math.hypot(p[k * 3], p[k * 3 + 1], p[k * 3 + 2]), h = Math.abs(Math.sin(v * 12.98)) * .5 + .5, w = Math.max(0, Math.min(1, (near - .045 - .03 * h) / .035)), ao = .4 + .6 * C[u + 3] / 255; for (let j = 0; j < 3; j++) { const s = C[u + j] / 255; c.push(s * s * 2 * ao * w + (1 - w) * (j ? .001 : .07 * h + .02)); } } ix.push(k); } }
  if (!ix.length) return null; const g = new THREE.BufferGeometry(), at = (k, A, s) => g.setAttribute(k, new THREE.Float32BufferAttribute(A, s)); at('position', p, 3); at('normal', n, 3); at('uv', t, 2); at('color', c, 3); g.setIndex(ix); g.computeBoundingSphere(); return g;
}
