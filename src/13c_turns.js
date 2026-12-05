// ===== Turn order, broken rest, honours and score =====
// Everyone in a fight acts when their recovery runs out. In turn-based mode the bar at the top shows who comes next.
function turnOrder() {
  const P_ = G.party, o = [];
  P_.members.forEach((ch, i) => { if (canAct(ch)) o.push({ t: Math.max(0, ch.rec) - (i === P_.sel ? 0.001 : 0), n: ch.name, hero: i }); });
  for (const mo of G.map.mons) if (mo.hp > 0 && !mo.dieT && !mo.gone && mo.state === 'hunt' && !(mo.charm > 0) && monVisible(mo))
    o.push({ t: Math.max(0, mo.rec) * (mo.slow > 0 ? 2 : 1) + Math.max(0, mo.para || 0, mo.sleep || 0, mo.stone || 0) + 0.002, n: MON[mo.id].name, mon: mo });
  return o.sort((a, b) => a.t - b.t);
}
function drawTurnBar() {
  const el = $('tbbar'); if (!el) return; if (!G.tb) { if (!el.hidden) el.hidden = true; return; }
  const o = turnOrder().slice(0, IS_TOUCH ? 4 : 7); let h = '<span class="tl">' + (o.length && o[0].hero != null && o[0].t <= 0 ? 'Acting' : 'Next') + '</span>';
  o.forEach((a, k) => { h += '<span class="tc ' + (a.hero != null ? 'h' : 'm') + (k === 0 ? ' now' : '') + '">' + esc(a.n) + '</span>'; });
  if (el._h !== h) { el._h = h; el.innerHTML = h; } if (el.hidden) el.hidden = false;
}
// Sleep in the wild can be broken. Returns the hour at which the camp is roused, or 0 for an unbroken night.
function restBroken(hours) {
  const P_ = G.party, m = G.map; if (m.safe && m.safe[P_.y * m.w + P_.x]) return 0;
  const near = m.mons.filter(mo => mo.hp > 0 && !mo.dieT && !mo.gone && !MON[mo.id].boss && cheb(mo.x, mo.y, P_.x, P_.y) <= 45).sort((a, b) => cheb(a.x, a.y, P_.x, P_.y) - cheb(b.x, b.y, P_.x, P_.y));
  if (!near.length) return 0;
  const night = hourOf() >= 20 || hourOf() < 5, per = (m.outdoor ? (night ? 5 : 3) : 6) * (cheb(near[0].x, near[0].y, P_.x, P_.y) <= 20 ? 1.5 : 1) * (hired('scout') ? 0.5 : 1);
  for (let h = 1; h < hours; h++) if (chance(per)) { restRaid(near.slice(0, 2 + rnd(2))); return h; }
  return 0;
}
function restRaid(mons) {
  const P_ = G.party, m = G.map;
  for (const mo of mons) {
    let put = null; for (let k = 0; k < 40 && !put; k++) { const a = Math.random() * 6.283, r = 5 + Math.random() * 3, x = Math.round(P_.x + Math.cos(a) * r), y = Math.round(P_.y + Math.sin(a) * r); if (inMap(m, x, y) && canStand(m, x, y) && !m.occ[y * m.w + x] && !m.ev[y * m.w + x] && !(m.safe && m.safe[y * m.w + x]) && Math.abs(m.h[y * m.w + x] - m.h[P_.y * m.w + P_.x]) <= 3) put = [x, y]; }
    if (put) { m.occ[mo.y * m.w + mo.x] = 0; mo.x = mo.vx = put[0]; mo.y = mo.vy = put[1]; mo.mv = null; }
    mo.state = 'hunt'; mo.alertT = 0.8; mo.rec = 0.8 + Math.random();
  }
  rebuildOcc(m); computeFlow(m);
}
// ---- honours: what the party has done that will be remembered ----
function honours() {
  const out = [];
  for (const id in QUESTS) { const q = QUESTS[id]; if (questState(id) !== 2) continue; out.push({ k: q.main ? 0 : q.promoQ ? 1 : 3, t: q.award || (q.main ? 'Served the realm: ' : q.promoQ ? 'Proved worthy: ' : 'Kept a promise: ') + q.name }); }
  for (const id in DUNGEONS) { const d = DUNGEONS[id]; if (d.boss && G.flags['kill_' + d.boss] && MON[d.boss]) out.push({ k: 2, t: 'Slew ' + MON[d.boss].name + ' in ' + (d.of || d.name) }); }
  for (const ch of G.party.members) if (ch.promo > 0) out.push({ k: 1, t: ch.name + ' was raised to ' + rankName(ch) });
  let ws = 0; for (let i = 1; i <= 9; i++) if (G.flags['ws_ws' + i]) ws++; if (ws >= 9) out.push({ k: 2, t: 'Read all nine waystones' });
  return out.sort((a, b) => a.k - b.k).map(a => a.t);
}
// The score rewards what was done and how quickly: experience earned, quests kept, great foes slain, less a little for every day spent.
function partyScore() {
  let xp = 0; for (const ch of G.party.members) xp += ch.xp || 0;
  let q = 0, mq = 0; for (const id in QUESTS) if (questState(id) === 2) { if (QUESTS[id].main) mq++; else q++; }
  let b = 0; for (const id in DUNGEONS) if (DUNGEONS[id].boss && G.flags['kill_' + DUNGEONS[id].boss]) b++;
  return Math.max(0, Math.round(xp / 20) + 400 * q + 1500 * mq + 1000 * b - 10 * dayOf());
}
// ---- notes the party writes on its maps ----
function notesHTML(m) {
  const L = mapNotes(m.id); let h = '<div class="row" style="margin-top:6px;flex-wrap:nowrap"><input id="mapnote" maxlength="60" placeholder="A note for where you stand" style="flex:1;min-width:0"><button class="btn sm gold" data-a="note">Write it on the map</button></div>';
  if (L.length) h += '<div class="list" style="margin-top:4px">' + L.map((n, k) => '<div class="li" style="cursor:default"><b style="color:#b06ab3">' + (k + 1) + '</b><div class="grow">' + esc(n.t) + '</div><button class="btn sm" data-a="delnote" data-v="' + k + '">Rub out</button></div>').join('') + '</div>';
  return h;
}
function mapNotes(id) { const all = G.flags.notes || (G.flags.notes = {}); return all[id] || (all[id] = []); }
function addMapNote(text, x, y, auto) {
  const P_ = G.party, m = G.map, L = mapNotes(m.id); x = x == null ? P_.x : x; y = y == null ? P_.y : y; text = String(text).slice(0, 60).trim(); if (!text) return false;
  if (auto && L.some(n => n.x === x && n.y === y)) return false;
  if (L.length >= 40) L.shift(); L.push({ x, y, t: text, a: auto ? 1 : 0 }); return true;
}
// ---- the town watch: a party of notorious standing is not left to walk the streets ----
// One company of the watch for each land, as strong as the land is dangerous. The safe ground of a town does not hold them back.
for (const id in REGIONS) defMon('watch_' + id, 'Town Watch', 0, Math.max(6, (REGIONS[id].lvl || 1) + 5), { tint: [{ only: [185, 260], set: 110, s: 0.5, l: 0.8 }], hpM: 1.2, xpM: 0.25, fam: 'watch', watch: 1, gold: [0, 0], drop: 0, sight: 14 });
function bloodPrice() { let lv = 0; for (const ch of G.party.members) lv += ch.level; return 300 + 60 * lv; }
function townWatch() {
  const m = G.map, P_ = G.party; if (!m.towns || !m.outdoor || typeof notorious !== 'function' || !notorious() || WINS.length) return;
  const t = m.towns.find(t => cheb(P_.x, P_.y, t.x, t.y) <= t.r); if (!t) return;
  if (G.flags['watch_' + t.id] === dayOf() || m.mons.some(mo => mo.hp > 0 && MON[mo.id].watch)) return;
  G.flags['watch_' + t.id] = dayOf(); P_.path = null; sfx('alert');
  const price = bloodPrice(), can = P_.gold >= price;
  let answered = 0;
  const box = chooseBox('The watch of ' + t.name, 'Armed men close the street before you. <i>"We know your faces, and what you have done. Lay down your arms and answer for it, or we will take you where you stand."</i><br><br>The party is ' + repText() + '.', [
    [can ? 'Yield, and pay the blood-price of ' + fmt(price) + ' gold' : 'Yield. You cannot pay ' + fmt(price) + ' gold: they take what you carry and hold you a week', () => {
      if (can) P_.gold -= price; else { P_.gold = 0; advanceTime(7 * 1440); }
      const s = soc(); s.rep = Math.max(s.rep, -40); for (const k in s.fines) delete s.fines[k]; for (const k in s.bans) delete s.bans[k]; uiDirty = true; sfx('coin');
      log(can ? 'The price is paid and your fines are struck from the roll. The party is now ' + repText() + '.' : 'A week in the cells. Your fines are struck from the roll, and the party is now ' + repText() + '.', 'note'); if (typeof autosave === 'function') autosave(); }],
    ['Resist', () => { raiseWatch(t); }],
  ]);
  const pick = box.acts.pick; box.acts.pick = v => { answered = 1; pick(v); };
  box.o.onClose = () => { if (!answered) { answered = 1; raiseWatch(t); } };   // to turn away without an answer is to resist
}
function raiseWatch(t) {
  const m = G.map, P_ = G.party, id = 'watch_' + m.id; let n = 0;
  for (let k = 0; k < 200 && n < 4; k++) { const a = Math.random() * 6.283, r = 5 + Math.random() * 4, x = Math.round(P_.x + Math.cos(a) * r), y = Math.round(P_.y + Math.sin(a) * r); if (!inMap(m, x, y) || !canStand(m, x, y) || m.occ[y * m.w + x] || m.ev[y * m.w + x] || Math.abs(m.h[y * m.w + x] - m.h[P_.y * m.w + P_.x]) > 1) continue; const mo = mkMon(id, x, y); mo.state = 'hunt'; mo.alertT = 0.8; mo.temp = 1; m.mons.push(mo); m.occ[y * m.w + x] = m.mons.length; n++; }
  computeFlow(m); log('The watch of ' + t.name + ' draws steel!', 'bad'); banner('The Town Watch', 'They will not let you pass');
}
function watchFell(mo) { repAdd(-3, 'a man of the watch lies dead'); }
// The people of a town will not speak with those they fear.
function shunned(o) { const m = G.map; if (!o.npc || o.prisoner || !m.towns || typeof notorious !== 'function' || !notorious()) return false; if (!m.towns.some(t => cheb(o.x, o.y, t.x, t.y) <= t.r + 4)) return false; log(NPCS[o.npc].name + ' turns away and will not speak with you.', 'note'); sfx('locked'); return true; }
