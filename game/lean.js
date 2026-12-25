// Holding up the gable: people out for a walk who stop at the corner of a house, put their backs to it, and stay there a while with a fag, a phone
// or their arms folded. (world.js asks, for whoever's strolling: at(p, dt) true, he's leaning or on his way over to it.) How it looks is the
// 'lean' pose in real/people.js; the old plain people just stand there.
import { nearBlds } from './places.js';

export function makeLean(R, { go, pose }) {
  const MOST = 7, REACH = 95, OUT = 2.3, spots = new Map(); let n = 0;   // spots: which bits of wall are taken, and by whom
  const drop = p => { const l = p.w.lean; if (l) { p.w.lean = null; if (spots.get(l.id) === p) { spots.delete(l.id); n--; } p.face = undefined; if (p.w.pose === 'lean') pose(p, null); } };
  // the nearest plain bit of wall: either end of the front of a house, clear of the windows and well clear of the door
  function find(p) {
    let best = null, bd = REACH; for (const b of nearBlds(R.E.buildings, p.x, p.y)) { const f = b.front; if (!f || b.shed || b.church || b.low || f.L < 60) continue;
      for (const u of [7.5, f.L - 7.5]) { const x = f.x + f.tx * u + f.nx * OUT, y = f.y + f.ty * u + f.ny * OUT, d = Math.hypot(x - p.x, y - p.y); if (d >= bd || (p.x - f.x) * f.nx + (p.y - f.y) * f.ny < 4) continue; const id = Math.round(x) + ',' + Math.round(y); if (spots.has(id)) continue;
        if (R.inBuilding(x + f.nx * 9, y + f.ny * 9, 3) || R.onSide(x, y, 4) || Math.abs(R.groundH(x, y) - R.groundH(p.x, p.y)) > 14) continue;   // (the house next door's in the way, or it's a road)
        bd = d; best = { id, x, y, a: Math.atan2(f.ny, f.nx), t: 14 + Math.random() * 30, on: false, late: 0 }; } }
    return best;
  }
  function at(p, dt) {
    const w = p.w, l = w.lean;
    if (l) {
      if (p.flee > 0 || w.foe || w.sc || p.gone || spots.get(l.id) !== p || l.on && Math.hypot(p.x - l.x, p.y - l.y) > 3) { drop(p); return false; }
      if (!l.on) { l.late += dt; if (l.late > 9) { drop(p); return false; } if (go(p, l.x, l.y, Math.max(26, p.speed * .8), dt)) { l.on = true; p.x = l.x; p.y = l.y; } return true; }
      p.wait = 1; p.face = l.a; w.dir = l.a; pose(p, 'lean'); if ((l.t -= dt) <= 0) drop(p); return true;
    }
    if (n >= MOST || w.held || w.sway || w.rest > 0 || R.clock.wet > .4 || Math.random() > dt * .06 || R.dist(p, R.here()) > 1100) return false;
    for (const [id, q] of spots) if (q.gone || !q.w.lean || q.w.lean.id !== id) { spots.delete(id); n--; }   // (called away before they could say)
    const s = find(p); if (!s) return false; w.lean = s; spots.set(s.id, p); n++; return true;
  }
  return { at, drop, find, take(p, s) { p.w.lean = s; spots.set(s.id, p); n++; }, count: () => n, reset() { spots.clear(); n = 0; } };
}
