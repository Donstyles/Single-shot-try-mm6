// The grand castle, at the character's own scale: a tile is about a metre, a storey is eight cells.
// North is low y. The gate faces south; the inner ward stands a storey above the outer bailey, against the north wall.
const MAP = {
  W: 132, D: 132, H: 68, start: [65, 118, 2],
  lift: [0.86, 0.96, 1.05, 1.13, 1.2, 1.27, 1.33, 1.38], band: z => Math.min(7, Math.max(0, Math.floor((z - 1) / 8))),   // each storey is a step lighter than the one below
  level: z => { const k = Math.floor((z - 2) / 8); return k < 1 ? 'Ground' : 'Level ' + k; },
  room: { reach: 16, cells: 900, ceiling: true, margin: 3, sliceMin: 40 },   // passages and tower rooms are too small to be worth opening from above
  // what may grow on a grass tile: everything outside the moat and in the orchard, small plants in the baileys and the garden
  grows: (x, y, z) => {
    if (x < 17 || x > 114 || y < 13 || y > 110) return x >= 62 && x <= 69 && y > 105 ? 0 : 2;
    if (z === 9) return 1;
    if (z !== 1) return 0;
    return x >= 84 && x <= 96 && y >= 70 && y <= 77 ? 2 : 1;
  },
  props: put => {
    for (const [x, y, k] of [[36, 77, 'log'], [37, 78, 'log'], [39, 84, 'log'], [100, 62, 'log'], [101, 63, 'log'], [55, 90, 'rock'], [78, 92, 'rock']]) put(x, y, 1, k);
  },
  places: [
    ['The road', 65, 118, 2, 1, 1], ['Gate passage', 65, 101, 2, 1, 1], ['Guard room', 70, 101, 2, 0, 0], ['Winch room', 66, 102, 10, 0, 0], ['Gatehouse roof', 66, 100, 26, 0, 0],
    ['Outer bailey', 60, 86, 2, 1, 0], ['Smithy', 34, 82, 2, 0, 0], ['Barracks hall', 30, 42, 2, 0, 0], ['Dormitory', 30, 36, 10, 0, 0], ['Stables', 99, 42, 2, 0, 1], ['Storehouse', 94, 86, 2, 0, 0],
    ['Stair to the wall', 48, 99, 11, 0, 1], ['South wall-walk', 45, 102, 18, 0, 1], ['Corner tower room', 104, 100, 18, 0, 0], ['Corner tower roof', 106, 102, 34, 0, 0], ['West bastion', 22, 61, 18, 0, 0],
    ['Grand stair', 65, 72, 5, 1, 1], ['Inner gate', 65, 65, 10, 1, 1], ['Inner ward', 63, 50, 10, 1, 0], ['Well', 60, 40, 10, 0, 1], ['Garden', 63, 53, 10, 0, 0], ['Inner wall-walk', 50, 65, 26, 0, 1], ['Inner tower roof', 39, 65, 42, 0, 0],
    ['Great hall', 50, 44, 10, 1, 1], ['Dais', 50, 31, 11, 0, 0], ['Minstrels\' gallery', 50, 49, 18, 1, 1], ['Kitchen', 47, 59, 10, 0, 0], ['Solar', 48, 58, 18, 0, 0], ['Undercroft', 50, 40, 2, 0, 0], ['Cart tunnel', 41, 40, 2, 0, 1],
    ['Chapel', 78, 54, 10, 0, 1], ['Keep door', 77, 47, 10, 1, 1], ['Keep guard hall', 78, 39, 10, 0, 0], ['Keep stair hall', 78, 31, 10, 0, 0], ['Lord\'s hall', 73, 38, 18, 0, 0], ['Bedchamber', 78, 39, 26, 0, 0], ['Library', 74, 39, 34, 0, 0], ['Top chamber', 80, 39, 42, 0, 0], ['Keep roof', 78, 36, 50, 0, 0], ['Dungeon', 78, 31, 2, 0, 0],
  ],
};
function buildMap() {
  const S = k => G + 8 * k;   // the standing level of storey k
  const ring = (x0, y0, x1, y1, t, z0, z1, m) => { box(x0, y0, z0, x1, y0 + t - 1, z1, m); box(x0, y1 - t + 1, z0, x1, y1, z1, m); box(x0, y0, z0, x0 + t - 1, y1, z1, m); box(x1 - t + 1, y0, z0, x1, y1, z1, m); };
  const crenel = (x, y, z, m) => { set(x, y, z, m); set(x, y, z + 1, m); if ((x + y) & 1) set(x, y, z + 2, M.SLAB); };
  const crenelRing = (x0, y0, x1, y1, z, m) => { for (let x = x0; x <= x1; x++) { crenel(x, y0, z, m); crenel(x, y1, z, m); } for (let y = y0; y <= y1; y++) { crenel(x0, y, z, m); crenel(x1, y, z, m); } };
  // An opening through a wall, its top corners rounded on the near face. doorY is walked through along y, doorX along x.
  const doorY = (x0, x1, y0, y1, z, h) => { box(x0, y0, z, x1, y1, z + h - 1, 0); ARCH[I(x0, y1, z + h - 1)] |= 1; ARCH[I(x1, y1, z + h - 1)] |= 2; };
  const doorX = (x0, x1, y0, y1, z, h) => { box(x0, y0, z, x1, y1, z + h - 1, 0); ARCH[I(x1, y0, z + h - 1)] |= 8; ARCH[I(x1, y1, z + h - 1)] |= 4; };
  // A straight flight: n steps from the tile (x, y), each one cell higher than the last, w tiles wide, cut through whatever is over it.
  const flight = (x, y, z, dx, dy, n, w, m = M.STONE) => { const wx = dy ? 1 : 0, wy = dx ? 1 : 0;
    for (let j = 1; j <= n; j++) for (let k = 0; k < w; k++) { const px = x + dx * (j - 1) + wx * k, py = y + dy * (j - 1) + wy * k; box(px, py, z, px, py, z + j - 1, m); set(px, py, z + j - 1, M.SLAB); box(px, py, z + j, px, py, z + j + 5, 0); } };
  // A spiral stair round a newel: eight treads to the turn, so one turn climbs one storey. `start` picks the tread that is level with each floor.
  const RING8 = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]];
  const spiral = (nx, ny, sx, sy, z0, n, m) => { const start = RING8.findIndex(r => r[0] === sx && r[1] === sy); box(nx, ny, z0 - 1, nx, ny, z0 + n + 1, m);
    for (let j = 0; j <= n; j++) { const [dx, dy] = RING8[(start + j) % 8], px = nx + dx, py = ny + dy; set(px, py, z0 + j - 1, j % 8 ? M.PLANK : M.SLAB); box(px, py, z0 + j, px, py, z0 + j + 6, 0); } };
  const pitched = (x0, y0, x1, y1, z, alongY, m, rise = 1) => { for (let k = 0; (alongY ? x0 + k <= x1 - k : y0 + k <= y1 - k); k++) alongY ? box(x0 + k, y0, z + k * rise, x1 - k, y1, z + k * rise + rise - 1, m) : box(x0, y0 + k, z + k * rise, x1, y1 - k, z + k * rise + rise - 1, m); };
  const pyramid = (x0, y0, x1, y1, z, m, rise = 2) => { for (let k = 0; x0 + k <= x1 - k; k++) box(x0 + k, y0 + k, z + k * rise, x1 - k, y1 - k, z + k * rise + rise - 1, m); };
  const slits = (x0, y0, x1, y1, z) => { const cx = (x0 + x1) >> 1, cy = (y0 + y1) >> 1; for (const dz of [0, 1]) { SLIT[I(x1, cy, z + dz)] |= 2; SLIT[I(cx, y1, z + dz)] |= 1; SLIT[I(x0, cy, z + dz)] |= 8; SLIT[I(cx, y0, z + dz)] |= 4; } };
  // A square tower nine across with walls two thick: a room on each storey from kb up, a spiral stair in the corner q, a roof walk at storey kt.
  const tower = (cx, cy, kb, kt, q, p0, doors, m) => {
    box(cx - 4, cy - 4, G, cx + 4, cy + 4, S(kt) - 1, m);
    for (let k = kb; k < kt; k++) { box(cx - 2, cy - 2, S(k), cx + 2, cy + 2, S(k) + 6, 0); box(cx - 2, cy - 2, S(k) - 1, cx + 2, cy + 2, S(k) - 1, k === kb ? M.SLAB : M.PLANK); slits(cx - 4, cy - 4, cx + 4, cy + 4, S(k) + 3); }
    box(cx - 4, cy - 4, S(kt) - 1, cx + 4, cy + 4, S(kt) - 1, M.SLAB); crenelRing(cx - 4, cy - 4, cx + 4, cy + 4, S(kt), m);
    const s = p0 === 'c' ? [-q[0], -q[1]] : p0 === 'x' ? [q[0], -q[1]] : [-q[0], q[1]];
    spiral(cx + q[0], cy + q[1], s[0], s[1], S(kb), 8 * (kt - kb), m);
    for (const [side, off, k] of doors) { if (side === 'E') doorX(cx + 3, cx + 4, cy + off, cy + off, S(k), 4); if (side === 'W') doorX(cx - 4, cx - 3, cy + off, cy + off, S(k), 4); if (side === 'S') doorY(cx + off, cx + off, cy + 3, cy + 4, S(k), 4); if (side === 'N') doorY(cx + off, cx + off, cy - 4, cy - 3, S(k), 4); }
  };
  const table = (x0, y0, x1, y1, z) => { box(x0, y0, z, x1, y1, z, M.BEAM); box(x0, y0, z + 1, x1, y1, z + 1, M.PLANK); };
  const cask = (x, y, z) => box(x, y, z, x, y, z + 1, M.BEAM), crate = (x, y, z) => box(x, y, z, x, y, z + 1, M.PLANK);

  // ---- ground, moat, bridge and road ----
  box(0, 0, 0, W - 1, D - 1, 0, M.EARTH); box(0, 0, 1, W - 1, D - 1, 1, M.GRASS);
  ring(18, 14, 113, 109, 6, 1, 1, M.WATER);
  box(64, 106, 1, 67, 109, 1, M.SLAB); box(63, 106, 1, 63, 109, 2, M.STONE); box(68, 106, 1, 68, 109, 2, M.STONE);
  box(64, 110, 1, 67, D - 1, 1, M.DIRT); for (let y = 110; y < D; y++) { if (hash(63, y, 1) < 0.5) set(63, y, 1, M.DIRT); if (hash(68, y, 1) < 0.5) set(68, y, 1, M.DIRT); }

  // ---- outer curtain: three thick, its walk on the inner two rows a little over two storeys up ----
  ring(24, 20, 107, 103, 3, G, 17, M.STONE); ring(24, 20, 107, 103, 3, 17, 17, M.SLAB);
  for (let x = 24; x <= 107; x++) { crenel(x, 20, 18, M.STONE); crenel(x, 103, 18, M.STONE); } for (let y = 20; y <= 103; y++) { crenel(24, y, 18, M.STONE); crenel(107, y, 18, M.STONE); }
  for (let x = 30; x <= 102; x += 6) { SLIT[I(x, 103, 9)] |= 1; SLIT[I(x, 103, 10)] |= 1; SLIT[I(x, 20, 9)] |= 4; SLIT[I(x, 20, 10)] |= 4; }
  for (let y = 26; y <= 98; y += 6) { SLIT[I(107, y, 9)] |= 2; SLIT[I(107, y, 10)] |= 2; SLIT[I(24, y, 9)] |= 8; SLIT[I(24, y, 10)] |= 8; }
  // bastions on the west and east walls: the walk widens onto a solid platform standing in the moat
  for (const [x0, x1, wallX] of [[20, 23, 24], [108, 111, 107]]) { box(x0, 58, G, x1, 64, 17, M.STONE); box(x0, 58, 17, x1, 64, 17, M.SLAB); box(wallX, 59, 18, wallX, 63, 20, 0);
    const out = wallX === 24 ? x0 : x1; for (let y = 58; y <= 64; y++) crenel(out, y, 18, M.STONE); for (let x = x0; x <= x1; x++) { crenel(x, 58, 18, M.STONE); crenel(x, 64, 18, M.STONE); } }

  // ---- outer bailey ground ----
  box(64, 75, 1, 67, 96, 1, M.DIRT); box(40, 85, 1, 89, 86, 1, M.DIRT);                    // the road in, and the cross lane
  box(27, 23, 1, 37, 66, 1, M.DIRT); box(94, 23, 1, 104, 66, 1, M.DIRT);                   // the lanes beside the inner ward
  box(40, 76, 1, 56, 83, 1, M.DIRT);                                                        // the training yard

  // ---- the inner ward: a platform one storey high against the north wall, with its own curtain two storeys higher ----
  box(38, 23, G, 93, 66, 9, M.KEEP); box(41, 23, 9, 90, 63, 9, M.SLAB);
  box(38, 23, 10, 40, 66, 25, M.KEEP); box(91, 23, 10, 93, 66, 25, M.KEEP); box(38, 64, 10, 93, 66, 25, M.KEEP); box(38, 20, 18, 93, 22, 25, M.KEEP);
  box(38, 23, 25, 40, 66, 25, M.SLAB); box(91, 23, 25, 93, 66, 25, M.SLAB); box(38, 64, 25, 93, 66, 25, M.SLAB); box(38, 20, 25, 93, 22, 25, M.SLAB);
  for (let y = 20; y <= 66; y++) { crenel(38, y, 26, M.KEEP); crenel(93, y, 26, M.KEEP); } for (let x = 38; x <= 93; x++) { crenel(x, 66, 26, M.KEEP); crenel(x, 20, 26, M.KEEP); }
  // the inner gate, between two turrets, and the grand stair up to it from the outer bailey
  doorY(64, 67, 64, 66, S(1), 7);
  for (const x0 of [59, 68]) { box(x0, 62, S(1), x0 + 4, 66, 33, M.KEEP); box(x0, 62, 33, x0 + 4, 66, 33, M.SLAB); crenelRing(x0, 62, x0 + 4, 66, 34, M.KEEP); doorX(x0, x0 + 4, 64, 65, S(3), 4); slits(x0, 62, x0 + 4, 66, 20); }
  flight(62, 74, G, 0, -1, 8, 8, M.KEEP);
  for (let j = 1; j <= 8; j++) for (const x of [61, 70]) box(x, 75 - j, G, x, 75 - j, G + j + 1, M.KEEP);

  // ---- towers ----
  tower(25, 21, 0, 4, [-1, -1], 'c', [['S', 2, 0], ['E', 0, 2], ['S', 0, 2]], M.TOWER);     // outer corners: a door to the bailey, two onto the walks
  tower(106, 21, 0, 4, [1, -1], 'c', [['S', -2, 0], ['W', 0, 2], ['S', 0, 2]], M.TOWER);
  tower(25, 102, 0, 4, [-1, 1], 'c', [['N', 2, 0], ['E', 0, 2], ['N', 0, 2]], M.TOWER);
  tower(106, 102, 0, 4, [1, 1], 'c', [['N', -2, 0], ['W', 0, 2], ['N', 0, 2]], M.TOWER);
  tower(39, 21, 1, 5, [-1, -1], 'x', [['S', 2, 1], ['E', 2, 1], ['W', 0, 2], ['E', 0, 3], ['S', 0, 3]], M.KEEP);    // inner corners: ward, outer walk, inner walks
  tower(92, 21, 1, 5, [1, -1], 'x', [['S', -2, 1], ['W', 2, 1], ['E', 0, 2], ['W', 0, 3], ['S', 0, 3]], M.KEEP);
  tower(39, 65, 1, 5, [-1, 1], 'c', [['N', 2, 1], ['N', 0, 3], ['E', 0, 3]], M.KEEP);
  tower(92, 65, 1, 5, [1, 1], 'c', [['N', -2, 1], ['N', 0, 3], ['W', 0, 3]], M.KEEP);

  // ---- gatehouse: the passage, a guard room each side, the winch room over it, a room level with the wall-walk, the roof ----
  box(58, 97, G, 73, 105, 25, M.TOWER); box(58, 97, 1, 73, 105, 1, M.SLAB);
  doorY(64, 67, 97, 105, G, 7);
  box(60, 99, G, 62, 103, 8, 0); box(69, 99, G, 71, 103, 8, 0); doorX(63, 63, 103, 103, G, 4); doorX(68, 68, 103, 103, G, 4);
  for (const k of [1, 2]) { box(60, 99, S(k), 71, 103, S(k) + 6, 0); box(60, 99, S(k) - 1, 71, 103, S(k) - 1, M.PLANK); slits(58, 97, 73, 105, S(k) + 3); }
  box(58, 97, 25, 73, 105, 25, M.SLAB); crenelRing(58, 97, 73, 105, 26, M.TOWER);
  spiral(61, 100, 0, 1, G, 24, M.TOWER);
  doorX(58, 59, 102, 102, S(2), 4); doorX(72, 73, 102, 102, S(2), 4);
  table(65, 100, 66, 101, S(1)); cask(70, 99, G); cask(71, 99, G); crate(69, 99, G);                 // the winch, and stores in the east guard room
  // the long stair up the inside of the south wall
  flight(56, 99, G, -1, 0, 16, 2);

  // ---- the keep: five storeys on the platform, a dungeon under it, a turret at each corner ----
  for (const [cx, cy] of [[69, 26], [86, 26], [69, 43], [86, 43]]) { box(cx - 2, cy - 2, S(1), cx + 2, cy + 2, 57, M.KEEP); crenelRing(cx - 2, cy - 2, cx + 2, cy + 2, 58, M.KEEP); pyramid(cx - 1, cy - 1, cx + 1, cy + 1, 58, M.SLATE); slits(cx - 2, cy - 2, cx + 2, cy + 2, 52); }
  box(68, 25, S(1), 87, 44, 49, M.KEEP);
  for (let k = 1; k <= 5; k++) { box(71, 28, S(k), 84, 41, S(k) + 6, 0); if (k > 1) box(71, 28, S(k) - 1, 84, 41, S(k) - 1, M.PLANK); box(71, 35, S(k), 84, 35, S(k) + 6, M.KEEP); doorY(72, 73, 35, 35, S(k), 5);
    for (const y of [31, 38]) doorX(85, 87, y, y, S(k) + 2, 4); for (const x of [75, 81]) doorY(x, x, 42, 44, S(k) + 2, 4); }
  box(68, 25, 49, 87, 44, 49, M.SLAB); crenelRing(68, 25, 87, 44, 50, M.KEEP);
  for (const [cx, cy] of [[69, 26], [86, 26], [69, 43], [86, 43]]) box(cx - 2, cy - 2, 50, cx + 2, cy + 2, 57, M.KEEP);
  doorY(77, 78, 42, 44, S(1), 6);
  // the dungeon: a corridor and three cells cut in the rock of the platform
  box(71, 30, G, 84, 34, 8, 0); box(71, 25, 1, 84, 34, 1, M.SLAB);
  for (const x0 of [71, 76, 81]) { box(x0, 25, G, x0 + 3, 28, 6, 0); doorY(x0 + 1, x0 + 1, 29, 29, G, 4); set(x0 + 3, 25, G, M.HAY); }
  flight(74, 33, G, 1, 0, 7, 2, M.KEEP);
  // stairs: each flight climbs one storey along a wall of the stair hall, turn and turn about
  for (let k = 1; k <= 5; k++) (k & 1) ? flight(73, 28, S(k), 1, 0, 8, 2, M.KEEP) : flight(82, 33, S(k), -1, 0, 8, 2, M.KEEP);
  // furnishing, storey by storey (the chamber is the south room)
  for (const x of [71, 84]) for (const y of [36, 41]) cask(x, y, S(1)); table(79, 38, 82, 39, S(1));                                         // guard hall
  table(75, 38, 81, 39, S(2)); box(75, 37, S(2), 81, 37, S(2), M.PLANK); box(75, 40, S(2), 81, 40, S(2), M.PLANK);   // lord's hall
  box(84, 37, S(2), 84, 40, S(2) + 3, M.KEEP); box(84, 38, S(2), 84, 39, S(2) + 2, 0); box(84, 38, S(2), 84, 39, S(2), M.FIRE);
  box(81, 37, S(3), 83, 38, S(3), M.PLANK); box(81, 37, S(3) + 1, 82, 38, S(3) + 1, M.LINEN); box(83, 37, S(3) + 1, 83, 38, S(3) + 1, M.WHITE); crate(71, 41, S(3)); crate(72, 41, S(3)); box(76, 38, S(3) - 1, 80, 40, S(3) - 1, M.CLOTH);   // bedchamber
  for (const x of [75, 76, 78, 79, 81, 82]) box(x, 36, S(4), x, 36, S(4) + 4, M.BEAM); for (const x of [76, 77, 78, 79, 80]) box(x, 41, S(4), x, 41, S(4) + 4, M.BEAM); table(77, 38, 79, 39, S(4));   // library
  table(77, 38, 78, 39, S(5)); box(76, 37, S(5) - 1, 79, 40, S(5) - 1, M.LINEN);                                                                       // top chamber

  // ---- the great hall and its service end: one long building under one roof ----
  box(43, 26, S(1), 58, 63, 25, M.TOWER);
  box(45, 28, S(1), 56, 51, 24, 0);                                                           // the hall, two storeys high
  box(45, 54, S(1), 56, 62, 16, 0); box(45, 54, S(2), 56, 62, 24, 0); box(45, 54, 17, 56, 62, 17, M.PLANK);       // kitchen and passage, with rooms over them
  box(52, 54, S(1), 52, 62, 16, M.PLASTER); box(52, 54, S(2), 52, 62, 24, M.PLASTER); doorX(52, 52, 56, 57, S(1), 5); doorX(52, 52, 56, 57, S(2), 5);
  pitched(43, 26, 58, 63, 26, true, M.SLATE);
  // the undercroft beneath the hall floor, its pillars and stores, the cart tunnel to the outer bailey
  box(45, 28, G, 56, 51, 8, 0); box(45, 28, 1, 56, 51, 1, M.SLAB);
  for (const y of [31, 36, 41, 46]) for (const x of [48, 53]) box(x, y, G, x, y, 8, M.STONE);
  for (const y of [29, 31, 33, 35, 44, 46, 48]) cask(56, y, G); for (const y of [28, 30, 32]) crate(45, y, G); crate(46, 28, G);
  doorX(38, 44, 40, 41, G, 5); box(38, 40, 1, 44, 41, 1, M.SLAB);
  // hall: dais and high table, throne, long tables and benches, carpet, hearth, screens and gallery
  box(45, 28, 10, 56, 31, 10, M.PLANK); table(47, 30, 54, 30, 11); box(50, 28, 11, 51, 28, 11, M.GOLD); box(50, 28, 12, 51, 28, 15, M.CLOTH);
  for (const x of [47, 53]) { table(x, 34, x + 1, 43, 10); box(x - 1, 34, 10, x - 1, 43, 10, M.PLANK); box(x + 2, 34, 10, x + 2, 43, 10, M.PLANK); }
  box(50, 32, 9, 51, 51, 9, M.CLOTH);
  box(44, 37, 10, 44, 40, 13, 0); box(44, 38, 10, 44, 39, 10, M.FIRE);
  box(45, 46, S(1), 56, 46, 16, M.BEAM); doorY(47, 48, 46, 46, S(1), 5); doorY(50, 51, 46, 46, S(1), 5); doorY(53, 54, 46, 46, S(1), 5);
  box(45, 46, 17, 56, 51, 17, M.PLANK); box(45, 46, 18, 56, 46, 18, M.BEAM);
  doorX(57, 58, 48, 49, S(1), 6);                                                             // the great door, into the screens passage
  for (const y of [33, 37, 41]) doorX(57, 58, y, y, 13, 8); for (const y of [33, 43]) doorX(43, 44, y, y, 13, 8);
  doorY(48, 49, 52, 53, S(1), 5); doorY(53, 54, 52, 53, S(1), 5); doorY(55, 56, 52, 53, S(2), 5);                   // to the kitchen, the service passage, and from the stair onto the gallery
  flight(55, 62, S(1), 0, -1, 8, 2, M.TOWER);
  flight(45, 51, G, 0, 1, 7, 2, M.TOWER);                                                      // down from the kitchen to the undercroft
  box(44, 59, 10, 44, 61, 13, 0); set(44, 60, 10, M.FIRE); table(48, 58, 49, 61, 10); cask(51, 62, 10); cask(50, 62, 10); crate(51, 54, 10);   // kitchen
  box(46, 61, 18, 48, 62, 18, M.PLANK); box(47, 61, 19, 48, 62, 19, M.LINEN); box(46, 61, 19, 46, 62, 19, M.WHITE); box(47, 56, 17, 50, 59, 17, M.CLOTH); doorX(43, 44, 57, 57, 21, 3);   // solar

  // ---- chapel ----
  box(72, 49, S(1), 89, 60, 25, M.WHITEWASH); box(74, 51, S(1), 87, 58, 24, 0);
  doorX(72, 73, 54, 55, S(1), 6); for (const x of [76, 79, 82, 85]) doorY(x, x, 59, 60, 13, 8); doorX(88, 89, 54, 55, 14, 8);
  box(85, 51, 10, 87, 58, 10, M.WHITE); box(86, 54, 11, 86, 55, 12, M.WHITE); box(86, 54, 13, 86, 55, 13, M.GOLD);
  for (const x of [76, 78, 80, 82]) { box(x, 51, 10, x, 53, 10, M.PLANK); box(x, 56, 10, x, 58, 10, M.PLANK); }
  box(74, 54, 9, 84, 55, 9, M.CLOTH);
  pitched(72, 49, 89, 60, 26, false, M.SLATE, 2);
  box(72, 53, 26, 75, 56, 39, M.WHITEWASH); doorX(72, 75, 54, 55, 34, 4); doorY(73, 74, 53, 56, 34, 4); pyramid(72, 53, 75, 56, 40, M.SLATE);

  // ---- the ward itself: well, garden ----
  box(61, 39, 10, 63, 41, 10, M.STONE); set(62, 40, 10, M.WATER);
  box(60, 50, 9, 67, 60, 9, M.GRASS); ring(60, 50, 67, 60, 1, 10, 10, M.HEDGE); box(63, 50, 10, 64, 50, 10, 0); box(63, 60, 10, 64, 60, 10, 0);
  box(62, 52, 9, 62, 58, 9, M.TILLED); box(65, 52, 9, 65, 58, 9, M.TILLED);

  // ---- outer bailey: barracks, stables, smithy, storehouse, well ----
  box(27, 30, G, 33, 55, 16, M.STONE); box(28, 31, G, 32, 54, 16, 0); box(28, 31, 1, 32, 54, 1, M.SLAB); box(28, 31, 9, 32, 54, 9, M.PLANK); box(27, 30, 17, 33, 55, 17, M.PLANK);
  pitched(27, 30, 33, 55, 18, true, M.ROOF, 2);
  doorX(33, 33, 40, 41, G, 5); flight(28, 50, G, 0, -1, 8, 1);
  for (const y of [34, 47, 52]) doorX(33, 33, y, y, 5, 3); for (const y of [34, 40, 46, 52]) doorX(33, 33, y, y, 13, 3);
  table(30, 33, 31, 37, G); box(29, 33, G, 29, 37, G, M.PLANK); box(32, 33, G, 32, 37, G, M.PLANK); cask(28, 54, G); cask(29, 54, G); crate(32, 54, G);
  for (const y of [32, 35, 38, 45, 48, 51, 54]) { set(31, y, 10, M.LINEN); set(32, y, 10, M.WHITE); }
  // stables: open to the lane, stalls with hay, a loft floor over them
  box(98, 29, G, 104, 29, 9, M.PLASTER); box(98, 56, G, 104, 56, 9, M.PLASTER); for (let y = 29; y <= 56; y += 3) box(97, y, G, 97, y, 9, M.BEAM);
  box(97, 29, 10, 104, 56, 10, M.PLANK); pitched(97, 29, 104, 56, 11, true, M.ROOF);
  for (let y = 32; y <= 53; y += 3) { box(100, y, G, 104, y, 4, M.PLANK); set(104, y + 1, G, M.HAY); set(103, y + 1, G, M.HAY); }
  // smithy: a roof on posts, the forge and its chimney, the anvil
  for (const [x, y] of [[30, 78], [37, 78], [30, 85], [37, 85]]) box(x, y, G, x, y, 7, M.BEAM);
  box(29, 77, 8, 38, 86, 8, M.ROOF); box(30, 78, 9, 37, 85, 9, M.ROOF);
  box(31, 79, G, 32, 80, 3, M.STONE); box(31, 79, 4, 31, 79, 13, M.STONE); set(32, 80, 3, M.FIRE); set(32, 79, 3, M.FIRE); box(35, 82, G, 35, 82, 3, M.IRON); crate(36, 79, G);
  // storehouse
  box(90, 80, G, 100, 90, 9, M.PLASTER); box(91, 81, G, 99, 89, 8, 0); box(91, 81, 1, 99, 89, 1, M.SLAB); for (const [x, y] of [[90, 80], [100, 80], [90, 90], [100, 90]]) box(x, y, G, x, y, 9, M.BEAM);
  pitched(90, 80, 100, 90, 10, true, M.ROOF, 2); doorX(90, 90, 85, 86, G, 5);
  for (const y of [81, 83, 88]) { crate(99, y, G); cask(98, y, G); } for (const x of [92, 94, 96]) set(x, 81, G, M.HAY);
  // the bailey well, the training posts and the butts
  box(49, 89, G, 51, 91, G, M.STONE); set(50, 90, G, M.WATER);
  for (const x of [43, 47, 51]) box(x, 78, G, x, 78, 4, M.BEAM); for (const x of [44, 49, 54]) box(x, 82, G, x, 82, 4, M.HAY);
}
