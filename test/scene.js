// node test/scene.js "<setup js>" out.png waitMs ["<second js>" out2.png waitMs]...
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: +(process.env.W || 1280), height: +(process.env.H || 720) } });
  p.on('console', m => { if (m.type() === 'error') console.log('ERR', m.text().slice(0, 300)); }); p.on('pageerror', e => console.log('PAGEERR', e.message, (e.stack || '').split('\n').slice(1, 3).join(' | ')));
  await p.goto('file://' + process.cwd() + '/' + (process.env.GAME || 'index.html')); await p.waitForTimeout(500);
  await p.click('[data-t="new"]'); await p.click('[data-c="go"]'); await p.waitForTimeout(300); await p.keyboard.press('Enter'); await p.waitForTimeout(200);
  const a = process.argv.slice(2);
  for (let i = 0; i + 2 < a.length + 1; i += 3) { const r = await p.evaluate(a[i]); if (r !== undefined && r !== null) console.log(typeof r === 'string' ? r : JSON.stringify(r)); await p.waitForTimeout(+(a[i + 2] || 400)); if (a[i + 1] && a[i + 1] !== '-') await p.screenshot({ path: a[i + 1] }); }
  await b.close();
})();
