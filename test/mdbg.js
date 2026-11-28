const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  p.on('pageerror', e => console.log('PAGEERR', e.message, (e.stack || '').split('\n').slice(1, 3).join(' | ')));
  await p.goto('file://' + process.cwd() + '/' + (process.env.GAME || 'index.html')); await p.waitForTimeout(500);
  await p.click('[data-t="new"]'); await p.click('[data-c="go"]'); await p.waitForTimeout(300); await p.keyboard.press('Enter'); await p.waitForTimeout(600);
  const hall = await p.evaluate(() => [__T.BUILDINGS.mh_hall.x, __T.BUILDINGS.mh_hall.y]);
  const s = await p.evaluate(([x, y]) => __T.tileScreen(x, y), hall);
  console.log('hall', hall, 'screen', s, await p.evaluate(() => [__T.RN.cx, __T.RN.cy, __T.RN.zoom, G.party.x, G.party.y]));
  await p.mouse.move(s[0], s[1]); await p.waitForTimeout(200);
  console.log('hover', await p.evaluate(() => JSON.stringify([__T.RN.hover, __T.RN.hoverLabel, !!__T.RN.hoverObj])));
  await p.mouse.click(s[0], s[1]); await p.waitForTimeout(200);
  console.log('after click', await p.evaluate(() => JSON.stringify([G.party.path && G.party.path.length, G.party.mv, G.party.x, G.party.y])));
  await p.waitForTimeout(2500); console.log('later', await p.evaluate(() => JSON.stringify([G.party.x, G.party.y, __T.WINS.length])));
  await b.close();
})();
