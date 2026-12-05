// ===== Character sheet, inventory, spellbook, journal, map, rest, menu =====
function usePotion(ch, it) {
  const d = ITEMS[it.id], p = it.p || 10; if (ch.cond.dead || ch.cond.stone && it.id !== 'pot_white') { log(ch.name + ' cannot drink.', 'bad'); return false; }
  switch (it.id) {
    case 'pot_red': healChar(ch, p * 3); break; case 'pot_blue': ch.sp = Math.min(maxSP(ch), ch.sp + p * 2); break;
    case 'pot_yellow': cure(ch, ['weak', 'fear', 'sleep']); addBuff('quick', 240, 1); break; case 'pot_orange': cure(ch, ['poison', 'disease']); break;
    case 'pot_green': addBuff('rall', 360, p); break; case 'pot_purple': healChar(ch, p * 2); ch.sp = Math.min(maxSP(ch), ch.sp + Math.round(p * 1.5)); break;
    case 'pot_white': cure(ch, ['weak', 'poison', 'disease', 'curse', 'sleep', 'fear', 'para', 'stone', 'drunk', 'insane']); if (ch.hp < 1) { ch.hp = 1; delete ch.cond.uncon; } break;
    default: if (d.stat) { ch.stats[d.stat] += 5; dirty(ch); log(ch.name + ' gains +5 ' + STAT_NAME[d.stat] + ' forever.', 'good'); sfx('levelup'); return true; }
  }
  log(ch.name + ' drinks the ' + d.name + '.', 'good'); sfx('drink'); return true;
}
function brewHerb(ch, it) {
  const bi = ch.inv.findIndex(x => x && x.id === 'bottle'); if (bi < 0) { log('You need an Empty Bottle in the same pack.', 'bad'); return null; }
  ch.inv[bi] = null; const p = 8 + Math.floor(ch.level / 2) + rnd(6) + Math.max(0, statBonus(effStat(ch, 'int')) + statBonus(effStat(ch, 'per')));
  log(ch.name + ' brews a ' + ITEMS[ITEMS[it.id].mk].name + '.', 'good'); sfx('drink'); return mkItem(ITEMS[it.id].mk, { p });
}
function tryIdentify(it) { const b = bestSkill('identify'); if (b.v * 2 + 1 >= itemLevel(it)) { it.idf = 1; log((b.who ? b.who.name : 'You') + ' identif' + (b.who ? 'ies' : 'y') + ': ' + itemName(it) + '.', 'good'); sfx('spot'); return true; } log('No one is skilled enough to identify this. Try a shop.', 'bad'); return false; }
function tryRepair(it) { const b = bestSkill('repair'); if (b.v * 2 + 1 >= itemLevel(it)) { it.brk = 0; log((b.who ? b.who.name : 'You') + ' repairs the ' + itemName(it, true) + '.', 'good'); sfx('click'); return true; } log('No one is skilled enough to repair this. Try a smith.', 'bad'); return false; }
function openChar(i, tab) {
  let who = i == null ? G.party.sel : i, cur = tab || 'inv', sel = null, mix = null, school = null, lastClick = { k: '', t: 0 }, selT = 0;
  const P_ = G.party;
  const w = openWin({ title: '', acts: {}, key: tab === 'spells' ? 'b' : 'i', onClose: () => { if (G.pick && G.pick.type === 'item') cancelPick(); } });
  const ch = () => P_.members[who];
  const selItem = () => !sel ? null : sel.src === 'inv' ? ch().inv[sel.k] : ch().eq[sel.k];
  function render() {
    const c = ch(); P_.sel = who; uiDirty = true;
    w.title(esc(c.name), 'Level ' + c.level + ' ' + rankName(c));
    w.hx.innerHTML = charSel(who);
    let h = '<div class="tabs">' + [['inv', 'Inventory'], ['stats', 'Statistics'], ['skills', 'Skills' + (c.skp ? ' (+' + c.skp + ')' : '')], ['spells', 'Spells']].filter(t => t[0] !== 'spells' || CLASSES[c.cls].sp).map(t => '<button class="btn sm' + (cur === t[0] ? ' on' : '') + '" data-a="tab" data-v="' + t[0] + '">' + t[1] + '</button>').join('') + '</div>';
    if (cur === 'inv') h += invHTML(c); else if (cur === 'stats') h += statsHTML(c); else if (cur === 'skills') h += skillsHTML(c); else h += spellsHTML(who, school, v => { school = v; });
    w.set(h);
  }
  function invHTML(c) {
    let h = '<div class="two"><div><h4>Equipped</h4><div class="eqgrid">';
    for (const s of EQ_SLOTS) h += slotHTML(c.eq[s], 'eq', s, sel && sel.src === 'eq' && sel.k === s, EQ_NAME[s]);
    h += '</div><h4>In brief</h4>' + briefHTML(c) + '</div><div><h4>Pack' + (G.pick && G.pick.type === 'item' ? ': <span class="q">' + esc(G.pick.label) + '</span>' : mix ? ': <span class="q">choose a second potion to mix</span>' : '') + '</h4><div class="slots">';
    c.inv.forEach((it, k) => { h += slotHTML(it, 'inv', k, sel && sel.src === 'inv' && sel.k === k); });
    h += '</div><div class="detail fit" style="margin-top:8px">';
    const it = selItem();
    if (it) {
      const d = ITEMS[it.id]; h += '<h5>' + iconHTML(itemIcon(it), 24) + ' ' + esc(itemName(it)) + '</h5>' + itemLines(it).map(l => '<p>' + l + '</p>').join('') + '<p class="muted">Value ' + fmt(itemValue(it)) + ' gold</p><div class="row" style="margin-top:4px">';
      if (sel.src === 'eq') h += '<button class="btn sm" data-a="unequip">Take off</button>';
      else {
        if (d.slot) { const cur = c.eq[slotFor(c, it)]; if (cur) { const cd = ITEMS[cur.id]; h += '<span class="small muted" style="flex-basis:100%">Wearing: ' + esc(itemName(cur)) + (cd.dmg ? ' (' + diceStr(cd.dmg) + ')' : cd.ac ? ' (armor +' + cd.ac + ')' : '') + '</span>'; } }
        if (d.slot) { const why = canEquip(c, it); h += '<button class="btn sm gold" data-a="equip"' + (why ? ' disabled' : '') + '>Equip</button>' + (why ? '<span class="small no">' + esc(why) + '</span>' : ''); }
        if (d.kind === 'potion') h += '<button class="btn sm gold" data-a="use">Drink</button><button class="btn sm" data-a="mix">Mix…</button>';
        if (d.kind === 'scroll') h += '<button class="btn sm gold" data-a="use">Read</button>';
        if (d.kind === 'book') { const why = canLearnSpell(c, SPELLS[d.spell]); h += '<button class="btn sm gold" data-a="use"' + (why ? ' disabled data-tip="' + esc(why) + '"' : '') + '>Learn</button>'; }
        if (d.kind === 'herb') h += '<button class="btn sm gold" data-a="use">Brew</button>';
        if (d.kind === 'wand') h += '<button class="btn sm gold" data-a="use"' + (canAct(c) && it.c > 0 ? '' : ' disabled') + ' data-tip="Loose it at the nearest foe, or at the one you have marked.">Use on a foe</button><button class="btn sm' + (c.qwand === it.id ? ' on' : '') + '" data-a="qwand" data-tip="Put this wand in ' + esc(c.name) + '’s quick slot. The Quick button (Q) then looses it instead of casting a quick spell.">' + (c.qwand === it.id ? 'In quick slot' : 'Quick slot') + '</button>';
        h += '<span class="muted small">Give:</span>' + P_.members.map((o, k) => k === who ? '' : '<button class="btn sm" data-a="give" data-v="' + k + '">' + esc(o.name) + '</button>').join('');
        if (d.kind !== 'quest') h += '<button class="btn sm" data-a="drop">Drop</button>';
      }
      if (!it.idf) h += '<button class="btn sm" data-a="ident">Identify</button>'; if (it.brk) h += '<button class="btn sm" data-a="repair">Repair</button>';
      h += '</div>';
    } else h += '<p class="muted">' + (IS_TOUCH ? 'Tap an item to inspect it. Double-tap to equip or use.' : 'Click an item to inspect it. Double-click to equip or use.') + '</p>';
    return h + '</div></div></div>';
  }
  function briefHTML(c) {
    const ms = damageSpec(c, false), rs = c.eq.bow ? damageSpec(c, true) : null;
    return '<div class="stat"><span>Hit points</span><b>' + Math.max(0, c.hp) + ' / ' + maxHP(c) + '</b></div>' + (maxSP(c) ? '<div class="stat"><span>Spell points</span><b>' + c.sp + ' / ' + maxSP(c) + '</b></div>' : '') +
      '<div class="stat"><span>Armor class</span><b>' + armorClass(c) + '</b></div><div class="stat"><span>Melee</span><b>+' + attackBonus(c, false) + ' to hit, ' + diceStr(ms.dice) + (ms.bonus ? (ms.bonus > 0 ? '+' : '') + ms.bonus : '') + '</b></div>' +
      (rs ? '<div class="stat"><span>Ranged</span><b>+' + attackBonus(c, true) + ' to hit, ' + diceStr(rs.dice) + (rs.bonus ? '+' + rs.bonus : '') + '</b></div>' : '') +
      '<div class="stat"><span>Recovery</span><b>' + recoveryTime(c, false).toFixed(2) + 's</b></div>';
  }
  function statsHTML(c) {
    let a = '<h4>Attributes</h4>'; for (const s of STATS) { const e = effStat(c, s), b = statBonus(e); a += '<div class="stat" data-tip="' + esc(STAT_DESC[s]) + '"><span>' + STAT_NAME[s] + '</span><b>' + e + (e !== c.stats[s] ? ' <span class="muted small">(' + c.stats[s] + ')</span>' : '') + ' <span class="' + (b >= 0 ? 'ok' : 'no') + ' small">' + (b >= 0 ? '+' : '') + b + '</span></b></div>'; }
    a += '<h4>Combat</h4>' + briefHTML(c);
    let b = '<h4>Progress</h4><div class="stat"><span>Class</span><b>' + rankName(c) + '</b></div><div class="stat"><span>Level</span><b>' + c.level + '</b></div><div class="stat"><span>Experience</span><b>' + fmt(c.xp) + '</b></div><div class="stat"><span>Next level at</span><b>' + fmt(xpForLevel(c.level + 1)) + (canTrain(c) ? ' <span class="ok">(ready to train)</span>' : '') + '</b></div><div class="stat"><span>Skill points</span><b>' + c.skp + '</b></div>';
    b += '<h4>Resistances</h4>'; for (const r of RESISTS) b += '<div class="stat"><span>' + RES_NAME[r] + '</span><b>' + Math.round(resistOf(c, r)) + '</b></div>';
    b += '<h4>Condition</h4>'; const cl = condList(c); b += cl.length ? cl.map(k => '<div class="stat" data-tip="' + esc(CONDS[k].d) + '"><span class="no">' + CONDS[k].n + '</span><span class="small muted">' + CONDS[k].d + '</span></div>').join('') : '<div class="stat"><span class="ok">Good</span></div>';
    return '<div class="two"><div>' + a + '</div><div>' + b + '</div></div>';
  }
  function skillsHTML(c) {
    let h = '<p class="small muted" style="margin:0 0 6px">Skill points: <b>' + c.skp + '</b>. Raising a skill to level N costs N points. A teacher makes an Expert at skill 4, and a Master at skill 8 with a promotion and, for most crafts, 15 in the attribute the craft leans on. Teachers of a guild teach its members only. Point at a skill to see who teaches its next rank and what they ask; new skills are sold by shops and guilds.</p><div class="two">';
    const cats = Object.keys(SKILL_CATS); const half = [[cats[0], cats[1]], [cats[2], cats[3]]];
    for (const col of half) { h += '<div>'; for (const cat of col) { h += '<h4>' + SKILL_CATS[cat] + '</h4>'; for (const id in SKILLS) { const S = SKILLS[id]; if (S.cat !== cat) continue; const s = c.skills[id]; if (!s) continue; const cost = s.l + 1; const cap = skillCap(c.cls, id); const tw = s.m < cap ? teachWhere(id, s.m + 1) : null; h += '<div class="stat" data-tip="<h5>' + esc(S.n) + '</h5><p>' + esc(S.d) + '</p><p>Class limit: ' + MASTERY[cap] + '</p>' + (tw ? '<p><b>' + MASTERY[s.m + 1] + ' is taught by ' + esc(tw) + '.</b></p><p>They ask: ' + esc(teachNeeds(c, id, s.m + 1).map(n => n.t).join('; ')) + '; and gold.</p>' : '') + '"><span>' + S.n + ' <span class="small ' + (s.m >= 3 ? 'q' : s.m >= 2 ? 'ok' : 'muted') + '">' + MASTERY[s.m] + '</span></span><b>' + s.l + ' <button class="btn sm" data-a="skup" data-v="' + id + '"' + (c.skp < cost ? ' disabled' : '') + ' data-tip="Costs ' + cost + ' points">+</button></b></div>'; } } h += '</div>'; }
    return h + '</div>';
  }
  Object.assign(w.acts, {
    who: v => { who = +v; sel = null; mix = null; if (G.pick && G.pick.type === 'item') G.pick.who = who; render(); },
    tab: v => { cur = v; render(); },
    inv: v => {
      const k = +v, it = ch().inv[k]; const now = performance.now(); const dbl = lastClick.k === 'i' + k && now - lastClick.t < 450; lastClick = { k: 'i' + k, t: now };
      if (dbl && it && !(G.pick && G.pick.type === 'item') && mix == null) { sel = { src: 'inv', k }; const d = ITEMS[it.id]; if (d.slot) w.acts.equip(); else if (['potion', 'scroll', 'book', 'herb', 'wand'].includes(d.kind)) w.acts.use(); return; }
      if (G.pick && G.pick.type === 'item' && it) { const p = G.pick; G.pick = null; w.close(); p.cb(it); return; }
      if (mix != null && it && k !== mix) { const a = ch().inv[mix]; const key = [a.id, it.id].sort().join('+'); const res = POT_MIX[key]; if (!res) { log('Those do not mix into anything useful.', 'bad'); } else { ch().inv[mix] = null; ch().inv[k] = mkItem(res, { p: Math.round(((a.p || 10) + (it.p || 10)) / 2) + 4 }); ch().inv[Math.max(0, ch().inv.indexOf(null))] = mkItem('bottle'); log('Mixed a ' + ITEMS[res].name + '.', 'good'); sfx('drink'); } mix = null; sel = { src: 'inv', k }; render(); return; }
      if (!it && sel && sel.src === 'inv' && ch().inv[sel.k] && now - selT > 500) { ch().inv[k] = ch().inv[sel.k]; ch().inv[sel.k] = null; sel = { src: 'inv', k }; render(); return; }
      selT = now;
      sel = it ? { src: 'inv', k } : null; render();
    },
    inv2: () => {},
    eq: v => { const now = performance.now(); const dbl = lastClick.k === 'e' + v && now - lastClick.t < 450; lastClick = { k: 'e' + v, t: now }; sel = ch().eq[v] ? { src: 'eq', k: v } : null; if (dbl && sel) { w.acts.unequip(); return; } render(); }, eq2: () => {},
    equip: () => { const c = ch(), it = selItem(); if (!it || sel.src !== 'inv') return; const why = canEquip(c, it); if (why) { log(why, 'bad'); sfx('locked'); return; } const s = slotFor(c, it); const old = c.eq[s]; c.eq[s] = it; c.inv[sel.k] = old || null; dirty(c); c.hp = Math.min(c.hp, maxHP(c)); c.sp = Math.min(c.sp, maxSP(c)); sfx('equip'); sel = null; render(); },
    unequip: () => { const c = ch(); if (!sel || sel.src !== 'eq') return; const it = c.eq[sel.k]; if (!putInv(c, it)) { log('No room in the pack.', 'bad'); return; } delete c.eq[sel.k]; dirty(c); c.hp = Math.min(c.hp, maxHP(c)); c.sp = Math.min(c.sp, maxSP(c)); sfx('equip'); sel = null; render(); },
    use: () => {
      const c = ch(), it = selItem(); if (!it || sel.src !== 'inv') return; const d = ITEMS[it.id], k = sel.k;
      if (d.kind === 'potion') { if (usePotion(c, it)) { c.inv[k] = mkItem('bottle'); if (d.stat) c.inv[k] = null; sel = null; } }
      else if (d.kind === 'herb') { const p = brewHerb(c, it); if (p) { c.inv[k] = p; sel = { src: 'inv', k }; } }
      else if (d.kind === 'book') { const why = canLearnSpell(c, SPELLS[d.spell]); if (why) { log(why, 'bad'); return; } c.spells[d.spell] = 1; c.inv[k] = null; sel = null; log(c.name + ' learns ' + SPELLS[d.spell].name + '!', 'good'); sfx('levelup'); if (!c.quick && SPELLS[d.spell].tgt === 'enemy') c.quick = d.spell; }
      else if (d.kind === 'wand') { if (!canAct(c)) { log(c.name + ' cannot act.', 'bad'); return; } closeAllWins(); c.rec = Math.min(c.rec, 0); useWand(who, it); return; }
      else if (d.kind === 'scroll') { if (!canAct(c)) { log(c.name + ' cannot act.', 'bad'); return; } closeAllWins(); c.rec = Math.min(c.rec, 0); castSpell(who, d.spell, { scroll: 1, power: it.p || 5, onCast: () => { const kk = c.inv.indexOf(it); if (kk >= 0) c.inv[kk] = null; } }); return; }
      render();
    },
    mix: () => { mix = sel && sel.src === 'inv' ? sel.k : null; render(); },
    give: v => { const it = selItem(); if (!it || sel.src !== 'inv') return; if (!putInv(P_.members[+v], it)) { log(P_.members[+v].name + '’s pack is full.', 'bad'); return; } ch().inv[sel.k] = null; sel = null; sfx('pick'); render(); },
    drop: () => { const it = selItem(); if (!it || sel.src !== 'inv') return; const k = sel.k; confirmBox('Drop ' + esc(itemName(it)) + '? It will be left on the ground.', () => { ch().inv[k] = null; dropLoot(P_.x, P_.y, [it], 0); sel = null; render(); }); },
    ident: () => { const it = selItem(); if (it) { tryIdentify(it); render(); } }, repair: () => { const it = selItem(); if (it) { tryRepair(it); dirty(ch()); render(); } },
    skup: v => { const c = ch(), s = c.skills[v]; if (s && c.skp >= s.l + 1) { c.skp -= s.l + 1; s.l++; dirty(c); sfx('click'); render(); } },
    school: v => { school = v; render(); },
    cast: v => { w.close(); closeAllWins(); castSpell(who, v); },
    quick: v => { ch().quick = v; delete ch().qwand; sfx('click'); render(); },
    qwand: () => { const c = ch(), it = selItem(); if (!it || ITEMS[it.id].kind !== 'wand') return; if (c.qwand === it.id) delete c.qwand; else c.qwand = it.id; sfx('click'); render(); },
  });
  w.o.onShow = render; render(); return w;
}
function spellsHTML(who, school, setSchool) {
  const c = G.party.members[who]; const known = SCHOOLS.filter(s => c.skills[s]);
  if (!known.length) return '<p class="muted">' + esc(c.name) + ' knows no magic.</p>';
  if (!school || !c.skills[school]) { school = known[0]; if (c.quick && c.skills[SPELLS[c.quick].school]) school = SPELLS[c.quick].school; setSchool(school); }
  let h = '<div class="tabs">' + known.map(s => '<button class="btn sm' + (s === school ? ' on' : '') + '" data-a="school" data-v="' + s + '">' + iconHTML('book:' + s, 18) + SCHOOL_NAME[s] + '</button>').join('') + '</div>';
  const sk_ = c.skills[school]; h += '<p class="small muted" style="margin:0 0 6px">' + SKILLS[school].n + ' ' + sk_.l + ' (' + MASTERY[sk_.m] + ') · Spell points ' + c.sp + ' / ' + maxSP(c) + ' · Quick ' + (c.qwand && findWand(c, c.qwand) ? 'slot: <b>' + ITEMS[c.qwand].name : 'spell: <b>' + (c.quick ? SPELLS[c.quick].name : 'none')) + '</b></p><div class="list">';
  for (const s of SPELL_LIST) { if (s.school !== school) continue; const k = c.spells[s.id]; const cost = spellCost(c, s), afford = c.sp >= cost;
    h += '<div class="li' + (k ? '' : ' dis') + '" ' + (k ? 'data-d="cast" data-v="' + s.id + '"' : '') + ' data-tip="<h5>' + esc(s.name) + '</h5><p>' + esc(s.d) + '</p><p><i>' + MASTERY[spellRank(s)] + ' spell · ' + cost + ' spell points' + (cost < s.cost ? ' (' + s.cost + ' for one who has not passed its rank)' : '') + '</i></p>">' + iconHTML('book:' + school, 22) + '<div class="grow"><b>' + s.name + '</b> <span class="small muted">' + (k ? s.d : 'Not learned: needs ' + MASTERY[spellRank(s)]) + '</span></div><span class="r ' + (afford ? '' : 'no') + '">' + cost + ' sp</span>' +
      (k ? '<button class="btn sm gold" data-a="cast" data-v="' + s.id + '"' + (afford && canAct(c) ? '' : ' disabled') + '>Cast</button><button class="btn sm' + (c.quick === s.id ? ' on' : '') + '" data-a="quick" data-v="' + s.id + '" data-tip="Make this the quick spell (Q)">Q</button>' : '') + '</div>'; }
  return h + '</div>';
}
function openSpellbook(i) { const c = G.party.members[i]; if (!CLASSES[c.cls].sp) { const j = G.party.members.findIndex(x => CLASSES[x.cls].sp); if (j < 0) { log('No one in the party knows magic.', 'dim'); return; } i = j; } return openChar(i, 'spells'); }
// ---- journal ----
function openJournal() {
  let tab = 'active';
  const w = openWin({ title: 'Journal', cls: 'mid', key: 'j', acts: { tab: v => { tab = v; render(); } } });
  function render() {
    let h = '<div class="tabs">' + [['active', 'Quests'], ['done', 'Completed'], ['standing', 'Standing'], ['notes', 'Notes'], ['beasts', 'Bestiary'], ['log', 'Messages']].map(t => '<button class="btn sm' + (tab === t[0] ? ' on' : '') + '" data-a="tab" data-v="' + t[0] + '">' + t[1] + '</button>').join('') + '</div>';
    if (tab === 'active' || tab === 'done') {
      const want = tab === 'active' ? 1 : 2; let n = 0; h += '<div class="list">';
      for (const main of [1, 0]) for (const id in QUESTS) { const q = QUESTS[id]; if (questState(id) !== want || !!q.main !== !!main) continue; n++; const pr = want === 1 ? questProgress(id) : ''; const rdy = want === 1 && questReady(id);
        h += '<div class="li" style="cursor:default;align-items:flex-start"><div class="grow"><b class="' + (q.main ? 'q' : '') + '">' + q.name + '</b>' + (q.main ? ' <span class="small q">main quest</span>' : q.promoQ ? ' <span class="small ok">promotion</span>' : '') + '<br><span class="small">' + q.log + '</span>' + (rdy && !q.deliver ? '<br><span class="small ok">Done. Return to ' + NPCS[q.turnin || q.giver].name + '.</span>' : '') + '</div>' + (pr ? '<span class="r">' + pr + '</span>' : '') + '</div>'; }
      if (!n) h += '<p class="muted">' + (want === 1 ? 'No quests yet. Talk to people in town, and look for a gold mark over their heads.' : 'Nothing completed yet.') + '</p>'; h += '</div>';
    } else if (tab === 'standing') { h += standingHTML();   // reputation, guild rolls, fines and bans, hirelings and their share, the bank
    } else if (tab === 'notes') {
      h += '<h4>Waystones</h4>'; let any = false; for (let i = 1; i <= 9; i++) if (G.flags['ws_ws' + i]) { any = true; h += '<p class="verse" style="font-size:15px;margin:2px">' + WAYSTONE_LINES[i - 1] + '</p>'; } if (!any) h += '<p class="muted">None read yet.</p>';
      h += '<h4>Deeds</h4><div class="stat"><span>Foes slain</span><b>' + fmt(G.stats.kills) + '</b></div><div class="stat"><span>Steps walked</span><b>' + fmt(G.stats.steps) + '</b></div><div class="stat"><span>Days abroad</span><b>' + dayOf() + '</b></div><div class="stat"><span>Gold in the bank</span><b>' + fmt(G.party.bank) + '</b></div>';
      { const hs = honours(); h += '<h4>Honours</h4>' + (hs.length ? hs.map(t => '<p style="margin:2px 0">' + esc(t) + '</p>').join('') : '<p class="muted">None yet. Honours are earned by quests kept, great foes slain and ranks won.</p>') + '<div class="stat"><span>Score</span><b>' + fmt(partyScore()) + '</b></div><p class="small muted">The score counts experience earned, quests kept and great foes slain, less ten for every day abroad.</p>'; }
      h += '<h4>Towns visited</h4><p>' + (Object.keys(G.visited).map(t => TOWN_INFO[t].name).join(', ') || 'None') + '</p>';
      if (G.bounty) h += '<h4>Bounty</h4><p>' + MON[G.bounty.mon].name + ': ' + (G.bounty.done ? 'slain; claim ' + G.bounty.gold + ' gold at ' + TOWN_INFO[G.bounty.town].name : 'still at large') + '</p>';
    } else if (tab === 'beasts') {
      const ids = Object.keys(MON).filter(id => G.kills[id]).sort((a, b) => MON[a].lvl - MON[b].lvl);
      if (!ids.length) h += '<p class="muted">Nothing slain yet. Right-click a creature in the field to study it.</p>';
      h += '<div class="list">' + ids.map(id => { const d = MON[id]; const res = Object.keys(d.res).filter(k => d.res[k]).map(k => RES_NAME[k] + (d.res[k] >= 200 ? ' immune' : d.res[k] > 0 ? ' ' + d.res[k] + '%' : ' weak')).join(', ');
        return '<div class="li" style="cursor:default"><img class="icon" src="' + monURL(d) + '" style="width:32px;height:34px"><div class="grow"><b>' + d.name + '</b> <span class="small muted">level ' + d.lvl + ' \u00b7 ' + d.hp + ' hp \u00b7 armor ' + d.ac + ' \u00b7 ' + diceStr(d.dmg) + ' ' + RES_NAME[d.dtype] + (d.ranged ? ', ranged' : '') + (d.cast ? ', casts ' + RES_NAME[d.cast.elem] : '') + '</span>' + (res || d.fx ? '<br><span class="small">' + (res ? 'Resists: ' + res + '. ' : '') + (d.fx ? 'Touch: ' + [d.fx, d.fx2].filter(Boolean).map(f => ({ steal: 'steals gold', drain: 'drains magic', break: 'corrodes gear' }[f.eff] || CONDS[f.eff].n.toLowerCase())).join(', ') + '.' : '') + '</span>' : '') + '</div><span class="r">\u00d7' + G.kills[id] + '</span></div>'; }).join('') + '</div>';
    } else { h += '<div class="list small">' + (G.logHist || []).slice().reverse().map(l => '<div class="stat"><span>' + l[0] + '</span></div>').join('') + '</div>'; }
    w.set(h);
  }
  render();
}
// ---- map ----
function openMap() {
  let tab = 'area';
  const w = openWin({ title: 'Map', cls: 'mid', key: 'm', acts: { tab: v => { tab = v; render(); },
    note: () => { const f = $('mapnote'); if (f && addMapNote(f.value)) { sfx('click'); render(); } }, delnote: v => { mapNotes(G.map.id).splice(+v, 1); render(); } } });
  function render() {
    const m = G.map; let h = '<div class="tabs"><button class="btn sm' + (tab === 'area' ? ' on' : '') + '" data-a="tab" data-v="area">' + esc(m.name) + '</button><button class="btn sm' + (tab === 'world' ? ' on' : '') + '" data-a="tab" data-v="world">The Realm</button></div>';
    if (tab === 'area') h += '<canvas id="bigmap" style="width:100%;image-rendering:pixelated;background:#18141c;border:2px solid var(--ink)"></canvas><p class="small muted">Unexplored ground stays dark. Yellow marks are doors; cyan are people; white is your party. North is up.</p>' + notesHTML(m);
    else {
      h += '<div style="position:relative;height:340px;background:#18141c;border:2px solid var(--ink);overflow:hidden;font-size:15px;line-height:1">';
      const cur = m.outdoor ? m.id : DUNGEONS[m.id].out.map;
      for (const id in REGIONS) { const r = REGIONS[id]; const seen = !!G.mapState[id]; const x = 50 + (r.wx - r.wy) * 17, y = 3 + (r.wx + r.wy) * 20.5;
        h += '<div style="position:absolute;left:' + x + '%;top:' + y + '%;transform:translate(-50%,0);width:31%;max-width:170px;text-align:center;padding:3px 2px;border:2px solid ' + (id === cur ? 'var(--gold2)' : '#4a3f58') + ';background:' + (seen ? '#342c40' : '#221d2b') + ';color:' + (seen ? 'var(--parch3)' : '#8a8090') + '">' + r.name + '<br><span style="font-size:13px">' + (seen ? (r.towns && r.towns[0] ? r.towns[0].name : '') : 'unexplored') + ' \u00b7 ' + r.lvl + '+</span></div>'; }
      h += '</div><p class="small muted">Each land joins its neighbours along the diagonal roads. Walk off the edge of the map where a road leaves it, or pay a stable or dock for faster passage.</p>';
    }
    w.set(h);
    if (tab === 'area') {
      const SC = m.w <= 60 ? 6 : m.w <= 100 ? 4 : 2; const c = $('bigmap'), W = m.w + m.d, H = Math.ceil((m.w + m.d) / 2) + 2; c.width = W * SC; c.height = H * SC; const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
      const o = mkCanvas(W, H), ox = o.getContext('2d');
      for (let yy = 0; yy < m.d; yy++) for (let xx = 0; xx < m.w; xx++) { const i = yy * m.w + xx; if (!m.seen[i] || !m.t[i]) continue; let col = TILEDEF[m.t[i]].col; if (m.s[i]) col = m.outdoor ? '#d8c8a0' : '#3c3848'; else if (m.lb && m.lb[i]) col = '#c08040'; const e = m.ev[i]; if (e && e.type !== 'trap') col = '#fff275'; ox.fillStyle = col; ox.fillRect(xx - yy + m.d - 1, (xx + yy) >> 1, 2, 1); }
      x.drawImage(o, 0, 0, W * SC, H * SC);
      const pt = (xx, yy) => [(xx - yy + m.d) * SC, ((xx + yy) / 2) * SC + 1];
      x.font = '400 ' + Math.max(16, SC * 5) + 'px "Jersey 15", monospace'; x.textAlign = 'center'; x.lineWidth = 3; x.strokeStyle = '#18141c';
      const lab = (t, xx, yy, col) => { const p = pt(xx, yy); x.strokeText(t, p[0], p[1] - 6); x.fillStyle = col; x.fillText(t, p[0], p[1] - 6); };
      for (const ob of m.objs) { if (ob.gone || !m.seen[ob.y * m.w + ob.x]) continue; const p = pt(ob.x, ob.y); x.fillStyle = ob.npc ? '#8aebf1' : ob.k === 'chest' && !ob.open ? '#f4b41b' : ob.k === 'obelisk' ? '#ffffff' : null; if (x.fillStyle && (ob.npc || ob.k === 'chest' || ob.k === 'obelisk')) x.fillRect(p[0] - 2, p[1] - 2, 4, 4); }
      for (const ob of m.objs) { if (ob.gone || !m.seen[ob.y * m.w + ob.x]) continue; if (ob.k === 'obelisk') lab('Waystone', ob.x, ob.y, '#ffffff'); else if (ob.k === 'altar') lab('Altar', ob.x, ob.y, '#fff275'); else if (ob.k === 'stairs') lab('Way out', ob.x, ob.y, '#ffffff'); else if (ob.k === 'font' && !ob.used) lab('Font', ob.x, ob.y, '#8aebf1'); else if (ob.mapLab) lab(ob.mapLab, ob.x, ob.y, ob.dot || '#ffffff'); }
      for (const t of m.towns || []) if (m.seen[t.y * m.w + t.x]) lab(t.name, t.x, t.y - 8, '#ffd776');
      if (m.outdoor && m.open) for (const d of ['N', 'S', 'W', 'E']) if (m.open[d] && m.seen[m.gates[d][1] * m.w + m.gates[d][0]]) lab('to ' + regionNeighbor(REGIONS[m.id], d).name, clamp(m.gates[d][0], 6, m.w - 7), clamp(m.gates[d][1], 6, m.d - 7), '#b9c8ff');
      for (const k in m.ev) { const e = m.ev[k]; if (e.type === 'enter' && m.seen[k]) lab(DUNGEONS[e.id].name, k % m.w, (k / m.w) | 0, '#ff9a8a'); }
      mapNotes(m.id).forEach((n, k) => { const q = pt(n.x, n.y); x.fillStyle = '#18141c'; x.fillRect(q[0] - 4, q[1] - 4, 8, 8); x.fillStyle = '#e9a6f0'; x.fillRect(q[0] - 3, q[1] - 3, 6, 6); lab(String(k + 1), n.x, n.y, '#e9a6f0'); });
      const p = pt(G.party.x, G.party.y); x.fillStyle = '#18141c'; x.fillRect(p[0] - 4, p[1] - 4, 8, 8); x.fillStyle = '#fff'; x.fillRect(p[0] - 3, p[1] - 3, 6, 6);
    }
  }
  render();
}
// ---- rest ----
function openRest() {
  const P_ = G.party;
  if (anyHostileNear(12)) { log('You cannot rest with enemies near.', 'bad'); sfx('locked'); return; }
  const w = openWin({ title: 'Make camp', cls: 'small', body: '<div class="speech">' + timeStr() + '<br>Food: <b>' + P_.food + '</b>. A full rest uses 2 and restores everyone who is not diseased.</div><div class="list" style="margin-top:8px"><div class="li" data-a="r" data-v="8">Rest 8 hours</div><div class="li" data-a="r" data-v="dawn">Rest until dawn</div><div class="li" data-a="w" data-v="1">Wait 1 hour</div><div class="li" data-a="w" data-v="4">Wait 4 hours</div></div>',
    acts: { r: v => { let hrs = 8; if (v === 'dawn') { const h = hourOf(); hrs = Math.max(4, Math.round((h < 6 ? 6 - h : 30 - h))); } w.close(); restParty(hrs); RN.flash = 0.8; RN.flashCol = '#000'; }, w: v => { w.close(); advanceTime(+v * 60); for (const ch of P_.members) ch.rec = 0; log('You wait ' + v + ' hour' + (v > 1 ? 's' : '') + '.', 'dim'); uiDirty = true; } } });
}
// ---- system menu ----
function openMenu() {
  let tab = 'main';
  const w = openWin({ title: 'Embercrown', cls: 'small', acts: {
    tab: v => { tab = v; render(); }, resume: () => w.close(),
    save: v => { saveGame(+v); render(); }, load: v => { const s = +v; confirmBox('Load this save? Unsaved progress will be lost.', () => { closeAllWins(); loadGame(s); }); },
    opt: v => { if (v === 'sfx') G.opts.sfx = G.opts.sfx ? 0 : 1; else if (v === 'music') { G.opts.music = G.opts.music ? 0 : 1; musicFor(G.map); } else if (v === 'diff') G.opts.diff = (G.opts.diff + 1) % 3; else if (v === 'autotb') G.opts.autoTB = G.opts.autoTB ? 0 : 1; else if (v === 'fs') { goFullscreen(); } else if (v === 'zin') { RN.userZoom++; resizeView(); } else if (v === 'zout') { RN.userZoom--; resizeView(); } saveOpts(); render(); },
    unstuck: () => { if (anyHostileNear(10)) { log('Not while enemies are near.', 'bad'); sfx('locked'); return; } const t = G.party.lastTown || 'millhaven'; confirmBox('Leave this place and walk back to <b>' + TOWN_INFO[t].name + '</b>? A day will pass.', () => { closeAllWins(); advanceTime(1440); const reg = TOWN_INFO[t].region, tw = REGIONS[reg].towns[0]; enterMap(reg, tw.x, tw.y + 2); log('After a long walk, you are back in ' + TOWN_INFO[t].name + '.', 'note'); }); },
    quit: () => confirmBox('Return to the title screen? Unsaved progress will be lost.', () => { closeAllWins(); showTitle(); }),
  } });
  function render() {
    let h = '';
    if (tab === 'main') h = '<div class="list"><div class="li" data-a="resume">Resume</div><div class="li" data-a="tab" data-v="save">Save game</div><div class="li" data-a="tab" data-v="load">Load game</div><div class="li" data-a="tab" data-v="opts">Options</div><div class="li" data-a="tab" data-v="help">How to play</div><div class="li" data-a="unstuck">Stuck? Walk back to town<span class="r small">costs a day</span></div><div class="li" data-a="quit">Quit to title</div></div>';
    else if (tab === 'save' || tab === 'load') { h = '<div class="list">'; for (let s = 0; s < 4; s++) { const info = saveInfo(s); if (tab === 'save' && s === 0) continue; h += '<div class="li' + (tab === 'load' && !info ? ' dis' : '') + '" ' + (tab === 'save' || info ? 'data-a="' + tab + '" data-v="' + s + '"' : '') + '><div class="grow"><b>' + (s === 0 ? 'Autosave' : 'Slot ' + s) + '</b><br><span class="small">' + (info ? esc(info) : 'empty') + '</span></div></div>'; } h += '</div><div class="row" style="margin-top:8px"><button class="btn sm" data-a="tab" data-v="main">Back</button></div>'; }
    else if (tab === 'opts') h = '<div class="list"><div class="li" data-a="opt" data-v="sfx">Sound effects<span class="r">' + (G.opts.sfx ? 'On' : 'Off') + '</span></div><div class="li" data-a="opt" data-v="music">Music<span class="r">' + (G.opts.music ? 'On' : 'Off') + '</span></div><div class="li" data-a="opt" data-v="diff">Difficulty<span class="r">' + ['Gentle', 'Standard', 'Harsh'][G.opts.diff] + '</span></div><div class="li" data-a="opt" data-v="autotb">Enter turn-based when hit<span class="r">' + (G.opts.autoTB ? 'On' : 'Off') + '</span></div>' + (canFullscreen() ? '<div class="li" data-a="opt" data-v="fs">Fullscreen<span class="r">' + (document.fullscreenElement || document.webkitFullscreenElement ? 'On' : 'Off') + '</span></div>' : '') + '<div class="li" style="cursor:default">Zoom<span class="r"><button class="btn sm" data-a="opt" data-v="zout">−</button> <button class="btn sm" data-a="opt" data-v="zin">+</button></span></div></div><div class="row" style="margin-top:8px"><button class="btn sm" data-a="tab" data-v="main">Back</button></div>';
    else h = helpHTML() + '<div class="row" style="margin-top:8px"><button class="btn sm" data-a="tab" data-v="main">Back</button></div>';
    w.set(h);
  }
  render();
}
function helpHTML() {
  return '<div class="small" style="line-height:1.45">' + (IS_TOUCH ? '<p><b>Touch.</b> Tap the ground to walk there, or steer with the stick. Tap a door, person, chest or bush to use it. Tap a monster to attack it; hold <b>Attack</b> to keep fighting. <b>Quick</b> casts a quick spell, <b>Cast</b> opens the spellbook, <b>Target</b> picks the next foe, <b>Use</b> works whatever is beside you, <b>Turns</b> stops the clock. Long-press a monster to study it, long-press anything else for its description.</p>' : '') + '<p><b>Move.</b> Click the ground, or <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> / arrows. Walk into doors, people and chests to use them.</p><p><b>Fight.</b> <kbd>Space</kbd> or <kbd>F</kbd> attacks with whoever is ready (hold it down). Click a monster to target it. Heroes next to a foe swing; others shoot if they carry a bow. <kbd>Q</kbd> casts the quick spell, <kbd>C</kbd> opens the spellbook, <kbd>Tab</kbd> changes target.</p><p><b>Turn-based.</b> <kbd>Enter</kbd> stops the clock. Time only moves when you act or step. <kbd>Space</kbd> with no target passes the turn.</p><p><b>Party.</b> <kbd>1</kbd>–<kbd>4</kbd> select a hero (click the portrait again for the sheet). <kbd>I</kbd> inventory, <kbd>B</kbd> spells, <kbd>J</kbd> journal, <kbd>M</kbd> map, <kbd>R</kbd> rest, <kbd>E</kbd> use what is next to you.</p><p><b>Grow.</b> Earn experience, then pay a training yard to gain the level. Spend skill points on the Skills tab. Teachers in towns grant Expert and Master rank. Promotion quests unlock the best of each class.</p><p><b>Survive.</b> Temples heal and raise the dead, taverns sell food and beds, banks keep gold safe if the whole party falls.</p><p><b>Towns.</b> Shops, guilds, banks and halls keep hours and close at night; temples never close, and a tavern always has a bed. A guild of magic sells its books to members only. Coaches and ships leave on set days of the week. Your standing with people (Journal, Standing) moves prices up or down.</p></div>';
}
