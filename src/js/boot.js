  // ---- preview panel (DialKit; only where window.FOLIO_PREVIEW is set, never on the site): hero version, the ring's sizes,
  // work layout and hover. Choices apply live and are also kept for the phone view, which reads them on load.
  if (previewOn){
    const V0 = cfgDefaults(cfg);
    const sel = (options, def) => ({ type: 'select', options, default: def });
    const pk = DialKit.createDialKit('Preview', {
      Hero: { version: sel([{ value: 'ring', label: 'Ring' }, { value: 'current', label: 'Current site' }], 'ring') },
      Ring: {
        radius: [V0.Layout.radius, 0.3, 1.6, 0.01],        // size of the ring
        tilt: [V0.Layout.tilt, 0, 70, 1],                  // how far the ring leans back
        cardWidth: [V0.Cards.width, 80, 720, 1],           // card width, px
        front: [V0['Size by position'].front, 0.3, 3, 0.01],   // card size at the front, sides and back of the ring
        sides: [V0['Size by position'].sides, 0.3, 3, 0.01],
        back: [V0['Size by position'].back, 0.1, 2, 0.01],
        offsetY: [RING.offsetY, -200, 200, 1],             // moves the ring up or down, px
      },
      Work: {
        layout: sel([{ value: 'rows', label: 'Rows' }, { value: 'masonry', label: 'Masonry' }, { value: 'grid', label: 'Grid' }], window.FOLIO_WORKS || 'rows'),
        hover: sel([{ value: 'lines', label: 'Lines' }, { value: 'scrub', label: 'Scrub' }, { value: 'both', label: 'Both' }, { value: 'off', label: 'Off' }], window.FOLIO_HOVER || 'lines'),
        replayDrawing: { type: 'action' },
        phoneView: { type: 'action' },
      },
    }, { id: 'folio-preview-v5', persist: true, onAction: path => {
      if (String(path).includes('replay')){ const w = $('works'); scrollTo({ top: w.offsetTop, behavior: 'instant' }); setTimeout(() => window.FOLIO_GRID_REPLAY && window.FOLIO_GRID_REPLAY(), 250); }
      if (String(path).includes('phone')) window.FOLIO_PHONE_VIEW && window.FOLIO_PHONE_VIEW();
    } });
    pk.subscribe(p => {
      window.FOLIO_HERO = p.Hero.version; Object.assign(RING, p.Ring); window.FOLIO_WORKS = p.Work.layout;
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
  // the logo starts drawing in the centre straight away; the works only fly in once their images are decoded.
  // If they're not ready when the logo finishes, the logo simply holds in the centre until they are.
  let imagesReady = false;
  function begin(){
    let seen = false; try{ seen = sessionStorage.getItem('orbitIntroSeen') === '1'; }catch(e){}
    introStart = (seen && V && V.Intro.oncePerSession) ? -1e9 : performance.now();
    const decodes = cards.filter(c=>c.img).map(c => c.img.decode().catch(()=>{}));
    Promise.race([Promise.all(decodes), new Promise(r => setTimeout(r, 4000))]).then(() => { imagesReady = true; });
  }
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', begin); else begin();
  requestAnimationFrame(frame);
  requestAnimationFrame(pvSync);   // a shared #project-… link opens straight on that project
  // client logos: a second copy (hidden from screen readers) so the loop runs without a seam
  { const tr = document.getElementById('logoTrack');
    if (tr && !tr.dataset.looped){ tr.dataset.looped = '1';
      [...tr.children].forEach(li => { const c = li.cloneNode(true); c.setAttribute('aria-hidden', 'true'); c.querySelector('.sr-only')?.remove(); tr.appendChild(c); }); } }
