// Headless bot: drives the sim directly for speed. node test/bot.js <dungeon|region> [level] [seconds]
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  let errs = 0;
  p.on('console', m => { if (m.type() === 'error') { errs++; console.log('ERR', m.text().slice(0, 400)); } }); p.on('pageerror', e => { errs++; console.log('PAGEERR', e.message, (e.stack || '').split('\n').slice(1, 4).join(' | ')); });
  await p.goto('file://' + process.cwd() + '/' + (process.env.GAME || 'index.html')); await p.waitForTimeout(500);
  await p.click('[data-t="new"]'); await p.click('[data-c="go"]'); await p.waitForTimeout(300); await p.keyboard.press('Enter'); await p.waitForTimeout(200);
  const [map, lvl, secs] = [process.argv[2] || 'warren', +(process.argv[3] || 1), +(process.argv[4] || 240)];
  const out = await p.evaluate(([map, lvl, secs]) => {
    const T = __T, P_ = G.party; const rep = [];
    // gear the party up to roughly the given level
    for (const ch of P_.members) { while (ch.level < lvl) { T.levelUp(ch); } ch.xp = 500 * ch.level * (ch.level - 1); for (const k in ch.skills) { ch.skills[k].l = Math.max(1, Math.min(10, Math.floor(lvl / 2.5) + 1)); if (lvl >= 8) ch.skills[k].m = Math.min(T.skillCap(ch.cls, k), lvl >= 20 ? 3 : 2); } ch.skp = 0;
      const tier = Math.min(5, Math.floor(lvl / 7)); for (const s in ch.eq) { const d = T.ITEMS[ch.eq[s].id]; const base = ch.eq[s].id.replace(/\d$/, ''); if (T.ITEMS[base + tier]) ch.eq[s] = T.mkItem(base + tier); }
      if (lvl >= 12) for (const sl of ['helm', 'boots', 'gloves', 'cloak']) ch.eq[sl] = T.mkItem(sl + tier);
      for (const s of T.SPELL_LIST) if (ch.skills[s.school] && s.lv <= (lvl >= 20 ? 8 : lvl >= 8 ? 6 : 3) + 1 && s.school !== 'light' && s.school !== 'dark') ch.spells[s.id] = 1;
      ch._mods = null; ch.hp = T.maxHP(ch); ch.sp = T.maxSP(ch); }
    const m0 = T.getMap(map); const st = T.REGIONS[map] ? [T.REGIONS[map].towns[0].x, T.REGIONS[map].towns[0].y + 2] : m0.start;
    T.enterMap(map, st[0], st[1], { noSave: 1, quiet: 1 }); T.closeAllWins();
    const m = G.map; const total = m.mons.length; let t = 0, steps = 0, defeats = 0, casts = 0, stuck = 0, lastPos = '';
    const dt = 0.05; const heal = () => { const cl = P_.members.findIndex(c => c.spells.mend && c.sp >= 2 && c.rec <= 0 && c.hp > 0); if (cl < 0) return; const w = P_.members.findIndex(c => c.hp > 0 && c.hp < T.maxHP(c) * 0.5); if (w >= 0) { T.castSpell(cl, P_.members[cl].spells.restore && P_.members[cl].sp >= 8 ? 'restore' : 'mend', { ally: w }); casts++; } };
    while (t < secs) {
      t += dt; if (G.mode !== 'play') { defeats++; break; }
      if (T.WINS.length) T.closeAllWins();
      const hunt = m.mons.filter(o => o.hp > 0 && o.state === 'hunt');
      if (hunt.length) {
        heal();
        // casters use quick spells, others attack
        for (let i = 0; i < 4; i++) { const ch = P_.members[i]; if (ch.rec > 0 || ch.hp <= 0) continue; P_.sel = i; if (ch.quick && ch.sp >= T.SPELLS[ch.quick].cost + 4 && Math.random() < 0.6) { if (T.castSpell(i, ch.quick) === true) casts++; } else T.partyAttack(null); }
        if (!P_.mv && !P_.path) { const tgt = hunt.sort((a, b) => Math.hypot(a.x - P_.x, a.y - P_.y) - Math.hypot(b.x - P_.x, b.y - P_.y))[0]; if (!hunt.some(o => Math.max(Math.abs(o.x - P_.x), Math.abs(o.y - P_.y)) <= 1)) T.walkTo(tgt.x, tgt.y, { mon: tgt }); }
        const cl = P_.members.findIndex(c => c.spells.curepoison && c.sp >= 4 && c.rec <= 0 && c.hp > 0); const sick = P_.members.findIndex(c => c.cond.poison && c.hp > 0 && c.hp < T.maxHP(c) * 0.6); if (cl >= 0 && sick >= 0) T.castSpell(cl, 'curepoison', { ally: sick });
      } else if (!P_.mv && (!P_.path || !P_.path.length)) {
        // rest if hurt, else walk to the nearest living monster or unopened chest
        if (P_.members.some(c => c.hp < T.maxHP(c) * 0.75 || (T.maxSP(c) && c.sp < T.maxSP(c) * 0.5) || c.cond.uncon)) { P_.food = 10; T.restParty(8); for (const c of P_.members) { delete c.cond.curse; delete c.cond.disease; } }
        const alive = m.mons.filter(o => o.hp > 0); if (!alive.length) break;
        const tgt = alive.sort((a, b) => Math.hypot(a.x - P_.x, a.y - P_.y) - Math.hypot(b.x - P_.x, b.y - P_.y))[stuck % alive.length];
        if (!T.walkTo(tgt.x, tgt.y, { mon: tgt })) { stuck++; const gt = m.objs.find(o => o.k === 'gate' && !o.gone); if (gt) { T.giveItem(T.mkItem(gt.key)); T.walkTo(gt.x, gt.y, { o: gt }); } }
        const key = P_.x + ',' + P_.y; if (key === lastPos) stuck++; lastPos = key;
        const g = m.objs.find(o => o.k === 'gate' && !o.gone && Math.max(Math.abs(o.x - P_.x), Math.abs(o.y - P_.y)) <= 1); if (g) { T.giveItem(T.mkItem(g.key)); T.interact(g); }
        if (stuck > 400) { rep.push('bot stuck at ' + key + ' heading for ' + tgt.id + ' ' + tgt.x + ',' + tgt.y); break; }
      }
      T.simulate(dt); T.animTick(dt);
      if (P_.path && !P_.mv) { const n = P_.path[0]; if (n && m.occ[n[1] * m.w + n[0]] > 0) P_.path = null; else if (n) { if (T.partyStep(n[0] - P_.x, n[1] - P_.y)) { P_.path.shift(); steps++; } else P_.path = null; } }
    }
    const left = m.mons.filter(o => o.hp > 0).length;
    rep.push(map + ' L' + lvl + ': t=' + Math.round(t) + 's kills ' + (total - left) + '/' + total + ' steps ' + steps + ' casts ' + casts + ' mode ' + G.mode + ' gold ' + P_.gold + ' | ' + P_.members.map(c => c.name[0] + ':' + c.hp + '/' + T.maxHP(c) + ' L' + c.level + ' xp' + c.xp + (Object.keys(c.cond).length ? ' [' + Object.keys(c.cond) + ']' : '')).join(' ') + ' boss ' + (T.DUNGEONS[map] ? !!G.flags['kill_' + T.DUNGEONS[map].boss] : '-'));
    return rep.join('\n');
  }, [map, lvl, secs]);
  console.log(out); if (errs) console.log('errors:', errs);
  await b.close();
})();
