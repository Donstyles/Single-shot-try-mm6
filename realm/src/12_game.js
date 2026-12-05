// ===== Game state, maps, time, movement, interaction =====
var G = { mode: 'title', party: null, map: null, time: 480, flags: {}, quests: {}, kills: {}, mapState: {}, buffs: {}, visited: {}, shops: {}, notes: [], tb: false, target: null, opts: { sfx: 1, music: 1, diff: 1 }, nightK: 0, duskK: 0, waterWalk: false, stats: { kills: 0, steps: 0 } };
window.G = G;
const MAPS = {};
const KEEPER_ROWS = [2, 4, 6, 8, 10, 12];   // the figures a keeper without a story of their own may be drawn as
const PARTY_SPEED = 4.8; // tiles per second: a walk, so that distance means something
const DIR_NAME = { N: 'north-east', S: 'south-west', W: 'north-west', E: 'south-east' }; // screen-relative: north is up
function hint(key, text) { if (!G.flags) return; if (G.flags['h_' + key]) return; G.flags['h_' + key] = 1; if (typeof uiHint === 'function') uiHint(text); }
function log(text, cls) { if (typeof uiLog === 'function') uiLog(text, cls); }
function partyBuff(id) { return G.buffs[id] ? G.buffs[id] : null; }
function addBuff(id, minutes, pow) { G.buffs[id] = { until: G.time + minutes, pow: pow || 0 }; G.waterWalk = !!G.buffs.tidewalk; }
function dayOf(t) { return Math.floor((t == null ? G.time : t) / 1440); }
function hourOf(t) { return ((t == null ? G.time : t) % 1440) / 60; }
function timeStr() { const h = Math.floor(hourOf()), m = Math.floor(G.time % 60); const d = dayOf(); return DAYS[d % 7] + ', ' + ((d % 28) + 1) + ' ' + MONTHS[Math.floor(d / 28) % 12] + ', Year ' + (412 + Math.floor(d / 336)) + ' · ' + (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m; }
function updateSky() {
  const h = hourOf(); let n = 0, d = 0;
  if (h >= 20.5 || h < 4.5) n = 1; else if (h >= 18.5) n = (h - 18.5) / 2; else if (h < 6.5) n = 1 - (h - 4.5) / 2;
  if (h >= 17 && h < 20) d = 1 - Math.abs(h - 18.5) / 1.5; else if (h >= 4.5 && h < 7.5) d = 1 - Math.abs(h - 6) / 1.5;
  G.nightK = n * 0.85; G.duskK = Math.max(0, d) * 0.8;
}
function isMapOutdoor(id) { return !!REGIONS[id]; }
function getMap(id) {
  if (MAPS[id]) return MAPS[id];
  // a region is built in blocks and its plan read back; a dungeon is planned and then raised into blocks
  // (a level below a dungeon's first is a map of its own, 'catacombs:2', with its own entry in DUNGEONS: see 10c_depths.js)
  const m = REGIONS[id] ? blockRegion(REGIONS[id]) : blockDungeon(DUNGEONS[id], DUNGEONS[id].gen === 'spire' ? genSpire(DUNGEONS[id]) : furnishDelve(DUNGEONS[id], genDungeon(DUNGEONS[id])));
  m.p0 = m.p.slice(); MAPS[id] = m; return m;
}
function saveMapState() {
  const m = G.map; if (!m) return; const st = G.mapState[m.id]; if (!st) return;
  st.mons = m.mons.filter(o => o.hp > 0).map(o => [o.id, o.x, o.y, Math.round(o.hp), o.home[0], o.home[1]]);
  st.seen = packBits(m.seen); st.t = G.time;
  st.loot = m.objs.filter(o => o.k === 'loot' && !o.gone).map(o => ({ x: o.x, y: o.y, items: o.items, gold: o.gold }));
}
function mkMon(id, x, y, hp, hx, hy) {
  const d = MON[id]; if (!d) return null;
  return { id, x, y, vx: x, vy: y, hp: hp == null ? d.hp : hp, mhp: d.hp, rec: 0.5 + Math.random() * 1.5, state: 'idle', face: rnd(4), home: [hx == null ? x : hx, hy == null ? y : hy], atk: 0, flash: 0, mv: null, wt: Math.random() * 4, para: 0, sleep: 0, fear: 0, slow: 0, hex: 0, poison: 0, stone: 0, alertT: 0 };
}
function spawnMonsters(m, st) {
  const out = [];
  const R = mulberry32(hashStr(m.id) + (st.epoch || 0) * 977);
  const free = (x, y) => canStand(m, x, y) && !out.some(o => o.x === x && o.y === y) && !m.ev[y * m.w + x] && !m.objs.some(o => o.x === x && o.y === y && o.block);
  for (const s of m.spawn) {
    if (s.k === 'mon') { if (MON[s.id].boss && G.flags['kill_' + s.id]) continue; if (free(s.x, s.y)) out.push(mkMon(s.id, s.x, s.y)); else { const p = nearestFree(m, s.x, s.y, 4); if (p) out.push(mkMon(s.id, p[0], p[1])); } }
    else if (s.k === 'camp') { for (const id of s.mons) { for (let k = 0; k < 20; k++) { const x = s.x + Math.floor(R() * 7) - 3, y = s.y + Math.floor(R() * 7) - 3; if (free(x, y)) { out.push(mkMon(id, x, y)); break; } } } }
  }
  const def = REGIONS[m.id];
  if (def && def.scatter) {
    const tbl = []; for (const [id, w] of def.scatter.mons) for (let k = 0; k < w; k++) tbl.push(id);
    // the counts in the region table were written for lands 80 tiles square; a land of 208 holds twice as many, so the wilds are not empty
    let n = def.scatter.n * (def.scatter.n < 100 && m.w >= 160 ? 2 : 1), guard = 0;
    while (n > 0 && guard++ < 12000) {
      const x = 3 + Math.floor(R() * (m.w - 6)), y = 3 + Math.floor(R() * (m.d - 6)), i = y * m.w + x;
      if (!free(x, y) || m.fix[i]) continue;
      if ((m.towns || []).some(t => cheb(x, y, t.x, t.y) < t.r + 7)) continue;
      if (['N', 'S', 'W', 'E'].some(g => cheb(x, y, m.gates[g][0], m.gates[g][1]) < 9)) continue;
      // small packs
      const id = tbl[Math.floor(R() * tbl.length)]; const pack = 1 + Math.floor(R() * 3);
      for (let k = 0; k < pack && n > 0; k++) { const px = x + (k ? Math.floor(R() * 5) - 2 : 0), py = y + (k ? Math.floor(R() * 5) - 2 : 0); if (free(px, py) && !m.fix[py * m.w + px]) { out.push(mkMon(k && R() < 0.4 ? tbl[Math.floor(R() * tbl.length)] : id, px, py)); n--; } }
    }
  }
  return out;
}
function mkObj(m, s, st) {
  const o = { k: s.k, id: s.id, x: s.x, y: s.y, block: 1 };
  if (s.k === 'npc') { const n = NPCS[s.id]; if (!n) return null; o.row = n.row; o.tint = n.tint; o.face = (s.x + s.y) & 1; o.npc = s.id; }
  else if (s.k === 'keeper') { const b = BUILDINGS[s.bld], n = b && b.npcs && NPCS[b.npcs[0]]; o.row = n ? n.row : KEEPER_ROWS[hashStr(s.bld) % KEEPER_ROWS.length]; o.tint = n ? n.tint : null; o.face = 0; o.bld = s.bld; o.tx = s.tx; o.ty = s.ty; }
  else if (s.k === 'chest') { o.spr = 'chest'; o.tl = s.tl; o.key = s.key; o.items = s.items; o.big = s.big; o.open = st.open[s.id] !== undefined; o.req = s.id === 'ws_cache' ? 'ws_all' : null; }
  else if (s.k === 'obelisk') { o.spr = 'obelisk'; o.glow = '#8aebf1'; o.used = !!G.flags['ws_' + s.id]; o.built = s.built; }
  else if (s.k === 'altar') { o.spr = 'altar'; o.glow = '#fff275'; o.stat = s.stat; o.res = s.res; o.used = !!G.flags['altar_' + s.id]; o.built = s.built; }
  else if (s.k === 'stairs') { o.spr = 'stairs'; o.block = 0; }
  else if (s.k === 'stele') { o.spr = 'tomb'; o.n = s.n; }
  else if (s.k === 'bell') { o.spr = 'bell'; }
  else if (s.k === 'font') { o.spr = 'fountain'; o.glow = '#8aebf1'; o.used = !!st.gone[s.id]; }
  else if (s.k === 'gate') { o.key = s.key; o.lever = s.lever; o.nodraw = 1; o.lh = 58; if (st.gone[s.id]) return null; }
  else if (s.k === 'prisoner') { if (G.flags['freed_' + s.id]) return null; const n = NPCS[s.id]; o.row = n.row; o.tint = n.tint; o.face = 0; o.npc = s.id; o.prisoner = 1; }
  else return mkThing(m, s, st, o);   // doors, levers, teleporters, stairs between levels, pedestals, shrines, wells
  return o;
}
function enterMap(id, x, y, opt) {
  opt = opt || {};
  saveMapState();
  const m = getMap(id);
  m.p.set(m.p0);
  const known = !!G.mapState[id], st = G.mapState[id] || (G.mapState[id] = { open: {}, gone: {}, pick: [], epoch: 0, traps: {}, doors: {} });
  // what a save remembers of a dungeon as it was laid out before: forgotten, and the party set down at the way in
  if (!m.outdoor && !m.vista && st.dv !== DELVE_V) { if (known) { st.mons = null; st.seen = null; st.pick = []; st.traps = {}; st.loot = (st.loot || []).filter(l => (l.items || []).some(it => ITEMS[it.id] && ITEMS[it.id].kind === 'quest')).map(l => Object.assign(l, { x: m.start[0], y: m.start[1] })); x = m.start[0]; y = m.start[1]; } st.dv = DELVE_V; }
  if (st.mons && st.respawnAt && G.time > st.respawnAt) { st.mons = null; st.pick = []; st.epoch++; st.loot = (st.loot || []).filter(l => (l.items || []).some(it => ITEMS[it.id] && ITEMS[it.id].kind === 'quest')); }
  for (const idx of st.pick) m.p[idx] = m.p0[idx] === P.GOLD ? 0 : P.PICKED;
  if (st.seen) unpackBits(st.seen, m.seen); else m.seen.fill(0);
  m.vis.fill(0);
  for (const k in m.ev) if (m.ev[k].type === 'trap') { m.ev[k].done = !!st.traps[k]; m.ev[k].found = false; }
  m.objs = []; for (const s of m.spawn) { const o = mkObj(m, s, st); if (o) m.objs.push(o); }
  for (const l of st.loot || []) m.objs.push({ k: 'loot', x: l.x, y: l.y, items: l.items, gold: l.gold, block: 0, icon: l.items && l.items[0] ? itemIcon(l.items[0]) : 'coin' });
  if (st.mons) m.mons = st.mons.map(a => mkMon(a[0], a[1], a[2], a[3], a[4], a[5])).filter(Boolean);
  else { m.mons = spawnMonsters(m, st); st.respawnAt = G.time + (m.outdoor ? 28 : 84) * 1440; }
  G.map = m; G.target = null; showMap(m);
  const P_ = G.party; P_.map = id;
  if (!canStand(m, x, y)) { const p = nearestFree(m, x, y, 8); if (p) { x = p[0]; y = p[1]; } }
  P_.x = x; P_.y = y; P_.trail = [{ x, y }]; P_.mv = null; P_.path = null; P_.goal = null;
  // the others stand behind the first, each on ground of their own where there is room
  for (let k = 1; k < 4; k++) { const prev = P_.trail[k - 1]; let put = null; for (const [dx, dy] of DIRS8) { const nx = prev.x + dx, ny = prev.y + dy; if (!inMap(m, nx, ny) || m.ev[ny * m.w + nx] || P_.trail.some(t => t.x === nx && t.y === ny) || !stepOK(m, prev.x, prev.y, nx, ny) || m.objs.some(o => !o.gone && o.block && o.x === nx && o.y === ny) || m.mons.some(mo => mo.hp > 0 && mo.x === nx && mo.y === ny)) continue; put = { x: nx, y: ny }; break; } P_.trail.push(put || { x: prev.x, y: prev.y }); }
  P_.vis = [0, 1, 2, 3].map(i => ({ x: P_.trail[i].x, y: P_.trail[i].y, fx: P_.trail[i].x, fy: P_.trail[i].y, tx: P_.trail[i].x, ty: P_.trail[i].y, face: P_.vis && P_.vis[i] ? P_.vis[i].face : 0, atk: 0, flash: 0 }));
  rebuildOcc(m); computeFlow(m); computeFOV(m, x, y, m.outdoor ? 16 : 9);
  RN.camSnap = true; FX.parts = []; FX.projs = []; FX.floats = []; RN.marks = null;
  if (m.towns) for (const t of m.towns) if (cheb(x, y, t.x, t.y) <= t.r) G.visited[t.id] = 1;
  if (!opt.quiet && !m.outdoor && DUNGEONS[id].intro && !G.flags['intro_' + id]) { G.flags['intro_' + id] = 1; log(DUNGEONS[id].intro, 'quest'); }
  if (!opt.quiet) { const d = DUNGEONS[id]; banner(m.name, m.outdoor ? (REGIONS[id].lvl ? 'Danger: level ' + REGIONS[id].lvl + '+' : '') : d.depth > 1 ? d.of + ' · ' + ORDINAL[d.depth] + ' level of ' + d.floors : 'Dungeon · level ' + d.lvl + (d.floors > 1 ? ' · first level of ' + d.floors : '')); }
  if (typeof musicFor === 'function') musicFor(m);
  if (typeof updateHUD === 'function') updateHUD(true);
  if (!opt.noSave && typeof autosave === 'function') autosave();
}
// ---- time & simulation ----
function advanceTime(minutes) {
  G.time += minutes;
  let faded = null;
  for (const k in G.buffs) if (G.buffs[k].until <= G.time) { delete G.buffs[k]; if (BUFFS[k]) log(BUFFS[k] + ' fades.', 'dim'); if (k === 'fly' || k === 'feather' || k === 'tidewalk' || k === 'ember') faded = faded === 'fly' ? faded : k; }
  G.waterWalk = !!G.buffs.tidewalk;
  if (faded && G.map && G.mode === 'play') settleParty(faded);   // no one is left standing on water, on fire or on a height with no way down
  updateSky();
  societyTick();   // drink wears off; each new week the bank adds its interest and unpaid fines grow
  const P_ = G.party; if (P_ && P_.hires && P_.hires.length) { const wk = Math.floor(dayOf() / 7); if (P_.wageWeek == null) P_.wageWeek = wk; while (P_.wageWeek < wk && P_.hires.length) { P_.wageWeek++; for (const h of P_.hires.slice()) { const w = Math.round(HIRELINGS[h].fee / 5); if (P_.gold >= w) { P_.gold -= w; } else { P_.hires.splice(P_.hires.indexOf(h), 1); log('Unpaid, your ' + HIRELINGS[h].n + ' leaves the party.', 'bad'); } } if (P_.hires.length) log('You pay your hirelings their weekly wage.', 'dim'); } }
}
let condTick = 0;
function simulate(dt) {
  advanceTime(dt);
  const P_ = G.party, m = G.map;
  // the bell on the summit tolls until its keeper is at rest
  if (m.tall && !G.flags['kill_' + DUNGEONS[m.id].boss]) { m.tollT = (m.tollT == null ? 9 : m.tollT) - dt; if (m.tollT <= 0) { m.tollT = 24 + Math.random() * 10; sfx('bell'); RN.toll = 1; RN.shake = Math.max(RN.shake, 0.5); if (!m.tolled) { m.tolled = 1; log('Far above, the bell tolls.', 'note'); } } }
  // party movement
  if (P_.mv) {
    P_.mv.t += dt / P_.mv.dur; const k = Math.min(1, P_.mv.t);
    for (let i = 0; i < 4; i++) { const v = P_.vis[i]; v.x = lerp(v.fx, v.tx, k); v.y = lerp(v.fy, v.ty, k); }
    if (k >= 1) { P_.mv = null; afterStep(); }
  }
  // recovery & conditions
  for (const ch of P_.members) {
    if (ch.rec > 0 && canAct(ch)) ch.rec -= dt;
    for (const c of ['sleep', 'para', 'fear', 'poison']) if (ch.cond[c] && ch.cond[c] < 1e8) { ch.cond[c] -= dt; if (ch.cond[c] <= 0) delete ch.cond[c]; }
  }
  condTick += dt;
  if (condTick >= 4) {
    condTick = 0;
    for (const ch of P_.members) {
      if (ch.cond.dead) continue;
      if (ch.cond.poison && ch.hp > 0) { const d = Math.max(1, Math.round(maxHP(ch) * 0.025)); ch.hp -= d; if (ch.hp <= 0) { ch.hp = 0; ch.cond.uncon = 1e9; log(ch.name + ' succumbs to poison.', 'bad'); } }
      if (G.buffs.regen && ch.hp > 0 && !ch.cond.poison) healChar(ch, 1 + Math.floor(G.buffs.regen.pow / 2));
    }
    if (m.outdoor === false && m.theme === THEME.lava) { /* heat haze flavour only */ }
    checkDefeat();
  }
  updateMonsters(dt);
  updateProjectiles(dt);
  // lava / mire hazard when tidewalking is off handled by walkability
}
function tbWaiting() { // in turn-based mode: is the sim paused waiting for the player?
  if (!G.tb) return false; const P_ = G.party;
  if (P_.mv || FX.projs.some(p => p.t < 3)) return false;
  return P_.members.some(ch => canAct(ch) && ch.rec <= 0);
}
function anyHostileNear(r) { const P_ = G.party; return G.map.mons.some(mo => mo.hp > 0 && mo.state === 'hunt' && cheb(mo.x, mo.y, P_.x, P_.y) <= (r || 12)); }
// ---- party movement ----
function partyStep(dx, dy) {
  const P_ = G.party, m = G.map; if (P_.mv) return false;
  let nx = P_.x + dx, ny = P_.y + dy;
  const lead = P_.vis[0];
  const mo = inMap(m, nx, ny) ? m.occ[ny * m.w + nx] : 0;
  if (mo > 0) { const mon = m.mons[mo - 1]; if (mon && mon.hp > 0) { G.target = mon; partyAttack(mon); return false; } }
  if (mo === -2) { const o = m.objs.find(o => !o.gone && o.x === nx && o.y === ny); if (o) { for (let i = 0; i < 4; i++) P_.vis[i].face = i ? P_.vis[i].face : facingFrom(dx, dy, lead.face); interact(o); } return false; }
  if (!partyStepOK(m, P_.x, P_.y, nx, ny)) {
    // edge travel
    if (m.outdoor && !inMap(m, nx, ny)) { edgeTravel(nx, ny); return false; }
    if (dx && dy) { if (partyStepOK(m, P_.x, P_.y, P_.x + dx, P_.y) && !m.occ[P_.y * m.w + P_.x + dx]) { dy = 0; } else if (partyStepOK(m, P_.x, P_.y, P_.x, P_.y + dy) && !m.occ[(P_.y + dy) * m.w + P_.x]) { dx = 0; } else return false; nx = P_.x + dx; ny = P_.y + dy; }
    else {
      // harvest / use prop by bumping
      if (inMap(m, nx, ny)) { const i = ny * m.w + nx, p = m.p[i]; if (p && (PROPDEF[p].harvest || p === P.FOUNTAIN || p === P.WELL)) { useProp(nx, ny); return false; } }
      const alt = dx === 0 ? [[-1, dy], [1, dy]] : [[dx, -1], [dx, 1]]; let ok = null;
      for (const [ax, ay] of alt) { const tx = P_.x + ax, ty = P_.y + ay; if (partyStepOK(m, P_.x, P_.y, tx, ty) && !m.occ[ty * m.w + tx] && !m.ev[ty * m.w + tx]) { ok = [ax, ay]; break; } }
      if (!ok) return false; dx = ok[0]; dy = ok[1]; nx = P_.x + dx; ny = P_.y + dy;
    }
  }
  if (m.occ[ny * m.w + nx] > 0 || m.occ[ny * m.w + nx] === -2) return false;
  // commit
  for (const t of P_.trail) m.occ[t.y * m.w + t.x] = 0;
  const old = P_.trail.map(t => ({ x: t.x, y: t.y }));
  P_.trail = [{ x: nx, y: ny }, old[0], old[1], old[2]];
  for (const t of P_.trail) m.occ[t.y * m.w + t.x] = -1;
  for (let i = 0; i < 4; i++) { const v = P_.vis[i]; v.fx = old[i].x; v.fy = old[i].y; v.tx = P_.trail[i].x; v.ty = P_.trail[i].y; if (v.fx !== v.tx || v.fy !== v.ty) v.face = facingFrom(v.tx - v.fx, v.ty - v.fy, v.face); }
  P_.x = nx; P_.y = ny; P_.mv = { t: 0, dur: 1 / (PARTY_SPEED * (G.buffs.haste ? 1.15 : 1)) * ((dx && dy) ? 1.25 : 1) };
  G.stats.steps++;
  computeFlow(m);
  return true;
}
function edgeTravel(nx, ny) {
  const m = G.map, def = REGIONS[m.id]; let dir = null;
  if (ny < 0) dir = 'N'; else if (ny >= m.d) dir = 'S'; else if (nx < 0) dir = 'W'; else if (nx >= m.w) dir = 'E';
  const nb = dir && regionNeighbor(def, dir); if (!nb) return;
  if (anyHostileNear(6)) { log('You cannot leave while enemies are upon you!', 'bad'); return; }
  const opp = { N: 'S', S: 'N', W: 'E', E: 'W' }[dir]; const g = gateOf(nb, opp), S2 = nb.size || 80;
  const tx = clamp(g[0], 1, S2 - 2), ty = clamp(g[1], 1, S2 - 2);
  advanceTime(hired('guide') ? 120 : 240); log('You travel ' + DIR_NAME[dir] + ' into ' + nb.name + '.', 'note');
  enterMap(nb.id, tx, ty);
}
function afterStep() {
  const P_ = G.party, m = G.map, i = P_.y * m.w + P_.x;
  computeFOV(m, P_.x, P_.y, m.outdoor ? 16 : 9);
  if (m.towns) for (const t of m.towns) if (!G.visited[t.id] && cheb(P_.x, P_.y, t.x, t.y) <= t.r) { G.visited[t.id] = 1; banner(t.name, 'Town'); }
  if (m.outdoor && m.open) for (const d of ['N', 'S', 'W', 'E']) if (m.open[d] && cheb(P_.x, P_.y, m.gates[d][0], m.gates[d][1]) <= 3 && m.gateNote !== d + G.mapState[m.id].epoch + dayOf()) { m.gateNote = d + G.mapState[m.id].epoch + dayOf(); const nb = regionNeighbor(REGIONS[m.id], d); log('The road runs ' + DIR_NAME[d] + ' into ' + nb.name + ' (danger level ' + nb.lvl + '+). Walk off the edge to travel.', 'note'); }
  if (m.p[i] === P.GOLD) { const g = 10 + rnd(20) * (1 + ((DUNGEONS[m.id] || {}).lvl || 1)); m.p[i] = 0; G.mapState[m.id].pick.push(i); const cut = findGold(g); log('You gather ' + g + ' gold' + cutNote(cut) + '.', 'gold'); sfx('coin'); }
  for (const o of m.objs) if (!o.gone && o.k === 'loot' && o.x === P_.x && o.y === P_.y) pickLoot(o);
  // spot traps
  if (!m.outdoor) {
    const per = bestSkill('perception').v;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const e = m.ev[(P_.y + dy) * m.w + P_.x + dx]; if (e && e.type === 'trap' && !e.found && !e.done && (dx || dy)) { if (rnd(20) + per * 2 >= 12 + e.lvl) { e.found = true; log('You spot a trap!', 'note'); sfx('spot'); P_.path = null; } else if (Math.abs(dx) <= 1 && Math.abs(dy) <= 1) e.tried = 1; } }
    searchSecrets();   // and secret doors, the same way
  }
  townWatch();   // the watch stops the notorious in the street
  const ev = m.ev[i];
  if (ev) {
    P_.path = null;
    if (ev.type === 'bld') openBuilding(ev.id);
    else if (ev.type === 'enter') tryEnterDungeon(ev.id);
    else if (ev.type === 'exit') { const d = DUNGEONS[m.id]; confirmBox('Leave ' + m.name + '?', () => { enterMap(d.out.map, d.out.x, d.out.y); }); }
    else if (ev.type === 'trap' && !ev.done) springTrap(ev, i);
    else stepEvent(ev);   // a stair between levels, a teleporter
  }
  if (m.outdoor && P_.path && !P_.path.length && !P_.goal && !WINS.length) { const d = P_.y === 0 ? 'N' : P_.y === m.d - 1 ? 'S' : P_.x === 0 ? 'W' : P_.x === m.w - 1 ? 'E' : null; const nb = d && regionNeighbor(REGIONS[m.id], d); if (nb) confirmBox('Travel on into <b>' + nb.name + '</b>?<br><small>Danger level ' + nb.lvl + '+</small>', () => edgeTravel(d === 'W' ? -1 : d === 'E' ? m.w : P_.x, d === 'N' ? -1 : d === 'S' ? m.d : P_.y)); }
  if (P_.goal && P_.path && !P_.path.length) { const g = P_.goal; P_.goal = null; P_.path = null; if (g.o) interact(g.o); else if (g.prop) useProp(g.prop[0], g.prop[1]); else if (g.mon) partyAttack(g.mon); }
}
function springTrap(ev, idx) {
  const P_ = G.party; ev.done = true; G.mapState[G.map.id].traps[idx] = 1;
  if (ev.found) { const ds = bestSkill('disarm'); if (rnd(20) + ds.v * 2 >= 8 + ev.lvl) { log((ds.who ? ds.who.name : 'The party') + ' disarms the trap.', 'good'); sfx('click'); giveXP(ev.lvl * 15); return; } }
  const el = { fire: 'fire', poison: 'poison', dart: 'phys', shock: 'shock' }[ev.kind]; const base = 4 + ev.lvl * 2;
  log('A ' + ev.kind + ' trap springs!', 'bad'); sfx('trap'); RN.shake = 3; addParts(P_.x, P_.y, tileH(G.map, P_.x, P_.y), 24, ELEM_COL[el], { sp: 40, life: 0.6 });
  for (const ch of P_.members) { if (ch.cond.dead) continue; if (rnd(100) < statBonus(effStat(ch, 'lck')) * 5) continue; damageChar(ch, base + rnd(base), el); if (ev.kind === 'poison' && chance(50)) setCond(ch, 'poison', 60); }
  flashHeroes(); checkDefeat();
}
function flashHeroes() { for (const v of G.party.vis) v.flash = 0.15; }
function tryEnterDungeon(id) {
  const d = DUNGEONS[id];
  if (d.req && d.req.item && !countItem(d.req.item)) { msgBox(d.name, d.req.msg); return; }
  confirmBox('Enter ' + d.name + '?<br><small>Recommended level ' + d.lvl + '+</small>', () => { const m = getMap(id); enterMap(id, m.start[0], m.start[1]); if (m.vista) hint('ledge', 'The stair is narrow and the fall is long. A strong blow can drive a foe over the edge, and archers above can loose down on you.'); else hint('dark', 'Dungeons are dark and remembered only where you have walked. Torchlight widens your light; the way out is where you came in.'); });
}
function pickLoot(o) {
  const P_ = G.party; let msg = [];
  if (o.gold) { const cut = findGold(o.gold); msg.push(o.gold + ' gold' + cutNote(cut)); o.gold = 0; sfx('coin'); }
  const left = [];
  for (const it of o.items || []) { if (giveItem(it)) { msg.push(itemName(it)); if (!it.idf) hint('unid', 'Unidentified items hide their powers. Try Identify in the inventory (needs the skill) or pay any shopkeeper.'); if (ITEMS[it.id].kind === 'herb') hint('herb', 'Herbs brew into potions: carry an Empty Bottle and use the herb from the inventory.'); } else left.push(it); }
  o.items = left; if (!left.length) o.gone = true; else log('Your packs are full.', 'bad');
  if (msg.length) { log('Found: ' + msg.join(', ') + '.', 'gold'); sfx('pick'); }
}
function dropLoot(x, y, items, gold) {
  const m = G.map; let o = m.objs.find(o => o.k === 'loot' && !o.gone && o.x === x && o.y === y);
  if (!o) { o = { k: 'loot', x, y, items: [], gold: 0, block: 0 }; m.objs.push(o); }
  o.items = o.items.concat(items || []); o.gold += gold || 0; o.icon = o.items[0] ? itemIcon(o.items[0]) : 'coin';
}
function useProp(x, y) {
  const m = G.map, i = y * m.w + x, p = m.p[i], pd = PROPDEF[p]; if (!pd) return;
  if (pd.harvest) {
    const it = mkItem(pd.harvest); const who = giveItem(it);
    if (!who) { log('Your packs are full.', 'bad'); return; }
    hint('herb', 'Herbs brew into potions: carry an Empty Bottle and use the herb from the inventory (<kbd>I</kbd>).');
    m.p[i] = P.PICKED; G.mapState[m.id].pick.push(i); log(who.name + ' gathers ' + ITEMS[pd.harvest].name + '.', 'good'); sfx('pick');
    addParts(x, y, tileH(m, x, y), 8, '#71aa34', { sp: 18 });
  } else if (p === P.FOUNTAIN || p === P.WELL) {
    const st = G.mapState[m.id], key = 'f' + i, day = dayOf();
    if (m.towns) for (const t of m.towns) if (cheb(x, y, t.x, t.y) <= t.r) G.visited[t.id] = 1;
    if (st[key] === day) { log('The water is cool. You are already refreshed today.', 'dim'); return; }
    st[key] = day; for (const ch of G.party.members) { if (ch.cond.dead) continue; healChar(ch, Math.ceil(maxHP(ch) * 0.3)); ch.sp = Math.min(maxSP(ch), ch.sp + Math.ceil(maxSP(ch) * 0.3)); cure(ch, ['weak']); }
    log('You drink deep. The party is refreshed.', 'good'); sfx('heal'); addParts(x, y, tileH(m, x, y), 14, '#8aebf1', { rise: 20, g: -10 });
  }
}
function objName(o) {
  if (o.npc) return NPCS[o.npc].name; if (o.k === 'keeper') return BUILDINGS[o.bld].keeper || BUILDINGS[o.bld].name; if (o.k === 'chest') return o.open ? 'Opened chest' : (o.big ? 'Great chest' : 'Chest'); if (o.k === 'obelisk') return 'Waystone';
  if (o.k === 'altar') return 'Altar'; if (o.k === 'font') return o.used ? 'Dry font' : 'Healing font'; if (o.k === 'gate') return 'Barred gate'; if (o.k === 'stairs') return 'Way out'; if (o.k === 'stele') return 'Pilgrim’s stone'; if (o.k === 'bell') return 'The Last Bell'; if (o.k === 'loot') return 'Loot'; return thingName(o);
}
function npcMark(o) {
  if (!o.npc) return null; if (o.prisoner) return '!';
  for (const id in QUESTS) { const q = QUESTS[id], s = questState(id); if ((q.turnin || q.giver) === o.npc && s === 1 && questReady(id)) return '?'; if (q.giver === o.npc && s === 0 && !q.hidden && questAvailable(id)) return '!'; }
  return null;
}
let bldMarkCache = {}, bldMarkT = -1;
function bldMark(bid) {
  const t = Math.floor(RN.time * 2); if (t !== bldMarkT) { bldMarkT = t; bldMarkCache = {}; }
  if (bid in bldMarkCache) return bldMarkCache[bid];
  const b = BUILDINGS[bid]; let r = null; if (b && b.npcs) for (const n of b.npcs) { const k = npcMark({ npc: n }); if (k === '?') { r = '?'; break; } if (k) r = k; }
  return (bldMarkCache[bid] = r);
}
function interact(o) {
  const m = G.map, P_ = G.party; if (o.gone) return;
  if (o.k === 'keeper') { if (P_.x === o.tx && P_.y === o.ty) openBuilding(o.bld); else walkTo(o.tx, o.ty); return; }   // the keeper stands behind the counter; the party comes up to it
  if (cheb(o.x, o.y, P_.x, P_.y) > 1 && !G.farHand) { walkTo(o.x, o.y, { o }); return; }
  if (o.npc) {
    if (shunned(o)) return;   // the people of a town will not speak with those they fear
    if (o.prisoner) { openDialog(o.npc, { onClose: () => { G.flags['freed_' + o.id] = 1; o.gone = true; rebuildOcc(m); log(NPCS[o.npc].name + ' has been freed!', 'good'); giveXP(300, true); } }); return; }
    openDialog(o.npc); return;
  }
  if (useThing(o)) return;   // a door, a lever, a teleporter, a stair, a pedestal, a shrine, a well
  if (o.k === 'chest') { openChest(o); return; }
  if (o.k === 'obelisk') { readWaystone(o); return; }
  if (o.k === 'stele') { const d = DUNGEONS[m.id]; sfx('talk'); msgBox('Pilgrim’s stone', '<p class="verse">' + ((d.steles || [])[o.n] || '') + '</p>'); return; }
  if (o.k === 'bell') { log(G.flags['kill_' + DUNGEONS[m.id].boss] ? 'The bell hangs still. The wind moves around it and does not wake it.' : 'The bell swings with no hand upon it.', 'note'); return; }
  if (o.k === 'font') {
    if (o.used) { log('The font is dry.', 'dim'); return; }
    o.used = true; G.mapState[m.id].gone[o.id] = 1; for (const ch of P_.members) { if (ch.cond.dead) continue; cure(ch, ['weak', 'poison', 'fear', 'sleep']); healChar(ch, Math.ceil(maxHP(ch) * 0.6)); ch.sp = Math.min(maxSP(ch), ch.sp + Math.ceil(maxSP(ch) * 0.6)); }
    log('Cold, clean water. The party is restored, and the font runs dry.', 'good'); sfx('heal'); addParts(o.x, o.y, tileH(m, o.x, o.y), 20, '#8aebf1', { rise: 26, g: -12, life: 0.9 }); uiDirty = true; return;
  }
  if (o.k === 'altar') { prayAltar(o); return; }
  if (o.k === 'gate') { useGate(o); return; }   // a key opens it, or a lever somewhere else
  if (o.k === 'loot') pickLoot(o);
}
function readWaystone(o) {
  const n = +o.id.slice(2) - 1; const first = !G.flags['ws_' + o.id];
  G.flags['ws_' + o.id] = 1; o.used = true;
  let cnt = 0; for (let i = 1; i <= 9; i++) if (G.flags['ws_ws' + i]) cnt++;
  if (first) { giveXP(300 * (n + 1), true); if (!G.quests.sq_waystones) { G.quests.sq_waystones = { s: 1 }; log('New quest: The Nine Waystones', 'quest'); } sfx('quest'); }
  let txt = '<p class="verse">“' + WAYSTONE_LINES[n] + '”</p><p>Waystones read: ' + cnt + ' of 9.</p>';
  if (cnt >= 9 && !G.flags.ws_all) { G.flags.ws_all = 1; txt += '<p><b>The stone hums, and far away something in the earth of Greenhollow answers.</b></p>'; }
  msgBox('Waystone ' + ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'][n], txt); checkAutoQuests();
}
function prayAltar(o) {
  if (G.flags['altar_' + o.id]) { msgBox('Altar', 'The altar is cold and silent. Its gift has been given.'); return; }
  G.flags['altar_' + o.id] = 1; o.used = true; sfx('levelup');
  if (o.stat) { for (const ch of G.party.members) { ch.stats[o.stat] += 5; dirty(ch); } msgBox('Altar of ' + STAT_NAME[o.stat], 'Warmth floods through you. Everyone in the party gains <b>+5 ' + STAT_NAME[o.stat] + '</b>, permanently.'); }
  else { for (const ch of G.party.members) { ch.res = ch.res || {}; ch.res[o.res] = (ch.res[o.res] || 0) + 15; } msgBox('Altar of Warding', 'A cold certainty settles on you. Everyone gains <b>+15 ' + RES_NAME[o.res] + ' resistance</b>, permanently.'); }
  addParts(o.x, o.y, tileH(G.map, o.x, o.y), 30, '#fff275', { rise: 30, g: -20, life: 1 });
}
function walkTo(x, y, goal) {
  const P_ = G.party, m = G.map;
  const path = findPath(m, P_.x, P_.y, x, y, { adjacent: !!goal, partial: !goal, max: 5000, party: 1 });
  if (!path) { P_.path = null; return false; }
  P_.path = path; P_.goal = goal || null;
  if (goal && !path.length) { P_.goal = null; P_.path = null; if (goal.o) interact(goal.o); else if (goal.prop) useProp(goal.prop[0], goal.prop[1]); }
  return true;
}
function followPath() {
  const P_ = G.party; if (!P_.path || P_.mv) return;
  if (!P_.path.length) { P_.path = null; return; }
  const [nx, ny] = P_.path[0];
  if (cheb(nx, ny, P_.x, P_.y) !== 1) { P_.path = null; return; }
  if (G.map.occ[ny * G.map.w + nx] > 0) { P_.path = null; return; } // don't auto-attack
  if (G.map.lb && G.map.lb[ny * G.map.w + nx] === 2) { const d = G.map.objs.find(o => o.k === 'door' && o.x === nx && o.y === ny && !o.open); if (d) { useDoor(d); return; } }   // a shut door on the way is opened, and the walk goes on
  if (partyStep(nx - P_.x, ny - P_.y)) P_.path.shift(); else { P_.path = null; P_.goal = null; }
}
// ---- rest / defeat ----
function restParty(hours, free) {
  const P_ = G.party;
  if (anyHostileNear(12)) { log('You cannot rest with enemies near.', 'bad'); return false; }
  let fed = true;
  const need = hired('cook') ? 1 : 2;
  const meal = !free && soc().fedDay === dayOf(); if (meal) delete soc().fedDay;   // a hot meal at a tavern today stands in for the rations of the next rest
  if (!free && !meal) { if (P_.food >= need) P_.food -= need; else fed = false; }
  const broke = free ? 0 : restBroken(hours), part = broke ? broke / hours : 1;   // a camp in the wild may be found before morning
  advanceTime((broke || hours) * 60);
  for (const ch of P_.members) {
    if (ch.cond.dead || ch.cond.stone) continue;
    cure(ch, broke ? ['sleep', 'para', 'drunk'] : ['weak', 'sleep', 'fear', 'para', 'drunk']); ch.rec = 0; if (hired('surgeon')) cure(ch, ['poison', 'disease']);
    if (!broke) delete ch.cond.poison;
    if (ch.cond.disease) { if (ch.hp < 1) { ch.hp = 1; delete ch.cond.uncon; } continue; }
    const k = (fed ? 1 : 0.4) * part; if (ch.hp < maxHP(ch) * k) ch.hp = Math.round(maxHP(ch) * k); if (ch.sp < maxSP(ch) * k) ch.sp = Math.round(maxSP(ch) * k); delete ch.cond.uncon;
  }
  if (broke) { log('After ' + (broke === 1 ? 'an hour' : broke + ' hours') + ' the watch cries out. The camp is attacked!', 'bad'); sfx('alert'); RN.shake = Math.max(RN.shake, 1.5); closeAllWins(); if (typeof autosave === 'function') autosave(); updateHUD(true); return true; }
  if (fed && hired('cook')) addBuff('feast', 1440, 3);
  log(fed ? 'The party rests for ' + hours + ' hours and wakes refreshed.' : 'You rest hungry and sleep poorly. Buy food at a tavern.', fed ? 'good' : 'bad');
  if (typeof autosave === 'function') autosave(); updateHUD(true); return true;
}
function checkDefeat() {
  const P_ = G.party; if (G.mode !== 'play' || P_.members.some(c => !isDown(c))) return false;
  G.mode = 'defeat';
  setTimeout(() => {
    let town = 'millhaven'; let best = -1; for (const t in G.visited) { const order = Object.keys(TOWN_INFO).indexOf(t); if (P_.lastTown === t) { town = t; best = 99; } else if (best < 0) { town = t; best = order; } }
    const lost = P_.gold; P_.gold = 0;
    for (const ch of P_.members) { ch.cond = {}; dirty(ch); ch.hp = Math.max(1, Math.round(maxHP(ch) * 0.5)); ch.sp = Math.round(maxSP(ch) * 0.5); ch.rec = 0; }
    G.buffs = {}; advanceTime(1440);
    const reg = TOWN_INFO[town].region; const tw = REGIONS[reg].towns[0];
    G.mode = 'play'; enterMap(reg, tw.x, tw.y + 2);
    msgBox('Defeat', 'Darkness takes you... and then, lamplight. Kind hands have carried you to <b>' + TOWN_INFO[town].name + '</b>. A day has passed' + (lost ? ', and the <b>' + fmt(lost) + ' gold</b> you carried is gone.' : '.') + '<br><br><small>Gold kept in a bank is never lost.</small>');
  }, 900);
  return true;
}
// ---- quests ----
function questState(id) { const q = G.quests[id]; return q ? q.s : 0; }
function questAvailable(id) {
  const q = QUESTS[id], r = q.req; if (!r) return true;
  if (r.q && questState(r.q) !== 2) return false; if (r.flag && !G.flags[r.flag]) return false;
  if (r.cls && !G.party.members.some(c => c.cls === r.cls && c.promo === r.tier)) return false;
  return true;
}
function questReady(id) {
  const q = QUESTS[id], n = q.need, st = G.quests[id]; if (!n) return true;
  if (n.kill) return !!G.flags['kill_' + n.kill]; if (n.flag) return !!G.flags[n.flag];
  if (n.item) return countItem(n.item) >= (n.n || 1); if (n.items) return n.items.every(i => countItem(i) > 0);
  if (n.kills) return (G.kills[n.kills[0]] || 0) - (st.k0 || 0) >= n.kills[1];
  return true;
}
function questProgress(id) { const q = QUESTS[id], n = q.need, st = G.quests[id]; if (n && n.kills && st) return Math.min(n.kills[1], (G.kills[n.kills[0]] || 0) - (st.k0 || 0)) + ' / ' + n.kills[1]; if (n && n.item && (n.n || 1) > 1) return Math.min(n.n, countItem(n.item)) + ' / ' + n.n; if (n && n.items) return n.items.filter(i => countItem(i) > 0).length + ' / ' + n.items.length; return ''; }
function startQuest(id) { const q = QUESTS[id]; if (questState(id)) return; G.quests[id] = { s: 1, k0: q.need && q.need.kills ? (G.kills[q.need.kills[0]] || 0) : 0, t: G.time }; log('New quest: ' + q.name, 'quest'); sfx('quest'); }
function completeQuest(id) {
  const q = QUESTS[id], n = q.need, r = q.rew || {}; const out = [];
  if (n && n.take) { if (n.item) takeItems(n.item, n.n || 1); if (n.items) for (const i of n.items) takeItems(i, 1); }
  G.quests[id].s = 2; G.quests[id].d = G.time;
  if (r.xp) { giveXP(r.xp); out.push(fmt(r.xp) + ' experience'); }
  if (r.gold) { const cut = findGold(r.gold); out.push(fmt(r.gold) + ' gold' + cutNote(cut)); }
  { const rp = q.main ? 4 : q.promoQ ? 3 : 2; repAdd(rp, 'a task finished'); out.push('standing ' + signed(rp)); }
  for (const iid of r.items || []) { const it = mkItem(iid, ITEMS[iid].kind === 'potion' ? { p: 20 } : null); if (!giveItem(it)) dropLoot(G.party.x, G.party.y, [it]); out.push(itemName(it)); }
  if (r.gen) { const it = genItem(r.gen[1], r.gen[0]); it.idf = 1; if (!it.e) addEnchant(it, r.gen[1]); if (!giveItem(it)) dropLoot(G.party.x, G.party.y, [it]); out.push(itemName(it)); }
  if (r.flag) G.flags[r.flag] = 1;
  if (r.promo) { const [cls, tier] = r.promo; for (const ch of G.party.members) if (ch.cls === cls && ch.promo === tier - 1) { ch.promo = tier; dirty(ch); ch.hp = maxHP(ch); ch.sp = maxSP(ch); out.push(ch.name + ' is now a ' + rankName(ch)); } }
  if (r.start) startQuest(r.start);
  log('Quest complete: ' + q.name, 'quest'); sfx('levelup');
  if (r.flag === 'won_final') setTimeout(showEnding, 400);
  return out;
}
function checkAutoQuests() { for (const id in QUESTS) if (QUESTS[id].auto && questState(id) === 1 && questReady(id)) { completeQuest(id); } }
function onKill(mo) {
  const d = MON[mo.id]; G.kills[mo.id] = (G.kills[mo.id] || 0) + 1; G.kills['fam:' + d.fam] = (G.kills['fam:' + d.fam] || 0) + 1; G.stats.kills++;
  if (d.boss) { G.flags['kill_' + mo.id] = 1; }
  if (G.bounty && G.bounty.mon === mo.id && !G.bounty.done) { G.bounty.done = 1; log('Bounty fulfilled! Claim your reward at the town hall.', 'quest'); }
}
