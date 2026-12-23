  // ---- work filter (desktop): a toggle beside the menu bar — All / Projects / Experiments. liquid-bar.js moves it.
  // It only exists once some of the work is an experiment (EXPERIMENTS in config.js). Until then the preview shows it with
  // empty sample tiles, so it can be tried; the site itself stays as it is.
  const workFilter = (() => {
    const wg = $('worksGrid'), row = document.createElement('div');
    row.className = 'work-toggle'; row.id = 'workToggle'; row.setAttribute('role', 'group'); row.setAttribute('aria-label', 'Show');
    row.innerHTML = '<i aria-hidden="true"></i>' + ['All', 'Projects', 'Experiments'].map((l, i) => `<button type="button" data-filter="${l.toLowerCase()}" aria-pressed="${!i}">${l}</button>`).join('');
    // the block under the choice in use: the edge in front moves faster than the one behind, so it stretches on the way
    const slide = () => { const b = row.querySelector('[aria-pressed="true"]'), i = row.firstElementChild, l = b.offsetLeft, r = row.clientWidth - l - b.offsetWidth;
      i.classList.toggle('back', l < (i._l || 0)); i._l = l; i.style.left = l + 'px'; i.style.right = r + 'px'; };
    let cat = 'all', run = 0;
    const samples = () => window.FOLIO_FILTER && !EXPERIMENTS.size ? Array.from({ length: 5 }, (_, i) => ({ sample: i + 1 })) : [];
    const active = () => !!V && !isList(V) && (EXPERIMENTS.size > 0 || !!window.FOLIO_FILTER);
    const kind = c => c.sample || EXPERIMENTS.has(c.id) ? 'experiments' : 'projects';

    row.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.dataset.filter === cat) return;
      cat = b.dataset.filter; row.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); slide();
      const me = ++run, fade = (to, ms) => { const a = wg.animate({ opacity: to }, { duration: reduce ? 0 : ms, easing: 'ease-out', fill: 'forwards' }); return a.finished.then(() => a).catch(() => a); };
      fade([getComputedStyle(wg).opacity, 0], 140).then(() => { if (me !== run) return;
        renderWorks(V); measureSections();
        if (scrollY > secs.wkTop) lenis ? lenis.scrollTo(secs.wkTop, { immediate: true, force: true }) : scrollTo({ top: secs.wkTop, behavior: 'instant' });   // the new set starts from its first row
        return fade([0, 1], 260).then(() => { if (me === run) wg.getAnimations().forEach(a => a.cancel()); }); }); });

    return {
      // the tiles to show: everything on phones and tablets, the chosen kind on desktop
      pick(list){
        const on = active();
        worksEl.classList.toggle('filtering', on);
        if (on !== row.isConnected){ liquidBar.toggle(on ? row : null); if (on) slide(); }
        return on ? list.concat(samples()).filter(c => cat === 'all' || kind(c) === cat) : list; },
      sample: (c, ar) => `<article class="wcell wsample" data-cat="experiments"><div class="wframe" style="--ar:${ar}"><div class="wimg"></div><i></i><i></i><i></i><i></i></div><h3 class="wtitle">Experiment ${c.sample}<span> — Sample</span></h3></article>`,
    };
  })();
