  // ---- blueprint headline (framed hero, desktop): two words of the headline each sit in a drafted frame and take turns changing.
  // Lines cross at the corners with a dot on each crossing, and a measure gives the width (above the first line, below the second).
  // To change, a word goes back to outlines and is rubbed out, its frame is pulled to the new size, then the new letters are traced
  // and filled in, all in the brand gradient, before they settle back to ink; the words beside it slide along. Reduced motion: frames and words, still.
  const BP = { on: true, hold: 1.6, speed: 1, measure: true, magic: 1, slots: [
    { word: 'Creative', to: ['Experimental', 'Multidisciplinary', 'Magical'] },
    { word: 'founders', to: ['teams', 'ideas', 'startups', 'brands'] }] };
  const heroName = (() => {
    const NS = 'http://www.w3.org/2000/svg', OVER = 8, GUIDE = 12, EASE = 'cubic-bezier(.65,0,.35,1)', OUT = 'cubic-bezier(.22,1,.36,1)';
    let run = 0, key = '', last = '', rz = 0, stale = () => false;
    addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (key) mount(last); }, 200); });   // a new type size needs new letter positions
    const make = (cls, parent, tag = 'span') => { const e = document.createElement(tag); e.className = cls; parent.appendChild(e); return e; };
    // letter positions are only right for the font they were measured in: if the headline font arrives late, measure again
    document.fonts.addEventListener('loadingdone', () => { if (key && stale()){ key = ''; mount(last); } });
    const mount = text => {
      last = text; const h = document.getElementById('name'), cut = text.indexOf(' for '), rows = [text.slice(0, cut), text.slice(cut + 1)];
      const fits = cut > 0 && BP.slots.every((s, n) => rows[n].split(' ').includes(s.word));
      if (!BP.on || !fits || !document.documentElement.classList.contains('hero-x')){ run++; key = ''; h.removeAttribute('aria-label'); h.classList.remove('bp', 'bp-on'); h.textContent = text; return; }
      h.classList.add('bp'); h.classList.toggle('bp-nosize', !BP.measure);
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
        const lead = make('bp-lead', line), box = make('bp-box' + (n ? '' : ' bp-up'), line), tail = post ? make('bp-tail', line) : null;
        lead.textContent = pre; if (tail) tail.textContent = post;
        const ghost = make('bp-ghost', box), foot = make('bp-foot', box);
        const E = {}; for (const c of ['g1', 'g2', 't', 'b', 'd', 'l', 'r', 'n']) E[c] = make('bp-' + c, box);
        for (const e of [E.l, E.r]){ make('', e, 'i'); make('', e, 'i'); }
        const svg = document.createElementNS(NS, 'svg'); box.appendChild(svg);
        // the brand gradient for the letter outlines, spread over the whole word (same stops as --gradient-brand)
        svg.innerHTML = `<defs><linearGradient id="bpg${n}" gradientUnits="userSpaceOnUse" x1="0" y1="0" y2="0" spreadMethod="reflect">${[['orange', 0], ['red', .29], ['pink', .51], ['purple', .63], ['blue', 1]].map(([c, o]) => `<stop offset="${o}" style="stop-color:var(--${c}-500)"/>`).join('')}</linearGradient></defs>`;
        svg.style.stroke = `url(#bpg${n})`; svg.style.setProperty('--g', `url(#bpg${n})`); const grad = svg.querySelector('linearGradient');
        const glow = make('bp-glow', box), dust = make('bp-dust', box, 'canvas'), cx = dust.getContext('2d');
        box.insertBefore(glow, ghost);
        const words = [def.word, ...def.to], width = () => parseFloat(getComputedStyle(box).width);

        // one <text> per letter, so each outline can be traced on its own; positions come from the whole word, kerning included
        const letters = word => {
          const g = document.createElementNS(NS, 'g'), probe = document.createElementNS(NS, 'text'); svg.appendChild(g); g.appendChild(probe);
          const y = foot.offsetTop; grad.setAttribute('x2', width()); probe.setAttribute('x', ghost.offsetLeft); probe.setAttribute('y', y); probe.textContent = word;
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
        // the magic: while a word changes its gradient flows, a glow breathes behind it, and sparkles leave the old letters and
        // gather into the new ones. Everything is drawn only during the change.
        const PAD = 48, hex = ['orange', 'red', 'pink', 'purple', 'blue'].map(c => getComputedStyle(document.documentElement).getPropertyValue(`--${c}-500`).trim().match(/[\da-f]{2}/gi).map(x => parseInt(x, 16))), stops = [0, .29, .51, .63, 1];
        const tint = f => { f = Math.max(0, Math.min(1, f)); let k = 1; while (k < 4 && f > stops[k]) k++; const q = (f - stops[k-1]) / (stops[k] - stops[k-1]), up = document.documentElement.dataset.theme === 'dark' ? .4 : 0;   // lighter on the dark page
          return hex[k].map((v, j) => { const c = hex[k-1][j] + (v - hex[k-1][j]) * q; return Math.round(c + (255 - c) * up); }).join(','); };
        let motes = [], flowing = false, fx = 0;
        const flow = now => {
          if (!live()) return; const W = width();
          grad.setAttribute('gradientTransform', `translate(${(-(now - fx) * .11 * BP.speed) % (2 * W)})`);
          cx.setTransform(dust._d, 0, 0, dust._d, PAD * dust._d, PAD * dust._d); cx.clearRect(-PAD, -PAD, dust._w, dust._h);
          motes = motes.filter(m => now < m.t0 + m.life);
          for (const m of motes){ const p = (now - m.t0) / m.life; if (p < 0) continue;
            const q = m.gather ? 1 - Math.pow(1 - p, 3) : 1 - Math.pow(1 - p, 2), far = m.gather ? 1 - q : q;            // out: quick, then drifting; in: slowing down as it lands
            const x = m.x + (m.dx + Math.sin(p * 5 + m.s) * 5) * far, y = m.y + (m.dy + Math.cos(p * 4 + m.s) * 3) * far;
            const a = Math.sin(Math.PI * Math.min(1, p)) * (.65 + .35 * Math.sin(p * 16 + m.s)), r = m.r * (.6 + .4 * Math.sin(Math.PI * p));
            cx.fillStyle = `rgba(${m.c},${a})`; cx.beginPath();
            if (m.star){ const n = r * .22; for (let k = 0; k < 8; k++){ const R = k % 2 ? n : r, g = k * Math.PI / 4; cx.lineTo(x + Math.cos(g) * R, y + Math.sin(g) * R); } cx.closePath(); }     // a four-pointed star
            else cx.arc(x, y, r * .3, 0, 7);
            cx.fill(); }
          if (flowing || motes.length) requestAnimationFrame(flow); else { cx.clearRect(-PAD, -PAD, dust._w, dust._h); fx = 0; }
        };
        const wake = on => { flowing = on; if (on && !fx){ fx = performance.now(); requestAnimationFrame(flow); } };
        const room = () => { const d = Math.min(2, devicePixelRatio || 1), W = width() + 2*PAD, H = box.offsetHeight + 2*PAD; if (dust._w === W && dust._d === d) return;
          dust._w = W; dust._h = H; dust._d = d; dust.width = Math.round(W * d); dust.height = Math.round(H * d); dust.style.width = W + 'px'; dust.style.height = H + 'px'; };
        const sprinkle = (L, gather) => { if (!BP.magic) return; const W = width(), fs = parseFloat(getComputedStyle(h).fontSize), now = performance.now(), n = L.at.length;
          L.at.forEach((e, i) => { const end = i + 1 < n ? L.at[i+1]._x : W - 9, count = Math.round((gather ? 4 : 5) * BP.magic);
            for (let k = 0; k < count; k++){ const x = e._x + Math.random() * (end - e._x), y = e._y - Math.random() * fs * .62, a = Math.random() * 6.28, far = 14 + Math.random() * 32;
              motes.push({ gather, x, y, dx: Math.cos(a) * far, dy: Math.sin(a) * far * .7 - (gather ? 0 : 8), s: Math.random() * 6.28, r: 2.2 + Math.random() * 4, star: Math.random() < .55, c: tint(x / W),
                t0: now + t(gather ? i * .028 + Math.random() * .25 : .4 + i * .014 + Math.random() * .3), life: t(.7 + Math.random() * .6) }); } }); };
        const halo = (kf, dur, delay) => go(glow, { opacity: kf.map(o => Math.min(1, o * BP.magic)) }, dur, delay, 'ease-in-out');
        const guides = on => [E.g1, E.g2].forEach(e => go(e, { opacity: on ? [0, 1] : [1, 0] }, .3, 0, 'ease-out'));
        const count = (a, b, dur) => { const t0 = performance.now(); (function step(){ if (!live()) return;
          const p = Math.min(1, (performance.now() - t0) / t(dur)), q = p < .5 ? 4*p*p*p : 1 - Math.pow(-2*p + 2, 3) / 2;
          E.n.textContent = Math.round(a + (b - a) * q); if (p < 1) requestAnimationFrame(step); })(); };

        // the frame is laid out at its new size at once, then each line starts from where it was (transforms only, no layout per frame)
        const pull = (w0, w1) => { const dx = (w1 - w0) / 2, D = .7, s = (a, b) => ({ transform: [`scaleX(${a / b})`, 'scaleX(1)'] }), x = d => ({ transform: [`translateX(${d}px)`, 'none'] });
          count(w0, w1, D);
          return Promise.all([go(lead, x(dx), D), tail && go(tail, x(-dx), D), go(box, x(dx), D), go(E.r, x(w0 - w1), D), go(E.t, s(w0 + 2*OVER, w1 + 2*OVER), D), go(E.b, s(w0 + 2*OVER, w1 + 2*OVER), D),
            go(E.d, s(w0, w1), D), go(E.g1, s(w0 + 2*GUIDE, w1 + 2*GUIDE), D), go(E.g2, s(w0 + 2*GUIDE, w1 + 2*GUIDE), D),
            go(E.n, { transform: [`translateX(calc(-50% + ${(w0 - w1) / 2}px))`, 'translateX(-50%)'] }, D)]); };

        let w, i = 0, L; const blank = l => l.at.forEach(e => { e.style.fillOpacity = 0; e.style.strokeDashoffset = 160; });
        return {
          stale: () => Math.abs(width() - w) > .5,
          set(){ if (L) L.g.remove(); ghost.textContent = words[0]; w = width(); room(); L = letters(words[0]); E.n.textContent = Math.round(w); },
          blank(){ blank(L); },
          async draw(){
            guides(true);
            go(E.t, { transform: ['scaleX(0)', 'scaleX(1)'] }, .7); go(E.b, { transform: ['scaleX(0)', 'scaleX(1)'] }, .7, .1);
            go(E.l, { clipPath: ['inset(-9px -9px 100% -9px)', 'inset(-9px)'] }, .5, .15); go(E.r, { clipPath: ['inset(100% -9px -9px -9px)', 'inset(-9px)'] }, .5, .3);
            go(E.d, { transform: ['scaleX(0)', 'scaleX(1)'] }, .5, .5, OUT); go(E.n, { opacity: [0, 1] }, .3, .7, 'ease-out');
            await wait(.4); wake(true); sprinkle(L, true); halo([0, .7, 0], 1.7, .3); await trace(L); wake(false); guides(false);
          },
          async next(){
            i = (i + 1) % words.length; const old = L, w0 = w;
            guides(true); room(); wake(true); sprinkle(old, false); halo([0, .7, 0], 1); await rub(old); if (!live()) return; old.g.remove();
            ghost.textContent = words[i]; w = width(); L = letters(words[i]); blank(L); room();
            pull(w0, w); await wait(.42); if (!live()) return;
            sprinkle(L, true); halo([0, .7, 0], 1.7, .3); await trace(L); wake(false); guides(false);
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
