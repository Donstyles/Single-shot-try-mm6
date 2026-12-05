// The regions of the realm. Their towns, buildings and places are named in the game's data; here is where each lies.
MAPS.greenhollow = landMap({ id: 'greenhollow', name: 'Greenhollow', seed: 101, theme: 0, amp: 12, river: { x: 150 }, gates: 'NSEW',
  town: { name: 'Millhaven', x: 96, y: 108, r: 46, buildings: [
    { id: 'mh_hall', kind: 'townhall' }, { id: 'mh_tavern', kind: 'tavern' }, { id: 'mh_general', kind: 'general' }, { id: 'mh_bank', kind: 'bank' },
    { id: 'mh_weapon', kind: 'weapon' }, { id: 'mh_armor', kind: 'armor' }, { id: 'mh_training', kind: 'training' }, { id: 'mh_stable', kind: 'stable' },
    { id: 'mh_temple', kind: 'temple' }, { id: 'mh_guild_el', kind: 'guild' }, { id: 'mh_guild_cl', kind: 'guild' }, { id: 'mh_magic', kind: 'magic' },
    { id: 'mh_home1', kind: 'house' }, { id: 'mh_home2', kind: 'cottage' }, { id: 'mh_home3', kind: 'house' }, { id: 'mh_home4', kind: 'cottage' }, { id: 'mh_home5', kind: 'house' }] },
  features: [{ t: 'dungeon', id: 'warren', x: 44, y: 34 }, { t: 'dungeon', id: 'webwood', x: 178, y: 176 },
    { t: 'camp', id: 'gc1', x: 30, y: 96, mons: ['gob1', 'gob1', 'gsp1', 'gar1'], road: 0 }, { t: 'camp', id: 'gc2', x: 110, y: 28, mons: ['gob1', 'gsp1', 'gax1', 'gar1', 'gob1'], road: 0 },
    { t: 'camp', id: 'gc3', x: 180, y: 60, mons: ['gob1', 'gsp1', 'gax1', 'gar1'], road: 0 }, { t: 'camp', id: 'gc4', x: 40, y: 172, mons: ['gob1', 'gob1', 'gsp1', 'gax1', 'gar1'], road: 0 },
    { t: 'farm', id: 'gh_farm1', x: 60, y: 150 }, { t: 'farm', id: 'gh_farm2', x: 120, y: 166, road: 0 }, { t: 'ruin', id: 'gh_ruin', x: 176, y: 110, road: 0 }, { t: 'chest', id: 'gh_ruinchest', x: 176, y: 110, tl: 2, road: 0 },
    { t: 'obelisk', id: 'ws1', x: 184, y: 26, road: 0 }, { t: 'altar', id: 'al_lck', x: 26, y: 180, stat: 'lck', road: 0 }] });
