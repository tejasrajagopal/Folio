  // ---- a tile that moves: CLIPS (config.js) lists the works whose tile plays a short silent loop over its picture (works/clips/<id>.webm,
  // or .mp4 where AV1 can't be played). The picture is the clip's first frame, so nothing jumps when it starts. Loads as the tile comes
  // near, plays only on screen; with reduced motion or when the visitor saves data, the tile keeps its picture.
  const clips = (() => {
    const still = matchMedia('(prefers-reduced-motion: reduce)'); let near = null, seen = null, all = [], grid = null;
    const go = c => { const run = c.on && !document.hidden && !/\b(pv|lb)-open\b/.test(document.documentElement.className);
      if (run) c.v.play().catch(() => {}); else c.v.pause(); };                                  // refused (low power mode): the picture stays
    const load = tile => { const v = document.createElement('video'); v.className = 'wclip'; v.muted = v.loop = v.playsInline = true; v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true'); v.tabIndex = -1;
      for (const [end, type] of [['webm', 'video/webm; codecs="av01.0.08M.08"'], ['mp4', 'video/mp4']]){ const s = document.createElement('source'); s.src = `works/clips/${tile.dataset.id}.${end}`; s.type = type; v.append(s); }
      v.addEventListener('playing', () => v.classList.add('on'), { once: true });
      tile.querySelector('.wimg img').after(v); all.push({ tile, v, on: false }); seen.observe(tile); };
    const start = () => {
      if (near){ near.disconnect(); seen.disconnect(); } all.forEach(c => { c.v.pause(); c.v.remove(); }); all = [];
      if (still.matches || !('IntersectionObserver' in window) || (navigator.connection || {}).saveData) return;
      near = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting){ near.unobserve(e.target); load(e.target); } }), { rootMargin: '400px 0px' });
      seen = new IntersectionObserver(es => es.forEach(e => { const c = all.find(c => c.tile === e.target); if (c){ c.on = e.isIntersecting; go(c); } }), { threshold: .2 });
      grid.querySelectorAll('.wcell[data-id]').forEach(c => { if (CLIPS.has(c.dataset.id)) near.observe(c); });
    };
    const again = () => all.forEach(go);
    document.addEventListener('visibilitychange', again); new MutationObserver(again).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    still.addEventListener('change', () => grid && start());
    return { start(g){ grid = g; if (document.readyState === 'complete') start(); else addEventListener('load', start, { once: true }); } };
  })();
