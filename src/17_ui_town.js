// ===== Towns: buildings, shops, services, dialogue, chests =====
const KIND_LABEL = { weapon: 'Weaponsmith', armor: 'Armourer', magic: 'Alchemist', general: 'General store', guild: 'Guild of magic', temple: 'Temple', training: 'Training yard', tavern: 'Tavern', bank: 'Bank', stable: 'Stables', dock: 'Docks', townhall: 'Town hall', house: 'Residence', castle: 'Keep' };
const KIND_SKILLS = { weapon: ['sword', 'axe', 'spear', 'bow', 'dagger', 'mace', 'staff'], armor: ['shield', 'leather', 'chain', 'plate'], magic: ['identify', 'meditation'], general: ['repair', 'perception', 'disarm', 'merchant'], training: ['bodybuilding'], guild: ['learning'] };
const KEEPER_LOOK = { weapon: [0, 20], armor: [0, 200], magic: [6, 300], general: [2, 40], guild: [6, 260], temple: [6, 50], training: [0, 0], tavern: [2, 330], bank: [4, 130], stable: [4, 30], dock: [4, 200], townhall: [2, 100], house: [2, 60], castle: [0, 48] };
function skillCost(id) { const c = SKILLS[id].cat; return c === 'magic' ? 250 : c === 'misc' ? 150 : 100; }
function shopStock(b) {
  const day = dayOf(); let st = G.shops[b.id];
  if (st && day - st.day < 7) return st.items;
  const L = b.lvl, items = []; const add = (k, n, tl) => { for (let i = 0; i < n; i++) { const it = genItem(tl || L, k); it.idf = 1; items.push(it); } };
  if (b.kind === 'weapon') { for (const t of Object.keys(WTYPES)) items.push(mkItem(t + clamp(L - 1, 0, 5))); add('weapon', 6); if (L > 1) add('weapon', 2, L - 1); }
  else if (b.kind === 'armor') { for (const t of Object.keys(ATYPES)) items.push(mkItem(t + clamp(L - 1, 0, 5))); add('armor', 5); }
  else if (b.kind === 'magic') { for (const p of ['pot_red', 'pot_red', 'pot_red', 'pot_blue', 'pot_blue', 'pot_yellow']) items.push(mkItem(p, { p: 8 + L * 5 })); if (L >= 3) { items.push(mkItem('pot_orange', { p: 20 })); items.push(mkItem('pot_purple', { p: 10 + L * 4 })); } if (L >= 5) items.push(mkItem('pot_white', { p: 20 })); add('acc', 3); add('scroll', 4); items.push(mkItem('bottle'), mkItem('bottle'), mkItem('bottle'), mkItem('herb_blue'), mkItem('herb_yellow'));
    for (let i = 0; i < (L >= 4 ? 3 : 2); i++) { const wd = genWand(L); wd.c = ITEMS[wd.id].wand.max; wd.idf = 1; items.push(wd); } }   // wands are sold full; the ones found in the wild are part spent
  else if (b.kind === 'general') { for (let i = 0; i < 4; i++) items.push(mkItem('bottle')); items.push(mkItem('herb_yellow'), mkItem('pot_red', { p: 8 + L * 3 }), mkItem('pot_red', { p: 8 + L * 3 })); add('weapon', 2, Math.max(1, L - 1)); add('armor', 3, Math.max(1, L - 1)); add('scroll', 2); add('gem', 1); }
  G.shops[b.id] = { day, items }; return items;
}
function openBuilding(id) {
  const b = BUILDINGS[id], P_ = G.party; if (!b) return;
  if (b.town) { P_.lastTown = b.town; G.visited[b.town] = 1; }
  if ((b.kind === 'house') && b.npcs && b.npcs.length === 1) { openDialog(b.npcs[0], { place: b.name }); return; }
  // hours, bans and a bad name are settled at the door. A tavern past closing still lets rooms, so its window opens with the taproom shut.
  const taproomShut = b.kind === 'tavern' && !bldOpen(b);
  if (!bldOpen(b) && !taproomShut) { closedBox(b); return; }
  if (soc().bans[id] > dayOf()) { bannedBox(b); return; }
  if (REFUSES_NOTORIOUS[b.kind] && notorious()) { shunnedBox(b); return; }
  const member = () => b.kind !== 'guild' || isMember(b.id);
  let tab = 'main', who = P_.sel, sel = null, msg = '', lastPick = { k: '', t: 0 };
  const look = KEEPER_LOOK[b.kind] || [2, 0];
  const w = openWin({ title: esc(b.name), sub: KIND_LABEL[b.kind] + (bldHours(b) ? ' · open ' + hoursText(b) : ' · never closed'), acts: {}, onClose: () => { if (typeof autosave === 'function') autosave(); } });
  const say = t => { msg = t; };
  const greet = { weapon: 'Honest steel, forged with care. Look as long as you like.', armor: 'Good armour brings people home. Let me fit you well.', magic: 'Welcome. Every draught here is brewed with care.', general: 'Welcome, travellers. Take what the road asks of you.', guild: 'Welcome, seekers. What we have learned, we will teach.', temple: 'Be welcome. Who among you needs tending?', training: 'Show me what the road has taught you.', tavern: 'Come in and rest. Food, a bed, or the news?', bank: 'What you entrust to us, we keep safe. You have my word.', stable: 'Where are you bound? Each coach keeps to its days, and the board shows them.', dock: 'She is a sound ship with a steady crew, and she sails on her days. Where are you bound?', townhall: 'Welcome to the hall. How may we help you?', castle: 'You stand in Highspire Keep.' }[b.kind] || 'Welcome.';
  const greetNow = () => taproomShut ? 'The taproom is shut until ' + fmtHour(HOURS.tavern[0]) + ' and the house is asleep. I am the night porter. I can let you a room.'
    : b.kind === 'guild' && !member() ? 'Welcome. Our books and our teaching are for those entered on the roll of this hall. You may join today.' : greet;
  function tabs() {
    const t = [];
    if (['weapon', 'armor', 'magic', 'general'].includes(b.kind)) t.push(['buy', 'Buy'], ['sell', 'Sell'], ['ident', 'Identify'], ['repair', 'Repair']);
    if (b.kind === 'guild') t.push(['books', 'Spell books']);
    if (b.kind === 'temple') t.push(['heal', 'Healing'], ['donate', 'Donate']);
    if (b.kind === 'training') t.push(['train', 'Train']);
    if (KIND_SKILLS[b.kind] || b.kind === 'guild') t.push(['learn', 'Learn skills']);
    if (b.teach || b.teach2) t.push(['teach', 'Mastery']);
    if (b.kind === 'tavern') { if (taproomShut) return [['room', 'Room']]; t.push(['board', 'Food & drink'], ['room', 'Room'], ['rumor', 'Talk'], ['hire', 'Hirelings']); }
    if (b.kind === 'bank') t.push(['bank', 'Accounts']);
    if (b.routes) t.push(['travel', 'Travel']);
    if (b.kind === 'townhall') t.push(['bounty', 'Bounties']);
    for (const n of b.npcs || []) t.push(['npc:' + n, NPCS[n].name + (npcMark({ npc: n }) ? ' <b class="q">' + npcMark({ npc: n }) + '</b>' : '')]);
    if (b.kind === 'townhall' || b.kind === 'castle') { const owed = soc().fines[bldTown(b)] || 0; t.push(['fines', 'Fines' + (owed ? ' <b class="no">' + fmt(owed) + '</b>' : '')]); }
    return t;
  }
  function render() {
    const ts = tabs(); if (tab === 'main') tab = ts[0] ? ts[0][0] : 'main';
    w.hx.innerHTML = goldLine() + charSel(who);
    const c = P_.members[who];
    let h = '<div class="row" style="align-items:flex-start;margin-bottom:8px;flex-wrap:nowrap"><img class="bigspr" src="' + spriteURL(look[0], [{ only: [185, 260], set: look[1], s: 0.8 }]) + '" alt=""><div class="grow"><b>' + esc(b.keeper) + '</b><div class="speech">' + (msg || greetNow()) + '</div></div></div>';
    h += '<div class="tabs">' + ts.map(t => '<button class="btn sm' + (tab === t[0] ? ' on' : '') + '" data-a="tab" data-v="' + t[0] + '">' + t[1] + '</button>').join('') + '</div>';
    if (tab === 'buy') {
      const items = shopStock(b); h += '<div class="two"><div class="list" style="max-height:300px;overflow:auto">' + items.map((it, k) => '<div class="li' + (sel === k ? ' sel' : '') + (P_.gold < buyPrice(it) ? ' dis' : '') + '" data-a="pick" data-v="' + k + '" data-tip="' + itemTip(it, buyPrice(it) + ' gold') + '">' + iconHTML(itemIcon(it), 26) + '<span class="grow">' + esc(itemName(it)) + '</span><span class="r">' + fmt(buyPrice(it)) + '</span></div>').join('') + '</div><div class="detail" style="height:auto;min-height:176px">';
      const it = items[sel]; if (it) { const why = ITEMS[it.id].slot ? canEquip(c, it) : null; const cur = ITEMS[it.id].slot ? c.eq[slotFor(c, it)] : null; h += '<h5>' + iconHTML(itemIcon(it), 24) + ' ' + esc(itemName(it)) + '</h5>' + itemLines(it).map(l => '<p>' + l + '</p>').join('') + (why ? '<p class="no">' + esc(why) + '</p>' : ITEMS[it.id].slot ? '<p class="ok">' + esc(c.name) + ' can use this.' + (cur ? ' <span class="muted">Wearing: ' + esc(itemName(cur)) + (ITEMS[cur.id].dmg ? ' (' + diceStr(ITEMS[cur.id].dmg) + ')' : ITEMS[cur.id].ac ? ' (armor +' + ITEMS[cur.id].ac + ')' : '') + '</span>' : '') + '</p>' : '') + '<div class="row" style="margin-top:6px"><button class="btn gold" data-a="buy"' + (P_.gold < buyPrice(it) ? ' disabled' : '') + '>Buy for ' + esc(c.name) + ': ' + fmt(buyPrice(it)) + '</button><button class="btn sm" data-a="steal"' + (canAct(c) ? '' : ' disabled') + ' data-tip="' + esc('<h5>Steal</h5><p>' + esc(c.name) + ' tries to take this unseen. The chance rests on Disarm Trap, Luck and Speed, and falls with the worth of the thing and with every theft here this week.</p><p>If caught: a fine to pay at the town hall, seven days barred from this shop, and a loss of standing.</p>') + '">Steal: ' + stealChance(c, it, b) + '% chance</button></div>'; } else h += '<p class="muted">Choose something from the shelves. It goes into ' + esc(c.name) + '\u2019s pack; choose another hero with the portraits above. Stock changes weekly.</p>';
      h += '</div></div>';
    } else if (tab === 'ident' || tab === 'repair') {
      const rows = []; P_.members.forEach((m, mi) => { m.inv.forEach((it, k) => { if (it && (tab === 'ident' ? !it.idf : it.brk)) rows.push([mi, 'i', k, it]); }); for (const sl of EQ_SLOTS) { const it = m.eq[sl]; if (it && (tab === 'ident' ? !it.idf : it.brk)) rows.push([mi, 'e', sl, it]); } });
      h += '<div class="list">' + rows.map(r => { const cost = tab === 'ident' ? identCost(r[3]) : repairCost(r[3]); return '<div class="li" style="cursor:default" data-tip="' + itemTip(r[3]) + '">' + iconHTML(itemIcon(r[3]), 26) + '<span class="grow">' + esc(itemName(r[3])) + ' <span class="small muted">' + esc(P_.members[r[0]].name) + (r[1] === 'e' ? ', worn' : '') + '</span></span><span class="r">' + cost + '</span><button class="btn sm gold" data-a="' + tab + '" data-v="' + r[0] + '|' + r[1] + '|' + r[2] + '"' + (P_.gold < cost ? ' disabled' : '') + '>' + (tab === 'ident' ? 'Identify' : 'Repair') + '</button></div>'; }).join('') + '</div>';
      if (!rows.length) h += '<p class="muted">' + (tab === 'ident' ? 'Nobody is carrying anything unidentified.' : 'Nothing in the party needs mending.') + '</p>';
    } else if (tab === 'sell') {
      h += '<div class="two"><div><div class="slots">' + c.inv.map((it, k) => slotHTML(it, 'pick', k, sel === k, null, it ? 'Sells for ' + sellPrice(it) : null)).join('') + '</div></div><div class="detail">';
      const it = c.inv[sel];
      if (it) { h += '<h5>' + iconHTML(itemIcon(it), 24) + ' ' + esc(itemName(it)) + '</h5>' + itemLines(it).map(l => '<p>' + l + '</p>').join('') + '<div class="row" style="margin-top:6px">' + (ITEMS[it.id].kind === 'quest' ? '<span class="muted">That is not mine to buy. Keep it safe.</span>' : '<button class="btn gold" data-a="sell">Sell for ' + fmt(sellPrice(it)) + '</button>') + '</div>'; }
      else h += '<p class="muted">Choose an item from ' + esc(c.name) + '\u2019s pack. Double-click sells at once.</p>';
      h += '</div></div>';
    } else if (tab === 'books') {
      h += joinHTML() + '<div class="list">'; for (const s of SPELL_LIST) { if (!b.schools.includes(s.school) || s.lv > b.max) continue; const it = mkItem('book_' + s.id), pr = buyPrice(it), why = canLearnSpell(c, s);
        h += '<div class="li' + (why ? ' dis' : '') + '" data-tip="<h5>' + esc(s.name) + '</h5><p>' + esc(s.d) + '</p><p><i>' + SCHOOL_NAME[s.school] + ' · ' + MASTERY[spellRank(s)] + ' · ' + s.cost + ' sp</i></p>">' + iconHTML('book:' + s.school, 22) + '<div class="grow"><b>' + s.name + '</b> <span class="small muted">' + SCHOOL_NAME[s.school] + ' ' + s.lv + (why ? ' · ' + esc(c.name) + ': ' + why : '') + '</span></div><span class="r">' + fmt(pr) + '</span><button class="btn sm gold" data-a="book" data-v="' + s.id + '"' + (P_.gold < pr || why || !member() ? ' disabled' : '') + '>Teach ' + esc(c.name) + '</button></div>'; }
      h += '</div>';
    } else if (tab === 'learn') {
      const list = (KIND_SKILLS[b.kind] || []).concat(b.schools || []); h += joinHTML() + '<div class="list">';
      for (const id of list) { const why = canLearnSkill(c, id), pr = skillCost(id); h += '<div class="li' + (why ? ' dis' : '') + '" data-tip="<h5>' + SKILLS[id].n + '</h5><p>' + esc(SKILLS[id].d) + '</p>"><div class="grow"><b>' + SKILLS[id].n + '</b> <span class="small muted">' + (why ? esc(why) : esc(c.name) + ' may reach ' + MASTERY[skillCap(c.cls, id)]) + '</span></div><span class="r">' + pr + '</span><button class="btn sm gold" data-a="learn" data-v="' + id + '"' + (why || P_.gold < pr || !member() ? ' disabled' : '') + '>Teach ' + esc(c.name) + '</button></div>'; }
      h += '</div><p class="small muted">Lessons here teach the basics. ' + teachersFor(list) + '</p>';
    } else if (tab === 'teach') h += joinHTML() + teachHTML([b.teach2, b.teach].filter(Boolean), who, b.kind === 'guild' ? b.id : null);
    else if (tab === 'heal') {
      h += '<div class="list">'; P_.members.forEach((m, k) => { const cost = healCost(m); h += '<div class="li" style="cursor:default"><img class="icon" src="' + heroPortrait(m) + '" style="width:28px;height:28px"><div class="grow"><b>' + esc(m.name) + '</b> <span class="small muted">' + (templeParts(m).map((p, i, all) => esc(p[0]) + (all.length > 1 ? ' ' + fmt(p[1]) : '')).join(' · ') || 'In good health') + '</span></div><span class="r">' + (cost ? fmt(cost) : '') + '</span><button class="btn sm gold" data-a="heal" data-v="' + k + '"' + (!cost || P_.gold < cost ? ' disabled' : '') + '>Restore</button></div>'; });
      h += '</div><p class="small muted">Each service has its price, and the price grows with the level of the one tended. Wounds cost least; then afflictions; madness and petrification more; raising the dead more again; and the remaking of an eradicated body is the greatest rite and the dearest. One payment restores a companion wholly. ' + (repValue() ? 'The party is ' + repText() + ', so the temple asks ' + pctText(repTempleK()) + '.' : 'A good name lowers these charges, and a bad one raises them.') + '</p>';
    } else if (tab === 'donate') { const d = donateCost(), given = soc().giftDay === dayOf(); h += '<p>A gift of <b>' + d + ' gold</b> brings the temple’s blessing on your arms until tomorrow.</p><p class="small">' + (given ? 'Your gift today has been noted. A further gift renews the blessing, but your standing rises only once a day.' : 'The first gift of each day also raises the party’s standing by 2. It is now ' + repText() + '.') + '</p><button class="btn gold" data-a="donate"' + (P_.gold < d ? ' disabled' : '') + '>Donate ' + d + '</button>'; }
    else if (tab === 'train') {
      h += '<div class="list">'; P_.members.forEach((m, k) => { const can = canTrain(m), cost = trainCost(m), cap = b.cap && m.level >= b.cap; h += '<div class="li" style="cursor:default"><img class="icon" src="' + heroPortrait(m) + '" style="width:28px;height:28px"><div class="grow"><b>' + esc(m.name) + '</b> <span class="small muted">Level ' + m.level + ' · ' + (cap ? 'beyond what this yard can teach' : can ? 'ready for level ' + (m.level + 1) : fmt(xpForLevel(m.level + 1) - m.xp) + ' experience to go') + '</span></div><span class="r">' + (can && !cap ? fmt(cost) : '') + '</span><button class="btn sm gold" data-a="train" data-v="' + k + '"' + (!can || cap || P_.gold < cost ? ' disabled' : '') + '>Train</button></div>'; });
      h += '</div><p class="small muted">Each level brings hit points, spell points and skill points, and takes two hours of drill.' + (b.cap ? ' This yard trains up to level ' + b.cap + '.' : '') + '</p>';
    } else if (tab === 'room') { const rc = roomCost(b); h += '<div class="list"><div class="li" data-a="room"><div class="grow"><b>A room for the night</b> <span class="small muted">Sleep until dawn, fully restored, and sleep off any drink. You will wake here if the party falls.</span></div><span class="r">' + rc + '</span></div></div>' + (taproomShut ? '<p class="small muted">Food, drink, talk and hirelings wait until the taproom opens at ' + fmtHour(HOURS.tavern[0]) + '.</p>' : '<p class="small muted">The taproom keeps its hours, but a bed can be had at any time of night.</p>'); }
    else if (tab === 'board') { const rc = roomCost(b), fc = foodCost(b), fed = soc().fedDay === dayOf(); h += '<div class="list">' +
      '<div class="li' + (isDown(c) ? ' dis' : '') + '" data-a="ale"><div class="grow"><b>A mug of ale for ' + esc(c.name) + '</b> <span class="small muted">' + (isDown(c) ? esc(c.name) + ' is in no state to drink.' : c.cond.drunk ? esc(c.name) + ' is drunk already. Another mug makes it last longer.' : 'Makes the drinker Drunk for three hours: Accuracy, Speed, Intellect and Spirit fall by a fifth, and fear cannot take hold. Sleep ends it.') + '</span></div><span class="r">' + aleCost() + '</span></div>' +
      '<div class="li' + (fed ? ' dis' : '') + '" data-a="meal"><div class="grow"><b>A hot meal for the party</b> <span class="small muted">' + (fed ? 'You have eaten here today. Your next rest today uses no rations.' : 'The weak recover, everyone regains a fifth of their health, and your next rest today uses no rations.') + '</span></div><span class="r">' + (fed ? 'eaten' : mealCost()) + '</span></div><div class="li" data-a="food"><div class="grow"><b>Trail rations</b> <span class="small muted">Fill your packs to 14 food (you have ' + P_.food + ').</span></div><span class="r">' + (P_.food >= 14 ? 'full' : (14 - P_.food) * fc) + '</span></div><div class="li" data-a="feast"><div class="grow"><b>A proper feast</b> <span class="small muted">Well Fed: +3 to every attribute for a day.</span></div><span class="r">' + rc * 4 + '</span></div></div>'; }
    else if (tab === 'hire') {
      const ids = Object.keys(HIRELINGS), R = mulberry32(hashStr(b.id)), offer = shuffle(ids.slice(), R).slice(0, 4); const mine = P_.hires || [];
      h += '<p class="small muted" style="margin:0 0 6px">Up to two hirelings may travel with you. Each asks a fee now and a fifth of it every week, and keeps a share of all the gold you find or are paid in reward.' + (mine.length ? ' Those with you now take <b>' + hireShare() + '%</b> together.' : '') + (notorious() ? ' <span class="no">No one here will join a Notorious party.</span>' : '') + '</p><div class="list">';
      for (const id of mine) { const H = HIRELINGS[id]; h += '<div class="li" style="cursor:default"><img class="icon" src="' + spriteURL(H.row, [{ only: [185, 260], set: H.hue, s: 0.8 }]) + '" style="width:32px;height:34px"><div class="grow"><b>' + H.n + '</b> <span class="small ok">with you</span><br><span class="small">' + H.d + ' <span class="muted">Wage ' + Math.round(H.fee / 5) + ' a week, and ' + H.cut + '% of gold found.</span></span></div><button class="btn sm" data-a="fire" data-v="' + id + '">Dismiss</button></div>'; }
      for (const id of offer) { if (mine.includes(id)) continue; const H = HIRELINGS[id]; h += '<div class="li" style="cursor:default"><img class="icon" src="' + spriteURL(H.row, [{ only: [185, 260], set: H.hue, s: 0.8 }]) + '" style="width:32px;height:34px"><div class="grow"><b>' + H.n + '</b><br><span class="small">' + H.d + ' <span class="muted">Fee ' + H.fee + ', then ' + Math.round(H.fee / 5) + ' a week, and ' + H.cut + '% of gold found.</span></span></div><span class="r">' + H.fee + '</span><button class="btn sm gold" data-a="hire" data-v="' + id + '"' + (mine.length >= 2 || P_.gold < H.fee || notorious() ? ' disabled' : '') + '>Hire</button></div>'; }
      h += '</div>';
    }
    else if (tab === 'rumor') h += '<div class="list"><div class="li" data-a="rumor"><div class="grow"><b>Buy a round and listen</b> <span class="small muted">The talk of the taproom: where the dangers lie, who teaches what, and how the towns are run.</span></div><span class="r">5</span></div></div>';
    else if (tab === 'bank') h += '<p>On account: <b>' + fmt(P_.bank) + ' gold</b>. In hand: <b>' + fmt(P_.gold) + '</b>.</p><div class="row"><span>Deposit</span>' + [100, 1000, 'all'].map(v => '<button class="btn sm" data-a="dep" data-v="' + v + '">' + v + '</button>').join('') + '</div><div class="row" style="margin-top:6px"><span>Withdraw</span>' + [100, 1000, 'all'].map(v => '<button class="btn sm" data-a="wd" data-v="' + v + '">' + v + '</button>').join('') + '</div><p class="small muted">Gold in the bank is safe even if the whole party is struck down. It earns interest: <b>' + BANK_RATE + ' gold in every hundred</b>, added to the account each ' + DAYS[0] + '. ' + (P_.bank >= 100 ? 'At this balance the next ' + DAYS[0] + ' brings ' + fmt(Math.floor(P_.bank * BANK_RATE / 100)) + ' gold, in ' + (7 - dayOf() % 7) + ' day' + (7 - dayOf() % 7 > 1 ? 's' : '') + '.' : 'A balance under 100 earns nothing.') + '</p>';
    else if (tab === 'travel') h += travelHTML(b);
    else if (tab === 'fines') h += finesHTML(b);
    else if (tab === 'bounty') { ensureBounty(b); const bo = G.bounty; h += '<p>This month the ' + (b.kind === 'townhall' ? 'hall' : 'crown') + ' pays <b>' + bo.gold + ' gold</b> for proof of a slain <b>' + MON[bo.mon].name + '</b>.</p>' + (bo.claimed ? '<p class="muted">Bounty paid. Come back next month.</p>' : bo.done ? '<button class="btn gold" data-a="claim">Claim ' + bo.gold + ' gold</button>' : '<p class="muted">Not yet slain.</p>'); }
    w.set(h);
  }
  const identCost = it => Math.round((15 + itemLevel(it) * 12) * priceMult(false) / 1.6), repairCost = it => Math.max(5, Math.round(itemValue(it) * 0.15));
  const healCost = m => templeCost(m);   // service by service, and by the party's standing: see templeParts
  const joinHTML = () => { if (b.kind !== 'guild' || member()) return ''; const fee = guildFee(b); return '<div class="list" style="margin-bottom:8px"><div class="li" style="cursor:default"><div class="grow"><b>Membership of ' + esc(b.name) + '</b> <span class="small muted">Paid once, and entered on the roll for good. Only members may buy this hall’s spell books, learn its skills or take its teaching. Each guild keeps its own roll.</span></div><span class="r">' + fmt(fee) + '</span><button class="btn sm gold" data-a="join"' + (P_.gold < fee ? ' disabled' : '') + '>Join</button></div></div>'; };
  const aleCost = () => 2 + Math.floor(townLvl() / 4), mealCost = () => 4 + townLvl();
  const donateCost = () => 20 + Math.round(P_.members.reduce((a, m) => a + m.level, 0) * 5);
  const townLvl = () => townLevel(b), roomCost = () => 6 + townLvl() * 2, foodCost = () => 2 + Math.floor(townLvl() / 6);
  Object.assign(w.acts, {
    tab: v => { if (v.startsWith('npc:')) { openDialog(v.slice(4), { place: b.name }); return; } tab = v; sel = null; msg = ''; render(); },
    who: v => { who = +v; P_.sel = who; if (tab !== 'buy') sel = null; render(); }, pick: v => { const now = performance.now(); const dbl = lastPick.k === v && now - lastPick.t < 450; lastPick = { k: v, t: now }; sel = +v; if (dbl) { if (tab === 'buy') w.acts.buy(); else if (tab === 'sell') w.acts.sell(); return; } render(); },
    pick2: () => {},
    buy: () => { const items = shopStock(b), it = items[sel]; if (!it) return; const c = P_.members[who]; if (c.inv.indexOf(null) < 0) { say('That pack is full.'); render(); return; } if (!pay(buyPrice(it))) return; putInv(c, it); items.splice(sel, 1); sel = null; say('May it serve you well.'); render(); },
    sell: () => { const c = P_.members[who], it = c.inv[sel]; if (!it || ITEMS[it.id].kind === 'quest') return; P_.gold += sellPrice(it); c.inv[sel] = null; it.idf = 1; shopStock(b).push(it); sel = null; sfx('coin'); say('Thank you. That is a fair trade.'); render(); },
    ident: v => { const [mi, src, k] = v.split('|'); const m = P_.members[+mi]; const it = src === 'i' ? m.inv[+k] : m.eq[k]; if (it && !it.idf && pay(identCost(it))) { it.idf = 1; dirty(m); say('It is: <b>' + esc(itemName(it)) + '</b>.'); render(); } },
    repair: v => { const [mi, src, k] = v.split('|'); const m = P_.members[+mi]; const it = src === 'i' ? m.inv[+k] : m.eq[k]; if (it && it.brk && pay(repairCost(it))) { it.brk = 0; dirty(m); say('It is mended and sound again.'); render(); } },
    steal: () => {
      const items = shopStock(b), it = items[sel], c = P_.members[who]; if (!it || !canAct(c)) return;
      if (c.inv.indexOf(null) < 0) { say('That pack is full.'); render(); return; }
      const hall = hallOf(bldTown(b)), k = sel;
      confirmBox('Have <b>' + esc(c.name) + '</b> steal the <b>' + esc(itemName(it)) + '</b>?<br><br>Chance to take it unseen: <b>' + stealChance(c, it, b) + '%</b> (Disarm Trap, Luck and Speed against the worth of the thing).<br>If caught: ' + (hall ? 'a fine of about <b>' + fmt(Math.max(40, Math.round(buyPrice(it) * 1.5))) + ' gold</b>, payable at ' + esc(hall.name) + '; seven days barred from this shop;' : 'four weeks barred from this shop;') + ' and the party’s standing falls by 8.', () => {
        if (shopStock(b)[k] !== it) return; const r = trySteal(who, it, b);
        if (r.ok) { putInv(c, it); items.splice(k, 1); sel = null; sfx('pick'); log(c.name + ' steals the ' + itemName(it) + ' unseen.', 'note'); say('Is there anything I can find for you?'); render(); return; }
        closeAllWins(); sfx('locked');
        msgBox('Caught', esc(b.keeper) + ' seizes ' + esc(c.name) + '’s wrist before the ' + esc(itemName(it)) + ' is clear of the shelf, and calls for the watch.<br><br>' + (r.fine ? 'You are fined <b>' + fmt(r.fine) + ' gold</b>, to be paid at <b>' + esc(r.hall.name) + '</b>. ' : '') + esc(b.name) + ' will not serve you for <b>' + r.days + ' days</b>' + (r.fine ? ', or until the fine is paid' : '') + '. The party is now <b>' + repText() + '</b>.' + (r.fine ? '<br><br><small>An unpaid fine grows by a tenth each week and costs you standing each week it stands.</small>' : ''));
      });
    },
    join: () => { if (b.kind !== 'guild' || member()) return; const fee = guildFee(b); if (!pay(fee)) return; joinGuild(b); sfx('levelup'); say('Your names are entered on the roll of ' + esc(b.name) + '. Our shelves and our teaching are open to you.'); log('The party joins ' + b.name + '.', 'quest'); render(); },
    payfine: () => { if (payFine(bldTown(b))) { say('The fine is paid and struck from the roll. The matter is closed.'); render(); } },
    ale: () => { const c = P_.members[who]; if (isDown(c) || !pay(aleCost())) return; drinkAle(c); sfx('drink'); say(esc(c.name) + ' drains the mug. ' + esc(c.name) + ' is <b>Drunk</b> for the next ' + Math.max(1, Math.round((c.cond.drunk - G.time) / 60)) + ' hours.'); log(c.name + ' is drunk.', 'note'); render(); },
    meal: () => { const s = soc(); if (s.fedDay === dayOf() || !pay(mealCost())) return; s.fedDay = dayOf(); for (const m of P_.members) { if (isDown(m)) continue; cure(m, ['weak']); healChar(m, Math.ceil(maxHP(m) * 0.2)); } sfx('heal'); say('Hot food, and plenty of it. You will not need your rations when you rest today.'); render(); },
    book: v => { const c = P_.members[who], s = SPELLS[v]; if (!member() || canLearnSpell(c, s)) return; if (!pay(buyPrice(mkItem('book_' + v)))) return; c.spells[v] = 1; if (!c.quick && s.tgt === 'enemy') c.quick = v; sfx('levelup'); say(esc(c.name) + ' studies the pages and learns <b>' + s.name + '</b>.'); render(); },
    learn: v => { const c = P_.members[who]; if (!member() || canLearnSkill(c, v) || !pay(skillCost(v))) return; c.skills[v] = { l: 1, m: 1 }; dirty(c); sfx('levelup'); say(esc(c.name) + ' learns the rudiments of <b>' + SKILLS[v].n + '</b>.'); render(); },
    teach: v => { const [k, id, rank, cost, guild] = v.split('|'); const c = P_.members[+k]; if (canRankUp(c, id, +rank, guild) || !pay(+cost)) return; c.skills[id].m = +rank; dirty(c); sfx('levelup'); say(esc(c.name) + ' is now ' + (+rank === 3 ? 'a Master' : 'an Expert') + ' of <b>' + SKILLS[id].n + '</b>.'); render(); },
    heal: v => { const m = P_.members[+v]; const c = healCost(m); if (!c || !pay(c)) return; fullRestore(m); sfx('heal'); say(esc(m.name) + ' is made whole.'); render(); },
    donate: () => { if (!pay(donateCost())) return; addBuff('bless', 1440, 6); addBuff('shrine', 1440, 1); sfx('buff'); const s = soc(); if (s.giftDay !== dayOf()) { s.giftDay = dayOf(); repAdd(2, 'a gift to the temple'); } say('The blessing of this house go with you.'); render(); },
    train: v => { const m = P_.members[+v]; if (!canTrain(m) || !pay(trainCost(m))) return; levelUp(m); advanceTime(60 * 2); sfx('levelup'); say(esc(m.name) + ' trains hard and reaches <b>level ' + m.level + '</b>! (+' + (5 + Math.floor(m.level / 10)) + ' skill points)'); render(); },
    room: () => { if (!pay(roomCost())) return; const h = hourOf(); const hrs = h < 6 ? 6 - h : 30 - h; restParty(Math.max(1, Math.round(hrs)), true); P_.lastTown = b.town; say('Dawn has come. You slept soundly, and you are safe here.'); render(); },
    food: () => { const n = 14 - P_.food; if (n <= 0) return; const afford = Math.min(n, Math.floor(P_.gold / foodCost())); if (afford <= 0) { sfx('locked'); return; } pay(afford * foodCost()); P_.food += afford; say('That will keep you fed on the road.'); render(); },
    feast: () => { if (!pay(roomCost() * 4)) return; addBuff('feast', 1440, 3); P_.food = Math.max(P_.food, 6); say('Eat well, friends. You have earned a good table.'); render(); },
    hire: v => { const H = HIRELINGS[v]; P_.hires = P_.hires || []; if (notorious() || P_.hires.length >= 2 || P_.hires.includes(v) || !pay(H.fee)) return; P_.hires.push(v); P_.wageWeek = Math.floor(dayOf() / 7); say('The ' + H.n + ' shoulders a pack and falls in behind you. From now on ' + H.cut + ' gold in every hundred you find is theirs.'); render(); },
    fire: v => { const i = (P_.hires || []).indexOf(v); if (i >= 0) P_.hires.splice(i, 1); say('We part as friends. Travel safely.'); render(); },
    rumor: () => { if (!pay(5)) return; const r = pick(chance(35) ? TOWN_TALK : (b.rumors || ['r_tb'])); say('“' + RUMORS[r] + '”'); render(); },
    dep: v => { const n = v === 'all' ? P_.gold : Math.min(P_.gold, +v); P_.gold -= n; P_.bank += n; sfx('coin'); render(); }, wd: v => { const n = v === 'all' ? P_.bank : Math.min(P_.bank, +v); P_.bank -= n; P_.gold += n; sfx('coin'); render(); },
    travel: v => { const r = b.routes[+v]; if (!r) return; if (!routeLeaves(r)) { say('Nothing leaves for ' + TOWN_INFO[r[0]].name + ' today. It goes on ' + routeDays(r).map(d => DAYS[d]).join(' and ') + '.'); render(); return; } if (!pay(r[1])) return; const reg = TOWN_INFO[r[0]].region, tw = REGIONS[reg].towns[0], days = routeTime(r); closeAllWins(); advanceTime(days * 1440); for (const m of P_.members) if (!isDown(m) && !m.cond.poison && !m.cond.disease) { m.hp = maxHP(m); m.sp = maxSP(m); } P_.lastTown = r[0]; log('After ' + days + ' day' + (days > 1 ? 's' : '') + (b.kind === 'dock' ? ' at sea' : ' on the road') + ' you reach ' + TOWN_INFO[r[0]].name + '. It is ' + DAYS[dayOf() % 7] + '.', 'note'); enterMap(reg, tw.x, tw.y + 2); },
    claim: () => { const bo = G.bounty; if (bo.done && !bo.claimed) { bo.claimed = 1; const cut = findGold(bo.gold); if (cut) log('Bounty paid: ' + fmt(bo.gold) + ' gold' + cutNote(cut) + '.', 'gold'); repAdd(2, 'a bounty brought in'); giveXP(bo.gold, 'bounty'); sfx('coin'); say('Well done. The roads are safer for it.'); render(); } },
  });
  w.o.onShow = render; render(); sfx('door');
}
function ensureBounty(b) {
  const month = Math.floor(dayOf() / 28);
  if (G.bounty && G.bounty.month === month) return;
  const reg = REGIONS[TOWN_INFO[b.town].region]; const R = mulberry32(month * 131 + hashStr(b.town)); const tbl = reg.scatter.mons; const mon = tbl[Math.floor(R() * tbl.length)][0];
  G.bounty = { town: b.town, month, mon, gold: 60 + MON[mon].lvl * 45, done: 0, claimed: 0 };
}
function teachHTML(teaches, who, guild) {   // guild: the id of the guild these teachers belong to, if any; a teacher can also name one of their own (t.guild)
  const P_ = G.party; let h = '<div class="list">';
  for (const t of teaches) for (const id of t.skills) P_.members.forEach((c, k) => { if (!c.skills[id]) return; if (c.skills[id].m !== t.rank - 1) return; const g = t.guild || guild || '', why = canRankUp(c, id, t.rank, g);
    // every condition the teacher sets is listed, met or not, so the player can see exactly what is still missing
    const needs = skillCap(c.cls, id) < t.rank ? [] : teachNeeds(c, id, t.rank, g).concat([{ t: fmt(t.cost) + ' gold', ok: P_.gold >= t.cost }]);
    const asks = needs.length ? '<div class="small">Asks: ' + needs.map(n => '<span class="' + (n.ok ? 'ok' : 'no') + '">' + esc(n.t) + '</span>').join(' · ') + '</div>' : '<div class="small no">' + esc(why || '') + '</div>';
    h += '<div class="li' + (why ? ' dis' : '') + '" style="cursor:default"><img class="icon" src="' + heroPortrait(c) + '" style="width:24px;height:24px"><div class="grow"><b>' + esc(c.name) + '</b>: ' + MASTERY[t.rank] + ' ' + SKILLS[id].n + asks + '</div><button class="btn sm gold" data-a="teach" data-v="' + k + '|' + id + '|' + t.rank + '|' + t.cost + '|' + g + '"' + (why || P_.gold < t.cost ? ' disabled' : '') + '>Train</button></div>'; });
  if (h === '<div class="list">') h += '<p class="muted">No one in the party has a skill I can raise. I teach ' + teaches.map(t => MASTERY[t.rank]).join(' and ') + ' rank in: ' + [...new Set(teaches.flatMap(t => t.skills))].map(s => SKILLS[s].n).join(', ') + '.</p>';
  return h + '</div>';
}
function openDialog(id, o) {
  o = o || {}; const n = NPCS[id], P_ = G.party; let text = n.greet, mode = 'main', pend = null;
  const w = openWin({ title: esc(n.name), sub: o.place || '', cls: 'mid', acts: {}, onClose: o.onClose });
  function render() {
    w.hx.innerHTML = goldLine();
    let h = '<div class="row" style="align-items:flex-start;flex-wrap:nowrap"><img class="bigspr" src="' + spriteURL(n.row, n.tint) + '" alt=""><div class="speech grow">' + text + '</div></div><div class="list" style="margin-top:8px">';
    if (mode === 'offer') h += '<div class="li" data-a="accept"><b class="ok">Accept</b></div><div class="li" data-a="back">Not now</div>';
    else if (mode === 'teach') h += '</div>' + teachHTML([n.teach], P_.sel) + '<div class="list"><div class="li" data-a="back">Back</div>';
    else {
      for (const qid in QUESTS) { const q = QUESTS[qid], s = questState(qid);
        if ((q.turnin || q.giver) === id && s === 1) h += questReady(qid) ? '<div class="li" data-a="turnin" data-v="' + qid + '"><b class="q">★ ' + q.name + '</b><span class="r ok">complete</span></div>' : '<div class="li" data-a="prog" data-v="' + qid + '"><span class="q">' + q.name + '</span><span class="r muted small">in progress</span></div>';
        else if (q.giver === id && s === 0 && !q.hidden && questAvailable(qid)) h += '<div class="li" data-a="offer" data-v="' + qid + '"><b class="q">! ' + q.name + '</b><span class="r small">' + (q.main ? 'main quest' : q.promoQ ? 'promotion' : 'quest') + '</span></div>'; }
      n.topics.forEach((t, k) => { h += '<div class="li" data-a="topic" data-v="' + k + '">' + t[0] + '</div>'; });
      if (n.teach) h += '<div class="li" data-a="teachm"><b>Training</b><span class="r small">' + MASTERY[n.teach.rank] + '</span></div>';
      h += '<div class="li" data-a="_close">Farewell</div>';
    }
    w.set(h + '</div>');
  }
  Object.assign(w.acts, {
    topic: v => { text = n.topics[+v][1]; render(); }, back: () => { mode = 'main'; text = n.greet; render(); },
    offer: v => { pend = v; text = QUESTS[v].offer; mode = 'offer'; render(); }, accept: () => { startQuest(pend); text = 'Then it is agreed. ' + QUESTS[pend].log; mode = 'main'; if (questReady(pend) && (QUESTS[pend].turnin || QUESTS[pend].giver) === id) text += '<br><br><i>You have already done this deed.</i>'; render(); },
    prog: v => { const pr = questProgress(v); text = (QUESTS[v].prog || QUESTS[v].log) + (pr ? '<br><br><b>So far: ' + pr + '</b>' : ''); render(); },
    turnin: v => { const q = QUESTS[v]; const out = completeQuest(v); text = q.done + '<br><br><b>' + out.join(' · ') + '</b>'; uiDirty = true; render(); },
    teachm: () => { mode = 'teach'; text = n.topics[0] ? n.topics[0][1] : n.greet; render(); },
    teach: v => { const [k, sid, rank, cost, g] = v.split('|'); const c = P_.members[+k]; if (canRankUp(c, sid, +rank, g) || !pay(+cost)) return; c.skills[sid].m = +rank; dirty(c); sfx('levelup'); text = esc(c.name) + ' is now ' + (+rank === 3 ? 'a Master' : 'an Expert') + ' of <b>' + SKILLS[sid].n + '</b>.'; render(); },
  });
  w.o.onShow = render; render(); sfx('talk');
}
function openChest(o) {
  const m = G.map, st = G.mapState[m.id], P_ = G.party;
  if (o.req && !G.flags[o.req]) { msgBox('Sealed chest', 'The lid is fused to the stone. Nine small sockets ring the lock, each shaped like a standing stone.'); return; }
  if (st.open[o.id] === undefined) {
    // trap?
    const lvl = (DUNGEONS[m.id] || {}).lvl || (REGIONS[m.id] || {}).lvl || 1;
    if (!m.outdoor && chance(40)) { const ds = bestSkill('disarm'); if (rnd(20) + ds.v * 2 >= 8 + lvl * 0.7) { if (ds.who) log(ds.who.name + ' disarms a trap on the chest.', 'good'); } else { log('The chest was trapped!', 'bad'); sfx('trap'); RN.shake = 3; for (const ch of P_.members) if (!ch.cond.dead) damageChar(ch, 3 + lvl + rnd(lvl * 2 + 2), pick(['fire', 'poison', 'shock'])); flashHeroes(); if (checkDefeat()) return; } }
    const items = (o.items || []).map(i => mkItem(i)); if (o.id === 'ws_cache') items.push(mkItem('art_windboots'), mkItem('ess_lck'), mkItem('gem5'));
    const n = (o.big ? 3 : 1) + rnd(3); for (let k = 0; k < n; k++) items.push(genItem(o.tl + (o.big && k === 0 ? 1 : 0)));
    if (o.key) items.push(mkItem(o.key));
    st.open[o.id] = { items, gold: Math.round((20 + rnd(40)) * o.tl * o.tl * (o.big ? 3 : 1)) }; o.open = true; sfx('chest'); giveXP(10 * o.tl);
  }
  const box = st.open[o.id];
  const w = openWin({ title: o.big ? 'Great chest' : 'Chest', cls: 'small', acts: {
    take: v => { const it = box.items[+v]; if (!giveItem(it)) { log('Your packs are full.', 'bad'); return; } box.items.splice(+v, 1); sfx('pick'); render(); },
    gold: () => { takeGold(); uiDirty = true; render(); },
    all: () => { if (box.gold) takeGold(); for (let k = box.items.length - 1; k >= 0; k--) if (giveItem(box.items[k])) box.items.splice(k, 1); if (box.items.length) log('Your packs are full.', 'bad'); else w.close(); uiDirty = true; if (WINS.includes(w)) render(); },
  }, enter: 'all' });
  function takeGold() { const g = box.gold, cut = findGold(g); box.gold = 0; sfx('coin'); if (cut) log('You take ' + fmt(g) + ' gold' + cutNote(cut) + '.', 'gold'); }
  function render() {
    let h = '<div class="list">'; if (box.gold) h += '<div class="li" data-a="gold">' + iconHTML('coin', 24) + '<b>' + fmt(box.gold) + ' gold</b>' + (hireShare() ? ' <span class="small muted">your hirelings take ' + fmt(Math.floor(box.gold * hireShare() / 100)) + '</span>' : '') + '</div>';
    box.items.forEach((it, k) => { h += '<div class="li" data-a="take" data-v="' + k + '" data-tip="' + itemTip(it) + '">' + iconHTML(itemIcon(it), 28) + '<span>' + esc(itemName(it)) + '</span></div>'; });
    if (!box.gold && !box.items.length) h += '<p class="muted">Empty.</p>';
    w.set(h + '</div><div class="row" style="justify-content:flex-end;margin-top:8px"><button class="btn gold" data-a="all">Take all</button></div>');
  }
  render();
}
