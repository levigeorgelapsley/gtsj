// The houses in the distance: every front in the whole valley at once, a few hundred to a draw. Each is the size, the shape and the colours
// real/houses.js will build it with when he gets near (its fronts()), with its chimney, its windows and door painted on by the shader, so there's nothing to see in the swap.
import { fronts } from '../real/houses.js';
export function farHouses({ THREE, buildings, hash, U, TX0, TY0, FAR, skip }) {
  // the shape of one: part 0 walls, 1 roof, 2 chimney. y: 0 the ground, 1 the eaves, 2 the ridge
  const p = [], q = [], quad = (k, a, b, c, d) => { for (const v of [a, b, c, a, c, d]) { p.push(...v); q.push(k); } }, tri = (k, a, b, c) => { for (const v of [a, b, c]) { p.push(...v); q.push(k); } };
  quad(0, [-0.5, 0, 0.5], [0.5, 0, 0.5], [0.5, 1, 0.5], [-0.5, 1, 0.5]); quad(0, [0.5, 0, -0.5], [-0.5, 0, -0.5], [-0.5, 1, -0.5], [0.5, 1, -0.5]);
  for (const s of [-1, 1]) { const x = s * 0.5; quad(0, [x, 0, 0.5 * s], [x, 0, -0.5 * s], [x, 1, -0.5 * s], [x, 1, 0.5 * s]); tri(1.5, [x, 1, 0.5 * s], [x, 1, -0.5 * s], [x, 2, 0]); }
  quad(1, [-0.5, 1, 0.5], [0.5, 1, 0.5], [0.5, 2, 0], [-0.5, 2, 0]); quad(1, [0.5, 1, -0.5], [-0.5, 1, -0.5], [-0.5, 2, 0], [0.5, 2, 0]);
  for (const [a, b] of [[[-1, 1], [1, 1]], [[1, -1], [-1, -1]], [[1, 1], [1, -1]], [[-1, -1], [-1, 1]]]) quad(2, [a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], 1, b[1]], [a[0], 1, a[1]]);
  const mat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, flatShading: true });
  mat.onBeforeCompile = sh => { Object.assign(sh.uniforms, U);
    sh.vertexShader = 'attribute float aPart; attribute vec4 aWall, aRoof, aMore; uniform sampler2D uMask; uniform vec4 uBox; varying vec3 vC; varying vec4 vF;\n' + sh.vertexShader.replace('#include <begin_vertex>', `
      vec3 sz = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)), transformed = position; float ri = aWall.w; vF = vec4(0.0); vC = aWall.rgb;
      if (aPart > 1.7) { vC = aWall.rgb * 0.85; float hc = sz.y + ri; transformed = vec3(aMore.x + position.x * 6.0, hc - 14.0 + position.y * 31.0, position.z * 5.0) / sz; if (aMore.x > 9e4) transformed = vec3(0.0); }
      else { transformed.y = min(position.y, 1.0) + max(position.y - 1.0, 0.0) * ri / sz.y; if (position.y > 1.5) transformed.x *= 1.0 - 2.0 * aRoof.w / sz.x; if (aPart > 0.7) { if (aPart < 1.2 || aRoof.w > 0.0) vC = aRoof.rgb; transformed.xz *= aPart < 1.2 && position.y < 1.5 ? vec2(1.0 + 4.0 / sz.x, 1.0 + 6.4 / sz.z) : vec2(1.0); } else vF = vec4((position.x + 0.5) * sz.x, position.y * sz.y - 8.0, sz.x, abs(position.z) > 0.4 ? aMore.z : 0.0); if (aPart < 0.5 && abs(normal.x) > 0.5) vF.w = 0.0; }`)
      .replace('#include <project_vertex>', '#include <project_vertex>\n if (texture2D(uMask, (aMore.yw - uBox.xy) * uBox.zw).r > 0.02) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);');
    sh.fragmentShader = 'varying vec3 vC; varying vec4 vF;\n' + sh.fragmentShader.replace('#include <color_fragment>', `diffuseColor.rgb = vC; if (vF.w > 0.5) { float st = vF.w > 1.5 ? 29.0 : 38.0, n = max(1.0, floor(vF.z / st)), x = (fract(vF.x / vF.z * n) - 0.5) * vF.z / n, y = mod(vF.y, 34.0), w = vF.w > 1.5 ? 7.5 : 10.0; vec2 f = vec2(fwidth(vF.x), fwidth(vF.y)) + 0.01;
      float on = (1.0 - smoothstep(w - f.x * 0.5, w + f.x * 0.5, abs(x))) * (1.0 - smoothstep(10.5 - f.y * 0.5, 10.5 + f.y * 0.5, abs(y - 21.0))); on *= min(1.0, 22.0 / max(f.x, f.y)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.035, 0.045, 0.055), on * 0.85 * step(0.0, vF.y)); } diffuseColor.rgb *= vF.w > 0.0 && vF.y < 9.0 ? 0.6 : 1.0;`); };
  const by = new Map(); for (const b of buildings) if (b.big && b.front && b.w * b.h > 1100 && !skip(b)) { const k = Math.floor((b.x - TX0) / FAR) * 64 + Math.floor((b.y - TY0) / FAR); if (!by.has(k)) by.set(k, []); const l = by.get(k), f = b.front; if (b.shed) l.push([b, f, { u0: 0, u1: f.L, hw: 48, depth: f.D, rise: Math.min(26, f.D * 0.13), hip: 0, lv: 0, wall: '#7d858a', roof: '#6f7a72', chim: false }]); else for (const u of fronts(b, hash)) l.push([b, f, u]); }
  const out = [], c = new THREE.Color(), P = new THREE.Float32BufferAttribute(p, 3), Q = new THREE.Float32BufferAttribute(q, 1), bg = new THREE.BufferGeometry(); bg.setAttribute('position', P); bg.computeVertexNormals(); const M = new THREE.Matrix4();
  for (const l of by.values()) {
    const n = l.length, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', P); g.setAttribute('normal', bg.attributes.normal); g.setAttribute('aPart', Q); const W = new Float32Array(n * 4), R = new Float32Array(n * 4), X = new Float32Array(n * 4), im = new THREE.InstancedMesh(g, mat, n);
    l.forEach(([b, f, u], i) => { const w = u.u1 - u.u0, um = (u.u0 + u.u1) / 2, h = u.hw + 8, d = u.depth, x = f.ox + f.tx * um - f.nx * d / 2, z = f.oz + f.tz * um - f.nz * d / 2; M.set(f.tx * w, 0, f.nx * d, x, 0, h, 0, f.base - 8, f.tz * w, 0, f.nz * d, z, 0, 0, 0, 1); im.setMatrixAt(i, M);
      c.set(u.wall).multiplyScalar(0.8); W.set([c.r, c.g, c.b, u.rise], i * 4); c.set(u.roof).multiplyScalar(u.lv ? 0.5 : 0.9); R.set([c.r, c.g, c.b, u.hip], i * 4); X.set([!u.chim || !u.rise ? 1e5 : u.hip ? w * 0.12 : -w / 2 + 7, b.x, u.lv ? u.lv > 1 ? 2 : 1 : 0, b.y], i * 4); });
    g.setAttribute('aWall', new THREE.InstancedBufferAttribute(W, 4)); g.setAttribute('aRoof', new THREE.InstancedBufferAttribute(R, 4)); g.setAttribute('aMore', new THREE.InstancedBufferAttribute(X, 4)); im.computeBoundingSphere(); im.matrixAutoUpdate = false; out.push(im);
  }
  return out;
}
