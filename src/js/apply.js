  // ---- hero variations (preview: window.FOLIO_HERO = 'ring' | 'arc'; desktop only). Both put the hero in a hairline frame with
  // a strip along the bottom (years label, logos, scroll note), a two-line headline and a solid button. 'ring' keeps the full
  // orbit round the text; 'arc' sets the text at the top over a shallow curve of separate cards that shift with the pointer by depth.
  let heroDY = () => 0;
  const HERO_TEXT = { name: 'The Creative Designer for Ambitious founders', subtitle: 'Tejas is a multidisciplinary Designer Working Across Brand & Product with ambitious leaders' };
  function heroVariant(v){
    const hv = !isMobile(v) && window.FOLIO_HERO === 'ring' ? 'ring' : '';
    const de = document.documentElement; de.classList.toggle('hero-x', !!hv); document.getElementById('cta').classList.toggle('btn', !!hv);   // framed hero: a solid button; otherwise a text link
   
    const hm = !hv && isList(v) && window.FOLIO_HERO === 'ring'; de.classList.toggle('hero-m', hm); if (hm) document.getElementById('cta').classList.add('btn');   // phones and tablets: hero-mobile.js
    const win = document.querySelector('.logos-win'), slot = document.getElementById(hm ? 'hmLogos' : 'hfLogos'), home = document.getElementById('logos');
    if (win && slot && home && win.parentNode !== (hv || hm ? slot : home)) (hv || hm ? slot : home).appendChild(win);
    heroDY = hv === 'ring' ? () => RING.offsetY : () => 0;      // ring: the strip takes 76px off the bottom
    if (hm) return { ...v, Text: { ...v.Text, ...HERO_TEXT } };
    if (!hv) return v;
    { const z = v['Size by position'], n = (a, b) => a == null ? b : a;
      // fitted to the window: cards as tall as the room above and below the text allows (cardWidth is the most a card gets, on a
      // 1440 screen), and the ring leaned so its top and bottom cards just clear the frame and the logo strip (radius and tilt 0 = do this)
      const span = Math.min(innerWidth, innerHeight * 1.6), rk = v.Responsive.scaleWithScreen ? clamp(span / v.Responsive.referenceWidth, v.Responsive.minScale, 1) : 1;
      const w = Math.min(RING.cardWidth * Math.max(1, span / 1440), Math.max(130, ((innerHeight - 489) / 2 - 24) / RING.front * 16 / 9)), R = RING.radius ? span * RING.radius / 2 : Math.min((innerWidth - 64 - w * RING.sides) / 2, innerHeight * .85);
      const lean = Math.asin(clamp((innerHeight - 133 - w * 9/16 * (RING.front + RING.back) / 2) / (2 * R), .2, .85)) * 180 / Math.PI;
      // the nearer of two pictures is always on top. Their order changes only as they pass each other at the very front and back of the ring, so
      // the pictures are kept just small enough not to touch there: the change can't be seen
      const persp = v.Layout.perspective, st = 2 * R * Math.sin(Math.PI / RING.cards), dz = R * Math.cos(Math.PI / RING.cards) * Math.cos(lean * Math.PI / 180);
      const fit = Math.min(w, (st * persp / (persp - dz) - 6) / RING.front, (st * persp / (persp + dz) - 6) / RING.back);
      return { ...v, Text: { ...v.Text, ...HERO_TEXT }, Layout: { ...v.Layout, clear: true, radius: 2 * R / span, tilt: RING.tilt || lean },
        Cards: { ...v.Cards, width: fit / rk }, 'Size by position': { ...z, front: n(RING.front, z.front), sides: n(RING.sides, z.sides), back: n(RING.back, z.back) }, Depth: { ...v.Depth, backBlur: RING.blur } }; }
  }
  // the work grid under the statement (also redrawn on its own when the filter changes)
  function renderWorks(v){
    const wg = document.getElementById('worksGrid');
    // masonry (the default; window.FOLIO_WORKS = 'grid' brings back the old grid): every picture is a tile and each opens its
    // project. So that no shape looks small beside another, the wide ones get more width: a band of 16:9 tiles (two side by
    // side; one on phones), then a band of columns that each stack a 4:5 and a 1:1 in alternating order, so every column in
    // the band ends on the same line. Tiles keep their reading order.
    const masonry = window.FOLIO_WORKS !== 'grid', rows = masonry && window.FOLIO_WORKS !== 'masonry';   // rows is the default
    wg.classList.toggle('wg-masonry', masonry);
    const shown = workFilter.pick(works.filter(c => c.show && (masonry || GRID.has(c.id) || LAB.has(c.id))));
    const tile = (c, ar) => { if (c.sample) return workFilter.sample(c, ar || '16/9'); const project = c.title.split('—')[0].trim();
      // the projects' tiles are links to their page; the Lab's works have none and open in the lightbox
      const lab = LAB.has(c.id), [w, h] = TILE[c.id], name = `${project}<span> — ${(c.title.split('—')[1] || '').trim()}</span>`;
      if (masonry) return `<article class="wcell${lab ? ' wlab' : ''}" style="--r:${(w / h).toFixed(4)}" data-cat="${lab ? 'lab' : 'projects'}" data-id="${c.id}"><div class="wframe" style="--ar:${ar}"><div class="wimg" style="background-image:url(${blurSrc('tiles', c.id)})"><img data-src="works/avif/${c.id}${innerWidth < 600 ? '-s' : ''}.avif" data-alt-src="works/${c.id}.webp?v=2" alt="${c.title}" width="${w}" height="${h}" decoding="async"></div><i></i><i></i><i></i><i></i></div><h3 class="wtitle">${lab ? `<button type="button" class="wopen" aria-haspopup="dialog">${name}</button>` : `<a href="#project-${pvSlug(project)}">${name}</a>`}</h3></article>`;
      return `<article class="wcell" data-cat="projects" data-id="${c.id}"><div class="wframe"><div class="wimg" style="background-image:url(${blurSrc('tiles', c.id)})"><img data-src="works/avif/${c.id}${innerWidth < 600 ? '-s' : ''}.avif" data-alt-src="works/${c.id}.webp?v=2" alt="${c.title}" width="1280" height="720" decoding="async"></div><i></i><i></i><i></i><i></i></div><h3 class="wtitle"><a href="#project-${pvSlug(project)}">${project}</a></h3></article>`; };
    const empty = '<p class="wempty" hidden>Nothing in the lab yet.</p>';
    if (rows){
      // every picture keeps its own proportions (TILE): the tiles of a row share its width in proportion to their shapes, so they come out
      // equally tall and nothing is cropped. Phones: one to a row. Two screens (duo): two to a row, like with like.
      const phone = innerWidth < 600 && !duo, n = phone ? 2 : 3, ar = c => c.sample ? 16/9 : TILE[c.id][0] / TILE[c.id][1];
      const talls = shown.filter(c => ar(c) < 1), wides = shown.filter(c => ar(c) >= 1), out = [], take = (from, k) => from.splice(0, k);
      if (phone) shown.forEach(c => out.push([c]));
      else if (duo) [wides, talls].forEach(l => { while (l.length) out.push(take(l, 2)); });
      else if (workFilter.grid()){ if (wides.length % 2) out.push(take(wides, 1)); while (wides.length) out.push(take(wides, 2)); }
      else {
        // four kinds of row: a set of four posters side by side (once there are enough), a poster beside a wide picture, two wide pictures, three wide ones
        const set = [], mix = [], two = [], three = [];
        if (talls.length > 5){ const g = talls.findIndex(c => talls.filter(o => o.title.split('—')[0] === c.title.split('—')[0]).length >= 4); set.push(talls.splice(Math.max(0, g), 4)); }   // four of one work if there are
        const m = Math.min(talls.length, wides.length), W = wides.length - m; let b = isMobile(v) ? W % 2 : Math.round(W / 6); while (b * 3 <= W && (W - b * 3) % 2) b++;
        if (b * 3 > W) b = 0;
        const plan = [[two, Math.ceil((W - b * 3) / 2)], [mix, m], [three, b], [set, set.length]].flatMap(([k, c], t) => Array.from({ length: c }, (_, q) => [(q + .5) / c + t * .001, k])).sort((x, y) => x[0] - y[0]).map(x => x[1]);
        const f = plan.indexOf(two); if (f > 0) plan.unshift(...plan.splice(f, 1));      // two projects open it
        let flip = false; for (const k of plan) out.push(k === set ? set.shift() : k === mix ? ((flip = !flip) ? [...take(wides, 1), ...take(talls, 1)] : [...take(talls, 1), ...take(wides, 1)]) : take(wides, k === two ? 2 : 3));
        while (talls.length) out.push(take(talls, 4));
      }
      const html = out.map(r => `<div class="wg-band wg-fit">${r.map(c => tile(c, c.sample ? '16/9' : TILE[c.id].join('/'))).join('')}${duo && r.length < 2 ? '<div class="wg-fill" aria-hidden="true"></div>' : ''}</div>`).join('');
      wg.dataset.cols = n;
      wg.innerHTML = html + empty;
    } else if (masonry){
      const n = innerWidth < 600 ? 2 : 3, wide = n === 3 ? 2 : 1, stack = n * 2; let k = 0, html = '';
      while (k < shown.length){
        const a = shown.slice(k, k + wide); k += a.length;
        html += `<div class="wg-band wg-wide">${a.map(c => tile(c, '16/9')).join('')}${a.length < wide ? '<div class="wg-fill" aria-hidden="true"></div>' : ''}</div>`;
        if (shown.length - k < stack) continue;                        // not enough left for a full band of columns: the rest go wide
        const b = shown.slice(k, k + stack); k += stack;
        html += `<div class="wg-band wg-stack">${Array.from({ length: n }, (_, col) => `<div class="wg-col">${b.filter((_, i) => i % n === col).map((c, row) => tile(c, (col + row) % 2 ? '1/1' : '4/5')).join('')}</div>`).join('')}</div>`;
      }
      wg.dataset.cols = n;
      wg.innerHTML = html + empty;
    } else wg.innerHTML = shown.map(c => tile(c)).join('') + empty;
    // grid images load just before they scroll into view (native lazy-load fetched them all on phones,
    // where the grid starts right under the first screen)
    gridIO && gridIO.disconnect();
    gridIO = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(en => {
      if (en.isIntersecting){ const im = en.target; im.src = im.dataset.src; gridIO.unobserve(im); }
    }), { rootMargin: '300px 0px' }) : null;
    wg.querySelectorAll('img[data-src]').forEach(im => im.addEventListener('error', () => { if (im.dataset.altSrc){ im.src = im.dataset.altSrc; delete im.dataset.altSrc; } }));   // no AVIF: the WebP
    oneByOne();
    wg.querySelectorAll('img[data-src]').forEach(im => gridIO ? gridIO.observe(im) : (im.src = im.dataset.src));
  }
  function applyStatic(v){
    { const raw = v._raw || v; v = heroVariant(raw); if (v !== raw) v._raw = raw; }
    wasMobile = isMobile(v);
    document.documentElement.classList.toggle('m-list', isList(v));
    { const st = document.getElementById('statementText'), sc = document.querySelector('.scroll-cue'), mi = document.getElementById('mIntro'), sg = document.getElementById('stage');
      if (isList(v)){ if (st.parentNode !== mi){ mi.append(st, sc); st.style.filter = ''; st._c = sc._c = null; } }
      else if (st.parentNode !== sg){ sg.insertBefore(st, document.getElementById('centre')); sg.insertBefore(sc, document.getElementById('centre')); st.style.opacity = ''; st._c = sc._c = null; } }
    V = v;
    const r = document.documentElement.style, F = v.Frame, Dm = v.Dummies;
    const set = (k,val) => r.setProperty(k,val);
    const dark = isDark(v), T = v.Theme;
    { const tc = document.querySelector('meta[name="theme-color"]'), want = dark ? T.darkBackground : '#ffffff';   // browser bar matches the page
      if (tc && tc.content !== want) tc.content = want; }
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    WAVE.splice(0, 5, ...fire());
    // colours come from src/css/tokens.css (semantic tokens switch on data-theme); nothing is set inline here
    set('--dummy', dark ? '#1c1c1c' : v.Dummies.fill);
    document.documentElement.style.colorScheme = dark ? 'dark' : 'only light';   // scrollbars etc. follow the site's theme, not the OS
    ['themeToggle','dockTheme'].forEach(id => { const tt = document.getElementById(id);
    tt.innerHTML = dark ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6"/></svg>' : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.6A8.2 8.2 0 0 1 9.4 4a8.2 8.2 0 1 0 10.6 10.6Z"/></svg>';
    tt.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode'); tt.hidden = !T.showToggle; });
    heroLayout.mark();
    set('--radius', v.Cards.cornerRadius+'px'); set('--name', v.Text.nameSize); set('--hover', v.Cards.hoverZoom);
    set('--fbw', F.borderWidth); set('--hs', F.handleSize);
    paintFrame(F.gradientAngle);
    set('--ho', {outside:1, centred:0.5, inside:0}[F.handlePosition]);
    set('--lc', F.labelColor); set('--ls', F.labelSize); set('--lg', F.labelGap);
    set('--dummy', isDark(v) ? '#1c1c1c' : Dm.fill); set('--dummyInk', isDark(v) ? '#6b6b6b' : Dm.labelColor);
    ring.classList.toggle('noHandles', !F.handles);
    ring.classList.toggle('noLabel', !F.label);
    ring.classList.toggle('noBorder', !F.border);
    // pinned until the statement has read in; then the stage scrolls away with the gradient
    section.style.height = isList(v) ? '' : ((chor(v.Choreography).holdEnd + 1) * 100) + 'vh';
    heroName(v.Text.name); splitNav();
    $('sub').textContent = v.Text.subtitle;
    $('caption').hidden = !v.Text.showCaption;
    $('logos').hidden = !v.Text.showLogos;
    $('yearsLabel').textContent = v.Text.yearsLabel;
    centre.style.zIndex = v.Text.textAboveCards ? 150 : 50;
    flightRank = null;
    requestAnimationFrame(measureMark);
    $('cta').firstElementChild.textContent = v.Text.ctaLabel; $('cta').href = v.Text.ctaLink || '#'; $('cta').hidden = !v.Text.showCta;
    $('hint').hidden = !v.Text.showHint;

    const ar = ASPECT[v.Cards.aspect] || 9/16;
    works.forEach(w => { const wv = v.Works[w.id]; w.show = wv.show; w.title = wv.title; });
    cards.forEach((c, i) => {
      if (c.dummy){
        const k = i - ORBIT.length;
        c.show = k < Dm.count; c.size = Dm.size;
        c.dl.style.display = Dm.showLabel ? '' : 'none';
      } else {
        c.show = true; c.size = 1; c.title = c.id;
        c.img.style.objectFit = v.Cards.fit;
        if (c.show && !isList(v) && !c.img.src){ c.img.src = blurSrc('orbit', c.id); sharpen(c, 's'); }   // only when the orbit is on screen
      }
      c.w = (isMobile(v) ? v.Mobile.cardWidth : v.Cards.width) * c.size; c.h = c.w * ar;
      Object.assign(c.el.style, { width:c.w+'px', height:c.h+'px', marginLeft:(-c.w/2)+'px', marginTop:(-c.h/2)+'px' });
      
      c.lbl.textContent = F.labelText === 'title' ? c.title : `Frame 21472302${String(29+i).padStart(2,'0')}`;
    });
    refreshFar(v);

    renderWorks(v);
    // statement: one span per word so it can read in with scroll
    const list = isList(v);
    // phones (Figma): every word capitalised (done here: the letters are split, so CSS capitalize would hit each one)
    const words = v.Text.statement.trim().split(/\s+/).map(w => w.charAt(0).toUpperCase() + w.slice(1));
    // phones: the first sentence sits in the gradient as one span; the rest reads in through the wave
    const firstEnd = -1;   // no highlighted opening sentence: the whole statement reads in the same ink
    const wordsHtml = (firstEnd >= 0 ? `<span class="g">${words.slice(0, firstEnd + 1).join(' ')}</span> ` : '') +
      words.slice(firstEnd + 1).map(w => `<span>${[...w].map(ch => `<i>${ch}</i>`).join('')}</span>`).join(' ');
    document.getElementById('statementText').innerHTML = `<span class="st">${wordsHtml}</span>`;
    statementWords = [...document.querySelectorAll('#statementText .st > span:not(.g) > i')];
    statementWords.forEach(c => { c._on = false; c._t0 = -1e9; });
    $('dockCta').firstElementChild.textContent = isMobile(v) ? v.Mobile.ctaShort : v.Text.ctaLabel; $('dockAbout').href = v.Text.aboutLink || '#'; document.querySelectorAll('[data-about]').forEach(a => a.href = v.Text.aboutLink || '#');
    $('dockAbout').textContent = 'About'; splitNav(); $('dockCta').href = v.Text.ctaLink || '#';
    if (lenis){ lenis.options.lerp = v.Scroll.lerp; lenis.options.wheelMultiplier = v.Scroll.wheelMultiplier; lenis.options.smoothWheel = v.Scroll.smooth; }
    requestAnimationFrame(measureSections);

    let ws = cards.filter(c=>!c.dummy && c.show).map(c=>cards.indexOf(c));
    let ds = cards.filter(c=> c.dummy && c.show).map(c=>cards.indexOf(c));
    if (isList(v)){ ws = []; ds = []; }
    else if (isMobile(v)){
      // phones: a lighter ring — an even spread of works, no placeholders
      const n = Math.min(ws.length, Math.round(v.Mobile.maxWorks));
      ws = Array.from({length:n}, (_, k) => ws[Math.floor(k * ws.length / n)]); ds = [];
    }
    else if (document.documentElement.classList.contains('hero-x')){ const n = Math.min(ws.length, RING.cards); ws = Array.from({ length: n }, (_, k) => ws[Math.floor(k * ws.length / n)]); }   // fewer, so they don't cover each other
    const inRing = new Set(ws.concat(ds));
    cards.forEach((c, i) => c.el.classList.toggle('hidden', !inRing.has(i)));
    centre.style.top = isList(v) ? '' : isMobile(v) ? v.Mobile.textTop + '%' : '';
    document.getElementById('statementText').style.top = isMobile(v) ? `calc(${v.Mobile.textTop}% - 6.5px)` : '';
    if (Dm.placement === 'interleave' && ds.length && ws.length){
      order = []; const total = ws.length + ds.length; let wi=0, di=0;
      for (let k=0;k<total;k++){
        const wantD = Math.floor((k+1)*ds.length/total) > di;
        if (wantD && di<ds.length) order.push(ds[di++]); else if (wi<ws.length) order.push(ws[wi++]); else order.push(ds[di++]);
      }
    } else order = ws.concat(ds);
    front = -1;
  }

