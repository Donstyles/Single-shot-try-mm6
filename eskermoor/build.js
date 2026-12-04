// Builds eskermoor/index.html: chapter 1 of the game, on the block engine and the grand castle map of the concept pages.
// The page is its own markup (src/page.html), then one script: concept/src/engine.js with the map and the game set into it.
//   WEP_SPR=<path to a weapon sheet>  embeds the weapon pictures for a private build; they are game artwork and are never kept here.
//   OUT=<path>                        writes the page somewhere else.
//   FRAGMENT=1                        writes the page without its document wrapper.
const fs = require('fs'), path = require('path'), d = __dirname, root = path.join(d, '..');
const read = (...p) => fs.readFileSync(path.join(root, ...p), 'utf8'), b64 = (...p) => fs.readFileSync(path.join(root, ...p)).toString('base64');
const game = read('eskermoor', 'src', 'game.js')
  .replace('__WTAB__', () => read('assets', 'units', 'wep2.json'))
  .replace('__WEP__', () => process.env.WEP_SPR ? fs.readFileSync(process.env.WEP_SPR).subarray(0, 512 + 256 * 128).toString('base64') : '');
const script = read('concept', 'src', 'engine.js').replace('/*__MAP__*/', () => read('concept', 'src', 'map_grand.js')).replace('/*__GAME__*/', () => game)
  .replace('__SPR__', () => b64('assets', 'units', 'viking_f1.spr')).replace('__TABLES__', () => read('assets', 'units', 'type2.json')).replace('__TILES__', () => 'data:image/png;base64,' + b64('assets', 'tiles32.png'));
const body = read('eskermoor', 'src', 'page.html') + '<script>\n' + script + '\n</script>\n';
// index.html is a whole document, so it can be opened straight from a web server; FRAGMENT=1 leaves the wrapper off for a host that adds its own.
const html = process.env.FRAGMENT ? body : '<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n</head>\n<body style="margin:0">\n' + body + '</body>\n</html>\n';
const out = process.env.OUT || path.join(d, 'index.html'); fs.writeFileSync(out, html); console.log('built', out, Math.round(html.length / 1024) + 'KB', process.env.WEP_SPR ? 'with weapon pictures' : 'without weapon pictures');
