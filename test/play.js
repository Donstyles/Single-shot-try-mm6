// Scripted smoke test: node test/play.js <scenario> [outPrefix]
const { chromium } = require('playwright');
const S = process.env.SHOTS || '/tmp/claude-0/-home-user-Single-shot-try-mm6/4c5e2182-00d9-51e0-bac7-ceb522e708ef/scratchpad';
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: +(process.env.W || 1280), height: +(process.env.H || 720) } });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') { errs.push(m.text()); console.log('ERR', m.text().slice(0, 300)); } }); p.on('pageerror', e => { errs.push(e.message); console.log('PAGEERR', e.message, (e.stack || '').split('\n').slice(0, 4).join(' | ')); });
  await p.goto('file://' + process.cwd() + '/' + (process.env.GAME || 'index.html'));
  await p.waitForTimeout(600);
  const shot = async n => { await p.screenshot({ path: S + '/' + n + '.png' }); };
  const ev = f => p.evaluate(f);
  const sc = process.argv[2] || 'start';
  await shot('t_title');
  await p.click('[data-t="new"]'); await p.waitForTimeout(200); await shot('t_create');
  await p.click('[data-c="go"]'); await p.waitForTimeout(500); await shot('t_intro');
  await p.keyboard.press('Enter'); await p.waitForTimeout(400); await shot('t_play');
  if (sc === 'start') { console.log(await ev(() => JSON.stringify({ mode: G.mode, map: G.map.id, pos: [G.party.x, G.party.y], mons: G.map.mons.length, objs: G.map.objs.length }))); }
  if (process.env.EVAL) { console.log(await p.evaluate(process.env.EVAL)); await p.waitForTimeout(+(process.env.WAIT || 500)); await shot('t_eval'); }
  console.log('errors:', errs.length);
  await b.close();
})();
