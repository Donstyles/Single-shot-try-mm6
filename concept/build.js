// Builds the concept pages. Each page is the shared block engine (src/engine.js) with one map file set into it,
// under the shared style and its own text, with the ground tiles, the unit sprite and its tables embedded.
//   concept/castle.html  the first concept map      concept/grand.html  the grand castle
const fs = require('fs'), path = require('path'), d = __dirname, a = (...p) => path.join(d, '..', 'assets', ...p), src = f => fs.readFileSync(path.join(d, 'src', f), 'utf8');
for (const name of ['castle', 'grand']) {
  if (!fs.existsSync(path.join(d, 'src', 'map_' + name + '.js'))) continue;
  const page = src('page_' + name + '.html'), cut = page.indexOf('\n') + 1;   // the first line of a page file is its <title>
  const html = (page.slice(0, cut) + src('style.html') + page.slice(cut) + '<script>\n' + src('engine.js').replace('/*__MAP__*/', () => src('map_' + name + '.js')) + '\n</script>\n')
    .replace('__SPR__', () => fs.readFileSync(a('units', 'viking_f1.spr')).toString('base64'))
    .replace('__TABLES__', () => fs.readFileSync(a('units', 'type2.json'), 'utf8'))
    .replace('__TILES__', () => 'data:image/png;base64,' + fs.readFileSync(a('tiles32.png')).toString('base64'));
  fs.writeFileSync(path.join(d, name + '.html'), html); console.log('built concept/' + name + '.html', Math.round(html.length / 1024) + 'KB');
}
