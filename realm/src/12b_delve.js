// ===== Things to touch: doors, secret doors, levers, teleporters, stairs between levels, pedestals, shrines, named wells =====
// What these are in a map's plan is set out in 10c_depths.js (dungeons) and 07b_places.js (the open country). This file is what
// they do. A door's state is kept in the map's saved state: st.doors[id] is 1 for a secret door that has been found, 2 for a
// door that stands open; a lever that has been pulled is 1 under its own id.
const COMPASS = ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'];
// which way (dx, dy) lies, by the small map, where north is up
function compassOf(dx, dy) { const a = Math.atan2(dx + dy, dx - dy); return COMPASS[((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8]; }
function mapState(m) { const st = G.mapState[m.id]; if (!st.doors) st.doors = {}; return st; }
// the objects of the kinds this file adds, made from a map's spawn list
function mkThing(m, s, st, o) {
  if (!st.doors) st.doors = {};
  if (s.k === 'door') { const d = st.doors[s.id] || 0; o.ax = s.ax; o.key = s.key; o.mate = s.mate; o.secret = s.secret; o.nodraw = 1; o.lh = 58;
    o.open = d === 2; o.hid = !!s.secret && !d; o.locked = !!s.lock && d !== 2; setDoor(m, o); }
  else if (s.k === 'stair') { o.block = 0; o.dir = s.dir; o.dot = '#ffffff'; o.mapLab = s.dir === 'down' ? 'Stairs down' : 'Stairs up'; }
  else if (s.k === 'pad') { o.block = 0; o.dot = '#c8a0ff'; o.mapLab = 'Teleporter'; }
  else if (s.k === 'lever') { o.spr = 'lever'; o.opens = s.opens; o.pulled = !!st.doors[s.id]; o.dot = '#8aebf1'; }
  else if (s.k === 'pedestal') { o.buff = s.buff; o.dot = '#fff275'; o.mapLab = 'Pedestal'; }
  else if (s.k === 'shrine') { o.built = 1; o.dot = '#fff275'; o.mapLab = SHRINES[s.id].name; }
  else if (s.k === 'well') { o.built = 1; o.dot = '#8aebf1'; o.mapLab = WELLS[s.id].name; o.lh = 62; }
  else return null;
  return o;
}
// what a door is to the rules, from what it is: hidden it is wall; shut it stops steps and sight; open it is a doorway
function setDoor(m, o) {
  const shut = !o.open && !o.hid; o.block = shut ? 1 : 0; o.lb = shut ? (o.locked ? 1 : 2) : 0; o.idle = shut ? 0 : 1;
  if (o.secret) m.s[o.y * m.w + o.x] = o.hid ? m.theme.struct : 0;
}
function thingName(o) {
  if (o.k === 'door') return o.hid ? '' : o.open ? '' : o.locked ? 'Locked door' : o.secret ? 'Secret door' : 'Door';
  if (o.k === 'stair') return o.dir === 'down' ? 'Stairs down' : 'Stairs up'; if (o.k === 'pad') return 'Teleporter';
  if (o.k === 'lever') return o.pulled ? 'Lever (pulled)' : 'Lever'; if (o.k === 'pedestal') return 'Pedestal of ' + BUFFS[o.buff];
  if (o.k === 'shrine') return SHRINES[o.id].name; if (o.k === 'well') return WELLS[o.id].name; return '';
}
// after blocks of the map or what stands in the way have changed
function refreshMap(m) { const P_ = G.party; if (standThings(m)) World.remake(); rebuildOcc(m); computeFlow(m); computeFOV(m, P_.x, P_.y, m.outdoor ? 16 : 9); }
// uses one of this file's things; true if it was one
function useThing(o) {
  const P_ = G.party;
  if (o.k === 'door') { useDoor(o); return true; }
  if (o.k === 'stair' || o.k === 'pad') { if (P_.x === o.x && P_.y === o.y) stepEvent(G.map.ev[o.y * G.map.w + o.x]); else walkTo(o.x, o.y); return true; }
  if (o.k === 'lever') { pullLever(o); return true; }
  if (o.k === 'pedestal') { touchPedestal(o); return true; }
  if (o.k === 'shrine') { prayShrine(o); return true; }
  if (o.k === 'well') { drinkWell(o); return true; }
  return false;
}
// the events of a tile that this file adds; true if it was one
function stepEvent(ev) {
  if (!ev) return false;
  if (ev.type === 'stair') { takeStairs(ev); return true; }
  if (ev.type === 'pad') { usePad(ev); return true; }
  return false;
}
// ---- doors ----
function doorLeaves(m, o) { return m.objs.filter(d => d.k === 'door' && (d === o || d.id === o.mate)); }
function openDoor(o, quiet) {
  const m = G.map, st = mapState(m);
  for (const d of doorLeaves(m, o)) { d.open = true; d.locked = false; d.hid = false; st.doors[d.id] = 2; setDoor(m, d); }
  refreshMap(m); if (!quiet) sfx('door');
}
function useDoor(o) {
  const m = G.map, st = mapState(m); if (o.open || o.hid) return;
  if (!o.locked) { openDoor(o); return; }
  if (countItem(o.key)) { log('The ' + ITEMS[o.key].name + ' turns in the lock. The door opens.', 'good'); openDoor(o); return; }
  const ds = bestSkill('disarm'), lvl = DUNGEONS[m.id].lvl, day = dayOf(), tk = 'pick_' + o.id;
  if (!ds.who) { log('The door is locked. It needs the ' + ITEMS[o.key].name + ', or someone who knows the Disarm Trap skill to pick the lock.', 'note'); sfx('locked'); return; }
  if (st[tk] === day) { log('The lock has beaten ' + ds.who.name + ' once today. Try again tomorrow, or find the ' + ITEMS[o.key].name + '.', 'note'); sfx('locked'); return; }
  advanceTime(10);
  if (rnd(20) + ds.v * 2 >= 10 + lvl * 0.7) { log(ds.who.name + ' picks the lock. The door opens.', 'good'); sfx('click'); giveXP(lvl * 10); for (const d of doorLeaves(m, o)) delete st['pick_' + d.id]; openDoor(o); }
  else { for (const d of doorLeaves(m, o)) st['pick_' + d.id] = day; log(ds.who.name + ' works at the lock, but it holds. It will not yield to another attempt today.', 'bad'); sfx('locked'); }
}
// A character with an eye for it may find a secret door within two tiles, as traps are spotted: a roll at each step.
// A hidden door made plain by a spell: it is found as a search would find it, without the roll.
function revealSecret(m, o) { if (!o.hid) return; o.hid = false; mapState(m).doors[o.id] = 1; setDoor(m, o); refreshMap(m); addParts(o.x, o.y, tileH(m, o.x, o.y) + 2, 14, '#fff275', { sp: 16, life: 0.7 }); }
function searchSecrets() {
  const m = G.map, P_ = G.party; let ps = null;
  for (const o of m.objs) {
    if (!o.hid || cheb(o.x, o.y, P_.x, P_.y) > 2) continue;
    if (!ps) ps = bestSkill('perception'); const lvl = DUNGEONS[m.id].lvl;
    if (rnd(20) + (ps.v + (G.buffs.eye ? 3 : 0)) * 2 < 12 + Math.ceil(lvl / 2)) continue;
    o.hid = false; mapState(m).doors[o.id] = 1; setDoor(m, o); refreshMap(m); P_.path = null; P_.goal = null;
    log((ps.who ? ps.who.name : 'Someone') + ' notices a draught between the stones. There is a hidden door here.', 'note'); sfx('spot'); giveXP(lvl * 10);
    addParts(o.x, o.y, tileH(m, o.x, o.y) + 2, 14, '#fff275', { sp: 16, life: 0.7 });
  }
}
// ---- gates and levers ----
function useGate(o) {
  const m = G.map, P_ = G.party;
  if (o.key && countItem(o.key)) { o.gone = true; G.mapState[m.id].gone[o.id] = 1; refreshMap(m); log('The key turns. The gate grinds open.', 'good'); sfx('door'); return; }
  if (o.key) log('The gate is barred. It needs the ' + ITEMS[o.key].name + '.' + (o.lever ? ' There may be another way to raise it.' : ''), 'note');
  else log('The gate is barred and has no lock. Something elsewhere must raise it.', 'note');
  sfx('locked');
}
function pullLever(o) {
  const m = G.map, P_ = G.party, st = mapState(m);
  if (o.pulled) { log('The lever is down and will not move back.', 'dim'); return; }
  o.pulled = true; st.doors[o.id] = 1; sfx('click'); let n = 0, tx = 0, ty = 0;
  for (const g of m.objs) if (!g.gone && o.opens.includes(g.id)) { g.gone = true; st.gone[g.id] = 1; tx += g.x; ty += g.y; n++; }
  if (!n) { log('You pull the lever. Nothing answers.', 'dim'); return; }
  refreshMap(m); tx = Math.round(tx / n); ty = Math.round(ty / n); const d = cheb(tx, ty, P_.x, P_.y);
  log('You pull the lever. ' + (d <= 6 ? 'Close by' : 'Away to the ' + compassOf(tx - P_.x, ty - P_.y)) + ', iron grinds on stone. A gate has risen.', 'good');
  setTimeout(() => sfx('door'), 250); RN.shake = Math.max(RN.shake, 0.6);
}
// ---- teleporters ----
function moveParty(x, y) {
  const P_ = G.party, m = G.map; P_.x = x; P_.y = y; P_.trail = [0, 1, 2, 3].map(() => ({ x, y })); P_.mv = null; P_.path = null; P_.goal = null; G.target = null;
  for (const v of P_.vis) { v.x = v.fx = v.tx = x; v.y = v.fy = v.ty = y; }
  rebuildOcc(m); computeFlow(m); computeFOV(m, x, y, m.outdoor ? 16 : 9); RN.camSnap = true;
}
function usePad(ev) {
  const m = G.map, P_ = G.party, x = ev.to[0], y = ev.to[1], COL = ['#c8a0ff', '#8aebf1', '#ffffff'];
  if (m.occ[y * m.w + x] > 0) { log('The stone hums, but something stands on its twin. It will not take you.', 'note'); sfx('fizzle'); return; }
  addParts(P_.x, P_.y, tileH(m, P_.x, P_.y) + 1, 26, COL, { sp: 26, rise: 30, g: -20, life: 0.8 });
  moveParty(x, y); sfx('blink'); RN.flash = 0.55; RN.flashCol = '#c8a0ff';
  addParts(x, y, tileH(m, x, y) + 1, 30, COL, { sp: 30, rise: 26, g: -16, life: 0.9 }); addRing(x, y, tileH(m, x, y), '#c8a0ff', 2.2);
  log('The glazed stone flares under your feet, and you stand somewhere else.', 'note');
  hint('pad', 'Teleporters come in pairs. Step off the stone and onto it again to go back the way you came.');
}
// ---- stairs between the levels of a dungeon ----
function takeStairs(ev) {
  const down = ev.dir === 'down', to = DUNGEONS[ev.to];
  confirmBox((down ? 'Go down to ' : 'Climb up to ') + '<b>' + esc(levelTitle(ev.to)) + '</b>?<br><small>The ' + ORDINAL[to.depth] + ' level of ' + to.floors + '</small>', () => {
    const t = getMap(ev.to), p = down ? t.start : t.stairDown; sfx('door'); enterMap(ev.to, p[0], p[1]);
    log(down ? 'You go down the stair.' : 'You climb the stair.', 'note');
  });
}
// ---- pedestals: a ward for half a day, once a day ----
function addBuffKeep(id, minutes, pow) { const b = G.buffs[id]; addBuff(id, Math.max(minutes, b ? b.until - G.time : 0), Math.max(pow, b ? b.pow : 0)); }
function touchPedestal(o) {
  const m = G.map, st = mapState(m), day = dayOf(), k = 'ped_' + o.id;
  if (st[k] === day) { log('The pedestal is cold under your hand. Its power will return tomorrow.', 'dim'); return; }
  st[k] = day; const pow = clamp(3 + Math.round(DUNGEONS[m.id].lvl / 4), 4, 12); addBuffKeep(o.buff, 720, pow); sfx('buff'); uiDirty = true;
  log('You lay a hand on the pedestal. ' + BUFFS[o.buff] + ' settles on the whole party, and will last half a day.', 'good');
  addParts(o.x, o.y, tileH(m, o.x, o.y) + 2, 26, '#fff275', { rise: 30, g: -18, life: 1 }); flashHeroes();
}
// ---- shrines: a lasting gain in the shrine's month, once in each year; a small blessing on any other day ----
function prayShrine(o) {
  const s = SHRINES[o.id], P_ = G.party, day = dayOf(), month = Math.floor(day / 28) % 12, year = Math.floor(day / 336), yk = 'shry_' + o.id, dk = 'shrd_' + o.id;
  const what = s.stat ? '+' + s.n + ' ' + STAT_NAME[s.stat] : '+' + s.n + ' ' + RES_NAME[s.res] + ' resistance';
  if (month === s.month && G.flags[yk] !== year + 1) {
    G.flags[yk] = year + 1; G.flags[dk] = day + 1;
    for (const ch of P_.members) { if (s.stat) ch.stats[s.stat] += s.n; else { ch.res = ch.res || {}; ch.res[s.res] = (ch.res[s.res] || 0) + s.n; } dirty(ch); }
    sfx('levelup'); addParts(o.x, o.y, tileH(G.map, o.x, o.y) + 3, 34, '#fff275', { rise: 30, g: -20, life: 1.1 }); uiDirty = true;
    msgBox(s.name, 'It is ' + MONTHS[s.month] + ', and the shrine is awake. Warmth rises through the stone as you kneel. Everyone in the party gains <b>' + what + '</b>, permanently.<br><br><small>The shrine will give this again in ' + MONTHS[s.month] + ' of next year.</small>');
    return;
  }
  const again = month === s.month ? 'The shrine has given its gift for this year. It will give again in ' + MONTHS[s.month] + ' of next year.' : 'This shrine is sacred to the month of ' + MONTHS[s.month] + '. Pray here in that month and it will give the whole party ' + what + ', permanently.';
  if (G.flags[dk] === day + 1) { msgBox(s.name, 'You have prayed here today. The shrine is quiet.<br><br><small>' + again + '</small>'); return; }
  G.flags[dk] = day + 1; addBuffKeep('bless', 360, 3); sfx('buff'); uiDirty = true;
  for (const ch of P_.members) if (!ch.cond.dead) healChar(ch, Math.ceil(maxHP(ch) * 0.1));
  addParts(o.x, o.y, tileH(G.map, o.x, o.y) + 3, 16, '#fff275', { rise: 24, g: -14, life: 0.9 });
  msgBox(s.name, 'You kneel a while and rise with a lighter heart. The party is blessed for six hours.<br><br><small>' + again + '</small>');
}
// ---- named wells: each does its own work, once a day ----
function drinkWell(o) {
  const w = WELLS[o.id], m = G.map, st = G.mapState[m.id], day = dayOf(), k = 'well_' + o.id;
  if (st[k] === day) { log('You have drunk from ' + w.name + ' today. It will do nothing more for you until tomorrow.', 'dim'); return; }
  st[k] = day; const bad = !!w.risk && chance(w.risk.p), share = (ch, f) => Math.ceil(maxHP(ch) * f);
  for (const ch of G.party.members) {
    if (ch.cond.dead || ch.cond.stone) continue;
    if (bad) { const r = w.risk; if (r.cond) setCond(ch, r.cond[0], r.cond[1]); if (r.cond2) setCond(ch, r.cond2[0], r.cond2[1]); if (r.hurt && ch.hp > 1) ch.hp = Math.max(1, ch.hp - share(ch, r.hurt)); continue; }
    if (w.cure) cure(ch, w.cure); if (w.heal) healChar(ch, share(ch, w.heal)); if (w.sp) ch.sp = Math.min(maxSP(ch), ch.sp + Math.ceil(maxSP(ch) * w.sp));
    if (w.hurt && ch.hp > 1) ch.hp = Math.max(1, ch.hp - share(ch, w.hurt));
  }
  if (!bad) for (const b of [w.buff, w.buff2]) if (b) addBuffKeep(b[0], b[1], b[2]);
  log(w.name + '. ' + (bad ? w.bad : w.text), bad ? 'bad' : 'good'); sfx(bad ? 'hurt' : 'drink'); if (bad || w.hurt) flashHeroes(); uiDirty = true;
  addParts(o.x, o.y, tileH(m, o.x, o.y) + 2, 16, bad ? '#8e478c' : '#8aebf1', { rise: 22, g: -10, life: 0.8 });
}
// ---- how the things without blocks of their own are drawn ----
const THING_ART = {
  stairup: pad17(['..........wwwww.', '..........wGGGK.', '.......wwwwGGGK.', '.......wGGGgggK.', '....wwwwGGGgggK.', '....wGGGgggKKKK.', '.wwwwGGGgggK....', '.wGGGgggKKKK....', '.KKKKKKKK.......'], 5),
  stairdown: pad17(['..KKKKKKKKKKKK..', '..KwwwwkkkkkkK..', '..KGGGGkkkkkkK..', '..KkkkwwwwkkkK..', '..KkkkGGGGkkkK..', '..KkkkkkkwwwwK..', '..KkkkkkkGGGGK..', '..KKKKKKKKKKKK..'], 7),
  lever: pad17(['..........RR....', '..........RR....', '.........wK.....', '........wK......', '.......wK.......', '......wK........', '.....wK.........', '...gGGGGGGg.....', '...GGGGGGGG.....', '...KKKKKKKK.....'], 4),
  leverdown: pad17(['...RR...........', '...RR...........', '....wK..........', '.....wK.........', '......wK........', '.......wK.......', '........wK......', '....gGGGGGGg....', '....GGGGGGGG....', '....KKKKKKKK....'], 4),
  pedestal: pad17(['......cYYc......', '.....cYWWYc.....', '......cYYc......', '.....wwwwww.....', '......GwwG......', '......GwwG......', '......GwwG......', '......GwwG......', '.....gGGGGg.....', '....KKKKKKKK....'], 4),
  pedestalcold: pad17(['......KggK......', '.....KgGGgK.....', '......KggK......', '.....wwwwww.....', '......GwwG......', '......GwwG......', '......GwwG......', '......GwwG......', '.....gGGGGg.....', '....KKKKKKKK....'], 4),
};
let THING_SPR = null;
function thingSprites() { THING_SPR = {}; for (const k in THING_ART) { const c = mkCanvas(16, 17); drawArt(c.getContext('2d'), THING_ART[k], 0, 0, TIER_PAL[0]); THING_SPR[k] = c; } return THING_SPR; }
// draws a stair, a teleporter, a pedestal's light or a lever; true if it drew the object
function drawThing(ctx, o, fx, fy, time) {
  const k = o.k; if (k !== 'stair' && k !== 'pad' && k !== 'pedestal' && k !== 'lever') return false;
  const S = THING_SPR || thingSprites(), hl = RN.hoverObj === o;
  if (hl) { ctx.globalAlpha = 0.6; ctx.drawImage(IMG.marks, 16, 0, 16, 7, fx - 16, fy - 8, 32, 14); ctx.globalAlpha = 1; }
  if (k === 'stair') {
    const down = o.dir === 'down', b = Math.round(Math.sin(time * 3) * 2), ay = fy - 44 + b;
    ctx.drawImage(S[down ? 'stairdown' : 'stairup'], 0, 0, 16, 17, fx - 16, fy - 26, 32, 34);
    ctx.fillStyle = '#302c2e'; ctx.fillRect(fx - 3, ay - 1, 6, 14); ctx.fillRect(fx - 7, down ? ay + 5 : ay + 1, 14, 6);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(fx - 1, ay + 1, 2, 10);
    if (down) { ctx.fillRect(fx - 5, ay + 7, 10, 2); ctx.fillRect(fx - 3, ay + 9, 6, 2); } else { ctx.fillRect(fx - 5, ay + 3, 10, 2); ctx.fillRect(fx - 3, ay + 1, 6, 2); }
    return true;
  }
  if (k === 'pad') {
    RN.lights.push(fx, fy - 6, 46, 0);
    for (let q = 0; q < 10; q++) { const a = time * 1.6 + q * Math.PI / 5, px = fx + Math.round(Math.cos(a) * 13), py = fy + Math.round(Math.sin(a) * 6.5); ctx.fillStyle = q & 1 ? '#c8a0ff' : '#8aebf1'; ctx.fillRect(px - 1, py - 1, 2, 2); }
    for (let q = 0; q < 4; q++) { const t = (time * 0.7 + q * 0.25) % 1, a = q * 2.1 + 0.6, px = fx + Math.round(Math.cos(a) * 7), py = fy - 2 - Math.round(t * 30); ctx.globalAlpha = 1 - t; ctx.fillStyle = q & 1 ? '#ffffff' : '#c8a0ff'; ctx.fillRect(px - 1, py - 2, 2, 4); }
    ctx.globalAlpha = 1; return true;
  }
  if (k === 'pedestal') {
    const cold = (G.mapState[G.map.id] || {})['ped_' + o.id] === dayOf();
    ctx.drawImage(S[cold ? 'pedestalcold' : 'pedestal'], 0, 0, 16, 17, fx - 16, fy - 26, 32, 34); if (cold) return true;
    RN.lights.push(fx, fy - 18, 52, 0);
    for (let q = 0; q < 4; q++) { const t = (time * 0.6 + q / 4) % 1, a = q * 2.3 + time; ctx.globalAlpha = 1 - t; ctx.fillStyle = '#fff275'; ctx.fillRect(fx + Math.round(Math.cos(a) * 7) - 1, fy - 20 - Math.round(t * 20), 2, 2); }
    ctx.globalAlpha = 1; return true;
  }
  ctx.drawImage(o.pulled ? S.leverdown : S.lever, 0, 0, 16, 17, fx - 16, fy - 26, 32, 34);
  if (!o.pulled) { ctx.fillStyle = '#8aebf1'; ctx.globalAlpha = 0.5 + Math.sin(time * 4) * 0.3; ctx.fillRect(fx + 4, fy - 26, 4, 4); ctx.globalAlpha = 1; }
  return true;
}
