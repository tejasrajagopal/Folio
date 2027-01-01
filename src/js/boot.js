  // ---- preview panel (DialKit; only where window.FOLIO_PREVIEW is set, never on the site): hero version, the ring's sizes,
  // work layout and hover. Choices apply live and are also kept for the phone view, which reads them on load.
  if (previewOn){
    const V0 = cfgDefaults(cfg);
    const sel = (options, def) => ({ type: 'select', options, default: def });
    const pk = DialKit.createDialKit('Preview', {
      Hero: { version: sel([{ value: 'ring', label: 'Ring' }, { value: 'current', label: 'Current site' }], 'ring') },
      Orbit: {
        pictures: [RING.cards, 6, 16, 1],                     // how many pictures are in the ring
        radius: [RING.radius, 0, 1.6, 0.01],               // size of the ring (0: fits itself to the window)
        tilt: [RING.tilt, 0, 70, 1],                       // how far the ring leans back (0: fits itself to the window)
        pictureWidth: [RING.cardWidth, 80, 720, 1],           // the widest a card gets on a 1440 screen, px
        front: [RING.front, 0.3, 3, 0.01],                 // card size at the front, sides and back of the ring
        sides: [RING.sides, 0.3, 3, 0.01],
        back: [RING.back, 0.1, 2, 0.01],
        blur: [RING.blur, 0, 12, 0.1],                     // softness of the pictures at the back
        offsetY: [RING.offsetY, -200, 200, 1],             // moves the ring up or down, px
      },
      Glass: { strip: [72, 0, 100, 1], blur: [18, 0, 60, 1] },   // the logo strip: how solid it is (%) and its blur (px)
      Liquid: { tint: [82, 0, 100, 1], blur: [24, 0, 40, .5], bend: [LQ.bend, 0, 80, 1], showAt: [LQ.showAt, -.4, 1.5, .05] },   // the menu bar's glass: how solid (%), blur (px), how much its edge bends the picture, and how far into the work the toggle comes (screens)
      Button: { press: [.3, .1, 1, .05], pull: [24, 4, 80, 1], bounce: [.35, 0, .95, .05], hold: [.9, .1, 3, .1], glow: [1, 0, 2, .1], disabled: false },                       // shows Get in touch in its disabled state
      Blueprint: { on: BP.on, hold: [BP.hold, .5, 8, .1], speed: [BP.speed, .3, 2, .05] },   // the framed words in the headline: pause between changes (s), drawing speed
      Reveal: {
        style: sel([{ value: 'stack', label: 'Stack to ring' }, { value: 'fly', label: 'Fly in (current)' }], window.FOLIO_REVEAL || 'stack'),
        build: [RV.build, 0.8, 6, 0.1],                   // the logo is constructed, seconds
        hold: [RV.hold, 0, 1.5, 0.05],                    // how long the stack is seen before it opens
        spread: [RV.spread, 0, 1.5, 0.05],                // time between the first and the last card leaving
        open: [RV.open, 0.3, 2.5, 0.05],                  // each card's travel time
        stackWidth: [RV.stackWidth, 0.05, 0.4, 0.005],    // card width in the stack, share of the window width
        fan: [RV.fan, 0, 120, 1],                         // how far the cards behind stick out above the top one, px
        swirl: [RV.swirl, -90, 90, 1],                    // how much the cards curve on their way out, degrees
        textAt: [RV.textAt, 0, 1, 0.05],                  // when the headline comes in: lower = sooner
        playAgain: { type: 'action' },
      },
      Statement: { guides: true },                         // the guide lines behind the paragraph
      Work: {
        layout: sel([{ value: 'mix', label: 'Mixed sizes' }, { value: 'rows', label: 'Rows' }, { value: 'masonry', label: 'Masonry' }, { value: 'grid', label: 'Grid' }], window.FOLIO_WORKS || 'mix'),
        hover: sel([{ value: 'lines', label: 'Lines' }, { value: 'scrub', label: 'Scrub' }, { value: 'both', label: 'Both' }, { value: 'off', label: 'Off' }], window.FOLIO_HOVER || 'lines'),
        filter: window.FOLIO_FILTER !== false,            // the All / Projects / Lab toggle beside the menu bar
        replayDrawing: { type: 'action' },
        phoneView: { type: 'action' },
      },
    }, { id: 'folio-preview-v13', persist: true, onAction: path => {
      if (String(path).includes('playAgain')) startIntro();
      if (String(path).includes('replay')){ const w = $('works'); scrollTo({ top: w.offsetTop, behavior: 'instant' }); setTimeout(() => window.FOLIO_GRID_REPLAY && window.FOLIO_GRID_REPLAY(), 250); }
      if (String(path).includes('phone')) window.FOLIO_PHONE_VIEW && window.FOLIO_PHONE_VIEW();
    } });
    let rvKey = '', rvT = 0;
    pk.subscribe(p => {
      for (const k in p.Blueprint) BP[k] = p.Blueprint[k];
      for (const k in ctaButton.opt) ctaButton.opt[k] = p.Button[k];
      ['cta', 'dockCta'].forEach(id => p.Button.disabled ? $(id).setAttribute('aria-disabled', 'true') : $(id).removeAttribute('aria-disabled'));
      { const st = document.documentElement.style; st.setProperty('--glass-tint', p.Glass.strip + '%'); st.setProperty('--glass-blur', p.Glass.blur + 'px'); }
      { const { playAgain, style, ...n } = p.Reveal, key = JSON.stringify([style, n]); window.FOLIO_REVEAL = style; Object.assign(RV, n);
        try { localStorage.setItem('heroReveal', style); } catch(e){}
        if (rvKey && rvKey !== key){ clearTimeout(rvT); rvT = setTimeout(startIntro, 350); }     // a changed setting plays the reveal again
        rvKey = key; }
      if (p.Liquid){ const st = document.documentElement.style; st.setProperty('--lq-tint', p.Liquid.tint + '%'); st.setProperty('--lq-blur', p.Liquid.blur + 'px'); LQ.showAt = p.Liquid.showAt; if (LQ.bend !== p.Liquid.bend){ LQ.bend = LQ.dark.bend = p.Liquid.bend; liquidBar.refresh(); } }
      window.FOLIO_HERO = p.Hero.version; Object.assign(RING, p.Orbit); RING.cards = p.Orbit.pictures ?? RING.cards; RING.cardWidth = p.Orbit.pictureWidth ?? RING.cardWidth; window.FOLIO_WORKS = p.Work.layout; window.FOLIO_GUIDES = p.Statement?.guides ?? true; window.FOLIO_FILTER = p.Work.filter ?? true;
      window.FOLIO_HOVER = p.Work.hover; window.FOLIO_HOVER_SET && window.FOLIO_HOVER_SET(p.Work.hover);
      try { localStorage.setItem('heroVar5', p.Hero.version); localStorage.setItem('workLayout2', p.Work.layout); localStorage.setItem('workHover2', p.Work.hover); } catch(e){}
      if (V) applyStatic(V);
    });
  }
  kit.subscribe(applyStatic);
  let introSkipped = false, skipAt = 0, skipIt = 0;
  const skipIntro = () => { if (V && !introDone && !introSkipped && introStart > 0 && introStart < Infinity){
    introSkipped = true; skipAt = performance.now(); skipIt = (skipAt - introStart)/1000; lock(false); } };
  ['keydown','wheel','touchstart','pointerdown'].forEach(t => addEventListener(t, skipIntro, { passive:true }));
  // the logo starts drawing in the centre straight away; the works fly in after it, as blurred copies if their files aren't in yet:
  // those are part of the page, so nothing waits for the network.
  let imagesReady = false;
  function begin(){
    let seen = false; try{ seen = sessionStorage.getItem('orbitIntroSeen') === '1'; }catch(e){}
    introStart = (seen && V && V.Intro.oncePerSession) ? -1e9 : performance.now();
    const decodes = cards.filter(c=>c.img).map(c => c.img.decode().catch(()=>{}));
    Promise.race([Promise.all(decodes), new Promise(r => setTimeout(r, 1000))]).then(() => { imagesReady = true; });
  }
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', begin); else begin();
  requestAnimationFrame(frame);
  requestAnimationFrame(pvSync);   // a shared #project-… link opens straight on that project
  // client logos: copied (hidden from screen readers) until the line is a set longer than the widest screen, so the loop has no seam and no gap
  { const tr = document.getElementById('logoTrack');
    if (tr && !tr.dataset.looped){ tr.dataset.looped = '1';
      const set = [...tr.children], n = 1 + Math.ceil(Math.max(screen.width, innerWidth) / 700); tr.style.setProperty('--n', n);   // a set is a little over 700px
      for (let k = 1; k < n; k++) set.forEach(li => { const c = li.cloneNode(true); c.setAttribute('aria-hidden', 'true'); c.querySelector('.sr-only')?.remove(); tr.appendChild(c); }); } }
