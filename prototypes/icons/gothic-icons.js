/* The gothic set, for the engine in pixel-icons.js (load that first).
   Same five jobs as the plain set: rose window (circle), door (square), sol (sun), luna (moon), candle (flame).
   Five more: skull, dagger, spider, hourglass, raven. */
(() => {
  const P = typeof module === 'object' && typeof document === 'undefined' ? require('./pixel-icons.js') : self.PixelIcons;
  const { clamp, mix, ease } = P, abs = Math.abs, sin = Math.sin, hyp = Math.hypot;
  // drawings: # ink · o half · : a quarter · anything else paper
  const TONE = { '#': 1, o: .5, ':': .2 };
  const at = (art, c, r) => { const l = art[r]; return l ? TONE[l[c]] || 0 : 0; };

  const BAT = [['##...##', '#######', '.#####.', '..#.#..'], ['..#.#..', '.#####.', '#######', '#.#.#.#']];

  const SKULL = [
    '................',
    '....########....',
    '...######.###...',
    '..######.#####..',
    '..#######.####..',
    '..#...####...#..',
    '..#...####...#..',
    '..#...####...#..',
    '..###..##..###..',
    '...####..####...',
    '....########....',
    '....#.#..#.#....'];
  const JAW = ['....#.#..#.#....', '....########....', '.....######.....'];

  const DAGGER = [
    '................',
    '.......##.......',
    '......#..#......',
    '.......##.......',
    '.......##.......',
    '..#..######..#..',
    '..############..',
    '......#.##......',
    '......#.##......',
    '......#.##......',
    '......#.##......',
    '......#.##......',
    '......####......',
    '.......##.......'];

  const SPIDER = [
    '...#........#...',
    '..#..#....#..#..',
    '..#...#..#...#..',
    '...##.####.##...',
    '.....######.....',
    '...##.####.##...',
    '..#..######..#..',
    '..#.###..###.#..',
    '.#..####.###..#.',
    '.#...######...#.',
    '......####......'];

  const RAVEN = [
    '................',
    '.....####.......',
    '....######......',
    '..###.#####.....',
    '.##########.....',
    '....########....',
    '....####oo###...',
    '....###oooo###..',
    '.....###oooo##..',
    '.....####ooo###.',
    '......########o.',
    '.......###..###o',
    '.......#.#....##',
    '.......#.#......',
    '################',
    '..##....###..#..'];
  const CAW = ['................', '..#..####.......', '..########......', '....#.#####.....', '..#########.....', '.##.########....'];

  P.add({
    // the circle is a rose window: shadow passes round its eight petals, and the eye opens and shuts
    rose: { ink(x, y, s){
      const ax = abs(x), ay = abs(y), lo = Math.min(ax, ay), hi = Math.max(ax, ay), r = hyp(x, y);
      if (r > 7.5) return 0;
      const turn = Math.floor(s.t * 3.6), on = s.p > .15;
      if (r > 6.5) return 1;                                                 // the stone ring
      if (r < 1) return on && turn % 4 > 1 ? 0 : 1;                          // the eye
      if (r < 1.9) return 0;
      if (r < 3 || lo === 1.5 && hi < 5 || lo === 2.5 && hi === 5.5) return 1;   // tracery
      const petal = Math.round(Math.atan2(y, x) / Math.PI * 4) + 8;
      return on ? [.85, .45, 0, 0][(petal - turn % 4 + 4) % 4] : 0;          // two petals in shadow, each with a fading tail
    }},

    // the square is a door: it opens, and something inside looks back
    door: { ink(x, y, s){
      const cy = y + 7.5, ax = abs(x), hw = [0, 1, 2, 3, 4, 5, 5, 6, 6, 6, 6, 6, 6, 6, 6, 0];
      if (cy === 14) return ax < 7 ? 1 : 0;                                  // the step
      if (ax >= hw[cy]) return 0;
      if (ax >= hw[cy] - 1 || ax >= hw[cy - 1]) return 1;                    // the stone arch
      const o = s.p < .06 ? 0 : 3.9 * s.p;
      if (ax < o){                                                          // the dark, and its eyes
        const blink = sin(s.t * 2.1) > .93 || s.t < .5, look = sin(s.t * 1.3) > .5 ? 1 : 0;
        const e = abs(x - look);
        return s.p > .7 && !blink && (cy === 8 && e === 2.5 || cy === 9 && e === 1.5) ? 0 : 1;
      }
      if (o === 0 && ax < 1) return 1;                                       // where the leaves meet
      if (cy === 7 || cy === 11) return ax > Math.max(o + 1, 2) ? 1 : 0;     // iron hinges
      return o === 0 && cy === 9 && ax === 1.5 ? 1 : 0;                      // the rings
    }},

    // the sun has a face, and its rays go round like a wheel
    sol: { ink(x, y, s){
      const ax = abs(x), ay = abs(y), r = hyp(x, y), lo = Math.min(ax, ay), hi = Math.max(ax, ay);
      if (r < 5.2){
        if (r > 4.2) return 1;
        const live = s.p > .3, shut = live && sin(s.t * 2.6) > .84, look = live ? Math.round(sin(s.t * 1.7) * .8) : 0;
        const ex = abs(x - look);
        if (ex === 1.5 && (y === -.5 || y === -1.5 && !shut) || shut && y === -.5 && ex === 2.5) return 1;
        if (y === -2.5 && (ax === 2.5 || ax === 1.5 && live)) return 1;      // the brow, which knits
        return y === 2.5 && ax < 2 || y === .5 && x === .5 ? 1 : 0;
      }
      return s.p > .2 && Math.floor(s.t * 3.5) % 2 ? (lo === 2.5 && hi > 5 && hi < 7 ? 1 : 0)
        : lo < 1 && hi < 7 || lo === 1.5 && hi === 5.5 || lo === hi && hi < 6 ? 1 : 0;
    }},

    // a bat rests in the crescent; it goes once round the sky while the moon fills
    luna: { shot: 2.6, live: true, ink(x, y, s){
      const r = hyp(x + .5, y - .5), k = s.p, off = mix(3, 9.4, k);
      let moon = r > 6.9 ? 0 : hyp(x + .5 - off, y - .5 + off) - 6.4 > 0 ? 1 : 0;
      const hole = (a, b, q) => hyp(x - a, y - b) < q;
      if (moon && k > .3 && (hole(-3.5, 2.5, 1.3) || hole(1.5, 4.5, .8) || hole(-3.5, -3, .8))) moon = .25;
      let bx = 3 + ease(s.k) * 24; if (bx > 12) bx -= 24;                    // out on the right, back in from the left
      const flap = BAT[k > .05 || s.k ? Math.floor(s.t * 7) % 2 : 0];
      const c = Math.round(x + 7.5 - (bx + 7.5 - 3)), row = Math.round(y + 7.5 - (3 + sin(s.k * Math.PI * 4) * 1.6 + k * 2));
      return at(flap, c, row) ? (moon ? 0 : 1) : moon;                       // ink on sky, paper on the moon
    }},

    // the flame is a candle: it gutters, glows, and a drop of wax runs down
    candle: { mirror: 'x', ink(x, y, s){
      const cy = y + 7.5, ax = abs(x), p = s.p, t = s.t;
      if (cy > 13) return cy === 14 && ax < 4 ? 1 : 0;
      if (cy === 13) return ax < 6 ? 1 : 0;                                  // the dish, and its ring
      if (x > 3 && cy > 9) return cy === 10 ? (x === 4.5 || x === 5.5 ? 1 : 0) : x === 6.5 || cy === 11 && x === 3.5 ? 1 : 0;
      if (cy >= 8){
        if (ax > 3) return 0;
        if (cy === 8 || ax === 2.5) return 1;
        const run = p > .05 ? 8.5 + (t * 2.4) % 5 : 10;                      // a drop of wax
        return x === -.5 && cy <= run || x === 1.5 && cy === 9 ? 1 : 0;
      }
      if (cy === 7) return x === -.5 ? 1 : 0;                                // the wick
      const sway = p * 1.5 * sin(t * 6.5 - cy * .7) * (6 - cy) / 6, fx = x - sway;
      const w = [0, .6, .6, 1.6, 2.6, 2.6, 1.6][Math.round(cy + p * .7 * (sin(t * 8) + .3) * (6 - cy) / 6)] || 0;
      if (abs(fx) < w) return (cy === 5 || cy === 4) && abs(fx) < .9 ? 0 : 1;
      const r = hyp(x, cy - 3.5);
      return r > 3.3 && r < 6.4 && cy > 0 ? p * .34 * Math.max(0, Math.cos((r - t * 2.6) * 1.6)) : 0;
    }},

    // the skull: its jaw chatters, and there's a light far back in the sockets
    skull: { ink(x, y, s){
      const cx = x + 7.5, cy = y + 7.5, on = s.p > .15, t = s.t;
      const drop = on && sin(t * 13) > 0 && sin(t * 2.4) > -.35 ? 1 : 0;
      if (cy > 11){ const v = at(JAW, cx, cy - 12 - drop); return v; }
      if (on && s.p > .5 && cy === 6){
        const g = 4 + Math.round(sin(t * 1.9));
        if (cx === g || cx === g + 7) return 1;
      }
      return at(SKULL, cx, cy);
    }},

    // the dagger: a glint runs down the blade, and the point drips
    dagger: { ink(x, y, s){
      const cx = x + 7.5, cy = y + 7.5, q = (s.t * .75) % 1, on = s.p > .2;
      const v = at(DAGGER, cx, cy);
      if (on && cy > 6 && cy < 14 && v){ const g = 5 + q * 15 - (cx - 7.5) * .8; if (abs(cy - g) < 1.1) return 0; }
      if (on && cx === 7){
        const f = (s.t * .75 + .45) % 1, d = f < .5 ? 14 : 14 + (f - .5) * 6;   // it hangs, then falls
        if (f > .2 && cy === Math.round(d)) return 1;
      }
      return v;
    }},

    // the spider lets itself down its thread and climbs back, feeling about with its legs
    spider: { ink(x, y, s){
      const cx = x + 7.5, cy = y + 7.5, p = s.p;
      const dy = 3 + Math.round(-2.4 * p * sin(s.t * 2.2));
      const leg = abs(x) > 3 && p > .15 ? Math.round(sin(s.t * 6 + (x > 0 ? 2 : 0) + (cy - dy > 4 ? 3 : 0)) * .6) : 0;
      if (cy < dy + 3 && cx === 7) return 1;                                 // the thread
      return at(SPIDER, cx, cy - dy + leg);
    }},

    // the hourglass: the sand runs out, the glass turns over, and it's full again
    hourglass: { shot: 3.4, mirror: true, ink(x0, y0, s){
      const run = clamp(s.k / .74), a = ease(clamp((s.k - .74) / .26)) * Math.PI, c = Math.cos(a), n = sin(a);
      const snap = v => Math.round(v - .5) + .5, x = a ? snap(x0 * c + y0 * n) : x0, y = a ? snap(y0 * c - x0 * n) : y0;
      const ax = abs(x), ay = abs(y);
      if (ay > 7) return 0;
      if (ay > 6) return ax < 6 ? 1 : 0;
      const w = [1, 1, 2, 3, 4, 4][ay - .5];
      if (ax > w + 1) return 0;
      if (ax > w) return 1;
      if (y < 0) return ay < 5 * (1 - run) + .4 + (run ? ax * .3 : 0) - (run ? .4 : 0) ? .85 : 0;
      if (run > 0 && run < 1 && ax === .5 && x < 0) return Math.floor(y + s.t * 14) % 3 ? 1 : 0;   // the stream
      return y > 5.9 - 5.2 * run + ax * .5 * (1 - run) ? .85 : 0;
    }},

    // the raven croaks, and loses a feather
    raven: { ink(x, y, s){
      const cx = x + 7.5, cy = y + 7.5, on = s.p > .2, t = s.t;
      const caw = on && sin(t * 9) > 0 && sin(t * 2.2) > -.2;
      const v = caw && cy < 6 ? at(CAW, cx, cy) : at(RAVEN, cx, cy);
      if (v) return v;
      const q = (t * .42 + .1) % 1, fx = 2 + Math.round(sin(t * 3) * 1.4), fy = 6 + Math.floor(q * 8);
      return on && cy < 14 && (cy === fy && (cx === fx || cx === fx + 1)) ? 1 : 0;
    }}
  });
  if (typeof document === 'undefined') module.exports = P;
})();
