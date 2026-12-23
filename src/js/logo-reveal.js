  // ---- logo reveal (framed hero): the logo is drafted like the headline's words. Guide lines cross the screen and pull in to a
  // frame round it, two pen handles lead the oval as it is drawn in the fire gradient, then it cools to ink from left to right.
  // On desktop that same frame opens out with the pictures and becomes the page's frame; on phones it fades as the logo lifts.
  // While the pictures are still loading the gradient drifts gently. Everything is a function of the intro clock (`it`).
  const LR = { lead: .24, size: 1.9, pad: 18 };   // share of the drawing time given to the guides; logo size while drawn; room inside the frame, px
  const logoReveal = (() => {
    const NS = 'http://www.w3.org/2000/svg', grads = [], box = document.createElement('div');
    box.className = 'lr'; box.setAttribute('aria-hidden', 'true'); box.innerHTML = '<b></b><b></b><b></b><b></b><i></i><i></i><i></i><i></i>'; introMark.before(box);
    const [T, B, L, R, ...dots] = box.children, hf = document.getElementById('heroFrame');
    const add = (tag, a, parent) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); parent.appendChild(e); return e; };
    const grad = add('linearGradient', { id: 'lrFire', gradientUnits: 'userSpaceOnUse', x1: 0, y1: 0, x2: 100, y2: 16 }, introMark.querySelector('defs'));
    ['ink', 1, 2, 3, 4, 5].forEach((c, k) => add('stop', { offset: k / 5, class: 'lr-' + c }, grad));
    // a pen handle: the point being drawn, with its two direction handles
    const handles = [penTop, penBot].map(path => { const g = add('g', { class: 'lr-pen' }, introMark);
      add('line', { x1: -9, x2: 9 }, g); add('circle', { cx: -9, r: 1 }, g); add('circle', { cx: 9, r: 1 }, g); add('circle', { r: 1.7, class: 'p' }, g);
      return { g, path, len: 0 }; });
    let on = null, held = 0, was = 0, target = null, tk = '';
    const line = (e, x, y, len, flat) => { e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale${flat ? 'X' : 'Y'}(${Math.max(0, len).toFixed(1)})`; };
    return {
      // the drawing starts once the guides are out
      time: (it, LD) => Math.max(0, it - LD * LR.lead) / (1 - LR.lead),
      openEnd: tReveal => tReveal + .85,
      tick(act, it, LD, tReveal, opens, m, now){
        const end = opens ? this.openEnd(tReveal) : tReveal + .5; act = act && it < end + .3;
        if (act !== on){ on = act; box.classList.toggle('on', act); introMark.classList.toggle('fire', act); held = 0; }
        if (!act) return;
        // colour: all fire until the logo is drawn, then the ink front runs across it
        const dt = Math.min(.05, (now - was) / 1000); was = now; held = it >= LD - .02 && it <= LD + .02 ? held + dt : held;
        const cool = clamp((it - LD) / .42), sway = Math.sin(held * 2.2) * 16 * (1 - cool);
        grad.setAttribute('gradientTransform', `translate(${(lerp(-24, 118, easeInOutCubic(cool)) + sway).toFixed(1)} 0)`);
        // pens
        const k = easeDraw(clamp((this.time(it, LD) - .05 * LD / 1.35) / (LD / 1.35))), pv = clamp(k * 14) * clamp((1 - k) * 9);
        handles.forEach(h => { put(h.g, 'opacity', pv.toFixed(3)); if (!pv) return;
          h.len = h.len || h.path.getTotalLength(); const d = k * h.len, p = h.path.getPointAtLength(d), q0 = h.path.getPointAtLength(Math.max(0, d - .5)), q1 = h.path.getPointAtLength(d + .5);
          h.g.setAttribute('transform', `translate(${p.x.toFixed(2)} ${p.y.toFixed(2)}) rotate(${(Math.atan2(q1.y - q0.y, q1.x - q0.x) * 180 / Math.PI).toFixed(1)})`); });
        // frame: guides run out across the screen, pull in to the frame, and (desktop) the frame opens to the page's own
        const W = innerWidth, H = innerHeight, out = easeInOutCubic(clamp(it / (LD * .34))), pull = easeInOutCubic(clamp((it - LD * .34) / (LD * .5)));
        const open = opens ? easeInOutCubic(clamp((it - tReveal) / (end - tReveal))) : 0;
        if (opens && tk !== W + 'x' + H){ tk = W + 'x' + H; const r = hf.getBoundingClientRect(), s = stage.getBoundingClientRect();
          target = { l: r.left - s.left - s.width / 2, r: r.right - s.left - s.width / 2 - 1, t: r.top - s.top - s.height / 2, b: r.bottom - s.top - s.height / 2 - 1 }; }
        const pad = LR.pad * Math.min(1, m.s / 1.4), hw = 48.77 * m.s + pad, hh = 24.97 * m.s + pad, f = { l: m.x - hw, r: m.x + hw, t: m.y - hh, b: m.y + hh };
        if (open) for (const e in f) f[e] = lerp(f[e], target[e], open);
        const over = 10 * (1 - open), w = f.r - f.l, h = f.b - f.t, cx = (f.l + f.r) / 2, cy = (f.t + f.b) / 2;
        const lx = lerp(W * 1.1, w + 2 * over, pull) * out, ly = lerp(H * 1.1, h + 2 * over, pull) * out;
        line(T, cx - lx / 2, f.t, lx, 1); line(B, cx - lx / 2, f.b, lx, 1); line(L, f.l, cy - ly / 2, ly); line(R, f.r, cy - ly / 2, ly);
        const ds = easeOut(clamp((it - LD * .3) / .3)) * (1 - open);
        [[f.l, f.t], [f.r, f.t], [f.l, f.b], [f.r, f.b]].forEach(([x, y], n) => { dots[n].style.transform = `translate(${(x - 2).toFixed(1)}px,${(y - 2).toFixed(1)}px) scale(${ds.toFixed(3)})`; });
        put(box, 'opacity', (opens ? 1 - clamp((it - end) / .25) : 1 - clamp((it - LD) / .35)).toFixed(3));
      },
    };
  })();
