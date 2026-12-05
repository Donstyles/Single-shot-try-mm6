// Town and standing systems (src/11b_society.js) for the test harness.
(function () {
  const T = window.__T || (window.__T = {}), add = (n, f) => { try { const v = f(); if (v !== undefined) T[n] = v; } catch (e) { } };
  add('soc', () => soc); add('repAdd', () => repAdd); add('repText', () => repText); add('repValue', () => repValue); add('repPriceK', () => repPriceK); add('repTempleK', () => repTempleK); add('notorious', () => notorious);
  add('guildFee', () => guildFee); add('isMember', () => isMember); add('joinGuild', () => joinGuild); add('HOURS', () => HOURS); add('bldOpen', () => bldOpen); add('hoursText', () => hoursText);
  add('routeLeaves', () => routeLeaves); add('hireShare', () => hireShare); add('findGold', () => findGold); add('societyTick', () => societyTick); add('BANK_RATE', () => BANK_RATE);
  add('stealChance', () => stealChance); add('trySteal', () => trySteal); add('payFine', () => payFine); add('templeCost', () => templeCost); add('templeParts', () => templeParts);
  add('teachNeeds', () => teachNeeds); add('canRankUp', () => canRankUp); add('WANDS', () => WANDS); add('mkWand', () => mkWand); add('genWand', () => genWand); add('useWand', () => useWand); add('findWand', () => findWand);
  add('drinkAle', () => drinkAle); add('standingHTML', () => standingHTML); add('setCond', () => setCond); add('cure', () => cure); add('CONDS', () => CONDS); add('ARTIFACTS', () => ARTIFACTS);
  add('EQ_SLOTS', () => EQ_SLOTS); add('equipItem', () => equipItem); add('slotFor', () => slotFor); add('applyFx', () => applyFx); add('fullRestore', () => fullRestore); add('condWorst', () => condWorst);
  add('shopStock', () => shopStock); add('priceMult', () => priceMult); add('killMonster', () => killMonster); add('getStat', () => getStat); add('pickLoot', () => pickLoot);
})();
