// ===== Characters & party rules =====
const EQ_SLOTS = ['main', 'off', 'bow', 'body', 'helm', 'cloak', 'gloves', 'boots', 'belt', 'amulet', 'ring1', 'ring2', 'ring3', 'ring4', 'ring5', 'ring6'];
const EQ_NAME = { main: 'Weapon', off: 'Shield', bow: 'Bow', body: 'Armor', helm: 'Helm', cloak: 'Cloak', gloves: 'Gauntlets', boots: 'Boots', belt: 'Belt', amulet: 'Amulet', ring1: 'Ring', ring2: 'Ring', ring3: 'Ring', ring4: 'Ring', ring5: 'Ring', ring6: 'Ring' };
const RING_SLOTS = ['ring1', 'ring2', 'ring3', 'ring4', 'ring5', 'ring6'];
const INV_SIZE = 30;
function newChar(cls, name) {
  const C = CLASSES[cls];
  const ch = { name, cls, promo: 0, row: C.row, tint: C.tint, level: 1, xp: 0, skp: 0, stats: Object.assign({}, C.stats), hp: 1, sp: 0, cond: {}, skills: {}, spells: {}, eq: {}, inv: new Array(INV_SIZE).fill(null), rec: 0, quick: null };
  return ch;
}
function finishChar(ch, picks) {
  const C = CLASSES[ch.cls];
  for (const s of C.fixed.concat(picks || C.pick)) ch.skills[s] = { l: 1, m: 1 };
  // starting kit
  const give = id => { const it = mkItem(id); if (!autoEquip(ch, it)) putInv(ch, it); };
  const wsk = ['sword', 'axe', 'spear', 'mace', 'dagger', 'staff'].filter(s => ch.skills[s]);
  if (wsk.length) give(wsk[0] + '0'); else { ch.skills[C.fixed[0]] = ch.skills[C.fixed[0]] || { l: 1, m: 1 }; }
  if (ch.skills.bow) give('bow0');
  if (ch.skills.shield) give('shield0');
  if (ch.skills.plate) give('plate0'); else if (ch.skills.chain) give('chain0'); else if (ch.skills.leather) give('leather0');
  for (const sc of SCHOOLS) if (ch.skills[sc]) { const first = SPELL_LIST.filter(s => s.school === sc); ch.spells[first[0].id] = 1; ch.spells[first[1].id] = 1; }
  putInv(ch, mkItem('pot_red', { p: 10 }));
  if (CLASSES[ch.cls].sp) putInv(ch, mkItem('pot_blue', { p: 10 }));
  const q = SPELL_LIST.find(s => ch.spells[s.id] && s.tgt === 'enemy'); if (q) ch.quick = q.id;
  ch.hp = maxHP(ch); ch.sp = maxSP(ch);
}
function itemMods(ch) {
  if (ch._mods) return ch._mods;
  const m = { ac: 0 };
  for (const sl of EQ_SLOTS) {
    const it = ch.eq[sl]; if (!it || it.brk) continue; const d = ITEMS[it.id];
    if (d.ac) m.ac += d.ac;
    if (it.e) { const en = ENCH[it.e]; if (en.mod) m[en.mod] = (m[en.mod] || 0) + it.p; }
    if (d.mods) for (const k in d.mods) m[k] = (m[k] || 0) + d.mods[k];
  }
  return (ch._mods = m);
}
function dirty(ch) { ch._mods = null; }
function sk(ch, id) { const s = ch.skills[id]; return s ? s.l : 0; }
function skm(ch, id) { const s = ch.skills[id]; return s ? s.m : 0; }
function effStat(ch, s) {
  let v = ch.stats[s] + (itemMods(ch)[s] || 0);
  const b = G.buffs.dawn; if (b) v += 10 + b.pow;
  const bf = s === 'lck' ? G.buffs.fortune : s === 'mig' || s === 'end' ? G.buffs.vigor : s === 'spd' || s === 'acc' ? G.buffs.fleet : null; if (bf) v += 10 + bf.pow;
  if (G.buffs.feast) v += 3;
  if (ch.cond.disease) v = Math.floor(v * 0.75);
  if (ch.cond.weak && s === 'mig') v = Math.floor(v * 0.75);
  if (ch.cond.drunk && (s === 'acc' || s === 'spd' || s === 'int' || s === 'per')) v = Math.floor(v * 0.8);
  if (ch.cond.insane) { if (s === 'mig') v = Math.floor(v * 1.2); else if (s === 'int' || s === 'per') v = Math.floor(v * 0.5); }
  return Math.max(1, v);
}
function maxHP(ch) {
  const C = CLASSES[ch.cls], bb = ch.skills.bodybuilding;
  const eb = statBonus(effStat(ch, 'end'));
  let v = C.hp[0] + (ch.level - 1) * C.hp[1 + ch.promo] + (eb > 0 ? Math.round(eb * ch.level * 0.5) : eb * 2) + (itemMods(ch).hp || 0);
  if (bb) v += bb.l * bb.m * C.hp[1];
  return Math.max(1, v);
}
function maxSP(ch) {
  const C = CLASSES[ch.cls]; if (!C.sp) return 0; const md = ch.skills.meditation;
  const sb = C.spStat === 'both' ? (statBonus(effStat(ch, 'int')) + statBonus(effStat(ch, 'per'))) / 2 : statBonus(effStat(ch, C.spStat));
  let v = C.sp[0] + (ch.level - 1) * C.sp[1 + ch.promo] + (sb > 0 ? Math.round(sb * ch.level * 0.5) : Math.round(sb * 2)) + (itemMods(ch).sp || 0);
  if (md) v += md.l * md.m * C.sp[1];
  return Math.max(0, v);
}
function armorClass(ch) {
  let v = itemMods(ch).ac + statBonus(effStat(ch, 'spd'));
  if (ch.eq.off && !ch.eq.off.brk && ch.skills.shield) v += sk(ch, 'shield') * skm(ch, 'shield');
  const w = ch.eq.main && ITEMS[ch.eq.main.id];
  if (w && w.skill === 'spear' && skm(ch, 'spear') >= 3) v += sk(ch, 'spear');
  if (w && w.skill === 'staff' && skm(ch, 'staff') >= 2) v += sk(ch, 'staff');
  const b = ch.eq.body && ITEMS[ch.eq.body.id]; if (b && ch.skills[b.skill]) v += sk(ch, b.skill);
  if (G.buffs.bark) v += 5 + G.buffs.bark.pow;
  return Math.max(0, v);
}
function resistOf(ch, el) {
  if (el === 'phys') return 0; if (el === 'light' || el === 'dark') el = 'magic';
  const m = itemMods(ch); let v = (m['r' + el] || 0) + (m.rall || 0) + Math.max(0, statBonus(effStat(ch, 'lck'))) * 2;
  const b = G.buffs['r' + el]; if (b) v += 10 + b.pow; if (G.buffs.rall) v += G.buffs.rall.pow;
  const body = ch.eq.body && ITEMS[ch.eq.body.id]; if (body && body.skill === 'leather' && skm(ch, 'leather') >= 3) v += sk(ch, 'leather');
  v += (ch.res && ch.res[el]) || 0; if (hired('chaplain')) v += 10;
  return v;
}
function weaponOf(ch, ranged) { const it = ranged ? ch.eq.bow : ch.eq.main; return it && !it.brk ? it : null; }
function attackBonus(ch, ranged) {
  const it = weaponOf(ch, ranged); let v = statBonus(effStat(ch, 'acc'));
  if (it) { const d = ITEMS[it.id]; v += sk(ch, d.skill) + (d.tier || 0) * 2; }
  if (G.buffs.bless) v += 5 + G.buffs.bless.pow;
  if (hired('armsmaster')) v += 3;
  return v;
}
function damageSpec(ch, ranged) { // {dice, bonus}
  const it = weaponOf(ch, ranged); let dice = [1, 2, 0], bonus = 0;
  if (it) {
    const d = ITEMS[it.id]; dice = d.dmg; const m = skm(ch, d.skill), l = sk(ch, d.skill);
    if (m >= 2 && ['sword', 'axe', 'spear', 'dagger', 'mace'].includes(d.skill)) bonus += l;
    if (it.e === 'slay') bonus += it.p; if (d.wspec === 'slay') bonus += d.wp;
  }
  if (!ranged) bonus += statBonus(effStat(ch, 'mig'));
  if (G.buffs.heroism) bonus += 3 + Math.floor(G.buffs.heroism.pow);
  return { dice, bonus, it };
}
function recoveryTime(ch, ranged) {
  const it = weaponOf(ch, ranged); let t = it ? ITEMS[it.id].rec : 1.3;
  t *= 1 - clamp(statBonus(effStat(ch, 'spd')) * 0.025, -0.2, 0.4);
  let pen = 0;
  for (const sl of ['body', 'off']) { const a = ch.eq[sl] && ITEMS[ch.eq[sl].id]; if (!a || !a.pen) continue; const m = skm(ch, a.skill); pen += a.pen * (a.skill === 'leather' ? (m >= 2 ? 0 : 1) : m >= 3 ? 0 : m >= 2 ? 0.5 : 1); }
  t *= 1 + pen;
  if (it) { const d = ITEMS[it.id]; if (d.skill === 'sword' && skm(ch, 'sword') >= 3) t *= 0.8; if (d.skill === 'bow' && skm(ch, 'bow') >= 2) t *= 0.85; if (it.e === 'swift' || d.wspec === 'swift') t *= 0.8; }
  if (G.buffs.haste) t *= 0.67; if (G.buffs.quick) t *= 0.85;
  return Math.max(0.45, t);
}
function canAct(ch) { const c = ch.cond; return ch.hp > 0 && !c.sleep && !c.para && !c.stone && !c.dead && !c.uncon; }
function isDown(ch) { return ch.hp <= 0 || ch.cond.dead || ch.cond.uncon || ch.cond.stone; }
function condList(ch) { return Object.keys(ch.cond).filter(k => ch.cond[k]); }
function condWorst(ch) { const order = ['erad', 'dead', 'stone', 'uncon', 'para', 'sleep', 'insane', 'fear', 'curse', 'disease', 'poison', 'drunk', 'weak']; for (const k of order) if (ch.cond[k]) return k; return null; }
function setCond(ch, c, dur) {
  if (c === 'erad') { ch.hp = Math.min(ch.hp, 0); ch.cond = { dead: 1e9, erad: 1e9 }; dirty(ch); return true; }   // a body destroyed is also dead; the mark stays until the body is remade
  if (ch.cond.dead && c !== 'dead') return false;
  ch.cond[c] = dur || 1e9; if (c === 'dead') { ch.hp = Math.min(ch.hp, 0); ch.cond = ch.cond.erad ? { dead: 1e9, erad: 1e9 } : { dead: 1e9 }; }
  dirty(ch); return true;
}
function cure(ch, list) { let any = false; for (const c of list) if (ch.cond[c]) { delete ch.cond[c]; any = true; } dirty(ch); return any; }
function healChar(ch, n) {
  if (ch.cond.dead || ch.cond.stone) return 0;
  const before = ch.hp; ch.hp = Math.min(maxHP(ch), ch.hp + n);
  if (ch.hp > 0 && ch.cond.uncon) delete ch.cond.uncon;
  return ch.hp - before;
}
function fullRestore(ch) { ch.cond = {}; dirty(ch); ch.hp = maxHP(ch); ch.sp = maxSP(ch); }
function damageChar(ch, n, el, src) {
  if (ch.cond.dead) return 0;
  let dmg = n;
  if (el && el !== 'phys') { const r = resistOf(ch, el); dmg = dmg * 30 / (30 + Math.max(0, r)); }
  else { const b = ch.eq.body && ITEMS[ch.eq.body.id]; if (b && b.skill === 'plate' && skm(ch, 'plate') >= 3) dmg *= 0.67; }
  if (G.buffs.aegis) dmg *= 0.5;
  if (G.opts && G.opts.diff === 0) dmg *= 0.7; else if (G.opts && G.opts.diff === 2) dmg *= 1.3;
  dmg = Math.max(1, Math.round(dmg));
  const wasUp = ch.hp > 0;
  if (ch.hp - dmg <= 0 && wasUp && G.buffs.guardian && G.buffs.guardian.pow >= 1) { G.buffs.guardian.pow -= 1; if (G.buffs.guardian.pow < 1) delete G.buffs.guardian; ch.hp = 1; log(ch.name + ' is saved by the Guardian Spirit!', 'good'); return dmg; }
  ch.hp -= dmg;
  if (ch.cond.sleep) delete ch.cond.sleep;
  if (ch.hp <= 0) {
    const mh = maxHP(ch);
    if (ch.hp <= -Math.max(12, mh * 0.5)) { setCond(ch, 'dead'); log(ch.name + ' has died!', 'bad'); sfx('death'); }
    else if (wasUp) { ch.cond.uncon = 1e9; log(ch.name + ' falls unconscious!', 'bad'); sfx('down'); hint('down', 'A fallen hero wakes with any healing: a Mend spell, a Red Potion, a temple, or a night\u2019s rest.'); }
  }
  return dmg;
}
// --- inventory ---
function putInv(ch, it) { const i = ch.inv.indexOf(null); if (i < 0) return false; ch.inv[i] = it; return true; }
function giveItem(it, prefer) {
  const P_ = G.party; const order = [prefer == null ? P_.sel : prefer, 0, 1, 2, 3];
  for (const i of order) { const ch = P_.members[i]; if (ch && putInv(ch, it)) return ch; }
  return null;
}
function countItem(id) { let n = 0; for (const ch of G.party.members) { for (const it of ch.inv) if (it && it.id === id) n++; for (const s of EQ_SLOTS) if (ch.eq[s] && ch.eq[s].id === id) n++; } return n; }
function takeItems(id, n) { n = n || 1; for (const ch of G.party.members) for (let i = 0; i < ch.inv.length && n > 0; i++) if (ch.inv[i] && ch.inv[i].id === id) { ch.inv[i] = null; n--; } return n === 0; }
function slotFor(ch, it) {
  const d = ITEMS[it.id]; if (!d.slot) return null;
  if (d.slot === 'ring') return RING_SLOTS.find(s => !ch.eq[s]) || 'ring1';
  return d.slot;
}
function canEquip(ch, it) {
  const d = ITEMS[it.id]; if (!d.slot) return 'This cannot be worn or wielded.';
  if (d.skill && !ch.skills[d.skill]) return ch.name + ' lacks the ' + SKILLS[d.skill].n + ' skill.';
  if (isDown(ch)) return ch.name + ' cannot do that while fallen.';
  return null;
}
function autoEquip(ch, it) { if (canEquip(ch, it)) return false; const s = slotFor(ch, it); if (ch.eq[s]) return false; ch.eq[s] = it; dirty(ch); return true; }
function totalXPBonus(ch) { const l = ch.skills.learning; return 1 + (l ? (9 + l.l * l.m * 3) / 100 : 0) + (hired('scholar') ? 0.1 : 0); }
function giveXP(n, note) {
  for (const ch of G.party.members) if (!ch.cond.dead && !ch.cond.stone) ch.xp += Math.round(n * totalXPBonus(ch));
  if (G.party.members.some(canTrain)) hint('train', 'Someone has enough experience for a new level. Visit a training yard in town to claim it.');
  if (note) log('+' + fmt(n) + ' experience' + (typeof note === 'string' ? ', ' + note : ''), 'xp');
}
function canTrain(ch) { return ch.xp >= xpForLevel(ch.level + 1); }
function trainCost(ch) { return Math.round(25 * ch.level + 2.5 * ch.level * ch.level); }   // 525 gold at level 10, 3,000 at 30, 5,000 at 40
function levelUp(ch) { ch.level++; ch.skp += 5 + Math.floor(ch.level / 10); dirty(ch); ch.hp = maxHP(ch); ch.sp = maxSP(ch); }
function bestSkill(id) { let b = 0, who = null; const bonus = (id === 'merchant' && hired('factor')) || (id === 'perception' && hired('scout')) ? 4 : 0; if (bonus) { const r = bestSkillRaw(id); return { v: r.v + bonus, who: r.who }; } return bestSkillRaw(id); }
function bestSkillRaw(id) { let b = 0, who = null; for (const ch of G.party.members) { if (!canAct(ch)) continue; const s = ch.skills[id]; const v = s ? s.l * s.m : 0; if (v > b) { b = v; who = ch; } } return { v: b, who }; }
function priceMult(selling) { const b = bestSkill('merchant').v; const k = clamp(b * 0.025, 0, 0.6); return (selling ? 0.35 + k * 0.6 : 1.6 - k) * repPriceK(selling); }   // the Merchant skill, then the party's standing
function buyPrice(it) { return Math.max(1, Math.round(itemValue(it) * priceMult(false))); }
function sellPrice(it) { let v = itemValue(it) * priceMult(true); if (!it.idf) v *= 0.4; if (it.brk) v *= 0.3; if (ITEMS[it.id].kind === 'quest') return 0; return Math.max(1, Math.round(v)); }
function rankName(ch) { return CLASSES[ch.cls].ranks[ch.promo]; }
function knowsSpell(ch, id) { return !!ch.spells[id]; }
function canLearnSpell(ch, s) {
  const skl = ch.skills[s.school]; if (!skl) return 'Needs the ' + SKILLS[s.school].n + ' skill.';
  if (skl.m < spellRank(s)) return 'Needs ' + MASTERY[spellRank(s)] + ' in ' + SKILLS[s.school].n + '.';
  if (ch.spells[s.id]) return 'Already known.';
  return null;
}
function canLearnSkill(ch, id) {
  if (ch.skills[id]) return 'Already known.'; if (!skillCap(ch.cls, id)) return rankName(ch) + 's cannot learn this.';
  if ((id === 'light' || id === 'dark') && ch.promo < 1) return 'Requires a promotion first.';
  return null;
}
function canRankUp(ch, id, rank, guild) {   // guild: the id of the guild the teacher belongs to, if any
  const s = ch.skills[id]; if (!s) return 'Skill not known.'; if (s.m >= rank) return 'Already ' + MASTERY[s.m] + '.';
  if (s.m < rank - 1) return 'Must be ' + MASTERY[rank - 1] + ' first.';
  if (skillCap(ch.cls, id) < rank) return rankName(ch) + 's cannot become ' + MASTERY[rank] + '.';
  const lack = teachNeeds(ch, id, rank, guild).filter(n => !n.ok);
  if (lack.length) return 'Needs ' + lack.map(n => n.t).join(', and ') + '.';
  return null;
}
function hired(id) { const h = G.party && G.party.hires; return !!h && h.includes(id); }
function partyAlive() { return G.party.members.some(canAct); }
function partyHasClass(cls, tier) { return G.party.members.some(c => c.cls === cls && c.promo === tier); }
