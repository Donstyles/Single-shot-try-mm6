// The Bell Stair: start the prepared company from the title screen, walk in, and stand on the first causeway.
// node test/stair.js [screenshot dir]
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); let errs = 0;
  p.on('console', m => { if (m.type() === 'error') { errs++; console.log('ERR', m.text().slice(0, 300)); } }); p.on('pageerror', e => { errs++; console.log('PAGEERR', e.message, (e.stack || '').split('\n').slice(1, 3).join(' | ')); });
  await p.goto('file://' + process.cwd() + '/' + (process.env.GAME || 'index.html')); await p.waitForTimeout(500);
  await p.click('[data-t="stair"]'); await p.waitForTimeout(300); if (process.argv[2]) await p.screenshot({ path: process.argv[2] + '/e0b.png' });
  await p.evaluate(() => { const y = [...document.querySelectorAll('.win button')].find(b => /yes|ok|begin|continue/i.test(b.textContent)); y && y.click(); }); await p.waitForTimeout(600);
  if (process.argv[2]) await p.screenshot({ path: process.argv[2] + '/e1.png' });
  console.log(await p.evaluate(() => JSON.stringify([G.mode, G.map && G.map.id, G.party.x, G.party.y, G.party.members.map(c => c.level + ':' + c.hp), Object.keys(G.quests), __T.WINS.length])));
  await p.evaluate(() => __T.closeAllWins()); await p.waitForTimeout(300); if (process.argv[2]) await p.screenshot({ path: process.argv[2] + '/e2.png' });
  // step onto the mat and go in
  await p.evaluate(() => { const d = __T.DUNGEONS.bellstair.door; __T.walkTo(d.x, d.y); }); await p.waitForTimeout(1500);
  await p.evaluate(() => { const y = [...document.querySelectorAll('.win button')].find(b => /yes|ok|enter/i.test(b.textContent)); y && y.click(); }); await p.waitForTimeout(900);
  console.log(await p.evaluate(() => JSON.stringify([G.map.id, G.party.x, G.party.y, __T.RN.zoom])));
  await p.evaluate(() => __T.closeAllWins()); await p.waitForTimeout(9500); if (process.argv[2]) await p.screenshot({ path: process.argv[2] + '/e3.png' });
  console.log('errors', errs); await b.close();
})();
