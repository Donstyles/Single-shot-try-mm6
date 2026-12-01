// Builds demo/viking.html from demo/viking_src.html by embedding the sprite file, the frame and sequence tables and the ground tiles.
// The sprite and its tables live in assets/units, where the game reads them too; the tables come from demo/tools/extract_tables.js.
const fs = require('fs'), path = require('path'), d = __dirname;
const b64 = f => fs.readFileSync(f).toString('base64');
const html = fs.readFileSync(path.join(d, 'viking_src.html'), 'utf8')
  .replace('__SPR__', () => b64(path.join(d, '..', 'assets', 'units', 'viking_f1.spr')))
  .replace('__TABLES__', () => fs.readFileSync(path.join(d, '..', 'assets', 'units', 'type2.json'), 'utf8'))
  .replace('__WTAB__', () => fs.readFileSync(path.join(d, '..', 'assets', 'units', 'wep2.json'), 'utf8'))
  .replace('__WEP__', () => process.env.WEP_SPR ? fs.readFileSync(process.env.WEP_SPR).subarray(0, 512 + 256 * 128).toString('base64') : '')   // the weapon sheet is game artwork: only embedded when a copy is supplied, never kept here
  .replace('__TILES__', () => 'data:image/png;base64,' + b64(path.join(d, '..', 'assets', 'tiles32.png')));
const out = process.env.OUT || path.join(d, 'viking.html'); fs.writeFileSync(out, html); console.log('built', out, Math.round(html.length / 1024) + 'KB');
