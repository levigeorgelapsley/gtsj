// Doors that open: the car's own door, window and mirror and all, cut out of its side along the shut lines and hung on its hinges for as long as
// it's open. For game/craft.js (which has the like for doors hanging off): swing(c, side, k) shuts at k = 0; opens(c) lets somebody else out.
// Behind it is the inside the car has anyway. A car whose door's already hanging or away is left as it is.
export function makeDoors(R, { own, partsOf }) {
  const { THREE, G } = R, { min, max } = Math, OUT = new Map();   // car -> { v, side, w, was }
  function cut(c, v, e) {
    const P = partsOf(c), m = P && P.d && own(v)[0]; if (!m) return null; const g = m.geometry, p = g.attributes.position.array, B = m.userData.base.attributes, b = B.position.array, n = B.normal.array, [d0, d1] = P.d, T = [], K = [];
    for (let t = 0; t < b.length; t += 9) {
      const lo = min(b[t], b[t + 3], b[t + 6]), hi = max(b[t], b[t + 3], b[t + 6]); if (hi < d0 + 0.1 || lo > d1 + 5) continue;
      const y = (b[t + 1] + b[t + 4] + b[t + 7]) / 3, z = (b[t + 2] + b[t + 5] + b[t + 8]) / 3 * e, x = (b[t] + b[t + 3] + b[t + 6]) / 3; if (y < (P.low ?? 4.4)) continue;
      if (z > P.w + 0.7 && y > 14 && x > d1 - 7) { T.push(t); K.push(2); continue; }   // the mirror
      if (lo > d1 - 0.1 || (n[t + 2] + n[t + 5] + n[t + 8]) / 3 * e < 0.4 || z < P.w - 4.2 - max(0, y - 16) * 0.5) continue; T.push(t); K.push(lo < d0 - 0.1 || hi > d1 + 0.1 ? 1 : 0);
    }
    if (T.length < 12) return null; let edge = 0; for (const t of T) for (let i = t; i < t + 9; i += 3) if (b[i + 1] < 16) edge = max(edge, b[i + 2] * e); edge = min(edge, P.w + 0.4);
    const q = new THREE.BufferGeometry(); for (const [k, s] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3], ['aM', 3]]) {
      const src = g.attributes[k].array, d = new Float32Array(T.length * 3 * s); T.forEach((t, j) => d.set(src.subarray(t / 3 * s, t / 3 * s + 3 * s), j * 3 * s));
      if (k === 'position') T.forEach((t, j) => { for (let i = 0; i < 9; i += 3) { const o = j * 9 + i, x = b[t + i]; if (K[j] === 1) d[o] += min(d1, max(d0, x)) - x; d[o] -= d1; d[o + 2] -= edge * e; } }); q.setAttribute(k, new THREE.BufferAttribute(d, s)); }
    const was = p.slice();
    T.forEach((t, j) => { if (K[j] === 1) { const left = (b[t] + b[t + 3] + b[t + 6]) / 3 < (d0 + d1) / 2; for (let i = t; i < t + 9; i += 3) p[i] += (left ? min(b[i], d0) : max(b[i], d1)) - b[i]; } else for (let i = t + 3; i < t + 9; i++) p[i] = p[t + (i - t) % 3]; }); g.attributes.position.needsUpdate = true;
    const w = new THREE.Mesh(q, m.material); w.castShadow = w.receiveShadow = true; w.position.set(d1, 0.7, edge * e); v.L.add(w); return { v, side: e, w, was, m };
  }
  function shut(c) {   // everything back where it was; if it hasn't a dent on it, back to the shape it shares with the others
    const o = OUT.get(c); if (!o) return; OUT.delete(c); o.v.L.remove(o.w); o.w.geometry.dispose(); const v = o.v; if (G.R.cars.get(c) !== v || !v.own) return;
    if (!(c.dents && c.dents.length)) { for (const m of v.own) { m.geometry.dispose(); m.geometry = m.userData.base; delete m.userData.base; } v.own = null; } else if (!v.hung || !Object.values(v.hung).some(Boolean)) { o.m.geometry.attributes.position.array.set(o.was); o.m.geometry.attributes.position.needsUpdate = true; }
  }
  // -> true if it's seen to here
  function swing(c, side, k) {
    let o = OUT.get(c); const v = G.R && G.R.cars.get(c); if (o && (o.v !== v || o.side !== side)) { shut(c); o = null; } if (k <= 0.02 || !v || c.dead) { if (o) shut(c); return !!v && !!partsOf(c)?.d; }
    if (!o) { if (!partsOf(c)?.d || v.hung && Object.values(v.hung).some(Boolean) || c.loose && (c.loose.dl || c.loose.dr)) return false; o = cut(c, v, side); if (!o) return false; OUT.set(c, o); }
    o.w.rotation.y = side * k * 1.12; return true;
  }
  // somebody else getting in or out: open, a moment, shut
  const others = []; function opens(c, side = 1) { if (partsOf(c)?.d && !others.some(q => q.c === c && q.side === side) && others.length < 4) others.push({ c, side, t: 0 }); }
  function step(dt) { for (let i = others.length - 1; i >= 0; i--) { const q = others[i]; q.t += dt; const k = min(1, q.t / 0.18, max(0, (1.15 - q.t) / 0.22)); swing(q.c, q.side, max(k, 0)); if (q.t > 1.15 || q.c === R.car) { swing(q.c, q.side, 0); others.splice(i, 1); } } if (OUT.size) for (const [c, o] of OUT) if (G.R.cars.get(c) !== o.v) { OUT.delete(c); o.w.geometry.dispose(); } }
  return { swing, opens, step };
}
