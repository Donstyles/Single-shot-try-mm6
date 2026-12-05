// ================= Eskermoor, chapter 1 =================
// The game is set into the block engine's own closure. It adds units to UNITS, draws them, and takes over taps and the tick
// through EXT. Places in the script are given in the map's own coordinates and turned into the current view where they are used.
const WTAB = __WTAB__, WEP_B64 = '__WEP__', TICKS = 59, DIRV = Object.values(DIRS), SAVE_KEY = 'eskermoor-1';
const GAME = { mode: 'scene', auto: false, arm: 'sword', level: 0, goal: null, follow: [], light: 'dusk', talking: false, clock: 0, scene: 0, lost: 0 };
const el = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const bytes = b64 => Uint8Array.from(atob(b64), c => c.charCodeAt(0));

// ---------- time: everything waits on the game's own clock, so a faster clock plays the whole chapter faster ----------
const waits = [];
const wait = s => new Promise(r => waits.push({ t: s, r }));
const until = fn => new Promise(r => waits.push({ fn, r }));
const pause = ms => new Promise(r => setTimeout(r, GAME.auto ? 20 : ms));

// ---------- the one sprite, in several colours ----------
// A unit palette holds two cloth colours: entries 8-10 and 11-14. The portrait palette repeats them at 2 and 3-7.
const SPR = decodeSPR(bytes(SPR_B64)), PALS = [];
for (let p = 0; p < 5; p++) PALS.push({ unit: SPR.pal[p], face: SPR.pal[8 + p] });
const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
function dress(a, b) {
  const unit = SPR.pal[0].map(c => c.slice()), face = SPR.pal[8].map(c => c.slice());
  a.forEach((h, i) => { unit[8 + i] = rgb(h); }); b.forEach((h, i) => { unit[11 + i] = rgb(h); });
  face[2] = rgb(a[1]); [b[3], b[2], b[1], b[0]].forEach((h, i) => { face[3 + i] = rgb(h); }); face[7] = rgb(b[0]).map(v => Math.round(v * 0.7));
  PALS.push({ unit, face }); return PALS.length - 1;
}
const P = { ylva: 0, dagny: 1, hild: 2, brenna: 3, lady: 4,
  reaver: dress(['#2c2629', '#40373a', '#5a4f50'], ['#3c1216', '#5e1c20', '#822a28', '#aa3e34']),
  hervor: dress(['#6e6a62', '#a09a8e', '#d6d0c2'], ['#17171b', '#27272d', '#3a3a42', '#54545e']),
  sister: dress(['#5c4226', '#806034', '#a68248'], ['#2a3322', '#3e4a2e', '#566a3e', '#748a5a']) };
// Sheets are painted once for each palette and each light: [outdoors, under a roof].
const LIGHTS = { dusk: [[1, 0.93, 0.86], [1, 0.9, 0.76]], night: [[0.6, 0.68, 0.96], [1, 0.87, 0.72]] };
const sheets = new Map();
function tinted(px, w, h, pal, t) {
  const cv = el('canvas', { width: w, height: h }), c = cv.getContext('2d'), id = c.createImageData(w, h), o = id.data;
  for (let i = 0; i < w * h; i++) { const v = px[i]; if (!v) continue; o[i * 4] = pal[v][0] * t[0]; o[i * 4 + 1] = pal[v][1] * t[1]; o[i * 4 + 2] = pal[v][2] * t[2]; o[i * 4 + 3] = 255; }
  c.putImageData(id, 0, 0); return cv;
}
function sheetOf(u) { const inside = roofed(u.x, u.y, u.z) ? 1 : 0, key = u.pal + GAME.light + inside; let s = sheets.get(key); if (!s) sheets.set(key, s = tinted(SPR.px, 256, 488, PALS[u.pal].unit, LIGHTS[GAME.light][inside])); return s; }
function portrait(pal) {
  const c = $('face').getContext('2d'), id = c.createImageData(32, 48), o = id.data, pl = PALS[pal].face;
  for (let y = 0; y < 48; y++) for (let x = 0; x < 32; x++) { const v = SPR.px[(456 + x) * 256 + 80 + 47 - y], k = (y * 32 + x) * 4; if (!v) continue; o[k] = pl[v][0]; o[k + 1] = pl[v][1]; o[k + 2] = pl[v][2]; o[k + 3] = 255; }
  c.clearRect(0, 0, 32, 48); c.putImageData(id, 0, 0);
}

// ---------- weapons ----------
// The weapon pictures come from the weapon sheet, assets/units/wep.spr; a build made without it plays the swings empty-handed.
function decodeWEP(b) {
  const pal = []; for (let p = 0; p < 16; p++) { const c = []; for (let i = 0; i < 16; i++) { const v = b[p * 32 + i * 2] | (b[p * 32 + i * 2 + 1] << 8); c.push([(v & 31) << 3, ((v >> 5) & 31) << 3, ((v >> 10) & 31) << 3]); } pal.push(c); }
  const px = new Uint8Array(256 * 256); for (let i = 0; i < 256 * 128; i++) { px[i * 2] = b[512 + i] & 15; px[i * 2 + 1] = b[512 + i] >> 4; } return { pal, px };
}
const WSPR = WEP_B64 ? decodeWEP(bytes(WEP_B64)) : null, wsheets = new Map();
function wsheetOf(u) { if (!WSPR) return null; const inside = roofed(u.x, u.y, u.z) ? 1 : 0, key = GAME.light + inside; let s = wsheets.get(key); if (!s) wsheets.set(key, s = tinted(WSPR.px, 256, 256, WSPR.pal[0], LIGHTS[GAME.light][inside])); return s; }
function drawWeapon(ctx, sheet, wf, ox, oy, mirror, weapon) {
  const fr = WTAB.frames[wf + WTAB.first[weapon.kind]]; if (!fr) return; const [angle, tiles] = fr;
  ctx.save(); ctx.translate(Math.round(ox), Math.round(oy)); if (mirror) ctx.scale(-1, 1); ctx.rotate(angle * Math.PI / 180);
  for (const [x, y, w, h, dx, dy, m] of tiles) { ctx.save(); ctx.translate(dx + (m & 1 ? w : 0), dy + (m & 2 ? h : 0)); ctx.scale(m & 1 ? -1 : 1, m & 2 ? -1 : 1); ctx.drawImage(sheet, x, y + weapon.v, w, h, 0, 0, w, h); ctx.restore(); }
  ctx.restore();
}
// pow adds to strength; reach 2 strikes over one tile in a straight line; range is the nearest and farthest tile a shot carries;
// rest is the time she needs to recover after a blow; shield is the chance to turn a blow that comes from the front.
const ARMS = {
  sword: { name: 'Sword and shield', seq: 'swing1', kind: 2, v: 0, pow: 3, reach: 1, rest: 0.8, shield: 0.3 },
  axe: { name: 'Long axe', seq: 'swing1', kind: 5, v: 0, pow: 6, reach: 1, rest: 1.3 },
  spear: { name: 'Spear', seq: 'thrust1', kind: 14, v: 0, pow: 4, reach: 2, rest: 1.0 },
  bow: { name: 'Bow', seq: 'bow1', kind: 11, v: 0, pow: 2, range: [1, 7], rest: 1.2 },
  ward: { name: 'Sword and shield', seq: 'swing1', kind: 2, v: 0, pow: 3, reach: 1, rest: 0.8, shield: 0.55 },   // the Captain's arm: she has carried a shield for twenty years
  blunt: { name: 'Blunted sword', seq: 'swing1', kind: 2, v: 0, pow: 1, reach: 1, rest: 1.1 },
}, SHIELD = { kind: 18, v: 0 };

// ---------- animation: a unit plays one of the sprite's own sequences ----------
function stepWeapon(w, dt) { if (w.done) return; w.wait -= dt * TICKS; let guard = 0; while (w.wait <= 0 && !w.done && guard++ < 200) { const o = w.ops[w.i++]; if (!o || o[0] === 'end') { w.done = true; w.f = -1; break; } if (typeof o[0] !== 'number') continue; w.f = o[0]; if (o[1] === 0) { w.done = true; break; } w.wait += o[1]; } }
function advance(p, dt) {
  if (p.w) stepWeapon(p.w, dt); if (p.done) return; p.wait -= dt * TICKS; let guard = 0;
  while (p.wait <= 0 && !p.done && guard++ < 200) {
    const o = p.ops[p.i]; if (!o || o[0] === 'end') { p.done = true; break; } if (o[0] === 'loop') { p.i = 0; continue; } p.i++;
    if (o[0] === 'm') { p.ox += p.flip ? -o[1] : o[1]; p.oy += o[2]; continue; } if (o[0] === 'flip') { p.flip ^= 1; continue; } if (o[0] === 'layer') { p.layer = o[1]; continue; }
    if (o[0] === 'w') { p.w = { ops: WTAB.seqs[o[1]] || [], i: 0, wait: p.wait, f: -1, done: false }; stepWeapon(p.w, 0); continue; }
    if (typeof o[0] !== 'number') continue;
    p.f = o[0]; if (o[1] === 0) { p.done = true; p.hold = true; break; } p.wait += o[1];
  }
}
const seqOf = (u, key) => SEQS[key][u.back ? 'b' : 'f'];
const firstFrame = ops => ops.find(o => typeof o[0] === 'number')[0];
const lengthOf = ops => { let t = 0; for (const o of ops) if (typeof o[0] === 'number') t += o[1]; return t / TICKS; };
const strikeTime = ops => { let t = 0; for (const o of ops) if (typeof o[0] === 'number') { if (o[1] >= 14) return (t + 2) / TICKS; t += o[1]; } return t / TICKS / 2; };   // the long-held frame is the blow itself
function act(u, key, wpn) { const ops = seqOf(u, key); u.play = { ops, i: 0, wait: 0, ox: 0, oy: 0, f: firstFrame(ops), flip: 0, done: false, hold: false, w: null, layer: 0, wpn }; advance(u.play, 0); return u.play; }

// ---------- units ----------
const COMPASS = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] };
function face(u, dx, dy) { u.dx = dx; u.dy = dy; u.back = dx < 0 || dy < 0 ? 1 : 0; u.flip = dx > 0 || dy < 0 ? 1 : 0; }
function look(u, dir) { let [dx, dy] = COMPASS[dir]; for (let r = 0; r < ROT; r++) [dx, dy] = [dy, -dx]; face(u, dx, dy); }
function faceTo(u, t) { const ex = t.x - u.x, ey = t.y - u.y; if (!ex && !ey) return; if (Math.abs(ex) >= Math.abs(ey)) face(u, Math.sign(ex), 0); else face(u, 0, Math.sign(ey)); }
const occupant = (x, y, z, but) => UNITS.find(v => v !== but && !v.gone && v.x === x && v.y === y && Math.abs(v.z - z) < 5);
function freeSpot(vx, vy, z, u) {
  if (standable(vx, vy, z) && !occupant(vx, vy, z, u)) return [vx, vy, z];
  for (let r = 1; r < 5; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) for (const dz of [0, 1, -1]) if (Math.max(Math.abs(dx), Math.abs(dy)) === r && standable(vx + dx, vy + dy, z + dz) && !occupant(vx + dx, vy + dy, z + dz, u)) return [vx + dx, vy + dy, z + dz];
  return [vx, vy, z];
}
function put(u, x, y, z, dir) {
  const [vx, vy] = toView(x, y), s = freeSpot(vx, vy, z, u); if (s[0] !== vx || s[1] !== vy || s[2] !== z) GAME.moved.push(u.name + ' ' + [x, y, z]);
  place(s[0], s[1], s[2], u); if (dir) look(u, dir); u.play = null; u.pose = null; u.gone = false; u.alpha = 1; u.busy = false; u.cool = 0; u.target = null;
}
function unit(o) {
  const u = Object.assign({ fx: 0, fy: 0, fz: 0, k: 1, back: 0, flip: 0, dx: 0, dy: 1, path: [], t: Math.random() * 9, pace: 0.25, pal: 0, side: 0, hp: 1, atk: 0, def: 0, mv: 4, spd: 5, wpn: ARMS.sword, name: '', play: null, pose: null, gone: false, guard: false, alpha: 1 }, o);
  u.max = u.hp; UNITS.push(u); put(u, o.x, o.y, o.z, o.face); return u;
}
GAME.moved = []; GAME.log = [];   // what had to be moved off a taken tile, and how each fight went
Object.assign(hero, { name: 'Ylva', pal: P.ylva, side: 1, hp: 34, max: 34, atk: 7, def: 2, mv: 4, spd: 7, wpn: ARMS.sword, dx: 0, dy: -1, pace: 0.24, play: null, pose: null, gone: false, guard: false, alpha: 1 });
const POSES = { down: 'down', kneel: 'critical', guard: 'defend', arm: 'armUp' };
EXT.drawUnit = (ctx, u, x, y) => {
  const p = u.play, side = u.back ? 'b' : 'f'; let f, ox = 0, oy = 0;
  if (p) { f = p.f; ox = u.flip ? -p.ox : p.ox; oy = p.oy; }
  else if (u.k < 1) f = seqFrame(SEQS.walk[side], u.t * TICKS * 1.5);
  else if (u.pose) { const ops = SEQS[POSES[u.pose]][side]; f = ops[ops.length - 1][0]; }
  else if (B.on && u.hp > 0 && u.hp <= u.max * 0.25) f = SEQS.critical[side][0][0];
  else f = u.back ? 8 : 2;
  if (u.alpha < 1) ctx.globalAlpha = u.alpha;
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(x - 8, y + 1, 16, 4); ctx.fillRect(x - 6, y, 12, 6);
  const mir = u.flip ^ (p ? p.flip : 0), ws = p && p.w && p.w.f >= 0 && p.wpn ? wsheetOf(u) : null, over = ws && WTAB.over[p.layer || 0];
  if (ws && !over) drawWeapon(ctx, ws, p.w.f, x + ox, y + oy, mir, p.wpn);
  drawUnit(ctx, f, x + ox, y + oy, mir, sheetOf(u));
  if (ws && over) drawWeapon(ctx, ws, p.w.f, x + ox, y + oy, mir, p.wpn);
  ctx.globalAlpha = 1;
};

// ---------- the page around the picture ----------
const stageBox = $('box'), talkBox = $('talk');
let talk = null, cardDone = null, bannerT = 0;
// A spoken line is laid out whole from its first letter: the part not yet said is in the box but unseen, so no word
// moves to another row and the box keeps its size while the line appears.
const lineSaid = document.createTextNode(''), lineRest = el('span', { className: 'rest' }); $('line').replaceChildren(lineSaid, lineRest);
function showLine(full, n) { lineSaid.nodeValue = full.slice(0, n); lineRest.textContent = full.slice(n); }
function showTalk(who, text) { talkBox.hidden = false; talkBox.classList.toggle('plain', !who); $('who').textContent = who ? who.name : ''; $('who').hidden = !who; if (who) portrait(who.pal); $('picks').replaceChildren(); showLine(text, text.length); }
// one speech: the words come in at reading speed; a tap shows them all, the next tap goes on
function say(who, text) {
  return new Promise(res => { GAME.talking = true; showTalk(who, ''); showLine(text, 0); $('more').hidden = false; talk = { full: text, n: 0, res }; if (GAME.auto) wait(0.02).then(() => { talk.n = text.length; advanceTalk(); }); });
}
function advanceTalk() {
  if (!talk || talk.picks) return; if (talk.n < talk.full.length) { talk.n = talk.full.length; showLine(talk.full, talk.n); return; }
  const t = talk; talk = null; GAME.talking = false; sfx.page(); t.res(); setTimeout(() => { if (!GAME.talking) talkBox.hidden = true; }, 0);
}
function choose(who, text, options) {
  return new Promise(res => { GAME.talking = true; showTalk(who, text); $('more').hidden = true; talk = { full: text, n: text.length, picks: true };
    const done = i => { talk = null; GAME.talking = false; talkBox.hidden = true; res(i); };
    options.forEach((o, i) => $('picks').append(el('button', { textContent: o, onclick: () => done(i) })));
    if (GAME.auto) wait(0.02).then(() => done(GAME.autoPick || 0)); });
}
// a card over the whole picture: a title and a few words, closed by a tap, or by one of its buttons
function card(top, title, text, buttons) {
  return new Promise(res => { GAME.talking = true; $('card').hidden = false; $('cardTop').textContent = top || ''; $('cardTop').hidden = !top; $('cardTitle').textContent = title || ''; $('cardTitle').hidden = !title; $('cardText').textContent = text || '';
    const done = i => { cardDone = null; $('card').hidden = true; GAME.talking = false; audio(); sfx.page(); res(i); };
    $('cardActs').replaceChildren(...(buttons ? buttons.map((b, i) => el('button', { textContent: b, className: i ? '' : 'main', onclick: () => done(i) })) : [el('span', { className: 'hint', textContent: 'Tap to go on' })]));
    cardDone = buttons ? null : () => done(0); if (GAME.auto) wait(0.02).then(() => done(0)); });
}
stageBox.addEventListener('click', e => { if (e.target.closest('button') || e.target.closest('#help')) return; if (cardDone) cardDone(); else advanceTalk(); });
addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.tagName !== 'BUTTON' && GAME.talking) { e.preventDefault(); if (cardDone) cardDone(); else advanceTalk(); } });
async function fade(on) { $('fade').classList.toggle('on', on); await pause(480); }
function banner(text, secs = 0) { $('banner').textContent = text; $('banner').hidden = !text; bannerT = secs; }
function setBar(html, buttons = []) { $('bar').hidden = !html; $('goal').innerHTML = html; $('acts').replaceChildren(...buttons.filter(Boolean).map(([label, fn, main]) => el('button', { textContent: label, className: main ? 'main' : '', onclick: fn }))); }

// ---------- walking about ----------
const T_GOAL = overlay((x, y, d) => 'rgba(255,196,84,' + (d < 1.6 || edgeY(x) - y <= 1 ? 0.95 : 0.4) + ')');
const T_HIT = overlay((x, y, d) => 'rgba(255,84,64,' + (d < 1.6 || edgeY(x) - y <= 1 ? 0.95 : 0.5) + ')');
const goalView = () => { const g = GAME.goal, [x, y] = toView(g.x, g.y); return [x, y, g.z]; };
function paintGoal() { TINT.clear(); if (GAME.goal && GAME.mode === 'roam') { const [x, y, z] = goalView(); TINT.set(I(x, y, z - 1), T_GOAL); } }
function walkToGoal() { if (!GAME.goal) return; const p = findPath([hero.x, hero.y, hero.z], goalView()); if (p) hero.path = p; }
// the player walks freely until Ylva stands within r tiles of a place
async function reach(text, x, y, z, r = 1) {
  GAME.goal = { x, y, z, r }; GAME.mode = 'roam'; focus = hero; paintGoal(); setBar(text, [['Walk there', walkToGoal, true]]);
  await until(() => { const [gx, gy] = goalView(); if (GAME.auto && hero.k >= 1 && !hero.path.length) walkToGoal(); return hero.k >= 1 && Math.abs(hero.x - gx) + Math.abs(hero.y - gy) <= r && Math.abs(hero.z - z) <= 2; });
  hero.path = []; held.clear(); GAME.goal = null; GAME.mode = 'scene'; TINT.clear(); setBar('');
}
// someone else walks to a place by herself
async function walk(u, x, y, z) {
  for (let n = 0; n < 5; n++) { const [vx, vy] = toView(x, y); if (u.x === vx && u.y === vy && u.z === z && u.k >= 1) return; const p = findPath([u.x, u.y, u.z], [vx, vy, z]); if (!p) { place(vx, vy, z, u); return; } u.path = p; await until(() => u.k >= 1 && !u.path.length); }
}
// the others keep a few steps behind her
let crumbs = [];
function followers() {
  const c0 = crumbs[crumbs.length - 1]; if (!c0 || c0[0] !== hero.x || c0[1] !== hero.y || c0[2] !== hero.z) { crumbs.push([hero.x, hero.y, hero.z]); if (crumbs.length > 12) crumbs.shift(); }
  GAME.follow.forEach((f, i) => { if (f.k < 1 || f.path.length) return; const gap = 2 + i, c = crumbs[crumbs.length - 1 - gap]; if (!c || (f.x === c[0] && f.y === c[1])) return;
    if (Math.abs(f.x - hero.x) + Math.abs(f.y - hero.y) <= gap && Math.abs(f.z - hero.z) < 4) return; const p = findPath([f.x, f.y, f.z], c); if (p) f.path = p.slice(0, 2); });
}

// ---------- sound: made here from tones and noise, there are no recordings ----------
const SND = { ctx: null, on: true };
function audio() {
  if (!SND.on || GAME.auto) return null;
  if (!SND.ctx) { try { SND.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { SND.on = false; return null; } }
  if (SND.ctx.state === 'suspended') SND.ctx.resume(); return SND.ctx;
}
function tone(freq, dur, { type = 'sine', vol = 0.15, to = freq, at = 0, attack = 0.005 } = {}) {
  const c = audio(); if (!c) return; const t = c.currentTime + at, o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t); if (to !== freq) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + 0.02);
}
function hiss(dur, { vol = 0.15, freq = 1200, to = freq, q = 1, at = 0 } = {}) {
  const c = audio(); if (!c) return; const t = c.currentTime + at, n = Math.ceil(c.sampleRate * dur), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = buf; f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(freq, t); if (to !== freq) f.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f).connect(g).connect(c.destination); s.start(t);
}
const sfx = {
  step() { hiss(0.06, { vol: 0.035, freq: 420, q: 0.8 }); },
  swing() { hiss(0.2, { vol: 0.09, freq: 700, to: 2600, q: 1.5 }); },
  hit() { tone(150, 0.16, { type: 'triangle', vol: 0.3, to: 60 }); hiss(0.1, { vol: 0.14, freq: 1500, q: 0.7 }); },
  turn() { tone(1240, 0.22, { type: 'square', vol: 0.06 }); tone(1870, 0.3, { type: 'square', vol: 0.04 }); hiss(0.05, { vol: 0.12, freq: 4000 }); },
  bow() { tone(330, 0.2, { type: 'triangle', vol: 0.16, to: 190 }); hiss(0.16, { vol: 0.05, freq: 3000, to: 1200, at: 0.03 }); },
  fall() { tone(90, 0.3, { type: 'sine', vol: 0.3, to: 42 }); hiss(0.2, { vol: 0.07, freq: 300 }); },
  page() { tone(520, 0.05, { type: 'triangle', vol: 0.05 }); },
  won() { [392, 494, 587].forEach((f, i) => tone(f, 0.5, { type: 'triangle', vol: 0.11, at: i * 0.16 })); },
  lost() { [294, 247, 196].forEach((f, i) => tone(f, 0.6, { type: 'triangle', vol: 0.11, at: i * 0.22 })); },
  // the great bell: a low strike tone with the partials of a cast bell, rung fast
  bell(times = 1, gap = 0.75) { for (let n = 0; n < times; n++) { const at = n * gap; [[110, 0.2, 2.6], [220, 0.13, 2.2], [262, 0.1, 1.8], [330, 0.08, 1.4], [440, 0.06, 1.1], [587, 0.04, 0.8]].forEach(([f, v, d]) => tone(f, d, { vol: v, at, attack: 0.008 })); hiss(0.05, { vol: 0.08, freq: 2400, at }); } },
};
$('sound').addEventListener('click', () => { SND.on = !SND.on; $('sound').textContent = 'Sound: ' + (SND.on ? 'on' : 'off'); if (SND.on) sfx.page(); else if (SND.ctx) SND.ctx.suspend(); });

// ---------- fighting, in real time ----------
// Everyone acts at once. A fighter closes with an opponent, strikes when one is within reach of her arm, and must then
// recover before she can strike again. Ylva goes where she is sent and fights whoever she is set on; the rest choose for themselves.
const B = { on: false, id: 0, units: [], party: [], spar: false, shots: [] }, floats = [];
const alive = u => !u.gone && u.hp > 0;
const foesOf = u => B.units.filter(v => alive(v) && v.side !== u.side);
const near = (u, list) => { let best = null, bd = 1e9; for (const t of list) { const d = Math.abs(t.x - u.x) + Math.abs(t.y - u.y); if (d < bd) { bd = d; best = t; } } return best; };
function sight(x, y, z, t) {   // a clear line from her shoulder to the other's chest
  const ax = x + 0.5, ay = y + 0.5, az = z + 3.2, bx = t.x + 0.5, by = t.y + 0.5, bz = t.z + 2.5, n = Math.ceil(Math.hypot(bx - ax, by - ay, bz - az) * 3);
  for (let i = 1; i < n; i++) { const f = i / n, px = Math.floor(ax + (bx - ax) * f), py = Math.floor(ay + (by - ay) * f), pz = Math.floor(az + (bz - az) * f); if ((px === x && py === y) || (px === t.x && py === t.y)) continue; const m = get(px, py, pz); if (m && m !== M.WATER) return false; }
  return true;
}
function canHit(u, x, y, z, t) {
  const w = u.wpn, dx = Math.abs(t.x - x), dy = Math.abs(t.y - y), d = dx + dy, dz = t.z - z;
  if (w.range) return d >= w.range[0] && d <= w.range[1] && sight(x, y, z, t);
  if (Math.abs(dz) > 3) return false; if (d === 1) return true;
  return w.reach === 2 && d === 2 && (dx === 0 || dy === 0) && !solid((x + t.x) / 2, (y + t.y) / 2, Math.max(z, t.z) + 2);
}
// where a blow lands: 0 on the front, 1 on the flank, 2 on the back
function flank(t, x, y) { const ex = x - t.x, ey = y - t.y, dot = ex * t.dx + ey * t.dy, cross = Math.abs(ex * t.dy - ey * t.dx); return dot > 0 && dot >= cross ? 0 : dot < 0 && -dot >= cross ? 2 : 1; }
function harmOf(a, t) { let d = (a.atk + a.wpn.pow) * 1.5 - t.def; d *= [1, 1.2, 1.5][flank(t, a.x, a.y)]; if (a.z - t.z >= 3) d *= 1.2; d *= B.spar ? 0.45 : 0.7; return Math.max(1, Math.round(d * (0.9 + Math.random() * 0.2))); }
function float(u, text, colour) { floats.push({ u, text, colour, t: 0 }); }
async function fall(t) {
  t.busy = true; t.path = []; sfx.fall();
  if (B.spar || t.yields) { act(t, 'collapse'); await wait(0.5); t.play = null; t.pose = 'kneel'; return; }
  act(t, 'death'); await wait(lengthOf(seqOf(t, 'death')) + 0.15); t.play = null; t.pose = 'down';
  if (t.side === 2) { for (let n = 0; n < 10; n++) { t.alpha = 1 - (n + 1) / 10; await wait(0.05); } t.gone = true; }
}
// One blow. It lands only if both are still standing when the swing comes round; then she must recover.
async function strike(a, t) {
  a.busy = true; a.path = []; faceTo(a, t); const w = a.wpn, ops = seqOf(a, w.seq), id = B.id;
  act(a, w.seq, w); if (w.range) sfx.bow(); else sfx.swing(); await wait(strikeTime(ops));
  if (alive(a) && a.play && a.play.ops === ops) {
    if (w.range) { const s = { a, t, t0: 0 }; B.shots.push(s); await wait(0.16); B.shots.splice(B.shots.indexOf(s), 1); }
    if (alive(t) && B.on && B.id === id) {
      const where = flank(t, a.x, a.y);
      if (t.wpn.shield && !t.busy && Math.random() < [t.wpn.shield, t.wpn.shield * 0.4, 0][where]) { act(t, 'block1', SHIELD); float(t, 'Turned', '#cfe0ff'); sfx.turn(); }
      else { const h = harmOf(a, t); t.hp = Math.max(0, t.hp - h); float(t, '-' + h, where === 2 ? '#ffd257' : '#ffffff'); sfx.hit();
        if (t.hp <= 0) fall(t); else if (!t.busy) { const p = act(t, 'hurt'); wait(0.3).then(() => { if (t.play === p) t.play = null; }); } }
    }
    await wait(0.3);
  }
  if (a.play && a.play.ops === ops) a.play = null; if (alive(a)) a.busy = false; a.cool = w.rest * (a.slow || 1);
}
// the nearest opponent by the way she would have to walk: the tiles of that way, not counting the one the opponent stands on
function seek(u, foes, block) {
  const goal = new Set(foes.map(t => I(t.x, t.y, t.z))), prev = new Map(), s = I(u.x, u.y, u.z); prev.set(s, -1); let q = [[u.x, u.y, u.z]];
  for (let n = 0; n < 70 && q.length; n++) { const nq = [];
    for (const [x, y, z] of q) for (const d of DIRV) { const nz = stepFrom(x, y, z, d[0], d[1]); if (nz === null) continue; const X = x + d[0], Y = y + d[1], k = I(X, Y, nz); if (prev.has(k)) continue;
      if (goal.has(k)) { const out = []; for (let c = I(x, y, z); c !== s; c = prev.get(c)) out.push(c); return out.reverse(); }
      if (block && occupant(X, Y, nz, u)) continue; prev.set(k, I(x, y, z)); nq.push([X, Y, nz]); }
    q = nq; }
  return null;
}
function stepToward(u, foes) {   // one tile nearer, if the tile is free
  const way = seek(u, foes, true) || seek(u, foes, false); if (!way || !way.length) return false;
  const c = way[0], x = c % W, y = Math.floor(c / W) % D; return go(x - u.x, y - u.y, u);
}
// one fighter's own loop, for as long as the fight lasts
async function fights(u, id) {
  while (B.on && B.id === id && alive(u)) {
    if (u.play || u.k < 1 || u.busy) { await wait(0.04); continue; }
    const foes = foesOf(u); if (!foes.length) break;
    const own = u === hero && !GAME.auto;   // hers to command
    if (own && (hero.path.length || held.size)) { await wait(0.04); continue; }   // she is going where she was sent
    const reach = foes.filter(t => canHit(u, u.x, u.y, u.z, t));
    let t = own ? (hero.target && alive(hero.target) ? hero.target : null) : null;
    if (own && t && !reach.includes(t)) { stepToward(u, [t]); await wait(0.04); continue; }
    if (!t) t = reach.sort((p, q) => p.hp - q.hp)[0];
    if (t) { if (u.cool > 0) { faceTo(u, t); await wait(0.04); continue; } await strike(u, t); continue; }
    if (!own) stepToward(u, foes);
    await wait(0.06);
  }
}
const unitBar = u => '<b>' + u.name + '</b><span class="hp">' + u.hp + ' / ' + u.max + ' life &middot; ' + u.wpn.name + '</span>';
// A fight runs until one side has no one standing. `setup` places everyone, so a lost fight can simply be set up again.
async function battle(spec) {
  for (;;) {
    spec.setup(); const party = spec.party(), foes = spec.foes(), id = ++B.id;
    B.spar = !!spec.spar; B.units = [...party, ...foes]; B.party = party; B.shots = [];
    for (const u of B.units) { u.hp = u.max; u.busy = false; u.target = null; u.cool = u.side === 2 ? 0.5 + Math.random() * 0.6 : 0; }
    banner(spec.name, 2.2); focus = hero; await wait(GAME.auto ? 0.1 : 0.9);
    B.on = true; GAME.mode = 'roam'; const t0 = GAME.clock; for (const u of B.units) fights(u, id);
    await until(() => !party.some(alive) || !foes.some(alive));
    const result = party.some(alive) ? 'won' : 'lost';
    B.on = false; GAME.mode = 'scene'; hero.path = []; held.clear(); hero.target = null; TINT.clear(); setBar(''); B.barText = '';
    GAME.log.push({ name: spec.name, result, secs: Math.round(GAME.clock - t0), who: B.units.map(u => u.name.slice(0, 3) + (u.side === 2 ? '*' : '') + u.hp).join(' '), fallen: party.filter(u => u.hp <= 0).length, left: Math.round(100 * party.reduce((n, u) => n + u.hp, 0) / party.reduce((n, u) => n + u.max, 0)) });
    await wait(1.1); if (result === 'won') sfx.won(); else sfx.lost(); focus = hero;
    for (const u of party) { u.busy = false; if (u.hp <= 0 || u.pose) { u.pose = null; act(u, 'revive'); } u.hp = u.max; }
    await wait(0.6); for (const u of party) u.play = null; B.spar = false;
    if (result === 'won') return; GAME.lost++;
    await card(null, spec.spar ? 'Again' : 'The line broke', spec.spar ? 'The Captain waits while Ylva gets her breath. Then she lifts her hand for another bout.' : 'They gave ground they could not afford to give. Take the fight again from its beginning.');
  }
}
const foeAt = (px, py) => foesOf(hero).find(u => Math.abs(px - u.sx) < 12 && py > u.sy - 46 && py < u.sy + 6);
EXT.tap = (t, px, py) => {
  if (GAME.talking || GAME.mode !== 'roam') return; audio();
  if (B.on) { if (!alive(hero)) return; const f = foeAt(px, py) || (t && foesOf(hero).find(u => u.x === t[0] && u.y === t[1] && u.z === t[2])); if (f) { hero.target = f; hero.path = []; return; } hero.target = null; }
  if (t) { const p = findPath([hero.x, hero.y, hero.z], t); if (p) hero.path = p; }
};
addEventListener('keydown', e => { if (e.key === ' ' && B.on && GAME.mode === 'roam' && !GAME.talking && e.target.tagName !== 'BUTTON') { e.preventDefault(); const f = near(hero, foesOf(hero)); if (f) { hero.target = f; hero.path = []; } } });
EXT.locked = () => GAME.mode !== 'roam' || GAME.talking || (B.on && !alive(hero));
EXT.blocked = (x, y, z) => { const o = occupant(x, y, z, hero); return !!o && (B.on || (!GAME.follow.includes(o) && o.k >= 1 && !o.path.length)); };   // her way goes round whoever is standing there
EXT.taken = (x, y, z, u) => { const o = occupant(x, y, z, u); return !!o && (B.on || (u === hero && !GAME.follow.includes(o))); };   // no one steps onto a tile that is taken
EXT.still = u => !!u.busy;
EXT.canTurn = () => !GAME.talking && GAME.mode === 'roam';
EXT.onTurn = () => { for (const u of UNITS) face(u, u.dx, u.dy); crumbs = []; findFires(); if (GAME.mode === 'roam') paintGoal(); };
EXT.shown = () => B.on ? B.units.filter(u => !u.gone) : UNITS.filter(u => !u.gone && Math.abs(u.x - focus.x) + Math.abs(u.y - focus.y) < 14 && Math.abs(u.z - focus.z) < 6);
// The picture fills the window. Near, the figures are drawn large for the size of the screen; far, at about half that, to see the whole field.
const nearZoom = () => { const m = Math.sqrt(stageBox.clientWidth * stageBox.clientHeight); return m < 620 ? 1.5 : Math.max(2, Math.round(m / 470)); };
EXT.zoom = () => GAME.far ? Math.max(1, Math.round(nearZoom() / 2)) : nearZoom();
EXT.height = () => stageBox.clientHeight;
$('far').addEventListener('click', () => { GAME.far = !GAME.far; $('far').textContent = GAME.far ? '+' : '\u2212'; $('far').setAttribute('aria-label', GAME.far ? 'Bring the view nearer' : 'Draw the view back to see more'); fit(); cam.snap = true; });
// the whole screen, where the browser allows it; a phone that does not can add the page to its home screen instead
const fullEl = () => document.fullscreenElement || document.webkitFullscreenElement;
if (!(document.fullscreenEnabled || document.webkitFullscreenEnabled)) $('full').hidden = true;
$('full').addEventListener('click', () => { try { const d = document.documentElement, p = fullEl() ? (document.exitFullscreen || document.webkitExitFullscreen).call(document) : (d.requestFullscreen || d.webkitRequestFullscreen).call(d); if (p && p.catch) p.catch(() => {}); } catch (e) { /* not allowed here */ } });
for (const ev of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(ev, () => { $('full').setAttribute('aria-label', fullEl() ? 'Leave the whole screen' : 'Fill the whole screen'); fit(); cam.snap = true; });
$('helpB').addEventListener('click', () => { $('help').hidden = false; }); $('helpX').addEventListener('click', () => { $('help').hidden = true; });
EXT.theme = 8;
EXT.tick = dt => {
  GAME.clock += dt;
  for (let i = waits.length - 1; i >= 0; i--) { const w = waits[i]; if (w.fn ? w.fn() : (w.t -= dt) <= 0) { waits.splice(i, 1); w.r(); } }
  if (talk && !talk.picks && talk.n < talk.full.length) { talk.n = Math.min(talk.full.length, talk.n + dt * 75); showLine(talk.full, Math.floor(talk.n)); }
  for (const u of UNITS) if (u.play) { advance(u.play, dt); if (u.play.done && !u.play.hold) u.play = null; }
  for (let i = floats.length - 1; i >= 0; i--) if ((floats[i].t += dt) > 1) floats.splice(i, 1);
  for (const q of B.shots) q.t0 += dt;
  if (GAME.mode === 'roam' && !B.on) followers();
  if (B.on) {   // recovery runs down; the mark lies under whoever she is set on; the line at the foot keeps her count of life
    for (const u of B.units) if (u.cool > 0) u.cool -= dt;
    if (held.size) hero.target = null; if (hero.target && !alive(hero.target)) hero.target = null;
    TINT.clear(); if (hero.target) TINT.set(I(hero.target.x, hero.target.y, hero.target.z - 1), T_HIT);
    if (!alive(hero)) focus = B.party.find(alive) || hero;
    const text = unitBar(hero) + '<br>' + (alive(hero) ? (B.spar ? 'Tap the ground to move. Tap Dagny to set upon her.' : 'Tap the ground to move. Tap an opponent to set upon her.') : 'Ylva is down. Her sisters fight on.');
    if (text !== B.barText) { B.barText = text; setBar(text); }
  }
  if (hero.k < 1 && !hero.stepping) sfx.step(); hero.stepping = hero.k < 1;
  if (bannerT > 0 && (bannerT -= dt) <= 0) $('banner').hidden = true;
};

// ---------- what is drawn over the scene: firelight, the marker, life bars, numbers ----------
let FIRES = [];
function findFires() { FIRES = []; for (let i = 0; i < N; i++) if (V[i] === M.FIRE) FIRES.push(i); }
function label(ctx, text, x, y, colour) { ctx.font = '16px "Jersey 15", monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#120e18'; for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1]]) ctx.fillText(text, x + a, y + b); ctx.fillStyle = colour; ctx.fillText(text, x, y); }
function arrow(ctx, x, y, ang) { ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.rotate(ang); ctx.beginPath(); ctx.moveTo(0, 7); ctx.lineTo(-6, -3); ctx.lineTo(6, -3); ctx.closePath(); ctx.fillStyle = '#120e18'; ctx.fill(); ctx.beginPath(); ctx.moveTo(0, 5); ctx.lineTo(-4, -2); ctx.lineTo(4, -2); ctx.closePath(); ctx.fillStyle = '#ffc454'; ctx.fill(); ctx.restore(); }
EXT.after = (ctx, cx, cy) => {
  ctx.globalCompositeOperation = 'lighter';
  for (const i of FIRES) { if (HID[i] || FADE[i] || SL[i]) continue; const x = i % W, y = Math.floor(i / W) % D, z = Math.floor(i / (W * D)), sx = (x - y) * 16 + 16 - cx, sy = (x + y) * 8 - z * 8 + 12 - cy; if (sx < -50 || sy < -50 || sx > VW + 50 || sy > VH + 50) continue;
    const r = GAME.light === 'night' ? 46 : 34, k = (GAME.light === 'night' ? 0.34 : 0.2) * (0.86 + 0.14 * Math.sin(GAME.clock * 9 + x * 3 + y)), g = ctx.createRadialGradient(sx, sy, 2, sx, sy, r);
    g.addColorStop(0, 'rgba(255,168,76,' + k + ')'); g.addColorStop(1, 'rgba(255,120,40,0)'); ctx.fillStyle = g; ctx.fillRect(sx - r, sy - r, r * 2, r * 2); }
  ctx.globalCompositeOperation = 'source-over';
  if (GAME.goal && GAME.mode === 'roam') { const [x, y, z] = goalView(), sx = (x - y) * 16 + 16 - cx, sy = (x + y) * 8 - (z - 1) * 8 + 16 - cy, bob = Math.sin(GAME.clock * 5) * 2;
    if (sx > 12 && sx < VW - 12 && sy > 56 && sy < VH - 8) arrow(ctx, sx, sy - 44 + bob, 0);
    else { const mx = VW / 2, my = VH / 2, ang = Math.atan2(sy - my, sx - mx), s = Math.min((mx - 16) / Math.abs(Math.cos(ang) || 1e-6), (my - 16) / Math.abs(Math.sin(ang) || 1e-6)); arrow(ctx, mx + Math.cos(ang) * s, my + Math.sin(ang) * s, ang - Math.PI / 2); } }
  if (B.on) {
    for (const u of B.units) { if (!alive(u) || u.sx === undefined) continue; const x = u.sx - 9, y = u.sy - 50;
      ctx.fillStyle = '#120e18'; ctx.fillRect(x - 1, y - 1, 20, 5); ctx.fillStyle = u.side === 1 ? '#6fd08a' : '#e2604c'; ctx.fillRect(x, y, Math.max(1, Math.round(18 * u.hp / u.max)), 3);
      if (u.cool > 0) { ctx.fillStyle = '#120e18'; ctx.fillRect(x - 1, y + 4, 20, 3); ctx.fillStyle = '#e8a13c'; ctx.fillRect(x, y + 5, Math.max(1, Math.round(18 * Math.min(1, u.cool / (u.wpn.rest * (u.slow || 1))))), 1); }   // recovering
      if (u === hero) arrow(ctx, u.sx, y - 9, 0); }
    for (const { a, t, t0 } of B.shots) { const f = Math.min(1, t0 / 0.16), x = a.sx + (t.sx - a.sx) * f, y = a.sy - 26 + (t.sy - a.sy) * f, ang = Math.atan2(t.sy - a.sy, t.sx - a.sx); ctx.strokeStyle = '#f2e6c8'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x - Math.cos(ang) * 7, y - Math.sin(ang) * 7); ctx.lineTo(x, y); ctx.stroke(); }
  }
  for (const f of floats) { ctx.globalAlpha = Math.min(1, (1 - f.t) * 3); label(ctx, f.text, f.u.sx, f.u.sy - 50 - f.t * 22, f.colour); ctx.globalAlpha = 1; }
};

// ---------- the castle by night ----------
// The inner gate is barred and braziers are lit. The cells are changed in place and can be put back.
let works = [];
function remade() { LIGHT.fill(255); ROOFED.fill(255); FADE.fill(0); BEHIND.fill(0); SL.fill(0); fadeList = []; behindList = []; sliceList = []; cutKey = ''; prepare(); findFires(); }
function nightWorks(on) {
  if (on === !!works.length) return;
  if (!on) { for (const [x, y, z, m] of works.reverse()) { const [vx, vy] = toView(x, y); set(vx, vy, z, m); } works = []; remade(); return; }
  const cell = (x, y, z, m) => { const [vx, vy] = toView(x, y); works.push([x, y, z, get(vx, vy, z)]); set(vx, vy, z, m); };
  for (let x = 64; x <= 67; x++) for (let z = 10; z <= 14; z++) cell(x, 65, z, z === 12 ? M.BEAM : M.PLANK);
  for (const [x, y, z] of [[42, 69, 2], [58, 70, 2], [61, 76, 2], [70, 76, 2], [50, 86, 2], [62, 95, 2], [69, 95, 2], [38, 76, 2], [45, 29, 11], [56, 29, 11], [45, 45, 10], [56, 45, 10], [47, 38, 2], [54, 44, 2], [44, 41, 2]]) { const [vx, vy] = toView(x, y); if (!standable(vx, vy, z)) continue; cell(x, y, z, M.IRON); cell(x, y, z + 1, M.FIRE); }
  remade();
}
function setLight(name) { GAME.light = name; nightWorks(name === 'night'); setTheme(name === 'night' ? 9 : 8); findFires(); cam.snap = true; }

// ---------- the cast ----------
const C = {}, NARR = null, SISTERS = { name: 'The sisters', pal: P.sister };
function clearCast() { UNITS.length = 1; GAME.follow = []; for (const k in C) delete C[k]; B.on = false; B.units = []; TINT.clear(); floats.length = 0; Object.assign(hero, { max: 34 + 4 * GAME.level, atk: 7 + GAME.level, wpn: ARMS[GAME.arm], play: null, pose: null, guard: false, gone: false, alpha: 1 }); hero.hp = hero.max; focus = hero; }
const L = () => GAME.level;
const cast = {
  brenna: (x, y, z, f) => C.brenna = unit({ name: 'Brenna', pal: P.brenna, side: 1, hp: 36 + 4 * L(), atk: 6 + L(), def: 3, spd: 6, wpn: ARMS.spear, x, y, z, face: f }),
  dagny: (x, y, z, f) => C.dagny = unit({ name: 'Dagny', pal: P.dagny, side: 1, hp: 26 + 4 * L(), atk: 6 + L(), def: 1, spd: 8, wpn: ARMS.bow, x, y, z, face: f }),
  hild: (x, y, z, f) => C.hild = unit({ name: 'Captain Hild', pal: P.hild, side: 1, hp: 56, atk: 9, def: 4, spd: 7, wpn: ARMS.ward, x, y, z, face: f }),
  lady: (x, y, z, f) => C.lady = unit({ name: 'Lady Ragnhild', pal: P.lady, x, y, z, face: f }),
  sister: (x, y, z, f, n) => unit({ name: 'Sister', pal: [P.sister, P.dagny, P.brenna, P.hild][n % 4], x, y, z, face: f }),
  reaver: (x, y, z, f, arm) => unit({ name: arm === 'bow' ? 'Reaver archer' : 'Reaver', pal: P.reaver, side: 2, slow: 1.8, pace: 0.3, hp: arm === 'bow' ? 16 : 20, atk: 4, def: arm === 'bow' ? 0 : 1, spd: arm === 'bow' ? 6 : 5, wpn: ARMS[arm], x, y, z, face: f }),
  hervor: (x, y, z, f) => C.hervor = unit({ name: 'Hervor Half-Hand', pal: P.hervor, side: 2, slow: 1.3, pace: 0.3, hp: 48, atk: 7, def: 3, spd: 6, wpn: ARMS.axe, yields: true, x, y, z, face: f }),
};
const setHero = (x, y, z, f) => put(hero, x, y, z, f);
async function lines(list) { for (const [who, text] of list) await say(who, text); }

// ---------- the chapter ----------
function yardCast() { cast.hild(52, 80, 2, 'E'); cast.dagny(50, 82, 2, 'E'); }
const SCENES = [
  { name: 'The north road', async run() {
    setLight('dusk'); clearCast(); setHero(65, 118, 2, 'N'); cast.brenna(66, 106, 2, 'S'); yardCast(); await fade(false);
    await card('Chapter 1', 'The Night Bell', 'The last day of autumn. A woman walks the north road with a letter sewn into her cloak, toward the only gate her mother ever called home.');
    await reach('Cross the bridge to the gate of <b>Eskermoor</b>.', 65, 109, 2, 1);
    faceTo(hero, C.brenna); faceTo(C.brenna, hero);
    await lines([[C.brenna, 'Hold there. The gate shuts at dusk, and I am about to shut it. Name yourself.'],
      [hero, 'Ylva, Ingrid\'s daughter, of Saltmere. I carry a letter for the Captain of Eskermoor.'],
      [C.brenna, 'Ingrid Ashspear\'s daughter.'],
      [C.brenna, 'She held this gate for eleven winters. I learned the spear at her elbow.'],
      [C.brenna, 'We heard that Saltmere burned in the spring. We did not hear that anyone walked away from it.'],
      [hero, 'One did.'],
      [C.brenna, 'Then come in out of the wind, Ylva. I am Brenna, sergeant of the gate. Captain Hild is in the training yard. Follow me.']]);
    walk(C.brenna, 58, 81, 2).then(() => look(C.brenna, 'W'));
    await reach('Follow Sergeant Brenna through the gate to the <b>training yard</b>.', 56, 80, 2, 2);
  } },
  { name: 'The training yard', async run(fresh) {
    if (fresh) { setLight('dusk'); clearCast(); setHero(56, 80, 2, 'W'); cast.brenna(58, 81, 2, 'W'); yardCast(); await fade(false); }
    await until(() => C.brenna.k >= 1 && !C.brenna.path.length); look(hero, 'W'); look(C.brenna, 'W');
    await lines([[C.hild, 'A stranger at dusk, Sergeant?'], [C.brenna, 'Ingrid\'s daughter, Captain. With a letter.'],
      [NARR, 'The Captain broke the seal and read the letter twice. Her face did not change, but she folded it again with care, the way one folds a thing that will be kept.'],
      [C.hild, 'Your mother writes that she taught you everything she knew, and that I am to take you into the order in her place.'],
      [C.hild, 'I loved your mother. I will not take you on her word alone. The wall does not care whose daughter stands on it.'],
      [C.hild, 'Dagny, blunted arms. Ylva, choose what you will carry.']]);
    GAME.arm = ['sword', 'axe', 'spear'][await choose(C.hild, 'Choose what you will carry.', ['Sword and shield. A steady arm, and the shield may turn a blow that comes from the front.', 'Long axe. The heaviest blow of the three, and nothing to stand behind.', 'Spear. It strikes two tiles off in a straight line, over a sister\'s shoulder.'])];
    hero.wpn = ARMS[GAME.arm]; save();
    await lines([[C.hild, 'Listen, then. No one waits her turn in a fight. Go where you choose. Set upon your opponent, and you will close with her and strike for as long as she stands.'],
      [C.hild, 'After each blow your arm must recover before the next. A heavy arm hits hard and recovers slowly.'],
      [C.hild, 'A blow to the flank bites deeper than one to the front, and a blow from behind bites deepest of all. Mind where you leave your back. Begin.']]);
    await battle({ name: 'A bout with blunted arms', spar: true, party: () => [hero], foes: () => [C.dagny],
      setup() { put(hero, 54, 80, 2, 'W'); put(C.dagny, 48, 80, 2, 'E'); put(C.hild, 51, 76, 2, 'S'); put(C.brenna, 53, 76, 2, 'S'); Object.assign(C.dagny, { side: 2, wpn: ARMS.blunt, atk: 4 }); C.dagny.hp = C.dagny.max; } });
    Object.assign(C.dagny, { side: 1, wpn: ARMS.bow, atk: 6 + L() }); C.dagny.pose = 'kneel'; faceTo(hero, C.dagny);
    await lines([[C.dagny, 'I yield! I yield. Mercy, she hits like the gate bar.'], [C.hild, 'She hits like Ingrid.'],
      [C.hild, 'You will swear tonight, Ylva, before the Lady, at supper. Dagny, find her a bed in the dormitory and something hot to eat.']]);
    C.dagny.pose = null; act(C.dagny, 'revive'); await wait(0.5); C.dagny.play = null;
    await say(C.dagny, 'Come on. I am Dagny. I am the best bow in Eskermoor, and you may ask anyone but Brenna.');
    await fade(true);
  } },
  { name: 'The oath', async run() {
    setLight('dusk'); clearCast(); setHero(56, 48, 10, 'W'); cast.lady(51, 31, 11, 'S'); cast.hild(53, 31, 11, 'S'); cast.brenna(52, 47, 10, 'N'); cast.dagny(49, 47, 10, 'N');
    [[49, 35, 'E'], [52, 36, 'W'], [49, 38, 'E'], [52, 39, 'W'], [49, 41, 'E'], [52, 42, 'W'], [46, 37, 'E'], [55, 40, 'W']].forEach(([x, y, f], n) => cast.sister(x, y, 11, f, n));
    await fade(false);
    await card(null, 'The great hall', 'Supper. By old custom the sisters stand at the tables when an oath is to be sworn.');
    await reach('Walk up the hall to the <b>high seat</b>.', 50, 33, 10, 1);
    look(hero, 'N');
    await lines([[C.lady, 'Who comes before the high seat of Eskermoor?'],
      [C.hild, 'Ylva, Ingrid\'s daughter, of Saltmere, Lady. I have tried her arm myself, and I stand for her.'],
      [C.lady, 'Ylva. This house keeps the Esker pass. South of us lie forty farms and nine villages that sleep because we do not. That is all we are. It is work enough for a life.'],
      [C.lady, 'Do you know the words?'], [hero, 'My mother said them over me every night, before I knew what they meant.'], [C.lady, 'Then say them now that you do.'],
      [hero, 'I am the wall where the wall is broken.'], [hero, 'I am the gate where the gate has fallen.'], [hero, 'No harm comes to this house but through me.'],
      [SISTERS, 'Through me.'],
      [C.lady, 'Rise, shield-sister. Your mother\'s place at the west table has stood empty for six years. Go and sit in it.']]);
    await fade(true);
    await card(null, null, 'That night Ylva lay down in the long dormitory over the barracks, under a roof she had a right to. For the first time since Saltmere she slept with her boots off.');
  } },
  { name: 'The night bell', async run() {
    setLight('night'); clearCast(); setHero(30, 36, 10, 'S'); cast.dagny(29, 40, 10, 'N'); cast.brenna(28, 43, 10, 'N');
    sfx.bell(5, 0.62); await card(null, 'A bell', 'Not the hour bell. The great bell on the gatehouse, struck fast and without measure.');
    sfx.bell(3, 0.62);
    await fade(false); await walk(C.brenna, 30, 38, 10); faceTo(C.brenna, hero); faceTo(hero, C.brenna);
    await lines([[C.brenna, 'Up! Up and arm! That is the gate bell!'],
      [C.dagny, 'Reavers in the bailey. Wolf-coats, from the Ice Coast. I counted a dozen from the window, and the outer gate is standing open.'],
      [C.brenna, 'Open? I barred that gate with my own hands.'],
      [C.brenna, 'No matter now. Ylva, you swore four hours ago. This is where it is asked of you. Stay on my left and keep moving.']]);
    GAME.follow = [C.brenna, C.dagny];
    await reach('Take the stair down to the <b>barracks hall</b>.', 28, 43, 10, 1);
    await fade(true);
  } },
  { name: 'The bailey', async run() {
    setLight('night'); clearCast(); setHero(46, 72, 2, 'E'); cast.brenna(45, 74, 2, 'E'); cast.dagny(44, 71, 2, 'E');
    const foes = [cast.reaver(57, 77, 2, 'W', 'sword'), cast.reaver(59, 73, 2, 'W', 'axe'), cast.reaver(60, 80, 2, 'W', 'sword'), cast.reaver(63, 76, 2, 'W', 'bow')];
    await fade(false);
    await lines([[C.brenna, 'There, by the yard. Four of them, set to hold the bailey while the rest go on.'], [C.brenna, 'Shields up. Break them!']]);
    await battle({ name: 'The bailey', party: () => [hero, C.brenna, C.dagny], foes: () => foes,
      setup() { put(hero, 46, 72, 2, 'E'); put(C.brenna, 45, 74, 2, 'E'); put(C.dagny, 44, 71, 2, 'E'); [[57, 77], [59, 73], [60, 80], [63, 76]].forEach(([x, y], n) => put(foes[n], x, y, 2, 'W')); } });
    GAME.level = 1; for (const u of [hero, C.brenna, C.dagny]) { u.max += 4; u.hp = u.max; u.atk += 1; }
    banner('The three stand surer: +4 life, +1 strength', 4);
    faceTo(C.dagny, hero); faceTo(C.brenna, C.dagny);
    await lines([[C.dagny, 'Brenna. The cart tunnel. The door is hanging open.'],
      [C.brenna, 'The tunnel runs under the great hall. It is barred every night from the inside. From the inside.'],
      [hero, 'The Lady.'], [C.brenna, 'The Lady sits late in the hall with the Captain. Run.']]);
    await fade(true);
  } },
  { name: 'The undercroft', async run() {
    GAME.level = 1; setLight('night'); clearCast(); setHero(40, 40, 2, 'E'); cast.brenna(39, 41, 2, 'E'); cast.dagny(38, 40, 2, 'E');
    C.thora = unit({ name: 'Thora', pal: P.sister, x: 50, y: 43, z: 2, face: 'W' }); C.thora.pose = 'kneel'; GAME.follow = [C.brenna, C.dagny];
    await fade(false);
    await reach('Follow the cart tunnel into the <b>undercroft</b>.', 49, 43, 2, 1);
    faceTo(hero, C.thora);
    await lines([[C.thora, 'Sisters. Thank the dawn.'],
      [C.thora, 'Six of them went up the kitchen stair. I could not hold them. I could not so much as slow them.'],
      [C.brenna, 'Thora, who unbarred the tunnel?'],
      [C.thora, 'I do not know. I came down to draw the morning\'s ale and it was open already. The bar was lying on the floor. Not broken. Set down.'],
      [hero, 'Can you walk?'], [C.thora, 'I can sit here and bleed quietly. Go. They are over our heads by now.']]);
    await reach('Climb the cellar stair to the <b>kitchen</b>.', 46, 59, 10, 1);
    await say(NARR, 'From beyond the kitchen door came the ring of iron on iron, and one voice above it, steady, calling the same two words again and again. Eskermoor. Eskermoor.');
    await reach('Go through to the <b>great hall</b>.', 50, 49, 10, 1);
    await fade(true);
  } },
  { name: 'The great hall', async run() {
    GAME.level = 1; setLight('night'); clearCast(); setHero(50, 45, 10, 'N'); cast.brenna(52, 45, 10, 'N'); cast.dagny(49, 47, 10, 'N'); cast.hild(50, 31, 11, 'S'); cast.lady(51, 29, 11, 'S');
    const at = [[50, 35, 'N'], [49, 33, 'N', 'sword'], [52, 33, 'N', 'sword'], [51, 38, 'N', 'bow'], [50, 41, 'S', 'axe'], [56, 40, 'S', 'sword']];
    const foes = at.map(([x, y, f, arm], n) => n ? cast.reaver(x, y, 10, f, arm) : cast.hervor(x, y, 10, f));
    focus = C.hervor; cam.snap = true; await fade(false);
    await lines([[C.hervor, 'Stand aside, old woman. The Jarl wants the keeper of the pass, and he wants her breathing. He said nothing about you.'],
      [C.hild, 'She is behind me. That is all you need to know about where she is.']]);
    focus = hero;
    await lines([[C.brenna, 'Captain! Eskermoor!'], [C.hild, 'You took your time, Sergeant. Take them from behind!']]);
    await battle({ name: 'The great hall', party: () => [hero, C.brenna, C.dagny, C.hild], foes: () => foes,
      setup() { put(hero, 50, 45, 10, 'N'); put(C.brenna, 52, 45, 10, 'N'); put(C.dagny, 49, 47, 10, 'N'); put(C.hild, 50, 31, 11, 'S'); at.forEach(([x, y, f], n) => put(foes[n], x, y, 10, f)); } });
    focus = C.hervor; faceTo(hero, C.hervor);
    await lines([[C.hervor, 'So the old stories about this house are true.'],
      [C.hervor, 'It does not matter. You were sold, shield-sisters. Ask yourselves who lifted your bar.'], [C.hild, 'Take her below. Alive.']]);
    await fade(true);
  } },
  { name: 'The high seat', async run() {
    GAME.level = 1; setLight('night'); clearCast(); setHero(50, 33, 10, 'N'); cast.lady(51, 31, 11, 'S'); cast.hild(53, 31, 11, 'S'); cast.brenna(51, 34, 10, 'N'); cast.dagny(50, 35, 10, 'N');
    [[49, 37, 'E'], [52, 38, 'W'], [49, 40, 'E'], [52, 41, 'W'], [50, 44, 'N'], [51, 45, 'N']].forEach(([x, y, f], n) => cast.sister(x, y, y > 43 ? 10 : 11, f, n));
    await fade(false);
    await lines([[C.hild, 'The outer gate was opened from within. The tunnel was unbarred from within. No one climbed our wall tonight.'],
      [C.lady, 'Then one who said the words at this seat has broken them.'],
      [NARR, 'No one in the hall spoke. The sisters looked at one another across the tables, and each of them knew every other by name.'],
      [C.lady, 'Ylva, Ingrid\'s daughter. You swore tonight, and you bled for it tonight. You are the one sister in this hall I can be certain did not open that gate.'],
      [C.lady, 'Until I know who did, you stand at my door.'], [hero, 'Through me, Lady.']]);
    await fade(true);
    await card('Eskermoor', 'End of Chapter 1', 'The Night Bell');
  } },
];
function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify({ scene: GAME.scene, arm: GAME.arm })); } catch (e) { /* the chapter plays without it */ } }
function saved() { try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); return s && s.scene > 0 && s.scene < SCENES.length ? s : null; } catch (e) { return null; } }
async function play(from) {
  for (let i = from; i < SCENES.length; i++) { GAME.scene = i; save(); GAME.mode = 'scene'; setBar(''); await SCENES[i].run(i === from); }
  GAME.scene = 0; save(); title();
}
async function title() {
  const s = saved(); $('fade').classList.remove('on'); GAME.level = 0; setLight('dusk'); clearCast(); setHero(65, 112, 2, 'N'); GAME.mode = 'scene'; setBar('');
  const pick = await card('A tale of the shield-sisters', 'Eskermoor', 'Chapter 1: The Night Bell', s ? ['Continue: ' + SCENES[s.scene].name, 'Begin the chapter'] : ['Begin the chapter']);
  await fade(true); if (s && pick === 0) { GAME.arm = s.arm || 'sword'; GAME.level = s.scene > 4 ? 1 : 0; play(s.scene); } else { GAME.arm = 'sword'; play(0); }
}
EXT.start = () => { findFires(); title(); };
window.__game = { GAME, B, C, UNITS, SCENES, hero, play, canHit, setLight, SND, sfx, cast, clearCast, setHero, put, battle, fade, auto(speed) { GAME.auto = true; EXT.speed = speed || 8; }, get focus() { return focus; } };
