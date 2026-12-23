  // ---- logo reveal (framed hero): the logo forms as its own construction drawing. Centre lines and tangents are ruled, the circles
  // its curves lie on are swung with a compass, the outline is traced along them, then it inks in and the drawing is cleared away.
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
    // a circle swung by a compass: its radius turns with the line it leaves behind
    const swing = (cls, x, y, r, a0, t, d, arm) => { const g = a0 * Math.PI / 180, p = `M${x + r * Math.cos(g)} ${y + r * Math.sin(g)}`, half = s => `A${r} ${r} 0 0 1 ${x + s * r * Math.cos(g)} ${y + s * r * Math.sin(g)}`;
      parts.push([add('path', cls, { d: p + half(-1) + half(1), pathLength: 1 }), 'trace', t, t + d]);
      if (arm){ parts.push([add('line', 'k', { x1: x, y1: y }), 'arm', t, t + d, [x, y, r, g]]); cross(x, y, t); } };

    // ruled: centre lines, the oval's tangents, the golden cut of its width
    rule('c', CX - 104, CY, CX + 104, CY, 0, .26); rule('c', CX, CY - 62, CX, CY + 62, .03, .24);
    [[0], [2 * R]].forEach(([y], i) => rule('f', CX - 80, y, CX + 80, y, .08 + i * .03)); [[0], [2 * A]].forEach(([x], i) => rule('f', x, CY - 46, x, CY + 49, .12 + i * .03));
    [2 * A / PHI, 2 * A - 2 * A / PHI].forEach((x, i) => rule('g', x, CY - 40, x, CY + 40, .2 + i * .03));
    // the oval: its foci, the circle it is stretched from, the circles that round its two ends
    const fo = Math.sqrt(A * A - R * R); [CX - fo, CX + fo].forEach((x, i) => cross(x, CY, .22 + i * .03));
    swing('f', CX, CY, R, -90, .16, .26); [[R * R / A, 180], [2 * A - R * R / A, 0]].forEach(([x, a], i) => swing('f', x, CY, R * R / A, a, .24 + i * .03, .2));
    for (let i = 0; i < 72; i++){ const a = i * 5 * Math.PI / 180, l = i % 6 ? 1.1 : 2.4, o = R * PHI;                          // a protractor, one golden step out from R
      pop(add('line', 'k t', { x1: CX + o * Math.cos(a), y1: CY + o * Math.sin(a), x2: CX + (o + l) * Math.cos(a), y2: CY + (o + l) * Math.sin(a) }), .14 + i / 72 * .3, .02); }
    // the golden circles: two of R under the wave, three of R/φ² under the crest and the curl
    swing('m', 14.44, 49.02, R, -115, .26, .26, 1); swing('m', 46.25, 10.91, R, 125, .32, .26, 1);
    swing('m', 71.72, 33.4, r2, -140, .42, .2, 1); swing('m', 46.2, 23, r2, -60, .47, .2, 1); swing('m', 43.26, 17.42, r2, 150, .52, .2, 1);
    // figures
    label(14.44 + 1.8, 49.02 + 5, 'R', .4); label(71.72, 33.4 + 5.6, 'R/φ²', .56, 'middle'); label(46.25 + 2, 10.91 - 2.4, 'R', .46);
    label(2 * A / PHI + 1.4, CY + 34, 'φ', .34); label(2 * A - 2 * A / PHI + 1.4, CY + 34, '1', .37);
    { const y = CY + 47; rule('k', 0, y, 2 * A, y, .36, .16); pop(add('path', 'k', { d: `M0 ${y - 1.4}v2.8M${2 * A} ${y - 1.4}v2.8` }), .5); label(2 * A - 1.4, y + 5, '97.5', .5, 'end');
      const x = 2 * A + 16; rule('k', x, 0, x, 2 * R, .4, .14); pop(add('path', 'k', { d: `M${x - 1.4} 0h2.8M${x - 1.4} ${2 * R}h2.8` }), .52); label(x + 2.4, CY - 2, '2R', .52); label(CX + 104, CY + 5, 'φ = 1.618', .3, 'end'); }
    // the logo's own outline, traced over the construction, with a point wherever two curves meet
    ['.m-ring', '.m-swirl'].forEach((s, i) => parts.push([add('path', 'o', { d: introMark.querySelector(s).getAttribute('d'), pathLength: 1 }), 'trace', .44 + i * .1, .78 + i * .04]));
    [[2.63, CY], [94.9, CY], [CX, 1.37], [CX, 48.56], [32.15, 31.24], [66.29, 25.91], [51, 14.54], [36.5, 21.9]].forEach(([x, y], i) => pop(add('circle', 'p', { cx: x, cy: y, r: 1 }), .56 + i * .025));

    const inkPens = [[penTop, .74, .94], [penBot, .74, .94], [penWave, .76, .94], [penCurl, .82, .97]];
    let on = null;
    return {
      tick(act, it, LD){
        const OUT = .42; act = act && it < LD + OUT + .1;
        if (act !== on){ on = act; root.style.display = act ? '' : 'none'; inkPens.forEach(([e]) => put(e, 'strokeDasharray', act ? '1 2' : '')); }
        if (!act) return;
        const t = clamp(it / LD), gone = clamp((it - LD) / OUT);
        for (const [e, a, b] of inkPens){ const k = easeInOutCubic(clamp((t - a) / (b - a))); put(e, 'strokeDashoffset', (k > 0 ? 1 - k : 1.03).toFixed(4)); }
        for (const p of parts){
          const [e, kind, a, b, d] = p, k = easeInOutCubic(clamp((t - a) / (b - a))), x = easeInOutCubic(clamp(gone * 1.35 - a * .5)), key = k * 2 + x * 3;   // cleared away in the order it was drawn
          if (p[5] === key) continue; p[5] = key;
          if (kind === 'rule'){ const mx = (d[0] + d[2]) / 2, my = (d[1] + d[3]) / 2, hx = (d[2] - d[0]) / 2, hy = (d[3] - d[1]) / 2;   // opens from the middle, closes out to its end
            e.setAttribute('x1', mx - hx * k + 2 * hx * x); e.setAttribute('y1', my - hy * k + 2 * hy * x); e.setAttribute('x2', mx + hx * k); e.setAttribute('y2', my + hy * k); }
          else if (kind === 'trace'){ e.style.strokeDasharray = `${Math.max(0, k - x).toFixed(4)} 2`; e.style.strokeDashoffset = (-x).toFixed(4); }
          else if (kind === 'arm'){ const g = d[3] + k * TAU, l = d[2] * (1 - x) * clamp(k * 12); e.setAttribute('x2', (d[0] + l * Math.cos(g)).toFixed(2)); e.setAttribute('y2', (d[1] + l * Math.sin(g)).toFixed(2)); }
          e.style.opacity = kind === 'pop' ? (k * (1 - x)).toFixed(3) : k > 0 && x < 1 ? 1 : 0;
        }
      },
    };
  })();
