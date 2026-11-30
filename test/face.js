const { chromium } = require('playwright');
(async () => {
  const S = process.argv[2];
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 640, height: 480 } });
  await p.goto('file://' + process.cwd() + '/' + (process.env.GAME || 'index.html')); await p.waitForTimeout(500);
  await p.click('[data-t="new"]'); await p.click('[data-c="go"]'); await p.waitForTimeout(300); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
  await p.evaluate(() => { __T.enterMap('greenhollow', ...(t => [t.x, t.y + 2])(__T.REGIONS.greenhollow.towns[0])); __T.closeAllWins(); for (const mo of G.map.mons) mo.hp = 0; __T.RN.userZoom = 4; window.dispatchEvent(new Event('resize')); document.getElementById('hud').style.display = 'none'; });
  const dirs = [['d', 's', 'se'], ['a', 's', 'sw'], ['a', 'w', 'nw'], ['d', 'w', 'ne']];
  for (const [k1, k2, n] of dirs) { await p.keyboard.down(k1); await p.keyboard.down(k2); await p.waitForTimeout(420); await p.screenshot({ path: S + '/face_' + n + '.png', clip: { x: 200, y: 140, width: 240, height: 200 } }); await p.keyboard.up(k1); await p.keyboard.up(k2); await p.waitForTimeout(250); }
  await b.close();
})();
