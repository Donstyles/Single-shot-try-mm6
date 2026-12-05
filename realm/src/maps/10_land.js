// A region of open country built in blocks at the characters' own scale: a tile is about a metre and a storey is eight cells.
// landMap(spec) gives a map for World.load. Its builder shapes the land, lays the river and the roads, sets out the town and
// raises its buildings, and leaves in `sites` every place the game needs to know: doors, keepers, entrances, camps, gates.
const noise2 = seed => { const v = (x, y) => hash(x, y, seed), sm = t => t * t * (3 - 2 * t); return (x, y) => { const ix = Math.floor(x), iy = Math.floor(y), fx = sm(x - ix), fy = sm(y - iy); return (v(ix, iy) * (1 - fx) + v(ix + 1, iy) * fx) * (1 - fy) + (v(ix, iy + 1) * (1 - fx) + v(ix + 1, iy + 1) * fx) * fy; }; };
const smooth = (a, b, t) => { t = Math.max(0, Math.min(1, (t - a) / (b - a))); return t * t * (3 - 2 * t); };
// A building is set out in its own frame: u runs along the front, v from the back wall (0) to the front wall (d - 1).
// The front faces south (+y) or east (+x), the two sides the unturned view looks at.
function frame(x0, y0, side) {
  const E = side === 'E', p = (u, v) => E ? [x0 + v, y0 + u] : [x0 + u, y0 + v];
  const bx = (u0, v0, z0, u1, v1, z1, m) => { const [ax, ay] = p(u0, v0), [cx, cy] = p(u1, v1); box(Math.min(ax, cx), Math.min(ay, cy), z0, Math.max(ax, cx), Math.max(ay, cy), z1, m); };
  return { E, p, box: bx, set: (u, v, z, m) => { const [x, y] = p(u, v); set(x, y, z, m); } };
}
// what each kind of building is: width along the front, depth, storeys, wall, roof
const HOUSES = {
  house: { w: 8, d: 7, st: 1, wall: 'PLASTER', roof: 'ROOF', frame: 1 }, cottage: { w: 7, d: 6, st: 1, wall: 'WHITEWASH', roof: 'SLATE', frame: 1 },
  tavern: { w: 13, d: 9, st: 2, wall: 'PLASTER', roof: 'ROOF', frame: 1, chimney: 1 }, townhall: { w: 13, d: 9, st: 2, wall: 'STONE', roof: 'SLATE', turret: 1 },
  weapon: { w: 9, d: 8, st: 1, wall: 'TOWER', roof: 'SLATE', chimney: 2 }, armor: { w: 9, d: 8, st: 1, wall: 'STONE', roof: 'ROOF', chimney: 1 },
  general: { w: 9, d: 7, st: 1, wall: 'PLASTER', roof: 'ROOF', frame: 1, awning: 'CLOTH' }, magic: { w: 7, d: 7, st: 2, wall: 'WHITEWASH', roof: 'DOME', frame: 1, spire: 1 },
  guild: { w: 9, d: 9, st: 3, wall: 'KEEP', roof: 'SLATE', spire: 1, slits: 1 }, temple: { w: 9, d: 13, st: 1, wall: 'WHITE', roof: 'SLATE', steep: 1, bell: 1, high: 4 },
  bank: { w: 9, d: 8, st: 1, wall: 'TOWER', roof: 'SLAB', flat: 1 }, stable: { w: 12, d: 8, st: 1, wall: 'PLANK', roof: 'ROOF', open: 1 }, training: { w: 12, d: 9, yard: 1 },
};
// Raises one building with its front wall's outer face on the lot's front line. L is the level its floor is walked at.
// Returns where its door is from outside, and where its keeper stands inside.
function raise(kind, x0, y0, side, L) {
  const K = HOUSES[kind] || HOUSES.house, f = frame(x0, y0, side), w = K.w, d = K.d, du = (w >> 1) - 1;
  if (K.yard) {   // the drill yard: a paling round bare ground, straw men, a lean-to at the back
    f.box(0, 0, L - 1, w - 1, d - 1, L - 1, M.DIRT);
    for (let u = 0; u < w; u++) for (let v = 0; v < d; v++) if ((u === 0 || v === 0 || u === w - 1 || v === d - 1) && !(v === d - 1 && (u === du || u === du + 1))) { f.box(u, v, L, u, v, L + 1, M.BEAM); if ((u + v) % 3 === 0) f.set(u, v, L + 2, M.BEAM); }
    for (const u of [2, w - 3]) { f.box(u, 3, L, u, 3, L + 3, M.BEAM); f.set(u, 3, L + 4, M.HAY); f.box(u - 1, 3, L + 2, u + 1, 3, L + 2, M.BEAM); }
    f.box(du - 1, 1, L + 5, du + 2, 2, L + 5, M.ROOF); f.box(du - 1, 1, L, du - 1, 1, L + 4, M.BEAM); f.box(du + 2, 1, L, du + 2, 1, L + 4, M.BEAM);
    return { door: f.p(du, d), keeper: f.p(du, 2), talk: f.p(du, 4) };
  }
  const wall = M[K.wall], roof = M[K.roof], top = L + 8 * K.st + (K.high || 0) - 1;   // top: the wall's last course
  f.box(0, 0, L - 1, w - 1, d - 1, top, wall); f.box(0, 0, L - 1, w - 1, d - 1, L, M.STONE);
  if (K.frame) { for (const [u, v] of [[0, 0], [w - 1, 0], [0, d - 1], [w - 1, d - 1]]) f.box(u, v, L - 1, u, v, top, M.BEAM); f.box(0, 0, top, w - 1, d - 1, top, M.BEAM); for (let k = 1; k < K.st; k++) f.box(0, 0, L + 8 * k - 1, w - 1, d - 1, L + 8 * k - 1, M.BEAM); }
  f.box(1, 1, L, w - 2, d - 2, top, 0); f.box(1, 1, L - 1, w - 2, d - 2, L - 1, M.PLANK);
  for (let k = 1; k < K.st; k++) f.box(1, 1, L + 8 * k - 1, w - 2, d - 2, L + 8 * k - 1, M.PLANK);
  if (!K.flat) f.box(1, 1, top, w - 2, d - 2, top, M.PLANK);   // a ceiling under the roof, so the room opens at the head of its walls
  if (K.open) { f.box(1, d - 1, L, w - 2, d - 1, top - 2, 0); for (let u = 4; u < w - 2; u += 4) f.box(u, d - 1, L, u, d - 1, top - 2, M.BEAM); }   // an open front on posts
  else { f.box(du, d - 1, L, du + 1, d - 1, L + 4, 0);
    for (let k = 0; k < K.st; k++) { const z = L + 8 * k + 3;   // windows: front, then the two sides
      for (let u = 2; u < w - 2; u += 3) if (k || u < du - 1 || u > du + 2) f.box(u, d - 1, z, u, d - 1, z + 1, 0);
      for (let v = 2; v < d - 2; v += 3) { f.box(w - 1, v, z, w - 1, v, z + 1, 0); f.box(0, v, z, 0, v, z + 1, 0); } } }
  if (K.slits) for (let k = 1; k < K.st; k++) for (const u of [2, w - 3]) { const [x, y] = f.p(u, d - 1); SLIT[I(x, y, L + 8 * k + 3)] |= f.E ? 2 : 1; SLIT[I(x, y, L + 8 * k + 4)] |= f.E ? 2 : 1; }
  // the roof
  if (K.flat) { f.box(0, 0, top + 1, w - 1, d - 1, top + 1, roof); for (let u = 0; u < w; u++) for (let v = 0; v < d; v++) if (u === 0 || v === 0 || u === w - 1 || v === d - 1) { f.set(u, v, top + 2, wall); if ((u + v) & 1) f.set(u, v, top + 3, wall); } }
  else if (K.spire) { f.box(-1, -1, top + 1, w, d, top + 1, roof); for (let k = 0; k * 2 < w; k++) f.box(k, k, top + 2 + k * 3, w - 1 - k, d - 1 - k, top + 4 + k * 3, roof); f.set(w >> 1, d >> 1, top + 2 + Math.ceil(w / 2) * 3, M.GOLD); }
  else { const rise = K.steep ? 3 : 2;   // a pitched roof, its ridge along the front, with eaves and gable ends
    for (let i = 0; i < d + 2; i++) { const r = Math.min(i, d + 1 - i), z = top + 1 + r * rise; f.box(-1, -1 + i, z, w, -1 + i, z + rise - 1, roof); if (i > 0 && i < d + 1) for (const u of [0, w - 1]) f.box(u, -1 + i, top + 1, u, -1 + i, z - 1, wall); }
    if (K.temple || K.bell) { const z = top + 1 + ((d + 1) >> 1) * rise; f.box(du, d - 3, top + 1, du + 1, d - 2, z + 5, wall); f.box(du, d - 3, z + 2, du + 1, d - 2, z + 3, 0); f.box(du, d - 3, z + 2, du, d - 3, z + 3, wall); f.set(du + 1, d - 2, z + 2, M.GOLD); f.box(du - 1, d - 4, z + 6, du + 2, d - 1, z + 6, roof); f.box(du, d - 3, z + 7, du + 1, d - 2, z + 8, roof); }
    if (K.turret) { const z = top + 1 + ((d + 1) >> 1) * rise, c = w >> 1, v = d >> 1; f.box(c - 1, v - 1, top + 1, c + 1, v + 1, z + 4, wall); f.box(c - 2, v - 2, z + 5, c + 2, v + 2, z + 5, roof); f.box(c - 1, v - 1, z + 6, c + 1, v + 1, z + 7, roof); f.box(c, v, z + 8, c, v, z + 11, M.BEAM); f.box(c, v + 1, z + 10, c, v + 1, z + 11, M.CLOTH); } }
  if (K.chimney) { const u = K.chimney === 2 ? w - 2 : 1; f.box(u, 0, L, u, 0, top + 12, M.STONE); if (K.chimney === 2) { f.box(u - 1, d, L, u, d, L + 1, M.STONE); f.set(u, d, L + 2, M.FIRE); f.set(u - 3, d, L, M.IRON); } }   // the smith's forge and anvil stand outside
  if (K.awning) { f.box(du - 1, d, L + 5, du + 2, d, L + 5, M[K.awning]); f.box(du - 1, d + 1, L + 4, du + 2, d + 1, L + 4, M[K.awning]); }
  // inside: a counter across the room with the keeper behind it, and stores along the back wall
  if (!K.open) { const cv = Math.min(3, d - 4); f.box(2, cv, L, w - 3, cv, L, M.BEAM); f.box(2, cv, L + 1, w - 3, cv, L + 1, M.PLANK); f.box(1, 1, L, 1, 1, L + 1, M.BEAM); f.box(w - 2, 1, L, w - 2, 1, L + 2, M.PLANK); f.set(w >> 1, cv - 1, L, M.PLANK); }   // the keeper stands on a step behind the counter, to be seen over it
  else { f.box(1, 1, L, 3, 2, L + 1, M.HAY); f.box(1, 1, L + 2, 2, 1, L + 2, M.HAY); f.box(w - 3, 1, L, w - 2, 1, L, M.BEAM); }
  const cv = K.open ? 3 : Math.min(3, d - 4);
  return { door: f.p(du, d), keeper: f.p(w >> 1, K.open ? 3 : cv - 1), talk: f.p(w >> 1, cv + 1) };
}

function landMap(sp) {
  const S = sp.size || 208, HH = sp.H || 52, sea = 5, TL = sea + 3;   // sea: the level of a water block; the shore is walked at sea + 1, the town at TL
  const def = { id: sp.id, name: sp.name, W: S, D: S, H: HH, theme: sp.theme || 0, outdoor: true, sites: [], gates: {}, spec: sp,
    lift: [0.9, 0.96, 1.02, 1.07, 1.12, 1.16, 1.2], band: z => Math.min(6, Math.max(0, Math.floor((z - 2) / 7))), level: () => sp.name,
    room: { reach: 12, cells: 420, ceiling: true, margin: 2, sliceMin: 14, enclosed: true } };
  const HT = new Int16Array(S * S), KD = new Uint8Array(S * S), NOP = new Uint8Array(S * S),   // NOP: ground kept clear of plants
    i2 = (x, y) => y * S + x, inside = (x, y) => x >= 0 && y >= 0 && x < S && y < S;
  const GRASS = 0, ROAD = 1, PAVE = 2, WATER = 3, FIELD = 4, LOT = 5, BRIDGE = 6, ROCKY = 7, YARD = 8;   // what the top of a column is
  const fn = noise2(sp.seed + 31), wood = (x, y) => fn(x / 26, y / 26) + 0.25 * fn(x / 7 + 40, y / 7) > (sp.woodAt === undefined ? 0.72 : sp.woodAt);
  const T = sp.town, GATE = { N: [S >> 1, 0], S: [S >> 1, S - 1], W: [0, S >> 1], E: [S - 1, S >> 1] };
  def.build = () => {
    const n1 = noise2(sp.seed), n2 = noise2(sp.seed + 7), n3 = noise2(sp.seed + 13), amp = sp.amp === undefined ? 12 : sp.amp, gates = sp.gates || 'NSEW';
    const riverX = y => sp.river.x + Math.sin(y / 23 + sp.seed) * 9 + Math.sin(y / 9.3 + 2) * 3;
    // ---- the lie of the land ----
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      let h = TL + amp * (n1(x / 54, y / 54) * 0.62 + n2(x / 22, y / 22) * 0.28 + n3(x / 8, y / 8) * 0.1 - 0.4) * 1.7;
      const e = Math.min(x, y, S - 1 - x, S - 1 - y); let open = 0; for (const g of gates) open = Math.max(open, 1 - smooth(5, 20, Math.hypot(x - GATE[g][0], y - GATE[g][1])));
      if (e < 18) h += (1 - e / 18) ** 2 * 20 * (1 - open);                                    // a rim of high ground, open at the gates
      if (T) { const w = 1 - smooth(T.r, T.r + 18, Math.hypot(x - T.x, y - T.y)); h = h * (1 - w) + TL * w; }
      if (sp.river) { const dr = Math.abs(x - riverX(y)), rw = 3.6 + 1.2 * n2(y / 15, 3); if (dr < rw) h = sea - 1; else if (dr < rw + 16) h = Math.min(h, sea + 1 + (dr - rw) * 0.5); }
      if (sp.sea) { const e2 = sp.sea === 'E' ? S - 1 - x : sp.sea === 'W' ? x : sp.sea === 'N' ? y : S - 1 - y, shore = 34 + 10 * n2(x / 19 + 5, y / 19); if (e2 < shore + 14) h = Math.min(h, sea - 1 + Math.max(0, e2 - shore) * 0.55); }
      for (const p of sp.ponds || []) { const dp = Math.hypot(x - p[0], y - p[1]); if (dp < p[2]) h = sea - 1; else if (dp < p[2] + 8) h = Math.min(h, sea + 1 + (dp - p[2]) * 0.5); }
      for (const f of sp.features || []) { const R = f.t === 'dungeon' ? 13 : f.t === 'farm' ? 13 : 8; if (Math.abs(x - f.x) < R && Math.abs(y - f.y) < R && Math.hypot(x - f.x, y - f.y) < R) h = Math.max(h, sea + 1.5); }   // every place stands on dry land
      const k = i2(x, y); if (h < sea + 0.4) { KD[k] = WATER; HT[k] = sea; } else HT[k] = Math.max(sea + 1, Math.min(HH - 14, Math.round(h)));
    }
    const forced = [];   // tiles whose level is fixed: streets, lots, roads. The land beside them is eased to meet them.
    const fix = (x, y, z, kd) => { if (!inside(x, y)) return; const k = i2(x, y); if (KD[k] === WATER && kd !== BRIDGE) return; if (KD[k] === LOT && kd !== LOT) return; HT[k] = z; KD[k] = kd; forced.push(k); };
    const rect = (x0, y0, x1, y1, z, kd) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) fix(x, y, z, kd); };
    // ---- the town: a square where the main street meets the middle one of three cross streets, houses along their north sides ----
    const lots = [], ends = [];
    if (T) {
      // the middle street first, then the streets south and north of it by turns; each lot is the first that has room on either side
      const tx = T.x, ty = T.y, rows = [0, 21, -21, 42, -42], reach = T.reach || 38, used = [1, 0, 0, 0, 0];
      const cur = rows.map(r => [tx - (r ? 6 : 12), tx + (r ? 6 : 12)]); let n = 0;
      for (const b of T.buildings) { const K = HOUSES[b.kind] || HOUSES.house;
        for (let tries = 0; tries < 10; tries++, n++) { const ri = (n >> 1) % rows.length, west = !(n & 1), front = ty + rows[ri] - 4; let x0;
          if (west) { x0 = cur[ri][0] - K.w + 1; if (x0 < tx - reach) continue; cur[ri][0] = x0 - 4; } else { x0 = cur[ri][1]; if (x0 + K.w - 1 > tx + reach) continue; cur[ri][1] = x0 + K.w + 3; }
          lots.push({ b, K, x0, y0: front - K.d + 1, front }); used[ri] = 1; n++; break; } }
      const far = used[3] ? 57 : 36, near = used[4] ? 57 : 36;
      rect(tx - 2, ty - near, tx + 2, ty + far, TL, ROAD); rows.forEach((r, ri) => { if (used[ri]) rect(tx - reach, ty + r - 2, tx + reach, ty + r + 2, TL, ROAD); });
      rect(tx - 8, ty - 8, tx + 8, ty + 8, TL, PAVE);
      for (const { K, x0, front } of lots) rect(x0 - 1, front - K.d, x0 + K.w, front + 1, TL, LOT);
      ends.push([tx, ty - near], [tx, ty + far], [tx - reach, ty], [tx + reach, ty]);
      def.start = [tx, ty + 11, TL]; def.town = { name: T.name, x: tx, y: ty, r: T.r };
    }
    // ---- features: each levels its own ground ----
    for (const f of sp.features || []) { const k = i2(f.x, f.y); f.z = Math.max(sea + 1, HT[k]); const r = f.t === 'dungeon' ? 7 : f.t === 'farm' ? 9 : f.t === 'bld' ? 6 : 4; for (let y = f.y - r; y <= f.y + r; y++) for (let x = f.x - r; x <= f.x + r; x++) if (inside(x, y)) NOP[i2(x, y)] = 1;
      for (let y = f.y - r; y <= f.y + r; y++) for (let x = f.x - r; x <= f.x + r; x++) if (inside(x, y) && KD[i2(x, y)] === GRASS) fix(x, y, f.z, f.t === 'farm' ? FIELD : f.t === 'camp' ? YARD : GRASS); }
    // ---- roads: the easiest way over the land from each street end to a gate or a place, then graded so every step is a walkable one ----
    const road = (a, b) => {
      const g = new Map([[i2(a[0], a[1]), 0]]), prev = new Map(), open = [[0, i2(a[0], a[1])]], goal = i2(b[0], b[1]), done = new Set(); let found = false;
      while (open.length) { let m = 0; for (let q = 1; q < open.length; q++) if (open[q][0] < open[m][0]) m = q; const [, c] = open.splice(m, 1)[0]; if (done.has(c)) continue; done.add(c); if (c === goal) { found = true; break; }
        const x = c % S, y = (c / S) | 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const X = x + dx, Y = y + dy; if (!inside(X, Y)) continue; const k = i2(X, Y); if (done.has(k) || KD[k] === LOT) continue;
          const cost = g.get(c) + (dx && dy ? 1.41 : 1) * (KD[k] === ROAD || KD[k] === BRIDGE ? 0.4 : 1) + 5 * Math.abs(HT[k] - HT[c]) + (KD[k] === WATER ? 9 : 0); if (g.has(k) && g.get(k) <= cost) continue; g.set(k, cost); prev.set(k, c); open.push([cost + Math.hypot(X - b[0], Y - b[1]), k]); } }
      if (!found) return; const path = []; for (let c = goal; c !== undefined; c = prev.get(c)) path.push(c); path.reverse();
      const z = path.map(k => KD[k] === WATER || KD[k] === BRIDGE ? sea + 2 : HT[k]), lock = path.map(k => KD[k] === WATER || KD[k] === BRIDGE || KD[k] === ROAD || KD[k] === PAVE);
      for (let pass = 0; pass < 4; pass++) { for (let q = 1; q < z.length; q++) if (!lock[q]) z[q] = Math.max(z[q - 1] - 1, Math.min(z[q - 1] + 1, z[q])); for (let q = z.length - 2; q >= 0; q--) if (!lock[q]) z[q] = Math.max(z[q + 1] - 1, Math.min(z[q + 1] + 1, z[q])); }
      path.forEach((k, q) => { const x = k % S, y = (k / S) | 0, wet = KD[k] === WATER || KD[k] === BRIDGE;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy; if (!inside(X, Y)) continue; const kk = i2(X, Y); if (KD[kk] === LOT || KD[kk] === PAVE) continue; if (KD[kk] === WATER || KD[kk] === BRIDGE) { if (wet) fix(X, Y, sea + 2, BRIDGE); } else if (KD[kk] !== ROAD || (dx === 0 && dy === 0)) fix(X, Y, z[q], ROAD); } });
    };
    const nearest = p => ends.length ? ends.reduce((a, e) => Math.hypot(e[0] - p[0], e[1] - p[1]) < Math.hypot(a[0] - p[0], a[1] - p[1]) ? e : a) : [S >> 1, S >> 1];
    for (const gname of gates) { const gp = GATE[gname]; road(nearest(gp), gp); def.gates[gname] = gp; }
    for (const f of sp.features || []) if (f.t === 'shrine') for (let dx = -2; dx <= 2; dx++) fix(f.x + dx, f.y - 1, f.z, LOT);   // no road runs between a shrine's pillars
    for (const f of sp.features || []) if (f.road !== 0) road(nearest([f.x, f.y]), [f.x, f.y + (f.t === 'dungeon' ? 7 : f.t === 'shrine' ? 3 : 0)]);
    // ---- the land beside every fixed tile is eased toward it, a step at a time ----
    { const dist = new Int8Array(S * S).fill(-1); let q = forced.filter(k => { if (dist[k] >= 0) return false; dist[k] = 0; return true; });
      for (let n = 1; n <= 10 && q.length; n++) { const nq = []; for (const c of q) { const x = c % S, y = (c / S) | 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy; if (!inside(X, Y)) continue; const k = i2(X, Y); if (dist[k] >= 0 || KD[k] === WATER) continue; dist[k] = n; HT[k] = Math.max(HT[c] - 1, Math.min(HT[c] + 1, HT[k])); nq.push(k); } } q = nq; } }
    // ---- the columns ----
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const k = i2(x, y), s = HT[k], kd = KD[k];
      if (kd === WATER) { box(x, y, 0, x, y, sea - 1, M.EARTH); set(x, y, sea, M.WATER); continue; }
      if (kd === BRIDGE) { box(x, y, 0, x, y, sea - 1, M.EARTH); set(x, y, sea, M.WATER); set(x, y, sea + 1, M.SLAB); continue; }
      let low = s; for (const [dx, dy] of DIR4) if (inside(x + dx, y + dy)) low = Math.min(low, HT[i2(x + dx, y + dy)]);
      const cliff = s - low >= 3; if (cliff && kd === GRASS) KD[k] = ROCKY;
      box(x, y, 0, x, y, s - 2, cliff || s - 2 > low + 2 ? M.ROCK : M.EARTH); if (!cliff && s >= 3) set(x, y, s - 2, M.EARTH);
      set(x, y, s - 1, kd === ROAD || kd === YARD ? M.DIRT : kd === PAVE ? M.SLAB : kd === FIELD ? M.TILLED : kd === LOT ? M.DIRT : cliff ? M.ROCK : M.GRASS);
    }
    // bridges: a parapet along each side that faces open water, and a pier under every fourth tile
    for (let y = 1; y < S - 1; y++) for (let x = 1; x < S - 1; x++) { if (KD[i2(x, y)] !== BRIDGE) continue; if ((x + y) % 4 === 0) set(x, y, sea, M.STONE);
      for (const [dx, dy] of DIR4) if (KD[i2(x + dx, y + dy)] === WATER && KD[i2(x - dx, y - dy)] === BRIDGE) { box(x, y, sea + 1, x, y, sea + 3, M.STONE); break; } }
    // ---- the buildings ----
    if (T) {
      const tx = T.x, ty = T.y;
      for (const { b, K, x0, y0 } of lots) { const r = raise(b.kind, x0, y0, 'S', TL); def.sites.push({ t: 'bld', id: b.id, kind: b.kind, door: [...r.door, TL], keeper: [...r.keeper, TL], talk: [...r.talk, TL], face: [0, 1] }); }
      // the well in the square, and a market cross
      box(tx - 5, ty - 5, TL, tx - 3, ty - 3, TL, M.STONE); set(tx - 4, ty - 4, TL, M.WATER); for (const [x, y] of [[tx - 5, ty - 5], [tx - 3, ty - 5], [tx - 5, ty - 3], [tx - 3, ty - 3]]) box(x, y, TL + 1, x, y, TL + 4, M.BEAM); box(tx - 5, ty - 5, TL + 5, tx - 3, ty - 3, TL + 5, M.ROOF); set(tx - 4, ty - 4, TL + 6, M.ROOF);
      box(tx + 4, ty - 5, TL, tx + 5, ty - 4, TL, M.SLAB); box(tx + 4, ty - 5, TL + 1, tx + 4, ty - 5, TL + 6, M.STONE); set(tx + 4, ty - 5, TL + 7, M.GOLD);
      def.sites.push({ t: 'well', at: [tx - 4, ty - 2, TL] }, { t: 'square', at: [tx, ty, TL] });
    }
    // ---- the other places ----
    for (const f of sp.features || []) { const { x, y, z } = f;
      if (f.t === 'dungeon') {   // a crag with a way in on its south side
        for (let dy = -6; dy <= 4; dy++) for (let dx = -6; dx <= 6; dx++) { const h = Math.round(11 - (dx * dx + dy * dy * 1.3) / 5 + 3 * hash(x + dx, y + dy, 5)); if (h > 0) box(x + dx, y + dy, z - 1, x + dx, y + dy, z + h - 1, M.ROCK); }
        box(x - 1, y - 2, z, x + 1, y + 4, z + 4, 0); box(x - 1, y - 2, z - 1, x + 1, y + 4, z - 1, M.DIRT); box(x - 1, y - 3, z, x + 1, y - 3, z + 4, M.IRON); ARCH[I(x - 1, y + 4, z + 4)] |= 1; ARCH[I(x + 1, y + 4, z + 4)] |= 2;
        def.sites.push({ t: 'dungeon', id: f.id, at: [x, y - 2, z], out: [x, y + 6, z] });
      } else if (f.t === 'camp') {   // tents round a fire
        box(x, y, z, x, y, z, M.ROCK); set(x, y, z + 1, M.FIRE);
        for (const [dx, dy] of [[-4, -3], [4, -2], [-2, 4]]) { for (let k = 0; k < 2; k++) box(x + dx - 1 + k, y + dy - 1 + k, z + k * 2, x + dx + 1 - k, y + dy + 1 - k, z + k * 2 + 1, k ? M.CLOTH : M.LINEN); set(x + dx, y + dy, z + 4, M.BEAM); }
        def.sites.push({ t: 'camp', id: f.id, at: [x, y + 2, z], mons: f.mons });
      } else if (f.t === 'farm') {   // tilled strips, a rick, and the farmhouse if there is one
        for (let dy = -8; dy <= 8; dy++) for (let dx = -8; dx <= 8; dx++) if (dx % 3 === 0 && Math.abs(dy) < 8) set(x + dx, y + dy, z - 1, M.EARTH);
        box(x + 6, y - 6, z, x + 7, y - 5, z + 1, M.HAY); set(x + 6, y - 6, z + 2, M.HAY);
        def.sites.push({ t: 'farm', id: f.id, at: [x, y, z] });
      } else if (f.t === 'ruin') {   // the stump of a tower
        for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) if (Math.max(Math.abs(dx), Math.abs(dy)) === 3 && !(dy === 3 && Math.abs(dx) < 2)) { const h = 1 + Math.floor(hash(x + dx, y + dy, 9) * 7); box(x + dx, y + dy, z, x + dx, y + dy, z + h, M.STONE); }
        box(x - 2, y - 2, z - 1, x + 2, y + 2, z - 1, M.SLAB); def.sites.push({ t: 'ruin', id: f.id, at: [x, y + 5, z] });
      } else if (f.t === 'obelisk') { box(x - 1, y - 1, z, x + 1, y + 1, z, M.SLAB); box(x, y, z + 1, x, y, z + 8, M.KEEP); set(x, y, z + 9, M.GOLD); def.sites.push({ t: 'obelisk', id: f.id, at: [x, y + 2, z] });
      } else if (f.t === 'altar') { box(x - 2, y - 2, z, x + 2, y + 2, z, M.SLAB); box(x, y, z + 1, x, y, z + 2, M.WHITE); set(x, y, z + 3, M.GOLD); for (const [dx, dy] of [[-4, -4], [4, -4], [-4, 4], [4, 4], [0, -5], [-5, 0], [5, 0]]) box(x + dx, y + dy, z, x + dx, y + dy, z + 4 + (hash(dx, dy, 3) * 3 | 0), M.ROCK); def.sites.push({ t: 'altar', id: f.id, stat: f.stat, res: f.res, at: [x, y + 2, z + 1] });
      } else if (f.t === 'chest') { def.sites.push({ t: 'chest', id: f.id, tl: f.tl, at: [x, y, z] });
      } else if (f.t === 'bld') { const r = raise('cottage', x - 3, y - 5, 'S', z); def.sites.push({ t: 'bld', id: f.id, kind: 'cottage', door: [...r.door, z], keeper: [...r.keeper, z], talk: [...r.talk, z], face: [0, 1] });
      } else if (f.t === 'shrine') {   // a paved court, two white pillars under a lintel, and the image between them
        box(x - 2, y - 2, z - 1, x + 2, y + 2, z - 1, M.SLAB); for (const dx of [-2, 2]) box(x + dx, y - 1, z, x + dx, y - 1, z + 5, M.WHITE);
        box(x - 2, y - 1, z + 6, x + 2, y - 1, z + 6, M.DOME); box(x - 1, y - 1, z + 7, x + 1, y - 1, z + 7, M.DOME); set(x, y - 1, z + 8, M.GOLD);
        box(x, y - 1, z, x, y - 1, z + 1, M.WHITE); set(x, y - 1, z + 2, M.GOLD);
        def.sites.push({ t: 'shrine', id: f.id, at: [x, y + 1, z], obj: [x, y - 1] });
      } else if (f.t === 'well') {   // a ring of stone round the water, and a standing stone behind it
        const wm = M[f.look] || M.STONE; box(x - 1, y - 1, z, x + 1, y + 1, z, wm); set(x, y, z, M.WATER); box(x, y - 2, z, x, y - 2, z + 3, wm); set(x, y - 2, z + 4, M.DOME);
        def.sites.push({ t: 'well', id: f.id, at: [x, y + 2, z], obj: [x, y] });
      } else if (f.t === 'stones') { for (const [dx, dy] of [[-3, -2], [3, -2], [-3, 2], [3, 2], [-1, -4], [1, -4], [-1, 4], [1, 4]]) box(x + dx, y + dy, z, x + dx, y + dy, z + 3 + (hash(dx, dy, 3) * 3 | 0), M.ROCK); }
    }
  };
  // what may grow on grass: everything in the open country, small plants only near the town; the woods are planted tree by tree
  const nearTown = (x, y) => T && Math.hypot(x - T.x, y - T.y) < T.r + 6;
  def.grows = (x, y) => KD[i2(x, y)] !== GRASS || NOP[i2(x, y)] ? 0 : nearTown(x, y) ? 1 : 2;
  def.props = put => { for (let y = 2; y < S - 2; y++) for (let x = 2; x < S - 2; x++) { const k = i2(x, y); if (KD[k] !== GRASS || NOP[k] || nearTown(x, y) || !wood(x, y)) continue; const r = hash(x, y, 21); if (r < 0.2) put(x, y, HT[k] - 1, 'tree'); else if (r < 0.26) put(x, y, HT[k] - 1, 'bush'); } };
  def.height = (x, y) => HT[i2(x, y)]; def.kindAt = (x, y) => KD[i2(x, y)];
  return def;
}
MAKE.land = landMap;
