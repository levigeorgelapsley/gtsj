// The roads the traffic follows, as the game joined them up, within FAR units of a place -> roads.gz
window.ROADS = async (W, id = 'post', FAR = 5000) => {
  const R = W.DZ.ROAM, sl = ms => new Promise(r => setTimeout(r, ms)); R.key('1'); await sl(1500); R.story.fail('x'); const p = R.PLACES[id], P = PACK(W), ND = R.graph.nodes, no = new Map(), out = [];
  ND.forEach((n, i) => { if (Math.abs(n.x - p.x) < FAR && Math.abs(n.y - p.y) < FAR) { no.set(i, out.length); out.push([i, n]); } });
  const nodes = out.map(([i, n]) => [+n.x.toFixed(1), +n.y.toFixed(1), +n.hw.toFixed(1), n.code, n.to.filter(j => no.has(j)).map(j => no.get(j))]);
  return { nodes: nodes.length, ends: nodes.filter(n => n[4].length < 2).length, save: await P.save('roads.gz', { nodes }) };
};
