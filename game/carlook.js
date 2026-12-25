// How vehicles look from one moment to the next, for game/craft.js: which lamps are lit (headlamps, indicators, reversing), how much muck is
// on them and the rain rinsing it off, and burning. The painting itself is real/car-paint.js; each car's own knobs are c.looks.

import { makeExtras } from './car-extras.js';
import { makeWipers } from './car-moving.js';
import { makeTrailers } from './trailers.js';

export function makeCarLook(R) {
  const { G, clamp } = R, { abs, sin, min, max, PI } = Math, wipe = makeWipers(R), TRAIL = makeTrailers(R);
  // how mucky each kind usually is, and how rusted: [least, most, rust]
  const GRIME = { tractor: [0.4, 0.75], silage: [0.5, 0.85], landy: [0.3, 0.6], quad: [0.4, 0.7], hiace: [0.2, 0.45], lorry: [0.3, 0.55], asu: [0.1, 0.25], hearse: [0, 0.04], icecream: [0.03, 0.15], ambulance: [0.04, 0.16], fireengine: [0.03, 0.12], bus: [0.15, 0.4], subaru: [0.02, 0.15], corolla: [0.02, 0.2] };
  function start(c) {
    const g = GRIME[c.type], q = Math.random(), clean = c.garda || c.mine || c.boat || c.air; c.muck = c.boat || c.air ? 0 : g ? g[0] + (g[1] - g[0]) * q : clean ? 0.08 * q : q * q * 0.6;
    c.rust = !clean && ['hatch', 'van', 'micra', 'saloon', 'tractor', 'silage', 'hiace'].includes(c.type) && Math.random() < (c.shape === 'saloon' ? 0.8 : 0.24) ? (c.shape === 'saloon' ? 0.3 : 0.1) + Math.random() * (c.shape && c.shape !== 'saloon' ? 0.2 : 0.5) : 0; c.blinkAt = Math.random();
  }
  // which way it's about to go: -1 left, 1 right, 2 both (stopped where it shouldn't be), 0 neither
  function means(c, vf) {
    if (c.hp < 18 || c.haltT > 0 || c.flat && !c.player && c.flat.some(Boolean)) return 2; if (c.stopT > 0) return -1;
    if (c.player) return abs(vf) < 230 && vf > 6 && abs(c.steer) > 0.55 ? c.steer > 0 ? 1 : -1 : 0;
    if (!c.ai || !c.way) return 0; if (c.pass) return 1; if (c.dodge > 12) return -1;
    const w = c.way, ND = R.ND; if (w.length < 3) return 0; const a = ND[w[0]], b = ND[w[1]], d = ND[w[2]]; if (!a || !b || !d) return 0;
    for (const [p, q, r] of w.length > 3 && ND[w[3]] ? [[c, a, b], [a, b, d], [b, d, ND[w[3]]]] : [[c, a, b], [a, b, d]]) { if ((q.to?.length || 0) < 3) continue; if (Math.hypot(q.x - c.x, q.y - c.y) > 260) break; const t = R.wrapA(Math.atan2(r.y - q.y, r.x - q.x) - Math.atan2(q.y - p.y, q.x - p.x)); if (abs(t) > 0.55) return t > 0 ? 1 : -1; }
    return 0;
  }
  function sync(c, v, vf, st) {   // each car near enough to be drawn, each frame
    if (v.plates) { const d = abs(c.x - R.cam.x) + abs(c.y - R.cam.y), h = c.type === 'bus' ? null : c.hits; v.plates.visible = !c.dead && d < 320 && !(h && h.f + h.b > 0.3); if (v.extra) v.extra.visible = !c.dead && d < 900; }
    if (c.trail !== null && !c.bike && !c.boat && !c.air) TRAIL.sync(c, v, st); const L = c.looks; if (!L) return; if (c.muck === undefined) start(c); const wet = R.clock.wet || 0; if (wet > 0.25 || v.wipers) wipe(c, v, abs(c.x - R.cam.x) + abs(c.y - R.cam.y), wet, st); if (v.tail && !c.braking) v.tail.emissiveIntensity = c.dead ? 0 : 0.02 + 1.1 * (c.lit || 0);   // (by day they're only red glass)
    if (c.dead) { v.B.position.y -= 1.9; for (const w of v.wheels) w.scale.x = w.scale.y = 0.8; }
    else {
      if (c === R.car && !c.boat && !c.air && st > 0) { if (c.alt === 0 || c.alt === undefined) { const off = R.roadEdge(c.x, c.y) > 6, s = min(1, abs(vf) / 400); if (off) c.muck = min(1, c.muck + st * 0.022 * s * (1 + wet)); if (R.inRiver(c.x, c.y)) c.muck = max(0, c.muck - st * 0.5); } }
      if (wet > 0.4 && c.muck > 0.1) c.muck -= st * 0.006 * wet;
      c.lookT = (c.lookT ?? c.blinkAt * 0.3) - st; if (c.lookT <= 0) { c.lookT = 0.25; const m = means(c, vf); if (m || !(c.indHold > 0)) c.ind = m; if (m) c.indHold = 3; else c.indHold--; }
    }
    const on = c.ind && !c.dead && (G.now * 0.0014 + c.blinkAt) % 1 < 0.52 ? 1 : 0, l = on && (c.ind < 0 || c.ind === 2) ? 1 : 0, r = on && c.ind > 0 ? 1 : 0, rev = !c.dead && vf < -6 && c.gas !== false && c.driver !== 'nobody' ? 1 : 0, lit = c.dead ? 0 : c.lit || 0, burn = c.dead ? 1 + clamp((c.burn || 0) / 14, 0, 1) : 0;
    for (const q of L) { q.lamp.set(lit, l, r, rev); q.wear.set(c.muck, c.boat ? 0 : wet, c.rust, burn); }
  }
  const frame = dt => TRAIL.step(dt);
  const fit = makeExtras(R);
  return { sync, frame, fit, solid: TRAIL.solid, giveTrailer: TRAIL.give, clean(c) { c.muck = 0.03; c.rust = 0; } };
}
