  // ---- hero layout (framed hero, desktop): the pictures circle the headline (orbit) or run past under it in one endless line (row).
  // The row is the ring unrolled: each picture's angle round the ring becomes its place along the line, so the same spin, drag and
  // scroll nudge move both, and the join is always off screen. The headline moves up to make room, and the row sits in the
  // hero's frame like the logo strip does: a line above it, and lines between the pictures that travel with them.
  const HL = { dur: 1.15, stagger: .3, pad: 16 };       // seconds to change over · how much later the furthest pictures leave · space between a picture and its lines, px
  const heroLayout = (() => {
    const ICON = {
      orbit: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><g class="io"><rect x="10.1" y="1.5" width="3.8" height="3.8" rx=".6"/><rect x="17.5" y="5.8" width="3.8" height="3.8" rx=".6"/><rect x="17.5" y="14.4" width="3.8" height="3.8" rx=".6"/><rect x="10.1" y="18.7" width="3.8" height="3.8" rx=".6"/><rect x="2.7" y="14.4" width="3.8" height="3.8" rx=".6"/><rect x="2.7" y="5.8" width="3.8" height="3.8" rx=".6"/></g></svg>',
      row: '<svg class="ir" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><g><rect x="-3.5" y="7.5" width="9" height="9" rx=".8"/><rect x="7.5" y="7.5" width="9" height="9" rx=".8"/><rect x="18.5" y="7.5" width="9" height="9" rx=".8"/><rect x="29.5" y="7.5" width="9" height="9" rx=".8"/></g></svg>',
      light: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><g><path d="M19.30 12.00L21.60 12.00M17.16 17.16L18.79 18.79M12.00 19.30L12.00 21.60M6.84 17.16L5.21 18.79M4.70 12.00L2.40 12.00M6.84 6.84L5.21 5.21M12.00 4.70L12.00 2.40M17.16 6.84L18.79 5.21"/></g></svg>',
      dark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><g><path d="M20 14.2A8.2 8.2 0 0 1 9.8 4a8.2 8.2 0 1 0 10.2 10.2z"/></g></svg>' };
    let mode = 'orbit', t = 0;
    try { if (sessionStorage.getItem('heroLayout') === 'row'){ mode = 'row'; t = 1; } } catch(e){}
    if (innerHeight < 560) t = 1;
    const root = document.documentElement, on = () => root.classList.contains('hero-x');
    const now = () => innerHeight < 560 ? 'row' : mode;      // a window this short has no room for text inside the ring: the row, whatever the choice (which is kept)
    // two switches, Orbit / Row and Light / Dark: in the hero's strip
    const seg = (label, name, items) => `<span class="hc" role="group" aria-label="${label}"><i aria-hidden="true"></i>${items.map(([k, l, icon]) => `<button type="button" data-${name}="${k}" aria-label="${l}" title="${l}">${icon}</button>`).join('')}</span>`;
    const modeSeg = seg('Colour mode', 'mode', [['light', 'Light mode', ICON.light], ['dark', 'Dark mode', ICON.dark]]);
    const html = () => seg('Hero layout', 'layout', [['orbit', 'Orbit layout', ICON.orbit], ['row', 'Row layout', ICON.row]]) + modeSeg;
    // the block under the choice in use: the edge in front moves faster than the one behind, so it stretches on the way
    const slide = () => document.querySelectorAll('.hc').forEach(h => { const b = h.querySelector('[aria-pressed="true"]'), i = h.firstElementChild; if (!b || !b.offsetWidth) return;
      const l = b.offsetLeft, r = h.clientWidth - l - b.offsetWidth; i.classList.toggle('back', l < (i._l || 0)); i._l = l; i.style.left = l + 'px'; i.style.right = r + 'px'; });
    const mark = () => { root.classList.toggle('hl-row', now() === 'row'); const dark = root.dataset.theme === 'dark';
      document.querySelectorAll('[data-layout]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.layout === now())));
      document.querySelectorAll('.hc [data-mode]').forEach(b => b.setAttribute('aria-pressed', String((b.dataset.mode === 'dark') === dark))); slide(); };
    addEventListener('resize', () => requestAnimationFrame(mark)); document.fonts && document.fonts.ready.then(slide);
    const set = m => { if (m === mode) return; mode = m; try { sessionStorage.setItem('heroLayout', m); } catch(e){} mark(); if (reduce) t = m === 'row' ? 1 : 0; };
    document.addEventListener('click', e => {
      const h = e.target.closest('.hc'), b = h && h.querySelector('button[aria-pressed="false"]'); if (!b) return;   // two choices: a press anywhere flips it
      if (b.dataset.mode) return flipTheme();
      set(b.dataset.layout);
    });
    document.querySelectorAll('.hf-c').forEach(e => { e.innerHTML = html(); }); document.getElementById('dockMode').innerHTML = '<span aria-hidden="true">Appearance</span>' + modeSeg; mark();
    // under the cursor each icon moves: the orbit's dots circle round (staying upright), the row's pictures run past, the sun's rays turn, the moon rocks.
    // One turn of the loop ends exactly where it began, so on leaving it plays to the end of that turn and rests in place.
    if (!reduce) document.querySelectorAll('.hc button').forEach(b => {
      const g = b.querySelector('g'), kind = b.dataset.layout || b.dataset.mode; let run = [];
      const parts = { orbit: [[g, 'rotate(60deg)'], ...[...g.children].map(d => [d, 'rotate(-60deg)'])], row: [[g, 'translateX(-11px)']], light: [[g, 'rotate(45deg)']], dark: [[g, 'rotate(-16deg)', 'rotate(10deg)', 'none']] }[kind];
      const time = { orbit: 700, row: 900, light: 900, dark: 1500 }[kind], easing = kind === 'dark' ? 'ease-in-out' : 'linear';
      b.addEventListener('pointerenter', e => { if (e.pointerType === 'touch') return;
        if (run.some(a => a.playState === 'running')) return run.forEach(a => a.effect.updateTiming({ iterations: Infinity }));
        run = parts.map(([el, ...to]) => el.animate(['none', ...to].map(transform => ({ transform, easing })), { duration: time, iterations: Infinity })); });
      b.addEventListener('pointerleave', () => run.forEach(a => { const n = a.effect.getComputedTiming().currentIteration; if (n != null) a.effect.updateTiming({ iterations: n + 1 }); })); });

    // sizes: the text keeps its height, the row gets what is left (up to a share of the window), and the text is centred above it
    const S = { cell: 0, card: 0, pitch: 1, total: 1, y: 0, lift: 0 }, rowEl = document.querySelector('.hf-row'), lines = document.querySelector('.hf-cells');
    let key = '', was0 = '';
    const fit = n => {
      const h = centre.offsetHeight, k = [innerWidth, innerHeight, h, n].join(); if (k === key) return S; key = k;
      S.mid = stage.clientWidth / 2;                                    // the scrollbar isn't part of the stage
      const top = 16, foot = innerHeight - 92, room = foot - top;
      S.cell = Math.round(clamp(room - h - 2 * clamp(room * .03, 14, 40), 112, room * .47));
      S.card = S.cell - 2 * HL.pad; S.w = S.card * 16 / 9; S.pitch = Math.round(S.w + 2 * HL.pad);
      S.total = Math.max(S.pitch * n, innerWidth + 2 * S.pitch);        // never shorter than the window
      S.pitch = S.total / Math.max(1, n);
      S.y = foot - S.cell / 2 - innerHeight / 2;
      S.lift = top + (room - S.cell) / 2 - innerHeight * .486 + 38;     // from where the css centres the text in the orbit
      rowEl.style.height = S.cell + 'px'; lines.style.setProperty('--p', S.pitch + 'px');
      return S; };
    // the row shows the pictures larger than the ring does: once it is in place they are swapped, one by one, for the size it needs
    let have = 1;
    const enlarge = () => { const px = S.w * Math.min(devicePixelRatio || 1, 2), size = px > 1080 ? 'l' : px > 700 ? 'm' : 's'; if (RANK[size] <= have) return; have = RANK[size];
      cards.filter(c => c.img && !c.dummy).reduce((p, c) => p.then(() => sharpen(c, size)), Promise.resolve()); };
    return {
      mark, k: 0,
      ease: x => easeInOutCubic(clamp(x)),
      // one picture's share of the change: those at the front go first, the ones at the back of the ring last
      at(a){ return t <= 0 ? 0 : t >= 1 ? 1 : easeInOutCubic(clamp(t * (1 + HL.stagger) - HL.stagger * Math.abs(a) / Math.PI)); },
      tick(dt, n){
        const live = on() && !isList(V), goal = now() === 'row' ? 1 : 0;
        if (t !== goal) t = introDone ? clamp(t + Math.sign(goal - t) * dt / HL.dur) : goal;
        this.k = live ? easeInOutCubic(t) : 0;
        if (live && (t > 0 || goal)) fit(n);
        if (was0 !== (was0 = key + (t === goal ? goal : '')) && t === goal) requestAnimationFrame(() => requestAnimationFrame(measureMark));   // the text has moved: the logo reveal needs to know where it ends up
        if (this.k === 1 && introDone) enlarge();
        return this.k > 0 || (live && t > 0) ? S : null; },
      // the lines between the pictures, half way between two of them (15: where the row's own box starts)
      lines(x){ put(lines, 'transform', `translateX(${(((x - 15 + S.pitch / 2) % S.pitch + S.pitch) % S.pitch - S.pitch).toFixed(2)}px)`); },
    };
  })();
