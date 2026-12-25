// River: light runs through the product like water. Timings in ms; positions come from manifest.json.
(() => {
  const { OUT, IO, SOFT } = Live.ease;
  // the dashboard chart, used on three tiles: numbers roll up, the line draws, its tooltip opens, then a pulse rides the line
  const chart = (s, at, parent, wash = 'rgba(86,170,255,.9)') => {
    const line = s.svg('line', parent), num = s.svg('num', parent), tip = s.img('tip', { in: parent });
    s.from(tip, { y: 18, scale: .94, opacity: 0 }, at + 1150, 800); s.drift(tip, { y: -6 }, 5200, { at: at + 2600 });
    s.after(() => { ['200,349', '15,143'].forEach((n, i) => s.from(s.glyphs(num.q(n)), { y: 18, opacity: 0 }, at + i * 160, 900, { each: 45 }));
      const p = line.q('Vector 3176>0'), len = p.getTotalLength(), w = parseFloat(p.getAttribute('stroke-width')), g = p.cloneNode();
      s.draw(p, at + 250, 1700);
      g.setAttribute('stroke', wash); g.setAttribute('stroke-width', w * 2.2); g.style.cssText = `stroke-dasharray:${len * .09} ${len * 2};stroke-dashoffset:${len * .1}px;opacity:0`; p.after(g);
      s.loop(g, [{ strokeDashoffset: len * .1 + 'px', opacity: 0 }, { opacity: 1, offset: .06 }, { opacity: 1, offset: .4 }, { strokeDashoffset: -len + 'px', opacity: 0, offset: .48 }, { strokeDashoffset: -len + 'px', opacity: 0 }], 6400, { at: at + 2600 }); }); };
  // the picture on the creative card keeps moving very slowly, and its "Active" chip breathes
  const cloud = (s, parent) => { const m = s.t.man.cloud, d = s.div(m, 'overflow:hidden;border-radius:14px', parent), i = s.img('cloud', { in: d }); s.drift(i, { scale: 1.09, x: -8 }, 17000, { at: 900 });
    const p = s.img('pill', { in: parent, css: 'border-radius:99px' }); s.loop(p, [{ scale: 1, ease: SOFT }, { scale: 1.06, offset: .14, ease: SOFT }, { scale: 1, offset: .3 }, { scale: 1 }], 4200, { at: 2600 }); };

  Live.scenes('river', {
    // hero: the title lifts in, the product rises over the clouds, the leaves catch the wind
    '01'(s){
      s.img('base'); s.breeze(s.img('leaf'), { amp: 7, foot: 0 });
      const m = s.t.man.title; [[m[0], 318, m[2], 86], [m[0], 404, m[2], 88]].forEach((b, i) => { const d = s.div(b, 'overflow:hidden'); s.from(s.img('title', { in: d, css:`clip-path:inset(${b[1] - m[1]}px 0 ${Math.max(0, m[1] + m[3] - b[1] - b[3])}px 0)` }), { y: 92 }, 250 + i * 120, 1300); });
      const halo = s.div([1200, 142, 150, 150], 'border-radius:50%;box-shadow:0 0 0 2px rgba(255,255,255,.55),0 0 38px rgba(190,240,255,.8);opacity:0'); s.loop(halo, [{ scale: .92, opacity: 0 }, { scale: 1, opacity: .8, offset: .08, ease: OUT }, { scale: 1.5, opacity: 0, offset: .5 }, { scale: 1.5, opacity: 0 }], 4600, { at: 1400 });
      const w = s.div(s.t.man.win); s.img('win', { in: w }); s.from(w, { y: 872 }, 200, 1900); cloud(s, w); chart(s, 1250, w);
    },
    // add an integration: the cards rise, current runs along the wires, the mark turns a step each time it lands
    '02'(s){
      s.img('base'); const back = s.img('back'), c = s.div(s.t.man.card), wash = s.img('card', { in: c });
      s.from(c, { y: 90, opacity: 0 }, 100, 1500); s.from(back, { y: 60, opacity: 0 }, 700, 1200);
      const wires = s.svg('wires', c), fl = s.svg('flower', c);
      s.after(() => { const f = fl.q('Vector_14'); s.from(f, { rot: -120, scale: .4, opacity: 0 }, 700, 1500);
        s.loop(f, [{ rot: 0, ease: IO }, { rot: 60, offset: .24 }, { rot: 60, offset: .333, ease: IO }, { rot: 120, offset: .573 }, { rot: 120, offset: .666, ease: IO }, { rot: 180, offset: .906 }, { rot: 180 }], 7200, { at: 2700 });
        wires.querySelectorAll('path').forEach((p, i) => { const L = p.getTotalLength(), g = p.cloneNode(), left = p.getBBox().x < 600, out = p.getPointAtLength(0).x < p.getPointAtLength(L).x; g.removeAttribute('id'); g.setAttribute('stroke', '#3f8ff2'); g.setAttribute('stroke-width', 2.6); g.setAttribute('stroke-linecap', 'round');
          const fwd = left ? out : !out, a = fwd ? L * .32 : -L * 1.02, b = fwd ? -L * 1.02 : L * .32; g.style.cssText = `stroke-dasharray:${L * .3} ${L * 3};stroke-dashoffset:${a}px;opacity:0`; p.after(g);   // both sides feed the mark
          s.loop(g, [{ strokeDashoffset: a + 'px', opacity: 1 }, { strokeDashoffset: b + 'px', opacity: 1, offset: .62 }, { strokeDashoffset: b + 'px', opacity: 0 }], 2400, { at: 1900 + (i % 4) * 160 }); }); });
      const bt = s.div([197, 1111, 852, 89], 'overflow:hidden;border-radius:20px', c), sh = s.div([-60, 1111, 220, 89], 'background:linear-gradient(100deg,transparent,rgba(255,255,255,.22),transparent)', bt); s.loop(sh, [{ x: 0, ease: SOFT }, { x: 1330, offset: .3 }, { x: 1330 }], 6200, { at: 2600 });
    },
    // the prompt: "Ask River" types itself, waits, and types again; the orb breathes
    '03'(s){
      s.img('base');
      const light = s.div([-700, -260, 900, 700], 'background:radial-gradient(closest-side,rgba(160,214,255,.42),transparent);mix-blend-mode:screen'); s.loop(light, [{ x: 0, y: 160, ease: SOFT }, { x: 2100, y: -60 }], 9000, { at: 400 });
      [0, 1].forEach(i => { const h = s.div([257, 290, 226, 226], 'border-radius:50%;border:2px solid rgba(255,255,255,.9);box-sizing:border-box;opacity:0'); s.loop(h, [{ scale: .96, opacity: 0 }, { scale: 1.02, opacity: .75, offset: .1, ease: OUT }, { scale: 1.34, opacity: 0, offset: .7 }, { scale: 1.34, opacity: 0 }], 4200, { at: 700 + i * 700 }); });
      const shine = s.div([269, 302, 202, 202], 'border-radius:50%;background:conic-gradient(from 20deg,transparent 0 58%,rgba(255,255,255,.55) 72%,transparent 86%);-webkit-mask:radial-gradient(closest-side,transparent 74%,#000 92%);mask:radial-gradient(closest-side,transparent 74%,#000 92%)');
      s.from(shine, { opacity: 0 }, 0, 1200); s.loop(shine, [{ rot: 0 }, { rot: 360 }], 9000, { at: 0 });
      const t = s.svg('ask'), car = s.div([1118, 352, 5, 100], 'background:#7fb4ee;border-radius:3px;opacity:0');
      s.after(() => { const g = s.glyphs(t.q('Ask River')), x = g.map(p => { const b = p.getBBox(); return b.x + b.width; }), T = 9600, typ = (i, o) => (o + i * 120) / T;
        s.from(g, { opacity: 0 }, 600, 1, { each: 120, ease: 'step-end' });
        g.forEach((p, i) => s.loop(p, [{ opacity: 1 }, { opacity: 1, offset: (6600 - i * 55) / T }, { opacity: 0, offset: (6601 - i * 55) / T }, { opacity: 0, offset: typ(i, 7800) }, { opacity: 1, offset: typ(i, 7801) }, { opacity: 1 }], T, { at: 2200 }));
        const at = i => (i < 0 ? 632 : x[i] + 10) - 1118, k = [{ x: at(-1), opacity: 1 }]; g.forEach((_, i) => k.push({ x: at(i - 1), opacity: 1, offset: (600 + i * 120) / 2200 }, { x: at(i), opacity: 1, offset: (601 + i * 120) / 2200 })); k.push({ x: at(g.length - 1), opacity: 1, offset: .97 }, { x: at(g.length - 1), opacity: 0 });
        s.once(car, k, 0, 2200);
        const l = [{ x: at(7), opacity: 0 }]; for (let b = 0; b < 6; b++) l.push({ x: at(7), opacity: b % 2, offset: (b * 900 + 700) / T }, { x: at(7), opacity: (b + 1) % 2, offset: (b * 900 + 701) / T }); l.push({ x: at(7), opacity: 1, offset: 6000 / T });
        for (let i = g.length - 1; i >= 0; i--) l.push({ x: at(i), opacity: 1, offset: (6600 - i * 55) / T }, { x: at(i - 1), opacity: 1, offset: (6601 - i * 55) / T });
        g.forEach((_, i) => l.push({ x: at(i - 1), opacity: 1, offset: typ(i, 7800) }, { x: at(i), opacity: 1, offset: typ(i, 7801) })); l.push({ x: at(g.length - 1), opacity: 1, offset: .999 }, { x: at(g.length - 1), opacity: 0 }); s.loop(car, l, T, { at: 2200 }); });
    },
    // importing: the streams run from the shop into River, the dots count, the orb answers
    '04'(s){
      s.img('base');
      [0, 1, 2, 3, 4, 5].forEach(i => { const m = s.t.man['r' + i], d = s.div(m, 'overflow:hidden'), run = s.div([m[0], m[1], m[2], m[3]], '', d), w = m[2];
        [0, -1, -2].forEach(k => s.img('r' + i, { in: run, box: [m[0] + k * w, m[1], w + .5, m[3]], css: k === -1 ? 'transform:scaleX(-1)' : '' }));
        s.loop(run, [{ x: 0 }, { x: w * 2 }], [5200, 6400, 4700, 7000, 5600, 6100][i], { at: 0 }); });
      const h = s.div([876, 387, 114, 114], 'border-radius:50%;border:1.5px solid rgba(96,176,255,.8);box-sizing:border-box;opacity:0'); s.loop(h, [{ scale: 1, opacity: 0 }, { scale: 1.02, opacity: .8, offset: .1, ease: OUT }, { scale: 1.3, opacity: 0, offset: .7 }, { scale: 1.3, opacity: 0 }], 2600, { at: 600 });
      const t = s.svg('ask'); s.after(() => { const g = s.glyphs(t.q('Importing things from shopify.....>0')), dots = g.slice(-5); s.from(g, { y: 8, opacity: 0 }, 150, 700, { each: 24 });
        dots.forEach((d, i) => s.loop(d, [{ opacity: 1 }, { opacity: 0, offset: .02 }, { opacity: 0, offset: .1 + i * .12 }, { opacity: 1, offset: .13 + i * .12 }, { opacity: 1 }], 2600, { at: 2200 })); });
    },
    // the spend map: the bubbles wobble as liquid, the list fills in beside them
    '05'(s){
      s.img('base'); const cl = s.div(s.t.man.cl, 'transform-origin:45% 45%'), c = s.img('cl', { in: cl }); s.breeze(c, { amp: 6, flow: 1, freq: 2.2 });
      s.from(cl, { scale: .93, opacity: 0 }, 100, 1500);
      const h = s.svg('head'), p = s.svg('sub'); s.after(() => { s.from(s.glyphs(h.q('Performance Marketing Spend'), 'word'), { y: 34, opacity: 0 }, 300, 1000, { each: 90 }); s.from(s.glyphs(p.q('Visualizing total spend distribution across Fintech campaign portfolios.'), 'line'), { y: 20, opacity: 0 }, 620, 900, { each: 110 }); });
      const k = [...Array(9).keys()], l = s.imgs(k.map(i => 'l' + i)), b = s.imgs(k.map(i => 'b' + i)); s.from(l, { opacity: 0 }, 800, 700, { each: 70 }); s.from(b, { clip:'inset(0 0 0 100%)' }, 850, 1200, { each: 70, ease: IO });
      s.loop(b, [{ filter:'brightness(1)' }, { filter:'brightness(.93) saturate(1.5)', offset: .05 }, { filter:'brightness(1)', offset: .16 }, { filter:'brightness(1)' }], 6400, { at: 3000, each: 130 });
    },
    // the dashboard in the meadow: the chart comes alive, the flowers lean in the breeze below it
    '06'(s){ s.img('base'); s.breeze(s.img('field'), { amp: 11, foot: .02 }); chart(s, 300); },
    // the mark: the grid lights up line by line and the flower turns
    '07'(s){
      s.img('base');
      const L = [[1543.5, 13.3, 'translate(-105.3px,1020.8px)'], [1351, 13.5, 'translate(1px,817.1px)'], [1749.5, 13.5, 'translate(-344.3px,613.5px)'], [1950.2, 13.5, 'matrix(0,-1,1,0,813.3,1805)'], [1822.5, 13, 'matrix(0,-1,1,0,414.4,1690.4)'], [1866, 13.5, 'matrix(0,-1,1,0,544.5,1740.7)'], [1802.7, 13.5, 'matrix(0,-1,1,0,686.2,1690.4)'],
        [576.6, 13.3, 'translate(-7.5px,1100.9px) rotate(-30deg)'], [763.1, 13.3, 'translate(671.8px,709.4px) rotate(-30deg)'], [827.7, 13.3, 'translate(-132px,1335.8px) rotate(-30deg)'], [766, 13.3, 'translate(735.2px,835.1px) rotate(-30deg)'], [717.1, 13.3, 'matrix(-.866,-.5,-.5,.866,1378.2,1169.7)'], [812.1, 13.3, 'matrix(-.866,-.5,-.5,.866,599.1,720.6)'], [748.7, 13.3, 'matrix(-.866,-.5,-.5,.866,1331.5,1305.7)'], [643.2, 13.3, 'matrix(-.866,-.5,-.5,.866,529.2,842.4)']];
      L.forEach(([w, h, t], i) => { const d = s.div([0, 0, w, h], `overflow:hidden;transform-origin:0 0;transform:${t}`), g = s.div([-420, 0, 420, h], 'background:linear-gradient(90deg,transparent,rgba(255,255,255,.5) 82%,transparent)', d);
        s.loop(g, [{ x: 0, ease: SOFT }, { x: w + 420, offset: .4 }, { x: w + 420 }], 7600, { at: 300 + (i * 5 % 15) * 480 }); });
      const f = s.svg('logo'); s.after(() => { const m = s.group([f.q('Vector')]); m.style.transformOrigin = '50% 50%'; s.from(m, { scale: .6, rot: -120, opacity: 0 }, 150, 1900);
        s.loop(m, [{ rot: 0, ease: IO }, { rot: 60, offset: .18 }, { rot: 60 }], 7600, { at: 3000 }); });
    },
    // the funnel opens from its middle line, step by step, and the drop-off chips follow
    '08'(s){
      s.img('base'); const k = [...Array(9).keys()]; s.from(s.imgs(k.map(i => 'n' + i)), { y: 14, opacity: 0 }, 350, 800, { each: 90 });
      const h = s.svg('hex'); const c = s.imgs([0, 1, 2, 3, 4, 5, 6, 7].map(i => 'c' + i));
      s.from(c, { scale: .4, opacity: 0 }, 1150, 800, { each: 90 });
      s.after(() => { const b = [...h.q('Frame 2147229915').children]; const v = b.length === 1 ? [...b[0].children] : b; s.from(v, { sy: 0, opacity: 0 }, 450, 1300, { each: 90 });
        s.loop(v, [{ filter:'brightness(1)' }, { filter:'brightness(1.09) saturate(1.25)', offset: .05 }, { filter:'brightness(1)', offset: .18 }, { filter:'brightness(1)' }], 5600, { at: 3000, each: 170 }); });
      s.loop(c, [{ scale: 1 }, { scale: 1.12, offset: .04, ease: SOFT }, { scale: 1, offset: .14 }, { scale: 1 }], 5600, { at: 3110, each: 170 });
    },
    // type: the sentence rises, light streams past behind the stones, the grass moves
    '09'(s){
      s.img('base');
      const card = s.div([163, 115, 921, 578], 'overflow:hidden;border-radius:92px'), rows = [[509, 42], [559, 43], [610, 42], [659, 33]];
      rows.forEach(([y, h], i) => { const d = s.div([440, y, 644, h], 'overflow:hidden;mix-blend-mode:multiply', card), g = s.div([100, y, 340, h], 'background:linear-gradient(90deg,transparent,#cdf3ff 30%,#79b9fb 66%,transparent)', d); s.loop(g, [{ x: 0 }, { x: 1000 }], [6200, 7600, 6800, 8200][i], { at: 200 + [0, 2600, 1300, 3600][i] }); });
      s.img('rocks', { in: card }); s.breeze(s.img('grass', { in: card }), { amp: 6, foot: .12 });
      const t = s.svg('line'); s.after(() => s.from(s.glyphs(t.q('We enable buisness to run lean, at scale for all sizes'), 'word'), { y: 26, opacity: 0 }, 250, 1100, { each: 60 }));
    },
    // audience: the cities open on the map and pulse in turn, the bars grow in
    '11'(s){
      s.img('base');
      const pin = [6, 5, 1, 0, 3, 4, 2].map(i => 'p' + i).filter(n => s.t.man[n]).map((n, i) => { const m = s.t.man[n], hue = s.div([m[0] + 5, m[1] + 5, m[2] - 10, m[3] - 10], 'border-radius:50%;background:rgba(72,150,255,.32);opacity:0'), e = s.img(n, { css:'border-radius:50%' }); s.from(e, { scale: 0, opacity: 0 }, 300 + i * 110, 1100);
        s.loop(hue, [{ scale: .9, opacity: 0 }, { scale: 1, opacity: 1, offset: .08, ease: OUT }, { scale: 1.45, opacity: 0, offset: .5 }, { scale: 1.45, opacity: 0 }], 5200, { at: 2000 + i * 420 }); return e; });
      s.from(s.img('card'), { y: 16, scale: .95, opacity: 0 }, 900, 900);
      s.from(s.imgs(['b0', 'b1']), { clip:'inset(100% 0 0 0)' }, 500, 1300, { each: 130, ease: IO }); s.from(s.imgs(['g0', 'g1', 'g2']), { clip:'inset(0 100% 0 0)' }, 750, 1300, { each: 110, ease: IO });
    },
    // the billboard: the line rises word by word, the wildflowers sway
    '12'(s){
      s.img('base'); s.breeze(s.img('flow'), { amp: 13, foot: .02 });
      const t = s.svg('text'); s.after(() => s.from(s.glyphs(t.q('We bring clarity so your business blooms>0'), 'word'), { y: 24, opacity: 0 }, 250, 1200, { each: 90 }));
    },
    // the dashboard by the stream
    '13'(s){ s.img('base'); cloud(s); chart(s, 300); }
  });
})();
