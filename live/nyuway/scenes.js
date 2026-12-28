// Nyuway is a guard in the dark. Light is its attention: it moves only when something happens, and a secret that shows itself is covered at once. Long quiet, one quick act, quiet again.
// Timings in ms (seconds inside frame()); positions come from manifest.json.
(() => {
  const { ramp, glide, land, knock, gust } = Live.move, { OUT, IO, SOFT } = Live.ease, whole = s => [0, 0, s.w, s.h], LENS = [373, 369, 360];   // the lens's centre and radius within its layer
  // a lit sign switching on in the dark: a dimmed copy of the picture stutters, then lets go
  const wake = (s, dim = 'brightness(.24) saturate(.7)', at = 0) => { const d = s.img('base', { css: `filter:${dim};opacity:0` }); s.once(d, [{ opacity: 1 }, { opacity: 1, offset: .2 }, { opacity: .35, offset: .23 }, { opacity: .95, offset: .27 }, { opacity: .95, offset: .4 }, { opacity: .2, offset: .43 }, { opacity: .75, offset: .47, ease: OUT }, { opacity: 0 }], at, 2100); return d; };
  const glow = (s, box, c, parent) => s.div(box, `background:radial-gradient(closest-side,${c},transparent);mix-blend-mode:screen;opacity:0`, parent);
  const breathe = (s, e, dur, at, hi = 1) => s.loop(e, [{ opacity: 0, ease: SOFT }, { opacity: hi, offset: .4, ease: SOFT }, { opacity: 0 }], dur, { at });
  const rise = (s, h, id, at, by = 'word', each = 70) => s.after(() => s.from(s.glyphs(h.querySelector(`[id*="${id}"]`), by), { y: 30, opacity: 0 }, at, 1200, { each }));

  Live.scenes('nyuway', {
    // hero: in the dark a few characters give themselves away, one after another, and the guard blocks them out before anyone can read on
    '01'(s){
      s.img('base'); s.once(s.div(whole(s), 'background:linear-gradient(#040404 35%,rgba(4,4,4,.82));opacity:0'), [{ opacity: 1, ease: SOFT }, { opacity: 0 }], 0, 2000);
      s.lamp('base', { size: [1500, 1100], path: [[-700, 1250], [1300, 1050], [3300, 1250]], dur: 13000, on: .8, at: 200, filter: 'brightness(1.75)' });
      const P = 23.1, X = 1502.6, Y = 1254, N = 11, col = x => x < 700 ? '#2f8dff' : x < 1150 ? '#ffb27a' : x < 1900 ? '#ff5a36' : '#e0224e';
      // [column, row] on the background's own grid, and how many characters
      const leaks = [[-30, -6, 9], [9, -11, 11], [28, -4, 7], [-47, -16, 8], [0, -2, 10], [-14, -20, 7]], hot = [...Array(N)].map(() => s.div([0, 0, 15, 17], 'opacity:0;mix-blend-mode:screen;background:radial-gradient(closest-side,rgba(255,255,255,.95) 25%,rgba(255,255,255,.18) 60%,transparent)')), lid = [...Array(N)].map(() => s.div([0, 0, P - 3, 17], 'opacity:0;transform-origin:0 50%'));
      s.frame((t, rest) => { const T = 5.6, u = rest ? -1 : t - 2.6, n = Math.max(0, Math.floor(u / T)), q = u < 0 ? -1 : u - n * T - (n % 3) * .35, [c, r, len] = leaks[n % leaks.length], shut = .35 + len * .095 + .22;
        for (let i = 0; i < N; i++){ const x = X + (c + i) * P, y = Y + r * 23.2, on = q - .35 - i * .095 - (i % 3 === 1 ? .04 : 0), cov = q - shut - i * .028, off = q - shut - 1.9 - ((i * 7) % 5) * .13, ok = i < len && q >= 0;
          hot[i].style.translate = `${x - 7.5}px ${y - 8.5}px`; hot[i].style.opacity = ok && on > 0 && cov < .06 ? Math.min(1, .75 + .6 * Math.exp(-on * 9)) : 0;
          lid[i].style.translate = `${x - P / 2 + 1.5}px ${y - 8.5}px`; lid[i].style.background = col(x); lid[i].style.scale = `${ok ? Math.min(1, Math.max(0, cov / .07)) : 0} 1`; lid[i].style.opacity = !ok || cov < 0 ? 0 : off > 0 ? (.92 * Math.max(0, 1 - off / .35)).toFixed(3) : 1; } });
      const l = s.svg('logo'); s.after(() => { const p = [...l.q('Vector').children].map(e => [e.getBBox().x, e]).sort((a, b) => a[0] - b[0]).map(a => a[1]); s.from(p, { y: 60, opacity: 0 }, 350, 1200, { each: 75 }); });
    },
    // the sign checks a prompt: its blocks fill, unevenly, as loading does; when the last one lands, light drops down the tunnel and the wall behind takes the glow
    '02'(s){
      s.img('base'); const wall = glow(s, [-120, 250, 760, 1300], 'rgba(60,130,255,.5)');
      const box = [[424, 427], [780, 327], [783, 745], [420, 841]], mid = [600, 584], tun = s.div(whole(s), `mix-blend-mode:screen;clip-path:polygon(${box.map(p => p.map(v => v + 'px').join(' ')).join(',')})`); tun.innerHTML = `<svg width="${s.w}" height="${s.h}" fill="none" stroke="#fff" stroke-width="26" style="filter:blur(7px)">${'<polygon/>'.repeat(4)}</svg>`; const sq = [...tun.querySelectorAll('polygon')];
      const load = [[694, 1154, 713, 1150, 713, 1170, 694, 1175], [718.4, 1149, 737, 1143, 737, 1164, 718.4, 1169], [742.6, 1140, 761.6, 1136, 761.6, 1156, 742.6, 1161]].map(q => { const x = q[0], y = q[3], h = q[7] - q[3] + 1, pt = [0, 2, 4, 6].map(k => `${q[k] - x}px ${q[k + 1] - y}px`).join(','); return s.div([x, y, 20, h], `background:#fff;clip-path:polygon(${pt});opacity:0`); });
      s.frame((t, rest) => { const q = rest || t < 2.6 ? -1 : (t - 2.6) % 7.6; load.forEach((e, i) => e.style.opacity = q < 0 ? 0 : q > [.5, .95, 2.35][i] ? (.9 * (1 - ramp(5.2, 5.8, q))).toFixed(3) : 0);
        const go = q - 2.45; sq.forEach((e, i) => { const k = (go - i * .17) / 1.15; if (k <= 0 || k >= 1){ e.setAttribute('opacity', 0); return; } const z = Math.pow(1 - k, 1.9) * .98; e.setAttribute('points', box.map(([x, y]) => `${(mid[0] + (x - mid[0]) * z).toFixed(1)},${(mid[1] + (y - mid[1]) * z).toFixed(1)}`).join(' ')); e.setAttribute('stroke-width', 3 + 26 * z); e.setAttribute('opacity', (.8 - i * .17) * Math.min(1, k * 8) * Math.min(1, (1 - k) * 4)); });
        wall.style.opacity = go < 0 ? 0 : (.75 * ramp(.1, .6, go) * (1 - ramp(1.1, 3.4, go))).toFixed(3); }); wake(s);
    },
    // the last bus. Headlights come up the street, slide over the glass and are gone; the poster, on an old line, flickers once after it and burns on alone
    '03'(s){
      s.img('base'); const far = s.div([-700, -150, 1400, 1150], 'overflow:hidden;opacity:0;-webkit-mask:radial-gradient(closest-side,#000,transparent);mask:radial-gradient(closest-side,#000,transparent)'), near = s.img('base', { in: far, css: 'filter:brightness(2.1) saturate(.75)' });
      const haze = s.div([0, 0, 1000, 850], 'background:radial-gradient(closest-side,rgba(214,228,255,.3),transparent);mix-blend-mode:screen;opacity:0'), P = [218, 196, 322, 512], sag = s.div(P, 'overflow:hidden;opacity:0'); s.img('base', { in: sag, css: 'filter:brightness(.42) saturate(.8)' }); const warm = glow(s, [60, 330, 640, 640], 'rgba(255,120,60,.26)');
      s.frame((t, rest) => { const q = rest || t < 2.6 ? -1 : (t - 2.6) % 12.5, k = Math.pow(Math.min(1, Math.max(0, q / 3.1)), 2.3), x = 1500 - 2300 * k, on = q < 0 ? 0 : ramp(0, 1.6, q) * (1 - ramp(2.75, 3.1, q));
        far.style.translate = `${x}px 0`; near.style.translate = `${-x}px 0`; far.style.opacity = (.85 * on).toFixed(3); haze.style.translate = `${x - 500}px 60px`; haze.style.opacity = on.toFixed(3);
        const f = q - 4.1, dips = [[0, .05], [.12, .04], [.5, .16], [.74, .05]]; sag.style.opacity = f < 0 ? 0 : Math.max(0, ...dips.map(([a, d]) => f > a && f < a + d + .12 ? (f < a + d ? .9 : .9 * (1 - (f - a - d) / .12)) : 0)).toFixed(3); warm.style.opacity = f < .95 ? 0 : (ramp(.95, 1.5, f) * (1 - ramp(2.4, 6, f))).toFixed(3); });
      wake(s, 'brightness(.2) saturate(.6)');
    },
    // the prompt, from the project's own film: a spark opens into the base line, the box rises, the prompt types itself, the key is sealed as the beams connect
    '04'(s){ s.div(whole(s), 'background:#0d0d0d'); s.clip('clip', { loop: 6.683, twin: true }); },
    // the home page: the headline settles while the film below runs. Prompts arrive grey, the mark lights up, they leave protected
    '05'(s){
      s.img('base'); s.clip('clip', { loop: 5.9, twin: true });
      s.from(s.img('h0'), { y: 46, opacity: 0 }, 250, 1300); s.from(s.img('h1'), { y: 46, opacity: 0 }, 370, 1300); s.from(s.img('p'), { y: 30, opacity: 0 }, 560, 1200); s.from(s.img('b'), { y: 24, opacity: 0 }, 720, 1100);
    },
    // the disks rise into the light; then one soft, wide light passes over the blue one now and again
    '06'(s){
      s.img('base'); s.from(s.img('red'), { x: -60, opacity: 0 }, 250, 1600); s.from(s.img('yel'), { x: 60, opacity: 0 }, 250, 1600);
      const b = s.div(s.t.man.blue, 'overflow:hidden'); s.from(b, { y: 90, opacity: 0 }, 50, 1700); s.img('blue', { in: b });
      s.lamp('blue', { in: b, size: [900, 1500], path: [[-280, 420], [640, 520], [1580, 640]], dur: 11000, on: .7, at: 1800, filter: 'brightness(1.13)' });
    },
    // the dock: Nyuway is eager to help. It crouches, jumps, lands; every landing nudges the gears next door, which turn a little and settle
    '07'(s){
      s.img('base'); const r = 'border-radius:27px', n = s.img('n', { css: r }), g = s.img('gear', { css: r }), w = s.img('gear', { css: 'clip-path:circle(48px at 59.3px 58.3px)' });
      s.from([n, g, w], { y: 60, opacity: 0 }, 250, 1100, { each: 0 }); const hop = s.rig([n], [445.5, 482]), cog = s.rig([w], [587.3, 423.3]), hops = [[.3, .5, 74], [.88, .4, 46], [1.36, .26, 18]];
      s.frame((t, rest) => { const T = 6.8, u = rest || t < 1.7 ? -1 : t - 1.7, q = u < 0 ? -1 : u % T, c = Math.floor(u / T); let y = 0, sq = 0, a = u < 0 ? 0 : c * 60;
        if (q >= 0){ sq += .1 * ramp(0, .22, q) * (q < .3 ? 1 : 0); hops.forEach(([s0, d, h]) => { const k = (q - s0) / d; if (k > 0 && k < 1){ y = -4 * h * k * (1 - k); sq = -.05 * Math.abs(1 - 2 * k); } const l = q - s0 - d; sq += (h / 74) * .13 * knock(l, 2.6, 9); a += [32, 19, 9][hops.findIndex(z => z[0] === s0)] * land(l, 1.5, 4.5); }); }
        hop({ y, sx: 1 + sq * .8, sy: 1 - sq }); cog({ rot: a }); });
    },
    // code protected, from the project's own film: the code types itself, scrambles as light runs through it and comes back coloured, then the tools dock
    '08'(s){ s.div(whole(s), 'background:#050505'); s.clip('clip', { loop: 6.367, twin: true }); },
    // the phone: a secret slips down the wires, faster and faster. The square catches it, dips under the weight and holds it, glowing, until it is safe
    '09'(s){
      s.img('base'); const got = s.puppet({ box: [520, 170, 290, 370], parts: [{ at: [667, 397], size: [190, 205], r: 10, tilt: -10, soft: 34 }] });
      const way = s.div(whole(s), 'clip-path:inset(104px 0 0 0)'), run = [['#ffb45e', 594, 652], ['#7fd0ff', 616, 672], ['#ff7a4a', 582, 641]].map(([c, x0, x1]) => [s.div([-3, -120, 6, 120], `background:linear-gradient(transparent,${c} 80%,#fff);border-radius:3px;opacity:0;transform-origin:50% 100%;filter:drop-shadow(0 0 7px ${c})`, way), x0, x1]), g = glow(s, [447, 177, 440, 440], 'rgba(255,130,60,.6)');
      s.once(s.div(whole(s), 'background:#050302;opacity:0'), [{ opacity: .7, ease: SOFT }, { opacity: 0 }], 0, 1700);
      const falls = [[0, 0], [2.9, 1], [3.35, 2]], T = 8.2; s.frame((t, rest) => { const q = rest || t < 1.7 ? -1 : (t - 1.7) % T; let dip = 0, lit = 0, tilt = 0; run.forEach(r => r[0].style.opacity = 0);
        if (q >= 0) falls.forEach(([at, i]) => { const [e, x0, x1] = run[i], d = q - at, k = (d / .85) ** 2; if (d > 0 && k < 1){ const y = 96 + (303 - 96) * k; e.style.translate = `${x0 + (x1 - x0) * k}px ${y}px`; e.style.rotate = `${-Math.atan2(x1 - x0, 237) * 57.3}deg`; e.style.scale = `1 ${(.35 + .75 * Math.sqrt(k)).toFixed(3)}`; e.style.opacity = Math.min(1, d * 6); } const l = d - .85; dip += (i === 2 ? .6 : 1) * knock(l, 1.5, 4.4); tilt += [.9, -1, .5][i] * knock(l, 1.3, 4); lit = Math.max(lit, l < 0 ? 0 : Math.min(1, l * 12) * Math.exp(-l * 1.15)); });
        got([{ y: 9 * dip, x: 1.6 * dip, rot: tilt }]); g.style.opacity = lit.toFixed(3); });
    },
    // the headline, built as in the showreel: the brand's five colours drop into the bar, it lights, the panel opens out of it, the words are written letter by letter
    '10'(s){
      s.img('base'); const p = s.img('panel'), b = s.img('bar'), T = 260, G = 120, hit = T + 330, lit = hit + G * 4;
      const sky = s.div([0, 0, s.w, 226], 'overflow:hidden'); ['#980a31', '#3095d9', '#eec069', '#0057e7', '#d74623'].forEach((c, i) => s.once(s.div([633, 226, 34, 34], `background:${c}`, sky), [{ y: -262 }, { y: 0 }], T + i * G, 330, { ease: 'cubic-bezier(.6,0,.9,.5)', fill: 'both' }));
      s.from(b, { clip: 'inset(0 50% 0 50%)' }, hit, 1000, { ease: IO });
      const f = s.div([198, 190, 904, 120], 'background:radial-gradient(closest-side,#fff,rgba(255,190,140,.55) 22%,rgba(90,120,255,.18) 55%,transparent);mix-blend-mode:screen;opacity:0;clip-path:inset(56px 0 0 0)');
      s.once(f, [{ opacity: 0, sx: .12 }, { opacity: .55, sx: .2, offset: .06 }, { opacity: .3, sx: .24, offset: .12 }, { opacity: .7, sx: .36, offset: .2 }, { opacity: 1, sx: .7, offset: .36, ease: OUT }, { opacity: 0, sx: 1.1 }], hit, 1900);
      s.from(p, { clip: 'inset(0 0 100% 0)' }, lit - 60, 1100);
      const h = s.svg('head'), t = s.svg('sub'); s.after(() => { s.from(s.glyphs(h.querySelector('[id*="Protect code"]')), { opacity: 0 }, lit + 80, 620, { each: 21, ease: SOFT }); s.from(s.glyphs(t.querySelector('[id*="Nyuway is"]')), { opacity: 0 }, lit + 1050, 480, { each: 6, ease: SOFT }); });
      // then a reading light crosses the three lines, one after the other, and a glint follows the bar
      [357, 420, 483].forEach((y, i) => s.lamp('lit', { size: [300, 84], path: [[110, y], [650, y], [1190, y]], dur: 6400, on: .26, at: 3600 + i * 560, filter: 'brightness(1.6)' }));
      const g = s.div([198, 240, 904, 22], 'overflow:hidden;mix-blend-mode:screen'), l = s.div([-122, 240, 320, 22], 'background:radial-gradient(closest-side,rgba(255,255,255,.95),rgba(255,255,255,.2) 40%,transparent)', g); s.loop(l, [{ x: 0, ease: SOFT }, { x: 1230, offset: .34 }, { x: 1230 }], 6400, { at: 3000 });
    },
    // the lens: the glass turns, very slowly, inside its frame. The frame, its corners and the cross-hair stay put
    '11'(s){
      s.img('base'); const [x, y, w, h] = s.t.man.disc, d = s.div([x, y, w, h], `clip-path:circle(${LENS[2]}px at ${LENS[0]}px ${LENS[1]}px)`), i = s.img('disc', { in: d, css: `transform-origin:${LENS[0]}px ${LENS[1]}px` });
      s.loop(i, [{ rot: 0 }, { rot: 360 }], 140000, { at: 0 }); s.img('ticks');
      s.once(s.div(whole(s), 'background:#050505;opacity:0'), [{ opacity: .9, ease: SOFT }, { opacity: 0 }], 0, 1700);
    },
    // the cards: a cloud leaves the window, and the coloured edge of the mark catches the light the way foil does when you tilt a card
    '13'(s){
      s.img('base'); const sh = s.div([-900, -400, 3100, 1700], 'background:linear-gradient(112deg,transparent 22%,rgba(6,8,16,.62) 44%,rgba(6,8,16,.62) 56%,transparent 78%);mix-blend-mode:multiply');
      const E = [[721, 394], [853, 336], [938, 384], [926, 478], [794, 508]], foil = [0, 1].map(i => { const d = s.div([-60, -60, 120, 120], 'overflow:hidden;opacity:0;-webkit-mask:radial-gradient(closest-side,#000 20%,transparent);mask:radial-gradient(closest-side,#000 20%,transparent)'); return [d, s.img('base', { in: d, css: `filter:saturate(${i ? 5 : 7}) contrast(1.12)` })]; });
      const L = E.slice(1).map((p, i) => Math.hypot(p[0] - E[i][0], p[1] - E[i][1])), len = L.reduce((a, b) => a + b, 0), on = k => { let d = k * len, i = 0; while (i < 3 && d > L[i]) d -= L[i++]; const z = Math.min(1, d / L[i]); return [E[i][0] + (E[i + 1][0] - E[i][0]) * z, E[i][1] + (E[i + 1][1] - E[i][1]) * z]; };
      s.frame((t, rest) => { const first = t < 9, q = rest ? 99 : first ? t : (t - 9) % 12.5 - 1; sh.style.translate = `${first ? 380 + 2500 * ramp(0, 3.4, q) : -2500 + 5000 * Math.min(1, Math.max(0, q / 6.5))}px 0`; sh.style.opacity = rest ? 0 : 1; const g = first ? q - 2.5 : q - 5.6;
        foil.forEach(([d, i], n) => { const k = glide(0, 2.3, g - n * .22), [x, y] = on(k); d.style.translate = `${x}px ${y}px`; i.style.translate = `${-x}px ${-y}px`; d.style.opacity = g - n * .22 <= 0 || k >= 1 ? 0 : (Math.min(1, k * 7) * Math.min(1, (1 - k) * 7) * (n ? .6 : 1)).toFixed(3); }); });
    },
    // the billboard in the garage: colour gathers in one place, wanders off, and the concrete below answers in the same colour a moment later
    '14'(s){
      s.img('base'); const W = [900, 620], d = s.div([-W[0] / 2, -W[1] / 2, ...W], 'overflow:hidden;opacity:0;-webkit-mask:radial-gradient(closest-side,#000,transparent);mask:radial-gradient(closest-side,#000,transparent)', s.div(whole(s), 'clip-path:polygon(222px 190px,1134px 209px,1132px 574px,225px 658px)')), i = s.img('base', { in: d, css: 'filter:brightness(1.55) saturate(1.12)' });
      const floor = s.div([-420, -110, 840, 220], 'mix-blend-mode:screen;opacity:0', s.div(whole(s), 'clip-path:polygon(200px 676px,1300px 590px,1300px 847px,160px 847px)')), hue = [[300, 40, 110, 255], [640, 90, 170, 235], [690, 255, 190, 110], [900, 255, 100, 50], [1100, 235, 40, 80]], mix = x => { let k = 0; while (k < hue.length - 2 && x > hue[k + 1][0]) k++; const a = hue[k], b = hue[k + 1], z = Math.min(1, Math.max(0, (x - a[0]) / (b[0] - a[0]))); return [1, 2, 3].map(n => Math.round(a[n] + (b[n] - a[n]) * z)); };
      const at = t => 680 + 390 * Math.sin(t * .37 + .9 * Math.sin(t * .21)), up = t => .3 + .7 * gust(t * 1.5, 2);
      s.frame((t, rest) => { const g = rest ? 0 : ramp(1.9, 4.4, t), x = at(t), y = 400 + 60 * Math.sin(t * .29); d.style.translate = `${x}px ${y}px`; i.style.translate = `${-x}px ${-y}px`; d.style.opacity = (g * up(t)).toFixed(3);
        const l = t - .45, fx = at(l), c = mix(fx); floor.style.translate = `${fx + 30}px ${760 - (fx - 680) * .07}px`; floor.style.background = `radial-gradient(closest-side,rgba(${c},.42),transparent)`; floor.style.opacity = (g * up(l)).toFixed(3); }); wake(s);
    },
    // the console: the bars fill along the tilt of the screen, a reflection slides over the glass
    '15'(s){
      s.img('base'); const cover = (x, y, w, h, r, c, f, at) => { const d = s.div([x, y, w, h], `background:${c};transform-origin:0 0;transform:rotate(${r}deg);opacity:0`); s.once(d, [{ clipPath: 'inset(0 0 0 0)', opacity: 1, ease: IO }, { clipPath: f, opacity: 1, offset: .999 }, { clipPath: f, opacity: 0 }], at, 1500); };
      [[865, 538, 229, 26], [897, 573, 154, 26], [931, 615, 209, 26]].forEach((b, i) => cover(...b, -37.4, '#060606', 'inset(0 0 0 100%)', 350 + i * 140));
      [[664, 760, 50, 80], [686, 703, 50, 112], [769, 724, 50, 47]].forEach((b, i) => cover(...b, -37.4, '#050505', 'inset(0 0 100% 0)', 650 + i * 140));
      // every so often a risky prompt is stopped: the count jumps, then the chart that explains it takes the news bar by bar. Never on the beat
      const A = -37.4, C = Math.cos(A / 57.2958), S = Math.sin(A / 57.2958), B = [[865, 538, 229, 26], [897, 573, 154, 26], [931, 615, 209, 26]], K = [[664, 760, 50, 80], [686, 703, 50, 112], [769, 724, 50, 47]], c = ([x, y, w, h], u = .5, v = .5) => [x + C * w * u - S * h * v, y + S * w * u + C * h * v];
      const act = s.puppet({ box: [400, 330, 760, 517], parts: [{ at: [508, 543], size: [112, 40], r: 6, tilt: A, soft: 16 }, ...B.map(b => ({ at: c(b), size: [b[2], b[3]], r: 2, tilt: A, soft: 7, pin: c(b, 0) })), ...K.map(b => ({ at: c(b), size: [b[2], b[3]], r: 2, tilt: A, soft: 6, pin: c(b, .5, 1) }))] });
      const news = B.map(b => { const d = s.div(b, `overflow:hidden;transform-origin:0 0;transform:rotate(${A}deg);mix-blend-mode:screen`), e = s.div([b[0] - 90, b[1], 90, b[3]], 'background:linear-gradient(90deg,transparent,rgba(255,255,255,.7));opacity:0', d); return [e, b[2] + 90]; });
      const when = [[0, 0], [2.6, 2], [3.3, 1], [7.4, 0], [9.1, 2]], T = 11.5; s.frame((t, rest) => { const q = rest || t < 2.9 ? -1 : (t - 2.9) % T, p = [{ y: 0, x: 0 }, ...B.map(() => ({ scale: 1 })), ...K.map(() => ({ scale: 1 }))]; news.forEach(n => n[0].style.opacity = 0);
        if (q >= 0) when.forEach(([at, i]) => { const d = q - at, k = knock(d, 1.9, 6), b = d - .32; p[0].x += S * 11 * k; p[0].y -= C * 11 * k; p[1 + i].scale += .055 * knock(b - .3, 1.3, 4.2); p[4 + (i + 1) % 3].scale += .06 * knock(b - .5, 1.2, 4); if (b > 0 && b < .7){ news[i][0].style.opacity = 1; news[i][0].style.translate = `${ramp(0, .7, b) * news[i][1]}px 0`; } }); act(p); });
    },
    // what is protected, from the project's own films: the fingerprint is scanned, the card number streams off as noise, the light hops from key to key
    '16'(s){ s.img('base'); s.clip('id', { loop: 3.267 }); s.clip('card'); s.clip('keys', { loop: 1.2 }); }
  });
})();
