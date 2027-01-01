  // ---- About: each line of text has a guide. Its point runs across the column, the words come up out of the line behind it in the hero's gradient, then the line lets go and they cool to ink.
  // A line starts when it scrolls into view and the one before it is under way; lines the visitor has already passed are simply there.
  (() => {
    const box = $('ab'), body = box.querySelector('.ab-text'), END = 1.75;              // a line's clock: 1 when its words are up, END when their colour has gone
    if (reduce) return;
    const text = [...box.querySelectorAll('h1,p')].map(e => ({ e, t: e.textContent.replace(/[ \n]+/g, ' ').trim() }));
    const ease = t => t < .5 ? 4*t*t*t : 1 - Math.pow(-2*t + 2, 3)/2, out = t => 1 - Math.pow(1 - t, 4);
    let lines = [], W = 0, H = innerHeight, wide = 0, seen = 0;                       // seen: how many words have arrived, so turning a phone doesn't start over
    // the page's own text is cut into words, then into the lines they fall in; screen readers keep the whole sentence
    const cut = () => {
      wide = innerWidth; lines = []; let n = 0;
      for (const { e, t } of text){ const vis = document.createElement('span'), sr = document.createElement('span'); sr.className = 'sr-only'; sr.textContent = t; vis.ariaHidden = 'true';
        t.split(' ').forEach((w, i) => { const s = document.createElement('span'); s.className = 'w'; s.textContent = w; if (i) vis.append(' '); vis.append(s); }); e.replaceChildren(sr, vis);
        const ws = [...vis.children].map(w => [w, w.getBoundingClientRect().top]), sets = []; let y = null;
        for (const [w, top] of ws){ if (y === null || Math.abs(top - y) > 8){ sets.push([]); y = top; } sets.at(-1).push(w); }
        vis.textContent = ''; sets.forEach((words, i) => { const ln = document.createElement('span'), s = document.createElement('span'), b = document.createElement('b'), tip = document.createElement('i');
          ln.className = 'ab-ln'; words.forEach((w, k) => { if (k) s.append(' '); s.append(w); }); ln.append(s, b, tip); vis.append(ln); lines.push({ ln, b, tip, words, c: 0, drawn: false, from: n }); n += words.length; }); }
      lines.rule = lines.find(l => body.contains(l.ln));                              // the rule under the title comes with the first line of text
      const a = box.getBoundingClientRect(); W = a.width; H = innerHeight;
      for (const l of lines){ l.y = l.ln.getBoundingClientRect().bottom + scrollY; l.at = l.words.map(w => (w.getBoundingClientRect().left - a.left)/W); l.b.style.width = W + 'px'; if (l.from < seen) l.c = END; draw(l); }
    };
    function draw(l){ const c = l.c, a = ease(clamp(c/.62)), gone = 1 - clamp((c - .74)/.26), done = c >= END;
      l.b.style.transform = `scaleX(${a})`; l.b.style.opacity = gone; l.tip.style.transform = `translateX(${a*W}px)`; l.tip.style.opacity = !c ? 0 : a < .995 ? 1 : gone;
      l.words.forEach((w, i) => { const k = out(clamp((c - .06 - l.at[i]*.42)/.46)); w.style.transform = k === 1 ? 'none' : `translateY(${(1 - k)*120}%)`;
        w.classList.toggle('hot', c > 0 && !done); w.style.setProperty('--heat', 1 - ease(clamp((c - .5 - l.at[i]*.42)/.8))); });
      if (l === lines.rule){ body.style.setProperty('--r', out(clamp(c/.7))); body.style.setProperty('--k', out(clamp((c - .4)/.4))); } l.drawn = done; }
    const step = dt => { let before = 1; for (const l of lines){ if (!l.drawn){
        if (l.y < scrollY) l.c = END; else if (before > .2 && l.y < scrollY + H*.9) l.c = Math.min(END, l.c + dt/1.25);
        if (l.c){ draw(l); seen = Math.max(seen, l.from + 1); } } before = l.c; } };
    const sheet = document.querySelector('link[href*="googleapis.com/css2"]'), ready = new Promise(r => { if (!sheet || sheet.rel === 'stylesheet') r(); else sheet.addEventListener('load', r, { once: true }); });
    const start = () => { if (box.classList.contains('on')) return; cut(); box.classList.add('on'); whileSeen(box, step); };
    ready.then(() => Promise.all(['400 40px "Faculty Glyphic"', '300 20px "Google Sans Flex"'].map(f => document.fonts.load(f, 'a').catch(() => {})))).then(start); setTimeout(start, 1800);      // a slow font doesn't hold the page
    document.fonts.addEventListener('loadingdone', () => { if (box.classList.contains('on')) cut(); });      // it came late: the lines fall differently
    addEventListener('resize', () => { H = innerHeight; if (box.classList.contains('on') && innerWidth !== wide) cut(); });
  })();
