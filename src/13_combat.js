// ===== Combat: party attacks, monster AI, projectiles, spells =====
function monVisible(mo) {
  const P_ = G.party, m = G.map; if (mo.hp <= 0) return false;
  if (cheb(mo.x, mo.y, P_.x, P_.y) > 11) return false;
  if (!m.outdoor && !m.vis[mo.y * m.w + mo.x]) return false;
  return los(m, P_.x, P_.y, mo.x, mo.y);
}
function inMelee(mo) { const m = G.map; for (const t of G.party.trail) if (cheb(mo.x, mo.y, t.x, t.y) <= 1 && Math.abs(m.h[mo.y * m.w + mo.x] - m.h[t.y * m.w + t.x]) <= 2) return true; return false; }
function nearestTarget() {
  const P_ = G.party; if (G.target && G.target.hp > 0 && monVisible(G.target)) return G.target;
  let best = null, bd = 1e9; for (const mo of G.map.mons) { if (!monVisible(mo)) continue; const d = dist(mo.x, mo.y, P_.x, P_.y) - (mo.state === 'hunt' ? 0.5 : 0); if (d < bd) { bd = d; best = mo; } }
  return best;
}
function readyOrder() { const P_ = G.party, o = [P_.sel]; for (let i = 0; i < 4; i++) if (i !== P_.sel) o.push(i); return o.filter(i => P_.members[i] && canAct(P_.members[i]) && P_.members[i].rec <= 0); }
function selectNextReady() { const P_ = G.party; const o = readyOrder(); if (o.length && o[0] !== P_.sel) { P_.sel = o[0]; } }
function aimVec(v, tx, ty) { const dx = tx - v.x, dy = ty - v.y; let sx = (dx - dy) * 2, sy = (dx + dy); const l = Math.hypot(sx, sy) || 1; return [sx / l, sy / l]; }
let lastFarMsg = 0;
function nearestMelee(pref) {
  if (pref && pref.hp > 0 && inMelee(pref)) return pref;
  let best = null, bd = 1e9; const P_ = G.party;
  for (const mo of G.map.mons) { if (mo.hp <= 0 || mo.state !== 'hunt' && !inMelee(mo)) continue; if (!inMelee(mo)) continue; const d = dist(mo.x, mo.y, P_.x, P_.y); if (d < bd) { bd = d; best = mo; } }
  return best;
}
function partyAttack(mo, fromClick) {
  const P_ = G.party;
  if (!mo && G.target && (G.target.hp <= 0 || !monVisible(G.target))) G.target = null;
  mo = mo || nearestTarget();
  const adj = nearestMelee(mo);
  if ((!mo || mo.hp <= 0) && !adj) { if (RN.time - lastFarMsg > 1.5) { lastFarMsg = RN.time; log('No enemy in sight.', 'dim'); } return false; }
  if (!mo || mo.hp <= 0) mo = adj;
  G.target = mo;
  const vis = monVisible(mo);
  for (const i of readyOrder()) {
    const ch = P_.members[i]; const bow = weaponOf(ch, true), blade = weaponOf(ch, false);
    // swing at whatever is in reach (preferring the chosen target); otherwise shoot the target
    if (adj && !ch.cond.fear && (blade || !bow)) { doMelee(i, adj); return true; }
    if (vis && bow) { doRanged(i, mo); return true; }
    if (adj && bow && monVisible(adj)) { doRanged(i, adj); return true; }
  }
  if (!adj && readyOrder().length) {
    if (fromClick) walkTo(mo.x, mo.y, { mon: mo });
    else if (RN.time - lastFarMsg > 2.5) { lastFarMsg = RN.time; log('Out of reach. Close in, or ready a bow.', 'dim'); }
  }
  return false;
}
function hitRoll(atk, ac) { return Math.random() < (20 + 2 * atk) / (30 + 2 * atk + ac); }
function heroStrike(i, mo, ranged) {
  const P_ = G.party, ch = P_.members[i], md = MON[mo.id];
  const spec = damageSpec(ch, ranged), it = spec.it;
  if (ch.cond.curse && chance(35)) { addFloat(mo.vx, mo.vy, tileH(G.map, mo.vx, mo.vy) + 1, 'cursed', '#8e478c'); return; }
  let ac = md.ac; if (mo.sleep > 0 || mo.para > 0 || mo.stone > 0) ac = 0;
  if (!hitRoll(attackBonus(ch, ranged), ac)) { addFloat(mo.vx, mo.vy, tileH(G.map, mo.vx, mo.vy) + 1, 'miss', '#a0938e'); sfx('miss'); return; }
  let dmg = dice(spec.dice) + spec.bonus; const d = it ? ITEMS[it.id] : null;
  if (ch.cond.weak) dmg = Math.ceil(dmg / 2);
  let crit = false;
  if (d && d.skill === 'dagger' && skm(ch, 'dagger') >= 3 && chance(sk(ch, 'dagger') * 2)) { dmg *= 3; crit = true; }
  if (chance(Math.max(0, statBonus(effStat(ch, 'lck'))))) { dmg = Math.round(dmg * 1.5); crit = true; }
  const special = it ? (it.e || d.wspec) : null, sp = it ? (it.e ? it.p : d.wp) : 0;
  if (special === 'dawn' && md.undead) dmg *= 2;
  dmg = Math.max(1, dmg);
  const dealt = damageMonster(mo, dmg, 'phys', crit);
  if (!ranged && mo.hp > 0 && G.map.tall) { shove(mo, crit ? 100 : 20); if (mo.hp <= 0) return; }
  if (mo.hp > 0 && special && ENCH[special].elem) damageMonster(mo, roll(1, 3 + (sp >> 1)), ENCH[special].elem);
  if (mo.hp > 0 && G.buffs.kindle) damageMonster(mo, roll(1, 4 + Math.floor(G.buffs.kindle.pow / 2)), 'fire');
  if (special === 'venom' && mo.hp > 0) { mo.poison = 8; mo.poisonP = 1 + Math.floor(sp / 3); }
  if (special === 'vamp') healChar(ch, Math.ceil(dealt * 0.2));
  if (d && (d.skill === 'mace' || d.skill === 'staff') && skm(ch, d.skill) >= 3 && chance(sk(ch, d.skill) * 1.5 + 5) && mo.hp > 0) { mo.para = md.boss ? 0.6 : 2; addFloat(mo.vx, mo.vy, tileH(G.map, mo.vx, mo.vy) + 2, 'stunned', '#fff275'); }
  if (!ranged && d && d.skill === 'axe' && skm(ch, 'axe') >= 3) { const o = G.map.mons.find(x => x !== mo && x.hp > 0 && cheb(x.x, x.y, mo.x, mo.y) <= 1 && inMelee(x)); if (o) damageMonster(o, Math.ceil(dmg / 2), 'phys'); }
  sfx(ranged ? 'arrowhit' : 'hit');
}
function doMelee(i, mo) {
  const P_ = G.party, ch = P_.members[i], v = P_.vis[i];
  const a = aimVec(v, mo.x, mo.y); v.atk = 0.28; v.adx = a[0]; v.ady = a[1]; v.ranged = false; v.face = facingFrom(mo.x - v.x, mo.y - v.y, v.face);
  { const w = weaponOf(ch, false), d = w && ITEMS[w.id]; heroAct(v, !d ? 'punch' : d.skill === 'spear' ? 'thrust' : 'swing', mo); }
  sfx('swing'); heroStrike(i, mo, false);
  ch.rec = recoveryTime(ch, false); selectNextReady();
}
function doRanged(i, mo) {
  const P_ = G.party, ch = P_.members[i], v = P_.vis[i];
  const a = aimVec(v, mo.x, mo.y); v.atk = 0.28; v.adx = a[0]; v.ady = a[1]; v.ranged = true; v.face = facingFrom(mo.x - v.x, mo.y - v.y, v.face);
  heroAct(v, 'bow', mo);
  const shots = skm(ch, 'bow') >= 3 ? 2 : 1;
  for (let k = 0; k < shots; k++) launch({ x: v.x, y: v.y, mon: mo, col: '#e8e0d0', col2: '#946d39', speed: 16, delay: k * 0.12, onHit: () => { if (mo.hp > 0) heroStrike(i, mo, true); } });
  sfx('bow'); ch.rec = recoveryTime(ch, true); selectNextReady();
}
// ---- projectiles ----
function launch(p) {
  const m = G.map; p.sx = p.x; p.sy = p.y; p.z0 = tileH(m, p.x, p.y) + 1 + (p.high || 0); p.t = -(p.delay || 0);
  const hv = p.hero != null ? G.party.vis[p.hero] : null;
  const tx = p.mon ? p.mon.vx : hv ? hv.x : p.tx, ty = p.mon ? p.mon.vy : hv ? hv.y : p.ty; const dd = dist(p.x, p.y, tx, ty); p.dur = Math.max(0.08, (isFinite(dd) ? dd : 1) / (p.speed || 12)); p.k = 0; p.z = p.z0; p.dx = 0; p.dy = 0;
  FX.projs.push(p);
}
function updateProjectiles(dt) {
  const m = G.map;
  for (const p of FX.projs) {
    p.t += dt; if (p.t < 0) continue; const k = Math.min(1, p.t / p.dur); p.k = k;
    let tx, ty; if (p.mon) { tx = p.mon.vx; ty = p.mon.vy; } else if (p.hero != null) { const v = G.party.vis[p.hero]; tx = v.x; ty = v.y; } else { tx = p.tx; ty = p.ty; }
    const nx = lerp(p.sx, tx, k), ny = lerp(p.sy, ty, k);
    const a = aimVec({ x: p.x, y: p.y }, nx, ny); if (nx !== p.x || ny !== p.y) { p.dx = a[0]; p.dy = a[1]; }
    p.x = nx; p.y = ny; p.z = lerp(p.z0, tileH(m, tx, ty) + 1, k);
    if (p.trail && Math.random() < 0.7) FX.parts.push({ x: wpx(p.x, p.y), y: wpy(p.x, p.y, p.z) - 14, vx: (Math.random() - 0.5) * 20, vy: (Math.random() - 0.5) * 20, g: 0, life: 0.3, t: 0, col: p.trail, s: 2 });
    if (k >= 1 || !isFinite(p.x) || !isFinite(p.y) || p.t > 6) { p.done = true; if (p.onHit && isFinite(tx)) p.onHit(tx, ty); }
  }
  FX.projs = FX.projs.filter(p => !p.done);
}
// ---- monsters taking damage ----
function damageMonster(mo, dmg, el, crit) {
  const md = MON[mo.id], m = G.map; if (mo.hp <= 0) return 0;
  const z = tileH(m, mo.vx, mo.vy) + (md.scale > 1 ? 3 : 1);
  let res = md.res[el] || 0; if (el === 'light' && md.undead) res = -100;
  if (res >= 200) { addFloat(mo.vx, mo.vy, z, 'immune', '#a0938e'); return 0; }
  dmg = dmg * (1 - res / 100); if (mo.hex > 0) dmg *= 1.5;
  if (G.opts.diff === 0) dmg *= 1.25;
  dmg = Math.max(1, Math.round(dmg));
  mo.hp -= dmg; mo.flash = 0.12; mo.sleep = 0; if (G.buffs.unseen && !THRALL.on) endUnseen();
  if (mo.state !== 'hunt') { mo.state = 'hunt'; mo.alertT = 0.8; }
  addFloat(mo.vx, mo.vy, z, (crit ? '★' : '') + dmg, ELEM_COL[el] || '#fff', crit);
  addParts(mo.vx, mo.vy, z - 1, 4 + Math.min(8, dmg >> 2), el === 'phys' ? ['#e6482e', '#a93b3b'] : ELEM_COL[el], { sp: 26 });
  if (mo.hp <= 0) killMonster(mo);
  return dmg;
}
// On the Bell Stair a heavy blow drives a foe back a pace. If there is only air behind it, it falls.
function shove(mo, pct) {
  const m = G.map, md = MON[mo.id], P_ = G.party; if (md.boss || md.fly || !chance(pct)) return;
  const dx = sign(mo.x - P_.x), dy = sign(mo.y - P_.y); if (!dx && !dy) return;
  const h = m.h[mo.y * m.w + mo.x], cand = [[dx, dy]]; if (dx && dy) cand.push([dx, 0], [0, dy]); else if (dx) cand.push([dx, 1], [dx, -1]); else cand.push([1, dy], [-1, dy]);
  const drop = (x, y) => { if (!inMap(m, x, y)) return true; const i = y * m.w + x; return !m.t[i] || (!m.s[i] && m.h[i] <= h - 3); };
  for (const [cx, cy] of cand) if (drop(mo.x + cx, mo.y + cy)) { mo.fell = [cx, cy]; addFloat(mo.vx, mo.vy, tileH(m, mo.vx, mo.vy) + 2, 'falls', '#cfc6b8', 1); log(md.name + ' is driven over the edge.', 'kill'); killMonster(mo); mo.dieT = 0.9; sfx('fall'); return; }
  const nx = mo.x + dx, ny = mo.y + dy; if (monFreeStep(m, mo, nx, ny, false)) { monStep(mo, nx, ny); mo.para = Math.max(mo.para || 0, 0.5); }
}
function killMonster(mo) {
  const md = MON[mo.id], m = G.map, P_ = G.party;
  mo.hp = 0; mo.dieT = 0.4; if (m.occ[mo.y * m.w + mo.x] > 0) m.occ[mo.y * m.w + mo.x] = 0;
  if (G.target === mo) G.target = null;
  if (md.watch) watchFell(mo);
  giveXP(md.xp);
  let gold = md.gold[1] ? rndr(md.gold[0], md.gold[1]) : 0; if (md.boss) gold *= 8;
  const items = [];
  const per = bestSkill('perception').v;
  if (chance(md.drop + per)) items.push(genItem(md.tl));
  if (md.boss) { items.push(genItem(md.tl + 1)); const dd = DUNGEONS[m.id]; if (dd && dd.boss === mo.id) for (const id of dd.bossDrop || []) items.push(mkItem(id)); }
  const cut = gold ? findGold(gold) : 0;
  log(md.name + ' dies.' + (gold ? ' +' + gold + ' gold' + cutNote(cut) : '') + ' +' + md.xp + ' xp', md.boss ? 'quest' : 'kill');
  if (items.length) dropLoot(mo.x, mo.y, items, 0);
  addParts(mo.vx, mo.vy, tileH(m, mo.vx, mo.vy), md.boss ? 40 : 12, ['#cfc6b8', '#7d7071', '#e6482e'], { sp: 35, life: 0.7 });
  sfx(md.boss ? 'bossdie' : 'die'); if (md.boss) { RN.shake = 5; RN.flash = 0.5; RN.flashCol = '#fff'; }
  onKill(mo); checkAutoQuests();
  if (mo.id === 'boss_bellkeeper') setTimeout(() => msgBox('The bell is still', 'The Bellkeeper lowers his hands. For a moment he looks at them, as a man does who has finished a long day’s work, and then he is gone.<br><br>The bell swings once more and comes to rest. Below you the stair is silent, all the way down.<br><br>Return to <b>Bellwarden Oswin</b> in Highspire.'), 800);
  if (mo.id === 'boss_malgrim') setTimeout(() => msgBox('The Hollow King falls', 'Malgrim’s crown of ash crumbles. Across the realm, the dead lie down and the fires sink back under the earth.<br><br>Return to <b>Regent Maelis</b> in Highspire.'), 800);
}
// ---- monster AI ----
function monStep(mo, nx, ny) {
  const m = G.map; m.occ[mo.y * m.w + mo.x] = 0; mo.mv = { fx: mo.x, fy: mo.y, t: 0 }; mo.face = facingFrom(nx - mo.x, ny - mo.y, mo.face);
  mo.x = nx; mo.y = ny; m.occ[ny * m.w + nx] = m.mons.indexOf(mo) + 1;
}
function monFreeStep(m, mo, nx, ny, fly) { return inMap(m, nx, ny) && !m.occ[ny * m.w + nx] && !(m.safe && m.safe[ny * m.w + nx] && !MON[mo.id].watch) && (fly ? (m.t[ny * m.w + nx] && !m.s[ny * m.w + nx] && !(m.p[ny * m.w + nx] && PROPDEF[m.p[ny * m.w + nx]].tall)) : stepOK(m, mo.x, mo.y, nx, ny)); }
function updateMonsters(dt) {
  const m = G.map, P_ = G.party, w = m.w;
  for (let idx = 0; idx < m.mons.length; idx++) {
    const mo = m.mons[idx]; const md = MON[mo.id];
    if (mo.dieT || mo.gone || mo.hp <= 0) continue;
    if (mo.hex > 0) mo.hex -= dt; if (mo.fear > 0) mo.fear -= dt;
    if (mo.poison > 0) { mo.poison -= dt; mo.pt = (mo.pt || 0) + dt; if (mo.pt >= 1) { mo.pt = 0; damageMonster(mo, mo.poisonP || 1, mo.dotEl || 'poison'); if (mo.hp <= 0) continue; } }
    if (mo.shrink > 0) mo.shrink -= dt;
    if (mo.stone > 0) { mo.stone -= dt; continue; } if (mo.para > 0) { mo.para -= dt; continue; } if (mo.sleep > 0) { mo.sleep -= dt; continue; }
    let sdt = dt; if (mo.slow > 0) { mo.slow -= dt; sdt *= 0.5; }
    if (mo.rec > 0) mo.rec -= sdt;
    if (mo.mv) { mo.mv.t += sdt * md.spd; const k = Math.min(1, mo.mv.t); mo.vx = lerp(mo.mv.fx, mo.x, k); mo.vy = lerp(mo.mv.fy, mo.y, k); if (k >= 1) mo.mv = null; else continue; }
    if (mo.charm > 0) { mo.charm -= dt; if (mo.charm <= 0) { mo.state = 'hunt'; mo.alertT = 0.8; } else { thrallAct(mo, md); continue; } }
    const dP = cheb(mo.x, mo.y, P_.x, P_.y);
    if (dP > 30) continue;
    if (m.safe && m.safe[P_.y * w + P_.x] && !md.watch) { if (mo.state === 'hunt' && !inMelee(mo)) { mo.state = 'idle'; mo.home = [mo.x, mo.y]; } if (mo.state === 'idle') { continue; } }
    // on the stair, foes that must walk to reach you only stir once there is a way to you; archers and the winged need none
    const afar = m.tall && !md.ranged && !md.cast && !md.fly && !md.boss && FLOW[mo.y * w + mo.x] < 0;
    if (mo.state === 'idle') {
      if (!afar && dP <= md.sight && !(G.buffs.unseen && dP > 1) && (m.outdoor ? los(m, mo.x, mo.y, P_.x, P_.y) || dP <= 4 : (m.vis[mo.y * w + mo.x] && los(m, mo.x, mo.y, P_.x, P_.y)))) {
        mo.state = 'hunt'; mo.alertT = 0.8; if (dP <= 9) sfx('alert');
        if (md.boss && !mo.intro) { mo.intro = 1; banner(md.name, 'Level ' + md.lvl + ' \u00b7 ' + (md.undead ? 'undead lord' : 'great foe')); sfx('bossdie'); RN.shake = 2; }
        hint('fight', IS_TOUCH ? 'Enemies! Hold <b>Attack</b> to fight with whoever is ready, tap <b>Quick</b> for a quick spell. <b>Turns</b> stops the clock for turn-based fighting.' : 'Enemies! Hold <kbd>Space</kbd> (or <kbd>F</kbd>) to attack with whoever is ready, <kbd>Q</kbd> for a quick spell. <kbd>Enter</kbd> stops the clock for turn-based fighting.');
        for (const o of m.mons) if (o !== mo && o.hp > 0 && o.state === 'idle' && cheb(o.x, o.y, mo.x, mo.y) <= 4 && (!m.tall || Math.abs(m.h[o.y * w + o.x] - m.h[mo.y * w + mo.x]) <= 3)) { o.state = 'hunt'; o.alertT = 0.8; }
      } else {
        mo.wt -= dt; if (mo.wt <= 0) { mo.wt = 2 + Math.random() * 5; const d = DIRS8[rnd(8)], nx = mo.x + d[0], ny = mo.y + d[1]; if (cheb(nx, ny, mo.home[0], mo.home[1]) <= 4 && monFreeStep(m, mo, nx, ny, md.fly) && !m.ev[ny * w + nx]) monStep(mo, nx, ny); }
        continue;
      }
    }
    // hunting
    if (md.boss && !mo.enraged && mo.hp < md.hp * 0.5) {
      mo.enraged = 1; mo.rec = 0; mo.para = 0; mo.sleep = 0; log(md.name + ' roars in fury!', 'bad'); banner(md.name, 'Enraged'); sfx('bossdie'); RN.shake = 3; addRing(mo.x, mo.y, tileH(m, mo.x, mo.y), '#e6482e', 2.5);
      const dd = DUNGEONS[m.id], gid = dd && (dd.guard || dd.mons[0][0]); let n = 0; const want = md.lvl < 8 ? 0 : md.lvl < 20 ? 1 : 2;
      if (gid) for (let d = 0; d < 8 && n < want; d++) { const nx = mo.x + DIRS8[d][0] * 2, ny = mo.y + DIRS8[d][1] * 2; if (inMap(m, nx, ny) && canStand(m, nx, ny) && !m.occ[ny * w + nx]) { const g = mkMon(gid, nx, ny); g.state = 'hunt'; g.alertT = 0.8; m.mons.push(g); m.occ[ny * w + nx] = m.mons.length; addParts(nx, ny, tileH(m, nx, ny), 12, '#8e478c', { sp: 30 }); n++; } }
      if (n) log('Reinforcements answer the call!', 'bad');
    }
    if ((dP > md.sight * 2.4 && !md.boss) || afar) { mo.state = 'idle'; mo.home = [mo.x, mo.y]; continue; }
    const fleeing = mo.fear > 0 || (md.flee && mo.hp < md.hp * md.flee && !md.boss);
    const melee = inMelee(mo);
    const seeP = dP <= 11 && los(m, mo.x, mo.y, P_.x, P_.y);
    if (fleeing) {
      // step away
      let best = null, bd = FLOW[mo.y * w + mo.x]; if (bd < 0) bd = dP;
      for (let d = 0; d < 8; d++) { const nx = mo.x + DIRS8[d][0], ny = mo.y + DIRS8[d][1]; if (!monFreeStep(m, mo, nx, ny, md.fly)) continue; let v = FLOW[ny * w + nx]; if (v < 0) v = cheb(nx, ny, P_.x, P_.y); if (v > bd) { bd = v; best = [nx, ny]; } }
      if (best) { monStep(mo, best[0], best[1]); continue; }
      if (mo.fear > 0 && !melee) continue;
    }
    const rg = md.ranged || md.cast;
    if (rg && seeP && dP <= rg.range && mo.rec <= 0 && (!melee || (md.cast && chance(md.cast.ch)) || md.ranged)) {
      if (md.cast && (!md.ranged) && !chance(md.cast.ch) && melee) { /* fallthrough to melee */ }
      else { monShoot(mo, md); continue; }
    }
    if (melee) { if (mo.rec <= 0) monMelee(mo, md); continue; }
    if (rg && seeP && dP <= rg.range) { // hold position / kite
      if (md.keep && dP < md.keep && mo.rec > 0.4) { let best = null, bd = dP; for (let d = 0; d < 8; d++) { const nx = mo.x + DIRS8[d][0], ny = mo.y + DIRS8[d][1]; if (!monFreeStep(m, mo, nx, ny, md.fly)) continue; const v = cheb(nx, ny, P_.x, P_.y); if (v > bd && los(m, nx, ny, P_.x, P_.y)) { bd = v; best = [nx, ny]; } } if (best) monStep(mo, best[0], best[1]); }
      continue;
    }
    // approach
    let best = null, bd = 1e9;
    if (md.fly) { for (let d = 0; d < 8; d++) { const nx = mo.x + DIRS8[d][0], ny = mo.y + DIRS8[d][1]; if (!monFreeStep(m, mo, nx, ny, true)) continue; const v = dist(nx, ny, P_.x, P_.y) + Math.random() * 0.3; if (v < bd) { bd = v; best = [nx, ny]; } } if (bd >= dist(mo.x, mo.y, P_.x, P_.y) + 0.3) best = null; }
    else {
      const cur = FLOW[mo.y * w + mo.x]; bd = cur < 0 ? 1e9 : cur;
      for (let d = 0; d < 8; d++) { const nx = mo.x + DIRS8[d][0], ny = mo.y + DIRS8[d][1]; if (nx < 0 || ny < 0 || nx >= w || ny >= m.d) continue; const v = FLOW[ny * w + nx]; if (v < 0 || v >= bd) continue; if (!monFreeStep(m, mo, nx, ny, false)) continue; bd = v; best = [nx, ny]; }
      if (!best && cur > 1) { // blocked by friends: sidestep to an equal tile sometimes
        if (Math.random() < 0.3) for (let d = 0; d < 8; d++) { const nx = mo.x + DIRS8[d][0], ny = mo.y + DIRS8[d][1]; if (nx < 0 || ny < 0 || nx >= w || ny >= m.d) continue; const v = FLOW[ny * w + nx]; if (v === cur && monFreeStep(m, mo, nx, ny, false)) { best = [nx, ny]; break; } }
      }
    }
    if (best) monStep(mo, best[0], best[1]);
  }
}
function pickVictim() { const c = []; G.party.members.forEach((ch, i) => { if (ch.hp > 0 && !ch.cond.dead && !ch.cond.stone) { c.push(i); const b = ch.eq.body && ITEMS[ch.eq.body.id]; if (ch.eq.off || (b && b.skill !== 'leather')) c.push(i); } }); return c.length ? pick(c) : -1; }
function monHitChance(md, ch) { return (5 + 2 * md.lvl) / (10 + 2 * md.lvl + armorClass(ch)); }
function applyFx(md, ch, idx) { applyFx1(md, md.fx, ch, idx); if (md.fx2 && ch.hp > 0 && !ch.cond.dead) applyFx1(md, md.fx2, ch, idx); }
function applyFx1(md, fx, ch, idx) {
  if (!fx || !chance(fx.ch - statBonus(effStat(ch, 'lck')) * 3)) return;
  const e = fx.eff, P_ = G.party;
  if (e === 'fear' && ch.cond.drunk) return;   // drink makes a poor judge of danger
  if (e === 'erad') { if (resistOf(ch, 'magic') > rnd(80) + 20) return; setCond(ch, 'erad'); log(ch.name + ' is eradicated! Nothing is left but ash.', 'bad'); sfx('death'); addFloat(P_.vis[idx].x, P_.vis[idx].y, heroZ(P_.vis[idx]) + 2, CONDS.erad.n, '#ff6a5a', 1); hint('erad', 'An eradicated hero has no body to raise. Only the greatest rite of a temple restores them, or the spells Call Back the Soul and Intercession.'); return; }
  if (e === 'steal') { const g = Math.min(P_.gold, Math.round(P_.gold * 0.06) + md.lvl * 3); if (g > 0) { P_.gold -= g; log(md.name + ' steals ' + g + ' gold!', 'bad'); } return; }
  if (e === 'drain') { if (ch.sp > 0) { ch.sp = Math.floor(ch.sp * 0.6); log(ch.name + '’s magic is drained!', 'bad'); } return; }
  if (e === 'break') { const sl = EQ_SLOTS.filter(s => ch.eq[s] && !ch.eq[s].brk && !ITEMS[ch.eq[s].id].art); if (sl.length) { const it = ch.eq[pick(sl)]; it.brk = 1; dirty(ch); log(ch.name + '’s ' + itemName(it, true) + ' is corroded and breaks!', 'bad'); } return; }
  if (resistOf(ch, e === 'poison' || e === 'disease' ? 'poison' : 'magic') > rnd(80) + 20) return;
  if (ch.cond[e]) return;
  setCond(ch, e, e === 'para' ? 4 : e === 'sleep' ? 6 : e === 'fear' ? 9 : e === 'poison' ? 70 : 0);
  log(ch.name + ' is ' + CONDS[e].n.toLowerCase() + '!', 'bad'); addFloat(P_.vis[idx].x, P_.vis[idx].y, heroZ(P_.vis[idx]) + 2, CONDS[e].n, CONDS[e].col);
}
function monMelee(mo, md) {
  const P_ = G.party, i = pickVictim(); if (i < 0) return;
  // lunge toward nearest hero sprite
  let nv = P_.vis[0], nd = 1e9; for (const v of P_.vis) { const d = dist(v.x, v.y, mo.x, mo.y); if (d < nd) { nd = d; nv = v; } }
  const a = aimVec({ x: mo.vx, y: mo.vy }, nv.x, nv.y); mo.atk = 0.3; mo.adx = a[0]; mo.ady = a[1]; mo.ranged = false; mo.face = facingFrom(nv.x - mo.x, nv.y - mo.y, mo.face);
  mo.rec = md.rec * (0.85 + Math.random() * 0.3) * (mo.enraged ? 0.8 : 1);
  monResolve(mo, md, i, md.dmg, md.dtype, true, mo.enraged ? 1.15 : 1);
}
function monResolve(mo, md, i, dmgDice, el, melee, mult) {
  const P_ = G.party, ch = P_.members[i], v = P_.vis[i];
  if (ch.cond.dead) return;
  if (melee || el === 'phys') { if (Math.random() > monHitChance(md, ch) && canAct(ch)) { addFloat(v.x, v.y, heroZ(v) + 1, 'miss', '#a0938e'); sfx('miss'); return; } }
  const dealt = damageChar(ch, Math.max(1, Math.round(dice(dmgDice) * (mult || 1) * (mo.shrink > 0 ? 0.5 : 1))), el);
  v.flash = 0.14; addFloat(v.x, v.y, heroZ(v) + 1, '-' + dealt, '#ff6a5a'); sfx('hurt'); log(md.name + (melee ? ' hits ' : el === 'phys' ? ' shoots ' : ' blasts ') + ch.name + ' for ' + dealt + '.', 'hurt'); if (dealt > maxHP(ch) * 0.25) RN.shake = Math.max(RN.shake, 2);
  if (melee && G.buffs.thorns && mo.hp > 0) damageMonster(mo, Math.max(1, Math.round(G.buffs.thorns.pow)), 'dark');
  if (ch.hp > 0) applyFx(md, ch, i);
  if (G.target == null || G.target.hp <= 0) G.target = mo;
  if (G.opts.autoTB && !G.tb) setTB(true);
  uiDirty = true; checkDefeat();
}
function monShoot(mo, md) {
  const P_ = G.party, i = pickVictim(); if (i < 0) return;
  const v = P_.vis[i]; const a = aimVec({ x: mo.vx, y: mo.vy }, v.x, v.y); mo.atk = 0.3; mo.adx = a[0]; mo.ady = a[1]; mo.ranged = true; mo.face = facingFrom(v.x - mo.x, v.y - mo.y, mo.face);
  mo.rec = md.rec * (0.9 + Math.random() * 0.3) * (md.cast ? 1.7 : 1.4);
  if (md.cast && (!md.ranged || chance(md.cast.ch))) {
    const c = md.cast; sfx('cast_' + c.elem);
    launch({ x: mo.vx, y: mo.vy, hero: i, col: c.col, col2: '#fff', trail: c.col, glow: 1, size: c.aoe ? 3 : 2, speed: 11, onHit: () => {
      if (c.aoe) { addRing(v.x, v.y, heroZ(v), c.col, 1.6); for (let k = 0; k < 4; k++) if (!G.party.members[k].cond.dead && G.party.members[k].hp > -999) monResolve(mo, md, k, md.dmg, c.elem, false, c.m * (k === i ? 0.65 : 0.22)); }
      else monResolve(mo, md, i, md.dmg, c.elem, false, c.m * 0.65);
      addParts(v.x, v.y, heroZ(v) + 1, 10, c.col, { sp: 30 });
    } });
  } else { sfx('bow'); launch({ x: mo.vx, y: mo.vy, hero: i, col: md.ranged.col, col2: '#5a5353', speed: 15, onHit: () => monResolve(mo, md, i, md.dmg, md.dtype, false, 0.6) }); }
}
// ---- spells ----
function spellPower(ch, s, o) { return o && o.scroll ? { p: o.power || 5, m: 1 } : { p: sk(ch, s.school), m: skm(ch, s.school) }; }
function spellDmg(s, pw) { return Math.round((s.base + roll(pw.p, s.die)) * (pw.m >= 3 ? 1.15 : 1)); }
function monsInRadius(x, y, r) { return G.map.mons.filter(mo => mo.hp > 0 && dist(mo.x, mo.y, x, y) <= r); }
function applyRider(mo, r, pw) {
  if (!r || mo.hp <= 0) return; const md = MON[mo.id];
  let ch = r.ch == null ? clamp(65 + pw.p * 4 - md.lvl * 2, 15, 95) : r.ch; if (md.boss) ch *= 0.5;
  if ((r.eff === 'sleep' || r.eff === 'fear' || r.eff === 'charm') && md.undead && !r.undead) return false;
  if (r.eff === 'charm' && md.boss) { addFloat(mo.vx, mo.vy, tileH(G.map, mo.vx, mo.vy) + 2, 'unmoved', '#a0938e'); return false; }
  if (!chance(ch)) { addFloat(mo.vx, mo.vy, tileH(G.map, mo.vx, mo.vy) + 2, 'resists', '#a0938e'); return false; }
  let dur = r.dur * (1 + pw.p / 10) * (md.boss ? 0.35 : 1);
  if (r.eff === 'poison' || r.eff === 'burn') { mo.poison = dur; mo.poisonP = 1 + Math.floor(pw.p / 2); mo.dotEl = r.eff === 'burn' ? 'fire' : 'poison'; } else mo[r.eff] = Math.max(mo[r.eff] || 0, dur);
  if (mo.state !== 'hunt' && r.eff !== 'sleep' && r.eff !== 'charm') mo.state = 'hunt';
  addFloat(mo.vx, mo.vy, tileH(G.map, mo.vx, mo.vy) + 2, { slow: 'slowed', para: 'held', sleep: 'asleep', fear: 'flees', hex: 'hexed', poison: 'poisoned', burn: 'burning', stone: 'stone', shrink: 'diminished', charm: 'beguiled' }[r.eff] || r.eff, '#fff275');
  return true;
}
function castFail(msg) { log(msg, 'dim'); sfx('locked'); return false; }
function castSpell(i, id, o) {
  o = o || {}; const P_ = G.party, ch = P_.members[i], s = SPELLS[id], m = G.map, v = P_.vis[i];
  if (!s) return false;
  if (!canAct(ch)) return castFail(ch.name + ' cannot act.');
  if (ch.rec > 0) return castFail(ch.name + ' is not ready yet.');
  if (!o.scroll) { if (!ch.spells[id]) return castFail(ch.name + ' does not know ' + s.name + '.'); if (ch.sp < spellCost(ch, s)) return castFail('Not enough spell points for ' + s.name + '.'); }
  if (s.outdoor && !m.outdoor) return castFail(s.name + ' needs open sky.');
  if (s.day && (hourOf() < 6 || hourOf() >= 20)) return castFail(s.name + ' needs the sun in the sky.');
  const pw = spellPower(ch, s, o); const col = ELEM_COL[s.elem] || ELEM_COL[{ fire: 'fire', air: 'shock', water: 'cold', earth: 'poison', spirit: 'light', mind: 'magic', body: 'heal', light: 'light', dark: 'dark' }[s.school]];
  let mo = null;
  if (s.tgt === 'enemy') { mo = o.target && o.target.hp > 0 ? o.target : nearestTarget(); if (!mo || !monVisible(mo)) return castFail('No enemy in sight.'); G.target = mo; if (s.undeadOnly && !MON[mo.id].undead) return castFail(s.name + ' only affects the undead.'); }
  if (s.tgt === 'ally' && o.ally == null) { startPick({ type: 'ally', label: s.name + ': choose a companion (1–4 or click a portrait)', cb: a => castSpell(i, id, Object.assign({}, o, { ally: a })) }); return 'pick'; }
  if (s.tgt === 'tile' && !o.tile) { startPick({ type: 'tile', label: s.name + ': choose a spot', cb: t => castSpell(i, id, Object.assign({}, o, { tile: t })) }); return 'pick'; }
  if (s.tgt === 'item' && !o.item) { startPick({ type: 'item', label: s.name + ': choose an item in ' + ch.name + '’s pack', who: i, cb: it => castSpell(i, id, Object.assign({}, o, { item: it })) }); return 'pick'; }
  const pay = () => { P_.lastCaster = i; if (!o.scroll) ch.sp -= spellCost(ch, s); ch.rec = 1.7 * (pw.m >= 3 ? 0.75 : pw.m >= 2 ? 0.9 : 1) * (G.buffs.haste ? 0.67 : 1); v.atk = 0.28; v.adx = 0; v.ady = -0.4; v.ranged = true; heroAct(v, 'release'); addParts(v.x, v.y, heroZ(v) + 1, 8, col, { rise: 25, g: -15, sp: 12 }); uiDirty = true; selectNextReady(); if (o.onCast) o.onCast(); };
  if (ch.cond.curse && chance(35)) { pay(); log(ch.name + '’s spell fails under the curse!', 'bad'); sfx('fizzle'); return true; }
  if (ch.cond.insane && !o.scroll && chance(33)) { pay(); log(ch.name + '’s spell goes astray. Their mind will not hold it.', 'bad'); sfx('fizzle'); return true; }
  const hz = heroZ(v);
  const K = s.kind;
  if (K === 'bolt') {
    if (s.mindOnly && MON[mo.id].undead) { pay(); addFloat(mo.vx, mo.vy, tileH(m, mo.vx, mo.vy) + 1, 'immune', '#a0938e'); return true; }
    pay(); sfx('cast_' + s.elem); v.face = facingFrom(mo.x - v.x, mo.y - v.y, v.face);
    launch({ x: v.x, y: v.y, mon: mo, col, col2: '#fff', trail: col, glow: 1, size: s.big ? 4 : 2, speed: s.fast ? 30 : 13, onHit: () => { const d = damageMonster(mo, spellDmg(s, pw), s.elem); if (s.leech) healChar(ch, Math.ceil(d * s.leech)); applyRider(mo, s.rider, pw); sfx('boom_s'); } });
  } else if (K === 'multi') {
    pay(); sfx('cast_' + s.elem);
    let tg = [mo]; if (s.spread) { const near = monsInRadius(mo.x, mo.y, 3.5).filter(x => x !== mo && monVisible(x)); tg = tg.concat(near); }
    for (let k = 0; k < s.n; k++) { const t = tg[k % tg.length]; launch({ x: v.x, y: v.y, mon: t, col, col2: '#fff', trail: col, glow: 1, speed: 14, delay: k * 0.09, arc: 3 + k * 2, onHit: () => { if (t.hp > 0) damageMonster(t, spellDmg(s, pw), s.elem); } }); }
  } else if (K === 'burst') {
    pay(); sfx('cast_' + s.elem);
    launch({ x: v.x, y: v.y, mon: mo, col, col2: '#fff', trail: col, glow: 1, size: 3, speed: 12, onHit: (tx, ty) => { burst(tx, ty, s.rad, s, pw, col); } });
  } else if (K === 'nova') { pay(); burst(P_.x, P_.y, s.rad, s, pw, col); }
  else if (K === 'rain') {
    pay(); sfx('cast_' + s.elem); const cx = mo.x, cy = mo.y;
    for (let k = 0; k < s.n; k++) { const a = Math.random() * 6.283, r = k ? Math.random() * s.spread : 0, tx = cx + Math.cos(a) * r, ty = cy + Math.sin(a) * r; launch({ x: tx - 1.5, y: ty - 1.5, high: 24, tx, ty, col, col2: '#fff', trail: col, glow: 1, size: 4, speed: 3.2, delay: k * 0.22, onHit: () => burst(tx, ty, s.rad, s, pw, col) }); }
  }
  else if (K === 'all') {
    const tg = G.map.mons.filter(monVisible); if (!tg.length) return castFail('No enemy in sight.');
    pay(); sfx('boom'); RN.flash = 0.4; RN.flashCol = col; RN.shake = 3;
    for (const t of tg) { addParts(t.vx, t.vy, tileH(m, t.vx, t.vy) + 1, 10, col, { sp: 30 }); damageMonster(t, spellDmg(s, pw), s.elem); }
    if (s.selfDmg) for (const c of P_.members) if (c.hp > 0) damageChar(c, Math.ceil(maxHP(c) * s.selfDmg), 'dark');
  } else if (K === 'buff') {
    pay(); sfx('buff'); const mins = (s.base0 || (s.buff === 'aegis' ? 30 : 180)) + 3 * s.dur * pw.p * pw.m;
    addBuff(s.buff, mins, s.pow ? s.pow * pw.p : pw.p); for (const hv of P_.vis) addParts(hv.x, hv.y, heroZ(hv) + 1, 6, col, { rise: 22, g: -12, sp: 10 });
    log(ch.name + ' casts ' + s.name + '.', 'spell');
  } else if (K === 'heal') {
    const amt = Math.round((s.base + s.per * pw.p) * (pw.m >= 3 ? 1.5 : pw.m >= 2 ? 1.25 : 1));
    const tg = s.all ? [0, 1, 2, 3] : [o.ally]; if (!s.all && P_.members[o.ally].cond.dead) return castFail('Healing cannot reach the dead. They must be raised.');
    pay(); sfx('heal'); for (const a of tg) { const c = P_.members[a], hv = P_.vis[a]; const got = healChar(c, amt); if (got > 0) addFloat(hv.x, hv.y, heroZ(hv) + 1, '+' + got, '#b6d53c'); addParts(hv.x, hv.y, heroZ(hv) + 1, 8, '#b6d53c', { rise: 25, g: -15, sp: 10 }); }
  } else if (K === 'cure') {
    const c = P_.members[o.ally]; pay(); sfx('heal'); const hv = P_.vis[o.ally];
    if (cure(c, s.cures)) { log(c.name + ' is cured.', 'good'); addParts(hv.x, hv.y, heroZ(hv) + 1, 12, '#fff275', { rise: 25, g: -15 }); } else log('Nothing to cure.', 'dim');
  } else if (K === 'debuff') {
    if (s.mindOnly && MON[mo.id].undead) return castFail('The dead have no mind to turn.');
    pay(); sfx('cast_magic'); addParts(mo.vx, mo.vy, tileH(m, mo.vx, mo.vy) + 1, 10, col, { sp: 20 }); applyRider(mo, { eff: s.eff, dur: s.dur }, pw);
  } else if (K === 'massdebuff') {
    const tg = monsInRadius(P_.x, P_.y, s.rad).filter(t => monVisible(t) && (!s.undeadOnly || MON[t.id].undead)); if (!tg.length) return castFail('Nothing here to affect.');
    pay(); sfx('cast_magic'); addRing(P_.x, P_.y, hz, col, s.rad); for (const t of tg) applyRider(t, { eff: s.eff, dur: s.dur, undead: s.undeadOnly }, pw);
  } else if (K === 'special') {
    const r = castSpecial(i, s, pw, o, mo, pay); if (r !== true) return r;
  }
  if (K !== 'buff') log(ch.name + ' casts ' + s.name + '.', 'spell');
  return true;
}
function burst(x, y, rad, s, pw, col) {
  const m = G.map; addRing(x, y, tileH(m, x, y), col, rad); sfx('boom'); RN.shake = Math.max(RN.shake, 2);
  addParts(x, y, tileH(m, x, y) + 1, 26, [col, '#fff'], { sp: 55, life: 0.6 });
  for (const t of monsInRadius(x, y, rad)) { damageMonster(t, spellDmg(s, pw), s.elem); applyRider(t, s.rider, pw); }
}
function castSpecial(i, s, pw, o, mo, pay) {
  const P_ = G.party, ch = P_.members[i], m = G.map;
  if (CAST[s.sp]) return CAST[s.sp](i, s, pw, o, mo, pay);
  switch (s.sp) {
    case 'blink': {
      const t = o.tile, maxd = 4 + Math.floor(pw.p / 2);
      if (cheb(t.x, t.y, P_.x, P_.y) > maxd) return castFail('Too far: ' + maxd + ' paces at most.');
      if (!canStand(m, t.x, t.y) || m.occ[t.y * m.w + t.x] || (!m.outdoor && !m.vis[t.y * m.w + t.x])) return castFail('You cannot land there.');
      pay(); for (const hv of P_.vis) addParts(hv.x, hv.y, heroZ(hv) + 1, 8, '#8aebf1', { sp: 30 });
      for (const tr of P_.trail) m.occ[tr.y * m.w + tr.x] = 0; P_.x = t.x; P_.y = t.y; P_.trail = [0, 1, 2, 3].map(() => ({ x: t.x, y: t.y })); m.occ[t.y * m.w + t.x] = -1;
      for (const hv of P_.vis) { hv.x = hv.fx = hv.tx = t.x; hv.y = hv.fy = hv.ty = t.y; } P_.mv = null; P_.path = null; computeFlow(m); sfx('blink'); afterStep(); return true;
    }
    case 'enchant': {
      const it = o.item, d = ITEMS[it.id]; if (!d.slot || it.e || d.art) return castFail('That cannot be enchanted.');
      pay(); if (chance(15 - pw.p)) { log('The enchantment does not hold.', 'bad'); sfx('fizzle'); return true; }
      addEnchant(it, clamp(1 + Math.floor(pw.p / 2), 1, 6)); it.idf = 1; dirty(ch); log(itemName(it) + ': the enchantment holds!', 'good'); sfx('levelup'); return true;
    }
    case 'waygate': {
      if (anyHostileNear(10)) return castFail('Not with enemies so near.');
      const towns = Object.keys(G.visited).filter(t => TOWN_INFO[t]); if (!towns.length) return castFail('You have no town to return to.');
      chooseBox('Waygate', 'Where will you go?', towns.map(t => [TOWN_INFO[t].name, () => { if (ch.sp < spellCost(ch, s) && !o.scroll) return; pay(); const reg = TOWN_INFO[t].region, tw = REGIONS[reg].towns[0]; sfx('blink'); enterMap(reg, tw.x, tw.y + 2); log('The gate closes behind you.', 'spell'); }]));
      return 'pick';
    }
    case 'crush': { pay(); sfx('boom'); const md = MON[mo.id]; let k = (25 + 2 * pw.p) / 100; if (md.boss) k /= 2; damageMonster(mo, Math.max(1, Math.round(mo.hp * k / Math.max(0.1, 1 - (md.res.phys || 0) / 100))), 'phys'); return true; }
    case 'deathcall': { pay(); sfx('cast_dark'); const md = MON[mo.id]; if (!md.boss && !md.undead && chance(20 + 2 * pw.p - md.lvl / 2)) { addFloat(mo.vx, mo.vy, tileH(m, mo.vx, mo.vy) + 2, 'SLAIN', '#8e478c', true); mo.hp = 0; killMonster(mo); } else damageMonster(mo, 20 + roll(pw.p, 5), 'dark'); return true; }
    case 'raise': { const c = P_.members[o.ally]; if (!c.cond.dead) return castFail(c.name + ' is still living.'); if (c.cond.erad) return castFail('Nothing is left of ' + c.name + ' to call back. The eradicated need a temple’s greatest rite, Call Back the Soul, or Intercession.'); pay(); c.cond = { weak: 1e9 }; c.hp = 1; dirty(c); sfx('levelup'); log(c.name + ' draws breath again!', 'good'); return true; }
    case 'miracle': { pay(); sfx('levelup'); for (const c of P_.members) if (!c.cond.dead) { c.cond = {}; dirty(c); c.hp = maxHP(c); } RN.flash = 0.4; RN.flashCol = '#fff275'; return true; }
    case 'intercede': { if (G.flags.intercedeDay === dayOf()) return castFail('Intercession may be asked only once a day.'); pay(); G.flags.intercedeDay = dayOf(); for (const c of P_.members) { const sp0 = c === ch ? c.sp : null; fullRestore(c); if (sp0 != null) c.sp = sp0; } sfx('levelup'); RN.flash = 0.6; RN.flashCol = '#ffffff'; log('Light pours down. The party is made whole.', 'good'); return true; }
    case 'valor': { pay(); sfx('buff'); const mins = 180 + 60 * pw.p * pw.m; addBuff('bless', mins, pw.p); addBuff('heroism', mins, pw.p * 0.5); addBuff('bark', mins, pw.p); addBuff('haste', mins / 2, pw.p); return true; }
  }
  return castFail('Nothing happens.');
}
function quickCast(i) {
  const P_ = G.party; const ok = k => { const c = P_.members[k]; return c && canAct(c) && c.rec <= 0 && c.quick && c.spells[c.quick] && c.sp >= spellCost(c, SPELLS[c.quick]); };
  const wand = k => { const c = P_.members[k]; return c && canAct(c) && c.rec <= 0 && c.qwand ? findWand(c, c.qwand) : null; };   // a wand set in the quick slot is used before a quick spell
  if (!ok(i) && !wand(i)) { for (let k = 0; k < 4; k++) if (ok(k) || wand(k)) { i = k; P_.sel = k; break; } }
  if (wand(i)) return useWand(i, wand(i));
  const ch = P_.members[i]; if (!ch.quick || !ch.spells[ch.quick]) { if (P_.members.some(c => c.quick)) { log('No caster is ready.', 'dim'); return false; } log(ch.name + ' has no quick spell set (pick one in the spellbook, or put a wand in the quick slot from the inventory).', 'dim'); return false; }
  return castSpell(i, ch.quick);
}
