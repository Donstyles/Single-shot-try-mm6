// ===== UI core: HUD, modal windows, tooltips, pick mode =====
let uiDirty = true, hudT = 0;
const WINS = [];
function initUI() {
  const rs = document.documentElement.style;
  rs.setProperty('--img-parch', 'url(' + uiSliceURL(0, 32, 16, 16) + ')'); rs.setProperty('--img-silver', 'url(' + uiSliceURL(0, 0, 16, 16) + ')');
  rs.setProperty('--img-gold', 'url(' + uiSliceURL(0, 16, 16, 16) + ')'); rs.setProperty('--img-goldframe', 'url(' + uiSliceURL(32, 16, 16, 16) + ')');
  $('menubar').innerHTML = [['journal', 'Quests', 'J'], ['map', 'Map', 'M'], ['book', 'Spells', 'B'], ['rest', 'Rest', 'R'], ['menu', 'Menu', 'Esc']].map(b => '<button class="btn sm" data-hud="' + b[0] + '" data-tip="' + b[1] + ' <kbd>' + b[2] + '</kbd>">' + b[1] + '</button>').join('');
  $('actions').innerHTML = '<div id="tbflag"></div><button class="btn" data-hud="attack" data-tip="Attack with whoever is ready <kbd>Space</kbd> / <kbd>F</kbd>">' + iconHTML('sheet:2:0', 20) + 'Attack</button><button class="btn" data-hud="quick" data-tip="Cast the selected hero’s quick spell, or loose the wand in their quick slot <kbd>Q</kbd>">' + iconHTML('bolt:fire', 20) + 'Quick</button><button class="btn" data-hud="cast" data-tip="Open the spellbook <kbd>C</kbd>">' + iconHTML('book:blue', 20) + 'Cast</button><button class="btn" data-hud="tb" id="tbbtn" data-tip="Toggle turn-based combat <kbd>Enter</kbd>">Turns</button>';
  $('hud').addEventListener('click', e => {
    const b = e.target.closest('[data-hud]'); if (b) { hudAction(b.dataset.hud); e.stopPropagation(); return; }
    const pc = e.target.closest('.pc'); if (pc) { clickPortrait(+pc.dataset.i); e.stopPropagation(); }
  });
  $('mmwrap').addEventListener('click', () => { if (G.mode === 'play' && !WINS.length) openMap(); });
  // tooltips
  document.addEventListener('mousemove', e => {
    const t = e.target.closest ? e.target.closest('[data-tip]') : null; const tip = $('tip');
    if (!t) { tip.hidden = true; return; }
    if (tip._for !== t) { tip.innerHTML = t.dataset.tip; tip._for = t; }
    tip.hidden = false; const app = $('app'), lp = localPoint(e.clientX, e.clientY); let x = lp[0] + 14, y = lp[1] + 14;
    if (x + tip.offsetWidth > app.offsetWidth - 4) x = lp[0] - tip.offsetWidth - 10; if (y + tip.offsetHeight > app.offsetHeight - 4) y = lp[1] - tip.offsetHeight - 10;
    tip.style.left = Math.max(2, x) + 'px'; tip.style.top = Math.max(2, y) + 'px';
  });
  document.addEventListener('mousedown', () => { $('tip').hidden = true; $('tip')._for = null; });
}
function hudAction(a) {
  if (G.mode !== 'play') return; sfx('click');
  if (a === 'journal') openJournal(); else if (a === 'map') openMap(); else if (a === 'book' || a === 'cast') openSpellbook(G.party.sel); else if (a === 'rest') openRest(); else if (a === 'menu') openMenu();
  else if (a === 'use') interactNearby(); else if (a === 'target') cycleTarget();
  else if (a === 'attack') { if (!partyAttack(null) && G.tb && !nearestTarget()) passTurn(); } else if (a === 'quick') { selectNextReady(); quickCast(G.party.sel); } else if (a === 'tb') setTB(!G.tb);
}
function clickPortrait(i) {
  const P_ = G.party; if (G.mode !== 'play') return;
  if (G.pick && G.pick.type === 'ally') { const p = G.pick; cancelPick(); p.cb(i); return; }
  if (P_.sel === i) openChar(i); else { P_.sel = i; sfx('click'); uiDirty = true; }
}
function setTB(on) { G.tb = !!on; uiDirty = true; log(G.tb ? 'Turn-based mode: time waits for your orders.' : 'Real-time mode.', 'note'); sfx('click'); }
function uiLog(text, cls) {
  const L = $('log'); if (!L) return; const d = el('div', cls || '', text); L.appendChild(d);
  while (L.children.length > 7) L.removeChild(L.firstChild);
  d._t = performance.now(); setTimeout(() => { d.style.opacity = '0.0'; setTimeout(() => d.remove(), 1100); }, 9000);
  (G.logHist || (G.logHist = [])).push([text, cls]); if (G.logHist.length > 120) G.logHist.shift();
}
function uiHint(text) { const L = $('log'); const d = el('div', 'hint', '\u2726 ' + text); L.appendChild(d); while (L.children.length > 8) L.removeChild(L.firstChild); setTimeout(() => { d.style.opacity = '0'; setTimeout(() => d.remove(), 1100); }, 16000); (G.logHist || (G.logHist = [])).push(['\u2726 ' + text, 'hint']); }
let bannerT = null;
function banner(t, sub) { const b = $('banner'); b.querySelector('h2').textContent = t; b.querySelector('p').textContent = sub || ''; b.style.opacity = '1'; clearTimeout(bannerT); bannerT = setTimeout(() => { b.style.opacity = '0'; }, 2600); }
function heroPortrait(ch) { const c = condWorst(ch); return portraitURL(ch.row, ch.tint, c === 'dead' || c === 'erad' || c === 'stone' || c === 'uncon' ? 'dead' : (c === 'poison' || c === 'disease') ? 'bad' : ''); }
function updateHUD(force) {
  if (G.mode !== 'play' && G.mode !== 'defeat') return;
  const P_ = G.party; if (!P_ || !G.map) return;
  const now = performance.now(); if (!force && !uiDirty && now - hudT < 180) return; hudT = now; uiDirty = false;
  $('loc').textContent = G.map.name; $('clock').textContent = timeStr();
  $('purse').innerHTML = '<span data-tip="Gold">' + iconHTML('coin', 18) + fmt(P_.gold) + '</span><span data-tip="Food. Resting uses 2.">' + iconHTML('food', 18) + P_.food + '</span>';
  let tq = null; for (const id in QUESTS) if (questState(id) === 1) { const q = QUESTS[id]; if (!tq || (q.main && !tq.main) || (questReady(id) && !tq.rdy)) { tq = { q, main: q.main, rdy: questReady(id), id }; if (q.main && tq.rdy) break; } }
  const tr = $('track'); if (tq) { tr.hidden = false; const pr = questProgress(tq.id); tr.innerHTML = '<b>' + tq.q.name + '</b>' + (pr ? ' <span class="small">' + pr + '</span>' : '') + '<br><span class="small">' + (tq.rdy && !tq.q.deliver ? 'Done. Return to ' + NPCS[tq.q.turnin || tq.q.giver].name + '.' : tq.q.log) + '</span>'; } else tr.hidden = true;
  const bf = Object.keys(G.buffs); const left = k => { const mn = Math.max(0, Math.round(G.buffs[k].until - G.time)); return mn >= 90 ? Math.round(mn / 60) + ' hours' : mn + ' minutes'; }; const bsig = bf.map(k => k + left(k)).join(',');
  if ($('buffs')._sig !== bsig) { $('buffs')._sig = bsig; $('buffs').innerHTML = bf.map(k => '<div class="buff" data-tip="<h5>' + esc(BUFFS[k] || k) + '</h5><p>' + left(k) + ' left</p>">' + iconHTML(buffIcon(k), 18) + '</div>').join(''); }
  let h = '';
  P_.members.forEach((ch, i) => {
    const mh = maxHP(ch), ms = maxSP(ch), c = condWorst(ch), down = !canAct(ch);
    const gem = down ? 'down' : ch.rec > 0 ? 'wait' : '';
    h += '<div class="pc panel' + (P_.sel === i ? ' sel' : '') + (G.pick && G.pick.type === 'ally' ? ' pickable' : '') + '" data-i="' + i + '" data-tip="<h5>' + esc(ch.name) + '</h5><p>Level ' + ch.level + ' ' + rankName(ch) + '</p><p><kbd>' + (i + 1) + '</kbd> selects. Click again or press <kbd>I</kbd> for the sheet.</p>">' +
      '<img class="por" src="' + heroPortrait(ch) + '" alt="">' +
      '<div><div class="nm"><span class="gem ' + gem + '"></span>' + esc(ch.name) + '</div><div class="bar"><i style="width:' + clamp(ch.hp / mh * 100, 0, 100) + '%"></i><b>' + Math.max(ch.hp, 0) + '/' + mh + '</b></div>' +
      (ms ? '<div class="bar sp"><i style="width:' + clamp(ch.sp / ms * 100, 0, 100) + '%"></i><b>' + ch.sp + '/' + ms + '</b></div>' : '<div class="bar sp" style="visibility:hidden"></div>') + '</div>' +
      (c ? '<span class="cnd" style="background:' + CONDS[c].col + '">' + CONDS[c].n + '</span>' : '') + (canTrain(ch) ? '<span class="lvup" data-tip="Ready to train at a training yard">TRAIN</span>' : ch.skp > 0 ? '<span class="lvup" data-tip="Unspent skill points">+' + ch.skp + '</span>' : '') + '</div>';
  });
  if ($('party')._h !== h) { $('party')._h = h; $('party').innerHTML = h; }
  $('tbbtn').classList.toggle('on', G.tb); $('tbflag').textContent = G.tb ? (tbWaiting() ? 'YOUR TURN: time is stopped' : 'TURN-BASED') : ''; drawTurnBar();
  const ph = $('pickhint'); if (G.pick) { ph.hidden = false; ph.textContent = G.pick.label + '  (Esc cancels)'; } else ph.hidden = true;
  drawMinimap();
}
function buffIcon(k) { return ({ torch: 'orb:fire', eye: 'ui:64:0', rfire: 'ring:5', rcold: 'ring:2', rshock: 'ring:1', rpoison: 'ring:4', rmagic: 'ring:3', rall: 'amulet:4', kindle: 'sheet:2:5', haste: 'boots:2', tidewalk: 'boots:blue', bark: 'ui:64:8', bless: 'relic:yellow', heroism: 'sheet:2:1', guardian: 'relic:white', regen: 'potion:red', dawn: 'crown', aegis: 'sheet:0:1', thorns: 'shard:dark', quick: 'potion:yellow', feast: 'food', shrine: 'relic:cyan', ember: 'boots:2', feather: 'boots:blue', fly: 'relic:cyan', unseen: 'relic:white', fortune: 'relic:yellow', vigor: 'potion:red', fleet: 'potion:yellow' })[k] || 'orb:white'; }
// ---- modal windows ----
function uiBusy() { return WINS.length > 0 || G.mode !== 'play'; }
function openWin(o) {
  const w = el('div', 'win panel ' + (o.cls || ''));
  w.innerHTML = '<header><h3></h3><span class="hx row"></span>' + (o.noClose ? '' : '<button class="btn sm" data-a="_close" aria-label="Close">✕</button>') + '</header><div class="body"></div>';
  const win = { el: w, o, body: w.querySelector('.body'), head: w.querySelector('h3'), hx: w.querySelector('.hx'), acts: o.acts || {} };
  win.title = (t, sub) => { win.head.innerHTML = t + (sub ? ' <span class="sub">' + sub + '</span>' : ''); };
  win.set = h => { const st = win.body.scrollTop; win.body.innerHTML = h; win.body.scrollTop = st; };
  win.close = () => closeWin(win);
  win.title(o.title || '', o.sub);
  w.addEventListener('click', e => {
    const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; const a = b.dataset.a;
    if (a === '_close') { win.close(); return; }
    const f = win.acts[a]; if (f) { f(b.dataset.v, b, e); }
  });
  w.addEventListener('dblclick', e => { const b = e.target.closest('[data-d]'); if (b && win.acts[b.dataset.d]) win.acts[b.dataset.d](b.dataset.v, b, e); });
  for (const x of WINS) x.el.hidden = true;
  WINS.push(win); $('modal').appendChild(w); $('modal').hidden = false; $('tip').hidden = true;
  if (o.body) win.set(typeof o.body === 'function' ? o.body(win) : o.body);
  if (G.party) G.party.path = null;
  return win;
}
function closeWin(win) {
  const i = WINS.indexOf(win); if (i < 0) return; WINS.splice(i, 1); win.el.remove();
  if (WINS.length) { WINS[WINS.length - 1].el.hidden = false; const top = WINS[WINS.length - 1]; if (top.o.onShow) top.o.onShow(top); } else $('modal').hidden = true;
  $('tip').hidden = true; uiDirty = true; KEYS = {};
  if (win.o.onClose) win.o.onClose();
}
function closeAllWins() { while (WINS.length) { const w = WINS.pop(); w.el.remove(); } $('modal').hidden = true; }
function msgBox(title, html, cb) { return openWin({ title, cls: 'small', body: '<div class="speech">' + html + '</div><div class="row" style="justify-content:flex-end;margin-top:8px"><button class="btn gold" data-a="_close">Continue</button></div>', onClose: cb, enter: '_close' }); }
function confirmBox(html, yes, no) {
  const w = openWin({ title: 'Confirm', cls: 'small', noClose: 1, body: '<div class="speech">' + html + '</div><div class="row" style="justify-content:flex-end;margin-top:8px"><button class="btn" data-a="no">No</button><button class="btn gold" data-a="yes">Yes</button></div>',
    acts: { yes: () => { w.close(); yes && yes(); }, no: () => { w.close(); no && no(); } }, enter: 'yes', esc: 'no' });
  return w;
}
function chooseBox(title, text, opts) {
  const w = openWin({ title, cls: 'small', body: '<div class="speech">' + text + '</div><div class="list" style="margin-top:8px">' + opts.map((o, i) => '<div class="li" data-a="pick" data-v="' + i + '">' + o[0] + '</div>').join('') + '</div>', acts: { pick: v => { w.close(); opts[+v][1](); } } });
  return w;
}
function startPick(p) { G.pick = p; uiDirty = true; if (p.type === 'item') openChar(p.who, 'inv'); else closeAllWins(); }
function cancelPick() { G.pick = null; RN.marks = null; uiDirty = true; }
function charSel(cur, a) { return '<span class="charsel">' + G.party.members.map((c, i) => '<button class="btn sm' + (i === cur ? ' on' : '') + '" data-a="' + (a || 'who') + '" data-v="' + i + '" data-tip="' + esc(c.name) + ', ' + rankName(c) + '"><img class="icon" src="' + portraitURL(c.row, c.tint) + '" style="width:20px;height:20px"></button>').join('') + '</span>'; }
function itemTip(it, price) {
  const d = ITEMS[it.id]; let h = '<h5>' + esc(itemName(it)) + '</h5>';
  for (const l of itemLines(it)) h += '<p>' + l + '</p>';
  h += '<p>' + (price != null ? price : 'Value ' + fmt(itemValue(it)) + ' gold') + '</p>';
  return esc(h);
}
function slotHTML(it, a, v, sel, lbl, price) {
  if (!it) return '<div class="slot" data-a="' + a + '" data-v="' + v + '">' + (lbl ? '<span class="lbl">' + lbl + '</span>' : '') + '</div>';
  return '<div class="slot' + (sel ? ' sel' : '') + (it.idf ? '' : ' unid') + (it.brk ? ' brk' : '') + '" data-a="' + a + '" data-d="' + a + '2" data-v="' + v + '" data-tip="' + itemTip(it, price) + '">' + iconHTML(itemIcon(it), 36) + '</div>';
}
function goldLine() { return '<span class="row" style="gap:4px;font-weight:700">' + iconHTML('coin', 18) + fmt(G.party.gold) + '</span>'; }
function pay(n) { if (G.party.gold < n) { sfx('locked'); return false; } G.party.gold -= n; sfx('coin'); uiDirty = true; return true; }
