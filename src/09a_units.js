// ===== Unit sprites =====
// A unit is a 256-wide sheet of body cells, heads and loose arms. A frame is put together from one to four rectangles of
// that sheet at fixed offsets from the point where the unit stands (a shape table), and an animation is a list of frames,
// waits and small nudges (a sequence table), each given twice: seen from the front and seen from behind. The other two
// facings are mirrors. Sheets face left; the rest of the game's actors face right.
const UNIT_TICKS = 59; // sequence waits are counted in 59ths of a second
const UNITS = {};
// The sprite file: 16 palettes of 16 colours (15-bit), then 4-bit pixels. 288 rows are stored plain (256 of sprite, then a
// 32-row strip with the portrait); the last 200 rows are packed with a run-length code for transparent pixels.
function unitDecode(b) {
  const pal = []; for (let p = 0; p < 16; p++) { const c = []; for (let i = 0; i < 16; i++) { const v = b[p * 32 + i * 2] | (b[p * 32 + i * 2 + 1] << 8); c.push([(v & 31) << 3, ((v >> 5) & 31) << 3, ((v >> 10) & 31) << 3]); } pal.push(c); }
  const d = b.subarray(512), px = new Uint8Array(256 * 488), nib = [], out = [];
  for (let i = 0; i < 256 * 128; i++) { px[i * 2] = d[i] & 15; px[i * 2 + 1] = d[i] >> 4; }
  for (let i = 0; i < 256 * 16; i++) { const v = d[256 * 128 + i]; px[256 * 456 + i * 2] = v & 15; px[256 * 456 + i * 2 + 1] = v >> 4; }
  for (let i = 36864; i < d.length; i++) nib.push(d[i] >> 4, d[i] & 15);
  for (let j = 0; j < nib.length; j++) {
    if (nib[j]) { out.push(nib[j]); continue; }
    if (j + 1 >= nib.length) continue;
    const s = nib[j + 1]; let l = s;
    if (s === 7 && j + 3 < nib.length) { l = nib[j + 2] + (nib[j + 3] << 4); j += 2; }
    else if (s === 8 && j + 4 < nib.length) { l = nib[j + 2] + (nib[j + 3] << 4) + (nib[j + 4] << 8); j += 3; }
    else if (s === 0 && j + 2 < nib.length) { l = nib[j + 2]; j++; }
    j++; for (let k = 0; k < l; k++) out.push(0);
  }
  for (let i = 0; i + 1 < out.length && i < 256 * 200; i += 2) { px[256 * 256 + i] = out[i + 1]; px[256 * 256 + i + 1] = out[i]; }
  return { pal, px };
}
// the whole sheet painted by a colour function; colour 0 is transparent
function unitPaint(spr, col) {
  const c = mkCanvas(256, 488), x = c.getContext('2d'), id = x.createImageData(256, 488), o = id.data;
  for (let i = 0; i < spr.px.length; i++) { const v = spr.px[i]; if (!v) continue; const q = col(v); o[i * 4] = q[0]; o[i * 4 + 1] = q[1]; o[i * 4 + 2] = q[2]; o[i * 4 + 3] = 255; }
  x.putImageData(id, 0, 0); return c;
}
function buildUnits() {
  for (const k in UNIT_DATA.spr) {
    const spr = unitDecode(Uint8Array.from(atob(UNIT_DATA.spr[k]), c => c.charCodeAt(0)));
    UNITS[k] = { spr, tab: UNIT_DATA.tables.type2, sheets: [], white: unitPaint(spr, () => [255, 255, 255]), dark: unitPaint(spr, () => [28, 22, 34]) };
  }
}
function unitSheet(u, p) { return u.sheets[p] || (u.sheets[p] = unitPaint(u.spr, v => u.spr.pal[p][v])); }
// one frame, back to front; mirror is true for the two right-hand facings
function unitDraw(ctx, sheet, u, f, x, y, mirror) {
  ctx.save(); ctx.translate(x, y); if (mirror) ctx.scale(-1, 1);
  for (const [sx, sy, w, h, dx, dy, m] of u.tab.frames[f]) {
    if (m) { ctx.save(); ctx.translate(dx + (m & 1 ? w : 0), dy + (m & 2 ? h : 0)); ctx.scale(m & 1 ? -1 : 1, m & 2 ? -1 : 1); ctx.drawImage(sheet, sx, sy, w, h, 0, 0, w, h); ctx.restore(); }
    else ctx.drawImage(sheet, sx, sy, w, h, dx, dy, w, h);
  }
  ctx.restore();
}
// where a sequence stands after so many ticks: the frame, how far it has been nudged, and whether it has run out
function unitAt(ops, ticks) {
  let cycle = 0, loops = false; for (const o of ops) { if (typeof o[0] === 'number') cycle += o[1]; else if (o[0] === 'loop') loops = true; }
  let t = loops && cycle ? ticks % cycle : ticks, f = 0, ox = 0, oy = 0, flip = 0;
  for (const o of ops) {
    if (o[0] === 'm') { ox += flip ? -o[1] : o[1]; oy += o[2]; }
    else if (o[0] === 'flip') flip ^= 1;
    else if (typeof o[0] === 'number') { f = o[0]; if (o[1] === 0 || t < o[1]) return { f, ox, oy, flip, done: false }; t -= o[1]; }
  }
  return { f, ox: 0, oy: 0, flip: 0, done: true };
}
// ---- the party on the map ----
const HERO_UNIT = 'viking_f1';
// start an action sequence for a hero; attacks come at three heights, chosen by where the target stands
function heroAct(v, key, mo) {
  if (mo) { const dz = tileH(G.map, mo.x, mo.y) - heroZ(v); key += dz > 0.5 ? 0 : dz < -0.5 ? 2 : 1; }
  v.act = key; v.actT = 0;
}
function heroPose(i, v, ch, time) {
  const S = UNITS[HERO_UNIT].tab.seqs, side = v.face & 2 ? 'b' : 'f', still = k => ({ f: S[k][side].find(o => typeof o[0] === 'number')[0], ox: 0, oy: 0, flip: 0 });
  if (ch.hp <= 0 || ch.cond.dead || ch.cond.uncon) return still('down');
  if (ch.cond.stone || ch.cond.para) return still('frozen');
  if (ch.cond.sleep) return still('sleep');
  if (v.flash > 0) return still('hurt');
  if (v.act && S[v.act]) { const p = unitAt(S[v.act][side], v.actT * UNIT_TICKS * 1.5); if (!p.done) return p; }
  if (G.party.mv) return unitAt(S.walkFast[side], time * PARTY_SPEED * 16 + i * 8); // one stride to a tile
  if (ch.hp < maxHP(ch) * 0.25) return still('critical');
  return { f: side === 'b' ? 8 : 2, ox: 0, oy: 0, flip: 0 };
}
function drawHeroUnit(ctx, i, v, ch, fx, fy, time, selected) {
  const u = UNITS[HERO_UNIT], p = heroPose(i, v, ch, time), mirror = !(v.face & 1) !== !!p.flip;
  const x = fx + (v.face & 1 ? p.ox : -p.ox), y = fy - 2 + p.oy, rim = selected ? u.white : u.dark;
  if (ch.cond.stone) ctx.globalAlpha = 0.55;
  for (const [qx, qy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) unitDraw(ctx, rim, u, p.f, x + qx, y + qy, mirror);
  unitDraw(ctx, v.flash > 0 ? u.white : unitSheet(u, i % 5), u, p.f, x, y, mirror);
  ctx.globalAlpha = 1;
}
