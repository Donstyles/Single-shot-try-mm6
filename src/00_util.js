// ===== Utilities =====
let IS_TOUCH = false; // set by 22_touch.js when the device is driven by fingers
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const sign = v => v > 0 ? 1 : v < 0 ? -1 : 0;
function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function hash2(x, y, seed) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const rnd = n => Math.floor(Math.random() * n);
const rndr = (a, b) => a + rnd(b - a + 1);
const roll = (n, s) => { let t = 0; for (let i = 0; i < n; i++) t += 1 + rnd(s); return t; };
const pick = a => a[rnd(a.length)];
const chance = p => Math.random() * 100 < p;
function shuffle(a, r) { r = r || Math.random; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
// smooth value noise
function vnoise(x, y, seed) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi, seed), b = hash2(xi + 1, yi, seed), c = hash2(xi, yi + 1, seed), d = hash2(xi + 1, yi + 1, seed);
  return lerp(lerp(a, b, u), lerp(c, d, u), v);
}
function fbm(x, y, seed, oct) {
  let t = 0, amp = 1, f = 1, n = 0;
  for (let i = 0; i < (oct || 3); i++) { t += vnoise(x * f, y * f, seed + i * 17) * amp; n += amp; amp *= 0.5; f *= 2; }
  return t / n;
}
const cheb = (x0, y0, x1, y1) => Math.max(Math.abs(x0 - x1), Math.abs(y0 - y1));
const dist = (x0, y0, x1, y1) => Math.hypot(x0 - x1, y0 - y1);
const $ = id => document.getElementById(id);
function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const fmt = n => Math.floor(n).toLocaleString('en-US');
function dice(d) { return roll(d[0], d[1]) + (d[2] || 0); }
function diceStr(d) { return d[0] + 'd' + d[1] + (d[2] ? (d[2] > 0 ? '+' : '') + d[2] : ''); }
function diceAvg(d) { return d[0] * (d[1] + 1) / 2 + (d[2] || 0); }
// 8 directions (grid). index: 0 +x, 1 +y, 2 -x, 3 -y, diagonals after
const DIRS8 = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [-1, -1], [1, -1]];
// base64 bit packing for explored maps
function packBits(u8) {
  let s = ''; const n = u8.length;
  for (let i = 0; i < n; i += 6) {
    let v = 0; for (let j = 0; j < 6; j++) if (i + j < n && u8[i + j]) v |= 1 << j;
    s += String.fromCharCode(48 + v);
  }
  // run-length compress
  return s.replace(/(.)\1{3,}/g, (m, c) => '~' + c + m.length + ';');
}
function unpackBits(s, u8) {
  s = s.replace(/~(.)(\d+);/g, (m, c, n) => c.repeat(+n));
  const n = u8.length;
  for (let i = 0; i < n; i++) { const ch = s.charCodeAt((i / 6) | 0) - 48; u8[i] = (ch >> (i % 6)) & 1; }
}
