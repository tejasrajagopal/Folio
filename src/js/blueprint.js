  // ---- blueprint headline (framed hero, desktop): two words of the headline each sit in a drafted frame and take turns changing.
  // Lines cross at the corners with a dot on each crossing.
  // On load the headline rises in whole, in ink, set like any sentence. Once the pictures have settled the frames form round the two words,
  // one after the other, the words beside them moving over to make room, and only after a pause does the first word change.
  // To change, a word goes back to outlines and is rubbed out, its frame is pulled to the new size, then the new letters are traced
  // and filled in, all in the fire gradient, before they settle back to ink; the words beside it slide along. Reduced motion: frames and words, still.
  // Everything is measured in em (parts of the type size), so resizing the window scales it as one piece: nothing is measured or built again.
  const BP = { on: true, hold: 1.6, speed: 1, settle: .5, slots: [
    { word: 'Creative', to: ['Experimental', 'Multidisciplinary', 'Magical'] },
    { word: 'founders', to: ['teams', 'ideas', 'startups', 'brands'] }] };
  const heroName = (() => {
    const NS = 'http://www.w3.org/2000/svg', OVER = 8, GUIDE = 12, EASE = 'cubic-bezier(.65,0,.35,1)';
    let run = 0, key = '', last = '', stale = () => false;
    const make = (cls, parent, tag = 'span') => { const e = document.createElement(tag); e.className = cls; parent.appendChild(e); return e; };
    // letter positions are only right for the font they were measured in: if the headline font arrives late, measure again
    document.fonts.addEventListener('loadingdone', () => { if (key && stale()){ key = ''; mount(last); } });
    const mount = text => {
      last = text; const h = document.getElementById('name'), cut = text.indexOf(' for '), rows = [text.slice(0, cut), text.slice(cut + 1)], cl = document.documentElement.classList, phone = cl.contains('hero-m') && (duo ? duo.l : innerWidth) < 600, id = text + (phone ? '|3' : '');
      const fits = cut > 0 && BP.slots.every((s, n) => rows[n].split(' ').includes(s.word));
      if (!BP.on || !fits || !(cl.contains('hero-x') || cl.contains('hero-m'))){ run++; key = ''; h.removeAttribute('aria-label'); h.classList.remove('bp', 'bp-on'); h.textContent = text; return; }
      h.classList.add('bp');
      if (key === id) return;                                // already up: resizing, settings changes and theme switches leave it running
      key = id; const me = ++run, live = () => me === run;
      h.textContent = ''; h.classList.remove('bp-on'); h.setAttribute('aria-label', text);
      const centreIn = () => document.getElementById('centre').classList.contains('in');
      const em = () => parseFloat(getComputedStyle(h).fontSize);
      const t = s => s * 1000 / BP.speed;
      const go = (e, kf, dur, delay = 0, easing = EASE) => e.animate(kf, { duration: t(dur), delay: t(delay), easing, fill: 'both' }).finished.catch(() => {});
      const wait = s => new Promise(r => setTimeout(r, t(s)));

      // two lines; on phones three, broken after the first changing word, so the longest word still fits at a good size
      if (phone){ const [a, b] = rows, e = a.indexOf(BP.slots[0].word) + BP.slots[0].word.length, f = b.indexOf(' '); rows.splice(0, 2, a.slice(0, e), a.slice(e + 1) + ' ' + b.slice(0, f), b.slice(f + 1)); }
      const slot = (def, n) => {
        const line = make('bp-row', h); if (n && phone){ line.ariaHidden = 'true'; make('', line).textContent = rows[1]; }
        return part(def, n, n && phone ? make('bp-row', h) : line, rows[n && phone ? 2 : n]); };
      const part = (def, n, line, text) => {
        const [pre, post] = text.split(def.word).map(x => x.trim()); line.ariaHidden = 'true';
        const lead = make('bp-lead', line), box = make('bp-box', line), tail = post ? make('bp-tail', line) : null;
        lead.textContent = pre; if (tail) tail.textContent = post;
        const ghost = make('bp-ghost', box), foot = make('bp-foot', box);
        const E = {}; for (const c of ['g1', 'g2', 't', 'b', 'l', 'r']) E[c] = make('bp-' + c, box);
        for (const e of [E.l, E.r]){ make('', e, 'i'); make('', e, 'i'); }
        const svg = document.createElementNS(NS, 'svg'); box.appendChild(svg);
        // the fire for the letters themselves: hottest at the foot, rising (it slides upward while a word changes)
        svg.innerHTML = `<defs><linearGradient id="bpg${n}" gradientUnits="userSpaceOnUse" x1="0" y1="46" x2="8" y2="4" spreadMethod="reflect">${[5, 4, 3, 2, 1].map((c, k) => `<stop offset="${k / 4}" style="stop-color:var(--fire-${c})"/>`).join('')}</linearGradient></defs>`;
        svg.style.stroke = `url(#bpg${n})`; svg.style.setProperty('--g', `url(#bpg${n})`); const grad = svg.querySelector('linearGradient');
        const words = [def.word, ...def.to], width = () => parseFloat(getComputedStyle(box).width) / em();

        // one <text> per letter, so each outline can be traced on its own; positions come from the whole word, kerning included
        const letters = word => {
          const g = document.createElementNS(NS, 'g'), probe = document.createElementNS(NS, 'text'); svg.appendChild(g); g.appendChild(probe);
          const fs = em(), y = foot.getBoundingClientRect().bottom - box.getBoundingClientRect().top; probe.setAttribute('x', parseFloat(getComputedStyle(box).paddingLeft)); probe.setAttribute('y', y); probe.textContent = word;
          const xs = [...word].map((_, i) => probe.getStartPositionOfChar(i).x); probe.remove();
          const at = [...word].flatMap((c, i) => { if (c === ' ') return []; const e = document.createElementNS(NS, 'text'); e.setAttribute('x', xs[i] / fs + 'em'); e.setAttribute('y', y / fs + 'em'); e.textContent = c; e._c = e.cloneNode(true); e._c.setAttribute('class', 'bp-c'); g.append(e._c, e); return [e]; });
          E.g1.style.top = y / fs + 'em'; E.g2.style.top = (y / fs - .5) + 'em';   // baseline and x-height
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
        // while a word changes, its gradient keeps rising through the letters
        let flowing = false, fx = 0;
        const flow = now => { if (!live() || !flowing) return;
          grad.setAttribute('gradientTransform', `translate(0 ${-((now - fx) * .045 * BP.speed % 84)})`); requestAnimationFrame(flow); };
        const wake = on => { if (on && !flowing){ fx = performance.now(); requestAnimationFrame(flow); } flowing = on; };
        const guides = on => [E.g1, E.g2].forEach(e => go(e, { opacity: on ? [0, 1] : [1, 0] }, .3, 0, 'ease-out'));
        // the frame is laid out at its new size at once, then each line starts from where it was (transforms only, no layout per frame)
        const pull = (w0, w1) => { const dx = (w1 - w0) / 2, D = .7, o = OVER / em(), gd = GUIDE / em(), s = (a, b) => ({ transform: [`scaleX(${a / b})`, 'scaleX(1)'] }), x = d => ({ transform: [`translateX(${d}em)`, 'none'] });
          return Promise.all([go(lead, x(dx), D), tail && go(tail, x(-dx), D), go(box, x(dx), D), go(E.r, x(w0 - w1), D), go(E.t, s(w0 + 2*o, w1 + 2*o), D), go(E.b, s(w0 + 2*o, w1 + 2*o), D),
            go(E.g1, s(w0 + 2*gd, w1 + 2*gd), D), go(E.g2, s(w0 + 2*gd, w1 + 2*gd), D)]); };

        let w, i = 0, L; const blank = l => l.at.forEach(e => { e.style.fillOpacity = 0; e.style.strokeDashoffset = 160; });
        return {
          stale: () => Math.abs(width() - w) > .03,
          set(){ if (L) L.g.remove(); ghost.textContent = words[0]; w = width(); L = letters(words[0]); },
          // until its frame forms, a word sits a normal space away from its neighbours: how far each part is moved in for that
          close(){ const m = make('', h); m.style.cssText = 'position:absolute;visibility:hidden;white-space:pre'; m.textContent = 'n n'; const a = m.getBoundingClientRect().width; m.textContent = 'nn';
            const sp = a - m.getBoundingClientRect().width; m.remove(); const gap = (parseFloat(getComputedStyle(lead).marginRight) + parseFloat(getComputedStyle(box).paddingLeft) - sp) / em(), k = tail ? 1 : .5;
            this.at = [[lead, gap * k], [box, tail ? 0 : -gap * k], [tail, -gap]].filter(([e, x]) => e && x); this.at.forEach(([e, x]) => { e.style.transform = `translateX(${x.toFixed(4)}em)`; }); },
          // started together with a delay for the second, so its lines are held back at nothing until their turn
          draw(d){ return Promise.all([...this.at.map(([e, x]) => go(e, { transform: [`translateX(${x}em)`, 'none'] }, .8, d)),
            go(E.t, { transform: ['scaleX(0)', 'scaleX(1)'] }, .8, d), go(E.b, { transform: ['scaleX(0)', 'scaleX(1)'] }, .8, d + .12),
            go(E.l, { clipPath: ['inset(-9px -9px 100% -9px)', 'inset(-9px)'] }, .6, d + .2), go(E.r, { clipPath: ['inset(100% -9px -9px -9px)', 'inset(-9px)'] }, .6, d + .38)]); },
          async next(){
            i = (i + 1) % words.length; const old = L, w0 = w;
            guides(true); wake(true); await rub(old); if (!live()) return; old.g.remove();
            ghost.textContent = words[i]; w = width(); L = letters(words[i]); blank(L);
            pull(w0, w); await wait(.42); if (!live()) return;
            await trace(L); wake(false); guides(false);
          },
        };
      };

      const slots = BP.slots.map(slot); stale = () => slots.some(s => s.stale());
      (async () => {
        await document.fonts.ready; if (!live()) return;
        await document.fonts.load(getComputedStyle(h).font, text).catch(() => {}); if (!live()) return;
        slots.forEach(s => s.set());
        if (reduce){ h.classList.add('bp-on'); return; }
        slots.forEach(s => s.close());
        const until = async ok => { while (live() && !ok()) await new Promise(r => setTimeout(r, 60)); };
        await until(centreIn); if (!live()) return;
        slots.forEach(s => { s.set(); s.close(); });               // measured again: the font may have come in during the intro
        await until(() => stage.classList.contains('ready')); if (!live()) return;
        await wait(BP.settle); if (!live()) return;
        h.classList.add('bp-on');
        await Promise.all(slots.map((s, n) => s.draw(n * .9))); await wait(BP.settle);
        for (let n = 0; ; n = 1 - n){
          await new Promise(r => setTimeout(r, BP.hold * 1000));     // the pause between words doesn't scale with speed
          while (live() && (document.hidden || stage.classList.contains('exiting') || !centreIn())) await new Promise(r => setTimeout(r, 250));
          if (!live()) return;
          if (!stage.classList.contains('ready')){ key = ''; mount(last); return; }   // the intro is playing again: start over with it
          await slots[n].next(); if (!live()) return;
        }
      })();
    };
    return mount;
  })();
