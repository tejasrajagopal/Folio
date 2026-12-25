// Onli: pixel art, so things move in steps, like a sprite on a grid. Timings in ms; positions come from manifest.json.
(() => {
  const { OUT, IO, SOFT, LIN } = Live.ease, POP = 'cubic-bezier(.3,1.5,.5,1)', st = n => `steps(${n}, end)`;
  const kids = g => [...g.children];
  const stick = (s, e, at, rot) => s.from(e, { scale: 1.3, rot, opacity: 0 }, at, 560, { ease: POP });
  // a pair of brackets opens and closes by whole pixels
  const breathe = (s, l, r, px, dur, at) => { [[l, -1], [r, 1]].forEach(([e, d]) => s.loop(e, [{ x: 0, ease: st(2) }, { x: d * px, offset: .12 }, { x: d * px, offset: .3, ease: st(2) }, { x: 0, offset: .42 }, { x: 0 }], dur, { at })); };

  Live.scenes('onli', {
    // hero: the brackets part and the name is typed between them, light moves over the temple
    '01'(s){
      s.img('clean'); s.lamp('clean', { size: [1100, 900], path: [[-700, 1000], [700, 1050], [2000, 950], [3300, 900]], dur: 13000, at: 1800, on: .55 });
      const b = s.t.man.logo, clip = 'position:absolute;', bar = s.div([905, 538, 730, 298], 'overflow:hidden'), l = s.div([835, 538, 162, 298], 'overflow:hidden'), r = s.div([1543, 538, 162, 298], 'overflow:hidden');
      s.img('logo', { in: bar, box: b, css: 'clip-path:inset(4% 9.6% 4% 9.6%)' }); s.img('logo', { in: l, box: b, css: 'clip-path:polygon(0 0,18.4% 0,18.4% 11%,13% 11%,13% 25%,8.2% 25%,8.2% 75%,13% 75%,13% 89%,18.4% 89%,18.4% 100%,0 100%)' }); s.img('logo', { in: r, box: b, css: 'clip-path:polygon(100% 0,81.5% 0,81.5% 11%,87% 11%,87% 25%,91.8% 25%,91.8% 75%,87% 75%,87% 89%,81.5% 89%,81.5% 100%,100% 100%)' });
      s.from([l, r], { opacity: 0 }, 150, 160, { ease: st(2) }); s.from(l, { x: 354 }, 420, 900, { ease: st(12) }); s.from(r, { x: -354 }, 420, 900, { ease: st(12) }); s.from(bar, { clip: 'inset(0 50% 0 50%)' }, 420, 900, { ease: st(12) }); breathe(s, l, r, 14, 4200, 2400);
    },
    // the newsletter: the page slides in, then is scrolled down and back
    '02'(s){
      s.img('base'); const p = s.img('page'); s.from(p, { y: 1500 }, 150, 1500); const far = -(105 + 2415 - 1662);
      s.loop(p, [{ y: 0, ease: IO }, { y: -430, offset: .16 }, { y: -430, offset: .3, ease: IO }, { y: far, offset: .46 }, { y: far, offset: .66, ease: IO }, { y: 0, offset: .86 }, { y: 0 }], 12000, { at: 2600 });
    },
    // the ad: card, picture, label and button arrive one after the other; the arrow nudges
    '03'(s){
      s.img('base'); const c = s.div([313, 133, 620, 542], 'background:#fff'); s.from(c, { y: 60, opacity: 0 }, 100, 900); const f = s.div(s.t.man.pic, 'overflow:hidden', c); const p = s.img('pic', { in: f, css: 'transform-origin:75% 70%' }); s.from(p, { scale: 1.12 }, 100, 2000); s.drift(p, { scale: 1.04 }, 11000, { at: 2100 });
      s.from(s.img('lab', { in: c }), { clip: 'inset(0 100% 0 0)' }, 650, 600, { ease: st(10) }); const l = s.svg('logo', c), t = s.svg('txt', c), b = s.svg('btn', c); s.after(() => { const g = s.group([l.q('Rectangle 122_2'), l.q('Group 56')]); s.from(g, { y: 90 }, 850, 500, { ease: st(8) }); l.style.clipPath = 'inset(400px 0 0 0)';
        s.from(s.glyphs(t.q('Title_2'), 'line'), { y: 22, opacity: 0 }, 1000, 800, { each: 110 }); s.from(s.group([b.q('Group 52')]), { x: -30, opacity: 0 }, 1350, 500, { ease: st(6) }); s.loop(b.q('Vector_6'), [{ x: 0, ease: st(2) }, { x: 7, offset: .06, ease: st(2) }, { x: 0, offset: .12, ease: st(2) }, { x: 7, offset: .18, ease: st(2) }, { x: 0, offset: .24 }, { x: 0 }], 3200, { at: 2300 }); });
    },
    // the manifesto: six brackets unfold from the pink block, then pulse outwards in turn
    '04'(s){
      s.img('base'); const b = s.svg('b'), m = s.svg('mid'), t = s.svg('txt'); s.after(() => { const L = kids(b.q('Group 2147229420')), R = kids(b.q('Group 2147229419')), by = d => (p, q) => d * (p.getBBox().x - q.getBBox().x); L.sort(by(-1)); R.sort(by(1));
        s.from(m.q('Vector_7'), { sx: 0, sy: 1 }, 100, 600, { ease: st(8) }); [[L, 1], [R, -1]].forEach(([g, d]) => g.forEach((e, i) => { s.from(e, { x: d * (150 + i * 58) }, 560, 520 + i * 180, { ease: st(8 + i * 2) }); s.loop(e, [{ x: 0, ease: st(2) }, { x: -d * 12, offset: .05 }, { x: -d * 12, offset: .12, ease: st(2) }, { x: 0, offset: .17 }, { x: 0 }], 4200, { at: 2400 + i * 170 }); }));
        s.from(s.glyphs(t.q('Title'), 'line'), { opacity: 0 }, 900, 120, { each: 85, ease: st(1) }); });
    },
    // the website: the two figures step in from the sides, the headline is set, the braces float
    '05'(s){
      s.img('card'); const f = s.div([395, 145, 1750, 1137], 'overflow:hidden'), I = n => s.img(n, { in: f }); const br = I('br'), bl = I('bl'), sta = I('sta'), tree = I('tree'), nav = I('nav'), man = I('man'), hand = I('hand'), h = s.svg('head', f), t = s.svg('sub', f);
      s.from(br, { x: 420 }, 250, 1500); s.from(bl, { x: -420 }, 250, 1500); s.from(sta, { x: -520 }, 100, 1500); s.from(tree, { x: 560 }, 100, 1600); s.from(man, { x: 640 }, 300, 1500); s.from(nav, { y: -140 }, 500, 1000); s.from(hand, { x: -260 }, 900, 1200);
      s.drift(br, { y: -20 }, 5200, { at: 2200 }); s.drift(bl, { y: 18 }, 5800, { at: 2200 }); s.drift(hand, { x: 10, y: 8 }, 4600, { at: 2300 });
      s.after(() => { const W = [h.q('Title_3'), h.q('Title'), h.q('Title_2')]; s.from(s.glyphs(W[0]), { y: 30, opacity: 0 }, 500, 600, { each: 25 }); s.from(s.glyphs(W[1]), { y: 30, opacity: 0 }, 620, 600, { each: 25 }); s.from(s.glyphs(W[2]), { y: 30, opacity: 0 }, 740, 600, { each: 25 });
        const g = s.group([h.q('Rectangle 103'), h.q('Frame')]); s.from(g, { scale: .2, rot: -14, opacity: 0 }, 1150, 620, { ease: POP }); s.loop(g, [{ rot: 0, ease: st(2) }, { rot: -4, offset: .05, ease: st(2) }, { rot: 3, offset: .1, ease: st(2) }, { rot: 0, offset: .15 }, { rot: 0 }], 4800, { at: 2600 }); s.from(s.glyphs(t.q('Title_4'), 'line'), { y: 22, opacity: 0 }, 1150, 800, { each: 100 }); });
    },
    // the sticker sheet: each is stuck down, then each does its own small trick
    '06'(s){
      s.img('base'); const N = ['up', 'prog', 'onli', 'one', 'brk', 'ai', 'warn', 'evo'], id = { up: 'Group 64', prog: 'Frame 2147229894', onli: 'Frame 2147229900', one: 'Frame 2147229895', brk: 'Group 70', ai: 'Group 72', warn: 'Frame 2147229896', evo: 'Group 62' }, v = {}; N.forEach(n => v[n] = s.svg(n));
      s.after(() => { N.forEach((n, i) => stick(s, s.group([v[n].q(id[n])]), 150 + i * 110, i % 2 ? 9 : -9));
        [1, 2, 3].forEach((k, i) => s.loop(v.up.q(`Vector ${k} (Stroke)`), [{ opacity: 1, ease: 'step-end' }, { opacity: .15, offset: .04 + i * .07, ease: 'step-end' }, { opacity: 1, offset: .11 + i * .07, ease: 'step-end' }, { opacity: 1 }], 2400, { at: 1900 }));
        const bars = [139, 140, 141, 142, 143, 144, 145, 146].map(k => v.prog.q('Rectangle ' + k)); bars.forEach((b, i) => { s.from(b, { opacity: 0 }, 700 + i * 130, 60, { ease: st(1) }); s.loop(b, [{ opacity: 1, ease: 'step-end' }, { opacity: .12, offset: .08, ease: 'step-end' }, { opacity: 1, offset: .16 + i * .06, ease: 'step-end' }, { opacity: 1 }], 5200, { at: 2600 }); });
        const men = kids(v.evo.q('Group 61')).slice(0, 5).sort((a, b) => a.getBBox().x - b.getBBox().x); men.forEach((e, i) => s.loop(e, [{ y: 0, ease: OUT }, { y: -16, offset: .04, ease: 'ease-in' }, { y: 0, offset: .08 }, { y: 0 }], 4400, { at: 2200 + i * 170 }));
        const [a, b] = kids(v.brk.q('Vector_13')); breathe(s, a, b, 10, 3000, 2100); const one = v.one; breathe(s, one.q('Vector_11'), one.q('Vector_12'), 9, 3600, 2300);
        s.loop(kids(v.ai.q('Group 71')), [{ y: 0, ease: st(2) }, { y: -8, offset: .04, ease: st(2) }, { y: 0, offset: .08 }, { y: 0 }], 3800, { at: 2400, each: 70 });
        const sk = kids(v.warn.q('Vector'))[0]; s.loop(sk, [{ y: 0, ease: st(2) }, { y: 8, offset: .04, ease: st(2) }, { y: 0, offset: .08, ease: st(2) }, { y: 8, offset: .12, ease: st(2) }, { y: 0, offset: .16 }, { y: 0 }], 4000, { at: 2700 });
        const rings = [v.onli.q('Frame 2147229899'), v.onli.q('Frame 2147229898')].map(e => kids(e)[0]); rings.forEach((e, i) => s.loop(e, [{ opacity: 1, ease: 'step-end' }, { opacity: .35, offset: .06 + i * .08, ease: 'step-end' }, { opacity: 1, offset: .14 + i * .08, ease: 'step-end' }, { opacity: 1 }], 3000, { at: 2000 })); });
    }
  });
})();
