// More of the game's own functions for the test harness and the playthrough bot (they call what the windows and keys call).
(function () {
  const T = window.__T || (window.__T = {}), add = (n, f) => { try { const v = f(); if (v !== undefined) T[n] = v; } catch (e) { } };
  add('followPath', () => followPath); add('uiBusy', () => uiBusy); add('questState', () => questState); add('inMelee', () => inMelee); add('monVisible', () => monVisible);
  add('nearestTarget', () => nearestTarget); add('regionNeighbor', () => regionNeighbor); add('edgeTravel', () => edgeTravel); add('tryEnterDungeon', () => tryEnterDungeon);
  add('canTrain', () => canTrain); add('trainCost', () => trainCost); add('canAct', () => canAct); add('countItem', () => countItem); add('anyHostileNear', () => anyHostileNear);
  add('updateFX', () => updateFX); add('selectNextReady', () => selectNextReady); add('quickCast', () => quickCast); add('spellCost', () => spellCost); add('isDown', () => isDown);
  add('hourOf', () => hourOf); add('dayOf', () => dayOf); add('advanceTime', () => advanceTime); add('stepOK', () => stepOK); add('partyStepOK', () => partyStepOK); add('los', () => los);
  add('turnOrder', () => turnOrder); add('honours', () => honours); add('partyScore', () => partyScore); add('restBroken', () => restBroken); add('settleParty', () => settleParty);
  add('ITEMS_EQ', () => EQ_SLOTS); add('effStat', () => effStat); add('sk', () => sk); add('skm', () => skm); add('TEACH_DIR', () => TEACH_DIR); add('HIRELINGS', () => HIRELINGS);
  add('buyPrice', () => buyPrice); add('sellPrice', () => sellPrice); add('canLearnSpell', () => canLearnSpell); add('xpForLevel', () => xpForLevel); add('cheb', () => cheb);
  add('townWatch', () => townWatch); add('raiseWatch', () => raiseWatch); add('addMapNote', () => addMapNote); add('mapNotes', () => mapNotes); add('thrallAct', () => thrallAct);
  add('getG', () => () => G);
})();
