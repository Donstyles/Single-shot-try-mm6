const { chromium } = require('playwright');
(async () => {
  const S = process.argv[2];
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  p.on('console', m => { if (m.type() === 'error') console.log('ERR', m.text().slice(0, 300)); }); p.on('pageerror', e => console.log('PAGEERR', e.message, (e.stack || '').split('\n').slice(1, 3).join(' | ')));
  await p.goto('file://' + process.cwd() + '/' + (process.env.GAME || 'index.html')); await p.waitForTimeout(500);
  await p.click('[data-t="new"]'); await p.click('[data-c="go"]'); await p.waitForTimeout(300); await p.keyboard.press('Enter'); await p.waitForTimeout(600);
  const st = () => p.evaluate(() => [G.party.x, G.party.y, __T.WINS.length ? __T.WINS[__T.WINS.length - 1].head.textContent : '-']);
  const ts = (x, y) => p.evaluate(([x, y]) => __T.tileScreen(x, y), [x, y]);
  // 1. click on the wall of the Reeve's hall (one tile behind its door)
  const hall = await p.evaluate(() => [__T.BUILDINGS.mh_hall.x, __T.BUILDINGS.mh_hall.y]);
  let s = await ts(hall[0], hall[1] - 1); await p.mouse.move(s[0], s[1] - 30); await p.waitForTimeout(150); await p.screenshot({ path: S + '/ms1.png' }); await p.mouse.click(s[0], s[1] - 30); await p.waitForTimeout(2500);
  console.log('click building ->', await st()); await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  // 2. click an NPC
  const npc = await p.evaluate(() => { const o = G.map.objs.find(o => o.npc); return [o.x, o.y, o.npc]; });
  s = await ts(npc[0], npc[1]); await p.mouse.click(s[0], s[1] - 18); await p.waitForTimeout(3000); console.log('click npc', npc[2], '->', await st()); await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  // 3. click the fountain
  const f = await p.evaluate(() => { const m = G.map; for (let i = 0; i < m.p.length; i++) if (m.p[i] === 32) return [i % m.w, (i / m.w) | 0]; });
  await p.evaluate(() => { G.party.members[0].hp = 5; });
  s = await ts(f[0], f[1]); await p.mouse.click(s[0], s[1] - 4); await p.waitForTimeout(2500); console.log('fountain ->', await st(), await p.evaluate(() => G.party.members[0].hp));
  // 4. click a berry bush
  const bush = await p.evaluate(() => { const m = G.map, P_ = G.party; let best = null, bd = 1e9; for (let i = 0; i < m.p.length; i++) if (m.p[i] === 4) { const x = i % m.w, y = (i / m.w) | 0, d = Math.abs(x - P_.x) + Math.abs(y - P_.y); if (d < bd) { bd = d; best = [x, y]; } } return best; });
  await p.evaluate(([x, y]) => { __T.walkTo(x, y, { prop: [x, y] }); }, bush); await p.waitForTimeout(5000);
  console.log('bush ->', await st(), await p.evaluate(() => G.party.members.map(c => c.inv.filter(i => i && i.id === 'herb_red').length)));
  // 5. right-click a monster for info, click to attack from afar (ranger should shoot)
  await p.evaluate(() => { const P_ = G.party; const mo = __T.mkMon('gob1', P_.x + 4, P_.y); G.map.mons.push(mo); __T.rebuildOcc(G.map); window.__mo = mo; });
  await p.waitForTimeout(300); s = await p.evaluate(() => __T.tileScreen(window.__mo.x, window.__mo.y));
  await p.mouse.click(s[0], s[1] - 18, { button: 'right' }); await p.waitForTimeout(300); console.log('inspect ->', await st()); await p.screenshot({ path: S + '/ms2.png' }); await p.keyboard.press('Escape');
  s = await p.evaluate(() => __T.tileScreen(window.__mo.vx, window.__mo.vy)); await p.mouse.click(s[0], s[1] - 18); await p.waitForTimeout(1200);
  console.log('attack ->', await p.evaluate(() => [window.__mo.hp, window.__mo.mhp, G.party.members.map(c => +c.rec.toFixed(1))]));
  await b.close();
})();
