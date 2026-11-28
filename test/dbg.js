const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  p.on('console', m => console.log('LOG', m.text().slice(0, 500))); p.on('pageerror', e => console.log('PAGEERR', e.message, (e.stack || '').split('\n').slice(1, 4).join(' | ')));
  await p.goto('file://' + process.cwd() + '/' + (process.env.GAME || 'index.html')); await p.waitForTimeout(500);
  await p.click('[data-t="new"]'); await p.click('[data-c="go"]'); await p.waitForTimeout(300); await p.keyboard.press('Enter'); await p.waitForTimeout(200);
  const r = await p.evaluate(process.argv[2]); console.log(typeof r === 'string' ? r : JSON.stringify(r));
  if (process.argv[3]) { await p.waitForTimeout(+(process.argv[4] || 400)); await p.screenshot({ path: process.argv[3] }); }
  await b.close();
})();
