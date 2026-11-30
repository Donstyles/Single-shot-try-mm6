// ===== Phones and tablets: touch controls, fullscreen, home-screen app behaviour =====
const JOY = { x: 0, y: 0, id: null };
let HOLD_ATK = false;
let ROT = false; // true while the game is drawn rotated to stay landscape on an upright phone
// Always landscape: iPhones cannot lock orientation from a page, so when a touch device is upright
// the whole game box is turned a quarter turn clockwise and touch input is mapped back (localPoint).
function applyOrientation() {
  const app = $('app'); if (!app) return; const w = window.innerWidth, h = window.innerHeight;
  const want = IS_TOUCH && h > w;
  if (want) { app.style.position = 'absolute'; app.style.left = '0'; app.style.top = '0'; app.style.width = h + 'px'; app.style.height = w + 'px'; app.style.transformOrigin = '0 0'; app.style.transform = 'translate(' + w + 'px,0) rotate(90deg)'; }
  else if (ROT) { app.style.position = ''; app.style.left = ''; app.style.top = ''; app.style.width = ''; app.style.height = ''; app.style.transformOrigin = ''; app.style.transform = ''; }
  ROT = want; document.body.classList.toggle('rot', want);
}
// viewport point -> point inside the game box
function localPoint(cx, cy) { if (ROT) return [cy, window.innerWidth - cx]; const r = $('app').getBoundingClientRect(); return [cx - r.left, cy - r.top]; }
function screenPoint(lx, ly) { if (ROT) return [window.innerWidth - ly, lx]; const r = $('app').getBoundingClientRect(); return [lx + r.left, ly + r.top]; }
function isStandalone() { return !!(window.navigator.standalone || (window.matchMedia && (matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches)) || document.fullscreenElement || document.webkitFullscreenElement); }
function canFullscreen() { const el = document.documentElement; return !!(el.requestFullscreen || el.webkitRequestFullscreen); }
function goFullscreen(on) {
  const el = document.documentElement, d = document;
  try {
    if (on === false || (on == null && (d.fullscreenElement || d.webkitFullscreenElement))) { (d.exitFullscreen || d.webkitExitFullscreen || (() => {})).call(d); return; }
    const req = el.requestFullscreen || el.webkitRequestFullscreen; if (!req) return;
    const p = req.call(el, { navigationUI: 'hide' });
    const lock = () => { try { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {}); } catch (e) { /* not lockable here */ } };
    if (p && p.then) p.then(lock).catch(() => {}); else lock();
  } catch (e) { /* fullscreen refused: carry on windowed */ }
}
function setTouchMode(on) {
  if (IS_TOUCH === !!on && document.body.classList.contains('touch') === !!on) return;
  IS_TOUCH = !!on; document.body.classList.toggle('touch', IS_TOUCH);
  buildActions(); $('joy').hidden = !IS_TOUCH; if (RN.cv) resizeView(); uiDirty = true;
}
function buildActions() {
  const A = $('actions'); if (!A) return;
  if (IS_TOUCH) {
    A.innerHTML = '<div id="tbflag"></div>' +
      '<button class="btn" data-hud="use">' + iconHTML('hand', 22) + '<span>Use</span></button>' +
      '<button class="btn" data-hud="target">' + iconHTML('ui:64:0', 22) + '<span>Target</span></button>' +
      '<button class="btn" data-hud="tb" id="tbbtn">' + iconHTML('lock', 22) + '<span>Turns</span></button>' +
      '<button class="btn" data-hud="cast">' + iconHTML('book:blue', 22) + '<span>Cast</span></button>' +
      '<button class="btn" data-hud="quick">' + iconHTML('bolt:fire', 22) + '<span>Quick</span></button>' +
      '<button class="btn gold" data-hud="attack" id="atkbtn">' + iconHTML('sheet:2:0', 26) + '<span>Attack</span></button>';
  } else {
    A.innerHTML = '<div id="tbflag"></div><button class="btn" data-hud="attack" id="atkbtn" data-tip="Attack with whoever is ready <kbd>Space</kbd> / <kbd>F</kbd>">' + iconHTML('sheet:2:0', 20) + 'Attack</button><button class="btn" data-hud="quick" data-tip="Cast a quick spell <kbd>Q</kbd>">' + iconHTML('bolt:fire', 20) + 'Quick</button><button class="btn" data-hud="cast" data-tip="Open the spellbook <kbd>C</kbd>">' + iconHTML('book:blue', 20) + 'Cast</button><button class="btn" data-hud="tb" id="tbbtn" data-tip="Toggle turn-based combat <kbd>Enter</kbd>">Turns</button>';
  }
  // holding the attack button keeps swinging, like holding Space
  const b = $('atkbtn');
  const up = () => { HOLD_ATK = false; };
  b.addEventListener('pointerdown', () => { HOLD_ATK = true; }); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('pointerleave', up);
}
function initJoystick() {
  const j = $('joy'), knob = j.querySelector('i');
  const set = e => {
    const r = j.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, R = j.offsetWidth / 2;
    const sdx = e.clientX - cx, sdy = e.clientY - cy; let dx = (ROT ? sdy : sdx) / R, dy = (ROT ? -sdx : sdy) / R; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; }
    JOY.x = dx; JOY.y = dy; knob.style.transform = 'translate(' + (dx * R * 0.55) + 'px,' + (dy * R * 0.55) + 'px)';
  };
  const end = e => { if (JOY.id !== e.pointerId) return; JOY.id = null; JOY.x = JOY.y = 0; knob.style.transform = ''; };
  j.addEventListener('pointerdown', e => { JOY.id = e.pointerId; try { j.setPointerCapture(e.pointerId); } catch (x) { /* older browsers */ } set(e); audioInit(); e.preventDefault(); });
  j.addEventListener('pointermove', e => { if (JOY.id === e.pointerId) set(e); });
  j.addEventListener('pointerup', end); j.addEventListener('pointercancel', end); j.addEventListener('lostpointercapture', end);
}
// joystick vector -> one of eight screen directions
function joyDir() {
  const l = Math.hypot(JOY.x, JOY.y); if (l < 0.3) return null;
  const a = Math.atan2(JOY.y, JOY.x), k = Math.round(a / (Math.PI / 4));
  return [Math.round(Math.cos(k * Math.PI / 4)), Math.round(Math.sin(k * Math.PI / 4))];
}
// world canvas: mouse acts on press; touch acts on tap, long-press inspects, two fingers pinch-zoom
function initPointer(view) {
  const pts = new Map(); let tapOK = false, lpTimer = null, pinch0 = 0, lpFired = false;
  const setMouse = e => { const p = screenToLogical(e); mouse.x = p[0]; mouse.y = p[1]; mouse.in = true; };
  view.addEventListener('pointermove', e => {
    if (e.pointerType !== 'touch') { setMouse(e); return; }
    const t = pts.get(e.pointerId); if (!t) return; t.x = e.clientX; t.y = e.clientY;
    if (Math.hypot(t.x - t.sx, t.y - t.sy) > 14) { tapOK = false; clearTimeout(lpTimer); }
    if (pts.size === 2) {
      const [a, b] = [...pts.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch0 && d > pinch0 * 1.3) { RN.userZoom = clamp(RN.userZoom + 1, -3, 4); pinch0 = d; resizeView(); }
      else if (pinch0 && d < pinch0 * 0.77) { RN.userZoom = clamp(RN.userZoom - 1, -3, 4); pinch0 = d; resizeView(); }
    }
  });
  view.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') mouse.in = false; });
  view.addEventListener('pointerdown', e => {
    audioInit();
    if (e.pointerType !== 'touch') { setMouse(e); updateHover(); if (G.mode === 'play') worldClick(e.button === 2); return; }
    if (!IS_TOUCH) setTouchMode(true);
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY });
    clearTimeout(lpTimer); lpFired = false;
    if (pts.size === 1) {
      tapOK = true; setMouse(e); updateHover();
      lpTimer = setTimeout(() => { if (!tapOK || G.mode !== 'play' || uiBusy()) return; lpFired = true; tapOK = false; updateHover(); if (RN.hoverMon) inspectMonster(RN.hoverMon); else if (G.pick) cancelPick(); }, 480);
    } else { tapOK = false; const [a, b] = [...pts.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); }
  });
  const up = e => {
    if (e.pointerType !== 'touch') return;
    const had = pts.delete(e.pointerId); clearTimeout(lpTimer); if (pts.size < 2) pinch0 = 0;
    if (had && tapOK && !lpFired && pts.size === 0 && e.type === 'pointerup') { setMouse(e); updateHover(); if (G.mode === 'play') worldClick(false); }
    tapOK = false; if (pts.size === 0) mouse.in = false;
  };
  view.addEventListener('pointerup', up); view.addEventListener('pointercancel', up);
  view.addEventListener('contextmenu', e => e.preventDefault());
  view.addEventListener('wheel', e => { if (G.mode !== 'play' || uiBusy()) return; RN.userZoom = clamp(RN.userZoom + (e.deltaY < 0 ? 1 : -1), -3, 4); resizeView(); e.preventDefault(); }, { passive: false });
}
// long-press shows the tooltip that a mouse would get by hovering
function initTouchTips() {
  let timer = null, hideT = null; const tip = $('tip');
  document.addEventListener('touchstart', e => {
    clearTimeout(timer); clearTimeout(hideT); tip.hidden = true;
    const t = e.target.closest ? e.target.closest('[data-tip]') : null; if (!t) return; const touch = e.touches[0]; const x0 = touch.clientX, y0 = touch.clientY;
    timer = setTimeout(() => {
      tip.innerHTML = t.dataset.tip; tip._for = null; tip.hidden = false; const app = $('app'), lp = localPoint(x0, y0);
      let x = lp[0] - tip.offsetWidth / 2, y = lp[1] - tip.offsetHeight - 26; if (y < 4) y = lp[1] + 30;
      tip.style.left = clamp(x, 4, app.offsetWidth - tip.offsetWidth - 4) + 'px'; tip.style.top = clamp(y, 4, app.offsetHeight - tip.offsetHeight - 4) + 'px';
      hideT = setTimeout(() => { tip.hidden = true; }, 3500);
    }, 420);
  }, { passive: true });
  const cancel = () => clearTimeout(timer);
  document.addEventListener('touchmove', cancel, { passive: true }); document.addEventListener('touchend', cancel, { passive: true });
}
// While rotated, the browser's own scrolling runs along the wrong axis, so lists are dragged by hand.
function initRotScroll() {
  let sc = null;
  document.addEventListener('touchstart', e => {
    sc = null; if (!ROT) return; let el = e.target;
    while (el && el !== document.body && el.nodeType === 1) { const cs = getComputedStyle(el); if ((cs.overflowY === 'auto' || cs.overflowY === 'scroll') && el.scrollHeight > el.clientHeight + 1) break; el = el.parentElement; }
    if (!el || el === document.body || el.nodeType !== 1) return; sc = { el, x: e.touches[0].clientX, top: el.scrollTop, moved: false };
  }, { passive: true });
  document.addEventListener('touchmove', e => {
    if (!ROT || !sc) return; const d = e.touches[0].clientX - sc.x; if (Math.abs(d) > 6) sc.moved = true;
    if (sc.moved) { sc.el.scrollTop = sc.top + d; if (e.cancelable) e.preventDefault(); }
  }, { passive: false });
  document.addEventListener('touchend', () => { sc = null; }, { passive: true });
}
function initMobile() {
  initRotScroll();
  const coarse = window.matchMedia && matchMedia('(pointer: coarse)').matches;
  initJoystick(); initTouchTips();
  setTouchMode(!!coarse);
  buildActions();
  // iOS: stop pinch-zooming and double-tap zooming of the page itself
  document.addEventListener('gesturestart', e => e.preventDefault());
  document.addEventListener('dblclick', e => { if (IS_TOUCH) e.preventDefault(); }, { passive: false });
  const rs = () => { resizeView(); uiDirty = true; };
  window.addEventListener('orientationchange', () => setTimeout(rs, 250));
  document.addEventListener('fullscreenchange', rs); document.addEventListener('webkitfullscreenchange', rs);
  if (window.visualViewport) window.visualViewport.addEventListener('resize', rs);
  window.addEventListener('pagehide', () => { KEYS = {}; autosave(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && AC && AC.state === 'suspended') AC.resume(); });
  document.addEventListener('pointerdown', () => { if (AC && AC.state === 'suspended') AC.resume(); }, { passive: true });
  // offline play once installed to the home screen (only when served over http(s) as its own page)
  try { if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && window.top === window) navigator.serviceWorker.register('sw.js').catch(() => {}); } catch (e) { /* framed or blocked */ }
}
// extra line for the title screen on phones
function mobileTitleNote() {
  if (!IS_TOUCH) return '';
  if (isStandalone()) return '';
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (canFullscreen() && !ios) return '<button class="btn" data-t="fs">Fullscreen</button>';
  if (ios) return '<p class="small" style="color:#d8c8e8;margin:10px 0 0">For full-screen play: Share → Add to Home Screen, then open it from there. The game is always played in landscape.</p>';
  return '';
}
