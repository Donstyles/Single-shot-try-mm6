// ===== Block maps: every region and dungeon is built in blocks, and the rules read a flat plan taken from them =====
// The rules of the game (walking, sight, fighting, events) work on a plan: for each tile a level, a kind of ground, a wall
// or a thing in the way. A region is generated in blocks first and its plan is read back from what was built; a dungeon is
// planned first and raised into blocks from its plan. Either way `m.block` is the map the block world draws.
const RS = 208;   // the side of a region, in tiles
const BIOME_THEME = { meadow: 0, forest: 1, coast: 4, desert: 5, swamp: 3, snow: 2, volcanic: 7, shadow: 8 };
const BIOME_LAND = { meadow: { amp: 12 }, forest: { amp: 10, woodAt: 0.52 }, coast: { amp: 8, woodAt: 0.8 }, desert: { amp: 9, woodAt: 0.93 }, swamp: { amp: 5, woodAt: 0.6 }, snow: { amp: 16, woodAt: 0.64 }, volcanic: { amp: 15, woodAt: 2 }, shadow: { amp: 11, woodAt: 0.78 } };
const REGION_LAND = { greenhollow: { river: 1 }, saltcoast: { sea: 'E' }, mirefen: { river: 1 }, frostmarch: { river: 1 } };
const BLD_SHAPE = { dock: 'stable', castle: 'townhall', house: 'house' };
const DELVE_LOOK = {
  cave: { theme: 0, mats: { floor: 'DIRT', floor2: 'ROCK', wall: 'ROCK' } }, grotto: { theme: 0, mats: { floor: 'SAND', floor2: 'ROCK', wall: 'ROCK' } },
  crypt: { theme: 0, mats: { floor: 'SLAB', floor2: 'STONE', wall: 'KEEP' } }, tomb: { theme: 0, mats: { floor: 'SLAB', floor2: 'SAND', wall: 'ADOBE' } },
  ice: { theme: 2, mats: { floor: 'SNOW', floor2: 'SLAB', wall: 'WHITE' } }, lava: { theme: 7, mats: { floor: 'EARTH', floor2: 'ROCK', wall: 'ASH' } },
  sewer: { theme: 0, mats: { floor: 'SLAB', floor2: 'STONE', wall: 'MOSS' } }, mine: { theme: 0, mats: { floor: 'DIRT', floor2: 'EARTH', wall: 'EARTH' } },
  keep: { theme: 0, mats: { floor: 'SLAB', floor2: 'CLOTH', wall: 'STONE' } }, bog: { theme: 3, mats: { floor: 'EARTH', floor2: 'DIRT', wall: 'EARTH' } },
  citadel: { theme: 7, mats: { floor: 'SLAB', floor2: 'CLOTH', wall: 'KEEP' } }, temple: { theme: 0, mats: { floor: 'SLAB', floor2: 'WHITE', wall: 'ADOBE' } },
};
// a thing that stands in the way and is drawn by the block world itself (a tree, a counter, a fence)
P.BLOCK = PROPDEF.length; PROPDEF.push({ block: 1, hid: 1 });

// The regions were laid out on smaller plans. Their places are carried onto the block region's plan once, here, so that
// every later use of a town's or a place's position (arriving, waking after a defeat, a dungeon's way out) is in block tiles.
(function scaleRegions() {
  for (const id in REGIONS) {
    const d = REGIONS[id], k = RS / (d.size || 80), L = Object.assign({}, BIOME_LAND[d.biome], REGION_LAND[id]); d.size = RS; d.land = L;
    const tw = (d.towns || [])[0];
    if (tw) { tw.x = clamp(Math.round(tw.x * k), 70, RS - 71); tw.y = clamp(Math.round(tw.y * k), 78, RS - 79); tw.r = 46; }
    if (L.river) L.river = { x: tw && tw.x + 66 > RS - 44 ? tw.x - 66 : tw ? tw.x + 66 : 150 };
    const placed = [];
    for (const f of d.features || []) {
      let x = clamp(Math.round(f.x * k), 28, RS - 29), y = clamp(Math.round(f.y * k), 28, RS - 29);
      if (tw) { const dd = Math.hypot(x - tw.x, y - tw.y); if (dd < 72) { const a = dd < 1 ? 1 : Math.atan2(y - tw.y, x - tw.x); x = clamp(Math.round(tw.x + Math.cos(a) * 74), 28, RS - 29); y = clamp(Math.round(tw.y + Math.sin(a) * 74), 28, RS - 29); } }
      if (L.river && Math.abs(x - L.river.x) < 24) x = clamp(L.river.x + (x < L.river.x ? -26 : 26), 28, RS - 29);
      if (L.sea === 'E') x = Math.min(x, RS - 64); else if (L.sea === 'W') x = Math.max(x, 63); else if (L.sea === 'N') y = Math.max(y, 63); else if (L.sea === 'S') y = Math.min(y, RS - 64);
      if (f.t !== 'chest' && f.t !== 'circle' && f.t !== 'altar') { for (let n = 0; n < 8 && placed.some(p => Math.hypot(p[0] - x, p[1] - y) < 20); n++) { x = clamp(x + (n & 1 ? 13 : -9), 28, RS - 29); y = clamp(y + (n & 2 ? 11 : -7), 28, RS - 29); } placed.push([x, y]); }
      f.x = x; f.y = y;
    }
    for (const f of d.features || []) if (f.t === 'dungeon') { DUNGEONS[f.id].door = { map: id, x: f.x, y: f.y - 2 }; DUNGEONS[f.id].out = { map: id, x: f.x, y: f.y + 6 }; }
  }
})();
function regionSpec(def) {
  const L = def.land, tw = (def.towns || [])[0], features = [], ponds = [];
  for (const f of def.features || []) {
    if (f.t === 'oasis') { ponds.push([f.x, f.y, (f.r || 3) + 2]); continue; }
    if (f.t === 'circle') { if (!(def.features || []).some(g => g.t === 'altar' && g.x === f.x && g.y === f.y)) features.push({ t: 'stones', id: f.id, x: f.x, y: f.y, road: 0 }); continue; }
    features.push({ t: f.t, id: f.id, x: f.x, y: f.y, mons: f.mons, tl: f.tl, stat: f.stat, res: f.res, look: f.look, road: f.t === 'dungeon' || f.t === 'farm' || f.t === 'bld' || f.t === 'shrine' ? 1 : 0 });
  }
  let houses = 0;
  return { id: def.id, name: def.name, seed: def.seed, theme: BIOME_THEME[def.biome] || 0, size: RS, amp: L.amp, woodAt: L.woodAt, river: L.river || null, sea: L.sea, ponds, features,
    gates: ['N', 'S', 'W', 'E'].filter(d => regionNeighbor(def, d)).join(''),
    town: tw ? { name: tw.name, x: tw.x, y: tw.y, r: tw.r, buildings: (tw.buildings || []).map(id => { const kd = (BUILDINGS[id] || {}).kind; return { id, kind: kd === 'house' || !kd ? (houses++ & 1 ? 'cottage' : 'house') : BLD_SHAPE[kd] || kd }; }) } : null };
}
function blockRegion(def) {
  const B = World.MAKE.land(regionSpec(def)); World.load(B);
  const S = RS, m = newMap(def.id, S, S), bio = BIOME[def.biome] || BIOME.meadow;
  m.name = def.name; m.biome = def.biome; m.block = B; m.fix = new Uint8Array(S * S); m.signs = []; m.relief = 1;
  const KT = [bio.g2 || T.GRASS, T.PATH, T.PAVE, T.WATER, T.EARTH, T.WOOD, T.BRIDGEX, T.STONE, T.DIRT];
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = y * S + x, kd = B.kindAt(x, y), z0 = B.height(x, y);
    if (kd === 3) { m.t[i] = T.WATER; m.h[i] = z0; continue; }
    m.t[i] = KT[kd]; if (kd && kd !== 7) m.fix[i] = 1;
    const z = World.standable(x, y, z0) ? z0 : World.standable(x, y, z0 + 1) ? z0 + 1 : -1;
    if (z < 0) { m.h[i] = z0 - 1; if (World.solid(x, y, z0 + 2) || World.solid(x, y, z0 + 3)) { m.s[i] = 1; m.fix[i] = 1; } else m.p[i] = P.BLOCK; }
    else m.h[i] = z - 1;
  }
  m.gates = { N: gateOf(def, 'N'), S: gateOf(def, 'S'), W: gateOf(def, 'W'), E: gateOf(def, 'E') }; m.open = {};
  for (const d of ['N', 'S', 'W', 'E']) m.open[d] = !!regionNeighbor(def, d);
  m.start = B.start ? [B.start[0], B.start[1]] : [S >> 1, S >> 1];
  m.safe = new Uint8Array(S * S);
  const tw = (def.towns || [])[0];
  if (tw && B.town) {
    const tx = B.town.x, ty = B.town.y; m.towns = [{ id: tw.id, name: tw.name, x: tx, y: ty, r: 48 }];
    for (let y = ty - 62; y <= ty + 62; y++) for (let x = tx - 48; x <= tx + 48; x++) if (inMap(m, x, y)) m.safe[y * S + x] = 1;
    const spots = [[-4, 4], [5, 3], [-6, -1], [6, 6], [2, -6], [-3, 8], [7, -3]];
    (tw.npcs || []).forEach((id, k) => { const s = spots[k % spots.length]; if (NPCS[id]) m.spawn.push({ k: 'npc', id, x: tx + s[0], y: ty + s[1] }); });
    const wi = (ty - 3) * S + tx - 4; m.p[wi] = P.WELL; m.s[wi] = 0;
  }
  for (const s of B.sites) {
    const at = s.at || s.talk, i = at[1] * S + at[0];
    if (s.t === 'bld') { const b = BUILDINGS[s.id]; if (!b) continue;
      m.ev[i] = { type: 'bld', id: s.id }; m.fix[i] = 1;
      m.spawn.push({ k: 'keeper', id: 'kp_' + s.id, bld: s.id, x: s.keeper[0], y: s.keeper[1], tx: at[0], ty: at[1] });
      m.signs.push({ x: s.door[0], y: s.door[1], z: s.door[2] + 6, icon: BLD_SIGN[b.kind] || 'food', bid: s.id }); }
    else if (s.t === 'dungeon') { if (DUNGEONS[s.id]) { m.ev[i] = { type: 'enter', id: s.id }; m.fix[i] = 1; } }
    else if (s.t === 'camp') m.spawn.push({ k: 'camp', id: s.id, x: at[0], y: at[1], mons: s.mons });
    else if (s.t === 'chest') m.spawn.push({ k: 'chest', id: s.id, x: at[0], y: at[1], tl: s.tl || 1 });
    else if (s.t === 'obelisk') m.spawn.push({ k: 'obelisk', id: s.id, x: at[0], y: at[1] - 2, built: 1 });
    else if (s.t === 'altar') m.spawn.push({ k: 'altar', id: s.id, x: at[0], y: at[1] - 2, stat: s.stat, res: s.res, built: 1 });
    else if ((s.t === 'shrine' || s.t === 'well') && s.obj) m.spawn.push({ k: s.t, id: s.id, x: s.obj[0], y: s.obj[1], built: 1 });
  }
  // herbs: the plants of this country that can be gathered, a few to each stretch of open ground
  const herbs = (bio.props || []).filter(e => PROPDEF[e[0]].harvest).map(e => e[0]), R = mulberry32((def.seed || 1) * 31 + 5);
  if (herbs.length) for (let n = 0, tries = 0; n < 70 && tries < 6000; tries++) {
    const x = 8 + Math.floor(R() * (S - 16)), y = 8 + Math.floor(R() * (S - 16)), i = y * S + x;
    if (m.fix[i] || m.p[i] || m.s[i] || m.safe[i] || m.ev[i] || TILEDEF[m.t[i]].liq || B.kindAt(x, y) !== 0 || World.plantAt(x, y)) continue;
    m.p[i] = herbs[Math.floor(R() * herbs.length)]; n++;
  }
  return m;
}
// a dungeon's plan, raised into blocks
function blockDungeon(def, m) {
  const n = m.w * m.d, kind = new Uint8Array(n), top = new Int16Array(n), alt = new Uint8Array(n), th = m.theme || {}, look = m.vista ? { theme: 8, mats: { floor: 'SLAB', wall: 'KEEP' } } : DELVE_LOOK[def.theme] || { theme: 0 };
  for (let i = 0; i < n; i++) { const t = m.t[i];
    if (m.s[i]) { kind[i] = 2; top[i] = m.h[i] + STRUCT[m.s[i]].n + 1 + (m.rise ? m.rise[i] : 0); }
    else if (!t) kind[i] = 0; else if (TILEDEF[t].liq) kind[i] = t === T.LAVA ? 4 : 3; else { kind[i] = 1; alt[i] = m.mk && m.mk[i] ? m.mk[i] : t === T.CRAG ? 2 : m.vista && TILEDEF[t].bridge ? 3 : t === th.floor2 ? 1 : 0; } }
  const B = World.MAKE.delve({ id: def.id, name: m.name || def.name, W: m.w, D: m.d, kind, floor: m.h, top, alt, open: !!m.vista, mats: look.mats, theme: look.theme });
  for (let i = 0; i < n; i++) m.h[i] += B.base;
  m.mats = { wall: World.M[(look.mats || {}).wall] || World.M.STONE, fill: World.M[(look.mats || {}).fill] || World.M.DARK, top: B.top };   // what a secret door is walled up with
  m.block = B; return m;
}
// Puts a map's blocks before the eyes: loads them if another map's are loaded, and stands what the game has added (barred gates) in them.
function showMap(m) {
  if (World.map !== m.block) World.load(m.block);
  if (standThings(m)) World.remake();
  RN.props = []; for (let i = 0; i < m.w * m.d; i++) { const p = m.p[i]; if (p && !PROPDEF[p].hid) { const x = i % m.w, y = (i / m.w) | 0, z = m.h[i] + 1; if (World.solid(x, y, z)) continue; RN.props.push({ kind: 'prop', i, x, y, z, fx: x, fy: y, fz: z, k: 1, t: 0 }); } }
  RN.hero = []; RN.camSnap = true;
}
function openGate(m, o) { const z = m.h[o.y * m.w + o.x] + 1; for (let k = 0; k < 6; k++) World.change(o.x, o.y, z + k, 0); World.remake(); }
