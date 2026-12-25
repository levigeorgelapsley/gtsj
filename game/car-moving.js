// Wipers that wipe: two arms on the windscreen of any car near enough to see, going whenever it's raining and there's somebody in it. The arms are
// shared by every car; a car gets its own pair only the first time it's near in the rain. For game/carlook.js.
export function makeWipers(R) {
  const { THREE } = R, { cos, PI } = Math;
  // the glass down its middle: x, y at the bottom and at the top; how far apart the two are; how long
  const AT = { polo: [15.4, 16.8, 1.6, 24.4, 5.2, 9.6], micra: [16.4, 17, 2.6, 24.6, 4.6, 9.2], van: [21, 17.8, 7.8, 31, 5.4, 11], subaru: [15, 15.4, 3.4, 22.8, 5, 9], corolla: [14, 14.5, 3.8, 22.2, 5, 8.6], hiace: [32.8, 17.6, 23, 30.4, 5.4, 11], landy: [10.7, 20.4, 7.3, 30, 5, 8], icecream: [25.6, 16.2, 15.6, 32, 5.4, 11], hearse: [19, 15, 6.8, 24.4, 5.2, 10],
    estate: [15.6, 16.4, 2, 23.8, 5.2, 9.6], jeep: [14.4, 19.4, 2.8, 28, 5.2, 10], saloon: [15, 15.2, 5, 23, 5, 8.6], pickup: [17.4, 19.2, 6.2, 27.8, 5.2, 10], gardacar: [15.6, 16.4, 2, 23.8, 5.2, 9.6], ambulance: [32.4, 24, 18, 37, 6, 13], fireengine: [52.8, 26, 50, 42, 7, 14], boxlorry: [52.6, 26.4, 48.4, 42, 7, 14], tanker: [52.6, 26.4, 48.4, 42, 7, 14] };
  let geo = null, mat = null; const cut = () => { const parts = [new THREE.BoxGeometry(0.62, 0.2, 0.05).translate(0.31, 0, 0), new THREE.BoxGeometry(0.72, 0.34, 0.075).translate(0.64, -0.12, 0.05)].map(g => g.toNonIndexed()), p = [], n = []; for (const g of parts) { p.push(...g.attributes.position.array); n.push(...g.attributes.normal.array); } geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); mat = new THREE.MeshLambertMaterial({ color: '#0b0b0d' }); };
  return function wipe(c, v, d, wet, st) {
    const go = wet > 0.25 && !c.dead && c.driver !== 'nobody', on = d < 330 && (go || c.wipeT > 0); if (!on) { if (v.wipers) v.wipers.visible = false; return; }
    if (!v.wipers) { const q = AT[c.garda && c.type === 'polo' ? 'gardacar' : c.shape || c.type]; if (!q || !v.L) { if (v.wipers === undefined) v.wipers = null; return; } if (!geo) cut(); const [x0, y0, x1, y1, z, l] = q, g = v.wipers = new THREE.Group(); g.position.set(x0 + 0.35, y0 + 0.9, 0); g.rotation.z = Math.atan2(y1 - y0, x1 - x0); for (const k of [-0.75, 1]) { const m = new THREE.Mesh(geo, mat); m.position.set(0, -0.35, k * z); m.scale.set(l, 1, l * 0.75); g.add(m); } v.L.add(g); }
    v.wipers.visible = true; const T = wet > 0.75 ? 0.95 : 1.5; if (go || c.wipeT > 0.02) { c.wipeT = ((c.wipeT || 0) + st / T) % 1; if (!go && c.wipeT > 0.95) c.wipeT = 0; } const a = 1.5 - 1.62 * (0.5 - 0.5 * cos((c.wipeT || 0) * 2 * PI)); for (const m of v.wipers.children) m.rotation.y = a;
  };
}
