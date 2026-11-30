// Builds demo/viking.html from demo/viking_src.html by embedding the sprite file, the frame and sequence tables and the ground tiles.
// The sprite and its tables live in assets/units, where the game reads them too; the tables come from demo/tools/extract_tables.js.
const fs = require('fs'), path = require('path'), d = __dirname;
const b64 = f => fs.readFileSync(f).toString('base64');
const html = fs.readFileSync(path.join(d, 'viking_src.html'), 'utf8')
  .replace('__SPR__', () => b64(path.join(d, '..', 'assets', 'units', 'viking_f1.spr')))
  .replace('__TABLES__', () => fs.readFileSync(path.join(d, '..', 'assets', 'units', 'type2.json'), 'utf8'))
  .replace('__TILES__', () => 'data:image/png;base64,' + b64(path.join(d, '..', 'assets', 'tiles32.png')));
fs.writeFileSync(path.join(d, 'viking.html'), html); console.log('built demo/viking.html', Math.round(html.length / 1024) + 'KB');
