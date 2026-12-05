// A dungeon is cut out of a mass of rock. The rules keep a flat plan of it (in each tile: nothing, floor, wall, water or fire, and
// the level of the floor); MAKE.delve raises that plan into blocks. Closed, every room is a hollow under a ceiling in solid rock,
// so the view opens only the room the party stands in. Open (`open`), the plan stands free in the air, as a stair up a crag does.
//   kind: 0 nothing, 1 floor, 2 wall, 3 water, 4 fire.   floor: the level of each tile.   top: for an open plan, how high each wall stands.
//   alt: what a floor tile is made of: 0 the floor, 1 the second floor, 2 living rock, 3 a plank span over open air,
//        4 the white step of a stair up, 5 the dark well of a stair down, 6 the glazed stone of a teleporter's pad.
MAKE.delve = sp => {
  const w = sp.W, d = sp.D, CH = sp.clear || 6, open = !!sp.open; let lo = 1e9, hi = -1e9;
  for (let i = 0; i < w * d; i++) if (sp.kind[i]) { lo = Math.min(lo, sp.floor[i]); hi = Math.max(hi, sp.floor[i], open && sp.kind[i] === 2 ? sp.top[i] : -1e9); }
  const base = 2 - lo, TOP = hi + base + CH + 2, HH = open ? hi + base + 12 : TOP + 2, mats = sp.mats || {};
  const def = { id: sp.id, name: sp.name, W: w, D: d, H: HH, theme: sp.theme === undefined ? 6 : sp.theme, base, top: TOP, lift: [1, 1], band: () => 0, level: () => sp.name, grows: () => 0,
    room: open ? { reach: 9, cells: 220 } : { reach: 14, cells: 700, ceiling: true, margin: 2, sliceMin: 1 } };
  def.build = () => {
    const FL = M[mats.floor] || M.SLAB, F2 = M[mats.floor2] || FL, WL = M[mats.wall] || M.STONE, FILL = M[mats.fill] || M.DARK;
    for (let y = 0; y < d; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, k = sp.kind[i], h = sp.floor[i] + base;
      if (!k) { if (!open) box(x, y, 0, x, y, TOP, FILL); continue; }
      if (k === 2) { if (open) box(x, y, 0, x, y, sp.top[i] + base, WL); else { box(x, y, 0, x, y, TOP - 1, WL); set(x, y, TOP, FILL); } continue; }
      if (k === 3 || k === 4) { box(x, y, 0, x, y, h - 1, FILL); set(x, y, h, k === 3 ? M.WATER : M.FIRE); }
      else { const a = sp.alt ? sp.alt[i] : 0, top = a === 1 ? F2 : a === 2 ? M.ASH : a === 3 ? M.PLANK : a === 4 ? M.WHITE : a === 5 ? M.DARK : a === 6 ? M.DOME : FL; box(x, y, 0, x, y, h - 1, open ? (a === 2 ? M.ASH : a === 3 ? 0 : WL) : FILL); set(x, y, h, top); if (a === 3) set(x, y, h - 1, M.BEAM); }
      if (!open) box(x, y, h + CH + 1, x, y, TOP, FILL);
    }
  };
  return def;
};
