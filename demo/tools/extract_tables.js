// Reads the unit shape table (TYPE2.SHP) and its sequence table (TYPE3.SEQ) and writes assets/units/type2.json:
// the frame definitions and the animation sequences that the game and the sprite demo play.
//
//   node demo/tools/extract_tables.js <TYPE2.SHP> <TYPE3.SEQ> [<WEP2.SHP> <WEP2.SEQ>]
//
// With the two weapon tables it also writes assets/units/wep2.json: the weapon frames (one piece each, with the angle it is
// turned through about the point where the unit stands) and the weapon sequences that the unit's attacks start.
//
// The two input files are data tables from the BATTLE folder of the game disc. They are not kept in this repository.
// TYPE2 sprites take their shapes from TYPE2.SHP and their sequences from TYPE3.SEQ (TYPE2.SEQ is not used by the game).
// The layouts read here follow ShishiSpriteEditor (github.com/Glain/FFTPatcher) and FFTae (github.com/mrgudenheim/FFTae):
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
const MOVES = { 0xcb: [0, -2], 0xcc: [0, -1], 0xcd: [2, 0], 0xce: [1, 0], 0xcf: [0, 2], 0xd0: [0, 1], 0xd1: [-2, 0], 0xd2: [-1, 0] }; // x for a figure facing left
const bytesOf = o => o.op === undefined ? 2 : 2 + o.a.length;
// Turns one parsed sequence into the steps the demo plays: [frame, ticks], ['m', dx, dy], ['flip'], ['loop'], ['end'].
// Loop-back commands are unrolled here: 0xFC replays the bytes before it a set number of times, and 0xD6 replays them
// while the game waits about ten ticks for the weapon. Sound, weapon, item and distortion commands play no part.
function compile(ops, frames) {
  const out = []; let shift = 0, bad = false;
  const emit = o => {
    if (o.op === undefined) { const f = o.f + shift, fr = frames && frames[f]; if (frames && (!fr || (f > 0 && fr.length === 1 && fr[0][2] === 8))) bad = true; out.push([f, o.d]); }
    else if (MOVES[o.op]) out.push(['m', ...MOVES[o.op]]);
    else if (o.op === 0xee) out.push(['m', -o.a[0], 0]);        // forward (+) or back along the facing
    else if (o.op === 0xef) out.push(['m', 0, o.a[0]]);         // down (+) or up
    else if (o.op === 0xf0) out.push(['m', o.a[0], 0]);         // sideways
    else if (o.op === 0xd8) shift = o.a[0];                     // add this to every frame number that follows
    else if (o.op === 0xf2 && o.a[0] === 1) out.push(['w', o.a[1]]);   // start weapon sequence n alongside
    else if (o.op === 0xe2) out.push(['layer', o.a[0]]);        // which of unit and weapon is drawn on top from here on
    else if (o.op === 0xec) out.push(['flip']);                 // mirror the figure
    else if (o.op === 0xd5) out.push(['loop']);
    else if (o.op === 0xff || o.op === 0xfe) out.push(['end']);
  };
  ops.forEach((o, i) => {
    if (o.op === 0xfc || o.op === 0xd6) {
      if (o.a[0] >= 0) return;
      const span = []; for (let j = i - 1, n = 0; j >= 0 && n < -o.a[0]; j--) { span.unshift(ops[j]); n += bytesOf(ops[j]); }
      const ticks = span.reduce((t, q) => t + (q.op === undefined ? q.d : 0), 0);
      const times = o.op === 0xfc ? o.a[1] : ticks ? Math.ceil(10 / ticks) : 0;
      for (let k = 0; k < times; k++) span.forEach(emit);
    } else emit(o);
  });
  return !bad && out.some(o => typeof o[0] === 'number') ? out : null;
}
// [key, label, front sequence id or a chain of them]; the back view is always the next id.
// A chain is a list of [id, times]: the game strings these sequences together itself (casting: begin, chant, release).
const AIM = ['high', 'level', 'low'];
const aimed = (key, label, id) => AIM.map((a, i) => [key + i, label, id + i * 2]);
const WANT = [['walk', 'Walk', 6], ['walkFast', 'Walk, hasted', 8], ['walkSlow', 'Walk, slowed', 10], ['float', 'Float', 18], ['spin', 'Spin', 42], ['critical', 'Critical', 44], ['defend', 'Defend', 46],
  ['evade', 'Evade', 48], ['hurt', 'Taking damage', 50], ['down', 'Knocked out', 52], ['jumpUp', 'Jump up', 56], ['jumpDown', 'Jump down', 58], ['highJump', 'High jump', 60], ['land', 'Landing', 64], ['charge', 'Charging', 68],
  ['frozen', 'Frozen', 70], ['sleep', 'Sleep', 72], ['confused', 'Confused', 74], ['sing', 'Singing', 80], ['dance', 'Dancing', 82], ['cast', 'Cast', [[84, 1], [86, 4], [88, 1]]], ['pickup', 'Pick up', 102], ['death', 'Death', 104], ['revive', 'Revive', 106],
  ['release', 'Release a spell', 88], ['shake', 'Shaken', 112], ['teleport', 'Teleport', 120],
  ...aimed('punch', 'Punch', 122), ...aimed('swing', 'Swing', 128), ...aimed('thrust', 'Thrust', 154), ...aimed('shoot', 'Shoot', 160), ...aimed('bow', 'Draw a bow', 166), ...aimed('block', 'Shield block', 176),
  ['throw', 'Throw', 152], ['book', 'Read a spell', 172], ['harp', 'Play an instrument', 174], ['switch', 'Flip a switch', 200], ['armsUp', 'Two arms up', 202], ['armUp', 'One arm up', 204], ['spinPunch', 'Spin punch', 206],
  ['pummel', 'Pummel', 208], ['layHands', 'Lay on hands', 210], ['rush', 'Rush', 212], ['collapse', 'Fall to critical', 218], ['danceEnd', 'Dance finish', 222], ['steal', 'Steal', 226], ['stealHeart', 'Steal heart', 228]];
if (require.main === module) {
  const [shpPath, seqPath, wshpPath, wseqPath] = process.argv.slice(2);
  if (!shpPath || !seqPath) { console.error('usage: node extract_tables.js <TYPE2.SHP> <TYPE3.SEQ>'); process.exit(1); }
  const shp = parseSHP(fs.readFileSync(shpPath)), seq = parseSEQ(fs.readFileSync(seqPath)), seqs = {};
  const build = (spec, back) => {
    if (typeof spec === 'number') return compile(seq[spec + back], shp.frames);
    const out = [];
    for (const [id, times] of spec) { const c = compile(seq[id + back], shp.frames); if (!c) return null;
      const body = c.filter(o => o[0] !== 'loop' && o[0] !== 'end').map(o => typeof o[0] === 'number' && o[1] === 0 ? [o[0], 12] : o); // a held frame inside a chain gets a short wait
      for (let k = 0; k < times; k++) out.push(...body); }
    return out.concat([['end']]);
  };
  for (const [key, label, spec] of WANT) {
    const f = build(spec, 0), b = build(spec, 1);
    if (!f || !b) { console.warn('skipped', key, spec); continue; }
    seqs[key] = { label, id: typeof spec === 'number' ? spec : spec[0][0], chain: typeof spec === 'number' ? 0 : spec.map(c => c[0]), f, b };
  }
  const out = { lower: shp.lower, frames: shp.frames, seqs };
  const file = path.join(__dirname, '..', '..', 'assets', 'units', 'type2.json');
  fs.writeFileSync(file, JSON.stringify(out)); console.log('wrote', file, shp.frames.length, 'frames,', Object.keys(seqs).length, 'sequences,', fs.statSync(file).size, 'bytes');
  if (wshpPath && wseqPath) {
    // Weapon shapes: 0x44 bytes of header holding the first frame of each weapon kind, 512 pointers, frame data from 0x846.
    // A frame's first byte carries the piece count in its low three bits and, above them, an index into the table of angles.
    const ANGLES = [0, 15.996, 23.027, 26.455, 26.719, 26.982, 29.971, 42.979, 45, 55.02, 60.029, 70.049, 90, 119.971, 120.059, 124.98, 127.969, 129.99, 135, 140.01, 145.02, 150.029, 153.018, 154.951, 160.049, 164.971];
    const b = fs.readFileSync(wshpPath), first = []; for (let o = 6; o < 0x44; o += 2) first.push(b.readUInt16LE(o));
    const ptr = []; for (let i = 0; i < 512; i++) { const q = b.readUInt32LE(0x44 + i * 4); if (i && !q) break; ptr.push(q); }
    // the long pieces (spears, poles) are 40 wide on the weapon sheet: its pictures sit in 40-pixel columns there, and 48 would take in the edge of the next one
    const wf = ptr.map(q => { const o = 0x846 + q, n = 1 + (b[o] & 7), tiles = []; for (let i = 0; i < n; i++) { const t = o + 2 + i * 4, fl = b.readUInt16LE(t + 2), si = (fl >> 10) & 15, [w, h] = si === 12 ? [40, 16] : SIZES[si]; tiles.push([(fl & 31) * 8, ((fl >> 5) & 31) * 8, w, h, b.readInt8(t), b.readInt8(t + 1), (fl & 0x4000 ? 1 : 0) | (fl & 0x8000 ? 2 : 0)]); } return [ANGLES[b[o] >> 3], tiles.reverse()]; });
    const ws = parseSEQ(fs.readFileSync(wseqPath)).map(ops => compile(ops, null) || []);
    // drawing order sets (the unit's 0xE2 command): true where the weapon is drawn over the unit
    const ORDER = 'uwet uwte uewt utwe uetw uetw wuet wute euwt tuwe eutw tuew weut wtue ewut twue etuw teuw wetu wteu ewtu tweu etwu tewu wwew eeet twte'.split(' ');
    const wfile = path.join(__dirname, '..', '..', 'assets', 'units', 'wep2.json');
    fs.writeFileSync(wfile, JSON.stringify({ first, frames: wf, seqs: ws, over: ORDER.map(o => o.indexOf('w') < o.indexOf('u') ? 1 : 0) })); console.log('wrote', wfile, wf.length, 'weapon frames,', ws.length, 'weapon sequences,', fs.statSync(wfile).size, 'bytes');
  }
}
module.exports = { parseSHP, parseSEQ, compile };
