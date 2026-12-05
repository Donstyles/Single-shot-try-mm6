# Embercrown

An original isometric party role-playing game in the tradition of late-90s open-world RPGs: four heroes, a
free-roaming realm, towns full of trainers and shops, and dungeons you can enter in almost any order.

**Play it:** open `index.html` in a browser. Everything (code, art, audio) is in that one file; no server or
install needed. Saves are kept in the browser's local storage.

## The realm in blocks (the full game)

`realm/index.html` is the whole of Embercrown rebuilt on the block world, at the characters' own scale: a tile is
about a pace, a storey is several blocks high, and houses, walls, cliffs and dungeon halls are built from blocks
the party walks among and under. It is one file and plays from disk or from a web server
(with GitHub Pages: `/realm/`). `node realm/build.js` writes it.

- **Nine regions, each 208 tiles square**, with nine towns, 98 buildings to enter and 62 people to speak with.
  Travel is free: walk off the edge of a region into the next, or take a coach or a ship on the day it leaves.
- **Nineteen dungeons, twenty-nine levels.** Eight dungeons go down two or three levels by stairs. Inside are
  doors, locked doors (a key, or the Disarm Trap skill), hidden doors found by Perception, levers that raise
  gates elsewhere, teleporter stones, sealed vaults reached only by a stone, traps, pedestals that ward the
  party, and the dungeon's master on its deepest level.
- **A party of four from six classes**, each with two promotions earned by quests; 28 skills with Normal, Expert
  and Master ranks, taught by named teachers who ask for skill, rank and gold.
- **99 spells in nine schools**, eleven to a school: bolts, bursts, rains of fire, wards, cures, flight over water
  and heights, walking on fire, an unseen passage, marks to return to, a far hand for levers and chests, a
  sense for hidden doors, charm, shrinking, raising the dead. A spell costs less to a caster above its rank.
- **Real-time combat with a turn-based switch** and a turn-order bar; ranged and melee, recovery times, conditions
  (poison, disease, sleep, fear, paralysis, stone, drunk, insane, dead, eradicated), monster resistances.
- **Towns with every service**: smiths, armourers, magic and general shops with stock that changes weekly,
  identification and repair, guilds that ask for membership, temples, training yards with level caps, taverns
  (food, a room, ale, rumours, hirelings), banks with interest, stables and docks with timetables, town halls
  with bounties and fines. Houses keep hours and are shut at night.
- **Standing.** Deeds raise or lower the party's name; prices and temple healing follow it. Stealing can be
  tried in shops. The notorious are stopped by the town watch, and townsfolk will not speak with them.
- **The world keeps time**: day and night, months, shrines that give their blessing in their own month, wells
  with different waters, food and rest, camps that may be attacked in the night, monsters that return.
- Sixteen equipment places (six rings), wands, artifacts, potions brewed from herbs, a journal with quests,
  notes written on the map, honours and a score.
- **34 quests**: the main story in six acts, twelve promotion quests and side quests.

**Length.** A scripted player that walks, fights, shops, trains and talks through the game's own windows, and
never changes the game's state by hand, finished the story in 8 hours 35 minutes of play (6 hours walking and
fighting, the rest reading and in windows): all nineteen dungeons, 26 quests, 12 defeats, the party at level 40.
Five hours in, it had cleared sixteen dungeons and stood at level 34. It plays bluntly: no wards, no potions, no
turn-based fighting, few side quests and no exploring, so its time is a rough measure and not a promise.

## What is in it

- **A party of four** built from six classes (Knight, Paladin, Ranger, Cleric, Sorcerer, Druid), each with two
  promotion ranks earned through quests.
- **28 skills** with Normal / Expert / Master ranks taught by people scattered across the realm.
- **72 spells** in nine schools (Fire, Air, Water, Earth, Spirit, Mind, Body, Light, Dark).
- **Real-time combat with a turn-based switch** (`Enter`): in turn-based mode time only moves when you act.
- **Nine regions** (meadow, forest, coast, capital, desert, swamp, tundra, volcanic waste, shadowland), eight
  settlements, **nineteen dungeons**, 70+ kinds of monster and eighteen bosses.
- **Towns** with weaponsmiths, armourers, alchemists, general stores, guilds of magic, temples, training yards,
  taverns, banks, stables and docks, town halls with monthly bounties.
- **32 quests**: a main story in six acts, twelve promotion quests and side quests.
- **Greenhollow, the first region, at four times the width of the others**: a river runs from the northern hills
  to a bay in the south, and Millhaven is spread along both banks with four bridges, lanes to every door, farms,
  goblin camps, ruins and an island cache. Walking from the village to the edge of the map takes over half a
  minute; crossing it takes more than one. The view is fixed and cannot be zoomed.
  The land is cut into level benches four steps apart with sheer earth walls between them: mountains in the
  north with the goblin warren twenty-three levels above the village, a river gorge crossed by a high bridge,
  and Millhaven stepped up both sides of its valley. Roads and footpaths ramp between the levels.
- **The Bell Stair**: a mountain climbed by causeways one pace wide, with flights of steps, plank spans over
  open air and a summit about a thousand pixels above the door. Height fades into haze above and below, archers
  loose down from higher ledges, and a strong blow at the edge sends a foe over it. "Climb the Bell Stair" on
  the title screen starts a seasoned company at its door.
- Enchanted and unidentified loot, sixteen artifacts, potion brewing and mixing, traps and locked gates,
  waystones, altars, tavern hirelings, a bestiary, day and night, food and rest, monster respawn, three save
  slots plus autosave.

## Controls

| | |
|---|---|
| Move | click the ground, or `W` `A` `S` `D` / arrow keys |
| Attack | `Space` or `F` (hold), or click a monster |
| Quick spell / spellbook | `Q` / `C` |
| Turn-based on/off | `Enter` (`P` passes the turn) |
| Select hero / open sheet | `1`–`4`, then `I` or click the portrait again |
| Use what is next to you | `E`, or walk into it |
| Inventory, journal, map, rest | `I`, `J`, `M`, `R` |
| Next target, inspect a monster | `Tab`, right-click |
| Menu | `Esc` |

## Phones and tablets

The game detects touch and switches to a thumb layout: a movement stick bottom-left, an action pad bottom-right
(Attack, Quick, Cast, Use, Target, Turns), the party between them. Tap the ground to walk, tap a door, person or
monster to use or attack it, hold **Attack** to keep fighting, long-press a monster to inspect it or anything
else for its description. The view is fixed; there is no zoom.

- **Always landscape:** a phone or tablet held upright (or with rotation lock on) still gets the landscape
  game: the whole screen is turned a quarter turn and touches are mapped to match, so you just hold the device
  sideways with its top to the left.
- **iPhone, landscape, from the home screen:** serve this folder over https (GitHub Pages works), open it in
  Safari, then Share -> Add to Home Screen. Launched from the icon it runs without browser bars; the HUD keeps
  clear of the notch and the home indicator.
- **Android, fullscreen:** tap **Fullscreen** on the title screen (starting or continuing a game also enters
  fullscreen and asks for landscape), or install it from Chrome's menu, which uses `manifest.webmanifest`
  (fullscreen, landscape).
- `sw.js` caches the game so an installed copy plays offline. `icons/` holds the home-screen icons.

Opening `index.html` straight from disk still works; only the install and offline features need a web server.

## Art

- **Terrain and animals:** the world is built from the
  [32 x 32 Pixel Isometric Tiles](https://scrabling.itch.io/pixel-isometric-tiles) pack by **scrabling**
  (115 terrain tiles, plus the wolf, stag, boar and badger). Buildings, dungeon walls and bridges are assembled
  from the pack's stone, plank and ice blocks; sand, snow, lava, mire and coloured roofs are recoloured copies
  made at load. `tools/pack_assets.py` packs the downloaded pack into `assets/tiles32.png` and
  `assets/critters.png`.
- **The party on the map** is one fully animated unit sprite, “Viking F-1” by **LIJJ** (from the ffhacktics.com
  sprite community), in the unit-sheet format of Final Fantasy Tactics: `assets/units/viking_f1.spr`. Each frame is
  assembled from the sheet by the format’s shape table and animated by its sequence table
  (`assets/units/type2.json`, made by `demo/tools/extract_tables.js` from the game’s `TYPE2.SHP` and `TYPE3.SEQ`,
  which are not kept here). The four heroes wear four of the sprite’s palettes. They walk, strike by weapon and by
  the height of the target, draw a bow, cast, flinch, kneel when badly hurt and fall. `src/09a_units.js` holds the
  loader and player; `demo/viking.html` is a workbench that shows every frame and sequence. This sprite is another
  artist’s work and needs their permission before any public release.
- **Townsfolk, other monsters, portraits and the interface** come from the sprite sheets in `assets/`
  (`chars.png`, `charso.png`, `ui.png`, `marks.png`), drawn at double size to match the larger tiles. Extra
  monsters are palette variants generated at load; small item and prop sprites the sheets do not cover are
  drawn from pixel maps in `src/01_assets.js`.

## Block concept

`concept/castle.html` is a proof of concept for the next look of the world: one map built from stacked half-height
blocks instead of one height per tile, so walls can have full-height doorways, passages inside them, recessed
balconies, wall-walks behind battlements, overhangs and clefts. It has a castle with towers, a gatehouse, a keep, two
three-storey ranges of stacked rooms with galleries and stairs, and a gallery in a wall; timber houses; a quarter of flat-roofed desert houses; and a cliff. Eight colour
sets (meadow, autumn, snow, swamp, sandstone, desert, cavern, lava) recolour the same blocks, and trees, palms, cacti
are assembled from the pack's bushes. The view turns in quarter turns, and rooms are cut open along the line of
sight when the character is inside. The game itself still uses the height field.

`concept/grand.html` is a second map on the same engine: a castle at the character's own scale, about 130 tiles
square, where a tile is roughly a metre and a storey is eight cells. It has a moated outer curtain with corner
towers, bastions and a gatehouse, a raised inner ward with its own wall, a keep of five storeys over a dungeon, a
great hall over an undercroft, kitchens, a chapel, barracks and stables, with spiral and straight stairs joining
every floor.

Both pages are built by `node concept/build.js` from `concept/src`: `engine.js` is the shared block engine,
`map_castle.js` and `map_grand.js` are the two maps, and `page_*.html` hold each page's text. The engine draws only
the blocks on screen and skips any block that another hides on the view line, which is what lets the large map run.

## Eskermoor, chapter 1

`eskermoor/index.html` is the first chapter of a new game on the block engine and the grand castle: "The Night Bell".
Ylva arrives at the castle of Eskermoor at dusk, is tried in the training yard, swears the oath of the shield-sisters
in the great hall, and is woken that night by the gate bell. It has eight scenes, a sparring bout and two fights.

- Walking: tap or click the ground, or use the arrow keys; a gold marker and a "Walk there" button lead to the next
  place. The view turns in quarter turns and can be drawn back to show more.
- Fighting is in real time: everyone moves and strikes at once. Tap an opponent, or press the space bar for the
  nearest, and Ylva closes with her and strikes for as long as she stands; tap the ground to move away. Her
  sisters choose for themselves. After each blow a fighter must recover before the next, and a heavier arm recovers
  more slowly. A blow to the flank does a fifth more harm, one from behind half as much again, and so does one from
  three steps or more above. A shield may turn a blow from the front. Sword and axe reach one tile, the spear two
  in a line, the bow one to seven with a clear line.
- The picture fills the window, with the controls laid over it; a button takes the whole screen where the browser
  allows it, and the page can be put on a phone's home screen.
- The sounds (the gate bell, blows, a turned blow, arrows, footsteps) are made in the page with Web Audio from tones
  and noise. There are no sound files and no music.
- Every figure is the one unit sprite, `assets/units/viking_f1.spr`, with its five palettes and three more made by
  changing its two cloth colours. The attack, hurt, block and fall animations are the sprite's own sequences.
- Evening and night are two colour sets of the engine; rooms deep indoors are lit warm. At night the game bars the
  inner gate and lights braziers by changing blocks of the map in place.
- Progress is kept in the browser at the start of each scene.

`node eskermoor/build.js` writes the page from `eskermoor/src` (`page.html`, `game.js`), `concept/src/engine.js`
and `concept/src/map_grand.js`. The game is set into the engine's own closure and works through its `EXT` hooks:
more units, its own unit drawing, taps, the tick, tints on floor tiles and what is drawn over the scene. The weapon
pictures come from `assets/units/wep.spr`, the weapon sheet of Final Fantasy Tactics (Square), which is that game's
own artwork and not free art; `WEP_SPR=none node eskermoor/build.js` builds without it and the swings then play
empty-handed.

## Building

```bash
node build.js
```

`build.js` concatenates `src/*.js` and `src/style.css`, embeds the PNGs, and writes `index.html` (standalone),
`dist/artifact.html` (page fragment), `manifest.webmanifest` and `sw.js`. There are no dependencies.

## Tests

The scripts in `test/` drive the built page in headless Chromium (they need Playwright):

- `stair.js` — starts the Bell Stair company from the title screen and walks in.
- `suite.js` — generates every region and dungeon and checks that every door, gate, chest, quest object and
  boss is reachable, plus data cross-references.
- `crawl.js` — opens every building, tab, dialogue and window, completes every quest, casts every spell,
  round-trips a save.
- `flow.js` — travel, dungeon entry and exit, chests, defeat, training, save and continue, turn-based pause.
- `story.js` — plays the whole main quest and all twelve promotions through the real dialogue, chest and
  quest code.
- `regress.js` — the hard bugs found in playtesting (monster missiles landing, turn-based mid-fight, gates
  blocking sight, double-click equip, click-to-travel).
- `mobile.js`, `mobile2.js` — emulated iPhone and Android phones (with simulated notch insets) and a tablet:
  HUD overlap, windows fitting, stick, taps and holding Attack.
- `mouse.js` — click-driven play: buildings, people, fountains, herbs, inspecting and attacking.
- `bot.js <map> <level>` — an auto-player that clears a dungeon or region, used for balance.

## Source layout

| File | Purpose |
|---|---|
| `00_util` – `02_world` | helpers, sprite slicing and recolouring, map grid, pathfinding, line of sight |
| `03` – `08` | rules data: classes, skills, items, spells, monsters, world, NPCs and quests |
| `10_mapgen` | seeded terrain, towns, roads and dungeon generation |
| `11_party` – `13_combat` | character rules, game state, movement, monster AI, spells |
| `14_render` | isometric renderer, lighting, minimap |
| `15` – `18` | HUD, windows, towns, title and party creation |
| `19` – `21` | audio, saves, input and main loop |
| `22_touch` | touch stick and action pad, tap / long-press / pinch, fullscreen, home-screen app behaviour |
