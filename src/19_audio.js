// ===== Audio: synthesised effects and a small generative score =====
let AC = null, MASTER = null, MUS = null, NOISE = null;
function audioInit() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)(); MASTER = AC.createGain(); MASTER.gain.value = 0.55; MASTER.connect(AC.destination);
    MUS = AC.createGain(); MUS.gain.value = 0.16; MUS.connect(MASTER);
    NOISE = AC.createBuffer(1, AC.sampleRate * 0.6, AC.sampleRate); const d = NOISE.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    if (G.map || G.mode === 'title') musicFor(G.map);
  } catch (e) { AC = null; }
}
function tone(f, dur, type, vol, slide, delay, dest) {
  if (!AC) return; const t = AC.currentTime + (delay || 0), o = AC.createOscillator(), g = AC.createGain();
  o.type = type || 'square'; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f * slide), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol || 0.1, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(dest || MASTER); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, vol, freq, delay, q) {
  if (!AC) return; const t = AC.currentTime + (delay || 0), s = AC.createBufferSource(), g = AC.createGain(), f = AC.createBiquadFilter();
  s.buffer = NOISE; f.type = 'bandpass'; f.frequency.value = freq || 1200; f.Q.value = q || 0.8;
  g.gain.setValueAtTime(vol || 0.1, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(MASTER); s.start(t); s.stop(t + dur + 0.02);
}
const SFX = {
  bell: () => { tone(82, 5.5, 'sine', 0.3); tone(164.5, 4.2, 'sine', 0.14); tone(227, 3.2, 'sine', 0.08); tone(246, 3.6, 'triangle', 0.05); tone(443, 1.6, 'sine', 0.04); noise(0.08, 0.1, 900); },
  fall: () => { tone(520, 0.8, 'sine', 0.07, 0.25); noise(0.25, 0.12, 300, 0.75); },
  click: () => tone(700, 0.04, 'square', 0.05), coin: () => { tone(1320, 0.07, 'square', 0.06); tone(1760, 0.12, 'square', 0.06, 1, 0.06); },
  swing: () => noise(0.12, 0.12, 2400, 0, 0.6), hit: () => { noise(0.1, 0.22, 700); tone(160, 0.1, 'square', 0.08, 0.5); }, miss: () => noise(0.09, 0.06, 4000),
  bow: () => { tone(520, 0.08, 'triangle', 0.1, 0.5); noise(0.06, 0.05, 3000); }, arrowhit: () => { noise(0.07, 0.16, 1500); tone(220, 0.06, 'square', 0.06, 0.6); },
  hurt: () => { tone(200, 0.16, 'sawtooth', 0.1, 0.5); noise(0.1, 0.12, 500); }, die: () => { tone(300, 0.25, 'square', 0.08, 0.25); noise(0.2, 0.1, 400); },
  bossdie: () => { tone(220, 0.9, 'sawtooth', 0.14, 0.2); noise(0.8, 0.2, 300); tone(110, 1.2, 'square', 0.1, 0.4, 0.1); }, death: () => { tone(260, 0.6, 'triangle', 0.14, 0.3); tone(196, 0.8, 'triangle', 0.12, 0.3, 0.15); },
  down: () => tone(240, 0.4, 'triangle', 0.12, 0.4), heal: () => { tone(523, 0.12, 'sine', 0.1); tone(659, 0.12, 'sine', 0.1, 1, 0.08); tone(784, 0.2, 'sine', 0.1, 1, 0.16); },
  buff: () => { tone(392, 0.12, 'triangle', 0.09); tone(587, 0.25, 'triangle', 0.09, 1, 0.1); }, cast: () => { tone(480, 0.2, 'sawtooth', 0.07, 2); },
  cast_fire: () => { noise(0.3, 0.14, 900, 0, 0.4); tone(300, 0.25, 'sawtooth', 0.06, 2.2); }, cast_cold: () => { tone(1400, 0.25, 'sine', 0.08, 0.5); noise(0.2, 0.06, 5000); },
  cast_shock: () => { noise(0.18, 0.2, 3500, 0, 2); tone(900, 0.12, 'square', 0.06, 0.3); }, cast_poison: () => { tone(260, 0.3, 'sawtooth', 0.07, 0.7); noise(0.25, 0.08, 700); },
  cast_magic: () => { tone(660, 0.3, 'sine', 0.09, 1.5); tone(990, 0.3, 'sine', 0.05, 0.7, 0.05); }, cast_dark: () => { tone(140, 0.4, 'sawtooth', 0.1, 0.6); tone(210, 0.4, 'square', 0.04, 0.5); },
  cast_light: () => { tone(880, 0.3, 'triangle', 0.1, 1.5); tone(1320, 0.3, 'sine', 0.06); }, cast_phys: () => { noise(0.2, 0.18, 500); tone(120, 0.2, 'square', 0.08, 0.6); },
  boom: () => { noise(0.5, 0.3, 260, 0, 0.5); tone(90, 0.4, 'sine', 0.2, 0.4); }, boom_s: () => { noise(0.18, 0.16, 500, 0, 0.5); },
  door: () => { tone(140, 0.12, 'square', 0.07, 0.8); noise(0.15, 0.06, 300, 0.05); }, locked: () => { tone(160, 0.07, 'square', 0.07); tone(120, 0.1, 'square', 0.07, 1, 0.08); },
  chest: () => { noise(0.12, 0.1, 500); tone(392, 0.1, 'triangle', 0.09, 1, 0.1); tone(523, 0.2, 'triangle', 0.09, 1, 0.2); }, pick: () => tone(880, 0.07, 'triangle', 0.09, 1.3),
  equip: () => { noise(0.07, 0.1, 1800); tone(300, 0.05, 'square', 0.05); }, drink: () => { tone(400, 0.08, 'sine', 0.1, 1.4); tone(500, 0.08, 'sine', 0.1, 1.4, 0.1); tone(600, 0.1, 'sine', 0.1, 1.4, 0.2); },
  levelup: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'square', 0.07, 1, i * 0.1)); tone(1047, 0.5, 'triangle', 0.09, 1, 0.4); },
  quest: () => { tone(659, 0.12, 'triangle', 0.1); tone(880, 0.3, 'triangle', 0.1, 1, 0.12); }, alert: () => { tone(740, 0.07, 'square', 0.05); tone(990, 0.1, 'square', 0.05, 1, 0.07); },
  trap: () => { noise(0.3, 0.25, 1200); tone(100, 0.3, 'sawtooth', 0.1, 0.5); }, spot: () => { tone(1200, 0.06, 'sine', 0.08); tone(1600, 0.1, 'sine', 0.08, 1, 0.07); },
  talk: () => { tone(330, 0.05, 'square', 0.04); tone(392, 0.05, 'square', 0.04, 1, 0.06); }, blink: () => { tone(300, 0.3, 'sine', 0.1, 4); noise(0.2, 0.05, 4000); }, fizzle: () => tone(400, 0.3, 'sawtooth', 0.06, 0.2),
};
const sfxLast = {};
function sfx(n) {
  if (!AC || !G.opts.sfx) return; const now = performance.now(); if (sfxLast[n] && now - sfxLast[n] < 45) return; sfxLast[n] = now;
  const f = SFX[n] || SFX[n.split('_')[0]]; if (f) try { f(); } catch (e) { /* ignore */ }
}
// --- music: slow modal arpeggios, one mood per kind of place ---
const MOODS = {
  title: { root: 50, scale: [0, 2, 3, 5, 7, 8, 10], bpm: 66, wave: 'triangle', dens: 0.7 }, meadow: { root: 53, scale: [0, 2, 4, 7, 9], bpm: 84, wave: 'triangle', dens: 0.75 },
  forest: { root: 50, scale: [0, 2, 3, 5, 7, 9, 10], bpm: 76, wave: 'triangle', dens: 0.6 }, coast: { root: 55, scale: [0, 2, 4, 5, 7, 9, 11], bpm: 80, wave: 'sine', dens: 0.7 },
  desert: { root: 52, scale: [0, 1, 4, 5, 7, 8, 10], bpm: 72, wave: 'square', dens: 0.55 }, swamp: { root: 46, scale: [0, 2, 3, 5, 7, 8], bpm: 58, wave: 'triangle', dens: 0.45 },
  snow: { root: 57, scale: [0, 2, 4, 6, 7, 9, 11], bpm: 60, wave: 'sine', dens: 0.5 }, volcanic: { root: 45, scale: [0, 1, 3, 5, 6, 8, 10], bpm: 70, wave: 'sawtooth', dens: 0.5 },
  shadow: { root: 44, scale: [0, 2, 3, 6, 7, 8], bpm: 52, wave: 'triangle', dens: 0.4 }, dungeon: { root: 43, scale: [0, 3, 5, 6, 7, 10], bpm: 56, wave: 'triangle', dens: 0.4 }, spire: { root: 38, scale: [0, 1, 3, 6, 7], bpm: 38, wave: 'sine', dens: 0.22 },
};
let musTimer = null, musState = null;
function musicFor(m) {
  if (musTimer) { clearInterval(musTimer); musTimer = null; }
  if (!AC || !G.opts.music) return;
  const mood = MOODS[!m ? 'title' : m.mood ? m.mood : m.outdoor ? (m.biome || 'meadow') : 'dungeon'] || MOODS.meadow;
  const R = mulberry32(hashStr(m ? m.id : 'title'));
  musState = { mood, step: 0, next: AC.currentTime + 0.2, deg: 0, R, motif: Array.from({ length: 8 }, () => Math.floor(R() * 5) - 2) };
  musTimer = setInterval(musTick, 120);
}
function mtof(n) { return 440 * Math.pow(2, (n - 69) / 12); }
function musTick() {
  if (!AC || !musState) return; const s = musState, mo = s.mood, beat = 60 / mo.bpm / 2;
  while (s.next < AC.currentTime + 0.3) {
    const st = s.step++, bar = Math.floor(st / 8), pos = st % 8; const delay = s.next - AC.currentTime;
    const note = d => { const sc = mo.scale, o = Math.floor(d / sc.length), i = ((d % sc.length) + sc.length) % sc.length; return mo.root + o * 12 + sc[i]; };
    const chord = [0, 3, 4, 2][bar % 4];
    if (pos === 0) { tone(mtof(note(chord) - 12), beat * 7, 'triangle', 0.5, 1, delay, MUS); tone(mtof(note(chord + 4) - 12), beat * 7, 'sine', 0.25, 1, delay, MUS); }
    if (s.R() < mo.dens) { s.deg = clamp(chord + s.motif[(pos + bar * 3) % 8] + (s.R() < 0.2 ? 2 : 0), -3, 9); tone(mtof(note(s.deg) + 12), beat * (pos % 4 === 3 ? 2.5 : 1.4), mo.wave, mo.wave === 'sine' || mo.wave === 'triangle' ? 0.5 : 0.18, 1, delay, MUS); }
    s.next += beat;
  }
}
