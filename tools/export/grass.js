// The grass and flowers within OUT units of a place: the browser game only ever has what's near the camera, so walk him round and gather it -> grass.gz
window.GRASS = async (W, id = 'post', K = 2) => {
  const R = W.DZ.ROAM, S = W.DZ.scene, sl = ms => new Promise(r => setTimeout(r, ms)); R.key('1'); await sl(1500); R.story.fail('x'); R.clock2.set(13); const p = R.PLACES[id], P = PACK(W), out = { tiles: [] }, seen = new Set(), TS = 96; let n = 0;
  R.moveTo(p.x, p.y, 0); await sl(9000); W.requestAnimationFrame = () => 0; await sl(100); const G = S.getObjectByName('growth').children[0], A = G.geometry.attributes.aP.array, B = G.geometry.attributes.aT.array, by = new Map(), D = 9 * TS;
  for (let j = -K; j <= K; j++) for (let i = -K; i <= K; i++) { R.moveTo(p.x + i * D * 0.95, p.y + j * D * 0.95, 0); for (let k = 0; k < 70; k++) { W.DZ.now += 33; W.DZ.render(1 / 30); if (k % 20 === 19) await sl(5); }
    for (let k = 0; k < A.length / 4; k++) { const o = k * 4; if (!(A[o + 3] > 0)) continue; const x = A[o], z = A[o + 2], key = x.toFixed(2) + ',' + z.toFixed(2); if (seen.has(key)) continue; seen.add(key); const t = Math.floor(x / 800) + ',' + Math.floor(z / 800); if (!by.has(t)) by.set(t, []); by.get(t).push(x, A[o + 1], z, A[o + 3], B[o], B[o + 1], B[o + 2], B[o + 3]); n++; } }
  for (const [k, l] of by) out.tiles.push({ k, n: l.length / 8, d: P.f32(l) }); out.map = await P.tex(G.material.map); out.reach = 9 * TS / 2 - TS / 2; return { n, tiles: by.size, save: await P.save('grass.gz', out) };
};
