// Builds demo/viking.html from demo/viking_src.html by embedding the two images it uses.
const fs = require('fs'), path = require('path'), d = __dirname;
const uri = f => 'data:image/png;base64,' + fs.readFileSync(f).toString('base64');
const html = fs.readFileSync(path.join(d, 'viking_src.html'), 'utf8').replace('__VIKING__', uri(path.join(d, 'viking_sheet.png'))).replace('__TILES__', uri(path.join(d, '..', 'assets', 'tiles32.png')));
fs.writeFileSync(path.join(d, 'viking.html'), html); console.log('built demo/viking.html', Math.round(html.length / 1024) + 'KB');
