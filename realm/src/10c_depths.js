// ===== Delves: the levels below the first, and what stands in a dungeon's rooms and doorways =====
// A dungeon of more than one level is one map to each level. The first keeps the dungeon's own id ('catacombs'), the ones below
// are 'catacombs:2', 'catacombs:3'. Each has its own entry in DUNGEONS (made here from the first), so everything that looks a
// map up by its id (its plan, its state in a save, its monsters, its name) works for a level as it does for a whole dungeon.
// The boss, the boss's chest and whatever a quest needs are on the deepest level; the way out to the open country is on the first.
const DELVE_V = 1;   // the version of the dungeons' layouts: what a save remembers of an older layout is forgotten
const ORDINAL = [null, 'first', 'second', 'third'];
// What each level changes of the dungeon's own definition. The first entry is the first level.
const DEPTHS = {
  hideout: [{ rooms: 7, w: 40, h: 40, chests: 2 }, { name: 'The Lower Workings', rooms: 7, w: 40, h: 40, chests: 2 }],
  sunken: [{ rooms: 9, w: 44, h: 44, chests: 2 }, { name: 'The Drowned Nave', rooms: 8, w: 44, h: 44, chests: 2 }],
  catacombs: [{ rooms: 9, w: 44, h: 44, chests: 2 }, { name: 'The Deep Ossuary', rooms: 8, w: 44, h: 44, chests: 2 }],
  sandtomb: [{ rooms: 9, w: 44, h: 44, chests: 3, traps: 4 }, { name: 'The King’s Rest', rooms: 8, w: 44, h: 44, chests: 2, traps: 4 }],
  frozenkeep: [{ rooms: 9, w: 44, h: 44, chests: 3 }, { name: 'The Ice Cellars', rooms: 8, w: 44, h: 44, chests: 2 }],
  shadebarrow: [{ rooms: 9, w: 46, h: 46, chests: 3 }, { name: 'The Regent’s Hall', rooms: 9, w: 46, h: 46, chests: 2 }],
  emberforge: [{ rooms: 8, w: 42, h: 42, chests: 2 }, { name: 'The Slag Galleries', rooms: 8, w: 42, h: 42, chests: 2 }, { name: 'The Heart of the Forge', rooms: 7, w: 40, h: 40, chests: 1 }],
  citadel: [{ rooms: 10, w: 50, h: 50, chests: 2, traps: 3 }, { name: 'The Black Barracks', rooms: 9, w: 46, h: 46, chests: 2, traps: 3 }, { name: 'The Throne of Ash', rooms: 8, w: 46, h: 46, chests: 2, traps: 3 }],
};
// What each map is furnished with.
//   doors: the share of its doorways that have a door.   lock: rooms shut behind locked doors.   bar: rooms shut behind a gate that a lever raises.
//   secret: closets behind secret doors.   pads: pairs of teleporters between far rooms.   vault: a closed room that only a teleporter reaches.
//   pedestal: the ward its pedestal lays on the party.   gateLever: a lever that raises the barred gates of the boss's hall, as a second way in.
const DELVE_FIT = {
  warren: { doors: 0.4 }, webwood: { pedestal: 'rpoison' },
  hideout: { doors: 0.6, lock: 1 }, 'hideout:2': { doors: 0.5 },
  barrow: { doors: 0.6, lock: 1, secret: 1 },
  grotto: { doors: 0.3, gateLever: 1 },
  sunken: { doors: 0.5, secret: 1, pedestal: 'rall' }, 'sunken:2': { doors: 0.5, bar: 1 },
  sewers: { doors: 0.45, bar: 1, secret: 1 },
  catacombs: { doors: 0.6, lock: 1, secret: 1 }, 'catacombs:2': { doors: 0.6, pads: 1, secret: 1, pedestal: 'rmagic' },
  den: { pedestal: 'rpoison' },
  sandtomb: { doors: 0.6, secret: 1 }, 'sandtomb:2': { doors: 0.6, lock: 1, secret: 1, vault: 1, gateLever: 1 },
  sanctum: { doors: 0.5, pads: 1, bar: 1, pedestal: 'rfire' },
  vault: { doors: 0.7, lock: 2, secret: 1, bar: 1 },
  glacier: { pads: 1, secret: 1, pedestal: 'rcold' },
  frozenkeep: { doors: 0.7, lock: 1, secret: 1 }, 'frozenkeep:2': { doors: 0.6, pads: 1, gateLever: 1, pedestal: 'rcold' },
  emberforge: { doors: 0.3, pedestal: 'rfire' }, 'emberforge:2': { pads: 1, vault: 1 }, 'emberforge:3': { bar: 1, secret: 1 },
  demongate: { doors: 0.6, lock: 1, pads: 1, secret: 1, pedestal: 'bark' },
  shadebarrow: { doors: 0.6, lock: 1, secret: 2, pedestal: 'rmagic' }, 'shadebarrow:2': { doors: 0.6, vault: 1, secret: 1, bar: 1 },
  citadel: { doors: 0.7, secret: 1, bar: 1 }, 'citadel:2': { doors: 0.7, pads: 1, vault: 1, secret: 1, pedestal: 'rall' }, 'citadel:3': { doors: 0.7, lock: 1, secret: 1, gateLever: 1 },
};
const levelId = (base, k) => k === 1 ? base : base + ':' + k;
(function makeLevels() {
  for (const b in DEPTHS) {
    const L = DEPTHS[b], top = DUNGEONS[b], full = Object.assign({}, top), n = L.length;
    for (let k = 1; k <= n; k++) {
      const id = levelId(b, k), last = k === n, d = k === 1 ? top : (DUNGEONS[id] = Object.assign({}, full));
      Object.assign(d, L[k - 1], { id, base: b, depth: k, floors: n, above: k > 1 ? levelId(b, k - 1) : null, below: last ? null : levelId(b, k + 1) });
      if (k > 1) { d.seed = full.seed + k * 7919; d.of = full.name; d.intro = null; d.req = null;
        for (const way of ['out', 'door']) Object.defineProperty(d, way, { get: () => top[way], set: () => {}, enumerable: true, configurable: true }); }   // where the dungeon stands in its region is asked of the first level
      if (!last) { d.boss = null; d.bossChest = null; d.bossDrop = null; d.special = null; d.locked = 0; d.keyChest = full.locked && k === n - 1 ? 1 : 0; }
    }
  }
  // the key of a dungeon's locked doors: the key of its barred gate where it has one, a key of their own where it has not
  for (const id in DELVE_FIT) { if (!DELVE_FIT[id].lock) continue; const d = DUNGEONS[id], b = DUNGEONS[d.base || id], gated = Object.keys(DUNGEONS).some(k => (DUNGEONS[k].base || k) === b.id && DUNGEONS[k].locked);
    if (gated) ITEMS['key_' + b.id].d = 'Opens the barred gate and the locked doors inside ' + b.name + '.';
    else ITEMS['dkey_' + b.id] = { name: b.name + ' Door Key', kind: 'quest', val: 0, icon: 'key:1', d: 'Opens the locked doors inside ' + b.name + '.' }; }
})();
function delveKey(def) { const b = def.base || def.id; return ITEMS['dkey_' + b] ? 'dkey_' + b : 'key_' + b; }
// the name a level goes by where the dungeon must be named with it
function levelTitle(id) { const d = DUNGEONS[id]; return d.depth > 1 ? d.name + ' (' + d.of + ')' : d.name; }
// What was heard of in the taverns.
Object.assign(RUMORS, {
  r_shrines: 'A wayside shrine stands in every land, each sacred to one month of the year. Pray there in its month and the gift stays with you.',
  r_doors: 'Not every wall underground is a wall. A sharp eye finds the doors that masons hid, and a deft hand opens the ones they locked.',
  r_levers: 'Where a gate has no keyhole, look for a lever. It is seldom in the same room.',
  r_pads: 'The old mages laid glazed stones in pairs. Step on one and you stand on the other. Some rooms have no other way in.',
  r_wells: 'Some wells have names, and each does its own work. The Hart’s Spring in Whisperwood cures sickness. Be wary of the Witchwater in Mirefen.',
  r_depths: 'The larger delves go down more than one level. What is worth guarding is kept at the bottom.',
});
for (const [b, r] of [['mh_tavern', 'r_shrines'], ['mh_tavern', 'r_doors'], ['tw_tavern', 'r_levers'], ['tw_tavern', 'r_wells'], ['pb_tavern', 'r_depths'], ['hs_tavern', 'r_pads'], ['aw_tavern', 'r_shrines'], ['bw_tavern', 'r_wells'], ['rh_tavern', 'r_depths'], ['cw_tavern', 'r_pads'], ['ll_tavern', 'r_levers']]) if (BUILDINGS[b] && BUILDINGS[b].rumors) BUILDINGS[b].rumors.push(r);

// Furnishes a dungeon's plan, as genDungeon left it, before it is raised into blocks: the stairs between levels, doors in the
// doorways, rooms behind locks, levers and secret doors, teleporters, a pedestal. Everything is placed from the plan's own seed.
function furnishDelve(def, m) {
  const F = DELVE_FIT[def.id] || {}, W = m.w, H = m.d, th = m.theme, BH = 2, key = delveKey(def);
  const R = mulberry32((def.seed || 1) * 31 + 4711), ri = (a, b) => a + Math.floor(R() * (b - a + 1));
  const I = (x, y) => y * W + x, isWall = (x, y) => inMap(m, x, y) && !!m.s[I(x, y)], isFloor = (x, y) => inMap(m, x, y) && !!m.t[I(x, y)] && !m.s[I(x, y)];
  const rooms = m.rooms, start = m.startRoom, boss = m.bossRoom, others = rooms.filter(r => r !== start && r !== boss);
  const used = (x, y) => !!m.ev[I(x, y)] || m.spawn.some(s => s.x === x && s.y === y);
  const freeIn = (r, margin) => { for (let k = 0; k < 80; k++) { const x = ri(r.x + margin, r.x + r.w - 1 - margin), y = ri(r.y + margin, r.y + r.h - 1 - margin), i = I(x, y); if (!m.fix[i] && !m.p[i] && canStand(m, x, y) && !used(x, y)) { m.fix[i] = 1; return [x, y]; } } return null; };
  const spot = r => freeIn(r, 1) || freeIn(r, 0);
  const inRoom = (r, x, y, pad) => x >= r.x - pad && y >= r.y - pad && x < r.x + r.w + pad && y < r.y + r.h + pad;
  const far = (a, b) => Math.abs(a.cx - b.cx) + Math.abs(a.cy - b.cy);
  const si = I(start.cx, start.cy), bi = I(boss.cx, boss.cy), tbl = def.mons.map(e => e[0]);
  m.mk = new Uint8Array(W * H); m.closets = []; m.vaults = [];
  // ---- the ways between levels ----
  if (def.above) { m.ev[si] = { type: 'stair', dir: 'up', to: def.above }; const s = m.spawn.find(s => s.k === 'stairs'); if (s) { s.k = 'stair'; s.dir = 'up'; s.id = def.id + '_up'; } m.h[si] = BH + 1; m.mk[si] = 4; }
  if (def.below) {   // the hall that would be the boss's holds the stair down, and is guarded
    m.spawn = m.spawn.filter(s => s.id !== def.id + '_boss');
    m.ev[bi] = { type: 'stair', dir: 'down', to: def.below }; m.fix[bi] = 1; m.h[bi] = BH; m.mk[bi] = 5; m.stairDown = [boss.cx, boss.cy];
    m.spawn.push({ k: 'stair', dir: 'down', id: def.id + '_down', x: boss.cx, y: boss.cy });
    for (let k = 0; k < 3; k++) { const p = freeIn(boss, 0); if (p && cheb(p[0], p[1], boss.cx, boss.cy) > 1) m.spawn.push({ k: 'mon', id: k ? tbl[ri(0, tbl.length - 1)] : def.guard || tbl[0], x: p[0], y: p[1] }); }
  }
  // ---- keys: the gate's key is found one level above the gate ----
  for (const s of m.spawn) { if (s.k === 'gate' && s.key) s.key = 'key_' + (def.base || def.id); if (s.k === 'chest' && s.key && def.floors > 1) s.key = null; }
  if (def.keyChest) { let c = m.spawn.find(s => s.k === 'chest'); if (!c) { const p = spot(others[0]); if (p) m.spawn.push(c = { k: 'chest', id: def.id + '_ck', x: p[0], y: p[1], tl: def.tl || 1 }); } if (c) c.key = 'key_' + def.base; }
  // ---- doorways: where a passage one or two tiles wide leaves a room between two walls ----
  const mouths = [], taken = new Uint8Array(W * H);
  for (const r of rooms) for (const [x0, y0, dx, dy, len] of [[r.x - 1, r.y - 1, 1, 0, r.w + 2], [r.x - 1, r.y + r.h, 1, 0, r.w + 2], [r.x - 1, r.y - 1, 0, 1, r.h + 2], [r.x + r.w, r.y - 1, 0, 1, r.h + 2]]) {
    for (let k = 1, run = []; k < len; k++) { const x = x0 + dx * k, y = y0 + dy * k;
      if (k < len - 1 && isFloor(x, y)) { run.push([x, y]); continue; }
      // a wall at each end of the opening, and the passage running on through it: floor before the door and behind it
      if (run.length && run.length <= 2 && isWall(x, y) && isWall(run[0][0] - dx, run[0][1] - dy) && run.every(p => canStand(m, p[0], p[1]) && !taken[I(p[0], p[1])] && isFloor(p[0] + dy, p[1] + dx) && isFloor(p[0] - dy, p[1] - dx))) {
        mouths.push({ room: r, tiles: run, ax: dx ? 1 : 0 }); for (const p of run) taken[I(p[0], p[1])] = 1; }
      run = []; }
  }
  // what can be walked to from the way in, with some tiles shut
  const reach = shut => { const seen = new Uint8Array(W * H), q = [si]; seen[si] = 1;
    while (q.length) { const c = q.pop(), cx = c % W, cy = (c / W) | 0; for (let d = 0; d < 4; d++) { const nx = cx + DIRS8[d][0], ny = cy + DIRS8[d][1]; if (!inMap(m, nx, ny)) continue; const ni = I(nx, ny); if (seen[ni] || (shut && shut[ni]) || !canStand(m, nx, ny)) continue; seen[ni] = 1; q.push(ni); } } return seen; };
  const all = reach(null);
  // rooms that their own doorways shut off, and nothing else with them, and that hold nothing the delve cannot do without
  const sealable = [];
  for (const r of shuffle(others.slice(), R)) { const ms = mouths.filter(q => q.room === r); if (!ms.length) continue;
    const shut = new Uint8Array(W * H); for (const q of ms) for (const p of q.tiles) shut[I(p[0], p[1])] = 1;
    const now = reach(shut); let ok = all[I(r.cx, r.cy)] && !now[I(r.cx, r.cy)];
    for (let i = 0; i < W * H && ok; i++) if (all[i] && !now[i] && !shut[i] && !inRoom(r, i % W, (i / W) | 0, 1)) ok = false;
    if (!ok || m.spawn.some(s => inRoom(r, s.x, s.y, 1) && (s.k === 'prisoner' || s.k === 'stele' || s.k === 'bell' || s.k === 'stair' || s.k === 'stairs' || s.k === 'gate' || s.key))) continue;
    sealable.push({ room: r, mouths: ms }); }
  m.census = { mouths: mouths.length, sealable: sealable.length };
  const sealed = new Set(), open = () => others.filter(r => !sealed.has(r));
  const doorAt = (x, y, o) => Object.assign({ k: 'door', id: def.id + '_d' + x + '_' + y, x, y }, o);
  const chestIn = (r, id, tl) => { if (m.spawn.some(s => s.k === 'chest' && inRoom(r, s.x, s.y, 0))) return; const p = spot(r); if (p) m.spawn.push({ k: 'chest', id, x: p[0], y: p[1], tl }); };
  // ---- rooms behind locked doors: the dungeon's key opens them, or a deft hand ----
  let nLock = 0;
  for (let n = 0; n < (F.lock || 0) && sealable.length; n++) { const s = sealable.shift(); sealed.add(s.room); nLock++;
    for (const q of s.mouths) q.tiles.forEach((p, k) => { m.spawn.push(doorAt(p[0], p[1], { ax: q.ax, lock: 1, key, mate: q.tiles.length > 1 ? def.id + '_d' + q.tiles[1 - k][0] + '_' + q.tiles[1 - k][1] : null })); taken[I(p[0], p[1])] = 2; });
    chestIn(s.room, def.id + '_lk' + n, (def.tl || 1) + 1); }
  // a key of the doors' own lies in a chest that is not behind them
  if (nLock && key.startsWith('dkey_')) { const c = m.spawn.find(s => s.k === 'chest' && !s.key && !s.big && ![...sealed].some(r => inRoom(r, s.x, s.y, 1))); if (c) c.key = key; else { const p = spot(start); if (p) m.spawn.push({ k: 'chest', id: def.id + '_ck', x: p[0], y: p[1], tl: def.tl || 1, key }); } }
  // ---- rooms behind a gate with no lock: a lever elsewhere raises it ----
  const levers = [];
  for (let n = 0; n < (F.bar || 0) && sealable.length; n++) { const s = sealable.shift(), ids = []; sealed.add(s.room);
    for (const q of s.mouths) for (const p of q.tiles) { const id = def.id + '_b' + p[0] + '_' + p[1]; ids.push(id); m.spawn.push({ k: 'gate', id, x: p[0], y: p[1], lever: def.id + '_lv' + n }); taken[I(p[0], p[1])] = 2; }
    chestIn(s.room, def.id + '_br' + n, (def.tl || 1) + 1); levers.push({ id: def.id + '_lv' + n, opens: ids, from: s.room }); }
  // ---- closets behind secret doors: three tiles square, cut into untouched rock behind a room's wall ----
  for (let n = 0, tries = 0; n < (F.secret || 0) && tries < 600; tries++) {
    const r = others[ri(0, others.length - 1)], side = ri(0, 3), dx = side === 2 ? -1 : side === 3 ? 1 : 0, dy = side === 0 ? -1 : side === 1 ? 1 : 0, ox = dy ? 1 : 0, oy = dx ? 1 : 0;
    const px = dx ? (dx < 0 ? r.x - 1 : r.x + r.w) : ri(r.x + 1, r.x + r.w - 2), py = dy ? (dy < 0 ? r.y - 1 : r.y + r.h) : ri(r.y + 1, r.y + r.h - 2);
    if (!isWall(px, py) || !isWall(px + ox, py + oy) || !isWall(px - ox, py - oy) || !canStand(m, px - dx, py - dy) || !all[I(px - dx, py - dy)] || used(px - dx, py - dy)) continue;
    const cx = px + dx * 2, cy = py + dy * 2; let ok = cx >= 3 && cy >= 3 && cx < W - 3 && cy < H - 3;
    for (let a = -2; a <= 2 && ok; a++) for (let b = -2; b <= 2 && ok; b++) if (isFloor(cx + a, cy + b) || m.spawn.some(s => s.x === cx + a && s.y === cy + b)) ok = false;
    if (!ok) continue;
    const cap = [];   // what hides the closet from above until it is found: [x, y, 1 for a wall that was rock]
    for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const x = cx + a, y = cy + b, i = I(x, y); if (x === px && y === py) continue;
      if (Math.abs(a) <= 1 && Math.abs(b) <= 1) { m.t[i] = th.floor; m.s[i] = 0; m.h[i] = BH; m.p[i] = 0; m.fix[i] = 1; cap.push([x, y, 0]); }
      else if (!m.t[i]) { m.t[i] = th.wall; m.s[i] = th.struct; m.h[i] = BH; cap.push([x, y, 1]); } }
    const di = I(px, py); m.t[di] = th.floor; m.s[di] = 0; m.h[di] = BH; m.fix[di] = 1;
    m.spawn.push(doorAt(px, py, { ax: dx ? 0 : 1, secret: 1, cap }));
    m.spawn.push({ k: 'chest', id: def.id + '_s' + n, x: px + dx * 3, y: py + dy * 3, tl: (def.tl || 1) + 1 });
    m.closets.push({ x: cx, y: cy, door: [px, py], free: [[cx + dx + ox, cy + dy + oy], [cx + dx - ox, cy + dy - oy]] }); n++;
  }
  // ---- doors in the other doorways ----
  for (const q of mouths) { if (q.tiles.some(p => taken[I(p[0], p[1])] === 2 || used(p[0], p[1]))) continue; if (R() >= (F.doors || 0)) continue;
    // not two doors in a row along one passage
    if (q.tiles.some(p => m.spawn.some(s => (s.k === 'door' || s.k === 'gate') && cheb(s.x, s.y, p[0], p[1]) <= 1))) continue;
    q.tiles.forEach((p, k) => m.spawn.push(doorAt(p[0], p[1], { ax: q.ax, mate: q.tiles.length > 1 ? def.id + '_d' + q.tiles[1 - k][0] + '_' + q.tiles[1 - k][1] : null }))); }
  // ---- a closed room that only a teleporter reaches ----
  const pad = (x, y, id, to) => { const i = I(x, y); m.ev[i] = { type: 'pad', id, to }; m.mk[i] = 6; m.fix[i] = 1; m.p[i] = 0; m.spawn.push({ k: 'pad', id, x, y }); };
  const padRoom = avoid => { const c = open().filter(r => r !== avoid); return c.length ? c : others; };
  const vfrom = F.vault ? padRoom(null).slice().sort((a, b) => far(b, start) - far(a, start))[0] : null, vp = vfrom ? spot(vfrom) : null;
  if (vp) for (let tries = 0; tries < 900; tries++) {
    const half = tries < 600 ? 2 : 1, cx = ri(half + 2, W - half - 3), cy = ri(half + 2, H - half - 3), p = vp; let ok = true;
    for (let a = -half - 1; a <= half + 1 && ok; a++) for (let b = -half - 1; b <= half + 1 && ok; b++) if (isFloor(cx + a, cy + b) || used(cx + a, cy + b)) ok = false;
    if (!ok) continue;
    for (let a = -half - 1; a <= half + 1; a++) for (let b = -half - 1; b <= half + 1; b++) { const x = cx + a, y = cy + b, i = I(x, y);
      if (Math.abs(a) <= half && Math.abs(b) <= half) { m.t[i] = th.carpet ? th.floor2 : th.floor; m.s[i] = 0; m.h[i] = BH; m.p[i] = 0; m.fix[i] = 0; } else if (!m.t[i]) { m.t[i] = th.wall; m.s[i] = th.struct; m.h[i] = BH; } }
    pad(p[0], p[1], def.id + '_pv0', [cx, cy]); pad(cx, cy, def.id + '_pv1', p);
    m.spawn.push({ k: 'chest', id: def.id + '_v', x: cx - half, y: cy - half, tl: (def.tl || 1) + 1 }); m.fix[I(cx - half, cy - half)] = 1;
    for (const [a, b] of [[half, -half], [-half, half]]) { m.p[I(cx + a, cy + b)] = P.GOLD; m.fix[I(cx + a, cy + b)] = 1; }
    for (const [a, b] of [[half, half], [half, 0]]) m.spawn.push({ k: 'mon', id: def.guard || tbl[tbl.length - 1], x: cx + a, y: cy + b });
    m.vaults.push({ x: cx, y: cy, half, pad: p }); break;
  }
  // ---- pairs of teleporters between far rooms ----
  for (let n = 0; n < (F.pads || 0); n++) { const c = padRoom(null).filter(r => !m.spawn.some(s => s.k === 'pad' && inRoom(r, s.x, s.y, 0))); if (c.length < 2) break;
    const a = c.slice().sort((p, q) => far(p, start) - far(q, start))[0], b = c.filter(r => r !== a).sort((p, q) => far(q, a) - far(p, a))[0], pa = spot(a), pb = spot(b); if (!pa || !pb) break;
    pad(pa[0], pa[1], def.id + '_p' + n + 'a', pb); pad(pb[0], pb[1], def.id + '_p' + n + 'b', pa); }
  // ---- levers: far from the gate they raise; the one for the boss's gates in a closet, if there is one ----
  for (const lv of levers) { const r = open().sort((a, b) => far(b, lv.from) - far(a, lv.from))[0] || start, p = spot(r) || spot(start); if (p) m.spawn.push({ k: 'lever', id: lv.id, x: p[0], y: p[1], opens: lv.opens }); else m.spawn = m.spawn.filter(s => !lv.opens.includes(s.id)); }
  if (F.gateLever) { const gates = m.spawn.filter(s => s.k === 'gate' && s.key);
    if (gates.length) { const id = def.id + '_lvg', cl = m.closets[0]; let p = cl ? cl.free[0] : null;
      if (!p) { const r = open().filter(r => !gates.some(g => inRoom(r, g.x, g.y, 1))).sort((a, b) => far(b, boss) - far(a, boss))[0]; p = r && spot(r); }
      if (p) { m.spawn.push({ k: 'lever', id, x: p[0], y: p[1], opens: gates.map(g => g.id) }); for (const g of gates) g.lever = id; } } }
  // ---- a pedestal ----
  if (F.pedestal) { const c = open(), r = c[ri(0, c.length - 1)] || boss, p = spot(r); if (p) m.spawn.push({ k: 'pedestal', id: def.id + '_ped', x: p[0], y: p[1], buff: F.pedestal }); }
  return m;
}
// Stands in the loaded blocks what the game has put in a dungeon: gates, doors as they now are (walled up, shut, open), the caps
// that hide a secret closet from above, pedestals. Returns how many things it stood, so the caller knows to remake the view.
function standThings(m) {
  if (m.outdoor || !m.mats) return 0; const M = World.M, w = m.w; let n = 0;
  const col = (x, y, z0, z1, mat) => { for (let z = z0; z <= z1; z++) World.change(x, y, z, mat); };
  for (const s of m.spawn) {
    if (s.k !== 'gate' && s.k !== 'door') continue;
    const z = m.h[s.y * w + s.x] + 1, o = m.objs.find(o => o.k === s.k && o.id === s.id && !o.gone); n++;
    if (s.k === 'gate') { col(s.x, s.y, z, z + 5, o ? M.BAND : 0); if (o) { World.change(s.x, s.y, z + 1, M.IRON); World.change(s.x, s.y, z + 4, M.IRON); } }
    else if (o) {
      if (o.hid) col(s.x, s.y, z, m.mats.top - 1, m.mats.wall);
      else { col(s.x, s.y, z, z + 3, o.open ? 0 : M.DOOR); if (o.locked && !o.open) { World.change(s.x, s.y, z, M.BAND); World.change(s.x, s.y, z + 2, M.BAND); } col(s.x, s.y, z + 4, z + 5, M.BEAM); if (s.secret) col(s.x, s.y, z + 6, m.mats.top, m.mats.fill); }
      for (const c of s.cap || []) { const zc = m.h[c[1] * w + c[0]] + 6; if (c[2]) col(c[0], c[1], zc, m.mats.top - 1, o.hid ? m.mats.fill : m.mats.wall); else World.change(c[0], c[1], zc, o.hid ? m.mats.fill : 0); }
    }
  }
  return n;
}
