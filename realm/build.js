// Builds realm/index.html: the full game on the block world.
//   world.js is the block world (made from concept/src/engine.js by tools/mkworld.py); the files of src/maps are set inside it,
//   so a map's builder can write straight into the grid. The other files of src follow in name order.
//   OUT=<path> writes the page somewhere else; FRAGMENT=1 leaves the document wrapper off.
const fs = require('fs'), path = require('path'), d = __dirname, root = path.join(d, '..');
const read = (...p) => fs.readFileSync(path.join(root, ...p), 'utf8'), b64 = (...p) => fs.readFileSync(path.join(root, ...p)).toString('base64');
const mapDir = path.join(d, 'src', 'maps');
const maps = fs.readdirSync(mapDir).filter(f => f.endsWith('.js')).sort().map(f => '// ---- maps/' + f + '\n' + fs.readFileSync(path.join(mapDir, f), 'utf8')).join('\n')
  // the grand castle of the concept pages, as one of the game's maps
  + '\nMAPS.castle = (() => {\n' + read('concept', 'src', 'map_grand.js') + '\nMAP.build = buildMap; return MAP; })();\n';
const world = read('realm', 'src', 'world.js').replace('/*__MAPS__*/', () => maps)
  .replace('__SPR__', () => b64('assets', 'units', 'viking_f1.spr')).replace('__TABLES__', () => read('assets', 'units', 'type2.json')).replace('__TILES__', () => 'data:image/png;base64,' + b64('assets', 'tiles32.png'));
const srcs = fs.readdirSync(path.join(d, 'src')).filter(f => f.endsWith('.js') && f !== 'world.js').sort();
const script = '(() => {\n"use strict";\n' + world + '\n' + srcs.map(f => '// ---- ' + f + '\n' + read('realm', 'src', f)).join('\n') + '\n})();';
const body = read('realm', 'src', 'page.html') + '<script>\n' + script + '\n</script>\n';
const html = process.env.FRAGMENT ? body : '<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n<meta name="theme-color" content="#07080c">\n'
  + '<style>:root { padding: env(safe-area-inset-top, 0px) 0 env(safe-area-inset-bottom, 0px); background: #07080c; }</style>\n</head>\n<body>\n' + body + '</body>\n</html>\n';
const out = process.env.OUT || path.join(d, 'index.html'); fs.writeFileSync(out, html); console.log('built', out, Math.round(html.length / 1024) + 'KB');
