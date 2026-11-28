// UI crawl + spell + save tests. node test/crawl.js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  let errs = 0;
  p.on('console', m => { if (m.type() === 'error') { errs++; console.log('ERR', m.text().slice(0, 400)); } }); p.on('pageerror', e => { errs++; console.log('PAGEERR', e.message, (e.stack || '').split('\n').slice(1, 4).join(' | ')); });
  await p.goto('file://' + process.cwd() + '/' + (process.env.GAME || 'index.html')); await p.waitForTimeout(500);
  await p.click('[data-t="new"]'); await p.click('[data-c="go"]'); await p.waitForTimeout(300); await p.keyboard.press('Enter'); await p.waitForTimeout(200);
  const out = await p.evaluate(async () => {
    const T = __T, P_ = G.party; const rep = [];
    const tryIt = (name, f) => { try { const r = f(); if (r) rep.push(name + ': ' + r); } catch (e) { rep.push('EXC ' + name + ': ' + e.message + ' @ ' + (e.stack || '').split('\n').slice(1, 3).join(' | ')); } };
    const clickAll = (name) => { const w = T.WINS[T.WINS.length - 1]; if (!w) return; const tabs = [...w.el.querySelectorAll('.tabs [data-a="tab"]')].map(x => x.dataset.v);
      for (const t of tabs) { tryIt(name + ' tab ' + t, () => { if (t.startsWith('npc:')) return; w.acts.tab(t); const btns = [...w.el.querySelectorAll('.body [data-a]')]; for (const bt of btns.slice(0, 40)) { const a = bt.dataset.a; if (['tab', 'travel', 'room', '_close', 'quit', 'load', 'cast', 'use', 'drop', 'resume'].includes(a) || bt.disabled) continue; if (!document.body.contains(bt)) continue; try { w.acts[a] && w.acts[a](bt.dataset.v, bt, {}); } catch (e) { rep.push('EXC ' + name + ' act ' + a + '(' + bt.dataset.v + '): ' + e.message + ' @ ' + (e.stack || '').split('\n')[1]); } } }); } };
    P_.gold = 500000; for (const ch of P_.members) { ch.skp = 50; ch.xp = 5000; }
    for (const id in T.BUILDINGS) { tryIt('bld ' + id, () => { T.openBuilding(id); }); clickAll('bld ' + id); T.closeAllWins(); }
    for (const id in T.NPCS) { tryIt('npc ' + id, () => { T.openDialog(id); const w = T.WINS[T.WINS.length - 1]; for (const bt of [...w.el.querySelectorAll('[data-a]')]) { const a = bt.dataset.a; if (a === '_close') continue; if (w.acts[a]) w.acts[a](bt.dataset.v); } }); T.closeAllWins(); }
    for (let i = 0; i < 4; i++) for (const tab of ['inv', 'stats', 'skills', 'spells']) { tryIt('char ' + i + tab, () => { T.openChar(i, tab); }); clickAll('char'); T.closeAllWins(); }
    tryIt('journal', () => { T.openJournal(); }); clickAll('journal'); T.closeAllWins();
    tryIt('map', () => { T.openMap(); }); clickAll('map'); T.closeAllWins();
    tryIt('menu', () => { T.openMenu(); }); clickAll('menu'); T.closeAllWins();
    tryIt('rest', () => { T.openRest(); }); T.closeAllWins();
    // quests: accept & complete everything by brute force
    for (const id in T.QUESTS) tryIt('quest ' + id, () => { const q = T.QUESTS[id]; T.startQuest(id); const n = q.need || {}; if (n.kill) G.flags['kill_' + n.kill] = 1; if (n.flag) G.flags[n.flag] = 1; if (n.item) for (let k = 0; k < (n.n || 1); k++) T.giveItem(T.mkItem(n.item)); for (const it of n.items || []) T.giveItem(T.mkItem(it)); if (n.kills) G.kills[n.kills[0]] = 99; if (!T.questReady(id)) return 'not ready after setup'; if (G.quests[id].s !== 2) T.completeQuest(id); T.closeAllWins(); for (const ch of P_.members) ch.inv.fill(null); });
    rep.push('promos: ' + P_.members.map(c => c.cls + c.promo).join(','));
    T.closeAllWins();
    // spells: everyone casts everything at a dummy
    const m = G.map; const mo = T.mkMon('gob1', P_.x + 2, P_.y); mo.hp = mo.mhp = 100000; m.mons.push(mo); T.rebuildOcc(m);
    const mo2 = T.mkMon('skel1', P_.x + 2, P_.y + 1); mo2.hp = mo2.mhp = 100000; m.mons.push(mo2); T.rebuildOcc(m);
    P_.members[0].cls = 'druid'; P_.members[1].cls = 'cleric'; P_.members[2].cls = 'sorcerer';
    for (const ch of P_.members) { for (const s of T.SPELL_LIST) { ch.skills[s.school] = { l: 10, m: 3 }; ch.spells[s.id] = 1; } ch._mods = null; }
    let n = 0;
    for (const s of T.SPELL_LIST) { tryIt('spell ' + s.id, () => { const ch = P_.members[n % 4]; ch.sp = 999; ch.rec = 0; ch.cond = {}; delete G.flags.intercedeDay; const o = { target: s.undeadOnly ? mo2 : mo, ally: (n + 1) % 4, tile: { x: P_.x + 1, y: P_.y + 1 }, item: T.mkItem('sword1') }; if (s.sp === 'raise') P_.members[o.ally].cond = { dead: 1e9 }; const r = T.castSpell(n % 4, s.id, o); T.closeAllWins(); for (let k = 0; k < 40; k++) { T.simulate(0.05); T.animTick(0.05); } for (const c of P_.members) { c.cond = {}; c.hp = T.maxHP(c); } G.mode = 'play'; if (r !== true && r !== 'pick') return 'returned ' + r; }); n++; }
    rep.push('dummy took ' + (100000 - Math.round(mo.hp)) + ' dmg; buffs ' + Object.keys(G.buffs).length);
    // save / load roundtrip
    tryIt('save', () => { const d = JSON.parse(JSON.stringify(T.serialize())); T.loadData(d); if (G.party.members.length !== 4) return 'bad party'; if (!G.map) return 'no map'; });
    tryIt('saveLS', () => { if (!T.saveGame(1, true)) return 'saveGame failed'; if (!T.loadGame(1)) return 'loadGame failed'; });
    tryIt('ending', () => { T.showEnding(); T.closeAllWins(); });
    return rep.join('\n');
  });
  console.log(out); console.log('errors:', errs);
  await b.close();
})();
