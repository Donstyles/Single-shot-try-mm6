const { chromium } = require('playwright');
(async () => {
  const S = process.argv[2];
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  p.on('console', m => { if (m.type() === 'error') console.log('ERR', m.text().slice(0, 300)); }); p.on('pageerror', e => console.log('PAGEERR', e.message, (e.stack || '').split('\n').slice(1, 3).join(' | ')));
  await p.goto('file://' + process.cwd() + '/' + (process.env.GAME || 'index.html')); await p.waitForTimeout(500);
  await p.click('[data-t="new"]'); await p.click('[data-c="go"]'); await p.waitForTimeout(300); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
  await p.evaluate(() => { { const c = __T.getMap('greenhollow').spawn.find(s => s.k === 'camp'); __T.enterMap('greenhollow', c.x + 3, c.y + 4); } __T.closeAllWins(); });
  await p.waitForTimeout(300);
  await p.keyboard.down('w'); await p.waitForTimeout(450); await p.keyboard.up('w');
  await p.keyboard.down(' ');
  for (let i = 0; i < 6; i++) { await p.waitForTimeout(900); await p.screenshot({ path: S + '/fg' + i + '.png' }); if (i === 2) await p.keyboard.press('q'); }
  await p.keyboard.up(' ');
  console.log(await p.evaluate(() => JSON.stringify({ hp: G.party.members.map(c => c.hp), mons: G.map.mons.filter(m => m.state === 'hunt').map(m => m.id + ':' + Math.round(m.hp)), kills: G.stats.kills, log: (G.logHist || []).slice(-6).map(l => l[0]) })));
  await b.close();
})();
