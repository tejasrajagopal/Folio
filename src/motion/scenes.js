  // ---- The animated gallery images. A scene rebuilds its image from the parts cut out of the Figma file (LAYERS: works/<project>/m/) and
  // lies exactly over the still picture, which stays underneath: it is what shows until the parts are in, with reduced motion, or without
  // JavaScript. im() places a part; the motion itself is in motion.css (classes a-…), tuned per part with --d (duration) and --w (delay).
  // The Nyuway scenes are the studio's own motion pieces (works/nyuway/v/, silent H.264 cut from the source films, and VP9), laid over the same drawing in the still.
  const SIZES = { 'timelaps/07': [1213, 786], 'onli/06': [1246, 1661], 'nyuway/04': [1300, 850], 'nyuway/05': [2640, 1498], 'nyuway/08': [2640, 1498], 'nyuway/10': [1300, 847], 'nyuway/11': [1300, 1733], 'nyuway/12': [1300, 1733], 'nyuway/16': [1300, 847] };
  const STEPS = Array.from({ length: 13 }, (_, i) => i);
  // Osmo's "3D Cards Tornado" in plain JavaScript: same numbers, same maths. Lengths are in em, where a card is 18em wide; em says how much of the picture's width that is
  const TOR = { em: 1.8, angle: 30, gap: .3, edgeOffset: 2, depth: 35, auto: .00325, scroll: .015, drag: 5, ease: .1, max: .2, edgeScale: .5, dark: .75, blur: .5 };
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
  const flower = ({ im, L, div }, a, b) => im('plate') + div(...L.shape, 'fl ' + a, '--m:url(works/river/m/03-shape.webp)', `<img class="${b}" src="works/river/m/03-hue.webp" alt="" style="inset:0;width:100%;height:100%">`);
  // a window in the picture: what lies in it keeps the picture's own coordinates and is cut off at the window's edge
  const win = ({ div, W, H }, x, y, w, h, st, inner) => div(x, y, w, h, 'clip', st, `<div style="left:${pc(-x, w)};top:${pc(-y, h)};width:${pc(W, w)};height:${pc(H, h)}">${inner}</div>`);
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
    // River: the button. Glass and rings stay exactly where they are; only the flower in the middle turns, and the light on it stays put too
    'river/03': kit => flower(kit, 'a-turn', 'a-turn r'),
    // River: data runs from Shopify into River
    'river/04': kit => lanes(kit, i => `<i style="--d:${[2.6, 3.3, 2.9, 3.6, 2.7, 3.1][i]}s;--w:${[-.4, -2.1, -1.2, -2.9, -.8, -2.3][i]}s"></i>`),
    // River: light runs through the wall of bricks, wind goes through the grass (LIVE)
    'river/09': kit => { const { im, L } = kit, lw = L.light[2], wall = [[-9, 442, 509, 0], [451, 1195, 509, 0], [107, 1019, 559, 1], [1028, 1635, 559, 1], [-86, 647, 610, 2], [655, 1325, 610, 2], [-389, 516, 660, 3], [525, 1224, 660, 3]];
      return win(kit, 162.7, 114.8, 920.6, 578.4, 'border-radius:6.257cqw', im('bricks') + wall.map(([a, b, y, r]) => `<div class="brick" style="left:${pc(a, 1246)};top:${pc(y, 808)};width:${pc(b - a, 1246)};height:${pc(43.8, 808)}">${`<i class="r${r}" style="left:${pc(-a, b - a)};width:${pc(lw, b - a)};background-image:url(works/river/m/09-light.webp)"></i>`.repeat(2)}</div>`).join('') + im('rocks', 'rocks') + '<canvas></canvas>'); },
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
    // Timelaps: the skyline behind the woman. Every step takes the height of the next one along, so the data runs through it
    'timelaps/04': kit => kit.im('plate') + win(kit, 163, 218, 887, 1182, 'mix-blend-mode:multiply', STEPS.map((x, i) => kit.im('l' + i, 'sky')).join('')) + kit.im('woman'),
    // Timelaps: the moment loop. The coloured part runs round the oval behind the cards, and every card draws its own data
    'timelaps/05': ({ im }) => im('plate') + '<canvas></canvas>' + im('tl') + im('tr') + im('br') + im('card') + im('pct', 'a-rise') + [0, 1, 2, 3, 4, 5, 6, 7].map(i => im('b' + i, 'a-bar', `--w:${i * .08}s`)).join('') +
      [0, 1, 2].map(i => im('s' + i, 'a-wipe', `--w:${.3 + i * .15}s`)).join('') + [0, 1, 2].map(i => im('n' + i, 'a-pop', `--w:${.3 + i * .15}s`)).join('') + im('dots', 'a-drop', '--w:.2s'),
    'timelaps/12': ({ div, W, H }) => { const need = H / W * 100 / TOR.em / 2 + 18 * TOR.edgeOffset + 18 * TOR.edgeScale, n = Math.ceil((Math.ceil(need / (18 * TOR.gap)) * 2 + 3) / 5) * 5;
      return div(0, 0, W, H, 'bg', 'background:#fff') + `<div class="tornado" style="font-size:${TOR.em}cqw">${Array.from({ length: n }, (_, i) => `<div class="card3"><img src="works/timelaps/m/12-c${i % 5}.webp" alt="" draggable="false"></div>`).join('')}</div>`; },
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
  // the globe of the icons: two meridians half a turn apart
  const spin = (go, el, sec) => go(el.querySelectorAll('.i10 .mer'), Array.from({ length: 25 }, (_, k) => ({ opacity: 1, rx: Math.max(.4, 42 * Math.abs(Math.cos(k / 24 * Math.PI))).toFixed(1) + 'px' })), sec, { w: i => -sec * (.85 + i * .5) });
  // a scene drawn frame by frame: fn(seconds since the start, seconds since the last frame)
  const frames = (m, fn, off) => { let raf = 0, last = 0, t = 0; const play = m.play, stop = m.stop, tick = now => { raf = requestAnimationFrame(tick); const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; fn(t += dt, dt); };
    m.frame = fn; m.play = on => { play(on); cancelAnimationFrame(raf); if (on){ last = performance.now(); raf = requestAnimationFrame(tick); } }; m.stop = () => { stop(); cancelAnimationFrame(raf); if (off) off(); }; };
  const fit = c => { const d = Math.min(2, devicePixelRatio || 1), w = Math.round(c.clientWidth * d), h = Math.round(c.clientHeight * d); if (c.width !== w || c.height !== h){ c.width = w; c.height = h; } return w; };
  const LIVE = {
    'river/09': (go, el, kit, m) => {
      [[13, -9.2], [16, -9.6], [14, -11.7], [17.5, -13.4]].forEach(([d, w], r) => go('.r' + r, [tf('translateX(-60%)'), tf('translateX(275%)')], d, { w: i => w + i % 2 * d / 2 }));   // two lights a row, half a round apart
      const img = el.querySelector('.rocks'), cv = el.querySelector('canvas'), gl = cv.getContext('webgl2', { premultipliedAlpha: true, antialias: false }); if (!gl) return cv.remove();
      const [X, Y, w, h] = kit.L.rocks; Object.assign(cv.style, { left: img.style.left, top: img.style.top, width: img.style.width, height: img.style.height });
      let at = null, gone = false; const sh = (k, s) => { const o = gl.createShader(k); gl.shaderSource(o, '#version 300 es\n' + s); gl.compileShader(o); return o; };
      // GROUND: where the grass grows out of the rock. A stem bends more the higher it stands above it; the gusts travel from left to right
      const start = () => { const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'out vec2 p;void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);p=vec2(q.x,1.-q.y);gl_Position=vec4(q*2.-1.,0,1);}'));
        gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, `precision highp float;in vec2 p;out vec4 c;uniform sampler2D s;uniform float t;
          const vec2 G[10]=vec2[10](vec2(140,488),vec2(200,496),vec2(232,512),vec2(262,523),vec2(345,546),vec2(368,566),vec2(388,596),vec2(422,628),vec2(470,652),vec2(620,700));
          void main(){vec2 q=vec2(${X}.,${Y}.)+p*vec2(${w}.,${h}.);float g=G[9].y;for(int i=0;i<9;i++)if(q.x>=G[i].x&&q.x<G[i+1].x)g=mix(G[i].y,G[i+1].y,(q.x-G[i].x)/(G[i+1].x-G[i].x));
          float u=min(1.7,max(0.,g-6.-q.y)/100.),f=q.x*.016,gust=.55+.45*sin(t*.55-f*.7);float d=pow(u,1.45)*(6.5*gust*sin(t*1.7-f)+1.6*sin(t*3.9-q.x*.07));c=texture(s,p-vec2(d/${w}.,0));}`)); gl.linkProgram(pr); gl.useProgram(pr);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D);
        for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return gl.getProgramParameter(pr, gl.LINK_STATUS) && gl.getUniformLocation(pr, 't'); };
      cv.addEventListener('webglcontextlost', () => { gone = true; img.style.opacity = ''; });
      frames(m, t => { if (gone || !img.complete || !img.naturalWidth) return; if (!at){ at = start(); if (!at){ gone = true; return; } } fit(cv); gl.viewport(0, 0, cv.width, cv.height); gl.uniform1f(at, t); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); img.style.opacity = 0; },
        () => { const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); });
    },
    'timelaps/04': (go, el, kit) => { const top = STEPS.map(i => kit.L['l' + i][1]), n = STEPS.length, S = .85, T = n * S; go('.sky', i => keys(T, ...STEPS.flatMap(k => { const at = q => tf(`translateY(${((top[(i + q) % n] - top[i]) / kit.W * 100).toFixed(3)}cqw)`); return [[k * S, at(k)], [k * S + .3, at(k), EIO], [(k + 1) * S, at(k + 1)]]; })), T, { w: i => i * .035 - 1 }); },
    'timelaps/05': (go, el, kit, m) => {
      const cv = el.querySelector('canvas'), g = cv.getContext('2d'), X = 268, Y = 240, W = 1936, H = 900, R = 390.8, x0 = 324.63 + R, x1 = x0 + 1041.8, cy = 298.75 + R, A = Math.PI * R, LAP = 2 * (A + 1041.8);
      cv.style.cssText = `left:${pc(X, kit.W)};top:${pc(Y, kit.H)};width:${pc(W, kit.W)};height:${pc(H, kit.H)}`;
      // a point of the oval, s along it from its leftmost point, clockwise, and the direction out of it
      const at = s => { s = ((s + A / 2) % LAP + LAP) % LAP; if (s < A){ const a = Math.PI / 2 + s / R; return [x0 + Math.cos(a) * R, cy + Math.sin(a) * R, Math.cos(a), Math.sin(a)]; } s -= A; if (s < 1041.8) return [x0 + s, cy - R, 0, -1]; s -= 1041.8;
        if (s < A){ const a = -Math.PI / 2 + s / R; return [x1 + Math.cos(a) * R, cy + Math.sin(a) * R, Math.cos(a), Math.sin(a)]; } return [x1 - (s - A), cy + R, 0, 1]; };
      // the colours along it, from the tail to the head, as they run in the drawing
      const C = [[-640, 250, 204, 21], [-60, 252, 200, 62], [20, 254, 194, 105], [78, 253, 193, 140], [140, 193, 203, 170], [200, 93, 222, 213], [262, 34, 200, 247], [330, 20, 192, 255], [430, 90, 208, 247], [560, 220, 232, 237]];
      const tint = s => { let i = 0; while (i < C.length - 2 && s > C[i + 1][0]) i++; const a = C[i], b = C[i + 1], k = Math.max(0, Math.min(1, (s - a[0]) / (b[0] - a[0]))); return `rgb(${[1, 2, 3].map(j => Math.round(a[j] + (b[j] - a[j]) * k))})`; };
      const run = (from, to, wide, col, alpha) => { for (let s = from; s < to; s += 8){ const e = Math.min(to, s + 8), n = [s, (s + e) / 2, e + .7].map(q => at(off + q)); g.beginPath(); n.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); g.lineWidth = wide; g.strokeStyle = typeof col === 'string' ? col : col(s + 4); g.globalAlpha = alpha ? alpha(s) : 1; g.stroke(); } g.globalAlpha = 1; };
      let off = 0; const tail = s => Math.min(1, Math.max(0, (s + 640) / 150));
      frames(m, t => { const k = fit(cv) / W; off = t * 300 % LAP; g.setTransform(k, 0, 0, k, -X * k, -Y * k); g.clearRect(X, Y, W, H);
        g.lineWidth = 51.5; g.strokeStyle = '#dbe8ed'; g.beginPath(); g.moveTo(x0, cy - R); g.lineTo(x1, cy - R); g.arc(x1, cy, R, -Math.PI / 2, Math.PI / 2); g.lineTo(x0, cy + R); g.arc(x0, cy, R, Math.PI / 2, Math.PI * 1.5); g.closePath(); g.stroke();
        run(-640, 0, 49.1, '#fff1c7', tail);
        for (let s = -9; s > -640; s -= 18.2){ const [x, y, nx, ny] = at(off + s), [a, b, mx, my] = at(off + s + 9.1); g.globalAlpha = tail(s); for (const [p, q, c] of [[27, 49.5, '#fbcb1a'], [-49.5, -27, '#fec283']]){ g.fillStyle = c; g.beginPath(); g.moveTo(x + nx * p, y + ny * p); g.lineTo(x + nx * q, y + ny * q); g.lineTo(a + mx * q, b + my * q); g.lineTo(a + mx * p, b + my * p); g.fill(); } } g.globalAlpha = 1;
        run(-640, 0, 11.3, '#fff', tail); run(0, 560, 49.1, tint); });
    },
    'timelaps/12': (go, el, kit, m) => {
      const cards = [...el.querySelectorAll('.card3')], n = cards.length, gap = 18 * TOR.gap, half = kit.H / kit.W * 100 / TOR.em / 2, clamp = (a, b, v) => Math.max(a, Math.min(b, v)); let pos = 0, v = TOR.auto, dir = 1, on = false, held = null;
      const push = d => { if (!d || !on) return; dir = d > 0 ? 1 : -1; v = clamp(-TOR.max, TOR.max, v + d * TOR.scroll / 100); };
      const wheel = e => push(e.deltaY), down = e => { held = [e.clientX, e.clientY]; }, up = () => { held = null; }, move = e => { if (!held) return; const x = e.clientX - held[0], y = e.clientY - held[1]; held = [e.clientX, e.clientY]; push((Math.abs(x) > Math.abs(y) ? x : y) * TOR.drag); };
      const touch = e => { const p = e.touches[0]; if (e.type === 'touchstart' || !held) held = [p.clientX, p.clientY]; else move(p); }, mouse = f => e => e.pointerType === 'touch' || f(e);
      const ev = [['wheel', wheel], ['pointerdown', mouse(down)], ['pointermove', mouse(move)], ['pointerup', mouse(up)], ['pointercancel', mouse(up)], ['touchstart', touch], ['touchmove', touch], ['touchend', up]]; ev.forEach(([k, f]) => addEventListener(k, f, { passive: true, capture: true }));
      frames(m, (t, dt) => { const f = dt * 60; v += (TOR.auto * dir - v) * (1 - (1 - TOR.ease) ** f); pos += v * f;
        cards.forEach((c, i) => { const l = ((i + pos) % n + n) % n, q = l > n / 2 ? l - n : l, a = q * TOR.angle * Math.PI / 180, y = q * gap, u = clamp(0, 1, (half + 18 * TOR.edgeOffset - Math.abs(y)) / (18 * TOR.edgeScale)), s = u < .5 ? 4 * u ** 3 : 1 - (2 - 2 * u) ** 3 / 2, back = (1 - Math.cos(a)) / 2, mid = 1 - Math.min(Math.abs(q) / (n / 2), 1);
          c.style.transform = `translate(-50%,-50%) translate3d(${(Math.sin(a) * TOR.depth).toFixed(3)}em,${y.toFixed(3)}em,${((Math.cos(a) - 1) * TOR.depth).toFixed(3)}em) rotateY(${(q * TOR.angle).toFixed(2)}deg) scale(${s.toFixed(3)})`; c.style.filter = `brightness(${(1 - back * TOR.dark).toFixed(3)}) blur(${(back * TOR.blur).toFixed(3)}em)`; c.style.zIndex = Math.round(mid * 1000); }); },
        () => ev.forEach(([k, f]) => removeEventListener(k, f, { capture: true })));
      const play = m.play; m.play = x => { on = x; play(x); }; m.frame(0, 0);
    },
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
      const N0 = tf('none'), at = (i, q, f, s, o) => go(el.querySelectorAll(`.i${i} ${q}`), f, s, o), line = o => ({ strokeDashoffset: o });
      const twinkle = keys(3.6, [0, N0, EIO], [.7, tf('scale(.3) rotate(45deg)'), EIO], [1.3, tf('scale(1.25) rotate(90deg)'), SOFT], [1.8, tf('rotate(90deg)')], [3.6, tf('rotate(90deg)')]);
      [1, 2, 3, 5, 7].forEach((n, k) => at(n, '.spark', twinkle, 3.6, { w: -k * .7 }));
      at(0, '.ray', keys(4, [0, line(0), EIO], [.6, line(1), EOUT], [1.3, line(0)], [4, line(0)]), 4, { w: i => i * .16 });                                                       // cube: the inner edges pull back and shoot out again
      at(1, '.s,.cap', keys(3.6, [0, { stroke: '#fff' }], [1.2, { stroke: '#fff' }], [1.3, { stroke: '#f9e232' }], [1.42, { stroke: '#fff' }], [1.55, { stroke: '#f9e232' }], [2.5, { stroke: '#f9e232' }, EIO], [2.9, { stroke: '#fff' }], [3.6, { stroke: '#fff' }]), 3.6);   // bulb: flickers on
      at(2, '.star', keys(5, [0, N0, EIO], [1.4, tf('rotate(90deg)')], [2.5, tf('rotate(90deg)'), EIO], [3.9, tf('rotate(180deg)')], [5, tf('rotate(180deg)')]), 5);              // star: quarter turns
      at(3, '.left', [N0, tf('translateX(-4px)'), N0], 3, { e: SOFT }); at(3, '.right', [N0, tf('translateX(4px)'), N0], 3, { e: SOFT });                                         // brain: breathes apart
      at(4, '.cursor', [{ opacity: 1, easing: 'steps(1)' }, { opacity: 0, offset: .5, easing: 'steps(1)' }, { opacity: 1 }], 1); at(4, '.chev', keys(3, [0, N0, EIO], [.35, tf('translateX(6px)'), EIO], [.8, N0], [3, N0]), 3);
      const off = { opacity: 0 }, lit = { opacity: 1 }; at(5, '.step', i => keys(3.8, [0, off], [.2 + i * .4, off], [.35 + i * .4, lit], [.8 + i * .4, lit], [1.2 + i * .4, off], [3.8, off]), 3.8);   // doorway: light climbs the steps
      const hop = [[-52, 9], [-31, -10], [-10, -30], [9, -52]], h = (x, y) => tf(`translate(${x}px,${y}px) scale(.62)`), H = n => h(...hop[n]);                                    // stairs: the sparkle hops up them
      at(6, '.hop', keys(5.2, [0, N0], [.6, N0, EIO], [1.2, H(0), EIO], [1.45, h(-46, -3), EIO], [1.7, H(1)], [1.9, H(1), EIO], [2.15, h(-24, -25), EIO], [2.4, H(2)], [2.6, H(2), EIO], [2.85, h(-2, -46), EIO], [3.1, H(3)], [3.6, H(3), EIO], [4.3, N0], [5.2, N0]), 5.2);
      at(7, '.ball', keys(4, [0, N0, EIO], [.7, tf('translate(5px,5px)'), EIO], [1.4, N0], [4, N0]), 4); at(7, '.tri', keys(4, [0, N0, EIO], [.7, tf('translate(-4px,-4px)'), EIO], [1.4, N0], [4, N0]), 4);
      at(8, '.ltr', keys(3, [0, N0, 'steps(2)'], [.2, tf('translateY(-7px)'), 'steps(2)'], [.45, N0], [3, N0]), 3, { w: i => i * .22 });                                          // shield: the letters jump in pixel steps
      at(9, '.pupil', keys(6, [0, N0, EIO], [.4, tf('translateX(-13px)')], [1.4, tf('translateX(-13px)'), EIO], [1.8, tf('translateX(13px)')], [2.8, tf('translateX(13px)'), EIO], [3.2, N0], [6, N0]), 6);
      at(9, '.eye', keys(6, [0, N0], [3.9, N0, SOFT], [4.02, tf('scaleY(.06)'), SOFT], [4.18, N0], [4.4, N0, SOFT], [4.52, tf('scaleY(.06)'), SOFT], [4.68, N0], [6, N0]), 6);   // eye: looks around, blinks twice
      spin(go, el, 5);                                                                                                                                                             // globe: the meridians turn
      at(11, '.line', keys(4.4, [0, line(1), EIO], [1.3, line(0)], [3.6, line(0), EIO], [4.3, line(-1)], [4.4, line(-1)]), 4.4);                                                  // chart: draws itself
      at(12, '.coin', keys(4, [0, N0, 'ease-in'], [.3, tf('scaleX(0)'), 'ease-out'], [.6, tf('scaleX(-1)'), 'ease-in'], [.9, tf('scaleX(0)'), 'ease-out'], [1.2, N0], [4, N0]), 4);   // trophy: the 1 flips like a coin
      const gold = N0, silver = tf('translate(30px,25px)'), bronze = tf('translate(-30px,50px)'); at(13, '.lift', keys(4.8, [0, gold], [1, gold, EIO], [1.45, silver], [2.2, silver, EIO], [2.75, bronze], [3.5, bronze, EIO], [4.1, gold], [4.8, gold]), 4.8);   // podium: the mark visits every place
      at(14, '.led', i => [1, .15, 1, 1, .15, .15, 1, 1].map((o, k, l) => ({ opacity: l[(k + i * 3) % 8], easing: 'steps(1)' })), 2);
    }
  };
  let paint = (m, kit) => { m.el.innerHTML = SCENES[m.id](kit); if (LIVE[m.id]) LIVE[m.id](mover(m), m.el, kit, m); };                 // the preview page swaps this for one that knows the options (options.js)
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
    return () => { io.disconnect(); seen.disconnect(); document.removeEventListener('visibilitychange', vis); made.forEach(m => { if (m.globe) m.globe.end(); if (m.stop) m.stop(); }); };
  };
