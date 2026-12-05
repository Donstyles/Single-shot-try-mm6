# Makes realm/src/world.js from concept/src/engine.js: the same grid, colours and drawing, with the map's own coordinates
# kept apart from the turning view, maps loaded at run time, steps in eight directions, sight and occupancy.
import re
s = open('concept/src/engine.js').read()
def rep(a, b, n=1):
    global s
    assert s.count(a) == n, (s.count(a), a[:90])
    s = s.replace(a, b)
def cut(a, b, new, keep_b=True):
    global s
    i = s.index(a); j = s.index(b, i)
    s = s[:i] + new + (s[j:] if keep_b else s[j + len(b):])

rep("(() => {\n'use strict';\n", "// The block world: the grid, its colours and plants, walking and sight, the turning view, the cutaway and the drawing.\n// Everything a map says and everything the game keeps is in the map's own coordinates. Only the picture turns.\nconst World = (() => {\n")
cut("// ================= the block grid =================", "// SLIT marks arrow slits", """// ================= the block grid =================
// x runs down-right on screen, y down-left, z up. One cell is a tile 32 wide and 8 high; a full block is two cells.
// W, D, V, SLIT, ARCH, PROP and PROPZ are the grid as the view sees it. While the view is unturned they are the map's own
// arrays (cW, cD, cV ...); turned, they are copies. Maps are built unturned, so a map's builder writes straight into its own grid.
let MAP = null, W = 1, D = 1, H = 1, N = 1, cW = 1, cD = 1;
let V, SLIT, ARCH, PROP, PROPZ, cV, cSLIT, cARCH, cPROP, cPROPZ;
""")
# turning
cut("// ================= turning the view =================", "// ================= light =================", """// ================= turning the view =================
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
    W = ROT & 1 ? cD : cW; D = ROT & 1 ? cW : cD; V = new Uint8Array(N); SLIT = new Uint8Array(N); ARCH = new Uint8Array(N); STAIR = new Uint8Array(N); PROP = new Uint8Array(W * D); PROPZ = new Int8Array(W * D);
    for (let y = 0; y < cD; y++) for (let x = 0; x < cW; x++) { const [vx, vy] = toView(x, y), c = y * cW + x, v = vy * W + vx; PROP[v] = cPROP[c]; PROPZ[v] = cPROPZ[c];
      for (let z = 0, i = c, j = v; z < H; z++, i += cW * cD, j += W * D) { if (!cV[i] && !cARCH[i]) continue; V[j] = cV[i]; STAIR[j] = cSTAIR[i]; const sl = cSLIT[i]; if (sl) SLIT[j] = ((sl << ROT) | (sl >> (4 - ROT))) & 15; const a = cARCH[i]; if (a) ARCH[j] = ((a << 2 * ROT) | (a >> (8 - 2 * ROT))) & 255; } }
  }
  LIGHT.fill(255); ROOFED.fill(255); cutReset(); prepare(); cam.snap = true;
}
function turnView(times) { if (EXT.canTurn && !EXT.canTurn()) return; setRot(ROT + times); if (EXT.onTurn) EXT.onTurn(); }

""")
rep("const LIGHT = new Uint8Array(N).fill(255), ROOFED = new Uint8Array(N).fill(255);", "let LIGHT, ROOFED;")
rep("const STOREY_LIFT = MAP.lift, bandOf = MAP.band;", "let STOREY_LIFT = [1], bandOf = () => 0;")
rep("function drawUnit(ctx, f, x, y, mirror, SHEET = SHEET0) {", "function drawFrame(ctx, f, x, y, mirror, SHEET = SHEET0) {")
# walking
cut("// ================= walking =================", "// ================= drawing =================", r"""// ================= walking and sight, in the map's own coordinates =================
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
function markStairs() { cSTAIR.fill(0); for (let z = 1; z < H - 1; z++) for (let y = 0; y < cD; y++) for (let x = 0; x < cW; x++) { if (!cV[cI(x, y, z - 1)] || cV[cI(x, y, z)] || !standable(x, y, z)) continue; for (const d of DIR4) if (standable(x + d[0], y + d[1], z + 1) || standable(x + d[0], y + d[1], z - 1)) { cSTAIR[cI(x, y, z - 1)] = 1; break; } } }

""")
rep("const MASK = new Uint8Array(N), RM = MAP.room || { reach: 9, cells: 220 }; let wholeDirty = true;", "let MASK, RM = { reach: 9, cells: 220 }, wholeDirty = true;")
rep("const FADE = new Uint8Array(N), BEHIND = new Uint8Array(N); let fadeList = [], cutKey = '', indoors = false, sliceList = [];", "let FADE, BEHIND, fadeList = [], cutKey = '', indoors = false, sliceList = [];")
rep("const SL = new Uint8Array(N + W * D); // blocks sliced away", "let SL; // blocks sliced away")
rep("const HID = new Uint8Array(N); let useHid = true;", "let HID, useHid = true;")
# the cut works on the view's picture of the units
rep("      for (const d of Object.values(DIRS)) { const nz = stepFrom(x, y, z, d[0], d[1]); if (nz === null) continue; const nx = x + d[0], ny = y + d[1]; if (Math.abs(nx - hero.x) > RM.reach", "      for (const d of DIR4) { const nz = stepV(x, y, z, d[0], d[1]); if (nz === null) continue; const nx = x + d[0], ny = y + d[1]; if (Math.abs(nx - hero.x) > RM.reach")
rep("  const changed = [], hero = focus;\n", "  const changed = [], hero = vu(focus);\n")
rep("  const others = EXT.shown ? EXT.shown().filter(u => u !== hero) : [];", "  const others = EXT.shown ? EXT.shown().filter(u => u !== focus).map(vu) : [];")
rep("  markStairs(); wholeDirty = true;\n}", "  wholeDirty = true;\n}")
rep("const colTop = new Int8Array(W * D); // highest block of each column, to tell a wall from a parapet\n", "let colTop; // highest block of each column, to tell a wall from a parapet\n")
cut("const STAIR = new Uint8Array(N);     // blocks whose top is a step", "const overlay = paint =>", "")
# drawing
rep("  const hero = focus, hx = hero.fx + (hero.x - hero.fx) * hero.k, hy = hero.fy + (hero.y - hero.fy) * hero.k, hz = hero.fz + (hero.z - hero.fz) * hero.k;", "  const hero = vu(focus), hx = hero.fx + (hero.x - hero.fx) * hero.k, hy = hero.fy + (hero.y - hero.fy) * hero.k, hz = hero.fz + (hero.z - hero.fz) * hero.k;")
rep("if (TINT.size) { const t = TINT.get(i); if (t) g.drawImage(t, sx, sy); }", "if (TINT.size) { const [mx, my] = fromView(x, y), t = TINT.get(cI(mx, my, z)); if (t) g.drawImage(t, sx, sy); }")
cut("  for (const u of UNITS) { if (u.gone) continue; const x = u.fx + (u.x - u.fx) * u.k,", "  us.sort((p, q) => p.depth - q.depth); let ui = 0;", """  for (const u of UNITS) { if (u.gone) continue; const v = vu(u), x = v.fx + (v.x - v.fx) * u.k, y = v.fy + (v.y - v.fy) * u.k, z = u.fz + (u.z - u.fz) * u.k;
    u.sx = Math.round((x - y) * 16 + 16) - cx; u.sy = Math.round((x + y) * 8 - (z - 1) * 8 + 16) - cy; u.depth = Math.max(v.fx + v.fy, v.x + v.y); u.later = []; u.drawn = false; u.vx = v.x; u.vy = v.y; us.push(u);
    col.set(v.y * W + v.x, u); if (v.fx !== v.x || v.fy !== v.y) col.set(v.fy * W + v.fx, u); }
""")
cut("    if (u.sx > -60 && u.sy > -20 && u.sx < VW + 60 && u.sy < VH + 80) { if (EXT.drawUnit)", "    u.drawn = true;", """    if (u.sx > -60 && u.sy > -20 && u.sx < VW + 60 && u.sy < VH + 80) { if (EXT.drawUnit) EXT.drawUnit(ctx, u, u.sx, u.sy); else { const f = facing(u);
      ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(u.sx - 8, u.sy + 1, 16, 4); ctx.fillRect(u.sx - 6, u.sy, 12, 6);
      drawFrame(ctx, u.k < 1 ? seqFrame(SEQS.walk[f.back ? 'b' : 'f'], u.t * 59 * 1.5) : (f.back ? 8 : 2), u.sx, u.sy, f.flip); } }
""")
rep("const u = col.get(y * W + x); if (u && !u.drawn && z >= (x === u.x && y === u.y ? u.z : u.fz)) {", "const u = col.get(y * W + x); if (u && !u.drawn && z >= (x === u.vx && y === u.vy ? u.z : u.fz)) {")
cut("function turnView(times) { if (EXT.canTurn && !EXT.canTurn()) return; for (let i = 0; i < times; i++) turn(); }", "// the floor under a point of the view", "")
rep("    if ((mask & 1) && Math.abs(lx - 15.5) / 16 + Math.abs(ly - 16) / 8 <= 1) return standable(x, y, z + 1) ? [x, y, z + 1] : null;", "    if ((mask & 1) && Math.abs(lx - 15.5) / 16 + Math.abs(ly - 16) / 8 <= 1) { const [mx, my] = fromView(x, y); return standable(mx, my, z + 1) ? [mx, my, z + 1] : null; }")
# the end of the file: loading maps and what the game may use
cut("// ================= input and loop =================", "\n})();", r"""// ================= maps =================
// A map: { W, D, H, theme, build(), grows(x, y, z), props(put), lift, band(z), level(z), room }. Its builder writes with set, box and
// the rest straight into the grid. MAPS holds the maps the map files define, by name.
const MAPS = {};
function load(def) {
  MAP = def; cW = W = def.W; cD = D = def.D; H = def.H; N = W * D * H; ROT = 0;
  V = cV = new Uint8Array(N); SLIT = cSLIT = new Uint8Array(N); ARCH = cARCH = new Uint8Array(N); STAIR = cSTAIR = new Uint8Array(N); PROP = cPROP = new Uint8Array(W * D); PROPZ = cPROPZ = new Int8Array(W * D);
  LIGHT = new Uint8Array(N).fill(255); ROOFED = new Uint8Array(N).fill(255); MASK = new Uint8Array(N); FADE = new Uint8Array(N); BEHIND = new Uint8Array(N); SL = new Uint8Array(N + W * D); HID = new Uint8Array(N); colTop = new Int8Array(W * D);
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
let last = 0;
function init(done) {
  const im = new Image(); im.onload = () => {
    TILES = document.createElement('canvas'); TILES.width = im.width; TILES.height = im.height; const tg = TILES.getContext('2d'); tg.drawImage(im, 0, 0); TPX = tg.getImageData(0, 0, im.width, im.height).data;
    SPR = decodeSPR(Uint8Array.from(atob(SPR_B64), c => c.charCodeAt(0))); SHEET0 = paintSheet(SPR, 0); done();
  }; im.src = TILES_URL;
}
let SPR = null;
addEventListener('resize', () => { wholeDirty = true; if (MAP) fit(); });
/*__MAPS__*/
return { M, MAT, G, HEAD, THEMES, EXT, UNITS, OCC, TINT, MAPS, DIR4, DIR8, FRAMES, SEQS, init, load, setTheme, setRot, turnView, remake, change, toView, fromView, toViewDir, fromViewDir,
  standable, stepFrom, findPath, los, sees, floorAt, at, place, enter, leave, go, step, facing, draw, fit, pick, cam, stage, ctx, overlay, drawFrame, seqFrame, decodeSPR, paintSheet, hash, recolor, get: cget, solid: csolid, cI, edgeY,
  get W() { return cW; }, get D() { return cD; }, get H() { return H; }, get rot() { return ROT; }, get map() { return MAP; }, get spr() { return SPR; }, get theme() { return theme; }, get indoors() { return indoors; },
  get focus() { return focus; }, set focus(u) { focus = u; cam.snap = true; }, get view() { return [VW, VH]; }, kinds: () => KIND, plants: () => PLANT,
  setWhole(v) { whole = v; cam.snap = true; wholeDirty = true; fit(); }, probe: (x, y, z) => { const [vx, vy] = toView(x, y), i = I(vx, vy, z); return { m: V[i], fade: FADE[i], sl: SL[i], hid: HID[i], mask: MASK[i], behind: BEHIND[i] }; }, cell: i => [i % cW, Math.floor(i / cW) % cD, Math.floor(i / (cW * cD))] };
})();
""", keep_b=False)
# leftovers
rep("let last = 0;\nfunction init(done)", "function init(done)")
rep("const m = V[I(x, y, z)]; if (m !== M.GRASS) continue; const grows = MAP.grows(x, y, z); if (!grows) continue;", "const m = V[I(x, y, z)]; if (m !== M.GRASS) continue; const grows = MAP.grows ? MAP.grows(x, y, z) : 2; if (!grows) continue;")
rep("  MAP.props((x, y, z, kind) => {", "  if (MAP.props) MAP.props((x, y, z, kind) => {")
rep("function draw() {\n", "function draw() {\n  if (!focus) return;\n")
# a map may ask that only enclosed ground counts as indoors, so the strip under an eave or an awning does not open the house beside it
rep("function dropRoom(changed) {", "const enclosed = (x, y, z) => roofed(x, y, z) && (!RM.enclosed || ((solid(x + 1, y, z) || roofed(x + 1, y, z)) && (solid(x - 1, y, z) || roofed(x - 1, y, z)) && (solid(x, y + 1, z) || roofed(x, y + 1, z)) && (solid(x, y - 1, z) || roofed(x, y - 1, z))));\nfunction dropRoom(changed) {")
rep("  const inside = !!roofed(hero.x, hero.y, hero.z);", "  const inside = !!enclosed(hero.x, hero.y, hero.z);")
rep("Math.abs(nz - hero.z) > 2 || !roofed(nx, ny, nz) || seen.has(I(nx, ny, nz))) continue;", "Math.abs(nz - hero.z) > 2 || !enclosed(nx, ny, nz) || seen.has(I(nx, ny, nz))) continue;")
# what the full game needs besides: a dark rock for the mass a dungeon is cut from, a place for map makers to leave their builders, and a look at the plants
rep("mat('WHITEWASH', 'plaster', [63], { h: 40, sa: 0.14, l: 1.62 });", "mat('WHITEWASH', 'plaster', [63], { h: 40, sa: 0.14, l: 1.62 });\nmat('DARK', 'rock', [11, 12, 13, 14, 15, 16], { sa: 0.25, l: 0.2 }, 2); mat('SAND', 'path', [0, 1, 2, 4, 5, 6, 8, 9, 10], { h: 44, sa: 0.5, l: 1.5 }); mat('SNOW', 'white', [40], { h: 210, sa: 0.08, l: 2.2 }); mat('MOSS', 'masonry', [61], { h: 110, sa: 0.3, l: 0.8 }, 1); mat('BONE', 'white', [63], { h: 48, sa: 0.2, l: 1.5 }); mat('ASH', 'rock', [11, 12, 13, 14, 15, 16], { h: 12, sa: 0.3, l: 0.5 }, 2);")
rep("const MAPS = {};\nfunction load(def) {", "const MAPS = {}, MAKE = {};\nfunction load(def) {")
rep("return { M, MAT, G, HEAD,", "return { M, MAT, MAKE, G, HEAD,")
rep("kinds: () => KIND, plants: () => PLANT,", "kinds: () => KIND, plants: () => PLANT, plantAt: (x, y) => cPROP[y * cW + x] ? [cPROP[y * cW + x], cPROPZ[y * cW + x]] : null, ")
# maps taller than 127 cells (a stair up a mountain) need wider level numbers
s = s.replace('new Int8Array(', 'new Int16Array(')
# stair treads are marked on built steps only, so a hillside or a crag is not striped
rep("if (standable(x + d[0], y + d[1], z + 1) || standable(x + d[0], y + d[1], z - 1)) { cSTAIR[cI(x, y, z - 1)] = 1; break; }", "if (standable(x + d[0], y + d[1], z + 1) || standable(x + d[0], y + d[1], z - 1)) { if (TREADS[MAT[cV[cI(x, y, z - 1)]].cls]) cSTAIR[cI(x, y, z - 1)] = 1; break; }")
rep("function markStairs() {", "const TREADS = { masonry: 1, wood: 1, white: 1, plaster: 1, adobe: 1 };\nfunction markStairs() {")
open('realm/src/world.js', 'w').write(s)
for w in ['MAP.start', 'MAP.places', 'MAP.level', 'DIRS', 'hero.', 'PLACES', '$(', 'markStairs', 'PREV', 'turn()', 'behindList', 'hudLabel', 'held', 'drawUnit(']:
    print(w, s.count(w), [s[:m.start()].count('\n') + 1 for m in re.finditer(re.escape(w), s)][:12])
