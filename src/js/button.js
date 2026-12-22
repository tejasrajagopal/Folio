  // ---- main button (.btn): draws the rails, dots and inner frame, and runs the hover. Styles and states: src/css/button.css.
  // The colour wave follows the pointer: it runs in from the side the pointer enters, sits under it, and leaves by the side it exits.
  // Everything is worked out from the button's size, and the loop only runs while a button is lit.
  function ctaButton(el){
    const label = el.querySelector('.btn-l'); if (!label || el._btn) return; el._btn = true;
    const NS = 'http://www.w3.org/2000/svg', id = 'btnG' + (ctaButton.n = (ctaButton.n || 0) + 1);
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    const mk = (tag, cls, attrs, to) => { const n = document.createElementNS(NS, tag); if (cls) n.setAttribute('class', cls); for (const k in attrs) n.setAttribute(k, attrs[k]); to.appendChild(n); return n; };
    const svg = mk('svg', 'btn-fx', { 'aria-hidden': 'true', focusable: 'false' }, el), defs = mk('defs', '', {}, svg);
    // inner frame's gradient, mirrored about its centre: red · pink · purple · blue · purple · pink · red
    const grad = mk('linearGradient', '', { id, gradientUnits: 'userSpaceOnUse' }, defs);
    [['0', 'red'], ['.109', 'red'], ['.17', 'pink'], ['.272', 'purple'], ['.5', 'blue'], ['.728', 'purple'], ['.83', 'pink'], ['.891', 'red'], ['1', 'red']]
      .forEach(([offset, c]) => { mk('stop', '', { offset }, grad).style.stopColor = `var(--${c}-500)`; });
    const rails = mk('path', 'rail', {}, svg), frame = mk('rect', 'frame', {}, svg), glow = mk('rect', 'glow', { stroke: `url(#${id})` }, svg);
    const pulses = [0,1,2,3].map(() => mk('path', 'pulse', { stroke: `url(#${id})`, pathLength: 1 }, svg));
    const dots = [0,1,2,3].map(() => mk('circle', 'dot', { r: 1.5 }, svg));
    const A = 7.78, B = 11.34, C = 9.56, IN = 3.16;            // rail pair, the dot between them, inner frame inset (Figma)
    let W = 0, H = 0, at = [];
    function layout(){
      const w = el.offsetWidth, h = el.offsetHeight; if (!w || (w === W && h === H)) return; W = w; H = h;
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      rails.setAttribute('d', [A, B, H - B, H - A].map(y => `M0 ${y}H${W}`).join('') + [A, B, W - B, W - A].map(x => `M${x} 0V${H}`).join(''));
      const rx = Math.max(2, parseFloat(getComputedStyle(el).borderTopLeftRadius) - IN - .5);
      [frame, glow].forEach(r => { for (const [k, v] of Object.entries({ x: IN, y: IN, width: W - 2*IN, height: H - 2*IN, rx })) r.setAttribute(k, v); });
      [`M0 ${C}H${W}`, `M${W} ${H - C}H0`, `M${C} ${H}V0`, `M${W - C} 0V${H}`].forEach((d, i) => pulses[i].setAttribute('d', d));
      at = [[C, C], [W - C, C], [C, H - C], [W - C, H - C]];
      dots.forEach((d, i) => { d.setAttribute('cx', at[i][0]); d.setAttribute('cy', at[i][1]); });
    }
    new ResizeObserver(layout).observe(el); layout();

    // the wave runs along the gradient's direction, so positions in the label are projected onto it (nx, ny)
    const NX = .77, NY = .64, PAD = 64;
    const rest = () => parseFloat(getComputedStyle(el).getPropertyValue('--btn-r')) < 50 ? 25 : 15;        // where the design's hover has it (light, dark)
    const s = { w: 0, vw: 0, wT: 0, m: 1, cx: 0, cy: 0, spin: 0, r0: 15, px: 0, py: 0, hot: 0, inside: false, key: false, t: 0, raf: 0 };
    const off = () => el.disabled || el.getAttribute('aria-disabled') === 'true' || !el.classList.contains('btn');
    const span = () => label.offsetWidth*NX + label.offsetHeight*NY;
    const lbl = () => (s.px - label.offsetLeft)*NX + (s.py - label.offsetTop)*NY;
    function paint(){
      label.style.setProperty('--w', s.w.toFixed(2) + 'px'); label.style.setProperty('--m', s.m.toFixed(3));
      const a = 1.061 + s.spin, dx = Math.cos(a)*34.7, dy = Math.sin(a)*34.7;      // 1.061 rad: the design's angle
      grad.setAttribute('x1', (s.cx - dx).toFixed(2)); grad.setAttribute('y1', (s.cy - dy).toFixed(2)); grad.setAttribute('x2', (s.cx + dx).toFixed(2)); grad.setAttribute('y2', (s.cy + dy).toFixed(2));
      dots.forEach((d, i) => { const near = s.key ? 0 : Math.max(0, 1 - Math.hypot(s.px - at[i][0], s.py - at[i][1])/60); d.setAttribute('r', (1.5 + 1.3*near*s.hot).toFixed(2)); });
      label.style.setProperty('--lx', (s.key ? 0 : (s.px/W - .5)*3*s.hot).toFixed(2) + 'px'); label.style.setProperty('--ly', (s.key ? 0 : (s.py/H - .5)*2*s.hot).toFixed(2) + 'px');
    }
    function tick(now){
      const dt = Math.min(.04, (now - s.t)/1000 || .016); s.t = now;
      const lit = s.inside || s.key, k = 1 - Math.exp(-dt/.12);
      if (lit) s.wT = s.key && !s.inside ? s.r0 + 5*Math.sin(now/900) : lbl() + 4*Math.sin(now/700);
      s.vw += ((s.wT - s.w)*70 - s.vw*15)*dt; s.w += s.vw*dt;                      // spring, settles in about half a second
      s.m += (1 - s.m)*(1 - Math.exp(-dt/.22));
      s.hot += ((lit ? 1 : 0) - s.hot)*k;
      const gx = s.key ? W*.48 : s.px, gy = s.key ? H*.3 : s.py;
      s.cx += (gx - s.cx)*k; s.cy += (gy - s.cy)*k; s.spin += dt*.7;
      paint();
      if (!lit && (s.w < -PAD + 4 || s.w > span() + PAD - 4) && s.hot < .02){ el.classList.remove('live'); s.raf = 0; return; }
      s.raf = requestAnimationFrame(tick);
    }
    function point(e){ const r = el.getBoundingClientRect(); s.px = (e.clientX - r.left)*W/(r.width || 1); s.py = (e.clientY - r.top)*H/(r.height || 1); }
    function light(fromRight){
      layout(); s.r0 = rest();
      if (!el.classList.contains('live')){ s.w = fromRight ? span() + PAD : -PAD; s.vw = 0; s.hot = 0; s.cx = s.px; s.cy = s.py; s.spin = 0; }
      el.classList.toggle('from-r', fromRight); el.classList.add('live', 'on');
      if (still.matches){ s.w = s.r0; s.cx = W*.48; s.cy = H*.3; s.hot = 0; s.m = 1; paint(); return; }        // no movement: the design's own hover
      if (!s.raf){ s.t = performance.now(); s.raf = requestAnimationFrame(tick); }
    }
    function dim(toRight){
      el.classList.remove('on');
      if (still.matches){ el.classList.remove('live'); return; }
      s.wT = toRight ? span() + PAD + 12 : -PAD - 12;
    }
    el.addEventListener('pointerenter', e => { if (off() || e.pointerType === 'touch') return; point(e); s.inside = true; light(s.px > W/2); });
    el.addEventListener('pointermove', e => { if (s.inside) point(e); });
    el.addEventListener('pointerleave', e => { if (!s.inside) return; point(e); s.inside = false; if (!s.key) dim(s.px > W/2); });
    el.addEventListener('focus', () => { if (!off() && el.matches(':focus-visible')){ s.key = true; light(false); } });
    el.addEventListener('blur', () => { if (s.key){ s.key = false; if (!s.inside) dim(true); } });
    el.addEventListener('pointerdown', e => {
      if (off()) return;
      s.m = 1.7;                                                                   // press: the wave swells, then settles
      if (e.pointerType === 'touch' && !still.matches){ point(e); light(false); setTimeout(() => dim(true), 220); }   // touch has no hover: one pass through
    });
    el.addEventListener('click', e => {
      if (!(el.disabled || el.getAttribute('aria-disabled') === 'true')) return;
      e.preventDefault(); e.stopPropagation(); el.classList.remove('no'); void el.offsetWidth; el.classList.add('no');
    }, true);
    el.addEventListener('animationend', e => { if (e.animationName === 'btn-no') el.classList.remove('no'); });
    if ('lit' in el.dataset){ s.w = rest(); s.cx = W*.48; s.cy = H*.3; s.key = true; el.classList.add('live', 'on'); paint(); s.key = false; }   // held lit, for the style guide
    // switched off while lit
    new MutationObserver(() => { if (off() && (s.inside || s.key)){ s.inside = s.key = false; dim(true); } }).observe(el, { attributes: true, attributeFilter: ['aria-disabled', 'disabled'] });
  }
  document.querySelectorAll('.cta,.dock-cta').forEach(ctaButton);
