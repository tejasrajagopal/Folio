  // ---- Process, coming soon: a tree that never stops growing.
  // Every branch is a whole tree. The first one grows out of the ground; then the camera climbs, turning into one branch after another,
  // and there are always new twigs ahead. The branches not taken fade as it goes by, so it is always
  // one whole tree. New wood comes in the site's fire and cools to ink. Only what is on screen is kept and drawn.
  (() => {
    const box = $('grow'), cv = $('tree'), g = cv.getContext('2d'), FULL = 10, BACK = 2;             // generations of a grown tree; how far behind the camera wood is still drawn
    let seed = 20; const rnd = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0)/4294967296; };
    const r = (a, b) => a + (b - a)*rnd(), make = (turn, k, wait) => ({ turn, k, wait, ph: r(0, 6.3), kids: null });
    const kids = n => n.kids || (n.kids = [make(-r(.26, .62), r(.7, .83), r(.8, 1.35)), make(r(.26, .62), r(.7, .83), r(.8, 1.35)), ...(rnd() < .28 ? [make(r(-.16, .16), r(.5, .68), r(1.1, 1.6))] : [])]);
    // the branches the camera will follow: left, right, left…, each a generation after the last
    const path = [make(0, 1, 0)]; let first = 0;                                                    // path[0] is generation `first`
    const ahead = i => { while (first + path.length <= i){ const n = path.at(-1), k = kids(n)[(first + path.length) % 2]; k.wait = 1; k.k = r(.74, .8); path.push(k); } return path[i - first]; };

    let W = 0, H = 0, D = 1, L = 0, young = 0, T = 0, pace = 0, clock = 0, ink = [0,0,0], paper = ink, fire = [];
    const rgb = v => { const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); c.fillStyle = v; c.fillRect(0, 0, 1, 1); return [...c.getImageData(0, 0, 1, 1).data].slice(0, 3); };
    const skin = () => { const s = getComputedStyle(root), v = n => rgb(s.getPropertyValue(n).trim()); const a = v('--ink'); ink = a; paper = v('--bg'); fire = ['--fire-5', '--fire-4', '--fire-3', '--fire-2'].map(v); };
    const FADE = 12, HEAT = 12, shade = (h, f) => { const t = h/HEAT, a = t < .3 ? ink : fire[Math.min(3, Math.floor((t - .3)/.7*3.99))], b = t < .3 ? fire[0] : a; return `rgb(${a.map((x, i) => Math.round(lerp(paper[i], lerp(x, b[i], t < .3 ? t/.3 : 0), f/FADE)))})`; };
    const size = () => { const b = box.getBoundingClientRect(); W = b.width; H = b.height; D = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(W*D); cv.height = Math.round(H*D); L = Math.min(H*.178, W*.34); };
    const sway = n => reduce ? 0 : Math.sin(clock*.7 + n.ph)*.014;

    function draw(){
      const c = Math.floor(T), u = T - c, from = Math.max(first, c - 1 - BACK); ahead(c + 3);
      if (from > first){ path.splice(0, from - first); first = from; }                                // wood that has gone by is let go
      // where the followed branches start, measured from the oldest one kept
      const at = []; { let x = 0, y = 0, a = 0, l = 1; for (let i = first; i <= c + 2; i++){ const n = path[i - first]; if (i > first){ a += n.turn + sway(n); l *= n.k; } at.push([x, y, a, Math.log(l)]); x += Math.sin(a)*l; y -= Math.cos(a)*l; } }
      const p = i => at[Math.max(0, i - 1 - first)], b = [(1-u)**3/6, (3*u**3 - 6*u*u + 4)/6, (-3*u**3 + 3*u*u + 3*u + 1)/6, u**3/6], cam = [0,0,0,0];      // a smooth path through them
      for (let k = 0; k < 4; k++) for (let j = 0; j < 4; j++) cam[j] += p(c - 1 + k)[j]*b[k];
      const z = L/Math.exp(cam[3]), ca = Math.cos(-cam[2])*z, sa = Math.sin(-cam[2])*z, X = (x, y) => W/2 + (x - cam[0])*ca - (y - cam[1])*sa, Y = (x, y) => H*1.01 + (x - cam[0])*sa + (y - cam[1])*ca;
      const front = T + young, lots = new Map();
      const wood = (n, x, y, a0, l0, top, gen, fade, born) => {                                              // gen: its generation if the camera's path runs through it, else -1; born: when it sprouted, counted in generations
        const age = front - born; if (age <= 0) return;
        const a = top ? 0 : a0 + n.turn + sway(n), l = top ? 1 : l0*n.k, px = l*z; if (px < 2.5) return;
        const sx = X(x, y), sy = Y(x, y), reach = px*4.6; if (sx < -reach || sx > W + reach || sy < -reach || sy > H + reach) return;
        const q = 1 - Math.pow(1 - clamp(age), 3), ex = x + Math.sin(a)*l, ey = y - Math.cos(a)*l, mx = x + Math.sin(top ? a : a0)*l*.42, my = y - Math.cos(top ? a : a0)*l*.42;      // leaves its parent in the parent's direction, then bends away
        const cx = x + (mx - x)*q, cy = y + (my - y)*q, dx = lerp(cx, lerp(mx, ex, q), q), dy = lerp(cy, lerp(my, ey, q), q);
        const heat = Math.round(HEAT*clamp(1 - (age - .5)/2.4)), w = Math.max(.7, px*.085*Math.min(1, .35 + age*.16)), key = fade*1e5 + heat*1000 + Math.round(w < 6 ? w*5 : 30 + Math.min(900, w - 6)); let lot = lots.get(key); if (!lot) lots.set(key, lot = { heat, w, fade, d: new Path2D() });
        lot.d.moveTo(sx, sy); lot.d.quadraticCurveTo(X(cx, cy), Y(cx, cy), X(dx, dy), Y(dx, dy));
        if (age > .7){ const next = gen < 0 ? null : path[gen + 1 - first];
          for (const k of kids(n)){ const on = k === next, f = gen < 0 ? fade : on ? FADE : Math.round(FADE*clamp(gen + 1.15 - (T - 1))); if (f) wood(k, ex, ey, a, l, false, on ? gen + 1 : -1, f, born + k.wait); } } };
      g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H); g.lineCap = 'round';
      wood(path[0], 0, 0, 0, 1, true, first, FADE, first);
      for (const [, o] of [...lots].sort((a, b) => a[1].fade - b[1].fade || b[0] - a[0])){ g.strokeStyle = shade(o.heat, o.fade); g.lineWidth = o.w; g.stroke(o.d); }      // new twigs first, old wood over them
    }
    skin(); size();
    new MutationObserver(() => { skin(); if (reduce) draw(); }).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    new ResizeObserver(() => { size(); draw(); }).observe(box);
    if (reduce){ young = FULL + 3; draw(); return; }
    whileSeen(box, dt => { clock += dt; young = Math.min(FULL, young + dt*1.5*(1 - .55*young/FULL)); if (young > FULL - 2.5) pace = Math.min(.24, pace + dt*.04); T += pace*dt; draw(); });
  })();
