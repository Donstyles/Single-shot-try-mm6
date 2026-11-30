// Broad automated checks run inside the page. node test/suite.js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  let errs = 0;
  p.on('console', m => { if (m.type() === 'error') { errs++; console.log('ERR', m.text().slice(0, 400)); } }); p.on('pageerror', e => { errs++; console.log('PAGEERR', e.message, (e.stack || '').split('\n').slice(1, 4).join(' | ')); });
  await p.goto('file://' + process.cwd() + '/' + (process.env.GAME || 'index.html')); await p.waitForTimeout(500);
  await p.click('[data-t="new"]'); await p.click('[data-c="go"]'); await p.waitForTimeout(300); await p.keyboard.press('Enter'); await p.waitForTimeout(200);
  const out = await p.evaluate(() => {
    const T = window.__T; const rep = [];
    const tryIt = (name, f) => { try { const r = f(); if (r) rep.push(name + ': ' + r); } catch (e) { rep.push('EXC ' + name + ': ' + e.message + ' @ ' + (e.stack || '').split('\n')[1]); } };
    // 1. generate every map, check connectivity
    for (const id in T.REGIONS) tryIt('region ' + id, () => {
      const t0 = performance.now(); const m = T.getMap(id); const dt = performance.now() - t0; const msgs = [];
      G.map = m; G.party.trail = []; m.occ.fill(0);
      const tw = T.REGIONS[id].towns[0]; const sx = tw.x, sy = tw.y + 2;
      if (!T.canStand(m, sx, sy)) msgs.push('town start not standable');
      const reach = (x, y, lbl) => { const pth = T.findPath(m, sx, sy, x, y, { max: 20000 }); if (!pth) msgs.push('NO PATH to ' + lbl + ' ' + x + ',' + y); };
      for (const k in m.ev) { const e = m.ev[k]; reach(k % m.w, (k / m.w) | 0, e.type + ':' + e.id); }
      for (const d of ['N', 'S', 'W', 'E']) if (m.open[d]) { const g = m.gates[d]; reach(g[0], g[1], 'gate ' + d); }
      for (const s of m.spawn) if (s.k !== 'mon' && s.k !== 'camp' && s.k !== 'oasis' && s.k !== 'ruin' && s.k !== 'circle') { const pth = T.findPath(m, sx, sy, s.x, s.y, { max: 400000, adjacent: true }); if (!pth) msgs.push('NO PATH to obj ' + s.k + ':' + s.id); }
      if (dt > 400 * Math.max(1, m.w * m.d / 12800)) msgs.push('slow gen ' + Math.round(dt) + 'ms');
      return msgs.join('; ');
    });
    for (const id in T.DUNGEONS) tryIt('dungeon ' + id, () => {
      const m = T.getMap(id); const msgs = []; G.map = m; m.occ.fill(0);
      const [sx, sy] = m.start; let mons = 0, chests = 0;
      for (const s of m.spawn) { if (s.k === 'gate') continue; if (s.k === 'mon') mons++; if (s.k === 'chest') chests++; const pth = T.findPath(m, sx, sy, s.x, s.y, { max: 20000, adjacent: s.k !== 'mon' && s.k !== 'stairs' }); if (!pth) msgs.push('NO PATH to ' + s.k + ':' + (s.id || '') + ' ' + s.x + ',' + s.y); }
      if (!m.spawn.some(s => s.boss)) msgs.push('no boss');
      if (T.DUNGEONS[id].locked) { const gates = m.spawn.filter(s => s.k === 'gate'); if (!gates.length) msgs.push('locked but no gates'); m.occ.fill(0); for (const g of gates) m.occ[g.y * m.w + g.x] = -2; const b = m.spawn.find(s => s.boss); if (T.findPath(m, sx, sy, b.x, b.y, { max: 20000 })) msgs.push('gates bypassable'); const keyChest = m.spawn.find(s => s.key && s.k === 'chest'); if (!keyChest) msgs.push('no key chest'); else if (!T.findPath(m, sx, sy, keyChest.x, keyChest.y, { max: 20000, adjacent: true })) msgs.push('key chest behind gate'); m.occ.fill(0); }
      rep.push('  ' + id + ' ' + m.w + 'x' + m.d + ' rooms ' + m.rooms.length + ' mons ' + mons + ' chests ' + chests);
      return msgs.join('; ');
    });
    // 2. data integrity
    tryIt('data', () => { const msgs = [];
      for (const id in T.DUNGEONS) { const d = T.DUNGEONS[id]; for (const [mid] of d.mons) if (!T.MON[mid]) msgs.push('bad mon ' + mid); if (!T.MON[d.boss]) msgs.push('bad boss ' + d.boss); if (d.guard && !T.MON[d.guard]) msgs.push('bad guard ' + d.guard); for (const it of (d.bossChest || []).concat(d.bossDrop || [])) if (!T.ITEMS[it]) msgs.push('bad item ' + it); if (!d.out) msgs.push('dungeon not placed: ' + id); }
      for (const id in T.REGIONS) { const r = T.REGIONS[id]; for (const [mid] of r.scatter.mons) if (!T.MON[mid]) msgs.push('bad mon ' + mid); for (const f of r.features) if (f.mons) for (const x of f.mons) if (!T.MON[x]) msgs.push('bad camp mon ' + x); for (const t of r.towns) { for (const bid of t.buildings) if (!T.BUILDINGS[bid]) msgs.push('bad bld ' + bid); for (const n of t.npcs || []) if (!T.NPCS[n]) msgs.push('bad npc ' + n); } }
      for (const id in T.BUILDINGS) { const b = T.BUILDINGS[id]; for (const n of b.npcs || []) if (!T.NPCS[n]) msgs.push('bad npc ' + n); for (const r of b.rumors || []) if (!T.RUMORS[r]) msgs.push('bad rumor ' + r); for (const r of b.routes || []) if (!T.TOWN_INFO[r[0]]) msgs.push('bad route ' + r[0]); if (!b.map) msgs.push('building not placed: ' + id); }
      for (const id in T.QUESTS) { const q = T.QUESTS[id]; if (q.giver && !T.NPCS[q.giver]) msgs.push('bad giver ' + id); if (q.turnin && !T.NPCS[q.turnin]) msgs.push('bad turnin ' + id); const n = q.need || {}; if (n.kill && !T.MON[n.kill]) msgs.push('bad kill ' + n.kill); for (const it of (n.items || []).concat(n.item ? [n.item] : []).concat((q.rew || {}).items || [])) if (!T.ITEMS[it]) msgs.push('bad item ' + it + ' in ' + id); if (q.giver && !Object.values(T.BUILDINGS).some(b => (b.npcs || []).includes(q.giver))) msgs.push('giver has no home: ' + q.giver); if (q.turnin && !Object.values(T.BUILDINGS).some(b => (b.npcs || []).includes(q.turnin))) msgs.push('turnin has no home: ' + q.turnin); }
      for (const id in T.NPCS) { const n = T.NPCS[id]; const placed = Object.values(T.BUILDINGS).some(b => (b.npcs || []).includes(id)) || Object.values(T.REGIONS).some(r => r.towns.some(t => (t.npcs || []).includes(id))) || id.startsWith('pris_'); if (!placed) msgs.push('npc unplaced: ' + id); }
      for (const id in T.ITEMS) { const d = T.ITEMS[id]; if (!d.icon) msgs.push('no icon ' + id); else T.iconURL(d.icon); if (d.val == null && d.kind !== 'quest') msgs.push('no val ' + id); }
      for (const id in T.MON) T.charSheet(T.MON[id].tint);
      for (let tl = 1; tl <= 6; tl++) for (let k = 0; k < 300; k++) { const it = T.genItem(tl); if (!T.ITEMS[it.id]) msgs.push('gen bad ' + it.id); T.itemName(it); T.itemLines(it); T.itemValue(it); }
      return msgs.join('; '); });
    return rep.join('\n');
  });
  console.log(out); console.log('errors:', errs);
  await b.close();
})();
