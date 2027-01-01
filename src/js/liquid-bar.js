  // ---- liquid glass (desktop): the menu bar and the work toggle are cut from one sheet of glass. At first there is only the menu
  // bar; once the visitor is into the work, the sheet stretches, pinches and splits, and the toggle comes away on the left. Going
  // back up, the two flow together again. The sheet (.lq) carries the blur and tint and is clipped to the outline drawn here each
  // frame of the move; the bars above it carry only their text. In Chromium the edges also bend what is behind them, like a lens
  // (other browsers don't support that in backdrop-filter and get the same glass without the bend).
  const LQ = { bend: 8, edge: 12, dark: { bend: 26, edge: 15 }, showAt: .2 };        // px the edge bends the picture by · how far in the bend reaches, px (and both in dark) · how far into the work the toggle comes, in screens
  const liquidBar = (() => {
    const dock = $('dock'), NS = 'http://www.w3.org/2000/svg', GAP = 8, PAD = 28;
    const box = document.createElement('div'); box.className = 'lq'; box.setAttribute('aria-hidden', 'true');
    box.innerHTML = `<div class="lq-glass"><svg><path class="lq-in"/></svg></div><svg class="lq-rim"><defs><linearGradient id="lqRim" x1="0" y1="0" x2="1" y2="1"><stop offset="0"/><stop offset=".35"/><stop offset=".65"/><stop offset="1"/></linearGradient>
      <filter id="lqLens" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB"><feImage result="m" x="0" y="0" preserveAspectRatio="none"/><feDisplacementMap in="SourceGraphic" in2="m" xChannelSelector="R" yChannelSelector="G"/></filter></defs><path class="lq-line"/><path class="lq-hi"/></svg>`;
    dock.before(box);
    const glass = box.firstElementChild, paths = box.querySelectorAll('.lq-in,.lq-line,.lq-hi'), map = box.querySelector('feImage'), disp = box.querySelector('feDisplacementMap');
    const lens = !!(navigator.userAgentData && navigator.userAgentData.brands.some(b => b.brand === 'Chromium')) && !matchMedia('(prefers-reduced-transparency: reduce)').matches;
    let row = null, d = 0, w = 0, H = 0, R = 12, W = 0;       // bar width, toggle width, height, corner, sheet width
    let s = 0, v = 0, goal = 0, joined = true, tail = 0, raf = 0, prev = 0, on = false, flip = 0;

    // the outline: one bar while joined (with a waist once a gap opens), two when apart (with drops that draw back)
    const outline = (tl, nl, g) => {
      const r = R, m = H / 2, k = r * .45, n = nl + d;
      const open = x => `M${x + r} 0`, close = x => `H${x + r}C${x + k} ${H} ${x} ${H - k} ${x} ${H - r}V${r}C${x} ${k} ${x + k} 0 ${x + r} 0Z`, end = `H${n - r}C${n - k} 0 ${n} ${k} ${n} ${r}V${H - r}C${n} ${H - k} ${n - k} ${H} ${n - r} ${H}`;
      if (!row || g <= 0) return open(Math.min(tl, nl)) + end + close(Math.min(tl, nl));
      const t = tl + w, x = t + g / 2;
      if (joined){ const y = m * Math.min(1, g / joined) * .96, a = r * .9;
        return open(tl) + `H${t - a}C${t} 0 ${x - g * .3} ${y} ${x} ${y}S${nl} 0 ${nl + a} 0` + end + `H${nl + a}C${nl} ${H} ${x + g * .3} ${H - y} ${x} ${H - y}S${t} ${H} ${t - a} ${H}` + close(tl); }
      const q = tail, side = (e, z) => `C${e - z * k} 0 ${e} ${k} ${e} ${r}C${e} ${m - 5} ${e + z * q} ${m - 3} ${e + z * q} ${m}S${e} ${m + 5} ${e} ${H - r}C${e} ${H - k} ${e - z * k} ${H} ${e - z * r} ${H}`;
      return open(tl) + `H${t - r}` + side(t, 1) + close(tl) + `M${nl + r} 0` + end + `H${nl + r}C${nl + k} ${H} ${nl} ${H - k} ${nl} ${H - r}C${nl} ${m + 5} ${nl - q} ${m + 3} ${nl - q} ${m}S${nl} ${m - 5} ${nl} ${r}C${nl} ${k} ${nl + k} 0 ${nl + r} 0Z`;
    };
    const spots = () => { const c = W / 2, shift = row ? (w + GAP) / 2 : 0, nl = c - d / 2 + s * shift, tl = c - d / 2 - s * shift; return { shift, nl, tl, g: nl - tl - w }; };
    const draw = () => {
      const { shift, nl, tl, g } = spots(), p = outline(tl, nl, g);
      glass.style.clipPath = `path("${p}")`; paths.forEach(e => e.setAttribute('d', p));
      dock.style.translate = s ? `${(s * shift).toFixed(2)}px 0` : '';
      if (!row) return;
      row.style.translate = `${(tl - W / 2).toFixed(2)}px 0`;
      const a = clamp((s - .55) / .4), over = Math.max(0, -g);
      row.style.visibility = on && a > 0 ? 'visible' : 'hidden'; row.style.opacity = on ? a : 0;
      row.style.filter = a < 1 ? `blur(${((1 - a) * 6).toFixed(1)}px)` : ''; row.style.clipPath = over ? `inset(0 ${over.toFixed(1)}px 0 0)` : '';
      row.classList.toggle('free', !joined); dock.classList.toggle('melt', joined && s > .001); };

    // the lens: near an edge, the picture behind is taken from further in, more so the closer to the edge
    const lq = () => document.documentElement.dataset.theme === 'dark' ? LQ.dark : LQ;
    const bend = k => { const px = lq().bend, url = lens && k > 0 && px > 0; flip ^= 1; disp.setAttribute('scale', (px * 2 * k).toFixed(1));
      glass.style.setProperty('--lens', url ? `url(#lqLens) brightness(${flip ? 1 : 1.0001})` : 'brightness(1)'); };   // the tiny change makes the browser redraw it
    const mapLens = () => { if (!lens || !W) return;
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const cx = cv.getContext('2d'), im = cx.createImageData(W, H), D = im.data, B = lq().edge;
      const { nl, tl, g } = spots(), bars = row && g > 0 ? [[tl, tl + w], [nl, nl + d]] : [[nl, nl + d]];
      for (let y = 0, o = 0; y < H; y++) for (let x = 0; x < W; x++, o += 4){
        let X = 0, Y = 0; const b = bars.find(b => x >= b[0] && x < b[1]);
        if (b){ const hx = (b[1] - b[0]) / 2, px = x + .5 - b[0] - hx, py = y + .5 - H / 2, qx = Math.abs(px) - hx + B, qy = Math.abs(py) - H / 2 + B, ax = Math.max(qx, 0), ay = Math.max(qy, 0), l = Math.hypot(ax, ay);
          if (l > 0){ const f = Math.min(1, l / B), e = 1 - Math.sqrt(1 - f * f * .98); X = -Math.sign(px) * ax / l * e; Y = -Math.sign(py) * ay / l * e; } }
        D[o] = 127.5 + X * 127; D[o+1] = 127.5 + Y * 127; D[o+2] = 128; D[o+3] = 255; }
      cx.putImageData(im, 0, 0); map.setAttribute('href', cv.toDataURL()); map.setAttribute('width', W); map.setAttribute('height', H); };
    let ramp = 0; const settle = () => { mapLens(); cancelAnimationFrame(ramp); if (!lens) return; const t0 = performance.now();
      const go = now => { const k = reduce ? 1 : clamp((now - t0) / 260); bend(k * (2 - k)); if (k < 1) ramp = requestAnimationFrame(go); }; ramp = requestAnimationFrame(go); };

    // a spring: a little past the end, so the gap opens wide enough to break, then settles
    const step = now => { let dt = Math.min(.032, (now - prev) / 1000); prev = now;
      for (let i = 0; i < 4; i++){ v += ((goal - s) * 130 - v * (goal ? 16 : 20)) * dt / 4; s += v * dt / 4; }
      if (!goal && s < 0){ s = 0; v = 0; }
      const { g } = spots();
      if (goal){ if (joined && g >= joined){ joined = 0; tail = g / 2; } if (!joined) tail *= Math.exp(-dt / .055); }
      else if (!joined){ tail = clamp((GAP - g) / 3) * g / 2; if (g <= 5) joined = 5; }
      const done = Math.abs(goal - s) < .0006 && Math.abs(v) < .01 && tail < .1;
      if (done){ s = goal; v = tail = 0; joined = goal ? 0 : 12; }
      draw(); if (done){ raf = 0; settle(); } else raf = requestAnimationFrame(step); };
    const jump = () => { cancelAnimationFrame(raf); raf = 0; s = goal; v = tail = 0; joined = goal ? 0 : 12; draw(); settle(); };
    const to = g => { if (goal === g) return; goal = g; if (!on || reduce) return jump();
      cancelAnimationFrame(ramp); bend(0); if (g) joined = joined || 12; if (!raf){ prev = performance.now(); raf = requestAnimationFrame(step); } };

    const layout = () => { if (!V || isList(V)){ dock.style.translate = ''; return; }
      d = dock.offsetWidth; H = dock.offsetHeight; R = parseFloat(getComputedStyle(dock).borderTopLeftRadius) || 12; w = 0;
      if (row){ row.style.width = ''; w = Math.ceil(row.getBoundingClientRect().width / 2) * 2; row.style.width = w + 'px'; }
      W = d + (row ? w + GAP : 0) + PAD * 2; box.style.width = W + 'px'; box.style.height = H + 'px'; box.style.marginLeft = -W / 2 + 'px';
      if (!row) goal = 0; if (raf) draw(); else jump(); };
    'ResizeObserver' in window && new ResizeObserver(layout).observe(dock);
    document.fonts && document.fonts.ready.then(layout);
    return {
      layout, refresh: () => { if (!raf) settle(); },
      toggle(el){ if (row === el) return; if (row) row.remove(); row = el; if (el) dock.before(el); layout(); },
      // every frame: whether the bar is up, and how far into the work the page is (in screens)
      tick(bar, into){
        if (bar !== on){ on = bar; box.classList.toggle('show', bar); if (!bar && raf) jump(); else draw(); }
        if (row && bar) to(into > (goal ? -.05 : LQ.showAt) ? 1 : 0); else if (goal && !bar) to(0); },
    };
  })();
