// ===== Assets: sheet loading, recolouring, custom pixel sprites, icons =====
const IMG = {};
const TW = 16, TH = 17;
function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function loadAssets(cb) {
  const names = Object.keys(ASSET_DATA); let n = 0;
  names.forEach(k => {
    const im = new Image();
    im.onload = () => { const c = mkCanvas(im.width, im.height); c.getContext('2d').drawImage(im, 0, 0); IMG[k] = c; if (++n === names.length) cb(); };
    im.src = ASSET_DATA[k];
  });
}
const PAL = {
  k: '#302c2e', K: '#5a5353', g: '#7d7071', G: '#a0938e', w: '#cfc6b8', W: '#ffffff',
  r: '#a93b3b', R: '#e6482e', o: '#f47e1b', y: '#f4b41b', Y: '#fff275',
  n: '#397b44', N: '#71aa34', l: '#b6d53c', b: '#3978a8', B: '#71aad8', c: '#8aebf1',
  p: '#564064', P: '#8e478c', m: '#cd6093', d: '#5e3643', D: '#7a444a', t: '#a05b53', T: '#bf7958',
  s: '#eea160', S: '#f4cca1', e: '#4a3518', E: '#775b34', f: '#946d39', F: '#b68f2e',
};
const TIER_PAL = [
  ['#7c8d9a', '#657581', '#4f5a66'], ['#f0cf6b', '#d9ac3b', '#917b42'], ['#e3eef7', '#a8c5e1', '#6e9ccc'],
  ['#8f7ca2', '#705d84', '#463c5a'], ['#7cc93a', '#4b9920', '#175923'], ['#e0715a', '#c0392b', '#7d1a12'],
];
const TIER_NAMES = ['Iron', 'Gilded', 'Frostsilver', 'Duskwrought', 'Wyrmscale', 'Emberforged'];
function drawArt(ctx, rows, ox, oy, pal3) {
  for (let y = 0; y < rows.length; y++) {
    const r = rows[y];
    for (let x = 0; x < r.length; x++) {
      const ch = r[x]; if (ch === '.' || ch === ' ') continue;
      let col = ch === 'L' ? pal3[0] : ch === 'M' ? pal3[1] : ch === 'X' ? pal3[2] : PAL[ch];
      if (!col) continue;
      ctx.fillStyle = col; ctx.fillRect(ox + x, oy + y, 1, 1);
    }
  }
}
// --- custom world sprites (16x17, drawn like props one block above the ground) ---
const E16 = '................';
function pad17(rows, top) { const out = []; for (let i = 0; i < top; i++) out.push(E16); rows.forEach(r => out.push(r)); while (out.length < 17) out.push(E16); return out; }
const WORLD_ART = {
  bell: pad17(['....KKKKKKKK....', '....K..ee..K....', '....K.eFFe.K....', '....K.eFFe.K....', '....KeFFFFeK....', '....KeFyFFeK....', '....eFFyFFFe....', '....eFyFFFFe....', '...eeeeeeeeee...', '....K..ee..K....', '....K......K....', '...KKK....KKK...'], 2),
  chest: pad17(['....eeeeeeee....', '...eFfFFFFfFe...', '...efffyyfffe...', '...eeeeykeeee...', '...eEfEyyEfEe...', '...eEfEEEEfEe...', '...eEfEEEEfEe...', '....eeeeeeee....'], 6),
  chestopen: pad17(['....eeeeeeee....', '...eEEEEEEEEe...', '...eEkkkkkkEe...', '...eEkyykykEe...', '...eeeeeeeeee...', '...ekkkkkkkke...', '...eeeeykeeee...', '...eEfEyyEfEe...', '...eEfEEEEfEe...', '...eEfEEEEfEe...', '....eeeeeeee....'], 3),
  barrel: pad17(['.....eeeeee.....', '....eEffffEe....', '....KKKKKKKK....', '....eEffffEe....', '....eEffffEe....', '....eEffffEe....', '....KKKKKKKK....', '....eEffffEe....', '.....eeeeee.....'], 5),
  crate: pad17(['....eeeeeeee....', '....efffffFe....', '....efeEEefe....', '....ffEeeEff....', '....ffEeeEff....', '....efeEEefe....', '....eFfffffe....', '....eeeeeeee....'], 6),
  sign: pad17(['...eeeeeeeeee...', '...efFFFFFFfe...', '...efkFkkFkfe...', '...efFFFFFFfe...', '...eeeeeeeeee...', '.......Ee.......', '.......Ee.......', '.......Ee.......', '.......Ee.......'], 5),
  stairs: pad17(['......KKKK......', '....KKkkkkKK....', '..KKkkkkggkkKK..', '..KKkkggkkkkKK..', '....KKkkkkKK....', '......KKKK......'], 10),
  fountain: pad17(['.......cc.......', '......cBBc......', '.......cc.......', '....gGGccGGg....', '...gGccBBccGg...', '...gGcBBBBcGg...', '...KgGGGGGGgK...', '...KKggggggKK...', '....KKKKKKKK....', '.....KKKKKK.....'], 3),
  altar: pad17(['.......yy.......', '......yYYy......', '.......yy.......', '...wwwwwwwwww...', '...GwwwwwwwwG...', '....GGGGGGGG....', '....gGGGGGGg....', '....gGGGGGGg....', '...gggggggggg...', '...KKKKKKKKKK...'], 4),
  obelisk: pad17(['.......cc.......', '......cGGc......', '......GGgg......', '......GGgg......', '......GcgK......', '......GGgK......', '......GcgK......', '......GGgK......', '......GcgK......', '......GGgK......', '.....GGGggK.....', '.....GGGggK.....', '....KKKKKKKK....'], 1),
  torch: pad17(['.......o........', '......oyo.......', '......yYy.......', '.......o........', '......KKK.......', '.......K........', '.......K........', '.......K........', '.......K........', '......KKK.......'], 4),
  torch2: pad17(['........o.......', '.......oy.......', '......oYyo......', '.......yo.......', '......KKK.......', '.......K........', '.......K........', '.......K........', '.......K........', '......KKK.......'], 4),
  bones: pad17(['....w.....w.....', '.....ww.ww......', '......www.......', '.....ww.ww..ww..', '....w.....wwkw..', '............ww..'], 9),
  gold: pad17(['......yYy.......', '.....yYyyy......', '....yyyFyYy.....', '....FyFyyFF.....', '.....FFFFF......'], 9),
  mushroom: pad17(['.....rr.........', '....rRWr...rr...', '....rrrr..rWRr..', '.....ww...rrrr..', '.....ww....ww...', '...........ww...'], 8),
  tent: pad17(['.......ww.......', '......wSSw......', '.....wSSSSw.....', '....wSSkkSSw....', '...wSSSkkSSSw...', '..wSSSkkkkSSSw..', '..wSSSkkkkSSSw..', '..TTTTkkkkTTTT..'], 5),
  banner: pad17(['......KK........', '......KrRRRr....', '......KrRyRr....', '......KrRRRr....', '......KrRRr.....', '......Krr.......', '......K.........', '......K.........', '......K.........', '......K.........', '......K.........', '.....KKK........'], 2),
  lever: pad17(['.........r......', '........K.......', '.......K........', '......KK........', '.....gGGg.......', '.....KKKK.......'], 8),
  portal: pad17(['......PPPP......', '....PPmmmmPP....', '...PmmccccmmP...', '...PmccWWccmP...', '...PmccWWccmP...', '...PmmccccmmP...', '....PPmmmmPP....', '......PPPP......', '................', '....KKKKKKKK....'], 3),
  well: pad17(['....eeeeeeee....', '....e......e....', '....e..KK..e....', '....e..KK..e....', '...gGGGGGGGGg...', '...gGbbbbbbGg...', '...KgGGGGGGgK...', '...KKggggggKK...', '....KKKKKKKK....'], 4),
  statue: pad17(['......GGG.......', '......GwG.......', '......GGG.......', '.....GGGGG......', '....GGGGGgG.....', '....G.GGg.G.....', '......GGg.......', '......G.g.......', '......G.g.......', '....gGGGGgg.....', '....KKKKKKK.....'], 2),
  cage: pad17(['....KKKKKKKK....', '....K.K.K.KK....', '....K.K.K.KK....', '....K.K.K.KK....', '....K.K.K.KK....', '....K.K.K.KK....', '....K.K.K.KK....', '....KKKKKKKK....'], 6),
  web: pad17(['...w...w...w....', '....w..w..w.....', '..wwwwwwwwwww...', '....w..w..w.....', '...w.wwwww.w....', '..w..w.w.w..w...', '.....w.w.w......'], 6),
  lilypad: pad17(['......nnn.......', '....nnNNNnn.....', '....nNNmNNn.....', '.....nnnnn......'], 11),
};
// --- item icon art 8x8 ---
const ICON_ART = {
  dagger: ['......LL', '.....LM.', '....LM..', '...LM...', '.dDM....', '..Dd....', '.d.D....', '........'],
  axe: ['....LL..', '...LLMM.', '...LMMM.', '....eMX.', '...e..X.', '..e.....', '.e......', 'e.......'],
  mace: ['.....LL.', '....LMML', '....MMXL', '....eXX.', '...e....', '..e.....', '.e......', 'e.......'],
  staff: ['.....LL.', '....L.ML', '.....eM.', '....e...', '...e....', '..e.....', '.e......', 'e.......'],
  helm: ['........', '..LLLL..', '.LMMMML.', '.LMMMMM.', '.LXkkXM.', '.MX..XM.', '.MX..XM.', '........'],
  plate: ['........', '.LL..LL.', '.LMLLMX.', '.LMMMMX.', '..MMMX..', '..MMMX..', '..MXXX..', '........'],
  chain: ['........', '.GG..GG.', '.GgGGgK.', '.gLgLgK.', '..gLgK..', '..LgLK..', '..gKKK..', '........'],
  leather: ['........', '.TT..TT.', '.TtTTtd.', '.TtLLtd.', '..ttLd..', '..tttd..', '..tddd..', '........'],
  boots: ['........', '..MM....', '..MM....', '..MM....', '..MML...', '..MMMLL.', '..XXXXX.', '........'],
  gloves: ['........', '..L.L.L.', '..M.M.M.', '.LMMMMM.', '.LMMMMX.', '..MMMX..', '..XXXX..', '........'],
  cloak: ['........', '..MMMM..', '.MLMMXM.', '.MLMMXM.', '.MLMMXM.', '.MLMMXX.', '.M.MX.X.', '........'],
  ring: ['........', '...LL...', '..yMMy..', '.y....y.', '.y....y.', '..y..y..', '...yy...', '........'],
  amulet: ['.y....y.', '.y....y.', '..y..y..', '...yy...', '..yLLy..', '..yMMy..', '...yy...', '........'],
  potion: ['...ee...', '...ww...', '...ww...', '..wLLw..', '.wLMMMw.', '.wMMMXw.', '..wwww..', '........'],
  scroll: ['.sSSSSs.', '.SkkkkS.', '.SSSSSS.', '.SkkkSS.', '.SSSSSS.', '.SkkkkS.', '.sSSSSs.', '..s..s..'],
  book: ['........', '.XXXXXX.', '.XMMMMw.', '.XMLLMw.', '.XMLLMw.', '.XMMMMw.', '.XXXXXX.', '........'],
  gem: ['........', '..LLLL..', '.LLMMMM.', '.LMMMMX.', '..MMMX..', '...MX...', '........', '........'],
  key: ['........', '.LL.....', 'L..L....', 'L..LMMMM', '.LL..M.M', '........', '........', '........'],
  food: ['........', '..TTTT..', '.TssssT.', '.TssssT.', '.TsTTsT.', '..TTTT..', '........', '........'],
  herb: ['........', '...L.L..', '..LML...', '...M.L..', '..nM....', '...n....', '..nn....', '........'],
  relic: ['...L....', '...LL...', 'LLLLLLL.', '.LLMLL..', '..LLL...', '.LL.LL..', '.L...L..', '........'],
  letter: ['........', 'wwwwwwww', 'wGwwwwGw', 'wwGwwGww', 'wwwGGwww', 'wwwwwwww', 'wwwwwwww', '........'],
  crown: ['........', 'y..yy..y', 'y.yyyy.y', 'yyRyyRyy', 'yyyyyyyy', 'FFFFFFFF', '........', '........'],
  shard: ['....L...', '...LM...', '..LMM...', '..MMX...', '.LMX....', '.MX.....', '.X......', '........'],
  skull: ['........', '..wwww..', '.wwwwww.', '.wkwwkw.', '.wwwwww.', '..wkkw..', '..w..w..', '........'],
  orb: ['........', '..LLLL..', '.LWLMMM.', '.LLMMMM.', '.MMMMMX.', '.MMMMXX.', '..MXXX..', '........'],
  coin: ['........', '..yyyy..', '.yYyyyF.', '.yyFFyF.', '.yyFFyF.', '.yyyyFF.', '..FFFF..', '........'],
  horn: ['........', '......ww', '.....wSw', '...wwSS.', '.wwSSS..', 'wSSSs...', '.sss....', '........'],
  fang: ['........', '.ww.....', '.wSw....', '..wSw...', '..wSSw..', '...wSSw.', '....wss.', '........'],
  silk: ['........', '..wwww..', '.wWwwGw.', '.wwWwGw.', '.wGwWww.', '.wGGwww.', '..wwww..', '........'],
  idol: ['...yy...', '..yRRy..', '...yy...', '..yyyy..', '.yyFFyy.', '..yyyy..', '.yy..yy.', '........'],
  cup: ['........', '.yyyyyy.', '.yYyyFy.', '.yYyyFy.', '..yyFy..', '...yF...', '..yyFF..', '........'],
  bone: ['........', '.ww...w.', '.wWw.ww.', '..wWw...', '...wWw..', '.ww.wWw.', '.w...ww.', '........'],
  map: ['........', 'SSSSSSSS', 'SsSkSSsS', 'SSkSSrSS', 'SsSSkSSS', 'SSSsSSsS', 'SSSSSSSS', '........'],
  lock: ['........', '..GGGG..', '.G....G.', '.yyyyyy.', '.yyFkyy.', '.yyFkyy.', '.yyyyyy.', '........'],
  hand: ['........', '..S.S.S.', '..S.S.S.', '.SSSSSS.', '.SsSSSs.', '..SSSs..', '..ssss..', '........'],
  bolt: ['....LL..', '...LM...', '..LM....', '.LLLLL..', '...LM...', '..LM....', '.LM.....', '.X......'],
};
const ICON_CACHE = {};
// icon: 'sheet:<col>:<tier>' for shield/spear/sword/bow, or '<art>:<palKey>'
const ICON_PALS = {
  red: ['#f08a7a', '#e6482e', '#a93b3b'], blue: ['#8aebf1', '#3978a8', '#28527a'], yellow: ['#fff275', '#f4b41b', '#b68f2e'],
  orange: ['#f4b41b', '#f47e1b', '#a05b53'], green: ['#b6d53c', '#71aa34', '#397b44'], purple: ['#cd6093', '#8e478c', '#564064'],
  white: ['#ffffff', '#cfc6b8', '#a0938e'], black: ['#7d7071', '#5a5353', '#302c2e'], cyan: ['#e3eef7', '#8aebf1', '#71aad8'],
  empty: ['#e3eef7', '#c8dcec', '#a8c5e1'], brown: ['#bf7958', '#946d39', '#4a3518'], pink: ['#f4cca1', '#cd6093', '#8e478c'],
  fire: ['#f4b41b', '#e6482e', '#7d1a12'], air: ['#e3eef7', '#71aad8', '#3978a8'], water: ['#8aebf1', '#3978a8', '#28527a'],
  earth: ['#b6d53c', '#946d39', '#4a3518'], spirit: ['#fff275', '#eea160', '#a05b53'], mind: ['#f4cca1', '#cd6093', '#8e478c'],
  body: ['#f08a7a', '#a93b3b', '#5e3643'], light: ['#ffffff', '#fff275', '#f4b41b'], dark: ['#8e478c', '#564064', '#302c2e'],
};
function iconCanvas(key) {
  let c = ICON_CACHE[key]; if (c) return c;
  c = mkCanvas(8, 8); const ctx = c.getContext('2d');
  const parts = key.split(':');
  if (parts[0] === 'sheet') ctx.drawImage(IMG.ui, 48 + 8 * (+parts[1]), 40 + 8 * (+parts[2]), 8, 8, 0, 0, 8, 8);
  else if (parts[0] === 'ui') ctx.drawImage(IMG.ui, +parts[1], +parts[2], 8, 8, 0, 0, 8, 8);
  else {
    const art = ICON_ART[parts[0]] || ICON_ART.relic;
    const p = parts[1] == null ? TIER_PAL[0] : (ICON_PALS[parts[1]] || TIER_PAL[+parts[1]] || TIER_PAL[0]);
    drawArt(ctx, art, 0, 0, p);
  }
  ICON_CACHE[key] = c; return c;
}
const ICON_URL = {};
function iconURL(key) { return ICON_URL[key] || (ICON_URL[key] = iconCanvas(key).toDataURL()); }
function iconHTML(key, size, cls) { return '<img class="icon ' + (cls || '') + '" src="' + iconURL(key) + '" style="width:' + (size || 32) + 'px;height:' + (size || 32) + 'px" alt="">'; }

// --- recolouring ---
function rgb2hsl(r, g, b) {
  r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, s = 0; const l = (mx + mn) / 2;
  if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; }
  return [h, s, l];
}
function hsl2rgb(h, s, l) {
  h = ((h % 360) + 360) % 360 / 360;
  if (s === 0) { const v = Math.round(l * 255); return [v, v, v]; }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  const f = t => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
  return [Math.round(f(h + 1 / 3) * 255), Math.round(f(h) * 255), Math.round(f(h - 1 / 3) * 255)];
}
// tint spec: {h: hue shift, s: sat mult, l: light mult, only:[h0,h1] (hue range affected), set: absolute hue}
function recolor(src, tint) {
  const c = mkCanvas(src.width, src.height), ctx = c.getContext('2d'); ctx.drawImage(src, 0, 0);
  if (!tint) return c;
  const tints = Array.isArray(tint) ? tint : [tint];
  const id = ctx.getImageData(0, 0, c.width, c.height), d = id.data;
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue;
    let hsl = rgb2hsl(d[i], d[i + 1], d[i + 2]);
    for (const t of tints) {
      if (t.only) { const h = hsl[0]; if (hsl[1] < 0.12) continue; const a = t.only[0], b = t.only[1]; if (a <= b ? (h < a || h > b) : (h < a && h > b)) continue; }
      if (t.set != null) hsl[0] = t.set; else hsl[0] += t.h || 0;
      hsl[1] = clamp(hsl[1] * (t.s == null ? 1 : t.s), 0, 1); hsl[2] = clamp(hsl[2] * (t.l == null ? 1 : t.l), 0, 1);
      if (t.only) break;
    }
    const rgb = hsl2rgb(hsl[0], hsl[1], hsl[2]); d[i] = rgb[0]; d[i + 1] = rgb[1]; d[i + 2] = rgb[2];
  }
  ctx.putImageData(id, 0, 0); return c;
}
function flipCells(src, cw) {
  const c = mkCanvas(src.width, src.height), ctx = c.getContext('2d');
  for (let x = 0; x < src.width; x += cw) { ctx.save(); ctx.translate(x + cw, 0); ctx.scale(-1, 1); ctx.drawImage(src, x, 0, cw, src.height, 0, 0, cw, src.height); ctx.restore(); }
  return c;
}
// character sheet cache: key -> {n, f, on, of}  (normal, flipped, outlined normal/flipped)
const CHAR_CACHE = {};
function charSheet(tint) {
  const key = tint ? JSON.stringify(tint) : '-';
  let s = CHAR_CACHE[key];
  if (!s) { const n = recolor(IMG.chars, tint); const on = IMG.charso; s = CHAR_CACHE[key] = { n, f: flipCells(n, 16), on, of: null }; }
  return s;
}
let CHARSO_F = null;
function white(src, col) { // flat silhouette (white for hit flashes, dark for outlines)
  const c = mkCanvas(src.width, src.height), ctx = c.getContext('2d'); ctx.drawImage(src, 0, 0);
  ctx.globalCompositeOperation = 'source-in'; ctx.fillStyle = col || '#fff'; ctx.fillRect(0, 0, c.width, c.height); return c;
}
let WSPR = null;         // hand-drawn prop sprites {name: canvas}
let CHARS_WHITE = null, CHARS_WHITE_F = null, CHARS_DARK = null, CHARS_DARK_F = null, CRIT_WHITE = null;
let DECAL = {}, TRUNK = null;
const TILE_SHEETS = {};
function tileSheet(tint) { if (!tint) return IMG.tiles32; return TILE_SHEETS[tint] || (TILE_SHEETS[tint] = recolor(IMG.tiles32, TILE_TINTS[tint])); }
// copies of a tile sheet washed toward the fog colour, for depth and height haze (idx 0 = clear)
const FOG_SHEETS = {};
function fogSheet(tint, idx, col) {
  if (!idx) return tileSheet(tint); const key = (tint || '-') + col, arr = FOG_SHEETS[key] || (FOG_SHEETS[key] = []); let c = arr[idx];
  if (!c) { const src = tileSheet(tint); c = mkCanvas(src.width, src.height); const x = c.getContext('2d'); x.drawImage(src, 0, 0); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = idx / 8; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); arr[idx] = c; }
  return c;
}
const CRIT_SHEETS = {};
function critSheet(tint) { const key = tint ? JSON.stringify(tint) : '-'; return CRIT_SHEETS[key] || (CRIT_SHEETS[key] = recolor(IMG.critters, tint)); }
function buildSprites() {
  buildUnits();
  WSPR = {};
  for (const k in WORLD_ART) { const c = mkCanvas(16, 17); drawArt(c.getContext('2d'), WORLD_ART[k], 0, 0, TIER_PAL[0]); WSPR[k] = c; }
  let c = mkCanvas(16, 17); c.getContext('2d').drawImage(IMG.chars, 0, 32 * 17, 16, 17, 0, 0, 16, 17); WSPR.tomb = c;
  CHARS_WHITE = white(IMG.chars); CHARS_WHITE_F = flipCells(CHARS_WHITE, 16);
  CHARS_DARK = white(IMG.chars, '#1c1622'); CHARS_DARK_F = flipCells(CHARS_DARK, 16);
  CRIT_WHITE = white(IMG.critters);
  { // tree trunk in the pack's bark colours, placed like a sheet prop (32x32, base near y=27)
    const cv = mkCanvas(32, 32), x = cv.getContext('2d'), px = (c, a, y, w, h) => { x.fillStyle = c; x.fillRect(a, y, w, h || 1); };
    px('#241527', 12, 3, 8, 24); px('#241527', 11, 23, 10, 4); px('#241527', 10, 25, 12, 3); px('#241527', 9, 27, 14, 1);
    px('#ad7757', 13, 3, 1, 23); px('#7a4841', 14, 3, 3, 24); px('#4d2b32', 17, 3, 2, 24);
    px('#ad7757', 12, 24, 1, 3); px('#7a4841', 11, 26, 2, 1); px('#4d2b32', 19, 24, 1, 3); px('#4d2b32', 20, 26, 1, 1);
    for (const [a, y] of [[15, 7], [14, 12], [16, 16], [15, 20], [14, 23]]) px('#4d2b32', a, y, 1, 2);
    for (const [a, y] of [[14, 9], [15, 14], [14, 18]]) px('#ad7757', a, y, 1, 2);
    TRUNK = cv;
  }
  CHARSO_F = flipCells(IMG.charso, 16);
  // Decals painted on the two visible faces of a wall slab. A slab picture is 32x32: top face rows 8-23,
  // left face (toward +y) columns 0-15 with its top edge at y = 16 + x/2, right face mirrored; a face is 8px tall.
  // Decal canvases are 32x48 and are drawn 16px above the slab they belong to, so they may reach two slabs up.
  const mk = fn => { const cv = mkCanvas(32, 48), x = cv.getContext('2d'); fn(x); return cv; };
  const face = (x, col, c0, c1, up, down, right) => { x.fillStyle = col; for (let i = c0; i <= c1; i++) { const px = right ? 31 - i : i; const top = 32 + (i >> 1) - up; x.fillRect(px, top, 1, up + down); } };
  for (const side of ['l', 'r']) {
    const R = side === 'r';
    DECAL['door' + side] = mk(x => { face(x, '#241a22', 4, 12, 9, 8, R); face(x, '#7a5134', 5, 11, 8, 8, R); face(x, '#5c3b28', 8, 8, 8, 8, R); face(x, '#f4b41b', 10, 10, 1, 2, R); });
    DECAL['gate' + side] = mk(x => { face(x, '#241a22', 3, 13, 11, 8, R); face(x, '#0c0a10', 4, 12, 10, 8, R); });
    DECAL['win' + side] = mk(x => { face(x, '#241a22', 5, 10, -1, 7, R); face(x, '#6fb7e0', 6, 9, -2, 5, R); face(x, '#241a22', 7, 8, -2, 5, R); face(x, '#6fb7e0', 7, 7, -2, 5, R); });
    DECAL['winlit' + side] = mk(x => { face(x, '#241a22', 5, 10, -1, 7, R); face(x, '#ffe27a', 6, 9, -2, 5, R); });
    DECAL['bars' + side] = mk(x => { face(x, '#0c0a10', 2, 13, 6, 8, R); for (const c of [3, 6, 9, 12]) face(x, '#8a8f98', c, c, 6, 8, R); });
  }
}
// portrait canvas for a hero: head crop of front frame
function portraitURL(row, tint, cond) {
  const key = 'P' + row + JSON.stringify(tint || 0) + (cond || '');
  if (ICON_URL[key]) return ICON_URL[key];
  const s = charSheet(tint).n, c = mkCanvas(10, 10), x = c.getContext('2d');
  x.drawImage(s, 3, row * 17 + 3, 10, 10, 0, 0, 10, 10);
  if (cond === 'dead') { x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(40,40,50,.75)'; x.fillRect(0, 0, 10, 10); }
  else if (cond === 'bad') { x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(90,160,40,.4)'; x.fillRect(0, 0, 10, 10); }
  return (ICON_URL[key] = c.toDataURL());
}
// portrait for any monster definition (hand-drawn sheet or animal atlas), on a 16x17-proportioned canvas
function monURL(d) {
  if (!d.crit) return spriteURL(d.row, d.tint);
  const key = 'C' + d.crit + JSON.stringify(d.tint || 0); if (ICON_URL[key]) return ICON_URL[key];
  const cr = CRIT[d.crit], c = mkCanvas(48, 51), x = c.getContext('2d');
  x.drawImage(critSheet(d.tint), 0, cr.a.idle.SE, cr.w, cr.h, 24 - cr.f.SE[0], 46 - cr.f.SE[1], cr.w, cr.h);
  return (ICON_URL[key] = c.toDataURL());
}
function spriteURL(row, tint, frame) {
  const key = 'S' + row + JSON.stringify(tint || 0) + (frame || 0);
  if (ICON_URL[key]) return ICON_URL[key];
  const s = charSheet(tint).n, c = mkCanvas(16, 17), x = c.getContext('2d');
  x.drawImage(s, (frame || 0) * 16, row * 17, 16, 17, 0, 0, 16, 17);
  return (ICON_URL[key] = c.toDataURL());
}
function uiSliceURL(x, y, w, h) {
  const key = 'U' + x + ',' + y + ',' + w + ',' + h; if (ICON_URL[key]) return ICON_URL[key];
  const c = mkCanvas(w, h); c.getContext('2d').drawImage(IMG.ui, x, y, w, h, 0, 0, w, h); return (ICON_URL[key] = c.toDataURL());
}
