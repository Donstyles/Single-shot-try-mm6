// The block world: the grid, its colours and plants, walking and sight, the turning view, the cutaway and the drawing.
// Everything a map says and everything the game keeps is in the map's own coordinates. Only the picture turns.
const World = (() => {
const SPR_B64 = '__SPR__', TILES_URL = '__TILES__', TABLES = __TABLES__;
const $ = id => document.getElementById(id);
const hash = (x, y, z) => { let h = (x * 374761393 + y * 668265263 + z * 2147483647) >>> 0; h = ((h ^ (h >>> 13)) * 1274126177) >>> 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

// ================= the block grid =================
// x runs down-right on screen, y down-left, z up. One cell is a tile 32 wide and 8 high; a full block is two cells.
// W, D, V, SLIT, ARCH, PROP and PROPZ are the grid as the view sees it. While the view is unturned they are the map's own
// arrays (cW, cD, cV ...); turned, they are copies. Maps are built unturned, so a map's builder writes straight into its own grid.
let MAP = null, W = 1, D = 1, H = 1, N = 1, cW = 1, cD = 1;
let V, SLIT, ARCH, PROP, PROPZ, cV, cSLIT, cARCH, cPROP, cPROPZ;
// SLIT marks arrow slits on a block's faces, ARCH the rounded corners of an opening's faces. Faces go +y, +x, -y, -x:
// one bit each in SLIT, a left and a right corner bit each in ARCH. Only the +y and +x faces are ever in view.
const I = (x, y, z) => (z * D + y) * W + x;
const inb = (x, y, z) => x >= 0 && y >= 0 && z >= 0 && x < W && y < D && z < H;
const get = (x, y, z) => inb(x, y, z) ? V[I(x, y, z)] : 0;
const set = (x, y, z, m) => { if (inb(x, y, z)) V[I(x, y, z)] = m; };
const box = (x0, y0, z0, x1, y1, z1, m) => { for (let z = z0; z <= z1; z++) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, z, m); };
const solid = (x, y, z) => get(x, y, z) !== 0;
// Materials: the pack tiles each may use, its own recolour, and the class a colour set repaints it by.
const M = {}, MAT = [null];
const mat = (name, cls, t, spec, vary) => { M[name] = MAT.length; MAT.push({ cls, t, spec, vary }); };
mat('GRASS', 'ground', [40]); mat('EARTH', 'soil', [17, 18, 21]); mat('DIRT', 'path', [0, 1, 2, 4, 5, 6, 8, 9, 10]);
mat('STONE', 'masonry', [61], null, 1); mat('SLAB', 'masonry', [63]); mat('ROCK', 'rock', [11, 12, 13, 14, 15, 16], null, 2); mat('PLANK', 'wood', [25]);
mat('ROOF', 'roof', [25], { h: 8, sa: 0.62, l: 1.02 }); mat('WATER', 'water', [104, 105, 106, 107, 108, 109, 110, 111, 112, 113]); mat('HEDGE', 'plant', [27, 28]);
mat('KEEP', 'masonry', [61], { h: 225, sa: 0.12, l: 0.9 }, 1); mat('SLATE', 'roof2', [63], { h: 222, sa: 0.3, l: 0.62 }); mat('PLASTER', 'plaster', [63], { h: 42, sa: 0.3, l: 1.5 });
mat('BEAM', 'wood', [25], { l: 0.62 }); mat('TOWER', 'masonry', [61], { h: 40, sa: 0.1, l: 1.02 }, 1);
mat('ADOBE', 'adobe', [63], { h: 34, sa: 0.42, l: 1.34 }); mat('WHITE', 'white', [63], { h: 45, sa: 0.16, l: 1.72 }); mat('DOME', 'dome', [63], { h: 176, sa: 0.5, l: 1.05 }); mat('CLOTH', 'cloth', [25], { h: 352, sa: 0.6, l: 1.0 });
mat('FIRE', 'fire', [104], { h: 24, sa: 1, l: 1.04 }); mat('LINEN', 'cloth2', [25], { h: 215, sa: 0.42, l: 1.0 }); mat('GOLD', 'gold', [63], { h: 46, sa: 0.72, l: 1.22 }); mat('HAY', 'hay', [40], { h: 47, sa: 0.62, l: 1.22 });
mat('IRON', 'iron', [63], { sa: 0.05, l: 0.46 }); mat('TILLED', 'soil', [26]); mat('WHITEWASH', 'plaster', [63], { h: 40, sa: 0.14, l: 1.62 });
mat('DARK', 'rock', [11, 12, 13, 14, 15, 16], { sa: 0.25, l: 0.2 }, 2); mat('SAND', 'path', [0, 1, 2, 4, 5, 6, 8, 9, 10], { h: 44, sa: 0.5, l: 1.5 }); mat('SNOW', 'white', [40], { h: 210, sa: 0.08, l: 2.2 }); mat('MOSS', 'masonry', [61], { h: 110, sa: 0.3, l: 0.8 }, 1); mat('BONE', 'white', [63], { h: 48, sa: 0.2, l: 1.5 }); mat('ASH', 'rock', [11, 12, 13, 14, 15, 16], { h: 12, sa: 0.3, l: 0.5 }, 2);
mat('DOOR', 'door', [25], { h: 30, sa: 0.62, l: 1.9 }); mat('BAND', 'door', [63], { h: 215, sa: 0.12, l: 1.5 });   // a door's planks and its iron bands: of no class a colour set repaints, so they read alike in every dungeon
const G = 2; // the first cell above the ground

// every arch gets its twin on the far face of the same opening (left and right swap when seen from behind)
function archTwins() {
  for (let z = 0; z < H; z++) for (let y = 0; y < D; y++) for (let x = 0; x < W; x++) { const a = ARCH[I(x, y, z)]; if (!a) continue;
    if (a & 3) { let yb = y; while (yb > 0 && !solid(x, yb - 1, z) && solid(x, yb - 1, z + 1)) yb--; ARCH[I(x, yb, z)] |= (a & 1 ? 32 : 0) | (a & 2 ? 16 : 0); }
    if (a & 12) { let xb = x; while (xb > 0 && !solid(xb - 1, y, z) && solid(xb - 1, y, z + 1)) xb--; ARCH[I(xb, y, z)] |= (a & 4 ? 128 : 0) | (a & 8 ? 64 : 0); } }
}
// ================= turning the view =================
// The renderer always looks from the +x, +y corner, so a quarter turn of the view is a quarter turn of a copy of the grid.
let ROT = 0;
const toView = (x, y) => ROT === 0 ? [x, y] : ROT === 1 ? [y, cW - 1 - x] : ROT === 2 ? [cW - 1 - x, cD - 1 - y] : [cD - 1 - y, x];
const fromView = (x, y) => ROT === 0 ? [x, y] : ROT === 1 ? [cW - 1 - y, x] : ROT === 2 ? [cW - 1 - x, cD - 1 - y] : [y, cD - 1 - x];
const toViewDir = (dx, dy) => ROT === 0 ? [dx, dy] : ROT === 1 ? [dy, -dx] : ROT === 2 ? [-dx, -dy] : [-dy, dx];
const fromViewDir = (dx, dy) => ROT === 0 ? [dx, dy] : ROT === 1 ? [-dy, dx] : ROT === 2 ? [-dx, -dy] : [dy, -dx];
function setRot(r) {
  ROT = r & 3;
  if (!ROT) { W = cW; D = cD; V = cV; SLIT = cSLIT; ARCH = cARCH; PROP = cPROP; PROPZ = cPROPZ; STAIR = cSTAIR; }
  else {
    W = ROT & 1 ? cD : cW; D = ROT & 1 ? cW : cD; V = new Uint8Array(N); SLIT = new Uint8Array(N); ARCH = new Uint8Array(N); STAIR = new Uint8Array(N); PROP = new Uint8Array(W * D); PROPZ = new Int16Array(W * D);
    for (let y = 0; y < cD; y++) for (let x = 0; x < cW; x++) { const [vx, vy] = toView(x, y), c = y * cW + x, v = vy * W + vx; PROP[v] = cPROP[c]; PROPZ[v] = cPROPZ[c];
      for (let z = 0, i = c, j = v; z < H; z++, i += cW * cD, j += W * D) { if (!cV[i] && !cARCH[i]) continue; V[j] = cV[i]; STAIR[j] = cSTAIR[i]; const sl = cSLIT[i]; if (sl) SLIT[j] = ((sl << ROT) | (sl >> (4 - ROT))) & 15; const a = cARCH[i]; if (a) ARCH[j] = ((a << 2 * ROT) | (a >> (8 - 2 * ROT))) & 255; } }
  }
  LIGHT.fill(255); ROOFED.fill(255); cutReset(); prepare(); cam.snap = true;
}
function turnView(times) { if (EXT.canTurn && !EXT.canTurn()) return; setRot(ROT + times); if (EXT.onTurn) EXT.onTurn(); }

// ================= light =================
// The pack's blocks are painted lit from the left. An air cell is deep indoors (2) if it is roofed and so are the cells in
// front of it; in shade (1) if it is roofed at an edge, or a ray toward the left and up meets a block; open (0) otherwise.
// A face takes the light of the air in front of it.
let LIGHT, ROOFED;
function roofed(x, y, z) { if (!inb(x, y, z)) return 0; const i = I(x, y, z); if (ROOFED[i] !== 255) return ROOFED[i]; let v = 0; for (let zz = z + 1; zz < H; zz++) if (V[I(x, y, zz)] && V[I(x, y, zz)] !== M.WATER) { v = 1; break; } return ROOFED[i] = v; }
function light(x, y, z) {
  if (!inb(x, y, z)) return 0; const i = I(x, y, z); if (LIGHT[i] !== 255) return LIGHT[i];
  let v = 0;
  if (roofed(x, y, z)) v = (solid(x + 1, y, z) || roofed(x + 1, y, z)) && (solid(x, y + 1, z) || roofed(x, y + 1, z)) ? 2 : 1;
  else for (let k = 1; k <= 8; k++) { const zz = z + k * 2; if (zz >= H) break; if (solid(x - k, y + k, zz) || solid(x - k, y + k, zz - 1)) { v = 1; break; } }
  return LIGHT[i] = v;
}

// ================= colour =================
function recolor(c, spec) {
  if (!spec) return c; let [r, g, b] = c;
  if (spec.h != null || spec.s != null || spec.sa != null || spec.l != null) {
    r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, s = 0, l = (mx + mn) / 2;
    if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; }
    if (spec.h != null) h = spec.h / 360; if (spec.sa != null) s = spec.sa; if (spec.s != null) s = Math.min(1, s * spec.s); if (spec.l != null) l = Math.min(0.97, l * spec.l);
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q, f = t => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 0.5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
    r = f(h + 1 / 3) * 255; g = f(h) * 255; b = f(h - 1 / 3) * 255;
  }
  if (spec.mix) { const k = spec.k; r = r * (1 - k) + spec.mix[0] * k; g = g * (1 - k) + spec.mix[1] * k; b = b * (1 - k) + spec.mix[2] * k; }
  return [r, g, b];
}
// A colour set repaints each class of material; `top` and `side` may differ, `cover` settles on open tops (snow, ash),
// `amb` tints everything, `glow` names classes that ignore shade. `plants` says what grows and how thickly.
const SNOW = { mix: [236, 242, 250], k: 0.86 }, ASH = { mix: [70, 62, 66], k: 0.5 };
const THEMES = [
  { name: 'Meadow', bg: '#0d1016', cls: {}, plants: { flower: 0.05, tuft: 0.04, bush: 0.03, rock: 0.012, log: 0.006, tree: 0.03 }, trees: ['round', 'round2', 'pine'], hue: [null] },
  { name: 'Autumn', bg: '#14100c', amb: [1.04, 0.98, 0.9], grass: { h: 64, s: 0.75, l: 0.98 }, cls: { ground: { top: { h: 70, s: 0.72, l: 0.96 } }, plant: { h: 30, s: 1.1 } }, plants: { flower: 0.02, tuft: 0.05, bush: 0.035, rock: 0.012, log: 0.012, tree: 0.04 }, trees: ['round', 'round2', 'round'], hue: [{ h: 28, s: 1.25, l: 1.05 }, { h: 8, s: 1.2 }, { h: 44, s: 1.3, l: 1.1 }, { h: 18, s: 1.2 }] },
  { name: 'Snow', bg: '#0e131c', amb: [0.96, 1, 1.08], grass: { mix: [226, 234, 244], k: 0.78 }, shades: [[0.74, 0.8, 1.0], [0.5, 0.54, 0.74]], cover: SNOW, coverOn: ['ground', 'soil', 'path', 'masonry', 'rock', 'roof', 'roof2', 'adobe', 'white', 'dome', 'plant', 'wood', 'cloth'],
    cls: { ground: { side: { sa: 0.12, l: 0.9 } }, masonry: { s: 0.6, l: 1.05 }, rock: { sa: 0.1, l: 1.05 }, water: { h: 200, s: 0.4, l: 1.16 }, plant: { h: 150, s: 0.5, l: 0.8 } },
    plants: { flower: 0, tuft: 0.01, bush: 0.02, rock: 0.015, log: 0.008, tree: 0.04 }, trees: ['pine'], hue: [{ h: 150, s: 0.5, l: 0.85 }], snowy: 1 },
  { name: 'Swamp', bg: '#0b100c', amb: [0.9, 0.98, 0.86], cls: { ground: { top: { h: 86, s: 0.6, l: 0.74 }, side: { l: 0.6 } }, soil: { l: 0.6 }, path: { h: 40, s: 0.6, l: 0.66 }, water: { h: 92, sa: 0.42, l: 0.5 }, masonry: { h: 100, sa: 0.1, l: 0.8 }, rock: { h: 70, sa: 0.18, l: 0.7 }, plant: { h: 100, s: 0.75, l: 0.72 }, plaster: { l: 0.82 }, roof: { l: 0.75 }, roof2: { h: 150, l: 0.8 } },
    plants: { flower: 0.01, tuft: 0.09, bush: 0.05, rock: 0.008, log: 0.02, tree: 0.035, reed: 0.07 }, trees: ['round2', 'willow'], hue: [{ h: 96, s: 0.7, l: 0.7 }, { h: 76, s: 0.6, l: 0.75 }] },
  { name: 'Sandstone', bg: '#15110b', amb: [1.04, 1, 0.94], cls: { masonry: { h: 37, sa: 0.36, l: 1.2 }, rock: { h: 28, sa: 0.42, l: 1.08 }, ground: { top: { h: 66, s: 0.7, l: 1.06 } }, roof2: { h: 16, sa: 0.5, l: 1.25 }, plant: { h: 82, s: 0.8 } },
    plants: { flower: 0.03, tuft: 0.04, bush: 0.025, rock: 0.015, log: 0.004, tree: 0.03 }, trees: ['palm', 'round', 'round2'], hue: [{ h: 84, s: 0.8 }] },
  { name: 'Desert', bg: '#17120a', amb: [1.06, 1.0, 0.9], grass: { h: 52, sa: 0.42, l: 1.25 }, cls: { ground: { top: { h: 42, sa: 0.5, l: 1.92 }, side: { h: 34, sa: 0.42, l: 1.5 } }, soil: { h: 34, sa: 0.42, l: 1.5 }, path: { h: 36, sa: 0.38, l: 1.42 }, masonry: { h: 38, sa: 0.34, l: 1.24 }, rock: { h: 20, sa: 0.5, l: 1.1 }, water: { h: 176, s: 1.1, l: 0.95 }, plant: { h: 70, s: 0.55, l: 0.95 }, plaster: { l: 1.05 }, roof2: { h: 16, sa: 0.5, l: 1.25 } },
    plants: { flower: 0.004, tuft: 0.02, bush: 0.012, rock: 0.03, log: 0.003, tree: 0.03 }, trees: ['palm'], hue: [{ h: 62, s: 0.5, l: 0.95 }, { h: 40, s: 0.5, l: 0.9 }] },
  { name: 'Cavern', bg: '#050507', amb: [0.74, 0.76, 0.92], shades: [[0.66, 0.68, 0.86], [0.4, 0.42, 0.6]], cls: { ground: { top: { h: 250, sa: 0.12, l: 0.92 }, side: { h: 250, sa: 0.1, l: 0.8 } }, soil: { h: 250, sa: 0.1, l: 0.8 }, path: { h: 30, sa: 0.12, l: 0.8 }, rock: { h: 250, sa: 0.12, l: 0.8 }, water: { h: 182, s: 1.2, l: 0.7 }, plant: { h: 280, s: 0.6, l: 0.7 }, masonry: { l: 0.9 } }, glow: ['water'],
    plants: { flower: 0, tuft: 0.02, bush: 0.035, rock: 0.05, log: 0, tree: 0 }, trees: [], hue: [{ h: 280, s: 0.6, l: 0.7 }] },
  { name: 'Lava hell', bg: '#120606', amb: [1.12, 0.9, 0.84], grass: { h: 14, sa: 0.3, l: 0.5 }, shades: [[0.78, 0.62, 0.64], [0.56, 0.36, 0.38]], cls: { ground: { top: { h: 4, sa: 0.22, l: 0.42 }, side: { h: 8, sa: 0.5, l: 0.5 } }, soil: { h: 8, sa: 0.5, l: 0.5 }, path: { h: 16, sa: 0.5, l: 0.6 }, rock: { h: 6, sa: 0.34, l: 0.62 }, water: { h: 24, sa: 1, l: 1.04 }, masonry: { h: 340, sa: 0.12, l: 0.82 }, plaster: { h: 10, sa: 0.2, l: 0.6 }, roof: { l: 0.6 }, roof2: { h: 300, l: 0.6 }, plant: { h: 20, sa: 0.2, l: 0.4 }, adobe: { h: 12, l: 0.6 }, white: { h: 12, sa: 0.12, l: 0.58 }, dome: { h: 8, sa: 0.7, l: 0.7 }, wood: { l: 0.55 } }, glow: ['water'],
    plants: { flower: 0, tuft: 0.006, bush: 0.02, rock: 0.05, log: 0.015, tree: 0 }, trees: [], hue: [{ h: 20, sa: 0.2, l: 0.38 }] },
  { name: 'Dusk', bg: '#150f14', amb: [1.06, 0.9, 0.8], shades: [[0.72, 0.68, 0.9], [0.7, 0.6, 0.5]], cls: { water: { h: 220, s: 0.8, l: 0.6 } }, plants: { flower: 0.05, tuft: 0.04, bush: 0.03, rock: 0.012, log: 0.006, tree: 0.03 }, trees: ['round', 'round2', 'pine'], hue: [null] },
  { name: 'Night', bg: '#04060b', amb: [0.5, 0.58, 0.86], shades: [[0.74, 0.78, 0.94], [1.36, 0.88, 0.44]], cls: { water: { h: 228, s: 0.8, l: 0.62 } }, plants: { flower: 0.05, tuft: 0.04, bush: 0.03, rock: 0.012, log: 0.006, tree: 0.03 }, trees: ['round', 'round2', 'pine'], hue: [null] },
];
let theme = THEMES[0];

// ================= tiles and plants =================
let TILES, TPX, ATLAS = [], VAR = {}, PLANT = [], nVar = 0; // VAR[material] = atlas columns; atlas rows: top, left face, right face
const BASE_SHADES = [[1, 1, 1], [0.76, 0.78, 0.92], [0.5, 0.51, 0.68]];
const edgeY = x => 16 + (x < 16 ? x >> 1 : (31 - x) >> 1);
const tilePx = (tile, x, y) => { const k = ((Math.floor(tile / 12) * 32 + y) * TILES.width + (tile % 12) * 32 + x) * 4; return TPX[k + 3] ? [TPX[k], TPX[k + 1], TPX[k + 2]] : null; };
const VARY = [null, { l: 0.93 }, { l: 1.06 }], STRATA = [null, { l: 0.84, s: 0.9 }, { l: 1.12 }];
function buildAtlas() {
  const cols = []; VAR = {};
  for (let m = 1; m < MAT.length; m++) { VAR[m] = []; const tiles = MAT[m].cls === 'water' && theme.waterTile ? [theme.waterTile] : MAT[m].t; for (const t of tiles) for (const v of (MAT[m].vary === 2 ? STRATA : MAT[m].vary ? VARY : [null])) { VAR[m].push(cols.length); cols.push([t, m, v]); } }
  nVar = cols.length; ATLAS = [];
  const shades = [BASE_SHADES[0], ...(theme.shades || BASE_SHADES.slice(1))], amb = theme.amb || [1, 1, 1];
  for (const lift of STOREY_LIFT) shades.forEach((sh0, si) => { const sh = sh0.map(v => v * lift);
    const c = document.createElement('canvas'); c.width = nVar * 32; c.height = 96; const g = c.getContext('2d'), id = g.createImageData(nVar * 32, 96), o = id.data;
    cols.forEach(([tile, m, vary], v) => {
      const mt = MAT[m], tc = theme.cls[mt.cls], glow = mt.cls === 'fire' || (theme.glow && theme.glow.includes(mt.cls)), cover = theme.cover && si < 2 && theme.coverOn.includes(mt.cls);
      for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
        // the pack's blocks leave a pixel open here and there along their seams; inside the block's outline those are closed from a neighbour
        let c0 = tilePx(tile, x, y) || (mt.cls !== 'water' && y + 0.5 >= 8 + Math.abs(15.5 - x) / 2 && y < edgeY(x) + 8 && (tilePx(tile, x < 16 ? x + 1 : x - 1, y) || (y > 0 && tilePx(tile, x, y - 1)) || (y < 31 && tilePx(tile, x, y + 1)))); if (!c0) continue; const part = y < edgeY(x) ? 0 : x < 16 ? 1 : 2;
        c0 = recolor(recolor(c0, mt.spec), vary); if (tc) c0 = recolor(c0, tc.top || tc.side ? (part === 0 ? tc.top : tc.side) : tc); if (cover && part === 0) c0 = recolor(c0, theme.cover);
        const k = ((part * 32 + y) * nVar * 32 + v * 32 + x) * 4; for (let q = 0; q < 3; q++) o[k + q] = Math.max(0, Math.min(255, c0[q] * (glow ? 1 : sh[q] * amb[q]))); o[k + 3] = 255;
      }
    });
    g.putImageData(id, 0, 0); ATLAS.push(c);
  });
}
// Height reads by brightness: each storey (six cells) is a step lighter than the one below. ATLAS[band * 3 + light].
let STOREY_LIFT = [1], bandOf = () => 0;
// Plants are small pictures 64 wide and 104 high, standing on the point (32, 96). Most are pack tiles restacked and
// recoloured; the short trunks of the round trees are drawn here, the palm's stem is cut from the pack's stump.
const PW = 64, PH = 104;
const isGreen = ([r, g, b]) => g > r * 1.06 && g > b * 1.12 && g - Math.min(r, b) > 14; // grass and leaves in the pack are the only strongly green things
function plantCanvas(build, glow) {
  const shades = [BASE_SHADES[0], ...(theme.shades || BASE_SHADES.slice(1))], amb = theme.amb || [1, 1, 1], base = document.createElement('canvas'); base.width = PW; base.height = PH; const g = base.getContext('2d'); g.imageSmoothingEnabled = false;
  const tile = (t, dx, dy, spec, sx = 1, sy = 1, gspec) => { // gspec, when given, repaints only the green of the tile: the grass a log lies in, a flower's leaves
    const c = document.createElement('canvas'); c.width = c.height = 32; const q = c.getContext('2d'), id = q.createImageData(32, 32);
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { let p = tilePx(t, x, y); if (!p) continue; p = gspec !== undefined && isGreen(p) ? recolor(p, gspec) : recolor(p, spec); const k = (y * 32 + x) * 4; id.data[k] = p[0]; id.data[k + 1] = p[1]; id.data[k + 2] = p[2]; id.data[k + 3] = 255; }
    q.putImageData(id, 0, 0); const w = Math.round(32 * sx), h = Math.round(32 * sy); g.drawImage(c, 32 - w / 2 + dx, 96 - 24 * sy + dy + (32 * sy - h), w, h);
  };
  const px = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(32 + x, 96 + y, w, h); };
  const piece = (t, sx, sy, sw, sh, dx, dy, dw, dh, spec) => { // a cut-out of a pack tile, resized
    const c = document.createElement('canvas'); c.width = sw; c.height = sh; const q = c.getContext('2d'), id = q.createImageData(sw, sh);
    for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) { let p = tilePx(t, sx + x, sy + y); if (!p) continue; p = recolor(p, spec); const k = (y * sw + x) * 4; id.data[k] = p[0]; id.data[k + 1] = p[1]; id.data[k + 2] = p[2]; id.data[k + 3] = 255; }
    q.putImageData(id, 0, 0); g.drawImage(c, 32 + dx, 96 + dy, dw, dh);
  };
  build(tile, px, piece);
  if (theme.snowy) { const id = g.getImageData(0, 0, PW, PH), d = id.data; for (let x = 0; x < PW; x++) { let n = 0; for (let y = 0; y < PH; y++) { const k = (y * PW + x) * 4; if (!d[k + 3]) { n = 0; continue; } if (n++ < 2) { d[k] = d[k] * 0.2 + 236 * 0.8; d[k + 1] = d[k + 1] * 0.2 + 242 * 0.8; d[k + 2] = d[k + 2] * 0.2 + 250 * 0.8; } } } g.putImageData(id, 0, 0); }
  return shades.map(sh => { const c = document.createElement('canvas'); c.width = PW; c.height = PH; const q = c.getContext('2d'); q.drawImage(base, 0, 0); if (glow) return c; const id = q.getImageData(0, 0, PW, PH), d = id.data; for (let k = 0; k < d.length; k += 4) for (let j = 0; j < 3; j++) d[k + j] = Math.min(255, d[k + j] * sh[j] * amb[j]); q.putImageData(id, 0, 0); return c; });
}
const trunk = (px, h, col = ['#5a3a26', '#3f2819', '#7a5236']) => { px(-2, -h, 4, h, col[0]); px(-2, -h, 1, h, col[2]); px(1, -h, 1, h, col[1]); px(-3, -2, 6, 2, col[1]); };
const TREES = {
  round: (hue) => (t, px) => { trunk(px, 18); t(31, 0, -15, hue); t(29, 0, -27, hue); },
  round2: (hue) => (t, px) => { trunk(px, 14); t(32, -5, -11, hue, 0.8, 0.8); t(30, 6, -13, hue, 0.8, 0.8); t(29, 0, -22, hue); },
  pine: (hue) => (t, px) => { trunk(px, 8, ['#4a3324', '#33221a', '#5f4330']); const s = recolor.bind(null); for (const [dy, sc] of [[-5, 1], [-15, 0.82], [-25, 0.62], [-34, 0.42]]) t(34, 0, dy, hue ? { ...hue, l: (hue.l || 1) * 0.9 } : { l: 0.9 }, sc, 0.9); },
  palm: (hue) => (t, px, piece) => { let x = 0; for (let i = 0; i < 8; i++) { x = Math.round(Math.sin(i / 7 * 1.15) * 5) - 3; piece(52, 14, 14, 8, 8, x - (i ? 0 : 1), -6 - i * 5, i ? 5 : 7, 6, { l: 0.86, s: 1.1 }); } const f = { h: 96, s: 0.9, l: 0.95 }; t(36, x + 3, -32, f, 1.25, 1); t(45, x + 3, -38, f, 1.2, 1); t(43, x + 4, -34, f, 1.1, 0.9); },
  willow: (hue) => (t, px) => { trunk(px, 16); const w = { ...(hue || {}), l: 0.85 }; t(29, 0, -22, w); t(36, -8, -8, w, 0.8, 1.2); t(36, 8, -8, w, 0.8, 1.2); t(36, 0, -12, w, 0.9, 1.2); },
};
let KIND = {}; // kind -> { list of plant pictures, blocking }
function buildPlants() {
  PLANT = []; KIND = {}; const P = theme.cls.plant, hues = theme.hue || [null], GR = theme.grass !== undefined ? theme.grass : P; // GR: what the biome does to grass around things
  const add = (kind, block, build, glow) => { (KIND[kind] = KIND[kind] || { list: [], block }).list.push(PLANT.length); PLANT.push(plantCanvas(build, glow)); };
  for (const f of [41, 42, 44, 46, 47]) add('flower', false, t => t(f, 0, 0, null, 1, 1, GR));
  for (const f of [43, 45]) add('tuft', false, t => t(f, 0, 0, P));
  for (const b of [29, 30, 31, 32, 33, 35]) for (const hue of hues) add('bush', true, t => t(b, 0, 0, hue || P));
  for (const r of [64, 65, 67, 54, 55, 58]) add('rock', true, t => t(r, 0, 0, theme.cls.rock && r < 60 ? theme.cls.rock : r >= 60 ? theme.cls.masonry : null, 1, 1, GR));
  for (const l of [48, 49, 50, 52]) add('log', true, t => t(l, 0, 0, theme.cls.wood, 1, 1, GR));
  for (const name of theme.trees) for (const hue of hues) add('tree', true, TREES[name](hue));
  add('reed', false, t => { t(36, 0, 0, { h: 70, s: 0.7, l: 0.9 }, 0.9, 1.4); }); add('reed', false, t => { t(36, -4, 0, { h: 84, s: 0.6, l: 0.8 }, 0.7, 1.2); t(36, 5, 2, { h: 60, s: 0.7 }, 0.6, 1.5); });
  for (const p of [50, 48, 49, 65, 67]) add('yard' + p, true, t => t(p, 0, 0, p < 60 ? theme.cls.wood : theme.cls.masonry, 1, 1, GR));
}
// what grows where, for the current colour set
function scatter() {
  PROP.fill(0); const d = theme.plants, kinds = Object.keys(d);
  for (let y = 0; y < D; y++) for (let x = 0; x < W; x++) {
    let z = H - 1; while (z > 0 && !V[I(x, y, z)]) z--; const m = V[I(x, y, z)]; if (m !== M.GRASS) continue; const grows = MAP.grows ? MAP.grows(x, y, z) : 2; if (!grows) continue;   // 1: small plants only, 2: everything
    let r = hash(x, y, 11); for (const k of kinds) { const big = k === 'tree' || k === 'bush' || k === 'rock' || k === 'log'; if (big && grows < 2) continue; if (r < d[k] && KIND[k]) { const l = KIND[k].list; PROP[y * W + x] = l[Math.floor(hash(x, y, 12) * l.length)] + 1; PROPZ[y * W + x] = z; break; } r -= d[k]; }
  }
  if (MAP.props) MAP.props((x, y, z, kind) => { const k = KIND[kind]; if (!k) return; PROP[y * W + x] = k.list[Math.floor(hash(x, y, 4) * k.list.length)] + 1; PROPZ[y * W + x] = z; });
  BLOCK.fill(0); for (const k in KIND) if (KIND[k].block) for (const p of KIND[k].list) BLOCK[p + 1] = 1;
}
const BLOCK = new Uint8Array(256);

// ================= the sprite =================
function decodeSPR(b) {
  const pal = []; for (let p = 0; p < 16; p++) { const c = []; for (let i = 0; i < 16; i++) { const v = b[p * 32 + i * 2] | (b[p * 32 + i * 2 + 1] << 8); c.push([(v & 31) << 3, ((v >> 5) & 31) << 3, ((v >> 10) & 31) << 3]); } pal.push(c); }
  const d = b.subarray(512), px = new Uint8Array(256 * 488), nib = [], out = [];
  for (let i = 0; i < 256 * 128; i++) { px[i * 2] = d[i] & 15; px[i * 2 + 1] = d[i] >> 4; }
  for (let i = 0; i < 256 * 16; i++) { const v = d[256 * 128 + i]; px[256 * 456 + i * 2] = v & 15; px[256 * 456 + i * 2 + 1] = v >> 4; }   // the portrait rows
  for (let i = 36864; i < d.length; i++) nib.push(d[i] >> 4, d[i] & 15);
  for (let j = 0; j < nib.length; j++) {
    if (nib[j]) { out.push(nib[j]); continue; } if (j + 1 >= nib.length) continue;
    const s = nib[j + 1]; let l = s;
    if (s === 7 && j + 3 < nib.length) { l = nib[j + 2] + (nib[j + 3] << 4); j += 2; }
    else if (s === 8 && j + 4 < nib.length) { l = nib[j + 2] + (nib[j + 3] << 4) + (nib[j + 4] << 8); j += 3; }
    else if (s === 0 && j + 2 < nib.length) { l = nib[j + 2]; j++; }
    j++; for (let k = 0; k < l; k++) out.push(0);
  }
  for (let i = 0; i + 1 < out.length && i < 256 * 200; i += 2) { px[256 * 256 + i] = out[i + 1]; px[256 * 256 + i + 1] = out[i]; }
  return { pal, px };
}
function paintSheet(spr, p) {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 488; const c = cv.getContext('2d'), id = c.createImageData(256, 488), o = id.data, pal = spr.pal[p];
  for (let i = 0; i < spr.px.length; i++) { const v = spr.px[i]; if (!v) continue; o[i * 4] = pal[v][0]; o[i * 4 + 1] = pal[v][1]; o[i * 4 + 2] = pal[v][2]; o[i * 4 + 3] = 255; }
  c.putImageData(id, 0, 0); return cv;
}
let SHEET0;
const FRAMES = TABLES.frames, SEQS = TABLES.seqs;
function drawFrame(ctx, f, x, y, mirror, SHEET = SHEET0) {
  ctx.save(); ctx.translate(x, y); if (mirror) ctx.scale(-1, 1);
  for (const [sx, sy, w, h, dx, dy, m] of FRAMES[f]) { if (m) { ctx.save(); ctx.translate(dx + (m & 1 ? w : 0), dy + (m & 2 ? h : 0)); ctx.scale(m & 1 ? -1 : 1, m & 2 ? -1 : 1); ctx.drawImage(SHEET, sx, sy, w, h, 0, 0, w, h); ctx.restore(); } else ctx.drawImage(SHEET, sx, sy, w, h, dx, dy, w, h); }
  ctx.restore();
}
function seqFrame(ops, ticks) { let cycle = 0; for (const o of ops) if (typeof o[0] === 'number') cycle += o[1]; let t = ticks % cycle; for (const o of ops) if (typeof o[0] === 'number') { if (t < o[1]) return o[0]; t -= o[1]; } return ops[0][0]; }

// ================= walking and sight, in the map's own coordinates =================
// A unit stands on top of a block with four empty cells above it (two full blocks), and steps up or down one cell at a time.
const HEAD = 4;
const cI = (x, y, z) => (z * cD + y) * cW + x;
const cinb = (x, y, z) => x >= 0 && y >= 0 && z >= 0 && x < cW && y < cD && z < H;
const cget = (x, y, z) => cinb(x, y, z) ? cV[cI(x, y, z)] : 0;
const csolid = (x, y, z) => cinb(x, y, z) && cV[cI(x, y, z)] !== 0;
function standable(x, y, z) {
  if (!cinb(x, y, z) || z < 1) return false; const i = cI(x, y, z), m = cV[i - cW * cD]; if (!m || m === M.WATER || m === M.HEDGE || m === M.FIRE) return false;
  const p = cPROP[y * cW + x]; if (p && cPROPZ[y * cW + x] === z - 1 && BLOCK[p]) return false;
  for (let k = 0; k < HEAD && z + k < H; k++) if (cV[i + k * cW * cD]) return false; return true;
}
const DIR4 = [[0, 1], [1, 0], [-1, 0], [0, -1]], DIR8 = [[0, 1], [1, 0], [-1, 0], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
function step4(x, y, z, dx, dy) {
  if (standable(x + dx, y + dy, z) && !csolid(x + dx, y + dy, z + HEAD - 1)) return z;
  if (standable(x + dx, y + dy, z + 1) && !csolid(x, y, z + HEAD)) return z + 1;
  if (standable(x + dx, y + dy, z - 1) && !csolid(x + dx, y + dy, z + HEAD - 1)) return z - 1;
  return null;
}
// the level a step from (x, y, z) ends on, or null. A diagonal step needs both tiles beside the way open, so no corner is cut.
function stepFrom(x, y, z, dx, dy) {
  if (!dx || !dy) return step4(x, y, z, dx, dy);
  const a = step4(x, y, z, dx, 0); if (a === null) return null; const b = step4(x, y, z, 0, dy); if (b === null) return null;
  for (const nz of [z, z + 1, z - 1]) if (Math.abs(a - nz) <= 1 && Math.abs(b - nz) <= 1 && standable(x + dx, y + dy, nz)) return nz;
  return null;
}
// The shortest way from a to b over ground she can walk, as a list of tiles [x, y, z]; null if there is none within `max` tiles tried.
// EXT.blocked(x, y, z) may close tiles (other than the goal). With `near`, a way to any tile beside the goal will do.
function findPath(a, b, { max = 40000, near = false } = {}) {
  const start = cI(a[0], a[1], a[2]), goal = cI(b[0], b[1], b[2]), g = new Map([[start, 0]]), prev = new Map(), heap = [[0, start]], done = new Set();
  const hx = b[0], hy = b[1], est = (x, y) => { const p = Math.abs(x - hx), q = Math.abs(y - hy); return Math.max(p, q) + 0.41 * Math.min(p, q); };
  const push = n => { heap.push(n); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
  let end = -1;
  for (let n = 0; heap.length && n < max; n++) { const c = pop()[1]; if (done.has(c)) continue; done.add(c); const x = c % cW, y = Math.floor(c / cW) % cD, z = Math.floor(c / (cW * cD));
    if (c === goal || (near && Math.max(Math.abs(x - hx), Math.abs(y - hy)) <= 1 && Math.abs(z - b[2]) <= 2 && c !== start)) { end = c; break; }
    const gc = g.get(c);
    for (const d of DIR8) { const nz = stepFrom(x, y, z, d[0], d[1]); if (nz === null) continue; const k = cI(x + d[0], y + d[1], nz); if (done.has(k)) continue; if (k !== goal && EXT.blocked && EXT.blocked(x + d[0], y + d[1], nz)) continue;
      const ng = gc + (d[0] && d[1] ? 1.41 : 1); if (g.has(k) && g.get(k) <= ng) continue; g.set(k, ng); prev.set(k, c); push([ng + est(x + d[0], y + d[1]), k]); } }
  if (end < 0) return null; const out = [];
  for (let c = end; c !== start; c = prev.get(c)) out.push([c % cW, Math.floor(c / cW) % cD, Math.floor(c / (cW * cD))]); return out.reverse();
}
// a clear line between two points given in cells (water does not stop it)
function los(ax, ay, az, bx, by, bz) {
  const n = Math.ceil(Math.hypot(bx - ax, by - ay, bz - az) * 2.5); for (let i = 1; i < n; i++) { const f = i / n, m = cget(Math.floor(ax + (bx - ax) * f), Math.floor(ay + (by - ay) * f), Math.floor(az + (bz - az) * f)); if (m && m !== M.WATER) return false; } return true;
}
// one unit's shoulder to another's chest
const sees = (u, t) => los(u.x + 0.5, u.y + 0.5, u.z + 3.2, t.x + 0.5, t.y + 0.5, t.z + 2.5);
// the top walkable level of a column at or below z (for dropping things onto the ground), or -1
function floorAt(x, y, z = H - HEAD) { for (; z >= 1; z--) if (standable(x, y, z)) return z; return -1; }

// ---- units: who stands where ----
// A unit has x, y, z (where she is, or is going), fx, fy, fz (where the step began), k (how far the step has come, 0..1),
// dx, dy (the way she faces), pace (seconds a step takes), path (tiles still to walk).
const UNITS = [], EXT = {}, TINT = new Map(), OCC = new Map(); let focus = null;   // TINT: floor block -> a picture laid over its top face; OCC: standing cell -> unit
const at = (x, y, z) => OCC.get(cI(x, y, z));
function off(u) { if (u.on != null && OCC.get(u.on) === u) OCC.delete(u.on); u.on = null; }
function on(u) { if (u.ghost) return; u.on = cI(u.x, u.y, u.z); OCC.set(u.on, u); }
function place(u, x, y, z) { off(u); u.x = u.fx = x; u.y = u.fy = y; u.z = u.fz = z; u.k = 1; u.path = []; on(u); if (u === focus) cam.snap = true; }
function enter(u, x, y, z) { Object.assign(u, { k: 1, dx: u.dx || 0, dy: u.dy === undefined ? 1 : u.dy, t: u.t || Math.random() * 9, path: [] }); if (!UNITS.includes(u)) UNITS.push(u); place(u, x, y, z); return u; }
function leave(u) { off(u); const i = UNITS.indexOf(u); if (i >= 0) UNITS.splice(i, 1); }
// One step. A tile another unit holds is closed unless EXT.swap(u, other) lets the two change places.
function go(u, dx, dy) {
  if (u.k < 1) return false; u.dx = dx; u.dy = dy; const nz = stepFrom(u.x, u.y, u.z, dx, dy); if (nz === null) return false;
  const o = OCC.get(cI(u.x + dx, u.y + dy, nz));
  if (o && o !== u) { if (o.k < 1 || !EXT.swap || !EXT.swap(u, o)) return false; off(o); o.fx = o.x; o.fy = o.y; o.fz = o.z; o.dx = -dx; o.dy = -dy; o.x = u.x; o.y = u.y; o.z = u.z; o.k = 0; o.len = dx && dy ? 1.41 : 1; }
  off(u); u.fx = u.x; u.fy = u.y; u.fz = u.z; u.x += dx; u.y += dy; u.z = nz; u.k = 0; u.len = dx && dy ? 1.41 : 1; on(u); if (o && o !== u) on(o); return true;
}
// moves every unit along: steps in progress, then the next tile of each path
function step(dt) {
  for (const u of UNITS) { u.t += dt;
    if (u.k < 1) { u.k = Math.min(1, u.k + dt / ((u.pace || 0.3) * (u.len || 1))); if (u.k >= 1) { u.fx = u.x; u.fy = u.y; u.fz = u.z; if (EXT.arrive) EXT.arrive(u); } }
    if (u.k >= 1 && u.path.length && !(EXT.still && EXT.still(u))) { const [nx, ny] = u.path[0]; if (go(u, nx - u.x, ny - u.y)) u.path.shift(); else if (EXT.balk) EXT.balk(u); else u.path = []; } }
}
// which way a unit's picture faces in the turned view
function facing(u) { const [dx, dy] = toViewDir(u.dx || 0, u.dy === undefined ? 1 : u.dy); return { back: dx < 0 || dy < 0, flip: dx > 0 || (dy < 0 && dx >= 0) }; }
// a unit as the view sees her
const vu = u => { const [x, y] = toView(u.x, u.y), [fx, fy] = toView(u.fx, u.fy); return { x, y, z: u.z, fx, fy, fz: u.fz, k: u.k, u }; };
const standV = (x, y, z) => { const [mx, my] = fromView(x, y); return standable(mx, my, z); };
const stepV = (x, y, z, dx, dy) => { const [mx, my] = fromView(x, y), [mdx, mdy] = fromViewDir(dx, dy); return step4(mx, my, z, mdx, mdy); };
let cSTAIR, STAIR;   // blocks whose top is a step: a floor with a walkable neighbour one cell up or down
const TREADS = { masonry: 1, wood: 1, white: 1, plaster: 1, adobe: 1 };
function markStairs() { cSTAIR.fill(0); for (let z = 1; z < H - 1; z++) for (let y = 0; y < cD; y++) for (let x = 0; x < cW; x++) { if (!cV[cI(x, y, z - 1)] || cV[cI(x, y, z)] || !standable(x, y, z)) continue; for (const d of DIR4) if (standable(x + d[0], y + d[1], z + 1) || standable(x + d[0], y + d[1], z - 1)) { if (TREADS[MAT[cV[cI(x, y, z - 1)]].cls]) cSTAIR[cI(x, y, z - 1)] = 1; break; } } }

// ================= drawing =================
const stage = $('stage'), ctx = stage.getContext('2d');
const cam = { x: 0, y: 0, snap: true }; let whole = false, VW = 480, VH = 280;
let MASK, RM = { reach: 9, cells: 220 }, wholeDirty = true;
let FADE, BEHIND, fadeList = [], cutKey = '', indoors = false, sliceList = [];
let SL; // blocks sliced away: the upper storeys of the building she is inside
// The view looks down the diagonal: a cell at (x+k, y+k, z+2k) lies exactly in front of (x, y, z) on screen, and its
// neighbours half cover it. To show a piece of air, every block along that line is cleared. The air to show is her own
// upper body, and, when she is under a roof, the whole room around her from knee height up: so parapets and the foot of a
// front wall stay, and ceilings, upper storeys and anything else in the way give way.
const COVER = []; for (const [a, b, cs] of [[0, 0, [-2, -1, 0, 1, 2]], [1, 0, [0, 1, 2]], [0, 1, [0, 1, 2]]]) for (const c of cs) COVER.push([a, b, c]);
// A block is hidden when another stands exactly in front of it on the view line: that one, or whatever covers it, fills the
// same picture. HID holds this for every cell; the lines through blocks that the cut clears or restores are worked out again.
let HID, useHid = true;
function hideLine(i) {
  let x = i % W, y = Math.floor(i / W) % D, z = Math.floor(i / (W * D)); const k = Math.min(W - 1 - x, D - 1 - y, (H - 1 - z) >> 1); x += k; y += k; z += 2 * k; let h = 0;
  for (; x >= 0 && y >= 0 && z >= 0; x--, y--, z -= 2) { const j = I(x, y, z); HID[j] = h; if (!h && V[j] && V[j] !== M.WATER && !FADE[j] && !SL[j]) h = 1; }
}
// The cut has two parts. The room she is in, with the storeys taken off above it, is worked out when she enters it and kept
// while she stays near the place it was made from. The lines of sight to her and to the others are worked out again whenever
// one of them changes tile. FADE and BEHIND hold 2 for the room's cells and 1 for the lines of sight.
let room = null, roomFade = [], roomBehind = [], moveFade = [], moveBehind = [], heldBack = [];
function cutReset() { FADE.fill(0); BEHIND.fill(0); SL.fill(0); fadeList = []; sliceList = []; room = null; roomFade = []; roomBehind = []; moveFade = []; moveBehind = []; heldBack = []; cutKey = ''; }
function hideLines(cells) { const done = new Set(); for (const i of cells) { const x = i % W, y = Math.floor(i / W) % D, z = Math.floor(i / (W * D)), k = Math.min(W - 1 - x, D - 1 - y, (H - 1 - z) >> 1), e = i + k * (1 + W + 2 * W * D); if (done.has(e)) continue; done.add(e); hideLine(e); } }
// clears every block that stands between the eye and the given cells of air
function clearAir(air, v, fades, behinds) {
  const mark = j => { if (!BEHIND[j]) { BEHIND[j] = v; behinds.push(j); } };
  for (let n = 0; n < air.length; n += 4) { const x = air[n], y = air[n + 1], z = air[n + 2];
    for (let k = air[n + 3]; ; k++) { const X = x + k, Y = y + k, Z = z + 2 * k; if (X >= W || Y >= D || Z - 2 >= H) break;
      for (const [a, b, c] of COVER) { if (!k && !a && !b) continue; const cx = X + a, cy = Y + b, cz = Z + a + b + c; if (cx >= W || cy >= D || cz < 0 || cz >= H) continue; const i = I(cx, cy, cz); if (!V[i] || V[i] === M.WATER || FADE[i]) continue; FADE[i] = v; fades.push(i);
        if (cx > 0) mark(i - 1); if (cy > 0) mark(i - W); if (cz > 0) mark(i - W * D); } } }
}
const enclosed = (x, y, z) => roofed(x, y, z) && (!RM.enclosed || ((solid(x + 1, y, z) || roofed(x + 1, y, z)) && (solid(x - 1, y, z) || roofed(x - 1, y, z)) && (solid(x, y + 1, z) || roofed(x, y + 1, z)) && (solid(x, y - 1, z) || roofed(x, y - 1, z))));
function dropRoom(changed) { for (const i of roomFade) { FADE[i] = 0; changed.push(i); } for (const i of roomBehind) BEHIND[i] = 0; for (const i of sliceList) { SL[i] = 0; changed.push(i); } roomFade = []; roomBehind = []; sliceList = []; room = null; }
function openRoom(hero) { // the room: roofed floor she could walk to, near her and near her level
  const air = [], add = (x, y, z0, z1, from = 0) => { for (let z = z0; z <= z1; z++) air.push(x, y, z, from); };
  const seen = new Set([I(hero.x, hero.y, hero.z)]), q = [[hero.x, hero.y, hero.z]];
    for (let n = 0; n < q.length && q.length < RM.cells; n++) { const [x, y, z] = q[n]; let top = z; while (top < z + 7 && top < H - 1 && !solid(x, y, top + 1)) top++; add(x, y, z + 1, top);
      for (const d of DIR4) { const nz = stepV(x, y, z, d[0], d[1]);
        if (nz === null) { const b = get(x + d[0], y + d[1], z); if (b === M.DOOR || b === M.BAND || b === M.IRON) add(x + d[0], y + d[1], z, z + HEAD - 1); continue; }   // a shut door or a gate in the room's wall: shown whole, as an open doorway is
        const nx = x + d[0], ny = y + d[1]; if (Math.abs(nx - hero.x) > RM.reach || Math.abs(ny - hero.y) > RM.reach || Math.abs(nz - hero.z) > 2 || !enclosed(nx, ny, nz) || seen.has(I(nx, ny, nz))) continue; seen.add(I(nx, ny, nz));
        if (solid(nx + d[1], ny + d[0], nz + 1) && solid(nx - d[1], ny - d[0], nz + 1)) { add(nx, ny, nz + 1, nz + HEAD - 1); continue; }   // a doorway: shown, but the room ends here
        q.push([nx, ny, nz]); } }
    // A real room, not just an arch or an eave: take the storeys above her off the whole building, so its plan shows.
    // The building is whatever solid stone above her ceiling hangs together with the ceiling of this room.
    // On a large map the cut is made at her own ceiling, so a high hall keeps its walls, and it stops a little beyond the room.
    if (q.length >= (RM.sliceMin || 6)) { let cut = hero.z + 5; const st = []; let bx0 = 0, by0 = 0, bx1 = W - 1, by1 = D - 1;
      if (RM.ceiling) { let t = hero.z; while (t < H - 1 && !solid(hero.x, hero.y, t)) t++; cut = Math.max(cut, t); bx0 = W; by0 = D; bx1 = by1 = 0; for (const [x, y] of q) { bx0 = Math.min(bx0, x - RM.margin); by0 = Math.min(by0, y - RM.margin); bx1 = Math.max(bx1, x + RM.margin); by1 = Math.max(by1, y + RM.margin); } }
      if (RM.ceiling) { for (let z = cut; z < H; z++) for (let y = Math.max(0, by0); y <= Math.min(D - 1, by1); y++) for (let x = Math.max(0, bx0); x <= Math.min(W - 1, bx1); x++) { const i = I(x, y, z); if (V[i] && V[i] !== M.WATER) { SL[i] = 1; sliceList.push(i); } } }
      else for (const [x, y] of q) for (let z = cut; z < H; z++) { const i = I(x, y, z); if (V[i] && !SL[i]) { SL[i] = 1; st.push(i); sliceList.push(i); break; } }
      while (st.length) { const i = st.pop(), x = i % W, y = Math.floor(i / W) % D, z = Math.floor(i / (W * D));
        for (const [a, b, c] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const nx = x + a, ny = y + b, nz = z + c; if (nx < bx0 || ny < by0 || nx > bx1 || ny > by1 || nx < 0 || ny < 0 || nx >= W || ny >= D || nz < cut || nz >= H) continue; const j = I(nx, ny, nz); if (!V[j] || SL[j] || V[j] === M.WATER) continue; SL[j] = 1; st.push(j); sliceList.push(j); } } }
  room = { seen, x: hero.x, y: hero.y, z: hero.z }; clearAir(air, 2, roomFade, roomBehind);
}
function computeCut() {
  const changed = [], hero = vu(focus);
  for (const i of heldBack) { FADE[i] = 2; changed.push(i); } heldBack = [];
  for (const i of moveFade) { FADE[i] = 0; changed.push(i); } for (const i of moveBehind) BEHIND[i] = 0; moveFade = []; moveBehind = [];
  if (whole) { dropRoom(changed); indoors = false; fadeList = []; hideLines(changed); return; }
  const inside = !!enclosed(hero.x, hero.y, hero.z);
  if (!(inside && room && room.seen.has(I(hero.x, hero.y, hero.z)) && Math.abs(hero.x - room.x) <= 4 && Math.abs(hero.y - room.y) <= 4 && Math.abs(hero.z - room.z) <= 1)) {
    dropRoom(changed); if (inside) { openRoom(hero); for (const i of roomFade) changed.push(i); for (const i of sliceList) changed.push(i); } }
  indoors = inside;
  const air = [], add = (x, y, z0, z1, from = 0) => { for (let z = z0; z <= z1; z++) air.push(x, y, z, from); };   // from: how many tiles toward the eye the clearing starts
  const others = EXT.shown ? EXT.shown().filter(u => u !== focus).map(vu) : [];
  add(hero.x, hero.y, hero.z + 2, hero.z + HEAD); if (hero.fx !== hero.x || hero.fy !== hero.y) add(hero.fx, hero.fy, hero.fz + 2, hero.fz + HEAD);
  for (const u of others) { add(u.x, u.y, u.z + 1, u.z + HEAD, 1); if (u.fx !== u.x || u.fy !== u.y) add(u.fx, u.fy, u.fz + 1, u.fz + HEAD, 1); }
  if (RM.ceiling) { add(hero.x, hero.y, hero.z, hero.z + 1, 2); if (hero.fx !== hero.x || hero.fy !== hero.y) add(hero.fx, hero.fy, hero.fz, hero.fz + 1, 2); }   // her legs too, unless it is only the parapet beside her that covers them
  clearAir(air, 1, moveFade, moveBehind);
  // her own floor and the blocks under her are never cleared
  for (const u of [hero, ...others]) for (const [x, y, z] of [[u.x, u.y, u.z], [u.fx, u.fy, u.fz]]) for (let zz = 0; zz < z; zz++) { const i = I(x, y, zz); if (!FADE[i]) continue; if (FADE[i] === 2) heldBack.push(i); FADE[i] = 0; changed.push(i); }
  moveFade = moveFade.filter(i => FADE[i]); for (const i of moveFade) changed.push(i);
  fadeList = roomFade.length ? roomFade.concat(moveFade) : moveFade;
  hideLines(changed);
}
const opaque = (x, y, z) => { if (!inb(x, y, z)) return false; const i = I(x, y, z); return V[i] !== 0 && V[i] !== M.WATER && !FADE[i] && !SL[i]; };   // water sits low in its cell, so the banks behind it still show
function faceMask(x, y, z) { return (opaque(x, y, z + 1) ? 0 : 1) | (opaque(x, y + 1, z) ? 0 : 2) | (opaque(x + 1, y, z) ? 0 : 4); }
function prepare() {
  for (let z = 0, i = 0; z < H; z++) for (let y = 0; y < D; y++) for (let x = 0; x < W; x++, i++) MASK[i] = V[i] ? faceMask(x, y, z) : 0;
  for (let y = 0; y < D; y++) for (let x = 0; x < W; x++) { let t = 0; for (let z = H - 1; z >= 0; z--) if (V[I(x, y, z)]) { t = z; break; } colTop[y * W + x] = t; }
  const step = 1 + W + 2 * W * D;   // the next cell toward the eye
  for (let z = H - 1, i = N - 1; z >= 0; z--) for (let y = D - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--, i--) { if (x === W - 1 || y === D - 1 || z >= H - 2) { HID[i] = 0; continue; } const j = i + step; HID[i] = HID[j] || (V[j] && V[j] !== M.WATER && !FADE[j] && !SL[j]) ? 1 : 0; }
  wholeDirty = true;
}
// Every cell whose picture could fall in a rectangle of the world, in drawing order: far diagonals first, then upward, then
// along the diagonal. The rectangle bounds the picture's top-left corner, (x - y) * 16 across and (x + y - z) * 8 down.
function visit(x0, x1, y0, y1, row, fn) {
  const d0 = Math.ceil(x0 / 16), d1 = Math.floor(x1 / 16), a = Math.ceil(y0 / 8), b = Math.floor(y1 / 8);
  for (let s = Math.max(0, a), sEnd = Math.min(W + D - 2, b + H - 1); s <= sEnd; s++) {
    if (row) row(s); const xa = Math.max(0, s - D + 1, Math.ceil((d0 + s) / 2)), xb = Math.min(W - 1, s, Math.floor((d1 + s) / 2)); if (xa > xb) continue;
    for (let z = Math.max(0, s - b), zEnd = Math.min(H - 1, s - a); z <= zEnd; z++) { const base = (z * D + s) * W;
      for (let x = xa; x <= xb; x++) { const i = base - x * (W - 1); if (V[i] || ARCH[i]) fn(i, x, s - x, z); } }
  }
}
let colTop; // highest block of each column, to tell a wall from a parapet
const overlay = paint => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'); for (let y = 8; y < 24; y++) for (let x = 0; x < 32; x++) { const top = 8 + Math.abs(15.5 - x) / 2, bot = edgeY(x); if (y + 0.5 < top || y >= bot) continue; const col = paint(x, y, y - top); if (col) { g.fillStyle = col; g.fillRect(x, y, 1, 1); } } return c; };
const EDGE_L = overlay((x, y, d) => x < 16 && d < 1.2 ? 'rgba(12,9,20,0.6)' : null), EDGE_R = overlay((x, y, d) => x >= 16 && d < 1.2 ? 'rgba(12,9,20,0.6)' : null);
const CUT = overlay(() => 'rgba(14,11,22,0.72)'), TREAD = overlay((x, y) => 'rgba(255,214,140,' + (((x + 2 * y) % 8) < 2 ? 0.42 : 0.2) + ')');
function fit() {
  const boxW = stage.parentElement.clientWidth;
  if (whole) { VW = (W + D) * 16 + 32; VH = (W + D) * 8 + H * 8 + 24; stage.width = VW; stage.height = VH; stage.style.width = Math.min(boxW, VW) + 'px'; stage.style.height = 'auto'; return; }
  const zoom = EXT.zoom ? EXT.zoom(boxW) : Math.max(1, Math.round(boxW / 470)), cssH = EXT.height ? EXT.height(boxW) : Math.round(Math.min(innerHeight * 0.66, boxW * 0.6));
  VW = Math.floor(boxW / zoom); VH = Math.floor(cssH / zoom); stage.width = VW; stage.height = VH; stage.style.width = VW * zoom + 'px'; stage.style.height = VH * zoom + 'px';
}
const FOAM = [104, 106, 105, 109, 107, 106, 112, 109, 108, 111, 105, 109, 110, 110, 113, 113]; // the water tile for each pattern of land on the four sides
// the wedges that round the top corners of an opening: [face, polygon]
const WEDGE = { 1: [[0, 16], [7, 19.5], [0, 24]], 2: [[16, 24], [9, 20.5], [16, 32]], 4: [[16, 24], [23, 20.5], [16, 32]], 8: [[32, 16], [25, 19.5], [32, 24]] };
function draw() {
  if (!focus) return;
  ctx.imageSmoothingEnabled = false; ctx.fillStyle = theme.bg; ctx.fillRect(0, 0, VW, VH);
  const hero = vu(focus), hx = hero.fx + (hero.x - hero.fx) * hero.k, hy = hero.fy + (hero.y - hero.fy) * hero.k, hz = hero.fz + (hero.z - hero.fz) * hero.k;
  const wx = (hx - hy) * 16 + 16, wy = (hx + hy) * 8 - (hz - 1) * 8 + 16; // the point she stands on, in world pixels
  if (whole) { cam.x = -D * 16 - 16; cam.y = -H * 8 - 8; }
  else { const tx = wx - VW / 2, ty = wy - 20 - VH / 2; if (cam.snap) { cam.x = tx; cam.y = ty; cam.snap = false; } else { cam.x += (tx - cam.x) * 0.1; cam.y += (ty - cam.y) * 0.1; } }
  const cx = Math.round(cam.x), cy = Math.round(cam.y);
  // what stands between the view and her, or the room she is in: worked out when she changes tile, drawn see-through at the end
  const key = whole ? 'whole' : [hero.x, hero.y, hero.z, hero.fx, hero.fy, hero.fz, ROT].join() + (EXT.shown ? EXT.shown().map(u => [u.x, u.y, u.z, u.fx, u.fy]).join() : '');
  if (key !== cutKey) { cutKey = key; computeCut(); }
  const cell = (i, x, y, z) => {
    const sx = (x - y) * 16 - cx, sy = (x + y) * 8 - z * 8 - cy;
    if (sx < -48 || sy < -40 || sx > VW + 16 || sy > VH + 96) return;
    const m = V[i];
    if (!m) { // an arch: wedges of the wall above, drawn in the corners of the opening
      const a = ARCH[i], up = I(x, y, z + 1), mu = V[up]; if (!mu || FADE[up] || SL[up]) return; const v = VAR[mu][0];
      for (const bit of [1, 2, 4, 8]) if (a & bit) { const left = bit < 4; if (left ? opaque(x, y + 1, z) : opaque(x + 1, y, z)) continue; const pts = WEDGE[bit];
        ctx.save(); ctx.beginPath(); ctx.moveTo(sx + pts[0][0], sy + pts[0][1]); ctx.lineTo(sx + pts[1][0], sy + pts[1][1]); ctx.lineTo(sx + pts[2][0], sy + pts[2][1]); ctx.closePath(); ctx.clip();
        ctx.drawImage(ATLAS[bandOf(z) * 3 + (left ? light(x, y + 1, z) : light(x + 1, y, z))], v * 32, left ? 32 : 64, 32, 32, sx, sy, 32, 32); ctx.restore(); }
      return;
    }
    if (FADE[i] || SL[i]) return;
    let mask = BEHIND[i] ? faceMask(x, y, z) : MASK[i]; if (SL[i + W * D]) mask |= 1; if (!mask) return;   // a block behind a cleared one shows faces it normally hides; so does one just under the slice
    faces(ctx, i, x, y, z, sx, sy, mask);
  };
  const faces = (g, i, x, y, z, sx, sy, mask) => {
    if (V[i] === M.WATER) { // water: the whole tile, half a cell low, with foam along whichever sides touch land
      const land = (a, b) => { const q = get(a, b, z); return q && q !== M.WATER ? 1 : 0; }, vs = VAR[M.WATER], k = vs.length > 1 ? FOAM[land(x - 1, y) | (land(x, y - 1) << 1) | (land(x + 1, y) << 2) | (land(x, y + 1) << 3)] - 104 : 0, a = ATLAS[3 + light(x, y, z + 1)];
      for (let part = 0; part < 3; part++) g.drawImage(a, vs[k] * 32, part * 32, 32, 32, sx, sy + 4, 32, 32); return;
    }
    const m = V[i], vs = VAR[m], v = MAT[m].vary === 2 ? vs[Math.floor(hash(x, y, z) * 6) * 3 + Math.floor(hash(7, (x + y) >> 3, (z + ((x - y) >> 2)) >> 1) * 3)] : vs[vs.length > 1 ? Math.floor(hash(x, y, z >> 1) * vs.length) : 0], A = bandOf(z) * 3;
    if (mask & 1) {
      const s = light(x, y, z + 1);
      if (SL[i + W * D]) { g.drawImage(ATLAS[2], v * 32, 0, 32, 32, sx, sy, 32, 32); g.drawImage(CUT, sx, sy); }   // a wall cut through at the slice: drawn dark, like a section
      else { g.drawImage(ATLAS[A + s], v * 32, 0, 32, 32, sx, sy, 32, 32); if (STAIR[i]) g.drawImage(TREAD, sx, sy); if (TINT.size) { const [mx, my] = fromView(x, y), t = TINT.get(cI(mx, my, z)); if (t) g.drawImage(t, sx, sy); }
        if (!solid(x - 1, y, z) && !solid(x - 1, y, z + 1)) g.drawImage(EDGE_L, sx, sy); if (!solid(x, y - 1, z) && !solid(x, y - 1, z + 1)) g.drawImage(EDGE_R, sx, sy);   // a dark rim where this floor ends above something lower behind it
        const p = PROP[y * W + x]; if (p && PROPZ[y * W + x] === z) g.drawImage(PLANT[p - 1][s], sx + 16 - PW / 2, sy + 16 - 96); }
    }
    if (mask & 2) { g.drawImage(ATLAS[A + light(x, y + 1, z)], v * 32, 32, 32, 32, sx, sy, 32, 32); if (SLIT[i] & 1) { g.fillStyle = '#15111c'; g.fillRect(sx + 7, sy + 20, 2, 8); } }
    if (mask & 4) { const s = roofed(x + 1, y, z) ? light(x + 1, y, z) : 0; g.drawImage(ATLAS[A + s], v * 32, 64, 32, 32, sx, sy, 32, 32); if (SLIT[i] & 2) { g.fillStyle = '#15111c'; g.fillRect(sx + 23, sy + 20, 2, 8); } }
  };
  // The units, far ones first. Each is drawn once the diagonal it stands on is done, and whatever stands over its own tile after it.
  const us = [], col = new Map();
  for (const u of UNITS) { if (u.gone) continue; const v = vu(u), x = v.fx + (v.x - v.fx) * u.k, y = v.fy + (v.y - v.fy) * u.k, z = u.fz + (u.z - u.fz) * u.k;
    u.sx = Math.round((x - y) * 16 + 16) - cx; u.sy = Math.round((x + y) * 8 - (z - 1) * 8 + 16) - cy; u.depth = Math.max(v.fx + v.fy, v.x + v.y); u.later = []; u.drawn = false; u.vx = v.x; u.vy = v.y; us.push(u);
    col.set(v.y * W + v.x, u); if (v.fx !== v.x || v.fy !== v.y) col.set(v.fy * W + v.fx, u); }
  us.sort((p, q) => p.depth - q.depth); let ui = 0;
  const unit = u => {
    if (u.sx > -60 && u.sy > -20 && u.sx < VW + 60 && u.sy < VH + 80) { if (EXT.drawUnit) EXT.drawUnit(ctx, u, u.sx, u.sy); else { const f = facing(u);
      ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(u.sx - 8, u.sy + 1, 16, 4); ctx.fillRect(u.sx - 6, u.sy, 12, 6);
      drawFrame(ctx, u.k < 1 ? seqFrame(SEQS.walk[f.back ? 'b' : 'f'], u.t * 59 * 1.5) : (f.back ? 8 : 2), u.sx, u.sy, f.flip); } }
    u.drawn = true; for (let n = 0; n < u.later.length; n += 4) cell(u.later[n], u.later[n + 1], u.later[n + 2], u.later[n + 3]);
  };
  const upTo = s => { while (ui < us.length && us[ui].depth < s) unit(us[ui++]); };
  const far = whole ? 1e9 : 0;
  visit(cx - 48 - far, cx + VW + 16 + far, cy - 40 - far, cy + VH + 96 + far, upTo, (i, x, y, z) => {
    if (useHid && HID[i] && V[i] !== M.WATER && !(PROP[y * W + x] && PROPZ[y * W + x] === z)) return;   // nothing of it shows (a plant on it would stand clear)
    const u = col.get(y * W + x); if (u && !u.drawn && z >= (x === u.vx && y === u.vy ? u.z : u.fz)) { u.later.push(i, x, y, z); return; }   // what stands over a unit's own tile is drawn after her
    cell(i, x, y, z);
  });
  upTo(1e9);
  // the walls that were left out go back on as one see-through sheet, so she shows through them and they still read as walls
  if (fadeList.length && !indoors) {   // indoors the cleared blocks are simply gone, so the room's back walls and floor stay crisp
    if (GHOST.width !== VW || GHOST.height !== VH) { GHOST.width = VW; GHOST.height = VH; } const g = GHOST.getContext('2d'); g.imageSmoothingEnabled = false; g.clearRect(0, 0, VW, VH);
    fadeList.sort((a, b) => { const ax = a % W, ay = Math.floor(a / W) % D, bx2 = b % W, by2 = Math.floor(b / W) % D; return (ax + ay) - (bx2 + by2) || a - b; });
    for (const i of fadeList) { const x = i % W, y = Math.floor(i / W) % D, z = Math.floor(i / (W * D)); if (MASK[i]) faces(g, i, x, y, z, (x - y) * 16 - cx, (x + y) * 8 - z * 8 - cy, MASK[i]); }
    ctx.globalAlpha = 0.42; ctx.drawImage(GHOST, 0, 0); ctx.globalAlpha = 1;
  }
  if (EXT.after) EXT.after(ctx, cx, cy);
}
const GHOST = document.createElement('canvas');
// the floor under a point of the view: the last-drawn face there decides
function pick(px, py) {
  const cx = Math.round(cam.x), cy = Math.round(cam.y), list = [];
  visit(px + cx - 31, px + cx, py + cy - 31, py + cy - 8, null, (i, x, y, z) => { if (V[i] && !FADE[i] && !SL[i]) list.push(x, y, z); });
  for (let n = list.length - 3; n >= 0; n -= 3) {
    const x = list[n], y = list[n + 1], z = list[n + 2], lx = px - ((x - y) * 16 - cx), ly = py - ((x + y) * 8 - z * 8 - cy);
    if (lx < 0 || lx >= 32 || ly < 8 || ly >= 32) continue; const mask = faceMask(x, y, z); if (!mask) continue;
    if ((mask & 1) && Math.abs(lx - 15.5) / 16 + Math.abs(ly - 16) / 8 <= 1) { const [mx, my] = fromView(x, y); return standable(mx, my, z + 1) ? [mx, my, z + 1] : null; }
    const e = edgeY(Math.floor(lx)); if (ly >= e && ly < e + 8 && (mask & (lx < 16 ? 2 : 4))) return null;
  }
  return null;
}

// ================= maps =================
// A map: { W, D, H, theme, build(), grows(x, y, z), props(put), lift, band(z), level(z), room }. Its builder writes with set, box and
// the rest straight into the grid. MAPS holds the maps the map files define, by name.
const MAPS = {}, MAKE = {};
function load(def) {
  MAP = def; cW = W = def.W; cD = D = def.D; H = def.H; N = W * D * H; ROT = 0;
  V = cV = new Uint8Array(N); SLIT = cSLIT = new Uint8Array(N); ARCH = cARCH = new Uint8Array(N); STAIR = cSTAIR = new Uint8Array(N); PROP = cPROP = new Uint8Array(W * D); PROPZ = cPROPZ = new Int16Array(W * D);
  LIGHT = new Uint8Array(N).fill(255); ROOFED = new Uint8Array(N).fill(255); MASK = new Uint8Array(N); FADE = new Uint8Array(N); BEHIND = new Uint8Array(N); SL = new Uint8Array(N + W * D); HID = new Uint8Array(N); colTop = new Int16Array(W * D);
  RM = def.room || { reach: 9, cells: 220 }; UNITS.length = 0; OCC.clear(); TINT.clear(); focus = null; cutReset();
  def.build(); archTwins();
  const lift = def.lift || [1], band = def.band || (() => 0), th = THEMES[def.theme || 0];
  if (th !== theme || lift.join() !== STOREY_LIFT.join() || !ATLAS.length) { theme = th; STOREY_LIFT = lift; buildAtlas(); buildPlants(); } bandOf = band;
  scatter(); markStairs(); prepare(); cam.snap = true;
}
// the same map in another colour set (evening, night): the plants keep their places
function setTheme(n) { theme = THEMES[n]; wholeDirty = true; buildAtlas(); buildPlants(); }
// after blocks of the map have been changed in place
function remake() { markStairs(); setRot(ROT); }
function change(x, y, z, m) { if (cinb(x, y, z)) cV[cI(x, y, z)] = m; }
function init(done) {
  const im = new Image(); im.onload = () => {
    TILES = document.createElement('canvas'); TILES.width = im.width; TILES.height = im.height; const tg = TILES.getContext('2d'); tg.drawImage(im, 0, 0); TPX = tg.getImageData(0, 0, im.width, im.height).data;
    SPR = decodeSPR(Uint8Array.from(atob(SPR_B64), c => c.charCodeAt(0))); SHEET0 = paintSheet(SPR, 0); done();
  }; im.src = TILES_URL;
}
let SPR = null;
addEventListener('resize', () => { wholeDirty = true; if (MAP) fit(); });
/*__MAPS__*/
return { M, MAT, MAKE, G, HEAD, THEMES, EXT, UNITS, OCC, TINT, MAPS, DIR4, DIR8, FRAMES, SEQS, init, load, setTheme, setRot, turnView, remake, change, toView, fromView, toViewDir, fromViewDir,
  standable, stepFrom, findPath, los, sees, floorAt, at, place, enter, leave, go, step, facing, draw, fit, pick, cam, stage, ctx, overlay, drawFrame, seqFrame, decodeSPR, paintSheet, hash, recolor, get: cget, solid: csolid, cI, edgeY,
  get W() { return cW; }, get D() { return cD; }, get H() { return H; }, get rot() { return ROT; }, get map() { return MAP; }, get spr() { return SPR; }, get theme() { return theme; }, get indoors() { return indoors; },
  get focus() { return focus; }, set focus(u) { focus = u; cam.snap = true; }, get view() { return [VW, VH]; }, kinds: () => KIND, plants: () => PLANT, plantAt: (x, y) => cPROP[y * cW + x] ? [cPROP[y * cW + x], cPROPZ[y * cW + x]] : null, 
  setWhole(v) { whole = v; cam.snap = true; wholeDirty = true; fit(); }, probe: (x, y, z) => { const [vx, vy] = toView(x, y), i = I(vx, vy, z); return { m: V[i], fade: FADE[i], sl: SL[i], hid: HID[i], mask: MASK[i], behind: BEHIND[i] }; }, cell: i => [i % cW, Math.floor(i / cW) % cD, Math.floor(i / (cW * cD))] };
})();

