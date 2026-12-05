// ===== Items: bases, enchantments, artifacts, generation =====
const ITEMS = {};
const WTYPES = {
  sword: { n: 'Sword', icon: 'sheet:2', dmg: [3, 3], rec: 1.5, val: 60 }, dagger: { n: 'Dagger', icon: 'dagger', dmg: [2, 3], rec: 1.05, val: 35 },
  axe: { n: 'Axe', icon: 'axe', dmg: [2, 6], rec: 1.85, val: 55 }, spear: { n: 'Spear', icon: 'sheet:1', dmg: [2, 5], rec: 1.6, val: 45 },
  mace: { n: 'Mace', icon: 'mace', dmg: [2, 4, 1], rec: 1.55, val: 50 }, staff: { n: 'Staff', icon: 'staff', dmg: [2, 4], rec: 1.7, val: 30 },
  bow: { n: 'Bow', icon: 'sheet:3', dmg: [2, 4], rec: 1.8, val: 60, slot: 'bow', kind: 'bow' },
};
const ATYPES = {
  leather: { n: 'Leather Armor', icon: 'leather', ac: [4, 3], slot: 'body', skill: 'leather', val: 50, pen: 0.05 },
  chain: { n: 'Chain Mail', icon: 'chain', ac: [6, 4], slot: 'body', skill: 'chain', val: 110, pen: 0.15 },
  plate: { n: 'Plate Armor', icon: 'plate', ac: [9, 5], slot: 'body', skill: 'plate', val: 220, pen: 0.25 },
  shield: { n: 'Shield', icon: 'sheet:0', ac: [3, 3], slot: 'off', skill: 'shield', val: 50, pen: 0.05 },
  helm: { n: 'Helm', icon: 'helm', ac: [2, 2], slot: 'helm', val: 40 }, boots: { n: 'Boots', icon: 'boots', ac: [2, 2], slot: 'boots', val: 35 },
  gloves: { n: 'Gauntlets', icon: 'gloves', ac: [1, 2], slot: 'gloves', val: 35 }, cloak: { n: 'Cloak', icon: 'cloak', ac: [1, 2], slot: 'cloak', val: 40 },
  belt: { n: 'Belt', icon: 'belt', ac: [1, 1], slot: 'belt', val: 30 },
};
const TIER_VAL = [1, 4, 12, 32, 75, 160];
for (const k in WTYPES) for (let t = 0; t < 6; t++) {
  const w = WTYPES[k];
  ITEMS[k + t] = { name: TIER_NAMES[t] + ' ' + w.n, kind: w.kind || 'weapon', slot: w.slot || 'main', skill: k, tier: t, dmg: [w.dmg[0], w.dmg[1] + t, (w.dmg[2] || 0) + t * 3], rec: w.rec, val: w.val * TIER_VAL[t], icon: w.icon + ':' + t };
}
for (const k in ATYPES) for (let t = 0; t < 6; t++) {
  const a = ATYPES[k];
  const soft = k === 'leather' || k === 'cloak' || k === 'boots' || k === 'belt';
  ITEMS[k + t] = { name: (soft ? ['Plain', 'Fine', 'Frostweave', 'Duskweave', 'Wyrmhide', 'Emberthread'][t] : TIER_NAMES[t]) + ' ' + a.n, kind: 'armor', slot: a.slot, skill: a.skill, tier: t, ac: a.ac[0] + a.ac[1] * t, val: a.val * TIER_VAL[t], icon: a.icon + ':' + t, pen: a.pen || 0 };
}
const RING_GEMS = ['Copper', 'Garnet', 'Moonstone', 'Amethyst', 'Emerald', 'Ruby'];
for (let t = 0; t < 6; t++) {
  ITEMS['ring' + t] = { name: RING_GEMS[t] + ' Ring', kind: 'ring', slot: 'ring', tier: t, val: 80 * TIER_VAL[t], icon: 'ring:' + t };
  ITEMS['amulet' + t] = { name: RING_GEMS[t] + ' Amulet', kind: 'amulet', slot: 'amulet', tier: t, val: 100 * TIER_VAL[t], icon: 'amulet:' + t };
  ITEMS['gem' + t] = { name: ['Quartz Chip', 'Topaz', 'Moonstone', 'Amethyst', 'Emerald', 'Fire Ruby'][t], kind: 'gem', tier: t, val: [40, 150, 400, 900, 2000, 5000][t], icon: 'gem:' + t, d: 'A gemstone. Any merchant will pay well for it.' };
}
Object.assign(ITEMS, {
  pot_red: { name: 'Red Potion', kind: 'potion', val: 30, icon: 'potion:red', d: 'Restores hit points.' },
  pot_blue: { name: 'Blue Potion', kind: 'potion', val: 40, icon: 'potion:blue', d: 'Restores spell points.' },
  pot_yellow: { name: 'Yellow Potion', kind: 'potion', val: 40, icon: 'potion:yellow', d: 'Cures weakness, fear and sleep, and quickens the drinker.' },
  pot_orange: { name: 'Orange Potion', kind: 'potion', val: 120, icon: 'potion:orange', d: 'Cures poison and disease.' },
  pot_green: { name: 'Green Potion', kind: 'potion', val: 140, icon: 'potion:green', d: 'Wards the whole party against the elements for a time.' },
  pot_purple: { name: 'Purple Potion', kind: 'potion', val: 150, icon: 'potion:purple', d: 'Restores both hit points and spell points.' },
  pot_white: { name: 'White Potion', kind: 'potion', val: 600, icon: 'potion:white', d: 'Cures every affliction short of death, even petrification and madness.' },
  bottle: { name: 'Empty Bottle', kind: 'bottle', val: 8, icon: 'potion:empty', d: 'Use a herb while carrying a bottle to brew a potion.' },
  herb_red: { name: 'Redcap Berries', kind: 'herb', val: 6, icon: 'herb:red', mk: 'pot_red', d: 'Brews a Red Potion. Use with an Empty Bottle.' },
  herb_blue: { name: 'Frostbloom', kind: 'herb', val: 10, icon: 'herb:cyan', mk: 'pot_blue', d: 'Brews a Blue Potion. Use with an Empty Bottle.' },
  herb_yellow: { name: 'Sunpetal', kind: 'herb', val: 8, icon: 'herb:yellow', mk: 'pot_yellow', d: 'Brews a Yellow Potion. Use with an Empty Bottle.' },
  herb_purple: { name: 'Gloomcap', kind: 'herb', val: 25, icon: 'herb:purple', mk: 'pot_purple', d: 'Brews a Purple Potion. Use with an Empty Bottle.' },
});
for (const s of STATS) ITEMS['ess_' + s] = { name: 'Essence of ' + STAT_NAME[s], kind: 'potion', val: 2500, icon: 'potion:black', stat: s, d: 'Permanently raises ' + STAT_NAME[s] + ' by 5.' };
const POT_MIX = { 'pot_red+pot_yellow': 'pot_orange', 'pot_blue+pot_yellow': 'pot_green', 'pot_blue+pot_red': 'pot_purple', 'pot_orange+pot_green': 'pot_white', 'pot_orange+pot_purple': 'pot_white', 'pot_green+pot_purple': 'pot_white' };
// --- enchantments ---
const ENCH = {
  hp: { n: 'of Life', mod: 'hp', k: 3, v: 14 }, sp: { n: 'of Mana', mod: 'sp', k: 3, v: 14 }, ac: { n: 'of Warding', mod: 'ac', k: 1, v: 30 },
  rfire: { n: 'of Fire Resistance', mod: 'rfire', k: 2, v: 10 }, rcold: { n: 'of Frost Resistance', mod: 'rcold', k: 2, v: 10 }, rshock: { n: 'of Storm Resistance', mod: 'rshock', k: 2, v: 10 },
  rpoison: { n: 'of Venom Resistance', mod: 'rpoison', k: 2, v: 10 }, rmagic: { n: 'of Magic Resistance', mod: 'rmagic', k: 2, v: 12 }, rall: { n: 'of Protection', mod: 'rall', k: 1, v: 40 },
  flame: { n: 'of Flame', w: 1, elem: 'fire', k: 1, v: 30 }, frost: { n: 'of Frost', w: 1, elem: 'cold', k: 1, v: 30 }, spark: { n: 'of Sparks', w: 1, elem: 'shock', k: 1, v: 30 },
  venom: { n: 'of Venom', w: 1, elem: 'poison', k: 1, v: 30 }, dawn: { n: 'of Dawn', w: 1, k: 1, v: 35, d: 'Double damage against the undead.' },
  vamp: { n: 'of Leeching', w: 1, k: 1, v: 45, d: 'Heals the wielder for a fifth of the damage dealt.' }, swift: { n: 'of Swiftness', w: 1, k: 1, v: 45, d: 'Recovers 20% faster.' },
  slay: { n: 'of Slaying', w: 1, k: 1, v: 30, dmgp: 1 },
};
for (const s of STATS) ENCH[s] = { n: 'of ' + STAT_NAME[s], mod: s, k: 1, v: 22 };
const ENCH_ARMOR = ['hp', 'sp', 'ac', 'rfire', 'rcold', 'rshock', 'rpoison', 'rmagic', 'rall'].concat(STATS, STATS);
const ENCH_WEAPON = ['flame', 'frost', 'spark', 'venom', 'dawn', 'vamp', 'swift', 'slay', 'slay', 'mig', 'acc', 'spd'];
// --- artifacts ---
const ARTIFACTS = {
  art_oathkeeper: { name: 'Oathkeeper', base: 'sword4', mods: { mig: 15, acc: 10 }, wspec: 'dawn', p: 10, d: 'The blade of the first Warden. It burns the dead.' },
  art_stormcaller: { name: 'Stormcaller', base: 'bow4', mods: { acc: 20, spd: 10 }, wspec: 'spark', p: 14, d: 'Its string hums before a storm.' },
  art_serpent: { name: "Serpent's Tooth", base: 'dagger4', mods: { spd: 20, lck: 10 }, wspec: 'venom', p: 14, d: 'A fang of green glass that never dries of venom.' },
  art_mountain: { name: 'Mountainbreaker', base: 'mace4', mods: { mig: 20, end: 15 }, wspec: 'slay', p: 12, d: 'Too heavy for any but the worthy.' },
  art_worldroot: { name: 'Worldroot', base: 'staff4', mods: { int: 15, per: 15, sp: 40 }, wspec: 'frost', p: 8, d: 'Cut from the oldest oak of Whisperwood.' },
  art_gorefang: { name: 'Gorefang', base: 'axe4', mods: { mig: 18 }, wspec: 'vamp', p: 10, d: 'It takes strength from the blood it spills.' },
  art_longwatch: { name: 'Longwatch', base: 'spear4', mods: { acc: 15, ac: 12 }, wspec: 'swift', p: 10, d: 'A sentinel’s spear that never tires.' },
  art_aegis: { name: 'Aegis of Highspire', base: 'shield4', mods: { rall: 20, ac: 10 }, d: 'The royal shield, emblazoned with the ember crown.' },
  art_dragonhide: { name: 'Wyrmhide Jerkin', base: 'leather4', mods: { rfire: 50, hp: 40 }, d: 'Supple, warm, and proof against flame.' },
  art_kingsplate: { name: "King's Plate", base: 'plate4', mods: { mig: 10, end: 15, ac: 10 }, d: 'Armor of the last true king.' },
  art_circlet: { name: "Seer's Circlet", base: 'helm4', mods: { int: 25, sp: 30 }, d: 'Thoughts come quicker beneath it.' },
  art_windboots: { name: 'Windstriders', base: 'boots4', mods: { spd: 30 }, d: 'They barely touch the ground.' },
  art_ogrefists: { name: 'Ogre Fists', base: 'gloves4', mods: { mig: 25 }, d: 'Crude gauntlets of terrible strength.' },
  art_shadowcloak: { name: 'Cloak of Dusk', base: 'cloak4', mods: { lck: 25, ac: 8, rmagic: 20 }, d: 'It drinks the light around you.' },
  art_phoenix: { name: 'Phoenix Pendant', base: 'amulet4', mods: { hp: 60, rfire: 30, per: 15 }, d: 'Warm as a living heart.' },
  art_pilgrimbell: { name: "Pilgrim's Bell", base: 'amulet4', mods: { rall: 15, hp: 30, sp: 30 }, d: 'A small bronze bell that makes no sound. The dead keep their distance from it.' },
  art_archmage: { name: "Archmage's Signet", base: 'ring4', mods: { sp: 60, int: 15 }, d: 'Sealed a hundred great workings.' },
};
for (const k in ARTIFACTS) { const a = ARTIFACTS[k], b = ITEMS[a.base]; ITEMS[k] = Object.assign({}, b, { name: a.name, mods: a.mods, wspec: a.wspec, wp: a.p, art: 1, val: b.val * 4 + 3000, d: a.d }); }
function mkItem(id, extra) { const it = { id, idf: 1 }; if (extra) Object.assign(it, extra); return it; }
function itemDef(it) { return ITEMS[it.id]; }
function itemName(it, plain) {
  const d = ITEMS[it.id]; if (!d) return it.id;
  let n = d.name;
  if (it.e && it.idf) n += ' ' + ENCH[it.e].n;
  if (!plain) { if (!it.idf) n += ' (unidentified)'; if (it.brk) n = 'Broken ' + n; }
  return n;
}
function itemValue(it) {
  const d = ITEMS[it.id]; let v = d.val || 0;
  if (it.e) v += ENCH[it.e].v * (it.p || 1) * (1 + (d.tier || 0) * 0.5);
  if (d.kind === 'potion' && it.p) v = Math.round(v * (0.6 + it.p / 25));
  if (d.kind === 'wand') v = Math.round(v * (0.25 + 0.75 * (it.c || 0) / d.wand.max));
  return Math.max(1, Math.round(v));
}
function itemLevel(it) { const d = ITEMS[it.id]; return (d.tier || 0) * 2 + (it.e ? 2 : 0) + (d.art ? 4 : 0); }
function itemIcon(it) { return ITEMS[it.id] ? ITEMS[it.id].icon : 'relic'; }
function enchPower(e, tl) { const en = ENCH[e]; return Math.round((2 + tl * 2 + rnd(tl * 2 + 1)) * (en.k || 1)); }
function addEnchant(it, tl) {
  const d = ITEMS[it.id]; const isW = d.kind === 'weapon' || d.kind === 'bow';
  it.e = pick(isW ? ENCH_WEAPON : ENCH_ARMOR); it.p = enchPower(it.e, tl); return it;
}
// random treasure item for treasure level 1..6
function genItem(tl, kind) {
  tl = clamp(tl, 1, 6);
  let tier = clamp(tl - 1 + pick([-1, 0, 0, 0, 1]), 0, 5);
  const r = kind ? -1 : rnd(100); let it;
  const want = k => kind === k;
  if (want('weapon') || (r >= 0 && r < 24)) { it = mkItem(pick(Object.keys(WTYPES)) + tier); if (chance(10 + tl * 8)) addEnchant(it, tl); }
  else if (want('armor') || (r >= 24 && r < 48)) { let k = pick(Object.keys(ATYPES)); it = mkItem(k + tier); if (chance(10 + tl * 8)) addEnchant(it, tl); }
  else if (want('acc') || (r >= 48 && r < 57)) { it = addEnchant(mkItem((chance(65) ? 'ring' : 'amulet') + tier), tl); }
  else if (want('potion') || (r >= 57 && r < 72)) { it = mkItem(pick(tl >= 3 ? ['pot_red', 'pot_blue', 'pot_yellow', 'pot_orange', 'pot_green', 'pot_purple', 'pot_red', 'pot_blue'] : ['pot_red', 'pot_red', 'pot_blue', 'pot_yellow']), { p: 6 + tl * 5 + rnd(8) }); if (tl >= 5 && chance(6)) it = mkItem('ess_' + pick(STATS)); else if (tl >= 4 && chance(8)) it = mkItem('pot_white', { p: 20 }); }
  else if (want('scroll') || (r >= 72 && r < 81)) { const sp = pick(SPELL_LIST.filter(s => s.lv <= Math.min(8, tl + 3) && !s.noScroll)); it = mkItem('scroll_' + sp.id, { p: 3 + tl * 2 }); }
  else if (want('book') || (r >= 81 && r < 86)) { const sp = pick(SPELL_LIST.filter(s => s.lv <= Math.min(8, tl + 2) && s.lv >= Math.max(1, tl - 2) && (tl >= 4 || (s.school !== 'light' && s.school !== 'dark')))); it = mkItem('book_' + sp.id); }
  else if (want('gem') || (r >= 86 && r < 93)) it = mkItem('gem' + tier);
  else if (want('wand') || (r >= 93 && r < 96)) it = genWand(tl);
  else it = mkItem(pick(['bottle', 'herb_red', 'herb_blue', 'herb_yellow', 'bottle', 'herb_purple']));
  const d = ITEMS[it.id];
  if (it.e || ((d.kind === 'weapon' || d.kind === 'bow' || d.kind === 'armor') && tier >= 2)) it.idf = 0;
  return it;
}
function itemLines(it) { // description lines for tooltips
  const d = ITEMS[it.id], L = [];
  if (!d) return L;
  if (d.kind === 'weapon' || d.kind === 'bow') { L.push('Damage ' + diceStr(d.dmg) + (d.kind === 'bow' ? ' (ranged)' : '')); L.push('Skill: ' + SKILLS[d.skill].n + ' · Recovery ' + d.rec.toFixed(1) + 's'); }
  if (d.ac) L.push('Armor +' + d.ac + (d.skill ? ' · Skill: ' + SKILLS[d.skill].n : ''));
  if (!it.idf) { L.push('<i>Not identified. Its properties are unknown.</i>'); return L; }
  if (it.e) { const en = ENCH[it.e]; if (en.mod) L.push('<b>' + modText(en.mod, it.p) + '</b>'); else if (en.elem) L.push('<b>+1d' + (3 + (it.p >> 1)) + ' ' + RES_NAME[en.elem] + ' damage</b>'); else if (en.dmgp) L.push('<b>+' + it.p + ' damage</b>'); else L.push('<b>' + en.d + '</b>'); }
  if (d.mods) for (const k in d.mods) L.push('<b>' + modText(k, d.mods[k]) + '</b>');
  if (d.wspec) { const en = ENCH[d.wspec]; L.push('<b>' + (en.elem ? '+1d' + (3 + (d.wp >> 1)) + ' ' + RES_NAME[en.elem] + ' damage' : en.dmgp ? '+' + d.wp + ' damage' : en.d) + '</b>'); }
  if (d.kind === 'potion' && it.p) L.push('Potency ' + it.p);
  if (d.kind === 'wand') for (const l of wandLines(it)) L.push(l);
  if (d.d) L.push('<i>' + d.d + '</i>');
  return L;
}
function modText(k, v) {
  if (STAT_NAME[k]) return '+' + v + ' ' + STAT_NAME[k];
  if (k === 'hp') return '+' + v + ' Hit Points'; if (k === 'sp') return '+' + v + ' Spell Points'; if (k === 'ac') return '+' + v + ' Armor Class';
  if (k === 'rall') return '+' + v + ' to all resistances'; if (k[0] === 'r') return '+' + v + ' ' + RES_NAME[k.slice(1)] + ' resistance';
  return k + ' ' + v;
}
