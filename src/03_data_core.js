// ===== Core rules data: stats, classes, skills, conditions =====
const STATS = ['mig', 'int', 'per', 'end', 'acc', 'spd', 'lck'];
const STAT_NAME = { mig: 'Might', int: 'Intellect', per: 'Spirit', end: 'Endurance', acc: 'Accuracy', spd: 'Speed', lck: 'Luck' };
const STAT_DESC = {
  mig: 'Adds to melee damage.', int: 'Feeds the spell points of Sorcerers, Rangers and Druids.', per: 'Feeds the spell points of Clerics, Paladins and Druids.',
  end: 'Adds hit points every level.', acc: 'Adds to the chance to hit with weapons.', spd: 'Adds to armor class and shortens recovery.', lck: 'Helps resist magic, traps and bad fortune.',
};
const RESISTS = ['fire', 'cold', 'shock', 'poison', 'magic'];
const RES_NAME = { fire: 'Fire', cold: 'Frost', shock: 'Storm', poison: 'Venom', magic: 'Magic', phys: 'Physical', light: 'Light', dark: 'Dark' };
const ELEM_COL = { fire: '#f47e1b', cold: '#8aebf1', shock: '#fff275', poison: '#71aa34', magic: '#cd6093', phys: '#e8e0d0', light: '#ffffff', dark: '#8e478c', heal: '#b6d53c' };
function statBonus(v) {
  const tb = [[3, -4], [5, -3], [7, -2], [9, -1], [11, 0], [15, 1], [17, 2], [19, 3], [21, 4], [25, 5], [30, 6], [35, 7], [40, 8], [50, 9], [75, 10], [100, 12], [125, 14], [150, 16], [200, 18], [300, 20], [400, 25]];
  let b = -5; for (const [t, x] of tb) if (v >= t) b = x; return b;
}
const SKILL_CATS = { weapon: 'Weapons', armor: 'Armor', magic: 'Magic', misc: 'Adventuring' };
const SKILLS = {
  sword: { n: 'Sword', cat: 'weapon', d: 'Adds to hit with swords. Expert: adds skill to damage. Master: swings recover faster.' },
  axe: { n: 'Axe', cat: 'weapon', d: 'Adds to hit with axes. Expert: adds skill to damage. Master: blows cleave into a second foe.' },
  spear: { n: 'Spear', cat: 'weapon', d: 'Adds to hit with spears. Expert: adds skill to damage. Master: adds skill to armor class.' },
  bow: { n: 'Bow', cat: 'weapon', d: 'Adds to hit with bows. Expert: faster shots. Master: looses two arrows at once.' },
  dagger: { n: 'Dagger', cat: 'weapon', d: 'Adds to hit with daggers. Expert: adds skill to damage. Master: chance of a triple-damage strike.' },
  mace: { n: 'Mace', cat: 'weapon', d: 'Adds to hit with maces. Expert: adds skill to damage. Master: chance to stun the target.' },
  staff: { n: 'Staff', cat: 'weapon', d: 'Adds to hit with staves. Expert: adds skill to armor class. Master: chance to stun the target.' },
  shield: { n: 'Shield', cat: 'armor', d: 'Lets you carry a shield. Expert doubles and Master triples the skill bonus to armor class.' },
  leather: { n: 'Leather', cat: 'armor', d: 'Lets you wear leather armor. Expert: no recovery penalty. Master: adds skill to all resistances.' },
  chain: { n: 'Chain', cat: 'armor', d: 'Lets you wear chain armor. Expert: halves the recovery penalty. Master: removes it.' },
  plate: { n: 'Plate', cat: 'armor', d: 'Lets you wear plate armor. Expert: halves the recovery penalty. Master: physical damage is reduced by a third.' },
  fire: { n: 'Fire Magic', cat: 'magic', d: 'Flames, light and fury. Skill sets the power of Fire spells.' },
  air: { n: 'Air Magic', cat: 'magic', d: 'Lightning, sight and swiftness. Skill sets the power of Air spells.' },
  water: { n: 'Water Magic', cat: 'magic', d: 'Frost, travel and enchantment. Skill sets the power of Water spells.' },
  earth: { n: 'Earth Magic', cat: 'magic', d: 'Stone, venom and protection. Skill sets the power of Earth spells.' },
  spirit: { n: 'Spirit Magic', cat: 'magic', d: 'Blessings and the turning of the dead. Skill sets the power of Spirit spells.' },
  mind: { n: 'Mind Magic', cat: 'magic', d: 'Sleep, dread and psychic force. Skill sets the power of Mind spells.' },
  body: { n: 'Body Magic', cat: 'magic', d: 'Healing and cures. Skill sets the power of Body spells.' },
  light: { n: 'Light Magic', cat: 'magic', d: 'The high magic of dawn. Requires a promoted Cleric or Sorcerer.' },
  dark: { n: 'Dark Magic', cat: 'magic', d: 'The high magic of dusk. Requires a promoted Cleric or Sorcerer.' },
  bodybuilding: { n: 'Bodybuilding', cat: 'misc', d: 'Adds hit points as if each point of skill were an extra level (doubled at Expert, tripled at Master).' },
  meditation: { n: 'Meditation', cat: 'misc', d: 'Adds spell points as if each point of skill were an extra level (doubled at Expert, tripled at Master).' },
  merchant: { n: 'Merchant', cat: 'misc', d: 'Better prices when buying and selling.' },
  identify: { n: 'Identify Item', cat: 'misc', d: 'Recognise the properties of unknown items.' },
  repair: { n: 'Repair Item', cat: 'misc', d: 'Mend broken equipment in the field.' },
  perception: { n: 'Perception', cat: 'misc', d: 'Spot traps before they spring, notice hidden doors, and find extra loot.' },
  disarm: { n: 'Disarm Trap', cat: 'misc', d: 'Safely open trapped chests, disarm floor traps, and pick the locks of doors.' },
  learning: { n: 'Learning', cat: 'misc', d: 'Earn more experience from every victory.' },
};
const MASTERY = ['', 'Normal', 'Expert', 'Master'];
// class skill caps, order: knight paladin ranger cleric sorcerer druid
const CLS_ORDER = ['knight', 'paladin', 'ranger', 'cleric', 'sorcerer', 'druid'];
const SKILL_CAPS = {
  sword: '332000', axe: '322000', spear: '322001', bow: '213111', dagger: '213032', mace: '331302', staff: '111233',
  shield: '331201', leather: '333333', chain: '333200', plate: '330000',
  fire: '002033', air: '002033', water: '002033', earth: '002033', spirit: '030303', mind: '020303', body: '030303', light: '000330', dark: '000330',
  bodybuilding: '332212', meditation: '022333', merchant: '222322', identify: '222232', repair: '322111', perception: '223222', disarm: '213121', learning: '222233',
};
function skillCap(cls, sk) { return +SKILL_CAPS[sk][CLS_ORDER.indexOf(cls)]; }
const CLASSES = {
  knight: { name: 'Knight', ranks: ['Knight', 'Banneret', 'Warlord'], row: 0, hp: [38, 6, 8, 10], sp: null, spStat: null,
    stats: { mig: 16, int: 8, per: 8, end: 15, acc: 14, spd: 12, lck: 9 }, fixed: ['sword', 'leather'], opts: ['shield', 'bow', 'bodybuilding', 'axe', 'spear', 'chain', 'repair', 'perception'], pick: ['shield', 'bodybuilding'],
    tint: null, d: 'Master of every weapon and armor, and the hardiest of all. Knights cast no spells.' },
  paladin: { name: 'Paladin', ranks: ['Paladin', 'Crusader', 'Justiciar'], row: 0, hp: [32, 5, 7, 9], sp: [4, 1, 2, 3], spStat: 'per',
    stats: { mig: 14, int: 8, per: 13, end: 13, acc: 12, spd: 11, lck: 9 }, fixed: ['sword', 'spirit'], opts: ['shield', 'leather', 'mace', 'body', 'bodybuilding', 'chain', 'meditation'], pick: ['shield', 'leather'],
    tint: [{ only: [185, 235], set: 46, s: 1.2, l: 1.15 }], d: 'A holy warrior: nearly a Knight in arms, with the healing and blessings of clerical magic.' },
  ranger: { name: 'Ranger', ranks: ['Ranger', 'Pathfinder', 'Stormbow'], row: 4, hp: [30, 5, 6, 8], sp: [4, 1, 2, 3], spStat: 'int',
    stats: { mig: 12, int: 12, per: 8, end: 11, acc: 16, spd: 14, lck: 10 }, fixed: ['bow', 'fire'], opts: ['dagger', 'leather', 'air', 'perception', 'sword', 'disarm', 'learning'], pick: ['dagger', 'leather'],
    tint: null, d: 'Deadly with the bow, quick with locks and traps, and schooled in elemental magic.' },
  cleric: { name: 'Cleric', ranks: ['Cleric', 'Prelate', 'Hierophant'], row: 2, hp: [27, 4, 5, 7], sp: [10, 3, 4, 5], spStat: 'per',
    stats: { mig: 11, int: 8, per: 17, end: 12, acc: 11, spd: 11, lck: 11 }, fixed: ['mace', 'body'], opts: ['spirit', 'mind', 'shield', 'leather', 'meditation', 'merchant', 'bow'], pick: ['spirit', 'leather'],
    tint: [{ only: [185, 260], set: 48, l: 1.35, s: 0.9 }], d: 'Healer and banisher of the dead. Clerics alone master Spirit, Mind and Body together, and later Light and Dark.' },
  sorcerer: { name: 'Sorcerer', ranks: ['Sorcerer', 'Magus', 'Archmage'], row: 6, hp: [22, 3, 4, 6], sp: [14, 3, 4, 5], spStat: 'int',
    stats: { mig: 8, int: 18, per: 8, end: 10, acc: 11, spd: 13, lck: 12 }, fixed: ['dagger', 'fire'], opts: ['air', 'water', 'earth', 'staff', 'leather', 'meditation', 'identify', 'learning'], pick: ['air', 'meditation'],
    tint: [{ only: [185, 260], h: 70, s: 1.1 }], d: 'Frail, but commands all four elements, and later the high magics of Light and Dark.' },
  druid: { name: 'Druid', ranks: ['Druid', 'Warden', 'Archdruid'], row: 2, hp: [24, 4, 5, 6], sp: [12, 3, 4, 5], spStat: 'both',
    stats: { mig: 10, int: 14, per: 14, end: 11, acc: 11, spd: 12, lck: 10 }, fixed: ['staff', 'earth'], opts: ['body', 'water', 'spirit', 'mind', 'leather', 'meditation', 'learning', 'dagger'], pick: ['body', 'leather'],
    tint: [{ only: [185, 260], set: 105, s: 0.85, l: 0.9 }], d: 'Walks every path of elemental and clerical magic, but never the high schools.' },
};
const HERO_NAMES = ['Aldric', 'Brenna', 'Corwin', 'Delphi', 'Edda', 'Faolan', 'Gwyn', 'Hale', 'Isolde', 'Joss', 'Kestrel', 'Lorcan', 'Maren', 'Nyx', 'Orrin', 'Perrin', 'Quill', 'Rhosyn', 'Sable', 'Tamsin', 'Ulric', 'Vesper', 'Wren', 'Yarrow', 'Zephyr'];
const HERO_TINTS = [null, [{ only: [185, 260], h: -60 }], [{ only: [185, 260], h: 90 }], [{ only: [185, 260], h: 150 }], [{ only: [185, 260], set: 0, s: 1.1 }], [{ only: [185, 260], set: 46, s: 1.2, l: 1.15 }], [{ only: [185, 260], set: 120, s: 0.8 }], [{ only: [185, 260], s: 0.1, l: 0.55 }], [{ only: [185, 260], s: 0.15, l: 1.5 }]];
const CONDS = {
  weak: { n: 'Weak', d: 'Deals half damage with weapons.', col: '#a0938e' }, poison: { n: 'Poisoned', d: 'Loses health steadily until it wears off or is cured.', col: '#71aa34' },
  disease: { n: 'Diseased', d: 'All statistics lowered; no natural recovery.', col: '#b6d53c' }, curse: { n: 'Cursed', d: 'Spells and blows often fail.', col: '#8e478c' },
  sleep: { n: 'Asleep', d: 'Cannot act until struck or woken.', col: '#71aad8' }, fear: { n: 'Afraid', d: 'Cannot make melee attacks.', col: '#cd6093' },
  para: { n: 'Paralysed', d: 'Cannot act at all.', col: '#fff275' }, stone: { n: 'Petrified', d: 'Turned to stone. Needs a temple or Unpetrify.', col: '#7d7071' },
  uncon: { n: 'Unconscious', d: 'Out of the fight until healed.', col: '#e6482e' }, dead: { n: 'Dead', d: 'Needs Raise Dead or a temple.', col: '#5a5353' },
  drunk: { n: 'Drunk', d: 'Accuracy, Speed, Intellect and Spirit fall by a fifth, but fear cannot take hold. Wears off in a few hours, or with sleep.', col: '#b68f2e' },
  insane: { n: 'Insane', d: 'Might rises by a fifth; Intellect and Spirit are halved, and one spell in three goes astray. Needs a temple, a White Potion, or the spells Restore Reason or Purify.', col: '#f47e1b' },
  erad: { n: 'Eradicated', d: 'The body is destroyed. Raise Dead cannot help: only a temple’s greatest rite, or the spells Call Back the Soul or Intercession, restore it.', col: '#302c2e' },
};
const xpForLevel = L => 500 * L * (L - 1); // total xp needed to BE level L
const MONTHS = ['Frostwane', 'Thawing', 'Seedfall', 'Bloomtide', 'Highsun', 'Goldgrain', 'Emberfall', 'Leafturn', 'Harvestide', 'Duskwane', 'Rimefall', 'Deepnight'];
const DAYS = ['Moonday', 'Tideday', 'Windday', 'Thornday', 'Fireday', 'Starday', 'Sunday'];
