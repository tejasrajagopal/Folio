  // ---- project view: clicking a work opens its project over the page (the URL becomes #project-<name>, so Back closes it
  // and the link can be shared). The projects are the works grouped by name; text comes from PROJECT_INFO in config.js.
  let pvOpen = false;
  const pvEl = $('projectView');
  const pvSlug = n => n.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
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
  // case-study tiles that move: the artwork rebuilt in layers (live/<project>/, see live/live.js). Every tile keeps its still for
  // reduced motion, old browsers and failed loads. Colour tiles aren't listed: they stay pictures.
  const LIVE = { avant: '01 02 03 04 05 06 07 08 09 10 12', river: '01 02 03 04 05 06 07 08 09 11 12 13', nyuway: '01 02 03 04 05 06 07 08 09 10 11 13 14 15 16' };
  const pvMoves = () => !matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window && CSS.supports('translate', '1px');
  let pvLiveJs;
  function pvLive(){
    if (!pvEl.querySelector('[data-live]')) return;
    pvLiveJs ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'live/live.js'; s.onload = ok; s.onerror = no; document.head.append(s); });
    pvLiveJs.then(() => { if (pvOpen) window.Live.mount(pvEl, pvEl); })
      .catch(() => { pvLiveJs = null; pvEl.querySelectorAll('[data-live]').forEach(t => { t.innerHTML = `<img src="${t.dataset.still}" alt="">`; }); });
  }
  const pvUnlive = () => { if (window.Live) window.Live.unmount(pvEl); };
  // a project with a gallery (GALLERIES, from tools/gallery-images.py) shows those images: JPEG XL first, WebP for browsers
  // that can't decode it, each in two sizes. Rows follow the images' own shapes: wide = full row, tall + two halves,
  // tall + tall, or two halves side by side. A project without one falls back to its tiles from the work grid.
  function pvGallery(name, slug, items){
    let i = 0; const live = LIVE[slug] && pvMoves() ? LIVE[slug].split(' ') : [];
    const tile = (it, cls) => { const base = `works/${slug}/${it.n}`, half = Math.round(it.w/2), k = i++;
      if (live.includes(it.n)) return `<div class="pv-t ${cls}" style="--i:${k}" role="img" aria-label="${name} — ${k + 1} of ${items.length}" data-live="${slug}/${it.n}" data-still="${base}.webp"></div>`;
      const set = ext => `${base}-s.${ext} ${half}w, ${base}.${ext} ${it.w}w`;
      const sizes = it.kind === 'wide' ? '(max-width:700px) 100vw, 68vw' : '(max-width:700px) 100vw, 34vw';
      return `<div class="pv-t ${cls}" style="--i:${k}"><picture><source type="image/jxl" srcset="${set('jxl')}" sizes="${sizes}">` +
        `<img src="${base}-s.webp" srcset="${set('webp')}" sizes="${sizes}" width="${it.w}" height="${it.h}" alt="${name} — ${k + 1} of ${items.length}" loading="${k > 1 ? 'lazy' : 'eager'}" decoding="async"></picture></div>`; };
    let html = '';
    for (let j = 0; j < items.length; ){
      const a = items[j], b = items[j+1], c = items[j+2];
      if (a.kind === 'wide'){ html += tile(a, 'pv-wide'); j += 1; }
      else if (a.kind === 'tall' && b && b.kind === 'half' && c && c.kind === 'half'){ html += `<div class="pv-row mix">${tile(a, 'pv-tall')}<div class="pv-col">${tile(b, 'pv-half')}${tile(c, 'pv-half')}</div></div>`; j += 3; }
      else if (a.kind === 'tall' && b && b.kind === 'tall'){ html += `<div class="pv-row">${tile(a, 'pv-tall')}${tile(b, 'pv-tall')}</div>`; j += 2; }
      else if (a.kind === 'half' && b && b.kind === 'half'){ html += `<div class="pv-row">${tile(a, 'pv-half')}${tile(b, 'pv-half')}</div>`; j += 2; }
      else { html += tile(a, a.kind === 'tall' ? 'pv-tall pv-solo' : 'pv-wide'); j += 1; }
    }
    return html;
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
    const mark = (document.querySelector('.dock-logo svg') || {}).outerHTML || '';
    pvEl.innerHTML = `<div class="pv-in"><div class="pv-info"><div><div class="pv-top"><a class="pv-home" href="#" aria-label="Home">${mark}</a><button class="pv-back" type="button" aria-label="Back to the work"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg></button></div><h2 class="pv-title" id="pvTitle" tabindex="-1">${name}</h2>` +
      (info.description ? `<p class="pv-desc">${info.description}</p>` : '') + `</div><div>` +
      (info.industry ? `<span class="pv-tag">${info.industry}</span>` : '') + (info.disciplines ? `<p class="pv-disc">${info.disciplines}</p>` : '') +
      `</div></div><div class="pv-g">${rows}</div></div>`;
    pvEl.setAttribute('aria-label', name);
  }
  let pvFocusBack = null, pvCameFromSite = false, pvLeaving = false, pvY = 0;   // leaving: going back takes a moment, and a second Esc must not go back again
  function pvSync(){
    pvLeaving = false;
    const m = /^#project-(.+)$/.exec(location.hash), all = pvProjects();
    const name = m && [...all.keys()].find(n => pvSlug(n) === m[1]);
    if (name){
      if (!pvOpen){ pvFocusBack = document.activeElement; pvY = scrollY; }
      pvUnlive(); pvRender(name, all.get(name)); pvEl.hidden = false; pvEl.scrollTop = 0;
      pvOpen = true; pvLive(); document.documentElement.classList.add('pv-open'); if (lenis) lenis.stop();
      $('main').inert = true;
      requestAnimationFrame(() => { pvEl.classList.add('open'); $('pvTitle').focus({ preventScroll: true }); });
    } else if (pvOpen){
      pvOpen = false; pvUnlive(); pvEl.classList.remove('open'); document.documentElement.classList.remove('pv-open');
      // back exactly where the visitor was (the smooth scroller could otherwise resume from a stale position)
      scrollTo(0, pvY); if (lenis){ lenis.start(); lenis.scrollTo(pvY, { immediate: true, force: true }); }
      $('main').inert = false;
      setTimeout(() => { if (!pvOpen){ pvEl.hidden = true; pvEl.innerHTML = ''; } }, 260);
      if (pvFocusBack && pvFocusBack.focus) pvFocusBack.focus({ preventScroll: true });
    }
  }
  function closeProject(){
    if (!pvOpen || pvLeaving) return;
    if (pvCameFromSite){ pvLeaving = true; history.back(); }                                           // Back and the bar agree
    else { history.replaceState(null, '', location.pathname + location.search); pvSync(); }
  }
  addEventListener('hashchange', pvSync);
  $('worksGrid').addEventListener('click', e => { if (e.target.closest('a[href^="#project-"]')) pvCameFromSite = true; });
  addEventListener('keydown', e => { if (e.key === 'Escape' && pvOpen) closeProject(); });
  $('projectView').addEventListener('click', e => { if (e.target.closest('.pv-home, .pv-back')){ e.preventDefault(); closeProject(); } });
  // the bar's logo, filters and "Works" lead back to the work
  document.querySelectorAll('#dockHome, #dockWorks').forEach(el => el.addEventListener('click', closeProject, true));
