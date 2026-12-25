// PAD(W): a pretend Xbox controller. p.press('rt') and p.let('rt'), p.tap('a'), p.stick('l', x, y); p.sees() is what the game shows
window.PAD = async W => {
  const N = { a: 0, b: 1, x: 2, y: 3, lb: 4, rb: 5, lt: 6, rt: 7, back: 8, start: 9, l3: 10, r3: 11, up: 12, down: 13, left: 14, right: 15 }, sl = ms => new Promise(r => setTimeout(r, ms));
  const g = { id: 'Xbox 360 Controller (XInput STANDARD GAMEPAD)', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), timestamp: 1 };
  W.navigator.getGamepads = () => [g]; await sl(400);
  const p = { g, sl, press(k, v = 1) { g.buttons[N[k]] = { pressed: true, value: v }; }, let(k) { g.buttons[N[k]] = { pressed: false, value: 0 }; }, async tap(k, ms = 90) { p.press(k); await sl(ms); p.let(k); await sl(120); }, stick(s, x, y) { const i = s === 'l' ? 0 : 2; g.axes[i] = x; g.axes[i + 1] = y; } };
  return p;
};
// everything a controller does, tried once. Answers with what didn't work
window.PADTEST = async W => {
  const bad = [], ok = (n, v) => { if (!v) bad.push(n); }, D = W.DZ, doc = W.document, p = await W.PAD(W), sl = p.sl, R = D.ROAM, until = async (f, ms = 6000) => { const t = performance.now(); while (performance.now() - t < ms) { if (f()) return true; await sl(50); } return false; }, shown = id => !!doc.getElementById(id).offsetParent || getComputedStyle(doc.getElementById(id)).display !== 'none' && !doc.getElementById(id).classList.contains('hidden');
  ok('no set-up asked for', doc.getElementById('padsetup').classList.contains('hidden'));
  await p.tap('a'); if (!await until(() => D.state === 'race')) return ['never started']; await sl(1200); R.story.fail('x'); R.god = true; R.moveTo(R.PLACES.pitch.x, R.PLACES.pitch.y, 0); await sl(400);
  const C = R.combat; for (const w of ['hurl', 'spud', 'eggs', 'rocket', 'shotgun']) C.give(w); C.choose('fists'); await sl(200);
  const at = () => [R.foot.x, R.foot.y], far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  let a = at(); p.stick('l', 0, -1); await sl(700); const walked = far(a, at()); a = at(); p.press('a'); await sl(700); ok('A runs', far(a, at()) > walked * 1.3); p.let('a'); p.stick('l', 0, 0); ok('left stick walks', walked > 10);
  let y = R.cam.yaw; p.stick('r', 1, 0); await sl(400); p.stick('r', 0, 0); ok('right stick looks', Math.abs(R.cam.yaw - y) > 0.3); await sl(200);
  a = at(); p.press('up'); await sl(60); p.let('up'); await sl(300); ok('D-pad up: the book', R.busy()); await p.tap('b'); await sl(200); ok('B shuts it', !R.busy()); ok('the D-pad does not walk him', far(a, at()) < 6);
  let c = C.current(); await p.tap('rb'); ok('RB: next', C.current() !== c); await p.tap('lb'); ok('LB tapped: back', C.current() === c);
  p.press('lb'); await sl(400); ok('LB held: the wheel', C.wheel); const seen = new Set(); for (let i = 0; i < 24; i++) { p.stick('r', Math.cos(i / 24 * 6.283), Math.sin(i / 24 * 6.283)); await sl(40); }
  p.stick('r', -0.02, -1); await sl(60); p.stick('r', Math.cos(-Math.PI / 2 + Math.PI), 1); await sl(100); p.let('lb'); await sl(200); p.stick('r', 0, 0); ok('the wheel took one', !C.wheel && C.current() !== c);
  C.choose('spud'); await sl(300); let n = C.ammo('spud'); p.press('lt'); await sl(400); ok('LT aims', C.aiming); p.press('rt'); await sl(700); p.let('rt'); ok('RT fires', C.ammo('spud') < n - 1); await p.tap('rb'); p.let('lt'); await sl(200); ok('and stops', !C.aiming);
  C.choose('shotgun'); await sl(300); n = C.ammo('shotgun'); await p.tap('rt'); await sl(300); ok('RT fires the shotgun', C.ammo('shotgun') < n);
  C.choose('spud'); await p.tap('left'); ok('D-pad left puts it away', C.current() === 'fists'); await p.tap('left'); ok('and out again', C.current() === 'spud');
  await p.tap('l3'); await sl(150); ok('left stick in: crouch', R.moves.crouched); await p.tap('l3');
  p.press('x'); await sl(80); p.let('x'); ok('X jumps', await until(() => R.me.z > 2 || R.moves.mode !== 'foot' || R.me.jump > 0, 600)); await sl(1200);
  await p.tap('back'); await sl(200); ok('Back: map', R.map); await p.tap('b'); await sl(200); ok('B shuts the map', !R.map);
  const car = D.cars.find(q => q.mine) || D.cars.find(q => !q.dead && !q.ai && q.type === 'polo'); R.moveTo(car.x + 10, car.y + 26, 0); await sl(500); await p.tap('y'); if (!await until(() => R.car)) return [...bad, 'Y never got him in'];
  R.toRoad(R.car); await sl(700); p.press('rt', 0.4); await sl(200); { const q = R.E.humanInput(R.car).upAmt; ok('RT is a pedal, not a switch: ' + q, q > 0.2 && q < 0.6); } p.press('rt'); await sl(1300); const v = R.car.speed; ok('RT goes', v > 60); p.let('rt'); p.press('lt'); await sl(900); ok('LT brakes', R.car.speed < v * 0.7); await sl(1800); ok('and backs up', R.car.speed < -5); p.let('lt');
  R.toRoad(R.car); await sl(300); p.press('rt'); await sl(400); p.press('a'); await sl(500); ok('A boosts', R.car.boosting); p.let('a'); p.press('rb'); await sl(200); ok('RB handbrake', R.E.humanInput(R.car).hand); p.let('rb'); p.let('rt');
  R.toRoad(R.car); C.choose('spud'); n = C.ammo('spud'); p.press('lb'); await sl(700); p.let('lb'); ok('LB shoots from the car', C.ammo('spud') < n);
  c = C.current(); await p.tap('x'); ok('X: next weapon', C.current() !== c); p.press('x'); await sl(400); ok('X held: the wheel', C.wheel); p.let('x'); await sl(150);
  p.press('r3'); await sl(200); ok('right stick in: behind', Math.abs(R.E.VIEWS[0].off) > 3); p.let('r3'); await sl(200); ok('and back', !R.E.VIEWS[0].off); p.stick('r', 1, 0); await sl(700); ok('right stick looks from a car', R.E.VIEWS[0].off > 1); p.stick('r', 0, 0);
  R.toRoad(R.car); await sl(400); await p.tap('y'); ok('Y gets out', await until(() => !R.car));
  await sl(600); await p.tap('start'); ok('Start pauses', shown('pause')); await p.tap('right'); ok('along to SHOW CONTROLS', doc.querySelector('#pause .sel')?.id === 'ctlBtn'); await p.tap('a'); ok('and it opens', !doc.getElementById('ctl').hidden && !!doc.querySelector('#ctl svg')); await p.tap('right'); await p.tap('a'); ok('driving page', doc.getElementById('ctlCar').classList.contains('on'));
  await p.tap('b'); ok('B: back to the pause screen', doc.getElementById('ctl').hidden && shown('pause')); await p.tap('start'); ok('Start: on we go', !shown('pause')); return bad;
};
