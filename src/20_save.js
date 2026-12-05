// ===== Save / load (browser storage) =====
const SAVE_KEY = 'embercrown_v1_';
function lsGet(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
function lsSet(k, v) { try { window.localStorage.setItem(k, v); return true; } catch (e) { return false; } }
function serialize() {
  saveMapState();
  const P_ = G.party;
  const members = P_.members.map(c => { const o = Object.assign({}, c); delete o._mods; return o; });
  return { v: 2, party: { members, gold: P_.gold, food: P_.food, bank: P_.bank, x: P_.x, y: P_.y, sel: P_.sel, map: P_.map, lastTown: P_.lastTown, hires: P_.hires || [], wageWeek: P_.wageWeek, soc: P_.soc || null }, time: G.time, flags: G.flags, quests: G.quests, kills: G.kills, mapState: G.mapState, buffs: G.buffs, visited: G.visited, shops: G.shops, bounty: G.bounty, stats: G.stats, tb: G.tb,
    info: P_.members.map(c => c.name + ' ' + c.level).join(', ') + ' · ' + G.map.name + ', day ' + (dayOf() + 1), stamp: Date.now() };
}
function saveGame(slot, quiet) {
  if (G.mode !== 'play' || !G.map) return false;
  let ok = false; try { ok = lsSet(SAVE_KEY + slot, JSON.stringify(serialize())); } catch (e) { ok = false; }
  if (!quiet) { log(ok ? 'Game saved.' : 'Could not save: browser storage is unavailable.', ok ? 'good' : 'bad'); if (ok) sfx('pick'); }
  return ok;
}
function autosave() { if (G.mode === 'play' && G.party && G.map && partyAlive() && !anyHostileNear(10)) saveGame(0, true); }
function readSave(slot) { const s = lsGet(SAVE_KEY + slot); if (!s) return null; try { const d = JSON.parse(s); return d && (d.v === 1 || d.v === 2) ? d : null; } catch (e) { return null; } }
function saveInfo(slot) { const d = readSave(slot); return d ? d.info : null; }
function saveStamp(slot) { const d = readSave(slot); return d ? d.stamp : -1; }
function loadGame(slot) { const d = readSave(slot); if (!d) { log('There is no save in that slot.', 'bad'); return false; } return loadData(d); }
function loadData(d) {
  closeAllWins(); G.map = null; G.pick = null; G.target = null;
  G.time = d.time; G.flags = d.flags || {}; G.quests = d.quests || {}; G.kills = d.kills || {}; G.mapState = d.mapState || {}; G.buffs = d.buffs || {}; G.visited = d.visited || {}; G.shops = d.shops || {}; G.bounty = d.bounty || null; G.stats = d.stats || { kills: 0, steps: 0 }; G.tb = !!d.tb; G.logHist = [];
  const p = d.party; for (const c of p.members) { c._mods = null; if (!c.inv) c.inv = new Array(INV_SIZE).fill(null); while (c.inv.length < INV_SIZE) c.inv.push(null); c.inv = c.inv.map(it => it && ITEMS[it.id] ? it : null); for (const s in c.eq) if (!c.eq[s] || !ITEMS[c.eq[s].id]) delete c.eq[s]; }
  G.party = { members: p.members, gold: p.gold, food: p.food, bank: p.bank || 0, x: p.x, y: p.y, sel: p.sel || 0, map: p.map, trail: [], vis: null, mv: null, path: null, lastTown: p.lastTown || 'millhaven', hires: p.hires || [], wageWeek: p.wageWeek, soc: p.soc && typeof p.soc === 'object' ? p.soc : {} };   // soc: standing, guild rolls, fines and bans (see 11b_society.js); a save from before them starts with a clean record
  // saves from before Greenhollow was rebuilt: forget its old layout, and set the company down in Millhaven if they were there
  if ((d.v || 1) < 2) { delete G.mapState.greenhollow; if (p.map === 'greenhollow') { const tw = REGIONS.greenhollow.towns[0]; G.party.x = p.x = tw.x; G.party.y = p.y = tw.y + 2; } }
  G.waterWalk = !!G.buffs.tidewalk;
  startPlay(); updateSky(); enterMap(p.map, p.x, p.y, { noSave: 1, quiet: 0 });
  log('Game loaded.', 'good'); return true;
}
function saveOpts() { lsSet(SAVE_KEY + 'opts', JSON.stringify(G.opts)); }
function loadOpts() { try { const o = JSON.parse(lsGet(SAVE_KEY + 'opts') || 'null'); if (o) Object.assign(G.opts, o); } catch (e) { /* defaults */ } }
