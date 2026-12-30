  // ---- The animated gallery images. A scene rebuilds its image from the parts cut out of the Figma file (LAYERS: works/<project>/m/) and
  // lies exactly over the still picture, which stays underneath: it is what shows until the parts are in, with reduced motion, or without
  // JavaScript. im() places a part; the motion itself is in motion.css (classes a-…), tuned per part with --d (duration) and --w (delay).
  const pc = (v, of) => (v / of * 100).toFixed(3) + '%';
  function sceneKit(id){
    const [proj, n] = id.split('/'), D = LAYERS[id] || { s: id === 'timelaps/07' ? [1213, 786] : [2472, 1389], l: {} }, [W, H] = D.s;
    const src = (name, from) => `works/${proj}/m/${from || n}-${name}.webp`;
    const box = (x, y, w, h, st = '') => `left:${pc(x, W)};top:${pc(y, H)};width:${pc(w, W)};height:${pc(h, H)};${st}`;
    const im = (name, cls = '', st = '') => { const [x, y, w, h] = D.l[name]; return `<img class="${cls}" src="${src(name)}" alt="" decoding="async" style="${box(x, y, w, h, st)}">`; };
    const div = (x, y, w, h, cls, st, inner = '') => `<div class="${cls}" style="${box(x, y, w, h, st)}">${inner}</div>`;
    // a picture strip repeated k times that moves by one repeat and starts over
    const strip = (url, x, y, w, h, k, cls, st) => div(x, y, w * k, h, 'mq ' + cls, `--k:${k};${st || ''}`, `<img src="${url}" alt="">`.repeat(k));
    return { W, H, L: D.l, im, div, strip, src };
  }
  const SCENES = {
    // River: the integration card. The mark turns one petal at a time, light runs down the wires into it
    'river/02': ({ im, W, H }) => { const wire = ['M361.8 505H340.700C332.500 505 325.800 498.300 325.800 490.100V482.700C325.800 472.100 317.300 463.600 306.700 463.600H289.900', 'M362 515.400H338.300C325.400 515.400 315 505 315 492.100V484.700C315 478.800 310.200 474.100 304.400 474.100H290.100',
        'M361.800 533.800H340.700C332.500 533.800 325.800 540.400 325.800 548.600V556.100C325.800 566.600 317.300 575.200 306.700 575.200H289.900', 'M362 523.300H338.300C325.400 523.300 315 533.700 315 546.600V554C315 559.900 310.200 564.600 304.400 564.600H290.100'].map((d, i) => `<path d="${d}" pathLength="100" style="--w:${-i * .55}s"/>`).join('');
      return im('plate') + `<svg class="wires" viewBox="0 0 ${W} ${H}"><g transform="translate(153 414)">${wire}</g><g transform="translate(1092.800 414) scale(-1 1)">${wire}</g></svg>` + im('mark', 'a-petal'); },
    'river/03': ({ im }) => im('disc', 'a-turn'),
    // River: data runs from Shopify into River
    'river/04': ({ im, div }) => im('plate') + [343, 377, 411, 444, 478, 514].map((y, i) => div(411, y, 422, 28, 'lane', '', `<i style="--d:${[2.6, 3.3, 2.9, 3.6, 2.7, 3.1][i]}s;--w:${[-.4, -2.1, -1.2, -2.9, -.8, -2.3][i]}s"></i>`)).join(''),
    'river/06': ({ im }) => im('plate') + im('line', 'a-wipe') + im('tip', 'a-pop', '--w:.1s'),
    'river/08': ({ im }) => im('plate') + [0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => im('f' + i, 'a-grow', `--w:${i * .12}s`)).join('') + [0, 1, 2, 3, 4, 5, 6, 7].map(i => im('k' + i, 'a-chip', `--w:${i * .12}s`)).join(''),
    // Avant: the plates and the coins come apart and close again, light walks over the blocks
    'avant/10': ({ im, div }) => im('plate') + [0, 1, 2].map(i => im('a' + i, 'a-shift', `--x:${[-26, 0, 26][i]}%;--y:${[-7, 0, 7][i]}%`)).join('') +
      [0, 1, 2, 3, 4].map(i => im('b' + i, 'a-shift', `--y:${[22, 8, -6, -20, -34][i]}%;--w:-.35s`)).join('') + im('bl', 'a-shift', '--y:-37%;--w:-.35s') +
      div(818, 254, 342, 282, 'blocks', '', [[859, 143], [924, 181], [793, 183], [859, 221], [728, 223], [990, 222], [793, 260], [1055, 260], [924, 260]].map(([x, y], i) => `<i style="left:${pc(x + 85 - 818, 342)};top:${pc(y + 243 - 254, 282)};--w:${[0, .3, .3, .6, .6, .6, .9, .9, .9][i]}s"></i>`).join('')) + im('pl', 'a-bob'),
    // Cotravelin: the ticker runs, the coloured ridges breathe behind the mountain, the pins send out rings
    'cotravelin/01': ({ im, div, strip, src, L }) => im('map') + [[1300, 273, 0], [2201, 353, .9]].map(([x, y, w]) => div(x - 29, y - 29, 58, 58, 'ping', `--w:${w}s`)).join('') + im('s1', 'a-ridge', '--y:7.500%') + im('s2', 'a-ridge', '--y:6%;--w:-1.1s') + im('front') +
      strip(src('tick'), L.tick[0] - L.tick[2] * 2, 59, L.tick[2], 93, 6, 'a-run', '--d:16s'),
    'cotravelin/04': ({ div, strip, src, L }) => div(0, 148, 1246, 512, 'bg', 'background:#f26527') + strip(src('strip'), ...L.strip, 2, 'a-run', '--d:24s'),
    'cotravelin/07': ({ im, div, strip, src, W, H }) => { const tape = (mid, deg, cls) => div(-190, mid - 52.500, 1626, 105, 'tape', `transform:rotate(${deg}deg)`, `<div class="mq ${cls}" style="--k:3;--d:14s;left:0;top:0;height:100%;width:${pc(920 * 3, 1626)}">${`<img src="${src('tick', '01')}" alt="">`.repeat(3)}</div>`);
      return div(0, 0, W, H, 'bg', 'background:#f26527') + im('s48', 'a-sway', '--r:3deg') + im('p2', 'a-sway', '--r:-1.200deg') + im('s55', 'a-sway', '--r:2.400deg;--w:-1s') + im('p3', 'a-sway', '--r:1deg;--w:-2s') + im('p5', 'a-sway', '--r:-1.300deg;--w:-3s') + im('p4', 'a-sway', '--r:1.400deg;--w:-1.600s') +
        tape(1554, 11.04, 'a-back') + tape(123.5, -8.26, 'a-run') + im('p1', 'a-sway', '--r:1.200deg;--w:-2.600s') + im('only', 'a-sway', '--r:-4deg;--w:-.6s') + im('eye', 'a-sway', '--r:4deg;--w:-1.300s') + im('s5', 'a-sway', '--r:-2deg;--w:-2.200s') + im('logo', 'a-beat'); },
    // Onli: brackets that open in pixel steps
    'onli/01': ({ im }) => im('plate') + im('bar') + im('bl', 'a-step', '--x:-19%') + im('br', 'a-step', '--x:19%'),
    'onli/02': ({ div, src, L }) => div(181, 121, 884, 1540, 'clip', '', `<img class="a-scroll" src="${src('mail')}" alt="" style="width:100%;--y:${pc(1540 - L.mail[3] + 220, L.mail[3])}">`),
    'onli/06': ({ im }) => Array.from({ length: 15 }, (_, i) => im('i' + String(i).padStart(2, '0'), 'a-icon', `--w:${(i % 3 + Math.floor(i / 3)) * .22}s`)).join(''),
    'onli/10': ({ im, div, L, W, H }) => div(0, 0, W, H, 'bg', 'background:#351526') + [0, 1, 2, 3, 4, 5].map(i => { const [x, y, w, h] = L['h' + i]; return im('h' + i, 'a-fan', `--s:${1 - i * .045};--w:${-i * .12}s;transform-origin:${pc(691 - x, w)} ${pc(600 - y, h)}`); }).join('') + im('bar') + im('txt') + im('bl', 'a-step', '--x:-26%') + im('br', 'a-step', '--x:26%'),
    'timelaps/03': ({ strip, src, L }) => strip(src('strip'), ...L.strip, 2, 'a-run', '--d:34s'),
    'timelaps/07': ({ div, strip, W, H }) => div(0, 0, W, H, 'bg', 'background:#fff') + strip('works/timelaps/m/03-strip.webp', -261, 301, 1902, 201, 2, 'a-back', '--d:34s'),
    // Timelaps: the moment loop. Every card draws its own data
    'timelaps/05': ({ im }) => im('plate') + im('arc2') + im('arc3') + im('arc1', 'a-arc') + im('card') + im('scan') + im('pct', 'a-rise') + [0, 1, 2, 3, 4, 5, 6, 7].map(i => im('b' + i, 'a-bar', `--w:${i * .08}s`)).join('') +
      [0, 1, 2].map(i => im('s' + i, 'a-wipe', `--w:${.3 + i * .15}s`)).join('') + [0, 1, 2].map(i => im('n' + i, 'a-pop', `--w:${.3 + i * .15}s`)).join('') + im('dots', 'a-drop', '--w:.2s'),
    'timelaps/12': ({ im, div, W, H }) => div(0, 0, W, H, 'bg', 'background:#fff') + [0, 1, 2, 3, 4].map(i => im('c' + i, 'a-float', `--y:${[2.2, 2.2, -2.4, 2.4, -2.2][i]}%;--x:${[-.8, .8, .6, -.6, .5][i]}%;--w:${[-1, -3.2, -2.1, -4.3, 0][i]}s`)).join(''),
    'timelaps/14': ({ im, div, L }) => { const badge = (n, dy, w, bar) => { const [x, y, bw, h] = L[n]; return div(x, y, bw, h, 'a-float', `--y:${dy}%;--w:${w}s`, `<img src="works/timelaps/m/14-${n}.webp" alt="" style="left:0;top:0;width:100%;height:100%">` + (bar ? `<i class="fill" style="left:${pc(bar[0] - x, bw)};top:${pc(bar[1] - y, h)};width:${pc(bar[2], bw)};height:${pc(bar[3], h)};--w:${w / 4 + 1.5}s"></i>` : '')); };
      return im('plate') + ['c1', 'c2', 'c3', 'c4'].map((n, i) => im(n, 'a-float', `--y:${[6, -6, 5, -5][i]}%;--w:${-i * 1.7}s`)).join('') + badge('b3', -8, 0, [150, 115, 186, 17]) + badge('b4', 8, -2, [945, 129, 160, 17]) + badge('b2', -8, -3.5, [975, 522, 164, 17]) + badge('b1', 8, -1); },
    'timelaps/10': null                                                        // the globe: timelapsGlobe(), all code
  };
  // mounts the scenes of an open project; each loads as it nears the screen and only runs while it's on it
  window.caseMotion = function (root){
    const made = [], io = new IntersectionObserver(es => es.forEach(e => { const m = e.target._m; m.near = e.isIntersecting; if (m.near && !m.el) mount(m); else if (m.el) run(m); }), { root, rootMargin: '30% 0px' });
    const seen = new IntersectionObserver(es => es.forEach(e => { const m = e.target._m; m.on = e.isIntersecting; if (m.el) run(m); }), { root, threshold: .05 });
    const run = m => { const go = m.on && !document.hidden; m.el.classList.toggle('run', go); if (m.globe) m.globe.play(go); };
    function mount(m){
      const el = m.el = document.createElement('div'), id = m.id, kit = sceneKit(id); el.className = 'tm'; el.setAttribute('aria-hidden', 'true'); el.style.setProperty('--ar', kit.W / kit.H);
      m.tile.append(el);
      if (id === 'timelaps/10'){
        const face = (n, f) => { const x = new FontFace(n, `url(fonts/${f}.woff2)`, { weight: '400 800' }); document.fonts.add(x); return x.load(); };
        Promise.allSettled([face('Rethink Sans', 'RethinkSans'), face('Schibsted Grotesk', 'SchibstedGrotesk')]).then(() => { if (!el.isConnected) return; m.globe = timelapsGlobe(el); el.classList.add('in'); run(m); });
        return;
      }
      el.innerHTML = SCENES[id](kit);
      Promise.all([...el.querySelectorAll('img')].map(i => i.decode())).then(() => { el.classList.add('in'); run(m); }, () => { el.remove(); io.unobserve(m.tile); seen.unobserve(m.tile); });   // a part is missing: the still picture stays
    }
    root.querySelectorAll('.pv-t[data-m]').forEach(tile => { const m = tile._m = { tile, id: tile.dataset.m }; made.push(m); if (m.id in SCENES){ io.observe(tile); seen.observe(tile); } });
    const vis = () => made.forEach(m => m.el && run(m)); document.addEventListener('visibilitychange', vis);
    return () => { io.disconnect(); seen.disconnect(); document.removeEventListener('visibilitychange', vis); made.forEach(m => m.globe && m.globe.end()); };
  };
