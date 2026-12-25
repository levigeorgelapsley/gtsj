// The big map: what's on it, looking round it closer up, and putting a mark on it for the purple line to follow. Mouse, keys, stick or
// thumbs all move the one wee cursor. What shows is up to him: the list at the side turns each sort of thing on and off (and it's saved).
export function makeBigMap(R, { text, F, UI, box, fill, blip, ground, names }) {
  const { E, G, save } = R, { clamp } = E;
  // each: [name on the list, colour, the letter it's shown with]
  const KINDS = [['job', 'JOBS', '#ffd400', '€'], ['door', 'DOORS TO GO IN', '#ffe9b8', ''], ['own', 'FOR SALE, AND YERS', '#e9e2c6', '⌂'], ['odd', 'RACES AND ODD JOBS', '#ff9a2e', 'R'], ['jump', 'STUNT JUMPS', '#ff9a2e', 'J'], ['find', 'PLACES YE\'VE FOUND', '#cfd8c0', 'P']];
  const kindOf = m => m.main || m.route || m.way || m.car ? 'on' : m.job || m.fresh ? 'job' : m.of === 'interiors' || m.label === 'H' ? 'door' : m.of === 'economy' ? /[⌂S]/.test(m.label || '') ? 'own' : 'on' : m.of === 'activities' ? R.activities.on ? 'on' : m.label === 'J' ? 'jump' : m.label === 'W' ? 'find' : 'odd' : m.of === 'places' ? 'find' : 'on';
  const NAME = { T: 'PHONE BOX', W: 'HOLY WELL', X: 'A MAD FIT', S: 'SHED FOR YER MOTORS', '⌂': 'YERS', J: 'STUNT JUMP, DONE' };
  const sv = () => save.ext.map || R.slot('map', { off: [] }), shows = k => k === 'on' || !sv().off.includes(k), toggle = k => { const o = sv().off, i = o.indexOf(k); i < 0 ? o.push(k) : o.splice(i, 1); E.sfx('tick'); R.keep(); };
  let way = null, z = 1, cx = 0, cy = 0, was = false, drag = null, view = null, spots = [], shown = [], last = 0; const cur = { x: 0, y: 0, on: false };
  const toX = q => (q.x - cx) * view.k + view.ax, toY = q => (q.y - cy) * view.k + view.ay;
  function setWay(q) { way = q ? { x: q.x, y: q.y, name: q.name || 'WHERE YE\'RE GOIN\'' } : null; E.sfx(q ? 'ok' : 'tick', { g: 0.7 }); }
  function zoom(f, X = view.ax, Y = view.ay) { const n = clamp(z * f, 1, 9), wx = (X - view.ax) / view.k + cx, wy = (Y - view.ay) / view.k + cy, k = view.k0 * n; z = n; view.k = k; cx = wx - (X - view.ax) / k; cy = wy - (Y - view.ay) / k; }
  // the button, a click or a tap, wherever the cursor is
  function act() {
    if (!view) return; const s = spots.find(s => cur.x > s[0] && cur.x < s[0] + s[2] && cur.y > s[1] && cur.y < s[1] + s[3]); if (s) { s[4](); return; }
    if (way && Math.hypot(toX(way) - cur.x, toY(way) - cur.y) < 15) { setWay(null); return; } const m = over(); if (m) { setWay(m); return; }
    const B = E.bounds, x = (cur.x - view.ax) / view.k + cx, y = (cur.y - view.ay) / view.k + cy; if (x > B[0] && x < B[2] && y > B[1] && y < B[3]) setWay({ x, y });
  }
  const over = () => { let b = null, bd = E.TOUCH() ? 22 : 13; for (const m of shown) { const d = Math.hypot(toX(m) - cur.x, toY(m) - cur.y); if (d < bd && !m.way) { bd = d; b = m; } } return b; };
  const on = () => R.map && G.state === 'race' && !G.paused, held = new Map();
  // the mouse (let go of or not) and thumbs. A drag moves the map, two thumbs zoom it, anything shorter's a tap
  addEventListener('pointerdown', e => { if (!on() || e.target.closest?.('.tb,button,a')) return; if (e.button === 2) { setWay(null); return; } if (!document.pointerLockElement) { cur.x = e.clientX; cur.y = e.clientY; } cur.on = true; held.set(e.pointerId, [e.clientX, e.clientY]); drag = held.size > 1 ? { far: 99 } : { far: 0 }; });
  addEventListener('pointermove', e => { if (!on()) return; const p = held.get(e.pointerId), lock = document.pointerLockElement, dx = lock ? e.movementX : p ? e.clientX - p[0] : 0, dy = lock ? e.movementY : p ? e.clientY - p[1] : 0; cur.on = true;
    if (!p) { if (lock) { cur.x = clamp(cur.x + dx, 4, G.W - 4); cur.y = clamp(cur.y + dy, 4, G.H - 4); } else { cur.x = e.clientX; cur.y = e.clientY; } return; }
    if (held.size > 1) { const [a, b] = [...held.values()], d0 = Math.hypot(a[0] - b[0], a[1] - b[1]); p[0] = e.clientX; p[1] = e.clientY; const d1 = Math.hypot(a[0] - b[0], a[1] - b[1]); if (view && d0 > 10) zoom(d1 / d0, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); return; }
    p[0] = e.clientX; p[1] = e.clientY; if (!drag || !view) return; drag.far += Math.abs(dx) + Math.abs(dy); if (drag.far > 9) { cx -= dx / view.k; cy -= dy / view.k; } });
  const up = e => { if (!held.delete(e.pointerId) || !on()) return; if (drag && drag.far <= 9 && e.type === 'pointerup') act(); if (!held.size) drag = null; }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
  addEventListener('wheel', e => { if (on() && view) zoom(e.deltaY > 0 ? 0.8 : 1.25, cur.x, cur.y); }, { passive: true });

  function draw(x, W, H, marks) {
    const touch = E.TOUCH(), tall = H > W, small = H < 520 || W < 700, now = performance.now(), dt = Math.min(0.05, (now - last) / 1000), h = R.here(), B = E.bounds, side = tall ? 0 : small ? 158 : 214, top = tall && touch ? 146 : small ? 8 : 52, foot = tall ? 172 : small ? 24 : 36; last = now;
    const ax = (W - side) / 2, ay = (top + H - foot) / 2, k0 = Math.min((W - side - 20) / (B[2] - B[0]), (H - top - foot) / (B[3] - B[1])); if (!was) { was = true; cx = clamp(h.x, B[0], B[2]); cy = clamp(h.y, B[1], B[3]); cur.at = true; cur.on = !touch; held.clear(); drag = null; view = null; }
    view = { ax, ay, k0, k: k0 * z };
    // keys and the stick: the cursor goes to the edge, and then the map goes past under it
    const K = E.keys; let mx = (K.d || K.arrowright ? 1 : 0) - (K.a || K.arrowleft ? 1 : 0), my = (K.s || K.arrowdown ? 1 : 0) - (K.w || K.arrowup ? 1 : 0), zz = (K['+'] || K['='] ? 1 : 0) - (K['-'] ? 1 : 0);
    if (!touch) for (const P of E.pads) { const g = E.padOf(P); if (!g) continue; const v = g.axes[1] || 0; mx += P.steer; if (Math.abs(v) > 0.2 && Math.abs(v) <= 1.01) my += v; if (g.mapping === 'standard') my += (g.buttons[13]?.pressed ? 1 : 0) - (g.buttons[12]?.pressed ? 1 : 0); zz += (P.hand ? 1 : 0) - (P.boost ? 1 : 0); }
    if (mx || my) { const v = (K.shift ? 2 : 1) * 430 * dt; cur.on = true; cur.x += clamp(mx, -1, 1) * v; cur.y += clamp(my, -1, 1) * v; if (z > 1) { const X = clamp(cur.x, 60, W - side - 60), Y = clamp(cur.y, top + 40, H - foot - 40); if (mx && cur.x !== X && cur.x < W - side) { cx += (cur.x - X) / view.k; cur.x = X; } if (my && cur.y !== Y && cur.x < W - side) { cy += (cur.y - Y) / view.k; cur.y = Y; } } cur.x = clamp(cur.x, 4, W - 4); cur.y = clamp(cur.y, 4, H - 4); }
    if (zz) zoom(Math.exp(zz * dt * 1.8), cur.x, cur.y);
    for (const i of [0, 1]) { const half = (i ? H - top - foot : W - side) / 2 / view.k, lo = B[i], hi = B[i + 2], c = hi - lo <= half * 2 ? (lo + hi) / 2 : clamp(i ? cy : cx, lo + half - 200, hi - half + 200); if (i) cy = c; else cx = c; }
    if (cur.at) { cur.at = false; cur.x = clamp(toX(h), 4, W - 4); cur.y = clamp(toY(h), 4, H - 4); }   // (it comes up with the cursor on him)
    const k = view.k, ox = ax - cx * k, oy = ay - cy * k;
    x.save(); x.fillStyle = 'rgba(8,14,10,.9)'; x.fillRect(0, 0, W, H); x.save(); x.beginPath(); x.rect(Math.max(0, B[0] * k + ox), Math.max(top, B[1] * k + oy), Math.min(W - side, (B[2] - B[0]) * k), Math.min(H - top - foot, (B[3] - B[1]) * k)); x.clip(); x.fillStyle = '#4d6242'; x.fillRect(0, 0, W, H); x.save(); x.translate(ox, oy); x.scale(k, k); ground(x, k, true); x.restore();
    // everything he wants shown: the wee ones first, so the ones that matter are on top. Names when he's close in, or pointing at it
    shown = marks.filter(m => shows(kindOf(m))); const near = z > 2.6, big = m => m.main || m.way || m.route || m.fresh || m.car, hot = cur.on ? over() : null, used = [];
    for (const c of G.cars) if (c.copOn && !c.dead) { x.save(); x.translate(toX(c), toY(c)); blip(x, { col: '#6aa8ff' }, 5); x.restore(); }
    for (const pass of [0, 1]) for (const m of shown) if (!!(big(m) || m === hot) === !!pass) { const X = toX(m), Y = toY(m); if (X < -20 || X > W + 20 || Y < -20 || Y > H + 20) continue; x.save(); x.translate(X, Y); blip(x, pass || near ? m : { col: m.col }, m === hot ? 11 : pass ? 9 : near ? 8 : 4.5); x.restore(); }
    for (const m of [hot, ...shown]) if (m && (m === hot || big(m) || near && m.label !== 'J') && !(m === hot && used.length)) { const n = m.name || NAME[m.label]; if (!n) continue; const X = toX(m), Y = toY(m) + 5, w = n.length * 7.6 + 16, right = X + w > Math.min(W - side, B[2] * k + ox); if (used.some(u => X < u[0] + u[2] && X + w > u[0] && Math.abs(u[1] - Y) < 14)) continue; used.push([X, Y, w]); text(x, n, X + (right ? -14 : 14), Y, m.col, UI(m === hot ? 14 : 12, 'bold '), right ? 'right' : 'left', 3); }
    for (const v of E.VILLAGES) text(x, v.name, toX(v), toY(v) - 30 - z * 6, '#fff', F(clamp(H / 34, 13, 24)), 'center');
    x.save(); x.translate(toX(h), toY(h)); x.rotate((R.car ? h.angle : R.me.face ?? 0) + Math.PI / 2); x.beginPath(); x.moveTo(0, -13); x.lineTo(9, 10); x.lineTo(0, 5); x.lineTo(-9, 10); x.closePath(); x.fillStyle = '#fff'; x.fill(); x.lineWidth = 2; x.strokeStyle = '#000'; x.stroke(); x.restore(); x.restore();
    // the list
    spots = []; const row = tall ? 27 : small ? 27 : 33, lx = tall ? 12 : W - side + 6, ly = tall ? H - foot + 8 : top + (small ? touch ? 52 : 8 : 14), cw = tall ? (W - 24) / 2 : side - 14; KINDS.forEach(([id, name, col, label], i) => { const X = lx + (tall ? i % 2 * cw : 0), Y = ly + (tall ? Math.floor(i / 2) : i) * row, o = shows(id); spots.push([X, Y, cw, row, () => toggle(id)]); const at = cur.on && cur.x > X && cur.x < X + cw && cur.y > Y && cur.y < Y + row; if (at) { box(x, X, Y, cw - 4, row - 3, 6); x.fillStyle = 'rgba(255,212,0,.22)'; x.fill(); } x.globalAlpha = o ? 1 : 0.4; x.save(); x.translate(X + 14, Y + row / 2 - 1); blip(x, { col, label }, 8); x.restore(); text(x, (touch || small ? '' : `${i + 1}  `) + name, X + 28, Y + row / 2 + 4, o ? '#fff' : '#aaa', UI(small ? 10.5 : 13, 'bold '), 'left', 3); x.globalAlpha = 1; });
    const by = tall ? ly + row * 3 + 4 : ly + row * KINDS.length + 10; [['+', 1.5], ['−', 1 / 1.5]].forEach(([t, f], i) => { const X = lx + 4 + i * 50; box(x, X, by, 42, 30, 7); x.fillStyle = '#24402c'; x.fill(); text(x, t, X + 21, by + 23, '#fff', F(24), 'center', 2); spots.push([X, by, 42, 30, () => zoom(f)]); });
    if (!small) { let y = by + 62; for (const t of [`Jobs ${save.done.length} of ${R.story.JOBS.length}`, `Bingo dabbers ${save.tapes.length} of ${R.TAPES.length}`, `Lifted ${save.lifted}, flattened ${save.flattened}`]) { text(x, t, lx + 4, y, '#cfd8c0', UI(13), 'left', 3); y += 20; } text(x, 'ST JOHNSTON & CARRIGANS', ax, 36, '#ffd400', F(28), 'center'); }
    const pad = !touch && E.pads.some(p => p.used); text(x, touch ? 'Tap: mark a spot · drag, or two thumbs · USE: yer book' : pad ? `Stick: move · ${E.padName('gas')}: mark a spot · ${E.padName('drift')} closer, ${E.padName('boost')} out · ${E.padName('horn')}: yer book · ${E.padName('brake')}: shut` : small ? 'Click: mark a spot · wheel: closer · J: yer book · M: shut' : 'Click: mark a spot to go to (again to rub it out) · wheel: closer · drag or WASD: move · J: yer book · M: shut', tall ? W / 2 : ax, tall ? H - 8 : H - (small ? 7 : 12), '#ddd', UI(small ? 11 : 13), 'center', 3);
    if (cur.on && !touch) { x.lineCap = 'round'; for (const [c, w] of [['#000', 5], ['#fff', 2]]) { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { x.moveTo(cur.x + a * 5, cur.y + b * 5); x.lineTo(cur.x + a * 13, cur.y + b * 13); } x.stroke(); } }
    x.restore();
  }
  return {
    draw, kindOf, closed() { was = false; }, get way() { return way; }, set way(q) { setWay(q); }, clear() { way = null; }, get zoom() { return z; }, get cur() { return cur; }, toX: q => view && toX(q), toY: q => view && toY(q),
    // got there?
    step() { if (!way || R.inside) return; const h = R.human(); if (Math.hypot(way.x - h.x, way.y - h.y) < (R.car ? 95 : 42)) { way = null; E.sfx('ok', { g: 0.7 }); R.HUD.note('Here ye are', '#d9b0ff'); } },
    key(k) { if (k === 'e' || k === 'enter' || k === ' ') act(); else if (k === 'x' || k === 'backspace') { if (way) setWay(null); } else if (/^[1-6]$/.test(k)) toggle(KINDS[k - 1][0]); },
    pad(hit) { if (hit('gas')) act(); else if (hit('yock')) { if (way) setWay(null); } else if (hit('brake') || hit('reset')) R.map = false; else if (hit('horn')) R.first('book'); },
  };
}
