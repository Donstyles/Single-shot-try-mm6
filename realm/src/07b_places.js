// ===== Places to touch in the open country: wayside shrines and named wells =====
// A shrine stands in every land and is sacred to one month of the year. Praying there in its month gives the whole party a
// lasting gain, once in each year; at any other time it gives a small blessing, once a day.
//   month: index into MONTHS.   stat / res: what the gain is.   n: how much.
const SHRINES = {
  shr_thawing: { name: 'Shrine of Thawing', region: 'greenhollow', month: 1, stat: 'end', n: 3, x: 120, y: 250 },
  shr_bloomtide: { name: 'Shrine of Bloomtide', region: 'whisperwood', month: 3, stat: 'spd', n: 3, x: 40, y: 70 },
  shr_highsun: { name: 'Shrine of Highsun', region: 'saltcoast', month: 4, stat: 'mig', n: 3, x: 38, y: 10 },
  shr_goldgrain: { name: 'Shrine of Goldgrain', region: 'stonereach', month: 5, stat: 'int', n: 3, x: 68, y: 44 },
  shr_emberfall: { name: 'Shrine of Emberfall', region: 'dunes', month: 6, stat: 'per', n: 3, x: 40, y: 70 },
  shr_leafturn: { name: 'Shrine of Leafturn', region: 'mirefen', month: 7, stat: 'lck', n: 3, x: 42, y: 10 },
  shr_rimefall: { name: 'Shrine of Rimefall', region: 'frostmarch', month: 10, stat: 'acc', n: 3, x: 40, y: 10 },
  shr_deepnight: { name: 'Shrine of Deepnight', region: 'ashen', month: 11, res: 'shock', n: 8, x: 40, y: 12 },
  shr_duskwane: { name: 'Shrine of Duskwane', region: 'gloamreach', month: 9, res: 'poison', n: 8, x: 40, y: 68 },
};
// A named well has an effect of its own, once a day. `look` is the stone it is built of.
//   cure: conditions it lifts.   buff: [id, minutes, power].   heal / sp: the share of health and spell points it restores.
//   risk: { p: chance in a hundred that the water turns on the drinker, cond: [condition, seconds], hurt: share of health lost }.
//   hurt: a share of health the water always costs.
const WELLS = {
  well_hart: { name: 'The Hart’s Spring', region: 'whisperwood', look: 'MOSS', x: 12, y: 40, cure: ['poison', 'disease', 'weak'], heal: 0.2,
    text: 'The water is cold and tastes of moss. Sickness and poison leave you.' },
  well_saltglass: { name: 'Saltglass Well', region: 'saltcoast', look: 'WHITE', x: 40, y: 70, buff: ['haste', 240, 5],
    text: 'The water is sharp with salt. Your limbs feel light and quick.' },
  well_kings: { name: 'The King’s Fountain', region: 'stonereach', look: 'TOWER', x: 24, y: 70, buff: ['heroism', 360, 5],
    text: 'Old kings drank here before battle. Your arms feel strong.' },
  well_sarn: { name: 'Well of Sarn', region: 'dunes', look: 'ADOBE', x: 12, y: 40, buff: ['regen', 360, 4], sp: 0.3,
    text: 'Sweet water in a dry land. Your wounds begin to close.' },
  well_witch: { name: 'The Witchwater', region: 'mirefen', look: 'KEEP', x: 40, y: 72, sp: 1, buff: ['regen', 240, 4], risk: { p: 40, cond: ['poison', 90] },
    text: 'The water is dark and bitter, but power stirs in it. Your spell points are restored.', bad: 'The water is foul. Poison burns in your veins.' },
  well_hearth: { name: 'The Hearthspring', region: 'frostmarch', look: 'STONE', x: 40, y: 72, cure: ['weak', 'disease'], buff: ['rcold', 480, 10], heal: 0.2,
    text: 'The spring runs warm through the snow. The cold loses its hold on you.' },
  well_scald: { name: 'The Scalding Spring', region: 'ashen', look: 'ASH', x: 40, y: 72, buff: ['rfire', 480, 12], hurt: 0.1,
    text: 'The water scalds your throat, and afterwards the heat of this land troubles you less.' },
  well_black: { name: 'The Black Well', region: 'gloamreach', look: 'DARK', x: 12, y: 40, buff: ['bless', 360, 8], buff2: ['heroism', 360, 8], risk: { p: 50, cond: ['fear', 60], cond2: ['weak', 1e9], hurt: 0.15 },
    text: 'The water is black and still. A cold strength fills you.', bad: 'The water is black and still. Dread fills you, and your strength fails.' },
};
for (const id in SHRINES) { const s = SHRINES[id]; REGIONS[s.region].features.push({ t: 'shrine', id, x: s.x, y: s.y }); }
for (const id in WELLS) { const s = WELLS[id]; REGIONS[s.region].features.push({ t: 'well', id, x: s.x, y: s.y, look: s.look }); }
