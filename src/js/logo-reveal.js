  // ---- logo reveal (framed hero): the logo forms out of its own construction drawing. Centre lines and tangents are ruled and the
  // circles its curves lie on are swung with a compass. Then the drawing turns into the logo: the middle circle stretches into the
  // oval, every golden circle un-draws down to the one arc the logo uses, the arcs join into its line, and that line gains its weight.
  // The geometry is the logo's own, measured from its centre lines: R is half the oval's height, the wave runs on two circles of
  // radius R, the crest and the curl on three of R/φ² (all within 0.7 of the logo's 97.5 units, less than half its line's width).
  // Drawn in the logo's units inside its own svg, so it moves with it. Everything is a function of the intro clock (`it`).
  const LR = { size: 2.7 };   // how large the logo is while it is drawn
  const logoReveal = (() => {
    const NS = 'http://www.w3.org/2000/svg', PHI = (1 + Math.sqrt(5)) / 2, CX = 48.7745, CY = 24.9656, R = 24.9656, A = 48.7745, r2 = R / PHI / PHI;
    const root = document.createElementNS(NS, 'g'); root.setAttribute('class', 'lr'); introMark.querySelector('defs').after(root);
    const parts = [];   // [element, kind, from, to, data]: when each part is drawn, as a share of the drawing time
    const add = (tag, cls, a, txt) => { const e = document.createElementNS(NS, tag); e.setAttribute('class', cls); for (const k in a) e.setAttribute(k, a[k]); if (txt) e.textContent = txt; root.appendChild(e); return e; };
    const rule = (cls, x1, y1, x2, y2, t, d = .2) => parts.push([add('line', cls, {}), 'rule', t, t + d, [x1, y1, x2, y2]]);          // grows from its middle
    const pop = (e, t, d = .06) => parts.push([e, 'pop', t, t + d]);
    const label = (x, y, txt, t, a = 'start') => pop(add('text', '', { x, y, 'text-anchor': a }, txt), t);
    const cross = (x, y, t) => pop(add('path', 'k', { d: `M${x - 1.6} ${y}h3.2M${x} ${y - 1.6}v3.2` }), t);
    // a circle, drawn round from an angle
    const swing = (cls, x, y, r, a0, t, d) => { const g = a0 * Math.PI / 180, p = `M${x + r * Math.cos(g)} ${y + r * Math.sin(g)}`, half = s => `A${r} ${r} 0 0 1 ${x + s * r * Math.cos(g)} ${y + s * r * Math.sin(g)}`;
      parts.push([add('path', cls, { d: p + half(-1) + half(1), pathLength: 1 }), 'trace', t, t + d]); };

    // ruled: centre lines, the oval's tangents, the golden cut of its width
    rule('c', CX - 104, CY, CX + 104, CY, 0, .26); rule('c', CX, CY - 62, CX, CY + 62, .03, .24);
    [[0], [2 * R]].forEach(([y], i) => rule('f', CX - 80, y, CX + 80, y, .08 + i * .03)); [[0], [2 * A]].forEach(([x], i) => rule('f', x, CY - 46, x, CY + 49, .12 + i * .03));
    [2 * A / PHI, 2 * A - 2 * A / PHI].forEach((x, i) => rule('g', x, CY - 40, x, CY + 40, .2 + i * .03));
    // the oval: its foci, the circle it is stretched from, the circles that round its two ends
    const fo = Math.sqrt(A * A - R * R); [CX - fo, CX + fo].forEach((x, i) => cross(x, CY, .22 + i * .03));
    [[R * R / A, 180], [2 * A - R * R / A, 0]].forEach(([x, a], i) => swing('f', x, CY, R * R / A, a, .24 + i * .03, .2));
    for (let i = 0; i < 72; i++){ const a = i * 5 * Math.PI / 180, l = i % 6 ? 1.1 : 2.4, o = R * PHI;                          // a protractor, one golden step out from R
      pop(add('line', 'k t', { x1: CX + o * Math.cos(a), y1: CY + o * Math.sin(a), x2: CX + (o + l) * Math.cos(a), y2: CY + (o + l) * Math.sin(a) }), .14 + i / 72 * .3, .02); }
    // the lines that become the logo. The middle circle, and the golden circles: two of R under the wave, three of R/φ² under the crest
    // and the curl, each with the stretch of the logo's own line (from, to, in hundredths) that lies on it; two short links have no circle
    const oval = add('ellipse', 'm', { cx: CX, cy: CY, pathLength: 1 }), N = 28;
    const arcs = [[penWave, 0, 28, 14.44, 49.02, R, .2], [penWave, 28, 74, 46.25, 10.91, R, .24], [penWave, 74, 86, 71.72, 33.4, r2, .28],
      [penCurl, 33, 66, 46.2, 23, r2, .31], [penCurl, 66, 100, 43.26, 17.42, r2, .34], [penWave, 86, 100], [penCurl, 0, 33]].map(([pen, from, to, x, y, rad, t0]) => {
      const L = pen.getTotalLength(), pts = Array.from({ length: N + 1 }, (_, i) => { const q = pen.getPointAtLength(L * (from + (to - from) * i / N) / 100); return [q.x, q.y]; });
      const a = { pts, line: add('path', 'm', { pathLength: 1 }) }; if (!rad) return a;
      const an = pts.map(q => Math.atan2(q[1] - y, q[0] - x)); let turn = 0; for (let i = 1; i <= N; i++){ let d = an[i] - an[i - 1]; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; turn += d; }
      const g = an[0], cw = turn > 0 ? 1 : 0, h = k => `A${rad} ${rad} 0 0 ${cw} ${x + k * rad * Math.cos(g)} ${y + k * rad * Math.sin(g)}`;
      a.on = an.map(v => [x + rad * Math.cos(v), y + rad * Math.sin(v)]); a.share = Math.abs(turn) / TAU; a.t0 = t0; a.x = x; a.y = y; a.r = rad; a.g = g; a.dir = cw ? 1 : -1;
      a.ring = add('path', 'm', { d: `M${x + rad * Math.cos(g)} ${y + rad * Math.sin(g)}` + h(-1) + h(1), pathLength: 1 }); a.arm = add('line', 'k', { x1: x, y1: y }); cross(x, y, t0);
      return a; });
    // figures
    label(14.44 + 1.8, 49.02 + 5, 'R', .4); label(71.72, 33.4 + 5.6, 'R/φ²', .56, 'middle'); label(46.25 + 2, 10.91 - 2.4, 'R', .46);
    label(2 * A / PHI + 1.4, CY + 34, 'φ', .34); label(2 * A - 2 * A / PHI + 1.4, CY + 34, '1', .37);
    { const y = CY + 47; rule('k', 0, y, 2 * A, y, .36, .16); pop(add('path', 'k', { d: `M0 ${y - 1.4}v2.8M${2 * A} ${y - 1.4}v2.8` }), .5); label(2 * A - 1.4, y + 5, '97.5', .5, 'end');
      const x = 2 * A + 16; rule('k', x, 0, x, 2 * R, .4, .14); pop(add('path', 'k', { d: `M${x - 1.4} 0h2.8M${x - 1.4} ${2 * R}h2.8` }), .52); label(x + 2.4, CY - 2, '2R', .52); label(CX + 104, CY + 5, 'φ = 1.618', .3, 'end'); }
    [[32.15, 31.24], [66.29, 25.91], [51, 14.54], [36.5, 21.9]].forEach(([x, y], i) => pop(add('circle', 'p', { cx: x, cy: y, r: 1 }), .56 + i * .02));   // where one arc hands over to the next

    const pens = [[penTop, 7], [penBot, 7], [penWave, 5], [penCurl, 5]], span = (t, a, b) => easeInOutCubic(clamp((t - a) / (b - a)));
    let on = null;
    return {
      tick(act, it, LD){
        act = act && it < LD + .1;
        if (act !== on){ on = act; root.style.display = act ? '' : 'none'; pens.forEach(([e, w]) => { put(e, 'strokeDashoffset', '0'); e.style.strokeWidth = act ? 0 : ''; }); }
        if (!act) return;
        const t = clamp(it / LD), trim = span(t, .43, .7), join = span(t, .63, .79), weight = span(t, .74, .98), lineOp = weight > .12 ? 0 : 1, ink = 42 + 58 * join + '%';
        // the middle circle is swung, then stretches into the oval
        const drawn = span(t, .12, .36), wide = span(t, .43, .72);
        oval.setAttribute('rx', lerp(R, 46.14, wide).toFixed(2)); oval.setAttribute('ry', lerp(R, 23.6, wide).toFixed(2));
        oval.style.strokeDasharray = drawn < 1 ? drawn.toFixed(4) + ' 2' : 'none'; oval.style.opacity = drawn > 0 ? lineOp : 0; oval.style.setProperty('--w', ink);
        for (const a of arcs){
          if (a.ring){ const k = span(t, a.t0, a.t0 + .2), len = k * lerp(1, a.share, trim), g = a.g + a.dir * len * TAU, l = a.r * clamp(k * 12) * (1 - span(t, .57, .7));
            a.ring.style.strokeDasharray = len.toFixed(4) + ' 2'; a.ring.style.opacity = k > 0 && join === 0 ? 1 : 0;
            a.arm.setAttribute('x2', (a.x + l * Math.cos(g)).toFixed(2)); a.arm.setAttribute('y2', (a.y + l * Math.sin(g)).toFixed(2)); a.arm.style.opacity = k > 0 && l > .05 ? 1 : 0; }
          a.line.style.opacity = join > 0 ? lineOp : 0; if (!join || !lineOp) continue;
          a.line.setAttribute('d', 'M' + a.pts.map((q, i) => { const o = a.on ? a.on[i] : q; return lerp(o[0], q[0], join).toFixed(2) + ' ' + lerp(o[1], q[1], join).toFixed(2); }).join('L'));
          if (!a.ring) a.line.style.strokeDasharray = join.toFixed(4) + ' 2'; a.line.style.setProperty('--w', ink); }
        // the line gains its weight: the real logo, seen through a stroke along its centre that widens to all of it
        pens.forEach(([e, w]) => { e.style.strokeWidth = weight > 0 ? lerp(.4, w, weight).toFixed(3) : 0; });
        for (const p of parts){
          const [e, kind, a, b, d] = p, k = easeInOutCubic(clamp((t - a) / (b - a))), x = span(t, .54 + a * .34, .78 + a * .34), key = k * 2 + x * 3;   // cleared away in the order it was drawn
          if (p[5] === key) continue; p[5] = key;
          if (kind === 'rule'){ const mx = (d[0] + d[2]) / 2, my = (d[1] + d[3]) / 2, hx = (d[2] - d[0]) / 2, hy = (d[3] - d[1]) / 2;   // opens from the middle, closes out to its end
            e.setAttribute('x1', mx - hx * k + 2 * hx * x); e.setAttribute('y1', my - hy * k + 2 * hy * x); e.setAttribute('x2', mx + hx * k); e.setAttribute('y2', my + hy * k); }
          else if (kind === 'trace'){ e.style.strokeDasharray = `${Math.max(0, k - x).toFixed(4)} 2`; e.style.strokeDashoffset = (-x).toFixed(4); }
          e.style.opacity = kind === 'pop' ? (k * (1 - x)).toFixed(3) : k > 0 && x < 1 ? 1 : 0;
        }
      },
    };
  })();
