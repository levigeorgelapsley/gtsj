// The time of day and the weather. A game minute is a second, so a day is 24 minutes; the weather comes and goes in spells of a few minutes.
// This says what it's like (R.clock, for everybody), works out the light for it (game/conditions.js) and hands that to the engine
// once a frame (E.airNow -> game/weather.js, which is all numbers in shaders: nothing's built again). It draws the wee clock too.
// Others: R.clock2.skip(hours), set(h), weather(id, at once?), isNight(); R.clock.h, dark, wet, day, rain, weather. Emits hour(h) and weather(id).
import { CONDS, AT, LOOK_N, lookAt, sunAt, moonAt } from './conditions.js';

// cover: how much of the sky is cloud; rain; fog; storm: thunder, and the blackest cloud; wind: gusts. next: what it turns to, and how likely that is
const SKIES = {
  dry: { name: 'DRY', cover: 0.35, rain: 0, fog: 0, storm: 0, wind: 0, last: [150, 330], next: { dry: 1, cloud: 5, rain: 1, fog: 0.5 } },
  cloud: { name: 'CLOUDY', cover: 0.86, rain: 0, fog: 0, storm: 0, wind: 0.05, last: [110, 240], next: { dry: 3, rain: 4, downpour: 1.5, fog: 0.3 }, say: null },
  rain: { name: 'SOFT RAIN', cover: 0.95, rain: 0.38, fog: 0.08, storm: 0.1, wind: 0, last: [90, 210], next: { cloud: 4, dry: 2, downpour: 2 }, say: 'A soft day, thank God' },
  downpour: { name: 'LASHING', cover: 1, rain: 1, fog: 0.12, storm: 0.45, wind: 0.3, last: [70, 160], next: { rain: 4, cloud: 3, storm: 2 }, say: 'It\'s lashing! Mind yerself on them roads' },
  fog: { name: 'FOG', cover: 0.6, rain: 0, fog: 1, storm: 0, wind: 0, last: [110, 210], next: { cloud: 3, dry: 4 }, say: 'Fog comin\' in aff the Foyle' },
  storm: { name: 'STORM', cover: 1, rain: 1, fog: 0.05, storm: 1, wind: 1, last: [90, 170], next: { downpour: 2, rain: 3, cloud: 1 }, say: 'Thunder! Get in aff that, Dezzie' },
};
const ALIAS = { clear: 'dry', sun: 'dry', sunny: 'dry', cloudy: 'cloud', overcast: 'cloud', wet: 'downpour', thunder: 'storm', mist: 'fog', soft: 'rain' };
const PACE = 1 / 60;   // hours a second

export function makeClock(R) {
  const { E, clock, clamp, rand } = R, DEF = { h: null, day: 0, weather: 'dry', wet: 0, left: 200 };
  const sky = { cover: 0.35, rain: 0, fog: 0, storm: 0, wind: 0 }, L = new Float32Array(LOOK_N), sun = { x: 0, y: 1, z: 0 }, moon = { x: 0, y: 1, z: 0 };
  const air = { L, sun, moon, night: 0, dark: 0, wet: 0, rain: 0, storm: 0, wind: 0, cover: 0, over: 0, fog: 0, win: 0, inside: false, ultra: false, drift: 0 };
  // indoors the light doesn't change: every room is lit as it was made, by the old evening sun
  const ROOM = { ...air, L: lookAt(19, 0.35, 0, 0, new Float32Array(LOOK_N)), sun: sunAt(19, {}), moon: moonAt(19, {}), cover: 0.35, inside: true };
  const ss = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
  let id = 'dry', left = 200, picked = null, saveT = 0, told = 0, played = false, carried = false;

  // how many of the windows are lit: most of them after tea, a few till all hours, some up early
  const windows = h => ss(16, 18, h) * 0.72 - ss(22.4, 24, h) * 0.38 + (h < 12 ? 0.34 - ss(0, 2.5, h) * 0.16 + ss(4.8, 6.8, h) * 0.3 - ss(7.2, 9, h) * 0.48 : 0);
  const shops = h => 1 - 0.55 * ss(23.2, 24, h) - (h < 6.5 ? 0.55 : 0);   // (the pub and the shop fronts: turned down after closing, never out)
  // what everybody else goes by
  function tell() {
    lookAt(clock.h, sky.cover, sky.fog, sky.storm, L); sunAt(clock.h, sun); moonAt(clock.h, moon);
    clock.dark = clamp(L[AT.dark], 0, 1); clock.rain = sky.rain; clock.weather = id;
  }
  function turn(to, now) {   // the weather changes to this: over the next half minute, or at once
    to = SKIES[to] ? to : ALIAS[to]; if (!to) return; const was = id; id = to; const s = SKIES[to]; left = rand(...s.last);
    if (now) { for (const k in sky) sky[k] = s[k]; clock.wet = s.rain > 0 ? Math.min(1, 0.45 + s.rain) : 0; tell(); }
    if (was !== to) R.emit('weather', to); clock.weather = to;
  }
  function choose() {
    const N = SKIES[id].next, h = clock.h; let t = 0; const w = Object.entries(N).map(([k, v]) => [k, v = k === 'fog' ? v * (h < 9 || h > 22 ? 5 : h < 11 ? 1 : 0) : v, t += v]);
    const q = Math.random() * t; return (w.find(e => q < e[2]) || w[0])[0];
  }
  function pass(hours) {   // time goes by, however fast, and says so on every hour
    while (hours > 0) { const next = Math.floor(clock.h) + 1 - clock.h, d = Math.min(hours, next); hours -= d; if (d < next) { clock.h += d; break; } clock.h = Math.round(clock.h + d); if (clock.h >= 24) { clock.h = 0; clock.day++; } R.emit('hour', clock.h); }
  }
  // the save's own corner is looked up each time: starting afresh throws the old one away
  function store(write) { const s = R.slot('clock', DEF); s.h = +clock.h.toFixed(3); s.day = clock.day; s.weather = id; s.wet = +clock.wet.toFixed(2); s.left = Math.round(left); if (write) R.keep(); }
  function start(c) { clock.h = c.h; turn(c.wx, true); clock.wet = c.wet; tell(); }

  function reset() {
    const s = R.slot('clock', DEF), given = /[?&]cond=/.test(location.search); clock.day = s.day;
    if (picked) { start(CONDS[picked]); carried = false; }   // (what was asked for on the title)
    else if (s.h === null || given && !played) { start(E.cond); carried = false; } else { carried = true; clock.h = s.h % 24; turn(s.weather, true); clock.wet = s.wet; left = s.left; tell(); }
    picked = null; told = 0;
  }
  function update(dt) {
    played = true; pass(dt * PACE); left -= dt; if (left <= 0) { const to = choose(); turn(to); if (SKIES[to].say && R.t > told && !R.inside) { told = R.t + 240; R.HUD.note(SKIES[to].say, '#cfe6ff'); } }
    if (id === 'fog' && clock.h > 11 && clock.h < 20) left = Math.min(left, 25);   // (the sun burns it off)
    // the cloud comes over before the rain does, and the rain's off before it clears
    const s = SKIES[id], k = dt / 11; for (const q in sky) { if (q === 'rain') continue; const v = s[q]; sky[q] += (v - sky[q]) * k; if (Math.abs(v - sky[q]) < 0.004) sky[q] = v; }
    const r = sky.cover > 0.74 ? s.rain : 0; sky.rain = r > sky.rain ? Math.min(r, sky.rain + dt * 0.05) : Math.max(r, sky.rain - dt * 0.07);
    const full = Math.min(1, 0.45 + sky.rain); if (sky.rain > 0.03 && clock.wet < full) clock.wet = Math.min(full, clock.wet + dt * (0.012 + 0.05 * sky.rain)); else if (sky.rain < 0.03) clock.wet = Math.max(0, clock.wet - dt / (150 + 90 * clock.dark));
    tell(); if ((saveT -= dt) <= 0) { saveT = 15; store(R.t > 1); }
  }
  function draw(dt) {   // once a frame, whatever's going on
    if (R.inside) { E.airNow(ROOM, dt); return; }
    const h = clock.h, a = air; a.night = clamp(ss(-0.02, 0.24, -sun.y) * 1.05, 0, 1); a.dark = clock.dark; a.wet = clock.wet; a.rain = sky.rain; a.storm = sky.storm; a.wind = sky.wind; a.cover = sky.cover; a.over = ss(0.45, 1, sky.cover); a.fog = sky.fog;
    a.h = h; a.night01 = ss(0.1, 0.8, a.dark); a.lamps = ss(0.24, 0.55, a.dark); a.shops = shops(h); a.win = windows(h) * ss(0.12, 0.45, a.dark); a.drift += dt * (0.009 + 0.016 * sky.wind + 0.004 * sky.cover); E.airNow(a, dt);
  }

  // ---- the wee clock: under the money, or beside it when there are stars there
  function icon(x, X, Y, r) {
    x.lineWidth = 3; x.strokeStyle = 'rgba(0,0,0,.85)'; x.lineJoin = x.lineCap = 'round'; const s = SKIES[id], night = isNight(), dot = (a, b, q) => { x.moveTo(a + q, b); x.arc(a, b, q, 0, 7); };
    if (s.cover < 0.8 && !s.fog) {
      x.beginPath(); if (night) { x.arc(X, Y, r * 0.85, 0.35, 4.4); x.arc(X + r * 0.38, Y - r * 0.24, r * 0.66, 3.95, 0.8, true); x.closePath(); } else { for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; x.moveTo(X + Math.cos(a) * r * 0.8, Y + Math.sin(a) * r * 0.8); x.lineTo(X + Math.cos(a) * r * 1.12, Y + Math.sin(a) * r * 1.12); } dot(X, Y, r * 0.58); }
      if (!night) { x.lineWidth = 5; x.stroke(); x.lineWidth = 2; x.strokeStyle = '#ffd84a'; } x.stroke(); x.fillStyle = night ? '#dfe8ff' : '#ffd84a'; x.fill(); return;
    }
    if (s.fog === 1) { for (const [w, c] of [[5, 'rgba(0,0,0,.85)'], [2.4, '#d5dde2']]) { x.lineWidth = w; x.strokeStyle = c; x.beginPath(); for (const [k, o] of [[-1, 0.1], [0, -0.15], [1, 0.2]]) { x.moveTo(X - r * (0.9 - o), Y + k * r * 0.5); x.lineTo(X + r * (0.9 + o), Y + k * r * 0.5); } x.stroke(); } return; }
    const up = s.rain ? r * 0.3 : 0; if (s.rain) for (const [w, c] of [[4.5, 'rgba(0,0,0,.85)'], [2, '#7cc4ff']]) { x.lineWidth = w; x.strokeStyle = c; x.beginPath(); for (const k of s.rain > 0.5 ? [-0.55, 0, 0.55] : [-0.3, 0.3]) { x.moveTo(X + k * r + 1, Y + r * 0.45); x.lineTo(X + k * r - 2, Y + r * 1.05); } x.stroke(); }
    x.beginPath(); dot(X - r * 0.5, Y + r * 0.12 - up, r * 0.42); dot(X + r * 0.5, Y + r * 0.12 - up, r * 0.42); dot(X, Y - r * 0.2 - up, r * 0.56); x.rect(X - r * 0.5, Y - up, r, r * 0.54); x.lineWidth = 4; x.strokeStyle = 'rgba(0,0,0,.85)'; x.stroke(); x.fillStyle = s.storm > 0.4 ? '#97a3b2' : '#dfe6ec'; x.fill();
    if (s.storm === 1) { x.beginPath(); x.moveTo(X + 2, Y - r * 0.1); x.lineTo(X - r * 0.35, Y + r * 0.62); x.lineTo(X, Y + r * 0.55); x.lineTo(X - r * 0.12, Y + r * 1.15); x.lineTo(X + r * 0.42, Y + r * 0.3); x.lineTo(X + r * 0.08, Y + r * 0.34); x.closePath(); x.lineWidth = 3; x.stroke(); x.fillStyle = '#ffe14a'; x.fill(); }
  }
  let lastMin = -1, label = '';
  function hud(x, W, H, { small, touch, text, F }) {
    const m = Math.floor(clock.h * 60 + 1e-4); if (m !== lastMin) { lastMin = m; label = hhmm(); }
    const px = small ? 16 : 22; let X = W - 18, Y = small ? 56 : 72; if (R.stars || touch) { x.font = F(small ? 26 : 38); X -= x.measureText('€000000').width + (small ? 12 : 18); Y = small ? 31 : 41; }
    text(x, label, X, Y, '#f3efe0', F(px), 'right', 4); const w = x.measureText('00:00').width; icon(x, X - w - px * 0.75, Y - px * 0.4, px * 0.48);
  }
  const hhmm = () => { const m = Math.floor(clock.h * 60 + 1e-4); return String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
  const isNight = () => clock.dark > 0.55;
  return {
    reset, update, draw, hud, isNight,
    // on by so many hours: the weather's had time to change too
    skip(n) { const w = id; pass(n); if (n >= 1) turn(n > 3 || Math.random() < 0.4 ? choose() : w, true); tell(); store(); },
    // to this hour (tomorrow's, if it's gone past)
    set(h) { h = ((h % 24) + 24) % 24; if (h < clock.h) clock.day++; const was = Math.floor(clock.h); clock.h = h; if (Math.floor(h) !== was) R.emit('hour', Math.floor(h)); tell(); store(); },
    weather(to, now) { if (to !== undefined) { if (CONDS[to] && !SKIES[to]) to = CONDS[to].wx; turn(to, now); store(); } return id; },
    pick(c) { picked = c; carried = false; start(CONDS[c]); },
    // for the title: when it's going to carry on from, if it is
    get from() { return carried ? `${hhmm()}, ${SKIES[id].name.toLowerCase()}` : ''; },
    get name() { return SKIES[id].name; }, sky, air, SKIES,
  };
}
