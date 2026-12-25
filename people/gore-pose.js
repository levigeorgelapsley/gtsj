// How the badly hurt hold themselves (game/gore.js decides who's which): crawling, on their knees asking for mercy, and going about with a hand clamped to it.
// Called from people.js, with its own ways of setting an arm and a leg. Hands back how high the hips are, or 0 to work it out from the legs.
import { B } from './bodies.js';
export const LAID = { crawl: 1.36 };   // how far over they're tipped
export const HURT = {
  crawl({ arm, leg, set, p, o, t, sd }) {
    o.ph += Math.min(3, o.v * .16 + .5) * o.dt; const f = o.ph * 1.9 + sd, a = Math.sin(f), b = Math.cos(f), sh = .03 * Math.sin(t * 27 + sd); o.lean = LAID.crawl; o.roll = .16 * a;
    arm(1, 2.55 + .42 * a, .34, .55 - .4 * a); arm(-1, 2.55 - .42 * a, .34, .55 + .4 * a); leg(1, .28 + .3 * b, .5 - .35 * b, .22, -.7); leg(-1, -.02, .1, .1, -.9); set(B.CHEST, sh, .14 * a, .12); set(B.HEAD, sh, .2 * Math.sin(t * 1.3 + sd), .62 + .12 * b); return .19 + .012 * b;
  },
  beg({ arm, leg, set, t, sd }) {
    const q = Math.sin(t * 13 + sd) * .06, w = Math.sin(t * 2.6 + sd); leg(1, .1, 1.62, .1, -.7); leg(-1, .04, 1.6, .1, -.7); arm(1, 1.02 + q, -.1, 1.25, .5); arm(-1, 1.02 - q, -.1, 1.25, .5); set(B.CHEST, .04 * w, 0, -.22 + q * .5); set(B.HEAD, .07 * w, 0, .32 + q); return .52;
  },
  clutch({ arm, set, p, t, sd, sw, st }) {   // one hand on it, the other out for balance
    const w = Math.sin(t * 2.1 + sd); if (p.clutch === 1) { arm(1, .1, .1, 2.0, 1.25); arm(-1, .12, .06, 1.25, .2); set(B.CHEST, .07, 0, -.3 - st * .5 + .03 * w); } else if (p.clutch === 2) { arm(-1, .5, .05, 1.9, 1.05); arm(1, -.1, .1, .3); set(B.CHEST, -.1, .12, -.2 - st * .5 + .03 * w); } else { arm(1, .06, .1, 1.62, 1.3); arm(-1, .0, .12, 1.72, 1.35); set(B.CHEST, 0, 0, -.46 - st * .5 + .04 * w); } set(B.HEAD, .06 * w, 0, -.08 + st * .3);
  },
};
