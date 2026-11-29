// Concatenates src/*.js + css + embedded assets into a single playable index.html
const fs = require('fs');
const srcs = fs.readdirSync('src').filter(f => f.endsWith('.js')).sort();
const assets = {};
for (const f of fs.readdirSync('assets')) if (f.endsWith('.png'))
  assets[f.replace('.png', '')] = 'data:image/png;base64,' + fs.readFileSync('assets/' + f).toString('base64');
const js = '(function(){\n"use strict";\nconst ASSET_DATA=' + JSON.stringify(assets) + ';\n' +
  srcs.map(f => '// ---- ' + f + '\n' + fs.readFileSync('src/' + f, 'utf8')).join('\n') + '\n})();';
const css = fs.readFileSync('src/style.css', 'utf8');
const body = fs.readFileSync('src/body.html', 'utf8');
const head = '<title>Embercrown</title>\n' +
  '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Jersey+15&family=Pixelify+Sans:wght@700&family=VT323&display=swap">\n' +
  '<style>\n' + css + '\n</style>\n';
const frag = head + body + '\n<script>\n' + js + '\n</script>\n';
if (!fs.existsSync('dist')) fs.mkdirSync('dist');
const OUT = process.env.OUT || 'index.html';
if (!process.env.OUT || process.env.ARTIFACT) fs.writeFileSync('dist/artifact.html', frag);
fs.writeFileSync(OUT, '<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n' +
  '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n' + head +
  '</head>\n<body>\n' + body + '\n<script>\n' + js + '\n</script>\n</body>\n</html>\n');
console.log('built', (frag.length / 1024 | 0) + 'KB', srcs.length + ' files');
