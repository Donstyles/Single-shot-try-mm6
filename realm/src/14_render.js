// ===== Rendering =====
// The block world draws the land, the buildings and what is cut away around the party. This file tells it who stands where
// each frame, draws each of them when the block world reaches their place in its back-to-front pass, and lays the effects,
// the dark and the lettering over the finished picture.
const RN = { cv: null, ctx: null, ov: null, octx: null, W: 0, H: 0, zoom: 3, camX: 0, camY: 0, cx: 0, cy: 0, shake: 0, flash: 0, flashCol: '#fff', time: 0, hover: null, userZoom: 0, props: [], hero: [], lights: [] };
const FX = { parts: [], floats: [], projs: [], rings: [] };
const AS = 2; // actor scale
function resizeView() {
  applyOrientation();
  const wrap = $('view'), cw = wrap.clientWidth, ch = wrap.clientHeight;
  // The picture is scaled by a whole number of the screen's own pixels, so it stays crisp on a dense phone screen at one and a half.
  const dpr0 = window.devicePixelRatio || 1; let z = IS_TOUCH ? Math.min(cw / 560, ch / 260) : Math.min(cw / 560, ch / 330);
  z = clamp(Math.round(z * dpr0) / dpr0, 1, 6); z = clamp(z + RN.userZoom, 1, 8);
  RN.zoom = z; World.EXT.zoom = () => z; World.EXT.height = () => ch; World.fit();
  const v = World.view; RN.W = v[0]; RN.H = v[1];
  const dpr = window.devicePixelRatio || 1; RN.dpr = dpr;
  RN.ov.width = Math.ceil(cw * dpr); RN.ov.height = Math.ceil(ch * dpr); RN.ov.style.width = cw + 'px'; RN.ov.style.height = ch + 'px';
  RN.dark = mkCanvas(RN.W, RN.H); RN.vig = null;
  RN.ctx.imageSmoothingEnabled = false;
}
// a tile of the map (fractions allowed) -> the pixel of the middle of its surface, in the turned view
function wpx(x, y) { const v = World.toView(x, y); return (v[0] - v[1]) * 16 + 16; }
function wpy(x, y, z) { const v = World.toView(x, y); return (v[0] + v[1]) * 8 - z * 8 + 16; }
function tileH(m, x, y) { const xi = Math.round(x), yi = Math.round(y); if (!inMap(m, xi, yi)) return 0; const i = yi * m.w + xi; return m.h[i] - (TILEDEF[m.t[i]].liq ? 0.5 : 0); }
// which way a figure looks after moving by (dx, dy) on the map: bit 1 = turned away from us, bit 0 = mirrored
function facingFrom(dx, dy, prev) {
  const d = World.toViewDir(dx, dy), sx = d[0] - d[1], sy = d[0] + d[1]; let back = prev & 2 ? 1 : 0, flip = prev & 1;
  if (sy > 0) back = 0; else if (sy < 0) back = 1;
  if (sx > 0) flip = 0; else if (sx < 0) flip = 1;
  return (back ? 2 : 0) | flip;
}
function pickTile(m, px, py) { const p = World.pick(px, py); return p && inMap(m, p[0], p[1]) ? { x: p[0], y: p[1] } : null; }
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

// ---- who stands where: the figures the block world is to draw this frame ----
function syncUnits() {
  const m = G.map, P_ = G.party, U = World.UNITS, w = m.w; U.length = 0;
  const lead = P_.vis[0], lx = Math.round(lead.x), ly = Math.round(lead.y), indoor = !m.outdoor, far = Math.ceil(Math.max(RN.W / 32, RN.H / 16)) + 10;
  const mk = P_.mv ? Math.min(1, P_.mv.t) : 1;
  for (let i = 3; i >= 0; i--) {
    const v = P_.vis[i], u = RN.hero[i] || (RN.hero[i] = { kind: 'hero', i, t: 0 });
    if (P_.mv) { u.fx = v.fx; u.fy = v.fy; u.x = v.tx; u.y = v.ty; u.k = mk; } else { u.fx = u.x = Math.round(v.x); u.fy = u.y = Math.round(v.y); u.k = 1; }
    u.fz = m.h[u.fy * w + u.fx] + 1; u.z = m.h[u.y * w + u.x] + 1; u.gone = !!(i && !P_.mv && u.x === lx && u.y === ly); U.push(u);
  }
  if (World.focus !== RN.hero[0]) { World.focus = RN.hero[0]; }
  for (const mo of m.mons) {
    if (mo.hp <= 0 && !mo.dieT) continue; if (Math.abs(mo.x - lx) + Math.abs(mo.y - ly) > far * 2) continue;
    if (indoor && !m.vista && !m.vis[mo.y * w + mo.x]) continue;
    const u = mo._u || (mo._u = { kind: 'mon', o: mo, t: 0 });
    u.x = mo.x; u.y = mo.y; if (mo.mv) { u.fx = mo.mv.fx; u.fy = mo.mv.fy; u.k = Math.min(1, mo.mv.t); } else { u.fx = mo.x; u.fy = mo.y; u.k = 1; }
    u.fz = m.h[u.fy * w + u.fx] + 1; u.z = m.h[u.y * w + u.x] + 1; U.push(u);
  }
  for (const o of m.objs) {
    if (o.gone || o.built || o.nodraw) continue; if (Math.abs(o.x - lx) + Math.abs(o.y - ly) > far * 2) continue; if (indoor && !m.vista && !m.seen[o.y * w + o.x]) continue;
    const u = o._u || (o._u = { kind: 'obj', o, t: 0, k: 1 }); u.x = u.fx = o.x; u.y = u.fy = o.y; u.z = u.fz = m.h[o.y * w + o.x] + 1; U.push(u);
  }
  for (const u of RN.props) { if (Math.abs(u.x - lx) + Math.abs(u.y - ly) > far * 2) continue; if (!m.p[u.i]) continue; if (indoor && !m.vista && !m.seen[u.i]) continue; U.push(u); }
}
// 16x17 character cells are drawn at scale s with their feet (cell point 8,13) on (fx, fy)
function charCell(ctx, src, row, frame, fx, fy, s) { ctx.drawImage(src, frame * 16, row * 17, 16, 17, Math.round(fx - 8 * s), Math.round(fy - 13 * s), 16 * s, 17 * s); }
function drawSprite(ctx, sheet, row, frame, flip, fx, fy, s) { charCell(ctx, flip ? sheet.f : sheet.n, row, frame, fx, fy, s || AS); }
function drawDarkOutline(ctx, row, frame, flip, fx, fy, s) { const src = flip ? CHARS_DARK_F : CHARS_DARK; s = s || AS; charCell(ctx, src, row, frame, fx + 1, fy, s); charCell(ctx, src, row, frame, fx - 1, fy, s); charCell(ctx, src, row, frame, fx, fy + 1, s); charCell(ctx, src, row, frame, fx, fy - 1, s); }
function drawWhite(ctx, row, frame, flip, fx, fy, s) { charCell(ctx, flip ? CHARS_WHITE_F : CHARS_WHITE, row, frame, fx, fy, s || AS); }
function drawWhiteRim(ctx, row, frame, flip, fx, fy, s) { drawWhite(ctx, row, frame, flip, fx + 1, fy, s); drawWhite(ctx, row, frame, flip, fx - 1, fy, s); drawWhite(ctx, row, frame, flip, fx, fy + 1, s); drawWhite(ctx, row, frame, flip, fx, fy - 1, s); }
function shadowAt(ctx, fx, fy, hw) { ctx.globalAlpha = 0.26; ctx.fillStyle = '#000'; ctx.fillRect(fx - hw, fy - 1, hw * 2, 4); ctx.fillRect(fx - hw + 2, fy - 2, hw * 2 - 4, 6); ctx.globalAlpha = 1; }
function heroZ(v) { return tileH(G.map, v.x, v.y); }
// one figure, with its feet on (fx, fy) of the picture
function drawUnit(ctx, u, fx, fy) {
  const m = G.map, time = RN.time;
  if (u.kind === 'hero') {
    const P_ = G.party, v = P_.vis[u.i], ch = P_.members[u.i]; if (!ch) return;
    const down = !canAct(ch);
    shadowAt(ctx, fx, fy, 8);
    if (G.buffs.fly && !down) fy -= 16 + Math.round(Math.sin(time * 3 + u.i) * 2);   // borne on the wind, a little above its own shadow
    if (UNITS[HERO_UNIT]) { if (G.buffs.unseen) ctx.globalAlpha = 0.5; drawHeroUnit(ctx, u.i, v, ch, fx, fy, time, P_.sel === u.i && G.mode === 'play' && !down); ctx.globalAlpha = 1; return; }
    let frame = P_.mv ? ((time * 8) | 0) & 1 : ((time * 2 + u.i * 0.5) | 0) & 1;
    if (v.atk > 0) { const k = v.atk / 0.28; frame = k > 0.5 ? 2 : 3; const lunge = Math.sin((1 - k) * Math.PI) * (v.ranged ? 2 : 10); fx += Math.round(v.adx * lunge); fy += Math.round(v.ady * lunge); }
    const sheet = charSheet(ch.tint), back = v.face & 2 ? 1 : 0, flip = !!(v.face & 1), row = ch.row + back;
    if (down) ctx.globalAlpha = 0.45; else if (P_.sel === u.i && G.mode === 'play') drawWhiteRim(ctx, row, frame, flip, fx, fy); else drawDarkOutline(ctx, row, frame, flip, fx, fy);
    if (v.flash > 0) drawWhite(ctx, row, frame, flip, fx, fy); else drawSprite(ctx, sheet, row, frame, flip, fx, fy);
    ctx.globalAlpha = 1;
  } else if (u.kind === 'mon') {
    const mo = u.o, md = MON[mo.id], gy = fy; if (md.fly) fy -= Math.round((1 + Math.sin(time * 4 + mo.x) * 0.25) * 8);
    const sc = (md.scale || 1) * (mo.shrink > 0 ? 0.7 : 1), cr = md.crit ? CRIT[md.crit] : null;
    if (!mo.fell) shadowAt(ctx, fx, gy, Math.round((cr ? 10 : 8) * sc));
    const still = mo.para > 0 || mo.sleep > 0 || mo.stone > 0;
    if (mo.atk > 0) { const k = mo.atk / 0.3, l = Math.sin((1 - k) * Math.PI) * (mo.ranged ? 2 : 8); fx += Math.round(mo.adx * l); fy += Math.round(mo.ady * l); }
    if (mo.fell && mo.dieT) { const k = clamp(1 - mo.dieT / 0.9, 0, 1), k2 = Math.min(1, k * 2.5), fv = World.toViewDir(mo.fell[0], mo.fell[1]); fx += Math.round((fv[0] - fv[1]) * 16 * k2); fy += Math.round((fv[0] + fv[1]) * 8 * k2 + k * k * 170); }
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
      const st = mo.charm > 0 ? '#f5a3ff' : mo.para > 0 ? '#fff275' : mo.sleep > 0 ? '#71aad8' : mo.fear > 0 ? '#cd6093' : mo.slow > 0 ? '#8aebf1' : mo.stone > 0 ? '#a0938e' : mo.poison > 0 ? '#71aa34' : null;
      if (st) { ctx.fillStyle = st; ctx.fillRect(fx - 2, top - 8 + (((time * 4) | 0) & 1) * 2, 4, 4); }
      if (mo.state === 'hunt' && mo.alertT > 0) { ctx.fillStyle = '#e6482e'; ctx.fillRect(fx - 2, top - 16, 4, 8); ctx.fillRect(fx - 2, top - 6, 4, 2); }
    }
  } else if (u.kind === 'obj') {
    const o = u.o;
    if (o.row != null) { // a person
      shadowAt(ctx, fx, fy, 8);
      const hl = RN.hoverObj === o, fr = ((time * 2 + o.x) | 0) & 1, flip = !!(o.face & 1);
      if (hl) drawWhiteRim(ctx, o.row, fr, flip, fx, fy); else drawDarkOutline(ctx, o.row, fr, flip, fx, fy);
      drawSprite(ctx, charSheet(o.tint), o.row, fr, flip, fx, fy);
      const mark = o.bld ? bldMark(o.bld) : npcMark(o); if (mark) { const b = Math.round(Math.sin(time * 4) * 2); ctx.fillStyle = '#302c2e'; ctx.fillRect(fx - 4, fy - 42 + b, 8, 15); ctx.fillStyle = mark === '!' ? '#f4b41b' : '#8aebf1'; ctx.fillRect(fx - 2, fy - 40 + b, 4, 7); ctx.fillRect(fx - 2, fy - 31 + b, 4, 2); }
    } else {
      let spr = WSPR[o.spr]; if (o.k === 'chest' && o.open) spr = WSPR.chestopen;
      if (o.k === 'gate') return;   // the bars are blocks of the map
      if (o.k === 'loot') { ctx.drawImage(iconCanvas(o.icon || 'gem:brown'), 0, 0, 8, 8, fx - 8, fy - 12 + Math.round(Math.sin(time * 3 + o.x) * 2), 16, 16); return; }
      if (drawThing(ctx, o, fx, fy, time)) return;   // stairs between levels, teleporters, pedestals, levers
      if (!spr) return;
      if (RN.hoverObj === o) { ctx.globalAlpha = 0.6; ctx.drawImage(IMG.marks, 16, 0, 16, 7, fx - 16, fy - 8, 32, 14); ctx.globalAlpha = 1; }
      if (o.k === 'bell') { const sw = G.flags['kill_' + DUNGEONS[m.id].boss] ? 0 : Math.round(Math.sin(time * 1.3) * 3); ctx.drawImage(spr, 0, 0, 16, 17, fx - 32 + sw, fy - 58, 64, 68); return; }
      ctx.drawImage(spr, 0, 0, 16, 17, fx - 16, fy - 26 + (o.k === 'portal' ? Math.round(Math.sin(time * 3) * 2) : 0), 32, 34);
      if (o.glow && !o.used) { ctx.fillStyle = o.glow; ctx.globalAlpha = 0.5 + Math.sin(time * 4) * 0.3; ctx.fillRect(fx - 2, fy - 30 - (((time * 3) | 0) % 3) * 2, 4, 4); ctx.globalAlpha = 1; }
    }
  } else if (u.kind === 'prop') {
    const p = m.p[u.i], pdf = PROPDEF[p]; if (!pdf) return; const ax = fx - 16, ay = fy - 16;
    if (pdf.light) RN.lights.push(fx, fy - 10, 76, 0);
    if (pdf.w) { const spr = (pdf.w2 && ((time * 6 + u.x) | 0) & 1) ? WSPR[pdf.w2] : WSPR[pdf.w]; if (spr) ctx.drawImage(spr, 0, 0, 16, 17, ax, ay - 10, 32, 34); }
    else if (pdf.flat) tileIm(ctx, IMG.tiles32, pdf.im, ax, ay - 4);
    else if (pdf.top) { const nv = pdf.top[2] || 1, t0 = pdf.top[0], r = pdf.top[1], v = (u.x * 7 + u.y * 13) & 63, tsh = tileSheet(pdf.toptint); ctx.drawImage(TRUNK, ax, ay - 8); tileIm(ctx, tsh, t0 + v % nv, ax, ay - 8 - r); }
    else if (pdf.im != null) tileIm(ctx, tileSheet(pdf.tint), pdf.im, ax, ay - 8);
  }
}
// ---- one frame ----
function drawWorld(dt) {
  const ctx = RN.ctx, m = G.map, W = RN.W, H = RN.H; if (!m || !World.map) return;
  RN.time += dt; RN.dt = dt;
  if (RN.camSnap) { World.cam.snap = true; RN.camSnap = false; }
  if (RN.shake > 0) { World.cam.x += (Math.random() - 0.5) * RN.shake * 6; World.cam.y += (Math.random() - 0.5) * RN.shake * 6; RN.shake = Math.max(0, RN.shake - dt * 14); }
  RN.lights.length = 0;
  syncUnits();
  World.draw();
  drawOverlay(dt, RN.cx, RN.cy);
}
// what is laid over the land once it is drawn: marks on the ground, signs, missiles, sparks, the dark
function drawAfter(ctx, camX, camY) {
  const m = G.map, P_ = G.party, W = RN.W, H = RN.H, time = RN.time, dt = RN.dt || 0, w = m.w, MK = IMG.marks;
  RN.cx = RN.camX = camX; RN.cy = RN.camY = camY;
  const lead = P_.vis[0], lz = tileH(m, lead.x, lead.y), night = m.outdoor ? (G.nightK || 0) : 0, lights = RN.lights;
  const mark = (x, y, sx, sy, sw, sh, dy) => { const z = m.h[y * w + x]; ctx.drawImage(MK, sx, sy, sw, sh, Math.round(wpx(x, y) - 16 - camX), Math.round(wpy(x, y, z) - 7 - camY + (dy || 0)), 32, sh * 2); };
  const hov = RN.hover; if (hov && inMap(m, hov.x, hov.y) && !m.s[hov.y * w + hov.x]) mark(hov.x, hov.y, hov.gold ? 16 : 0, 16, 16, 9, -2);
  const tg = G.target && G.target.hp > 0 ? G.target : null; if (tg) mark(tg.x, tg.y, 0, 8, 16, 7);
  if (G.pick && G.pick.type === 'tile' && hov) mark(hov.x, hov.y, 16, 8, 16, 7);
  const pth = P_.path; if (pth && pth.length) mark(pth[pth.length - 1][0], pth[pth.length - 1][1], 0, 0, 16, 7);
  if (!m.outdoor) for (const k in m.ev) { const e = m.ev[k]; if (e.type === 'trap' && e.found && !e.done) mark(k % w, (k / w) | 0, 0, 8, 16, 7); }
  // shop signs: a board over each door, and a mark when someone inside has business with the party
  if (m.signs) for (const s of m.signs) {
    const ax = Math.round(wpx(s.x, s.y) - 16 - camX), ay = Math.round(wpy(s.x, s.y, s.z) - 16 - camY); if (ax < -40 || ax > W || ay < -40 || ay > H + 40) continue;
    ctx.fillStyle = '#302c2e'; ctx.fillRect(ax + 6, ay - 4, 20, 20); ctx.fillStyle = '#dbcb9b'; ctx.fillRect(ax + 7, ay - 3, 18, 18);
    ctx.drawImage(iconCanvas(s.icon), 0, 0, 8, 8, ax + 8, ay - 2, 16, 16);
    const qm = s.bid && bldMark(s.bid); if (qm) { const b2 = Math.round(Math.sin(time * 4) * 2); ctx.fillStyle = '#302c2e'; ctx.fillRect(ax + 12, ay - 24 + b2, 8, 16); ctx.fillStyle = qm === '!' ? '#f4b41b' : '#8aebf1'; ctx.fillRect(ax + 14, ay - 22 + b2, 4, 8); ctx.fillRect(ax + 14, ay - 12 + b2, 4, 2); }
  }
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
  // the light
  const LX = wpx(lead.x, lead.y) - camX, LY = wpy(lead.x, lead.y, lz) - 12 - camY;
  const glow = (sx, sy, r, a, col) => { const g = ctx.createRadialGradient(sx, sy, 1, sx, sy, r); g.addColorStop(0, 'rgba(' + col + ',' + a + ')'); g.addColorStop(1, 'rgba(' + col + ',0)'); ctx.fillStyle = g; ctx.fillRect(sx - r, sy - r, r * 2, r * 2); };
  if (m.outdoor) {
    if (night > 0.02) {
      ctx.globalCompositeOperation = 'multiply';
      ctx.fillStyle = 'rgb(' + Math.round(lerp(255, 104, night)) + ',' + Math.round(lerp(255, 116, night)) + ',' + Math.round(lerp(255, 178, night)) + ')'; ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      for (let q = 0; q < lights.length; q += 4) glow(lights[q], lights[q + 1], lights[q + 2] + Math.sin(time * 6 + q) * 2.5, 0.42 * night, '255,170,80');
      glow(LX, LY, partyBuff('torch') ? 120 : 72, 0.2 * night, '255,220,170');
      for (const pr of FX.projs) if (pr.glow) glow(wpx(pr.x, pr.y) - camX, wpy(pr.x, pr.y, pr.z) - 14 - camY, 28, 0.5 * night, '255,220,170');
      ctx.globalCompositeOperation = 'source-over';
    }
    if (G.duskK > 0.02) { ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = 'rgb(255,' + Math.round(lerp(255, 190, G.duskK)) + ',' + Math.round(lerp(255, 150, G.duskK)) + ')'; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over'; }
  } else if (m.vista) {
    if (!RN.vig || RN.vig.width !== W || RN.vig.height !== H) { const c = mkCanvas(W, H), x = c.getContext('2d'), g = x.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.72); g.addColorStop(0, 'rgba(8,9,16,0)'); g.addColorStop(1, 'rgba(8,9,16,0.78)'); x.fillStyle = g; x.fillRect(0, 0, W, H); RN.vig = c; }
    ctx.drawImage(RN.vig, 0, 0);
    ctx.globalCompositeOperation = 'lighter'; for (let q = 0; q < lights.length; q += 4) glow(lights[q], lights[q + 1], lights[q + 2] * 0.8 + Math.sin(time * 7 + q) * 3, 0.3, '255,150,60'); ctx.globalCompositeOperation = 'source-over';
    if (RN.toll > 0) { ctx.globalAlpha = Math.min(0.22, RN.toll * 0.22); ctx.fillStyle = '#8088b0'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; RN.toll -= dt * 0.7; }
  } else {
    // under the earth: dark, but for the party's own light and whatever burns
    const dc = RN.dark, dx = dc.getContext('2d'); dx.globalCompositeOperation = 'source-over'; dx.clearRect(0, 0, W, H);
    dx.fillStyle = m.amb || '#0a0810'; dx.globalAlpha = 0.7; dx.fillRect(0, 0, W, H); dx.globalAlpha = 1;
    dx.globalCompositeOperation = 'destination-out';
    const hole = (sx, sy, r) => { const g = dx.createRadialGradient(sx, sy, r * 0.15, sx, sy, r); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); dx.fillStyle = g; dx.fillRect(sx - r, sy - r, r * 2, r * 2); };
    hole(LX, LY, (partyBuff('torch') ? 340 : 250) + Math.sin(time * 5) * 3);
    for (let q = 0; q < lights.length; q += 4) hole(lights[q], lights[q + 1], lights[q + 2] + Math.sin(time * 7 + q) * 5);
    for (const pr of FX.projs) if (pr.glow) hole(wpx(pr.x, pr.y) - camX, wpy(pr.x, pr.y, pr.z) - 14 - camY, 38);
    ctx.drawImage(dc, 0, 0);
    ctx.globalCompositeOperation = 'lighter'; for (let q = 0; q < lights.length; q += 4) glow(lights[q], lights[q + 1], lights[q + 2] * 0.7, 0.22, '255,150,60'); ctx.globalCompositeOperation = 'source-over';
  }
  if (RN.flash > 0) { ctx.globalAlpha = Math.min(0.6, RN.flash); ctx.fillStyle = RN.flashCol; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; RN.flash -= dt * 2.5; }
}
World.EXT.drawUnit = drawUnit; World.EXT.after = drawAfter;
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
  if (RN.hoverObj) { const ob = RN.hoverObj; const nm = objName(ob); if (nm) label(nm, ob.x, ob.y, tileH(m, ob.x, ob.y), '#fff275', ob.lh || (ob.built ? 96 : 46)); }
  if (RN.hoverLabel) { const hl = RN.hoverLabel; label(hl.t, hl.x, hl.y, hl.z, '#fff275', 40); }
}
function updateFX(dt) {
  for (const p of FX.parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; }
  FX.parts = FX.parts.filter(p => p.t < p.life);
  for (const f of FX.floats) f.t += dt; FX.floats = FX.floats.filter(f => f.t < 1.1);
  for (const r of FX.rings) r.t += dt; FX.rings = FX.rings.filter(r => r.t < 0.45);
}
// the small map: north up, as the land lies, whichever way the view is turned
function drawMinimap() {
  const c = $('minimap'); if (!c || !G.map) return; const ctx = c.getContext('2d'), m = G.map, W = c.width, H = c.height;
  ctx.fillStyle = '#18141c'; ctx.fillRect(0, 0, W, H);
  const px = G.party.x, py = G.party.y, R = 32;
  for (let y = py - R; y <= py + R; y++) for (let x = px - R; x <= px + R; x++) {
    if (!inMap(m, x, y)) continue; const i = y * m.w + x; if (!m.seen[i] || !m.t[i]) continue;
    const u = (x - px) - (y - py), v = (x - px) + (y - py); const sx = W / 2 + u * 2, sy = H / 2 + v; if (sx < -4 || sy < -2 || sx >= W || sy >= H) continue;
    let col = TILEDEF[m.t[i]].col; if (m.s[i]) col = m.outdoor ? '#d8c8a0' : '#3c3848'; else if (m.lb && m.lb[i]) col = '#c08040'; else if (m.ev[i] && (m.ev[i].type === 'bld' || m.ev[i].type === 'enter' || m.ev[i].type === 'exit')) col = '#fff275';
    ctx.fillStyle = col; ctx.fillRect(sx, sy, 4, 2);
  }
  const dot = (x, y, col, s) => { const u = (x - px) - (y - py), v = (x - px) + (y - py); ctx.fillStyle = col; ctx.fillRect(Math.round(W / 2 + u * 2 + 2) - (s >> 1), Math.round(H / 2 + v + 1) - (s >> 1), s, s); };
  for (const o of m.objs) { if (o.gone || !m.seen[o.y * m.w + o.x]) continue; if (o.k === 'keeper') continue; if (o.row != null) dot(o.x, o.y, '#8aebf1', 3); else if (o.k === 'chest' && !o.open) dot(o.x, o.y, '#f4b41b', 3); else if (o.k === 'stairs' || o.k === 'obelisk') dot(o.x, o.y, '#ffffff', 4); else if (o.k === 'font' && !o.used) dot(o.x, o.y, '#8aebf1', 3); else if (o.dot) dot(o.x, o.y, o.dot, o.k === 'stair' ? 4 : 3); }
  const eye = partyBuff('eye');
  for (const mo of m.mons) { if (mo.hp <= 0) continue; const d = cheb(mo.x, mo.y, px, py); if (d > (eye ? 20 : 11)) continue; if (!m.outdoor && !eye && !m.vis[mo.y * m.w + mo.x]) continue; dot(mo.x, mo.y, mo.state === 'hunt' ? '#ff3a2a' : '#f08a7a', 3); }
  dot(px, py, '#18141c', 6); dot(px, py, '#ffffff', 4);
  ctx.font = '700 10px monospace'; ctx.fillStyle = '#ffd776'; ctx.textAlign = 'center'; ctx.fillText('N', W / 2, 10); ctx.fillText('S', W / 2, H - 3); ctx.fillText('W', 7, H / 2 + 4); ctx.fillText('E', W - 7, H / 2 + 4);
}
