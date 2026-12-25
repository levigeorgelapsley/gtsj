// People on fire, for game/gore.js: too near a car when it went up, or a rocket down the jumper. They run about roaring with their arms up till they drop,
// or till somebody has the wit to be beside the river. Six at a time, one mesh for all the flames, no lights, and nothing here's made during play.
const CRY = ['I\'M ON FIRE! I\'M ON FIRE!', 'PUT ME OUT! PUT ME OUT!', 'NOT THE GOOD COAT!', 'WATER! WHERE\'S THE RIVER?!', 'ME EYEBROWS! ME EVERYTHIN\'!', 'STOP, DROP AND WHAT?!'];
const MOST = 6, EACH = 16, STAND = Array.from({ length: EACH }, (_, i) => { const u = (i * .618) % 1, h = 1.5 + u * 25, a = i * 2.4, w = h > 24 ? 1.6 : h > 13 ? 3.4 : 2.4; return [Math.cos(a) * w, h, Math.sin(a) * w]; });   // (where they sit on somebody standing)
const STICK = [[0, 2], [1, 3], [0, 1], [2, 9], [3, 10], [9, 11], [10, 12], [0, 5], [1, 6], [4, 4], [2, 3], [5, 7], [6, 8], [0, 3], [1, 2], [4, 0]];   // (and along which of a limp body's sticks)

// (and on the people in real/people.js, who lie, crawl and kneel as well as stand: which bone, and from where to where along it)
const ON = [[1, 1.15, 1.42, 0], [0, .9, 1.12, 0], [1, 1.12, 1.4, .1], [1, 1.12, 1.4, -.1], [2, 1.6, 1.76, 0], [7, .55, .88, -.09], [8, .55, .88, .09], [9, .14, .46, -.095], [3, 1.16, 1.36, -.18], [4, 1.16, 1.36, .18], [5, .86, 1.1, -.19], [6, .86, 1.1, .19], [1, 1.2, 1.44, 0], [0, .92, 1.1, .08], [10, .14, .46, .095], [2, 1.62, 1.78, 0]];

export function makeFire(R, X) {
  const { THREE, scene, rand, pick, groundH } = R, { of, die, near } = X, lit = []; let noise = 0, T = 0;
  // the flames: tongues that stay where they are on him and lick upwards, turned to the camera
  const tongues = (() => {
    const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d'), tear = (w, h, col, y) => { const g = x.createLinearGradient(0, y, 0, y - h); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.16, col); g.addColorStop(.55, col); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(32, y); x.bezierCurveTo(32 - w * 1.3, y - h * .1, 32 - w, y - h * .55, 32 + w * .15, y - h); x.bezierCurveTo(32 + w * .5, y - h * .6, 32 + w * 1.3, y - h * .25, 32, y); x.fill(); };
    x.fillStyle = '#000'; x.fillRect(0, 0, 64, 128); x.globalCompositeOperation = 'lighter'; x.filter = 'blur(3px)'; tear(22, 118, 'rgba(255,60,6,.7)', 124); tear(15, 92, 'rgba(255,130,24,.75)', 122); tear(8, 60, 'rgba(255,200,90,.6)', 120); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).translate(0, .42, 0), new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(1.15, .82, .6), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }), MOST * EACH); m.count = 0; m.visible = false; m.frustumCulled = false; m.renderOrder = 6; scene.add(m); return m;
  })();
  function draw(dt) {
    T += dt; let n = 0; if (lit.length) { const many = X.quality.low() ? 9 : EACH, a = tongues.instanceMatrix.array; for (const p of lit) {
      const g = p.gore, r = p.rag, k = Math.min(1, g.fire * .7); if (!(k > 0)) continue; const row = !r && X.NEW ? X.rowOf(p) : null, z = groundH(p.x, p.y) + (p.z || 0), dx = R.cam.x - p.x, dy = R.cam.y - p.y, d = Math.hypot(dx, dy) || 1, c = dy / d, s = dx / d;   // (c, -s: across the picture)
      for (let i = 0; i < many; i++) {
        const q = T * (2.1 + (i % 5) * .23) + i * .37, u = q - Math.floor(q), j = Math.sin((Math.floor(q) + i * 7.3) * 12.9), v = j * .5 + .5; let x, h, y; if (r) { const [A, B] = STICK[i], P = r.x; x = P[A * 3] + (P[B * 3] - P[A * 3]) * v; h = P[A * 3 + 1] + (P[B * 3 + 1] - P[A * 3 + 1]) * v - 1; y = P[A * 3 + 2] + (P[B * 3 + 2] - P[A * 3 + 2]) * v; } else if (row) { const o = ON[i], m = row[0], b = row[1] + o[0] * 12, Y = o[1] + (o[2] - o[1]) * v, Z = o[3]; x = m[b + 1] * Y + m[b + 2] * Z + m[b + 3]; h = m[b + 5] * Y + m[b + 6] * Z + m[b + 7] - 1; y = m[b + 9] * Y + m[b + 10] * Z + m[b + 11]; } else { const o = STAND[i]; x = p.x + o[0]; h = z + o[1]; y = p.y + o[2]; }
        const e = Math.sqrt(Math.sin(u * Math.PI)) * k, w = (5 + 3 * v) * e, H = (9 + 8 * v) * e, l = j * .22, o = n++ * 16; a[o] = c * w; a[o + 1] = 0; a[o + 2] = -s * w; a[o + 3] = 0; a[o + 4] = c * l * H - (p.mvx || 0) * .035 * e; a[o + 5] = H; a[o + 6] = -s * l * H - (p.mvy || 0) * .035 * e; a[o + 7] = 0; a[o + 8] = s; a[o + 9] = 0; a[o + 10] = c; a[o + 11] = 0; a[o + 12] = x + s * 4.2; a[o + 13] = h + u * 4; a[o + 14] = y + c * 4.2; a[o + 15] = 1;
      } } }
    tongues.count = n; tongues.visible = n > 0; if (n) tongues.instanceMatrix.needsUpdate = true;
  }
  // set them going. False: they're at it already, or there's plenty doing it
  function light(p, secs, by) {
    if (p.me || p.gone || lit.length >= MOST || p.x > R.INSIDE || p.cast && R.story.immune || R.inRiver(p.x, p.y, 0) || !near(p.x, p.y, 1200)) return false; const g = of(p); if (g.fire > 0 || g.burn > .95 && p.dead) return false; g.fire = secs; g.turnT = g.fdT = 0; if (by !== undefined) g.by = by; lit.push(p); if (!p.dead) { p.say = { text: pick(CRY), t: 2 }; R.sfx('scream', { x: p.x, y: p.y, g: .7, rate: rand(.85, 1.2) }); } return true;
  }
  function reek(p, g, dt) {   // sparks and smoke off them
    g.fdT -= dt; if (g.fdT > 0) return; g.fdT = X.quality.low() ? .16 : .08; const { spark, smoke } = R.combat.gear, z = groundH(p.x, p.y) + (p.z || 0); spark.add(p.x + rand(-4, 4), z + (p.rag ? 6 : rand(8, 26)), p.y + rand(-4, 4), rand(-14, 14), rand(40, 90), rand(-14, 14), rand(.5, 1), 0, rand(.4, .9), '#ffb347', 1, -20, .6);
    if (Math.random() < .7) smoke.add(p.x + rand(-3, 3), z + (p.rag ? 8 : 28), p.y + rand(-3, 3), rand(-6, 6), rand(26, 48), rand(-6, 6), 2.5, 11, rand(.9, 1.6), '#1c1a18', .3, -6, .8);
  }
  function update(dt) {
    if (!lit.length) return; if ((noise -= dt) <= 0) { noise = .22; const p = lit[0]; R.synth({ noise: true, filter: 'bandpass', f0: 900, f1: 500, t: .28, g: .12 }, p.x, p.y); }
    for (let i = lit.length - 1; i >= 0; i--) {
      const p = lit[i], g = p.gore; if (!g || p.gone || !(g.fire > 0)) { if (g) g.fire = 0; lit.splice(i, 1); continue; } g.fire -= dt * (R.clock.rain > .3 ? 1.6 : 1); g.burn = Math.min(1, g.burn + dt * .16); reek(p, g, dt);
      if (R.inRiver(p.x, p.y, 0) && (R.E.WATER || groundH(p.x, p.y) < 0)) { g.fire = 0; R.addText(p.x, p.y, 'TSSSSS', '#dff2ff', 28, 1.4); R.puff(p.x, p.y, 8, 'rgba(235,240,245,.7)', 30, 9, 1.2, -50, 'puff', 10); continue; }
      if (p.dead) continue; g.last = R.t; g.life -= dt * 15; if (g.life <= 0) { g.fire = rand(5, 9); die(p, { by: g.by, kind: 'fire' }); continue; }
      if (p.state !== 'walk') continue; if (p.fighting) R.combat.calm(p); p.up = .3; if ((g.turnT -= dt) > 0) continue; g.turnT = rand(.35, .8); if (Math.random() < .3) p.say = { text: pick(CRY), t: 1.5 };
      if (!p.roam) { const a = rand(0, 6.28), q = g.ablaze ||= { x: 0, y: 0 }; q.x = p.x + Math.cos(a) * 40; q.y = p.y + Math.sin(a) * 40; p.flee = 1.2; p.fleeC = q; p.wait = 0; if (Math.random() < .3) p.jump = .6; }
    }
  }
  return { light, update, draw, get lit() { return lit; }, reset() { for (const p of lit) if (p.gore) p.gore.fire = 0; lit.length = 0; } };
}
