// Cotravelin: paper, stickers and tickets. Things are slapped down, slide past and bob about. Timings in ms; positions come from manifest.json.
(() => {
  const { OUT, IO, SOFT, LIN } = Live.ease, SLAP = 'cubic-bezier(.3,1.45,.5,1)';
  // a sticker is pressed on: it lands from a little above, then settles
  const slap = (s, e, at, rot = 8) => { s.from(e, { scale: 1.35, rot, opacity: 0 }, at, 620, { ease: SLAP }); };
  const bob = (s, e, dur, y = -10, rot = 1.2, at = 2400) => s.drift(e, { y, rot }, dur, { at });
  const words = (s, h, id, at, by = 'word', each = 80, y = 44) => s.after(() => { const e = id ? h.querySelector(`[id*="${id}"]`) : h.querySelector('path'); s.from(s.glyphs(e.tagName === 'g' ? e.querySelector('path') : e, by), { y, opacity: 0 }, at, 1000, { each }); });
  const kids = g => [...g.children];
  // tape: the same run of words, repeated, travelling along the tape's own slant
  const tape = (s, h, items, [dx, dy], dur, back) => s.after(() => { const g = s.group(h.qs(...items)), set = g.cloneNode(true); [...g.parentNode.children].forEach(e => e !== g && e.remove()); set.querySelectorAll('[id]').forEach(e => e.removeAttribute('id'));
    const run = s.group([g]); [-2, -1, 1, 2].forEach(k => { const c = set.cloneNode(true); c.removeAttribute('class'); c.setAttribute('transform', `translate(${k * dx} ${k * dy})`); run.append(c); }); g.removeAttribute('class');
    s.loop(run, back ? [{ x: 0, y: 0 }, { x: -dx, y: -dy }] : [{ x: 0, y: 0 }, { x: dx, y: dy }], dur, { at: 0 }); });

  Live.scenes('cotravelin', {
    // hero: the logo never moves. Behind it the destinations run past, the grass sways and two pins on the map ping
    '01'(s){
      s.img('base'); s.breeze(s.img('g0'), { amp: 9, foot: .06 }); s.breeze(s.img('g1'), { amp: 8, foot: .06 });
      const [, y, w, h] = s.t.man.tick, t = s.div([0, y, s.w, h], 'overflow:hidden'), run = s.div([0, y, s.w, h], '', t); for (let i = 0; i < 5; i++) s.img('tick', { in: run, box: [i * w, y, w + .6, h] }); s.loop(run, [{ x: 0 }, { x: -w }], 13000, { at: 0 });
      [[1300, 273], [2202, 352]].forEach(([x, y], i) => { const p = s.div([x - 27, y - 27, 54, 54], 'border-radius:50%;border:4px solid #f6f6de;box-sizing:border-box;opacity:0'); s.loop(p, [{ scale: 1, opacity: 0 }, { scale: 1, opacity: .8, offset: .04, ease: OUT }, { scale: 1.9, opacity: 0, offset: .4 }, { scale: 1.9, opacity: 0 }], 4800, { at: 900 + i * 1600 }); });
      s.svg('logo');
    },
    // the sticker: pressed on from one end, then a corner lifts and lies flat again
    '03'(s){
      s.img('base'); const v = s.svg('all'); s.after(() => { const NS = 'http://www.w3.org/2000/svg', svg = v.querySelector('svg'), art = svg.firstElementChild, d = v.q('Vector').getAttribute('d');
        const add = (t, a, to = svg) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); to.append(e); return e; }, defs = add('defs', {});
        const cut = id => add('polygon', {}, add('clipPath', { id }, defs)), keep = cut('peel-a'), off = cut('peel-b');
        const g = add('linearGradient', { id: 'peel-g', gradientUnits: 'userSpaceOnUse' }, defs); [[0, '#d9d23a'], [.16, '#fffde0'], [.42, '#f8f4a2'], [1, '#efe98a']].forEach(([o, c]) => add('stop', { offset: o, 'stop-color': c }, g));
        const front = add('g', { 'clip-path': 'url(#peel-a)' }); front.append(art); const back = add('g', {});
        const flap = f => add('path', { d, ...f, 'clip-path': 'url(#peel-b)' }, back), shade = [[7, 9, .05], [5, 6, .06], [2.5, 3, .07]].map(([x, y, o]) => [flap({ fill: '#1d3a08', 'fill-opacity': o }), x, y]), top = flap({ fill: 'url(#peel-g)' });
        // the fold runs across the sticker at a slant. at: how far along [nx, ny] it stands; beyond it the paper is turned over
        const nx = Math.cos(.38), ny = -Math.sin(.38), END = nx * 1038 + ny * 337 - 4, L = 2600, ease = x => x < 0 ? 0 : x > 1 ? 1 : 1 - Math.pow(1 - x, 3.2), soft = x => { x = Math.min(1, Math.max(0, x)); return x * x * x * (x * (x * 6 - 15) + 10); };
        const half = (k, side) => { const px = nx * k, py = ny * k, q = [[-L, 0], [L, 0], [L, side * L], [-L, side * L]]; return q.map(([a, b]) => `${px - ny * a + nx * b},${py + nx * a + ny * b}`).join(' '); };
        const fold = k => { back.style.display = k >= END ? 'none' : ''; k = Math.min(k, END + 20); keep.setAttribute('points', half(k, -1)); if (k >= END) return; off.setAttribute('points', half(k, 1));
          const m = (x, y) => `matrix(${1 - 2 * nx * nx} ${-2 * nx * ny} ${-2 * nx * ny} ${1 - 2 * ny * ny} ${2 * k * nx + x} ${2 * k * ny + y})`; top.setAttribute('transform', m(0, 0)); shade.forEach(([e, x, y]) => e.setAttribute('transform', m(-x, y)));
          const w = Math.min(120, 26 + (END - k) * .5); g.setAttribute('x1', nx * k); g.setAttribute('y1', ny * k); g.setAttribute('x2', nx * (k + w)); g.setAttribute('y2', ny * (k + w)); };
        // pressed on from the left; from then on its corner lifts a little now and again, and lies flat
        s.end = 1700; s.frame((t, rest) => { if (rest) return fold(END + 20); const p = (t - 3) % 6.4, lift = t < 3 ? 0 : soft(p / 1.3) - soft((p - 1.7) / 1.1); fold(END + 6 - 560 * (1 - ease((t - .1) / 1.6)) - 78 * lift); }); s.from(v, { opacity: 0 }, 0, 260); });
    },
    // the strip of tickets keeps sliding by
    '04'(s){
      s.img('base'); const m = s.t.man.film, run = s.div([0, 0, s.w, s.h]); [0, 1].forEach(k => s.img('film', { in: run, box: [m[0] + k * 1575, m[1], m[2] + .5, m[3]] })); s.from(run, { x: 700 }, 100, 2200); 
      s.loop(run, [{ x: 0 }, { x: -1575 }], 26000, { at: 2100 });
    },
    // the collage: everything is stuck down in turn, the ticket last, then it all wobbles like cut paper
    '05'(s){
      s.img('base'); const n = ['s3', 's1', 's0', 'm3', 's2', 'm2', 'm1'].filter(k => s.t.man[k]), e = s.imgs(n); e.forEach((i, k) => { slap(s, i, 200 + k * 110, k % 2 ? 9 : -9); s.loop(i, [{ rot: 0, ease: 'step-end' }, { rot: k % 2 ? .7 : -.7, offset: .25, ease: 'step-end' }, { rot: k % 2 ? .2 : -.3, offset: .5, ease: 'step-end' }, { rot: k % 2 ? -.5 : .5, offset: .75, ease: 'step-end' }, { rot: 0 }], 2800, { at: 2400 + k * 70 }); });
      const c = s.div([600, 460, 1342, 510]); s.img('card', { in: c }); const h = s.svg('head', c); s.from(c, { scale: 1.2, rot: -4, opacity: 0 }, 950, 720, { ease: SLAP }); s.after(() => s.from(s.glyphs(h.q('Small Groups Big Adventures')), { y: 40, opacity: 0 }, 1250, 700, { each: 22 }));
    },
    // the poster: no intro. The two globes rise and sink behind the group, forever
    '06'(s){
      s.img('base'); const a = s.svg('e0'), b = s.svg('e1'); s.svg('qb'); s.img('men'); s.svg('qa');
      s.after(() => { s.drift(s.group([a.q('Group 2147229409')]), { y: 30 }, 7000, { at: 0 }); s.drift(s.group([b.q('Group 2147229410')]), { y: -26 }, 7000, { at: 0 }); });
    },
    // the pinboard: no intro. The tapes run in opposite directions, three stickers rock a little
    '07'(s){
      s.img('base'); const P = n => s.img(n);
      P('w0'); P('p0'); const c = P('w1'); P('p1'); P('p2'); P('p3');
      s.img('t0'); tape(s, s.svg('x0'), ['Rectangle 161123684', '50+ epic destinations', 'Rectangle 161123685', '400+ Trips_2'], [911.4, 177.9], 15000);
      s.img('t1'); tape(s, s.svg('x1'), ['Rectangle 161123683', '400+ Trips_3', 'Rectangle 161123684_2', '50+ epic destinations_3'], [908.1, -131.8], 15000, true);
      P('p4'); const d = P('w3'), e = P('w4'); P('w2'); s.svg('logo');
      [c, d, e].forEach((i, k) => s.drift(i, { rot: k % 2 ? 2.6 : -2.6 }, 5600, { at: k * 500 }));
    },
    // ten trips: the title lifts, then the counter walks through all ten
    '08'(s){
      s.img('base'); words(s, s.svg('head'), '10 Curated', 300, 'word', 120, 60);
      const T = 8000; [...Array(9)].forEach((_, i) => { const x = 1241 + (i + 1) * 55.45, d = s.div([x, 412, 51, 51], 'border-radius:50%;background:#26d83e;mix-blend-mode:multiply;opacity:0'), a = .05 + (i + 1) * .075; s.loop(d, [{ opacity: 0, scale: .6 }, { opacity: 0, scale: .6, offset: a, ease: OUT }, { opacity: 1, scale: 1, offset: a + .025 }, { opacity: 1, scale: 1, offset: a + .075 }, { opacity: 0, scale: 1, offset: a + .11 }, { opacity: 0, scale: 1 }], T, { at: 1200 }); });
    },
    // the map: no intro. The pins light up one after another, the compass needle swings and settles
    '10'(s){
      s.img('base'); ['p0', 'p1', 'p2'].forEach(n => s.svg(n)); const m = s.svg('map'), c = s.svg('comp'); s.svg('logo');
      s.after(() => { const w = kids(m.q('World map')).filter(e => e.id && !/-world$/.test(e.id)), pins = []; for (let i = 0; i + 3 < w.length; i += 4) pins.push(s.group([w[i + 2], w[i + 3]]));
        s.loop(pins, [{ scale: 1, ease: SOFT }, { scale: 1.22, offset: .05, ease: SOFT }, { scale: 1, offset: .13 }, { scale: 1 }], 7200, { at: 300, each: 300 });
        s.loop(c.q('Vector_51'), [{ rot: 0, ease: SOFT }, { rot: 16, offset: .16, ease: SOFT }, { rot: -9, offset: .32, ease: SOFT }, { rot: 0, offset: .46 }, { rot: 0 }], 7200, { at: 300 }); });
    },
    // type: the two rows of the alphabet slide slowly past each other. Nothing else moves
    '11'(s){
      s.img('base'); const a = s.svg('abc'); s.svg('name'); s.svg('disc'); s.svg('aa');
      s.after(() => s.glyphs(a.q('abcdefghijklmnopqrstuvwxyz'), 'line').forEach((r, i) => s.drift(r, { x: i ? 46 : -46 }, 15000, { at: 0 })));
    },
    // the price card unfolds; the globe lines behind it breathe
    '12'(s){
      s.img('base'); const v = s.svg('lines', undefined), c = ['c0', 'c1', 'c2'].map(n => s.svg(n)), id = ['Frame 2147229369', 'Frame 2147229388', 'Frame 2147229378']; s.after(() => { const g = s.group([v.q('Vector')]); s.from(g, { scale: 1.12, opacity: 0 }, 0, 2000); s.drift(g, { scale: 1.035, rot: .8 }, 12000, { at: 2100 });
        const h = c.map((e, i) => s.group([e.q(id[i])])); s.from(h[2], { y: -58, opacity: 0 }, 900, 1000); s.from(h[1], { y: -110, opacity: 0 }, 480, 1100); s.from(h[0], { y: 40, opacity: 0 }, 150, 1000); c[2].style.zIndex = 0; c[1].style.zIndex = 1; c[0].style.zIndex = 2;
        s.loop(h[2], [{ filter: 'brightness(1)' }, { filter: 'brightness(1.12)', offset: .08, ease: SOFT }, { filter: 'brightness(1)', offset: .26 }, { filter: 'brightness(1)' }], 4600, { at: 2600 }); });
    },
    // the site: the forest drifts slowly closer behind the copy
    '13'(s){
      s.img('base'); const m = s.t.man.pic, f = s.div(m, 'overflow:hidden;border-radius:9px'), p = s.img('pic', { in: f, css: 'transform-origin:55% 60%' }); s.from(p, { scale: 1.1 }, 0, 2800); s.drift(p, { scale: 1.05 }, 16000, { at: 2800 });
      s.img('nav'); s.from(s.img('txt'), { y: 40, opacity: 0 }, 450, 1200); const b = s.img('btn'); s.from(b, { y: 30, opacity: 0 }, 750, 1000); s.loop(b, [{ scale: 1, ease: SOFT }, { scale: 1.05, offset: .08, ease: SOFT }, { scale: 1, offset: .2 }, { scale: 1 }], 4400, { at: 2600 });
    }
  });
})();
