  // ---- hero layout (framed hero, desktop): the pictures circle the headline (orbit) or run past under it in one endless line (row).
  // The row is the ring unrolled: each picture's angle round the ring becomes its place along the line, so the same spin, drag and
  // scroll nudge move both, and the join is always off screen. The headline moves up to make room, and the row sits in the
  // hero's frame like the logo strip does: a line above it, and lines between the pictures that travel with them.
  const HL = { dur: 1.15, stagger: .3, pad: 24 };       // seconds to change over · how much later the furthest pictures leave · space between a picture and its lines, px
  const heroLayout = (() => {
    const ICON = {
      orbit: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="10.1" y="1.5" width="3.8" height="3.8" rx=".6"/><rect x="17.5" y="5.8" width="3.8" height="3.8" rx=".6"/><rect x="17.5" y="14.4" width="3.8" height="3.8" rx=".6"/><rect x="10.1" y="18.7" width="3.8" height="3.8" rx=".6"/><rect x="2.7" y="14.4" width="3.8" height="3.8" rx=".6"/><rect x="2.7" y="5.8" width="3.8" height="3.8" rx=".6"/></svg>',
      row: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="7.5" y="7.5" width="9" height="9" rx=".8"/><path d="M1 7.5h3.7q.8 0 .8.8v7.4q0 .8-.8.8H1zM23 7.5h-3.7q-.8 0-.8.8v7.4q0 .8.8.8H23z"/></svg>' };
    let mode = 'orbit', t = 0, wait = 0;
    try { if (sessionStorage.getItem('heroLayout') === 'row'){ mode = 'row'; t = 1; } } catch(e){}
    const root = document.documentElement, on = () => root.classList.contains('hero-x');
    // the same controls sit in the hero's strip and in the panel beside the menu bar
    const html = () => `<span class="hc" role="group" aria-label="Hero layout">${[['orbit', 'Orbit'], ['row', 'Row']].map(([k, l]) => `<button type="button" data-layout="${k}" aria-label="${l} layout" title="${l}" aria-pressed="${mode === k}">${ICON[k]}</button>`).join('')}</span><span class="hc"><button type="button" class="hc-theme" data-theme-flip></button></span>`;
    const mark = () => { root.classList.toggle('hl-row', mode === 'row'); document.querySelectorAll('[data-layout]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.layout === mode))); };
    const set = m => { if (m === mode) return; mode = m; try { sessionStorage.setItem('heroLayout', m); } catch(e){} mark(); if (reduce) t = m === 'row' ? 1 : 0; };
    document.addEventListener('click', e => {
      const b = e.target.closest('[data-layout],[data-theme-flip]'); if (!b) return;
      if (b.hasAttribute('data-theme-flip')) return flipTheme();
      clearInterval(wait);
      if (scrollY < innerHeight * .2) return set(b.dataset.layout);
      // chosen from further down: go up to the hero first, so the change is seen
      lenis ? lenis.scrollTo(0, { duration: 1.1, force: true }) : scrollTo({ top: 0, behavior: reduce ? 'instant' : 'smooth' });
      const m = b.dataset.layout, t0 = performance.now(); wait = setInterval(() => { if (scrollY < innerHeight * .2 || performance.now() - t0 > 3000){ clearInterval(wait); set(m); } }, 60);
    });
    document.querySelectorAll('.hf-c').forEach(e => { e.innerHTML = html(); }); mark();

    // sizes: the text keeps its height, the row gets what is left (up to a share of the window), and the text is centred above it
    const S = { cell: 0, card: 0, pitch: 1, total: 1, y: 0, lift: 0 }, rowEl = document.querySelector('.hf-row'), lines = document.querySelector('.hf-cells');
    let key = '', was0 = '';
    const fit = n => {
      const h = centre.offsetHeight, k = [innerWidth, innerHeight, h, n].join(); if (k === key) return S; key = k;
      S.mid = stage.clientWidth / 2;                                    // the scrollbar isn't part of the stage
      const top = 16, foot = innerHeight - 92, room = foot - top;
      S.cell = Math.round(clamp(room - h - 2 * clamp(room * .05, 14, 56), 112, room * .37));
      S.card = S.cell - 2 * (S.cell < 170 ? 16 : HL.pad); S.w = S.card * 16 / 9; S.pitch = Math.round(S.w + 2 * HL.pad);
      S.total = Math.max(S.pitch * n, innerWidth + 2 * S.pitch);        // never shorter than the window
      S.pitch = S.total / Math.max(1, n);
      S.y = foot - S.cell / 2 - innerHeight / 2;
      S.lift = top + (room - S.cell) / 2 - innerHeight * .486 + 38;     // from where the css centres the text in the orbit
      rowEl.style.height = S.cell + 'px'; lines.style.setProperty('--p', S.pitch + 'px');
      return S; };
    return {
      html, k: 0,
      ease: x => easeInOutCubic(clamp(x)),
      // one picture's share of the change: those at the front go first, the ones at the back of the ring last
      at(a){ return t <= 0 ? 0 : t >= 1 ? 1 : easeInOutCubic(clamp(t * (1 + HL.stagger) - HL.stagger * Math.abs(a) / Math.PI)); },
      tick(dt, n){
        const live = on() && !isList(V), goal = mode === 'row' ? 1 : 0;
        if (t !== goal) t = introDone ? clamp(t + Math.sign(goal - t) * dt / HL.dur) : goal;
        this.k = live ? easeInOutCubic(t) : 0;
        if (live && (t > 0 || goal)) fit(n);
        if (was0 !== (was0 = key + (t === goal ? goal : '')) && t === goal) requestAnimationFrame(() => requestAnimationFrame(measureMark));   // the text has moved: the logo reveal needs to know where it ends up
        return this.k > 0 || (live && t > 0) ? S : null; },
      // the lines between the pictures, half way between two of them (15: where the row's own box starts)
      lines(x){ put(lines, 'transform', `translateX(${(((x - 15 + S.pitch / 2) % S.pitch + S.pitch) % S.pitch - S.pitch).toFixed(2)}px)`); },
    };
  })();
