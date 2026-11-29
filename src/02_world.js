// ===== World model: tiles, props, structures, map grid, pathfinding, LOS =====
const T = { VOID: 0, DIRT: 1, GRASS: 2, STONE: 3, SAND: 4, WATER: 5, SNOW: 6, ICE: 7, LAVA: 8, DRY: 9, SWAMP: 10, PATH: 11, SPATH: 12, BSAND: 13, BSTONE: 14, CARPET: 15, WOOD: 16, SLAB1: 17, SLAB2: 18, SLAB3: 19, SLAB4: 20, BRIDGEX: 21, BRIDGEY: 22 };
// c,r = sheet cell; liq = liquid (not walkable); vars = number of random variants along the row; col = minimap colour
const TILEDEF = [
  { n: 'void' },
  { n: 'dirt', c: 0, r: 0, walk: 1, col: '#7a5548' }, { n: 'grass', c: 1, r: 0, walk: 1, col: '#7fae3a' },
  { n: 'stone', c: 2, r: 0, walk: 1, col: '#6d6a7c' }, { n: 'sand', c: 3, r: 0, walk: 1, col: '#e8b27c' },
  { n: 'water', c: 4, r: 0, liq: 1, col: '#5b8fd6', bed: 4 }, { n: 'snow', c: 0, r: 2, walk: 1, col: '#e8f0f4' },
  { n: 'ice', c: 1, r: 2, walk: 1, col: '#b8d4ea' }, { n: 'lava', c: 2, r: 2, liq: 1, col: '#e6482e', glow: 1 },
  { n: 'dry grass', c: 3, r: 2, walk: 1, col: '#b0a03c' }, { n: 'mire', c: 4, r: 2, liq: 1, col: '#b0789c', bed: 1 },
  { n: 'path', c: 0, r: 4, walk: 1, vars: 11, col: '#c08a5a', road: 1 }, { n: 'trail', c: 0, r: 6, walk: 1, vars: 11, col: '#d8cf9c', road: 1 },
  { n: 'sandstone', c: 0, r: 8, walk: 1, col: '#a89878' }, { n: 'stonework', c: 1, r: 8, walk: 1, col: '#7c8494' },
  { n: 'carpet', c: 2, r: 8, walk: 1, col: '#a03c30' }, { n: 'planks', c: 3, r: 8, walk: 1, col: '#7a5a34' },
  { n: 'flagstone', c: 4, r: 8, walk: 1, col: '#b09c80', road: 1 }, { n: 'cobble', c: 5, r: 8, walk: 1, col: '#8a8c9c', road: 1 },
  { n: 'boardwalk', c: 6, r: 8, walk: 1, col: '#80603c', road: 1 }, { n: 'pavers', c: 7, r: 8, walk: 1, col: '#c0a868', road: 1 },
  { n: 'bridge', c: 8, r: 8, walk: 1, bridge: 1, col: '#c8a878', road: 1 }, { n: 'bridge', c: 9, r: 8, walk: 1, bridge: 1, col: '#c8a878', road: 1 },
];
const P = { NONE: 0, ROCKS: 1, BOULDER: 2, REEDS: 3, BERRY: 4, DEADBUSH: 5, FIRE: 6, STUMP: 7, FLOWER: 8, CRYSTAL: 9, LOG: 10, CACTUS: 11, SPIKE: 12, FENCEA: 13, FENCEB: 14, TREE1: 15, TREE2: 16, TREE3: 17, MUSHROOM: 18, BONES: 19, TOMB: 20, TORCH: 21, LILY: 22, WEB: 23, BANNER: 24, BARREL: 25, CRATE: 26, STATUE: 27, TENT: 28, WELL: 29, GOLD: 30, PICKED: 31, FOUNTAIN: 32 };
const PROPDEF = [
  null,
  { c: 8, r: 0 }, { c: 9, r: 0, block: 1 }, { c: 10, r: 0 }, { c: 8, r: 1, block: 1, harvest: 'herb_red', name: 'Redcap bush' }, { c: 9, r: 1 },
  { c: 10, r: 1, block: 1, light: 1, flick: 1 }, { c: 8, r: 2, block: 1 }, { c: 9, r: 2, block: 1, harvest: 'herb_yellow', name: 'Sunpetal bush' },
  { c: 10, r: 2, block: 1, harvest: 'herb_blue', name: 'Frostbloom crystal' }, { c: 8, r: 3, block: 1 }, { c: 9, r: 3, block: 1 }, { c: 10, r: 3, block: 1 },
  { c: 10, r: 8, block: 1 }, { c: 10, r: 9, block: 1 },
  { c: 8, r: 3, block: 1, top: [8, 1], tall: 1 }, { c: 8, r: 3, block: 1, top: [9, 2], tall: 1 }, { c: 8, r: 3, block: 1, top: [9, 1], tall: 1 },
  { w: 'mushroom', harvest: 'herb_purple', name: 'Gloomcap' }, { w: 'bones' }, { w: 'tomb', block: 1 }, { w: 'torch', w2: 'torch2', block: 1, light: 1 },
  { w: 'lilypad' }, { w: 'web' }, { w: 'banner', block: 1 }, { w: 'barrel', block: 1 }, { w: 'crate', block: 1 }, { w: 'statue', block: 1 },
  { w: 'tent', block: 1 }, { w: 'well', block: 1 }, { w: 'gold' }, { c: 9, r: 1, block: 1 }, { w: 'fountain', block: 1 },
];
// structures stacked on a column: wall tile, roof tile, n wall blocks (roof adds one more)
const STRUCT = [
  null,
  { wall: T.BSTONE, roof: T.CARPET, n: 2 },   // 1 shop: stone + red roof
  { wall: T.BSAND, roof: T.WOOD, n: 1 },      // 2 cottage
  { wall: T.BSTONE, roof: T.BSTONE, n: 0 },   // 3 dungeon stone wall (1 block)
  { wall: T.BSAND, roof: T.BSAND, n: 0 },     // 4 sandstone wall
  { wall: T.BSTONE, roof: T.SLAB2, n: 2 },    // 5 castle / guild
  { wall: T.STONE, roof: T.STONE, n: 0 },     // 6 cave wall
  { wall: T.ICE, roof: T.SNOW, n: 0 },        // 7 ice wall
  { wall: T.DIRT, roof: T.DIRT, n: 0 },       // 8 earth wall
  { wall: T.BSAND, roof: T.CARPET, n: 2 },    // 9 sandstone shop
  { wall: T.WOOD, roof: T.SLAB3, n: 1 },      // 10 wooden hut
  { wall: T.BSTONE, roof: T.SLAB2, n: 4 },    // 11 tower
  { wall: T.STONE, roof: T.STONE, n: 1 },     // 12 tall rock
  { wall: T.BSAND, roof: T.SLAB4, n: 2 },     // 13 temple
  { wall: T.BSTONE, roof: T.WOOD, n: 1 },     // 14 stone cottage
  { wall: T.BSTONE, roof: T.BSTONE, n: 1 },   // 15 rampart
  { wall: T.WOOD, roof: T.WOOD, n: 0 },       // 16 wooden wall
];
function newMap(id, w, h) {
  const n = w * h;
  return { id, w, d: h, t: new Uint8Array(n), h: new Int8Array(n), p: new Uint8Array(n), s: new Uint8Array(n), v: new Uint8Array(n),
    seen: new Uint8Array(n), vis: new Uint8Array(n), lb: new Uint8Array(n), ev: {}, decals: {}, objs: [], mons: [], spawn: [], name: id, outdoor: true, occ: new Int16Array(n) };
}
const inMap = (m, x, y) => x >= 0 && y >= 0 && x < m.w && y < m.d;
function canStand(m, x, y) {
  if (x < 0 || y < 0 || x >= m.w || y >= m.d) return false;
  const i = y * m.w + x, td = TILEDEF[m.t[i]];
  if (!td.walk && !(td.liq && G.waterWalk && m.t[i] !== T.LAVA)) return false;
  if (m.s[i]) return false;
  const p = m.p[i]; if (p && PROPDEF[p].block) return false;
  return true;
}
function stepOK(m, x0, y0, x1, y1, fly) {
  if (!canStand(m, x1, y1)) return false;
  if (!fly && Math.abs(m.h[y1 * m.w + x1] - m.h[y0 * m.w + x0]) > 1) return false;
  if (x0 !== x1 && y0 !== y1) { // diagonal: no corner cutting through walls
    const a = canStand(m, x1, y0) && Math.abs(m.h[y0 * m.w + x1] - m.h[y0 * m.w + x0]) <= 1;
    const b = canStand(m, x0, y1) && Math.abs(m.h[y1 * m.w + x0] - m.h[y0 * m.w + x0]) <= 1;
    if (!a && !b) return false;
    if (!m.outdoor && (!a || !b)) return false;
  }
  return true;
}
// occupancy: 0 free, >0 monster index+1, -1 party, -2 object/npc
function occAt(m, x, y) { return m.occ[y * m.w + x]; }
function rebuildOcc(m) {
  m.occ.fill(0);
  if (!m.lb) m.lb = new Uint8Array(m.w * m.d); m.lb.fill(0);
  for (const o of m.objs) if (o.block && !o.gone) { m.occ[o.y * m.w + o.x] = -2; if (o.k === 'gate') m.lb[o.y * m.w + o.x] = 1; }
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
      if (!stepOK(m, cx, cy, nx, ny)) continue;
      const oc = m.occ[ni]; if ((oc > 0 || oc === -2) && ni !== ti) continue;
      const ev = m.ev[ni]; let evc = 0; if (ev && ni !== ti) { if (ev.type !== 'trap') continue; if (ev.found && !ev.done) evc = 25; }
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
  const hmax = Math.max(m.h[y0 * m.w + x0], m.h[y1 * m.w + x1]) + 3;
  let x = x0, y = y0;
  for (;;) {
    if (x === x1 && y === y1) return true;
    const e2 = 2 * err; if (e2 > -dy) { err -= dy; x += sx; } if (e2 < dx) { err += dx; y += sy; }
    if (x === x1 && y === y1) return true;
    const i = y * m.w + x;
    if (m.s[i] || m.t[i] === 0 || m.h[i] > hmax || (m.lb && m.lb[i])) return false;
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
