// Nyuway: light is the material. Signs switch on, light crosses the artwork, secrets lock as they are typed. Timings in ms; positions come from manifest.json.
(() => {
  const { OUT, IO, SOFT } = Live.ease, whole = s => [0, 0, s.w, s.h];
  // a lit sign switching on in the dark: a dimmed copy of the picture stutters, then lets go
  const wake = (s, dim = 'brightness(.24) saturate(.7)', at = 0) => { const d = s.img('base', { css: `filter:${dim};opacity:0` }); s.once(d, [{ opacity: 1 }, { opacity: 1, offset: .2 }, { opacity: .35, offset: .23 }, { opacity: .95, offset: .27 }, { opacity: .95, offset: .4 }, { opacity: .2, offset: .43 }, { opacity: .75, offset: .47, ease: OUT }, { opacity: 0 }], at, 2100); return d; };
  const glow = (s, box, c, parent) => s.div(box, `background:radial-gradient(closest-side,${c},transparent);mix-blend-mode:screen;opacity:0`, parent);
  const breathe = (s, e, dur, at, hi = 1) => s.loop(e, [{ opacity: 0, ease: SOFT }, { opacity: hi, offset: .4, ease: SOFT }, { opacity: 0 }], dur, { at });
  const rise = (s, h, id, at, by = 'word', each = 70) => s.after(() => s.from(s.glyphs(h.querySelector(`[id*="${id}"]`), by), { y: 30, opacity: 0 }, at, 1200, { each }));

  Live.scenes('nyuway', {
    // hero: waves of light wake the code in the background, the wordmark assembles
    '01'(s){
      s.img('base');
      s.lamp('base', { size: [1500, 1100], path: [[-700, 1250], [1300, 1050], [3300, 1250]], dur: 9000, on: .8, at: 200, filter: 'brightness(2.1)' });
      s.lamp('base', { size: [1200, 1000], path: [[3200, 500], [1500, 260], [-600, 700]], dur: 9000, on: .8, at: 4400, filter: 'brightness(2.4)' });
      const l = s.svg('logo'); s.after(() => { const p = [...l.q('Vector').children].map(e => [e.getBBox().x, e]).sort((a, b) => a[0] - b[0]).map(a => a[1]); s.from(p, { y: 60, opacity: 0 }, 350, 1200, { each: 75 }); });
    },
    // the sign: it switches on, the tunnel pulses, its last three blocks keep loading
    '02'(s){
      s.img('base'); s.lamp('base', { size: [620, 620], path: [[600, 1500], [600, 580], [600, -340]], dur: 7600, on: .62, at: 2400, filter: 'brightness(1.4)' });
      [[694, 1154, 713, 1150, 713, 1170, 694, 1175], [718.4, 1149, 737, 1143, 737, 1164, 718.4, 1169], [742.6, 1140, 761.6, 1136, 761.6, 1156, 742.6, 1161]].forEach((q, i) => { const x = q[0], y = q[3], w = 20, h = q[7] - q[3] + 1, pt = [0, 2, 4, 6].map(k => `${q[k] - x}px ${q[k + 1] - y}px`).join(',');
        const d = s.div([x, y, w, h], `background:#fff;clip-path:polygon(${pt});opacity:0`); s.loop(d, [{ opacity: 0 }, { opacity: 0, offset: .12 + i * .14 }, { opacity: .85, offset: .14 + i * .14 }, { opacity: .85, offset: .76 }, { opacity: 0, offset: .84 }, { opacity: 0 }], 4200, { at: 2300 }); });
      breathe(s, glow(s, [350, 300, 500, 560], 'rgba(255,80,120,.34)'), 3800, 2200); wake(s);
    },
    // the bus stop at night: the poster lights the street
    '03'(s){
      s.img('base'); s.lamp('base', { size: [420, 640], path: [[-160, 420], [380, 430], [1180, 440]], dur: 8200, on: .6, at: 2400, filter: 'brightness(1.45)' });
      breathe(s, glow(s, [100, 180, 560, 560], 'rgba(255,190,90,.2)'), 5200, 2300); wake(s, 'brightness(.2) saturate(.6)');
    },
    // the prompt types itself; as each secret is reached it is sealed in colour; the current runs through and out, clean
    '04'(s){
      s.img('base'); let at = 350; const R = 'inset(0 100% 0 0)';
      [['t0', 620], ['t1', 640], ['t2', 280], ['e0', 620], ['e1', 720], ['t3', 560], ['t4', 580], ['t5', 260]].forEach(([n, d]) => { s.from(s.img(n), { clip: R }, at, d, { ease: n[0] === 'e' ? OUT : 'steps(28,end)' }); at += d * (n[0] === 'e' ? .55 : .72); });
      s.lamp('full', { size: [420, 100], path: [[1540, 406], [1160, 406], [1010, 406]], dur: 5600, on: .3, at: 1900, filter: 'brightness(1.7)' });
      s.lamp('full', { size: [420, 100], path: [[-240, 406], [140, 406], [290, 406]], dur: 5600, on: .3, at: 1900, filter: 'brightness(1.7)' });
      s.lamp('full', { size: [620, 170], path: [[-60, 652], [640, 652], [1360, 652]], dur: 5600, on: .55, at: 2900, filter: 'brightness(1.5)' });
      [[586, 312, 370, 35], [352, 347, 379, 35]].forEach((b, i) => { const c = s.div(b, 'overflow:hidden;mix-blend-mode:overlay'), g = s.div([b[0] - 160, b[1], 160, b[3]], 'background:linear-gradient(90deg,transparent,rgba(255,255,255,.75),transparent)', c); s.loop(g, [{ x: 0, ease: SOFT }, { x: b[2] + 160, offset: .3 }, { x: b[2] + 160 }], 5600, { at: 3500 + i * 220 }); });
    },
    // the home page: the headline settles, prompts run in from the left, leave protected on the right, the mark between them glows
    '05'(s){
      s.img('base');
      s.from(s.img('h0'), { y: 46, opacity: 0 }, 250, 1300); s.from(s.img('h1'), { y: 46, opacity: 0 }, 370, 1300); s.from(s.img('p'), { y: 30, opacity: 0 }, 560, 1200); s.from(s.img('b'), { y: 24, opacity: 0 }, 720, 1100);
      const L = { dur: 4800, on: .44, size: [560, 1100] };
      s.lamp('base', { ...L, path: [[200, 1250], [760, 1250], [1180, 1250]], at: 900, filter: 'brightness(2.2)' }); s.lamp('base', { ...L, path: [[1400, 1250], [1840, 1250], [2480, 1250]], at: 2700, filter: 'brightness(1.8)' });
      const g = glow(s, [948, 900, 700, 700], 'rgba(255,120,60,.42)'); s.loop(g, [{ opacity: 0 }, { opacity: 1, offset: .12, ease: SOFT }, { opacity: 0, offset: .5 }, { opacity: 0 }], 4800, { at: 2500 });
      s.loop(s.img('icon'), [{ filter: 'brightness(1)' }, { filter: 'brightness(1.28)', offset: .1, ease: SOFT }, { filter: 'brightness(1)', offset: .42 }, { filter: 'brightness(1)' }], 4800, { at: 2500 });
    },
    // the disks slide up out of the dark; light runs down the slot, a sheen turns on the hub
    '06'(s){
      s.img('base'); s.from(s.img('red'), { x: -190 }, 500, 1500); s.from(s.img('yel'), { x: 190 }, 580, 1500);
      const b = s.div(s.t.man.blue, 'overflow:hidden'); s.from(b, { y: 660 }, 100, 1700); s.img('blue', { in: b });
      s.lamp('blue', { in: b, size: [520, 1100], path: [[-60, 300], [640, 500], [1380, 760]], dur: 7400, on: .5, at: 2000, filter: 'brightness(1.35)' });
      s.lamp('blue', { in: b, size: [70, 260], path: [[756, 140], [756, 370], [756, 600]], dur: 3700, on: .55, at: 1900, filter: 'brightness(1.8) saturate(1.2)' });
      const h = s.div([478, 516, 340, 340], 'border-radius:50%;background:conic-gradient(transparent 0 8%,rgba(170,240,255,.36) 16%,transparent 25% 58%,rgba(170,240,255,.3) 66%,transparent 75%);mix-blend-mode:screen;-webkit-mask:radial-gradient(closest-side,transparent 14%,#000 30% 82%,transparent);mask:radial-gradient(closest-side,transparent 14%,#000 30% 82%,transparent)', b);
      s.from(h, { opacity: 0 }, 1500, 1200); s.loop(h, [{ rot: 0 }, { rot: 360 }], 11000, { at: 0 });
    },
    // the dock: the icons arrive, then Nyuway hops, asking to be opened
    '07'(s){
      s.img('base'); const r = 'border-radius:27px', d = s.img('dot', { css: 'border-radius:12px' }), n = s.img('n', { css: r }), g = s.img('gear', { css: r }), w = s.img('gear', { css: 'clip-path:circle(46px at 58.5px 59px);transform-origin:58.5px 59px' });
      s.from([n, g, w], { y: 60, opacity: 0 }, 250, 1100, { each: 0 }); s.from(d, { scale: 0 }, 800, 800);
      s.loop(w, [{ rot: 0, ease: IO }, { rot: 180, offset: .3 }, { rot: 180, offset: .5, ease: IO }, { rot: 360, offset: .8 }, { rot: 360 }], 9000, { at: 1900 });
      const up = 'cubic-bezier(.2,.7,.4,1)', dn = 'cubic-bezier(.6,0,.8,.3)'; s.loop(n, [{ y: 0, ease: up }, { y: -66, offset: .07, ease: dn }, { y: 0, offset: .14, ease: up }, { y: -40, offset: .2, ease: dn }, { y: 0, offset: .26, ease: up }, { y: -12, offset: .29, ease: dn }, { y: 0, offset: .32 }, { y: 0 }], 5200, { at: 1700 });
      s.loop(d, [{ scale: 1 }, { scale: 1.25, offset: .08, ease: SOFT }, { scale: 1, offset: .24 }, { scale: 1 }], 5200, { at: 1700 });
    },
    // the code is typed in, line by line, while the scan below it lifts the stream and the tools light in turn
    '08'(s){
      s.img('base'); [0, 1, 2, 3, 4, 5].forEach(i => s.from(s.img('r' + i), { clip: 'inset(0 100% 0 0)' }, 300 + i * 260, 900, { ease: 'steps(40,end)' }));
      s.lamp('full', { size: [1100, 260], path: [[900, 1640], [900, 1330], [900, 1120]], dur: 5200, on: .5, at: 700, filter: 'brightness(2)' }); s.lamp('full', { size: [1100, 260], path: [[1600, 1640], [1600, 1330], [1600, 1120]], dur: 5200, on: .5, at: 1900, filter: 'brightness(2)' });
      s.lamp('beam', { size: [420, 110], path: [[840, 330], [1400, 330], [2060, 330]], dur: 5200, on: .4, at: 1500, filter: 'brightness(2)' });
      [0, 1, 2].forEach(i => s.loop(s.img('i' + i), [{ filter: 'brightness(1)' }, { filter: 'brightness(1.5)', offset: .06, ease: SOFT }, { filter: 'brightness(1)', offset: .3 }, { filter: 'brightness(1)' }], 5200, { at: 2200 + i * 420 }));
    },
    // the phone: light falls down the threads into the square
    '09'(s){
      const a = s.div(whole(s), 'transform-origin:48% 42%'); s.img('base', { in: a }); s.from(a, { scale: 1.07 }, 0, 2800);
      s.lamp('base', { in: a, size: [250, 260], path: [[590, 10], [625, 190], [655, 330]], dur: 3400, on: .55, at: 900, filter: 'brightness(1.9)' });
      const g = glow(s, [470, 210, 380, 380], 'rgba(255,130,60,.5)', a); s.loop(g, [{ opacity: 0 }, { opacity: 1, offset: .12, ease: SOFT }, { opacity: 0, offset: .55 }, { opacity: 0 }], 3400, { at: 2500 });
    },
    // type: the rule runs across, then the words come up under it
    '10'(s){
      s.img('base'); const b = s.img('bar'); s.from(b, { clip: 'inset(0 100% 0 0)' }, 150, 1500, { ease: IO }); rise(s, s.svg('head'), 'Protect code', 450); rise(s, s.svg('sub'), 'Nyuway is', 1050, 'line', 110);
      const g = s.div([198, 240, 904, 22], 'overflow:hidden;mix-blend-mode:screen'), l = s.div([-122, 240, 320, 22], 'background:radial-gradient(closest-side,rgba(255,255,255,.95),rgba(255,255,255,.2) 40%,transparent)', g); s.loop(l, [{ x: 0, ease: SOFT }, { x: 1230, offset: .4 }, { x: 1230 }], 5200, { at: 1900 });
    },
    // the lens: light turns on the disc as on a CD, its four corners blink as it finds focus
    '11'(s){
      s.img('base'); const m = s.t.man.disc, [x, y, w, h] = m, mask = 'conic-gradient(transparent 0 4%,#000 11%,transparent 19% 52%,#000 61%,transparent 70%)';
      const d = s.div(m, 'border-radius:50%;overflow:hidden;clip-path:circle(366px at 370px 369px)'), o = s.div(m, `-webkit-mask:${mask};mask:${mask}`, d), i = s.img('disc', { in: o, css: 'filter:brightness(1.55) saturate(1.35)' });
      s.from(d, { opacity: 0 }, 300, 1200); s.loop(o, [{ rot: 0 }, { rot: 360 }], 12000, { at: 0 }); s.loop(i, [{ rot: 0 }, { rot: -360 }], 12000, { at: 0 });
      const dark = s.div(m, 'border-radius:50%;background:#050505;clip-path:circle(367px at 370px 369px);opacity:0'); s.once(dark, [{ opacity: .94, scale: 1, ease: SOFT }, { opacity: 0, scale: 1 }], 0, 1700);
      [[273, 488], [1028, 488], [1028, 1244], [273, 1244]].forEach(([cx, cy], k) => { const g = glow(s, [cx - 60, cy - 60, 120, 120], 'rgba(255,240,235,.95)'); s.loop(g, [{ opacity: 0 }, { opacity: 1, offset: .04, ease: SOFT }, { opacity: 0, offset: .2 }, { opacity: 0 }], 4800, { at: 700 + k * 240 }); });
    },
    // the cards on the desk: a lamp passes over them
    '13'(s){ const a = s.div(whole(s)); s.img('base', { in: a }); s.from(a, { scale: 1.07 }, 0, 2800); s.lamp('base', { in: a, size: [760, 1300], path: [[-460, 300], [650, 420], [1760, 540]], dur: 8600, on: .55, at: 900, filter: 'brightness(1.4)' }); },
    // the billboard: it switches on and its colours keep moving
    '14'(s){
      s.img('base'); s.lamp('base', { size: [720, 640], path: [[-260, 380], [640, 390], [1600, 400]], dur: 8000, on: .72, at: 2100, filter: 'brightness(1.42)' });
      breathe(s, glow(s, [200, 380, 900, 560], 'rgba(255,130,80,.16)'), 6000, 2200); wake(s);
    },
    // the console: the bars fill along the tilt of the screen, a reflection slides over the glass
    '15'(s){
      s.img('base'); const cover = (x, y, w, h, r, c, f, at) => { const d = s.div([x, y, w, h], `background:${c};transform-origin:0 0;transform:rotate(${r}deg);opacity:0`); s.once(d, [{ clipPath: 'inset(0 0 0 0)', opacity: 1, ease: IO }, { clipPath: f, opacity: 1, offset: .999 }, { clipPath: f, opacity: 0 }], at, 1500); };
      [[865, 538, 229, 26], [897, 573, 154, 26], [931, 615, 209, 26]].forEach((b, i) => cover(...b, -37.4, '#060606', 'inset(0 0 0 100%)', 350 + i * 140));
      [[664, 760, 50, 80], [686, 703, 50, 112], [769, 724, 50, 47]].forEach((b, i) => cover(...b, -37.4, '#050505', 'inset(0 0 100% 0)', 650 + i * 140));
      const g = s.div(whole(s), 'overflow:hidden;clip-path:polygon(134px 640px,984px 14px,1300px 330px,1300px 847px,400px 847px)'), l = s.div([-900, -500, 420, 2000], 'background:linear-gradient(90deg,transparent,rgba(190,215,255,.13) 40%,rgba(190,215,255,.05) 60%,transparent);rotate:28deg', g); s.loop(l, [{ x: 0, ease: SOFT }, { x: 2700, offset: .5 }, { x: 2700 }], 7800, { at: 1500 });
    },
    // three protections: the print is scanned, the card number streams away as code, the check steps along the row
    '16'(s){
      s.img('base'); s.lamp('base', { size: [220, 90], path: [[86, 250], [86, 350], [86, 460]], dur: 3800, on: .5, at: 500, filter: 'brightness(1.9)' }); s.lamp('base', { size: [150, 170], path: [[86, 640], [86, 540], [86, 390]], dur: 3800, on: .5, at: 1700, filter: 'brightness(2.2)' });
      s.lamp('base', { size: [230, 420], path: [[600, 355], [780, 355], [930, 355]], dur: 3800, on: .6, at: 700, filter: 'brightness(1.7)' });
      const e = glow(s, [640, 170, 120, 370], 'rgba(255,150,200,.55)'); breathe(s, e, 3800, 600);
      [[990, 312, 84, 87], [1080, 312, 84, 87], [1258, 312, 84, 87]].forEach((b, i) => { const d = s.div(b, 'border:2px solid transparent;border-image:linear-gradient(60deg,#3f8cff,#ffb27a,#ff3b2f) 1;box-sizing:border-box;box-shadow:inset 0 0 26px rgba(255,110,70,.35);opacity:0'); s.loop(d, [{ opacity: 0 }, { opacity: 1, offset: .05, ease: SOFT }, { opacity: 0, offset: .24 }, { opacity: 0 }], 3800, { at: 900 + i * 560 }); });
    }
  });
})();
