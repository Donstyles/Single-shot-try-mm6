// The first concept map: a small castle, two timber houses, a desert quarter and a cliff.
const MAP = {
  W: 58, D: 54, H: 28, start: [21, 42, 2],
  lift: [0.88, 1, 1.13, 1.26, 1.38], band: z => Math.min(4, Math.max(0, Math.floor((z + 5) / 6))),   // each storey (six cells) is a step lighter than the one below
  level: z => z < 8 ? 'Ground' : z < 14 ? 'First floor' : z < 20 ? 'Second floor' : 'Rooftops',
  // what may grow on a grass tile: nothing on the high ground or the road, only small plants inside the castle
  grows: (x, y, z) => (z > 1 && z < 11) || (Math.abs(x - 21.5) < 2.5 && y > 30) ? 0 : x >= 11 && x <= 38 && y >= 5 && y <= 33 ? 1 : 2,
  props: put => {
    for (const [x, y, p] of [[26, 14, 50], [30, 24, 48], [31, 24, 49], [18, 21, 65], [27, 19, 67]]) put(x, y, 1, 'yard' + p);
    if (theme.plants.flower > 0) for (let x = 27; x <= 32; x++) for (let y = 51; y <= 52; y++) if (hash(x, y, 3) < 0.7) put(x, y, 1, 'flower');
  },
  settle: () => { const o = MAP.places.find(p => p[0] === 'Overhang'); for (let x = 0; x < 14; x++) if (standable(x, 41, 2) && solid(x, 41, 6)) { o[1] = x; break; } },
  places: [['The gate', 21, 39, 2, 1, 1], ['Courtyard', 24, 23, 2, 1, 0], ['Arcade', 28, 11, 2, 0, 0], ['Inner balcony', 30, 13, 8, 0, 0], ['Upper chamber', 29, 12, 14, 0, 0], ['Store room', 31, 21, 2, 0, 0], ['Gallery rooms', 31, 17, 8, 0, 0], ['Upper gallery', 28, 19, 14, 0, 0], ['High hall', 31, 21, 14, 0, 0], ['Gallery in the wall', 14, 18, 5, 0, 0], ['Wall-walk', 34, 14, 8, 0, 1], ['Tower top', 35, 29, 14, 0, 0],
  ['Recessed balcony', 23, 14, 8, 0, 1], ['Keep hall', 20, 14, 2, 0, 0], ['Stairs up the keep', 21, 19, 6, 1, 0], ['Keep roof', 21, 14, 15, 0, 0], ['Stairs to the terrace', 25, 14, 6, 1, 1], ['Timber house', 15, 43, 2, 0, 1], ['Desert quarter', 46, 47, 2, 1, 0], ['Roof terrace', 44, 42, 9, 0, 0], ['Overhang', 8, 41, 2, 0, 0], ['Crevice', 5, 47, 2, 1, 0]],
};
function buildMap() {
  box(0, 0, 0, W - 1, D - 1, 0, M.EARTH); box(0, 0, 1, W - 1, D - 1, 1, M.GRASS);
  // ---- moat, bridge and road ----
  box(8, 34, 1, 36, 36, 1, M.WATER);
  box(21, 33, 1, 22, 37, 1, M.PLANK);
  box(21, 38, 1, 22, D - 1, 1, M.DIRT); box(21, 27, 1, 22, 32, 1, M.DIRT);
  for (let y = 39; y < D; y++) { if (hash(20, y, 1) < 0.5) set(20, y, 1, M.DIRT); if (hash(23, y, 1) < 0.5) set(23, y, 1, M.DIRT); }

  // ---- castle: courtyard and curtain walls ----
  box(16, 10, 1, 33, 27, 1, M.SLAB);
  const crenel = (x, y, z, on) => { set(x, y, z, M.STONE); set(x, y, z + 1, M.STONE); if (on) set(x, y, z + 2, M.SLAB); };
  box(17, 8, G, 32, 9, 7, M.STONE); box(17, 8, 7, 32, 9, 7, M.SLAB); for (let x = 17; x <= 32; x++) crenel(x, 8, 8, x & 1);          // far wall, walk on the inner row
  box(34, 11, G, 35, 26, 7, M.STONE); box(34, 11, 7, 35, 26, 7, M.SLAB);                                                      // right wall
  box(17, 28, G, 32, 29, 7, M.STONE); box(17, 28, 7, 32, 29, 7, M.SLAB);                                                      // near wall
  for (let y = 11; y <= 26; y++) { const up = Math.max(0, y - 20); if (up) { box(34, y, 8, 35, y, 7 + up, M.STONE); set(34, y, 7 + up, M.SLAB); } crenel(35, y, 8 + up, y & 1); }   // the walk climbs to the near tower
  for (let x = 17; x <= 32; x++) { const up = Math.max(0, x - 26); if (up) { box(x, 28, 8, x, 29, 7 + up, M.STONE); set(x, 28, 7 + up, M.SLAB); } crenel(x, 29, 8 + up, x & 1); }
  // left wall: thicker and taller, with a gallery inside it
  box(13, 11, G, 15, 26, 9, M.STONE); box(13, 11, 9, 15, 26, 9, M.SLAB); for (let y = 11; y <= 26; y++) crenel(13, y, 10, y & 1);
  box(14, 12, 5, 14, 24, 8, 0);                                                         // the passage
  for (let y = 13; y <= 23; y += 2) { box(15, y, 6, 15, y, 8, 0); ARCH[I(15, y, 8)] = 12; }   // its windows on the courtyard
  box(15, 24, 5, 15, 24, 8, 0); ARCH[I(15, 24, 8)] = 12;                                 // its door
  for (let i = 0; i < 3; i++) { box(16, 26 - i, G, 16, 26 - i, 2 + i, M.STONE); set(16, 26 - i, 2 + i, M.SLAB); }   // steps up to it

  // ---- towers ----
  const tower = (x0, y0, gaps) => {
    box(x0, y0, G, x0 + 4, y0 + 4, 13, M.TOWER); box(x0, y0, 13, x0 + 4, y0 + 4, 13, M.SLAB); box(x0, y0, 7, x0 + 4, y0 + 4, 7, M.SLAB);
    for (let i = 0; i < 5; i++) for (const [x, y] of [[x0 + i, y0], [x0 + i, y0 + 4], [x0, y0 + i], [x0 + 4, y0 + i]]) if (!gaps.some(g => g[0] === x && g[1] === y)) { set(x, y, 14, M.TOWER); set(x, y, 15, M.TOWER); if ((x + y) & 1) set(x, y, 16, M.SLAB); }
    for (const [x, y, z] of [[x0 + 4, y0 + 2, 4], [x0 + 2, y0 + 4, 4], [x0 + 4, y0 + 2, 10], [x0 + 2, y0 + 4, 10]]) { SLIT[I(x, y, z)] |= (x === x0 + 4 ? 2 : 1); SLIT[I(x, y, z + 1)] |= (x === x0 + 4 ? 2 : 1); }
  };
  tower(12, 6, []); tower(33, 6, []); tower(12, 27, []); tower(33, 27, [[34, 27], [33, 28]]);
  // the wall-walk passes through three of them
  box(14, 9, 8, 16, 9, 11, 0); box(14, 10, 9, 14, 10, 12, 0); ARCH[I(16, 9, 11)] = 12;        // far tower: in from the far wall, a step up to the left wall
  box(33, 9, 8, 34, 9, 11, 0); box(34, 10, 8, 34, 10, 11, 0); ARCH[I(34, 10, 11)] = 3;        // right tower
  box(14, 28, 8, 16, 28, 11, 0); box(14, 27, 9, 14, 27, 12, 0); ARCH[I(16, 28, 11)] = 12;     // left tower

  // ---- gatehouse ----
  box(19, 27, G, 24, 31, 12, M.TOWER); box(19, 27, 12, 24, 31, 12, M.SLAB); box(19, 27, 7, 24, 31, 7, M.SLAB);
  for (let x = 19; x <= 24; x++) for (let y = 27; y <= 31; y++) if (x === 19 || x === 24 || y === 27 || y === 31) { set(x, y, 13, M.TOWER); set(x, y, 14, M.TOWER); if ((x + y) & 1) set(x, y, 15, M.SLAB); }
  box(21, 27, G, 22, 31, 6, 0); ARCH[I(21, 31, 6)] = 1; ARCH[I(22, 31, 6)] = 2;            // the gate passage
  box(19, 28, 8, 24, 28, 11, 0); ARCH[I(24, 28, 11)] = 12;                                // the wall-walk crosses above it
  for (const x of [20, 23]) for (const z of [4, 5, 9, 10]) SLIT[I(x, 31, z)] |= 1;

  // ---- keep ----
  box(17, 11, G, 24, 17, 14, M.KEEP); box(17, 11, 14, 24, 17, 14, M.SLAB); box(17, 11, 7, 24, 17, 7, M.SLAB);
  for (let x = 17; x <= 24; x++) for (let y = 11; y <= 17; y++) if (x === 17 || x === 24 || y === 11 || y === 17) { set(x, y, 15, M.KEEP); set(x, y, 16, M.KEEP); if ((x + y) & 1) set(x, y, 17, M.SLAB); }
  box(18, 12, G, 22, 16, 6, 0); box(18, 12, 7, 22, 16, 7, M.PLANK); box(18, 12, 8, 22, 16, 12, 0); box(18, 12, 1, 22, 16, 1, M.PLANK);   // hall, floor, upper room
  box(20, 17, G, 20, 17, 5, 0); ARCH[I(20, 17, 5)] = 3;                                   // door: two blocks high
  box(20, 11, 8, 20, 11, 11, 0); set(20, 10, 7, M.SLAB); set(20, 10, 6, M.STONE);          // upper door and the flying bridge to the wall-walk
  box(23, 13, 8, 23, 15, 12, 0); box(24, 13, 10, 24, 15, 12, 0); box(24, 13, 9, 24, 15, 9, M.SLAB); ARCH[I(24, 13, 12)] = 4; ARCH[I(24, 15, 12)] = 8;   // the balcony, set into the wall behind its parapet
  for (const y of [12, 16]) for (const z of [3, 4, 9, 10]) SLIT[I(24, y, z)] |= 2;
  for (const x of [18, 22]) for (const z of [9, 10]) SLIT[I(x, 17, z)] |= 1;

  // ---- stairs up the keep: an outer flight on piers with an arch before the door, then steps let into the wall, up to the roof ----
  for (let i = 0; i < 6; i++) { const x = 24 - i, top = 2 + i; if (x !== 20) box(x, 19, G, x, 19, top, M.STONE); set(x, 19, top, M.SLAB); }
  ARCH[I(20, 19, 5)] = 3; box(17, 19, G, 18, 19, 7, M.STONE); box(17, 19, 7, 18, 19, 7, M.SLAB);
  for (let i = 0; i < 7; i++) { set(17 + i, 18, 8 + i, M.SLAB); set(17 + i, 18, 7 + i, M.STONE); }
  for (const z of [15, 16, 17]) set(23, 17, z, 0);
  // ---- stairs along the keep's side up to the hall of the north range ----
  for (let i = 0; i < 6; i++) { box(25, 17 - i, G, 25, 17 - i, 2 + i, M.STONE); set(25, 17 - i, 2 + i, M.SLAB); }

  // ---- north range: an arcade on the courtyard, a hall with an inner balcony above it, a chamber above that ----
  box(26, 10, 7, 32, 14, 7, M.SLAB); for (const x of [26, 29, 32]) set(x, 14, 6, M.STONE);                 // first floor, carried out one tile as a balcony on corbels
  for (const x of [26, 28, 30, 32]) box(x, 13, G, x, 13, 6, M.STONE); for (const x of [27, 29, 31]) ARCH[I(x, 13, 6)] = 3;   // the arcade
  for (let x = 26; x <= 32; x++) if (x !== 28) { set(x, 14, 8, M.STONE); set(x, 14, 9, M.SLAB); }             // balcony parapet, with a gap where the east gallery joins
  for (const x of [26, 29, 32]) box(x, 13, 8, x, 13, 12, M.STONE);                                          // posts of the open hall
  box(32, 10, 8, 32, 12, 12, M.STONE); box(26, 8, 10, 32, 8, 12, M.STONE); for (const x of [28, 30]) for (const z of [10, 11]) SLIT[I(x, 8, z)] |= 4;   // end wall; the wall-walk behind is closed in
  box(26, 8, 13, 32, 13, 13, M.SLAB);                                                                       // second floor
  for (let i = 0; i < 6; i++) { box(26 + i, 10, 8, 26 + i, 10, 8 + i, M.STONE); set(26 + i, 10, 8 + i, M.SLAB); } box(26, 10, 13, 30, 10, 13, 0);   // stair up through it
  box(26, 8, 14, 32, 13, 18, M.KEEP); box(27, 9, 14, 31, 12, 18, 0); for (const x of [28, 30]) { box(x, 13, 15, x, 13, 17, 0); ARCH[I(x, 13, 17)] = 3; }   // the chamber and its windows
  box(26, 8, 19, 32, 13, 19, M.SLAB); for (let x = 26; x <= 32; x++) for (let y = 8; y <= 13; y++) if (x === 26 || x === 32 || y === 8 || y === 13) { set(x, y, 20, M.KEEP); set(x, y, 21, M.KEEP); if ((x + y) & 1) set(x, y, 22, M.SLAB); }

  // ---- east range: three store rooms, rooms above them behind a gallery, a hall above those behind an upper gallery ----
  box(28, 15, G, 33, 27, 18, M.STONE);                                                                      // the block, then hollowed storey by storey
  for (const [y0, y1] of [[16, 18], [20, 22], [24, 26]]) { box(29, y0, G, 33, y1, 6, 0); box(29, y0, 1, 33, y1, 1, M.DIRT); }   // store rooms
  for (const y of [17, 21, 25]) { box(28, y, G, 28, y, 5, 0); ARCH[I(28, y, 5)] = 192; }                     // their doors on the courtyard
  box(27, 15, 7, 33, 27, 7, M.SLAB); for (const y of [15, 19, 23, 27]) set(27, y, 6, M.STONE);               // first floor and the gallery carried on corbels
  for (let y = 15; y <= 27; y++) { set(27, y, 8, M.STONE); set(27, y, 9, M.SLAB); }                          // gallery parapet
  box(28, 15, 8, 28, 27, 12, 0);                                                                            // the gallery itself
  for (const [y0, y1] of [[16, 18], [20, 22], [24, 26]]) box(30, y0, 8, 32, y1, 12, 0);                      // rooms
  for (const y of [17, 20]) { box(29, y, 8, 29, y, 11, 0); ARCH[I(29, y, 11)] = 192; } box(31, 23, 8, 31, 23, 11, 0);   // their doors on the gallery; the end room opens off the middle one
  box(33, 17, 8, 33, 17, 11, 0); ARCH[I(33, 17, 11)] = 12; for (const y of [21, 25]) { box(33, y, 9, 33, y, 11, 0); ARCH[I(33, y, 11)] = 12; }   // a door to the wall-walk, and windows over it
  box(27, 15, 13, 33, 27, 13, M.SLAB); for (let y = 15; y <= 27; y++) { set(27, y, 14, M.STONE); set(27, y, 15, M.SLAB); }   // second floor, upper gallery and its parapet
  for (let i = 0; i < 6; i++) { box(28, 21 + i, 8, 28, 21 + i, 8 + i, M.STONE); set(28, 21 + i, 8 + i, M.SLAB); } box(28, 21, 13, 28, 25, 13, 0);   // stair up the end of the gallery; its head opens into the hall
  box(28, 15, 14, 28, 27, 18, 0); box(30, 16, 14, 32, 26, 18, 0);                                            // upper gallery, and the hall
  for (const y of [18, 26]) { box(29, y, 14, 29, y, 17, 0); ARCH[I(29, y, 17)] = 192; }
  for (const y of [17, 20, 23]) { box(33, y, 15, 33, y, 17, 0); ARCH[I(33, y, 17)] = 12; }
  box(28, 15, 19, 33, 27, 19, M.SLAB); for (let x = 28; x <= 33; x++) for (let y = 15; y <= 27; y++) if (x === 28 || x === 33 || y === 15 || y === 27) { set(x, y, 20, M.STONE); set(x, y, 21, M.STONE); if ((x + y) & 1) set(x, y, 22, M.SLAB); }
  box(28, 15, 14, 28, 15, 18, 0); box(28, 15, 8, 28, 15, 12, 0); set(28, 14, 8, 0); set(28, 14, 9, 0);       // the galleries open at the north end onto the balcony

  // ---- timber houses: stone footing, plaster between posts, a pitched roof with eaves ----
  const house = (x0, y0, x1, y1, top, ridgeAlongX, roof) => {
    box(x0, y0, G, x1, y1, top, M.PLASTER); box(x0, y0, G, x1, y1, G + 1, M.STONE); box(x0, y0, top, x1, y1, top, M.BEAM);
    for (const [x, y] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]) box(x, y, G, x, y, top, M.BEAM);
    box(x0 + 1, y0 + 1, G, x1 - 1, y1 - 1, top + 12, 0); box(x0 + 1, y0 + 1, 1, x1 - 1, y1 - 1, 1, M.PLANK);
    const span = ridgeAlongX ? y1 - y0 + 3 : x1 - x0 + 3;
    for (let i = 0; i < span; i++) {
      const rise = Math.min(i, span - 1 - i), z = top + 1 + rise * 2;
      if (ridgeAlongX) { box(x0 - 1, y0 - 1 + i, z, x1 + 1, y0 - 1 + i, z + 1, roof); if (i > 0 && i < span - 1) for (const x of [x0, x1]) box(x, y0 - 1 + i, top + 1, x, y0 - 1 + i, z - 1, M.PLASTER); }
      else { box(x0 - 1 + i, y0 - 1, z, x0 - 1 + i, y1 + 1, z + 1, roof); if (i > 0 && i < span - 1) for (const y of [y0, y1]) box(x0 - 1 + i, y, top + 1, x0 - 1 + i, y, z - 1, M.PLASTER); }
    }
  };
  house(12, 40, 17, 45, 8, false, M.ROOF);
  box(17, 43, G, 17, 43, 5, 0); set(17, 43, 6, M.BEAM); box(17, 41, 5, 17, 41, 6, 0); box(13, 45, 5, 13, 45, 6, 0); box(15, 45, 5, 15, 45, 6, 0);
  box(12, 44, G, 12, 44, 18, M.STONE);                                                     // chimney
  house(26, 41, 33, 46, 10, true, M.SLATE);
  box(27, 42, 6, 32, 45, 6, M.PLANK); box(26, 41, 6, 33, 46, 6, M.BEAM); box(27, 42, 6, 32, 45, 6, M.PLANK);   // upper floor on a beam course
  box(28, 46, G, 28, 46, 5, 0); box(31, 46, 4, 31, 46, 5, 0); for (const x of [27, 30, 32]) box(x, 46, 8, x, 46, 9, 0);
  for (const y of [43, 45]) box(33, y, 4, 33, y, 5, 0); for (const y of [42, 44]) box(33, y, 8, 33, y, 9, 0);
  box(23, 47, 1, 28, 48, 1, M.DIRT);
  for (let x = 26; x <= 33; x++) for (let y = 50; y <= 53; y++) if ((x === 26 || x === 33 || y === 50 || y === 53) && !(y === 50 && x === 29)) set(x, y, G, M.HEDGE);

  // ---- the desert quarter: flat roofs behind low parapets, stacked cubes, a roof terrace reached by outside steps, a dome, a slender tower ----
  box(38, 38, 1, W - 1, D - 1, 1, M.DIRT);
  const cube = (x0, y0, x1, y1, bottom, top, m, horns) => {
    box(x0, y0, bottom, x1, y1, top, m); if (x1 - x0 > 1) { box(x0 + 1, y0 + 1, bottom, x1 - 1, y1 - 1, top - 1, 0); if (bottom === G) box(x0 + 1, y0 + 1, 1, x1 - 1, y1 - 1, 1, M.PLANK); }
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) if (x === x0 || x === x1 || y === y0 || y === y1) set(x, y, top + 1, m);
    if (horns) for (const [x, y] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]) set(x, y, top + 2, m);
  };
  cube(40, 40, 45, 44, G, 8, M.ADOBE, true);
  box(42, 44, G, 42, 44, 5, 0); ARCH[I(42, 44, 5)] = 3; box(44, 44, 5, 44, 44, 6, 0); ARCH[I(44, 44, 6)] = 3; for (const y of [41, 43]) { box(45, y, 5, 45, y, 6, 0); ARCH[I(45, y, 6)] = 12; }
  box(41, 45, 6, 43, 45, 6, M.CLOTH);                                                      // an awning over the door
  box(40, 40, 9, 42, 42, 12, M.ADOBE); for (const [x, y] of [[40, 40], [42, 40], [40, 42], [42, 42]]) set(x, y, 13, M.ADOBE);   // an upper room set back on the roof
  box(41, 42, 9, 41, 42, 11, 0); box(41, 41, 9, 41, 41, 11, 0); ARCH[I(41, 42, 11)] = 3; SLIT[I(42, 41, 10)] |= 2; SLIT[I(42, 41, 11)] |= 2;
  cube(46, 41, 48, 44, G, 5, M.WHITE, false);
  box(48, 42, 3, 48, 42, 4, 0); ARCH[I(48, 42, 4)] = 12; box(47, 44, 3, 47, 44, 4, 0); ARCH[I(47, 44, 4)] = 3;
  for (let i = 0; i < 3; i++) box(49 - i, 45, G, 49 - i, 45, 2 + i, M.WHITE);                // outside steps to the lower roof
  set(47, 44, 6, 0); set(47, 44, 4, M.WHITE); set(47, 44, 3, M.WHITE); ARCH[I(47, 44, 4)] = 0; set(46, 42, 7, M.WHITE); set(45, 42, 9, 0);   // and on up to the high roof
  cube(40, 48, 44, 52, G, 7, M.WHITE, false);
  box(44, 50, G, 44, 50, 5, 0); ARCH[I(44, 50, 5)] = 12; for (const x of [41, 43]) { box(x, 52, 4, x, 52, 5, 0); ARCH[I(x, 52, 5)] = 3; }
  box(41, 49, 8, 43, 51, 9, M.DOME); for (const [x, y] of [[42, 50], [41, 50], [43, 50], [42, 49], [42, 51]]) set(x, y, 10, M.DOME); set(42, 50, 11, M.DOME); set(42, 50, 12, M.SLAB);
  box(50, 49, G, 51, 50, 15, M.ADOBE); box(49, 48, 12, 52, 51, 12, M.WHITE); box(50, 49, 13, 51, 50, 15, M.WHITE); box(50, 49, 16, 51, 50, 17, M.DOME); set(50, 49, 18, M.DOME);
  for (const z of [5, 6, 9, 10, 14]) { SLIT[I(51, 49, z)] |= 2; SLIT[I(50, 50, z)] |= 1; }
  for (let y = 39; y <= 53; y++) if (y < 46 || y > 47) { set(55, y, G, M.ADOBE); set(55, y, G + 1, M.ADOBE); if (y & 1) set(55, y, G + 2, M.ADOBE); }

  // ---- cliff: two benches of rock, an overhang on the low one, a cleft cut through both ----
  const edge = y => y < 38 ? (y - 36) * 3 : 5 + Math.floor(hash(0, y >> 1, 9) * 3);
  for (let y = 36; y < D; y++) { const e = edge(y); for (let x = 0; x <= e; x++) { const top = (x <= e - 3 - Math.floor(hash(x >> 1, y >> 1, 4) * 2) ? 14 : 9) - (hash(x, y, 6) < 0.2 ? 1 : 0); box(x, y, G, x, y, top, M.ROCK); if (top > 11 && hash(x, y, 5) < 0.5) set(x, y, top, M.GRASS); } }
  for (let y = 39; y <= 43; y++) { const e = edge(y); box(e + 1, y, 6, e + 1, y, 9, M.ROCK); if (y > 39 && y < 43) box(e + 2, y, 8, e + 2, y, 9, M.ROCK); }   // the lip leans out over the path
  box(2, 47, G, 9, 47, 16, 0); box(1, 46, G, 3, 48, 16, 0);                                 // the cleft and the hollow at its end
  box(5, 47, 7, 5, 47, 9, M.ROCK); box(7, 47, 8, 7, 47, 9, M.ROCK); box(4, 47, 12, 4, 47, 13, M.ROCK);   // stones wedged across it
  box(0, 46, 1, 10, 48, 1, M.DIRT);
}
