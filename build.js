// Concatenates src/*.js + css + embedded assets into a single playable index.html,
// and writes the small files a phone needs to install it (manifest, offline cache).
const fs = require('fs');
const crypto = require('crypto');
const srcs = fs.readdirSync('src').filter(f => f.endsWith('.js')).sort();
const assets = {};
for (const f of fs.readdirSync('assets')) if (f.endsWith('.png'))
  assets[f.replace('.png', '')] = 'data:image/png;base64,' + fs.readFileSync('assets/' + f).toString('base64');
// Unit sprites: sheets in the 256-wide unit format, plus the frame and sequence tables of their type.
const units = { spr: {}, tables: {} };
if (fs.existsSync('assets/units')) for (const f of fs.readdirSync('assets/units')) {
  if (f.endsWith('.spr')) units.spr[f.replace('.spr', '')] = fs.readFileSync('assets/units/' + f).toString('base64');
  if (f.endsWith('.json')) units.tables[f.replace('.json', '')] = JSON.parse(fs.readFileSync('assets/units/' + f, 'utf8'));
}
const js = '(function(){\n"use strict";\nconst ASSET_DATA=' + JSON.stringify(assets) + ';\nconst UNIT_DATA=' + JSON.stringify(units) + ';\n' +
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

// Home-screen / fullscreen app metadata (standalone page only; the artifact fragment has no <head> of its own).
const touchIcon = fs.existsSync('icons/apple-touch-icon.png') ? 'data:image/png;base64,' + fs.readFileSync('icons/apple-touch-icon.png').toString('base64') : '';
const app =
  '<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">\n' +
  '<meta name="apple-mobile-web-app-capable" content="yes">\n' +
  '<meta name="mobile-web-app-capable" content="yes">\n' +
  '<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">\n' +
  '<meta name="apple-mobile-web-app-title" content="Embercrown">\n' +
  '<meta name="application-name" content="Embercrown">\n' +
  '<meta name="theme-color" content="#14121c">\n' +
  '<meta name="format-detection" content="telephone=no">\n' +
  '<link rel="manifest" href="manifest.webmanifest">\n' +
  '<link rel="apple-touch-icon" href="' + (touchIcon || 'icons/apple-touch-icon.png') + '">\n' +
  '<link rel="icon" type="image/png" href="icons/icon-192.png">\n';
const page = '<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n' + app + head +
  '</head>\n<body>\n' + body + '\n<script>\n' + js + '\n</script>\n</body>\n</html>\n';
fs.writeFileSync(OUT, page);

if (!process.env.OUT) {
  fs.writeFileSync('manifest.webmanifest', JSON.stringify({
    name: 'Embercrown', short_name: 'Embercrown', description: 'An isometric four-hero party role-playing game.',
    start_url: './index.html', scope: './', display: 'fullscreen', display_override: ['fullscreen', 'standalone'],
    orientation: 'landscape', background_color: '#14121c', theme_color: '#14121c',
    icons: [
      { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: 'icons/icon-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }, null, 2) + '\n');
  // Offline cache: fetch fresh when online, fall back to the cached copy when not.
  const ver = crypto.createHash('sha1').update(page).digest('hex').slice(0, 10);
  fs.writeFileSync('sw.js',
    "const CACHE = 'embercrown-" + ver + "';\n" +
    "const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];\n" +
    "self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).catch(() => {})); });\n" +
    "self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });\n" +
    "self.addEventListener('fetch', e => {\n" +
    "  if (e.request.method !== 'GET') return;\n" +
    "  e.respondWith(fetch(e.request).then(r => { if (r && r.ok && new URL(e.request.url).origin === location.origin) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('index.html'))));\n" +
    "});\n");
}
console.log('built', (frag.length / 1024 | 0) + 'KB', srcs.length + ' files');
