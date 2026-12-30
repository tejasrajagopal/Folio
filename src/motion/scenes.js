  // ---- The animated gallery images. A scene rebuilds its image from the parts cut out of the Figma file (LAYERS: works/<project>/m/) and
  // lies exactly over the still picture, which stays underneath: it is what shows until the parts are in, with reduced motion, or without
  // JavaScript. im() places a part; the motion itself is in motion.css (classes a-…), tuned per part with --d (duration) and --w (delay).
  // The Nyuway scenes are the studio's own motion pieces (works/nyuway/v/, silent H.264 cut from the source films, and VP9), laid over the same drawing in the still.
  const SIZES = { 'timelaps/07': [1213, 786], 'onli/06': [1246, 1661], 'nyuway/04': [1300, 850], 'nyuway/05': [2640, 1498], 'nyuway/08': [2640, 1498], 'nyuway/10': [1300, 847], 'nyuway/11': [1300, 1733], 'nyuway/12': [1300, 1733], 'nyuway/16': [1300, 847] };
  const pc = (v, of) => (v / of * 100).toFixed(3) + '%';
  function sceneKit(id){
    const [proj, n] = id.split('/'), D = LAYERS[id] || { s: SIZES[id] || [2472, 1389], l: {} }, [W, H] = D.s;
    const src = (name, from) => `works/${proj}/m/${from || n}-${name}.webp`;
    const box = (x, y, w, h, st = '') => `left:${pc(x, W)};top:${pc(y, H)};width:${pc(w, W)};height:${pc(h, H)};${st}`;
    const im = (name, cls = '', st = '') => { const [x, y, w, h] = D.l[name]; return `<img class="${cls}" src="${src(name)}" alt="" decoding="async" style="${box(x, y, w, h, st)}">`; };
    const div = (x, y, w, h, cls, st, inner = '') => `<div class="${cls}" style="${box(x, y, w, h, st)}">${inner}</div>`;
    // a picture strip repeated k times that moves by one repeat and starts over
    const strip = (url, x, y, w, h, k, cls, st) => div(x, y, w * k, h, 'mq ' + cls, `--k:${k};${st || ''}`, `<img src="${url}" alt="">`.repeat(k));
    const vid = (name, x, y, w, h) => `<video muted loop playsinline preload="auto" disablepictureinpicture tabindex="-1" style="${box(x, y, w, h)}">${["webm", "mp4"].map(t => `<source src="works/${proj}/v/${name}.${t}" type="video/${t}">`).join("")}</video>`;
    return { W, H, L: D.l, im, div, strip, src, vid };
  }
  const film = (n, bg, x, y, w, h) => ({ div, vid, W, H }) => div(0, 0, W, H, 'bg', 'background:' + bg) + vid(n, x, y, w, h);
  // River's six lanes: top and height of each; they run under the two cards, which lie on top
  const LANES = [[344, 28], [377, 28.5], [411, 28], [444, 28.5], [478, 30.5], [514, 30.5]];
  const lanes = ({ im, div }, inner) => im('plate') + LANES.map(([y, h], i) => div(384, y, 474, h, 'lane', '', inner(i))).join('') + im('shop') + im('river');
  const heads = ({ im, div, L, W, H }) => div(0, 0, W, H, 'bg', 'background:#351526') + [0, 1, 2, 3, 4, 5].map(i => im('h' + i, 'hd')).join('') + im('bar') + im('txt') + im('bl') + im('br');
  // Timelaps: the row of cards, fading out at both sides
  const row = y => ({ div, strip, src, W, H }) => div(0, y === 293 ? 285 : 0, W, y === 293 ? 216 : H, 'bg', 'background:#fff') + div(0, 280, W, 230, 'clip fade', '', `<div class="mq row" style="--k:2;left:0;top:${pc(y - 280, 230)};height:${pc(201, 230)};width:${pc(3804, W)}">${'<img src="works/timelaps/m/03-strip.webp" alt="">'.repeat(2)}</div>`);
  const SCENES = {
    // Nyuway: chat encrypted, the network on the website, code protected, headline, crossing, colours, the three cards
    'nyuway/04': film('04', '#0d0d0d', 0, 0, 1300, 849),
    'nyuway/05': ({ im, vid }) => im('plate') + vid('05', 282, 461, 2013, 1036),
    'nyuway/08': film('08', '#050505', 4, 0, 2628, 1498),
    'nyuway/10': film('10', '#050505', 0, 63, 1300, 745),
    'nyuway/11': film('11', '#050505', -18, 273, 1335, 1188),
    'nyuway/12': film('12', '#050505', -109, 111, 1518, 1512),
    'nyuway/16': ({ div, vid }) => [['16a', -185], ['16b', 377], ['16c', 939]].map(([n, x]) => div(x + 2, 150, 538, 411, 'bg', 'background:#121212') + vid(n, x + 2, 150, 538, 411)).join(''),
    // River: the integration card. The mark turns one petal at a time, light runs down the wires into it
    'river/02': ({ im, W, H }) => { const wire = ['M361.8 505H340.700C332.500 505 325.800 498.300 325.800 490.100V482.700C325.800 472.100 317.300 463.600 306.700 463.600H289.900', 'M362 515.400H338.300C325.400 515.400 315 505 315 492.100V484.700C315 478.800 310.200 474.100 304.400 474.100H290.100',
        'M361.800 533.800H340.700C332.500 533.800 325.800 540.400 325.800 548.600V556.100C325.800 566.600 317.300 575.200 306.700 575.200H289.900', 'M362 523.300H338.300C325.400 523.300 315 533.700 315 546.600V554C315 559.900 310.200 564.600 304.400 564.600H290.100'].map((d, i) => `<path d="${d}" pathLength="100" style="--w:${-i * .55}s"/>`).join('');
      return im('plate') + `<svg class="wires" viewBox="0 0 ${W} ${H}"><g transform="translate(153 414)">${wire}</g><g transform="translate(1092.800 414) scale(-1 1)">${wire}</g></svg>` + im('mark', 'a-petal'); },
    'river/03': ({ im }) => im('disc', 'a-turn'),
    // River: data runs from Shopify into River
    'river/04': kit => lanes(kit, i => `<i style="--d:${[2.6, 3.3, 2.9, 3.6, 2.7, 3.1][i]}s;--w:${[-.4, -2.1, -1.2, -2.9, -.8, -2.3][i]}s"></i>`),
    'river/08': ({ im }) => im('plate') + [0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => im('f' + i, 'a-grow', `--w:${i * .12}s`)).join('') + [0, 1, 2, 3, 4, 5, 6, 7].map(i => im('k' + i, 'a-chip', `--w:${i * .12}s`)).join(''),
    // Avant: the plates and the coins come apart and close again, light walks over the blocks
    'avant/10': ({ im, div }) => im('plate') + [0, 1, 2].map(i => im('a' + i, 'a-shift', `--x:${[-26, 0, 26][i]}%;--y:${[-7, 0, 7][i]}%`)).join('') +
      [0, 1, 2, 3, 4].map(i => im('b' + i, 'a-shift', `--y:${[22, 8, -6, -20, -34][i]}%;--w:-.35s`)).join('') + im('bl', 'a-shift', '--y:-37%;--w:-.35s') +
      div(818, 254, 342, 282, 'blocks', '', [[859, 143], [924, 181], [793, 183], [859, 221], [728, 223], [990, 222], [793, 260], [1055, 260], [924, 260]].map(([x, y], i) => `<i style="left:${pc(x + 85 - 818, 342)};top:${pc(y + 243 - 254, 282)};--w:${[0, .3, .3, .6, .6, .6, .9, .9, .9][i]}s"></i>`).join('')) + im('pl', 'a-bob'),
    // Cotravelin: the ticker runs and the pins send out rings, over the still picture: the mountain and its cut edge don't move
    'cotravelin/01': ({ div, strip, src, L }) => [[1300, 273, 0], [2201, 353, .9]].map(([x, y, w]) => div(x - 29, y - 29, 58, 58, 'ping', `--w:${w}s`)).join('') + strip(src('tick'), L.tick[0] - L.tick[2] * 2, 59, L.tick[2], 93, 6, 'a-run', '--d:16s'),
    // the map: a finder travels from place to place; where it lands the pin drops, its line runs out and the label opens (LIVE)
    'cotravelin/10': ({ im, W, H }) => { const at = [[974.9, 127.9], ...PLACES], svg = s => `<svg class="map" viewBox="0 0 ${W} ${H}">${s}</svg>`;
      return im('base') + svg(`<path class="needle" d="${COMPASS}"/>` + PLACES.map(p => `<path class="lead" d="${p[2]}" pathLength="1"/>`).join('')) + PLACES.map((p, i) => im('l' + i, 'lab')).join('') +
        svg(PLACES.map(([x, y], i) => { const [a, b] = at[i], up = Math.min(90, Math.hypot(x - a, y - b) * .28); return `<path class="trip" d="M${a} ${b}Q${(a + x) / 2} ${(b + y) / 2 - up} ${x} ${y}" pathLength="1"/><circle class="hit" cx="${x}" cy="${y}" r="11"/>`; }).join('')) + PLACES.map((p, i) => im('p' + i, 'pin')).join('') +
        svg('<g class="finder"><g class="scope"><circle r="17"/><path d="M0-23V-13M0 23V13M-23 0H-13M23 0H13"/></g></g>'); },
    'cotravelin/04': ({ div, strip, src, L }) => div(0, 148, 1246, 512, 'bg', 'background:#f26527') + strip(src('strip'), ...L.strip, 2, 'a-run', '--d:24s'),
    'cotravelin/07': ({ im, div, strip, src, W, H }) => { const tape = (mid, deg, cls) => div(-190, mid - 52.500, 1626, 105, 'tape', `transform:rotate(${deg}deg)`, `<div class="dbl"><div class="mq ${cls}" style="--k:3;--d:14s;left:0;top:0;height:100%;width:${pc(923 * 3, 1626)}">${`<img src="${src('tape')}" alt="">`.repeat(3)}</div></div>`);   // .dbl: drawn at twice the size, so the tilted lettering stays sharp
      return div(0, 0, W, H, 'bg', 'background:#f26527') + im('s48', 'a-sway', '--r:3deg') + im('p2', 'a-sway', '--r:-1.200deg') + im('s55', 'a-sway', '--r:2.400deg;--w:-1s') + im('p3', 'a-sway', '--r:1deg;--w:-2s') + im('p5', 'a-sway', '--r:-1.300deg;--w:-3s') + im('p4', 'a-sway', '--r:1.400deg;--w:-1.600s') +
        tape(1554, 11.04, 'a-back') + tape(123.5, -8.26, 'a-run') + im('p1', 'a-sway', '--r:1.200deg;--w:-2.600s') + im('only', 'a-sway', '--r:-4deg;--w:-.6s') + im('eye', 'a-sway', '--r:4deg;--w:-1.300s') + im('s5', 'a-sway', '--r:-2deg;--w:-2.200s') + im('logo', 'a-beat'); },
    // Onli: brackets that open in pixel steps
    'onli/01': ({ im }) => im('plate') + im('bar', 'bar') + im('bl', 'bl') + im('br', 'br'),
    // the whole email, white frame included, slides over the yellow
    'onli/02': ({ im, div, W, H, L }) => div(0, 0, W, H, 'bg', 'background:#f4d50a') + im('mail', 'a-scroll', `--y:${pc(H - 104 * 2 - L.mail[3], L.mail[3])}`),
    'onli/06': ({ div, W, H }) => div(0, 0, W, H, 'bg', 'background:#351526') + `<svg class="icons" viewBox="0 0 ${W} ${H}">${ICONS.map((d, i) => `<g class="ic i${i}">${d}</g>`).join('')}</svg>`,
    'onli/10': heads,
    'timelaps/03': row(293),
    'timelaps/07': row(301),
    // Timelaps: the moment loop. Every card draws its own data
    'timelaps/05': ({ im }) => im('plate') + im('arc2') + im('arc3') + im('arc1', 'a-arc') + im('card') + im('pct', 'a-rise') + [0, 1, 2, 3, 4, 5, 6, 7].map(i => im('b' + i, 'a-bar', `--w:${i * .08}s`)).join('') +
      [0, 1, 2].map(i => im('s' + i, 'a-wipe', `--w:${.3 + i * .15}s`)).join('') + [0, 1, 2].map(i => im('n' + i, 'a-pop', `--w:${.3 + i * .15}s`)).join('') + im('dots', 'a-drop', '--w:.2s'),
    'timelaps/12': ({ im, div, W, H }) => div(0, 0, W, H, 'bg', 'background:#fff') + [0, 1, 2, 3, 4].map(i => im('c' + i, 'a-float', `--y:${[2.2, 2.2, -2.4, 2.4, -2.2][i]}%;--x:${[-.8, .8, .6, -.6, .5][i]}%;--w:${[-1, -3.2, -2.1, -4.3, 0][i]}s`)).join(''),
    'timelaps/14': ({ im, div, L }) => { const badge = (n, dy, w, bar) => { const [x, y, bw, h] = L[n]; return div(x, y, bw, h, 'a-float', `--y:${dy}%;--w:${w}s`, `<img src="works/timelaps/m/14-${n}.webp" alt="" style="left:0;top:0;width:100%;height:100%">` + (bar ? `<i class="fill" style="left:${pc(bar[0] - x, bw)};top:${pc(bar[1] - y, h)};width:${pc(bar[2], bw)};height:${pc(bar[3], h)};--w:${w / 4 + 1.5}s"></i>` : '')); };
      return im('plate') + ['c1', 'c2', 'c3', 'c4'].map((n, i) => im(n, 'a-float', `--y:${[6, -6, 5, -5][i]}%;--w:${-i * 1.7}s`)).join('') + badge('b3', -8, 0, [150, 115, 186, 17]) + badge('b4', 8, -2, [945, 129, 160, 17]) + badge('b2', -8, -3.5, [975, 522, 164, 17]) + badge('b1', 8, -1); },
    'timelaps/10': null                                                        // the globe: timelapsGlobe(), all code
  };
  // Scenes whose parts need their own timing. go(parts, keyframes, seconds, { w: delay, e: easing }) loops an animation on parts of the scene; each part can have its own.
  const EIO = 'cubic-bezier(.65,0,.3,1)', EOUT = 'cubic-bezier(.2,.8,.2,1)', EBACK = 'cubic-bezier(.3,1.5,.4,1)', SOFT = 'ease-in-out', tf = (t, x) => ({ transform: t, ...x });
  const keys = (sec, ...list) => list.map(([t, f, easing]) => ({ ...f, offset: Math.min(1, t / sec), ...(easing ? { easing } : {}) }));   // keyframes by the second
  const mover = m => { const all = [], el = m.el; m.play = on => all.forEach(a => on ? a.play() : a.pause()); m.stop = () => all.forEach(a => a.cancel());
    return (parts, frames, sec, { w, e } = {}) => (typeof parts === 'string' ? [...el.querySelectorAll(parts)] : parts).forEach((p, i) => { const f = (typeof frames === 'function' ? frames(i) : frames).map(x => e && !x.easing ? { ...x, easing: e } : x);
      const a = p.animate(f, { duration: sec * 1000, delay: (typeof w === 'function' ? w(i) : w || 0) * 1000, iterations: Infinity, fill: 'both' }); a.pause(); all.push(a); }); };
  const LIVE = {
    'onli/01': go => { const S = 'steps(6)', shut = (a, b) => keys(5, [0, a, S], [1.1, b], [4, b, S], [4.85, a], [5, a]); go('.bar', shut({ clipPath: 'inset(0 48% 0 48%)' }, { clipPath: 'inset(0 0% 0 0%)' }), 5); go('.bl', shut(tf('translateX(212%)'), tf('none')), 5); go('.br', shut(tf('translateX(-212%)'), tf('none')), 5); },
    'onli/10': go => go('.hd', [{ filter: 'brightness(1)' }, { filter: 'brightness(1.5)', offset: .14 }, { filter: 'brightness(1)', offset: .34 }, { filter: 'brightness(1)' }], 3, { w: i => (5 - i) * .22 - 4, e: SOFT }),
    'timelaps/03': go => go('.row', [tf('translateX(-50%)'), tf('none')], 26),
    'timelaps/07': go => go('.row', [tf('none'), tf('translateX(-50%)')], 26),
    'cotravelin/10': go => {
      const T = 16, at = [[974.9, 127.9], ...PLACES], land = i => .9 + i, FLY = .8, out = 14.6, ease = u => u < .5 ? 4 * u ** 3 : 1 - (2 - 2 * u) ** 3 / 2;
      // the finder's way, sampled along the same curves as the dotted trips
      const way = [[0, tf('translate(974.9px,127.9px)', { opacity: 0 })]];
      PLACES.forEach(([x, y], i) => { const [a, b] = at[i], cx = (a + x) / 2, cy = (b + y) / 2 - Math.min(90, Math.hypot(x - a, y - b) * .28); for (let k = 0; k <= 12; k++){ const u = ease(k / 12), v = 1 - u; way.push([land(i) - FLY + FLY * k / 12, tf(`translate(${(v * v * a + 2 * v * u * cx + u * u * x).toFixed(1)}px,${(v * v * b + 2 * v * u * cy + u * u * y).toFixed(1)}px)`, { opacity: i || k > 3 ? 1 : k / 4 })]); } });
      const end = way.at(-1)[1].transform; way.push([12.7, tf(end, { opacity: 1 })], [13.1, tf(end, { opacity: 0 })], [T, tf(end, { opacity: 0 })]); go('.finder', keys(T, ...way), T);
      go('.scope', keys(T, [0, tf('scale(1.3)')], ...PLACES.flatMap((p, i) => [[land(i) - FLY + .15, tf('scale(1.35) rotate(0deg)'), SOFT], [land(i) - .05, tf('scale(1.35) rotate(90deg)'), EOUT], [land(i) + .1, tf('scale(.8) rotate(90deg)'), EOUT], [land(i) + .19, tf('scale(1) rotate(90deg)')]]), [T, tf('scale(1.3)')]), T);
      go('.needle', keys(T, [0, tf('rotate(0deg)'), EIO], ...PLACES.flatMap((p, i) => [[land(i) - FLY + .5, tf(`rotate(${(i + 1) * 45}deg)`)], [land(i) + .2, tf(`rotate(${(i + 1) * 45}deg)`), EIO]]), [out, tf('rotate(540deg)'), EIO], [T, tf('rotate(720deg)')]), T);
      const trip = o => ({ strokeDashoffset: o }); go('.trip', i => keys(T, [0, trip(1)], [land(i) - FLY, trip(1), 'cubic-bezier(.65,0,.35,1)'], [land(i), trip(0), 'cubic-bezier(.65,0,.35,1)'], [land(i) + .6, trip(-1)], [T, trip(-1)]), T);
      go('.hit', i => keys(T, [0, tf('scale(.6)', { opacity: 0 })], [land(i) - .01, tf('scale(.6)', { opacity: 0 })], [land(i), tf('scale(.6)', { opacity: .95 }), EOUT], [land(i) + .8, tf('scale(3)', { opacity: 0 })], [T, tf('scale(3)', { opacity: 0 })]), T);
      const pop = (dt, from) => i => keys(T, [0, tf(from, { opacity: 0 })], [land(i) + dt, tf(from, { opacity: 0 }), EBACK], [land(i) + dt + .35, tf('none', { opacity: 1 })], [out + i * .05, tf('none', { opacity: 1 }), 'ease-in'], [out + i * .05 + .25, tf('scale(.6)', { opacity: 0 })], [T, tf('scale(.6)', { opacity: 0 })]);
      go('.pin', pop(-.04, 'translateY(-60%) scale(.4)'), T); go('.lab', pop(.24, 'scale(.3)'), T);
      go('.lead', i => keys(T, [0, trip(1)], [land(i) + .1, trip(1), EOUT], [land(i) + .36, trip(0)], [out + i * .05, trip(0)], [out + i * .05 + .2, trip(1)], [T, trip(1)]), T);
    },
    // every icon does its own small thing, and the drawing around it stays put
    'onli/06': (go, el) => {
      const on = (i, q) => el.querySelectorAll(`.i${i} ${q}`), N0 = tf('none'), at = (i, q, f, s, o) => go(on(i, q), f, s, o);
      at(0, '.face', keys(4.2, [0, N0], [.3, N0, EIO], [.8, tf('scale(.8)'), EIO], [1.5, N0], [4.2, N0]), 4.2, { w: i => i * .45 });                                                  // cube: light leaks between the faces
      [1, 2, 3, 5, 7].forEach((n, k) => at(n, '.spark', keys(3.6, [0, N0, EIO], [.7, tf('scale(.35) rotate(45deg)'), EIO], [1.3, tf('scale(1.25) rotate(90deg)'), SOFT], [1.8, tf('rotate(90deg)')], [3.6, tf('rotate(90deg)')]), 3.6, { w: -k * .7 }));
      at(1, '.glow', keys(3.6, [0, tf('scale(.2)', { opacity: 0 })], [.9, tf('scale(.2)', { opacity: 0 }), EBACK], [1.4, tf('none', { opacity: 1 })], [2.5, tf('none', { opacity: 1 }), EIO], [3, tf('scale(.2)', { opacity: 0 })], [3.6, tf('scale(.2)', { opacity: 0 })]), 3.6);                 // bulb: switches on
      at(2, '.star', keys(5, [0, N0, EIO], [1.4, tf('rotate(90deg)')], [2.5, tf('rotate(90deg)'), EIO], [3.9, tf('rotate(180deg)')], [5, tf('rotate(180deg)')]), 5);                      // star: quarter turns
      at(3, '.half:not(.r)', [N0, tf('translateX(3.5px)'), N0], 3, { e: SOFT }); at(3, '.half.r', [N0, tf('translateX(-3.5px)'), N0], 3, { e: SOFT });                                                                                          // brain: breathes apart
      at(4, '.cursor', [{ opacity: 1, easing: 'steps(1)' }, { opacity: 0, offset: .5, easing: 'steps(1)' }, { opacity: 1 }], 1); at(4, '.chev', keys(3, [0, N0, EIO], [.35, tf('translateX(6px)'), EIO], [.8, N0], [3, N0]), 3);
      const lit = (a, s) => keys(s, [0, { fill: '#351526' }], [a, { fill: '#351526' }], [a + .15, { fill: '#f9e232' }], [a + .55, { fill: '#f9e232' }], [a + 1, { fill: '#351526' }], [s, { fill: '#351526' }]);
      at(5, '.step', i => lit(.2 + i * .4, 3.8), 3.8);                                                                                                                                 // doorway: light climbs the steps
      const hop = [[-52, 9], [-31, -10], [-10, -30], [9, -52]], h = (n, up = 0) => tf(`translate(${hop[n][0]}px,${hop[n][1] - up}px) scale(.62)`);                                     // stairs: the spark hops up them
      at(6, '.hop', keys(5.2, [0, N0], [.6, N0, EIO], [1.2, h(0), EIO], [1.45, tf('translate(-46px,-3px) scale(.62)'), EIO], [1.7, h(1)], [1.9, h(1), EIO], [2.15, tf('translate(-24px,-25px) scale(.62)'), EIO], [2.4, h(2)], [2.6, h(2), EIO], [2.85, tf('translate(-2px,-46px) scale(.62)'), EIO], [3.1, h(3)], [3.6, h(3), EIO], [4.3, N0], [5.2, N0]), 5.2);
      at(7, '.ball', keys(4, [0, N0, EIO], [.7, tf('translate(5px,5px)'), EIO], [1.4, N0], [4, N0]), 4); at(7, '.tri', keys(4, [0, N0, EIO], [.7, tf('translate(-4px,-4px)'), EIO], [1.4, N0], [4, N0]), 4);
      at(8, '.ltr', keys(3, [0, N0, 'steps(2)'], [.2, tf('translateY(-7px)'), 'steps(2)'], [.45, N0], [3, N0]), 3, { w: i => i * .22 });                                                  // shield: the letters jump in pixel steps
      at(9, '.pupil', keys(6, [0, N0, EIO], [.4, tf('translateX(-13px)')], [1.4, tf('translateX(-13px)'), EIO], [1.8, tf('translateX(13px)')], [2.8, tf('translateX(13px)'), EIO], [3.2, N0], [6, N0]), 6);
      at(9, '.eye', keys(6, [0, N0], [3.9, N0, SOFT], [4.02, tf('scaleY(.06)'), SOFT], [4.18, N0], [4.4, N0, SOFT], [4.52, tf('scaleY(.06)'), SOFT], [4.68, N0], [6, N0]), 6);           // eye: looks around, blinks twice
      at(10, '.mer', Array.from({ length: 25 }, (_, k) => ({ rx: Math.max(.4, 43 * Math.abs(Math.cos(k / 24 * Math.PI))).toFixed(1) + 'px' })), 5, { w: i => -5 + i * -2.5 - 1.7 });              // globe: the meridians turn
      at(11, '.line', keys(4.4, [0, { clipPath: 'inset(-6px 100% -6px -6px)' }, EIO], [1.3, { clipPath: 'inset(-6px -6px -6px -6px)' }], [3.7, { clipPath: 'inset(-6px -6px -6px -6px)' }, EIO], [4.4, { clipPath: 'inset(-6px -6px -6px 100%)' }]), 4.4);
      at(12, '.coin', keys(4, [0, N0, 'ease-in'], [.3, tf('scaleX(0)'), 'ease-out'], [.6, tf('scaleX(-1)'), 'ease-in'], [.9, tf('scaleX(0)'), 'ease-out'], [1.2, N0], [4, N0]), 4); at(12, '.shine', keys(4, [0, N0], [1.3, N0, EIO], [2.5, tf('translateX(140px)')], [4, tf('translateX(140px)')]), 4);
      at(13, '.lift', i => { const d = [76, 27, 52][i], o = i ? 0 : 1; return keys(4.8, [0, tf('none', { opacity: o }), EIO], [1 + i * .15, tf(`translateY(${d}px)`, { opacity: 1 }), EIO], [2 + i * .2, tf('none', { opacity: 1 }), EIO], [2.8, tf(`translateY(${d * .45}px)`, { opacity: 1 }), EIO], [3.6, tf('none', { opacity: 1 })], [4.2, tf('none', { opacity: o })], [4.8, tf('none', { opacity: o })]); }, 4.8);   // podium: levels go up and down
      at(14, '.led', i => [1, .15, 1, 1, .15, .15, 1, 1].map((o, k, l) => ({ opacity: l[(k + i * 3) % 8], easing: 'steps(1)' })), 1.8 + .2);
    }
  };
  let paint = (m, kit) => { m.el.innerHTML = SCENES[m.id](kit); if (LIVE[m.id]) LIVE[m.id](mover(m), m.el, kit); };                 // the preview page swaps this for one that knows the options (options.js)
  // mounts the scenes of an open project; each loads as it nears the screen and only runs while it's on it
  window.caseMotion = function (root){
    const made = [], io = new IntersectionObserver(es => es.forEach(e => { const m = e.target._m; m.near = e.isIntersecting; if (m.near && !m.el) mount(m); else if (m.el) run(m); }), { root, rootMargin: '30% 0px' });
    const seen = new IntersectionObserver(es => es.forEach(e => { const m = e.target._m; m.on = e.isIntersecting; if (m.el) run(m); }), { root, threshold: .05 });
    const run = m => { const go = m.on && !document.hidden; m.el.classList.toggle('run', go); if (m.globe) m.globe.play(go); if (m.play) m.play(go);
      if (m.ready) m.el.querySelectorAll('video').forEach(v => go ? v.play().catch(() => {}) : v.pause()); };
    function mount(m){
      const el = m.el = document.createElement('div'), id = m.id, kit = sceneKit(id); el.className = 'tm'; el.setAttribute('aria-hidden', 'true'); el.style.setProperty('--ar', kit.W / kit.H);
      m.tile.append(el);
      if (id === 'timelaps/10'){
        const face = (n, f) => { const x = new FontFace(n, `url(fonts/${f}.woff2)`, { weight: '400 800' }); document.fonts.add(x); return x.load(); };
        Promise.allSettled([face('Rethink Sans', 'RethinkSans'), face('Schibsted Grotesk', 'SchibstedGrotesk')]).then(() => { if (m.el !== el || !el.isConnected) return; m.globe = timelapsGlobe(el, m.opt); el.classList.add('in'); run(m); });
        return;
      }
      paint(m, kit);
      // a part is missing, or the phone won't play films by itself (low power mode): the still picture stays
      Promise.all([...[...el.querySelectorAll('img')].map(i => i.decode()), ...[...el.querySelectorAll('video')].map(v => { v.muted = true; return v.play(); })])
        .then(() => { m.ready = true; el.classList.add('in'); run(m); }, () => { if (m.el === el){ el.remove(); io.unobserve(m.tile); seen.unobserve(m.tile); } });
    }
    root.querySelectorAll('.pv-t[data-m]').forEach(tile => { const m = tile._m = { tile, id: tile.dataset.m, mount: () => mount(m) }; made.push(m); if (m.id in SCENES){ io.observe(tile); seen.observe(tile); } });
    const vis = () => made.forEach(m => m.el && run(m)); document.addEventListener('visibilitychange', vis);
    return () => { io.disconnect(); seen.disconnect(); document.removeEventListener('visibilitychange', vis); made.forEach(m => m.globe && m.globe.end()); };
  };
