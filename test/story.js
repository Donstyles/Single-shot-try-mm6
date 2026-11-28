// Plays the whole main quest and every promotion through the real dialogue/chest/quest code. node test/story.js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  let errs = 0; p.on('console', m => { if (m.type() === 'error') { errs++; console.log('ERR', m.text().slice(0, 300)); } }); p.on('pageerror', e => { errs++; console.log('PAGEERR', e.message, (e.stack || '').split('\n').slice(1, 3).join(' | ')); });
  await p.goto('file://' + process.cwd() + '/' + (process.env.GAME || 'index.html')); await p.waitForTimeout(500);
  await p.click('[data-t="new"]');
  // a party with one of each promotable class across two runs is not possible; use knight, paladin, ranger, cleric then swap classes for sorcerer/druid checks
  await p.click('[data-c="go"]'); await p.waitForTimeout(300); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
  const out = await p.evaluate(() => {
    const T = __T, P_ = G.party, rep = [];
    const say = s => rep.push(s);
    for (const c of P_.members) { for (let k = 0; k < 40; k++) T.levelUp(c); c.hp = 99999; }
    const talk = (npc, act, v) => { T.closeAllWins(); T.openDialog(npc); const w = T.WINS[T.WINS.length - 1]; if (!w.el.querySelector('[data-a="' + act + '"]' + (v ? '[data-v="' + v + '"]' : ''))) { say('!! ' + npc + ' has no option ' + act + ' ' + (v || '')); T.closeAllWins(); return false; } w.acts[act](v); if (act === 'offer') w.acts.accept(); T.closeAllWins(); return true; };
    const dungeon = (id, o) => {
      o = o || {}; const d = T.DUNGEONS[id];
      if (d.req && d.req.item) { const has = P_.members.some(c => c.inv.some(i => i && i.id === d.req.item)); if (!has) { say('!! cannot enter ' + id + ': missing ' + d.req.item); return false; } }
      const m = T.getMap(id); T.enterMap(id, m.start[0], m.start[1], { quiet: 1, noSave: 1 }); T.closeAllWins();
      const boss = G.map.mons.find(x => x.id === d.boss); if (!boss) { say('!! no boss in ' + id); return false; }
      // the honest route: is there a gate, and is its key in a chest we can reach?
      const gates = G.map.objs.filter(x => x.k === 'gate');
      if (gates.length) { const kc = G.map.objs.find(x => x.k === 'chest' && x.key); if (!kc) say('!! locked dungeon ' + id + ' has no key chest'); else { T.openChest(kc); const w = T.WINS[T.WINS.length - 1]; if (w) w.acts.all(); T.closeAllWins(); for (const g of gates) { P_.x = g.x; P_.y = g.y + 1; T.interact(g); if (!g.gone) { P_.x = g.x + 1; P_.y = g.y; T.interact(g); } if (!g.gone) say('!! gate did not open in ' + id); } } }
      for (const c of P_.members) { c.hp = 99999; c.cond = {}; }
      T.damageMonster(boss, 1e7, 'light'); for (let k = 0; k < 30; k++) { T.animTick(0.05); }
      T.closeAllWins();
      // pick up boss loot bag
      for (const l of G.map.objs.filter(x => x.k === 'loot' && !x.gone)) { P_.x = l.x; P_.y = l.y; T.interact(l); }
      const bc = G.map.objs.find(x => x.k === 'chest' && x.id === id + '_boss'); if (!bc) say('!! no boss chest in ' + id); else { T.openChest(bc); const w = T.WINS[T.WINS.length - 1]; if (w && w.acts.all) w.acts.all(); T.closeAllWins(); }
      for (const c of P_.members) { c.hp = 99999; c.cond = {}; }
      G.mode = 'play'; T.enterMap(d.out.map, d.out.x, d.out.y, { quiet: 1, noSave: 1 }); T.closeAllWins(); return true;
    };
    const has = id => P_.members.some(c => c.inv.some(i => i && i.id === id));
    const sell = () => { for (const c of P_.members) c.inv = c.inv.map(i => i && T.ITEMS[i.id].kind === 'quest' ? i : null); };
    const st = q => (G.quests[q] || {}).s || 0;
    // --- main quest ---
    talk('reeve', 'offer', 'm_warren'); dungeon('warren'); talk('reeve', 'turnin', 'm_warren'); say('letter: ' + has('q_letter') + ' m_letter ' + st('m_letter'));
    talk('regent', 'turnin', 'm_letter'); talk('regent', 'offer', 'm_seals');
    talk('ysolde', 'offer', 's_wood'); dungeon('hideout'); talk('ysolde', 'turnin', 's_wood');
    talk('corvane', 'offer', 's_coast'); dungeon('sunken'); talk('corvane', 'turnin', 's_coast');
    talk('gudrun', 'offer', 's_fen'); dungeon('catacombs'); talk('gudrun', 'turnin', 's_fen');
    talk('hazan', 'offer', 's_dunes'); dungeon('sandtomb'); talk('hazan', 'turnin', 's_dunes');
    say('seals: ' + ['seal_wood', 'seal_coast', 'seal_fen', 'seal_dunes'].map(has).join(','));
    sell(); talk('regent', 'turnin', 'm_seals'); say('vault key: ' + has('key_vault') + ' m_vault ' + st('m_vault'));
    dungeon('vault'); say('codex: ' + has('q_codex')); talk('regent', 'turnin', 'm_vault'); say('m_shards ' + st('m_shards'));
    sell(); dungeon('frozenkeep'); dungeon('emberforge'); dungeon('shadebarrow'); say('shards: ' + ['q_shard1', 'q_shard2', 'q_shard3'].map(has).join(','));
    say('citadel before crown: ' + dungeon('citadel'));
    talk('dorn', 'turnin', 'm_shards'); say('crown: ' + has('embercrown') + ' m_king ' + st('m_king'));
    sell(); dungeon('citadel'); say('malgrim dead: ' + !!G.flags.kill_boss_malgrim); talk('regent', 'turnin', 'm_king'); say('won: ' + !!G.flags.won_final);
    // --- promotions: rotate classes through the party ---
    const promos = [['knight', 'commander', 'p_knight1', 'grotto', 'p_knight2', 'glacier'], ['paladin', 'commander', 'p_paladin1', 'barrow', 'p_paladin2', 'demongate'], ['ranger', 'fenn', 'p_ranger1', 'webwood', 'p_ranger2', 'sanctum'], ['cleric', 'ilyana', 'p_cleric1', 'sewers', 'p_cleric2', 'demongate'], ['sorcerer', 'orlan', 'p_sorc1', 'grotto', 'p_sorc2', 'frozenkeep'], ['druid', 'bracken', 'p_druid1', 'den', 'p_druid2', 'glacier']];
    for (const k in G.flags) if (k.startsWith('kill_')) delete G.flags[k];
    for (const id in T.MAPS) if (T.DUNGEONS[id]) { delete G.mapState[id]; }
    for (const [cls, npc, q1, d1, q2, d2] of promos) {
      P_.members[0].cls = cls; P_.members[0].promo = 0; sell();
      for (const d of [d1, d2]) { delete G.mapState[d]; delete G.flags['kill_' + T.DUNGEONS[d].boss]; }
      const a = talk(npc, 'offer', q1); dungeon(d1); const b1 = talk(npc, 'turnin', q1); const r1 = P_.members[0].promo;
      const c = talk(npc, 'offer', q2); dungeon(d2); const d = talk(npc, 'turnin', q2); const r2 = P_.members[0].promo;
      say(cls + ': ' + [a, b1, r1, c, d, r2].join(' ') + (r2 === 2 ? '' : '  !!'));
    }
    say('quests done: ' + Object.keys(G.quests).filter(q => G.quests[q].s === 2).length + ' / ' + Object.keys(T.QUESTS).length);
    return rep.join('\n');
  });
  console.log(out); console.log('errors', errs);
  await b.close();
})();
