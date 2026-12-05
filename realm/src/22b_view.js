// Two buttons beside the menu turn the view a quarter, for hands that have no Z and X keys.
function turnViewBy(q) { if (G.mode !== 'play' || !G.party) return; World.turnView(q); for (const v of G.party.vis) v.face = facingFrom(0, 1, 0); sfx('click'); uiDirty = true; }
(function () {
  const iv = setInterval(() => {
    const mb = document.getElementById('menubar'); if (!mb || !mb.children.length) return; clearInterval(iv); if (mb.querySelector('[data-view]')) return;
    for (const [q, label, key] of [[1, '‹', 'Z'], [3, '›', 'X']]) {
      const b = document.createElement('button'); b.className = 'btn sm'; b.style.minWidth = '30px'; b.dataset.view = q; b.textContent = label;
      b.setAttribute('aria-label', q === 1 ? 'Turn the view left' : 'Turn the view right'); b.dataset.tip = 'Turn the view a quarter <kbd>' + key + '</kbd>';
      b.addEventListener('click', e => { e.stopPropagation(); turnViewBy(q); }); mb.appendChild(b);
    }
  }, 200);
})();
