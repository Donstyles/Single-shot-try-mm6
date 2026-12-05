// ===== Spells: 9 schools x 11 =====
const SCHOOLS = ['fire', 'air', 'water', 'earth', 'spirit', 'mind', 'body', 'light', 'dark'];
const SCHOOL_NAME = { fire: 'Fire', air: 'Air', water: 'Water', earth: 'Earth', spirit: 'Spirit', mind: 'Mind', body: 'Body', light: 'Light', dark: 'Dark' };
const SPELLS = {}, SPELL_LIST = [];
// tgt: enemy | ally | party | tile | item | none.  lv is the circle a spell belongs to: 1-4 Normal, 5-6 Expert, 7-8 Master. A school has four Normal, three Expert and four Master spells.
function defSpell(id, school, lv, name, cost, tgt, fx, d) { const s = Object.assign({ id, school, lv, name, cost, tgt, d }, fx); SPELLS[id] = s; SPELL_LIST.push(s); }
const D = defSpell;
// FIRE
D('torch', 'fire', 1, 'Torchlight', 1, 'party', { kind: 'buff', buff: 'torch', dur: 60 }, 'A hovering flame doubles the light you carry underground.');
D('ember', 'fire', 2, 'Ember Dart', 2, 'enemy', { kind: 'bolt', elem: 'fire', base: 2, die: 4 }, 'A dart of flame. 2 + 1d4 per skill.');
D('fireward', 'fire', 3, 'Fire Ward', 3, 'party', { kind: 'buff', buff: 'rfire', dur: 60, pow: 4 }, 'Wards the party against fire.');
D('kindle', 'fire', 4, 'Kindle Blades', 5, 'party', { kind: 'buff', buff: 'kindle', dur: 30, pow: 1 }, 'The party’s weapons burn, adding fire damage to every blow.');
D('fireball', 'fire', 5, 'Fireball', 8, 'enemy', { kind: 'burst', elem: 'fire', base: 4, die: 6, rad: 1.6 }, 'Explodes on impact, scorching everything nearby. 4 + 1d6 per skill.');
D('firering', 'fire', 6, 'Ring of Cinders', 10, 'none', { kind: 'nova', elem: 'fire', base: 8, die: 6, rad: 2.6 }, 'A ring of flame bursts outward from the party. 8 + 1d6 per skill.');
D('brand', 'fire', 6, 'Searing Brand', 7, 'enemy', { kind: 'bolt', elem: 'fire', base: 4, die: 4, rider: { eff: 'burn', ch: 80, dur: 8 } }, 'Marks a foe with living fire. 4 + 1d4 per skill, and it goes on burning.');
D('pyre', 'fire', 7, 'Pyre', 15, 'enemy', { kind: 'bolt', elem: 'fire', base: 18, die: 11, big: 1 }, 'Consumes a single foe. 18 + 1d11 per skill.');
D('starfall', 'fire', 7, 'Starfall', 20, 'enemy', { kind: 'rain', elem: 'fire', base: 5, die: 5, n: 6, rad: 1.5, spread: 2.5, outdoor: 1 }, 'Six burning stones fall from the sky around a foe. Needs open sky. 5 + 1d5 per skill each.');
D('emberstride', 'fire', 8, 'Emberstride', 16, 'party', { kind: 'buff', buff: 'ember', dur: 6, base0: 60 }, 'The party walks over molten rock as over a cooling hearth.');
D('conflag', 'fire', 8, 'Conflagration', 26, 'none', { kind: 'all', elem: 'fire', base: 12, die: 7 }, 'Every enemy in sight burns. 12 + 1d7 per skill.');
// AIR
D('eye', 'air', 1, 'Hawk Sight', 1, 'party', { kind: 'buff', buff: 'eye', dur: 60 }, 'Reveals nearby creatures on the minimap, even through walls.');
D('sparks', 'air', 2, 'Spark Burst', 3, 'enemy', { kind: 'multi', elem: 'shock', base: 2, die: 2, n: 3, spread: 1 }, 'Three crackling sparks seek out nearby foes. 2 + 1d2 per skill each.');
D('shockward', 'air', 3, 'Storm Ward', 3, 'party', { kind: 'buff', buff: 'rshock', dur: 60, pow: 4 }, 'Wards the party against lightning.');
D('blink', 'air', 4, 'Gust Step', 4, 'tile', { kind: 'special', sp: 'blink' }, 'The wind carries the party to a spot within sight, up to 4 + skill/2 paces away.');
D('lightning', 'air', 5, 'Lightning Bolt', 9, 'enemy', { kind: 'bolt', elem: 'shock', base: 6, die: 8, fast: 1 }, 'A bolt from a clear sky. 6 + 1d8 per skill.');
D('feather', 'air', 5, 'Featherfall', 5, 'party', { kind: 'buff', buff: 'feather', dur: 10, base0: 60 }, 'The air bears the party up as it falls. You may step down from any height and land unharmed.');
D('haste', 'air', 6, 'Tailwind', 10, 'party', { kind: 'buff', buff: 'haste', dur: 8 }, 'The whole party recovers a third faster.');
D('thunder', 'air', 7, 'Thunderclap', 16, 'enemy', { kind: 'burst', elem: 'shock', base: 10, die: 7, rad: 2.2, rider: { eff: 'para', ch: 30, dur: 4 } }, 'A deafening blast that may stun. 10 + 1d7 per skill.');
D('windborne', 'air', 7, 'Windborne', 22, 'party', { kind: 'buff', buff: 'fly', dur: 4, base0: 30, outdoor: 1 }, 'The party rises on the wind and travels over water, fire and every cliff. Needs open sky.');
D('unseen', 'air', 8, 'Unseen Passage', 18, 'party', { kind: 'special', sp: 'unseen' }, 'Bends the light around the party. No foe marks your passing unless you come within arm’s reach. Striking a blow or casting at a foe ends it.');
D('tempest', 'air', 8, 'Tempest', 28, 'none', { kind: 'all', elem: 'shock', base: 20, die: 8, outdoor: 1 }, 'Calls the storm on every enemy in sight. Needs open sky. 20 + 1d8 per skill.');
// WATER
D('rime', 'water', 1, 'Rime Bolt', 2, 'enemy', { kind: 'bolt', elem: 'cold', base: 2, die: 3, rider: { eff: 'slow', ch: 35, dur: 8 } }, 'A shard of frost that may slow. 2 + 1d3 per skill.');
D('frostward', 'water', 2, 'Frost Ward', 3, 'party', { kind: 'buff', buff: 'rcold', dur: 60, pow: 4 }, 'Wards the party against frost.');
D('tidewalk', 'water', 3, 'Tidewalk', 5, 'party', { kind: 'buff', buff: 'tidewalk', dur: 20 }, 'The party walks on water and mire as if it were stone.');
D('icicle', 'water', 4, 'Icicle Lance', 6, 'enemy', { kind: 'bolt', elem: 'cold', base: 4, die: 7 }, 'A spear of ice. 4 + 1d7 per skill.');
D('enchant', 'water', 5, 'Enchant Item', 15, 'item', { kind: 'special', sp: 'enchant', noScroll: 1 }, 'Lays a lasting enchantment on a plain weapon, armor or jewel.');
D('stillwater', 'water', 6, 'Still Water', 6, 'item', { kind: 'special', sp: 'identify' }, 'A thing seen through still water shows its true nature. Identifies one item.');
D('brine', 'water', 6, 'Brine Burst', 9, 'enemy', { kind: 'burst', elem: 'poison', base: 5, die: 6, rad: 1.6 }, 'A sphere of caustic brine bursts on impact. 5 + 1d6 per skill.');
D('waygate', 'water', 7, 'Waygate', 20, 'none', { kind: 'special', sp: 'waygate', noScroll: 1 }, 'Opens a gate to any town whose fountain you have visited.');
D('tidemark', 'water', 7, 'Tidemark', 24, 'none', { kind: 'special', sp: 'tidemark', noScroll: 1 }, 'Lays a mark on the ground where you stand, or carries the party back to a mark laid before. A caster keeps one mark, and one more for every four points of skill.');
D('glacier', 'water', 8, 'Glacial Tomb', 18, 'enemy', { kind: 'bolt', elem: 'cold', base: 14, die: 10, big: 1, rider: { eff: 'para', ch: 45, dur: 5 } }, 'Entombs a foe in ice. 14 + 1d10 per skill, and may freeze it solid.');
D('winter', 'water', 8, 'Winter’s Breath', 22, 'none', { kind: 'nova', elem: 'cold', base: 10, die: 7, rad: 3.4, rider: { eff: 'slow', ch: 70, dur: 8 } }, 'Killing cold rolls outward from the party and slows what it does not fell. 10 + 1d7 per skill.');
// EARTH
D('stonefist', 'earth', 1, 'Stone Fist', 2, 'enemy', { kind: 'bolt', elem: 'phys', base: 2, die: 3, rider: { eff: 'para', ch: 15, dur: 2 } }, 'A fist of rock that may stun. 2 + 1d3 per skill.');
D('venomward', 'earth', 2, 'Venom Ward', 3, 'party', { kind: 'buff', buff: 'rpoison', dur: 60, pow: 4 }, 'Wards the party against poison.');
D('bark', 'earth', 3, 'Barkskin', 4, 'party', { kind: 'buff', buff: 'bark', dur: 30, pow: 1 }, 'Hardens the party’s skin: +5 armor class, +1 per skill.');
D('mire', 'earth', 4, 'Mire', 5, 'enemy', { kind: 'debuff', eff: 'slow', dur: 6 }, 'Roots a foe in mud, halving its speed.');
D('shards', 'earth', 5, 'Stone Shards', 8, 'enemy', { kind: 'multi', elem: 'phys', base: 3, die: 4, n: 3, spread: 0 }, 'Three razor shards at one target. 3 + 1d4 per skill each.');
D('delve', 'earth', 5, 'Delver’s Sense', 7, 'none', { kind: 'special', sp: 'delve' }, 'The stone tells you its shape. Reveals the ground around you on the map, and every hidden door within it.');
D('unstone', 'earth', 6, 'Unpetrify', 10, 'ally', { kind: 'cure', cures: ['stone', 'para'] }, 'Returns a petrified or paralysed companion to flesh.');
D('quake', 'earth', 7, 'Earthquake', 18, 'none', { kind: 'nova', elem: 'phys', base: 10, die: 6, rad: 4.5 }, 'The ground heaves under every foe nearby. 10 + 1d6 per skill.');
D('stonebind', 'earth', 7, 'Stonebind', 16, 'enemy', { kind: 'debuff', eff: 'stone', dur: 8 }, 'Turns a foe to stone for a time. The mighty shake it off quickly.');
D('avalanche', 'earth', 8, 'Avalanche', 24, 'enemy', { kind: 'burst', elem: 'phys', base: 16, die: 9, rad: 2.8, outdoor: 1 }, 'Calls down the hillside on a foe and all who stand near it. Needs open sky. 16 + 1d9 per skill.');
D('crush', 'earth', 8, 'Crushing Weight', 20, 'enemy', { kind: 'special', sp: 'crush' }, 'Strips a quarter of a foe’s remaining health, plus 2% per skill. Halved against the mighty.');
// SPIRIT
D('bless', 'spirit', 1, 'Bless', 2, 'party', { kind: 'buff', buff: 'bless', dur: 30, pow: 1 }, 'Guides the party’s blows: +5 to hit, +1 per skill.');
D('souldart', 'spirit', 2, 'Soul Dart', 3, 'enemy', { kind: 'bolt', elem: 'magic', base: 3, die: 4 }, 'A dart of pure will. 3 + 1d4 per skill.');
D('uncurse', 'spirit', 3, 'Remove Curse', 4, 'ally', { kind: 'cure', cures: ['curse'] }, 'Lifts a curse from a companion.');
D('heroism', 'spirit', 4, 'Heroism', 6, 'party', { kind: 'buff', buff: 'heroism', dur: 30, pow: 0.5 }, 'Lends strength to every arm: +3 weapon damage, +1 per two skill.');
D('turn', 'spirit', 5, 'Turn Undead', 8, 'none', { kind: 'massdebuff', eff: 'fear', dur: 5, rad: 7, undeadOnly: 1 }, 'The dead in sight flee before you.');
D('fortune', 'spirit', 6, 'Fortune’s Thread', 6, 'party', { kind: 'buff', buff: 'fortune', dur: 30, pow: 2 }, 'Luck walks with the party: +10 Luck, +2 per skill.');
D('guardian', 'spirit', 6, 'Guardian Spirit', 12, 'party', { kind: 'buff', buff: 'guardian', dur: 30, pow: 0.34 }, 'The next killing blows are turned aside, leaving the victim at 1 hit point.');
D('raise', 'spirit', 7, 'Raise Dead', 22, 'ally', { kind: 'special', sp: 'raise' }, 'Calls a dead companion back to life, weak but alive. It cannot restore the eradicated.');
D('shared', 'spirit', 7, 'Shared Burden', 14, 'party', { kind: 'special', sp: 'shared' }, 'Gathers the life of every living companion and shares it out evenly among them.');
D('soulstorm', 'spirit', 8, 'Soul Storm', 26, 'none', { kind: 'all', elem: 'magic', base: 12, die: 7 }, 'Spirits tear at every enemy in sight. 12 + 1d7 per skill.');
D('callback', 'spirit', 8, 'Call Back the Soul', 40, 'ally', { kind: 'special', sp: 'callback', noScroll: 1 }, 'Returns a dead companion whole and strong, even one whose body was destroyed.');
// MIND
D('clearmind', 'mind', 1, 'Clear Mind', 2, 'ally', { kind: 'cure', cures: ['sleep', 'fear', 'drunk'] }, 'Wakes the sleeping, steadies the afraid and sobers the drunk.');
D('spike', 'mind', 2, 'Mind Spike', 3, 'enemy', { kind: 'bolt', elem: 'magic', base: 3, die: 4, mindOnly: 1 }, 'Psychic pain. 3 + 1d4 per skill. The mindless dead feel nothing.');
D('mindward', 'mind', 3, 'Mind Ward', 3, 'party', { kind: 'buff', buff: 'rmagic', dur: 60, pow: 4 }, 'Wards the party against hostile magic.');
D('lull', 'mind', 4, 'Lull', 5, 'enemy', { kind: 'debuff', eff: 'sleep', dur: 8 }, 'Sends a foe to sleep until it is struck.');
D('dread', 'mind', 5, 'Dread', 8, 'none', { kind: 'massdebuff', eff: 'fear', dur: 4, rad: 5 }, 'Nearby foes flee in terror.');
D('hold', 'mind', 6, 'Hold Fast', 10, 'enemy', { kind: 'debuff', eff: 'para', dur: 3 }, 'Locks a foe’s limbs. The mighty break free quickly.');
D('reason', 'mind', 5, 'Restore Reason', 8, 'ally', { kind: 'cure', cures: ['insane', 'fear', 'sleep'] }, 'Leads a broken mind back to itself. Cures madness, fear and sleep.');
D('rend', 'mind', 7, 'Psyche Rend', 16, 'enemy', { kind: 'bolt', elem: 'magic', base: 14, die: 12, mindOnly: 1, big: 1 }, 'Shreds a living mind. 14 + 1d12 per skill.');
D('farhand', 'mind', 7, 'Far Hand', 10, 'tile', { kind: 'special', sp: 'farhand' }, 'Your will does the work of a hand. Opens a chest, turns a key, throws a lever or takes up a thing lying in sight, from where you stand.');
D('slumber', 'mind', 8, 'Slumber Wave', 22, 'none', { kind: 'massdebuff', eff: 'sleep', dur: 10, rad: 6 }, 'Every foe nearby falls asleep.');
D('beguile', 'mind', 8, 'Beguile', 20, 'enemy', { kind: 'debuff', eff: 'charm', dur: 10, mindOnly: 1 }, 'Turns a living foe against its own kind for a time. The dead and the mighty cannot be turned.');
// BODY
D('mend', 'body', 1, 'Mend', 2, 'ally', { kind: 'heal', base: 5, per: 2 }, 'Closes wounds. Heals 5 + 2 per skill.');
D('curepoison', 'body', 2, 'Cure Poison', 4, 'ally', { kind: 'cure', cures: ['poison', 'weak'] }, 'Draws out poison and weakness.');
D('regen', 'body', 3, 'Regeneration', 5, 'party', { kind: 'buff', buff: 'regen', dur: 15, pow: 1 }, 'The party slowly knits its wounds.');
D('wither', 'body', 4, 'Wither', 4, 'enemy', { kind: 'bolt', elem: 'magic', base: 6, die: 3 }, 'Saps the flesh of a foe. 6 + 1d3 per skill.');
D('curedisease', 'body', 5, 'Cure Disease', 8, 'ally', { kind: 'cure', cures: ['disease', 'poison', 'weak'] }, 'Purges disease, poison and weakness.');
D('vigor', 'body', 6, 'Vigor', 6, 'party', { kind: 'buff', buff: 'vigor', dur: 30, pow: 2 }, 'Strength and stamina fill the party: +10 Might and Endurance, +2 per skill.');
D('restore', 'body', 6, 'Restore', 8, 'ally', { kind: 'heal', base: 15, per: 5 }, 'A powerful healing. 15 + 5 per skill.');
D('communion', 'body', 7, 'Communion', 18, 'party', { kind: 'heal', base: 10, per: 3, all: 1 }, 'Heals the whole party. 10 + 3 per skill each.');
D('fleet', 'body', 7, 'Fleetness', 12, 'party', { kind: 'buff', buff: 'fleet', dur: 30, pow: 2 }, 'Quickens hand and eye: +10 Speed and Accuracy, +2 per skill.');
D('hammerhand', 'body', 8, 'Hammerhand', 14, 'enemy', { kind: 'bolt', elem: 'phys', base: 16, die: 9, big: 1 }, 'The force of your whole body, thrown at a distance. 16 + 1d9 per skill.');
D('miracle', 'body', 8, 'Miracle', 32, 'party', { kind: 'special', sp: 'miracle' }, 'Fully heals the living and cures every affliction.');
// LIGHT
D('radiant', 'light', 1, 'Radiant Bolt', 5, 'enemy', { kind: 'bolt', elem: 'light', base: 6, die: 6 }, 'A lance of sunlight; doubly cruel to the undead. 6 + 1d6 per skill.');
D('purify', 'light', 2, 'Purify', 8, 'ally', { kind: 'cure', cures: ['weak', 'poison', 'disease', 'curse', 'sleep', 'fear', 'para', 'stone', 'drunk', 'insane'] }, 'Cures every affliction short of death.');
D('dawn', 'light', 3, 'Dawn’s Favor', 12, 'party', { kind: 'buff', buff: 'dawn', dur: 30, pow: 2 }, 'All seven statistics rise by 10, plus 2 per skill.');
D('banish', 'light', 4, 'Banish Undead', 10, 'enemy', { kind: 'bolt', elem: 'light', base: 20, die: 16, undeadOnly: 1, big: 1 }, 'Unmakes one of the dead. 20 + 1d16 per skill.');
D('prism', 'light', 5, 'Prism Flash', 16, 'none', { kind: 'all', elem: 'light', base: 8, die: 6 }, 'Blinding light sears every enemy in sight. 8 + 1d6 per skill.');
D('bread', 'light', 6, 'Daily Bread', 10, 'none', { kind: 'special', sp: 'bread' }, 'Bread enough for the road is found in your packs: one day’s food, and one more for every four points of skill.');
D('valor', 'light', 6, 'Hour of Valor', 20, 'party', { kind: 'special', sp: 'valor' }, 'Casts Bless, Heroism, Barkskin and Tailwind together.');
D('aegis', 'light', 7, 'Aegis', 22, 'party', { kind: 'buff', buff: 'aegis', dur: 3 }, 'For a short while the party takes half damage from everything.');
D('gilding', 'light', 7, 'Gilding', 18, 'item', { kind: 'special', sp: 'gilding', noScroll: 1 }, 'Turns one item in the caster’s pack into coin: half its worth, and more with skill.');
D('noonblaze', 'light', 8, 'Noonblaze', 26, 'enemy', { kind: 'bolt', elem: 'light', base: 30, die: 14, big: 1, fast: 1, outdoor: 1, day: 1 }, 'Draws the full sun down upon one foe. Only under open sky, and only by day. 30 + 1d14 per skill.');
D('intercede', 'light', 8, 'Intercession', 40, 'party', { kind: 'special', sp: 'intercede', noScroll: 1 }, 'Restores the whole party to full strength, raising even the dead and remaking the eradicated. Once per day.');
// DARK
D('venombolt', 'dark', 1, 'Venom Bolt', 5, 'enemy', { kind: 'bolt', elem: 'poison', base: 6, die: 5, rider: { eff: 'poison', ch: 70, dur: 10 } }, 'Poisons a foe. 6 + 1d5 per skill, and lingering venom.');
D('leech', 'dark', 2, 'Life Leech', 7, 'enemy', { kind: 'bolt', elem: 'dark', base: 5, die: 5, leech: 0.5 }, 'Steals life. 5 + 1d5 per skill; the caster heals for half.');
D('hex', 'dark', 3, 'Hex', 8, 'enemy', { kind: 'debuff', eff: 'hex', dur: 20 }, 'The hexed foe takes half again as much damage.');
D('shrapnel', 'dark', 4, 'Night Shrapnel', 12, 'enemy', { kind: 'multi', elem: 'dark', base: 4, die: 4, n: 5, spread: 1 }, 'Five shards of shadow fan out. 4 + 1d4 per skill each.');
D('thorns', 'dark', 5, 'Thorns of Night', 12, 'party', { kind: 'buff', buff: 'thorns', dur: 15, pow: 2 }, 'Those who strike the party in melee are wounded in return.');
D('deathcall', 'dark', 6, 'Death’s Call', 18, 'enemy', { kind: 'special', sp: 'deathcall' }, 'May slay a lesser foe outright (20% + 2% per skill); otherwise 20 + 1d5 per skill.');
D('diminish', 'dark', 6, 'Diminish', 12, 'enemy', { kind: 'debuff', eff: 'shrink', dur: 10 }, 'Withers a foe to half its stature. Its blows fall with half their weight.');
D('blackflame', 'dark', 7, 'Black Flame', 24, 'enemy', { kind: 'burst', elem: 'dark', base: 20, die: 13, rad: 2.2 }, 'A bloom of lightless fire. 20 + 1d13 per skill.');
D('pall', 'dark', 7, 'Pall', 20, 'none', { kind: 'massdebuff', eff: 'hex', dur: 12, rad: 6 }, 'A shroud settles on every foe nearby. Each takes half again as much damage.');
D('tithe', 'dark', 8, 'Blood Tithe', 2, 'ally', { kind: 'special', sp: 'tithe', noScroll: 1 }, 'The caster pays in blood: a quarter of their full health, given to a companion as spell points, 3 for each point of skill.');
D('eclipse', 'dark', 8, 'Eclipse', 36, 'none', { kind: 'all', elem: 'dark', base: 40, die: 10, selfDmg: 0.1 }, 'The sun goes out. 40 + 1d10 per skill to every foe in sight, at a cost in blood.');
for (const s of SPELL_LIST) {
  ITEMS['book_' + s.id] = { name: 'Book of ' + s.name, kind: 'book', spell: s.id, val: Math.round((30 * s.lv * s.lv + 20) * (s.school === 'light' || s.school === 'dark' ? 2 : 1)), icon: 'book:' + s.school, d: 'Teaches ' + s.name + ' (' + SCHOOL_NAME[s.school] + ' Magic, ' + MASTERY[s.lv <= 4 ? 1 : s.lv <= 6 ? 2 : 3] + ').' };
  if (!s.noScroll) ITEMS['scroll_' + s.id] = { name: 'Scroll of ' + s.name, kind: 'scroll', spell: s.id, val: 25 * s.lv * (s.lv > 4 ? 2 : 1), icon: 'scroll', d: 'Casts ' + s.name + ' once. Anyone can read it.' };
}
const spellRank = s => s.lv <= 4 ? 1 : s.lv <= 6 ? 2 : 3;
// A caster who has passed a spell's rank pays less for it: a tenth and a half less one rank above, three tenths less two ranks above.
function spellCost(ch, s) { const up = ch.skills[s.school] ? ch.skills[s.school].m - spellRank(s) : 0; return Math.max(1, Math.round(s.cost * (up >= 2 ? 0.7 : up === 1 ? 0.85 : 1))); }
const BUFFS = {
  torch: 'Torchlight', eye: 'Hawk Sight', rfire: 'Fire Ward', rcold: 'Frost Ward', rshock: 'Storm Ward', rpoison: 'Venom Ward', rmagic: 'Mind Ward', kindle: 'Kindle Blades', haste: 'Tailwind', tidewalk: 'Tidewalk',
  bark: 'Barkskin', bless: 'Bless', heroism: 'Heroism', guardian: 'Guardian Spirit', regen: 'Regeneration', dawn: 'Dawn’s Favor', aegis: 'Aegis', thorns: 'Thorns of Night', ember: 'Emberstride', feather: 'Featherfall', fly: 'Windborne', unseen: 'Unseen Passage', fortune: 'Fortune’s Thread', vigor: 'Vigor', fleet: 'Fleetness', rall: 'Elemental Ward', quick: 'Quickened', feast: 'Well Fed', shrine: 'Fountain’s Grace',
};
