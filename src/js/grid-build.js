  // ---- the work, the first time it's seen: once the grid is a third of the way up the screen (the gradient has passed) it is set out
  // like a drawing over ~3s (styles: .wg-pre / .wg-go in base.css). Once per visit; not with reduced motion. Time-based:
  // scrolling doesn't drive it. window.FOLIO_GRID_REPLAY() plays it again (the preview's picker uses it).
  // On phones there is one picture to a row, and each comes in by itself as it is reached instead.
  let oneIO = null;
  function oneByOne(){
    oneIO && oneIO.disconnect(); if (innerWidth >= 600 || duo || reduce || !('IntersectionObserver' in window)) return;
    oneIO = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting){ e.target.classList.add('go'); oneIO.unobserve(e.target); } }), { rootMargin: '20000px 0px -14% 0px' });   // anything already passed counts as seen
    $('worksGrid').querySelectorAll('.wcell').forEach(c => { c.classList.add('one'); oneIO.observe(c); });
  }
  (() => {
    const wg = $('worksGrid');
    if (!wg || reduce || !('IntersectionObserver' in window)) return;
    let seen = false; try { seen = sessionStorage.getItem('gridBuilt') === '1'; } catch(e){}
    let t = 0;
    function play(){
      if (window.FOLIO_HILL || innerWidth < 600){ wg.classList.remove('wg-pre', 'wg-go'); return; }   // style 11 reveals the cards itself
      clearTimeout(t);
      wg.classList.remove('wg-go'); wg.classList.add('wg-pre');
      const cells = [...wg.querySelectorAll('.wcell:not([hidden])')];
      cells.forEach((c, i) => {
        c.style.setProperty('--d', (Math.min(i, 9)*(cells.length > 6 ? 0.07 : 0.18)).toFixed(2) + 's');   // many tiles: a tighter stagger
        const im = c.querySelector('img[data-src]'); if (i < 8 && im && !im.getAttribute('src')) im.src = im.dataset.src;
        const f = c.querySelector('.wframe');
        if (f && !f.querySelector('.wg-g')) f.insertAdjacentHTML('beforeend', '<b class="wg-g h t"></b><b class="wg-g h b"></b><b class="wg-g v l"></b><b class="wg-g v r"></b>');
      });
      void wg.offsetWidth;                                             // start from the bare state
      requestAnimationFrame(() => { wg.classList.remove('wg-pre'); wg.classList.add('wg-go'); });
      t = setTimeout(() => { wg.classList.remove('wg-go'); wg.querySelectorAll('.wg-g').forEach(g => g.remove()); }, 3800 + Math.min(cells.length, 10)*180);
      try { sessionStorage.setItem('gridBuilt', '1'); } catch(e){}
    }
    window.FOLIO_GRID_REPLAY = play;
    if (seen || innerWidth < 600) return;
    wg.classList.add('wg-pre');                                        // bare until it's seen
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)){ io.disconnect(); play(); } }, { rootMargin: '0px 0px -30% 0px' });
    io.observe(wg);
  })();
