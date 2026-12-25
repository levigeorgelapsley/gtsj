// Things to do between crimes. This file runs them: one at a time, started with T in the right vehicle or with E / A / USE at something
// standing about in the world, and it draws the clock, the goal and the score for whichever's on. It also does the stunt jumps.
// The things themselves: act-rounds.js (work done from a vehicle), act-races.js (races, checkpoints, rampages),
// act-odd.js (phone boxes, pitch and toss, sheep, fishing, holy wells and gnomes).
//
// One of them (an "act"): { id, name, sub, col, car (it's off if he's out of this for `leash` seconds), clock (seconds left: at 0, timeUp() or it's lost),
//   goal() a line to do next, lines() bits of score, bar() { label, v: 0-1, col }, hint(), marks(), update(dt), fire() (Q, E, click, X, HIT in a car),
//   use() (E on foot), freeze (nobody moves yet), tidy(how) puts everything back, hud(x, W, H, o) }
import { makeRounds } from './act-rounds.js';
import { makeRaces } from './act-races.js';
import { makeOdd } from './act-odd.js';

const GONE = 1e6;
export function makeActivities(R) {
  const { E, G, S, ND, graph, THREE, scene, groundH } = R, { clamp, rand, pick, wrapA, sfx } = E;
  const DEF = { best: {}, lvl: {}, races: {}, caps: [], wells: [], gnomes: [], jumps: [], calls: 0, fares: 0, saved: 0, stunt: 0 };
  R.slot('activities', DEF); const sv = () => R.save.ext.activities || R.slot('activities', DEF);   // (looked up each time: a fresh save is a new object)
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), speed = c => Math.hypot(c.vx || 0, c.vy || 0);
  let cur = null, chat = null, subs = [], pool = [], seatT = 0;

  // ---------------------------------------------------------------- what the acts are made with
  const clear = (x, y, g = 6) => R.inB(x, y) && !R.inBuilding(x, y, 14) && !R.inRiver(x, y, 24) && R.roadEdge(x, y) > g && !R.onSide(x, y, g) && !E.treesBy(x, y).some(t => Math.abs(t.x - x) < t.r * 0.4 + 12 && Math.abs(t.y - y) < t.r * 0.4 + 12);
  // clear ground beside a road, between lo and hi from somewhere: { x, y, a (along the road), rx, ry (on it) }
  function spot(lo, hi, { from = R.here(), gap = 20, apart = [], by = 160, code = 3 } = {}) {
    const L = graph.all.filter(i => { const n = ND[i], d = dist(n, from); return n.code <= code && d > lo && d < hi && n.to.length; });
    for (let k = 0; k < 60 && L.length; k++) {
      const n = ND[L[Math.floor(Math.random() * L.length)]], m = ND[n.to[0]], a = Math.atan2(m.y - n.y, m.x - n.x), s = Math.random() < 0.5 ? 1 : -1, x = n.x - Math.sin(a) * s * (n.hw + gap), y = n.y + Math.cos(a) * s * (n.hw + gap);
      if (clear(x, y, gap - 10) && !apart.some(q => q && Math.hypot(q.x - x, q.y - y) < by)) return { x, y, a: s > 0 ? a + Math.PI : a, rx: n.x, ry: n.y };
    }
    return null;
  }
  const near = p => graph.nearest(p.x, p.y);
  function road(a, b) { const w = graph.path(near(a), near(b)); let l = 0; for (let i = 1; i < w.length; i++) l += dist(ND[w[i]], ND[w[i - 1]]); return l || dist(a, b); }   // how far it is by road
  const byRoad = q => { const n = ND[near(q)]; return dist(q, n) > n.hw + 60 ? { ...q, x: n.x, y: n.y } : q; };   // (somewhere a car can get to, for a place that stands well back)
  // people to play the parts: borrowed from the pool, and given back
  const take = kinds => { const f = pool.filter(p => p.gone && !p.used), p = (kinds && f.find(p => kinds.includes(p.kind))) || pick(f); if (p) { p.used = true; p.say = null; } return p || null; };
  const put = (p, x, y, face) => { if (p) Object.assign(p, { gone: false, x, y, z: 0, vx: 0, vy: 0, vz: 0, rot: 0, state: 'walk', wait: 1, face, jump: 0, up: 0, flee: 0, angry: 0, say: null, hp: undefined, hitBy: null, pose: undefined, hits: 0 }); return p; };
  const free = p => { if (p) { Object.assign(p, { gone: true, used: false, x: GONE, y: GONE, state: 'walk', z: 0, wait: 1, say: null, jump: 0, up: 0, pose: undefined }); } };
  // walks somebody there; true once they've arrived
  function walkTo(p, x, y, v, dt, solid) { if (p.state !== 'walk') return false; const dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy); if (d < 5) { p.wait = 1; return true; } const k = Math.min(d, v * dt); p.wait = 0; p.face = Math.atan2(dy, dx); if (solid) R.step(p, dx / d * k, dy / d * k, 7); else { p.x += dx / d * k; p.y += dy / d * k; } return false; }
  const say = (who, text, t) => { chat = { who, text, t: t || Math.max(2.2, 1 + text.length * 0.055) }; };
  // how many cars and people he's just skimmed by without touching
  const skim = new WeakMap(), sides = [[G, 'cars', 22], [G, 'peds', 15]];
  function skims(c) {
    if (speed(c) < 230) return 0; const ca = Math.cos(c.angle), sa = Math.sin(c.angle); let n = 0;
    for (const [g, k, w] of sides) for (const o of g[k]) { const dx = o.x - c.x, dy = o.y - c.y; if (o === c || dx > 110 || dx < -110 || dy > 110 || dy < -110 || o.gone || o.sunk > 0 || (k === 'peds' && o.state !== 'walk')) continue;
      const gap = Math.abs(-dx * sa + dy * ca) - (c.wid + (o.wid || 14)) / 2; if (Math.abs(dx * ca + dy * sa) < (c.len + (o.len || 14)) / 2 && gap > 0 && gap < w && R.t - (skim.get(o) ?? -9) > 4) { skim.set(o, R.t); n++; } }
    return n;
  }
  const best = (id, v, low) => { const b = sv().best, o = b[id]; if (o !== undefined && (low ? v >= o : v <= o)) return false; b[id] = v; R.keep(); return true; };
  const mmss = t => { t = Math.max(0, t); return `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`; }, mms = t => `${mmss(t)}.${Math.floor(t * 10 % 10)}`;
  const padBtn = i => E.pads.some(P => { const g = P.id !== null && E.padOf(P); return g && g.mapping === 'standard' && g.buttons[i]?.pressed; });
  const held = () => !!(E.keys.q || E.keys.h || E.keys.e || R.ctl.fire || padBtn(R.car ? 4 : 2) || (R.onFoot() && padBtn(0)));   // (leaning on the button: spraying, reeling in)
  // canvas pictures for signs, and solid shapes
  function sign(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
  const mats = {}, mat = (c, e = 0) => mats[c + e] ||= new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, emissive: e ? c : '#000', emissiveIntensity: e });
  const mesh = (g, m, x = 0, y = 0, z = 0, on) => { const o = new THREE.Mesh(g, typeof m === 'string' ? mat(m) : m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; if (on) on.add(o); return o; };
  const stand = (o, x, y, a = 0, lift = 0) => { o.position.set(x, groundH(x, y) + lift, y); o.rotation.y = -a; return o; };
  // things that stand about: shown when he's near enough to see them
  const props = []; const prop = (o, x, y, a, reach = 1500) => { stand(o, x, y, a); o.visible = false; scene.add(o); const p = { o, x, y, reach, show: null }; props.push(p); return p; };

  // ---------------------------------------------------------------- starting and stopping
  const able = () => !cur && !R.story.job && !R.down && !R.inside && !R.busy();
  function begin(a) {
    if (!able()) return false; cur = a; chat = null; a.age = 0; a.away = 0; a.begin?.(); if (cur !== a) return false;
    R.HUD.card(a.name, a.sub || '', a.col || '#ffd400', 3); sfx('go', { g: 0.7 }); return true;
  }
  function finish(how, big, sub, pay) {
    const a = cur; if (!a) return; cur = null; chat = null; a.tidy?.(how); if (pay) R.earn(Math.round(pay));
    if (big) R.HUD.card(big, sub || '', how === 'won' ? '#ffd400' : how === 'off' ? '#cfe6ff' : '#ff6a5a', how === 'won' ? 4.5 : 3.4); if (how === 'won') sfx('cheer', { g: 0.7 }); else if (how === 'lost') sfx('bump'); R.keep(); R.emit('activity', a.id, how);
  }
  const win = (big, sub, pay) => finish('won', big, sub, pay), lose = (why, big) => finish('lost', big || 'NOT THIS TIME', why), off = why => finish('off', cur?.quit?.() || 'KNOCKED OFF', why || '');
  R.on('lifted', () => finish('lost')); R.on('flattened', () => finish('lost')); R.on('bang', c => { if (cur && c === cur.car) lose('Ye wrecked it.'); });
  R.on('enterCar', () => { seatT = 7; });

  const A = { R, sv, dist, speed, clear, spot, near, road, byRoad, take, put, free, walkTo, say, skims, best, mmss, mms, held, sign, mat, mesh, stand, prop, begin, win, lose, off, able, GONE, starters: [], jobs: [], get cur() { return cur; }, get on() { return !!cur; }, get pool() { return pool; } };
  subs = [makeRounds(A), makeRaces(A), makeOdd(A)];

  const jobFor = c => c && !c.dead && !c.sunk ? A.jobs.find(j => j.fits(c)) : null;
  function toggle() {
    if (cur) { if (cur.age > 0.6) off(cur.car || !cur.goal ? '' : 'Another day'); return true; }
    const j = jobFor(R.car); if (!j || !able()) return false; if (R.stars) { R.HUD.note('Lose the guards first', '#ff9a8a'); return true; }
    begin(j.make(R.car)); return true;
  }
  const starter = () => { if (cur || R.story.job || R.down || R.inside) return null; const h = R.human(), v = speed(h); let b = null, bd = 1e9; if (R.car && v > 70) return null; for (const s of A.starters) { if (s.foot && R.car) continue; const d = Math.hypot(s.x - h.x, s.y - h.y); if (d < (s.r || 40) + (R.car ? 34 : 0) && d < bd && (!s.on || s.on())) { bd = d; b = s; } } return b; };

  // ---------------------------------------------------------------- stunts: the ramps, and anything else that gets a car off the ground
  const RAMPS = () => R.places?.RAMPS || [];
  let fly = null, shot = null;
  function stunts(dt) {
    const c = R.car, alt = c && !c.air && !c.boat ? c.alt || 0 : 0;
    if (!fly && alt > 5) { const L = RAMPS(), k = L.findIndex(q => dist(q, c) < Math.max(q.l || 100, q.w || 60) + 120); fly = { c, x: c.x, y: c.y, a: c.angle, spin: 0, top: 0, k, v: speed(c) };
      if (k >= 0 && fly.v > 300 && !E.CALM && !(cur && cur.id === 'race')) { const s0 = Math.random() < 0.5 ? 1 : -1, l = 60 + fly.v * 0.42; for (const [s, w] of [[s0, 210], [-s0, 210], [s0, 130], [-s0, 130]]) { const x = c.x + Math.cos(c.angle) * l - Math.sin(c.angle) * w * s, y = c.y + Math.sin(c.angle) * l + Math.cos(c.angle) * w * s; if ([1, 0.65, 0.3].some(f => R.inBuilding(c.x + (x - c.x) * f, c.y + (y - c.y) * f, 16))) continue; shot = { t: 3.6, x, y, c }; break; } } }
    if (fly) { if (fly.c !== c) fly = shot = null; else { fly.spin += wrapA(c.angle - fly.a); fly.a = c.angle; fly.top = Math.max(fly.top, alt); if (alt <= 0.5 && (fly.gone = (fly.gone || 0) + dt) > 0.4) { fly = null; if (shot) shot.t = Math.min(shot.t, 0.35); } } }
    if (shot && (shot.t -= dt) <= 0) shot = null; R.time = shot && fly && !fly.gone && !G.paused ? 0.42 : 1;   // (index.html's loop goes at R.time)
  }
  R.on('air', (c, secs, far, flips = 0) => {
    if (c !== R.car || c.air || c.boat) return; const spin = fly ? Math.abs(fly.spin) * 57.3 : 0, m = far / S, x0 = c.x - Math.cos(c.angle) * far, y0 = c.y - Math.sin(c.angle) * far;
    cur?.air?.(secs, far);
    const k = fly && fly.k >= 0 ? fly.k : RAMPS().findIndex(q => Math.hypot(q.x - x0, q.y - y0) < Math.max(q.l || 100, q.w || 60) + 60), turns = Math.floor((spin + 40) / 180) * 180;
    const big = secs > 1.05 || m > 34 || turns >= 180 || flips > 0, bits = [`${Math.round(m)} m`, `${secs.toFixed(1)} s`]; if (turns >= 180) bits.push(`${turns}° spin`); if (flips) bits.push(flips > 1 ? `${flips} flips` : 'a flip');
    if (k >= 0 && far > 110 && !sv().jumps.includes(k)) { sv().jumps.push(k); const all = sv().jumps.length === RAMPS().length; R.HUD.card(all ? 'EVERY JUMP IN THE PARISH!' : 'UNIQUE STUNT!', `${bits.join(', ')}  ·  jump ${sv().jumps.length} of ${RAMPS().length}`, '#ffd400', 4); R.earn(all ? 1000 : 100); sfx('cheer', { g: 0.8 }); }
    else if (big) { const pay = Math.round(clamp(m * 0.5 + secs * 6 + turns * 0.08 + flips * 25, 8, 120)); R.HUD.card(m > 60 || flips || turns >= 360 ? 'INSANE STUNT!' : pick(['HOLY GOD!', 'AIR DEZZIE!', 'THAT\'S NOT TAXED FOR FLYING!']), bits.join(', '), '#ff9a2e', 2.8); R.earn(pay); }
    if (big && best('stunt', Math.round(m))) R.HUD.note(`Longest jump yet: ${Math.round(m)} m`, '#ffd400');
  });
  // the camera for a big one stands at the side and watches it go by. (R.camera isn't asked in a car, so this gets in before it)
  const camera0 = R.camera; R.camera = (dt, v) => {
    if (!shot || !R.car || G.state !== 'race') return camera0(dt, v); const c = shot.c, h = groundH(c.x, c.y) + (c.alt || 0); v.cam.position.set(shot.x, Math.max(groundH(shot.x, shot.y) + 46, h * 0.5 + groundH(shot.x, shot.y) * 0.5 + 20), shot.y); v.cam.lookAt(c.x, h + 14, c.y); v.fov = v.cam.fov = 50; v.cam.aspect = v.w / v.h; v.cam.updateProjectionMatrix();
    E.skyFollow(v.cam); E.placeSun(c.x, c.y, 950); R.cam.x = shot.x; R.cam.y = shot.y; R.cam.yaw = Math.atan2(c.y - shot.y, c.x - shot.x); return true;
  };

  // ---------------------------------------------------------------- the small button for thumbs: only there when there's something to start or stop
  const btn = document.createElement('div'); btn.className = 'tb'; btn.id = 'tbJob'; btn.style.cssText = 'display:none;background:rgba(40,150,80,.6);width:70px'; document.getElementById('touch')?.append(btn);
  btn.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); btn.classList.add('on'); E.onPress('t'); }); for (const k of ['pointerup', 'pointercancel', 'pointerleave']) btn.addEventListener(k, () => btn.classList.remove('on')); btn.addEventListener('contextmenu', e => e.preventDefault());
  let btnT = 0, btnWas = ''; function button(dt) {
    if ((btnT -= dt) > 0) return; btnT = 0.25; const j = E.TOUCH() && G.state === 'race' && !R.down ? cur ? 'STOP' : able() && !R.stars && jobFor(R.car)?.btn || '' : ''; if (!j) { if (btnWas) { btn.style.display = 'none'; btnWas = ''; } return; }
    const y = document.getElementById('tbYock'), b = y.getBoundingClientRect(); btn.style.left = b.left + 'px'; btn.style.top = b.top - 54 + 'px'; if (j !== btnWas) { btn.textContent = btnWas = j; btn.style.display = 'flex'; }
  }
  const tName = () => E.TOUCH() ? '' : E.pads.some(p => p.used) ? 'D-pad up' : 'T';

  // ---------------------------------------------------------------- the frame
  let propT = 0;
  return Object.assign(A, {
    toggle, spotFor: spot,
    people(make) { return pool = ['granny', 'woman', 'man', 'farmer', 'priest', 'lad', 'woman', 'man', 'granny', 'lad', 'farmer', 'man'].map(k => { const p = make(k); p.cast = true; p.mine = 'activities'; p.used = false; return p; }); },   // (cast: knocking one over isn't a matter for the guards)
    reset() { if (cur) { const a = cur; cur = null; a.tidy?.('off'); } chat = null; fly = shot = null; R.time = 1; seatT = 0; for (const p of pool) free(p); for (const s of subs) s.reset?.(); },
    update(dt) {
      if (chat && (chat.t -= dt) <= 0) chat = null; if (seatT > 0) seatT -= dt; stunts(dt);
      if (cur && R.story.job) off('There\'s a job on');
      if (cur) {
        const a = cur; a.age += dt;
        if (R.down) return; if (R.inside && !a.indoors) { off('Away in out of the rain'); return; }
        if (a.car) { if (a.car.dead || a.car.scrapped) { lose('Ye wrecked it.'); return; } if (R.car !== a.car) { a.away += dt; if (a.away > (a.leash || 14)) { lose('Ye walked off the job.'); return; } } else a.away = 0; }
        if (a.clock !== undefined && !a.freeze) { const c0 = Math.ceil(a.clock); a.clock -= dt; if (a.clock < 10 && Math.ceil(a.clock) !== c0) sfx('tick'); if (a.clock <= 0) { if (a.timeUp) a.timeUp(); else lose('Out of time.', 'TOO SLOW!'); if (cur !== a) return; } }
        if (a.fire && R.car && R.ctl.fireHit) a.fire();
        a.update?.(dt);
      }
      for (const s of subs) s.update?.(dt);
    },
    draw(dt) {
      button(dt); if ((propT -= dt) <= 0) { propT = 0.3; const h = R.here(); for (const p of props) p.o.visible = (!p.show || p.show()) && Math.abs(p.x - h.x) < p.reach && Math.abs(p.y - h.y) < p.reach; }
      for (const s of subs) s.draw?.(dt); cur?.draw?.(dt);
    },
    drive(c) { return cur && cur.freeze && c === cur.car ? { up: false, down: false, steer: 0, hand: true, boost: false } : null; },
    key(k) {
      if (k === 't') return toggle();
      if (cur?.fire && R.car && (k === 'q' || k === 'h' || k === 'e')) { cur.fire(); return true; }
      return false;
    },
    pad(hit, down1) { if (R.car && down1(12)) { toggle(); return true; } if (cur?.fire && R.car && (R.padStd ? down1(4) : hit('horn'))) { cur.fire(); return true; } return false; },
    use() { if (cur) return !!(cur.use && !R.car && cur.use()); const s = starter(); if (!s) return false; if (R.stars && !s.wanted) { R.HUD.note('Lose the guards first', '#ff9a8a'); return true; } s.run(); return true; },
    percent() {   // how much of it all he has done, 0 to 1 (the book's "Odd jobs and larks")
      const s = sv(), of = [[s.jumps.length, RAMPS().length], [s.caps.length, A.mad?.length], [s.wells.length, A.wells?.length], [s.gnomes.length, A.gnomes?.length], [Object.values(s.races).filter(r => r.won).length, A.races?.length]].filter(p => p[1]);
      return of.length ? of.reduce((a, p) => a + Math.min(1, p[0] / p[1]), 0) / of.length : null;
    },
    attack() { return !!(cur && cur.noDig); },
    solid(p, r) { for (const s of subs) s.solid?.(p, r); },
    hint() {
      if (cur) return cur.away > 0.3 && cur.car ? null : cur.hint?.() || null; const s = starter(); if (s) return typeof s.hint === 'function' ? s.hint() : s.hint;
      const j = able() && !R.stars && !E.TOUCH() && (seatT > 0 || speed(R.car || {}) < 12) && jobFor(R.car); return j ? `${tName()}: ${j.hint}` : null;
    },
    marks() {
      if (cur) return cur.marks?.() || []; if (R.story.job) return []; const out = []; for (const s of subs) if (s.marks) out.push(...s.marks());
      RAMPS().forEach((q, k) => out.push({ x: q.x, y: q.y, col: sv().jumps.includes(k) ? '#8a7a5a' : '#ff9a2e', label: 'J', name: sv().jumps.includes(k) ? '' : 'STUNT JUMP' })); return out;
    },
    hud(x, W, H, o) {
      const { small, touch, text, F, UI, fill } = o, mid = W / 2; if (!cur) { for (const s of subs) s.hud?.(x, W, H, o); return; }
      const a = cur, tall = touch && H > W; let y = touch ? tall ? 188 : 78 : small ? 38 : 52;
      const fit = (t, X, Y, col, size, font, align, w) => { x.font = font(size); const m = x.measureText(t).width, max = W - 40; text(x, t, X, Y, col, font(m > max ? Math.floor(size * max / m) : size), align, w); };
      if (a.clock !== undefined && !a.freeze) { text(x, mmss(Math.ceil(a.clock)), mid, y, a.clock <= 12 && Math.floor(R.t * 4) % 2 ? '#ff5a4a' : '#fff', F(small ? 28 : 42), 'center', 6); y += small ? 19 : 26; }
      else if (a.timer !== undefined) { text(x, mms(a.timer), mid, y, '#fff', F(small ? 26 : 38), 'center', 6); y += small ? 19 : 26; } else y -= small ? 10 : 14;
      const L = a.lines?.(); if (L && L.length) { fit(L.filter(Boolean).join('  ·  '), mid, y, '#ffe9a0', small ? 13 : 17, n => UI(n, 'bold '), 'center', 4); y += small ? 10 : 13; }
      const b = a.bar?.(); if (b) { const w = small ? 130 : 180, X = mid - w / 2; x.fillStyle = 'rgba(0,0,0,.6)'; o.box(x, X - 3, y - 3, w + 6, small ? 13 : 16, 5); x.fill(); x.fillStyle = b.col || (b.v < 0.3 ? '#ff5040' : b.v < 0.6 ? '#ffb030' : '#6fd05a'); x.fillRect(X, y, w * clamp(b.v, 0, 1), small ? 7 : 10); if (b.zone) { const h = small ? 7 : 10; x.fillStyle = 'rgba(255,60,140,.85)'; x.fillRect(X + w * b.zone[0], y, w * (b.zone[1] - b.zone[0]), h); x.fillStyle = '#fff'; x.fillRect(X + w * b.v - 1.5, y - 3, 3, h + 6); } text(x, b.label, mid, y + (small ? 20 : 26), '#fff', UI(small ? 10 : 12, 'bold '), 'center', 3); }
      let gy = touch ? H * 0.42 - 26 : H - 58; const away = a.car && R.car !== a.car, g = away ? `Get back in! ${Math.max(0, Math.ceil((a.leash || 14) - a.away))}` : a.goal?.(); if (g && !R.menu.open) { fit(fill(g), mid, gy, away ? '#ff9a8a' : '#fff', small ? 18 : 23, F, 'center', 5); gy -= small ? 24 : 30; }
      if (chat && !R.story.talk) fit(`${chat.who}: ${chat.text}`, mid, gy, '#d8ecff', small ? 14 : 18, UI, 'center', 5);
      a.hud?.(x, W, H, { ...o, y, fit });
    },
  });
}
