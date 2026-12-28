// Cotravelin is a few friends on a trip, told in paper: things are pulled, pressed, stuck and unstuck by hand, the cut-outs move a few frames a second like stop-motion, and each behaves like what it is.
// Timings in ms (seconds inside frame()); positions come from manifest.json.
(() => {
  const { ramp, glide, land, knock, blink, gust } = Live.move, { OUT, IO, SOFT, LIN } = Live.ease, SLAP = 'cubic-bezier(.3,1.45,.5,1)';
  // a sticker is pressed on: it lands from a little above, then settles
  const slap = (s, e, at, rot = 8) => { s.from(e, { scale: 1.35, rot, opacity: 0 }, at, 620, { ease: SLAP }); };
  const bob = (s, e, dur, y = -10, rot = 1.2, at = 2400) => s.drift(e, { y, rot }, dur, { at });
  const words = (s, h, id, at, by = 'word', each = 80, y = 44) => s.after(() => { const e = id ? h.querySelector(`[id*="${id}"]`) : h.querySelector('path'); s.from(s.glyphs(e.tagName === 'g' ? e.querySelector('path') : e, by), { y, opacity: 0 }, at, 1000, { each }); });
  const kids = g => [...g.children], all = s => ({ at: [s.w / 2, s.h / 2], size: [s.w * 1.2, s.h * 1.2], r: 0 });
  // tape: the same run of words, repeated, travelling along the tape's own slant
  const tape = (s, h, items, [dx, dy], dur, back) => s.after(() => { const g = s.group(h.qs(...items)), set = g.cloneNode(true); [...g.parentNode.children].forEach(e => e !== g && e.remove()); set.querySelectorAll('[id]').forEach(e => e.removeAttribute('id'));
    const run = s.group([g]); [-2, -1, 1, 2].forEach(k => { const c = set.cloneNode(true); c.removeAttribute('class'); c.setAttribute('transform', `translate(${k * dx} ${k * dy})`); run.append(c); }); g.removeAttribute('class');
    s.loop(run, back ? [{ x: 0, y: 0 }, { x: -dx, y: -dy }] : [{ x: 0, y: 0 }, { x: dx, y: dy }], dur, { at: 0 }); });

  Live.scenes('cotravelin', {
    // hero: the logo never moves. Behind it the three keep walking, each at their own pace, the grass gives way in gusts, the destinations run past and two pins on the map ping
    '01'(s){
      s.img('base'); s.breeze(s.img('g0'), { amp: 12, foot: .06, gust: 1 }); s.breeze(s.img('g1'), { amp: 11, foot: .06, gust: 1.5 });
      const three = s.puppet({ box: [700, 800, 400, 400], parts: [{ at: [806, 985], size: [96, 270], soft: 30, pin: [806, 1125] }, { at: [915, 985], size: [66, 240], soft: 26, pin: [915, 1110] }, { at: [1006, 950], size: [74, 240], soft: 26, pin: [1008, 1080] }] });
      s.frame((t, rest) => { const g = rest ? 0 : ramp(0, 2, t); three([[5.1, 1.5, 3.4], [5.9, 1.7, 3], [4.5, 1.3, 2.6]].map(([w, r, y], i) => ({ rot: g * r * Math.sin(t * w / 2 + i), y: g * -y * Math.abs(Math.sin(t * w / 2 + i + .5)) }))); });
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
    // a roll of tickets, pulled along by hand: a little slack first, a tug, the strip runs on and swings back. Then you look at the picture for a while
    '04'(s){
      s.img('base'); const m = s.t.man.film, run = s.div([0, 0, s.w, s.h]); [-1, 0, 1].forEach(k => s.img('film', { in: run, box: [m[0] + k * 1575, m[1], m[2] + .5, m[3]] })); s.from(run, { x: 700 }, 100, 1500); const hand = s.rig([run], [623, 405]);
      const wait = [2.9, 2.3, 3.5], T = wait.reduce((a, b) => a + b); s.frame((t, rest) => { const u = rest || t < 2.6 ? 0 : t - 2.6; let q = u % T, n = 0; while (q > wait[n]) q -= wait[n++]; const e = u ? land(q - .42, .85, 4.6) : 0, slack = u ? ramp(0, .4, q) * (q < .42 ? 1 : 0) : 0; hand({ x: -((n + e) * 525) % 1575 + 16 * slack + (q >= .42 && u ? 16 * Math.exp(-(q - .42) * 12) : 0), rot: u ? -.7 * knock(q - .42, 1.1, 4.2) : 0 }); });
    },
    // the collage: everything is stuck down, the ticket last. Then each cut-out does what it does: the boat rocks, the plane climbs, the balloon hangs in the air, the bike idles, the bus finds a bump. The mountain stays where it is
    '05'(s){
      s.img('base'); const N = ['s3', 's1', 's0', 'm3', 's2', 'm2', 'm1'].filter(k => s.t.man[k]), pin = { s3: [330, 560], s1: [1050, 400], s0: [2030, 120], m3: [2420, 1040], s2: [250, 1260], m2: [980, 1400], m1: [2050, 1400] };
      const cut = N.map((k, i) => { const m = s.t.man[k], pose = k === 'm1' ? null : s.puppet({ layer: k, box: m, parts: [{ at: [m[0] + m[2] / 2, m[1] + m[3] / 2], size: [m[2] * 2, m[3] * 2], r: 0, pin: pin[k] }] }), e = pose ? pose.el : s.img(k); slap(s, e, 200 + i * 110, i % 2 ? 9 : -9); return [k, pose]; });
      const act = { s3: t => ({ rot: 2.1 * Math.sin(t * 1.25) + .5 * Math.sin(t * 2.9), y: 5 * Math.sin(t * 1.25 + 1) }), s1: t => { const g = Math.sin(t * .55); return { x: 13 * g, y: -9 * g + 3 * Math.sin(t * 1.7), rot: -1.7 * Math.cos(t * .55) }; }, s0: t => ({ y: -15 * Math.sin(t * .62), rot: 1.5 * Math.sin(t * .62 + 1.2) }), m3: t => ({ rot: 1.3 * knock(t % 7.1 - 3.2, .8, 1.5) }),
        s2: t => { const q = t % 5.2 - 2.6, rev = ramp(0, .2, q) * (1 - ramp(.8, 1.2, q)); return { y: (Math.floor(t * 12) % 2 ? 1.4 : -1.4) * (.7 + 1.5 * rev), rot: -2.4 * rev }; }, m2: t => { const q = t % 4.3 - 1.1; return { y: -13 * Math.max(0, knock(q, 1.6, 4)) + 5 * knock(q - .16, 2.2, 4), rot: 1.6 * knock(q, 1.5, 3.4) + .25 * Math.sin(t * 5) }; } };
      let was = NaN; s.frame((t, rest) => { const f = rest ? -1 : Math.max(0, Math.floor((t - 2.2) * 12)); if (f === was) return; was = f; const g = f < 0 ? 0 : ramp(0, 14, f); cut.forEach(([k, pose]) => { if (!pose) return; const a = act[k](Math.max(0, f) / 12), o = {}; for (const n in a) o[n] = a[n] * g; pose([o]); }); });
      const c = s.div([600, 460, 1342, 510]); s.img('card', { in: c }); const h = s.svg('head', c); s.from(c, { scale: 1.2, rot: -4, opacity: 0 }, 950, 720, { ease: SLAP }); s.after(() => s.from(s.glyphs(h.q('Small Groups Big Adventures')), { y: 40, opacity: 0 }, 1250, 700, { each: 22 }));
    },
    // the poster: no intro. One tells a story with his hand, the others listen, nod and look, while the world comes up behind them like a sun
    '06'(s){
      s.img('base'); const a = s.svg('e0'), b = s.svg('e1'); s.svg('qb');
      const men = s.puppet({ layer: 'men', box: [0, 0, s.w, s.h], parts: [all(s), { at: [225, 905], size: [190, 210], soft: 60, pin: [270, 1030] }, { at: [690, 855], size: [170, 210], soft: 50, pin: [690, 985] }, { at: [1140, 860], size: [150, 250], soft: 60, pin: [1150, 1010] }, { at: [462, 925], size: [70, 110], soft: 34, pin: [470, 1010] }] }); s.svg('qa');
      s.after(() => { s.drift(s.group([a.q('Group 2147229409')]), { y: 30 }, 7000, { at: 0 }); s.drift(s.group([b.q('Group 2147229410')]), { y: -26 }, 7000, { at: 0 }); });
      const nod = (t, T, at) => { const q = t % T - at; return ramp(0, .28, q) * (1 - ramp(.34, .8, q)); }; s.frame((t, rest) => { const g = rest ? 0 : ramp(0, 1.4, t), talk = .35 + .65 * gust(t * 1.9, 1); men([{}, { rot: g * (1.1 * Math.sin(t * .5 + 1) + 2.4 * nod(t, 8.3, 3.1) + 1.7 * nod(t, 8.3, 3.8)) }, { rot: g * (1 * Math.sin(t * .8) + 1 * talk * Math.sin(t * 2.3)), y: g * -1.6 * talk * Math.abs(Math.sin(t * 2.3)) }, { rot: g * (-1.1 * Math.sin(t * .42) - 2 * nod(t, 10.7, 6.4)) }, { rot: g * 6 * talk * Math.sin(t * 3.4), y: g * -3 * talk * Math.abs(Math.sin(t * 1.7)) }]); });
    },
    // the pinboard: no intro. The tapes run in opposite directions, the stickers stir when someone walks past, and the eye blinks
    '07'(s){
      s.img('base'); const P = n => s.img(n);
      P('w0'); P('p0'); const c = P('w1'); P('p1'); P('p2'); P('p3');
      s.img('t0'); tape(s, s.svg('x0'), ['Rectangle 161123684', '50+ epic destinations', 'Rectangle 161123685', '400+ Trips_2'], [911.4, 177.9], 15000);
      s.img('t1'); tape(s, s.svg('x1'), ['Rectangle 161123683', '400+ Trips_3', 'Rectangle 161123684_2', '50+ epic destinations_3'], [908.1, -131.8], 15000, true);
      P('p4'); const d = P('w3'), e = P('w4'); P('w2'); s.svg('logo');
      const mid = n => { const [x, y, w, h] = s.t.man[n]; return [x + w / 2, y + h / 2]; }, A = s.rig([c], [1180, 400]), B = s.rig([d], mid('w3')), E = s.rig([e], mid('w4'));
      s.frame((t, rest) => { const q = rest ? -1 : t % 7.7, z = rest ? 0 : 1; A({ rot: z * (3.4 * knock(q - .7, .75, 1.3) + .5 * Math.sin(t * .8)) }); B({ rot: z * (-3.8 * knock(q - .95, .85, 1.5) + .6 * Math.sin(t * .7 + 2)) }); const b = rest ? 0 : Math.max(blink(q - 2.4, .08, .24), blink(q - 2.78, .08, .24), blink(q - 6.1, .09, .3)); E({ sx: 1 + .05 * b, sy: 1 - .74 * b }); });
    },
    // ten trips, and you can only pick one. A finger hops along the numbers, hurries, stops, goes back, wavers between two and lets go
    '08'(s){
      s.img('base'); words(s, s.svg('head'), '10 Curated', 300, 'word', 120, 60);
      const dot = [...Array(9)].map((_, i) => s.div([1241 + (i + 1) * 55.45, 412, 51, 51], 'border-radius:50%;background:#26d83e;mix-blend-mode:multiply;opacity:0')), ring = s.div([1241, 412, 51, 51], 'border-radius:50%;box-shadow:0 0 0 4px #26d83e;opacity:0');
      const path = [[1, .3], [2, .24], [3, .22], [4, .2], [5, .2], [6, .95], [5, .3], [4, .75], [5, .34], [6, .3], [7, .3], [8, 1.5]], T = path.reduce((a, b) => a + b[1], 0) + 2.6;
      s.frame((t, rest) => { const q = rest || t < 1.8 ? -1 : (t - 1.8) % T, now = Array(9).fill(0); let at = 0; path.forEach(([n, d], i) => { const l = q - at; at += d; if (q < 0 || l < 0) return; const gone = l - d; now[n] = Math.max(gone < 0 ? 1 : Math.exp(-gone * 7), 0); if (gone < 0) dot[n].style.scale = (1 + .3 * knock(l, 2.2, 7)).toFixed(3); if (i === path.length - 1){ const k = (l - .35) / .9; ring.style.translate = `${(n + 1) * 55.45}px 0`; ring.style.scale = 1 + .7 * (1 - (1 - Math.min(1, Math.max(0, k))) ** 3); ring.style.opacity = k > 0 && k < 1 ? ((1 - k) * .9).toFixed(3) : 0; } }); if (q < 0) ring.style.opacity = 0; dot.forEach((e, i) => e.style.opacity = now[i].toFixed(3)); });
    },
    // the map: no reveal. A small plane hops from city to city; the pin it leaves and the pin it finds both jump, its trail fades behind it, and the compass turns to follow
    '10'(s){
      s.img('base'); ['p0', 'p1', 'p2'].forEach(n => s.svg(n)); const m = s.svg('map'), c = s.svg('comp'); s.svg('logo');
      s.after(() => { const w = kids(m.q('World map')).filter(e => e.id && !/-world$/.test(e.id)), spot = [], pins = []; for (let i = 0; i + 3 < w.length; i += 4){ const b = w[i + 2].getBBox(); spot.push([b.x + b.width / 2, b.y + b.height / 2]); pins.push(s.rig([w[i + 2], w[i + 3]])); }
        const NS = 'http://www.w3.org/2000/svg', add = (t, a, p) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); p.append(e); return e; }, top = m.q('World map'), trail = add('g', { fill: '#21490c' }, top), dots = [...Array(34)].map(() => add('circle', { r: 1.7, opacity: 0 }, trail)), plane = add('path', { d: 'M9 0L-6 6.2L-3 0L-6 -6.2Z', fill: '#f26527', stroke: '#21490c', 'stroke-width': 1.3, 'stroke-linejoin': 'round', opacity: 0 }, top);
        const byX = spot.map((p, i) => [p, i]).sort((a, b) => a[0][0] - b[0][0]).map(a => a[1]), N = byX.length, trip = [0, 3, 6, 4, 8, N - 1, N - 3, 7, 2, 5].map(i => byX[Math.min(N - 1, i)]).filter((v, i, a) => v !== a[(i + a.length - 1) % a.length]), needle = s.rig([c.q('Vector_51')]); let dir = 0;
        const F = 2.1, T = 3.3; s.frame((t, rest) => { const u = rest || t < .5 ? -1 : t - .5, n = u < 0 ? 0 : Math.floor(u / T), q = u < 0 ? -1 : u - n * T, A = spot[trip[n % trip.length]], B = spot[trip[(n + 1) % trip.length]], h = Math.min(46, Math.hypot(B[0] - A[0], B[1] - A[1]) * .3), P = k => [A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k - 4 * h * k * (1 - k)], k = glide(.15, F, q);
          pins.forEach((p, i) => { const up = i === trip[n % trip.length] ? knock(q, 1.6, 6) : 0, in_ = i === trip[(n + 1) % trip.length] ? knock(q - F + .06, 1.6, 5) : 0; p({ y: -4 * up - 7 * in_, scale: 1 + (u < 0 ? 0 : .12 * up + .22 * in_) }); });
          const [x, y] = P(k), [x2, y2] = P(Math.min(1, k + .02)), [x1, y1] = P(Math.max(0, k - .02)), ang = Math.atan2(y2 - y1, x2 - x1) * 57.2958; plane.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${ang.toFixed(1)}) scale(${(1 + .35 * 4 * k * (1 - k)).toFixed(3)})`); plane.setAttribute('opacity', q < 0 ? 0 : Math.min(ramp(.05, .22, q), 1 - ramp(F - .02, F + .16, q)).toFixed(3));
          dots.forEach((d, i) => { const z = (i + 1) / 35, [a, b] = P(z); d.setAttribute('cx', a); d.setAttribute('cy', b); d.setAttribute('opacity', q < 0 || z > k - .03 ? 0 : (.75 * (1 - ramp(F + .15, F + .85, q + z * .3))).toFixed(3)); });
          if (rest || u < 0){ dir = 0; needle({ rot: 0 }); } else { const want = n => { const a = spot[trip[n % trip.length]], b = spot[trip[(n + 1) % trip.length]]; return Math.max(-70, Math.min(70, (b[0] - a[0]) * .16)); }, z = n ? want(n - 1) : 0; needle({ rot: z + (want(n) - z) * land(q, .8, 3) }); } }); });
    },
    // type: the two rows of the alphabet slide slowly past each other. Nothing else moves
    '11'(s){
      s.img('base'); const a = s.svg('abc'); s.svg('name'); s.svg('disc'); s.svg('aa');
      s.after(() => s.glyphs(a.q('abcdefghijklmnopqrstuvwxyz'), 'line').forEach((r, i) => s.drift(r, { x: i ? 46 : -46 }, 15000, { at: 0 })));
    },
    // the price card unfolds; the early-bird tab ducks behind it and pops out again, twice, because it can't wait
    '12'(s){
      s.img('base'); const v = s.svg('lines', undefined), c = ['c0', 'c1', 'c2'].map(n => s.svg(n)), id = ['Frame 2147229369', 'Frame 2147229388', 'Frame 2147229378']; s.after(() => { const g = s.group([v.q('Vector')]); s.from(g, { scale: 1.12, opacity: 0 }, 0, 2000); s.drift(g, { scale: 1.035, rot: .8 }, 12000, { at: 2100 });
        const h = c.map((e, i) => s.group([e.q(id[i])])); s.from(h[2], { y: -58, opacity: 0 }, 900, 1000); s.from(h[1], { y: -110, opacity: 0 }, 480, 1100); s.from(h[0], { y: 40, opacity: 0 }, 150, 1000); c[2].style.zIndex = 0; c[1].style.zIndex = 1; c[0].style.zIndex = 2;
        const bird = s.rig([h[2]]); s.frame((t, rest) => { const q = rest || t < 2.6 ? -1 : (t - 2.6) % 6.4, duck = (d, h) => d < 0 ? 0 : -h * (d < .34 ? ramp(0, .2, d) : 1 - land(d - .34, 1.5, 9)); bird({ y: q < 0 ? 0 : duck(q, 30) + duck(q - 1.25, 17) }); }); });
    },
    // the site: a rest in the forest. The leaves move, the two talk, and the dog tilts its head at something you said
    '13'(s){
      s.img('base'); const m = s.t.man.pic, f = s.div(m, 'overflow:hidden;border-radius:9px'), p = s.div(m, 'transform-origin:55% 60%', f); s.img('pic', { in: p }); s.from(p, { scale: 1.1 }, 0, 2800); s.drift(p, { scale: 1.035 }, 16000, { at: 2800 });
      const live = s.puppet({ layer: 'pic', in: p, box: [1040, 170, 1075, 1090], parts: [{ at: [1136, 700], size: [92, 112], r: 40, soft: 56, pin: [1120, 762] }, { at: [1346, 708], size: [58, 74], soft: 26, pin: [1345, 762] }, { at: [1594, 712], size: [60, 76], soft: 26, pin: [1602, 768] }, { at: [1900, 480], size: [330, 520], r: 90, soft: 120 }, { at: [1940, 1060], size: [220, 260], r: 80, soft: 80 }] });
      const nod = (t, T, at) => { const q = t % T - at; return ramp(0, .3, q) * (1 - ramp(.4, .95, q)); }; s.frame((t, rest) => { const g = rest ? 0 : ramp(0, 2, t), w = g * (.2 + gust(t, 2)), q = t % 9.4 - 3, tilt = q < 0 ? 0 : land(q, 1.2, 7) * (1 - ramp(2.1, 2.5, q)); live([{ rot: g * (-4.2 * tilt + .7 * Math.sin(t * .9)), y: g * .9 * Math.sin(t * 7.5) * (1 - tilt) }, { rot: g * (1.6 * Math.sin(t * .6) + 3.2 * nod(t, 7.9, 5.3)) }, { rot: g * (1.5 * Math.sin(t * .5 + 2) - 3 * nod(t, 6.7, 1.9)) }, { sway: [6 * w, 4 * w], len: 80, t: t * 1.3 }, { sway: [6 * w, 4 * w], len: 60, t: t * 1.5 + 3 }]); });
      s.img('nav'); s.from(s.img('txt'), { y: 40, opacity: 0 }, 450, 1200); const b = s.img('btn'); s.from(b, { y: 30, opacity: 0 }, 750, 1000);
    }
  });
})();
