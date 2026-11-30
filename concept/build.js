// Builds concept/castle.html from concept/castle_src.html by embedding the ground tiles, the unit sprite and its tables.
const fs = require('fs'), path = require('path'), d = __dirname, a = (...p) => path.join(d, '..', 'assets', ...p);
const html = fs.readFileSync(path.join(d, 'castle_src.html'), 'utf8')
  .replace('__SPR__', () => fs.readFileSync(a('units', 'viking_f1.spr')).toString('base64'))
  .replace('__TABLES__', () => fs.readFileSync(a('units', 'type2.json'), 'utf8'))
  .replace('__TILES__', () => 'data:image/png;base64,' + fs.readFileSync(a('tiles32.png')).toString('base64'));
fs.writeFileSync(path.join(d, 'castle.html'), html); console.log('built concept/castle.html', Math.round(html.length / 1024) + 'KB');
