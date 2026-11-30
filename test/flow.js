// End-to-end flows through real UI where practical. node test/flow.js
const { chromium } = require('playwright');
(async () => {
  const S = process.argv[2];
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  let errs = 0; p.on('console', m => { if (m.type() === 'error') { errs++; console.log('ERR', m.text().slice(0, 300)); } }); p.on('pageerror', e => { errs++; console.log('PAGEERR', e.message, (e.stack || '').split('\n').slice(1, 3).join(' | ')); });
  await p.goto('file://' + process.cwd() + '/' + (process.env.GAME || 'index.html')); await p.waitForTimeout(500);
  await p.click('[data-t="new"]'); await p.click('[data-c="go"]'); await p.waitForTimeout(300); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
  const ev = f => p.evaluate(f); const st = () => ev(() => [G.map.id, G.party.x, G.party.y, __T.WINS.length, G.mode, G.party.gold]);
  // 1. edge travel north
  await ev(() => { { const g = __T.getMap('greenhollow').gates.N; __T.enterMap('greenhollow', g[0], g[1] + 2); } __T.closeAllWins(); for (const mo of G.map.mons) mo.hp = 0; });
  await p.keyboard.down('w'); await p.keyboard.down('d'); await p.waitForTimeout(1500); await p.keyboard.up('w'); await p.keyboard.up('d'); await p.waitForTimeout(400);
  console.log('edge N ->', await st());
  // 2. stable travel
  await ev(() => { __T.enterMap('greenhollow', ...(t => [t.x, t.y + 2])(__T.REGIONS.greenhollow.towns[0])); __T.closeAllWins(); G.party.gold = 5000; __T.openBuilding('mh_stable'); });
  await p.click('[data-a="travel"]'); await p.waitForTimeout(600); console.log('stable ->', await st());
  // 3. dungeon enter by walking on the mat + confirm, then leave by stairs
  await ev(() => { const d = __T.DUNGEONS.warren; __T.enterMap('greenhollow', d.out.x, d.out.y); __T.closeAllWins(); for (const mo of G.map.mons) mo.hp = 0; });
  await p.waitForTimeout(200); await ev(() => { const d = __T.DUNGEONS.warren; __T.walkTo(d.door.x, d.door.y); }); await p.waitForTimeout(900);
  console.log('at door', await st()); await p.screenshot({ path: S + '/f1.png' });
  await p.keyboard.press('Enter'); await p.waitForTimeout(500); console.log('entered', await st());
  await p.keyboard.down('d'); await p.waitForTimeout(350); await p.keyboard.up('d'); await p.waitForTimeout(200);
  await ev(() => { __T.walkTo(G.map.start[0], G.map.start[1]); }); await p.waitForTimeout(900); console.log('on stairs', await st());
  await p.keyboard.press('Enter'); await p.waitForTimeout(500); console.log('left', await st());
  // 4. chest: open and take all
  await ev(() => { const m = __T.getMap('warren'); __T.enterMap('warren', m.start[0], m.start[1]); __T.closeAllWins(); for (const mo of G.map.mons) mo.hp = 0; const c = G.map.objs.find(o => o.k === 'chest'); const f = [[1,0],[-1,0],[0,1],[0,-1]].map(d => [c.x + d[0], c.y + d[1]]).find(q => __T.canStand(G.map, q[0], q[1])); __T.enterMap('warren', f[0], f[1]); __T.closeAllWins(); for (const mo of G.map.mons) mo.hp = 0; __T.interact(G.map.objs.find(o => o.k === 'chest')); });
  await p.waitForTimeout(300); await p.screenshot({ path: S + '/f2.png' }); await p.keyboard.press('Enter'); await p.waitForTimeout(200);
  console.log('chest', await st(), await ev(() => G.party.members.map(c => c.inv.filter(Boolean).length)));
  // 5. defeat flow
  await ev(() => { for (const c of G.party.members) { c.hp = 0; c.cond.uncon = 1e9; } G.party.gold = 777; __T.simulate(5); });
  await p.waitForTimeout(1600); console.log('defeat ->', await st()); await p.screenshot({ path: S + '/f3.png' }); await p.keyboard.press('Enter');
  // 6. training
  await ev(() => { G.party.gold = 5000; for (const c of G.party.members) c.xp = 1200; __T.openBuilding('mh_training'); });
  await p.click('[data-a="train"]'); await p.waitForTimeout(100); console.log('trained', await ev(() => G.party.members.map(c => c.level + '/' + c.skp))); await p.keyboard.press('Escape');
  // 7. save, reload page, continue
  await ev(() => { __T.saveGame(1); }); await p.reload(); await p.waitForTimeout(600); await p.screenshot({ path: S + '/f4.png' });
  await p.click('[data-t="continue"]'); await p.waitForTimeout(600); console.log('continued', await st(), await ev(() => G.party.members.map(c => c.level)));
  // 8. turn-based: enter, verify sim pauses
  await ev(() => { const m = __T.getMap('warren'); __T.enterMap('warren', m.start[0], m.start[1]); __T.closeAllWins(); __T.setTB(true); });
  const t0 = await ev(() => G.time); await p.waitForTimeout(600); const t1 = await ev(() => G.time); console.log('TB time delta while waiting', (t1 - t0).toFixed(2));
  await p.keyboard.down('d'); await p.waitForTimeout(400); await p.keyboard.up('d'); const t2 = await ev(() => G.time); console.log('TB time delta after steps', (t2 - t1).toFixed(2));
  await p.screenshot({ path: S + '/f5.png' });
  console.log('errors', errs); await b.close();
})();
