// ===== Town life: standing, guild rolls, opening hours, coach days, hirelings' share, wands, theft and fines, bank interest =====
// Everything here that must outlive a save is kept in one record on the party, G.party.soc (see soc()).
function soc() {
  const P_ = G.party; if (!P_.soc) P_.soc = {}; const s = P_.soc;
  if (typeof s.rep !== 'number') s.rep = 0; if (!s.guilds) s.guilds = {}; if (!s.fines) s.fines = {}; if (!s.bans) s.bans = {}; if (!s.heat) s.heat = {};
  return s;
}
const fmtHour = h => { h = ((h % 24) + 24) % 24; return (h < 10 ? '0' : '') + Math.floor(h) + ':00'; };
const signed = n => (n > 0 ? '+' : '') + n;
const BLD_TOWN = { mh: 'millhaven', tw: 'thornwick', pb: 'portbrine', hs: 'highspire', aw: 'amberwell', dn: 'amberwell', bw: 'bogwater', rh: 'rimehold', cw: 'cinderwatch', ll: 'lastlantern' };
function bldTown(b) { return b.town || BLD_TOWN[b.id.split('_')[0]] || 'millhaven'; }
function townLevel(b) { return REGIONS[TOWN_INFO[bldTown(b)].region].lvl || 1; }

// ---- standing (reputation) ----
// One number for the whole party, from -100 to +100. Deeds move it; shops, temples and guilds answer to it.
const REP_STEPS = [[-60, 'Notorious'], [-20, 'Ill-famed'], [19, 'Unproven'], [49, 'Respected'], [79, 'Honoured'], [100, 'Revered']];
function repValue() { return G.party ? soc().rep : 0; }
function repWord(v) { v = v == null ? repValue() : v; for (const [lim, n] of REP_STEPS) if (v <= lim) return n; return 'Revered'; }
function repText() { return repWord() + ' (' + signed(repValue()) + ')'; }
function notorious() { return repValue() <= -60; }
function repAdd(n, why) {
  const s = soc(), before = repWord(s.rep); s.rep = clamp(Math.round(s.rep + n), -100, 100); const after = repWord(s.rep);
  log('Standing ' + signed(n) + (why ? ': ' + why : '') + '. ' + (after !== before ? 'The party is now ' + after + ' (' + signed(s.rep) + ').' : 'The party is ' + after + ' (' + signed(s.rep) + ').'), n > 0 ? 'good' : 'bad');
  uiDirty = true;
}
// what a shop asks or pays, and what a temple charges, at the party's standing
function repPriceK(selling) { const r = repValue(); return selling ? 1 + r * 0.0015 : 1 - r * 0.0015; }
function repTempleK() { return 1 - repValue() * 0.003; }
function pctText(k) { const p = Math.round((k - 1) * 100); return p === 0 ? 'the common price' : Math.abs(p) + '% ' + (p < 0 ? 'less' : 'more'); }
const REFUSES_NOTORIOUS = { weapon: 1, armor: 1, magic: 1, general: 1, guild: 1 };

// ---- guilds of magic ----
function guildFee(b) { const high = b.schools.includes('light') || b.schools.includes('dark'); return high ? 1500 : b.max <= 3 ? 40 : b.max <= 5 ? 150 : b.max <= 6 ? 400 : 800; }
function isMember(bid) { return !!soc().guilds[bid]; }
function joinGuild(b) { soc().guilds[b.id] = dayOf() + 1; }
function guildNeedText(bid) { const b = BUILDINGS[bid]; return 'membership of ' + b.name + ' (' + TOWN_INFO[bldTown(b)].name + ')'; }

// ---- opening hours, by kind of house. Temples and private houses never close; a tavern always has a bed. ----
const HOURS = { weapon: [6, 20], armor: [6, 20], general: [6, 20], magic: [7, 20], guild: [8, 20], training: [6, 20], bank: [8, 17], townhall: [8, 18], castle: [8, 20], stable: [5, 19], dock: [5, 19], tavern: [6, 26] };
function bldHours(b) { return HOURS[b.kind] || null; }
function bldOpen(b, t) { const r = bldHours(b); if (!r) return true; const h = hourOf(t); return r[1] > 24 ? (h >= r[0] || h < r[1] - 24) : (h >= r[0] && h < r[1]); }
function hoursText(b) { const r = bldHours(b); return r ? fmtHour(r[0]) + ' to ' + fmtHour(r[1]) : 'at all hours'; }
function minutesToOpen(b) { const r = bldHours(b); if (!r || bldOpen(b)) return 0; const now = G.time % 1440, at = r[0] * 60; return at > now ? at - now : at + 1440 - now; }
function closedBox(b) {
  const r = bldHours(b), mins = Math.ceil(minutesToOpen(b)), hrs = Math.max(1, Math.round(mins / 60)), near = anyHostileNear(12);
  const w = openWin({ title: esc(b.name), sub: 'Closed', cls: 'small',
    body: '<div class="speech">' + esc(b.name) + ' is closed. It keeps its doors open from <b>' + hoursText(b) + '</b>, and it is now ' + fmtHour(hourOf()).slice(0, 3) + ('0' + Math.floor(G.time % 60)).slice(-2) + '.<br>It opens at <b>' + fmtHour(r[0]) + '</b>, in about ' + hrs + ' hour' + (hrs > 1 ? 's' : '') + '.</div>' +
      '<div class="row" style="justify-content:flex-end;margin-top:8px"><button class="btn" data-a="_close">Leave</button><button class="btn gold" data-a="wait"' + (near ? ' disabled' : '') + '>Wait until ' + fmtHour(r[0]) + '</button></div>' + (near ? '<p class="small no">You cannot wait here with enemies near.</p>' : ''),
    acts: { wait: () => { w.close(); advanceTime(mins + 1); for (const ch of G.party.members) ch.rec = 0; log('You wait until ' + b.name + ' opens.', 'dim'); uiDirty = true; openBuilding(b.id); } }, enter: 'wait' });
  sfx('locked'); return w;
}
function bannedBox(b) {
  const s = soc(), until = s.bans[b.id], town = bldTown(b), hall = hallOf(town), fine = s.fines[town] || 0;
  msgBox(esc(b.name), esc(b.keeper) + ' will not serve you. You were caught stealing here.<br><br>You may return in <b>' + (until - dayOf()) + ' day' + (until - dayOf() > 1 ? 's' : '') + '</b>' + (hall && fine ? ', or as soon as your fine of <b>' + fmt(fine) + ' gold</b> is paid at ' + esc(hall.name) + '.' : '.'));
  sfx('locked');
}
function shunnedBox(b) {
  msgBox(esc(b.name), esc(b.keeper) + ' will not deal with you. The party is <b>' + repText() + '</b>, and word of it has gone before you.<br><br>A gift at a temple, a fine paid at the town hall, or a task finished for someone will begin to mend your name.');
  sfx('locked');
}

// ---- coaches and ships: each line leaves on set days of the week ----
function routeDays(r) { return r[3] || [0, 1, 2, 3, 4, 5, 6]; }
function routeLeaves(r, day) { return routeDays(r).includes(((day == null ? dayOf() : day) % 7 + 7) % 7); }
function routeTime(r) { return Math.max(1, hired('guide') ? Math.ceil(r[2] / 2) : r[2]); }
function travelHTML(b) {
  const P_ = G.party, today = dayOf(), ship = b.kind === 'dock', line = r => { const T = TOWN_INFO[r[0]], R = REGIONS[T.region]; return '<b>' + T.name + '</b> <span class="small muted">' + R.name + ' · ' + routeTime(r) + ' day' + (routeTime(r) > 1 ? 's' : '') + ' · danger level ' + R.lvl + '+</span>'; };
  let h = '<p class="small" style="margin:0 0 6px">Today is <b>' + DAYS[today % 7] + '</b>. Each ' + (ship ? 'ship sails' : 'coach leaves') + ' on its own days of the week; you may board only on the day.</p><h4>Leaving today</h4><div class="list">';
  let any = false;
  b.routes.forEach((r, k) => { if (!routeLeaves(r, today)) return; any = true; h += '<div class="li' + (P_.gold < r[1] ? ' dis' : '') + '" style="cursor:default"><div class="grow">' + line(r) + '</div><span class="r">' + r[1] + '</span><button class="btn sm gold" data-a="travel" data-v="' + k + '"' + (P_.gold < r[1] ? ' disabled' : '') + '>Board</button></div>'; });
  if (!any) h += '<p class="muted">Nothing leaves today. Take a room at the tavern and come back on the day.</p>';
  h += '</div><h4>The rest of the week</h4>';
  for (let d = 1; d < 7; d++) { const rs = b.routes.filter(r => routeLeaves(r, today + d)); h += '<div class="stat"><span>' + (d === 1 ? 'Tomorrow, ' : '') + DAYS[(today + d) % 7] + '</span><span class="small" style="text-align:right">' + (rs.length ? rs.map(r => TOWN_INFO[r[0]].name + ' <span class="muted">(' + r[1] + ' gold)</span>').join(', ') : '<span class="muted">nothing leaves</span>') + '</span></div>'; }
  return h;
}

// ---- hirelings: besides the fee and the weekly wage, each takes a share of the gold the party finds ----
function hireShare() { let s = 0; for (const h of (G.party && G.party.hires) || []) s += (HIRELINGS[h] && HIRELINGS[h].cut) || 0; return s; }
// gold found in the field or paid as a reward. Adds what is left after the hirelings' share to the purse; returns the share taken.
function findGold(n) { const P_ = G.party, cut = Math.floor(n * hireShare() / 100); P_.gold += n - cut; if (cut > 0) { const s = soc(); s.shared = (s.shared || 0) + cut; } uiDirty = true; return cut; }
function cutNote(cut) { return cut > 0 ? ' (your hirelings take ' + fmt(cut) + ')' : ''; }

// ---- the weekly reckoning and the wearing off of drink; called whenever time moves ----
const BANK_RATE = 1; // gold in every hundred, each week
function societyTick() {
  const P_ = G.party; if (!P_ || !P_.members) return;
  for (const ch of P_.members) if (ch.cond.drunk && ch.cond.drunk <= G.time) { delete ch.cond.drunk; dirty(ch); log(ch.name + ' is sober again.', 'dim'); uiDirty = true; }
  const s = soc(), wk = Math.floor(dayOf() / 7); if (s.week == null) s.week = wk;
  while (s.week < wk) {
    s.week++;
    const add = Math.floor((P_.bank || 0) * BANK_RATE / 100); if (add > 0) { P_.bank += add; log('The bank adds ' + fmt(add) + ' gold in interest to your account.', 'gold'); }
    for (const t in s.fines) if (s.fines[t] > 0) { s.fines[t] = Math.round(s.fines[t] * 1.1); repAdd(-3, 'a fine left unpaid in ' + TOWN_INFO[t].name); }
  }
}

// ---- theft, fines and bans ----
function hallOf(town) { for (const id in BUILDINGS) { const b = BUILDINGS[id]; if ((b.kind === 'townhall' || b.kind === 'castle') && b.town === town) return b; } return null; }
function shopHeat(b) { const h = soc().heat[b.id]; return h && h[0] === Math.floor(dayOf() / 7) ? h[1] : 0; }
function stealChance(ch, it, b) {
  const s = ch.skills.disarm, sv = s ? s.l * s.m : 0;
  let c = 28 + sv * 6 + statBonus(effStat(ch, 'lck')) * 3 + statBonus(effStat(ch, 'spd')) * 2 - itemLevel(it) * 3 - (b.lvl || 1) * 3 - Math.min(24, Math.floor(Math.log2(1 + itemValue(it) / 40) * 4)) - shopHeat(b) * 12;
  if (ch.cond.drunk || ch.cond.insane) c -= 15;
  return clamp(Math.round(c), 3, 90);
}
// returns { ok } when the thing is taken unseen, or { caught, fine, days } when the thief is seized
function trySteal(who, it, b) {
  const P_ = G.party, ch = P_.members[who], s = soc(), wk = Math.floor(dayOf() / 7), town = bldTown(b);
  const ok = chance(stealChance(ch, it, b));
  s.heat[b.id] = [wk, shopHeat(b) + 1];
  if (ok) { s.thefts = (s.thefts || 0) + 1; return { ok: 1 }; }
  const hall = hallOf(town), fine = hall ? Math.max(40, Math.round(buyPrice(it) * 1.5)) : 0, days = hall ? 7 : 28;
  if (fine) s.fines[town] = (s.fines[town] || 0) + fine;
  s.bans[b.id] = dayOf() + days; repAdd(-8, 'caught stealing');
  return { caught: 1, fine, days, hall };
}
function payFine(town) {
  const P_ = G.party, s = soc(), n = s.fines[town] || 0; if (!n || !pay(n)) return false;
  delete s.fines[town]; for (const id in s.bans) if (!BUILDINGS[id] || bldTown(BUILDINGS[id]) === town) delete s.bans[id];
  repAdd(3, 'a fine paid in full'); return true;
}
function finesHTML(b) {
  const s = soc(), town = bldTown(b), n = s.fines[town] || 0;
  let h = n ? '<p>The roll shows a fine of <b>' + fmt(n) + ' gold</b> against you in ' + TOWN_INFO[town].name + ', for theft. Pay it here and the matter is closed: the shop that barred you will serve you again, and your standing recovers a little.</p><button class="btn gold" data-a="payfine"' + (G.party.gold < n ? ' disabled' : '') + '>Pay ' + fmt(n) + ' gold</button>' : '<p class="muted">The roll shows nothing owed in ' + TOWN_INFO[town].name + '.</p>';
  const other = Object.keys(s.fines).filter(t => t !== town && s.fines[t] > 0);
  if (other.length) h += '<p class="small">Owed elsewhere: ' + other.map(t => fmt(s.fines[t]) + ' gold in ' + TOWN_INFO[t].name).join(', ') + '. Each must be paid at its own hall.</p>';
  return h + '<p class="small muted">A fine left unpaid grows by a tenth every week, and every week it stands your name suffers for it.</p>';
}

// ---- what a temple charges, service by service ----
// The least is the tending of wounds; the greatest is the remaking of a body that was destroyed.
function templeParts(m) {
  const L = m.level, parts = [];
  if (m.cond.erad) parts.push(['Remaking of the body', 500 + L * 100]);
  else if (m.cond.dead) parts.push(['Raising the dead', 150 + L * 40]);
  for (const k of condList(m)) {
    if (k === 'dead' || k === 'erad') continue;
    parts.push([CONDS[k].n, k === 'stone' ? 80 + L * 15 : k === 'insane' ? 60 + L * 12 : k === 'drunk' ? 10 + L * 2 : 30 + L * 8]);
  }
  if (!parts.length && (m.hp < maxHP(m) || m.sp < maxSP(m))) parts.push(['Wounds and weariness', 8 + L * 3]);
  const k = repTempleK(); for (const p of parts) p[1] = Math.max(1, Math.round(p[1] * k));
  return parts;
}
function templeCost(m) { return templeParts(m).reduce((a, p) => a + p[1], 0); }

// ---- what a teacher asks before raising a skill to Expert or Master ----
const SKILL_STAT = { sword: 'mig', axe: 'mig', mace: 'mig', spear: 'acc', bow: 'acc', dagger: 'spd', shield: 'end', leather: 'spd', chain: 'end', plate: 'mig',
  fire: 'int', air: 'int', water: 'int', earth: 'int', spirit: 'per', mind: 'per', body: 'per', bodybuilding: 'end', meditation: 'sp' };
const MASTER_STAT = 15;
function ownStat(ch, s) { return ch.stats[s] + (itemMods(ch)[s] || 0); }
// every requirement for this rank, met or not: [{ t: text, ok: true|false }]
function teachNeeds(ch, id, rank, guild) {
  const s = ch.skills[id] || { l: 0, m: 0 }, out = [], lv = rank === 3 ? 8 : 4;
  out.push({ t: 'skill ' + lv + ' (has ' + s.l + ')', ok: s.l >= lv });
  if (rank === 3) {
    out.push({ t: 'the promotion to ' + CLASSES[ch.cls].ranks[1], ok: ch.promo >= 1 });
    let st = SKILL_STAT[id]; if (st === 'sp') { const ss = CLASSES[ch.cls].spStat; st = ss === 'both' ? (ownStat(ch, 'int') >= ownStat(ch, 'per') ? 'int' : 'per') : ss; }
    if (st) out.push({ t: STAT_NAME[st] + ' ' + MASTER_STAT + ' (has ' + ownStat(ch, st) + ')', ok: ownStat(ch, st) >= MASTER_STAT });
  }
  if (guild && BUILDINGS[guild]) out.push({ t: guildNeedText(guild), ok: isMember(guild) });
  return out;
}

// ---- wands: a charged rod that anyone can loose at a foe ----
ICON_ART.wand = ['......LL', '.....LML', '.....MX.', '....y...', '...e....', '..e.....', '.e......', '........'];
ICON_ART.belt = ['........', '........', '.MMMMMM.', 'MLyyLMMX', 'MMyyMMXX', '.XXXXXX.', '........', '........'];
const WANDS = {
  wand_ember: { name: 'Emberwand', elem: 'fire', base: 3, die: 4, pw: 3, max: 12, val: 160, tl: 1, pal: 'fire' },
  wand_rime: { name: 'Rimewand', elem: 'cold', base: 3, die: 3, pw: 3, max: 12, val: 170, tl: 1, pal: 'water', rider: { eff: 'slow', ch: 35, dur: 6 }, note: 'May slow the foe.' },
  wand_spark: { name: 'Sparkwand', elem: 'shock', base: 4, die: 5, pw: 4, max: 10, val: 320, tl: 2, pal: 'yellow', fast: 1 },
  wand_thorn: { name: 'Thornwand', elem: 'poison', base: 4, die: 4, pw: 4, max: 10, val: 340, tl: 2, pal: 'green', rider: { eff: 'poison', ch: 60, dur: 8 }, note: 'Leaves venom in the wound.' },
  wand_storm: { name: 'Stormrod', elem: 'shock', base: 6, die: 6, pw: 6, max: 10, val: 900, tl: 3, pal: 'air', fast: 1 },
  wand_pyre: { name: 'Pyre Rod', elem: 'fire', base: 6, die: 6, pw: 7, max: 8, val: 1800, tl: 4, pal: 'orange', rad: 1.6, note: 'Bursts on impact and burns everything close by.' },
  wand_dawn: { name: 'Dawnrod', elem: 'light', base: 10, die: 6, pw: 8, max: 8, val: 2600, tl: 5, pal: 'light', note: 'Light is doubly cruel to the undead.' },
  wand_grave: { name: 'Gravewand', elem: 'dark', base: 10, die: 6, pw: 9, max: 8, val: 3000, tl: 5, pal: 'dark', leech: 0.3, note: 'A third of the harm done returns to the wielder as health.' },
};
for (const id in WANDS) { const W = WANDS[id]; ITEMS[id] = { name: W.name, kind: 'wand', wand: W, val: W.val, icon: 'wand:' + W.pal, d: 'Anyone can use it. It crumbles when its last charge is spent.' }; }
function mkWand(id, c) { return mkItem(id, { c: c == null ? WANDS[id].max : c }); }
function genWand(tl) { const ids = Object.keys(WANDS).filter(id => WANDS[id].tl <= tl && WANDS[id].tl >= tl - 2); const id = pick(ids.length ? ids : ['wand_ember']); return mkWand(id, Math.max(2, WANDS[id].max - rnd(Math.ceil(WANDS[id].max / 2)))); }
function wandLines(it) { const W = ITEMS[it.id].wand, L = [RES_NAME[W.elem] + ' damage ' + W.base + ' + ' + W.pw + 'd' + W.die + ' · <b>' + (it.c || 0) + ' of ' + W.max + ' charges</b>']; if (W.note) L.push('<b>' + W.note + '</b>'); return L; }
function findWand(ch, id) { return ch.inv.find(x => x && x.id === id && x.c > 0) || null; }
function useWand(i, it, o) {
  o = o || {}; const P_ = G.party, ch = P_.members[i], v = P_.vis[i], d = ITEMS[it.id], W = d && d.wand; if (!W) return false;
  if (!canAct(ch)) return castFail(ch.name + ' cannot act.');
  if (ch.rec > 0) return castFail(ch.name + ' is not ready yet.');
  if (!(it.c > 0)) return castFail('The ' + d.name + ' is spent.');
  const mo = o.target && o.target.hp > 0 ? o.target : nearestTarget(); if (!mo || !monVisible(mo)) return castFail('No enemy in sight.');
  G.target = mo; const col = ELEM_COL[W.elem], pw = { p: W.pw, m: 1 }, s = { base: W.base, die: W.die, elem: W.elem, rider: W.rider };
  it.c--; P_.sel = i; ch.rec = 1.5 * (G.buffs.haste ? 0.67 : 1);
  v.atk = 0.28; v.adx = 0; v.ady = -0.4; v.ranged = true; v.face = facingFrom(mo.x - v.x, mo.y - v.y, v.face); heroAct(v, 'release');
  addParts(v.x, v.y, heroZ(v) + 1, 6, col, { rise: 25, g: -15, sp: 12 }); sfx('cast_' + W.elem);
  launch({ x: v.x, y: v.y, mon: mo, col, col2: '#fff', trail: col, glow: 1, size: W.rad ? 3 : 2, speed: W.fast ? 30 : 13, onHit: (tx, ty) => {
    if (W.rad) burst(tx, ty, W.rad, s, pw, col);
    else { const dm = damageMonster(mo, spellDmg(s, pw), W.elem); if (W.leech && dm > 0) healChar(ch, Math.ceil(dm * W.leech)); applyRider(mo, W.rider, pw); sfx('boom_s'); }
  } });
  log(ch.name + ' looses the ' + d.name + ' (' + it.c + ' charge' + (it.c === 1 ? '' : 's') + ' left).', 'spell');
  if (it.c <= 0) { const k = ch.inv.indexOf(it); if (k >= 0) ch.inv[k] = null; if (ch.qwand === it.id && !findWand(ch, it.id)) delete ch.qwand; log('The ' + d.name + ' is spent and crumbles to ash.', 'dim'); }
  uiDirty = true; selectNextReady(); return true;
}

// ---- the tavern table ----
function drinkAle(ch) {
  const was = ch.cond.drunk && ch.cond.drunk > G.time ? ch.cond.drunk : G.time;
  ch.cond.drunk = Math.min(G.time + 480, was + 180); delete ch.cond.fear; dirty(ch); ch.sp = Math.min(ch.sp, maxSP(ch)); uiDirty = true;
}

// ---- the party's standings, as the journal shows them ----
function standingHTML() {
  const P_ = G.party, s = soc(), r = s.rep, pos = Math.round((r + 100) / 2);
  let h = '<h4>Reputation</h4><div class="stat"><span>The party is</span><b>' + repWord() + ' <span class="' + (r >= 0 ? 'ok' : 'no') + '">' + signed(r) + '</span></b></div>' +
    '<div style="position:relative;height:12px;border:2px solid var(--ink);background:linear-gradient(90deg,#c0392b,#c9b680 50%,#3f8f24);margin:4px 0 2px"><i style="position:absolute;top:-4px;bottom:-4px;width:4px;margin-left:-2px;background:var(--ink);left:' + pos + '%"></i></div>' +
    '<div class="row small muted" style="justify-content:space-between;flex-wrap:nowrap"><span>Notorious −100</span><span>Unproven 0</span><span>Revered +100</span></div>' +
    '<div class="stat"><span>Shops ask</span><b>' + pctText(repPriceK(false)) + '</b></div><div class="stat"><span>Shops pay</span><b>' + pctText(repPriceK(true)) + '</b></div><div class="stat"><span>Temples charge</span><b>' + pctText(repTempleK()) + '</b></div>' +
    (notorious() ? '<p class="small no">Shops and guilds refuse to deal with a Notorious party, and no hireling will join it.</p>' : '') +
    '<p class="small muted">Standing rises with tasks finished for people, with a gift at a temple (once a day), with bounties claimed and with fines paid. It falls when you are caught stealing, and every week a fine stands unpaid. At −60 or lower shops and guilds turn you away.</p>';
  h += '<h4>Guilds of magic</h4>'; const gs = Object.keys(s.guilds).filter(id => BUILDINGS[id]);
  h += gs.length ? gs.map(id => { const b = BUILDINGS[id]; return '<div class="stat"><span>' + esc(b.name) + '</span><span class="small muted">' + TOWN_INFO[bldTown(b)].name + ' · ' + b.schools.map(x => SCHOOL_NAME[x]).join(', ') + ' to rank ' + b.max + '</span></div>'; }).join('') : '<p class="muted">Member of none. A guild sells its spell books and its teaching to members only; membership is bought once at the guild.</p>';
  const fines = Object.keys(s.fines).filter(t => s.fines[t] > 0), bans = Object.keys(s.bans).filter(id => BUILDINGS[id] && s.bans[id] > dayOf());
  if (fines.length || bans.length) {
    h += '<h4>Fines and bans</h4>' + fines.map(t => { const hall = hallOf(t); return '<div class="stat"><span class="no">Fine in ' + TOWN_INFO[t].name + '</span><span class="small">' + fmt(s.fines[t]) + ' gold, payable at ' + esc(hall ? hall.name : 'the hall') + '</span></div>'; }).join('') +
      bans.map(id => '<div class="stat"><span class="no">Barred from ' + esc(BUILDINGS[id].name) + '</span><span class="small">' + (s.bans[id] - dayOf()) + ' more day' + (s.bans[id] - dayOf() > 1 ? 's' : '') + '</span></div>').join('');
  }
  h += '<h4>Hirelings</h4>';
  h += P_.hires && P_.hires.length ? P_.hires.map(id => { const H = HIRELINGS[id]; return '<div class="stat"><span>' + H.n + '</span><span class="small muted" style="text-align:right">' + H.d + ' Wage ' + Math.round(H.fee / 5) + ' a week; share ' + H.cut + '% of gold found.</span></div>'; }).join('') + '<div class="stat"><span>Together they take</span><b>' + hireShare() + '% of gold found</b></div>' + (s.shared ? '<div class="stat"><span>Paid to them in shares so far</span><b>' + fmt(s.shared) + ' gold</b></div>' : '') : '<p class="muted">None. Hirelings wait in taverns.</p>';
  h += '<h4>Bank</h4><div class="stat"><span>On account</span><b>' + fmt(P_.bank) + ' gold</b></div><div class="stat"><span>Interest</span><span class="small muted">' + BANK_RATE + ' gold in every hundred, added each ' + DAYS[0] + '</span></div>';
  return h;
}
const TOWN_TALK = ['r_hours', 'r_guildroll', 'r_coach', 'r_fines', 'r_standing', 'r_share', 'r_wands', 'r_interest', 'r_erad'];
