  // ---- the work moves only under the cursor: which tile that is (or has the keyboard's focus). Touch screens have no hover, so there the tiles stay still
  // and the moving pictures are never fetched.
  const hot = (() => {
    let tile = null; const told = [], set = t => { if (t !== tile){ tile = t; told.forEach(f => f()); } };
    document.addEventListener('pointerover', e => { if (e.pointerType !== 'touch') set(e.target.closest('.wcell')); });      // the whole tile, as its link covers all of it
    document.documentElement.addEventListener('pointerleave', () => set(null));
    document.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) set(e.target.closest('.wcell')); });
    document.addEventListener('focusout', e => { if (tile && tile.contains(e.target) && !tile.matches(':hover')) set(null); });
    return { is: t => t === tile, on: f => told.push(f), can: matchMedia('(any-hover: hover)') };
  })();
  // ---- showreels: the tile of each big project (GRID) flips through the project's 16:9 pictures, and a Lab series' tile (SERIES)
  // through the series, one a second, with plain cuts. The
  // tile's own picture comes first; the rest (works/<project>/r/, made from the gallery's) lie over it and load as the tile comes near.
  // Runs while the tile is hot, then goes back to its own picture; with reduced motion or when the visitor saves data, the tile keeps its one picture.
  const reels = (() => {
    const FRAMES = { nyuway: '14 01 08', avant: '05 08 12', river: '05 08 13', cotravelin: '05h 08 13', onli: '05 08 13', timelaps: '05 10 11' }, SEC = 1000, FIRST = 220;      // the first cut comes quickly, so the hover is answered
    // the files that lie over a tile's own picture, without their ending; the WebP's address when there's no AVIF
    const files = id => SERIES[id] ? SERIES[id].slice(1).map(([p]) => [`works/avif/${p}`, `works/${p}.webp`])
      : GRID.has(id) ? (FRAMES[id.replace(/-1$/, '')] || '').split(' ').filter(Boolean).map(n => `works/${id.replace(/-1$/, '')}/r/${n}`).map(f => [f, f + '.webp']) : [];
    const still = matchMedia('(prefers-reduced-motion: reduce)'); let near = null, all = [], grid = null;
    const show = r => r.pics.forEach((p, i) => p.classList.toggle('on', i === r.at - 1));   // at 0: the tile's own
    const covered = () => /\b(pv|lb)-open\b/.test(document.documentElement.className);
    const go = r => { const open = covered(), run = r.ready && hot.is(r.tile) && !document.hidden && !open; if (run === !!r.timer) return;
      if (!run){ clearTimeout(r.timer); r.timer = 0; if (!open){ r.at = 0; show(r); } return; }      // behind an open work it holds its picture
      const next = () => { r.at = (r.at + 1) % (r.pics.length + 1); show(r); r.timer = setTimeout(next, SEC); };
      r.timer = setTimeout(next, FIRST); };
    const load = tile => { const own = tile.querySelector('.wimg img');
      const r = { tile, at: 0, timer: 0, ready: false };
      r.pics = files(tile.dataset.id).map(([file, webp]) => { const im = new Image(); im.className = 'wreel'; im.alt = ''; im.decoding = 'async'; im.fetchPriority = 'low'; im.setAttribute('aria-hidden', 'true');
        im.onerror = () => { im.onerror = null; im.src = webp; }; im.src = `${file}${innerWidth < 600 ? '-s' : ''}.avif`; return im; });   // no AVIF: the WebP
      own.after(...r.pics); all.push(r);
      const wait = im => new Promise(ok => { const t = () => im.complete && im.naturalWidth ? im.decode().then(() => ok(1), () => ok(1)) : 0; if (!t()) im.addEventListener('load', t); });
      Promise.all([own, ...r.pics].map(wait)).then(() => { r.ready = true; go(r); }); };
    const start = g => { grid = g;
      if (near){ near.disconnect(); } all.forEach(r => { clearTimeout(r.timer); r.ready = false; r.pics.forEach(p => p.remove()); }); all = [];
      if (!hot.can.matches || still.matches || !('IntersectionObserver' in window) || (navigator.connection || {}).saveData) return;
      near = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting){ near.unobserve(e.target); load(e.target); } }), { rootMargin: '400px 0px' });
      grid.querySelectorAll('.wcell[data-id]').forEach(c => { if (files(c.dataset.id).length) near.observe(c); });
    };
    const again = () => all.forEach(go);
    hot.on(again); document.addEventListener('visibilitychange', again); new MutationObserver(again).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });   // an open project covers the grid
    still.addEventListener('change', () => grid && start(grid));
    return {
      at: tile => { const r = all.find(r => r.tile === tile); return r ? r.at : 0; },                       // which picture the tile shows
      set(tile, i){ const r = all.find(r => r.tile === tile); if (r && r.ready){ r.at = i; show(r); setTimeout(() => { if (!r.timer && !covered()){ r.at = 0; show(r); } }, 900); return true; } return !i; },   // false: it can't show that one
      start(g){ grid = g; if (document.readyState === 'complete') start(g); else addEventListener('load', () => start(grid), { once: true }); } };   // the page itself comes first
  })();
