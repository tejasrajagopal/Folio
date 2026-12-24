  // ---- the work after the statement (desktop). Places the work section so it follows the statement up the page with a
  // clear gap, and reveals the cards one after another the first time you reach them (they don't hide again on the way
  // back up). Phones keep their own layout and the first-visit grid drawing.
  (() => {
    const grid = document.getElementById('worksGrid');
    let sig = '';
    function place(){
      const vh = innerHeight, list = isList(V), key = [vh, innerWidth, list, section.offsetTop, section.offsetHeight].join('|');
      if (key === sig) return; sig = key;
      let mt = '';
      if (!list){ const CH = chor(V.Choreography), sec = section.offsetTop, secEnd = sec + section.offsetHeight;
        mt = Math.round(sec + CH.holdEnd*vh + vh*0.82 - secEnd) + 'px'; }      // the work arrives 0.82 screens after the statement starts to leave
      if (worksEl.style.marginTop !== mt){ worksEl.style.marginTop = mt; requestAnimationFrame(measureSections); }
    }
    function tick(){
      requestAnimationFrame(tick);
      if (!V) return;
      place();
      const desk = !isList(V);
      if (desk !== !!window.FOLIO_HILL){ window.FOLIO_HILL = desk; if (!desk) grid.classList.remove('wg-hold'); }
      if (!desk) return;
      const CH = chor(V.Choreography), hy = (scrollY - (section.offsetTop + CH.holdEnd*innerHeight)) / innerHeight;
      if (hy >= 0.3) grid._shown = true;
      const hold = !grid._shown;
      if (grid._hold !== hold){ grid._hold = hold; grid.classList.remove('wg-pre', 'wg-go'); grid.classList.toggle('wg-hold', hold);
        [...grid.querySelectorAll('.wcell:not([hidden])')].forEach((c, i) => c.style.setProperty('--d', hold ? '0s' : (Math.min(i, 8)*0.06).toFixed(2) + 's')); }
    }
    requestAnimationFrame(tick);
  })();
  // ?grid in the URL: show the layout columns over the page
  if (/[?&]grid\b/.test(location.search)){ const g = document.createElement('div'); g.className = 'grid-overlay'; g.setAttribute('aria-hidden', 'true');
    g.innerHTML = '<i></i>'.repeat(12); document.body.appendChild(g);
    const fit = () => { const n = +getComputedStyle(document.documentElement).getPropertyValue('--grid-columns') || 12; [...g.children].forEach((c, i) => c.hidden = i >= n); };
    addEventListener('resize', fit); fit(); }

