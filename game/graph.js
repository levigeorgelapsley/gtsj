// The road network, for anybody who has to find their way about: traffic, the guards and the map's route line.
// Points every 60 units or so along the circuit (T) and the side roads, joined up where the roads really meet.
// big: the whole valley (game/stream.js). Far too many roads to go through them all for anything while the game's running, so what's asked for by chance is found near where he is (here)
export function makeGraph({ T, N, SIDE, inBounds, big = false, from = 1e9 }) {   // (from: roads that come in from further east than that count as joined to the circuit. For maps/west.js)
  const nodes = [];   // { x, y, hw, to: [node numbers], loop: index on the circuit or -1, code }
  const GR = 300, grid = new Map(), key = (x, y) => Math.floor(x / GR) * 4096 + Math.floor(y / GR);
  const add = (x, y, hw, loop, code) => { const i = nodes.length; nodes.push({ x, y, hw, to: [], loop, code }); const k = key(x, y); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(i); return i; };
  const join = (a, b) => { if (a === b || a < 0 || b < 0) return; if (!nodes[a].to.includes(b)) nodes[a].to.push(b); if (!nodes[b].to.includes(a)) nodes[b].to.push(a); };
  function near(x, y, ok = null, max = 9000) {
    let best = -1, bd = max * max; const gx = Math.floor(x / GR), gy = Math.floor(y / GR), rings = Math.min(30, Math.ceil(max / GR));
    for (let r = 0; r <= rings; r++) {
      if (best >= 0 && (r - 1) * GR > Math.sqrt(bd)) break;
      for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) {
        if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue;
        for (const i of grid.get((gx + a) * 4096 + gy + b) || []) { const n = nodes[i], d = (n.x - x) ** 2 + (n.y - y) ** 2; if (d < bd && (!ok || ok(n, i))) { bd = d; best = i; } }
      }
    }
    return best;
  }
  const loop = []; for (let i = 0; i < N; i += 3) loop.push(add(T[i].x, T[i].y, T[i].hw, i, 0));
  loop.forEach((n, k) => join(n, loop[(k + 1) % loop.length]));
  const ends = [];
  for (const r of SIDE) {
    if (r.code > 4 || big && r.fl & 16) continue;
    let prev = -1, first = -1, carry = 0;
    for (let i = 0; i < r.pts.length; i++) {
      const p = r.pts[i]; if (!inBounds(p.x, p.y)) { if (prev >= 0) break; continue; }
      if (i > 0 && prev >= 0) {
        const q = r.pts[i - 1], L = Math.hypot(p.x - q.x, p.y - q.y), n = Math.floor(L / 70);
        for (let k = 1; k <= n; k++) { const f = k / (n + 1), m = add(q.x + (p.x - q.x) * f, q.y + (p.y - q.y) * f, r.hw, -1, r.code); join(prev, m); prev = m; }
      }
      const m = add(p.x, p.y, r.hw, -1, r.code); if (prev >= 0) join(prev, m); else first = m; prev = m;
    }
    if (first >= 0) ends.push([first, r], [prev, r]);
  }
  // where a road ends on another one, they're joined (a road's own points don't count)
  const own = new Int32Array(nodes.length).fill(-1); { let k = loop.length; for (let e = 0; e < ends.length; e += 2) { const a = ends[e][0], b = ends[e + 1][0]; for (let i = a; i <= b; i++) own[i] = e >> 1; } }
  ends.forEach(([n], e) => {
    const p = nodes[n], gx = Math.floor(p.x / GR), gy = Math.floor(p.y / GR); let met = false; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const i of grid.get((gx + a) * 4096 + gy + b) || []) if (own[i] !== e >> 1 && Math.hypot(nodes[i].x - p.x, nodes[i].y - p.y) < 14) { join(n, i); met = true; }
    if (big && met) return; const o = near(p.x, p.y, (q, i) => own[i] !== e >> 1, 95); if (o >= 0) join(n, o);
  });
  // only what can be driven to from the circuit. A road that stops short of the one it belongs to (at a wide junction) is joined to it
  const seen = new Set(), flood = a => { const q = [a]; seen.add(a); while (q.length) for (const j of nodes[q.pop()].to) if (!seen.has(j)) { seen.add(j); q.push(j); } }; flood(loop[0]); for (const [n] of ends) if (nodes[n].x > from && !seen.has(n)) flood(n);
  if (big) for (let k = 0; k < 4; k++) for (const [n] of ends) if (!seen.has(n)) { const o = near(nodes[n].x, nodes[n].y, (_, i) => seen.has(i), 130); if (o >= 0) { join(n, o); flood(n); } }
  if (!big) for (let go = true; go;) { go = false; let b = null, bd = 330; for (const [n] of ends) if (!seen.has(n)) { const o = near(nodes[n].x, nodes[n].y, (_, i) => seen.has(i), bd), d = o < 0 ? Infinity : Math.hypot(nodes[o].x - nodes[n].x, nodes[o].y - nodes[n].y); if (d < bd) { bd = d; b = [n, o]; } } if (b) { join(...b); flood(b[0]); go = true; } }
  const on = i => seen.has(i), nearest = (x, y, ok) => near(x, y, (n, i) => on(i) && (!ok || ok(n, i)));
  // the quickest way from one point to another: a list of node numbers
  const D = new Float64Array(nodes.length), P = new Int32Array(nodes.length);
  const SLOW = [1, 1.05, 1.2, 1.3, 1.7];   // (the main road's quicker than up through the fields)
  function path(a, b) {
    if (a < 0 || b < 0) return []; if (a === b) return [a];
    D.fill(Infinity); P.fill(-1); D[a] = 0; const B = nodes[b], h = i => Math.hypot(nodes[i].x - B.x, nodes[i].y - B.y), heap = [[h(a), a]];
    const push = e => { let i = heap.length; heap.push(e); while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= e[0]) break; heap[i] = heap[p]; i = p; } heap[i] = e; };
    const pop = () => { const top = heap[0], e = heap.pop(); if (heap.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= e[0]) break; heap[i] = heap[c]; i = c; } heap[i] = e; } return top; };
    while (heap.length) {
      const [f, i] = pop(); if (i === b) break; if (f > D[i] + h(i) + 1e-6) continue;
      for (const j of nodes[i].to) { const d = D[i] + Math.hypot(nodes[j].x - nodes[i].x, nodes[j].y - nodes[i].y) * (big ? SLOW[nodes[j].code] : 1); if (d < D[j]) { D[j] = d; P[j] = i; push([d + h(j), j]); } }
    }
    if (P[b] < 0) return []; const out = []; for (let i = b; i >= 0; i = P[i]) out.push(i); return out.reverse();
  }
  // the next point along, for somebody just driving about: on past the junction, or off down a side road, but not back the way they came
  function onward(from, at) {
    const n = nodes[at], o = n.to.filter(j => j !== from); if (!o.length) return from;
    if (o.length === 1) return o[0];
    const a0 = Math.atan2(n.y - nodes[from].y, n.x - nodes[from].x), turn = j => { const d = Math.atan2(nodes[j].y - n.y, nodes[j].x - n.x) - a0; return Math.abs(Math.atan2(Math.sin(d), Math.cos(d))); };
    const ok = o.filter(j => turn(j) < 2.1 && Math.hypot(nodes[j].x - n.x, nodes[j].y - n.y) > 20); const c = ok.length ? ok : o;
    return c[Math.floor(Math.random() * c.length)];
  }
  const all = [...seen];
  // the points within a square 4200 either way of somewhere. (The same list till he's moved on a bit)
  const box = { l: all, x: 1e9, y: 0 }; let here = null;
  function about(x, y) { if (!big) return all; if (Math.abs(x - box.x) + Math.abs(y - box.y) < 500) return box.l; const l = [], c = Math.ceil(4200 / GR), gx = Math.floor(x / GR), gy = Math.floor(y / GR); for (let a = -c; a <= c; a++) for (let b = -c; b <= c; b++) for (const i of grid.get((gx + a) * 4096 + gy + b) || []) if (seen.has(i)) l.push(i); box.x = x; box.y = y; return box.l = l; }
  return { nodes, nearest, path, onward, on, all, about, set here(f) { here = f; }, any: () => { const h = here && here(), l = h ? about(h.x, h.y) : all; return l.length ? l[Math.floor(Math.random() * l.length)] : all[0]; } };
}
