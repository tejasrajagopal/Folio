  // ---- behind the statement: drafting guides like the ones round the headline's words. The two margins come in first,
  // then each line's baseline is drawn as that line is read. All of it follows the reading front, so it un-draws on the way up.
  const statementGuides = (() => {
    const box = document.createElement('div'); box.className = 'st-guides'; box.setAttribute('aria-hidden', 'true');
    let words = null, vw = 0, rows = [], on = null;
    const measure = () => {
      words = statementWords; vw = innerWidth; rows = [];
      const st = statementEl.querySelector('.st'), o = statementEl.getBoundingClientRect(), probe = document.createElement('b');
      probe.style.cssText = 'display:inline-block;width:0;height:0'; st.prepend(probe); const base = probe.getBoundingClientRect().bottom - o.top; probe.remove();   // an empty box sits on the baseline
      let right = 0; words.forEach((c, i) => { const r = c.getBoundingClientRect(), y = r.top - o.top; right = Math.max(right, r.right - o.left);
        const l = rows[rows.length - 1]; if (!l || y - l.y > r.height / 2) rows.push({ y, from: i, to: i }); else l.to = i; });
      box.style.width = Math.ceil(o.width) + 'px'; box.style.height = Math.round(o.height) + 'px'; box.style.setProperty('--r', Math.ceil(document.documentElement.classList.contains('hero-m') ? o.width : right) + 'px');
      box.style.top = isList(V) ? statementEl.offsetTop + statementEl.offsetHeight / 2 + 'px' : '';      // phones: the text is part of the page, not centred on the screen
      box.innerHTML = '<i class="m"></i><i class="m r"></i>' + rows.map(l => `<i class="b" style="top:${Math.round(base + l.y - rows[0].y)}px"></i>`).join('');
      if (box.nextSibling !== statementEl) statementEl.before(box);      // it moves with the text between the two layouts
    };
    document.fonts && document.fonts.addEventListener && document.fonts.addEventListener('loadingdone', () => { words = null; });
    return (show, head) => {
      show = show && window.FOLIO_GUIDES !== false;
      if (show && (words !== statementWords || vw !== innerWidth)) measure();
      if (show !== on){ on = show; box.classList.toggle('on', show); }
      if (!show) return;
      const el = box.children, set = (e, k) => { k = reduce ? 1 : Math.round(easeOutQuad(clamp(k)) * 250) / 250; if (e._k !== k){ e._k = k; e.style.setProperty('--k', k); } };
      set(el[0], head / 14); set(el[1], (head - 5) / 14);
      rows.forEach((l, i) => set(el[i + 2], (head - l.from) / (l.to - l.from + 6)));
    };
  })();
