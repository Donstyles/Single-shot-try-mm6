// ===== Isometric renderer: 32px block tiles, one height level = 8px, hand-drawn actors shown double size =====
const RN = { cv: null, ctx: null, ov: null, octx: null, W: 0, H: 0, zoom: 3, camX: 0, camY: 0, shake: 0, flash: 0, flashCol: '#fff', time: 0, hover: null, userZoom: 0 };
const FX = { parts: [], floats: [], projs: [], rings: [] };
const AS = 2; // actor scale
function resizeView() {
  applyOrientation();
  const wrap = $('view'), cw = wrap.clientWidth, ch = wrap.clientHeight;
  // fingers need bigger tiles than a mouse does
  let z = clamp(Math.round(IS_TOUCH ? Math.min(cw / 380, ch / 175) : Math.min(cw / 430, ch / 242)), 1, 6);
  if (G.map && G.map.tall && z > 2) z--; // stand further back where the climb itself is the sight
  z = clamp(z + RN.userZoom, 1, 8); // the view is fixed: the world is meant to be bigger than the window (userZoom is for the test scripts)
  RN.zoom = z; RN.W = Math.ceil(cw / z); RN.H = Math.ceil(ch / z);
  RN.cv.width = RN.W; RN.cv.height = RN.H; RN.cv.style.width = RN.W * z + 'px'; RN.cv.style.height = RN.H * z + 'px';
  const dpr = window.devicePixelRatio || 1; RN.dpr = dpr;
  RN.ov.width = Math.ceil(cw * dpr); RN.ov.height = Math.ceil(ch * dpr); RN.ov.style.width = cw + 'px'; RN.ov.style.height = ch + 'px';
  RN.dark = mkCanvas(RN.W, RN.H);
  if (!RN.mask) { // block silhouette (top diamond + side faces) used to darken single tiles
    const sc = mkCanvas(32, 32), sx = sc.getContext('2d'); sx.fillStyle = '#000';
    for (let r = 0; r < 16; r++) { const hw = r < 8 ? 2 + r * 2 : 2 + (15 - r) * 2; sx.fillRect(16 - hw, 8 + r, hw * 2, 1); }
    for (let r = 0; r < 8; r++) for (let c = 0; c < 32; c++) { const top = 16 + (c < 16 ? c >> 1 : (31 - c) >> 1); sx.fillRect(c, top + r, 1, 1); }
    RN.mask = sc;
  }
  RN.ctx.imageSmoothingEnabled = false;
}
// world tile (float) -> world pixel of the surface centre
function wpx(x, y) { return (x - y) * 16 + 16; }
function wpy(x, y, z) { return (x + y) * 8 - z * 8 + 16; }
function tileH(m, x, y) { const xi = Math.round(x), yi = Math.round(y); if (!inMap(m, xi, yi)) return 0; const i = yi * m.w + xi; return m.h[i] - (TILEDEF[m.t[i]].liq ? 0.5 : 0); }
function facingFrom(dx, dy, prev) {
  const sx = dx - dy, sy = dx + dy; let back = prev & 2 ? 1 : 0, flip = prev & 1;
  if (sy > 0) back = 0; else if (sy < 0) back = 1;
  if (sx > 0) flip = 0; else if (sx < 0) flip = 1;
  // back sprites face up-right unflipped, so a move up-left needs flip; front sprites face down-right unflipped
  return (back ? 2 : 0) | flip;
}
// levels a structure rises above its ground tile
function structTop(m, i) { const s = m.s[i]; if (!s) return 0; if (m.low && m.low[i]) return 1; return STRUCT[s].n + 1 + (m.rise ? m.rise[i] : 0); }
// pick tile under screen pixel (logical px)
function pickTile(m, px, py) {
  const wx = px + RN.camX, wy = py + RN.camY;
  // scan from the front (high z) back: the first column whose top or exposed face covers the pixel wins
  for (let z = m.zTop || 30; z >= (m.zBot || -1); z -= 0.5) {
    const yy = wy + z * 8 - 16, xx = wx - 16;
    const x = Math.round((xx / 16 + yy / 8) / 2), y = Math.round((yy / 8 - xx / 16) / 2);
    if (!inMap(m, x, y)) continue; const i = y * m.w + x; if (!m.t[i]) continue;
    const h = m.h[i] - (TILEDEF[m.t[i]].liq ? 0.5 : 0), top = h + structTop(m, i);
    if (top >= z && z >= h - 1) return { x, y };
  }
  return null;
}
function addFloat(x, y, z, text, col, big) { FX.floats.push({ x, y, z, text, col: col || '#fff', t: 0, big: big ? 1 : 0, ox: (Math.random() - 0.5) * 16 }); }
function addParts(x, y, z, n, col, opt) {
  opt = opt || {};
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.283, sp = (opt.sp || 20) * 2 * (0.4 + Math.random());
    FX.parts.push({ x: wpx(x, y) + (Math.random() - 0.5) * (opt.spread || 4) * 2, y: wpy(x, y, z) - (opt.up || 6) * 2 + (Math.random() - 0.5) * (opt.spread || 4) * 2, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.6 - (opt.rise || 0) * 2, g: (opt.g == null ? 40 : opt.g) * 2, life: (opt.life || 0.5) * (0.6 + Math.random() * 0.6), t: 0, col: Array.isArray(col) ? pick(col) : col, s: (opt.size || 1) * 2 });
  }
}
function addRing(x, y, z, col, rad) { FX.rings.push({ x, y, z, col, t: 0, rad: rad || 2 }); }
function tileIm(ctx, sheet, k, dx, dy) { ctx.drawImage(sheet, (k % 12) * 32, ((k / 12) | 0) * 32, 32, 32, dx, dy, 32, 32); }
// Water uses the pack's slabs, whose surface lies half a level below the land beside them. Shallows are the light
// blue slabs, chosen so that their foam edge faces whichever neighbours are land; water more than five tiles from
// any shore is the dark slab, mostly plain. One picture number per tile is worked out once per map.
const FOAM = [104, 106, 105, 109, 107, 106, 112, 109, 108, 111, 105, 109, 110, 110, 113, 113]; // by land mask: 1 = toward -x, 2 = toward -y, 4 = toward +x, 8 = toward +y
function waterTiles(m) {
  const w = m.w, d = m.d, out = new Uint8Array(w * d), land = (x, y) => { if (x < 0 || y < 0 || x >= w || y >= d) return 0; const t = m.t[y * w + x]; return t && !TILEDEF[t].liq && !TILEDEF[t].bridge ? 1 : 0; };
  for (let y = 0; y < d; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x; if (!m.t[i] || !TILEDEF[m.t[i]].liq) continue;
    const mask = land(x - 1, y) | (land(x, y - 1) << 1) | (land(x + 1, y) << 2) | (land(x, y + 1) << 3);
    let deep = !mask; for (let oy = -5; oy <= 5 && deep; oy++) for (let ox = -5; ox <= 5; ox++) if (land(x + ox, y + oy)) { deep = false; break; }
    const v = m.v[i]; out[i] = deep ? (v < 196 ? 92 : v < 222 ? 93 : v < 246 ? 94 : 90) : FOAM[mask];
  }
  return out;
}
function drawWorld(dt) {
  const ctx = RN.ctx, m = G.map, W = RN.W, H = RN.H; if (!m) return;
  RN.time += dt; const time = RN.time;
  const P_ = G.party;
  // camera
  const lead = P_.vis[0]; const lz = tileH(m, lead.x, lead.y);
  let tx = wpx(lead.x, lead.y) - W / 2, ty = wpy(lead.x, lead.y, lz) - H / 2 - 12;
  if (RN.camSnap) { RN.camX = tx; RN.camY = ty; RN.camSnap = false; } else { const k = 1 - Math.pow(0.001, dt); RN.camX += (tx - RN.camX) * k; RN.camY += (ty - RN.camY) * k; }
  let camX = Math.round(RN.camX), camY = Math.round(RN.camY);
  if (RN.shake > 0) { camX += Math.round((Math.random() - 0.5) * RN.shake * 4); camY += Math.round((Math.random() - 0.5) * RN.shake * 4); RN.shake = Math.max(0, RN.shake - dt * 14); }
  RN.cx = camX; RN.cy = camY;
  ctx.globalAlpha = 1; ctx.fillStyle = m.outdoor ? '#15151f' : (m.amb || '#0a0810'); ctx.fillRect(0, 0, W, H);
  const base = IMG.tiles32, w = m.w, hgt = m.h, mt = m.t, ms = m.s, mp = m.p, mv = m.v;
  const wimg = m.wimg || (m.wimg = waterTiles(m));
  const uMin = Math.floor((camX - 32) / 16), uMax = Math.ceil((camX + W) / 16);
  const tall = m.tall ? 1 : 0, relief = m.relief ? 1 : 0, VD = tall ? 26 : 2, LD = tall ? 26 : relief ? 16 : 10;
  const dMin = Math.floor((camY - 48) / 8) + Math.min(0, m.zBot || 0), dMax = Math.ceil((camY + H + 190) / 8) + (m.zTop || 0);
  // tall maps: everything well below the party sinks into haze, everything far above dims to a silhouette
  let lzf = lz; if ((tall || relief) && P_.mv) lzf = lerp(tileH(m, lead.fx, lead.fy), tileH(m, lead.tx, lead.ty), Math.min(1, P_.mv.t));
  const fogOf = z => { const dz = z - lzf; if (dz < 0) { const f = (-dz - 3) / 22; return f <= 0 ? 0 : f >= 1 ? 8 : Math.round(f * 8); } const f = (dz - 6) / 26; return f <= 0 ? 0 : Math.min(6, Math.round(f * 8)); };
  // in hill country, ground well below the party lies in a little shadow, so that looking down reads as depth
  const SH = tall ? (tint, z) => { const k = fogOf(z); return k >= 8 ? null : fogSheet(tint, k, m.fog); } : relief ? (tint, z) => { const dz = lzf - z - 2; return dz < 2 ? tileSheet(tint) : fogSheet(tint, dz >= 14 ? 3 : dz >= 8 ? 2 : 1, '#141c34'); } : tint => tileSheet(tint);
  const TI = (sh, k, dx, dy) => { if (sh) ctx.drawImage(sh, (k % 12) * 32, ((k / 12) | 0) * 32, 32, 32, dx, dy, 32, 32); };
  // entity buckets
  const nb = dMax - dMin + 1; const buckets = RN.buckets || (RN.buckets = []); for (let i = 0; i < nb; i++) { if (buckets[i]) buckets[i].length = 0; else buckets[i] = []; }
  const put = (e, x, y) => { if (tall && e.k !== 'hero' && fogOf(tileH(m, x, y)) >= 5) return; const d = Math.ceil(x + y - 0.01) - dMin; if (d >= 0 && d < nb) buckets[d].push(e); };
  for (let k = 3; k >= 0; k--) { const v = P_.vis[k]; if (k && cheb(v.x, v.y, lead.x, lead.y) < 0.05 && !P_.mv) continue; put({ k: 'hero', i: k, x: v.x, y: v.y }, v.x, v.y); }
  const indoor = !m.outdoor;
  for (const mo of m.mons) { if (mo.hp <= 0 && !mo.dieT) continue; if (indoor && !m.vis[Math.round(mo.vy) * w + Math.round(mo.vx)]) continue; put({ k: 'mon', o: mo, x: mo.vx, y: mo.vy }, mo.vx, mo.vy); }
  for (const o of m.objs) { if (o.gone) continue; if (indoor && !m.seen[o.y * w + o.x]) continue; put({ k: 'obj', o, x: o.x, y: o.y }, o.x, o.y); }
  const pd = lead.x + lead.y, pu = lead.x - lead.y;
  const night = G.nightK || 0; const lights = RN.lights || (RN.lights = []); lights.length = 0;
  const hov = RN.hover, MK = IMG.marks;
  const tg = G.target && G.target.hp > 0 ? G.target : null, mkT = tg ? tg.y * w + tg.x : -1; const pth = P_.path, mkD = pth && pth.length ? pth[pth.length - 1][1] * w + pth[pth.length - 1][0] : -1; const mkP = G.pick && G.pick.type === 'tile' && hov ? hov.y * w + hov.x : -1;
  for (let d = dMin; d <= dMax; d++) {
    for (let u = uMin + ((uMin + d) & 1); u <= uMax; u += 2) {
      const x = (d + u) >> 1, y = (d - u) >> 1;
      if (x < 0 || y < 0 || x >= w || y >= m.d) continue;
      const i = y * w + x, t = mt[i]; if (!t) continue;
      if (indoor && !m.seen[i]) continue;
      const td = TILEDEF[t], h = hgt[i], ax = u * 16 - camX, ay = d * 8 - h * 8 - camY;
      if (ay > H + 100 || (tall && ay + 250 < 0)) continue;
      let fr = h - VD, fl = h - VD;
      if (x + 1 < w && mt[i + 1]) fr = hgt[i + 1] - (TILEDEF[mt[i + 1]].liq ? 1 : 0);
      if (y + 1 < m.d && mt[i + w]) fl = hgt[i + w] - (TILEDEF[mt[i + w]].liq ? 1 : 0);
      let low = Math.max(fr < fl ? fr : fl, h - LD), veil = false; if (td.bridge && low < h - 2) low = h - 2; const s = ms[i], v = mv[i];
      if (s) { // the ground under a wall is the wall itself
        const sd = STRUCT[s];
        for (let z = low + 1; z <= h; z++) TI(SH(sd.wt, z), sd.wall, ax, d * 8 - z * 8 - camY);
      } else if (td.liq) {
        const sh = tileSheet(td.tint), wi = wimg[i] || 104;
        tileIm(ctx, sh, wi, ax, ay);
        if (wi < 104 && ((v + ((time * 1.2) | 0)) & 31) === 0) tileIm(ctx, sh, 82 + (v & 3), ax, ay - 4);
        if (td.glow && (x + y) % 3 === 0) lights.push(ax + 16, ay + 20, 46, 1);
      } else {
        if (td.bridge && m.under && m.under[i] != null && h > m.under[i] + 1) { const uh = m.under[i]; tileIm(ctx, base, 104, ax, d * 8 - uh * 8 - camY); low = h - 2; }
        // ground in front of the party that would stand over them is drawn thin, so they are never lost behind a hill
        const kd = d - pd, cut = relief && kd > 0 && kd < 16 && h > lz + kd - 2 && Math.abs(u - pu) <= 2 ? lz + kd - 2 : 1e9;
        if (h - 1 > low) { const ft = td.fill != null && !td.ft ? null : td.tint, fim = td.fill != null ? td.fill : td.im[0], fn = td.fillN || 1, rock = td.fill === 0;
          for (let z = low + 1; z < h; z++) { if (z > cut) ctx.globalAlpha = 0.28; TI(SH(ft, z), fim + (fn > 1 ? (v + z * 5) % fn : 0), ax, d * 8 - z * 8 - camY); } }
        const set = td.edge && (fr < h || fl < h) ? td.edge : td.im;
        if (h > cut) { ctx.globalAlpha = 0.28; veil = true; }
        TI(SH(td.tint, h), set[v % set.length], ax, ay); ctx.globalAlpha = 1;
      }
      if (!indoor) { const e = Math.min(x, y, w - 1 - x, m.d - 1 - y); if (e < 3) { ctx.globalAlpha = (3 - e) * 0.22; ctx.drawImage(RN.mask, ax, ay + (td.liq ? 4 : 0)); ctx.globalAlpha = 1; } }
      if (indoor && m.vis[i] === 0 && !s) { /* remembered but not visible: darken */ ctx.globalAlpha = 0.5; ctx.drawImage(RN.mask, ax, ay + (td.liq ? 4 : 0)); ctx.globalAlpha = 1; }
      // hover / markers on surface
      const my = ay + (td.liq ? 12 : 8);
      if (hov && hov.x === x && hov.y === y && !s) ctx.drawImage(MK, hov.gold ? 16 : 0, 16, 16, 9, ax, my - 1, 32, 18);
      if (i === mkT) ctx.drawImage(MK, 0, 8, 16, 7, ax, my + 1, 32, 14); else if (i === mkP) ctx.drawImage(MK, 16, 8, 16, 7, ax, my + 1, 32, 14); else if (i === mkD) ctx.drawImage(MK, 0, 0, 16, 7, ax, my + 1, 32, 14);
      const ev = m.ev[i]; if (ev && ev.type === 'trap' && ev.found && !ev.done) ctx.drawImage(MK, 0, 8, 16, 7, ax, my + 1, 32, 14);
      // structure: n wall slabs and a roof
      if (s) {
        const sd = STRUCT[s], n = sd.n;
        if (m.low && m.low[i]) { TI(SH(sd.rt, h + 1), sd.roof, ax, ay - 8); if (indoor && m.vis[i] === 0) { ctx.globalAlpha = 0.5; ctx.drawImage(RN.mask, ax, ay - 8); ctx.globalAlpha = 1; } } else {
          const rise = m.rise ? m.rise[i] : 0, k = d - pd; let fade = false;
          if (k > 0 && k <= n + 6 && Math.abs(u - pu) <= 2) fade = true;
          if (!fade && hov && hov.x + hov.y < d && d - hov.x - hov.y <= n + rise + 3 && Math.abs(u - (hov.x - hov.y)) <= 1) fade = true;
          if (fade) ctx.globalAlpha = 0.3;
          for (let b = 1; b <= n; b++) TI(SH(sd.wt, h + b), sd.wall, ax, ay - b * 8);
          for (let b = n + 1; b <= n + 1 + rise; b++) TI(SH(sd.rt, h + b), sd.roof, ax, ay - b * 8);
          const dc = m.decals[i]; if (dc) for (let q = 0; q < dc.length; q++) { let nm = dc[q][0]; const dy = ay - (dc[q][1] + 1) * 8 - 16; if (night > 0.5 && nm.startsWith('win')) { lights.push(ax + (nm.endsWith('l') ? 8 : 24), dy + 38, 26, 0); nm = 'winlit' + nm.slice(3); } ctx.drawImage(DECAL[nm], ax, dy); }
          if (fade) ctx.globalAlpha = 1;
          else if (indoor && m.vis[i] === 0) { ctx.globalAlpha = 0.45; ctx.drawImage(RN.mask, ax, ay - (n + 1) * 8); ctx.globalAlpha = 1; }
        }
      }
      const p = mp[i];
      if (p) {
        const pdf = PROPDEF[p]; if (pdf.light) lights.push(ax + 16, ay + 6, 76, 0); if (veil) ctx.globalAlpha = 0.28;
        if (pdf.w) { if (tall && fogOf(h) >= 5) continue; const spr = (pdf.w2 && ((time * 6 + x) | 0) & 1) ? WSPR[pdf.w2] : WSPR[pdf.w]; ctx.drawImage(spr, 0, 0, 16, 17, ax, ay - 10 + (td.liq ? 4 : 0), 32, 34); }
        else if (pdf.flat) { if (wimg[i] && wimg[i] < 104) tileIm(ctx, tileSheet(td.tint), pdf.im, ax, ay - 4); } // rocks stand in deep water only
        else {
          const py = ay - 8 + (td.liq ? 4 : 0); let fade = false;
          if (pdf.tall) { const k = d - pd; if (k > 0 && k <= (pdf.big ? 9 : 5) && Math.abs(u - pu) <= (pdf.big ? 2 : 1)) { fade = true; ctx.globalAlpha = 0.35; } }
          if (pdf.top) { const tsh = SH(pdf.toptint, h) || base, nv = pdf.top[2] || 1, t0 = pdf.top[0], r = pdf.top[1]; ctx.drawImage(TRUNK, ax, py); if (pdf.big) { ctx.drawImage(TRUNK, ax, py - 14); for (const [qx, qy, qv] of [[-15, 8, 0], [15, 7, 2], [0, 12, 4], [-8, -5, 1], [8, -6, 3], [0, -16, 5]]) tileIm(ctx, tsh, t0 + (v >> qv) % nv, ax + qx, py - r + qy); } else if (pdf.bare) tileIm(ctx, tsh, t0, ax, py - r); else { tileIm(ctx, tsh, t0 + v % nv, ax - 9, py - r + 4); tileIm(ctx, tsh, t0 + (v >> 2) % nv, ax + 9, py - r + 3); tileIm(ctx, tsh, t0 + (v >> 4) % nv, ax, py - r - 7); } }
          else TI(SH(pdf.tint, h + 1), pdf.im, ax, py);
          if (fade) ctx.globalAlpha = 1;
        }
        if (veil) ctx.globalAlpha = 1;
      }
    }
    const b = buckets[d - dMin]; if (b && b.length) for (let q = 0; q < b.length; q++) drawEntity(ctx, b[q], camX, camY, time);
  }
  // shop signs
  if (m.signs) for (const s of m.signs) {
    const ax = (s.x - s.y) * 16 - camX, ay = (s.x + s.y) * 8 - s.z * 8 - camY; if (ax < -40 || ax > W || ay < -40 || ay > H + 40) continue;
    const bob = Math.round(Math.sin(time * 2 + s.x) * 1.5);
    ctx.fillStyle = '#302c2e'; ctx.fillRect(ax + 6, ay - 14 + bob, 20, 20); ctx.fillStyle = '#dbcb9b'; ctx.fillRect(ax + 7, ay - 13 + bob, 18, 18);
    ctx.drawImage(iconCanvas(s.icon), 0, 0, 8, 8, ax + 8, ay - 12 + bob, 16, 16);
    const qm = s.bid && bldMark(s.bid); if (qm) { const b2 = Math.round(Math.sin(time * 4) * 2); ctx.fillStyle = '#302c2e'; ctx.fillRect(ax + 12, ay - 34 + b2, 8, 16); ctx.fillStyle = qm === '!' ? '#f4b41b' : '#8aebf1'; ctx.fillRect(ax + 14, ay - 32 + b2, 4, 8); ctx.fillRect(ax + 14, ay - 22 + b2, 4, 2); }
  }
  // projectiles
  for (const pr of FX.projs) {
    const sx = wpx(pr.x, pr.y) - camX, sy = wpy(pr.x, pr.y, pr.z) - 14 - camY - Math.sin(pr.k * Math.PI) * (pr.arc || 0) * 2;
    ctx.fillStyle = pr.col2 || '#fff'; ctx.fillRect(Math.round(sx - pr.dx * 4), Math.round(sy - pr.dy * 4), 2, 2); ctx.fillRect(Math.round(sx - pr.dx * 7), Math.round(sy - pr.dy * 7), 2, 2);
    ctx.fillStyle = pr.col; const s = (pr.size || 2) * 2; ctx.fillRect(Math.round(sx - s / 2), Math.round(sy - s / 2), s, s);
    if (pr.glow) { ctx.globalAlpha = 0.35; ctx.fillRect(Math.round(sx - s), Math.round(sy - s), s * 2, s * 2); ctx.globalAlpha = 1; }
  }
  for (const p of FX.parts) { ctx.globalAlpha = clamp(1 - p.t / p.life, 0, 1); ctx.fillStyle = p.col; ctx.fillRect(Math.round(p.x - camX), Math.round(p.y - camY), p.s, p.s); }
  ctx.globalAlpha = 1;
  for (const r of FX.rings) {
    const k = r.t / 0.45, rad = r.rad * 16 * k, cx = wpx(r.x, r.y) - camX, cy = wpy(r.x, r.y, r.z) - camY; ctx.fillStyle = r.col; ctx.globalAlpha = 1 - k;
    for (let a = 0; a < 36; a++) { const an = a / 36 * 6.283; ctx.fillRect(Math.round(cx + Math.cos(an) * rad), Math.round(cy + Math.sin(an) * rad * 0.5), 2, 2); }
    ctx.globalAlpha = 1;
  }
  // lighting
  const LX = wpx(lead.x, lead.y) - camX, LY = wpy(lead.x, lead.y, lz) - 12 - camY;
  if (m.outdoor) {
    if (night > 0.02) {
      ctx.globalCompositeOperation = 'multiply'; const k = night;
      ctx.fillStyle = 'rgb(' + Math.round(lerp(255, 104, k)) + ',' + Math.round(lerp(255, 116, k)) + ',' + Math.round(lerp(255, 178, k)) + ')'; ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      const glow = (sx, sy, r, a, col) => { const g = ctx.createRadialGradient(sx, sy, 1, sx, sy, r); g.addColorStop(0, 'rgba(' + col + ',' + a + ')'); g.addColorStop(1, 'rgba(' + col + ',0)'); ctx.fillStyle = g; ctx.fillRect(sx - r, sy - r, r * 2, r * 2); };
      for (let q = 0; q < lights.length; q += 4) glow(lights[q], lights[q + 1], lights[q + 2] + Math.sin(time * 6 + q) * 2.5, (lights[q + 3] ? 0.5 : 0.42) * night, lights[q + 3] ? '255,90,30' : '255,170,80');
      glow(LX, LY, partyBuff('torch') ? 120 : 72, 0.2 * night, '255,220,170');
      for (const pr of FX.projs) if (pr.glow) glow(wpx(pr.x, pr.y) - camX, wpy(pr.x, pr.y, pr.z) - 14 - camY, 28, 0.5 * night, '255,220,170');
      ctx.globalCompositeOperation = 'source-over';
    }
    if (G.duskK > 0.02) { ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = 'rgb(255,' + Math.round(lerp(255, 190, G.duskK)) + ',' + Math.round(lerp(255, 150, G.duskK)) + ')'; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over'; }
  } else if (m.vista) {
    // open air inside the mountain's shadow: drifting haze, a dim rim to the view, and warm pools around braziers
    if (!RN.mist) { const c = mkCanvas(160, 56), x = c.getContext('2d'), g = x.createRadialGradient(80, 28, 2, 80, 28, 80); g.addColorStop(0, 'rgba(120,132,176,0.5)'); g.addColorStop(1, 'rgba(120,132,176,0)'); x.fillStyle = g; x.setTransform(1, 0, 0, 0.35, 0, 18); x.fillRect(0, -60, 160, 180); RN.mist = c; }
    ctx.globalCompositeOperation = 'lighter';
    for (let q = 0; q < 7; q++) { const sp = 5 + q * 2.3, mx = ((q * 173 + time * sp - camX * 0.5) % (W + 320) + (W + 320)) % (W + 320) - 160, my = ((q * 97 - camY * 0.35) % (H + 120) + (H + 120)) % (H + 120) - 60; ctx.globalAlpha = 0.16 + 0.07 * Math.sin(time * 0.3 + q); ctx.drawImage(RN.mist, mx, my, 320, 112); }
    ctx.globalAlpha = 1;
    for (let q = 0; q < lights.length; q += 4) { const sx = lights[q], sy = lights[q + 1], r = lights[q + 2] * 0.8 + Math.sin(time * 7 + q) * 3; const g = ctx.createRadialGradient(sx, sy, 1, sx, sy, r); g.addColorStop(0, 'rgba(255,150,60,0.3)'); g.addColorStop(1, 'rgba(255,150,60,0)'); ctx.fillStyle = g; ctx.fillRect(sx - r, sy - r, r * 2, r * 2); }
    ctx.globalCompositeOperation = 'source-over';
    if (!RN.vig || RN.vig.width !== W || RN.vig.height !== H) { const c = mkCanvas(W, H), x = c.getContext('2d'), g = x.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.72); g.addColorStop(0, 'rgba(8,9,16,0)'); g.addColorStop(1, 'rgba(8,9,16,0.78)'); x.fillStyle = g; x.fillRect(0, 0, W, H); RN.vig = c; }
    ctx.drawImage(RN.vig, 0, 0);
    if (RN.toll > 0) { ctx.globalAlpha = Math.min(0.22, RN.toll * 0.22); ctx.fillStyle = '#8088b0'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; RN.toll -= dt * 0.7; }
  } else {
    const dc = RN.dark, dx = dc.getContext('2d'); dx.globalCompositeOperation = 'source-over'; dx.clearRect(0, 0, W, H);
    dx.fillStyle = m.amb || '#0a0810'; dx.globalAlpha = 0.88; dx.fillRect(0, 0, W, H); dx.globalAlpha = 1;
    dx.globalCompositeOperation = 'destination-out';
    const hole = (sx, sy, r) => { const g = dx.createRadialGradient(sx, sy, r * 0.15, sx, sy, r); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); dx.fillStyle = g; dx.fillRect(sx - r, sy - r, r * 2, r * 2); };
    const lr = (partyBuff('torch') ? 285 : 190) + Math.sin(time * 5) * 3;
    hole(LX, LY, lr);
    for (let q = 0; q < lights.length; q += 4) hole(lights[q], lights[q + 1], lights[q + 2] + Math.sin(time * 7 + q) * 5);
    for (const pr of FX.projs) if (pr.glow) hole(wpx(pr.x, pr.y) - camX, wpy(pr.x, pr.y, pr.z) - 14 - camY, 38);
    ctx.drawImage(dc, 0, 0);
    ctx.globalCompositeOperation = 'lighter';
    for (let q = 0; q < lights.length; q += 4) { const sx = lights[q], sy = lights[q + 1], r = lights[q + 2] * 0.7; const g = ctx.createRadialGradient(sx, sy, 1, sx, sy, r); const col = lights[q + 3] ? '255,80,20' : '255,150,60'; g.addColorStop(0, 'rgba(' + col + ',0.22)'); g.addColorStop(1, 'rgba(' + col + ',0)'); ctx.fillStyle = g; ctx.fillRect(sx - r, sy - r, r * 2, r * 2); }
    ctx.globalCompositeOperation = 'source-over';
  }
  if (RN.flash > 0) { ctx.globalAlpha = Math.min(0.6, RN.flash); ctx.fillStyle = RN.flashCol; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; RN.flash -= dt * 2.5; }
  drawOverlay(dt, camX, camY);
}
// 16x17 character cells are drawn at scale s with their feet (cell point 8,13) on (fx, fy)
function charCell(ctx, src, row, frame, fx, fy, s) { ctx.drawImage(src, frame * 16, row * 17, 16, 17, Math.round(fx - 8 * s), Math.round(fy - 13 * s), 16 * s, 17 * s); }
function drawSprite(ctx, sheet, row, frame, flip, fx, fy, s) { charCell(ctx, flip ? sheet.f : sheet.n, row, frame, fx, fy, s || AS); }
function drawDarkOutline(ctx, row, frame, flip, fx, fy, s) { const src = flip ? CHARS_DARK_F : CHARS_DARK; s = s || AS; charCell(ctx, src, row, frame, fx + 1, fy, s); charCell(ctx, src, row, frame, fx - 1, fy, s); charCell(ctx, src, row, frame, fx, fy + 1, s); charCell(ctx, src, row, frame, fx, fy - 1, s); }
function drawWhite(ctx, row, frame, flip, fx, fy, s) { charCell(ctx, flip ? CHARS_WHITE_F : CHARS_WHITE, row, frame, fx, fy, s || AS); }
function drawWhiteRim(ctx, row, frame, flip, fx, fy, s) { drawWhite(ctx, row, frame, flip, fx + 1, fy, s); drawWhite(ctx, row, frame, flip, fx - 1, fy, s); drawWhite(ctx, row, frame, flip, fx, fy + 1, s); drawWhite(ctx, row, frame, flip, fx, fy - 1, s); }
function shadowAt(ctx, fx, fy, hw) { ctx.globalAlpha = 0.26; ctx.fillStyle = '#000'; ctx.fillRect(fx - hw, fy - 1, hw * 2, 4); ctx.fillRect(fx - hw + 2, fy - 2, hw * 2 - 4, 6); ctx.globalAlpha = 1; }
function drawEntity(ctx, e, camX, camY, time) {
  const m = G.map;
  if (e.k === 'hero') {
    const P_ = G.party, v = P_.vis[e.i], ch = P_.members[e.i]; if (!ch) return;
    let fx = Math.round(wpx(v.x, v.y) - camX), fy = Math.round(wpy(v.x, v.y, heroZ(v)) - camY);
    let frame = P_.mv ? ((time * 8) | 0) & 1 : ((time * 2 + e.i * 0.5) | 0) & 1;
    const down = !canAct(ch);
    shadowAt(ctx, fx, fy, 8);
    if (UNITS[HERO_UNIT]) { drawHeroUnit(ctx, e.i, v, ch, fx, fy, time, P_.sel === e.i && G.mode === 'play' && !down); return; }
    if (v.atk > 0) { const k = v.atk / 0.28; frame = k > 0.5 ? 2 : 3; const lunge = Math.sin((1 - k) * Math.PI) * (v.ranged ? 2 : 10); fx += Math.round(v.adx * lunge); fy += Math.round(v.ady * lunge); }
    const sheet = charSheet(ch.tint), back = v.face & 2 ? 1 : 0, flip = !!(v.face & 1), row = ch.row + back;
    if (down) ctx.globalAlpha = 0.45;
    else if (P_.sel === e.i && G.mode === 'play') drawWhiteRim(ctx, row, frame, flip, fx, fy);
    else drawDarkOutline(ctx, row, frame, flip, fx, fy);
    if (v.flash > 0) drawWhite(ctx, row, frame, flip, fx, fy); else drawSprite(ctx, sheet, row, frame, flip, fx, fy);
    ctx.globalAlpha = 1;
  } else if (e.k === 'mon') {
    const mo = e.o, md = MON[mo.id], gz = tileH(m, mo.vx, mo.vy), z = gz + (md.fly ? 1 + Math.sin(time * 4 + mo.x) * 0.25 : 0);
    let fx = Math.round(wpx(mo.vx, mo.vy) - camX), fy = Math.round(wpy(mo.vx, mo.vy, z) - camY);
    if (fx < -70 || fx > RN.W + 70 || fy < -30 || fy > RN.H + 110) return;
    const sc = md.scale || 1, cr = md.crit ? CRIT[md.crit] : null;
    if (!mo.fell) shadowAt(ctx, fx, Math.round(wpy(mo.vx, mo.vy, gz) - camY), Math.round((cr ? 10 : 8) * sc));
    const still = mo.para > 0 || mo.sleep > 0 || mo.stone > 0;
    if (mo.atk > 0) { const k = mo.atk / 0.3, l = Math.sin((1 - k) * Math.PI) * (mo.ranged ? 2 : 8); fx += Math.round(mo.adx * l); fy += Math.round(mo.ady * l); }
    if (mo.fell && mo.dieT) { const k = clamp(1 - mo.dieT / 0.9, 0, 1), k2 = Math.min(1, k * 2.5); fx += Math.round((mo.fell[0] - mo.fell[1]) * 16 * k2); fy += Math.round((mo.fell[0] + mo.fell[1]) * 8 * k2 + k * k * 170); }
    const back = mo.face & 2 ? 1 : 0, flip = !!(mo.face & 1);
    if (mo.dieT) ctx.globalAlpha = clamp(mo.dieT / (mo.fell ? 0.5 : 0.4), 0, 1); else if (md.ghost) ctx.globalAlpha = 0.75;
    const hl = RN.hoverMon === mo || G.target === mo; let top;
    if (cr) {
      const an = mo.atk > 0 ? cr.a.atk : mo.mv ? cr.a.move : cr.a.idle, dir = back ? (flip ? 'NW' : 'NE') : (flip ? 'SW' : 'SE');
      const fr = still ? 0 : mo.atk > 0 ? Math.min(an.n - 1, Math.floor((1 - mo.atk / 0.3) * an.n)) : Math.floor(time * (mo.mv ? 11 : 4) + mo.x * 0.37) % an.n;
      const ft = cr.f[dir], dx = Math.round(fx - ft[0] * sc), dy = Math.round(fy - ft[1] * sc), dw = cr.w * sc, dh = cr.h * sc, cx = fr * cr.w, cy = an[dir];
      if (hl && !mo.dieT) for (const [qx, qy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) ctx.drawImage(CRIT_WHITE, cx, cy, cr.w, cr.h, dx + qx, dy + qy, dw, dh);
      ctx.drawImage(mo.flash > 0 || mo.dieT ? CRIT_WHITE : critSheet(md.tint), cx, cy, cr.w, cr.h, dx, dy, dw, dh);
      top = dy + Math.round(cr.h * sc * 0.18) - 4;
    } else {
      const s = AS * sc, row = md.row + back;
      let frame = mo.mv ? ((time * 7 + mo.x) | 0) & 1 : ((time * 2 + mo.x * 0.37) | 0) & 1; if (mo.atk > 0) frame = mo.atk / 0.3 > 0.5 ? 2 : 3; if (still) frame = 0;
      if (hl && !mo.dieT) drawWhiteRim(ctx, row, frame, flip, fx, fy, s); else if (!mo.dieT) drawDarkOutline(ctx, row, frame, flip, fx, fy, s);
      if (mo.flash > 0 || (mo.dieT && !mo.fell)) drawWhite(ctx, row, frame, flip, fx, fy, s); else drawSprite(ctx, charSheet(md.tint), row, frame, flip, fx, fy, s);
      top = Math.round(fy - 13 * s) + 1;
    }
    ctx.globalAlpha = 1;
    if (!mo.dieT) {
      if (mo.hp < mo.mhp || hl) { const wbar = Math.round(20 * sc), k = clamp(mo.hp / mo.mhp, 0, 1), bx = fx - (wbar >> 1); ctx.fillStyle = '#302c2e'; ctx.fillRect(bx - 1, top - 2, wbar + 2, 4); ctx.fillStyle = k > 0.5 ? '#71aa34' : k > 0.25 ? '#f4b41b' : '#e6482e'; ctx.fillRect(bx, top - 1, Math.max(1, Math.round(wbar * k)), 2); }
      const st = mo.para > 0 ? '#fff275' : mo.sleep > 0 ? '#71aad8' : mo.fear > 0 ? '#cd6093' : mo.slow > 0 ? '#8aebf1' : mo.stone > 0 ? '#a0938e' : mo.poison > 0 ? '#71aa34' : null;
      if (st) { ctx.fillStyle = st; ctx.fillRect(fx - 2, top - 8 + (((time * 4) | 0) & 1) * 2, 4, 4); }
      if (mo.state === 'hunt' && mo.alertT > 0) { ctx.fillStyle = '#e6482e'; ctx.fillRect(fx - 2, top - 16, 4, 8); ctx.fillRect(fx - 2, top - 6, 4, 2); }
    }
  } else {
    const o = e.o; const fx = Math.round(wpx(o.x, o.y) - camX), fy = Math.round(wpy(o.x, o.y, tileH(m, o.x, o.y)) - camY);
    if (fx < -40 || fx > RN.W + 40 || fy < -30 || fy > RN.H + 60) return;
    if (o.row != null) { // npc
      shadowAt(ctx, fx, fy, 8);
      const hl = RN.hoverObj === o; const fr = ((time * 2 + o.x) | 0) & 1; const flip = !!(o.face & 1);
      if (hl) drawWhiteRim(ctx, o.row, fr, flip, fx, fy); else drawDarkOutline(ctx, o.row, fr, flip, fx, fy);
      drawSprite(ctx, charSheet(o.tint), o.row, fr, flip, fx, fy);
      const mark = npcMark(o); if (mark) { const b = Math.round(Math.sin(time * 4) * 2); ctx.fillStyle = '#302c2e'; ctx.fillRect(fx - 4, fy - 42 + b, 8, 15); ctx.fillStyle = mark === '!' ? '#f4b41b' : '#8aebf1'; ctx.fillRect(fx - 2, fy - 40 + b, 4, 7); ctx.fillRect(fx - 2, fy - 31 + b, 4, 2); }
    } else {
      let spr = WSPR[o.spr]; if (o.k === 'chest' && o.open) spr = WSPR.chestopen;
      if (o.k === 'gate') { const ax = fx - 16, ay = fy - 16; for (let b = 1; b <= 3; b++) tileIm(ctx, IMG.tiles32, 61, ax, ay - b * 8); ctx.drawImage(DECAL.barsl, ax, ay - 24); ctx.drawImage(DECAL.barsr, ax, ay - 24); ctx.drawImage(DECAL.barsl, ax, ay - 32); ctx.drawImage(DECAL.barsr, ax, ay - 32); return; }
      if (o.k === 'loot') { ctx.drawImage(iconCanvas(o.icon || 'gem:brown'), 0, 0, 8, 8, fx - 8, fy - 12 + Math.round(Math.sin(time * 3 + o.x) * 2), 16, 16); return; }
      if (!spr) return;
      if (RN.hoverObj === o) { ctx.globalAlpha = 0.6; ctx.drawImage(IMG.marks, 16, 0, 16, 7, fx - 16, fy - 8, 32, 14); ctx.globalAlpha = 1; }
      if (o.k === 'bell') { const sw = G.flags['kill_' + DUNGEONS[m.id].boss] ? 0 : Math.round(Math.sin(time * 1.3) * 3); ctx.drawImage(spr, 0, 0, 16, 17, fx - 32 + sw, fy - 58, 64, 68); return; }
      ctx.drawImage(spr, 0, 0, 16, 17, fx - 16, fy - 26 + (o.k === 'portal' ? Math.round(Math.sin(time * 3) * 2) : 0), 32, 34);
      if (o.glow && !o.used) { ctx.fillStyle = o.glow; ctx.globalAlpha = 0.5 + Math.sin(time * 4) * 0.3; ctx.fillRect(fx - 2, fy - 30 - (((time * 3) | 0) % 3) * 2, 4, 4); ctx.globalAlpha = 1; }
    }
  }
}
function heroZ(v) { return tileH(G.map, v.x, v.y); }
// crisp text overlay (floating numbers, names)
function drawOverlay(dt, camX, camY) {
  const o = RN.octx, z = RN.zoom * RN.dpr; o.clearRect(0, 0, RN.ov.width, RN.ov.height);
  o.textAlign = 'center';
  for (const f of FX.floats) {
    const k = f.t / 1.1, sx = (wpx(f.x, f.y) - camX + f.ox) * z, sy = (wpy(f.x, f.y, f.z) - camY - 30 - k * 30) * z;
    const size = Math.round((f.big ? 17 : 13.5) * z * 0.8);
    o.font = '400 ' + size + 'px "Jersey 15", ui-monospace, monospace'; o.globalAlpha = clamp(2 - k * 2, 0, 1);
    o.lineWidth = Math.max(2, z * 1.3); o.strokeStyle = '#18141c'; o.strokeText(f.text, sx, sy); o.fillStyle = f.col; o.fillText(f.text, sx, sy);
  }
  o.globalAlpha = 1;
  const label = (txt, x, y, zz, col, dy) => {
    const sx = (wpx(x, y) - camX) * z, sy = (wpy(x, y, zz) - camY - (dy || 44)) * z; const size = Math.max(14, Math.round(12 * z * 0.75));
    o.font = '400 ' + size + 'px "Jersey 15", ui-monospace, monospace'; o.lineWidth = 3; o.strokeStyle = '#18141c'; o.strokeText(txt, sx, sy); o.fillStyle = col; o.fillText(txt, sx, sy);
  };
  const m = G.map;
  if (RN.hoverMon && RN.hoverMon.hp > 0) { const mo = RN.hoverMon, md = MON[mo.id], sc = md.scale || 1; label(md.name + ' · lvl ' + md.lvl, mo.vx, mo.vy, tileH(m, mo.vx, mo.vy) + (md.fly ? 1 : 0), '#ffb4a0', md.crit ? CRIT[md.crit].fy * sc * 0.85 + 12 : 26 * sc + 12); }
  if (RN.hoverObj) { const ob = RN.hoverObj; const nm = objName(ob); if (nm) label(nm, ob.x, ob.y, tileH(m, ob.x, ob.y), '#fff275', 46); }
  if (RN.hoverLabel) { const hl = RN.hoverLabel; label(hl.t, hl.x, hl.y, hl.z, '#fff275', 40); }
}
function updateFX(dt) {
  for (const p of FX.parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; }
  FX.parts = FX.parts.filter(p => p.t < p.life);
  for (const f of FX.floats) f.t += dt; FX.floats = FX.floats.filter(f => f.t < 1.1);
  for (const r of FX.rings) r.t += dt; FX.rings = FX.rings.filter(r => r.t < 0.45);
}
// minimap (iso-rotated)
function drawMinimap() {
  const c = $('minimap'); if (!c || !G.map) return; const ctx = c.getContext('2d'), m = G.map, W = c.width, H = c.height;
  ctx.fillStyle = '#18141c'; ctx.fillRect(0, 0, W, H);
  const px = G.party.x, py = G.party.y, R = 32;
  for (let y = py - R; y <= py + R; y++) for (let x = px - R; x <= px + R; x++) {
    if (!inMap(m, x, y)) continue; const i = y * m.w + x; if (!m.seen[i] || !m.t[i]) continue;
    const u = (x - px) - (y - py), v = (x - px) + (y - py); const sx = W / 2 + u * 2, sy = H / 2 + v; if (sx < -4 || sy < -2 || sx >= W || sy >= H) continue;
    let col = TILEDEF[m.t[i]].col; if (m.s[i]) col = m.outdoor ? '#d8c8a0' : '#3c3848'; else if (m.ev[i] && (m.ev[i].type === 'bld' || m.ev[i].type === 'enter' || m.ev[i].type === 'exit')) col = '#fff275';
    ctx.fillStyle = col; ctx.fillRect(sx, sy, 4, 2);
  }
  const dot = (x, y, col, s) => { const u = (x - px) - (y - py), v = (x - px) + (y - py); ctx.fillStyle = col; ctx.fillRect(Math.round(W / 2 + u * 2 + 2) - (s >> 1), Math.round(H / 2 + v + 1) - (s >> 1), s, s); };
  for (const o of m.objs) { if (o.gone || !m.seen[o.y * m.w + o.x]) continue; if (o.row != null) dot(o.x, o.y, '#8aebf1', 3); else if (o.k === 'chest' && !o.open) dot(o.x, o.y, '#f4b41b', 3); else if (o.k === 'stairs' || o.k === 'obelisk') dot(o.x, o.y, '#ffffff', 4); else if (o.k === 'font' && !o.used) dot(o.x, o.y, '#8aebf1', 3); }
  const eye = partyBuff('eye');
  for (const mo of m.mons) { if (mo.hp <= 0) continue; const d = cheb(mo.x, mo.y, px, py); if (d > (eye ? 20 : 11)) continue; if (!m.outdoor && !eye && !m.vis[mo.y * m.w + mo.x]) continue; dot(mo.x, mo.y, mo.state === 'hunt' ? '#ff3a2a' : '#f08a7a', 3); }
  dot(px, py, '#18141c', 6); dot(px, py, '#ffffff', 4);
  ctx.font = '700 10px monospace'; ctx.fillStyle = '#ffd776'; ctx.textAlign = 'center'; ctx.fillText('N', W / 2, 10); ctx.fillText('S', W / 2, H - 3); ctx.fillText('W', 7, H / 2 + 4); ctx.fillText('E', W - 7, H / 2 + 4);
}
