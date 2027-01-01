  // ---- project view: clicking a work opens its project over the page. The address becomes /work/<project>, which is also a page of
  // its own (src/project.html): Back closes the view, and a shared or reloaded link opens that page. Older #project-<name> links
  // still open the view. The projects are the works grouped by name; text comes from PROJECT_INFO in config.js.
  let pvOpen = '';                                                                                    // the open project's name
  const pvHome = location.pathname + location.search, pvRoot = new URL('.', location.href).href, pvPath = slug => pvRoot + 'work/' + slug;
  const pvHomeTitle = document.title, pvPin = document.createElement('base'); pvPin.href = pvRoot;     // in the page while the address is /work/…: files keep loading from the site's root
  const pvIsOpen = () => !!pvOpen;
  const pvEl = $('projectView');
  const pvProjects = () => { const m = new Map();
    works.filter(c => c.show && !LAB.has(c.id)).forEach(c => { const n = c.title.split('—')[0].trim(); (m.get(n) || m.set(n, []).get(n)).push(c); });
    return m; };
  // the gallery rhythm from the design; a row that can't be filled falls back to what the remaining images allow
  function pvRows(imgs){
    const need = [1, 3, 1, 2, 1, 4], rows = []; let i = 0, k = 0;
    while (i < imgs.length){
      const left = imgs.length - i; let n = need[k++ % need.length];
      if (n > left) n = left === 3 ? 3 : left === 2 ? 2 : 1;
      rows.push({ n, kind: n === 1 ? 'wide' : n === 3 ? 'mix' : n === 4 ? 'quad' : (need[(k - 1) % need.length] === 2 ? 'tall' : 'pair'), imgs: imgs.slice(i, i + n) }); i += n;
    }
    return rows;
  }
  function pvRender(name, list){
    const info = PROJECT_INFO[name] || PROJECT_INFO._default, slug = pvSlug(name); let i = 0;
    const tile = (c, cls) => `<div class="pv-t ${cls}" style="--i:${i++}"><img src="works/${c.id}.webp" alt="${c.title}" loading="${i > 2 ? 'lazy' : 'eager'}" decoding="async"></div>`;
    const rows = GALLERIES[slug] ? pvGallery(name, slug, GALLERIES[slug]) : pvRows(list).map(r =>
      r.kind === 'wide' ? tile(r.imgs[0], 'pv-wide')
      : r.kind === 'mix' ? `<div class="pv-row mix">${tile(r.imgs[0], 'pv-tall')}<div class="pv-col">${tile(r.imgs[1], 'pv-half')}${tile(r.imgs[2], 'pv-half')}</div></div>`
      : r.kind === 'tall' ? `<div class="pv-row">${tile(r.imgs[0], 'pv-tall')}${tile(r.imgs[1], 'pv-tall')}</div>`
      : r.kind === 'pair' ? `<div class="pv-row">${tile(r.imgs[0], 'pv-half')}${tile(r.imgs[1], 'pv-half')}</div>`
      : `<div class="pv-row"><div class="pv-col">${tile(r.imgs[0], 'pv-half')}${tile(r.imgs[1], 'pv-half')}</div><div class="pv-col">${tile(r.imgs[2], 'pv-half')}${tile(r.imgs[3], 'pv-half')}</div></div>`).join('');
    pvEl.innerHTML = pvMarkup(name, rows, (document.querySelector('.dock-logo svg') || {}).outerHTML || '');
    pvEl.setAttribute('aria-label', name);
  }
  let pvFocusBack = null, pvCameFromSite = false, pvLeaving = false, pvY = 0;   // leaving: going back takes a moment, and a second Esc must not go back again
  function pvGo(slug, how){
    document.head.append(pvPin);
    try { history[how]({ project: slug }, '', pvPath(slug)); return true; } catch(e){ pvPin.remove(); return false; }      // not allowed (a sandboxed frame): the #project-… address does
  }
  function pvSync(e){
    pvLeaving = false;
    const all = pvProjects(), named = m => m && [...all.keys()].find(n => pvSlug(n) === m[1]), old = named(/^#project-(.+)$/.exec(location.hash));
    if (old) pvGo(pvSlug(old), 'replaceState');
    const name = old || (history.state && history.state.project && named(/\/work\/([\w-]+?)(?:\.html)?$/.exec(location.pathname)));
    if (name && name === pvOpen && (e || {}).type !== 'pvrefresh') return;
    if (name){
      if (!pvOpen){ pvFocusBack = document.activeElement; pvY = scrollY; }
      if (!old) document.head.append(pvPin);
      pvRender(name, all.get(name)); pvEl.hidden = false; pvEl.scrollTop = 0; pvLoad(pvEl, pvEl);
      pvOpen = name; document.title = pvName(name); document.documentElement.classList.add('pv-open'); if (lenis) lenis.stop(); pvMotion(pvEl, pvIsOpen);
      $('main').inert = foot.inert = true;
      requestAnimationFrame(() => { pvEl.classList.add('open'); $('pvTitle').focus({ preventScroll: true }); });
    } else if (pvOpen){
      pvOpen = ''; pvPin.remove(); document.title = pvHomeTitle; pvMotion(pvEl, pvIsOpen); pvEl.classList.remove('open'); document.documentElement.classList.remove('pv-open');
      // back exactly where the visitor was (the smooth scroller could otherwise resume from a stale position)
      scrollTo(0, pvY); if (lenis){ lenis.start(); lenis.scrollTo(pvY, { immediate: true, force: true }); }
      $('main').inert = foot.inert = false;
      setTimeout(() => { if (!pvOpen){ pvEl.hidden = true; pvEl.innerHTML = ''; } }, 260);
      if (pvFocusBack && pvFocusBack.focus) pvFocusBack.focus({ preventScroll: true });
    }
  }
  function closeProject(){
    if (!pvOpen || pvLeaving) return;
    if (pvCameFromSite){ pvLeaving = true; history.back(); }                                           // Back and the bar agree
    else { history.replaceState(null, '', pvHome); pvSync(); }
  }
  ['popstate', 'hashchange', 'pvrefresh'].forEach(t => addEventListener(t, pvSync));
  $('worksGrid').addEventListener('click', e => { const a = e.target.closest('a[href^="work/"]');
    if (!a || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;                    // a new tab gets the project's own page
    e.preventDefault(); pvCameFromSite = true; const slug = a.getAttribute('href').slice(5).replace('.html', '');
    if (pvGo(slug, 'pushState')) pvSync(); else location.hash = '#project-' + slug; });
  addEventListener('keydown', e => { if (e.key === 'Escape' && pvOpen) closeProject(); });
  $('projectView').addEventListener('click', e => { if (e.target.closest('.pv-home, .pv-back')){ e.preventDefault(); closeProject(); } });
  // the bar's logo, filters and "Works" lead back to the work
  document.querySelectorAll('#dockHome, #dockWorks').forEach(el => el.addEventListener('click', closeProject, true));
