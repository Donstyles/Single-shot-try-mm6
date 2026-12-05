// ===== Monsters =====
const MON = {};
function defMon(id, name, row, lvl, o) {
  o = o || {};
  const avg = (2 + lvl * 0.85) * (o.dmgM || 1), n = 1 + Math.floor(lvl / 6), b = Math.floor(lvl / 4), s = Math.max(2, Math.round(2 * (avg - b) / n - 1));
  MON[id] = Object.assign({
    id, name, row, lvl, hp: Math.round((lvl * lvl * 0.2 + lvl * 5 + 5) * (o.hpM || 1)), ac: Math.round(lvl * 1.5 + 2), dmg: [n, s, b], dtype: 'phys',
    xp: Math.round((lvl * lvl * 2 + lvl * 20 + 15) * (o.xpM || 1)), gold: [lvl * 2, lvl * 7 + 4], tl: clamp(1 + Math.floor(lvl / 6), 1, 6), drop: 12, spd: 2.5, rec: 2.2, sight: 8, res: {},
  }, o);
}
const tH = (h, s, l) => ({ h, s: s == null ? 1 : s, l: l == null ? 1 : l });
const SKIN = [70, 165]; // goblin skin hue band
// --- goblins ---
defMon('gob1', 'Goblin Grunt', 8, 1, { flee: 0.25, fam: 'goblin' });
defMon('gob2', 'Goblin Raider', 8, 6, { tint: tH(-35, 1, 0.92), flee: 0.2, fam: 'goblin' });
defMon('gob3', 'Rime Goblin', 8, 18, { tint: [{ only: SKIN, set: 200, l: 1.1 }], res: { cold: 60 }, fam: 'goblin' });
defMon('gsp1', 'Goblin Skirmisher', 10, 2, { flee: 0.25, fam: 'goblin' });
defMon('gsp2', 'Goblin Impaler', 10, 8, { tint: tH(-35, 1, 0.92), fam: 'goblin' });
defMon('gsp3', 'Rime Lancer', 10, 20, { tint: [{ only: SKIN, set: 200, l: 1.1 }], res: { cold: 60 }, fam: 'goblin' });
defMon('gax1', 'Goblin Chopper', 12, 3, { dmgM: 1.25, rec: 2.3, fam: 'goblin' });
defMon('gax2', 'Goblin Reaver', 12, 10, { tint: tH(-35, 1, 0.92), dmgM: 1.25, rec: 2.3, fam: 'goblin' });
defMon('gax3', 'Rime Berserker', 12, 22, { tint: [{ only: SKIN, set: 200, l: 1.1 }], dmgM: 1.3, rec: 1.8, res: { cold: 60 }, fam: 'goblin' });
defMon('gar1', 'Goblin Slinger', 14, 2, { ranged: { col: '#a0938e', range: 6 }, dmgM: 0.8, flee: 0.3, keep: 3, fam: 'goblin' });
defMon('gar2', 'Goblin Sniper', 14, 9, { tint: tH(-35, 1, 0.92), ranged: { col: '#a0938e', range: 7 }, dmgM: 0.9, keep: 3, fam: 'goblin' });
defMon('gar3', 'Rime Hunter', 14, 21, { tint: [{ only: SKIN, set: 200, l: 1.1 }], ranged: { col: '#8aebf1', range: 8 }, dtype: 'cold', keep: 4, res: { cold: 60 }, fam: 'goblin' });
defMon('gsh1', 'Goblin Shaman', 8, 4, { tint: [{ only: [330, 30], set: 280 }], cast: { elem: 'fire', ch: 70, col: '#f47e1b', range: 6, m: 1.2 }, hpM: 0.8, keep: 3, fam: 'goblin' });
defMon('gsh2', 'Goblin Hexer', 8, 11, { tint: [{ only: [330, 30], set: 280 }, { only: SKIN, h: -35 }], cast: { elem: 'magic', ch: 70, col: '#cd6093', range: 7, m: 1.2 }, fx: { eff: 'curse', ch: 20 }, hpM: 0.8, keep: 3, fam: 'goblin' });
// --- beasts ---
defMon('bat1', 'Cave Bat', 28, 1, { fly: 1, spd: 4, rec: 1.4, hpM: 0.6, dmgM: 0.7, gold: [0, 0], drop: 0, fam: 'bat' });
defMon('bat2', 'Blood Bat', 28, 9, { tint: tH(0, 1, 1), fly: 1, spd: 4.2, rec: 1.4, hpM: 0.6, dmgM: 0.8, fx: { eff: 'disease', ch: 15 }, gold: [0, 0], drop: 2, fam: 'bat', tintc: 1 });
defMon('bat3', 'Frost Bat', 28, 19, { fly: 1, spd: 4.4, rec: 1.3, hpM: 0.6, dmgM: 0.8, dtype: 'cold', res: { cold: 80 }, gold: [0, 0], drop: 2, fam: 'bat' });
defMon('slime1', 'Amber Ooze', 26, 2, { spd: 1.5, res: { phys: 40 }, gold: [0, 6], fam: 'ooze' });
defMon('slime2', 'Brine Ooze', 26, 8, { tint: tH(170), spd: 1.6, res: { phys: 50, cold: 50 }, dtype: 'cold', gold: [0, 20], fam: 'ooze' });
defMon('slime3', 'Bog Ooze', 26, 13, { tint: tH(75), spd: 1.6, res: { phys: 50, poison: 200 }, dtype: 'poison', fx: { eff: 'poison', ch: 30 }, fam: 'ooze' });
defMon('slime4', 'Magma Ooze', 26, 26, { tint: tH(-18, 1.3, 0.95), spd: 1.8, res: { phys: 50, fire: 200, cold: -50 }, dtype: 'fire', fam: 'ooze' });
defMon('spider1', 'Cave Spider', 24, 3, { spd: 3.2, fx: { eff: 'poison', ch: 25 }, gold: [0, 4], fam: 'spider' });
defMon('spider2', 'Marsh Stalker', 24, 12, { tint: tH(95), spd: 3.3, fx: { eff: 'poison', ch: 35 }, gold: [0, 10], fam: 'spider' });
defMon('spider3', 'Sand Scuttler', 24, 15, { tint: tH(35, 0.8, 1.3), spd: 3.5, fx: { eff: 'weak', ch: 30 }, gold: [0, 10], fam: 'spider' });
defMon('spider4', 'Ash Widow', 24, 27, { tint: tH(0, 0.4, 0.6), spd: 3.5, fx: { eff: 'para', ch: 18 }, res: { fire: 50 }, fam: 'spider' });
// --- wild beasts ---
defMon('wolf1', 'Grey Wolf', 0, 3, { crit: 'wolf', spd: 3.6, rec: 1.9, gold: [0, 0], drop: 3, fam: 'beast' });
defMon('wolf2', 'Dire Wolf', 0, 11, { crit: 'wolf', tint: tH(0, 0.6, 0.66), spd: 3.7, rec: 1.8, dmgM: 1.1, gold: [0, 0], drop: 4, fam: 'beast' });
defMon('wolf3', 'Winter Wolf', 0, 20, { crit: 'wolf', tint: tH(0, 0.35, 1.5), spd: 3.8, rec: 1.8, dtype: 'cold', res: { cold: 70 }, gold: [0, 0], drop: 4, fam: 'beast' });
defMon('wolf4', 'Gloam Wolf', 0, 31, { crit: 'wolf', tint: [{ set: 270, s: 2.2, l: 0.5 }], spd: 3.9, rec: 1.7, dmgM: 1.1, fx: { eff: 'fear', ch: 10 }, res: { dark: 60 }, gold: [0, 0], drop: 5, fam: 'beast' });
defMon('boar1', 'Wild Boar', 0, 4, { crit: 'boar', spd: 3.0, rec: 2.4, hpM: 1.3, dmgM: 1.1, gold: [0, 0], drop: 3, fam: 'beast' });
defMon('boar2', 'Marsh Tusker', 0, 13, { crit: 'boar', tint: tH(40, 0.8, 0.8), spd: 3.0, rec: 2.3, hpM: 1.35, dmgM: 1.1, gold: [0, 0], drop: 4, fam: 'beast' });
defMon('boar3', 'Razorback', 0, 15, { crit: 'boar', tint: tH(8, 1.2, 1.15), spd: 3.2, rec: 2.2, hpM: 1.3, dmgM: 1.2, gold: [0, 0], drop: 4, fam: 'beast' });
defMon('stag1', 'Wild Stag', 0, 7, { crit: 'stag', spd: 3.8, rec: 2.3, dmgM: 1.15, flee: 0.35, gold: [0, 0], drop: 3, fam: 'beast' });
defMon('stag2', 'Pale Stag', 0, 30, { crit: 'stag', tint: tH(0, 0.2, 1.45), spd: 4.0, rec: 2.0, dmgM: 1.2, dtype: 'magic', res: { magic: 50, dark: 50 }, gold: [0, 0], drop: 6, fam: 'beast' });
defMon('badger1', 'Badger', 0, 2, { crit: 'badger', spd: 2.6, rec: 2.0, hpM: 1.15, gold: [0, 0], drop: 2, fam: 'beast' });
defMon('badger2', 'Rock Badger', 0, 9, { crit: 'badger', tint: tH(20, 1.4, 0.85), spd: 2.7, rec: 1.9, hpM: 1.3, ac: 22, gold: [0, 0], drop: 4, fam: 'beast' });
// --- humans ---
defMon('bandit1', 'Bandit', 22, 5, { ranged: { col: '#cfc6b8', range: 6 }, fx: { eff: 'steal', ch: 15 }, flee: 0.2, keep: 3, fam: 'outlaw' });
defMon('bandit2', 'Smuggler', 22, 9, { tint: tH(-90), ranged: { col: '#cfc6b8', range: 7 }, fx: { eff: 'steal', ch: 20 }, keep: 3, fam: 'outlaw' });
defMon('bandit3', 'Dune Raider', 22, 14, { tint: tH(120, 0.7, 1.2), ranged: { col: '#cfc6b8', range: 7 }, keep: 3, fam: 'outlaw' });
defMon('bandit4', 'Assassin', 22, 23, { tint: tH(0, 0.2, 0.55), ranged: { col: '#71aa34', range: 8 }, fx: { eff: 'poison', ch: 40 }, keep: 4, spd: 3, fam: 'outlaw' });
defMon('poacher1', 'Poacher', 4, 5, { tint: [{ only: [185, 260], set: 30, s: 0.8, l: 0.8 }], ranged: { col: '#cfc6b8', range: 7 }, keep: 4, fam: 'outlaw' });
defMon('poacher2', 'Marksman', 4, 16, { tint: [{ only: [185, 260], set: 0, s: 0.9, l: 0.8 }], ranged: { col: '#cfc6b8', range: 8 }, keep: 4, dmgM: 1.15, fam: 'outlaw' });
defMon('thug1', 'Brigand', 0, 6, { tint: [{ only: [185, 260], set: 20, s: 0.6, l: 0.7 }], hpM: 1.2, fam: 'outlaw' });
defMon('knight2', 'Black Guard', 0, 22, { tint: [{ only: [185, 260], s: 0.15, l: 0.5 }], hpM: 1.3, ac: 44, fam: 'knight' });
defMon('knight3', 'Doom Knight', 0, 34, { tint: [{ only: [185, 260], set: 0, s: 1, l: 0.6 }], hpM: 1.4, ac: 64, dmgM: 1.15, fam: 'knight' });
defMon('cult1', 'Cult Initiate', 2, 10, { tint: [{ only: [185, 260], set: 0, s: 1, l: 0.85 }], fam: 'cult' });
defMon('cult2', 'Cinder Zealot', 2, 16, { tint: [{ only: [185, 260], set: 15, s: 1.2 }], cast: { elem: 'fire', ch: 55, col: '#f47e1b', range: 7, m: 1.25 }, res: { fire: 50 }, keep: 3, fam: 'cult' });
defMon('cult3', 'Ember Priest', 2, 28, { tint: [{ only: [185, 260], set: 35, s: 1.3, l: 1.1 }], cast: { elem: 'fire', ch: 65, col: '#f4b41b', range: 8, m: 1.35, aoe: 1 }, res: { fire: 75 }, keep: 4, fam: 'cult' });
defMon('mage1', 'Hedge Wizard', 6, 8, { tint: [{ only: [185, 260], set: 290, s: 0.9 }], cast: { elem: 'shock', ch: 75, col: '#fff275', range: 7, m: 1.2 }, hpM: 0.7, keep: 4, fam: 'mage' });
defMon('mage2', 'Warlock', 6, 20, { tint: [{ only: [185, 260], set: 330, s: 0.9, l: 0.8 }], cast: { elem: 'shock', ch: 75, col: '#fff275', range: 8, m: 1.3 }, hpM: 0.75, keep: 4, fam: 'mage' });
defMon('mage3', 'Voidcaller', 6, 33, { tint: [{ only: [185, 260], set: 280, s: 0.7, l: 0.5 }], cast: { elem: 'dark', ch: 80, col: '#8e478c', range: 8, m: 1.4 }, hpM: 0.8, fx: { eff: 'curse', ch: 15 }, keep: 4, fam: 'mage' });
// --- undead & fiends ---
defMon('skel1', 'Bone Acolyte', 18, 7, { undead: 1, res: { magic: 50, poison: 200, cold: 40 }, fam: 'undead' });
defMon('skel2', 'Grave Priest', 18, 15, { tint: tH(120, 0.8), undead: 1, cast: { elem: 'dark', ch: 55, col: '#8e478c', range: 7, m: 1.2 }, fx: { eff: 'curse', ch: 8 }, res: { magic: 50, poison: 200, cold: 40 }, keep: 3, fam: 'undead' });
defMon('skel3', 'Lich', 18, 32, { tint: tH(-110, 1.3), undead: 1, cast: { elem: 'cold', ch: 70, col: '#8aebf1', range: 8, m: 1.4, aoe: 1 }, fx: { eff: 'para', ch: 12 }, res: { magic: 60, poison: 200, cold: 100 }, keep: 4, fam: 'undead' });
defMon('ghost1', 'Wisp', 30, 8, { fly: 1, ghost: 1, undead: 1, dtype: 'cold', res: { phys: 45, poison: 200, cold: 80 }, spd: 2.2, gold: [0, 0], drop: 6, fam: 'undead' });
defMon('ghost2', 'Specter', 30, 15, { tint: tH(60), fly: 1, ghost: 1, undead: 1, dtype: 'magic', fx: { eff: 'fear', ch: 12 }, res: { phys: 50, poison: 200, magic: 40 }, spd: 2.4, gold: [0, 0], drop: 8, fam: 'undead' });
defMon('ghost3', 'Banshee', 30, 30, { tint: tH(140, 0.6, 1.25), fly: 1, ghost: 1, undead: 1, dtype: 'magic', fx: { eff: 'drain', ch: 40 }, res: { phys: 70, poison: 200, magic: 50 }, spd: 2.8, gold: [0, 0], drop: 10, fam: 'undead' });
defMon('ghost4', 'Frost Wraith', 30, 21, { tint: tH(-20, 0.5, 1.35), fly: 1, ghost: 1, undead: 1, dtype: 'cold', fx: { eff: 'para', ch: 10 }, res: { phys: 60, poison: 200, cold: 200, fire: -50 }, spd: 2.5, gold: [0, 0], drop: 8, fam: 'undead' });
defMon('shade1', 'Shade', 16, 13, { ac: 34, hpM: 0.8, dtype: 'dark', res: { phys: 30, dark: 100 }, spd: 3, fam: 'shade' });
defMon('shade2', 'Night Stalker', 16, 24, { tint: tH(0, 1, 1.3), ac: 52, hpM: 0.85, dtype: 'dark', fx: { eff: 'weak', ch: 25 }, res: { phys: 30, dark: 100 }, spd: 3.2, fam: 'shade' });
defMon('shade3', 'Dread Wraith', 16, 35, { ac: 70, hpM: 0.9, dtype: 'dark', fx: { eff: 'curse', ch: 25 }, res: { phys: 40, dark: 200 }, spd: 3.3, fam: 'shade', scale: 1 });
defMon('imp1', 'Imp', 20, 11, { dtype: 'fire', res: { fire: 100, cold: -50 }, spd: 3, fam: 'fiend' });
defMon('imp2', 'Hellion', 20, 24, { tint: tH(25, 1.2), cast: { elem: 'fire', ch: 50, col: '#f47e1b', range: 7, m: 1.2 }, res: { fire: 200, cold: -50 }, spd: 3, fam: 'fiend' });
defMon('imp3', 'Pit Fiend', 20, 36, { tint: tH(-60, 1, 0.75), dmgM: 1.2, hpM: 1.2, cast: { elem: 'fire', ch: 40, col: '#e6482e', range: 7, m: 1.3, aoe: 1 }, res: { fire: 200, magic: 30 }, spd: 3.1, fam: 'fiend' });
defMon('pilgrim1', 'Risen Pilgrim', 18, 10, { tint: tH(200, 0.5, 0.85), undead: 1, res: { poison: 200, cold: 40 }, fam: 'undead' });
defMon('pilgrim2', 'Hollow Archer', 22, 11, { tint: tH(0, 0.15, 0.8), undead: 1, ranged: { col: '#a8b0c0', range: 8 }, keep: 3, dmgM: 0.9, res: { poison: 200 }, fam: 'undead' });
defMon('mourner', 'Mourner', 30, 12, { tint: tH(40, 0.4, 0.8), fly: 1, ghost: 1, undead: 1, cast: { elem: 'dark', ch: 60, col: '#8e478c', range: 7, m: 1.1 }, hpM: 0.7, keep: 3, res: { phys: 40, poison: 200 }, gold: [0, 0], drop: 6, fam: 'undead' });
// --- bosses ---
const BOSS = { boss: 1, scale: 2, drop: 100, flee: 0, sight: 10 };
const defBoss = (id, name, row, lvl, o) => defMon(id, name, row, lvl, Object.assign({}, BOSS, { hpM: 4, xpM: 6, dmgM: 1.15 }, o));
defBoss('boss_grukk', 'Grukk Skullsplitter', 12, 5, { fam: 'goblin', hpM: 4, dmgM: 1.1 });
defBoss('boss_brood', 'The Broodmother', 24, 6, { fx: { eff: 'poison', ch: 40 }, fam: 'spider', hpM: 3.5 });
defBoss('boss_marta', 'Red Marta', 22, 10, { tint: tH(120), ranged: { col: '#e6482e', range: 7 }, fam: 'outlaw' });
defBoss('boss_barrow', 'The Barrow King', 18, 12, { undead: 1, cast: { elem: 'cold', ch: 40, col: '#8aebf1', range: 7, m: 1.2 }, res: { magic: 50, poison: 200 }, fam: 'undead' });
defBoss('boss_brack', 'Captain Brack', 0, 13, { tint: [{ only: [185, 260], set: 150, s: 0.6, l: 0.7 }], fam: 'outlaw' });
defBoss('boss_bellkeeper', 'The Bellkeeper', 0, 15, { scale: 3, tint: [{ only: [185, 260], set: 235, s: 0.35, l: 0.55 }], undead: 1, fx: { eff: 'fear', ch: 10 }, res: { poison: 200, dark: 50 }, hpM: 4, fam: 'undead' });
defBoss('boss_tide', 'The Drowned Hierophant', 30, 16, { tint: tH(-30, 1.2), fly: 1, ghost: 1, undead: 1, cast: { elem: 'cold', ch: 60, col: '#8aebf1', range: 8, m: 1.3, aoe: 1 }, res: { phys: 50, poison: 200, cold: 200 }, fam: 'undead' });
defBoss('boss_gutter', 'The Gutter Prince', 6, 14, { tint: [{ only: [185, 260], set: 100, s: 0.5, l: 0.6 }], fx: { eff: 'poison', ch: 35 }, spd: 3.4, rec: 1.5, fam: 'outlaw' });
defBoss('boss_morwen', 'Mother Morwen', 18, 19, { tint: tH(60, 1.1), cast: { elem: 'poison', ch: 65, col: '#71aa34', range: 8, m: 1.3, aoe: 1 }, fx: { eff: 'disease', ch: 12 }, res: { poison: 200, magic: 40 }, fam: 'cult' });
defBoss('boss_maw', 'The Amber Maw', 26, 18, { scale: 3, spd: 1.8, res: { phys: 50 }, fx: { eff: 'break', ch: 15 }, hpM: 6, fam: 'ooze' });
defBoss('boss_khepra', 'Sand King Khepra', 18, 22, { tint: tH(-150, 1.3, 1.1), undead: 1, cast: { elem: 'fire', ch: 45, col: '#f4b41b', range: 8, m: 1.3 }, fx: { eff: 'curse', ch: 25 }, res: { magic: 50, poison: 200, fire: 60 }, fam: 'undead' });
defBoss('boss_prophet', 'The Cinder Prophet', 2, 24, { tint: [{ only: [185, 260], set: 40, s: 1.4, l: 1.2 }], cast: { elem: 'fire', ch: 70, col: '#f4b41b', range: 8, m: 1.4, aoe: 1 }, res: { fire: 200 }, fam: 'cult' });
defBoss('boss_sentinel', 'The Vault Sentinel', 0, 24, { tint: [{ only: [185, 260], set: 46, s: 1.3, l: 1.2 }], ac: 55, res: { phys: 30, magic: 30 }, fam: 'knight' });
defBoss('boss_jarl', 'Jarl Hrimgar', 12, 26, { tint: [{ only: SKIN, set: 200, l: 1.1 }], dtype: 'cold', res: { cold: 200, fire: -30 }, fam: 'goblin' });
defBoss('boss_rimelich', 'The Rime Lich', 18, 30, { tint: tH(-110, 1.3), undead: 1, cast: { elem: 'cold', ch: 70, col: '#8aebf1', range: 9, m: 1.4, aoe: 1 }, fx: { eff: 'para', ch: 20 }, res: { magic: 60, poison: 200, cold: 200 }, fam: 'undead' });
defBoss('boss_tyrant', 'The Forge Tyrant', 20, 34, { tint: tH(15, 1.3, 1.1), cast: { elem: 'fire', ch: 45, col: '#f47e1b', range: 8, m: 1.4, aoe: 1 }, res: { fire: 200, phys: 25 }, fam: 'fiend' });
defBoss('boss_gate', 'Azgaroth the Gatekeeper', 20, 37, { tint: tH(-70, 1, 0.8), cast: { elem: 'dark', ch: 50, col: '#8e478c', range: 8, m: 1.4 }, fx: { eff: 'fear', ch: 25 }, res: { fire: 200, dark: 100, magic: 40 }, fam: 'fiend' });
defBoss('boss_pale', 'The Pale Regent', 16, 38, { tint: tH(0, 0, 2.6), dtype: 'dark', cast: { elem: 'dark', ch: 45, col: '#cfc6b8', range: 8, m: 1.3 }, fx: { eff: 'drain', ch: 40 }, res: { phys: 40, dark: 200, magic: 40 }, ac: 70, fam: 'shade' });
defBoss('boss_malgrim', 'Malgrim the Hollow King', 18, 45, { scale: 3, tint: tH(-60, 1.4, 0.8), undead: 1, hpM: 5, dmgM: 1.15, xpM: 12, cast: { elem: 'dark', ch: 55, col: '#e6482e', range: 9, m: 1.25, aoe: 1 }, fx: { eff: 'curse', ch: 30 }, res: { magic: 60, poison: 200, dark: 200, phys: 30, fire: 30, cold: 30, shock: 30 }, fam: 'undead' });
MON.bat2.tint = tH(-25, 1.6, 0.85);
MON.bat3.tint = tH(-60, 0.9, 1.5);
MON.gob3.name = 'Rime Goblin';
// afflictions that the lists above leave out. fx is the first touch a creature carries, fx2 a second.
MON.ghost1.fx = { eff: 'sleep', ch: 12 }; MON.mourner.fx = { eff: 'sleep', ch: 15 };          // the cold light of a wisp and the keening of a mourner lull the living to sleep
MON.mage2.fx = { eff: 'stone', ch: 8 }; MON.boss_sentinel.fx = { eff: 'stone', ch: 12 }; MON.skel3.fx2 = { eff: 'stone', ch: 6 };   // turned to stone
MON.shade1.fx = { eff: 'insane', ch: 8 }; MON.ghost3.fx2 = { eff: 'insane', ch: 12 }; MON.mage3.fx2 = { eff: 'insane', ch: 10 };    // driven out of their wits
MON.imp3.fx = { eff: 'erad', ch: 3 }; MON.boss_tyrant.fx = { eff: 'erad', ch: 6 }; MON.boss_malgrim.fx2 = { eff: 'erad', ch: 5 };   // a body burned away entirely
