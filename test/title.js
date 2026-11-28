const { chromium } = require('playwright');
(async () => {
  const S = process.argv[2];
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  p.on('pageerror', e => console.log('PAGEERR', e.message));
  await p.goto('file://' + process.cwd() + '/' + (process.env.GAME || 'index.html')); await p.waitForTimeout(500);
  await p.click('[data-t="help"]'); await p.waitForTimeout(200); await p.screenshot({ path: S + '/ti1.png' });
  await p.keyboard.press('Escape'); await p.waitForTimeout(100);
  await p.click('[data-t="new"]'); await p.waitForTimeout(100);
  await p.click('[data-c="sel"][data-v="1"]'); await p.click('[data-c="cls"][data-v="druid"]'); await p.click('[data-c="tint"]'); await p.click('[data-c="plus"][data-v="int"]'); await p.click('[data-c="skill"][data-v="water"]');
  await p.fill('#cname', 'Rowanna'); await p.waitForTimeout(100); await p.screenshot({ path: S + '/ti2.png' });
  await p.click('[data-c="go"]'); await p.waitForTimeout(300); await p.keyboard.press('Enter'); await p.waitForTimeout(200);
  console.log(await p.evaluate(() => JSON.stringify(G.party.members.map(c => [c.name, c.cls, Object.keys(c.skills), Object.keys(c.spells), Object.values(c.eq).map(e => e.id), c.stats.int]))));
  await b.close();
})();
