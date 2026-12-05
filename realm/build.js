// Builds realm/index.html: the full game on the block world.
//   world.js is the block world (made from concept/src/engine.js by tools/mkworld.py). The files of realm/src/maps are set
//   inside it, so a map's builder can write straight into the grid.
//   The game's own files are the files of src/ (data, rules, windows, sound), with every file of realm/src taking the place
//   of the file of the same name there, and the rest of realm/src added, all in name order.
//   OUT=<path> writes the page somewhere else; FRAGMENT=1 leaves the document wrapper off.
const fs = require('fs'), path = require('path'), d = __dirname, root = path.join(d, '..');
const read = (...p) => fs.readFileSync(path.join(root, ...p), 'utf8'), b64 = (...p) => fs.readFileSync(path.join(root, ...p)).toString('base64');
const ls = (dir, end) => fs.readdirSync(path.join(root, dir)).filter(f => f.endsWith(end)).sort();
const maps = ls('realm/src/maps', '.js').map(f => '// ---- maps/' + f + '\n' + read('realm', 'src', 'maps', f)).join('\n');
const world = read('realm', 'src', 'world.js').replace('/*__MAPS__*/', () => maps)
  .replace('__SPR__', () => b64('assets', 'units', 'viking_f1.spr')).replace('__TABLES__', () => read('assets', 'units', 'type2.json')).replace('__TILES__', () => 'data:image/png;base64,' + b64('assets', 'tiles32.png'));
const assets = {};
for (const f of ls('assets', '.png')) assets[f.replace('.png', '')] = 'data:image/png;base64,' + b64('assets', f);
const units = { spr: {}, tables: {} };
for (const f of fs.readdirSync(path.join(root, 'assets', 'units'))) {
  if (f.endsWith('.spr')) units.spr[f.replace('.spr', '')] = b64('assets', 'units', f);
  if (f.endsWith('.json')) units.tables[f.replace('.json', '')] = JSON.parse(read('assets', 'units', f));
}
const mine = ls('realm/src', '.js').filter(f => f !== 'world.js'), names = [...new Set([...ls('src', '.js'), ...mine])].sort();
const files = names.map(f => '// ---- ' + f + (mine.includes(f) ? ' (realm)' : '') + '\n' + (mine.includes(f) ? read('realm', 'src', f) : read('src', f))).join('\n');
const js = '(function(){\n"use strict";\nconst ASSET_DATA=' + JSON.stringify(assets) + ';\nconst UNIT_DATA=' + JSON.stringify(units) + ';\n' + world + '\n' + files + '\n})();';
const css = read('src', 'style.css').split('#world').join('#stage') + (fs.existsSync(path.join(d, 'src', 'style.css')) ? '\n' + read('realm', 'src', 'style.css') : '');
const body = read('src', 'body.html').replace('<canvas id="world">', '<canvas id="stage">');
const head = '<title>Embercrown</title>\n<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Jersey+15&family=Pixelify+Sans:wght@700&family=VT323&display=swap">\n<style>\n' + css + '\n</style>\n';
const frag = head + body + '\n<script>\n' + js + '\n</script>\n';
const app = '<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">\n<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="mobile-web-app-capable" content="yes">\n'
  + '<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">\n<meta name="apple-mobile-web-app-title" content="Embercrown">\n<meta name="theme-color" content="#14121c">\n<meta name="format-detection" content="telephone=no">\n';
const html = process.env.FRAGMENT ? frag : '<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n' + app + head + '</head>\n<body>\n' + body + '\n<script>\n' + js + '\n</script>\n</body>\n</html>\n';
const out = process.env.OUT || path.join(d, 'index.html'); fs.writeFileSync(out, html); console.log('built', out, Math.round(html.length / 1024) + 'KB');
