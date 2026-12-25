// Which of the shapes in real/traffic-cars.js a car out on the road is ('hatch', look n: the two hatchbacks or one of those), and what
// they're like to drive once he's helped himself. For game/craft.js; the racing game's own traffic doesn't come through here.
import { moreTraffic, TRAFFIC_SPECS } from '../real/traffic-cars.js';
import { makeLorries, LORRY_SPECS, LORRY_PARTS } from '../real/lorries.js';

const TURN = [   /* (micra only at the odd ones, polo at the even: real/cars.js's hatch goes by that) */ 'polo', 'micra', 'estate', 'jeep', 'saloon', 'pickup', 'estate', 'micra', 'saloon', 'jeep'];
const DRIVE = {
  estate: { name: 'the estate', maxSpeed: 600, accel: 225, turn: 2.1, mass: 1.15 }, jeep: { name: 'the crossover', maxSpeed: 575, accel: 220, turn: 2.05, mass: 1.3 },
  saloon: { name: 'the oul\' saloon', maxSpeed: 590, accel: 230, turn: 2.1, mass: 1.05 }, pickup: { name: 'the pickup', maxSpeed: 560, accel: 215, turn: 2, mass: 1.5 },
};
const HAUL = { boxlorry: { name: 'the box lorry', maxSpeed: 520, accel: 160, turn: 1.65, mass: 4.5 }, tanker: { name: 'the milk tanker', maxSpeed: 500, accel: 150, turn: 1.6, mass: 5.5 } };
export const TRAFFIC_PARTS = { ...LORRY_PARTS, estate: { n: 33.4, c: 14.2, w: 14.6, d: [-4.6, 11] }, jeep: { n: 32, c: 13.6, w: 15.2, d: [-5, 10.6] }, saloon: { n: 33.5, c: 13.6, w: 13.9, d: [-4.2, 10.6] }, pickup: { n: 36, c: 17, w: 15, d: [-3.8, 13.6] } };   // (game/craft.js's PARTS)

export const shapeOf = c => c.shape ||= TURN[(c.look || 0) % TURN.length];
export function trafficLooks(R) {
  const CTB = R.E.CTB, make = moreTraffic(CTB.tools), was = CTB.hatch;
  for (const k in DRIVE) { CTB[k] = make[k]; R.SPEC[k] = Object.assign({}, DRIVE[k], TRAFFIC_SPECS[k]); }
  const haul = makeLorries(CTB.tools); for (const k in HAUL) { CTB[k] = haul[k]; R.SPEC[k] = Object.assign({ r: 26, eng: 'lorry', horn: 'horn_big', tall: true, hold: 0.95, off: 0.6, offHold: 1.2 }, HAUL[k], LORRY_SPECS[k]); }
  const polo = CTB.polo; CTB.gardacar = make.gardacar; CTB.polo = (B, add, c) => c && c.garda ? make.gardacar(B, add, c) : polo(B, add, c);   // (the shape's as near the same size as makes no odds)
  CTB.hatch = (B, add, c) => { const s = shapeOf(c); if (!make[s]) return was(B, add, c); if (c.len !== R.SPEC[s].len) Object.assign(c, TRAFFIC_SPECS[s]); return make[s](B, add, c); };
}
