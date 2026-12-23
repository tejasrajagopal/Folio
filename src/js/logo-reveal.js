  // ---- logo reveal (framed hero): the logo is drawn by hand, in ink. One pen, one stroke after another, lifted in between: the four
  // sides of a frame, the oval in a single round, the wave, then the curl. It plays frame by frame (LR.fps drawings a second), each
  // drawing a touch different from the last, and steadies into the exact logo as it lifts into place. On desktop the frame then opens
  // out with the pictures and becomes the page's frame; on phones it fades. Everything is a function of the intro clock (`it`).
  const LR = { fps: 12, wobble: .8, lead: .24, size: 1.9, pad: 18 };   // drawings per second; how unsteady the hand is; share of the time spent on the frame; logo size while drawn; room inside the frame, px
  const logoReveal = (() => {
    const box = document.createElement('div');
    box.className = 'lr'; box.setAttribute('aria-hidden', 'true'); box.innerHTML = '<b></b><b></b><b></b><b></b><i></i><i></i><i></i><i></i>'; introMark.before(box);
    const [T, B, L, R, ...dots] = box.children, hf = document.getElementById('heroFrame');
    // the wobble moves the outline's own points, so the edge stays crisp: a long, slow bend that is new for every drawing
    const inks = [...introMark.querySelectorAll('.m-ring, .m-swirl')].map(el => { const d = el.getAttribute('d'), c = []; let x = 0, y = 0;
      for (const [, k, a] of d.matchAll(/([A-Z])([^A-Z]*)/g)){ const v = (a.match(/-?[\d.]+/g) || []).map(Number);
        if (k === 'H') c.push('L', [x = v[0], y]); else if (k === 'V') c.push('L', [x, y = v[0]]);
        else { c.push(k); for (let i = 0; i < v.length; i += 2) c.push([x = v[i], y = v[i + 1]]); } }
      return { el, d, c }; });
    const wobble = (w, n) => { const p = n * 2.4, q = n * 3.7;
      inks.forEach((s, i) => s.el.setAttribute('d', !w ? s.d : s.c.map(e => typeof e === 'string' ? e :
        (e[0] + w * (Math.sin(e[1] * .13 + p + i) * .6 + Math.sin(e[0] * .09 + q) * .4)).toFixed(2) + ' ' + (e[1] + w * (Math.sin(e[0] * .1 + q + i) * .6 + Math.sin(e[0] * .21 + p) * .4)).toFixed(2)).join(' '))); };
    // a hand sets off gently, moves quickly and slows into the end of the stroke
    const stroke = (t, a, b) => { const k = clamp((t - a) / (b - a)); return lerp(k, k * k * (3 - 2 * k), .75); };
    let on = null, target = null, tk = '', shot = -1;
    const line = (e, x, y, len, flat) => { e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale${flat ? 'X' : 'Y'}(${Math.max(0, len).toFixed(1)})`; };
    return {
      openEnd: tReveal => tReveal + .85,
      tick(act, it, LD, tReveal, opens, m, now){
        const end = opens ? this.openEnd(tReveal) : tReveal + .5; act = act && it < end + .3;
        if (act !== on){ on = act; shot = -1; box.classList.toggle('on', act); if (!act) wobble(0); [penTop, penBot, penWave, penCurl].forEach(e => put(e, 'strokeDasharray', act ? '1 2' : '')); }
        if (!act) return;
        const n = Math.floor(now / 1000 * LR.fps), t = it >= LD ? 1 : Math.floor(it * LR.fps) / LR.fps / LD;   // which drawing this is
        // the strokes
        const s = LR.lead, d = k => s + (.95 - s) * k, oval = stroke(t, d(0), d(.52)) * 2;
        const at = k => (k > 0 ? 1 - Math.min(1, k) : 1.03).toFixed(4);   // not begun: well clear of its start, so no speck shows
        put(penTop, 'strokeDashoffset', at(oval));
        put(penBot, 'strokeDashoffset', (oval > 1 ? oval - 2 : -1.03).toFixed(4));          // on round the bottom, back to where it began
        put(penWave, 'strokeDashoffset', at(stroke(t, d(.57), d(.79))));
        put(penCurl, 'strokeDashoffset', at(stroke(t, d(.83), d(1))));
        const w = LR.wobble * (1 - clamp((it - LD) / .3));
        if (n !== shot){ shot = n; wobble(w, n % 97); }
        // the frame: top, right, bottom, left, each in the direction the pen travels; then (desktop) it opens to the page's own
        const W = innerWidth, H = innerHeight, open = opens ? easeInOutCubic(clamp((it - tReveal) / (end - tReveal))) : 0;
        if (opens && tk !== W + 'x' + H){ tk = W + 'x' + H; const r = hf.getBoundingClientRect(), g = stage.getBoundingClientRect();
          target = { l: r.left - g.left - g.width / 2, r: r.right - g.left - g.width / 2 - 1, t: r.top - g.top - g.height / 2, b: r.bottom - g.top - g.height / 2 - 1 }; }
        const pad = LR.pad * Math.min(1, m.s / 1.4), hw = 48.77 * m.s + pad, hh = 24.97 * m.s + pad, q = { l: m.x - hw, r: m.x + hw, t: m.y - hh, b: m.y + hh };
        if (open) for (const e in q) q[e] = lerp(q[e], target[e], open);
        const over = 10 * (1 - open), lx = q.r - q.l + 2 * over, ly = q.b - q.t + 2 * over, side = k => stroke(t, s * k, s * (k + .3)), a = side(0), b = side(.22), c = side(.44), e = side(.66);
        line(T, q.l - over, q.t, lx * a, 1); line(R, q.r, q.t - over, ly * b); line(B, q.r + over - lx * c, q.b, lx * c, 1); line(L, q.l, q.b + over - ly * e, ly * e);
        [[q.l, q.t, e], [q.r, q.t, b], [q.l, q.b, e], [q.r, q.b, c]].forEach(([x, y, k], i) => { dots[i].style.transform = `translate(${(x - 2).toFixed(1)}px,${(y - 2).toFixed(1)}px) scale(${((k >= 1 ? 1 : 0) * (1 - open)).toFixed(3)})`; });
        put(box, 'opacity', (opens ? 1 - clamp((it - end) / .25) : 1 - clamp((it - LD) / .35)).toFixed(3));
      },
    };
  })();
