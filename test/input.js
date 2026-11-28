const { chromium } = require('playwright');
(async () => {
  const S = process.argv[2];
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  p.on('console', m => { if (m.type() === 'error') console.log('ERR', m.text().slice(0, 300)); }); p.on('pageerror', e => console.log('PAGEERR', e.message, (e.stack || '').split('\n').slice(1, 3).join(' | ')));
  await p.goto('file://' + process.cwd() + '/' + (process.env.GAME || 'index.html')); await p.waitForTimeout(500);
  await p.click('[data-t="new"]'); await p.click('[data-c="go"]'); await p.waitForTimeout(300); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
  const pos = () => p.evaluate(() => [G.party.x, G.party.y, __T.WINS.length, G.mode]);
  console.log('start', await pos());
  await p.keyboard.down('s'); await p.waitForTimeout(700); await p.keyboard.up('s'); await p.waitForTimeout(300); console.log('after S', await pos());
  await p.keyboard.down('d'); await p.waitForTimeout(500); await p.keyboard.up('d'); await p.waitForTimeout(300); console.log('after D', await pos());
  await p.keyboard.down('w'); await p.keyboard.down('a'); await p.waitForTimeout(500); await p.keyboard.up('w'); await p.keyboard.up('a'); await p.waitForTimeout(300); console.log('after W+A', await pos());
  // click a tile to the right
  await p.mouse.click(820, 420); await p.waitForTimeout(1500); console.log('after click', await pos());
  await p.screenshot({ path: S + '/i1.png' });
  // walk to the reeve's hall door mat via game path, with real frames
  const door = await p.evaluate(() => { const b = __T.BUILDINGS.mh_hall; __T.walkTo(b.x, b.y); return [b.x, b.y]; });
  await p.waitForTimeout(3500); console.log('door', door, await pos()); await p.screenshot({ path: S + '/i2.png' });
  // click the reeve tab, quest, accept
  const tabs = await p.$$eval('.tabs [data-a="tab"]', els => els.map(e => e.dataset.v)); console.log('tabs', tabs);
  await p.click('.tabs [data-v="npc:reeve"]'); await p.waitForTimeout(200); await p.click('[data-a="offer"]'); await p.waitForTimeout(100); await p.click('[data-a="accept"]'); await p.waitForTimeout(100);
  await p.screenshot({ path: S + '/i3.png' });
  await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); await p.waitForTimeout(200); console.log('closed', await pos(), await p.evaluate(() => JSON.stringify(G.quests)));
  await p.keyboard.press('j'); await p.waitForTimeout(200); await p.screenshot({ path: S + '/i4.png' }); await p.keyboard.press('Escape');
  await p.keyboard.press('m'); await p.waitForTimeout(300); await p.screenshot({ path: S + '/i5.png' }); await p.keyboard.press('Escape');
  await p.keyboard.press('1'); await p.keyboard.press('1'); await p.waitForTimeout(200); await p.click('[data-v="stats"]'); await p.waitForTimeout(100); await p.screenshot({ path: S + '/i6.png' }); await p.keyboard.press('Escape');
  const fps = await p.evaluate(() => new Promise(r => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 1000) requestAnimationFrame(f); else r(n); }; requestAnimationFrame(f); }));
  console.log('fps', fps);
  await b.close();
})();
