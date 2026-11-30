// Regression checks for the hard bugs found in playtesting. node test/regress.js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  let errs = 0;
  p.on('console', m => { if (m.type() === 'error') { errs++; console.log('ERR', m.text().slice(0, 300)); } });
  p.on('pageerror', e => { errs++; console.log('PAGEERR', e.message); });
  await p.goto('file://' + process.cwd() + '/' + (process.env.GAME || 'index.html')); await p.waitForTimeout(500);
  await p.click('[data-t="new"]'); await p.click('[data-c="go"]'); await p.waitForTimeout(300); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
  const ev = f => p.evaluate(f);

  // 1. An area caster and an archer in a dark dungeon: shots must land and the game must keep running.
  await ev(() => {
    const T = __T, m = T.getMap('warren'); T.enterMap('warren', m.start[0], m.start[1]); T.closeAllWins();
    for (const mo of G.map.mons) mo.hp = 0;
    for (const c of G.party.members) for (let k = 0; k < 30; k++) T.levelUp(c);
    const P_ = G.party;
    const a = T.mkMon('cult3', P_.x + 2, P_.y); a.state = 'hunt'; G.map.mons.push(a);
    const c = T.mkMon('bandit1', P_.x + 2, P_.y + 1); c.state = 'hunt'; G.map.mons.push(c);
    T.rebuildOcc(G.map); window.__hp0 = P_.members.reduce((s, x) => s + x.hp, 0);
  });
  await p.waitForTimeout(9000);
  console.log('caster and archer:', await ev(() => JSON.stringify({ hpLost: window.__hp0 - G.party.members.reduce((s, c) => s + c.hp, 0), projectilesInFlight: __T.FX.projs.length })));
  const t0 = await ev(() => G.time); await p.waitForTimeout(500);
  console.log('  frame loop alive:', (await ev(() => G.time)) > t0);

  // 2. Turn-based switched on in the middle of that fight must stop the clock.
  await p.keyboard.press('Enter'); await p.waitForTimeout(2500);
  const a = await ev(() => [G.time, __T.tbWaiting()]); await p.waitForTimeout(800); const c = await ev(() => [G.time, __T.tbWaiting()]);
  console.log('turn-based mid-fight: waiting =', a[1], ', clock moved', (c[0] - a[0]).toFixed(2));
  await p.keyboard.press('Enter');

  // 3. A barred gate blocks line of sight.
  console.log('gate:', await ev(() => {
    const T = __T, m = T.getMap('grotto'); T.enterMap('grotto', m.start[0], m.start[1]); T.closeAllWins();
    const g = G.map.objs.find(o => o.k === 'gate'); if (!g) return 'no gate found';
    return G.map.lb[g.y * G.map.w + g.x] === 1 ? 'blocks sight' : 'DOES NOT block sight';
  }));

  // 4. Double-click equips from the pack.
  await ev(() => { const T = __T; T.closeAllWins(); G.party.members[0].inv[3] = T.mkItem('helm0'); T.openChar(0, 'inv'); });
  await p.waitForTimeout(200);
  const slots = await p.$$('.slots .slot'); await slots[3].dblclick(); await p.waitForTimeout(300);
  console.log('double-click equip: helm worn =', await ev(() => !!G.party.members[0].eq.helm), ', pack slot emptied =', await ev(() => !G.party.members[0].inv[3]));
  await p.keyboard.press('Escape');

  // 5. Clicking a tile on the map edge offers travel.
  await ev(() => { const T = __T; T.closeAllWins(); { const g = T.getMap('greenhollow').gates.N; T.enterMap('greenhollow', g[0], g[1] + 3); } T.closeAllWins(); for (const mo of G.map.mons) mo.hp = 0; });
  await p.waitForTimeout(300);
  const s = await ev(() => (g => __T.tileScreen(g[0], g[1]))(G.map.gates.N)); await p.mouse.click(s[0], s[1]); await p.waitForTimeout(1500);
  console.log('edge click: prompt =', await ev(() => (__T.WINS.length ? __T.WINS[0].body.textContent.slice(0, 40) : 'none')));
  await p.keyboard.press('Enter'); await p.waitForTimeout(500);
  console.log('  now in', await ev(() => G.map.id));

  console.log('errors', errs);
  await b.close();
})();
