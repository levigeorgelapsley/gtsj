// The two games of chance and skill he can play for money: quick bingo in the hall and darts in the pub. Each is a panel over the game,
// worked by keys, mouse, controller or thumbs. eco.panel (game/economy.js) puts it up, takes it down and passes on what's pressed.
const CALLS = ['', 'Kelly\'s only good eye', 'Me and himself', 'Cup of tea', 'Knock at the door', 'Man alive', 'Half a dozen eggs', 'Lucky for some', 'Garden gate', 'Doctor\'s orders', 'Packie\'s ten acres', 'Legs like Bridie', 'One dozen, one cracked', 'Unlucky for Dezzie', 'Valentine\'s Mass', 'Young and leppin\'',
  'Never been to Derry', 'Dancin\' in Raphoe', 'Old enough to know better', 'Goodbye teeth', 'One score, no change', 'Key of the shed', 'Two wee ducks', 'The Lord is me shepherd', 'Two dozen buns'];
const RIVALS = [['Bridie', 'granny'], ['Sadie Two-Pens'], ['Fr. McGinty'], ['Wee Assumpta']];
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

export function makeGames(R, eco) {
  const css = document.createElement('style'); css.textContent = `#eco .bingo{width:min(600px,94vw)} #eco .call{display:flex;align-items:center;gap:16px;margin:8px 0 10px} #eco .ball{flex:none;width:92px;height:92px;border-radius:50%;background:radial-gradient(circle at 34% 28%,#fff,#ffd400 45%,#c98c00);color:#1b1b12;font:54px/92px Impact,'Arial Black',sans-serif;text-align:center;box-shadow:0 5px 0 rgba(0,0,0,.4)} #eco .ball.pop{animation:ecopop .28s} @keyframes ecopop{0%{transform:scale(.3) rotate(-60deg)}70%{transform:scale(1.13)}100%{transform:none}}
#eco .call b{font:26px Impact,sans-serif;letter-spacing:.4px;display:block} #eco .last{opacity:.85;font-size:15px;margin-top:5px;letter-spacing:1px} #eco .card{display:grid;grid-template-columns:repeat(4,1fr);gap:7px;background:#f7f0dc;border-radius:10px;padding:9px} #eco .card button{margin:0;height:clamp(50px,11vh,74px);font:34px Impact,sans-serif;justify-content:center;align-items:center;text-align:center;background:#fffdf4;color:#222;border:3px solid #cbbf9b;border-radius:8px;padding:0;position:relative} #eco .card button.sel{border-color:#1f7a3a;background:#e8ffe4;color:#111} #eco .card button.dab::after{content:'';position:absolute;inset:6%;border-radius:50%;background:rgba(232,40,140,.62)} #eco .card button.dab{color:#7a0f45}
#eco .riv{display:grid;grid-template-columns:repeat(auto-fit,minmax(118px,1fr));gap:8px;margin-top:10px;font-size:13px} #eco .riv i{display:block;height:7px;background:rgba(255,255,255,.16);border-radius:4px;margin-top:3px;overflow:hidden} #eco .riv i u{display:block;height:100%;background:#ff8ac8} #eco .msg{min-height:24px;font:700 16px system-ui;color:#ffe9a0;margin-top:8px;text-align:center}
#eco .darts{width:min(620px,94vw);text-align:center} #eco .darts canvas{position:static;height:auto;width:100%;max-height:62vh;object-fit:contain;touch-action:none;cursor:crosshair;border-radius:10px;display:block}`; document.head.append(css);

  // ---------------------------------------------------------------- bingo: a card of twelve out of twenty-four. A line pays, a full house pays better.
  // Everybody hears the same numbers; the others never miss one, so the thing is to be quick with the dabber.
  const card = () => { const c = [0, 1, 2, 3].map(k => shuffle([1, 2, 3, 4, 5, 6].map(n => n + k * 6)).slice(0, 3).sort((a, b) => a - b)); return [0, 1, 2].flatMap(r => c.map(q => q[r])); };
  const lines = (c, has) => [0, 1, 2].some(r => [0, 1, 2, 3].every(k => has(c[r * 4 + k])));
  function bingo(stake, over) {
    const mine = card(), dab = new Set(), bag = shuffle(Array.from({ length: 24 }, (_, i) => i + 1)), called = []; let t = 2.2, line = null, house = null, won = 0, lock = 0, msg = 'Eyes down...', endT = 0;
    const others = RIVALS.map(([n]) => ({ n, c: card() })), pays = { line: Math.round(stake * 1.5), house: stake * 4 };
    const el = eco.panel({ cls: 'bingo', html: `<h3>EYES DOWN</h3><div class="sub">Stake €${stake} · a line pays €${pays.line} · FULL HOUSE €${pays.house}</div><div class="call"><div class="ball">?</div><div><b>Settle yerselves, ladies.</b><div class="last"></div></div></div><div class="card">${mine.map((n, i) => `<button id="bg${i}" data-n="${n}">${n}</button>`).join('')}</div><div class="riv"></div><div class="msg"></div>`,
      tick, back: () => { if (house) { eco.shut(); over(won, house); return true; } R.HUD.note('Ye can\'t walk out in the middle of a game! They\'d never let ye back', '#ffb0a0'); return true; } });
    const $ = q => el.querySelector(q), say = m => { msg = m; $('.msg').textContent = m; }, bs = [...el.querySelectorAll('.card button')]; eco.nav.select(bs[0]); say(msg);
    bs.forEach(b => b.onclick = () => {
      if (house || lock > 0) return; const n = +b.dataset.n; if (dab.has(n)) return;
      if (!called.includes(n)) { lock = 1.6; R.sfx('bump', { g: 0.5 }); say(R.pick(['That wasn\'t called, ye chancer!', 'Bridie seen that.', 'Wrong number, Dezzie. Put on yer glasses.'])); return; }
      dab.add(n); b.classList.add('dab'); R.synth({ type: 'sine', f0: 300, f1: 170, t: 0.09, g: 0.25 }); settle();
    });
    function rivals() { $('.riv').innerHTML = others.map(o => { const k = o.c.filter(n => called.includes(n)).length; return `<div>${o.n}${k >= 10 ? ' <b style="color:#ff8ac8">sweatin\'</b>' : ''}<i><u style="width:${Math.round(k / 12 * 100)}%"></u></i></div>`; }).join(''); }
    // who's got what, and he gets first shout if it's a tie
    function settle() {
      if (!line && lines(mine, n => dab.has(n))) { line = 'Dezzie'; won += pays.line; say(`LINE! That's €${pays.line} in yer hand`); R.sfx('cheer', { g: 0.4 }); }
      if (!house && mine.every(n => dab.has(n))) { house = 'Dezzie'; won += pays.house; say(`FULL HOUSE! €${pays.house}!`); R.sfx('cheer', { g: 0.9 }); finish(); }
    }
    function finish() { endT = 3.4; eco.stat('bingo'); if (house === 'Dezzie') { eco.stat('houses'); eco.stand(1); } if (won) R.earn(won); bs.forEach(b => { if (!called.includes(+b.dataset.n)) b.style.opacity = 0.45; }); }
    function tick(dt) {
      if (lock > 0) lock -= dt; if (house) { endT -= dt; if (endT <= 0) { eco.shut(); over(won, house); } return; }
      t -= dt; if (t > 0) return;
      // whoever's shouting is heard just before the next number, so there's always time to dab the last one
      if (called.length) { if (!line) { const o = others.find(o => lines(o.c, n => called.includes(n))); if (o) { line = o.n; say(`${o.n} has a LINE. Grand for some.`); } } const o = others.find(o => o.c.every(n => called.includes(n))); if (o) { house = o.n; say(`${o.n}: "HOUSE!" ...and that's that.`); R.sfx('scream', { g: 0.35 }); finish(); return; } }
      const n = bag.pop(); if (!n) { house = 'nobody'; finish(); return; } called.push(n); t = Math.max(1.55, 2.5 - called.length * 0.045); const b = $('.ball'); b.textContent = n; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
      $('.call b').textContent = CALLS[n] + ', ' + n; $('.last').textContent = called.slice(-7, -1).reverse().join('  ·  '); R.synth({ type: 'triangle', f0: 620, f1: 820, t: 0.12, g: 0.13 }); R.synth({ type: 'triangle', f0: 820, t: 0.16, g: 0.1, at: 0.12 }); rivals();
    }
    rivals();
  }

  // ---------------------------------------------------------------- darts: three visits of three. The hand isn't what it was, and every pint makes it worse
  const RING = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
  function score(x, y) { const d = Math.hypot(x, y); if (d < 0.045) return [50, 'BULL!']; if (d < 0.105) return [25, 'Outer bull']; if (d > 1) return [0, 'Into the wall']; const n = RING[Math.floor(((Math.atan2(y, x) + Math.PI / 2 + Math.PI / 20 + Math.PI * 4) % (Math.PI * 2)) / (Math.PI / 10)) % 20]; return d > 0.94 ? [n * 2, 'Double ' + n] : d > 0.57 && d < 0.635 ? [n * 3, 'Treble ' + n] : [n, String(n)]; }
  let board = null;
  function drawBoard() {   // once
    const c = document.createElement('canvas'); c.width = c.height = 440; const x = c.getContext('2d'), R0 = 180; x.translate(220, 220); x.beginPath(); x.arc(0, 0, 217, 0, 7); x.fillStyle = '#17150f'; x.fill();
    for (let i = 0; i < 20; i++) { const a = -Math.PI / 2 - Math.PI / 20 + i * Math.PI / 10, w = (r0, r1, col) => { x.beginPath(); x.arc(0, 0, R0 * r1, a, a + Math.PI / 10); x.arc(0, 0, R0 * r0, a + Math.PI / 10, a, true); x.closePath(); x.fillStyle = col; x.fill(); x.strokeStyle = '#b9b9b0'; x.lineWidth = 1; x.stroke(); }, o = i % 2; w(0.105, 0.57, o ? '#efe3c2' : '#221f19'); w(0.635, 0.94, o ? '#efe3c2' : '#221f19'); w(0.57, 0.635, o ? '#1f8a45' : '#c62f2a'); w(0.94, 1, o ? '#1f8a45' : '#c62f2a');
      x.save(); x.rotate(a + Math.PI / 20 + Math.PI / 2); x.fillStyle = '#efe9d6'; x.font = 'bold 21px Impact, sans-serif'; x.textAlign = 'center'; x.fillText(RING[i], 0, -R0 - 10); x.restore(); }
    for (const [r, col] of [[0.105, '#1f8a45'], [0.045, '#c62f2a']]) { x.beginPath(); x.arc(0, 0, R0 * r, 0, 7); x.fillStyle = col; x.fill(); x.strokeStyle = '#b9b9b0'; x.stroke(); } return c;
  }
  function darts(stake, foe, over) {   // foe: { name, avg (a visit) }
    board ||= drawBoard(); let t = Math.random() * 20, visit = 0, me = 0, them = 0, stuck = [], state = 'throw', wait = 0, last = '', flash = 0, ox = 0, oy = 0; const wob = 0.36 + Math.min(1, eco.drunk() / 5) * 0.55, hit = { x: 0, y: 0 };
    const el = eco.panel({ cls: 'darts', html: `<h3>ARROWS AGAINST ${foe.name.toUpperCase()}</h3><canvas width="700" height="480"></canvas><button id="dThrow">THROW</button>`, tick, back: () => { const done = state === 'end'; eco.shut(); over(done && me > them, me, them, !done); return true; } }), cv = el.querySelector('canvas'), x = cv.getContext('2d'), b = el.querySelector('#dThrow'); eco.nav.select(b); b.onclick = cv.onclick = throwIt;
    function throwIt() { if (state !== 'throw') return; const [n, name] = score(hit.x, hit.y); stuck.push([hit.x, hit.y]); me += n; last = `${name}${n ? '' : '!'}`; flash = 1; R.sfx(n ? 'thud' : 'bump', { g: 0.35, rate: 1.9 }); if (n >= 50) R.sfx('cheer', { g: 0.35 }); t += 3 + Math.random() * 9; if (stuck.length === 3) { state = 'them'; wait = 1.5; b.disabled = true; } }
    function tick(dt) {
      t += dt; if (flash > 0) flash -= dt;
      // where the hand's wandered to: slow big swings with a shake on top. It steadies for a moment as it crosses the middle
      hit.x = Math.sin(t * 1.55) * wob * (0.55 + 0.45 * Math.sin(t * 0.37)) + Math.sin(t * 5.3) * 0.045; hit.y = Math.sin(t * 2.05 + 1) * wob * (0.55 + 0.45 * Math.cos(t * 0.29)) + Math.cos(t * 6.1) * 0.045 - 0.12;
      if (state === 'them' && (wait -= dt) <= 0) { const n = Math.max(3, Math.round(foe.avg + (Math.random() + Math.random() - 1) * foe.avg * 0.9)); them += n; visit++; last = `${foe.name} throws ${n}`; flash = 1; R.sfx('thud', { g: 0.3, rate: 1.7 }); if (visit === 3) { state = 'end'; wait = 2.6; const won = me > them; last = won ? 'GAME ON... AND GAME OVER. YE WON!' : me === them ? 'A draw. Nobody buys' : `${foe.name} has it`; if (won) R.sfx('cheer', { g: 0.7 }); } else { state = 'next'; wait = 1.2; } }
      else if (state === 'next' && (wait -= dt) <= 0) { state = 'throw'; stuck = []; b.disabled = false; eco.nav.select(b); }
      else if (state === 'end' && (wait -= dt) <= 0) { eco.shut(); over(me > them, me, them); return; }
      paint();
    }
    function paint() {
      const w = 700, h = 480, cx = 280, cy = 240; x.fillStyle = '#3a2417'; x.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) { x.fillStyle = i % 2 ? '#41291a' : '#35200f'; x.fillRect(i * 80, 0, 78, h); } x.fillStyle = 'rgba(255,220,140,.1)'; x.beginPath(); x.arc(cx, cy, 236, 0, 7); x.fill(); x.drawImage(board, cx - 220, cy - 220);
      for (const [a, b] of stuck) { const X = cx + a * 180, Y = cy + b * 180; x.strokeStyle = '#d8d8d8'; x.lineWidth = 3; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + 13, Y - 22); x.stroke(); x.fillStyle = '#2f9a57'; x.beginPath(); x.moveTo(X + 11, Y - 18); x.lineTo(X + 28, Y - 30); x.lineTo(X + 15, Y - 38); x.closePath(); x.fill(); x.fillStyle = '#111'; x.beginPath(); x.arc(X, Y, 3, 0, 7); x.fill(); }
      if (state === 'throw') { const X = cx + hit.x * 180, Y = cy + hit.y * 180; for (const [c, l] of [['rgba(0,0,0,.7)', 6], ['#ffd400', 3]]) { x.strokeStyle = c; x.lineWidth = l; x.beginPath(); x.arc(X, Y, 13, 0, 7); x.moveTo(X - 21, Y); x.lineTo(X - 6, Y); x.moveTo(X + 6, Y); x.lineTo(X + 21, Y); x.moveTo(X, Y - 21); x.lineTo(X, Y - 6); x.moveTo(X, Y + 6); x.lineTo(X, Y + 21); x.stroke(); } }
      // the slate
      x.fillStyle = '#20302a'; x.fillRect(520, 40, 164, 300); x.strokeStyle = '#8a6a44'; x.lineWidth = 8; x.strokeRect(520, 40, 164, 300); x.textAlign = 'center'; const T = (s, y, f, c = '#e9efe4') => { x.font = f; x.fillStyle = c; x.fillText(s, 602, y, 148); }; T('DEZZIE', 84, '26px Impact'); T(me, 140, '54px Impact', '#ffd400'); T(foe.name.toUpperCase(), 196, '26px Impact'); T(them, 252, '54px Impact', '#ff9a8a'); T(`Visit ${Math.min(3, visit + 1)} of 3`, 300, 'bold 18px system-ui'); T(`for €${stake}`, 324, '16px system-ui');
      if (flash > 0 && last) { x.globalAlpha = Math.min(1, flash * 2); x.font = '34px Impact'; x.lineWidth = 7; x.strokeStyle = '#000'; x.strokeText(last, cx, 462, 500); x.fillStyle = '#fff'; x.fillText(last, cx, 462, 500); x.globalAlpha = 1; } else if (state === 'end') { x.font = '34px Impact'; x.lineWidth = 7; x.strokeStyle = '#000'; x.strokeText(last, cx, 462, 520); x.fillStyle = '#ffd400'; x.fillText(last, cx, 462, 520); }
    }
    paint();
  }
  return { bingo, darts, score };
}
