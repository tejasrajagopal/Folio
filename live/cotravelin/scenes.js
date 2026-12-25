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
    // hero: the destinations run past overhead, the name climbs out of the grass, two pins on the map ping
    '01'(s){
      s.img('base'); const [, y, w, h] = s.t.man.tick, t = s.div([0, y, s.w, h], 'overflow:hidden'), run = s.div([0, y, s.w, h], '', t); for (let i = 0; i < 5; i++) s.img('tick', { in: run, box: [i * w, y, w + .6, h] }); s.loop(run, [{ x: 0 }, { x: -w }], 11000, { at: 0 });
      [[1300, 273], [2202, 352]].forEach(([x, y], i) => { const p = s.div([x - 27, y - 27, 54, 54], 'border-radius:50%;border:5px solid #f6f6de;box-sizing:border-box;opacity:0'); s.loop(p, [{ scale: 1, opacity: 0 }, { scale: 1, opacity: 1, offset: .04, ease: OUT }, { scale: 2.3, opacity: 0, offset: .4 }, { scale: 2.3, opacity: 0 }], 3600, { at: 1600 + i * 900 }); });
      const l = s.svg('logo'); s.after(() => { s.from(kids(l.q('Vector_52')).map(e => [e.getBBox().x, e]).sort((a, b) => a[0] - b[0]).map(a => a[1]), { y: 340 }, 300, 1300, { each: 60 }); s.from(s.group([l.q('Vector_51')]), { x: -520, rot: -90 }, 200, 1500); });
    },
    // the jump: both divers fall into frame and keep floating
    '02'(s){
      s.img('base'); words(s, s.svg('head'), 'make travel', 300, 'line', 130, 70); const lg = s.svg('logo'); s.after(() => { const g = s.group([lg.q('Vector')]); s.from(g, { scale: 0, rot: -40 }, 900, 900, { ease: SLAP }); });
      const a = s.img('men', { css: 'clip-path:polygon(860px 0,100% 0,100% 1180px,920px 1180px,920px 1115px,860px 1115px);transform-origin:80% 30%' }), b = s.img('men', { css: 'clip-path:polygon(0 1010px,860px 1010px,860px 1115px,1000px 1115px,1000px 1700px,0 1700px);transform-origin:20% 70%' });
      s.from(a, { y: -900, rot: 10 }, 250, 1700); s.from(b, { x: -900, y: 260, rot: -12 }, 420, 1700); s.drift(a, { x: -16, y: 26, rot: -1.6 }, 5200, { at: 2100 }); s.drift(b, { x: 22, y: -20, rot: 1.8 }, 6100, { at: 2200 });
      words(s, s.svg('sub'), "all about", 900, 'line', 90, 26);
    },
    // the badge stretches open, the letters hop in; now and then a wave runs through them
    '03'(s){
      s.img('base'); const v = s.svg('all'); s.after(() => { const pill = v.q('Vector'), rest = v.q('Group 2147229215'), parts = kids(rest), box = e => e.getBBox(); const glb = parts.sort((a, b) => box(a).x - box(b).x)[0], L = kids(parts[1]).sort((a, b) => box(a).x - box(b).x);
        s.from(pill, { sx: .16, sy: 1, opacity: 0 }, 150, 1100); s.from(glb, { scale: 0, rot: -120 }, 450, 900, { ease: SLAP }); s.from(L, { y: 60, opacity: 0 }, 600, 760, { each: 45, ease: SLAP });
        s.loop(L, [{ y: 0, ease: OUT }, { y: -13, offset: .05, ease: SOFT }, { y: 0, offset: .13 }, { y: 0 }], 5200, { at: 2300, each: 60 }); s.loop(glb, [{ rot: 0, ease: IO }, { rot: 360, offset: .22 }, { rot: 360 }], 5200, { at: 2200 }); });
    },
    // the strip of tickets keeps sliding by
    '04'(s){
      s.img('base'); const m = s.t.man.film, run = s.div([0, 0, s.w, s.h]); [0, 1].forEach(k => s.img('film', { in: run, box: [m[0] + k * 1575, m[1], m[2] + .5, m[3]] })); s.from(run, { x: 700 }, 100, 2200); 
      s.loop(run, [{ x: 0 }, { x: -1575 }], 26000, { at: 2100 });
    },
    // the collage: everything is stuck down in turn, the ticket last, then it all wobbles like cut paper
    '05'(s){
      s.img('base'); const n = ['s3', 's1', 's0', 'm3', 's2', 'm2', 'm1'].filter(k => s.t.man[k]), e = s.imgs(n); e.forEach((i, k) => { slap(s, i, 200 + k * 110, k % 2 ? 9 : -9); s.loop(i, [{ rot: 0, ease: 'step-end' }, { rot: k % 2 ? 1.4 : -1.4, offset: .25, ease: 'step-end' }, { rot: k % 2 ? .4 : -.6, offset: .5, ease: 'step-end' }, { rot: k % 2 ? -1 : 1, offset: .75, ease: 'step-end' }, { rot: 0 }], 2000, { at: 2400 + k * 70 }); });
      const c = s.div([600, 460, 1342, 510]); s.img('card', { in: c }); const h = s.svg('head', c); s.from(c, { scale: 1.2, rot: -4, opacity: 0 }, 950, 720, { ease: SLAP }); s.after(() => s.from(s.glyphs(h.q('Small Groups Big Adventures')), { y: 40, opacity: 0 }, 1250, 700, { each: 22 }));
    },
    // the poster: two globes rise behind the group like a sunrise
    '06'(s){
      s.img('base'); const a = s.svg('e0'), b = s.svg('e1'), t = s.svg('qb'); const m = s.img('men'), q = s.svg('qa');
      s.after(() => { const x = s.group([a.q('Group 2147229409')]), y = s.group([b.q('Group 2147229410')]); s.from(x, { y: 900 }, 250, 1700); s.from(y, { y: 760 }, 100, 1600); s.drift(x, { y: 14 }, 6400, { at: 2300 }); s.drift(y, { y: -12 }, 6400, { at: 2300 });
        s.from(s.glyphs(t.q('Epic group trips starts here'), 'word'), { y: 46, opacity: 0 }, 1000, 1000, { each: 80 }); s.from(s.glyphs(q.querySelector('path'), 'line'), { y: 28, opacity: 0 }, 1300, 1000, { each: 120 }); });
    },
    // the pinboard: photos and stickers are pressed on, the tapes run in opposite directions
    '07'(s){
      s.img('base'); const P = (n, at, r) => { const i = s.img(n); slap(s, i, at, r); return i; };
      P('w0', 500, -14); P('p0', 200, 8); const c = P('w1', 1150, 14); P('p1', 380, -7); P('p2', 300, 9); P('p3', 460, -9);
      s.from(s.img('t0'), { x: -1290, y: -252 }, 500, 1100); const x0 = s.svg('x0'); s.from(x0, { opacity: 0 }, 1000, 500); tape(s, x0, ['Rectangle 161123684', '50+ epic destinations', 'Rectangle 161123685', '400+ Trips_2'], [911.4, 177.9], 13000);
      s.from(s.img('t1'), { x: 1290, y: -187 }, 600, 1100); const x1 = s.svg('x1'); s.from(x1, { opacity: 0 }, 1100, 500); tape(s, x1, ['Rectangle 161123683', '400+ Trips_3', 'Rectangle 161123684_2', '50+ epic destinations_3'], [908.1, -131.8], 13000, true);
      P('p4', 260, -8); const d = P('w3', 1000, -16), e = P('w4', 1250, 18); P('w2', 900, 12); const l = s.svg('logo'); s.after(() => { const g = s.group([l.q('Vector_3')]); s.from(g, { scale: 0, rot: -60 }, 700, 900, { ease: SLAP }); s.loop(g, [{ rot: 0, ease: IO }, { rot: 360, offset: .2 }, { rot: 360 }], 6500, { at: 2600 }); });
      [c, d, e].forEach((i, k) => s.loop(i, [{ rot: 0, ease: SOFT }, { rot: k % 2 ? 5 : -5, offset: .06, ease: SOFT }, { rot: k % 2 ? -3 : 3, offset: .14, ease: SOFT }, { rot: 0, offset: .22 }, { rot: 0 }], 5200, { at: 2800 + k * 1300 }));
    },
    // ten trips: the title lifts, then the counter walks through all ten
    '08'(s){
      s.img('base'); words(s, s.svg('head'), '10 Curated', 300, 'word', 120, 60);
      const T = 8000; [...Array(9)].forEach((_, i) => { const x = 1241 + (i + 1) * 55.45, d = s.div([x, 412, 51, 51], 'border-radius:50%;background:#26d83e;mix-blend-mode:multiply;opacity:0'), a = .05 + (i + 1) * .075; s.loop(d, [{ opacity: 0, scale: .6 }, { opacity: 0, scale: .6, offset: a, ease: OUT }, { opacity: 1, scale: 1, offset: a + .025 }, { opacity: 1, scale: 1, offset: a + .075 }, { opacity: 0, scale: 1, offset: a + .11 }, { opacity: 0, scale: 1 }], T, { at: 1200 }); });
    },
    // the map: the sheets are dealt, the compass spins to north, the cities are pinned one after another
    '10'(s){
      s.img('base'); [['p0', 'Rectangle 161123701', 5], ['p1', 'Rectangle 161123700', 3.5], ['p2', 'Rectangle 161123699', 2.4]].forEach(([n, id, r], i) => { const v = s.svg(n); s.after(() => s.from(v.q(id), { rot: -r, x: -30, opacity: 0 }, 80 + i * 90, 1200)); });
      const m = s.svg('map'), c = s.svg('comp'), l = s.svg('logo'); s.after(() => { const all = s.group([m.q('Group 2147229416')]); s.from(all, { y: 26, opacity: 0 }, 330, 1000);
        const w = kids(m.q('World map')).filter(e => e.id && !/-world$/.test(e.id)), pins = []; let k = 0; for (let i = 0; i + 3 < w.length; i += 4){ const [lab, lead, pin, num] = w.slice(i, i + 4), at = 1000 + k * 85; const p = s.group([pin, num]); pins.push(p); s.from(p, { scale: 0 }, at, 600, { ease: SLAP }); s.draw(lead, at + 100, 350); s.from(lab, { scale: 0, opacity: 0 }, at + 220, 560, { ease: SLAP }); k++; }
        s.loop(pins, [{ scale: 1, ease: OUT }, { scale: 1.45, offset: .03, ease: SOFT }, { scale: 1, offset: .1 }, { scale: 1 }], 7200, { at: 3000, each: 300 });
        const disc = s.group([c.q('Group 2147229417')]), need = c.q('Vector_51'); s.from(disc, { scale: 0 }, 650, 800, { ease: SLAP }); s.from(need, { rot: -420 }, 750, 2300); s.loop(need, [{ rot: 0, ease: SOFT }, { rot: 22, offset: .1, ease: SOFT }, { rot: -14, offset: .2, ease: SOFT }, { rot: 0, offset: .3 }, { rot: 0 }], 5600, { at: 3400 });
        s.from(s.group([l.q('Group 2147229415_2')]), { scale: 1.4, rot: -10, opacity: 0 }, 1500, 700, { ease: SLAP }); });
    },
    // type: the sun with "Aa" comes up in front of the alphabet, which slides slowly behind it
    '11'(s){
      s.img('base'); const a = s.svg('abc'), n = s.svg('name'), d = s.svg('disc'), z = s.svg('aa');
      s.after(() => { const rows = s.glyphs(a.q('abcdefghijklmnopqrstuvwxyz'), 'line'); rows.forEach((r, i) => { s.from(r, { x: i ? 420 : -420, opacity: 0 }, 120 + i * 120, 1700); s.drift(r, { x: i ? 70 : -90 }, 14000, { at: 1900 }); });
        s.from(d.q('Ellipse 2'), { y: 460 }, 350, 1500); s.from(s.glyphs(z.q('Aa')), { y: 420 }, 620, 1300, { each: 110 }); s.from(s.glyphs(n.q('Bricolage Grotesque')), { y: 26, opacity: 0 }, 900, 800, { each: 26 }); });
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
