  // ---- shared by the inner pages: theme, smooth scroll, the bar and its phone menu, split letters, scroll reveals.
  const $ = id => document.getElementById(id), root = document.documentElement;
  const reduceQ = matchMedia('(prefers-reduced-motion: reduce)'), reduce = reduceQ.matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a)*t;
  const isDark = () => root.dataset.theme === 'dark';

  // theme: the same per-visit choice as the home page. onTheme lets a page react (About: the sun sets)
  let themeAsk = null;
  const themeBtns = [...document.querySelectorAll('[data-theme-btn]')];
  themeBtns.forEach((b, i) => { b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><mask id="pgm${i}"><rect width="24" height="24" fill="#fff"/><circle class="bite" cx="30" cy="-6" r="7" fill="#000"/></mask>
    <circle class="disc" cx="12" cy="12" r="5" mask="url(#pgm${i})"/><g class="ray"><path d="M12 2.2v2M12 19.8v2M2.2 12h2M19.8 12h2M5.07 5.07l1.41 1.41M17.52 17.52l1.41 1.41M5.07 18.93l1.41-1.41M17.52 6.48l1.41-1.41"/></g></svg>`; });
  function setTheme(dark){
    if (dark) root.dataset.theme = 'dark'; else delete root.dataset.theme;
    try { sessionStorage.setItem('orbitTheme', dark ? 'dark' : 'light'); } catch(e){}
    paintTheme();
  }
  function paintTheme(){ const d = isDark();
    themeBtns.forEach(b => { b.setAttribute('aria-label', d ? 'Switch to light mode' : 'Switch to dark mode'); const s = b.querySelector('.disc'), m = b.querySelector('.bite');
      s.setAttribute('r', d ? 8 : 5); m.setAttribute('cx', d ? 17 : 30); m.setAttribute('cy', d ? 8 : -6); });
    document.querySelector('meta[name="theme-color"]').content = d ? '#0f0f0f' : '#ffffff'; }
  paintTheme();
  themeBtns.forEach(b => b.addEventListener('click', () => { if (themeAsk && themeAsk(!isDark())) return; setTheme(!isDark()); }));

  let lenis = null;
  if (!reduce && window.Lenis && fine){ lenis = new Lenis({ lerp: .14, smoothWheel: true }); const raf = t => { lenis.raf(t); requestAnimationFrame(raf); }; requestAnimationFrame(raf); }

  // bar: where you are, the letter wave on hover, the phone menu
  document.querySelectorAll(`[data-nav="${document.body.dataset.page}"]`).forEach(a => a.setAttribute('aria-current', 'page'));
  document.querySelectorAll('.dock-more:not(.dock-home)').forEach(el => { const t = el.textContent.trim(); el.classList.add('nav-wave');
    el.innerHTML = `<span class="sr-only">${t}</span>` + [...t].map((c, i) => `<i aria-hidden="true" style="--i:${i}">${c}</i>`).join('');
    const wave = () => { if (reduce) return; el.classList.remove('waving'); void el.offsetWidth; el.classList.add('waving'); };
    el.addEventListener('pointerenter', e => e.pointerType === 'mouse' && wave()); el.addEventListener('focus', () => el.matches(':focus-visible') && wave()); });
  { const dock = $('dock'), btn = $('dockMenu'), scrim = $('dockScrim'), panel = $('dockPanel');
    const menu = open => { if (dock.classList.contains('menu-open') === open) return;
      dock.classList.toggle('menu-open', open); btn.setAttribute('aria-expanded', String(open)); btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      panel.inert = !open; scrim.hidden = !open; requestAnimationFrame(() => scrim.classList.toggle('on', open));
      if (open) panel.querySelector('a').focus({ preventScroll: true }); else if (dock.contains(document.activeElement)) btn.focus({ preventScroll: true }); };
    panel.inert = true; btn.addEventListener('click', () => menu(!dock.classList.contains('menu-open'))); scrim.addEventListener('click', () => menu(false));
    addEventListener('keydown', e => e.key === 'Escape' && menu(false)); addEventListener('resize', () => innerWidth >= 1024 && menu(false));
    panel.addEventListener('click', e => { const a = e.target.closest('a'); if (a){ if (a.getAttribute('aria-current')) e.preventDefault(); menu(false); } }); }

  // split a heading into letters, kept in unbreakable words
  function letters(el){
    const t = el.textContent.trim(), out = []; el.classList.add('ltrs'); el.setAttribute('aria-label', t); el.textContent = '';
    if (!/^H\d$/.test(el.tagName)) el.setAttribute('role', 'text');
    t.split(/\s+/).forEach((w, k) => { if (k) el.append(' '); const s = document.createElement('span'); s.className = 'w'; s.setAttribute('aria-hidden', 'true');
      [...w].forEach(c => { const i = document.createElement('i'); i.textContent = c; s.append(i); out.push(i); }); el.append(s); });
    return out;
  }

  // run a frame loop only while an element is on screen
  function whileSeen(el, frame, margin = '0px'){
    let on = false, raf = 0, last = 0;
    const tick = t => { raf = 0; if (!on || document.hidden) return; const dt = Math.min(.05, (t - last)/1000 || .016); last = t; frame(dt, t/1000); raf = requestAnimationFrame(tick); };
    const go = () => { if (on && !raf && !document.hidden){ last = performance.now(); raf = requestAnimationFrame(tick); } };
    new IntersectionObserver(es => { on = es[es.length - 1].isIntersecting; go(); }, { rootMargin: margin }).observe(el);
    document.addEventListener('visibilitychange', go);
  }

  { const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting || e.boundingClientRect.top < 0){ e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -10% 0px' });
    document.querySelectorAll('[data-in]').forEach(e => io.observe(e)); }

  // copy the address; the label answers in place
  document.querySelectorAll('[data-copy]').forEach(b => { const was = b.textContent; let t = 0;
    b.addEventListener('click', async () => { const mail = $('dockCta').href.replace('mailto:', '');
      try { await navigator.clipboard.writeText(mail); b.textContent = 'Copied'; } catch(e){ b.textContent = mail; }
      clearTimeout(t); t = setTimeout(() => { b.textContent = was; }, 2200); }); });
