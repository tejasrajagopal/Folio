// Avant: pixels step, beams run, stacks breathe. Timings in ms; positions come from manifest.json.
Live.scenes('avant', {
  // hero: the plate opens, the pixels climb out from its corners, the beams run off the edges, and light keeps travelling along them
  '01'(s){
    s.img('base');
    const dir = ['up', 'right', 'left', 'right', 'down', 'left'], off = { up:'inset(100% 0 0 0)', down:'inset(0 0 100% 0)', left:'inset(0 0 0 100%)', right:'inset(0 100% 0 0)' };
    // each corner: three pixels, and the beams they feed (beam, the pixel it leaves from)
    const px = s.imgs([...Array(12).keys()].map(i => 's' + i)), beams = [];
    const feed = [0, 2, 5, 8, 9, 11];                                      // b0 leaves pixel 0, b1 pixel 2, …
    for (let i = 0; i < 6; i++){ const m = s.t.man['b' + i], d = s.div(m, 'overflow:hidden'); s.img('b' + i, { in: d }); beams.push(d); }
    const plate = s.div([990.5, 619.6, 554.1, 188.7], 'background:#fcfdfd'), logo = s.svg('logo');
    s.from(plate, { clip:'inset(0 50% 0 50%)' }, 100, 1000, { ease: Live.ease.IO });
    s.after(() => { const L = [...logo.q('Group 1362789215').querySelectorAll('path')].sort((a, b) => a.getBBox().x - b.getBBox().x);
      s.from(L, { y: 26, opacity: 0 }, 620, 900, { each: 55 }); });
    [0, 1, 2, 3].forEach(c => { const o = c * 3; [0, 1, 2].forEach(i => s.from(px[o + i], { opacity: 0, scale: .2 }, 900 + i * 110 + c * 40, 420)); });
    beams.forEach((b, i) => { s.from(b, { clip: off[dir[i]] }, 1020 + (feed[i] % 3) * 110, 1300, { ease: Live.ease.IO });
      const v = dir[i] === 'up' || dir[i] === 'down', m = s.t.man['b' + i], len = v ? m[3] : m[2], back = dir[i] === 'up' || dir[i] === 'left';
      const g = s.div(v ? [m[0], m[1] + (back ? len : -260), m[2], 260] : [m[0] + (back ? len : -260), m[1], 260, m[3]], `background:linear-gradient(${v ? 180 : 90}deg,transparent,rgba(190,255,228,.5) ${back ? '30%' : '70%'},transparent);mix-blend-mode:screen`, b);
      const far = (back ? -1 : 1) * (len + 260); s.loop(g, [{ [v ? 'y' : 'x']: 0, ease: Live.ease.SOFT }, { [v ? 'y' : 'x']: far, offset: .42 }, { [v ? 'y' : 'x']: far }], 5200, { at: 2700 + i * 430 }); });
    px.forEach((p, i) => { const c = Math.floor(i / 3); s.loop(p, [{ filter:'brightness(1)' }, { filter:'brightness(1.32)', offset: .05 }, { filter:'brightness(1)', offset: .16 }, { filter:'brightness(1)' }], 5200, { at: 2360 + (i % 3) * 110 + c * 640 }); });
  },
  // the computer: light falls down the column behind it, a scan line passes over its screen
  '02'(s){
    const all = s.div([0, 0, s.w, s.h], 'transform-origin:50% 78%'); s.img('base', { in: all });
    const col = s.div([273, 0, 700, 1222], 'overflow:hidden;mix-blend-mode:soft-light;mask-image:linear-gradient(#000 40%,transparent 95%);-webkit-mask-image:linear-gradient(#000 40%,transparent 95%)', all);
    const beam = s.div([273, -520, 700, 520], 'background:linear-gradient(transparent,rgba(255,255,255,.75) 88%,transparent)', col);
    s.img('pc', { in: all });
    const m = s.t.man.scr, scr = s.div(m, `overflow:hidden;mix-blend-mode:screen;mask:url(${s.url('02-scr.webp')}) 0 0/100% 100%;-webkit-mask:url(${s.url('02-scr.webp')}) 0 0/100% 100%`, all);
    const glow = s.div(m, 'background:radial-gradient(circle at 49% 49%,rgba(70,255,140,.34),transparent 46%)', scr), scan = s.div([m[0], m[1] - 150, m[2], 150], 'background:linear-gradient(transparent,rgba(120,255,180,.26) 92%,rgba(190,255,215,.5) 99%,transparent);rotate:9deg;scale:1.3 1', scr);
    s.from(all, { scale: 1.05 }, 0, 2600);
    s.from(scr, { opacity: 0 }, 0, 10);
    const dark = s.div(m, `background:#021d10;mask:url(${s.url('02-scr.webp')}) 0 0/100% 100%;-webkit-mask:url(${s.url('02-scr.webp')}) 0 0/100% 100%;opacity:0`, all);
    s.once(dark, [{ opacity: .92 }, { opacity: .92, offset: .5 }, { opacity: .35, offset: .56 }, { opacity: .8, offset: .62 }, { opacity: .12, offset: .7 }, { opacity: .3, offset: .76 }, { opacity: 0 }], 0, 1500);
    s.loop(beam, [{ y: 0 }, { y: 1742 }], 4200, { at: 500 });
    s.loop(scan, [{ y: 0 }, { y: 900, offset: .55 }, { y: 900 }], 5200, { at: 1700 });
    s.loop(glow, [{ opacity: 1, ease: Live.ease.SOFT }, { opacity: .1, ease: Live.ease.SOFT }, { opacity: 1 }], 3600, { at: 1500 });
  },
  // the vault: the ring of pixels opens from the mark, the four corner eyes look round
  '03'(s){
    const v = s.svg('all'), F = 'Frame 21472235', G = 'Group 13627892';
    s.after(() => {
      const mark = s.group(v.qs(G + '19', 'Vector')), ring = v.qs(F + '44', F + '45', F + '41', F + '46', F + '48', F + '47', F + '42', F + '43');
      const ways = [[0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1], [1, 0], [1, 1]];
      s.from(v.q('Ellipse 12832'), { scale: .9, opacity: 0 }, 0, 1300);
      s.draw([v.q('Ellipse 12837'), v.q('Ellipse 12834'), v.q('Ellipse 12835'), v.q('Ellipse 12836')], 250, 2000, { each: 90 });
      s.from(mark, { scale: 0 }, 350, 900);
      ring.forEach((r, i) => { const [x, y] = ways[i]; s.from(r, { x: x * 48, y: y * 48, opacity: 0 }, 760 + i * 45, 900);
        s.loop(r, [{ x: 0, y: 0, ease: Live.ease.OUT }, { x: -x * 9, y: -y * 9, offset: .16, ease: Live.ease.SOFT }, { x: 0, y: 0, offset: .42 }, { x: 0, y: 0 }], 4400, { at: 2300 + (i % 2) * 90 }); });
      s.loop(mark, [{ scale: 1, ease: Live.ease.OUT }, { scale: 1.06, offset: .1, ease: Live.ease.SOFT }, { scale: 1, offset: .36 }, { scale: 1 }], 4400, { at: 2240 });
      const eyes = [['Rectangle 161124067', 1190], ['Rectangle 161124067_2', 1190], ['Rectangle 161124067_3', 0], ['Rectangle 161124067_4', 0]];
      s.from([['', ''], ['_2', '_2'], ['_3', '_3'], ['_4', '_4']].map(k => v.q('Group 1362789235' + k[0])), { scale: 0 }, 500, 800, { each: 70 });
      eyes.forEach(([id], i) => { const e = v.q(id), dx = i < 2 ? -21 : 21, dy = i % 2 ? -20 : 20;   // across, down, and home again
        s.loop(e, [{ x: 0, y: 0 }, { x: 0, y: 0, offset: .1, ease: Live.ease.IO }, { x: dx, y: 0, offset: .16 }, { x: dx, y: 0, offset: .36, ease: Live.ease.IO }, { x: dx, y: dy, offset: .42 }, { x: dx, y: dy, offset: .62, ease: Live.ease.IO }, { x: 0, y: 0, offset: .7 }, { x: 0, y: 0 }], 8800, { at: 2600 }); });
    });
  },
  // the box: the picture settles
  '04'(s){ const i = s.img('base', { css: 'transform-origin:44% 60%' }); s.from(i, { scale: 1.08 }, 0, 2800); s.drift(i, { scale: 1.025 }, 16000); },
  // loans: the window opens between its pixel corners, the steps arrive in order and the coins stack up in the vault
  '05'(s){
    s.img('base');
    const bs = s.imgs(['bl0', 'bl1', 'br0', 'br1']); bs.forEach((b, i) => s.from(b, { clip: i < 2 ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)' }, 900, 1200, { ease: Live.ease.IO }));
    s.imgs([0, 1, 2, 3, 4, 5, 6, 7].map(i => 's' + i)).forEach((p, i) => s.from(p, { opacity: 0, scale: .2 }, 640 + (i % 2) * 130 + (i >> 1) * 30, 420));
    const m = s.t.man.win, w = s.div(m); s.img('win', { in: w });
    s.from(w, { clip: 'inset(0 0 100% 0)' }, 100, 1300, { ease: Live.ease.IO });
    const st = s.imgs(['st0', 'st1', 'st2'], { in: w }); s.from(st, { y: 46, opacity: 0 }, 1000, 1000, { each: 130 });
    const ring = s.svg('ring', w);
    const coins = s.imgs(['c0', 'c1', 'c2', 'c3', 'c4'], { in: w });
    coins.forEach((c, i) => { s.from(c, { y: -240 - i * 24, opacity: 0, rot: i % 2 ? -14 : 12 }, 1150 + i * 150, 1150, { ease: 'cubic-bezier(.3,1.12,.5,1)' }); s.drift(c, { y: -(3 + i * 4), rot: [0, .6, -1, 1.4, -1.6][i] }, 5200, { at: 3000 }); });
    s.after(() => { const F = 'Frame 21472235', R = [F + '44', F + '45', F + '41', F + '46', F + '48', F + '47', F + '42', F + '43'].map(ring.q);
      s.from(R, { opacity: 0 }, 1100, 500, { each: 60 }); s.loop(R, [{ opacity: 1 }, { opacity: .35, offset: .08 }, { opacity: 1, offset: .26 }, { opacity: 1 }], 3200, { at: 2800, each: 90 }); });
    // a highlight walks through the three steps
    [0, 1, 2].forEach(i => { const b = s.t.man['st' + i], h = s.div([b[0], b[1], b[2], b[3]], 'box-shadow:inset 0 0 0 3px #007d5d;opacity:0', w); s.loop(h, [{ opacity: 0 }, { opacity: 1, offset: .04 }, { opacity: 1, offset: .24 }, { opacity: 0, offset: .3 }, { opacity: 0 }], 9000, { at: 3200 + i * 2700 }); });
  },
  // the lounge: the ceiling light comes on
  '06'(s){
    const all = s.div([0, 0, s.w, s.h], 'transform-origin:50% 30%'); s.img('base', { in: all }); s.from(all, { scale: 1.07 }, 0, 3000);
    const off = s.div([0, 0, s.w, s.h], 'background:#010f0a;opacity:0', all);
    s.once(off, [{ opacity: .9 }, { opacity: .9, offset: .16 }, { opacity: .45, offset: .19 }, { opacity: .86, offset: .23 }, { opacity: .4, offset: .3 }, { opacity: .7, offset: .33, ease: Live.ease.OUT }, { opacity: 0 }], 0, 2600);
    const glow = s.div([-60, -40, 1366, 760], 'background:radial-gradient(ellipse 46% 40% at 50% 40%,rgba(214,255,236,.32),transparent);mix-blend-mode:screen;opacity:0', all);
    s.loop(glow, [{ opacity: 0, ease: Live.ease.SOFT }, { opacity: 1, ease: Live.ease.SOFT }, { opacity: 0 }], 6400, { at: 2600 });
  },
  // borrow: the card opens, the figures land row by row, the amount types itself in
  '07'(s){
    s.img('base'); const c = s.div(s.t.man.card, 'overflow:hidden'); s.img('card', { in: c });
    s.from(c, { clip: 'inset(50% 0 50% 0)' }, 100, 1200, { ease: Live.ease.IO });
    s.imgs([0, 1, 2, 3, 4, 5, 6, 7].map(i => 's' + i)).forEach((p, i) => { s.from(p, { opacity: 0, scale: .2 }, 820 + (i > 3 ? 130 : 0) + (i % 4) * 30, 420); s.loop(p, [{ opacity: 1 }, { opacity: .55, offset: .06 }, { opacity: 1, offset: .2 }, { opacity: 1 }], 4600, { at: 2900 + (i > 3 ? 130 : 0) }); });
    const rows = s.imgs(['r0', 'r1', 'r2'], { in: c }), sl = s.svg('sl', c); rows.push(sl, ...s.imgs(['r3', 'r4', 'r5', 'r6', 'r7', 'bt'], { in: c }));
    s.from(rows, { y: 26, opacity: 0 }, 640, 900, { each: 60 });
    const amt = s.svg('amt', c);
    s.after(() => {
      const [num, pct] = amt.q('0.375 (20%)').children, caret = amt.q('Line 32');
      s.from(s.glyphs(num), { opacity: 0 }, 1500, 1, { each: 120, ease: 'linear' }); s.from(pct, { opacity: 0 }, 2250, 400);
      s.loop(caret, [{ opacity: 1 }, { opacity: 1, offset: .5 }, { opacity: 0, offset: .501 }, { opacity: 0 }], 1100, { at: 2400 });
      s.draw(sl.q('Line 33'), 1200, 1300); const dots = [...sl.q('Frame 2147223521').children]; s.from(dots, { scale: 0 }, 1250, 500, { each: 170 });
      s.loop(dots, [{ scale: 1 }, { scale: 1.7, offset: .05 }, { scale: 1, offset: .2 }, { scale: 1 }], 4600, { at: 3000, each: 170 });
    });
    const b = s.t.man.bt, clip = s.div(b, 'overflow:hidden', c), sheen = s.div([b[0] - 260, b[1], 220, b[3]], 'background:linear-gradient(100deg,transparent,rgba(255,255,255,.22),transparent)', clip);
    s.loop(sheen, [{ x: 0, ease: Live.ease.IO }, { x: b[2] + 300, offset: .26 }, { x: b[2] + 300 }], 4600, { at: 3600 });
  },
  // marketplace: the page slides up and fills in
  '08'(s){
    s.img('base'); const [x, y, w, h] = [452, 204, 1637, 1224], win = s.div([x, y, w, h], 'overflow:hidden;background:#fff');
    s.from(win, { y: 330, opacity: 0 }, 100, 1500);
    // the page arrives in bands: notice, asset, tabs, details
    const bands = [[296, 110], [406, 344], [750, 100], [850, 260], [1110, 318]]; bands.forEach(([t, hh], i) => { const d = s.div([x, t, w, hh], 'overflow:hidden', win); s.img('page', { in: d }); s.from(d, { y: 54, opacity: 0 }, 620 + i * 110, 1100); });
    const inv = s.img('inv', { in: win }); s.from(inv, { x: 60, opacity: 0 }, 1100, 1200);
    const head = s.img('head', { in: win });
    const b = [1579, 1104, 437, 61], clip = s.div(b, 'overflow:hidden', win), sheen = s.div([b[0] - 200, b[1], 160, b[3]], 'background:linear-gradient(100deg,transparent,rgba(255,255,255,.28),transparent)', clip);
    s.loop(sheen, [{ x: 0, ease: Live.ease.IO }, { x: b[2] + 240, offset: .24 }, { x: b[2] + 240 }], 4800, { at: 2600 });
    // the reader moves along the tabs and back
    const tab = s.div([526, 825, 89, 3], 'background:#007250;transform-origin:0 50%', win), hide = s.div([520, 823, 100, 8], 'background:#fff', win); win.insertBefore(hide, tab); s.from([tab, hide], { opacity: 0 }, 900, 500);
    s.loop(tab, [[0, 1], [152, 1.39], [338, 1.34], [521, .91], [667, 1.08], [0, 1]].flatMap(([tx, k], i) => [{ x: tx, sx: k, sy: 1, offset: Math.min(1, i * .18 + (i ? .06 : 0)), ease: 'linear' }, { x: tx, sx: k, sy: 1, offset: Math.min(1, i * .18 + .18), ease: Live.ease.IO }]).slice(0, 11), 11000, { at: 2800 });
  },
  // the poster: opens, the name rises, the emblem hovers and light walks down the blocks
  '09'(s){
    s.img('base'); const bar = s.img('bar'), c = s.div(s.t.man.card, 'overflow:hidden'); s.img('card', { in: c });
    s.from(c, { clip: 'inset(100% 0 0 0)' }, 100, 1500, { ease: Live.ease.IO }); s.from(bar, { clip: 'inset(0 100% 0 0)' }, 0, 1000, { ease: Live.ease.IO });
    const logo = s.svg('logo', c), tag = s.img('tag', { in: c }), tops = s.svg('tops', c), glow = s.div([424, 720, 400, 360], 'background:radial-gradient(closest-side,rgba(180,255,220,.38),transparent);mix-blend-mode:screen;opacity:0', c), em = s.img('em', { in: c });
    s.from(tag, { clip: 'inset(0 100% 0 0)' }, 1700, 1100, { ease: Live.ease.IO });
    s.from(em, { y: -120, opacity: 0 }, 1300, 1300); s.drift(em, { y: -16 }, 4800, { at: 2600 });
    s.loop(glow, [{ opacity: 0, ease: Live.ease.SOFT }, { opacity: 1, ease: Live.ease.SOFT }, { opacity: 0 }], 4800, { at: 2600 });
    s.after(() => { const L = [...logo.q('Group 1362789241').querySelectorAll('path')].sort((a, b) => a.getBBox().x - b.getBBox().x); s.from(L, { y: 60, opacity: 0 }, 900, 1100, { each: 60 });
      const T = [4, 5, 6, 7, 8, 9, 10, 11].map(i => tops.q('top-rect_' + i).firstElementChild), when = [0, 260, 260, 520, 620, 860, 620, 860];
      T.forEach((t, i) => { t.setAttribute('fill', '#c9ffe4'); t.style.opacity = 0; t.style.mixBlendMode = 'soft-light'; s.loop(t, [{ opacity: 0, ease: Live.ease.OUT }, { opacity: .75, offset: .08, ease: Live.ease.SOFT }, { opacity: 0, offset: .34 }, { opacity: 0 }], 4800, { at: 2500 + when[i] }); }); });
  },
  // three cards: the stacks come apart a little and close again
  '10'(s){
    s.img('base'); const cs = [0, 1, 2].map(i => { const d = s.div(s.t.man['k' + i], 'overflow:hidden'); s.img('k' + i, { in: d }); s.from(d, { clip: 'inset(100% 0 0 0)' }, 100 + i * 160, 1200, { ease: Live.ease.IO }); return d; });
    const book = s.svg('book', cs[0]), stack = s.svg('stack', cs[1]), em = s.svg('em', cs[2]);
    s.after(() => {
      const B = ['extrude-group', 'extrude-group_2', 'extrude-group_3'].map(book.q);
      s.from(book, { opacity: 0, y: 40 }, 800, 1000);
      B.forEach((b, i) => { const k = 1 - i; s.loop(b, [{ x: 0, y: 0, ease: Live.ease.IO }, { x: -15 * k, y: -8.5 * k, offset: .28 }, { x: -15 * k, y: -8.5 * k, offset: .5, ease: Live.ease.IO }, { x: 0, y: 0, offset: .78 }, { x: 0, y: 0 }], 5200, { at: 2000 }); });
      const S = [4, 5, 6, 7, 8].map(i => stack.q('side-faces_' + i)), top = stack.q('Frame 2147225343');
      s.from(stack, { opacity: 0, y: 40 }, 960, 1000);
      [...S, top].forEach((e, i) => { const y = 18 - i * 7.5 - (i === 5 ? -7.5 : 0); s.loop(e, [{ y: 0, ease: Live.ease.IO }, { y, offset: .28 }, { y, offset: .5, ease: Live.ease.IO }, { y: 0, offset: .78 }, { y: 0 }], 5200, { at: 2350 }); });
      const E = em.q('Group 1362789253_2'); s.from(E, { opacity: 0, y: -46 }, 1150, 1000); s.drift(E, { y: -13 }, 5200, { at: 2700 });
    });
  },
  // the sign-off: the vault's outline is drawn, the line reads in order
  '12'(s){
    const v = s.svg('all');
    s.after(() => {
      const G = 'Rectangle 161124', step = ['257_2', '258_2', '259_2', '257', '258', '259'].map(i => v.q(G + i)), word = ['the', 'place', 'for', 'real', 'world', 'assets'].map(v.q);
      s.draw([v.q('Ellipse 12858'), v.q(G + '256')], 100, 2400, { each: 200 }); s.from(v.q('Group 1362789248'), { opacity: 0, scale: .94 }, 300, 1800);
      const L = [...v.q('Group 1362789241').querySelectorAll('path')].sort((a, b) => a.getBBox().x - b.getBBox().x); s.from(L, { y: 44, opacity: 0 }, 500, 1100, { each: 55 });
      s.from(v.q('Avant is a pioneering platform that revolutionizes the way you invest.'), { opacity: 0 }, 1300, 900);
      const chain = [...v.q('Frame 2147223564').children]; s.from(chain, { opacity: 0, x: -12 }, 1300, 500, { each: 30 }); s.from([v.q('Vector 1'), v.q('Frame 2147223567')], { opacity: 0 }, 1900, 500);
      step.forEach((e, i) => { const at = 1000 + i * 170, up = i < 3 ? 1 : -1; s.from(e, { y: 40 * up, opacity: 0 }, at, 900); s.from(word[i], { y: 24 * up, opacity: 0 }, at + 120, 900);
        s.loop([e, word[i]], [{ y: 0, ease: Live.ease.IO }, { y: -16 * up, offset: .1, ease: Live.ease.IO }, { y: 0, offset: .22 }, { y: 0 }], 5200, { at: 3200 + (i % 3) * 170 }); });
      s.loop(chain, [{ y: 0, ease: Live.ease.SOFT }, { y: -7, offset: .06, ease: Live.ease.SOFT }, { y: 0, offset: .14 }, { y: 0 }], 5200, { at: 3500, each: 42 });
    });
  }
});
