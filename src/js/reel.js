  // ---- showreels: the tile of each big project (GRID) plays a silent loop of its work, works/<project>/reel.webm or .mp4 (-s on
  // phones). It opens and ends on the tile's own picture, which stays underneath: it is what shows until the film is ready, with
  // reduced motion, when the visitor saves data, or where the browser won't start a film by itself. Loads as the tile comes near,
  // plays only while it's on screen.
  const reels = (() => {
    const still = matchMedia('(prefers-reduced-motion: reduce)'); let near = null, seen = null, all = [];
    const go = v => { if (v._on && !document.hidden && !document.documentElement.classList.contains('pv-open')) v.play().then(() => v.classList.add('in'), () => {}); else v.pause(); };
    const load = tile => { const v = document.createElement('video'), base = `works/${tile.dataset.id.replace(/-1$/, '')}/reel${innerWidth < 600 ? '-s' : ''}`;
      Object.assign(v, { muted: true, loop: true, playsInline: true, preload: 'auto', disablePictureInPicture: true, tabIndex: -1 }); v.setAttribute('muted', ''); v.setAttribute('aria-hidden', 'true');
      v.innerHTML = `<source src="${base}.webm" type='video/webm; codecs="av01.0.05M.08"'><source src="${base}.mp4" type="video/mp4">`;
      tile.querySelector('.wimg').append(v); all.push(v); seen.observe(v); };
    const start = grid => {
      if (near){ near.disconnect(); seen.disconnect(); } all.forEach(v => { v.pause(); v.remove(); }); all = [];
      if (still.matches || !('IntersectionObserver' in window) || (navigator.connection || {}).saveData) return;
      near = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting){ near.unobserve(e.target); load(e.target); } }), { rootMargin: '400px 0px' });
      seen = new IntersectionObserver(es => es.forEach(e => { e.target._on = e.isIntersecting; go(e.target); }), { threshold: .3 });
      grid.querySelectorAll('.wcell[data-id]').forEach(c => { if (GRID.has(c.dataset.id)) near.observe(c); });
    };
    const again = () => all.forEach(go);
    document.addEventListener('visibilitychange', again); new MutationObserver(again).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });   // an open project covers the grid
    let grid = null; still.addEventListener('change', () => grid && start(grid));
    return { start(g){ grid = g; if (document.readyState === 'complete') start(g); else addEventListener('load', () => start(grid), { once: true }); } };   // the page itself comes first
  })();
