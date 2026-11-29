// ===== NPCs, quests, rumours =====
Object.assign(ITEMS, {
  q_letter: { name: "Reeve's Letter", kind: 'quest', icon: 'letter', d: 'Sealed with green wax. Addressed to Regent Maelis at Highspire Keep.' },
  q_ring: { name: "Tobin's Signet", kind: 'quest', icon: 'ring:1', d: 'A farmer’s family ring, sticky with cobweb.' },
  q_broodfang: { name: "Broodmother's Fang", kind: 'quest', icon: 'fang', d: 'As long as a dagger. Captain Fenn asked for proof.' },
  q_tome: { name: 'Lost Grimoire of Vey', kind: 'quest', icon: 'book:purple', d: 'Stolen from the Collegium. Sage Orlan wants it back.' },
  q_pearl: { name: 'The Tide Pearl', kind: 'quest', icon: 'orb:cyan', d: 'It is always wet, and smells of deep water.' },
  q_chalice: { name: 'Dawn Chalice', kind: 'quest', icon: 'cup', d: 'A cathedral relic, lost to the sewers.' },
  q_scepter: { name: 'The Sun Scepter', kind: 'quest', icon: 'mace:1', d: 'Regalia of the Sand Kings. Warm to the touch.' },
  q_idol: { name: 'Buried Idol', kind: 'quest', icon: 'idol', d: 'A squat golden figure. Professor Peck will be beside himself.' },
  q_codex: { name: "Crownwright's Codex", kind: 'quest', icon: 'book:yellow', d: 'The lost art of forging the Ember Crown.' },
  q_heartseed: { name: 'Heartseed', kind: 'quest', icon: 'herb:green', d: 'A seed that pulses faintly, frozen for an age.' },
  q_prism: { name: 'Void Prism', kind: 'quest', icon: 'gem:3', d: 'It bends light the wrong way.' },
  q_reliquary: { name: "Saint's Reliquary", kind: 'quest', icon: 'relic:white', d: 'Bones of the first Hierophant.' },
  q_shard1: { name: 'Ember Shard (Frost)', kind: 'quest', icon: 'shard:fire', d: 'A fragment of the Ember Crown, cold with long sleep.' },
  q_shard2: { name: 'Ember Shard (Flame)', kind: 'quest', icon: 'shard:fire', d: 'A fragment of the Ember Crown, hot as a coal.' },
  q_shard3: { name: 'Ember Shard (Shadow)', kind: 'quest', icon: 'shard:fire', d: 'A fragment of the Ember Crown, dim and sullen.' },
  seal_wood: { name: 'Seal of Whisperwood', kind: 'quest', icon: 'coin', d: 'Lady Ysolde’s endorsement.' }, seal_coast: { name: 'Seal of Saltcoast', kind: 'quest', icon: 'coin', d: 'Admiral Corvane’s endorsement.' },
  seal_fen: { name: 'Seal of Mirefen', kind: 'quest', icon: 'coin', d: 'Thane Gudrun’s endorsement.' }, seal_dunes: { name: 'Seal of Sarn', kind: 'quest', icon: 'coin', d: 'Emir Hazan’s endorsement.' },
  key_vault: { name: 'Royal Vault Key', kind: 'quest', icon: 'key:1', d: 'Four seals, one key. The vault lies north of Highspire.' },
  embercrown: { name: 'The Ember Crown', kind: 'quest', icon: 'crown', d: 'Reforged. The gate of the Obsidian Citadel will know it.' },
});
const NPCS = {};
function npc(id, name, row, tint, greet, topics, o) { NPCS[id] = Object.assign({ id, name, row, tint, greet, topics: topics || [] }, o || {}); }
const TB = h => [{ only: [185, 260], set: h, s: 0.8, l: 0.9 }];
npc('reeve', 'Reeve Aldous', 2, TB(100), 'Welcome to Millhaven, such as it is. You have the look of people who can use those weapons.', [
  ['The realm', 'King Aldren died with no heir, and his crown was broken the same night. Regent Maelis holds Highspire, to the north-east. Beyond her walls, every road is somebody’s hunting ground.'],
  ['Millhaven', 'Smith, armourer, chapel, drill yard. The halls of magic take initiates. If you are hurt, see Sister Wynn. If you are rich, see me about the roof.'],
  ['The Hollow King', 'Malgrim was the old king’s sorcerer. Now he is something else, and he sits in a black citadel in Gloamreach, far to the south. That is all I know, and more than I like.']]);
npc('mirren', 'Old Mirren', 6, TB(300), 'Mind the cauldron, dears.', [['Brewing', 'Pick redcap berries, sunpetals and frostbloom in the wild. Carry an empty bottle, use the herb, and you have a potion. Pour one potion into another and you may get something better — red and yellow make orange, blue and yellow make green, red and blue make purple.']]);
npc('tobin', 'Farmer Tobin', 2, TB(40), 'Don’t mind the mud. Not many walk out south-east of town to see me.', [['Webwood Hollow', 'South of town, past the pond. Spiders the size of sheep. They took two of my sheep, come to think of it.']]);
npc('bard', 'Wandering Bard', 4, TB(320), 'A song for a copper? No? Then advice, which is free and worth it.', [
  ['Fighting', 'Press Space or F to strike with whoever is ready. Q throws the selected hero’s quick spell. Press Enter and time itself waits on your word — use it when the fight turns ugly.'],
  ['Growing stronger', 'Experience is not enough. Visit a training yard to gain the level, then spend skill points on your character sheet. Experts and masters in far towns will teach the higher arts of a skill once you are practised enough.']]);
npc('ysolde', 'Lady Ysolde', 4, TB(130), 'Whisperwood keeps its own counsel, and so do I. Speak.', [['Whisperwood', 'The forest fed three towns once. Now Red Marta’s bandits take a toll on every cart, and the old barrow in the east has started to breathe.']]);
npc('fenn', 'Captain Fenn', 4, TB(90), 'Rangers stand easy. What do you need?', [['Weapon training', 'I can make an Expert of anyone who has put real hours into a weapon — skill of four or better. For Masters, seek Ser Brannoch in Highspire.']], { teach: { skills: ['sword', 'axe', 'spear', 'bow', 'dagger', 'mace', 'staff'], rank: 2, cost: 600 } });
npc('bracken', 'Old Bracken', 2, TB(100), 'Hush. The oaks are talking.', [['The standing stones', 'There are rings of stones in the wild places. Kneel at the altar within and the land gives a gift, once.']]);
npc('sorrel', 'Nimble Sorrel', 6, TB(40), 'Locks, traps, purses — I mean, purely as a scholar.', [['Trade secrets', 'A sharp eye spots a trap before it bites, and steady hands unpick it. I teach both, and the knack of knowing what a thing is worth.']], { teach: { skills: ['perception', 'disarm', 'identify', 'repair', 'merchant'], rank: 2, cost: 600 } });
npc('rowan', 'Big Rowan', 0, TB(30), 'Sit. Drink. Don’t start anything.', [['My nephew', 'Wren went out to cut wood a week ago. The bandits have him, I know it. Their hideout is west, in the old mine.']]);
npc('corvane', 'Admiral Corvane', 0, TB(210), 'You track mud on my charts. This had better be worth it.', [['Saltcoast', 'Smugglers in the north grotto, and something older in the drowned temple to the south. My ships do not go there any more.']]);
npc('barnaby', 'Barnaby Squall', 2, TB(200), 'Forty years before the mast and what have I to show? A shack and a cough.', [['Smugglers', 'Captain Brack was a navy man once. Took a ship’s worth of marines with him when he turned. They lair in the grotto, north.']]);
npc('sal', 'One-Eyed Sal', 6, TB(350), 'What’ll it be?', [['The docks', 'Ferryman Tolly will take you most anywhere with a shoreline, for a price.']]);
npc('regent', 'Regent Maelis', 6, [{ only: [185, 260], set: 48, s: 1.1, l: 1.2 }], 'I am Maelis, Regent of what remains. Be brief; the realm is not.', [
  ['The Ember Crown', 'It was more than gold. While a rightful hand wore it, the dead stayed dead and the fires under the world stayed banked. Malgrim broke it into pieces and scattered them, and you see the result.'],
  ['The four Wardens', 'Whisperwood, Saltcoast, Mirefen, the Dunes — each is held by a lord who owes me fealty and gives me excuses. Their seals together open the Royal Vault.']]);
npc('commander', 'Knight-Commander Rhys', 0, null, 'At ease. The Order has work for sword-arms, if they are worthy.', [['The Order', 'Knights and Paladins who prove themselves earn rank, and rank brings strength. Ask me about a commission.']]);
npc('ilyana', 'High Priestess Ilyana', 6, [{ only: [185, 260], s: 0.1, l: 1.6 }], 'Dawn find you, travellers.', [['The high magics', 'Light and Dark answer only to Clerics and Sorcerers who have been raised in rank. Light is taught here in Highspire. Dark... is taught where the Regent’s law runs thin.']]);
npc('orlan', 'Sage Orlan', 6, TB(260), 'Mm? Oh. Visitors. Don’t touch the orrery.', [['The Collegium', 'Every spell up to the eighth circle is on our shelves, for a fee. Mastery is another matter: Magister Sethra keeps a spire in the Dunes and takes pupils when the mood is on her.']]);
npc('brannoch', 'Ser Brannoch', 0, [{ only: [185, 260], set: 0, s: 0.9 }], 'Thirty years in the lists. I have forgotten more about steel than you will learn. Let us fix that.', [['Mastery', 'Bring me a weapon skill of eight and the promotion of your order, and I will make you a Master.']], { teach: { skills: ['sword', 'axe', 'spear', 'bow', 'dagger', 'mace', 'staff'], rank: 3, cost: 3000 } });
npc('dorn', 'Crownwright Dorn', 2, TB(20), 'My grandfather’s grandfather made the Ember Crown. I make horseshoes. Ask me why.', [['The crown', 'The art was written in a codex and locked in the Royal Vault when the last crownwright died. Without it I am a blacksmith with a famous name.']]);
npc('elspeth', 'Goodwife Elspeth', 2, TB(330), 'Mind your boots on my floor.', [['The sewers', 'Something has organised the cut-purses. They call him the Gutter Prince. The grate is south of the walls. I’ll pay to have my cellar stop being robbed.']]);
npc('hazan', 'Emir Hazan', 4, [{ only: [185, 260], set: 48, s: 1.2 }], 'Shade and water to you. In Amberwell these are not small gifts.', [['The Dunes', 'My grandfathers were kings here. Khepra, the last of them, would not die when his time came. He lies in his tomb to the west and he does not lie still.']]);
npc('farouk', 'Sly Farouk', 6, TB(60), 'Ah! Customers. Students. Whichever pays.', [['The finer arts', 'Eight in a skill and the gold to match: I will make you a Master of eyes, fingers, or bargaining.']], { teach: { skills: ['perception', 'disarm', 'identify', 'repair', 'merchant'], rank: 3, cost: 3000 } });
npc('peck', 'Professor Peck', 2, TB(170), 'Careful! That is a third-dynasty pot. Probably.', [['The ruins', 'South-east of the oasis town there is a ring of broken columns. I am certain an idol is buried there. I am equally certain something lives in the sand around it.']]);
npc('sethra', 'Magister Sethra', 6, [{ only: [185, 260], set: 20, s: 1.2 }], 'You climbed all those stairs. Either you want something or you are lost.', [['Elemental mastery', 'Fire, Air, Water, Earth. Bring me a skill of eight and your promotion, and I will show you what the Collegium is afraid to.']], { teach: { skills: EL, rank: 3, cost: 3500 } });
npc('yusra', 'Yusra', 2, TB(15), 'Water is two coppers. Wine is two silvers. Gossip is free.', [['Cinder cult', 'Fire-worshippers, in a sanctum to the south. They say their Prophet cannot burn.']]);
npc('gudrun', 'Marsh-Thane Gudrun', 0, TB(110), 'You want my seal. Everyone wants something. The fen wants its dead back in the ground.', [['Mirefen', 'Mother Morwen was our healer once. She went down into the catacombs to bargain with what is buried there. It was a poor bargain.']]);
npc('nettle', 'Granny Nettle', 6, TB(100), 'Sit, sit. You look peaky. Everyone looks peaky here.', [['The old ways', 'Spirit, Mind and Body — I can make a Master of any who come with a skill of eight and their order’s blessing. Maeve at the Circle sells the books.']], { teach: { skills: SELF, rank: 3, cost: 3500 } });
npc('halloran', 'Brother Halloran', 2, [{ only: [185, 260], s: 0.1, l: 1.5 }], 'The lantern stays lit. That is the whole of my creed.', [['The restless dead', 'They rise from the mire every night. Put ten of them down and you will have done more than the Thane’s men manage in a month.']]);
npc('morag', 'Morag', 2, TB(80), 'Eel pie or nothing.', [['Witchlight Den', 'South. The oozes come from there. Something huge and amber is spawning them.']]);
npc('sigrun', 'Hold-Warden Sigrun', 0, TB(190), 'You are a long way from warm beds. Good. I have no use for the comfortable.', [['Frostmarch', 'Jarl Hrimgar’s goblins hold the glacier caverns north. And in the Frozen Keep to the east a dead thing wears a piece of your crown.']]);
npc('torvald', 'Torvald', 0, TB(25), 'Mead’s hot. Fire’s hotter.', [['Masters', 'Ironwright Bjorn knows armor like no one living. Elder Ysra at the yard trains body and mind both.']]);
npc('ashara', 'Captain Ashara', 0, [{ only: [185, 260], set: 10, s: 1.1, l: 0.8 }], 'Cinder Watch stands. Barely. State your business.', [['The Wastes', 'The Emberforge to the east arms the Hollow King’s knights. The Demon Gate to the north lets worse things through. Pick one and break it.']]);
npc('soot', 'Soot', 6, TB(15), 'Ash in the ale is free.', [['Dusk', 'The Conclave here will teach Dark magic to those raised in rank. They don’t ask why you want it.']]);
npc('ysolt', 'Lamplighter Ysolt', 6, [{ only: [185, 260], set: 50, s: 1.1, l: 1.3 }], 'One light, kept. Rest here. Nothing else in Gloamreach is kind.', [['The Citadel', 'South. Its gate opens for the Ember Crown and nothing else. The Pale Regent’s barrow, west, holds one of the shards.']]);
// outdoor townsfolk
npc('guard_mh', 'Town Guard', 0, TB(110), 'Keep to the road and you’ll mostly be fine. Goblins lair in a warren to the north.', []);
npc('peasant1', 'Miller', 2, TB(40), 'The mill’s been still since the goblins came. Reeve Aldous is looking for help, in the hall. And Farmer Tobin, out south-east by his field, has troubles of his own.', []);
npc('peasant2', 'Goodwife', 6, TB(330), 'Old Mirren at the Bubbling Flask pays for redcap berries. They grow on the bushes all about.', []);
npc('child1', 'Urchin', 4, TB(50), 'There’s a stone with writing on it up in the east corner! I’m not allowed to go.', []);
npc('guard_tw', 'Ranger', 4, TB(100), 'Bandits west, a barrow east. Pick your poison.', []);
npc('peasant3', 'Woodcutter', 2, TB(30), 'Captain Fenn can sharpen your sword-arm. Sorrel teaches... other things.', []);
npc('hunter1', 'Hunter', 4, TB(60), 'There is a ring of stones in the south of the wood. I felt my aim steady there.', []);
npc('guard_pb', 'Marine', 0, TB(210), 'Admiral’s in the Harbormaster’s office. Don’t waste his time.', []);
npc('sailor1', 'Deckhand', 4, TB(200), 'Greta at Anchor & Mail trains armor, and the Brine Lodge makes Experts of elementalists.', []);
npc('fishwife', 'Fishwife', 6, TB(180), 'Bridges are safe. Mostly. The oozes like the shallows.', []);
npc('guard_hs', 'Royal Guard', 0, null, 'The Regent receives petitioners in the Keep. Mind your manners.', []);
npc('guard_hs2', 'Royal Guard', 0, null, 'The Vault is north of the city. No one enters without the Regent’s key.', []);
npc('noble1', 'Courtier', 6, TB(300), 'Ser Brannoch makes Masters-at-arms. Lightbringer Sol teaches the magic of dawn — to the right sort.', []);
npc('peasant4', 'Pilgrim', 2, [{ only: [185, 260], s: 0.1, l: 1.5 }], 'There is an altar of Might in the west. I am walking there on my knees.', []);
npc('herald', 'Herald', 4, TB(0), 'Hear ye! The Regent seeks champions to win the seals of the four Wardens!', []);
npc('guard_aw', 'Oasis Guard', 2, TB(48), 'The Emir sits in his pavilion. Mind the scuttlers out on the sand.', []);
npc('merchant1', 'Caravaneer', 6, TB(30), 'A mage keeps a spire in the east of the dunes. She teaches, if she likes you.', []);
npc('nomad1', 'Nomad', 4, TB(40), 'Sly Farouk? In his den. Count your fingers after.', []);
npc('guard_bw', 'Fen Warden', 0, TB(120), 'Stay on the boardwalks after dark.', []);
npc('fenfolk1', 'Eeler', 2, TB(90), 'The catacombs are north. Nobody goes. Well. Nobody comes back.', []);
npc('fenfolk2', 'Reed-cutter', 6, TB(110), 'Granny Nettle knows more of healing than the whole Collegium.', []);
npc('guard_rh', 'Huscarl', 0, TB(190), 'Hold-Warden Sigrun wants fighters. Are you fighters?', []);
npc('northman1', 'Trapper', 4, TB(200), 'Frostbloom crystals grow all over. Good for blue potions.', []);
npc('northman2', 'Skald', 2, TB(220), 'The Rime Lich was a prince once. Now he keeps a shard of the crown and a great many corpses.', []);
npc('guard_cw', 'Watchman', 0, [{ only: [185, 260], set: 10, s: 1.1, l: 0.8 }], 'If it glows, don’t step in it.', []);
npc('soldier1', 'Wounded Soldier', 0, [{ only: [185, 260], set: 10, s: 0.6, l: 0.7 }], 'Fire wards. Buy them, learn them, wear them. The fiends here burn everything.', []);
npc('watcher', 'Hooded Watcher', 6, [{ only: [185, 260], s: 0.1, l: 0.5 }], 'You carry a crown, or you will. He can smell it.', []);
npc('pris_wren', 'Wren', 4, TB(30), 'Oh, thank the Green Mother! I thought they’d sell me to the smugglers. Tell Uncle Rowan I’m coming home!', []);

const QUESTS = {};
function quest(id, o) { QUESTS[id] = Object.assign({ id }, o); }
// --- main ---
quest('m_warren', { name: 'Trouble in the Warren', giver: 'reeve', main: 1,
  offer: 'Goblins have dug into the hills north of town. Their chief, Grukk, is cleverer than most — he’s cut the north-east road. Kill him, and I will write you a letter that opens doors in Highspire.',
  prog: 'Grukk still breathes. The warren is north, where the road ends.', done: 'Dead? Truly? Then Millhaven owes you. Here — gold, and my letter. Take it to Regent Maelis in Highspire Keep, north-east along the road.',
  log: 'Slay Grukk Skullsplitter in the Goblin Warren, north of Millhaven.', need: { kill: 'boss_grukk' }, rew: { xp: 600, gold: 400, items: ['q_letter'], start: 'm_letter' } });
quest('m_letter', { name: 'A Letter for the Regent', giver: 'reeve', turnin: 'regent', main: 1, hidden: 1, deliver: 1,
  log: 'Carry Reeve Aldous’s letter to Regent Maelis in Highspire Keep (Stonereach, north-east of Greenhollow).', need: { item: 'q_letter', take: 1 },
  done: 'Aldous writes that you did what my garrison could not. Good. I have a larger task, if you have the stomach for it.', rew: { xp: 1500, gold: 500 } });
quest('m_seals', { name: 'The Four Seals', giver: 'regent', main: 1, req: { q: 'm_letter' },
  offer: 'The Royal Vault holds the one book that tells how the Ember Crown was made. Four seals open it: Whisperwood, Saltcoast, Mirefen and Sarn. Their lords will not give them to me. They may give them to you — they respect only deeds.',
  prog: 'Lady Ysolde in Thornwick, Admiral Corvane in Port Brine, Thane Gudrun in Bogwater, Emir Hazan in Amberwell. Four seals. I will wait.', done: 'All four. I had not dared hope. Here is the key to the Vault — it lies north of the city.',
  log: 'Win the seals of the four Wardens: Thornwick (north-west), Port Brine (south-east), Bogwater (west), Amberwell (south-west).', need: { items: ['seal_wood', 'seal_coast', 'seal_fen', 'seal_dunes'], take: 1 }, rew: { xp: 9000, gold: 2000, items: ['key_vault'], start: 'm_vault' } });
quest('s_wood', { name: 'Seal of Whisperwood', giver: 'ysolde', main: 1,
  offer: 'The Regent wants my seal? Then let her champions earn it. Red Marta runs her bandits from the old mine west of here. Bring me peace on my roads.', prog: 'Marta still takes her toll. The hideout is west.',
  done: 'The roads are quiet for the first time in a year. The seal is yours, and my thanks.', log: 'Slay Red Marta in the Bandit Hideout, west of Thornwick.', need: { kill: 'boss_marta' }, rew: { xp: 2500, gold: 800, items: ['seal_wood'] } });
quest('s_coast', { name: 'Seal of Saltcoast', giver: 'corvane', main: 1,
  offer: 'A seal for a pearl. The Tide Pearl kept these waters calm until the temple sank and took it down. Fetch it from the Sunken Temple, south, and I will stamp whatever the Regent likes.', prog: 'No pearl, no seal. The temple is south, over the bridges.',
  done: 'By the deeps, it’s real. Take the seal. Take two, if I had them.', log: 'Recover the Tide Pearl from the Sunken Temple, south of Port Brine.', need: { item: 'q_pearl', take: 1 }, rew: { xp: 4500, gold: 1200, items: ['seal_coast'] } });
quest('s_fen', { name: 'Seal of Mirefen', giver: 'gudrun', main: 1,
  offer: 'Mother Morwen raises our dead against us from the catacombs north. End her, and the fen will owe the Regent a seal.', prog: 'Morwen lives. The dead walk. Nothing has changed.',
  done: 'Then she is at rest, and so are they. The seal is yours.', log: 'Slay Mother Morwen in the Mire Catacombs, north of Bogwater.', need: { kill: 'boss_morwen' }, rew: { xp: 5500, gold: 1500, items: ['seal_fen'] } });
quest('s_dunes', { name: 'Seal of Sarn', giver: 'hazan', main: 1,
  offer: 'My ancestor Khepra holds the Sun Scepter in his dead hand. While he holds it I am Emir of nothing. Bring it from his tomb, west, and my seal is the Regent’s.', prog: 'The Sand King keeps his scepter still.',
  done: 'Light of my fathers! Take the seal, and the gratitude of Amberwell.', log: 'Recover the Sun Scepter from the Tomb of the Sand King, west of Amberwell.', need: { item: 'q_scepter', take: 1 }, rew: { xp: 7000, gold: 2000, items: ['seal_dunes'] } });
quest('m_vault', { name: 'The Royal Vault', giver: 'regent', turnin: 'regent', main: 1, hidden: 1,
  log: 'Enter the Royal Vault north of Highspire and bring the Crownwright’s Codex to the Regent.', need: { item: 'q_codex' },
  done: 'The Codex. So it is true: the crown can be made again, if its three shards are found. Malgrim gave one to each of his lieutenants — in the Frozen Keep, the Emberforge, and the barrow of the Pale Regent.', rew: { xp: 12000, gold: 3000, start: 'm_shards' } });
quest('m_shards', { name: 'Three Shards', giver: 'regent', turnin: 'dorn', main: 1, hidden: 1,
  log: 'Find the three Ember Shards (Frozen Keep in Frostmarch, the Emberforge in the Ashen Wastes, the Pale Regent’s barrow in Gloamreach) and bring them with the Codex to Crownwright Dorn in Highspire.',
  prog: 'Three shards and the Codex. Bring me those, and I will be a crownwright after all.', need: { items: ['q_shard1', 'q_shard2', 'q_shard3', 'q_codex'], take: 1 },
  done: 'Stand back. ... There. It is not as fine as my ancestor’s work. But it is whole, and it remembers what it is for.', rew: { xp: 30000, items: ['embercrown'], start: 'm_king' } });
quest('m_king', { name: 'The Hollow King', giver: 'regent', turnin: 'regent', main: 1, hidden: 1,
  log: 'Carry the Ember Crown to the Obsidian Citadel in Gloamreach and destroy Malgrim, the Hollow King.', need: { kill: 'boss_malgrim' },
  done: 'It is done. The fires are banked; the dead lie down. The realm has no king — but it has you, and that may be better.', rew: { xp: 100000, gold: 50000, flag: 'won_final' } });
// --- promotions ---
const promo = (id, name, giver, cls, tier, offer, done, log, need, extra) => quest(id, Object.assign({ name, giver, offer, done, log, need, promoQ: 1, req: { cls, tier: tier - 1 }, prog: 'The task stands. Return when it is done.', rew: { xp: tier === 1 ? 4000 : 20000, promo: [cls, tier] } }, extra || {}));
promo('p_knight1', 'Commission: Banneret', 'commander', 'knight', 1, 'A Knight who would carry a banner must first break one. Captain Brack deserted with a company of marines; he lairs in the Smugglers’ Grotto on Saltcoast. End his command.', 'Brack is dead? Then kneel, and rise a Banneret.', 'Slay Captain Brack in the Smugglers’ Grotto (Saltcoast).', { kill: 'boss_brack' });
promo('p_knight2', 'Commission: Warlord', 'commander', 'knight', 2, 'Jarl Hrimgar has united the rime goblins. A Warlord is one who un-unites them. His hall is in the Glacier Caverns of Frostmarch.', 'The north will remember this. Rise, Warlord.', 'Slay Jarl Hrimgar in the Glacier Caverns (Frostmarch).', { kill: 'boss_jarl' });
promo('p_paladin1', 'Vigil: Crusader', 'commander', 'paladin', 1, 'A Paladin’s first crusade is against the restless dead. The Barrow King has woken under Whisperwood. Send him back.', 'The barrow is silent. You are a Crusader now.', 'Slay the Barrow King in Hollow Oak Barrow (Whisperwood).', { kill: 'boss_barrow' });
promo('p_paladin2', 'Vigil: Justiciar', 'commander', 'paladin', 2, 'The Demon Gate in the Ashen Wastes stands open. Its keeper is called Azgaroth. A Justiciar would close it.', 'Then the Gate is shut, and you have earned the highest name we give.', 'Slay Azgaroth in the Demon Gate (Ashen Wastes).', { kill: 'boss_gate' });
promo('p_ranger1', 'Trial: Pathfinder', 'fenn', 'ranger', 1, 'Pathfinders hunt what hunts the village. There is a Broodmother in Webwood Hollow, south of Millhaven. Bring me her fang.', 'That is a fang and a half. Pathfinder you are.', 'Bring the Broodmother’s Fang from Webwood Hollow (Greenhollow) to Captain Fenn.', { item: 'q_broodfang', take: 1 });
promo('p_ranger2', 'Trial: Stormbow', 'fenn', 'ranger', 2, 'The Cinder Prophet preaches that he cannot burn. I would like to know if he can bleed. His sanctum is in the Dunes.', 'He could bleed. Take the name Stormbow, and wear it well.', 'Slay the Cinder Prophet in the Cinder Sanctum (Dunes of Sarn).', { kill: 'boss_prophet' });
promo('p_cleric1', 'Ordination: Prelate', 'ilyana', 'cleric', 1, 'The Dawn Chalice was stolen from this cathedral and carried into the sewers. A Cleric who returns it will be ordained Prelate, and the high magics will open.', 'The Chalice! Kneel, Prelate. Light and Dark will now answer you.', 'Recover the Dawn Chalice from the Highspire Sewers.', { item: 'q_chalice', take: 1 });
promo('p_cleric2', 'Ordination: Hierophant', 'ilyana', 'cleric', 2, 'The bones of the first Hierophant were carried off through the Demon Gate. Bring the Reliquary home.', 'You have walked through fire for the faith. Rise, Hierophant.', 'Recover the Saint’s Reliquary from the Demon Gate (Ashen Wastes).', { item: 'q_reliquary', take: 1 });
promo('p_sorc1', 'Thesis: Magus', 'orlan', 'sorcerer', 1, 'The Grimoire of Vey was stolen from our shelves and sold to smugglers. Recover it from their grotto and the Collegium will name you Magus — and open Light and Dark to you.', 'Not a page missing. Remarkable. Congratulations, Magus.', 'Recover the Lost Grimoire from the Smugglers’ Grotto (Saltcoast).', { item: 'q_tome', take: 1 });
promo('p_sorc2', 'Thesis: Archmage', 'orlan', 'sorcerer', 2, 'The Rime Lich owns a Void Prism. I would very much like to own it instead. It is in the Frozen Keep.', 'It bends light the wrong way! Oh, wonderful. Archmage — the title is yours.', 'Bring the Void Prism from the Frozen Keep (Frostmarch).', { item: 'q_prism', take: 1 });
promo('p_druid1', 'Rite: Warden', 'bracken', 'druid', 1, 'The fen is sick. A great amber ooze fouls the Witchlight Den in Mirefen. A Warden heals the land — sometimes with a staff to the head.', 'I felt it die from here. The fen breathes. So do you, Warden.', 'Slay the Amber Maw in Witchlight Den (Mirefen).', { kill: 'boss_maw' });
promo('p_druid2', 'Rite: Archdruid', 'bracken', 'druid', 2, 'There is a Heartseed frozen in the Glacier Caverns since before the kings. Bring it to me and I will plant it, and name you Archdruid.', 'It is warm already. Go well, Archdruid.', 'Bring the Heartseed from the Glacier Caverns (Frostmarch).', { item: 'q_heartseed', take: 1 });
// --- side quests ---
quest('sq_berries', { name: 'Berries for Mirren', giver: 'mirren', offer: 'My knees won’t take the hills any more. Bring me five handfuls of redcap berries and I’ll make it worth your while.', prog: 'Five handfuls, dear. They grow on the round bushes.', done: 'Lovely and ripe! Here — some of my own brewing.', log: 'Bring 5 Redcap Berries to Old Mirren at the Bubbling Flask.', need: { item: 'herb_red', n: 5, take: 1 }, rew: { xp: 200, gold: 60, items: ['pot_red', 'pot_red', 'pot_blue', 'bottle', 'bottle'] } });
quest('sq_ring', { name: "Tobin's Signet", giver: 'tobin', offer: 'I lost my father’s signet chasing a ewe into Webwood Hollow. I’d go myself, but, well. Spiders.', prog: 'The Hollow is south of town. Mind the webs.', done: 'That’s it! Father’s ring! Here, it’s all I’ve saved.', log: 'Find Tobin’s Signet in Webwood Hollow (south of Millhaven).', need: { item: 'q_ring', take: 1 }, rew: { xp: 700, gold: 350 } });
quest('sq_wren', { name: 'The Missing Woodcutter', giver: 'rowan', offer: 'Find my nephew Wren. If he’s in that bandit mine, get him out.', prog: 'Any sign of Wren?', done: 'He’s home, and eating me out of the larder already. Drinks are on the house, and this is from the family.', log: 'Free Wren from the Bandit Hideout (west of Thornwick).', need: { flag: 'freed_pris_wren' }, rew: { xp: 1500, gold: 500, items: ['pot_purple', 'pot_purple'] } });
quest('sq_smugglers', { name: 'Old Scores', giver: 'barnaby', offer: 'Brack’s smugglers sank my boat. Send eight of them to the bottom and I’ll give you something I’ve kept forty years.', prog: 'Eight smugglers. I’m counting.', done: 'Ha! That’s for the Petrel. Here — took this off a wreck, never had the arm for it.', log: 'Kill 8 Smugglers on Saltcoast.', need: { kills: ['bandit2', 8] }, rew: { xp: 2500, gold: 600, gen: ['weapon', 4] } });
quest('sq_sewers', { name: 'The Gutter Prince', giver: 'elspeth', offer: 'Every innkeeper in Highspire is paying the Gutter Prince. Put an end to him and we’ll pay you instead, once.', prog: 'Still being robbed, dears.', done: 'The whole street chipped in. You’ve earned it.', log: 'Slay the Gutter Prince in the Highspire Sewers.', need: { kill: 'boss_gutter' }, rew: { xp: 4000, gold: 2500 } });
quest('sq_idol', { name: 'The Buried Idol', giver: 'peck', offer: 'The idol in the ruins! I would dig it up myself but I have a condition. The condition is cowardice.', prog: 'The ring of columns, south-east of town. Do be careful with it.', done: 'Third dynasty! I knew it! Take this — it was in the same crate, and I have no use for it.', log: 'Dig up the Buried Idol in the ruins south-east of Amberwell.', need: { item: 'q_idol', take: 1 }, rew: { xp: 5000, gold: 1500, items: ['ess_int'] } });
quest('sq_undead', { name: 'Lay Them Down', giver: 'halloran', offer: 'Ten of the walking dead, returned to rest. That is all I ask. The shrine will remember.', prog: 'The lantern counts them. Not ten yet.', done: 'Ten souls at peace. Take the shrine’s blessing, and this.', log: 'Destroy 10 undead.', need: { kills: ['fam:undead', 10] }, rew: { xp: 5000, gold: 1200, items: ['scroll_turn', 'scroll_turn', 'pot_white'] } });
quest('sq_jarl', { name: 'Break the Jarl', giver: 'sigrun', offer: 'Hrimgar raids my hold every thaw. Bring me word that he is dead and Rimehold’s armoury is open to you.', prog: 'The Jarl lives. The glacier is north.', done: 'Then we will see the spring. Choose from the armoury — no. I will choose for you.', log: 'Slay Jarl Hrimgar in the Glacier Caverns.', need: { kill: 'boss_jarl' }, rew: { xp: 12000, gold: 4000, gen: ['armor', 6] } });
quest('sq_gate', { name: 'Shut the Gate', giver: 'ashara', offer: 'Every fiend that crosses the Demon Gate is one more on my walls. Kill its keeper.', prog: 'The Gate still burns on the horizon.', done: 'I can see the sky over it again. The Watch salutes you.', log: 'Slay Azgaroth in the Demon Gate.', need: { kill: 'boss_gate' }, rew: { xp: 25000, gold: 8000, items: ['art_oathkeeper'] } });
quest('sq_wraiths', { name: 'Lantern Oil', giver: 'ysolt', offer: 'The Dread Wraiths circle closer each night. Unmake six, and the Lantern will burn another year.', prog: 'Six wraiths. The dark is patient; be more so.', done: 'The flame stands straighter. Drink these — I have kept them for someone who would need them.', log: 'Destroy 6 Dread Wraiths in Gloamreach.', need: { kills: ['shade3', 6] }, rew: { xp: 30000, items: ['ess_end', 'ess_spd', 'pot_white'] } });
quest('sq_waystones', { name: 'The Nine Waystones', hidden: 1, log: 'Find and read all nine Waystones, one in each land. Then seek the ring of stones in Greenhollow.', need: { flag: 'ws_all' }, auto: 1, rew: { xp: 15000 } });
const RUMORS = {
  r_warren: 'Goblins never dig far from water. Follow the north road till it gives out.', r_trainers1: 'Sergeant Brock at the Drill Yard can make an Expert of you in Bodybuilding, Meditation or Learning — once your skill is four.',
  r_herbs: 'An empty bottle and a handful of berries is a healing potion. Old Mirren buys what you don’t drink.', r_waystone: 'Nine Waystones, one in each land. The old kings left them. Nobody remembers why.',
  r_tb: 'When a fight goes badly, old soldiers say: stop the clock. (Press Enter.)', r_hideout: 'Marta keeps her prisoners behind a barred gate. One of her lieutenants holds the key in a chest.',
  r_barrow: 'Steel does little against a wisp. Bring magic to the barrow, or a blessed blade.', r_fenn: 'Captain Fenn trains weapon Experts. Sorrel trains the quieter skills.',
  r_bracken: 'Old Bracken knows where the stone rings are. He says each grants a boon, once.', r_mix: 'Pour a red potion into a yellow one: orange, and proof against poison.',
  r_grotto: 'The smugglers’ captain was a marine. He fights like one.', r_sunken: 'The Drowned Hierophant cannot be cut. Fire and lightning, friend.',
  r_armor: 'Greta at Anchor & Mail will make you an Expert in any armor.', r_enchant: 'The Brine Lodge sells Enchant Item. A plain blade becomes a fortune.', r_bank: 'If the whole party falls, you wake in a temple with empty purses. Gold in a bank stays in the bank.',
  r_sewers: 'The sewer grate is south of the city wall.', r_masters: 'Masters want three things: a skill of eight, your order’s promotion, and a great deal of gold.',
  r_light: 'Light magic for Prelates and Magi only. The Sanctum is strict.', r_vault: 'Four seals, four lords. The vault door has four locks.', r_shrine: 'There are altars in the wilds, one to a land. Each gives a gift to those who kneel — once.',
  r_tomb: 'The Sand King’s tomb is trapped to the rafters. Take someone with sharp eyes.', r_sanctum: 'The Cinder Prophet wears a pendant that keeps him from burning.',
  r_tower: 'Magister Sethra’s spire stands in the east of the dunes.', r_farouk: 'Farouk can make a Master thief of anyone. He would prefer you called it something else.', r_idol: 'The Professor is certain there is gold under the broken columns to the south-east.',
  r_catacombs: 'Morwen’s priests curse with a touch. Carry Remove Curse or regret it.', r_den: 'Oozes shrug off steel. Burn them or freeze them.', r_nettle: 'Granny Nettle makes Masters of Spirit, Mind and Body.',
  r_undead: 'Turn Undead sends them running. Then you can pick them off.', r_tidewalk: 'A Tidewalk spell turns the whole fen into a road.',
  r_glacier: 'The rime goblins hate fire. So does their Jarl.', r_keep: 'The Frozen Keep’s gate is barred from within. One of the Black Guard carries the key.', r_bjorn: 'Ironwright Bjorn: Master of every armor.', r_ysra: 'Elder Ysra: Master of body and mind.', r_cold: 'A Frost Ward before the Rime Lich. Or a coffin after.',
  r_forge: 'The Forge Tyrant bathes in lava. Do not fight him on his own floor.', r_gate: 'Azgaroth’s gaze unmans the bravest. Clear Mind, and plenty of it.', r_dark: 'The Conclave teaches Dark magic. Bring gold and a promotion.', r_fireres: 'Fire Ward. Cast it twice.', r_gloam: 'South-west of here, nothing lives that should.',
  r_citadel: 'The Citadel is south. It will not open without the crown.', r_pale: 'The Pale Regent drains the magic from your veins. Strike fast.', r_crown: 'Crownwright Dorn in Highspire is the last of his line.',
};

const HIRELINGS = {
  scholar: { n: 'Scholar', d: 'The party earns 10% more experience.', fee: 300, row: 6, hue: 260 },
  factor: { n: 'Factor', d: 'Haggles for you: prices as if your Merchant skill were 4 higher.', fee: 300, row: 4, hue: 130 },
  surgeon: { n: 'Field Surgeon', d: 'Cures poison, disease and weakness every time you rest.', fee: 400, row: 2, hue: 0 },
  scout: { n: 'Scout', d: 'Sharp eyes: +4 Perception for spotting traps and finding loot.', fee: 300, row: 4, hue: 90 },
  armsmaster: { n: 'Armsmaster', d: 'Drills the party: +3 to hit for everyone.', fee: 500, row: 0, hue: 20 },
  cook: { n: 'Camp Cook', d: 'Resting eats 1 food instead of 2, and you wake Well Fed.', fee: 250, row: 2, hue: 40 },
  guide: { n: 'Guide', d: 'Knows the short roads: travel between regions and by coach takes half the time.', fee: 200, row: 4, hue: 40 },
  chaplain: { n: 'Chaplain', d: 'Prayers at dawn: +10 to every resistance.', fee: 500, row: 6, hue: 50 },
};

// where each rank of each skill is taught (shown in the Skills tab and in shops)
const TEACH_DIR = {};
(function () {
  const place = {}; for (const rid in REGIONS) { const r = REGIONS[rid]; for (const t of r.towns || []) for (const b of t.buildings) place[b] = t.name; for (const f of r.features || []) if (f.t === 'bld') place[f.id] = 'the wilds of ' + r.name; }
  const add = (t, who, where) => { if (!t) return; for (const sk of t.skills) { const d = TEACH_DIR[sk] || (TEACH_DIR[sk] = {}); (d[t.rank] || (d[t.rank] = [])).push(who + ' in ' + where); } };
  for (const id in BUILDINGS) { const b = BUILDINGS[id]; add(b.teach, b.name, place[id] || '?'); add(b.teach2, b.name, place[id] || '?'); for (const n of b.npcs || []) if (NPCS[n].teach) add(NPCS[n].teach, NPCS[n].name, place[id] || '?'); }
})();
function teachWhere(sk, rank) { const d = TEACH_DIR[sk]; return d && d[rank] ? d[rank].join('; ') : null; }
function teachersFor(list) { const seen = {}, out = []; for (const sk of list) for (const r of [2, 3]) { const w = teachWhere(sk, r); if (w && !seen[r + w]) { seen[r + w] = 1; out.push(MASTERY[r] + ': ' + w); } } return out.length ? 'Higher ranks \u2014 ' + out.join('. ') + '.' : ''; }
