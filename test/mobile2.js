// Portrait phone and tablet HUD overlap check. node test/mobile2.js <screenshot dir>
const { chromium, devices } = require('playwright');
const S = process.argv[2] || '.';
async function run(name, dev, vp) {
  const b = await chromium.launch();
  const ctx = await b.newContext(Object.assign({}, dev, { defaultBrowserType: undefined }, vp ? { viewport: vp, screen: vp } : {}));
  const p = await ctx.newPage(); let errs = 0;
  p.on('pageerror', e => { errs++; console.log('PAGEERR', e.message); });
  await p.goto('file://' + process.cwd() + '/index.html'); await p.waitForTimeout(600);
  await p.tap('[data-t="new"]'); await p.waitForTimeout(300); await p.tap('[data-c="go"]'); await p.waitForTimeout(400);
  await p.tap('#modal .btn.gold'); await p.waitForTimeout(2800);
  await p.screenshot({ path: S + '/' + name + '_play.png' });
  console.log(name, p.viewportSize(), 'overlaps:', await p.evaluate(() => {
    const ids = ['topleft', 'topright', 'party', 'actions', 'joy']; const r = {}; for (const i of ids) r[i] = document.getElementById(i).getBoundingClientRect(); const out = [];
    for (let a = 0; a < ids.length; a++) for (let b = a + 1; b < ids.length; b++) { const A = r[ids[a]], B = r[ids[b]]; if (A.left < B.right && B.left < A.right && A.top < B.bottom && B.top < A.bottom) out.push(ids[a] + '/' + ids[b]); }
    for (const i of ids) { const A = r[i]; if (A.left < -0.5 || A.top < -0.5 || A.right > innerWidth + 0.5 || A.bottom > innerHeight + 0.5) out.push(i + ' off-screen'); }
    return out.join(', ') || 'none';
  }), 'errors', errs);
  await b.close();
}
(async () => {
  await run('portrait', devices['iPhone 14'], { width: 390, height: 844 });
  await run('tablet', devices['iPad (gen 7) landscape'], null);
  await run('promax', devices['iPhone 14 Pro Max landscape'], { width: 932, height: 430 });
  await run('smallandroid', devices['Galaxy S9+ landscape'], { width: 740, height: 360 });
})();
