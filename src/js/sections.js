  // ---- sections
  let txtClear = null, waveHead = 0, statementWords = [], secs = { wkTop:0 }, workCells = [];
  function measureSections(){
    const wk = document.getElementById('works'), sy0 = scrollY;
    secs = { wkTop: wk.offsetTop, footTop: document.getElementById('foot').offsetTop };
    { const st = document.getElementById('statementText'), t = st.style.transform; st.style.transform = 'none';
      const r = st.getBoundingClientRect(); secs.stTop = r.top + sy0; secs.stH = r.height; st.style.transform = t;
      const sc = document.querySelector('.scroll-cue'), t2 = sc.style.transform; sc.style.transform = 'none';
      secs.scTop = sc.getBoundingClientRect().top + sy0; sc.style.transform = t2;
      const ct = document.getElementById('cta'), cr = ct.getBoundingClientRect(), cm = new DOMMatrix(getComputedStyle(ct).transform);
      secs.ctaBot = cr.bottom - cm.m42 + sy0; }
    statementWords.forEach(c => { c._cx = undefined; });          // re-measured by the frame loop
    workCells = [...document.querySelectorAll('.wcell')].filter(c => !c.hidden);
    const saved = workCells.map(cell => cell.style.transform);
    workCells.forEach(cell => { cell.style.transform = 'none'; });
    workCells.forEach(cell => { cell._docTop = cell.getBoundingClientRect().top + sy0; });
    workCells.forEach((cell, i) => { cell.style.transform = saved[i]; cell._c = {}; });
  }
  document.fonts && document.fonts.ready.then(() => requestAnimationFrame(measureSections));
  addEventListener('resize', () => requestAnimationFrame(measureSections));
  // nav labels: split into letters for the hover wave (the full word stays as the accessible name)
  function splitNav(){
    document.querySelectorAll('.dock-about, #name').forEach(el => {
      if (el.firstElementChild && el.firstElementChild.classList.contains('sr-only')) return;   // already split
      if (el.classList.contains('bp')) return;                    // the blueprint headline handles its own letters
      const t = el.textContent.trim();
      el._waveText = t; el.classList.add('nav-wave');
      // the word stays readable to screen readers; the letters are visual only. Spaces stay real so the name can wrap.
      el.innerHTML = `<span class="sr-only">${t}</span>` + [...t].map((ch, i) => ch === ' ' ? (el.id === 'name' ? ' ' : '<i aria-hidden="true">&nbsp;</i>') : `<i aria-hidden="true" style="--i:${i}">${ch}</i>`).join('');   // the name keeps real spaces so it can wrap; flex nav items need a visible one
    });
  }
  var WAVE_SEL = '.dock-about, #name';
  const startWave = el => { if (reduce) return; el.classList.remove('waving'); void el.offsetWidth; el.classList.add('waving'); };
  document.querySelectorAll(WAVE_SEL).forEach(el => {
    el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') startWave(el); });
    el.addEventListener('focus', () => { if (el.matches(':focus-visible')) startWave(el); });
    el.addEventListener('animationend', e => { if (e.target === el.lastElementChild) el.classList.remove('waving'); });
  });
  document.getElementById('dockHome').addEventListener('click', e => { e.preventDefault(); lenis ? lenis.scrollTo(0, { duration: 1.2 }) : scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); });

  function startIntro(){ introStart = performance.now(); introDone = false; introSkipped = false; lenis ? lenis.scrollTo(0, { immediate:true, force:true }) : scrollTo(0,0); flightRank = null; stage.classList.remove('ready'); centre.classList.remove('in'); stage.classList.remove('in'); document.documentElement.classList.remove('rv-frame'); }
  let scrollLocked = false;
  const blockScroll = e => { if (scrollLocked && e.cancelable) e.preventDefault(); };
  addEventListener('keydown', e => { if (scrollLocked && /^( |PageDown|PageUp|ArrowDown|ArrowUp|Home|End)$/.test(e.key) && !e.target.closest('input,textarea,select,[contenteditable]')) e.preventDefault(); });
  function lock(on){
    scrollLocked = on;
    // listened for only while locked: a listener that may cancel a touch makes every swipe wait for the page's code. Lenis blocks these itself when stopped
    if (!lenis) for (const t of ['wheel', 'touchmove']) on ? addEventListener(t, blockScroll, { passive: false }) : removeEventListener(t, blockScroll);
    if (lenis){ if (on && !lenis.isStopped) lenis.stop(); else if (!on && lenis.isStopped) lenis.start(); }
  }
  // ---- phone menu: the bar grows upward into a panel of links; the page behind blurs. Tap the button, the blur, a link,
  // or press Esc to close. Focus moves into the panel on open and back to the button on close.
  // the desktop bar is as wide as its labels (a fraction of a pixel) and centred: snap its width up to an even whole number,
  // so its edges and text sit on whole pixels
  { const d = document.getElementById('dock'); let raf = 0;
    const snap = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { d.style.width = '';
      if (document.documentElement.classList.contains('m-list')) return;
      const w = Math.ceil(d.getBoundingClientRect().width - 0.01); d.style.width = (w + (w % 2)) + 'px'; }); };
    snap(); addEventListener('resize', snap); document.fonts && document.fonts.ready.then(snap);
    new MutationObserver(snap).observe(document.documentElement, { attributes:true, attributeFilter:['class'] }); }
  { const dockEl = document.getElementById('dock'), btn = document.getElementById('dockMenu'), scrim = document.getElementById('dockScrim'),
          panel = document.getElementById('dockPanel');
    const setMenu = open => { if (dockEl.classList.contains('menu-open') === open) return;
      dockEl.classList.toggle('menu-open', open); btn.setAttribute('aria-expanded', String(open)); btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      panel.inert = !open; scrim.hidden = !open; requestAnimationFrame(() => scrim.classList.toggle('on', open));
      if (open){ const f = panel.querySelector('a'); f && f.focus({ preventScroll:true }); } else if (dockEl.contains(document.activeElement)) btn.focus({ preventScroll:true }); };
    panel.inert = true;
    btn.addEventListener('click', () => setMenu(!dockEl.classList.contains('menu-open')));
    scrim.addEventListener('click', () => setMenu(false));
    addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
    panel.addEventListener('click', e => { const a = e.target.closest('a'); if (!a) return;
      if (a.getAttribute('aria-disabled') === 'true'){ e.preventDefault(); return; }
      if (a.dataset.go === 'works'){ e.preventDefault(); const y = secs.wkTop; lenis ? lenis.scrollTo(y, { duration: 0.9 }) : scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' }); }
      setMenu(false); });
  }

