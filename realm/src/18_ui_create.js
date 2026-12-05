// ===== Title screen, party creation, intro and ending =====
let titleAnim = 0;
function showTitle() {
  G.mode = 'title'; $('hud').hidden = true; closeAllWins(); const t = $('title'); t.hidden = false;
  const has = [0, 1, 2, 3].some(s => saveInfo(s));
  t.innerHTML = '<div style="text-align:center;max-width:720px"><canvas id="titlecv" width="240" height="76"></canvas><h1 class="logo">EMBERCROWN</h1><p class="tag">A realm without a king. Four wanderers. One broken crown.</p><div class="tmenu">' +
    (has ? '<button class="btn gold" data-t="continue">Continue</button>' : '') + '<button class="btn' + (has ? '' : ' gold') + '" data-t="new">New game</button>' + (has ? '<button class="btn" data-t="load">Load game</button>' : '') + '<button class="btn" data-t="stair">Climb the Bell Stair</button><button class="btn" data-t="help">How to play</button>' + mobileTitleNote() + '</div><p class="small" style="color:#9a8fa8;margin-top:18px">A party role-playing game in the old tradition. Your saves are kept in this browser.</p></div>';
  t.onclick = e => {
    const b = e.target.closest('[data-t]'); if (!b) return; audioInit(); sfx('click'); const a = b.dataset.t;
    if (a === 'fs') { goFullscreen(true); return; }
    if (IS_TOUCH && (a === 'new' || a === 'continue') && canFullscreen() && !isStandalone()) goFullscreen(true);
    if (a === 'new') { if (saveInfo(0)) confirmBox('Starting a new game will overwrite the autosave (' + esc(saveInfo(0)) + '). Your numbered slots are kept. Continue?', showCreate); else showCreate(); }
    else if (a === 'continue') { let best = -1, bt = -1; for (let s = 0; s < 4; s++) { const st = saveStamp(s); if (st > bt) { bt = st; best = s; } } if (best >= 0) loadGame(best); }
    else if (a === 'load') { const w = openWin({ title: 'Load game', cls: 'small', acts: { load: v => { w.close(); loadGame(+v); } }, body: '<div class="list">' + [0, 1, 2, 3].map(s => { const i = saveInfo(s); return i ? '<div class="li" data-a="load" data-v="' + s + '"><div class="grow"><b>' + (s ? 'Slot ' + s : 'Autosave') + '</b><br><span class="small">' + esc(i) + '</span></div></div>' : ''; }).join('') + '</div>' }); }
    else if (a === 'stair') confirmBox('Begin at the foot of the <b>Bell Stair</b> with a seasoned company of four, each at level 14?' + (saveInfo(0) ? '<br><small>This will overwrite the autosave. Your numbered slots are kept.</small>' : ''), startExpedition);
    else if (a === 'help') openWin({ title: 'How to play', cls: 'mid', body: helpHTML() });
  };
  if (typeof musicFor === 'function') musicFor(null);
}
function drawTitle(dt) {
  const c = $('titlecv'); if (!c) return; titleAnim += dt; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.clearRect(0, 0, c.width, c.height);
  const sp = titleAnim * 18, off = Math.floor(sp) % 32, n0 = Math.floor(sp / 32), T32 = IMG.tiles32;
  const tile = (k, dx, dy) => x.drawImage(T32, (k % 12) * 32, ((k / 12) | 0) * 32, 32, 32, dx, dy, 32, 32);
  for (let i = -1; i < 9; i++) { const tx = i * 32 - off, v = i + n0; tile(22 + (((v % 3) + 3) % 3), tx + 16, 36); if (((v % 4) + 4) % 4 === 1) tile(43, tx + 16, 28); if (((v % 7) + 7) % 7 === 3) tile(46, tx + 16, 28); }
  for (let i = -1; i < 9; i++) { const tx = i * 32 - off, v = i + n0; tile(22 + ((((v + 1) % 3) + 3) % 3), tx, 44); }
  const fr = Math.floor(titleAnim * 6) & 1; [6, 4, 2, 0].forEach((row, k) => { x.drawImage(IMG.charso, fr * 16, row * 17, 16, 17, 44 + k * 40, 22 + ((fr + k) & 1) * 2, 32, 34); });
}
const CLASS_SPREAD = { knight: { mig: 4, end: 3, acc: 3 }, paladin: { mig: 3, per: 3, end: 2, acc: 2 }, ranger: { acc: 4, spd: 3, int: 3 }, cleric: { per: 5, end: 3, spd: 2 }, sorcerer: { int: 5, end: 3, spd: 2 }, druid: { int: 3, per: 3, end: 2, spd: 2 } };
const DEFAULT_PARTY = [['knight', 'Aldric'], ['ranger', 'Kestrel'], ['cleric', 'Brenna'], ['sorcerer', 'Nyx']];
function showCreate() {
  const t = $('title'); let cur = 0;
  // sensible default spread of the ten free points for each class; the player can move them
  const SPREAD = CLASS_SPREAD;
  const pc = DEFAULT_PARTY.map(([cls, name]) => ({ cls, name, pts: 0, add: Object.assign({}, SPREAD[cls]), picks: CLASSES[cls].pick.slice(), tint: 0 }));
  const setCls = (p, cls) => { p.cls = cls; p.add = Object.assign({}, SPREAD[cls]); p.pts = 0; p.picks = CLASSES[cls].pick.slice(); };
  function tintOf(p) { return p.tint ? HERO_TINTS[p.tint] : CLASSES[p.cls].tint; }
  function render() {
    const p = pc[cur], C = CLASSES[p.cls];
    let h = '<div class="win panel" style="width:min(940px,100%);max-height:100%"><header><h3>Gather your party</h3><button class="btn sm" data-c="back">Back</button></header><div class="body"><div class="cgrid">';
    pc.forEach((q, k) => { const QC = CLASSES[q.cls]; h += '<div class="ccard panel' + (k === cur ? ' sel' : '') + '" data-c="sel" data-v="' + k + '"><div class="row" style="flex-wrap:nowrap"><img class="bigspr" style="width:64px;height:68px" src="' + spriteURL(QC.row, tintOf(q)) + '" alt=""><div class="grow"><b>' + esc(q.name || '?') + '</b><br><span class="small">' + QC.name + '</span></div></div></div>'; });
    h += '</div><div class="two" style="margin-top:10px"><div><h4>Who</h4><div class="row"><input id="cname" maxlength="10" value="' + esc(p.name) + '" aria-label="Name" style="font-family:var(--font);font-size:16px;flex:1;min-width:0;background:rgba(255,255,255,.5);border:2px solid var(--ink2);color:var(--ink);padding:3px 6px"><button class="btn sm" data-c="rname" data-tip="Random name">↻</button><button class="btn sm" data-c="tint" data-tip="Change colours">Colours</button></div>';
    h += '<h4>Class</h4><div>' + CLS_ORDER.map(c => '<span class="chip' + (c === p.cls ? ' on' : '') + '" data-c="cls" data-v="' + c + '">' + CLASSES[c].name + '</span>').join('') + '</div><p class="small" style="margin:6px 0">' + C.d + '</p><p class="small muted" style="margin:0">Hit points ' + C.hp[0] + ' +' + C.hp[1] + '/level' + (C.sp ? ' · Spell points ' + C.sp[0] + ' +' + C.sp[1] + '/level' : ' · No magic') + '<br>Promotes to ' + C.ranks[1] + ', then ' + C.ranks[2] + '.</p>';
    h += '<h4>Starting skills <span class="small muted">(pick 2)</span></h4><div>' + C.fixed.map(s => '<span class="chip fix" data-tip="' + esc(SKILLS[s].d) + '">' + SKILLS[s].n + '</span>').join('') + C.opts.map(s => '<span class="chip' + (p.picks.includes(s) ? ' on' : '') + '" data-c="skill" data-v="' + s + '" data-tip="' + esc(SKILLS[s].d) + '">' + SKILLS[s].n + '</span>').join('') + '</div></div>';
    h += '<div><h4>Attributes <span class="small ' + (p.pts ? 'no' : 'muted') + '">(' + p.pts + ' points left; use \u2212 to free some)</span></h4>';
    for (const s of STATS) { const v = C.stats[s] + (p.add[s] || 0); h += '<div class="stat" data-tip="' + esc(STAT_DESC[s]) + '"><span>' + STAT_NAME[s] + '</span><span class="pips"><button class="btn sm" data-c="minus" data-v="' + s + '"' + ((p.add[s] || 0) <= -3 ? ' disabled' : '') + '>−</button><b style="min-width:26px;text-align:center">' + v + '</b><button class="btn sm" data-c="plus" data-v="' + s + '"' + (p.pts <= 0 ? ' disabled' : '') + '>+</button></span></div>'; }
    h += '<p class="small muted">A balanced party has someone to hold the line, someone to heal, and someone to cast. The four suggested here will serve you well.</p></div></div></div><div class="row" style="justify-content:flex-end;margin-top:8px;border-top:2px solid var(--ink2);padding-top:8px"><button class="btn gold" data-c="go" style="min-width:200px;min-height:40px;font-size:17px">Begin the adventure</button></div></div>';
    t.innerHTML = h;
    const inp = $('cname'); inp.oninput = () => { p.name = inp.value.slice(0, 10); const b = t.querySelectorAll('.ccard b')[cur]; if (b) b.textContent = p.name || '?'; };
  }
  t.onclick = e => {
    const b = e.target.closest('[data-c]'); if (!b || b.disabled) return; const a = b.dataset.c, v = b.dataset.v, p = pc[cur]; sfx('click');
    if (a === 'back') { showTitle(); return; }
    if (a === 'sel') cur = +v; else if (a === 'cls') setCls(p, v); else if (a === 'rname') p.name = pick(HERO_NAMES.filter(n => !pc.some(q => q.name === n)));
    else if (a === 'tint') p.tint = (p.tint + 1) % HERO_TINTS.length;
    else if (a === 'skill') { const i = p.picks.indexOf(v); if (i >= 0) p.picks.splice(i, 1); else { if (p.picks.length >= 2) p.picks.shift(); p.picks.push(v); } }
    else if (a === 'plus') { if (p.pts > 0) { p.add[v] = (p.add[v] || 0) + 1; p.pts--; } } else if (a === 'minus') { if ((p.add[v] || 0) > -3) { p.add[v] = (p.add[v] || 0) - 1; p.pts++; } }
    else if (a === 'go') { const left = pc.filter(q => q.pts > 0); if (left.length && !t._ok) { confirmBox(left.map(q => esc(q.name || '?')).join(', ') + ' still ' + (left.length > 1 ? 'have' : 'has') + ' attribute points to spend. Begin anyway?', () => { t._ok = 1; t.querySelector('[data-c="go"]').click(); }); return; } t._ok = 0; for (const q of pc) { if (!q.name.trim()) q.name = pick(HERO_NAMES); while (q.picks.length < 2) q.picks.push(CLASSES[q.cls].opts.find(s => !q.picks.includes(s))); } newGame(pc.map(q => ({ cls: q.cls, name: q.name.trim(), add: q.add, picks: q.picks, tint: tintOf(q) }))); return; }
    render();
  };
  render();
}
function newGame(defs, expedition) {
  G.flags = {}; G.quests = {}; G.kills = {}; G.mapState = {}; G.buffs = {}; G.visited = {}; G.shops = {}; G.bounty = null; G.time = 8 * 60; G.tb = false; G.target = null; G.pick = null; G.stats = { kills: 0, steps: 0 }; G.logHist = []; G.map = null; G.waterWalk = false;
  for (const k in MAPS) delete MAPS[k];
  const members = defs.map(d => { const ch = newChar(d.cls, d.name); ch.tint = d.tint; for (const s in d.add || {}) ch.stats[s] += d.add[s]; finishChar(ch, d.picks); return ch; });
  G.party = { members, gold: 300, food: 7, bank: 0, x: 40, y: 46, sel: 0, map: 'greenhollow', trail: [], vis: null, mv: null, path: null, lastTown: 'millhaven', hires: [] };
  startPlay(); updateSky();
  if (expedition) return;
  const tw = REGIONS.greenhollow.towns[0]; enterMap('greenhollow', tw.x, tw.y + 2, { noSave: 1 });
  msgBox('Millhaven', '<p>The king is dead, and the Ember Crown lies broken. Without it the old dead walk, goblins raid the roads, and fire stirs under the eastern hills.</p><p>You are four wanderers with a little gold and a shared resolve to help where you can. You have come to the village of <b>Millhaven</b>, where the <b>Reeve</b> is asking for aid. His hall stands just west of the square, under the sign of the crown.</p><p class="small muted">' + (IS_TOUCH ? 'Tap the ground to walk, or use the stick. Walk in through a door and up to the counter to speak with whoever keeps the house. The Menu button has a guide to the controls.' : 'Click to walk. Walk in through a door and up to the counter to speak with whoever keeps the house. Press <kbd>Esc</kbd> for the menu and a guide to the controls.') + '</p>', () => { autosave(); });
}
// A seasoned company set down at the foot of the Bell Stair, for those who wish to make the climb at once.
function startExpedition() {
  const LV = 14, tier = Math.floor(LV / 7);
  newGame(DEFAULT_PARTY.map(([cls, name]) => ({ cls, name, add: Object.assign({}, CLASS_SPREAD[cls]), picks: CLASSES[cls].pick.slice(), tint: 0 })), true);
  const P_ = G.party;
  for (const ch of P_.members) {
    while (ch.level < LV) levelUp(ch); ch.xp = 500 * ch.level * (ch.level - 1); ch.skp = 0;
    for (const k in ch.skills) { ch.skills[k].l = Math.max(1, Math.min(10, Math.floor(LV / 2.5) + 1)); ch.skills[k].m = Math.min(skillCap(ch.cls, k), 2); }
    for (const sl in ch.eq) { const base = ch.eq[sl].id.replace(/\d$/, ''); if (ITEMS[base + tier]) ch.eq[sl] = mkItem(base + tier); }
    for (const sl of ['helm', 'boots', 'gloves', 'cloak']) if (ITEMS[sl + tier]) ch.eq[sl] = mkItem(sl + tier);
    for (const sp of SPELL_LIST) if (ch.skills[sp.school] && sp.lv <= 7 && sp.school !== 'light' && sp.school !== 'dark') ch.spells[sp.id] = 1;
    dirty(ch); ch.hp = maxHP(ch); ch.sp = maxSP(ch);
  }
  P_.gold = 1500; P_.food = 12; P_.lastTown = 'highspire'; G.visited.highspire = 1; G.visited.millhaven = 1;
  for (const id of ['pot_red', 'pot_red', 'pot_red', 'pot_red', 'pot_red', 'pot_red', 'pot_blue', 'pot_blue', 'pot_blue', 'pot_blue']) giveItem(mkItem(id));
  getMap('stonereach'); const out = DUNGEONS.bellstair.out; enterMap('stonereach', out.x, out.y, { noSave: 1 });
  startQuest('sq_bell'); uiDirty = true;
  msgBox('The Bell Stair', '<p>You have walked many roads together, and they have brought you here, to the foot of the mountain north-east of Highspire.</p><p>In the city, the old Bellwarden asked one thing of you: climb the stair, and bring his teacher peace. The door stands before you. Above it the mountain rises until the eye loses it, and from somewhere in that height a bell is tolling.</p><p class="small muted">' + (IS_TOUCH ? 'Tap the way in under the crag to enter.' : 'Walk in under the crag to enter.') + '</p>', () => { autosave(); });
}
function startPlay() { G.mode = 'play'; $('title').hidden = true; $('title').innerHTML = ''; $('hud').hidden = false; $('log').innerHTML = ''; resizeView(); uiDirty = true; }
function showEnding() {
  const P_ = G.party;
  openWin({ title: 'The Ember Crown', cls: 'mid', body: '<div class="speech"><p class="verse">The realm has no king, but it has hope again.</p><p>Malgrim the Hollow King is unmade. In Highspire the bells ring for a day and a night; in Millhaven the mill turns again. The dead rest, and the roads are safe to walk. The crown lies in the Keep, waiting for a hand worthy of it, and four names are spoken with gratitude from Rimehold to the Dunes:</p><p style="text-align:center"><b>' + P_.members.map(c => esc(c.name) + ' the ' + rankName(c)).join('<br>') + '</b></p><p>' + fmt(G.stats.kills) + ' foes slain · ' + dayOf() + ' days abroad · ' + Object.keys(G.quests).filter(q => G.quests[q].s === 2).length + ' quests completed</p><p class="small muted">You may keep playing. There are waystones still unread, masters to learn from, and people who need your help.</p></div><div class="row" style="justify-content:flex-end;margin-top:8px"><button class="btn gold" data-a="_close">Continue</button></div>' });
}
