  // ---- work hover (desktop, mouse only). Two styles, switchable in the preview (window.FOLIO_HOVER: lines | scrub | both | off):
  //  · lines: as the cursor comes near a work, dashed construction lines grow out past its frame's edges and a snap mark
  //    appears at the nearest corner, all scaled by how close the cursor is (within NEAR px of the frame)
  //  · scrub: moving across a work flips through its project's gallery; ticks along the bottom show where you are
  (() => {
    const wg = document.getElementById('worksGrid');
    if (!wg || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const NEAR = 180, mode = () => window.FOLIO_HOVER || 'lines';   // the site uses the lines; scrub is kept for the coming hover flipbook
    const has = m => { const v = mode(); return v === m || v === 'both'; };
    let mx = -1e4, my = -1e4, raf = 0;
    const cells = () => [...wg.querySelectorAll('.wcell:not([hidden])')];
    function setup(c){
      if (c._wh) return c._wh;
      const f = c.querySelector('.wframe'), wimg = c.querySelector('.wimg');
      f.insertAdjacentHTML('beforeend', '<b class="cl h t"></b><b class="cl h b"></b><b class="cl v l"></b><b class="cl v r"></b><b class="cl-snap"></b>');
      const slug = (c.querySelector('.wtitle a') || { getAttribute: () => '' }).getAttribute('href').replace('#project-', '');
      const gal = (typeof GALLERIES !== 'undefined' && GALLERIES[slug]) || [];
      const sc = document.createElement('img'); sc.className = 'wscrub'; sc.alt = ''; sc.decoding = 'async'; wimg.appendChild(sc);
      const ticks = document.createElement('div'); ticks.className = 'wticks'; ticks.innerHTML = gal.map(() => '<span></span>').join(''); f.appendChild(ticks);
      return (c._wh = { f, sc, ticks, slug, gal, idx: -1, loaded: false, snap: f.querySelector('.cl-snap') });
    }
    function preload(w){ if (w.loaded) return; w.loaded = true; w.gal.forEach(g => { const i = new Image(); i.decoding = 'async'; i.src = `works/${w.slug}/${g.n}-s.webp`; }); }
    function frame(){
      raf = 0;
      const lines = has('lines'), scrub = has('scrub');
      wg.classList.toggle('wh-lines', lines); wg.classList.toggle('wh-scrub', scrub);
      for (const c of cells()){
        const w = setup(c), r = w.f.getBoundingClientRect();
        // distance from the cursor to the frame (0 inside it)
        const dx = Math.max(r.left - mx, 0, mx - r.right), dy = Math.max(r.top - my, 0, my - r.bottom), d = Math.hypot(dx, dy);
        const k = lines ? Math.max(0, 1 - d / NEAR) : 0, ke = k*k*(3 - 2*k);
        if (w.k !== ke){ w.k = ke; w.f.style.setProperty('--k', ke.toFixed(3)); }
        if (lines && ke > 0){
          const cx = mx < (r.left + r.right)/2 ? 'l' : 'r', cy = my < (r.top + r.bottom)/2 ? 't' : 'b', cn = cx + cy;
          if (w.cn !== cn){ w.cn = cn; w.snap.dataset.c = cn; }
        }
        // scrub: inside the frame, the cursor's position across it picks the gallery image
        const inside = d === 0 && scrub && w.gal.length > 1;
        if (inside) preload(w);
        const idx = inside ? Math.min(w.gal.length - 1, Math.floor((mx - r.left) / r.width * w.gal.length)) : -1;
        if (idx !== w.idx){
          w.idx = idx; c.classList.toggle('scrubbing', idx >= 0);
          if (idx >= 0) w.sc.src = `works/${w.slug}/${w.gal[idx].n}-s.webp`;
          [...w.ticks.children].forEach((t, i) => t.classList.toggle('on', i === idx));
        }
      }
    }
    const ask = () => { if (!raf) raf = requestAnimationFrame(frame); };
    addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; mx = e.clientX; my = e.clientY; ask(); }, { passive: true });
    addEventListener('scroll', ask, { passive: true });
    document.addEventListener('mouseleave', () => { mx = my = -1e4; ask(); });
    window.FOLIO_HOVER_SET = v => { window.FOLIO_HOVER = v; ask(); };
  })();
