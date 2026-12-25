// SHOW CONTROLS on the pause screen: a drawing of the controller with what everything does, on foot and driving, and the keys.
// It says what padGTA in game/roam.js (and padStep in index.html) do: change one, change the other.
const CSS = `
#ctl{margin-top:6px} #ctl .tabs{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin:6px 0 4px} #ctl .tabs button{font-size:17px;padding:6px 16px} #ctl .tabs button.on{background:#ffd400;color:#111;box-shadow:0 3px 0 #8a6a00}
#ctl .pic{display:block;width:min(1000px,94vw,calc((100vh - 190px) * 2.05));height:auto;margin:0 auto} #ctl text{font:600 15px system-ui,sans-serif;fill:#f4f4ea} #ctl .b{fill:#ffd400;font-weight:800} #ctl .ln{stroke:#ffd400;stroke-opacity:.55;stroke-width:1.5;fill:none}
#pause.ctl{background:rgba(6,12,8,.93)} #pause.ctl .panel>:not(#ctl){display:none} #ctl[hidden]{display:none} #ctl #pauseKeys{margin:12px auto} body:not(.touch) #ctl #pauseKeys .keys{display:grid}`;

// [button, on foot, driving, the point on the drawing it's at]: left hand side, top to bottom, then the right
const LEFT = [
  ['lt', 'Aim', 'Brake, back up', [352, 62]], ['lb', 'Hold: pick a weapon|Tap: the one before', 'Shoot, throw', [352, 92]], ['reset', 'Map', 'Map', [462, 160]],
  ['Left stick', 'Walk. Press in: crouch', 'Steer. Press in: horn', [370, 172]], ['D-pad up', 'Yer book', 'Work: taxi, 999...', [430, 222]], ['D-pad left', 'Put it away, take it out', 'Back on the road', [411, 240]], ['D-pad down', 'Skip the talk, eat', 'Skip the talk, eat', [430, 260]],
];
const RIGHT = [
  ['rt', 'Fire, hit', 'Go', [648, 62]], ['rb', 'Next weapon', 'Handbrake', [648, 92]], ['pause', 'Pause', 'Pause', [538, 160]], ['yock', 'Get in, steal it', 'Get out', [630, 140]],
  ['horn', 'Jump, climb|Aiming: dodge', 'Next weapon|Hold: pick one', [598, 172]], ['brake', 'Hit|Aiming: reload', 'Shout', [662, 172]], ['gas', 'Use, go in, buy|Hold: run', 'Boost', [630, 204]], ['Right stick', 'Look about', 'Look. Press in: behind', [570, 240]], ['D-pad right', 'Use as well', 'Use: rope, sell, talk', [449, 240]],
];

// o: { names(k): what a button's called, swap(): A on the right, touch(): on a phone, padOn(): there's a controller }
export function makeControls(pause, resume, o) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
  const root = document.createElement('div'); root.id = 'ctl'; root.className = 'gfxpick'; root.hidden = true;
  root.innerHTML = '<h1>CONTROLS</h1><div class="tabs"><button id="ctlFoot" class="small">ON FOOT</button> <button id="ctlCar" class="small">DRIVING</button> <button id="ctlKeys" class="small">KEYBOARD</button> <button id="ctlBack" class="small">BACK</button></div><div class="view"></div>';
  pause.querySelector('.panel').append(root); const $ = q => root.querySelector(q), view = $('.view'), keys = pause.querySelector('#pauseKeys'); root.append(keys);
  let tab = 'foot';
  function picture(car) {
    const name = k => /^[a-z]+$/.test(k) ? o.names(k) : k, sw = o.swap(), at = { gas: 'brake', brake: 'gas', horn: 'yock', yock: 'horn' }, spot = {}; for (const [k, , , p] of RIGHT) spot[k] = p;
    let s = '', t = '';
    for (const [list, x, dir] of [[LEFT, 250, 1], [RIGHT, 750, -1]]) {
      const rows = [...list]; if (sw) rows.sort((a, b) => (spot[at[a[0]] || a[0]] || a[3])[1] - (spot[at[b[0]] || b[0]] || b[3])[1]);
      const big = r => 1.55 + (car ? r[2] : r[1]).split('|').length, all = rows.reduce((n, r) => n + big(r), 0); let down = 24;
      rows.forEach(r => { const [k, foot, drive, p0] = r, p = sw && at[k] ? spot[at[k]] : p0, y = down, l = (car ? drive : foot).split('|');
        s += `<path class="ln" d="M${x + dir * 8} ${y - 5} H${x + dir * 34} L${p[0]} ${p[1]}"/><circle cx="${p[0]}" cy="${p[1]}" r="${at[k] ? 0 : 3.5}" fill="#ffd400"/>`;
        t += `<text x="${x}" y="${y}" text-anchor="${dir > 0 ? 'end' : 'start'}"><tspan class="b">${name(k)}</tspan>${l.map(q => `<tspan x="${x}" dy="18">${q}</tspan>`).join('')}</text>`; down += big(r) * 480 / all; });
    }
    const face = [['yock', 630, 140], ['horn', 598, 172], ['brake', 662, 172], ['gas', 630, 204]].map(([k, x, y]) => `<circle cx="${x}" cy="${y}" r="15" fill="#111814" stroke="#7d8a80" stroke-width="2"/>${o.names(k).length < 2 ? `<text class="b" x="${sw ? spot[at[k]][0] : x}" y="${(sw ? spot[at[k]][1] : y) + 5.5}" text-anchor="middle">${o.names(k)}</text>` : ''}`).join('');
    return `<svg class="pic" viewBox="0 0 1000 490"><g stroke="#7d8a80" stroke-width="3" fill="#27332b"><path d="M322 74 q4 -34 34 -34 h22 q16 0 16 16 v18z"/><path d="M678 74 q-4 -34 -34 -34 h-22 q-16 0 -16 16 v18z"/><path d="M312 104 q6 -24 40 -24 h48 q12 0 16 14 l2 10z"/><path d="M688 104 q-6 -24 -40 -24 h-48 q-12 0 -16 14 l-2 10z"/>
      <path fill="#1d2721" d="M340 104 h320 q44 0 58 48 l30 150 q8 62 -34 66 q-26 2 -48 -34 l-26 -44 h-280 l-26 44 q-22 36 -48 34 q-42 -4 -34 -66 l30 -150 q14 -48 58 -48z"/><circle cx="370" cy="172" r="34"/><circle cx="370" cy="172" r="21" fill="#3b4a40"/><circle cx="570" cy="240" r="34"/><circle cx="570" cy="240" r="21" fill="#3b4a40"/>
      <path fill="#111814" d="M421 208 h18 v23 h23 v18 h-23 v23 h-18 v-23 h-23 v-18 h23z"/><rect x="450" y="151" width="24" height="16" rx="8"/><rect x="526" y="151" width="24" height="16" rx="8"/><circle cx="500" cy="136" r="16" fill="#3b4a40"/></g>${s}${face}${t}</svg>`;
  }
  function show(t) { tab = t; for (const [id, k] of [['#ctlFoot', 'foot'], ['#ctlCar', 'car'], ['#ctlKeys', 'keys']]) $(id).classList.toggle('on', k === t); $('#ctlKeys').textContent = o.touch() ? 'TOUCH' : 'KEYBOARD'; keys.style.display = t === 'keys' ? '' : 'none'; view.innerHTML = t === 'keys' ? '' : picture(t === 'car'); }
  const api = {
    get on() { return !root.hidden; }, first: () => root.hidden ? null : $({ foot: '#ctlFoot', car: '#ctlCar', keys: '#ctlKeys' }[tab]),
    open() { root.hidden = false; pause.classList.add('ctl'); pause.scrollTop = 0; show(o.padOn() ? o.driving() ? 'car' : 'foot' : 'keys'); o.select(api.first()); },
    shut() { if (root.hidden) return false; root.hidden = true; pause.classList.remove('ctl'); o.select(o.button); return true; },
  };
  $('#ctlFoot').onclick = () => show('foot'); $('#ctlCar').onclick = () => show('car'); $('#ctlKeys').onclick = () => show('keys'); $('#ctlBack').onclick = () => api.shut();
  return api;
}
