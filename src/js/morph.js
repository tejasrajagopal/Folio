  // ---- statement → work morph (desktop, style 11). As the work scrolls up, each line of the statement breaks into short
  // strokes; the letters fade off them and the strokes travel and stretch into the work's real frame edges, column dividers
  // and row rules (measured live, so they land exactly where the grid is). When they arrive, the real grid takes over and the
  // corner marks, pictures and titles fade in. Tied to the scroll, so it runs backwards on the way up.
  let morphSegs = null, morphSt = 0, morphOn = false, morphLayer = null, morphCols = null;
  function morphFrame(active){
    const wg = document.getElementById('worksGrid');
    if (!active || reduce){
      if (morphOn){ morphOn = false; window.FOLIO_MORPH = false; wg.classList.remove('wg-morph'); if (morphLayer) morphLayer.hidden = true;
        statementWords.forEach(c => { if (c._mo){ c._mo = 0; c.style.opacity = ''; c.style.filter = ''; } }); }
      return;
    }
    if (!morphOn){ morphOn = true; window.FOLIO_MORPH = true; wg.classList.remove('wg-pre', 'wg-go'); }
    if (!statementWords.length || statementWords[0]._x0 === undefined) return;
    const vh = innerHeight, wt = worksEl.getBoundingClientRect().top, bar = 64;
    const m = clamp((vh*0.98 - wt) / (vh*0.98 - bar));                 // 0 as the work enters from below → 1 as it reaches the bar
    // targets: every frame's four edges, each cell's bottom rule, and the dividers on the left-column cells
    const cells = [...wg.querySelectorAll('.wcell:not([hidden])')];
    if (!morphSegs || morphSegs.cells !== cells.length){
      const tN = cells.length*5 + Math.ceil(cells.length/2);
      // sources: the statement's lines (letters grouped by row), each cut into strokes so there's one per target
      const rows = [];
      statementWords.forEach((c, i) => { const r = rows.find(r => Math.abs(r.y - c._y0) < 4); if (r) r.idx.push(i); else rows.push({ y: c._y0, idx: [i] }); });
      rows.sort((a, b) => a.y - b.y);
      const per = rows.map((r, k) => Math.floor(tN/rows.length) + (k < tN % rows.length ? 1 : 0)), segs = [];
      rows.forEach((r, k) => { const n = r.idx.length;
        for (let s = 0; s < per[k]; s++){ const ids = r.idx.slice(Math.floor(s*n/per[k]), Math.floor((s + 1)*n/per[k])); if (!ids.length) continue;
          const a = statementWords[ids[0]], b = statementWords[ids[ids.length - 1]];
          segs.push({ ids, x: a._x0, y: a._y0 + a._h*0.8, w: b._x0 + b._w - a._x0 }); } });
      morphSegs = { cells: cells.length, segs };
      if (!morphLayer){ morphLayer = document.createElement('div'); morphLayer.className = 'morph-layer'; morphLayer.setAttribute('aria-hidden', 'true'); document.body.appendChild(morphLayer); }
      morphLayer.innerHTML = segs.map(() => '<b></b>').join('');
    }
    // colours: ink → the frame grey or the grid-line grey (the line colour is translucent ink, so it's mixed from bg + ink)
    const th = document.documentElement.dataset.theme;
    if (!morphCols || morphCols.th !== th){
      const cs = getComputedStyle(document.documentElement), ink = hex(cs.getPropertyValue('--ink').trim()), bg = hex(cs.getPropertyValue('--bg').trim());
      morphCols = { th, ink, frame: hex(cs.getPropertyValue('--wframe').trim()), line: mixInto([0,0,0], bg, ink, th === 'dark' ? 0.14 : 0.16) };
    }
    const T = [];
    cells.forEach((c, i) => {
      const r = c.getBoundingClientRect(), f = c.querySelector('.wframe').getBoundingClientRect();
      T.push([f.left, f.top, f.width, 1, 0], [f.left, f.top, 1, f.height, 0], [f.right - 1, f.top, 1, f.height, 0], [f.left, f.bottom - 1, f.width, 1, 0]);
      if (i % 2 === 0) T.push([r.right - 0.5, r.top, 1, r.height, 1]);
      T.push([r.left, r.bottom - 1, r.width, 1, 1]);
    });
    T.sort((a, b) => (a[1] - b[1]) || (a[0] - b[0]));                     // reading order, like the strokes
    const segs = morphSegs.segs, shift = statementEl.getBoundingClientRect().top - morphSt, n = segs.length;
    const done = m >= 0.999;
    if (wg._morph !== !done){ wg._morph = !done; wg.classList.toggle('wg-morph', !done); }
    morphLayer.hidden = m <= 0 || done;
    const bs = morphLayer.children, col = [0,0,0];
    for (let k = 0; k < n; k++){
      const s = segs[k], t = T[Math.min(k, T.length - 1)], st = 0.5/n;
      const p = easeInOutCubic(clamp((m - k*st) / (1 - (n - 1)*st)));     // each stroke leaves a beat after the one before
      // its letters fade and soften off the stroke in the first part of its journey
      const lo = clamp(p*2.6);
      for (const id of s.ids){ const c = statementWords[id]; const mo = q(lo, 0.02);
        if (c._mo !== mo){ c._mo = mo; c.style.opacity = mo ? (1 - mo).toFixed(2) : ''; c.style.filter = mo && mo < 1 ? `blur(${(mo*5).toFixed(1)}px)` : ''; } }
      if (morphLayer.hidden) continue;
      // a stroke is a 1px line between two ends: from under its words to its edge of the grid (so a horizontal stroke
      // swings upright to become a vertical edge, like a drafting line, rather than swelling into a block)
      const vert = t[3] > t[2], tx2 = vert ? t[0] : t[0] + t[2], ty2 = vert ? t[1] + t[3] : t[1];
      const x1 = lerp(s.x, t[0], p), y1 = lerp(s.y + shift, t[1], p), x2 = lerp(s.x + s.w, tx2, p), y2 = lerp(s.y + shift, ty2, p);
      const len = Math.hypot(x2 - x1, y2 - y1), ang = Math.atan2(y2 - y1, x2 - x1);
      mixInto(col, morphCols.ink, t[4] ? morphCols.line : morphCols.frame, clamp(p*1.4));
      const b = bs[k];
      b.style.cssText = `width:${Math.max(1, len).toFixed(1)}px;transform:translate(${x1.toFixed(1)}px,${y1.toFixed(1)}px) rotate(${ang.toFixed(4)}rad);opacity:${clamp(p*6).toFixed(2)};background:rgb(${col[0]|0},${col[1]|0},${col[2]|0})`;
    }
  }
