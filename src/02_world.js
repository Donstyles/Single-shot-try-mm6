// ===== World model: tiles, props, structures, map grid, pathfinding, LOS =====
const T = { VOID: 0, DIRT: 1, GRASS: 2, STONE: 3, SAND: 4, WATER: 5, SNOW: 6, ICE: 7, LAVA: 8, DRY: 9, SWAMP: 10, PATH: 11, SPATH: 12, BSAND: 13, BSTONE: 14, CARPET: 15, WOOD: 16, SLAB1: 17, SLAB2: 18, SLAB3: 19, SLAB4: 20, BRIDGEX: 21, BRIDGEY: 22, EARTH: 23, DGRASS: 24, DEAD: 25, CRAG: 26, PAVE: 27, STEP: 28 };
// Tiles come from the 32px sheet (index = picture number in the pack). im = variants picked per tile,
// tint = recoloured copy of the sheet (TILE_TINTS), liq = liquid (drawn sunk, not walkable), col = minimap colour.
const TILE_TINTS = {
  sand: [{ set: 40, s: 1.25, l: 1.42 }], snow: [{ only: [50, 175], set: 205, s: 0.14, l: 2.55 }],
  dry: [{ only: [50, 175], h: -34, s: 0.8, l: 1.3 }], dead: [{ only: [50, 175], set: 285, s: 0.25, l: 1.05 }],
  lava: [{ only: [175, 265], set: 16, s: 1.8, l: 0.92 }], mire: [{ only: [175, 265], set: 92, s: 0.7, l: 0.66 }],
  warm: [{ set: 36, s: 3.4, l: 1.12 }], red: [{ set: 6, s: 2.0, l: 1.22 }], blue: [{ set: 214, s: 1.5, l: 1.15 }], gold: [{ set: 44, s: 2.4, l: 1.5 }],
  gloom: [{ set: 252, s: 0.55, l: 0.6 }], pale: [{ set: 230, s: 0.5, l: 1.08 }],
  frost: [{ only: [270, 360], set: 205, s: 1.1, l: 1.1 }], ember: [{ set: 12, s: 1.5, l: 0.8 }], night: [{ set: 265, s: 0.9, l: 0.7 }],
};
const GRASS_IM = [22, 23, 24, 37, 38, 39, 37, 38], WATER_IM = [100, 101, 102, 103, 102, 101, 97, 98, 99, 100, 103];
const TILEDEF = [
  { n: 'void' },
  { n: 'dirt', im: [0, 1, 2, 4, 5, 6, 8, 9, 10], walk: 1, col: '#a06a4e' }, { n: 'grass', im: GRASS_IM, walk: 1, col: '#9cc24c' },
  { n: 'rock', im: [11, 12, 13, 14, 15, 16], walk: 1, col: '#8c6450' }, { n: 'sand', im: [0, 1, 2, 4, 5, 6, 8, 9, 10], tint: 'sand', walk: 1, col: '#dcc078' },
  { n: 'water', im: WATER_IM, liq: 1, col: '#4f8fba' }, { n: 'snow', im: [40], tint: 'snow', walk: 1, col: '#e8eef4' },
  { n: 'ice', im: [114], walk: 1, col: '#a8c8e0' }, { n: 'lava', im: WATER_IM, tint: 'lava', liq: 1, col: '#e0541c', glow: 1 },
  { n: 'dry grass', im: [40], tint: 'dry', walk: 1, col: '#a8a848' }, { n: 'mire', im: WATER_IM, tint: 'mire', liq: 1, col: '#4c6a3c' },
  { n: 'road', im: [0, 1, 2, 4, 5, 6, 8, 9, 10], walk: 1, col: '#b08868', road: 1 }, { n: 'trail', im: [3], walk: 1, col: '#7a4a30', road: 1 },
  { n: 'sandstone', im: [61], tint: 'warm', walk: 1, col: '#b89c70' }, { n: 'cobbles', im: [61], walk: 1, col: '#788888' },
  { n: 'doorstep', im: [25], tint: 'red', walk: 1, col: '#a04030' }, { n: 'planks', im: [25], walk: 1, col: '#6a4434' },
  { n: 'flagstone', im: [63], walk: 1, col: '#889898', road: 1 }, { n: 'cobble', im: [61], walk: 1, col: '#788888', road: 1 },
  { n: 'boardwalk', im: [25, 26], walk: 1, col: '#6a4434', road: 1 }, { n: 'pavers', im: [63], tint: 'warm', walk: 1, col: '#b89c70', road: 1 },
  { n: 'bridge', im: [25], walk: 1, bridge: 1, col: '#6a4434', road: 1 }, { n: 'bridge', im: [25], walk: 1, bridge: 1, col: '#6a4434', road: 1 },
  { n: 'dark earth', im: [17, 18, 19, 20, 21], walk: 1, col: '#6a3c28' }, { n: 'deep grass', im: [40], walk: 1, col: '#3c7a34' }, { n: 'withered grass', im: [40], tint: 'dead', walk: 1, col: '#6a5a70' },
  { n: 'crag', im: [11, 12, 13, 14, 15, 16], tint: 'gloom', col: '#2a2638', fill: 11, fillN: 6, ft: 1 }, { n: 'causeway', im: [63], tint: 'pale', walk: 1, col: '#a8b0c0', road: 1, fill: 61, fillN: 1, ft: 1 }, { n: 'stair', im: [61], tint: 'pale', walk: 1, col: '#8890a4', road: 1 },
];
for (const k of [T.GRASS, T.DRY, T.DGRASS, T.SNOW, T.DEAD]) { TILEDEF[k].fill = 0; TILEDEF[k].fillN = 3; }
TILEDEF[T.GRASS].edge = [22, 23, 24];
const P = { NONE: 0, ROCKS: 1, BOULDER: 2, REEDS: 3, BERRY: 4, DEADBUSH: 5, FIRE: 6, STUMP: 7, FLOWER: 8, CRYSTAL: 9, LOG: 10, CACTUS: 11, SPIKE: 12, FENCEA: 13, FENCEB: 14, TREE1: 15, TREE2: 16, TREE3: 17, MUSHROOM: 18, BONES: 19, TOMB: 20, TORCH: 21, LILY: 22, WEB: 23, BANNER: 24, BARREL: 25, CRATE: 26, STATUE: 27, TENT: 28, WELL: 29, GOLD: 30, PICKED: 31, FOUNTAIN: 32, BUSH1: 33, BUSH2: 34, BUSH3: 35, HEDGE: 36, BROCK: 37, BROCK2: 38, REDROCK: 39, WROCK: 40, WROCK2: 41, TUFT: 42, PETALS: 43, LOGPILE: 44, FERN: 45, OAK: 46, TGRASS: 47 };
// im = sheet picture drawn one level above the ground tile; w = hand-drawn sprite (drawn double size); flat = drawn in place of the tile surface
const PROPDEF = [
  null,
  { im: 67 }, { im: 65, block: 1 }, { im: 45 }, { im: 41, block: 1, harvest: 'herb_red', name: 'Redcap blossoms' }, { im: 43, tint: 'dry' },
  { w: 'torch', w2: 'torch2', block: 1, light: 1 }, { im: 52, block: 1 }, { im: 42, block: 1, harvest: 'herb_yellow', name: 'Sunpetal' },
  { im: 44, tint: 'frost', block: 1, harvest: 'herb_blue', name: 'Frostbloom' }, { im: 48, block: 1 }, { im: 59, block: 1 }, { im: 68, block: 1 },
  { im: 50, block: 1 }, { im: 51, block: 1 },
  { im: 52, block: 1, top: [29, 22, 3], tall: 1 }, { im: 52, block: 1, top: [32, 23, 2], tall: 1 }, { im: 52, block: 1, top: [35, 19, 1], toptint: 'dead', bare: 1, tall: 1 },
  { im: 44, block: 1, harvest: 'herb_purple', name: 'Duskbloom' }, { w: 'bones' }, { w: 'tomb', block: 1 }, { w: 'torch', w2: 'torch2', block: 1, light: 1 },
  { im: 75, flat: 1 }, { w: 'web' }, { w: 'banner', block: 1 }, { w: 'barrel', block: 1 }, { w: 'crate', block: 1 }, { w: 'statue', block: 1 },
  { w: 'tent', block: 1 }, { w: 'well', block: 1 }, { w: 'gold' }, { im: 43 }, { w: 'fountain', block: 1 },
  { im: 29, block: 1 }, { im: 32, block: 1 }, { im: 35, block: 1 }, { im: 27, block: 1 }, { im: 55, block: 1 }, { im: 57, block: 1 }, { im: 60, block: 1 },
  { im: 72, flat: 1, block: 1 }, { im: 78, flat: 1, block: 1 }, { im: 43 }, { im: 47 }, { im: 49, block: 1 }, { im: 30, block: 1 }, { im: 52, block: 1, top: [29, 36, 3], big: 1, tall: 1 }, { im: 36 },
];
// buildings and walls are stacks of 8px slabs: n wall slabs of `wall`, capped by one `roof` slab
const STRUCT = [
  null,
  { wall: 61, roof: 25, rt: 'red', n: 5 },            // 1 shop: cobble walls, red plank roof
  { wall: 11, roof: 25, n: 4 },                        // 2 cottage
  { wall: 61, roof: 63, n: 2 },                        // 3 dungeon stone wall
  { wall: 61, wt: 'warm', roof: 63, rt: 'warm', n: 2 }, // 4 sandstone wall
  { wall: 61, roof: 25, rt: 'blue', n: 6 },           // 5 guild / hall: blue roof
  { wall: 14, roof: 12, n: 2 },                        // 6 cave wall
  { wall: 114, roof: 114, n: 2 },                      // 7 ice wall
  { wall: 0, roof: 3, n: 2 },                          // 8 earth wall
  { wall: 61, wt: 'warm', roof: 25, rt: 'red', n: 5 }, // 9 sandstone shop
  { wall: 25, roof: 26, n: 3 },                        // 10 wooden hut
  { wall: 61, roof: 63, n: 10 },                        // 11 tower
  { wall: 13, roof: 11, n: 3 },                        // 12 rock mound (dungeon mouths)
  { wall: 63, wt: 'warm', roof: 25, rt: 'gold', n: 6 }, // 13 temple
  { wall: 61, roof: 25, n: 4 },                        // 14 stone cottage
  { wall: 61, roof: 61, n: 3 },                        // 15 rampart
  { wall: 25, roof: 25, n: 2 },                        // 16 wooden wall
  { wall: 61, wt: 'night', roof: 63, rt: 'night', n: 3 }, // 17 obsidian wall
  { wall: 61, wt: 'gloom', roof: 63, rt: 'gloom', n: 15 }, // 18 the Bell Stair's gate tower and summit stones
  { wall: 61, roof: 25, n: 8 }, // 19 mill
  { wall: 25, roof: 25, rt: 'red', n: 4 }, // 20 timber house
  { wall: 61, wt: 'warm', roof: 25, n: 4 }, // 21 plastered house
];
function newMap(id, w, h) {
  const n = w * h;
  return { id, w, d: h, t: new Uint8Array(n), h: new Int16Array(n), p: new Uint8Array(n), s: new Uint8Array(n), v: new Uint8Array(n),
    seen: new Uint8Array(n), vis: new Uint8Array(n), lb: new Uint8Array(n), ev: {}, decals: {}, objs: [], mons: [], spawn: [], name: id, outdoor: true, occ: new Int16Array(n) };
}
const inMap = (m, x, y) => x >= 0 && y >= 0 && x < m.w && y < m.d;
// Spells that carry the party (over fire, down a cliff, through the air) carry the party alone: PSTEP is set while a step is judged for it.
let PSTEP = 0;
const pbuff = k => PSTEP && G.buffs && G.buffs[k];
function canStand(m, x, y) {
  if (x < 0 || y < 0 || x >= m.w || y >= m.d) return false;
  const i = y * m.w + x, td = TILEDEF[m.t[i]];
  if (!td.walk && !(td.liq && (pbuff('fly') || (m.t[i] === T.LAVA ? pbuff('ember') : G.waterWalk)))) return false;
  if (m.s[i]) return false;
  const p = m.p[i]; if (p && PROPDEF[p].block) return false;
  return true;
}
function stepOK(m, x0, y0, x1, y1, fly) {
  if (!canStand(m, x1, y1)) return false;
  const air = fly || pbuff('fly'), dh = m.h[y1 * m.w + x1] - m.h[y0 * m.w + x0];
  if (!air && (dh > 1 || (dh < -1 && !pbuff('feather')))) return false;
  if (x0 !== x1 && y0 !== y1) { // diagonal: no corner cutting through walls
    const a = canStand(m, x1, y0) && (air || Math.abs(m.h[y0 * m.w + x1] - m.h[y0 * m.w + x0]) <= 1);
    const b = canStand(m, x0, y1) && (air || Math.abs(m.h[y1 * m.w + x0] - m.h[y0 * m.w + x0]) <= 1);
    if (!a && !b) return false;
    if (!m.outdoor && (!a || !b)) return false;
  }
  return true;
}
function partyStepOK(m, x0, y0, x1, y1) { PSTEP = 1; const r = stepOK(m, x0, y0, x1, y1); PSTEP = 0; return r; }
// occupancy: 0 free, >0 monster index+1, -1 party, -2 object/npc
function occAt(m, x, y) { return m.occ[y * m.w + x]; }
function rebuildOcc(m) {
  m.occ.fill(0);
  if (!m.lb) m.lb = new Uint8Array(m.w * m.d); m.lb.fill(0);
  for (const o of m.objs) if (o.block && !o.gone) { m.occ[o.y * m.w + o.x] = -2; if (o.k === 'gate' || o.lb) m.lb[o.y * m.w + o.x] = o.lb || 1; }   // lb: 1 stops sight; 2 stops sight and is a door the party opens by walking into it
  for (let i = 0; i < m.mons.length; i++) { const mo = m.mons[i]; if (mo.hp > 0) m.occ[mo.y * m.w + mo.x] = i + 1; }
  if (G.party && G.map === m) for (const t of G.party.trail) m.occ[t.y * m.w + t.x] = -1;
}
// A* (8-dir). returns array of [x,y] excluding start, or null
function findPath(m, sx, sy, tx, ty, opts) {
  opts = opts || {};
  const w = m.w, n = w * m.d, maxIt = opts.max || 6000;
  if (!inMap(m, tx, ty)) return null;
  const g = new Float32Array(n).fill(1e9), from = new Int32Array(n).fill(-1), closed = new Uint8Array(n);
  const heap = []; const push = (i, f) => { heap.push([f, i]); let k = heap.length - 1; while (k > 0) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; const t = heap[p]; heap[p] = heap[k]; heap[k] = t; k = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (;;) { let l = 2 * k + 1, r = l + 1, s = k; if (l < heap.length && heap[l][0] < heap[s][0]) s = l; if (r < heap.length && heap[r][0] < heap[s][0]) s = r; if (s === k) break; const t = heap[s]; heap[s] = heap[k]; heap[k] = t; k = s; } } return top; };
  const si = sy * w + sx, ti = ty * w + tx; g[si] = 0; push(si, 0);
  let it = 0, best = si, bestH = 1e9; const adj = opts.adjacent;
  while (heap.length && it++ < maxIt) {
    const cur = pop()[1]; if (closed[cur]) continue; closed[cur] = 1;
    const cx = cur % w, cy = (cur / w) | 0;
    const hd = cheb(cx, cy, tx, ty);
    if (hd < bestH) { bestH = hd; best = cur; }
    if (cur === ti || (adj && hd <= 1)) { best = cur; bestH = -1; break; }
    for (let d = 0; d < 8; d++) {
      const nx = cx + DIRS8[d][0], ny = cy + DIRS8[d][1];
      if (nx < 0 || ny < 0 || nx >= w || ny >= m.d) continue;
      const ni = ny * w + nx; if (closed[ni]) continue;
      if (!(opts.party ? partyStepOK : stepOK)(m, cx, cy, nx, ny)) continue;
      const oc = m.occ[ni]; let evc = 0;
      // on a causeway one pace wide a foe in the way is something to walk up to, not a wall
      if ((oc > 0 || oc === -2) && ni !== ti) { if (oc > 0 && m.tall) evc = 30; else if (oc === -2 && m.lb[ni] === 2) evc = 2; else continue; }
      const ev = m.ev[ni]; if (ev && ni !== ti) { if (ev.type !== 'trap') continue; if (ev.found && !ev.done) evc = 25; }
      const ng = g[cur] + (d < 4 ? 1 : 1.41) + evc;
      if (ng < g[ni]) { g[ni] = ng; from[ni] = cur; push(ni, ng + Math.hypot(nx - tx, ny - ty)); }
    }
  }
  if (bestH !== -1 && !opts.partial) return null;
  const path = []; let c = best; while (c !== si && c >= 0) { path.push([c % w, (c / w) | 0]); c = from[c]; }
  return path.reverse();
}
// line of sight between tiles (walls and tall terrain block)
function los(m, x0, y0, x1, y1) {
  let dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, err = dx - dy;
  const hmax = Math.max(m.h[y0 * m.w + x0], m.h[y1 * m.w + x1]) + 2;
  let x = x0, y = y0;
  for (;;) {
    if (x === x1 && y === y1) return true;
    const e2 = 2 * err; if (e2 > -dy) { err -= dy; x += sx; } if (e2 < dx) { err += dx; y += sy; }
    if (x === x1 && y === y1) return true;
    const i = y * m.w + x;
    if (m.s[i] || (m.t[i] === 0 && !m.tall) || m.h[i] > hmax || (m.lb && m.lb[i])) return false;
  }
}
// multi-source BFS distance field from the party (for monster pursuit)
let FLOW = null, FLOWQ = null;
function computeFlow(m) {
  const n = m.w * m.d;
  if (!FLOW || FLOW.length !== n) { FLOW = new Int16Array(n); FLOWQ = new Int32Array(n); }
  FLOW.fill(-1); let qh = 0, qt = 0; const w = m.w;
  for (const t of G.party.trail) { const i = t.y * w + t.x; if (FLOW[i] < 0) { FLOW[i] = 0; FLOWQ[qt++] = i; } }
  while (qh < qt) {
    const cur = FLOWQ[qh++], d = FLOW[cur]; if (d >= 28) continue;
    const cx = cur % w, cy = (cur / w) | 0;
    for (let k = 0; k < 8; k++) {
      const nx = cx + DIRS8[k][0], ny = cy + DIRS8[k][1];
      if (nx < 0 || ny < 0 || nx >= w || ny >= m.d) continue;
      const ni = ny * w + nx; if (FLOW[ni] >= 0) continue;
      if (!stepOK(m, nx, ny, cx, cy)) continue;
      FLOW[ni] = d + 1; FLOWQ[qt++] = ni;
    }
  }
}
// field of view (dungeons): mark vis + seen within radius with LOS
function computeFOV(m, px, py, rad) {
  m.vis.fill(0);
  const w = m.w;
  const mark = (x, y) => { if (inMap(m, x, y)) { const i = y * w + x; m.vis[i] = 1; m.seen[i] = 1; } };
  if (m.vista) { m.vis.fill(1); m.seen.fill(1); return; }
  if (m.outdoor) {
    const r = rad;
    for (let y = py - r; y <= py + r; y++) for (let x = px - r; x <= px + r; x++) if (inMap(m, x, y) && (x - px) * (x - px) + (y - py) * (y - py) <= r * r) mark(x, y);
    return;
  }
  mark(px, py);
  const cast = (tx, ty) => {
    let dx = Math.abs(tx - px), dy = Math.abs(ty - py), sx = px < tx ? 1 : -1, sy = py < ty ? 1 : -1, err = dx - dy, x = px, y = py;
    for (let k = 0; k < rad * 2; k++) {
      const e2 = 2 * err; if (e2 > -dy) { err -= dy; x += sx; } if (e2 < dx) { err += dx; y += sy; }
      if (!inMap(m, x, y)) return; if ((x - px) * (x - px) + (y - py) * (y - py) > rad * rad) return;
      mark(x, y); const i = y * w + x; if (m.s[i] || m.t[i] === 0 || (m.lb && m.lb[i])) return;
      if (x === tx && y === ty) return;
    }
  };
  for (let k = -rad; k <= rad; k++) { cast(px + k, py - rad); cast(px + k, py + rad); cast(px - rad, py + k); cast(px + rad, py + k); }
  // reveal walls adjacent to visible floor so rooms look complete
  for (let y = Math.max(1, py - rad); y < Math.min(m.d - 1, py + rad); y++) for (let x = Math.max(1, px - rad); x < Math.min(w - 1, px + rad); x++) {
    const i = y * w + x; if (m.vis[i] || !m.s[i]) continue;
    for (let d = 0; d < 8; d++) { const j = (y + DIRS8[d][1]) * w + x + DIRS8[d][0]; if (m.vis[j] && !m.s[j] && m.t[j]) { m.vis[i] = 2; m.seen[i] = 1; break; } }
  }
}
function nearestFree(m, x, y, rad) {
  for (let r = 0; r <= (rad || 6); r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
    const nx = x + dx, ny = y + dy; if (canStand(m, nx, ny) && !m.occ[ny * m.w + nx] && !m.ev[ny * m.w + nx]) return [nx, ny];
  }
  return null;
}
