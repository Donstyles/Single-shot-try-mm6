// usage: node test/shot.js <hash> <out.png> [w h]
const { chromium } = require('playwright');
(async () => {
  const [hash, out, w, h] = process.argv.slice(2);
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: +(w || 1280), height: +(h || 720) } });
  p.on('console', m => { if (m.type() === 'error') console.log('ERR', m.text()); }); p.on('pageerror', e => console.log('PAGEERR', e.message));
  await p.goto('file://' + process.cwd() + '/index.html#' + (hash || ''));
  await p.waitForTimeout(900);
  await p.screenshot({ path: out });
  await b.close();
})();
