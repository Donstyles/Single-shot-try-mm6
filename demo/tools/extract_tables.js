// Reads the unit shape table (TYPE2.SHP) and a sequence table (TYPE1.SEQ) and writes demo/viking_tables.json:
// the frame definitions and the animation sequences the demo plays.
//
//   node demo/tools/extract_tables.js <TYPE2.SHP> <TYPE1.SEQ>
//
// The two input files are data tables of the unit-sheet format. They are not kept in this repository; copies ship with the
// open-source ShishiSpriteEditor (github.com/Glain/FFTPatcher, ShishiSpriteEditor/Resources). The layouts read here follow
// that editor and FFTae (github.com/mrgudenheim/FFTae):
//   SHP  u32 pointer to the submerged frame set, u16 index of the first frame cut from the lower half of the sheet,
//        a pointer table from 0x0C, frame data from 0x40A. A frame is a count byte (low 3 bits, plus one) and a flag byte,
//        then 4 bytes per piece: s8 x, s8 y, u16 = sheet column (5 bits, x8) | sheet row (5 bits, x8) | size index (4 bits)
//        | mirror x | mirror y. Pieces are stored front to back.
//   SEQ  u32 offsets from byte 4, sequence data from 0x406. Two bytes per step: frame, delay in 1/59 s. A first byte of
//        0xFF marks a command, followed by its parameters.
const fs = require('fs'), path = require('path');
const SIZES = [[8,8],[16,8],[16,16],[16,24],[24,8],[24,16],[24,24],[32,8],[32,16],[32,24],[32,32],[32,40],[48,16],[40,32],[48,48],[56,56]];
// parameter counts of the 0xFF commands, 0xBE upward
const PARAMS = { 0xc0:1,0xc1:2,0xc4:2,0xc6:1,0xc7:2,0xc8:2,0xc9:2,0xca:2,0xd3:1,0xd4:1,0xd6:1,0xd7:1,0xd8:1,0xd9:2,0xdb:1,0xdd:1,0xe2:1,0xe3:1,0xe4:1,0xe5:1,0xe6:1,0xe7:2,0xe8:2,0xe9:1,0xea:2,0xed:1,0xee:1,0xef:1,0xf0:1,0xf1:2,0xf2:2,0xf3:1,0xf4:1,0xf5:1,0xf6:1,0xf7:3,0xf8:2,0xfa:3,0xfb:2,0xfc:2,0xfd:1 };

function parseSHP(b) {
  const lower = b.readUInt16LE(4), frames = [];
  const ptrs = [0]; for (let i = 0; ; i++) { const a = b.readUInt32LE(0x0C + 4 * i); if (!a) break; ptrs.push(a); }
  ptrs.forEach((ptr, idx) => {
    const o = 0x40A + ptr, n = 1 + (b[o] & 7), yOff = idx >= lower ? 256 : 0, tiles = [];
    for (let i = 0; i < n; i++) {
      const p = o + 2 + i * 4, fl = b.readUInt16LE(p + 2), [w, h] = SIZES[(fl >> 10) & 15];
      tiles.push([(fl & 31) * 8, ((fl >> 5) & 31) * 8 + yOff, w, h, b.readInt8(p), b.readInt8(p + 1), (fl & 0x4000 ? 1 : 0) | (fl & 0x8000 ? 2 : 0)]);
    }
    frames.push(tiles.reverse()); // back to front, the order they are drawn
  });
  return { lower, frames };
}
function parseSEQ(b) {
  const offs = []; for (let i = 0; i < 0x100; i++) { const o = b.readUInt32LE(4 + i * 4); if (o === 0xFFFFFFFF) break; offs.push(o); }
  return offs.map((off, i) => {
    const a = 0x406 + off, e = i + 1 < offs.length ? 0x406 + offs[i + 1] : b.length, ops = [];
    for (let p = a; p < e - 1;) {
      if (b[p] !== 0xFF) { ops.push({ f: b[p], d: b[p + 1] }); p += 2; }
      else { const c = b[p + 1], n = PARAMS[c] || 0; ops.push({ op: c, a: [...b.subarray(p + 2, p + 2 + n)].map(v => v << 24 >> 24) }); p += 2 + n; }
    }
    return ops;
  });
}
// The sequence file is numbered for the TYPE1 shape table. TYPE2's table matches it frame for frame up to 54, and its
// frames 60-65 are TYPE1's 68-73. Everything else is numbered differently, so sequences that use it are left out.
const mapFrame = f => f < 55 ? f : (f >= 68 && f <= 73) ? f - 8 : null;
const MOVES = { 0xcb: [0, -2], 0xcc: [0, -1], 0xcd: [2, 0], 0xce: [1, 0], 0xcf: [0, 2], 0xd0: [0, 1], 0xd1: [-2, 0], 0xd2: [-1, 0] }; // x for a figure facing left
function compile(ops) {
  const out = [];
  for (const o of ops) {
    if (o.op === undefined) { const f = mapFrame(o.f); if (f === null) return null; out.push([f, o.d]); }
    else if (MOVES[o.op]) out.push(['m', ...MOVES[o.op]]);
    else if (o.op === 0xee) out.push(['m', -o.a[0], 0]);        // forward (+) or back along the facing
    else if (o.op === 0xef) out.push(['m', 0, o.a[0]]);         // down (+) or up
    else if (o.op === 0xf0) out.push(['m', o.a[0], 0]);         // sideways
    else if (o.op === 0xd5) out.push(['loop']);
    else if (o.op === 0xff || o.op === 0xfe) out.push(['end']);
    // everything else (sound, weapon, item and distortion commands) has no part in this demo
  }
  return out.some(o => typeof o[0] === 'number') ? out : null;
}
// [key, label, front sequence id]; the back view is always the next id
const WANT = [['walk', 'Walk', 6], ['walkFast', 'Walk, hasted', 8], ['walkSlow', 'Walk, slowed', 10], ['float', 'Float', 18], ['spin', 'Spin', 42], ['critical', 'Critical', 44], ['defend', 'Defend', 46],
  ['evade', 'Evade', 48], ['hurt', 'Taking damage', 50], ['down', 'Knocked out', 52], ['jumpUp', 'Jump up', 56], ['jumpDown', 'Jump down', 58], ['highJump', 'High jump', 60], ['land', 'Landing', 64], ['charge', 'Charging', 68],
  ['frozen', 'Frozen', 70], ['sleep', 'Sleep', 72], ['confused', 'Confused', 74], ['sing', 'Singing', 80], ['dance', 'Dancing', 82], ['pickup', 'Pick up', 102], ['death', 'Death', 104], ['revive', 'Revive', 106],
  ['shake', 'Shaken', 112], ['teleport', 'Teleport', 120], ['armsUp', 'Two arms up', 202], ['collapse', 'Fall to critical', 218], ['danceEnd', 'Dance finish', 222], ['steal', 'Steal', 226]];
if (require.main === module) {
  const [shpPath, seqPath] = process.argv.slice(2);
  if (!shpPath || !seqPath) { console.error('usage: node extract_tables.js <TYPE2.SHP> <TYPE1.SEQ>'); process.exit(1); }
  const shp = parseSHP(fs.readFileSync(shpPath)), seq = parseSEQ(fs.readFileSync(seqPath)), seqs = {};
  for (const [key, label, id] of WANT) {
    const f = compile(seq[id]), b = compile(seq[id + 1]);
    if (!f || !b) { console.warn('skipped', key, id); continue; }
    seqs[key] = { label, id, f, b };
  }
  const out = { lower: shp.lower, frames: shp.frames, seqs };
  const file = path.join(__dirname, '..', 'viking_tables.json');
  fs.writeFileSync(file, JSON.stringify(out)); console.log('wrote', file, shp.frames.length, 'frames,', Object.keys(seqs).length, 'sequences,', fs.statSync(file).size, 'bytes');
}
module.exports = { parseSHP, parseSEQ, compile };
