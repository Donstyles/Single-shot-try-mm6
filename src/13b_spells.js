// ===== Spells that reach into the world: marks, far hands, shared life, thralls =====
const THRALL = { on: 0 };   // set while a beguiled creature strikes, so that its blow is not taken for the party's
function endUnseen() { if (G.buffs.unseen) { delete G.buffs.unseen; log('The veil falls away. You are seen.', 'note'); uiDirty = true; } }
// A beguiled creature goes for the nearest of its own side and fights it.
function thrallAct(mo, md) {
  const m = G.map; if (mo.rec > 0) return;
  let t = null, bd = 8; for (const o of m.mons) if (o !== mo && o.hp > 0 && !o.dieT && !o.gone && !(o.charm > 0)) { const d = cheb(o.x, o.y, mo.x, mo.y); if (d < bd) { bd = d; t = o; } }
  if (!t) return;
  mo.face = facingFrom(t.x - mo.x, t.y - mo.y, mo.face);
  if (bd <= 1) {
    const a = aimVec({ x: mo.vx, y: mo.vy }, t.x, t.y); mo.atk = 0.3; mo.adx = a[0]; mo.ady = a[1]; mo.ranged = false; mo.rec = md.rec;
    THRALL.on = 1; damageMonster(t, Math.max(1, Math.round(dice(md.dmg) * (mo.shrink > 0 ? 0.5 : 1))), md.dtype || 'phys'); THRALL.on = 0; sfx('hit'); return;
  }
  let best = null, bv = dist(mo.x, mo.y, t.x, t.y);
  for (let d = 0; d < 8; d++) { const nx = mo.x + DIRS8[d][0], ny = mo.y + DIRS8[d][1]; if (!monFreeStep(m, mo, nx, ny, md.fly)) continue; const v = dist(nx, ny, t.x, t.y); if (v < bv) { bv = v; best = [nx, ny]; } }
  if (best) monStep(mo, best[0], best[1]);
}
// The ground a party can walk back from: every tile joined on foot to the place where the map is entered.
function footGround(m) {
  const w = m.w, f = new Uint8Array(w * m.d), q = [], ww = G.waterWalk, ps = PSTEP; G.waterWalk = false; PSTEP = 0;
  const seed = (x, y) => { if (inMap(m, x, y) && canStand(m, x, y) && !f[y * w + x]) { f[y * w + x] = 1; q.push(y * w + x); } };
  if (m.start) seed(m.start[0], m.start[1]);
  for (const k in m.ev) { const e = m.ev[k]; if (e && (e.type === 'exit' || e.type === 'stair' || e.type === 'pad' || e.type === 'bld')) seed(k % w, (k / w) | 0); }   // every way out of a place, and every door of a town
  if (m.gates) for (const d in m.gates) seed(clamp(m.gates[d][0], 0, w - 1), clamp(m.gates[d][1], 0, m.d - 1));
  while (q.length) { const c = q.pop(), cx = c % w, cy = (c / w) | 0; for (let d = 0; d < 8; d++) { const nx = cx + DIRS8[d][0], ny = cy + DIRS8[d][1]; if (!inMap(m, nx, ny) || f[ny * w + nx] || !stepOK(m, cx, cy, nx, ny)) continue; f[ny * w + nx] = 1; q.push(ny * w + nx); } }
  G.waterWalk = ww; PSTEP = ps; return f;
}
function placeParty(x, y) {
  const P_ = G.party, m = G.map;
  for (const tr of P_.trail) m.occ[tr.y * m.w + tr.x] = 0; P_.x = x; P_.y = y; P_.trail = [0, 1, 2, 3].map(() => ({ x, y })); m.occ[y * m.w + x] = -1;
  for (const hv of P_.vis) { hv.x = hv.fx = hv.tx = x; hv.y = hv.fy = hv.ty = y; } P_.mv = null; P_.path = null; computeFlow(m); afterStep();
}
// When a spell that carried the party ends, the party must be standing where feet can stand, and (after flight or a long drop) where feet can walk home from.
function settleParty(faded) {
  const P_ = G.party, m = G.map; if (!P_ || !m) return;
  const i = P_.y * m.w + P_.x, far = (faded === 'fly' || faded === 'feather') && !G.buffs.fly && !G.buffs.feather;
  PSTEP = 1; try {
  if (canStand(m, P_.x, P_.y) && !(far && !footGround(m)[i])) return;
  const f = far ? footGround(m) : null; let best = null;
  for (let r = 1; r < 60 && !best; r++) for (let dy = -r; dy <= r && !best; dy++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; const nx = P_.x + dx, ny = P_.y + dy;
    if (canStand(m, nx, ny) && !m.occ[ny * m.w + nx] && !m.ev[ny * m.w + nx] && (!f || f[ny * m.w + nx])) { best = [nx, ny]; break; }
  }
  if (!best) return;
  PSTEP = 0; placeParty(best[0], best[1]); log(faded === 'fly' ? 'The wind sets you down on open ground.' : faded === 'feather' ? 'The last of the spell carries you to ground you can walk from.' : 'The spell fades, and you make for the nearest shore.', 'note');
  } finally { PSTEP = 0; }
}
function markName(m) { const d = DUNGEONS[m.id], r = REGIONS[m.id]; let t = null; if (m.towns) for (const tw of m.towns) if (cheb(G.party.x, G.party.y, tw.x, tw.y) <= tw.r) t = tw.name; return t || (d ? d.name : r ? r.name : m.name || 'a far place'); }
const CAST = {
  unseen(i, s, pw, o, mo, pay) {
    if (anyHostileNear(8)) return castFail('Not while foes have their eyes on you.');
    pay(); sfx('buff'); addBuff('unseen', 20 + 6 * pw.p * pw.m, pw.p); for (const hv of G.party.vis) addParts(hv.x, hv.y, heroZ(hv) + 1, 8, '#dff6f5', { rise: 22, g: -12, sp: 10 }); return true;
  },
  identify(i, s, pw, o, mo, pay) {
    const it = o.item; if (it.idf) return castFail('You already know what that is.');
    pay(); it.idf = 1; dirty(G.party.members[i]); sfx('levelup'); log('The water clears: ' + itemName(it) + '.', 'good'); return true;
  },
  tidemark(i, s, pw, o, mo, pay) {
    const P_ = G.party, ch = P_.members[i], m = G.map, max = 1 + Math.floor(pw.p / 4), all = G.flags.marks || (G.flags.marks = {}), mine = all[ch.name] || (all[ch.name] = []);
    if (anyHostileNear(10)) return castFail('Not with enemies so near.');
    const opts = [];
    const lay = k => () => { if (ch.sp < spellCost(ch, s)) return; pay(); mine[k] = { map: m.id, x: P_.x, y: P_.y, n: markName(m) }; sfx('buff'); addRing(P_.x, P_.y, tileH(m, P_.x, P_.y), '#8aebf1', 1.6); log(ch.name + ' lays a mark here.', 'spell'); };
    mine.forEach((mk, k) => { if (k < max) opts.push(['Return to ' + mk.n, () => { if (ch.sp < spellCost(ch, s)) return; pay(); sfx('blink'); enterMap(mk.map, mk.x, mk.y); log('The tide carries you back to your mark.', 'spell'); }]); });
    if (mine.length < max) opts.push(['Lay a mark here', lay(mine.length)]);
    mine.forEach((mk, k) => { if (k < max) opts.push(['Move the mark at ' + mk.n + ' to this place', lay(k)]); });
    chooseBox('Tidemark', 'A mark holds a place for you. ' + ch.name + ' can keep ' + (max === 1 ? 'one mark.' : max + ' marks.'), opts); return 'pick';
  },
  delve(i, s, pw, o, mo, pay) {
    const P_ = G.party, m = G.map, R = pw.m >= 3 ? 999 : 14 + 2 * pw.p; pay(); sfx('buff'); let found = 0;
    for (let y = Math.max(0, P_.y - R); y < Math.min(m.d, P_.y + R + 1); y++) for (let x = Math.max(0, P_.x - R); x < Math.min(m.w, P_.x + R + 1); x++) if (m.t[y * m.w + x]) m.seen[y * m.w + x] = 1;
    for (const ob of m.objs) if (ob.hid && !ob.gone && cheb(ob.x, ob.y, P_.x, P_.y) <= R && typeof revealSecret === 'function') { revealSecret(m, ob); found++; }
    for (const k in m.ev) { const e = m.ev[k]; if (e && e.type === 'trap' && !e.found && !e.done && cheb(k % m.w, (k / m.w) | 0, P_.x, P_.y) <= R) { e.found = true; found++; } }
    addRing(P_.x, P_.y, tileH(m, P_.x, P_.y), '#c8a070', 5); log(found ? 'The stone gives up its secrets: ' + found + ' hidden ' + (found === 1 ? 'thing' : 'things') + ' revealed.' : 'The shape of the place settles in your mind.', 'spell'); return true;
  },
  shared(i, s, pw, o, mo, pay) {
    const live = G.party.members.filter(c => !c.cond.dead && !c.cond.erad && !c.cond.stone && c.hp > 0); if (live.length < 2) return castFail('There is no one to share with.');
    pay(); sfx('heal'); let pool = live.reduce((a, c) => a + c.hp, 0), left = live.slice().sort((a, b) => maxHP(a) - maxHP(b));
    while (left.length) { const c = left.shift(), give = Math.min(maxHP(c), Math.floor(pool / (left.length + 1))); c.hp = Math.max(1, give); pool -= give; }
    G.party.vis.forEach(hv => addParts(hv.x, hv.y, heroZ(hv) + 1, 8, '#b6d53c', { rise: 25, g: -15, sp: 10 })); uiDirty = true; return true;
  },
  callback(i, s, pw, o, mo, pay) {
    const c = G.party.members[o.ally]; if (!c.cond.dead && !c.cond.erad) return castFail(c.name + ' is still living.');
    pay(); c.cond = {}; dirty(c); c.hp = maxHP(c); sfx('levelup'); RN.flash = 0.4; RN.flashCol = '#ffffff'; log(c.name + ' stands again, whole.', 'good'); return true;
  },
  farhand(i, s, pw, o, mo, pay) {
    const P_ = G.party, m = G.map, t = o.tile, reach = 5 + Math.floor(pw.p / 2);
    if (cheb(t.x, t.y, P_.x, P_.y) > reach) return castFail('Too far: ' + reach + ' paces at most.');
    const ob = m.objs.find(q => !q.gone && q.x === t.x && q.y === t.y) || m.objs.find(q => !q.gone && cheb(q.x, q.y, t.x, t.y) <= 1 && !q.npc && q.k !== 'keeper');
    if (!ob) return castFail('There is nothing there to take hold of.');
    if (ob.npc || ob.k === 'keeper') return castFail('A hand cannot do the work of a voice. Go and speak.');
    if (!los(m, P_.x, P_.y, ob.x, ob.y) && cheb(ob.x, ob.y, P_.x, P_.y) > 1) return castFail('You must see what you would move.');
    pay(); sfx('cast_magic'); addParts(ob.x, ob.y, tileH(m, ob.x, ob.y) + 1, 10, '#c59bd6', { rise: 20, g: -10, sp: 14 });
    G.farHand = 1; try { interact(ob); } finally { G.farHand = 0; } return true;
  },
  bread(i, s, pw, o, mo, pay) { const n = 1 + Math.floor(pw.p / 4); pay(); G.party.food += n; sfx('coin'); log('There is bread in the packs: ' + n + (n === 1 ? ' day' : ' days') + ' of food.', 'good'); uiDirty = true; return true; },
  gilding(i, s, pw, o, mo, pay) {
    const ch = G.party.members[i], it = o.item, d = ITEMS[it.id], k = ch.inv.indexOf(it);
    if (k < 0) return castFail('The item must be in the caster’s pack.'); if (d.kind === 'quest' || d.art) return castFail('That will not turn.');
    const g = Math.max(1, Math.round(itemValue(it) * Math.min(0.9, 0.5 + 0.03 * pw.p)));
    pay(); ch.inv[k] = null; G.party.gold += g; dirty(ch); sfx('coin'); log(itemName(it) + ' runs to gold: ' + g + ' coins.', 'good'); uiDirty = true; return true;
  },
  tithe(i, s, pw, o, mo, pay) {
    const ch = G.party.members[i], c = G.party.members[o.ally], cost = Math.ceil(maxHP(ch) * 0.25);
    if (c.cond.dead || c.cond.erad) return castFail('The dead have no use for it.'); if (ch.hp <= cost) return castFail(ch.name + ' has not the blood to spare.'); if (c.sp >= maxSP(c)) return castFail(c.name + ' needs nothing.');
    pay(); ch.hp -= cost; const got = Math.min(maxSP(c) - c.sp, 3 * pw.p); c.sp += got; sfx('cast_dark'); const hv = G.party.vis[o.ally]; addFloat(hv.x, hv.y, heroZ(hv) + 1, '+' + got + ' sp', '#8aebf1'); uiDirty = true; return true;
  },
};
