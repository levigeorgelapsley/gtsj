// The time of day and the weather. The title's buttons (or ?cond=day|evening|rain|night|storm) pick what it's like when he starts; after
// that game/clock.js moves it on, game/weather.js draws it, and nothing is settled as the page loads any more.
// wet and night (0..1) are the two numbers the driving goes by. wind: side gusts (units a second at their strongest). h, wx: when, and which weather
export const CONDS = {
  day: { id: 'day', wet: 0, night: 0, wind: 0, name: 'DAY', h: 10.5, wx: 'dry' },
  evening: { id: 'evening', wet: 0, night: 0, wind: 0, name: 'EVENING', h: 19, wx: 'dry' },
  rain: { id: 'rain', wet: 1, night: 0, wind: 0, name: 'RAIN', h: 14, wx: 'downpour' },
  night: { id: 'night', wet: 0, night: 1, wind: 0, name: 'NIGHT', h: 22.75, wx: 'dry' },
  storm: { id: 'storm', wet: 1, night: 0.75, wind: 1, name: 'STORM', h: 21.25, wx: 'storm' },
};
export const COND_IDS = Object.keys(CONDS);
export const read = k => { try { return localStorage.getItem(k); } catch (_) { return null; } };
export const write = (k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); return true; } catch (_) { return false; } };

// online races are always run in the default conditions: grip and wind are rules, and both ends must have the same ones
export function pickCond() {
  const q = location.search, m = q.match(/[?&]cond=(\w+)/), v = /[?&]join=/.test(q) ? 'evening' : m ? m[1] : read('gtsj.cond');
  return CONDS[v] || CONDS.day;
}
// this page's address with some of its parameters changed (null: left out); everything else (?debug, ?q...) stays
export function pageURL(set) {
  const p = new URLSearchParams(location.search);
  for (const k in set) if (set[k] === null) p.delete(k); else p.set(k, set[k]);
  const s = p.toString(); return location.pathname + (s ? '?' + s : '');
}

// what the weather does to a car. Every one of these is exactly 1 in the dry, so a dry race is the race it always was
export const wetRules = wet => ({
  grip: 1 - 0.52 * wet,     // how fast the car starts going the way it points: longer slides
  hand: 1 - 0.25 * wet,     // the same on the handbrake: easier drifts
  brake: 1 - 0.28 * wet,
  pull: 1 - 0.12 * wet,     // and wheels spinning as it pulls away
  corner: 1 - 0.1 * wet,    // how fast the others dare take a bend
});
// the storm's gusts: a sideways push that swells and dies away (the same for every car, whatever the frame rate). t: ms on the
// game's clock. Returns the wind as x, y; it blows in off the sea and backs round a little
export function gust(t, wind) {
  if (!wind) return null;
  const s = t / 1000, a = 0.35 + 0.35 * Math.sin(s * 0.11) + 0.2 * Math.sin(s * 0.29 + 2);
  const g = Math.max(0, Math.sin(s * 0.62) * 0.55 + Math.sin(s * 1.37 + 1) * 0.35 + Math.sin(s * 0.23 + 4) * 0.3) ** 1.5 * wind;
  return { x: Math.cos(a) * g, y: Math.sin(a) * g, g };
}

// ---------------------------------------------------------------- the light, hour by hour
// Each look is one list of numbers, so two of them can be mixed with a loop. Colours are linear, three to a colour, in the order of COLS;
// then the plain numbers in the order of NUMS. Where each one starts is in AT.
const COLS = ['light', 'shade', 'bounce', 'haze', 'glow', 'mid', 'top', 'cl0', 'cl1', 'far', 'fglow'], NUMS = ['power', 'fill', 'exp', 'near', 'solid', 'dark', 'stars', 'hillD', 'hillM'];
// light, power: the sun. shade, bounce, fill: light from the sky and off the ground. haze, glow, mid, top, cl0, cl1: the sky's horizon, round the
// sun, higher up, overhead, clouds in shade and lit. far: what tints the far hills; hillD, hillM: how dark they are and how lost in the haze.
// near, solid: where the haze starts and where there's nothing else. fglow: the haze's glow towards the sun (as it is on the screen, not linear)
export const AT = {}, LOOK_N = COLS.length * 3 + NUMS.length; COLS.forEach((k, i) => { AT[k] = i * 3; }); NUMS.forEach((k, i) => { AT[k] = COLS.length * 3 + i; });
const chan = (h, i) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16) / 255, toLin = v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
function look(o) {
  const L = new Float32Array(LOOK_N);
  for (const k of COLS) { const v = o[k]; for (let i = 0; i < 3; i++) L[AT[k] + i] = Array.isArray(v) ? v[i] : k === 'fglow' && !v ? chan(o.glow, i) : toLin(chan(v, i)) * (k === 'glow' ? o.glowK || 1 : 1); }
  for (const k of NUMS) L[AT[k]] = o[k]; return L;
}
const NIGHT = look({ light: '#ff9a60', shade: '#6f8fd0', bounce: '#26303c', haze: '#1d2b48', glow: '#33496f', mid: '#14264d', top: '#060d22', cl0: '#0d1730', cl1: '#3a4c74', far: '#8f87a6', fglow: '#263757',
  power: 0, fill: 0.62, exp: 1.9, near: 900, solid: 4200, dark: 1, stars: 1, hillD: 0.05, hillM: 0.45 });
const NOON = look({ light: '#fff1da', shade: '#cfe0f8', bounce: '#8f966c', haze: '#c6dcee', glow: '#e4eef4', mid: '#76abea', top: '#1c58b8', cl0: '#b9c8dc', cl1: '#ffffff', far: '#7f9cc0',
  power: 10.2, fill: 1.8, exp: 1.42, near: 1300, solid: 4200, dark: 0, stars: 0, hillD: 1, hillM: 0.05 });
// [hour, look]. The 19 o'clock one is the evening the whole place was first drawn in
const DAY = [
  [0, NIGHT], [4.1, NIGHT],
  [5, look({ light: '#ff9a60', shade: '#8a98cc', bounce: '#3a3c48', haze: '#4d5278', glow: '#b8728a', mid: '#2c4078', top: '#101c42', cl0: '#2a2e52', cl1: '#8a6a86', far: '#6f6a90', fglow: [0.52, 0.36, 0.46], power: 0, fill: 0.85, exp: 1.7, near: 700, solid: 3900, dark: 0.75, stars: 0.35, hillD: 0.3, hillM: 0.4 })],
  [6, look({ light: '#ffb27a', shade: '#b9c2e0', bounce: '#857a70', haze: '#e6c0ac', glow: '#ffb088', glowK: 1.2, mid: '#93a6d4', top: '#385ca6', cl0: '#a08aa8', cl1: '#ffd0b4', far: '#8f87a6', fglow: [1.15, 0.74, 0.5], power: 6.2, fill: 1.45, exp: 1.74, near: 650, solid: 3800, dark: 0.12, stars: 0, hillD: 0.95, hillM: 0.1 })],
  [7.6, look({ light: '#ffdcae', shade: '#c9d6ee', bounce: '#94907a', haze: '#dcdfe2', glow: '#fbe3c2', mid: '#98bdea', top: '#306bbe', cl0: '#b4b8cc', cl1: '#fff2e0', far: '#94a0b8', fglow: '#fbe3c2', power: 9.4, fill: 1.8, exp: 1.52, near: 950, solid: 4200, dark: 0, stars: 0, hillD: 1, hillM: 0.05 })],
  [10, NOON], [16.3, NOON],
  [19, look({ light: '#ffc67f', shade: '#cbd2e4', bounce: '#a08f70', haze: '#f0d0a6', glow: '#ffbf78', glowK: 1.3, mid: '#9dbbe6', top: '#2f68bd', cl0: '#b59fb8', cl1: '#ffe2b8', far: '#8f87a6', fglow: [1.3, 0.676, 0.246], power: 10.4, fill: 1.8, exp: 1.58, near: 1100, solid: 4200, dark: 0, stars: 0, hillD: 1, hillM: 0 })],
  [20.3, look({ light: '#ff9a52', shade: '#b6b6d8', bounce: '#80706a', haze: '#ecb48e', glow: '#ff9a5c', glowK: 1.4, mid: '#8f9dd0', top: '#2c4f9e', cl0: '#8f6f95', cl1: '#ffb583', far: '#8a7a9e', fglow: [1.3, 0.5, 0.2], power: 7.6, fill: 1.6, exp: 1.72, near: 1050, solid: 4200, dark: 0.08, stars: 0, hillD: 0.95, hillM: 0 })],
  [21, look({ light: '#ff7a3c', shade: '#98a0d0', bounce: '#504a52', haze: '#b98a94', glow: '#ff8458', glowK: 1.2, mid: '#5f6eae', top: '#1c3474', cl0: '#4e4570', cl1: '#e88c7c', far: '#6a6088', fglow: [0.95, 0.5, 0.36], power: 0, fill: 1.4, exp: 1.68, near: 1000, solid: 4200, dark: 0.5, stars: 0.12, hillD: 0.6, hillM: 0.1 })],
  [21.8, look({ light: '#ff7a3c', shade: '#7c90cc', bounce: '#343844', haze: '#4b4a72', glow: '#a05a70', mid: '#27386e', top: '#0d1a42', cl0: '#20244a', cl1: '#6a5478', far: '#504e78', fglow: [0.44, 0.31, 0.42], power: 0, fill: 0.8, exp: 1.74, near: 950, solid: 4200, dark: 0.86, stars: 0.65, hillD: 0.25, hillM: 0.3 })],
  [22.6, NIGHT], [24, NIGHT],
];
// under cloud, by day and in the dark; and in fog. Whatever the hour, what it's really like is somewhere between the two
const CLOUD = [look({ light: '#e6ebf0', shade: '#c9d3de', bounce: '#757a68', haze: '#a3aeb7', glow: '#b2bbc2', mid: '#8d9ba8', top: '#6d7985', cl0: '#66717c', cl1: '#aeb7bf', far: '#8d99a6', power: 1.7, fill: 3.15, exp: 1.5, near: 550, solid: 3500, dark: 0, stars: 0, hillD: 0.4, hillM: 0.55 }),
  look({ light: '#8f9db4', shade: '#7a8db0', bounce: '#262d34', haze: '#1b2230', glow: '#222b3a', mid: '#141a26', top: '#0b0f18', cl0: '#0c1119', cl1: '#2c3441', far: '#39424f', power: 0, fill: 1.02, exp: 1.8, near: 550, solid: 3600, dark: 1, stars: 0, hillD: 0.05, hillM: 0.6 })];
const FOG = [look({ light: '#f2efe8', shade: '#d6dce2', bounce: '#8f9288', haze: '#c2c9ce', glow: '#d8d9d6', mid: '#bcc5cc', top: '#9fb0c0', cl0: '#a9b3bb', cl1: '#d8dde0', far: '#c2c9ce', power: 1.6, fill: 3.0, exp: 1.5, near: 30, solid: 1250, dark: 0, stars: 0, hillD: 0.6, hillM: 0.98 }),
  look({ light: '#8f9db4', shade: '#7f90b0', bounce: '#2a3036', haze: '#242c38', glow: '#2c3542', mid: '#1c2430', top: '#111722', cl0: '#141a24', cl1: '#2c3542', far: '#242c38', power: 0, fill: 0.85, exp: 1.8, near: 30, solid: 1250, dark: 1, stars: 0, hillD: 0.05, hillM: 0.98 })];

const ss = (a, b, v) => { v = v < a ? 0 : v > b ? 1 : (v - a) / (b - a); return v * v * (3 - 2 * v); };
// the look at h o'clock into out, under this sky: cover (0 clear .. 1 solid cloud), fog, gloom (how black the cloud is), all 0..1
export function lookAt(h, cover, fog, gloom, out) {
  let k = 0; while (DAY[k + 1][0] < h) k++; const [h0, a] = DAY[k], [h1, b] = DAY[k + 1], u = (h - h0) / (h1 - h0);
  const c = ss(0.45, 1, cover), g = 1 - 0.42 * gloom, G = AT.near, D = AT.dark, lit = 1 - (a[D] + (b[D] - a[D]) * u), dim = 1 - (1 - g) * (0.35 + 0.65 * lit);
  for (let i = 0; i < LOOK_N; i++) {
    let v = a[i] + (b[i] - a[i]) * u, o = CLOUD[1][i] + (CLOUD[0][i] - CLOUD[1][i]) * lit; if (i > 2 && i < AT.exp && !(i >= AT.far && i < AT.fglow)) o *= dim;
    v += (o - v) * c; if (fog > 0) v += (FOG[1][i] + (FOG[0][i] - FOG[1][i]) * lit - v) * (i < 3 || i === AT.power ? fog * 0.9 : fog); out[i] = v;
  }
  out[G + 1] = Math.min(4200, out[G + 1]); out[D] = 1 - (1 - out[D]) * (1 - 0.42 * gloom) * (1 - 0.06 * c) * (1 - 0.1 * fog);
  return out;
}
// where the sun is: a June day at 55 north, near enough. Up at half five, over the Donegal hills by nine at night. Into o: x east, y up, z south
export const SUNUP = 5.6, SUNDOWN = 21;
export function sunAt(h, o) {
  const up = h > SUNUP && h < SUNDOWN, f = up ? (h - SUNUP) / (SUNDOWN - SUNUP) : ((h - SUNDOWN + 24) % 24) / (24 - SUNDOWN + SUNUP);
  const el = up ? Math.sin(f * Math.PI) * 1.012 : -0.35 * Math.sin(f * Math.PI), az = up ? (90 + (h - 13.3) * 14.45) * Math.PI / 180 : (201.3 + f * 137.5) * Math.PI / 180;   // (angles from east, by way of south)
  o.x = Math.cos(el) * Math.cos(az); o.y = Math.sin(el); o.z = Math.cos(el) * Math.sin(az); return o;
}
// and the moon, always near enough full: up in the south-east as it gets dark, over to the west by morning
export function moonAt(h, o) {
  const f = ((h - 20 + 24) % 24) / 11, el = 0.36 + 0.42 * Math.sin(Math.min(1, f) * Math.PI), az = (25 + f * 150) * Math.PI / 180;
  o.x = Math.cos(el) * Math.cos(az); o.y = Math.sin(el); o.z = Math.cos(el) * Math.sin(az); return o;
}
// the grade: the last touch, on the finished picture (see gxGrade in game/atmos.js). [hour, tint of the darks x3, contrast, tint of the lights x3, colour]
const GR = [[0, -0.05, 0.0, 0.1, 0.16, -0.03, 0, 0.05, -0.06], [4.4, -0.05, 0.0, 0.1, 0.16, -0.03, 0, 0.05, -0.06], [5.6, -0.02, -0.02, 0.09, 0.22, 0.04, 0, 0.01, 0.06], [6.8, -0.03, -0.01, 0.07, 0.3, 0.06, 0.012, -0.06, 0.1], [9.5, -0.035, 0, 0.05, 0.34, 0.03, 0.01, -0.025, 0.12], [16, -0.035, 0, 0.05, 0.34, 0.03, 0.01, -0.03, 0.12], [18.8, -0.03, -0.02, 0.06, 0.34, 0.055, 0.01, -0.08, 0.12],
  [20.4, -0.01, -0.04, 0.09, 0.3, 0.075, -0.005, -0.06, 0.12], [21.2, -0.03, -0.03, 0.12, 0.24, 0.035, -0.01, 0.02, 0.05], [22.3, -0.05, 0, 0.1, 0.16, -0.03, 0, 0.05, -0.06], [24, -0.05, 0, 0.1, 0.16, -0.03, 0, 0.05, -0.06]];
const GDULL = [-0.03, 0, 0.035, 0.26, -0.01, 0.002, 0.015, -0.06];
export function gradeAt(h, over, fog, out) {
  let k = 0; while (GR[k + 1][0] < h) k++; const a = GR[k], b = GR[k + 1], u = (h - a[0]) / (b[0] - a[0]);
  for (let i = 0; i < 8; i++) { const v = a[i + 1] + (b[i + 1] - a[i + 1]) * u; out[i] = (v + (GDULL[i] - v) * over * 0.8) * (1 - 0.6 * fog); } return out;
}
