// A list to pick from, over the game: a shop's counter, a wardrobe, the garage. Works with the mouse, keys, a controller or thumbs.
// R.menu.show({ title, sub, items: [{ label, note, price, off (can't be picked), on (ticked), run }], close (called when it shuts) })
// An item's run may return a new list of items, or true to shut the menu; anything else leaves it up (drawn afresh if `items` is a function).
export function makeRoamMenu(R) {
  const css = document.createElement('style'); css.textContent = `#rmenu{position:fixed;inset:0;z-index:7;display:flex;align-items:center;justify-content:flex-end;padding:3vh 4vw;background:linear-gradient(90deg,transparent 30%,rgba(0,0,0,.55));font-family:system-ui,sans-serif;color:#fff}
#rmenu.hidden{display:none} #rmenu .box{width:min(430px,92vw);max-height:92vh;overflow:auto;background:rgba(14,20,14,.92);border:2px solid #ffd400;border-radius:12px;padding:14px 16px;box-sizing:border-box} #rmenu h3{font:30px Impact,'Arial Black',sans-serif;color:#ffd400;margin:0 0 2px;letter-spacing:.5px} #rmenu .sub{opacity:.85;font-size:14px;margin-bottom:10px;white-space:pre-line}
#rmenu button{display:flex;width:100%;gap:10px;align-items:baseline;text-align:left;font:600 16px system-ui;padding:9px 12px;margin:4px 0;background:#24402c;color:#fff;border:2px solid transparent;border-radius:8px;box-shadow:none;cursor:pointer;transform:none;letter-spacing:0;text-shadow:none} #rmenu button.sel{border-color:#ffd400;background:#35603f;outline:none} #rmenu button:disabled{opacity:.45;cursor:default} #rmenu .l{flex:1} #rmenu .l small{display:block;font-weight:400;opacity:.75;font-size:12.5px} #rmenu .p{color:#8fe08a;font-weight:700;white-space:nowrap} #rmenu .cash{float:right;color:#8fe08a;font:22px Impact,sans-serif}`; document.head.append(css);
  const el = document.createElement('div'); el.id = 'rmenu'; el.className = 'hidden'; document.body.append(el); const nav = R.E.makeNav(el); let cur = null, had = false;   // had: the mouse was looking about before this came up, and goes back to it after
 
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  function draw(at = 0) {
    const list = typeof cur.items === 'function' ? cur.items() : cur.items, all = [...list.filter(Boolean), { label: cur.leave || 'Leave', run: () => true }];
    el.innerHTML = `<div class="box"><span class="cash">€${R.save.money}</span><h3>${esc(cur.title || '')}</h3><div class="sub">${esc(typeof cur.sub === 'function' ? cur.sub() : cur.sub || '')}</div></div>`; const box = el.firstChild;
    const bs = all.map((it, i) => { const b = document.createElement('button'); b.id = 'rm' + i; b.innerHTML = `<span class="l">${it.on ? '✔ ' : ''}${esc(it.label)}${it.note ? `<small>${esc(it.note)}</small>` : ''}</span>${it.price ? `<span class="p">€${it.price}</span>` : ''}`; b.disabled = !!it.off; b.onclick = e => { e.stopPropagation(); go(it, i); }; b.onmouseenter = () => { if (!b.disabled) nav.select(b); }; box.append(b); return b; });
    const b = bs[at] && !bs[at].disabled ? bs[at] : bs.find(b => !b.disabled); nav.select(b); b.scrollIntoView({ block: 'nearest' });
  }
  function go(it, i) {
    if (!cur) return; const was = cur; if (it.price && R.save.money < it.price) { R.sfx('bump', { g: 0.5 }); R.HUD.note('Ye haven\'t the money', '#ff9a8a'); return; }
    if (it.price) R.earn(-it.price); R.sfx('tick'); const v = it.run && it.run(); if (cur !== was) return; if (v === true) close(); else { if (Array.isArray(v)) { cur.items = v; i = 0; } draw(i); }
  }
  function close() { if (!cur) return; const c = cur; cur = null; el.classList.add('hidden'); if (c.close) c.close(); if (had && !cur) R.grab(); }
  return {
    get open() { return !!cur; }, close, draw: () => cur && draw(),
    show(o) { if (!cur) had = !!document.pointerLockElement; cur = o; el.classList.remove('hidden'); if (document.pointerLockElement) R.unlock(); draw(); },
    key(k) { if (k === 'escape' || k === 'f') close(); else if (k === 'enter' || k === 'e' || k === ' ') nav.press(); else { const d = { arrowup: -1, w: -1, arrowdown: 1, s: 1 }[k]; if (d) nav.move(0, d); } return true; },
    pad(hit, dx, dy) { if (hit('brake') || hit('yock')) close(); else if (hit('gas')) nav.press(); else if (dy) nav.move(0, dy); },
  };
}
