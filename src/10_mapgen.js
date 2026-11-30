// ===== Map generation: outdoor regions (seeded terrain + stamped towns/roads/POIs) and dungeons =====
const BIOME = {
  meadow: { g: T.GRASS, g2: T.DGRASS, g2at: 0.74, road: T.PATH, liq: T.WATER, liqAt: 0.3, beach: T.SAND, amp: 1.3, base: 3, town: T.SLAB1,
    props: [[P.TREE1, 2.5, 'f'], [P.TREE2, 0.6, 'f'], [P.TREE1, 22, 'F'], [P.BUSH1, 3, 'F'], [P.BERRY, 1.1], [P.FLOWER, 0.9], [P.TUFT, 3], [P.FERN, 0.5], [P.PETALS, 0.8], [P.ROCKS, 0.7], [P.BOULDER, 0.4], [P.STUMP, 0.4], [P.BUSH2, 0.5], [P.REEDS, 14, 'w'], [P.LILY, 3, 'L'], [P.WROCK, 1.5, 'L']] },
  forest: { g: T.GRASS, g2: T.DGRASS, g2at: 0.46, road: T.SPATH, liq: T.WATER, liqAt: 0.25, amp: 1.4, base: 3, town: T.SLAB3,
    props: [[P.TREE1, 6, 'f'], [P.TREE2, 3, 'f'], [P.TREE1, 30, 'F'], [P.TREE2, 12, 'F'], [P.BUSH3, 4, 'F'], [P.STUMP, 1.5], [P.LOG, 0.8], [P.LOGPILE, 0.3], [P.MUSHROOM, 1.1], [P.BERRY, 1.2], [P.FLOWER, 0.6], [P.FERN, 2.5], [P.BUSH1, 1.5], [P.HEDGE, 0.8], [P.TUFT, 3], [P.ROCKS, 0.6], [P.REEDS, 10, 'w'], [P.WROCK2, 2, 'L']] },
  swamp: { g: T.DRY, g2: T.EARTH, g2at: 0.5, road: T.SLAB3, liq: T.SWAMP, liqAt: 0.44, amp: 1.0, base: 3, town: T.SLAB3,
    props: [[P.DEADBUSH, 5], [P.TREE3, 6], [P.REEDS, 16, 'w'], [P.MUSHROOM, 1.6], [P.BONES, 0.5], [P.STUMP, 1.2], [P.LOG, 0.8], [P.HEDGE, 1.5], [P.BERRY, 0.5], [P.LILY, 4, 'L'], [P.WROCK, 2, 'L']] },
  desert: { g: T.SAND, g2: T.STONE, g2at: 0.82, road: T.SLAB4, liq: T.WATER, liqAt: 0.12, amp: 1.7, base: 3, town: T.SLAB4,
    props: [[P.CACTUS, 2.0], [P.BROCK, 1.2], [P.BROCK2, 1.0], [P.REDROCK, 0.8], [P.ROCKS, 1.0], [P.BOULDER, 0.5], [P.DEADBUSH, 1.8], [P.BONES, 0.5], [P.FLOWER, 0.25]] },
  snow: { g: T.SNOW, g2: T.ICE, g2at: 0.74, road: T.SLAB2, liq: T.WATER, liqAt: 0.22, amp: 1.6, base: 3, town: T.SLAB2,
    props: [[P.CRYSTAL, 1.2], [P.SPIKE, 1.2], [P.TREE3, 3.5], [P.BOULDER, 1.2], [P.ROCKS, 1], [P.STUMP, 0.5], [P.LOG, 0.3], [P.WROCK2, 2, 'L']] },
  volcanic: { g: T.EARTH, g2: T.STONE, g2at: 0.55, road: T.SLAB2, liq: T.LAVA, liqAt: 0.36, amp: 1.7, base: 3, town: T.SLAB2,
    props: [[P.SPIKE, 2.5], [P.CACTUS, 1.5], [P.REDROCK, 2], [P.BROCK, 1.2], [P.BOULDER, 1.0], [P.FIRE, 0.5], [P.DEADBUSH, 1.2], [P.BONES, 1], [P.ROCKS, 1.0]] },
  coast: { g: T.GRASS, g2: T.SAND, g2at: 0.7, road: T.PATH, liq: T.WATER, liqAt: 0.46, beach: T.SAND, amp: 1.2, base: 3, town: T.SLAB1,
    props: [[P.TREE1, 3, 'f'], [P.TREE2, 14, 'F'], [P.BUSH2, 2, 'F'], [P.REEDS, 12, 'w'], [P.ROCKS, 1.2], [P.BERRY, 0.8], [P.FLOWER, 1], [P.TUFT, 2], [P.PETALS, 0.6], [P.BOULDER, 0.5], [P.LILY, 2, 'L'], [P.WROCK, 2.5, 'L'], [P.WROCK2, 1.5, 'L']] },
  shadow: { g: T.DEAD, g2: T.EARTH, g2at: 0.5, road: T.SLAB2, liq: T.SWAMP, liqAt: 0.3, amp: 1.5, base: 3, town: T.SLAB2,
    props: [[P.TREE3, 8], [P.TOMB, 1.4], [P.BONES, 1.8], [P.SPIKE, 1.8], [P.DEADBUSH, 4], [P.MUSHROOM, 1], [P.BOULDER, 0.8], [P.STUMP, 1]] },
};
const GATE = { N: [40, 0], S: [40, 79], W: [0, 40], E: [79, 40] }; // N=-y, S=+y, W=-x, E=+x
function regionNeighbor(def, dir) {
  const d = { N: [0, -1], S: [0, 1], W: [-1, 0], E: [1, 0] }[dir];
  for (const k in REGIONS) { const r = REGIONS[k]; if (r.wx === def.wx + d[0] && r.wy === def.wy + d[1]) return r; }
  return null;
}
function setDecal(m, x, y, name, lvl) { const i = y * m.w + x; (m.decals[i] || (m.decals[i] = [])).push([name, lvl || 0]); }
// building footprint 3x3 behind door mat at (dx,dy); face 'y' => door on +y face (footprint y-3..y-1), 'x' => +x face
function stampBuilding(m, dx, dy, face, sid, hgt, ev, sign, decal, bw, bd) {
  bw = bw || 3; bd = bd || 3;
  const fx0 = face === 'y' ? dx - (bw >> 1) : dx - bd, fy0 = face === 'y' ? dy - bd : dy - (bw >> 1); const fw = face === 'y' ? bw : bd, fh = face === 'y' ? bd : bw;
  for (let y = fy0; y < fy0 + fh; y++) for (let x = fx0; x < fx0 + fw; x++) { if (!inMap(m, x, y)) continue; const i = y * m.w + x; m.s[i] = sid; m.h[i] = hgt; m.p[i] = 0; m.t[i] = T.BSTONE; m.fix[i] = 1; if (fw > 2 && fh > 2 && x > fx0 && y > fy0 && x < fx0 + fw - 1 && y < fy0 + fh - 1) (m.rise || (m.rise = new Uint8Array(m.w * m.d)))[i] = 1; }
  const n = STRUCT[sid].n, top = Math.max(0, n - 1);
  if (face === 'y') {
    setDecal(m, dx, dy - 1, (decal || 'door') + 'l', 0);
    if (n >= 1 && !decal) { setDecal(m, dx - 1, dy - 1, 'winl', top); setDecal(m, dx + 1, dy - 1, 'winl', top); setDecal(m, dx + 1, dy - 2, 'winr', top); }
  } else {
    setDecal(m, dx - 1, dy, (decal || 'door') + 'r', 0);
    if (n >= 1 && !decal) { setDecal(m, dx - 1, dy - 1, 'winr', top); setDecal(m, dx - 1, dy + 1, 'winr', top); setDecal(m, dx - 2, dy + 1, 'winl', top); }
  }
  const mi = dy * m.w + dx; m.t[mi] = T.CARPET; m.h[mi] = hgt; m.p[mi] = 0; m.s[mi] = 0; m.fix[mi] = 1; m.ev[mi] = ev;
  if (sign) m.signs.push({ x: face === 'y' ? dx : dx - 1, y: face === 'y' ? dy - 1 : dy, z: hgt + n + 1, icon: sign, face, bid: ev.id });
}
const TOWN_SLOTS = (() => {
  const s = [];
  for (const [r, a, b] of [[0, -3, 4], [9, -3, 4], [0, -8, 9], [9, -8, 9], [-9, -3, 4], [-9, -8, 9], [0, -13, 14], [9, -13, 14], [-9, -13, 14]]) { s.push([a, r - 1, 'y']); s.push([b, r - 1, 'y']); }
  return s;
})();
const BLD_SIGN = { weapon: 'sheet:2:0', armor: 'sheet:0:0', magic: 'potion:purple', general: 'food', guild: 'book:blue', temple: 'relic:yellow', training: 'sheet:1:1', tavern: 'cup', bank: 'coin', stable: 'horn', dock: 'map', townhall: 'crown', house: null, castle: 'crown' };
const BLD_STRUCT = { weapon: 1, armor: 1, magic: 9, general: 1, guild: 5, temple: 13, training: 5, tavern: 9, bank: 5, stable: 10, dock: 10, townhall: 5, house: 2, castle: 11 };
function genRegion(def) {
  const S = 80, m = newMap(def.id, S, S); m.name = def.name; m.biome = def.biome; m.signs = []; m.fix = new Uint8Array(S * S);
  const B = BIOME[def.biome], seed = def.seed, R = mulberry32(seed * 7919 + 13);
  const liqH = Math.round((B.liqAt - 0.5) * 2 * B.amp + B.base);
  const open = { N: !!regionNeighbor(def, 'N'), S: !!regionNeighbor(def, 'S'), W: !!regionNeighbor(def, 'W'), E: !!regionNeighbor(def, 'E') };
  m.open = open; m.liqH = liqH;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = y * S + x; let n = fbm(x / 24, y / 24, seed, 2);
    // spread distribution
    n = clamp((n - 0.5) * 1.7 + 0.5, 0, 1);
    let h = Math.round((n - 0.5) * 2 * B.amp + B.base), t = B.g;
    const n2 = fbm(x / 9 + 50, y / 9 + 50, seed + 99, 2);
    if (n2 > B.g2at) t = B.g2;
    if (n < B.liqAt) { t = B.liq; h = liqH; if (def.biome === 'snow') { t = T.ICE; } }
    else if (B.beach && n < B.liqAt + 0.035) t = B.beach;
    // borders
    const eN = y, eS = S - 1 - y, eW = x, eE = S - 1 - x;
    let wall = 0;
    const chk = (e, isOpen, along, gate) => { if (e < 4 && (!isOpen || Math.abs(along - gate) > 4 + e)) wall = Math.max(wall, 4 - e); };
    chk(eN, open.N, x, 40); chk(eS, open.S, x, 40); chk(eW, open.W, y, 40); chk(eE, open.E, y, 40);
    if (wall) {
      if (def.biome === 'coast' || def.sea) { t = T.WATER; h = liqH; }
      else { t = def.biome === 'snow' ? T.SNOW : def.biome === 'desert' ? T.SAND : T.STONE; h = Math.max(h, B.base) + wall + 2 + ((hash2(x, y, seed) * 2) | 0); m.fix[i] = 2; }
    }
    m.t[i] = t; m.h[i] = clamp(h, 0, 30); m.v[i] = (hash2(x, y, seed + 5) * 256) | 0;
  }
  const flat = (cx, cy, r, tile, hT) => {
    if (hT == null) hT = Math.max(liqH + 1, m.h[cy * S + cx]);
    for (let y = cy - r - 4; y <= cy + r + 4; y++) for (let x = cx - r - 4; x <= cx + r + 4; x++) {
      if (!inMap(m, x, y) || m.fix[y * S + x] === 2) continue; const i = y * S + x, d = Math.max(Math.abs(x - cx), Math.abs(y - cy));
      if (d <= r) { m.h[i] = hT; if (TILEDEF[m.t[i]].liq) m.t[i] = B.g; if (tile && d <= r - 1) m.t[i] = tile; m.fix[i] = 1; }
      else if (d <= r + 4) { const k = (d - r) / 5; let nh = Math.round(lerp(hT, m.h[i], k)); if (TILEDEF[m.t[i]].liq) { if (nh > liqH || d <= r + 1) { m.t[i] = B.beach || B.g; m.h[i] = Math.max(nh, liqH); } } else m.h[i] = nh; }
    }
    return hT;
  };
  const anchors = { N: GATE.N, S: GATE.S, W: GATE.W, E: GATE.E };
  // --- towns ---
  for (const tw of def.towns || []) {
    const cx = tw.x, cy = tw.y, r = tw.r || (((tw.buildings || []).length > 12) ? 17 : (tw.buildings || []).length > 4 ? 15 : 11);
    const hT = flat(cx, cy, r, null); tw.h = hT; anchors[tw.id] = [cx, cy + 1];
    const street = tw.street || B.town;
    const used = [0];
    const blds = tw.buildings || [];
    blds.forEach((bid, k) => {
      const b = BUILDINGS[bid]; const sl = TOWN_SLOTS[k]; if (!sl) return;
      const dx = cx + sl[0], dy = cy + sl[1];
      if (b.kind === 'castle') { stampBuilding(m, dx, dy, 'y', 5, hT, { type: 'bld', id: bid }, BLD_SIGN[b.kind], null, 5, 4); for (const [ox, oy] of [[-2, -4], [2, -4], [-2, -1], [2, -1]]) { m.s[(dy + oy) * S + dx + ox] = 11; m.rise[(dy + oy) * S + dx + ox] = 0; } setDecal(m, dx - 2, dy - 1, 'winl', 7); setDecal(m, dx + 2, dy - 1, 'winl', 7); setDecal(m, dx + 2, dy - 1, 'winr', 7); setDecal(m, dx - 2, dy - 1, 'winl', 4); setDecal(m, dx + 2, dy - 1, 'winl', 4); setDecal(m, dx + 2, dy - 1, 'winr', 4); }
      else stampBuilding(m, dx, dy, 'y', b.struct || BLD_STRUCT[b.kind] || 2, hT, { type: 'bld', id: bid }, BLD_SIGN[b.kind]);
      b.map = def.id; b.x = dx; b.y = dy;
      const row = sl[1] + 1; if (!used.includes(row)) used.push(row);
    });
    // streets
    let minX = cx - 5, maxX = cx + 5;
    blds.forEach((bid, k) => { const sl = TOWN_SLOTS[k]; if (sl) { minX = Math.min(minX, cx + sl[0] - 2); maxX = Math.max(maxX, cx + sl[0] + 2); } });
    for (const row of used) for (let x = minX; x <= maxX; x++) for (let w = 0; w < 2; w++) { const i = (cy + row + w) * S + x; if (!m.s[i] && !m.ev[i]) { m.t[i] = street; m.fix[i] = 1; } }
    const rmin = Math.min(...used), rmax = Math.max(...used);
    for (let y = cy + rmin; y <= cy + rmax + 1; y++) for (let w = 0; w < 2; w++) { const i = y * S + cx + w; if (!m.s[i] && !m.ev[i]) { m.t[i] = street; m.fix[i] = 1; } }
    // plaza centre piece
    const pi = (cy + 3) * S + cx - 1; if (!m.s[pi]) { m.p[pi] = P.FOUNTAIN; m.fix[pi] = 1; m.t[pi] = street; for (const q of [pi - 1, pi + S, pi - S, pi - S - 1, pi + S - 1]) if (!m.s[q] && !m.ev[q]) { m.t[q] = street; m.fix[q] = 1; } }
    (tw.props || []).forEach((pr, k) => { const sl = TOWN_SLOTS[(k * 2 + 1) % Math.max(1, blds.length)]; const i = (cy + sl[1]) * S + cx + sl[0] - 1; if (!m.s[i] && !m.ev[i] && !m.p[i]) { m.p[i] = pr; m.fix[i] = 1; } });
    (tw.npcs || []).forEach((id, k) => { const sl = TOWN_SLOTS[(k * 3) % Math.max(1, blds.length)]; m.spawn.push({ k: 'npc', id, x: cx + sl[0] + 1 + (k & 1), y: cy + sl[1] + (k & 1) }); });
    m.towns = m.towns || []; m.towns.push({ id: tw.id, name: tw.name, x: cx, y: cy, r });
  }
  // --- dungeon entrances & POIs ---
  for (const f of def.features || []) {
    if (f.t === 'dungeon') {
      const hT = flat(f.x, f.y - 1, 3, null); stampBuilding(m, f.x, f.y, 'y', f.struct || 12, hT, { type: 'enter', id: f.id }, null, 'gate');
      anchors[f.id] = [f.x, f.y + 1]; DUNGEONS[f.id].out = { map: def.id, x: f.x, y: f.y + 1 }; DUNGEONS[f.id].door = { map: def.id, x: f.x, y: f.y };
      for (const [ox, oy] of [[-2, 0], [2, 0]]) { const i = f.y * S + f.x + ox; m.p[i] = f.torch === 0 ? P.SPIKE : P.TORCH; m.fix[i] = 1; }
    } else if (f.t === 'bld') { // lone building (hermit hut, tower...)
      const b = BUILDINGS[f.id]; const hT = flat(f.x, f.y - 1, 3, null);
      stampBuilding(m, f.x, f.y, 'y', b.struct || BLD_STRUCT[b.kind] || 2, hT, { type: 'bld', id: f.id }, BLD_SIGN[b.kind]); b.map = def.id; b.x = f.x; b.y = f.y; anchors[f.id] = [f.x, f.y + 1];
    } else {
      const hT = flat(f.x, f.y, f.r || (f.t === 'farm' ? 4 : 2), f.tile || null); anchors[f.id || (f.t + f.x)] = [f.x, f.y + 1];
      m.spawn.push(Object.assign({ k: f.t }, f));
      if (f.t === 'camp') { m.p[(f.y - 1) * S + f.x] = P.TENT; m.p[f.y * S + f.x + 1] = P.FIRE; m.fix[(f.y - 1) * S + f.x] = 1; m.fix[f.y * S + f.x + 1] = 1; }
      if (f.t === 'oasis') { for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) if (x * x + y * y <= 5) { const i = (f.y + y) * S + f.x + x; m.t[i] = T.WATER; m.h[i] = hT; m.fix[i] = 1; } }
      if (f.t === 'ruin') { for (const [ox, oy] of [[-2, -2], [2, -2], [-2, 2], [2, 2], [0, -2], [-2, 0]]) { const i = (f.y + oy) * S + f.x + ox; m.s[i] = f.struct || 4; m.fix[i] = 1; } }
      if (f.t === 'farm') { // fenced field
        for (let y = -2; y <= 2; y++) for (let x = -3; x <= 3; x++) { const i = (f.y + y) * S + f.x + x; m.fix[i] = 1; m.p[i] = 0; const edge = Math.abs(y) === 2 || Math.abs(x) === 3;
          if (edge) { if (x === 0 && y === 2) continue; m.p[i] = Math.abs(y) === 2 ? P.FENCEA : P.FENCEB; if (Math.abs(y) === 2 && Math.abs(x) === 3) m.p[i] = P.LOG; }
          else { m.t[i] = T.DIRT; if ((x + y * 2 + 60) % 3 === 0) m.p[i] = f.crop || P.FLOWER; } }
      }
      if (f.t === 'circle') { for (const [ox, oy] of [[-2, -1], [-2, 1], [2, -1], [2, 1], [-1, -2], [1, -2], [-1, 2], [1, 2]]) { const i = (f.y + oy) * S + f.x + ox; m.p[i] = P.SPIKE; m.fix[i] = 1; } }
    }
  }
  // --- roads (4-connected Dijkstra, bridges across liquid) ---
  const roadCost = new Float32Array(S * S), rfrom = new Int32Array(S * S);
  const carve = (a, b, quiet) => {
    if (!a || !b) return;
    roadCost.fill(1e9); rfrom.fill(-1);
    const si = a[1] * S + a[0], ti = b[1] * S + b[0]; roadCost[si] = 0; const open = [si]; let guard = 0;
    while (open.length && guard++ < 40000) {
      let bi = 0; for (let k = 1; k < open.length; k++) if (roadCost[open[k]] < roadCost[open[bi]]) bi = k;
      const cur = open.splice(bi, 1)[0]; if (cur === ti) break;
      const cx = cur % S, cy = (cur / S) | 0;
      for (let d = 0; d < 4; d++) {
        const nx = cx + DIRS8[d][0], ny = cy + DIRS8[d][1]; if (!inMap(m, nx, ny)) continue; const ni = ny * S + nx;
        if (m.s[ni] || m.fix[ni] === 2 && !(nx === b[0] && ny === b[1]) && !(Math.min(nx, ny, S - 1 - nx, S - 1 - ny) < 4)) continue;
        if (m.ev[ni] && ni !== ti) continue;
        const td = TILEDEF[m.t[ni]];
        let c = 1 + Math.abs(m.h[ni] - m.h[cur]) * 1.5 + hash2(nx, ny, seed + 31) * 1.2;
        if (td.liq) c += m.t[ni] === T.LAVA ? 9 : 5; if (td.road) c *= 0.35;
        if (m.p[ni] === P.FOUNTAIN) c += 50;
        const nc = roadCost[cur] + c; if (nc < roadCost[ni]) { if (roadCost[ni] > 1e8) open.push(ni); roadCost[ni] = nc; rfrom[ni] = cur; }
      }
    }
    const path = []; let c = ti; while (c >= 0 && c !== si) { path.push(c); c = rfrom[c]; } path.push(si); path.reverse();
    // tiles
    for (let k = 0; k < path.length; k++) {
      const i = path[k]; if (m.ev[i]) continue; const td = TILEDEF[m.t[i]];
      if (td.liq && quiet && m.t[i] !== T.LAVA) { m.t[i] = B.beach || B.g2 || B.g; m.h[i] = liqH; m.fix[i] = 3; m.p[i] = 0; }
      else if (td.liq) { const prev = path[Math.max(0, k - 1)], nxt = path[Math.min(path.length - 1, k + 1)]; const alongX = Math.abs((nxt % S) - (prev % S)) > 0; m.t[i] = alongX ? T.BRIDGEX : T.BRIDGEY; m.h[i] = liqH; m.fix[i] = 3; m.p[i] = 0; }
      else if (quiet) { m.p[i] = 0; }
      else if (!td.road) { m.t[i] = B.road; if (m.fix[i] === 2) { m.fix[i] = 0; } m.p[i] = 0; }
      else m.p[i] = m.p[i] === P.FOUNTAIN ? P.FOUNTAIN : 0;
    }
    // ramp heights along path (anchors: fixed tiles)
    for (let pass = 0; pass < 6; pass++) {
      for (let k = 1; k < path.length; k++) { const i = path[k], j = path[k - 1]; if (m.fix[i] === 1 || m.fix[i] === 3) continue; m.h[i] = clamp(m.h[i], m.h[j] - 1, m.h[j] + 1); }
      for (let k = path.length - 2; k >= 0; k--) { const i = path[k], j = path[k + 1]; if (m.fix[i] === 1 || m.fix[i] === 3) continue; m.h[i] = clamp(m.h[i], m.h[j] - 1, m.h[j] + 1); }
    }
    for (const i of path) if (!m.fix[i]) m.fix[i] = 4;
  };
  for (const [a, b] of def.roads || []) carve(anchors[a], anchors[b]);
  // every other feature gets an unmarked but walkable approach
  { const roaded = new Set(); for (const [a, b] of def.roads || []) { roaded.add(a); roaded.add(b); } const hub = def.towns && def.towns[0] ? anchors[def.towns[0].id] : null;
    if (hub) for (const f of def.features || []) { const key = f.id || (f.t + f.x); if (roaded.has(key) || !anchors[key] || f.t === 'circle' || f.t === 'ruin') continue; const a = anchors[key]; let tgt = a; if (m.s[a[1] * S + a[0]] || (m.p[a[1] * S + a[0]] && PROPDEF[m.p[a[1] * S + a[0]]].block)) continue; carve(hub, tgt, true); } }
  // soften terrain next to roads so you can step off them
  for (let y = 1; y < S - 1; y++) for (let x = 1; x < S - 1; x++) {
    const i = y * S + x; if (m.fix[i] !== 4) continue;
    for (let d = 0; d < 4; d++) { const j = (y + DIRS8[d][1]) * S + x + DIRS8[d][0]; if (m.fix[j] || TILEDEF[m.t[j]].liq) continue; m.h[j] = clamp(m.h[j], m.h[i] - 1, m.h[i] + 1); }
  }
  // --- props ---
  for (let y = 1; y < S - 1; y++) for (let x = 1; x < S - 1; x++) {
    const i = y * S + x; if (m.fix[i] || m.p[i] || m.s[i] || m.ev[i]) continue;
    const td = TILEDEF[m.t[i]];
    const forest = fbm(x / 11 + 200, y / 11 + 200, seed + 7, 2);
    let nearW = false; if (!td.liq) for (let d = 0; d < 4; d++) { const j = (y + DIRS8[d][1]) * S + x + DIRS8[d][0]; if (TILEDEF[m.t[j]].liq) nearW = true; }
    const r = R() * 100; let acc = 0;
    for (const [pid, pct, mode] of B.props) {
      if (mode === 'L') { if (!td.liq || m.t[i] !== T.WATER && m.t[i] !== T.SWAMP) continue; }
      else if (td.liq || td.road) continue;
      if (mode === 'w' && !nearW) continue;
      if (mode === 'F' && forest < 0.62) continue;
      if (mode === 'f' && forest < 0.45) continue;
      acc += (mode === 'F' || mode === 'w' || mode === 'L') ? pct : pct * 0.55; if (r < acc) { m.p[i] = pid; break; }
    }
  }
  m.safe = new Uint8Array(S * S); for (const t of m.towns || []) for (let y = t.y - t.r; y <= t.y + t.r; y++) for (let x = t.x - t.r; x <= t.x + t.r; x++) if (inMap(m, x, y)) m.safe[y * S + x] = 1;
  m.anchors = anchors;
  return m;
}

// ---------- dungeons ----------
const THEME = {
  cave: { organic: 1, floor: T.DIRT, floor2: T.STONE, wall: T.STONE, struct: 6, pool: T.WATER, decor: [P.BOULDER, P.ROCKS, P.MUSHROOM, P.WEB, P.BONES, P.ROCKS], amb: '#0a0810' },
  grotto: { organic: 1, floor: T.SAND, floor2: T.STONE, wall: T.STONE, struct: 6, pool: T.WATER, decor: [P.BOULDER, P.ROCKS, P.BARREL, P.CRATE, P.REEDS, P.BONES], amb: '#060c12', pools: 0.9 },
  crypt: { pillars: 1, floor: T.BSTONE, floor2: T.SLAB2, wall: T.BSTONE, struct: 3, pool: T.WATER, decor: [P.TOMB, P.BONES, P.TORCH, P.STATUE, P.TOMB, P.WEB], amb: '#08080e' },
  tomb: { pillars: 1, floor: T.BSAND, floor2: T.SLAB4, wall: T.BSAND, struct: 4, pool: T.WATER, decor: [P.STATUE, P.BONES, P.TORCH, P.GOLD, P.BARREL, P.TOMB], amb: '#100c06' },
  ice: { organic: 1, floor: T.ICE, floor2: T.SNOW, wall: T.ICE, struct: 7, pool: T.WATER, decor: [P.CRYSTAL, P.SPIKE, P.CRYSTAL, P.BONES, P.BOULDER], amb: '#081018' },
  lava: { organic: 1, floor: T.EARTH, floor2: T.STONE, wall: T.STONE, struct: 6, pool: T.LAVA, decor: [P.SPIKE, P.FIRE, P.BONES, P.BOULDER, P.SPIKE], amb: '#140606', pools: 0.7 },
  sewer: { floor: T.BSTONE, floor2: T.SLAB2, wall: T.BSTONE, struct: 3, pool: T.SWAMP, decor: [P.BARREL, P.CRATE, P.WEB, P.BONES, P.MUSHROOM], amb: '#060c0a', pools: 0.7 },
  mine: { organic: 1, floor: T.DIRT, floor2: T.EARTH, wall: T.DIRT, struct: 8, pool: T.WATER, decor: [P.CRATE, P.BARREL, P.TORCH, P.ROCKS, P.GOLD, P.BOULDER], amb: '#0c0806' },
  keep: { pillars: 1, floor: T.SLAB2, floor2: T.CARPET, wall: T.BSTONE, struct: 15, pool: T.WATER, decor: [P.BANNER, P.TORCH, P.STATUE, P.BARREL, P.CRATE], amb: '#0a0a10', carpet: 1 },
  bog: { organic: 1, floor: T.EARTH, floor2: T.DRY, wall: T.DIRT, struct: 8, pool: T.SWAMP, decor: [P.MUSHROOM, P.DEADBUSH, P.BONES, P.WEB, P.REEDS], amb: '#080c06', pools: 0.6 },
  citadel: { pillars: 1, floor: T.BSTONE, floor2: T.CARPET, wall: T.BSTONE, struct: 17, pool: T.LAVA, decor: [P.TORCH, P.STATUE, P.BANNER, P.SPIKE, P.BONES], amb: '#0c0408', carpet: 1, pools: 0.5 },
  temple: { pillars: 1, floor: T.BSAND, floor2: T.SLAB1, wall: T.BSAND, struct: 4, pool: T.WATER, decor: [P.STATUE, P.TORCH, P.REEDS, P.BARREL, P.LILY], amb: '#06100e', pools: 0.8 },
};
function genDungeon(def) {
  const W = def.w || 46, H = def.h || 46, m = newMap(def.id, W, H); m.outdoor = false; m.name = def.name; m.signs = []; m.fix = new Uint8Array(W * H);
  const R = mulberry32(def.seed || hashStr(def.id)), th = THEME[def.theme]; m.theme = th; m.amb = th.amb;
  const ri = (a, b) => a + Math.floor(R() * (b - a + 1));
  const rooms = []; const want = def.rooms || 9; let tries = 0;
  while (rooms.length < want && tries++ < 600) {
    const big = rooms.length === want - 1; // last room = boss room, larger
    const w = big ? ri(8, 10) : ri(4, 8), h = big ? ri(8, 10) : ri(4, 8), x = ri(2, W - w - 3), y = ri(2, H - h - 3);
    if (rooms.some(r => x < r.x + r.w + 2 && x + w + 2 > r.x && y < r.y + r.h + 2 && y + h + 2 > r.y)) continue;
    rooms.push({ x, y, w, h, cx: x + (w >> 1), cy: y + (h >> 1), links: 0 });
  }
  const BH = 2;
  const floor = (x, y) => { const i = y * W + x; if (m.t[i]) return; m.t[i] = hash2(x, y, def.seed | 0) < 0.22 ? th.floor2 : th.floor; if (th.carpet) m.t[i] = th.floor; m.h[i] = BH; m.v[i] = (hash2(x, y, 3) * 256) | 0; };
  for (const r of rooms) for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) {
    if (th.organic && r.w >= 5 && r.h >= 5) { const ex = (x + 0.5 - r.x - r.w / 2) / (r.w / 2), ey = (y + 0.5 - r.y - r.h / 2) / (r.h / 2); if (ex * ex + ey * ey > 1.02 + (hash2(x, y, (def.seed | 0) + 9) - 0.5) * 0.5 && x !== r.cx && y !== r.cy) continue; }
    floor(x, y);
  }
  const corridor = (a, b) => {
    let x = a.cx, y = a.cy; const hx = R() < 0.5;
    const step = () => { floor(x, y); m.fix[y * W + x] = 5; if (def.wide) { floor(x + 1, y); floor(x, y + 1); } };
    if (hx) { while (x !== b.cx) { step(); x += sign(b.cx - x); } while (y !== b.cy) { step(); y += sign(b.cy - y); } }
    else { while (y !== b.cy) { step(); y += sign(b.cy - y); } while (x !== b.cx) { step(); x += sign(b.cx - x); } }
    a.links++; b.links++;
  };
  // boss room is the last; start room = the one farthest from it
  const boss = rooms[rooms.length - 1];
  let start = rooms[0], bd = -1; for (const r of rooms) { const d = Math.abs(r.cx - boss.cx) + Math.abs(r.cy - boss.cy); if (r !== boss && d > bd) { bd = d; start = r; } }
  // connect: order rooms by distance from start; each connects to nearest earlier room
  const order = rooms.filter(r => r !== boss).sort((a, b) => (Math.abs(a.cx - start.cx) + Math.abs(a.cy - start.cy)) - (Math.abs(b.cx - start.cx) + Math.abs(b.cy - start.cy)));
  for (let k = 1; k < order.length; k++) { let best = order[0], d0 = 1e9; for (let j = 0; j < k; j++) { const d = Math.abs(order[j].cx - order[k].cx) + Math.abs(order[j].cy - order[k].cy); if (d < d0) { d0 = d; best = order[j]; } } corridor(best, order[k]); }
  for (let k = 0; k < (def.loops == null ? 2 : def.loops); k++) { const a = order[ri(0, order.length - 1)], b = order[ri(0, order.length - 1)]; if (a !== b) corridor(a, b); }
  { let best = null, d0 = 1e9; for (const r of order) { if (r === start && order.length > 2) continue; const d = Math.abs(r.cx - boss.cx) + Math.abs(r.cy - boss.cy); if (d < d0) { d0 = d; best = r; } } corridor(best, boss); }
  if (th.carpet) for (const r of rooms) for (let y = r.y + 1; y < r.y + r.h - 1; y++) for (let x = r.x + 1; x < r.x + r.w - 1; x++) m.t[y * W + x] = th.floor2;
  // pillars in the larger built rooms
  if (th.pillars) for (const r of rooms) { if (r.w < 7 || r.h < 7) continue; for (const [px, py] of [[r.x + 2, r.y + 2], [r.x + r.w - 3, r.y + 2], [r.x + 2, r.y + r.h - 3], [r.x + r.w - 3, r.y + r.h - 3]]) { const i = py * W + px; if (m.fix[i] || px === r.cx || py === r.cy) continue; m.t[i] = 0; m.pil = (m.pil || []).concat(i); } }
  // walls
  const wallq = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x; if (m.t[i]) continue;
    let adj = false; for (let d = 0; d < 8 && !adj; d++) { const nx = x + DIRS8[d][0], ny = y + DIRS8[d][1]; if (inMap(m, nx, ny) && m.t[ny * W + nx] && !m.s[ny * W + nx]) adj = true; }
    if (adj) wallq.push(i);
  }
  for (const i of wallq) { m.t[i] = th.wall; m.s[i] = th.struct; m.h[i] = BH; }
  // walls standing in front of floor (from the camera) are drawn low so they do not hide it
  m.low = new Uint8Array(W * H);
  for (const i of wallq) { const x = i % W, y = (i / W) | 0; for (const [ox, oy] of [[-1, 0], [0, -1], [-1, -1]]) { const nx = x + ox, ny = y + oy; if (inMap(m, nx, ny)) { const j = ny * W + nx; if (m.t[j] && !m.s[j]) { m.low[i] = 1; break; } } } }
  m.rooms = rooms; m.startRoom = start; m.bossRoom = boss;
  m.start = [start.cx, start.cy];
  const si = start.cy * W + start.cx; m.ev[si] = { type: 'exit' }; m.fix[si] = 1;
  m.spawn.push({ k: 'stairs', x: start.cx, y: start.cy });
  const freeIn = (r, margin) => { for (let k = 0; k < 40; k++) { const x = ri(r.x + margin, r.x + r.w - 1 - margin), y = ri(r.y + margin, r.y + r.h - 1 - margin), i = y * W + x; if (!m.fix[i] && !m.p[i] && TILEDEF[m.t[i]].walk && !m.s[i]) { return [x, y]; } } return null; };
  const take = (r, margin) => { const p = freeIn(r, margin || 0); if (p) m.fix[p[1] * W + p[0]] = 1; return p; };
  // keep corridor mouths clear: mark tiles in rooms that line up with doorways (centre cross)
  for (const r of rooms) { for (let x = r.x; x < r.x + r.w; x++) m.fix[r.cy * W + x] = m.fix[r.cy * W + x] || 5; for (let y = r.y; y < r.y + r.h; y++) m.fix[y * W + r.cx] = m.fix[y * W + r.cx] || 5; }
  // pools
  for (const r of rooms) {
    if (r === start || r.w < 6 || r.h < 6 || R() > (th.pools || 0.3)) continue;
    const pw = ri(1, 2), ph = ri(1, 2), px = r.x + (R() < 0.5 ? 1 : r.w - 1 - pw), py = r.y + (R() < 0.5 ? 1 : r.h - 1 - ph);
    for (let y = py; y < py + ph; y++) for (let x = px; x < px + pw; x++) { const i = y * W + x; if (m.fix[i]) continue; m.t[i] = th.pool; m.fix[i] = 1; }
  }
  // decor
  for (const r of rooms) { const n = ri(1, 2 + ((r.w * r.h) / 18 | 0)); for (let k = 0; k < n; k++) { const p = freeIn(r, 0); if (!p) continue; const edge = p[0] === r.x || p[0] === r.x + r.w - 1 || p[1] === r.y || p[1] === r.y + r.h - 1; const pr = th.decor[ri(0, th.decor.length - 1)]; if (PROPDEF[pr].block && !edge) continue; m.p[p[1] * W + p[0]] = pr; m.fix[p[1] * W + p[0]] = 1; } }
  // torches in corners of some rooms
  for (const r of rooms) if (R() < 0.6) { const i = r.y * W + r.x; if (!m.fix[i]) { m.p[i] = P.TORCH; m.fix[i] = 1; } }
  // boss dais
  for (let y = boss.cy - 1; y <= boss.cy + 1; y++) for (let x = boss.cx - 1; x <= boss.cx + 1; x++) { const i = y * W + x; m.h[i] = BH + 1; m.p[i] = 0; if (!TILEDEF[m.t[i]].walk) m.t[i] = th.floor; m.t[i] = th.carpet ? T.CARPET : th.floor2; }
  // monsters
  const others = rooms.filter(r => r !== start && r !== boss);
  const dens = def.density || 1; const tbl = []; for (const [id, wgt] of def.mons) for (let k = 0; k < wgt; k++) tbl.push(id);
  for (const r of others) { const n = Math.max(1, Math.round(r.w * r.h / 15 * dens)); for (let k = 0; k < n; k++) { const p = freeIn(r, 0); if (p) m.spawn.push({ k: 'mon', id: tbl[ri(0, tbl.length - 1)], x: p[0], y: p[1] }); } }
  if (def.boss) {
    m.spawn.push({ k: 'mon', id: def.boss, x: boss.cx, y: boss.cy, boss: 1 });
    for (let k = 0; k < (def.guards == null ? 4 : def.guards); k++) { const p = freeIn(boss, 0); if (p && cheb(p[0], p[1], boss.cx, boss.cy) > 1) m.spawn.push({ k: 'mon', id: def.guard || tbl[tbl.length - 1], x: p[0], y: p[1] }); }
  }
  // chests
  const leafs = shuffle(others.slice(), R).sort((a, b) => a.links - b.links);
  const nCh = def.chests == null ? 3 : def.chests; let ci = 0;
  for (let k = 0; k < nCh && k < leafs.length; k++) { const p = take(leafs[k], 1) || take(leafs[k], 0); if (p) m.spawn.push({ k: 'chest', id: def.id + '_c' + (ci++), x: p[0], y: p[1], tl: def.tl || 1, key: (def.locked && k === 0) ? 'key_' + def.id : null }); }
  { const p = [boss.cx, boss.cy - 2]; if (canStand(m, p[0], p[1])) { m.fix[p[1] * W + p[0]] = 1; m.spawn.push({ k: 'chest', id: def.id + '_boss', x: p[0], y: p[1], tl: (def.tl || 1) + 1, big: 1, items: def.bossChest || null }); } }
  if (leafs.length >= 6) { const r = leafs[leafs.length - 2]; const p = take(r, 1) || take(r, 0); if (p) m.spawn.push({ k: 'font', id: def.id + '_font', x: p[0], y: p[1] }); }
  // specials (quest objects)
  for (const sp of def.special || []) {
    const r = sp.room === 'boss' ? boss : sp.room === 'start' ? start : (leafs[leafs.length - 1 - ((sp.n || 0) % Math.max(1, leafs.length))] || boss);
    const p = take(r, 1) || take(r, 0); if (p) m.spawn.push(Object.assign({ k: sp.t, x: p[0], y: p[1] }, sp));
  }
  // locked gates at boss room mouths
  if (def.locked) {
    const mouths = [];
    for (let x = boss.x - 1; x <= boss.x + boss.w; x++) for (const y of [boss.y - 1, boss.y + boss.h]) if (inMap(m, x, y) && m.t[y * W + x] && !m.s[y * W + x]) mouths.push([x, y]);
    for (let y = boss.y; y < boss.y + boss.h; y++) for (const x of [boss.x - 1, boss.x + boss.w]) if (inMap(m, x, y) && m.t[y * W + x] && !m.s[y * W + x]) mouths.push([x, y]);
    for (const p of mouths) m.spawn.push({ k: 'gate', x: p[0], y: p[1], key: 'key_' + def.id, id: def.id + '_g' + p[0] + '_' + p[1] });
  }
  // drop monsters that ended up in sealed pockets
  { const seen = new Uint8Array(W * H), q = [start.cy * W + start.cx]; seen[q[0]] = 1;
    while (q.length) { const c = q.pop(), cx = c % W, cy = (c / W) | 0; for (let d = 0; d < 8; d++) { const nx = cx + DIRS8[d][0], ny = cy + DIRS8[d][1]; if (!inMap(m, nx, ny)) continue; const ni = ny * W + nx; if (seen[ni] || !stepOK(m, cx, cy, nx, ny)) continue; seen[ni] = 1; q.push(ni); } }
    m.spawn = m.spawn.filter(s => s.k !== 'mon' || s.boss || seen[s.y * W + s.x]); }
  // traps
  for (let k = 0; k < (def.traps || 0); k++) { const r = others[ri(0, others.length - 1)]; const p = freeIn(r, 0); if (p) { const i = p[1] * W + p[0]; if (!m.ev[i]) m.ev[i] = { type: 'trap', lvl: def.lvl || 1, kind: ['fire', 'poison', 'dart', 'shock'][ri(0, 3)] }; } }
  return m;
}
