// ===== Main: boot, input, loop =====
let KEYS = {};
let lastT = 0, mouse = { x: 0, y: 0, in: false };
function animTick(dt) {
  const P_ = G.party, m = G.map; if (!P_ || !m) return;
  for (const v of P_.vis) { if (v.atk > 0) v.atk -= dt; if (v.flash > 0) v.flash -= dt; }
  let gone = false;
  for (const mo of m.mons) { if (mo.flash > 0) mo.flash -= dt; if (mo.atk > 0) mo.atk -= dt; if (mo.alertT > 0) mo.alertT -= dt; if (mo.dieT) { mo.dieT -= dt; if (mo.dieT <= 0) { mo.dieT = 0; mo.gone = true; gone = true; } } }
  if (gone) { if (G.target && G.target.gone) G.target = null; m.mons = m.mons.filter(o => !o.gone); rebuildOcc(m); }
}
function screenToLogical(e) { const r = RN.cv.getBoundingClientRect(); return [(e.clientX - r.left) / RN.zoom, (e.clientY - r.top) / RN.zoom]; }
function updateHover() {
  const m = G.map; RN.hoverMon = null; RN.hoverObj = null; RN.hover = null; RN.hoverLabel = null;
  if (!mouse.in || uiBusy() || !m) return;
  const px = mouse.x, py = mouse.y, camX = RN.cx || 0, camY = RN.cy || 0;
  let best = null, bd = -1;
  for (const mo of m.mons) {
    if (mo.hp <= 0) continue; if (!m.outdoor && !m.vis[mo.y * m.w + mo.x]) continue; const md = MON[mo.id], sc = md.scale || 1;
    const z = tileH(m, mo.vx, mo.vy) + (md.fly ? 1.5 : 0); const sx = wpx(mo.vx, mo.vy) - camX, sy = wpy(mo.vx, mo.vy, z) - camY;
    if (px >= sx - 7 * sc && px <= sx + 7 * sc && py >= sy - 14 * sc && py <= sy + 3) { const d = mo.x + mo.y; if (d > bd) { bd = d; best = mo; } }
  }
  if (best) { RN.hoverMon = best; return; }
  for (const o of m.objs) {
    if (o.gone || o.k === 'stairs') continue; if (!m.seen[o.y * m.w + o.x]) continue;
    const z = tileH(m, o.x, o.y), sx = wpx(o.x, o.y) - camX, sy = wpy(o.x, o.y, z) - camY;
    if (px >= sx - 7 && px <= sx + 7 && py >= sy - 13 && py <= sy + 3) { RN.hoverObj = o; return; }
  }
  let t = pickTile(m, px, py);
  if (t && !m.outdoor && m.s[t.y * m.w + t.x]) { for (const [ox, oy] of [[-1, -1], [-1, 0], [0, -1], [1, 1], [1, 0], [0, 1]]) { const nx = t.x + ox, ny = t.y + oy; if (inMap(m, nx, ny) && m.seen[ny * m.w + nx] && canStand(m, nx, ny)) { t = { x: nx, y: ny }; break; } } }
  if (t) {
    const i = t.y * m.w + t.x; if (!m.outdoor && !m.seen[i]) return;
    RN.hover = t; const p = m.p[i], ev = m.ev[i];
    if (p && PROPDEF[p].harvest) RN.hoverLabel = { t: PROPDEF[p].name, x: t.x, y: t.y, z: m.h[i] }; else if (p === P.FOUNTAIN) RN.hoverLabel = { t: 'Fountain', x: t.x, y: t.y, z: m.h[i] };
    else if (ev && ev.type === 'bld') RN.hoverLabel = { t: BUILDINGS[ev.id].name, x: t.x, y: t.y, z: m.h[i] }; else if (ev && ev.type === 'enter') RN.hoverLabel = { t: DUNGEONS[ev.id].name, x: t.x, y: t.y, z: m.h[i] };
    else if (m.s[i]) { // hovering a building: label its door
      for (const k in m.ev) { const e = m.ev[k]; if ((e.type === 'bld' || e.type === 'enter') && cheb(k % m.w, (k / m.w) | 0, t.x, t.y) <= 3) { const ex = k % m.w, ey = (k / m.w) | 0; if (t.y < ey && Math.abs(t.x - ex) <= 1 && ey - t.y <= 3) { RN.hoverLabel = { t: e.type === 'bld' ? BUILDINGS[e.id].name : DUNGEONS[e.id].name, x: ex, y: ey, z: m.h[i] }; RN.hover = { x: ex, y: ey, gold: 1 }; } } }
    }
  }
}
function worldClick(right) {
  const m = G.map, P_ = G.party; if (uiBusy()) return; audioInit();
  if (right) { if (G.pick) { cancelPick(); return; } if (RN.hoverMon) inspectMonster(RN.hoverMon); return; }
  if (G.pick) { if (G.pick.type === 'tile' && RN.hover) { const p = G.pick; cancelPick(); p.cb(RN.hover); } return; }
  if (RN.hoverMon) { G.target = RN.hoverMon; partyAttack(RN.hoverMon, true); return; }
  if (RN.hoverObj) { interact(RN.hoverObj); return; }
  const t = RN.hover; if (!t) return; const i = t.y * m.w + t.x, p = m.p[i];
  if (p && (PROPDEF[p].harvest || p === P.FOUNTAIN || p === P.WELL)) { if (cheb(t.x, t.y, P_.x, P_.y) <= 1) useProp(t.x, t.y); else walkTo(t.x, t.y, { prop: [t.x, t.y] }); return; }
  if (t.x === P_.x && t.y === P_.y) { const ev = m.ev[i]; if (ev && ev.type === 'bld') openBuilding(ev.id); else if (ev && ev.type === 'enter') tryEnterDungeon(ev.id); else if (ev && ev.type === 'exit') afterStep(); return; }
  if (walkTo(t.x, t.y)) { addRing(t.x, t.y, m.h[i], '#b6d53c', 0.6); }
}
function inspectMonster(mo) {
  const d = MON[mo.id]; const res = Object.keys(d.res).filter(k => d.res[k]).map(k => RES_NAME[k] + ' ' + (d.res[k] >= 200 ? 'immune' : d.res[k] > 0 ? d.res[k] + '%' : 'weak')).join(', ');
  msgBox(d.name, '<div class="row" style="flex-wrap:nowrap;align-items:flex-start"><img class="bigspr" src="' + spriteURL(d.row, d.tint) + '" alt=""><div class="grow"><div class="stat"><span>Level</span><b>' + d.lvl + '</b></div><div class="stat"><span>Health</span><b>' + Math.max(0, Math.round(mo.hp)) + ' / ' + d.hp + '</b></div><div class="stat"><span>Armor class</span><b>' + d.ac + '</b></div><div class="stat"><span>Attack</span><b>' + diceStr(d.dmg) + ' ' + RES_NAME[d.dtype] + (d.ranged ? ', ranged' : '') + (d.cast ? ', casts ' + RES_NAME[d.cast.elem] : '') + '</b></div>' + (d.fx ? '<div class="stat"><span>Touch</span><b>' + ({ steal: 'steals gold', drain: 'drains magic', break: 'corrodes gear' }[d.fx.eff] || CONDS[d.fx.eff].n) + '</b></div>' : '') + (res ? '<div class="stat"><span>Resists</span><b class="small">' + res + '</b></div>' : '') + (d.undead ? '<div class="stat"><span>Nature</span><b>Undead</b></div>' : '') + '</div></div>');
}
function interactNearby() {
  const m = G.map, P_ = G.party;
  const o = m.objs.find(o => !o.gone && o.k !== 'loot' && o.k !== 'stairs' && cheb(o.x, o.y, P_.x, P_.y) <= 1); if (o) { interact(o); return; }
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const x = P_.x + dx, y = P_.y + dy; if (!inMap(m, x, y)) continue; const p = m.p[y * m.w + x]; if (p && (PROPDEF[p].harvest || p === P.FOUNTAIN || p === P.WELL)) { useProp(x, y); return; } }
  const ev = m.ev[P_.y * m.w + P_.x]; if (ev) { if (ev.type === 'bld') openBuilding(ev.id); else if (ev.type === 'enter') tryEnterDungeon(ev.id); else if (ev.type === 'exit') afterStep(); return; }
  log('Nothing here to use.', 'dim');
}
function cycleTarget() { const list = G.map.mons.filter(monVisible).sort((a, b) => dist(a.x, a.y, G.party.x, G.party.y) - dist(b.x, b.y, G.party.x, G.party.y)); if (!list.length) return; const i = G.target ? list.indexOf(G.target) : -1; G.target = list[(i + 1) % list.length]; log('Target: ' + MON[G.target.id].name + '.', 'dim'); }
function passTurn() { let any = false; for (const ch of G.party.members) if (canAct(ch) && ch.rec <= 0) { ch.rec = 0.7; any = true; } if (any) uiDirty = true; }
function onKey(e) {
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  audioInit();
  if (WINS.length) {
    const w = WINS[WINS.length - 1];
    if (k === 'Escape') { if (w.o.esc && w.acts[w.o.esc]) w.acts[w.o.esc](); else if (!w.o.noClose) w.close(); e.preventDefault(); }
    else if (k === 'Enter' && w.o.enter) { if (w.o.enter === '_close') w.close(); else if (w.acts[w.o.enter]) w.acts[w.o.enter](); e.preventDefault(); }
    else if (k >= '1' && k <= '4' && w.acts.who) { w.acts.who(String(+k - 1)); }
    else if ((k === 'i' || k === 'j' || k === 'm' || k === 'b' || k === 'c') && !w.o.noClose && G.mode === 'play' && !G.pick) { const same = w.o.key === k || (w.o.key === 'b' && k === 'c'); closeAllWins(); uiDirty = true; if (!same) { if (k === 'i') openChar(G.party.sel, 'inv'); else if (k === 'j') openJournal(); else if (k === 'm') openMap(); else openSpellbook(G.party.sel); } }
    return;
  }
  if (G.mode !== 'play') return;
  const P_ = G.party;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'Tab'].includes(k)) e.preventDefault();
  KEYS[k] = true;
  if (e.repeat) return;
  if (k >= '1' && k <= '4') { const i = +k - 1; if (G.pick && G.pick.type === 'ally') { const p = G.pick; cancelPick(); p.cb(i); } else { P_.sel = i; uiDirty = true; } }
  else if (k === 'Escape') { if (G.pick) cancelPick(); else if (P_.path) P_.path = null; else openMenu(); }
  else if (k === 'Enter') setTB(!G.tb);
  else if (k === 'q') { selectNextReady(); quickCast(P_.sel); }
  else if (k === 'c' || k === 'b') openSpellbook(CLASSES[P_.members[P_.sel].cls].sp ? P_.sel : (P_.lastCaster != null ? P_.lastCaster : P_.sel));
  else if (k === 'i') openChar(P_.sel, 'inv'); else if (k === 'j') openJournal(); else if (k === 'm') openMap(); else if (k === 'r') openRest();
  else if (k === 'e') interactNearby(); else if (k === 'Tab') cycleTarget();
  else if (k === '=' || k === '+') { RN.userZoom++; resizeView(); } else if (k === '-') { RN.userZoom--; resizeView(); }
  else if ((k === ' ' || k === 'f') && !nearestTarget()) { if (G.tb) passTurn(); else log('No enemy in sight.', 'dim'); }
  else if (k === 'p') passTurn();
}
function heldKeys() {
  const P_ = G.party; if (G.pick) return;
  let sx = 0, sy = 0;
  if (KEYS.w || KEYS.ArrowUp) sy -= 1; if (KEYS.s || KEYS.ArrowDown) sy += 1; if (KEYS.a || KEYS.ArrowLeft) sx -= 1; if (KEYS.d || KEYS.ArrowRight) sx += 1;
  if (sx || sy) {
    movingByKeys = 0.25; P_.path = null; P_.goal = null;
    if (!P_.mv && (!G.tb || tbWaiting())) { const dx = sign(sx + sy), dy = sign(sy - sx); partyStep(dx, dy); }
  }
  if ((KEYS[' '] || KEYS.f) && readyOrder().length) { if (nearestTarget()) partyAttack(null); }
}
let movingByKeys = 0;
let frameErrs = 0;
function frame(t) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (t - lastT) / 1000 || 0); lastT = t;
  try {
    if (G.mode === 'title') drawTitle(dt);
    else if (G.map && G.party && G.party.vis) {
      if (movingByKeys > 0) movingByKeys -= dt;
      if (G.mode === 'play' && !uiBusy()) {
        heldKeys();
        if (G.tb) { if (!tbWaiting()) simulate(dt * 1.6); else { selectNextReady(); followPath(); } } else { simulate(dt); followPath(); }
        const g = G.party.goal; if (g && g.mon && !G.party.mv) { if (g.mon.hp <= 0) { G.party.goal = null; G.party.path = null; } else if (inMelee(g.mon)) { G.party.goal = null; G.party.path = null; partyAttack(g.mon); } }
      }
      animTick(dt); updateFX(dt); updateHover(); drawWorld(dt); updateHUD();
    }
  } catch (e) {
    // never let one bad frame stop the game: drop transient effects and carry on
    if (frameErrs++ < 5) console.error(e);
    FX.projs = []; FX.parts = []; FX.rings = []; FX.floats = []; RN.ctx.globalAlpha = 1; RN.ctx.globalCompositeOperation = 'source-over';
  }
}
function boot(hot) {
  RN.cv = $('world'); RN.ctx = RN.cv.getContext('2d'); RN.ov = $('overlay'); RN.octx = RN.ov.getContext('2d');
  buildSprites(); initUI(); loadOpts(); resizeView();
  window.addEventListener('resize', () => { resizeView(); uiDirty = true; });
  window.addEventListener('keydown', onKey); window.addEventListener('keyup', e => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; delete KEYS[k]; });
  window.addEventListener('blur', () => { KEYS = {}; });
  const view = $('view');
  view.addEventListener('pointermove', e => { const p = screenToLogical(e); mouse.x = p[0]; mouse.y = p[1]; mouse.in = true; });
  view.addEventListener('pointerleave', () => { mouse.in = false; });
  view.addEventListener('pointerdown', e => { const p = screenToLogical(e); mouse.x = p[0]; mouse.y = p[1]; mouse.in = true; updateHover(); if (G.mode === 'play') worldClick(e.button === 2); if (e.pointerType === 'touch') mouse.in = false; });
  view.addEventListener('contextmenu', e => e.preventDefault());
  view.addEventListener('wheel', e => { if (G.mode !== 'play' || uiBusy()) return; RN.userZoom += e.deltaY < 0 ? 1 : -1; RN.userZoom = clamp(RN.userZoom, -3, 4); resizeView(); e.preventDefault(); }, { passive: false });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { KEYS = {}; autosave(); } });
  if (window.claude && window.claude.hot && window.claude.hot.snapshot) { try { window.claude.hot.snapshot(() => (G.mode === 'play' && G.map ? { save: serialize() } : {})); } catch (e) { /* optional */ } }
  if (hot && hot.save) { try { loadData(hot.save); } catch (e) { showTitle(); } } else showTitle();
  requestAnimationFrame(frame);
}
loadAssets(() => {
  const start = d => boot(d || {});
  const hot = window.claude && window.claude.hot;
  if (hot && hot.ready) hot.ready(start); else start(hot && hot.data ? hot.data : {});
});
window.__T = { REGIONS, DUNGEONS, BUILDINGS, NPCS, QUESTS, ITEMS, MON, SPELLS, RUMORS, TOWN_INFO, GATE, getMap, canStand, findPath, genItem, itemName, itemLines, itemValue, iconURL, charSheet, enterMap, castSpell, partyAttack, openBuilding, openDialog, openChar, openChest, closeAllWins, simulate, WINS, MAPS, startQuest, completeQuest, questReady, giveItem, mkItem, levelUp, restParty, partyStep, walkTo, RN, FX, saveGame, loadGame, serialize, loadData, damageMonster, mkMon, rebuildOcc, computeFlow, animTick, openJournal, openMap, openMenu, openRest, openSpellbook, interact, setTB, tbWaiting, maxHP, maxSP, armorClass, SPELL_LIST, CLASSES, newGame, showEnding, addBuff, giveXP, skillCap, SKILLS, heldKeys };
window.__T.tileScreen = (x, y) => { const m = G.map, z = tileH(m, x, y); const r = RN.cv.getBoundingClientRect(); return [r.left + (wpx(x, y) - RN.cx) * RN.zoom, r.top + (wpy(x, y, z) - RN.cy) * RN.zoom]; };
