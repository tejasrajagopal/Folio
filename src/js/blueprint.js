  // ---- blueprint headline (framed hero, desktop): two words of the headline each sit in a drafted frame and take turns changing.
  // Lines cross at the corners with a dot on each crossing.
  // To change, a word goes back to outlines and is rubbed out, its frame is pulled to the new size, then the new letters are traced
  // and filled in, all of it on fire, before they settle back to ink; the words beside it slide along. Reduced motion: frames and words, still.
  const BP = { on: true, hold: 1.6, speed: 1, magic: 1, slots: [
    { word: 'Creative', to: ['Experimental', 'Multidisciplinary', 'Magical'] },
    { word: 'founders', to: ['teams', 'ideas', 'startups', 'brands'] }] };
  const heroName = (() => {
    const NS = 'http://www.w3.org/2000/svg', OVER = 8, GUIDE = 12, EASE = 'cubic-bezier(.65,0,.35,1)';
    // smooth tiling noise, 128×128 (cells about 9 wide, 16 tall: flames are taller than they are wide)
    const noise = (() => { const P = Array.from({ length: 14 * 8 }, Math.random), N = new Float32Array(16384), e = t => t * t * (3 - 2 * t);
      for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++){ const u = x / 128 * 14, v = y / 16, i = u | 0, j = v | 0, a = e(u - i), b = e(v - j), at = (p, q) => P[(q & 7) * 14 + p % 14];
        N[y * 128 + x] = (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b; }
      return N; })();
    let run = 0, key = '', last = '', rz = 0, stale = () => false;
    addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (key) mount(last); }, 200); });   // a new type size needs new letter positions
    const make = (cls, parent, tag = 'span') => { const e = document.createElement(tag); e.className = cls; parent.appendChild(e); return e; };
    // letter positions are only right for the font they were measured in: if the headline font arrives late, measure again
    document.fonts.addEventListener('loadingdone', () => { if (key && stale()){ key = ''; mount(last); } });
    const mount = text => {
      last = text; const h = document.getElementById('name'), cut = text.indexOf(' for '), rows = [text.slice(0, cut), text.slice(cut + 1)];
      const fits = cut > 0 && BP.slots.every((s, n) => rows[n].split(' ').includes(s.word));
      if (!BP.on || !fits || !document.documentElement.classList.contains('hero-x')){ run++; key = ''; h.removeAttribute('aria-label'); h.classList.remove('bp', 'bp-on'); h.textContent = text; return; }
      h.classList.add('bp');
      const k = text + getComputedStyle(h).fontSize;
      if (key === k) return;                                   // already up: settings changes and theme switches leave it running
      key = k; const me = ++run, live = () => me === run;
      h.textContent = ''; h.classList.remove('bp-on'); h.setAttribute('aria-label', text);
      const centreIn = () => document.getElementById('centre').classList.contains('in');
      const t = s => s * 1000 / BP.speed;
      const go = (e, kf, dur, delay = 0, easing = EASE) => e.animate(kf, { duration: t(dur), delay: t(delay), easing, fill: 'both' }).finished.catch(() => {});
      const wait = s => new Promise(r => setTimeout(r, t(s)));

      const slot = (def, n) => {
        const line = make('bp-row', h), [pre, post] = rows[n].split(def.word).map(x => x.trim()); line.ariaHidden = 'true';
        const lead = make('bp-lead', line), box = make('bp-box', line), tail = post ? make('bp-tail', line) : null;
        lead.textContent = pre; if (tail) tail.textContent = post;
        const ghost = make('bp-ghost', box), foot = make('bp-foot', box);
        const E = {}; for (const c of ['g1', 'g2', 't', 'b', 'l', 'r']) E[c] = make('bp-' + c, box);
        for (const e of [E.l, E.r]){ make('', e, 'i'); make('', e, 'i'); }
        const svg = document.createElementNS(NS, 'svg'); box.appendChild(svg);
        // the fire for the letters themselves: hottest at the foot, rising (it slides upward while a word changes)
        svg.innerHTML = `<defs><linearGradient id="bpg${n}" gradientUnits="userSpaceOnUse" x1="0" y1="46" x2="8" y2="4" spreadMethod="reflect">${[5, 4, 3, 2, 1].map((c, k) => `<stop offset="${k / 4}" style="stop-color:var(--fire-${c})"/>`).join('')}</linearGradient></defs>`;
        svg.style.stroke = `url(#bpg${n})`; svg.style.setProperty('--g', `url(#bpg${n})`); const grad = svg.querySelector('linearGradient');
        const glow = make('bp-glow', box), dust = make('bp-dust', box, 'canvas'), cx = dust.getContext('2d');
        box.insertBefore(glow, ghost); box.insertBefore(dust, svg);           // flames behind, letters crisp in front
        const words = [def.word, ...def.to], width = () => parseFloat(getComputedStyle(box).width);

        // one <text> per letter, so each outline can be traced on its own; positions come from the whole word, kerning included
        const letters = word => {
          const g = document.createElementNS(NS, 'g'), probe = document.createElementNS(NS, 'text'); svg.appendChild(g); g.appendChild(probe);
          const y = foot.offsetTop; probe.setAttribute('x', ghost.offsetLeft); probe.setAttribute('y', y); probe.textContent = word;
          const xs = [...word].map((_, i) => probe.getStartPositionOfChar(i).x); probe.remove();
          const at = [...word].flatMap((c, i) => { if (c === ' ') return []; const e = document.createElementNS(NS, 'text'); e.setAttribute('x', xs[i]); e.setAttribute('y', y); e.textContent = c; e._c = e.cloneNode(true); e._c.setAttribute('class', 'bp-c'); g.append(e._c, e); return [e]; });
          glow.textContent = word; at.forEach((e, i) => { e._x = +e.getAttribute('x'); e._y = y; });
          const fs = parseFloat(getComputedStyle(h).fontSize); E.g1.style.top = y + 'px'; E.g2.style.top = (y - fs * .5) + 'px';   // baseline and x-height
          return { g, at };
        };
        // colour is the transition: outlines, then the gradient, then ink (and the same way back)
        const trace = L => Promise.all(L.at.flatMap((e, i) => { const d = i * .028; return [
          go(e, { strokeDashoffset: [160, 0] }, .8, d),
          go(e._c, { fillOpacity: [0, 1] }, .4, .5 + d, 'ease-out'),
          go(e, { fillOpacity: [0, 1], strokeOpacity: [1, 0] }, .6, 1.05 + d, 'ease-in-out').then(() => { e._c.getAnimations().forEach(a => a.cancel()); })]; }));   // the copy goes once covered, so no colour fringes the letter
        const rub = L => Promise.all(L.at.flatMap((e, i) => { const d = i * .014; return [
          go(e._c, { fillOpacity: [1, 1, 0] }, .75, d, 'linear'),
          go(e, { fillOpacity: [1, 0], strokeOpacity: [0, 1] }, .35, d, 'ease-in-out'),
          go(e, { strokeDashoffset: [0, -160] }, .5, .55 + d)]; }));
        // the fire: while a word changes, its letters are the fuel. A small heat map (one cell per css pixel) is fed by them, and every
        // step each cell takes the heat below it, shifted and cooled by smooth noise, so flames climb in tongues, sway and die out.
        // Kept faint: low, short flames at a fifth of full strength, and an ember from every other letter. Runs only during a change.
        const PAD = 48, map = document.createElement('canvas'), mx = map.getContext('2d'), fuel = document.createElement('canvas'), ux = fuel.getContext('2d', { willReadFrequently: true });
        let motes = [], flowing = false, fx = 0, burn = null, gw = 0, gh = 0, heat = null, img = null, ramp = null, hot = [], acc = 0, prev = 0, lit = 0, tick = 0;
        const tint = f => hot[Math.min(4, f * 5 | 0)].join(',');
        const stoke = () => { hot = fire().reverse();                       // coolest first
          ramp = new Uint8ClampedArray(1024); for (let k = 0; k < 256; k++){ const f = k / 255 * 4.6, a = Math.min(3, f | 0), q = Math.min(1, f - a);
            for (let c = 0; c < 3; c++) ramp[k*4 + c] = hot[a][c] + (hot[a+1][c] - hot[a][c]) * q; ramp[k*4 + 3] = 255 * Math.min(1, Math.max(0, (k - 26) / 130)); } };
        const strength = (i, at) => { const d = i * (burn.gather ? .028 : .014), k = burn.gather ? [.3, .75, 1.0, 1.7] : [0, .25, .6, .95], a = at - d;       // how fiercely letter i burns: catches, holds, dies
          return a < k[0] || a > k[3] ? 0 : a < k[1] ? (a - k[0]) / (k[1] - k[0]) : a < k[2] ? 1 : 1 - (a - k[2]) / (k[3] - k[2]); };
        const blaze = now => {
          const at = burn ? (now - burn.t0) / 1000 * BP.speed : 9; ux.clearRect(0, 0, gw, gh);
          let fed = false; if (burn) burn.L.at.forEach((e, i) => { const a = strength(i, at); if (a > 0){ fed = true; ux.globalAlpha = a; ux.fillText(e.textContent, e._x + PAD, e._y + PAD); } });
          const src = fed ? ux.getImageData(0, 0, gw, gh).data : null, cool = .42, wind = Math.sin(now * .0021) * .22;
          acc = Math.min(4, acc + (now - prev) * .075); prev = now;
          for (; acc >= 1; acc--){ tick++; const up1 = tick * .8 | 0, up2 = tick * .45 | 0;            // the noise climbs with the flames, a little slower, so tongues form, split and break off
            for (let y = 0; y < gh - 1; y++){ const n1 = ((y + up1) & 127) << 7, n2 = ((y + up2) & 127) << 7;
              for (let x = 2, o = y * gw + 2; x < gw - 2; x++, o++){
                const a = noise[n1 + (x * 1.7 & 127)], w = (noise[n2 + (x + 61 & 127)] - .5) * 2.4 + wind, k = Math.floor(w), q = w - k, b = o + gw + k;
                const up = (heat[b] * (1 - q) + heat[b + 1] * q) * .97 - cool * a * a * a, f = src ? src[o*4 + 3] / 255 * (.72 + .28 * a) : 0;
                heat[o] = f > up ? f : up > 0 ? up : 0; } } }
          lit = 0; const D = img.data; for (let o = 0; o < heat.length; o++){ const k = heat[o] * 255 | 0, p = k * 4, q = o * 4; if (k > 26) lit++; D[q] = ramp[p]; D[q+1] = ramp[p+1]; D[q+2] = ramp[p+2]; D[q+3] = ramp[p+3]; }
          mx.putImageData(img, 0, 0); cx.globalAlpha = Math.min(1, .2 * BP.magic); cx.drawImage(map, 0, 0, gw, gh, -PAD, -PAD, gw, gh); cx.globalAlpha = 1;   // a breath of heat, not a blaze
        };
        const flow = now => {
          if (!live()) return;
          const rise = (now - fx) * .045 * BP.speed % 86; grad.setAttribute('gradientTransform', `translate(0 ${-rise})`);
          cx.setTransform(dust._d, 0, 0, dust._d, PAD * dust._d, PAD * dust._d); cx.clearRect(-PAD, -PAD, dust._w, dust._h);
          if (BP.magic) blaze(now); else lit = 0;
          motes = motes.filter(m => now < m.t0 + m.life);
          for (const m of motes){ const p = (now - m.t0) / m.life; if (p < 0) continue;
            const q = m.gather ? 1 - Math.pow(1 - p, 3) : 1 - Math.pow(1 - p, 1.6), far = m.gather ? 1 - q : q;            // out: quick, then drifting; in: slowing down as it lands
            const x = m.x + (m.dx + Math.sin(p * 6 + m.s) * 5) * far, y = m.y + m.dy * far;
            const a = Math.sin(Math.PI * Math.min(1, p)) * (.4 + .2 * Math.sin(p * 22 + m.s));
            cx.fillStyle = `rgba(${m.c},${a})`; cx.beginPath(); cx.arc(x, y, m.r * (1 - .5 * p), 0, 7); cx.fill(); }
          if (flowing || motes.length || lit) requestAnimationFrame(flow); else { cx.clearRect(-PAD, -PAD, dust._w, dust._h); fx = 0; }
        };
        const wake = on => { flowing = on; if (on && !fx){ fx = prev = performance.now(); acc = 0; stoke(); requestAnimationFrame(flow); } };
        const room = () => { const d = Math.min(2, devicePixelRatio || 1), W = width() + 2*PAD, H = box.offsetHeight + 2*PAD; if (dust._w === W && dust._d === d) return;
          dust._w = W; dust._h = H; dust._d = d; dust.width = Math.round(W * d); dust.height = Math.round(H * d); dust.style.width = W + 'px'; dust.style.height = H + 'px';
          gw = map.width = fuel.width = Math.ceil(W); gh = map.height = fuel.height = Math.ceil(H); heat = new Float32Array(gw * gh); img = mx.createImageData(gw, gh);
          { const c = getComputedStyle(h); ux.font = `${c.fontWeight} ${c.fontSize} ${c.fontFamily}`; ux.textBaseline = 'alphabetic'; } };
        const sprinkle = (L, gather) => { if (!BP.magic) return; burn = { L, gather, t0: performance.now() }; const W = width(), fs = parseFloat(getComputedStyle(h).fontSize), now = performance.now(), n = L.at.length;
          L.at.forEach((e, i) => { const end = i + 1 < n ? L.at[i+1]._x : W - 9, count = !gather && Math.random() < .5 * BP.magic ? 1 : 0;
            for (let k = 0; k < count; k++){ const x = e._x + Math.random() * (end - e._x), y = e._y - Math.random() * fs * .62, a = Math.random() * 6.28, far = 14 + Math.random() * 32;
              motes.push({ gather, x, y, dx: gather ? Math.cos(a) * far : (Math.random() - .5) * 26, dy: gather ? 10 + Math.random() * 24 : -16 - Math.random() * 34, s: Math.random() * 6.28, r: .5 + Math.random() * .6, c: tint(.3 + Math.random() * .7),
                t0: now + t(gather ? i * .028 + Math.random() * .25 : .4 + i * .014 + Math.random() * .3), life: t(.7 + Math.random() * .6) }); } }); };
        const halo = (kf, dur, delay) => go(glow, { opacity: kf.map(o => Math.min(1, o * BP.magic)) }, dur, delay, 'ease-in-out');
        const guides = on => [E.g1, E.g2].forEach(e => go(e, { opacity: on ? [0, 1] : [1, 0] }, .3, 0, 'ease-out'));
        // the frame is laid out at its new size at once, then each line starts from where it was (transforms only, no layout per frame)
        const pull = (w0, w1) => { const dx = (w1 - w0) / 2, D = .7, s = (a, b) => ({ transform: [`scaleX(${a / b})`, 'scaleX(1)'] }), x = d => ({ transform: [`translateX(${d}px)`, 'none'] });
          return Promise.all([go(lead, x(dx), D), tail && go(tail, x(-dx), D), go(box, x(dx), D), go(E.r, x(w0 - w1), D), go(E.t, s(w0 + 2*OVER, w1 + 2*OVER), D), go(E.b, s(w0 + 2*OVER, w1 + 2*OVER), D),
            go(E.g1, s(w0 + 2*GUIDE, w1 + 2*GUIDE), D), go(E.g2, s(w0 + 2*GUIDE, w1 + 2*GUIDE), D)]); };

        let w, i = 0, L; const blank = l => l.at.forEach(e => { e.style.fillOpacity = 0; e.style.strokeDashoffset = 160; });
        return {
          stale: () => Math.abs(width() - w) > .5,
          set(){ if (L) L.g.remove(); ghost.textContent = words[0]; w = width(); room(); L = letters(words[0]); },
          blank(){ blank(L); },
          async draw(){
            guides(true);
            go(E.t, { transform: ['scaleX(0)', 'scaleX(1)'] }, .7); go(E.b, { transform: ['scaleX(0)', 'scaleX(1)'] }, .7, .1);
            go(E.l, { clipPath: ['inset(-9px -9px 100% -9px)', 'inset(-9px)'] }, .5, .15); go(E.r, { clipPath: ['inset(100% -9px -9px -9px)', 'inset(-9px)'] }, .5, .3);
            await wait(.4); wake(true); sprinkle(L, true); halo([0, .16, 0], 1.7, .3); await trace(L); wake(false); guides(false);
          },
          async next(){
            i = (i + 1) % words.length; const old = L, w0 = w;
            guides(true); room(); wake(true); sprinkle(old, false); halo([0, .16, 0], 1); await rub(old); if (!live()) return; old.g.remove();
            ghost.textContent = words[i]; w = width(); L = letters(words[i]); blank(L); room();
            pull(w0, w); await wait(.42); if (!live()) return;
            sprinkle(L, true); halo([0, .16, 0], 1.7, .3); await trace(L); wake(false); guides(false);
          },
        };
      };

      const slots = BP.slots.map(slot); stale = () => slots.some(s => s.stale());
      (async () => {
        await document.fonts.ready; if (!live()) return;
        await document.fonts.load(getComputedStyle(h).font, text).catch(() => {}); if (!live()) return;
        slots.forEach(s => s.set());
        if (reduce){ h.classList.add('bp-on'); return; }
        while (live() && !centreIn()) await new Promise(r => setTimeout(r, 60));
        if (!live()) return;
        slots.forEach(s => { s.set(); s.blank(); });               // measured again: the font may have come in during the intro
        h.classList.add('bp-on');
        await Promise.all([slots[0].draw(), wait(.25).then(() => slots[1].draw())]);
        for (let n = 0; ; n = 1 - n){
          await new Promise(r => setTimeout(r, BP.hold * 1000));     // the pause between words doesn't scale with speed
          while (live() && (document.hidden || stage.classList.contains('exiting') || !centreIn())) await new Promise(r => setTimeout(r, 250));
          if (!live()) return;
          await slots[n].next(); if (!live()) return;
        }
      })();
    };
    return mount;
  })();
