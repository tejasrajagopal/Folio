/* Pixel icons: ball, box, sun, moon, flame.
   Each icon is a 16 × 16 dot matrix inside the original 18 × 18 frame. A small function per icon says how much ink each
   cell wants (0…1); an ordered 4 × 4 dither turns that into on/off dots. The picture is worked out 14 times a second, so
   it steps like pixels, and every dot grows or shrinks into place in between, so it doesn't flicker.
   Markup: any <g data-pixel-icon="moon"> (or an 18 × 18 <svg>) inside an <svg>. Colours: currentColor for the ink,
   --icon-paper for the fill. Nothing runs while nobody is hovering. */
(() => {
  const N = 16, FPS = 14, NS = 'http://www.w3.org/2000/svg';
  const BAYER = [0,8,2,10, 12,4,14,6, 3,11,1,9, 15,7,13,5].map(v => (v + .5) / 16);
  const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
  const mix = (a, b, k) => a + (b - a) * k;
  const ease = k => k < .5 ? 4*k*k*k : 1 - Math.pow(-2*k + 2, 3) / 2;
  const TAU = Math.PI * 2;

  // s.p  0…1 how "on" the hover is (eased both ways)   s.k  0…1 progress of a one-off move (shot = its length; live = keep going after it)   s.t  seconds since it began
  // x, y are measured from the middle of the frame, −7.5 … 7.5
  const ICONS = {
    // the circle is a ball: its light goes once round it
    ball: { shot: 1.5, ink(x, y, s){
      const R = 6.1, r = Math.hypot(x, y);
      if (r > R) return 0;
      if (r > 5.2) return 1;
      const a = -Math.PI * .75 + ease(s.k) * TAU, z = Math.sqrt(R*R - r*r) / R;
      const lit = x/R * Math.cos(a) * .74 + y/R * Math.sin(a) * .74 + z * .67;
      return clamp(1.22 - lit * 1.28);
    }},
    // the square is a box: a quarter turn brings the next side round, and it's a square again
    box: { shot: 1.1, ink(x, y, s){
      const h = 5, a = ease(s.k) * Math.PI / 2, c = Math.cos(a), n = Math.sin(a), D = 17;
      const persp = z => D / (D + z + h);
      const sl = persp(-h*(c - n)), sn = persp(-h*(c + n)), sr = persp(h*(c - n));
      const xn = h*(c - n)*sn, xl = Math.min(xn, -h*(c + n)*sl), xr = Math.max(xn, h*(c + n)*sr);   // a side facing away has no width
      if (x < xl || x > xr) return 0;
      const front = x < xn, u = front ? (x - xl) / (xn - xl) : (x - xn) / (xr - xn);
      const hh = h * (front ? mix(sl, sn, u) : mix(sn, sr, u));
      if (Math.abs(y) > hh) return 0;
      if (Math.abs(y) > hh - 1 || x - xl < 1 || xr - x < 1) return 1;
      if (xn - xl > 2 && xr - xn > 2 && Math.abs(x - xn) <= .5) return 1;
      const w = front ? (xn - xl) : (xr - xn), g = ((u - .5) * w + y) / 10;
      return clamp((front ? mix(.52, 1, n) : mix(.08, .52, n)) + g * .85);
    }},
    // the sun sends rings of heat out through its rays, which take turns to reach
    sun: { mirror: true, ink(x, y, s){
      const ax = Math.abs(x), ay = Math.abs(y), r = Math.hypot(x, y), w = Math.sin(s.t * 5.2) * s.p;
      if (r < 3.7) return r > 1.7 + w * .9 ? 1 : .3;
      const o = w > .35 ? 1 : 0, d = w < -.35 ? 1 : 0;
      if (Math.min(ax, ay) < 1 && Math.max(ax, ay) > 5 + o && Math.max(ax, ay) < 7) return 1;
      if (ax === ay && ax > 4 && ax < 6 + d) return 1;
      return r > 4.4 && Math.max(ax, ay) < 7 ? s.p * .34 * Math.max(0, Math.cos((r - s.t * 4.5) * 1.25)) : 0;
    }},
    // the moon keeps its unlit side as faint dots, and waxes to full, craters and all, while you stay
    moon: { ink(x, y, s){
      const mx = -.5, my = .5, r = Math.hypot(x - mx, y - my), k = s.p;
      const star = (sx, sy, ph) => {
        const d = Math.abs(x - sx) + Math.abs(y - sy), tw = Math.sin(s.t * 4 + ph);
        return d === 0 ? (k < .1 || tw > -.6) : d === 1 && k > .3 && tw > .55;
      };
      if (star(6.5, -5.5, 0) || (k > .3 && star(-6.5, -5.5, 2.4)) || (k > .3 && star(6.5, 6.5, 4.2))) return 1;
      if (r > 6.1) return 0;
      const off = mix(3, 9.2, k), b = Math.hypot(x - mx - off, y - my + off) - 5.4;
      if (b < 0) return .1;
      const hole = (hx, hy, hr) => Math.hypot(x - mx - hx, y - my - hy) < hr;
      if (hole(2, -2.5, 1.5) || hole(-2.5, 1.5, 1.1) || hole(2, 3, .6) || hole(-1, -3, .6)) return .1;
      return b < 1 ? mix(1, .72, clamp(k * 4)) : 1;
    }},
    // the flame leans and licks from the tip down, and throws an ember now and then
    flame: { ink(x, y, s){
      const cx = x + 7.5, cy = y + 7.5, p = s.p, t = s.t;
      if (p > .25) for (let i = 0; i < 3; i++){
        const q = (t * .85 + i * .37) % 1, ex = [5, 10, 3][i] + Math.round(Math.sin(t * 5 + i * 2) * .8), ey = Math.round(mix(5, -1, q));
        if (cx === ex && cy === ey && q < .92) return 1;
      }
      const row = 14 - (14 - cy) * (1 - p * .09 * (Math.sin(t * 8.5) + .4));
      const lean = p * 1.7 * Math.pow(clamp((13 - cy) / 12), 1.25) * Math.sin(t * 7 - cy * .62);
      const line = FLAME[Math.round(row)];
      if (!line || line[Math.round(cx - lean)] !== '#') return 0;
      const beat = p * .5 * Math.sin(t * 9);
      const up = clamp((12 - cy) / (4.6 + beat * 2)), wide = cy > 12 ? 1.6 : 2.7 * (1 - up);   // a teardrop, hollow at its heart
      return cy > 13 || Math.abs(cx - 7.5 - lean * .5) > wide ? 1 : clamp((up - .4) * .4);
    }}
  };
  const FLAME = [
    '................',
    '.......#........',
    '.......##.......',
    '.......###......',
    '......#####.....',
    '...#..######....',
    '..##.########...',
    '..###########...',
    '..############..',
    '..############..',
    '..############..',
    '..############..',
    '...##########...',
    '....########....',
    '.....######.....',
    '................'];

  const target = (icon, s, out) => {
    const fold = v => icon.mirror && v > 7 ? 15 - v : v, foldY = v => icon.mirror === 'x' ? v : fold(v);   // mirrored dither: the sun shimmers the same on all four sides
    for (let j = 0, i = 0; j < N; j++) for (let k = 0; k < N; k++, i++)
      out[i] = icon.ink(k - 7.5, j - 7.5, s) > BAYER[(foldY(j) & 3) * 4 + (fold(k) & 3)] ? 1 : 0;
    return out;
  };
  const REST = () => ({ p: 0, k: 0, t: 0 });
  const n2 = v => +v.toFixed(3);
  // one dot of size d in cell i (the matrix starts 1 unit in, inside the frame's line)
  const dot = (i, d, round, nudge = 0) => {
    const x = n2(1.5 + i % N + nudge), y = n2(1.5 + (i / N | 0) + nudge), q = d / 2;
    return round ? `M${n2(x - q)} ${y}a${n2(q)} ${n2(q)} 0 1 0 ${n2(d)} 0a${n2(q)} ${n2(q)} 0 1 0 ${n2(-d)} 0z`
                 : `M${n2(x - q)} ${n2(y - q)}h${n2(d)}v${n2(d)}h${n2(-d)}z`;
  };
  // the still picture as one path, for files that have to work without the script
  const still = name => { const v = target(ICONS[name], REST(), []); return v.map((on, i) => on ? dot(i, 1) : '').join(''); };

  const all = new Set();
  let raf = 0, last = 0, alwaysOn = false, round = false;
  const calm = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };

  class Icon {
    constructor(g){
      this.g = g; this.def = ICONS[g.dataset.pixelIcon]; this.s = REST(); this.on = false; this.shot = false; this.clock = 0;
      this.want = target(this.def, this.s, new Uint8Array(N * N)); this.now = Float32Array.from(this.want);
      const el = (sel, tag, at) => {
        let e = g.querySelector(sel);
        if (!e){ e = g.appendChild(document.createElementNS(NS, tag)); for (const k in at) e.setAttribute(k, at[k]); }
        return e;
      };
      el('rect', 'rect', { x: .5, y: .5, width: 17, height: 17, stroke: 'currentColor', style: 'fill:var(--icon-paper,#fff)' });
      this.ink = el('.ink', 'path', { class: 'ink', fill: 'currentColor' });
      this.grid = g.querySelector('.grid') || document.createElementNS(NS, 'path');
      this.grid.setAttribute('class', 'grid'); this.grid.setAttribute('fill', 'currentColor'); this.grid.setAttribute('opacity', '.2');
      g.insertBefore(this.grid, this.ink);
      const hit = g.closest('button,a,[data-pixel-icon-hit]') || g;
      hit.addEventListener('pointerenter', () => this.set(true));
      hit.addEventListener('pointerleave', () => this.set(false));
      hit.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) this.set(true); });
      hit.addEventListener('focusout', () => this.set(false));
      this.fit();
    }
    set(on){
      if (calm.matches) on = false;
      if (on === this.on) return;
      this.on = on;
      if (on && this.def.shot && !this.shot){ this.shot = true; this.s.k = 0; }
      if (on && this.s.p < .01) this.s.t = 0;
      wake();
    }
    // small on screen: solid pixels, no empty grid. Large: gaps open up and the unlit dots show
    fit(){
      const m = this.g.getScreenCTM && this.g.getScreenCTM();
      const px = (m ? Math.hypot(m.a, m.b) : 1) * (self.devicePixelRatio || 1), open = px >= 4;   // a cell, in the screen's own pixels
      const gap = open ? Math.max(1, Math.round(px * (round ? .12 : .2))) : 0;                    // whole pixels, so the gaps stay sharp
      this.size = 1 - gap / px; this.nudge = gap % 2 ? -.5 / px : 0;
      this.round = round && open;
      let d = '';
      if (open) for (let i = 0; i < N * N; i++) d += dot(i, Math.max(1, Math.round(px * .2)) / px, round, this.nudge);
      this.grid.setAttribute('d', d);
      this.draw();
    }
    draw(){
      let d = '';
      for (let i = 0; i < N * N; i++) if (this.now[i] > .06) d += dot(i, this.now[i] * this.size, this.round, this.nudge);
      this.ink.setAttribute('d', d);
    }
    step(dt){
      const s = this.s, on = this.on || (alwaysOn && !calm.matches);
      if (alwaysOn && on && this.def.shot && !this.shot && (this.wait = (this.wait || 0) + dt) > .7){ this.shot = true; s.k = 0; this.wait = 0; }
      s.p += ((on ? 1 : 0) - s.p) * (1 - Math.exp(-dt * 5)); s.t += dt;
      if (!on && s.p < .01) s.p = 0;
      if (this.shot && (s.k += dt / this.def.shot) >= 1){ s.k = 0; this.shot = false; }   // the end of a move looks the same as its start
      const busy = on || s.p > 0 || this.shot;
      if ((this.clock += dt) >= 1 / FPS || !busy){ this.clock %= 1 / FPS; target(this.def, s, this.want); }
      let moving = false; const f = 1 - Math.exp(-dt * 22);
      for (let i = 0; i < N * N; i++){
        const gap = this.want[i] - this.now[i];
        if (gap){ this.now[i] = Math.abs(gap) < .03 ? this.want[i] : this.now[i] + gap * f; moving = true; }
      }
      if (moving) this.draw();
      return busy && !(on && !this.shot && this.def.shot && !this.def.live && !moving && !alwaysOn) || moving;   // a finished one-off sleeps under the pointer
    }
  }
  const tick = now => {
    const dt = Math.min(.05, (now - last) / 1000); last = now; let more = false;
    all.forEach(i => { if (i.step(dt)) more = true; });
    raf = more ? requestAnimationFrame(tick) : 0;
  };
  const wake = () => { if (!raf){ last = performance.now(); raf = requestAnimationFrame(tick); } };

  const mount = (root = document) => root.querySelectorAll('[data-pixel-icon]').forEach(g => {
    if (g._pixelIcon || !ICONS[g.dataset.pixelIcon]) return;
    all.add(g._pixelIcon = new Icon(g));
  });
  const refit = () => all.forEach(i => i.fit());
  const api = { mount, refit, still, clamp, mix, ease,
    add(more){ Object.assign(ICONS, more); if (typeof document !== 'undefined') mount(); },   // another set, drawn the same way
    dots(isRound){ round = isRound; refit(); }, playAll(on){ alwaysOn = on; wake(); } };
  if (typeof document === 'undefined'){ module.exports = api; return; }
  self.PixelIcons = api;
  addEventListener('resize', refit);
  mount();
})();
