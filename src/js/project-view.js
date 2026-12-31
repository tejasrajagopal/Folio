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
  // a project with a gallery (GALLERIES, from tools/gallery-images.py) shows those images: JPEG XL first, WebP for browsers
  // that can't decode it (and for all where it's the smaller file: webp:1), each in two sizes. Every image knows its row and column (r, c), as laid out in Figma: a row is one
  // full-width image, or two columns of one tall image or one or two halves. A project without one falls back to its tiles from the work grid.
  function pvGallery(name, slug, items){
    let i = 0; const moves = (MOTION[slug] || '').split(' ');
    const tile = (it, cls) => { const base = `works/${slug}/${it.n}`, half = Math.round(it.w/2), k = i++;
      const q = it.v ? '?v=' + it.v : '', set = ext => `${base}-s.${ext}${q} ${half}w, ${base}.${ext}${q} ${it.w}w`;   // v: a picture changed after it went live, so browsers fetch it again
      const sizes = it.kind === 'wide' ? '(max-width:700px) 100vw, 68vw' : '(max-width:700px) 100vw, 34vw';
      return `<div class="pv-t ${cls}"${moves.includes(it.n) ? ` data-m="${slug}/${it.n}"` : ''} style="--i:${k}"><picture>${it.webp ? '' : `<source type="image/jxl" ${k > 1 ? 'data-' : ''}srcset="${set('jxl')}" sizes="${sizes}">`}` +
        `<img ${k > 1 ? 'data-' : 'fetchpriority="high" '}srcset="${set('webp')}" sizes="${sizes}" width="${it.w}" height="${it.h}" alt="${name} — ${k + 1} of ${items.length}" decoding="async"></picture></div>`; };
    let html = '';
    for (let j = 0; j < items.length; ){
      const row = []; for (const r = items[j].r; j < items.length && items[j].r === r; j++) (row[items[j].c] = row[items[j].c] || []).push(items[j]);
      const draw = it => tile(it, 'pv-' + it.kind), stack = row.some(c => c.length > 1), tall = row.some(c => c[0].kind === 'tall');
      html += row.length === 1 ? row[0].map(draw).join('')
        : `<div class="pv-row${stack && tall ? ' mix' : ''}">${row.map(c => c.length > 1 ? `<div class="pv-col">${c.map(draw).join('')}</div>` : draw(c[0])).join('')}</div>`;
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
  // the first two images load at once, each other one when it's less than a screen away: loading="lazy" reaches so far ahead that opening a project fetched all of it
  let pvNear = null;
  function pvLoad(){
    if (pvNear) pvNear.disconnect();
    pvNear = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; pvNear.unobserve(e.target);
      e.target.querySelectorAll('[data-srcset]').forEach(n => { n.srcset = n.dataset.srcset; n.removeAttribute('data-srcset'); }); }), { root: pvEl, rootMargin: '100% 0px' });
    pvEl.querySelectorAll('.pv-t:has([data-srcset])').forEach(t => pvNear.observe(t));
  }
  // some gallery images move (MOTION in config.js): their code, in case-motion.js, is only fetched when a project with one opens
  let pvMotionEnd = null;
  function pvMotion(){
    if (pvMotionEnd){ pvMotionEnd(); pvMotionEnd = null; }
    if (!pvOpen || !pvEl.querySelector('[data-m]') || matchMedia('(prefers-reduced-motion: reduce)').matches || (navigator.connection || {}).saveData) return;
    const go = () => { if (pvOpen && !pvMotionEnd) pvMotionEnd = window.caseMotion(pvEl); };
    if (window.caseMotion) return go();
    if (document.getElementById('caseMotion')) return;                        // on its way
    const c = document.createElement('link'); c.rel = 'stylesheet'; c.href = 'case-motion.css?v=@@hash case-motion.css@@';
    const j = document.createElement('script'); j.id = 'caseMotion'; j.src = 'case-motion.js?v=@@hash case-motion.js@@'; j.onerror = () => { j.remove(); c.remove(); };
    c.onload = () => { j.onload = go; document.head.append(j); }; document.head.append(c);
  }
  let pvFocusBack = null, pvCameFromSite = false, pvLeaving = false, pvY = 0;   // leaving: going back takes a moment, and a second Esc must not go back again
  function pvSync(){
    pvLeaving = false;
    const m = /^#project-(.+)$/.exec(location.hash), all = pvProjects();
    const name = m && [...all.keys()].find(n => pvSlug(n) === m[1]);
    if (name){
      if (!pvOpen){ pvFocusBack = document.activeElement; pvY = scrollY; }
      pvRender(name, all.get(name)); pvEl.hidden = false; pvEl.scrollTop = 0; pvLoad();
      pvOpen = true; document.documentElement.classList.add('pv-open'); if (lenis) lenis.stop(); pvMotion();
      $('main').inert = true;
      requestAnimationFrame(() => { pvEl.classList.add('open'); $('pvTitle').focus({ preventScroll: true }); });
    } else if (pvOpen){
      pvOpen = false; pvMotion(); pvEl.classList.remove('open'); document.documentElement.classList.remove('pv-open');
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
