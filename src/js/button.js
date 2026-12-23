  // ---- main button (.btn): draws the rails, dots and inner frame, and runs the hover. Styles and states: src/css/button.css.
  // The colour wave follows the pointer: it runs in from the side the pointer comes from, sits under it, and leaves by the side it exits.
  // Long press: the letters come loose. Each is a rigid body in Matter.js (mass, collisions, friction, spin), the cursor is a magnet and the
  // inner frame is a wall. Let go, or leave them stuck against the wall, and springs carry them back in line.
  function loadPhysics(){
    return loadPhysics.p = loadPhysics.p || new Promise((ok, no) => { if (window.Matter) return ok(); const t = document.createElement('script'); t.src = 'vendor/matter.min.js'; t.onload = ok; t.onerror = () => { loadPhysics.p = null; no(); }; document.head.appendChild(t); });
  }
  // Everything is worked out from the button's size, and the loop only runs while a button is lit.
  function ctaButton(el){
    const label = el.querySelector('.btn-l'); if (!label || el._btn) return; el._btn = true;
    const NS = 'http://www.w3.org/2000/svg', id = 'btnG' + (ctaButton.n = (ctaButton.n || 0) + 1);
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    const mk = (tag, cls, attrs, to) => { const n = document.createElementNS(NS, tag); if (cls) n.setAttribute('class', cls); for (const k in attrs) n.setAttribute(k, attrs[k]); to.appendChild(n); return n; };
    const svg = mk('svg', 'btn-fx', { 'aria-hidden': 'true', focusable: 'false' }, el), defs = mk('defs', '', {}, svg);
    // inner frame's gradient, mirrored about its centre: red · pink · purple · blue · purple · pink · red
    const grad = mk('linearGradient', '', { id, gradientUnits: 'userSpaceOnUse' }, defs);
    [['0', 'btn-1'], ['.109', 'btn-1'], ['.17', 'btn-2'], ['.272', 'btn-3'], ['.5', 'btn-core'], ['.728', 'btn-3'], ['.83', 'btn-2'], ['.891', 'btn-1'], ['1', 'btn-1']]
      .forEach(([offset, c]) => { mk('stop', '', { offset }, grad).style.stopColor = `var(--${c})`; });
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
    const s = { w: 0, vw: 0, wT: 0, m: 1, cx: 0, cy: 0, spin: 0, r0: 15, px: 0, py: 0, mx: 0, my: 0, hot: 0, inside: false, down: false, t0: 0, held: false, key: false, t: 0, raf: 0, bx: 0, by: 0, bo: 0, gh: 0 };
    const off = () => el.disabled || el.getAttribute('aria-disabled') === 'true' || !el.classList.contains('btn');
    const span = () => label.offsetWidth*NX + label.offsetHeight*NY;
    const lbl = () => Math.max(-6, Math.min(span() + 6, (s.px - label.offsetLeft)*NX + (s.py - label.offsetTop)*NY));

    // the letters move one by one, so the label is split; behind them sit a blurred copy (the smear) and a soft pool of the gradient.
    // The text itself stays whole for screen readers (aria-label) and in textContent (the copy is drawn from data-c).
    let L = [];
    const blur = document.createElement('span'); blur.className = 'btn-blur'; blur.setAttribute('aria-hidden', 'true');
    const pool = document.createElement('b'), ghost = document.createElement('span'); blur.append(pool, ghost); el.appendChild(blur);
    function split(){
      const on = el.classList.contains('btn'), has = !!label.querySelector('i'); if (on === has) return;
      const text = label.textContent; L = []; ghost.textContent = '';
      if (!on){ label.textContent = text; el.removeAttribute('aria-label'); return; }
      el.setAttribute('aria-label', text); label.textContent = '';
      [...text].forEach(c => { const n = document.createElement('i'), g = document.createElement('i'); n.textContent = c; g.dataset.c = c; label.appendChild(n); ghost.appendChild(g);
        L.push({ n, g, blank: !c.trim(), x: 0, y: 0, a: 0, ox: 0 }); });
      measure();
    }
    // home position and ink box of every letter (the visible shape, not the text cell), so they collide where they look like they do
    function measure(){
      const c = measure.c = measure.c || document.createElement('canvas').getContext('2d'), cs = getComputedStyle(label); c.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      const top = label.offsetTop, left = label.offsetLeft, f = c.measureText('H'), lh = label.offsetHeight, base = top + (lh + f.fontBoundingBoxAscent - f.fontBoundingBoxDescent)/2;
      L.forEach(l => { l.ox = l.n.offsetLeft; if (l.blank) return;
        const m = c.measureText(cs.textTransform === 'uppercase' ? l.n.textContent.toUpperCase() : l.n.textContent), x0 = left + l.ox - m.actualBoundingBoxLeft, x1 = left + l.ox + m.actualBoundingBoxRight, y0 = base - m.actualBoundingBoxAscent, y1 = base + m.actualBoundingBoxDescent;
        l.bw = x1 - x0; l.bh = y1 - y0; l.hx = (x0 + x1)/2; l.hy = (y0 + y1)/2;
        l.n.style.transformOrigin = l.g.style.transformOrigin = `${(l.hx - left - l.ox).toFixed(2)}px ${(l.hy - top).toFixed(2)}px`; });
      ghost.style.left = left + 'px'; ghost.style.top = top + 'px';
    }

    let P = null;                                                                  // the physics world, only while letters are loose
    function grab(){
      const M = window.Matter, O = ctaButton.opt; if (!M || off()) return;
      s.held = true; s.stuck = 0;
      if (!P){
        const T = 80, i = IN + .5, wall = (x, y, w, h) => M.Bodies.rectangle(x, y, w, h, { isStatic: true, friction: .3, restitution: 0 });
        P = { e: M.Engine.create({ gravity: { x: 0, y: 0 }, positionIterations: 10, velocityIterations: 8 }), acc: 0 };
        P.b = L.filter(l => !l.blank).map(l => { const b = M.Bodies.rectangle(l.hx, l.hy, l.bw, l.bh, { chamfer: { radius: 1 }, friction: .25, frictionAir: .02, restitution: O.bounce, density: .001, slop: .02 }); b.l = l; return b; });
        M.Composite.add(P.e.world, [wall(W/2, i - T/2, W + 2*T, T), wall(W/2, H - i + T/2, W + 2*T, T), wall(i - T/2, H/2, T, H + 2*T), wall(W - i + T/2, H/2, T, H + 2*T), ...P.b]);
      }
      loose();
    }
    function loose(){ P.b.forEach(b => { b.home = false; b.frictionAir = .02; b.collisionFilter.mask = 0xFFFFFFFF; }); s.stuck = 0; s.gone = false; }
    // springs take over, a few ms apart, nearest to the cursor last. Letters pass through each other on the way back, or they'd jam
    function settle(){ s.gone = true; s.ax = s.mx; s.ay = s.my;
      const far = [...P.b].sort((a, b) => Math.hypot(b.position.x - s.px, b.position.y - s.py) - Math.hypot(a.position.x - s.px, a.position.y - s.py));
      far.forEach((b, i) => { b.home = true; b.wait = i*22; }); }
    function drop(){ s.down = false; clearTimeout(s.timer); if (s.held){ s.held = false; if (P && !s.gone) settle(); } }

    function physics(dt){
      if (!P) return true;
      const M = window.Matter, O = ctaButton.opt, STEP = 1000/120, V = 1000/60;    // Matter gives velocity per 1/60 s
      P.acc = Math.min(P.acc + dt*1000, 50); let speed = 0;
      for (; P.acc >= STEP; P.acc -= STEP){
        P.b.forEach(b => {
          const m = b.mass;
          if (b.home && (b.wait -= STEP) <= 0){                                    // damped spring to its place in the word, and one for its angle
            b.collisionFilter.mask = 0; b.frictionAir = 0; const v = M.Body.getVelocity(b), k = .00034, c = .0185, turn = Math.round(b.angle/(2*Math.PI))*2*Math.PI;
            M.Body.applyForce(b, b.position, { x: m*((b.l.hx - b.position.x)*k - v.x/V*c), y: m*((b.l.hy - b.position.y)*k - v.y/V*c) });
            b.torque += b.inertia*((turn - b.angle)*k - M.Body.getAngularVelocity(b)/V*c);
          } else if (!b.home){                                                     // the magnet: falls off with the square of the distance, softened up close
            const dx = s.px - b.position.x, dy = s.py - b.position.y, d = Math.hypot(dx, dy) || .01, a = O.pull*1e-4*4900/(d*d + 4900)*Math.min(1, d/12);
            M.Body.applyForce(b, b.position, { x: m*a*dx/d, y: m*a*dy/d });
          }
        });
        M.Engine.update(P.e, STEP);
      }
      let rest = true;
      P.b.forEach(b => { const l = b.l; l.x = b.position.x - l.hx; l.y = b.position.y - l.hy; l.a = b.angle; const v = M.Body.getSpeed(b)/V; speed += v/P.b.length;
        if (!b.home || Math.abs(l.x) + Math.abs(l.y) > .12 || v > .003 || Math.abs(Math.sin(b.angle)) > .01) rest = false; });
      const out = s.px < 0 || s.py < 0 || s.px > W || s.py > H;
      if (s.held && !s.gone){ s.stuck = out && speed < .045 ? s.stuck + dt : 0; if (s.stuck > O.hold) settle(); }   // can't get out: give up
      else if (s.held && s.gone && Math.hypot(s.mx - s.ax, s.my - s.ay) > 26) loose();                               // the cursor moved on: caught again
      if (rest && !s.held){ M.Engine.clear(P.e); P = null; L.forEach(l => { l.x = l.y = l.a = 0; }); return true; }
      return false;
    }
    // the blurred colour behind the button: barely there on hover, a touch more while the letters are loose
    function glowing(dt){
      const k = 1 - Math.exp(-dt/.16), by = s.inside || s.down, on = by || s.key, G = ctaButton.opt.glow;
      const x = by ? Math.max(6, Math.min(W - 6, s.px)) : 19, y = by ? Math.max(4, Math.min(H - 4, s.py)) : 4;
      if (on){ if (s.bo < .01){ s.bx = x; s.by = y; } s.bx += (x - s.bx)*k; s.by += (y - s.by)*k; }
      const e = 1 - Math.exp(-dt/.22), loose = s.held && !s.gone;
      s.bo += ((loose ? .5 : on ? .36 : 0)*G - s.bo)*e; s.gh += ((loose ? .3 : 0)*G - s.gh)*e; return s.bo < .01 && s.gh < .01;
    }
    function paint(){
      label.style.setProperty('--m', s.m.toFixed(3)); ghost.style.setProperty('--m', s.m.toFixed(3));
      L.forEach(l => {
        if (l.blank) return;
        const w = (s.w - (l.ox + l.x)*NX - l.y*NY).toFixed(2) + 'px';                                // the wave stays put in space: letters pass through it
        l.n.style.setProperty('--w', w); l.g.style.setProperty('--w', w);
        const moved = l.x || l.y || l.a, dx = s.px - l.hx - l.x, dy = s.py - l.hy - l.y, d = Math.hypot(dx, dy) || 1, lead = P ? Math.min(24, d*.4)/d : 0, a = `rotate(${l.a.toFixed(4)}rad)`;
        l.n.style.transform = moved ? `translate(${l.x.toFixed(2)}px,${l.y.toFixed(2)}px) ${a}` : '';
        l.g.style.transform = `translate(${(l.x + dx*lead).toFixed(2)}px,${(l.y + dy*lead).toFixed(2)}px) ${a} scale(1.5)`;   // the smear runs ahead, out over the edge
      });
      ghost.style.opacity = Math.min(1, s.gh).toFixed(3); pool.style.opacity = Math.min(1, s.bo).toFixed(3);
      pool.style.transform = `translate(${s.bx.toFixed(1)}px,${s.by.toFixed(1)}px)`;
      const a = 1.061 + s.spin, dx = Math.cos(a)*34.7, dy = Math.sin(a)*34.7;      // 1.061 rad: the design's angle
      grad.setAttribute('x1', (s.cx - dx).toFixed(2)); grad.setAttribute('y1', (s.cy - dy).toFixed(2)); grad.setAttribute('x2', (s.cx + dx).toFixed(2)); grad.setAttribute('y2', (s.cy + dy).toFixed(2));
      dots.forEach((d, i) => { const near = s.key ? 0 : Math.max(0, 1 - Math.hypot(s.px - at[i][0], s.py - at[i][1])/60); d.setAttribute('r', (1.5 + 1.3*near*s.hot).toFixed(2)); });
    }
    function tick(now){
      const dt = Math.min(.034, (now - s.t)/1000 || .016); s.t = now;
      if (s.inside || s.down) locate();                                            // the page may scroll under a still cursor
      const lit = s.inside || s.down || s.held || s.key, k = 1 - Math.exp(-dt/.12);
      if (lit) s.wT = s.key && !s.inside && !s.down ? s.r0 + 5*Math.sin(now/900) : lbl() + 4*Math.sin(now/700);
      s.vw += ((s.wT - s.w)*70 - s.vw*15)*dt; s.w += s.vw*dt;                      // spring, settles in about half a second
      s.m += (1 - s.m)*(1 - Math.exp(-dt/.22));
      s.hot += ((lit ? 1 : 0) - s.hot)*k;
      const by = s.inside || s.down, gx = by ? s.px : s.key ? W*.48 : s.cx, gy = by ? s.py : s.key ? H*.3 : s.cy;
      s.cx += (gx - s.cx)*k; s.cy += (gy - s.cy)*k; s.spin += dt*.7;
      const home = physics(dt), dark = glowing(dt);
      if (!lit && home && dark && (s.w < -PAD + 4 || s.w > span() + PAD - 4) && s.hot < .02){ s.bo = s.gh = 0; paint(); el.classList.remove('live'); s.raf = 0; return; }
      paint(); s.raf = requestAnimationFrame(tick);
    }
    function locate(){ const r = el.getBoundingClientRect(); if (!r.width || !W) return; s.px = (s.mx - r.left)*W/r.width; s.py = (s.my - r.top)*H/r.height; }
    function aim(e){ s.mx = e.clientX; s.my = e.clientY; locate(); }
    function light(fromRight){
      layout(); s.r0 = rest();
      if (!el.classList.contains('live')){ measure(); s.w = fromRight ? span() + PAD : -PAD; s.vw = 0; s.hot = 0; s.cx = s.px; s.cy = s.py; s.spin = 0; }
      if (!el.classList.contains('on')) el.classList.toggle('from-r', fromRight);
      el.classList.add('live', 'on');
      if (still.matches){ s.w = s.r0; s.cx = W*.48; s.cy = H*.3; s.hot = 0; s.m = 1; s.bx = 19; s.by = 4; s.bo = .36; paint(); return; }        // no movement: the design's own hover
      if (!s.raf){ s.t = performance.now(); s.raf = requestAnimationFrame(tick); }
    }
    function dim(toRight){
      el.classList.remove('on');
      if (still.matches){ el.classList.remove('live'); return; }
      s.wT = toRight ? span() + PAD + 12 : -PAD - 12;
    }
    el.addEventListener('pointerenter', e => { if (off() || e.pointerType === 'touch') return; aim(e); s.inside = true; light(s.px > W/2); if (!still.matches) loadPhysics().catch(() => {}); });
    el.addEventListener('pointerleave', e => { if (!s.inside) return; aim(e); s.inside = false; if (!s.key && !s.held) dim(s.px > W/2); });
    el.addEventListener('focus', () => { if (!off() && el.matches(':focus-visible')){ s.key = true; light(false); } });
    el.addEventListener('blur', () => { if (s.key){ s.key = false; if (!s.inside && !s.held) dim(true); } });
    el.addEventListener('pointerdown', e => {
      if (off() || e.button) return;
      s.m = 1.7; s.ate = false;                                                    // press: the wave swells, then settles
      if (still.matches) return;
      aim(e); s.id = e.pointerId; s.touch = e.pointerType === 'touch'; s.down = true; s.t0 = performance.now(); s.ax = s.mx; s.ay = s.my; light(s.px > W/2);
      const ready = loadPhysics().catch(() => {});
      clearTimeout(s.timer); s.timer = setTimeout(() => ready.then(() => { if (!s.down || !window.Matter) return; s.ate = true; try { el.setPointerCapture(s.id); } catch(_){} grab(); }), ctaButton.opt.press*1000);
    });
    addEventListener('pointermove', e => { if (!s.down || e.pointerId !== s.id) return; aim(e); if (s.touch && !s.held && Math.hypot(s.mx - s.ax, s.my - s.ay) > 10) up(); }, { passive: true });
    function up(e){ if (!s.down || (e && e.pointerId !== s.id)) return; drop(); if (s.ate) setTimeout(() => { s.ate = false; }, 60);
      if (s.touch || !s.inside) setTimeout(() => { if (!s.down && !s.inside && !s.key) dim(s.px > W/2); }, s.touch ? 220 : 0); }   // touch has no hover: the wave passes through once
    addEventListener('pointerup', up); addEventListener('pointercancel', up); addEventListener('blur', () => up());
    el.addEventListener('dragstart', e => e.preventDefault());
    el.addEventListener('contextmenu', e => { if (s.down && s.touch) e.preventDefault(); });
    el.addEventListener('touchmove', e => { if (s.held) e.preventDefault(); }, { passive: false });                // holding: the page stays put
    el.addEventListener('click', e => { if (s.ate){ s.ate = false; e.preventDefault(); e.stopImmediatePropagation(); } }, true);   // a long press isn't a click
    el.addEventListener('click', e => {
      if (!(el.disabled || el.getAttribute('aria-disabled') === 'true')) return;
      e.preventDefault(); e.stopPropagation(); el.classList.remove('no'); void el.offsetWidth; el.classList.add('no');
    }, true);
    el.addEventListener('animationend', e => { if (e.animationName === 'btn-no') el.classList.remove('no'); });
    split(); new MutationObserver(split).observe(label, { childList: true }); new MutationObserver(split).observe(el, { attributes: true, attributeFilter: ['class'] });
    if ('lit' in el.dataset){ s.w = rest(); s.cx = W*.48; s.cy = H*.3; s.key = true; s.bx = 19; s.by = 4; s.bo = .36; el.classList.add('live', 'on'); paint(); s.key = false; }   // held lit, for the style guide
    // switched off while lit
    new MutationObserver(() => { if (off() && (s.inside || s.held || s.key)){ drop(); s.inside = s.key = false; dim(true); } }).observe(el, { attributes: true, attributeFilter: ['aria-disabled', 'disabled'] });
  }
  ctaButton.opt = { press: .3, pull: 24, bounce: .35, hold: .9, glow: 1 };   // s to hold before the letters come loose · magnet strength · how springy a hit is · s stuck before they give up · blur strength
  document.querySelectorAll('.cta,.dock-cta').forEach(ctaButton);
