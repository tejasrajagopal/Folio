  // ---- lightbox: a Lab work has no page of its own, so its tile opens the picture large, over the page. It grows out of the tile and
  // goes back into it. A series (SERIES) opens at the picture its tile is showing, and arrows, arrow keys or a swipe go through it; Esc, a click, a swipe down
  // or the browser's Back closes it. An interactive piece (LIVE) takes over the whole screen once it has loaded; only the close button stays. A modal <dialog>, so focus stays inside and the page behind can't be reached.
  (() => {
    const wg = $('worksGrid'), box = document.createElement('dialog');
    if (!wg || !box.showModal) return;
    const icon = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>`;
    box.className = 'lb'; box.setAttribute('data-lenis-prevent', '');
    box.innerHTML = `<img class="lb-img" alt="" draggable="false"><button type="button" class="lb-b lb-x" aria-label="Close">${icon('M6 6l12 12M18 6L6 18')}</button>` +
      `<div class="lb-bar"><button type="button" class="lb-b" data-step="-1" aria-label="Previous picture">${icon('M14.5 5l-7 7 7 7')}</button><p class="lb-name" aria-live="polite"></p><button type="button" class="lb-b" data-step="1" aria-label="Next picture">${icon('M9.5 5l7 7-7 7')}</button></div>`;
    document.body.appendChild(box);
    const img = box.querySelector('.lb-img'), name = box.querySelector('.lb-name'), EASE = 'cubic-bezier(.22,1,.36,1)';
    let frame = null, list = [], at = 0, on = false, leaving = false, from = 0, wide = 0, first = '';
    const cell = id => wg.querySelector(`.wcell[data-id="${id}"]`);                           // looked up each time: turning a phone draws the grid again

    const full = id => `works/avif/${id}.avif`, tileImg = () => cell(first).querySelectorAll('.wimg img')[at];      // phones: the tile has the small file
    function show(i){
      at = (i + list.length) % list.length;
      const [id, sub] = list[at], t = tileImg(), [w, h] = TILE[id], title = works.find(c => c.id === first).title.split(' — '), part = sub ?? title[1];
      img.style.setProperty('--r', w / h); img.style.backgroundImage = `url(${blurSrc('tiles', id)})`;
      img.width = w; img.height = h; img.alt = title[0] + (part ? ' — ' + part : '') + (list.length > 1 ? `, ${at + 1} of ${list.length}` : '');
      img.onerror = () => { img.onerror = null; img.src = `works/${id}.webp?v=2`; };            // no AVIF
      const big = full(id);
      if (t && t.naturalWidth && t.getAttribute('src') !== big){                                    // the small one now, the full one once it's in
        img.src = t.src; const n = new Image(); n.src = big; n.decode().then(() => { if (on && list[at][0] === id) img.src = big; }).catch(() => {});
      } else img.src = big;
      name.innerHTML = title[0] + (list.length > 1 ? `<span> ${at + 1}/${list.length}</span>` : '');
      for (const s of [1, -1]) if (list.length > 1) new Image().src = full(list[(at + s + list.length) % list.length][0]);   // the neighbours, ready
    }
    // the piece runs in a frame that exists only while it's open, so nothing of it loads or draws before or after
    function play(id){
      frame = document.createElement('iframe'); frame.className = 'lb-live'; frame.title = img.alt; frame.src = LIVE[id]; const f = frame;
      f.addEventListener('load', () => { if (f !== frame) return; box.classList.add('lb-on'); f.focus();
        try { f.contentWindow.addEventListener('keydown', e => e.key === 'Escape' && close()); } catch(e){} });      // keys pressed in the frame stay in it
      box.insertBefore(f, box.querySelector('.lb-x'));
    }
    const stop = () => { box.classList.remove('lb-on'); if (frame){ frame.remove(); frame = null; } };
    // where the picture has to start (or end) to sit exactly on its tile; null when the tile is off the screen
    const onTile = () => { const a = cell(first).querySelector('.wframe').getBoundingClientRect(), b = img.getBoundingClientRect();
      return a.bottom < 0 || a.top > innerHeight ? null : `translate(${a.left + a.width/2 - b.left - b.width/2}px,${a.top + a.height/2 - b.top - b.height/2}px) scale(${a.width / b.width})`; };
    function open(id){
      if (on) return; on = true; leaving = false; first = id; img.getAnimations().forEach(a => a.cancel());
      list = SERIES[id] || [[id]]; box.classList.toggle('lb-one', list.length < 2); from = scrollY; wide = innerWidth;
      show(reels.at(cell(id))); if (!box.open) box.showModal(); document.documentElement.classList.add('lb-open'); if (lenis) lenis.stop();
      history.scrollRestoration = 'manual'; history.pushState({ lightbox: true }, '');               // hide() puts the page back itself
      requestAnimationFrame(() => box.classList.add('open')); if (LIVE[id]) play(id);
      if (!reduce) img.animate({ transform: [onTile() || 'scale(.96)', 'none'] }, { duration: 520, easing: EASE });
    }
    function close(){ if (!on || leaving) return; leaving = true; history.state && history.state.lightbox ? history.back() : hide(); }     // so the browser's Back does the same
    function hide(){
      if (!on) return; on = false; history.scrollRestoration = 'auto'; box.classList.remove('open'); stop();
      document.documentElement.classList.remove('lb-open');
      if (innerWidth !== wide){ const b = cell(first).getBoundingClientRect(); from = Math.max(0, Math.round(scrollY + b.top + b.height/2 - innerHeight/2)); }   // turned or resized: the same place is now this work
      if (Math.abs(scrollY - from) > 1) scrollTo({ top: from, behavior: 'instant' });
      const same = reels.set(cell(first), at), to = reduce || !same ? null : onTile(), done = () => { if (on) return; box.close(); cell(first).querySelector('.wopen').focus({ preventScroll: true }); img.getAnimations().forEach(a => a.cancel()); };
      if (lenis){ lenis.start(); lenis.scrollTo(from, { immediate: true, force: true }); }
      if (reduce) return done();
      img.animate(to ? { transform: ['none', to] } : { opacity: [1, 0], transform: ['none', 'scale(.96)'] }, { duration: to ? 360 : 220, easing: EASE, fill: 'forwards' }).finished.then(done, done);
    }
    function step(s){
      if (!on || list.length < 2) return; show(at + s);
      if (!reduce) img.animate({ opacity: [0, 1], transform: [`translateX(${s * 28}px)`, 'none'] }, { duration: 380, easing: EASE });
    }
    addEventListener('popstate', hide);
    wg.addEventListener('click', e => { const b = e.target.closest('.wopen'); if (b) open(b.closest('.wcell').dataset.id); });
    box.addEventListener('cancel', e => { e.preventDefault(); close(); });
    box.addEventListener('keydown', e => { if (e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); close(); }
      const s = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (s){ e.preventDefault(); step(s); } });
    // a swipe: sideways for the next or previous one, down to close. Not while the picture is pinched larger
    let p = null, swiped = false;
    box.addEventListener('pointerdown', e => { swiped = false; p = e.isPrimary && e.pointerType !== 'mouse' ? { x: e.clientX, y: e.clientY } : null; });
    box.addEventListener('pointerup', e => { if (!p || (window.visualViewport && visualViewport.scale > 1.05)) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y; p = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)){ swiped = true; step(dx < 0 ? 1 : -1); } else if (dy > 70){ swiped = true; close(); } });
    box.addEventListener('pointercancel', () => { p = null; });
    box.addEventListener('click', e => { if (swiped){ swiped = false; return; } const b = e.target.closest('[data-step]');
      if (b) step(+b.dataset.step); else if (!e.target.closest('.lb-bar') && !(window.visualViewport && visualViewport.scale > 1.05)) close(); });
  })();
