// Wheels with real spokes: a barrel ye can see into, the brake disc and its caliper behind, a hub with its nuts. For real/cars.js's wheel(),
// which makes the tyre. The outer face is towards +z; rr is the rim's radius, h half the tyre's width.
// o: { n spokes, twin (split in two), w0, w1 half widths at the hub and the rim, col, lip, dish 0..1 (how deep the hub sits), cap, cal (the caliper) }
export function spokedRim(THREE, K, rr, h, o, lathe, place) {
  const PI = Math.PI, dark = '#0b0b0d', col = o.col || '#c9ced3', lip = o.lip || col, hub = h * (0.92 - 0.5 * (o.dish ?? 0.4)), P = [], q = (r, a, y) => [Math.cos(a) * r, Math.sin(a) * r, y];
  K.put(lathe([[rr, h * 0.97], [rr * 0.985, h * 1.02], [rr * 0.935, h * 0.97], [rr * 0.915, h * 0.72]]), lip, { g: 1.3, m: 0.6 });
  K.put(lathe([[rr * 0.915, h * 0.72], [rr * 0.86, -h * 0.35]]), '#3a3d41', { g: 0.4, m: 0.3 });
  K.put(lathe([[rr * 0.87, -h * 0.3], [0.001, -h * 0.3]]), dark, { g: 0 });
  K.put(lathe([[rr * 0.68, h * 0.02], [rr * 0.67, h * 0.1], [rr * 0.3, h * 0.1]]), '#7d8186', { g: 1.2, m: 0.7 }); K.put(lathe([[rr * 0.32, h * 0.12], [rr * 0.3, hub * 0.8], [0.001, hub * 0.8]]), '#2a2c2f', { g: 0.2 });
  // the caliper sits at the back of the disc; it turns with the wheel (nobody's ever looked), so it's small and dark
  K.put(place(new THREE.BoxGeometry(rr * 0.2, rr * 0.42, h * 0.4), rr * 0.6, 0, h * 0.08), o.cal || '#33363a', { g: 0.4 });
  const quad = (a, b, c, d) => P.push(...a, ...b, ...c, ...a, ...c, ...d), arm = (a0, a1, w0, w1) => {   // one spoke: a flat face, two sides falling away
    const r0 = rr * 0.17, r1 = rr * 0.94, y0 = hub, y1 = h * 0.9, back = h * 0.42, at = (r, a, w, y) => { const c = Math.cos(a), s = Math.sin(a); return [c * r - s * w, s * r + c * w, y]; }, rm = rr * 0.6, am = (a0 + a1) / 2, wm = (w0 + w1) / 2 * 0.86, ym = y0 + (y1 - y0) * 0.42;
    const L = [[r0, a0, w0, y0], [rm, am, wm, ym], [r1, a1, w1, y1]]; for (let k = 0; k < 2; k++) { const [r, a, w, y] = L[k], [R, A, W, Y] = L[k + 1], i = w * 0.72, I = W * 0.72, e = h * 0.07;
      quad(at(r, a, -i, y), at(R, A, -I, Y), at(R, A, I, Y), at(r, a, i, y)); quad(at(r, a, i, y), at(R, A, I, Y), at(R, A, W, Y - e), at(r, a, w, y - e)); quad(at(r, a, -w, y - e), at(R, A, -W, Y - e), at(R, A, -I, Y), at(r, a, -i, y));
      quad(at(r, a, w, y - e), at(R, A, W, Y - e), at(R, A, W, Y - back), at(r, a, w, y - back)); quad(at(r, a, -w, y - back), at(R, A, -W, Y - back), at(R, A, -W, Y - e), at(r, a, -w, y - e)); } };
  for (let k = 0; k < o.n; k++) { const a = k / o.n * 2 * PI + PI / 2; if (o.twin) for (const s of [-1, 1]) arm(a + s * 0.12, a + s * o.twin, rr * o.w0, rr * o.w1); else arm(a, a, rr * o.w0, rr * o.w1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); K.put(g, col, { g: 1.2, m: o.m ?? 0.45 });
  K.put(lathe([[rr * 0.25, hub * 0.8], [rr * 0.24, hub * 1.02], [rr * 0.12, hub * 1.05]]), col, { g: 1.2, m: 0.4 }); K.put(lathe([[rr * 0.12, hub * 1.05], [rr * 0.1, hub * 1.14], [0.001, hub * 1.16]]), o.cap || '#1b1c1f', { g: 0.9 });
  for (let k = 0; k < 5; k++) { const [x, y] = q(rr * 0.18, k / 5 * 2 * PI + 0.3, 0); K.put(place(new THREE.CylinderGeometry(rr * 0.028, rr * 0.028, h * 0.12, 5), x, y, hub * 1.04, PI / 2), '#26282b', { g: 0.8 }); }
}
