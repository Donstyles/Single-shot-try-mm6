// Phone checks: iPhone landscape (with simulated notch and home-indicator insets) and Android landscape.
// node test/mobile.js <screenshot dir>
const { chromium, devices } = require('playwright');
const S = process.argv[2] || '.';
async function run(name, dev, insets, vp0) {
  const b = await chromium.launch();
  const ctx = await b.newContext(Object.assign({}, dev, { defaultBrowserType: undefined }, vp0 ? { viewport: vp0, screen: vp0 } : {}));
  const p = await ctx.newPage(); let errs = 0;
  p.on('console', m => { if (m.type() === 'error' && !/manifest|sw\.js|ERR_FILE_NOT_FOUND/.test(m.text())) { errs++; console.log('ERR', m.text().slice(0, 200)); } });
  p.on('pageerror', e => { errs++; console.log('PAGEERR', e.message); });
  await p.goto('file://' + process.cwd() + '/' + (process.env.GAME || 'index.html')); await p.waitForTimeout(600);
  if (insets) await p.addStyleTag({ content: ':root,body.rot{--sat:' + insets[0] + 'px;--sar:' + insets[1] + 'px;--sab:' + insets[2] + 'px;--sal:' + insets[3] + 'px}' });
  console.log(name, 'rotated to landscape:', await p.evaluate(() => document.body.classList.contains('rot')), 'game box', await p.evaluate(() => [document.getElementById('app').offsetWidth, document.getElementById('app').offsetHeight]));
  const shot = n => p.screenshot({ path: S + '/' + name + '_' + n + '.png' });
  const ev = f => p.evaluate(f);
  const vp = p.viewportSize(); console.log(name, vp, 'touch mode:', await ev(() => document.body.classList.contains('touch')));
  await shot('title');
  await p.tap('[data-t="new"]'); await p.waitForTimeout(300); await shot('create');
  await p.tap('[data-c="go"]'); await p.waitForTimeout(400); await shot('intro');
  await p.tap('#modal .btn.gold'); await p.waitForTimeout(2800); await shot('play');
  console.log('  zoom', await ev(() => __T.RN.zoom), 'logical', await ev(() => [__T.RN.W, __T.RN.H]));
  // overlap check between HUD blocks
  console.log('  overlaps:', await ev(() => { const ids = ['topleft', 'topright', 'party', 'actions', 'joy']; const r = {}; for (const i of ids) r[i] = document.getElementById(i).getBoundingClientRect(); const out = []; for (let a = 0; a < ids.length; a++) for (let b = a + 1; b < ids.length; b++) { const A = r[ids[a]], B = r[ids[b]]; if (A.left < B.right && B.left < A.right && A.top < B.bottom && B.top < A.bottom) out.push(ids[a] + '/' + ids[b]); } const W = innerWidth, H = innerHeight; for (const i of ids) { const A = r[i]; if (A.left < -0.5 || A.top < -0.5 || A.right > W + 0.5 || A.bottom > H + 0.5) out.push(i + ' off-screen'); } return out.join(', ') || 'none'; }));
  // joystick drag via raw touch events
  const j = await ev(() => { const r = document.getElementById('joy').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width / 2]; });
  const cdp = await ctx.newCDPSession(p); const pos0 = await ev(() => [G.party.x, G.party.y]);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: j[0], y: j[1], id: 1 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: j[0] + j[2] * 0.8, y: j[1] + j[2] * 0.1, id: 1 }] });
  await p.waitForTimeout(900);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(300);
  console.log('  joystick moved party', pos0, '->', await ev(() => [G.party.x, G.party.y]));
  // tap to walk, tap a building door
  const hall = await ev(() => __T.tileScreen(__T.BUILDINGS.mh_hall.x, __T.BUILDINGS.mh_hall.y));
  await ev(() => { __T.enterMap('greenhollow', ...(t => [t.x, t.y + 2])(__T.REGIONS.greenhollow.towns[0])); __T.closeAllWins(); for (const mo of G.map.mons) mo.hp = 0; }); await p.waitForTimeout(400);
  const hs = await ev(() => __T.tileScreen(__T.BUILDINGS.mh_hall.x, __T.BUILDINGS.mh_hall.y));
  await p.touchscreen.tap(hs[0], hs[1]); await p.waitForTimeout(2600);
  console.log('  tap door ->', await ev(() => (__T.WINS.length ? __T.WINS[0].head.textContent : 'no window')));
  await shot('building');
  await ev(() => { __T.closeAllWins(); __T.openChar(0, 'inv'); }); await p.waitForTimeout(250); await shot('inventory');
  console.log('  window fits:', await ev(() => { const r = document.querySelector('.win').getBoundingClientRect(); return r.top >= -0.5 && r.bottom <= innerHeight + 0.5 && r.left >= -0.5 && r.right <= innerWidth + 0.5; }));
  await ev(() => { __T.closeAllWins(); __T.openChar(3, 'spells'); }); await p.waitForTimeout(250); await shot('spells');
  // dragging a long list must scroll it (in forced landscape the drag runs along the screen's other axis)
  await ev(() => { __T.closeAllWins(); __T.openBuilding('hs_guild_el'); }); await p.waitForTimeout(250);
  { const rot = await ev(() => document.body.classList.contains('rot')); const r = await ev(() => { const b = document.querySelector('.win .body').getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; });
    const cdp2 = await ctx.newCDPSession(p); await cdp2.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: r[0], y: r[1], id: 5 }] });
    for (let k = 1; k <= 6; k++) await cdp2.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: r[0] + (rot ? 15 * k : 0), y: r[1] - (rot ? 0 : 15 * k), id: 5 }] });
    await cdp2.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(300);
    console.log('  list scrolled by drag:', await ev(() => document.querySelector('.win .body').scrollTop > 20)); }
  await ev(() => { __T.closeAllWins(); __T.openDialog('reeve'); }); await p.waitForTimeout(250); await shot('dialog');
  // a fight: hold the attack button
  await ev(() => { __T.closeAllWins(); const m = __T.getMap('warren'); __T.enterMap('warren', m.start[0], m.start[1]); __T.closeAllWins(); const P_ = G.party; for (const mo of G.map.mons) mo.hp = 0; for (const d of [[2, 0], [2, 1]]) { const g = __T.mkMon('gob1', P_.x + d[0], P_.y + d[1]); g.state = 'hunt'; G.map.mons.push(g); } __T.rebuildOcc(G.map); });
  await p.waitForTimeout(700);
  const ab = await ev(() => { const r = document.getElementById('atkbtn').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: ab[0], y: ab[1], id: 2 }] });
  await p.waitForTimeout(2500); await shot('fight');
  await p.waitForTimeout(3500);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  console.log('  held Attack: goblins left', await ev(() => G.map.mons.filter(m => m.hp > 0).length), 'kills', await ev(() => G.stats.kills));
  console.log('  errors', errs);
  await b.close();
}
(async () => {
  // home-screen (standalone) iPhone 14: the full 844x390 screen with notch and home-indicator insets
  await run('iphone', devices['iPhone 14 landscape'], [0, 47, 21, 47], { width: 844, height: 390 });
  // Android fullscreen: the whole 915x412 screen, no insets
  await run('android', devices['Pixel 7 landscape'], null, { width: 915, height: 412 });
  // small phone: iPhone SE from the home screen
  await run('iphonese', devices['iPhone SE landscape'], [0, 0, 0, 0], { width: 667, height: 375 });
  // phone held upright with rotation lock on: the game must still come out landscape (notch ends up on the left)
  await run('upright', devices['iPhone 14'], [0, 34, 0, 47], { width: 390, height: 844 });
})();
