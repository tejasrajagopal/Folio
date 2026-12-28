// Onli is people levelling up, with a sense of humour. Its world is made of pixels, so it moves in whole steps like a sprite; the photographs in it are alive. One joke at a time, and time to get it.
// Timings in ms (seconds inside frame()); positions come from manifest.json.
(() => {
  const { ramp, land, knock, gust } = Live.move, { OUT, IO, SOFT } = Live.ease, POP = 'cubic-bezier(.3,1.5,.5,1)', st = n => `steps(${n}, end)`;
  const kids = g => [...g.children];
  const stick = (s, e, at, rot) => s.from(e, { scale: 1.3, rot, opacity: 0 }, at, 560, { ease: POP });
  // values held for a few frames each, like a sprite: seq([time, value], …) at time q
  const seq = (q, ...k) => { let v = 0; for (const [t, x] of k) if (q >= t) v = x; return v; };
  // brackets flex: they gather by a pixel, push out by two, hold it and drop back
  const flex = q => seq(q, [0, -1], [.22, 1], [.3, 2], [.95, 1], [1.05, 0]);

  Live.scenes('onli', {
    // hero: the brackets part and the name stands between them. Then they flex, and with every push the temple gets a level brighter, until it is day and the round starts again
    '01'(s){
      s.img('clean'); const M = 'radial-gradient(closest-side,#000 25%,transparent)', day = s.div([850, 850, 1700, 900], `overflow:hidden;opacity:0;-webkit-mask:${M};mask:${M}`); s.img('clean', { in: day, css: 'filter:brightness(1.75)' });
      const b = s.t.man.logo, clip = 'position:absolute;', bar = s.div([905, 538, 730, 298], 'overflow:hidden'), l = s.div([835, 538, 162, 298], 'overflow:hidden'), r = s.div([1543, 538, 162, 298], 'overflow:hidden');
      s.img('logo', { in: bar, box: b, css: 'clip-path:inset(4% 9.6% 4% 9.6%)' }); s.img('logo', { in: l, box: b, css: 'clip-path:polygon(0 0,18.4% 0,18.4% 11%,13% 11%,13% 25%,8.2% 25%,8.2% 75%,13% 75%,13% 89%,18.4% 89%,18.4% 100%,0 100%)' }); s.img('logo', { in: r, box: b, css: 'clip-path:polygon(100% 0,81.5% 0,81.5% 11%,87% 11%,87% 25%,91.8% 25%,91.8% 75%,87% 75%,87% 89%,81.5% 89%,81.5% 100%,100% 100%)' });
      s.from([l, r], { opacity: 0 }, 150, 160, { ease: st(2) }); s.from(l, { x: 354 }, 420, 900, { ease: st(12) }); s.from(r, { x: -354 }, 420, 900, { ease: st(12) }); s.from(bar, { clip: 'inset(0 50% 0 50%)' }, 420, 900, { ease: st(12) }); const A = s.rig([l]), B = s.rig([r]);
      s.frame((t, rest) => { const T = 3.4, u = rest || t < 2.2 ? -1 : t - 2.2, n = Math.floor(u / T) % 4, q = u < 0 ? -1 : u % T, k = flex(q) * 8; A({ x: -k }); B({ x: k }); const lv = u < 0 ? 0 : q >= .3 ? n + 1 : n; day.style.opacity = u < 0 || (n === 3 && q > .95) ? seq(u < 0 ? 9 : q, [.95, .5], [1.1, .25], [1.25, 0]) : (lv * .24 + (q >= .3 && q < .42 ? .12 : 0)).toFixed(2); });
    },
    // the newsletter, read by a person: two quick flicks, a while on one part, a little back to check something, on to the end, and up to the top in one go
    '02'(s){
      s.img('base'); const p = s.img('page'); s.from(p, { y: 1500 }, 150, 1500); const far = -(105 + 2415 - 1662);
      const F = 'cubic-bezier(.12,.75,.2,1)'; s.loop(p, [{ y: 0, ease: F }, { y: -250, offset: .07, ease: F }, { y: -455, offset: .14 }, { y: -455, offset: .34, ease: F }, { y: -400, offset: .4 }, { y: -400, offset: .47, ease: F }, { y: -690, offset: .54, ease: F }, { y: far, offset: .61 }, { y: far, offset: .8, ease: 'cubic-bezier(.5,0,.15,1)' }, { y: 0, offset: .9 }, { y: 0 }], 14500, { at: 2600 });
    },
    // the ad: he scrolls, stops, looks closer and taps; the arrow on the button jumps at the tap
    '03'(s){
      s.img('base'); const c = s.div([313, 133, 620, 542], 'background:#fff'); s.from(c, { y: 60, opacity: 0 }, 100, 900); const f = s.div(s.t.man.pic, 'overflow:hidden', c); const p = s.div(s.t.man.pic, 'transform-origin:75% 70%', f); s.img('pic', { in: p }); const him = s.puppet({ layer: 'pic', in: p, box: [690, 160, 225, 230], parts: [{ at: [848, 250], size: [62, 78], soft: 26, pin: [868, 312] }, { at: [764, 324], size: [44, 40], soft: 24, pin: [800, 345] }] }); s.from(p, { scale: 1.12 }, 100, 2000); s.drift(p, { scale: 1.04 }, 11000, { at: 2100 });
      s.from(s.img('lab', { in: c }), { clip: 'inset(0 100% 0 0)' }, 650, 600, { ease: st(10) }); const l = s.svg('logo', c), t = s.svg('txt', c), b = s.svg('btn', c); s.after(() => { const g = s.group([l.q('Rectangle 122_2'), l.q('Group 56')]); s.from(g, { y: 90 }, 850, 500, { ease: st(8) }); l.style.clipPath = 'inset(400px 0 0 0)';
        s.from(s.glyphs(t.q('Title_2'), 'line'), { y: 22, opacity: 0 }, 1000, 800, { each: 110 }); s.from(s.group([b.q('Group 52')]), { x: -30, opacity: 0 }, 1350, 500, { ease: st(6) }); const go = s.rig([b.q('Vector_6')]); s.frame((t, rest) => { const g = rest ? 0 : ramp(0, 2, t), q = t < 2.6 ? -1 : (t - 2.6) % 6.6, near = q < 0 ? 0 : ramp(2, 2.6, q) * (1 - ramp(4.3, 5, q)), tap = q - 3.1, flick = [.3, .85, 1.5].reduce((a, z) => a + Math.max(0, knock(q - z, 1.5, 6)), 0);
          him([{ rot: g * (-3 * near + .7 * Math.sin(t * .8)), y: g * 2.2 * near }, { y: g * (-2.2 * flick + 2.6 * Math.max(0, knock(tap, 2.5, 8)) - 2.5 * near), rot: g * 1.2 * Math.sin(t * .7) }]); go({ x: rest ? 0 : seq(tap - .12, [0, 9], [.1, 6], [.2, 0], [.5, 5], [.6, 0]) }); }); });
    },
    // the manifesto: six brackets unfold from the pink block. Now and then the club cheers: they duck in, then jump out one after another, the outer ones furthest
    '04'(s){
      s.img('base'); const b = s.svg('b'), m = s.svg('mid'), t = s.svg('txt'); s.after(() => { const team = [], L = kids(b.q('Group 2147229420')), R = kids(b.q('Group 2147229419')), by = d => (p, q) => d * (p.getBBox().x - q.getBBox().x); L.sort(by(-1)); R.sort(by(1));
        s.from(m.q('Vector_7'), { sx: 0, sy: 1 }, 100, 600, { ease: st(8) }); [[L, 1], [R, -1]].forEach(([g, d]) => g.forEach((e, i) => { s.from(e, { x: d * (150 + i * 58) }, 560, 520 + i * 180, { ease: st(8 + i * 2) }); team.push([s.rig([e]), -d, i]); }));
        s.frame((t, rest) => { const q = rest || t < 2.6 ? -9 : (t - 2.6) % 5.4; team.forEach(([e, d, i]) => { const h = (z, k) => seq(z - i * .09, [0, -1], [.18, 1 + i * k], [.28, 2 + i * k], [.62, 1], [.72, 0]); e({ x: d * 6 * (h(q, 1) + (q > 1.3 ? h(q - 1.3, .5) : 0)) }); }); });
        s.from(s.glyphs(t.q('Title'), 'line'), { opacity: 0 }, 900, 120, { each: 85, ease: st(1) }); });
    },
    // the website: a student and a philosopher, at their laptops. The student types and sends; the old man's screen lights up, he reads and nods. Learning goes both ways
    '05'(s){
      s.img('card'); const f = s.div([395, 145, 1750, 1137], 'overflow:hidden'), I = n => s.img(n, { in: f }); const D = (n, parts) => { const m = s.t.man[n], d = s.div([0, 0, s.w, s.h], '', f), go = s.puppet({ layer: n, in: d, box: m, parts: [{ at: [m[0] + m[2] / 2, m[1] + m[3] / 2], size: [m[2] * 2, m[3] * 2], r: 0 }, ...parts] }); return [d, p => go([{}, ...p])]; }, br = I('br'), bl = I('bl'), [sta, old] = D('sta', [{ at: [532, 672], size: [96, 110], soft: 44, pin: [530, 770] }]), tree = I('tree'), nav = I('nav'), [man, him] = D('man', [{ at: [1985, 815], size: [160, 170], soft: 54, pin: [2015, 935] }, { at: [1640, 1152], size: [90, 34], soft: 22 }, { at: [1735, 1146], size: [70, 34], soft: 22 }]), hand = I('hand'), h = s.svg('head', f), t = s.svg('sub', f); s.breeze(tree, { amp: 9, foot: .3, gust: 2 });
      s.from(br, { x: 420 }, 250, 1500); s.from(bl, { x: -420 }, 250, 1500); s.from(sta, { x: -520 }, 100, 1500); s.from([tree, tree.nextSibling], { x: 560 }, 100, 1600, { each: 0 }); s.from(man, { x: 640 }, 300, 1500); s.from(nav, { y: -140 }, 500, 1000); s.from(hand, { x: -260 }, 900, 1200);
      const lid = s.div([740, 850, 150, 160], 'background:radial-gradient(closest-side,#fff,rgba(226,214,255,.9) 55%,transparent);mix-blend-mode:soft-light;opacity:0;clip-path:polygon(38% 5%,100% 20%,58% 95%,0 82%)', sta);
      s.frame((t, rest) => { const T = 9.2, g = rest ? 0 : ramp(0, 2.2, t), q = rest || t < 2.4 ? -1 : (t - 2.4) % T, type = q < 0 ? 0 : (ramp(.2, .4, q) * (1 - ramp(2, 2.1, q))) + (q > 2.6 && q < 2.85 ? 1 : 0), key = n => type * Math.max(0, Math.sin(t * 19 + n * 2.4 + 2 * Math.sin(t * 5))), up = ramp(3, 3.5, q) * (1 - ramp(6.6, 7.4, q)), read = ramp(3.7, 4.3, q) * (1 - ramp(7.4, 8.4, q));
        him([{ rot: g * (.8 * Math.sin(t * .7) - 2.6 * up), y: g * 1.2 * Math.sin(t * .9) }, { y: -5 * key(0) }, { y: -4 * key(1) }]); old([{ rot: g * (-.5 * Math.sin(t * .45) + 2.6 * read + 2 * Math.max(0, knock(q - 5.3, 1.1, 1.8))) }]); lid.style.opacity = q < 3.2 ? 0 : (Math.min(1, (q - 3.2) * 9) * (1 - ramp(4, 7.6, q))).toFixed(3); });
      s.drift(br, { y: -20 }, 5200, { at: 2200 }); s.drift(bl, { y: 18 }, 5800, { at: 2200 }); s.drift(hand, { x: 10, y: 8 }, 4600, { at: 2300 });
      s.after(() => { const W = [h.q('Title_3'), h.q('Title'), h.q('Title_2')]; s.from(s.glyphs(W[0]), { y: 30, opacity: 0 }, 500, 600, { each: 25 }); s.from(s.glyphs(W[1]), { y: 30, opacity: 0 }, 620, 600, { each: 25 }); s.from(s.glyphs(W[2]), { y: 30, opacity: 0 }, 740, 600, { each: 25 });
        const g = s.group([h.q('Rectangle 103'), h.q('Frame')]); s.from(g, { scale: .2, rot: -14, opacity: 0 }, 1150, 620, { ease: POP }); s.loop(g, [{ rot: 0, ease: st(2) }, { rot: -4, offset: .02, ease: st(2) }, { rot: 3, offset: .045, ease: st(2) }, { rot: 0, offset: .07 }, { rot: 0 }], 9200, { at: 7700 }); s.from(s.glyphs(t.q('Title_4'), 'line'), { y: 22, opacity: 0 }, 1150, 800, { each: 100 }); });
    },
    // the sticker sheet: they take turns. The apes hop up the ladder and man jumps highest; the progress bar nearly gets there and doesn't; the skull finds that funny
    '06'(s){
      s.img('base'); const N = ['up', 'prog', 'onli', 'one', 'brk', 'ai', 'warn', 'evo'], id = { up: 'Group 64', prog: 'Frame 2147229894', onli: 'Frame 2147229900', one: 'Frame 2147229895', brk: 'Group 70', ai: 'Group 72', warn: 'Frame 2147229896', evo: 'Group 62' }, v = {}; N.forEach(n => v[n] = s.svg(n));
      s.after(() => { N.forEach((n, i) => stick(s, s.group([v[n].q(id[n])]), 150 + i * 110, i % 2 ? 9 : -9));
        const R = e => s.rig([e]), up = [1, 2, 3].map(k => R(v.up.q(`Vector ${k} (Stroke)`))), bars = [139, 140, 141, 142, 143, 144, 145, 146].map(k => v.prog.q('Rectangle ' + k)).sort((a, b) => a.getBBox().x - b.getBBox().x), was = bars.map(b => b.getAttribute('fill')), full = was[0], whole = R(kids(v.prog.q(id.prog))[0].parentNode);
        bars.forEach((b, i) => s.from(b, { opacity: 0 }, 700 + i * 130, 60, { ease: st(1) }));
        const men = kids(v.evo.q('Group 61')).slice(0, 5).sort((a, b) => a.getBBox().x - b.getBBox().x).map(R), pair = (a, b) => [R(a), R(b)], brk = pair(...kids(v.brk.q('Vector_13'))), one = pair(v.one.q('Vector_11'), v.one.q('Vector_12')), ai = kids(v.ai.q('Group 71')).map(R), sk = R(kids(v.warn.q('Vector'))[0]), rings = [v.onli.q('Frame 2147229899'), v.onli.q('Frame 2147229898')].map(e => R(kids(e)[0])), wide = ([a, b], k) => { a({ x: -k }); b({ x: k }); };
        s.frame((t, rest) => { const q = rest || t < 2.2 ? -99 : (t - 2.2) % 15.5;
          men.forEach((e, i) => { const k = (q - .1 - i * .2) / (i === 4 ? .5 : .3); e({ y: k > 0 && k < 1 ? -Math.round((i === 4 ? 46 : 13 + i * 2) * 4 * k * (1 - k) / 4) * 4 : 0 }); });
          // the last two light up, one slips, it tries again, holds its breath … and drops back to where it was
          const p = q - 2.2, on = seq(p, [0, 1], [.5, 2], [.62, 1], [1, 2], [1.12, 1], [1.24, 2], [2.1, 1], [2.18, 0]); bars.forEach((b, i) => b.setAttribute('fill', i >= 6 && i - 6 < on ? full : was[i])); whole({ x: seq(p, [1.3, 3], [1.4, -3], [1.5, 3], [1.6, -3], [1.7, 3], [1.8, -3], [1.9, 0]), y: seq(p, [2.18, 6], [2.28, 0]) });
          sk({ y: seq(q - 4.8, [0, 8], [.1, 0], [.2, 8], [.3, 0], [.4, 8], [.5, 0], [.85, 6], [.95, 0], [1.05, 6], [1.15, 0]), rot: seq(q - 4.8, [0, -3], [.2, 3], [.4, -3], [.6, 0]) });
          up.forEach((e, i) => e({ x: seq(q - 7 - i * .13, [0, -5], [.12, 10], [.22, 14], [.36, 5], [.44, 0]), y: seq(q - 7 - i * .13, [0, 5], [.12, -10], [.22, -14], [.36, -5], [.44, 0]) }));
          wide(one, 6 * flex(q - 8.6)); ai.forEach((e, i) => e({ y: seq(q - 10.2 - i * .06, [0, -5], [.07, -10], [.2, -5], [.27, 0]) })); wide(brk, 6 * flex(q - 11.8)); rings.forEach((e, i) => e({ opacity: seq(q - 13.3 - i * .1, [0, -.65], [.1, 0], [.3, -.65], [.4, 0]) + 1 })); }); });
    }
  });
})();
