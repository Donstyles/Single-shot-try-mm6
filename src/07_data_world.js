// ===== World: regions, towns, buildings, dungeons =====
const BUILDINGS = {};
function bld(id, name, kind, keeper, o) { BUILDINGS[id] = Object.assign({ id, name, kind, keeper, lvl: 1 }, o || {}); }
const EL = ['fire', 'air', 'water', 'earth'], SELF = ['spirit', 'mind', 'body'];
// --- Millhaven (Greenhollow) ---
bld('mh_hall', "Reeve's Hall", 'townhall', 'Reeve Aldous', { npcs: ['reeve'], town: 'millhaven' });
bld('mh_tavern', 'The Gilded Acorn', 'tavern', 'Marta Applewhite', { town: 'millhaven', npcs: ['bard'], rumors: ['r_warren', 'r_trainers1', 'r_herbs', 'r_waystone', 'r_tb'] });
bld('mh_weapon', "Hale's Edge", 'weapon', 'Hale the Smith', { lvl: 1 });
bld('mh_armor', 'The Stout Buckler', 'armor', 'Odo Ironhand', { lvl: 1 });
bld('mh_temple', 'Chapel of the Hearth', 'temple', 'Sister Wynn', {});
bld('mh_training', 'Millhaven Drill Yard', 'training', 'Sergeant Brock', { cap: 12, teach: { skills: ['bodybuilding', 'meditation', 'learning'], rank: 2, cost: 500 } });
bld('mh_general', "Pennywort's Sundries", 'general', 'Pip Pennywort', { lvl: 1 });
bld('mh_guild_el', 'Initiate Hall of Elements', 'guild', 'Adept Corin', { schools: EL, max: 3 });
bld('mh_guild_cl', 'Initiate Hall of the Self', 'guild', 'Brother Anselm', { schools: SELF, max: 3 });
bld('mh_magic', 'The Bubbling Flask', 'magic', 'Old Mirren', { lvl: 1, npcs: ['mirren'] });
bld('mh_stable', 'Millhaven Stables', 'stable', 'Jory', { routes: [['thornwick', 60, 2, [0, 3]], ['highspire', 80, 2, [1, 4]], ['portbrine', 80, 2, [2, 5]], ['amberwell', 120, 3, [6]]] });   // a route: town, fare, days on the road, the weekdays it leaves (0 = Moonday)
bld('mh_bank', 'Granary Counting-House', 'bank', 'Clerk Finch', {});
bld('mh_house1', "Tobin's Farmhouse", 'house', 'Farmer Tobin', { npcs: ['tobin'] });
// --- Thornwick (Whisperwood) ---
bld('tw_hall', "Warden's Lodge", 'townhall', 'Lady Ysolde', { npcs: ['ysolde'], town: 'thornwick' });
bld('tw_tavern', 'The Hollow Stump', 'tavern', 'Big Rowan', { town: 'thornwick', npcs: ['rowan'], rumors: ['r_hideout', 'r_barrow', 'r_fenn', 'r_bracken', 'r_mix'] });
bld('tw_weapon', 'Fletcher & Blade', 'weapon', 'Ansa Fletcher', { lvl: 2 });
bld('tw_armor', 'Hide & Hauberk', 'armor', 'Tanner Brom', { lvl: 2 });
bld('tw_temple', 'Shrine of the Green Mother', 'temple', 'Keeper Lys', {});
bld('tw_general', 'The Pack Mule', 'general', 'Dunstan', { lvl: 2 });
bld('tw_training', 'Rangers’ Proving Ground', 'training', 'Drillmaster Kell', { cap: 20 });
bld('tw_guild_el', 'Whisperwood Circle of Elements', 'guild', 'Adept Liriel', { schools: EL, max: 5 });
bld('tw_stable', 'Thornwick Stables', 'stable', 'Hob', { routes: [['millhaven', 60, 2, [1, 4]], ['bogwater', 120, 3, [2, 5]], ['rimehold', 200, 4, [0]]] });
bld('tw_house1', "Ranger-Captain's Cabin", 'house', 'Captain Fenn', { npcs: ['fenn'] });
bld('tw_house2', "Hermit's Hollow", 'house', 'Old Bracken', { npcs: ['bracken'], struct: 10 });
bld('tw_house3', "Tinker's Cottage", 'house', 'Nimble Sorrel', { npcs: ['sorrel'] });
// --- Port Brine (Saltcoast) ---
bld('pb_hall', "Harbormaster's Office", 'townhall', 'Admiral Corvane', { npcs: ['corvane'], town: 'portbrine' });
bld('pb_tavern', 'The Mariner’s Rest', 'tavern', 'One-Eyed Sal', { town: 'portbrine', npcs: ['sal'], rumors: ['r_grotto', 'r_sunken', 'r_armor', 'r_enchant', 'r_bank'] });
bld('pb_dock', 'Brine Docks', 'dock', 'Ferryman Tolly', { routes: [['bogwater', 150, 3, [0, 3]], ['rimehold', 220, 5, [5]], ['amberwell', 150, 3, [1, 4]], ['cinderwatch', 300, 5, [2]]] });
bld('pb_weapon', "The Cutlass Rack", 'weapon', 'Harl Brannoc', { lvl: 3 });
bld('pb_armor', "Anchor & Mail", 'armor', 'Greta Stormhand', { lvl: 3, teach: { skills: ['shield', 'leather', 'chain', 'plate'], rank: 2, cost: 800 } });
bld('pb_magic', "Tidewife's Remedies", 'magic', 'Tidewife Una', { lvl: 3 });
bld('pb_temple', 'Temple of the Tides', 'temple', 'Father Marsh', {});
bld('pb_bank', 'Saltcoast Exchange', 'bank', 'Factor Voss', {});
bld('pb_guild_el', 'Brine Lodge of Elements', 'guild', 'Magister Pell', { schools: EL, max: 6, teach: { skills: EL, rank: 2, cost: 1000 } });
bld('pb_general', "Chandler's Stores", 'general', 'Widow Kesh', { lvl: 3 });
bld('pb_training', 'Marines’ Yard', 'training', 'Bosun Harl', { cap: 28 });
bld('pb_house1', "Old Sailor's Shack", 'house', 'Barnaby Squall', { npcs: ['barnaby'], struct: 10 });
// --- Highspire (Stonereach) ---
bld('hs_castle', 'Highspire Keep', 'castle', 'Regent Maelis', { npcs: ['regent', 'commander'], town: 'highspire' });
bld('hs_tavern', 'The Crowned Stag', 'tavern', 'Goodwife Elspeth', { town: 'highspire', npcs: ['elspeth'], rumors: ['r_sewers', 'r_masters', 'r_light', 'r_vault', 'r_shrine', 'r_bell', 'r_ledge'] });
bld('hs_weapon', 'Royal Armoury', 'weapon', 'Master Gareth', { lvl: 4 });
bld('hs_armor', 'The Gilded Gorget', 'armor', 'Dame Hollis', { lvl: 4 });
bld('hs_magic', "Alchemists' Row", 'magic', 'Alda Quince', { lvl: 4 });
bld('hs_temple', 'Cathedral of Dawn', 'temple', 'High Priestess Ilyana', { npcs: ['ilyana'], teach: { skills: SELF, rank: 2, cost: 1000 } });
bld('hs_bank', 'Crown Treasury', 'bank', 'Treasurer Vane', {});
bld('hs_training', 'Royal Tiltyard', 'training', 'Sir Cadoc', { cap: 60 });
bld('hs_guild_el', 'Collegium of Elements', 'guild', 'Archivist Thane', { schools: EL, max: 8 });
bld('hs_guild_cl', 'Collegium of the Self', 'guild', 'Mother Superior Ost', { schools: SELF, max: 8 });
bld('hs_guild_light', 'Sanctum of Light', 'guild', 'Lightbringer Sol', { schools: ['light'], max: 8, teach: { skills: ['light'], rank: 3, cost: 4000 }, teach2: { skills: ['light'], rank: 2, cost: 1500 } });
bld('hs_general', 'Market Hall', 'general', 'Tam Buttonwood', { lvl: 4 });
bld('hs_stable', 'Royal Post', 'stable', 'Postmaster Wick', { routes: [['millhaven', 80, 2, [0, 3]], ['rimehold', 200, 4, [1, 5]], ['cinderwatch', 260, 4, [2]], ['amberwell', 180, 4, [4, 6]]] });
bld('hs_house1', "Champion's Hall", 'house', 'Ser Brannoch', { npcs: ['brannoch'], struct: 5 });
bld('hs_house2', "Sage's Tower", 'house', 'Sage Orlan', { npcs: ['orlan'], struct: 11 });
bld('hs_house3', "Crownwright's Forge", 'house', 'Crownwright Dorn', { npcs: ['dorn'], struct: 14 });
bld('hs_house4', "Bellwarden's Cottage", 'house', 'Bellwarden Oswin', { npcs: ['oswin'] });
// --- Amberwell (Dunes of Sarn) ---
bld('aw_hall', "Emir's Pavilion", 'townhall', 'Emir Hazan', { npcs: ['hazan'], town: 'amberwell', struct: 13 });
bld('aw_tavern', 'The Shaded Well', 'tavern', 'Yusra', { town: 'amberwell', npcs: ['yusra'], rumors: ['r_tomb', 'r_sanctum', 'r_tower', 'r_farouk', 'r_idol'] });
bld('aw_weapon', 'Scimitar Bazaar', 'weapon', 'Khalid', { lvl: 4, struct: 9 });
bld('aw_armor', 'Sun-Shell Armors', 'armor', 'Nadira', { lvl: 4, struct: 9 });
bld('aw_magic', 'The Brass Alembic', 'magic', 'Zafir', { lvl: 4 });
bld('aw_temple', 'House of the Noon Sun', 'temple', 'Imam Reshef', {});
bld('aw_general', 'Caravan Supply', 'general', 'Old Dalia', { lvl: 4, struct: 9 });
bld('aw_training', 'Sand Pits', 'training', 'Blademaster Idris', { cap: 36 });
bld('aw_stable', 'Camel Lines', 'stable', 'Hakim', { routes: [['millhaven', 120, 3, [1, 5]], ['highspire', 180, 4, [0, 3]], ['bogwater', 160, 3, [2, 6]], ['lastlantern', 320, 4, [4]]] });
bld('aw_guild_cl', 'Oasis Lodge of the Self', 'guild', 'Seer Amunet', { schools: SELF, max: 6 });
bld('aw_house1', "Farouk's Den", 'house', 'Farouk the Deft', { npcs: ['farouk'], struct: 9 });
bld('aw_house2', "Explorer's Tent", 'house', 'Professor Ignatius Peck', { npcs: ['peck'], struct: 10 });
bld('dn_tower', "Magister's Spire", 'house', 'Magister Sethra', { npcs: ['sethra'], struct: 11 });
// --- Bogwater (Mirefen) ---
bld('bw_hall', "Thane's Longhouse", 'townhall', 'Marsh-Thane Gudrun', { npcs: ['gudrun'], town: 'bogwater', struct: 10 });
bld('bw_tavern', 'The Heron’s Rest', 'tavern', 'Morag', { town: 'bogwater', npcs: ['morag'], rumors: ['r_catacombs', 'r_den', 'r_nettle', 'r_undead', 'r_tidewalk'], struct: 10 });
bld('bw_temple', 'Lantern Shrine', 'temple', 'Brother Halloran', { npcs: ['halloran'], struct: 10 });
bld('bw_magic', "Granny Nettle's Hut", 'magic', 'Granny Nettle', { lvl: 4, npcs: ['nettle'], struct: 10 });
bld('bw_general', 'Reed & Rope', 'general', 'Fenwick', { lvl: 3, struct: 10 });
bld('bw_weapon', 'The Iron Gaff', 'weapon', 'Ulf', { lvl: 3, struct: 10 });
bld('bw_guild_cl', 'Fen Circle of the Self', 'guild', 'Witch-Sister Maeve', { schools: SELF, max: 8, struct: 10 });
bld('bw_training', 'Fenguard Ring', 'training', 'Hilde', { cap: 32, struct: 10 });
bld('bw_dock', 'Punt Landing', 'dock', 'Poleman Gil', { routes: [['portbrine', 150, 3, [1, 4]], ['thornwick', 120, 3, [0, 3, 5]]] });
// --- Rimehold (Frostmarch) ---
bld('rh_hall', "Hold-Warden's Hall", 'townhall', 'Hold-Warden Sigrun', { npcs: ['sigrun'], town: 'rimehold' });
bld('rh_tavern', 'The Longfire', 'tavern', 'Torvald', { town: 'rimehold', npcs: ['torvald'], rumors: ['r_glacier', 'r_keep', 'r_bjorn', 'r_ysra', 'r_cold'] });
bld('rh_weapon', 'Frostforge Arms', 'weapon', 'Hjalmar', { lvl: 5 });
bld('rh_armor', "Ironwright's Hall", 'armor', 'Ironwright Bjorn', { lvl: 5, teach: { skills: ['shield', 'leather', 'chain', 'plate'], rank: 3, cost: 3500 } });
bld('rh_temple', 'Hearth of the Ancestors', 'temple', 'Speaker Asa', {});
bld('rh_training', 'Shieldwall Yard', 'training', 'Elder Ysra', { cap: 48, teach: { skills: ['bodybuilding', 'meditation', 'learning'], rank: 3, cost: 3000 } });
bld('rh_general', 'Sledge & Supply', 'general', 'Knut', { lvl: 5 });
bld('rh_guild_el', 'Frost Lodge of Elements', 'guild', 'Rimecaller Edda', { schools: EL, max: 8 });
bld('rh_stable', 'Sled Kennels', 'stable', 'Dag', { routes: [['thornwick', 200, 4, [2, 6]], ['highspire', 200, 4, [0, 4]], ['portbrine', 220, 5, [3]]] });
bld('rh_magic', 'Snowmelt Apothecary', 'magic', 'Inga', { lvl: 5 });
// --- Cinder Watch (Ashen Wastes) ---
bld('cw_hall', 'Watch-Captain’s Post', 'townhall', 'Captain Ashara', { npcs: ['ashara'], town: 'cinderwatch' });
bld('cw_tavern', 'The Last Ember', 'tavern', 'Soot', { town: 'cinderwatch', npcs: ['soot'], rumors: ['r_forge', 'r_gate', 'r_dark', 'r_fireres', 'r_gloam'] });
bld('cw_temple', 'Ashen Chapel', 'temple', 'Sister Cinder', {});
bld('cw_weapon', 'Obsidian Edge', 'weapon', 'Vulkar', { lvl: 6 });
bld('cw_armor', 'Slagplate Works', 'armor', 'Brenna Coalhand', { lvl: 6 });
bld('cw_magic', 'The Sulphur Jar', 'magic', 'Nix', { lvl: 6 });
bld('cw_guild_dark', 'Conclave of Dusk', 'guild', 'Whisper Vael', { schools: ['dark'], max: 8, teach: { skills: ['dark'], rank: 3, cost: 4000 }, teach2: { skills: ['dark'], rank: 2, cost: 1500 } });
bld('cw_training', 'Cinder Ring', 'training', 'Scarred Jonah', { cap: 80 });
bld('cw_general', 'Quartermaster', 'general', 'Quartermaster Bale', { lvl: 6 });
// --- Last Lantern (Gloamreach) ---
bld('ll_temple', 'The Lantern', 'temple', 'Lamplighter Ysolt', { npcs: ['ysolt'], town: 'lastlantern', struct: 10 });
bld('ll_general', "Scavenger's Cart", 'general', 'Grim Tobias', { lvl: 6, struct: 10 });
bld('ll_tavern', 'The Wake', 'tavern', 'Silent Maud', { town: 'lastlantern', rumors: ['r_citadel', 'r_pale', 'r_crown'], struct: 10 });

const TOWN_INFO = {
  millhaven: { name: 'Millhaven', region: 'greenhollow' }, thornwick: { name: 'Thornwick', region: 'whisperwood' }, portbrine: { name: 'Port Brine', region: 'saltcoast' },
  highspire: { name: 'Highspire', region: 'stonereach' }, amberwell: { name: 'Amberwell', region: 'dunes' }, bogwater: { name: 'Bogwater', region: 'mirefen' },
  rimehold: { name: 'Rimehold', region: 'frostmarch' }, cinderwatch: { name: 'Cinder Watch', region: 'ashen' }, lastlantern: { name: 'Last Lantern', region: 'gloamreach' },
};
const DUNGEONS = {};
function dng(id, name, theme, lvl, o) { DUNGEONS[id] = Object.assign({ id, name, theme, lvl, seed: hashStr(id) % 100000, tl: clamp(1 + Math.floor(lvl / 6), 1, 6), traps: 2 + (lvl >> 3) }, o); }
dng('warren', 'Goblin Warren', 'cave', 2, { rooms: 8, w: 40, h: 40, mons: [['gob1', 5], ['gsp1', 3], ['gar1', 2], ['bat1', 2]], boss: 'boss_grukk', guard: 'gax1', guards: 1, chests: 2, density: 0.8, traps: 1 });
dng('webwood', 'Webwood Hollow', 'cave', 3, { rooms: 8, w: 40, h: 40, mons: [['spider1', 6], ['bat1', 3], ['slime1', 2]], boss: 'boss_brood', guard: 'spider1', guards: 3, chests: 2, bossChest: ['q_ring'], bossDrop: ['q_broodfang'], density: 0.8, traps: 1 });
dng('hideout', 'Bandit Hideout', 'mine', 6, { rooms: 10, mons: [['bandit1', 4], ['thug1', 4], ['poacher1', 3]], boss: 'boss_marta', guard: 'thug1', chests: 3, special: [{ t: 'prisoner', id: 'pris_wren', n: 0 }], locked: 1 });
dng('barrow', 'Hollow Oak Barrow', 'crypt', 8, { rooms: 10, mons: [['skel1', 5], ['ghost1', 3], ['bat2', 2]], boss: 'boss_barrow', guard: 'skel1', chests: 3 });
dng('bellstair', 'The Bell Stair', 'spire', 13, { gen: 'spire', seed: 4127, mons: [['pilgrim1', 5], ['pilgrim2', 3], ['ghost1', 2], ['mourner', 2]], boss: 'boss_bellkeeper', guard: 'pilgrim1', traps: 0,
  intro: 'The stair climbs out of sight. There is no wind here, and no birdsong. Somewhere far above, a bell is tolling.',
  steles: ['Here the road ends and the stair begins. Carry your dead gently. Do not look down.',
    'We built this stair for our grandmothers’ grandmothers. We will not live to see the top. We build it still.',
    'The bell at the summit calls the dead to their rest. When you hear it, bow your head, and they will pass you by.',
    'I counted the steps until my counting failed me. If you have come this far, you are braver than I was. Go on.',
    'The crown is broken. The bell tolls without a hand upon it, and those we carried up are walking down.',
    'I was the last to climb. The Bellkeeper would not let me ring it. If you read this, forgive him. He has kept his watch too long.'] });
dng('grotto', "Smugglers' Grotto", 'grotto', 10, { rooms: 11, mons: [['bandit2', 5], ['slime2', 3], ['thug1', 2], ['mage1', 2]], boss: 'boss_brack', guard: 'bandit2', chests: 4, bossChest: ['q_tome'], locked: 1 });
dng('sunken', 'The Sunken Temple', 'temple', 13, { rooms: 12, w: 50, h: 50, mons: [['ghost1', 3], ['slime2', 4], ['skel1', 3], ['ghost2', 2], ['cult1', 2]], boss: 'boss_tide', guard: 'ghost2', guards: 2, chests: 4, bossChest: ['q_pearl'], density: 0.75 });
dng('sewers', 'Highspire Sewers', 'sewer', 11, { rooms: 12, w: 50, h: 50, mons: [['slime2', 3], ['spider2', 3], ['bat2', 3], ['bandit2', 3], ['mage1', 1]], boss: 'boss_gutter', guard: 'bandit2', chests: 4, bossChest: ['q_chalice'], wide: 1 });
dng('catacombs', 'Mire Catacombs', 'crypt', 15, { rooms: 12, w: 50, h: 50, mons: [['skel2', 4], ['skel1', 3], ['ghost2', 3], ['shade1', 2]], boss: 'boss_morwen', guard: 'skel2', guards: 2, chests: 4, bossChest: ['art_circlet'], locked: 1, density: 0.8 });
dng('den', 'Witchlight Den', 'bog', 14, { rooms: 10, mons: [['slime3', 5], ['spider2', 4], ['gsh2', 2]], boss: 'boss_maw', guards: 3, guard: 'slime3', chests: 3, bossChest: ['art_worldroot'] });
dng('sandtomb', 'Tomb of the Sand King', 'tomb', 17, { rooms: 12, w: 50, h: 50, mons: [['skel2', 4], ['spider3', 3], ['cult1', 3], ['imp1', 2]], boss: 'boss_khepra', guard: 'skel2', chests: 5, bossChest: ['q_scepter', 'art_serpent'], locked: 1, traps: 6 });
dng('sanctum', 'Cinder Sanctum', 'tomb', 19, { rooms: 11, mons: [['cult2', 5], ['cult1', 3], ['imp1', 4]], boss: 'boss_prophet', guard: 'cult2', chests: 4, bossChest: ['art_phoenix'] });
dng('vault', 'The Royal Vault', 'keep', 21, { rooms: 10, mons: [['knight2', 4], ['mage2', 2], ['shade1', 3]], boss: 'boss_sentinel', guard: 'knight2', guards: 2, chests: 5, bossChest: ['q_codex', 'art_aegis', 'art_longwatch'], req: { item: 'key_vault', msg: 'A great bronze door, sealed with four locks. Only the Regent holds the key.' }, traps: 5 });
dng('glacier', 'Glacier Caverns', 'ice', 22, { rooms: 12, w: 50, h: 50, mons: [['gob3', 4], ['gsp3', 3], ['gar3', 3], ['bat3', 3], ['ghost4', 2]], boss: 'boss_jarl', guard: 'gax3', chests: 4, bossChest: ['q_heartseed', 'art_mountain'] });
dng('frozenkeep', 'The Frozen Keep', 'keep', 25, { rooms: 12, w: 50, h: 50, mons: [['knight2', 4], ['mage2', 3], ['ghost4', 3], ['shade2', 2]], boss: 'boss_rimelich', guard: 'knight2', chests: 5, bossChest: ['q_shard1', 'q_prism', 'art_archmage'], locked: 1 });
dng('emberforge', 'The Emberforge', 'lava', 29, { rooms: 12, w: 50, h: 50, mons: [['imp2', 4], ['slime4', 4], ['cult3', 3], ['spider4', 2]], boss: 'boss_tyrant', guard: 'imp2', chests: 5, bossChest: ['q_shard2', 'art_gorefang'], locked: 1 });
dng('demongate', 'The Demon Gate', 'citadel', 32, { rooms: 11, mons: [['imp2', 4], ['imp3', 3], ['cult3', 3], ['knight3', 2]], boss: 'boss_gate', guard: 'imp3', guards: 3, chests: 4, bossChest: ['q_reliquary', 'art_ogrefists'] });
dng('shadebarrow', 'Barrow of the Pale Regent', 'crypt', 34, { rooms: 12, w: 50, h: 50, mons: [['shade2', 4], ['shade3', 3], ['skel3', 3], ['ghost3', 3]], boss: 'boss_pale', guard: 'shade3', chests: 5, bossChest: ['q_shard3', 'art_shadowcloak'], locked: 1 });
dng('citadel', 'The Obsidian Citadel', 'citadel', 40, { rooms: 14, w: 58, h: 58, mons: [['knight3', 4], ['mage3', 3], ['skel3', 3], ['imp3', 3], ['shade3', 2], ['ghost3', 2]], boss: 'boss_malgrim', guard: 'knight3', guards: 5, chests: 6, bossChest: ['art_kingsplate'], density: 1.1, req: { item: 'embercrown', msg: 'The obsidian gate has no handle and no lock. A crown-shaped hollow is carved above the lintel.' }, locked: 1, traps: 8 });
for (const k in DUNGEONS) if (DUNGEONS[k].locked) ITEMS['key_' + k] = { name: DUNGEONS[k].name + ' Key', kind: 'quest', val: 0, icon: 'key:1', d: 'Opens the barred gate deep inside ' + DUNGEONS[k].name + '.' };

const REGIONS = {};
function region(id, name, biome, wx, wy, seed, o) { REGIONS[id] = Object.assign({ id, name, biome, wx, wy, seed }, o); }
// Greenhollow is three times the width of the other regions. A river runs down its long diagonal from the northern
// hills to a bay in the southern corner, and Millhaven is spread along both banks. Village positions are given as
// (t, o): t = distance down the diagonal, o = distance to the right of the river line; tile = (t + o, t - o).
const P2 = (t, o) => [t + o, t - o];
region('greenhollow', 'Greenhollow', 'meadow', 1, 1, 101, { lvl: 1, size: 320, wideRoads: 1,
  land: { scale: 50, amp: 5.2, base: 7, liqAt: 0.13, g2at: 0.7 }, relief: { step: 4, soft: -1, mid: 2.2, hill: 112, hillK: 5.2, rim: 10, trails: 34 },
  river: { from: 44, bay: 276, calmAt: 160, calm: 28, a1: 13, l1: 21, a2: 6, l2: 8.7, w0: 1.3, wk: 0.012, hill: 98, hillK: 10, gorge: 2.4, gorgeTo: 128, isles: [[289, 9, 6], [296, -17, 4.5], [283, -8, 2.8], [301, 3, 3]] },
  towns: [{ id: 'millhaven', name: 'Millhaven', x: 169, y: 140, r: 30,
    plan: { t: 160, dt: 42, rt: 31, ro: 49, steps: [[19, 3], [34, 3]], knolls: [[108, -24, 8, 2]],
      // lane junctions; the two pairs marked across the river become the village bridges. [t, o, follows the river's bends, not a lane end]
      nodes: { sq_e: [118, 9], sq_w: [118, -9], lo_e: [139, 8], lo_w: [139, -8], up_e: [100, 9], up_w: [100, -9], mk: [116, 23], out_e: [128, 34], out_w: [122, -34],
        n_road: [94, 30], e_road: [142, 36], w_road: [97, -33], s_road: [143, -33], f_e: [52, 7, 1, 1], f_w: [52, -7, 1, 1], d_e: [196, 9, 1, 1], d_w: [196, -9, 1, 1] },
      b: [ // right bank: the market side, doors facing down toward the river road
        { id: 'mh_hall', t: 112, o: 15, w: 5, d: 4 }, { id: 'mh_tavern', t: 125, o: 13, w: 5, d: 4 }, { id: 'mh_general', t: 118, o: 24, w: 3, d: 3 }, { id: 'mh_weapon', t: 106, o: 25, w: 4, d: 3 },
        { id: 'mh_armor', t: 131, o: 25, w: 4, d: 3 }, { id: 'mh_bank', t: 112, o: 34, w: 4, d: 3 }, { id: 'mh_stable', t: 99, o: 36, w: 5, d: 3 },
        { t: 101, o: 14, s: 20 }, { t: 138, o: 17, s: 21 }, { t: 126, o: 36, s: 2 }, { t: 143, o: 30, s: 20 }, { t: 95, o: 22, s: 14 }, { t: 120, o: 42, s: 21 }, { t: 134, o: 41, s: 2 }, { t: 106, o: 44, s: 20 },
        // left bank: chapel, mill and the halls of learning
        { id: 'mh_temple', t: 108, o: -22, w: 4, d: 5 }, { id: 'mh_magic', t: 122, o: -13, w: 3, d: 3 }, { id: 'mh_guild_el', t: 131, o: -23, w: 4, d: 4 }, { id: 'mh_guild_cl', t: 117, o: -31, w: 4, d: 4 },
        { id: 'mh_training', t: 137, o: -13, w: 4, d: 3 }, { t: 110, o: -9, s: 19 },
        { t: 100, o: -16, s: 2 }, { t: 126, o: -34, s: 21 }, { t: 140, o: -28, s: 20 }, { t: 96, o: -28, s: 14 }, { t: 106, o: -38, s: 20 }, { t: 144, o: -18, s: 2 }, { t: 132, o: -40, s: 21 }, { t: 112, o: -42, s: 2 }],
      decor: [[P.FOUNTAIN, 119, 12], [P.WELL, 119, -11], [P.BANNER, 110, 12], [P.BARREL, 127, 16], [P.CRATE, 120, 26], [P.BARREL, 104, 27], [P.CRATE, 133, 27], [P.LOGPILE, 112, -11], [P.BARREL, 124, -15], [P.STATUE, 111, -19], [P.BANNER, 139, -15]],
      people: [['guard_mh', 115, 11], ['peasant1', 113, -7], ['peasant2', 121, 20], ['child1', 123, 9]] } }],
  features: [{ t: 'dungeon', id: 'warren', x: 70, y: 22 }, { t: 'dungeon', id: 'webwood', x: 216, y: 284 },
    { t: 'camp', id: 'gc1', x: 54, y: 146, mons: ['gob1', 'gob1', 'gsp1', 'gar1'] }, { t: 'camp', id: 'gc2', x: 158, y: 54, mons: ['gob1', 'gsp1', 'gax1', 'gar1', 'gob1'] },
    { t: 'camp', id: 'gc3', x: 100, y: 28, mons: ['gob1', 'gsp1', 'gax1', 'gar1', 'gob1', 'gsp1'] }, { t: 'camp', id: 'gc4', x: 274, y: 190, mons: ['gob1', 'gob1', 'gsp1', 'gar1'] }, { t: 'camp', id: 'gc5', x: 132, y: 280, mons: ['gob1', 'gsp1', 'gar1', 'gar1'] },
    { t: 'camp', id: 'gc6', x: 246, y: 54, mons: ['gob1', 'gsp1', 'gax1', 'gar1'] }, { t: 'camp', id: 'gc7', x: 56, y: 264, mons: ['gob1', 'gob1', 'gsp1', 'gax1', 'gar1'] },
    { t: 'obelisk', id: 'ws1', x: 296, y: 24 }, { t: 'bld', id: 'mh_house1', x: 252, y: 135 }, { t: 'farm', id: 'gh_farm1', x: 262, y: 144 }, { t: 'farm', id: 'gh_farm2', x: 142, y: 258, crop: P.BERRY }, { t: 'farm', id: 'gh_farm3', x: 56, y: 180 }, { t: 'farm', id: 'gh_farm4', x: 210, y: 50, crop: P.BERRY },
    { t: 'oasis', id: 'gh_pond', x: 198, y: 258, r: 4 }, { t: 'ruin', id: 'gh_ruin', x: 200, y: 32, r: 3, struct: 15 }, { t: 'chest', id: 'gh_ruinchest', x: 200, y: 32, tl: 2 },
    { t: 'ruin', id: 'gh_ruin2', x: 300, y: 110, r: 3, struct: 15 }, { t: 'chest', id: 'gh_ruinchest2', x: 300, y: 110, tl: 2 }, { t: 'ruin', id: 'gh_ruin3', x: 96, y: 232, r: 3, struct: 15 }, { t: 'chest', id: 'gh_ruinchest3', x: 96, y: 232, tl: 2 },
    { t: 'chest', id: 'gh_cache', x: 298, y: 280, tl: 2 }, { t: 'chest', id: 'gh_strand', x: 228, y: 306, tl: 1 },
    { t: 'altar', id: 'al_lck', x: 34, y: 290, stat: 'lck', r: 3 }, { t: 'circle', id: 'gh_circle', x: 34, y: 290, r: 3 }, { t: 'chest', id: 'ws_cache', x: 35, y: 291, tl: 6, r: 0 }],
  roads: [['sq_e', 'sq_w', 'span'], ['lo_e', 'lo_w', 'span'], ['sq_e', 'lo_e'], ['sq_w', 'lo_w'], ['sq_e', 'up_e'], ['sq_w', 'up_w'], ['sq_e', 'mk'], ['millhaven', 'sq_e'], ['mk', 'n_road'], ['mk', 'out_e'], ['out_e', 'e_road'], ['lo_e', 'e_road'], ['sq_w', 'out_w'], ['out_w', 'w_road'], ['out_w', 's_road'], ['lo_w', 's_road'], ['up_e', 'n_road'], ['up_w', 'w_road'],
    ['n_road', 'N'], ['e_road', 'E'], ['w_road', 'W'], ['s_road', 'S'], ['n_road', 'f_e'], ['f_e', 'f_w', 'span'], ['f_w', 'w_road'], ['f_e', 'warren'], ['e_road', 'd_e'], ['d_e', 'd_w', 'span'], ['d_w', 's_road'], ['d_w', 'webwood'], ['e_road', 'mh_house1']],
  scatter: { n: 190, mons: [['wolf1', 3], ['badger1', 3], ['boar1', 2], ['gob1', 4], ['gsp1', 3], ['gar1', 2], ['bat1', 2], ['slime1', 3], ['spider1', 2], ['gax1', 1]] } });
REGIONS.greenhollow.towns[0].buildings = REGIONS.greenhollow.towns[0].plan.b.filter(e => e.id).map(e => e.id); REGIONS.greenhollow.towns[0].npcs = REGIONS.greenhollow.towns[0].plan.people.map(e => e[0]);
region('whisperwood', 'Whisperwood', 'forest', 0, 1, 202, { lvl: 5,
  towns: [{ id: 'thornwick', name: 'Thornwick', x: 44, y: 40, buildings: ['tw_hall', 'tw_tavern', 'tw_weapon', 'tw_armor', 'tw_temple', 'tw_general', 'tw_training', 'tw_guild_el', 'tw_stable', 'tw_house1', 'tw_house2', 'tw_house3'], npcs: ['guard_tw', 'peasant3', 'hunter1'], props: [P.CRATE, P.BARREL, P.WELL] }],
  features: [{ t: 'dungeon', id: 'hideout', x: 16, y: 60 }, { t: 'dungeon', id: 'barrow', x: 62, y: 14, torch: 0 }, { t: 'camp', id: 'wc1', x: 30, y: 62, mons: ['bandit1', 'bandit1', 'thug1', 'poacher1'] }, { t: 'camp', id: 'wc2', x: 20, y: 24, mons: ['gob2', 'gsp2', 'gar2', 'gob2', 'gsh1'] },
    { t: 'obelisk', id: 'ws2', x: 10, y: 10 }, { t: 'farm', id: 'ww_farm', x: 68, y: 46, crop: P.MUSHROOM }, { t: 'altar', id: 'al_acc', x: 66, y: 62, stat: 'acc', r: 3 }, { t: 'circle', id: 'ww_circle', x: 66, y: 62, r: 3 }, { t: 'chest', id: 'ww_cache', x: 70, y: 34, tl: 3 }],
  roads: [['thornwick', 'E'], ['thornwick', 'N'], ['thornwick', 'S'], ['thornwick', 'hideout'], ['thornwick', 'barrow']],
  scatter: { n: 40, mons: [['wolf1', 3], ['boar1', 2], ['stag1', 2], ['bandit1', 3], ['poacher1', 2], ['thug1', 2], ['spider1', 3], ['gob2', 2], ['gsp2', 1], ['gar2', 1], ['bat1', 2], ['gsh1', 1], ['slime1', 1]] } });
region('saltcoast', 'Saltcoast', 'coast', 2, 1, 303, { lvl: 8,
  towns: [{ id: 'portbrine', name: 'Port Brine', x: 38, y: 40, buildings: ['pb_hall', 'pb_tavern', 'pb_weapon', 'pb_armor', 'pb_dock', 'pb_magic', 'pb_temple', 'pb_bank', 'pb_guild_el', 'pb_general', 'pb_training', 'pb_house1'], npcs: ['guard_pb', 'sailor1', 'fishwife'], props: [P.BARREL, P.BARREL, P.CRATE, P.BANNER] }],
  features: [{ t: 'dungeon', id: 'grotto', x: 14, y: 18 }, { t: 'dungeon', id: 'sunken', x: 64, y: 64, struct: 13 }, { t: 'camp', id: 'sc1', x: 18, y: 26, mons: ['bandit2', 'bandit2', 'thug1', 'bandit2', 'mage1'] }, { t: 'obelisk', id: 'ws3', x: 68, y: 18 },
    { t: 'altar', id: 'al_spd', x: 14, y: 64, stat: 'spd' }, { t: 'chest', id: 'sc_cache', x: 70, y: 40, tl: 3 }],
  roads: [['portbrine', 'W'], ['portbrine', 'N'], ['portbrine', 'S'], ['portbrine', 'grotto'], ['portbrine', 'sunken']],
  scatter: { n: 38, mons: [['boar1', 1], ['stag1', 1], ['bandit2', 3], ['slime2', 4], ['bat2', 2], ['gob2', 2], ['gax2', 2], ['gar2', 1], ['spider2', 1], ['mage1', 1], ['ghost1', 1]] } });
region('stonereach', 'Stonereach', 'meadow', 1, 0, 404, { lvl: 9,
  towns: [{ id: 'highspire', name: 'Highspire', x: 40, y: 42, r: 17, street: T.SLAB2, buildings: ['hs_castle', 'hs_tavern', 'hs_weapon', 'hs_armor', 'hs_temple', 'hs_magic', 'hs_bank', 'hs_training', 'hs_guild_el', 'hs_guild_cl', 'hs_guild_light', 'hs_general', 'hs_stable', 'hs_house1', 'hs_house2', 'hs_house3', 'hs_house4'],
    npcs: ['guard_hs', 'guard_hs2', 'noble1', 'peasant4', 'herald'], props: [P.STATUE, P.BANNER, P.BANNER, P.WELL, P.BANNER] }],
  features: [{ t: 'dungeon', id: 'sewers', x: 62, y: 60, struct: 3 }, { t: 'dungeon', id: 'vault', x: 16, y: 20, struct: 15 }, { t: 'dungeon', id: 'bellstair', x: 42, y: 12, struct: 18, torch: 0 }, { t: 'obelisk', id: 'ws4', x: 68, y: 14 }, { t: 'farm', id: 'sr_farm1', x: 14, y: 42 }, { t: 'farm', id: 'sr_farm2', x: 40, y: 70, crop: P.BERRY }, { t: 'altar', id: 'al_mig', x: 14, y: 64, stat: 'mig' },
    { t: 'camp', id: 'st1', x: 64, y: 30, mons: ['gob2', 'gsp2', 'gax2', 'gar2', 'gsh2'] }],
  roads: [['highspire', 'S'], ['highspire', 'W'], ['highspire', 'E'], ['highspire', 'sewers'], ['highspire', 'vault'], ['highspire', 'bellstair']],
  scatter: { n: 34, mons: [['wolf2', 2], ['badger2', 2], ['stag1', 1], ['gob2', 3], ['gsp2', 3], ['gar2', 2], ['gax2', 2], ['thug1', 2], ['bandit2', 2], ['bat2', 2], ['mage1', 1], ['gsh2', 1]] } });
region('dunes', 'Dunes of Sarn', 'desert', 1, 2, 505, { lvl: 14,
  towns: [{ id: 'amberwell', name: 'Amberwell', x: 40, y: 36, buildings: ['aw_hall', 'aw_tavern', 'aw_weapon', 'aw_armor', 'aw_magic', 'aw_temple', 'aw_general', 'aw_training', 'aw_stable', 'aw_guild_cl', 'aw_house1', 'aw_house2'], npcs: ['guard_aw', 'merchant1', 'nomad1'], props: [P.CRATE, P.BARREL, P.BANNER] }],
  features: [{ t: 'bld', id: 'dn_tower', x: 66, y: 14 }, { t: 'dungeon', id: 'sandtomb', x: 16, y: 62, struct: 4 }, { t: 'dungeon', id: 'sanctum', x: 64, y: 64, struct: 4 }, { t: 'oasis', id: 'oasis', x: 22, y: 26, r: 4 },
    { t: 'ruin', id: 'dn_ruin', x: 60, y: 40, r: 3, tile: T.SLAB4 }, { t: 'chest', id: 'dn_idol', x: 60, y: 40, tl: 4, items: ['q_idol'] }, { t: 'obelisk', id: 'ws5', x: 12, y: 14 }, { t: 'altar', id: 'al_end', x: 70, y: 50, stat: 'end' },
    { t: 'camp', id: 'dc1', x: 62, y: 22, mons: ['bandit3', 'bandit3', 'bandit3', 'poacher2', 'cult1'] }],
  roads: [['amberwell', 'N'], ['amberwell', 'W'], ['amberwell', 'E'], ['amberwell', 'sandtomb'], ['amberwell', 'sanctum'], ['amberwell', 'dn_tower']],
  scatter: { n: 40, mons: [['boar3', 3], ['bandit3', 4], ['spider3', 4], ['cult1', 3], ['imp1', 2], ['skel1', 2], ['poacher2', 2], ['cult2', 1]] } });
region('mirefen', 'Mirefen', 'swamp', 0, 2, 606, { lvl: 12,
  towns: [{ id: 'bogwater', name: 'Bogwater', x: 44, y: 40, buildings: ['bw_hall', 'bw_tavern', 'bw_temple', 'bw_magic', 'bw_general', 'bw_weapon', 'bw_guild_cl', 'bw_training', 'bw_dock'], npcs: ['guard_bw', 'fenfolk1', 'fenfolk2'], props: [P.BARREL, P.CRATE, P.TORCH] }],
  features: [{ t: 'dungeon', id: 'catacombs', x: 14, y: 20, struct: 3, torch: 0 }, { t: 'dungeon', id: 'den', x: 64, y: 66, struct: 8 }, { t: 'obelisk', id: 'ws6', x: 68, y: 12 }, { t: 'altar', id: 'al_per', x: 14, y: 62, stat: 'per' },
    { t: 'camp', id: 'mc1', x: 22, y: 58, mons: ['gsh2', 'gob2', 'gax2', 'gsp2', 'gsh2'] }, { t: 'chest', id: 'mf_cache', x: 70, y: 36, tl: 4 }],
  roads: [['bogwater', 'N'], ['bogwater', 'E'], ['bogwater', 'catacombs'], ['bogwater', 'den']],
  scatter: { n: 40, mons: [['boar2', 3], ['slime3', 4], ['spider2', 4], ['ghost1', 2], ['skel1', 3], ['shade1', 2], ['bat2', 2], ['gsh2', 1], ['ghost2', 1]] } });
region('frostmarch', 'Frostmarch', 'snow', 0, 0, 707, { lvl: 20,
  towns: [{ id: 'rimehold', name: 'Rimehold', x: 42, y: 44, buildings: ['rh_hall', 'rh_tavern', 'rh_weapon', 'rh_armor', 'rh_temple', 'rh_training', 'rh_general', 'rh_guild_el', 'rh_stable', 'rh_magic'], npcs: ['guard_rh', 'northman1', 'northman2'], props: [P.FIRE, P.CRATE, P.BANNER] }],
  features: [{ t: 'dungeon', id: 'glacier', x: 16, y: 18, struct: 7, torch: 0 }, { t: 'dungeon', id: 'frozenkeep', x: 64, y: 18, struct: 15 }, { t: 'obelisk', id: 'ws7', x: 12, y: 66 }, { t: 'altar', id: 'al_int', x: 68, y: 64, stat: 'int' },
    { t: 'camp', id: 'fc1', x: 22, y: 30, mons: ['gob3', 'gsp3', 'gax3', 'gar3', 'gob3'] }, { t: 'chest', id: 'fm_cache', x: 70, y: 40, tl: 5 }],
  roads: [['rimehold', 'E'], ['rimehold', 'S'], ['rimehold', 'glacier'], ['rimehold', 'frozenkeep']],
  scatter: { n: 42, mons: [['wolf3', 4], ['gob3', 3], ['gsp3', 3], ['gax3', 2], ['gar3', 3], ['bat3', 3], ['ghost4', 3], ['mage2', 1], ['knight2', 1]] } });
region('ashen', 'Ashen Wastes', 'volcanic', 2, 0, 808, { lvl: 27,
  towns: [{ id: 'cinderwatch', name: 'Cinder Watch', x: 38, y: 44, buildings: ['cw_hall', 'cw_tavern', 'cw_temple', 'cw_weapon', 'cw_armor', 'cw_magic', 'cw_guild_dark', 'cw_training', 'cw_general'], npcs: ['guard_cw', 'soldier1'], props: [P.FIRE, P.CRATE, P.BANNER] }],
  features: [{ t: 'dungeon', id: 'emberforge', x: 62, y: 18, struct: 6 }, { t: 'dungeon', id: 'demongate', x: 16, y: 18, struct: 15 }, { t: 'obelisk', id: 'ws8', x: 68, y: 66 }, { t: 'altar', id: 'al_fire', x: 14, y: 64, res: 'fire' },
    { t: 'camp', id: 'ac1', x: 58, y: 34, mons: ['cult3', 'cult2', 'cult2', 'imp2', 'imp2'] }, { t: 'chest', id: 'aw_cache', x: 70, y: 44, tl: 6 }],
  roads: [['cinderwatch', 'W'], ['cinderwatch', 'S'], ['cinderwatch', 'emberforge'], ['cinderwatch', 'demongate']],
  scatter: { n: 44, mons: [['imp2', 4], ['slime4', 4], ['spider4', 4], ['cult3', 2], ['knight2', 2], ['mage2', 2], ['imp1', 2]] } });
region('gloamreach', 'Gloamreach', 'shadow', 2, 2, 909, { lvl: 33,
  towns: [{ id: 'lastlantern', name: 'Last Lantern', x: 40, y: 36, r: 9, buildings: ['ll_temple', 'll_general', 'll_tavern'], npcs: ['watcher'], props: [P.FIRE, P.TENT, P.TENT, P.TORCH] }],
  features: [{ t: 'dungeon', id: 'shadebarrow', x: 16, y: 62, struct: 3, torch: 0 }, { t: 'dungeon', id: 'citadel', x: 64, y: 62, struct: 11 }, { t: 'obelisk', id: 'ws9', x: 66, y: 12 }, { t: 'altar', id: 'al_dark', x: 12, y: 16, res: 'magic' },
    { t: 'chest', id: 'gl_cache', x: 70, y: 36, tl: 6 }],
  roads: [['lastlantern', 'N'], ['lastlantern', 'W'], ['lastlantern', 'shadebarrow'], ['lastlantern', 'citadel']],
  scatter: { n: 46, mons: [['wolf4', 3], ['stag2', 2], ['shade2', 3], ['shade3', 3], ['ghost3', 3], ['skel3', 2], ['knight3', 3], ['mage3', 2], ['imp3', 2], ['bandit4', 3]] } });
// where each dungeon's door stands in the overworld (known up front so saves made underground can always get out)
for (const rid in REGIONS) for (const f of REGIONS[rid].features || []) if (f.t === 'dungeon') { DUNGEONS[f.id].door = { map: rid, x: f.x, y: f.y }; DUNGEONS[f.id].out = { map: rid, x: f.x, y: f.y + 1 }; }
const WAYSTONE_LINES = [
  'Nine stones stand where the old roads ran;', 'find all nine, and read them as one.', 'The first king hid what the crown could not keep', 'under the ring where the green hills sleep.',
  'Seek the stones that stand in a round,', 'in the hollow where luck is found.', 'Dig not with spade, nor break with blow;', 'the ninth stone read, the earth will know.', 'What was buried there is yours, who walked the whole of the realm.'];
