// a first frame for the world: one unit walking a map (replaced by the game proper)
const box = document.getElementById('box');
World.EXT.zoom = () => { const m = Math.sqrt(box.clientWidth * box.clientHeight); return m < 620 ? 1.5 : Math.max(2, Math.round(m / 470)); };
World.EXT.height = () => box.clientHeight;
const hero = { pace: 0.24 };
const KEYDIR = { ArrowUp: [-1, -1], w: [-1, -1], ArrowDown: [1, 1], s: [1, 1], ArrowLeft: [-1, 1], a: [-1, 1], ArrowRight: [1, -1], d: [1, -1] }, held = new Set();
addEventListener('keydown', e => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (k === 'q' || k === 'e') { World.turnView(k === 'q' ? 1 : 3); return; } if (KEYDIR[k]) { held.add(k); hero.path = []; e.preventDefault(); } });
addEventListener('keyup', e => { held.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key); });
World.stage.addEventListener('pointerdown', e => { const r = World.stage.getBoundingClientRect(), [vw, vh] = World.view, t = World.pick((e.clientX - r.left) * vw / r.width, (e.clientY - r.top) * vh / r.height); if (!t) return; const p = World.findPath([hero.x, hero.y, hero.z], t); if (p) hero.path = p; });
let lastT = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - lastT) / 1000 || 0); lastT = now;
  if (hero.k >= 1 && !hero.path.length && held.size) { let dx = 0, dy = 0; for (const k of held) { dx += KEYDIR[k][0]; dy += KEYDIR[k][1]; } const [mx, my] = World.fromViewDir(Math.sign(dx), Math.sign(dy)); if (mx || my) World.go(hero, mx, my); }
  World.step(dt); World.draw(); requestAnimationFrame(frame);
}
function travel(id, at) { const def = World.MAPS[id]; World.load(def); const s = at || def.start; World.enter(hero, s[0], s[1], s[2]); World.focus = hero; World.fit(); }
World.init(() => { travel(new URLSearchParams(location.search).get('map') || 'castle'); requestAnimationFrame(frame); });
window.__w = World; window.__hero = hero; window.__travel = travel;
