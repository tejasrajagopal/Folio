  // ---- showreels: the tile of each big project (GRID) flips through the project's 16:9 pictures, and a Lab series' tile (SERIES)
  // through the series, one a second, with plain cuts. The
  // tile's own picture comes first; the rest (works/<project>/r/, made from the gallery's) lie over it and load as the tile comes near.
  // Runs only on screen; with reduced motion or when the visitor saves data, the tile keeps its one picture.
  const reels = (() => {
    const FRAMES = { nyuway: '14 01 08', avant: '05 08 12', river: '05 08 13', cotravelin: '05h 08 13', onli: '05 08 13', timelaps: '05 10 11' }, SEC = 1000;
    // the files that lie over a tile's own picture, without their ending; the WebP's address when there's no AVIF
    const files = id => SERIES[id] ? SERIES[id].slice(1).map(([p]) => [`works/avif/${p}`, `works/${p}.webp`])
      : GRID.has(id) ? (FRAMES[id.replace(/-1$/, '')] || '').split(' ').filter(Boolean).map(n => `works/${id.replace(/-1$/, '')}/r/${n}`).map(f => [f, f + '.webp']) : [];
    const still = matchMedia('(prefers-reduced-motion: reduce)'); let near = null, seen = null, all = [], grid = null;
    const show = r => r.pics.forEach((p, i) => p.classList.toggle('on', i === r.at - 1));   // at 0: the tile's own
    const go = r => { const run = r.ready && r.on && !document.hidden && !/\b(pv|lb)-open\b/.test(document.documentElement.className); if (run === !!r.timer) return;
      if (!run){ clearTimeout(r.timer); r.timer = 0; return; }
      const next = () => { r.at = (r.at + 1) % (r.pics.length + 1); show(r); r.timer = setTimeout(next, SEC); };
      r.timer = setTimeout(next, SEC + r.late); };
    const load = tile => { const own = tile.querySelector('.wimg img');
      const r = { tile, at: 0, timer: 0, on: false, ready: false, late: all.length % 2 * SEC / 2 };   // neighbours don't cut at the same moment
      r.pics = files(tile.dataset.id).map(([file, webp]) => { const im = new Image(); im.className = 'wreel'; im.alt = ''; im.decoding = 'async'; im.setAttribute('aria-hidden', 'true');
        im.onerror = () => { im.onerror = null; im.src = webp; }; im.src = `${file}${innerWidth < 600 ? '-s' : ''}.avif`; return im; });   // no AVIF: the WebP
      own.after(...r.pics); all.push(r); seen.observe(tile);
      const wait = im => new Promise(ok => { const t = () => im.complete && im.naturalWidth ? im.decode().then(() => ok(1), () => ok(1)) : 0; if (!t()) im.addEventListener('load', t); });
      Promise.all([own, ...r.pics].map(wait)).then(() => { r.ready = true; go(r); }); };
    const start = g => { grid = g;
      if (near){ near.disconnect(); seen.disconnect(); } all.forEach(r => { clearTimeout(r.timer); r.on = r.ready = false; r.pics.forEach(p => p.remove()); }); all = [];
      if (still.matches || !('IntersectionObserver' in window) || (navigator.connection || {}).saveData) return;
      near = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting){ near.unobserve(e.target); load(e.target); } }), { rootMargin: '400px 0px' });
      seen = new IntersectionObserver(es => es.forEach(e => { const r = all.find(r => r.tile === e.target); if (r){ r.on = e.isIntersecting; go(r); } }), { threshold: .3 });
      grid.querySelectorAll('.wcell[data-id]').forEach(c => { if (files(c.dataset.id).length) near.observe(c); });
    };
    const again = () => all.forEach(go);
    document.addEventListener('visibilitychange', again); new MutationObserver(again).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });   // an open project covers the grid
    still.addEventListener('change', () => grid && start(grid));
    return {
      at: tile => { const r = all.find(r => r.tile === tile); return r ? r.at : 0; },                       // which picture the tile shows
      set(tile, i){ const r = all.find(r => r.tile === tile); if (r && r.ready){ r.at = i; show(r); return true; } return !i; },   // false: it can't show that one
      start(g){ grid = g; if (document.readyState === 'complete') start(g); else addEventListener('load', () => start(grid), { once: true }); } };   // the page itself comes first
  })();
