  // cache the name-block mark position (reading layout every frame forces a reflow)
  let markRect = null;
  let gridIO = null;
  let cueTopPx = null, cueDirty = true;   // scroll line: top (stage px); length recomputed when layout changes
  // two screens side by side with a hinge between them (Surface Duo; a Fold held half open): html.duo, with where the hinge is in
  // --hl (its left edge) and --hw (its width). The browser reports the two halves; css/fold.css keeps everything off the hinge.
  let duo = null;
  function readFold(){
    const s = window.viewport?.segments || window.visualViewport?.segments || [], de = document.documentElement;
    duo = s.length === 2 && s[1].left > 0 && s[0].top === s[1].top && s[0].width >= 280 && s[1].width >= 280 ? { l: s[0].width, w: s[1].left - s[0].width } : null;
    de.classList.toggle('duo', !!duo); if (duo){ de.style.setProperty('--hl', duo.l + 'px'); de.style.setProperty('--hw', duo.w + 'px'); }
    return duo ? duo.l + '|' + duo.w : '';
  }
  function measureMark(){
    // relative to the stage's centre, not the window's: the window includes the scrollbar gutter, the stage doesn't
    const r = centreMark.getBoundingClientRect(), sr = stage.getBoundingClientRect();
    markRect = { cx: r.left + r.width/2 - (sr.left + (duo ? duo.l : sr.width)/2), cy: r.top + r.height/2 - (sr.top + sr.height/2), w: r.width };
    // the scroll line hangs from "Get in touch" (its resting position: the rise-in offset is taken out)
    const cta = document.getElementById('cta'), cue = document.getElementById('heroCue');
    if (cta && cue && cta.offsetParent){ const cr = cta.getBoundingClientRect(), m = new DOMMatrix(getComputedStyle(cta).transform);
      cueTopPx = Math.round(cr.bottom - m.m42 - sr.top + 24); /* --s-5 below the link */ cue.style.top = cueTopPx + 'px'; cueDirty = true; }
  }
  addEventListener('resize', () => requestAnimationFrame(measureMark));
  document.fonts && document.fonts.ready.then(() => requestAnimationFrame(measureMark));

  function makeCard(inner, i){
    const el = document.createElement('div');
    el.className = 'card';
    el.setAttribute('aria-hidden', 'true');   // decorative: the works are listed in the grid below
    el.innerHTML = `<div class="media">${inner}</div><div class="frame"><b></b><i class="tl"></i><i class="tr"></i><i class="bl"></i><i class="br"></i><span></span></div>`;
    el.addEventListener('pointerenter', () => el._hover = true);
    el.addEventListener('pointerleave', () => el._hover = false);
    ring.appendChild(el);
    return el;
  }
  // render each card's far-away version: cover-cropped to the card shape, greyscaled and blurred, at a small size
  const canFilter = (() => { try { const x = document.createElement('canvas').getContext('2d'); x.filter = 'blur(2px)'; return x.filter === 'blur(2px)'; } catch(e){ return false; } })();
  function buildFar(c, blurPx, grey, ar){
    const img = c.img, cv = c.far; if (!img || !cv || !img.naturalWidth) return false;
    const W = 360, H = Math.max(1, Math.round(W * ar)), x = cv.getContext('2d');
    cv.width = W; cv.height = H;
    const iw = img.naturalWidth, ih = img.naturalHeight, sc = Math.max(W/iw, H/ih), sw = W/sc, sh = H/sc;
    const b = blurPx * W / Math.max(1, c.w);                 // the card's blur, in this canvas's pixels
    if (canFilter){
      x.filter = `grayscale(${grey}) blur(${b.toFixed(2)}px)`;
      x.drawImage(img, (iw-sw)/2 - sw*0.04, (ih-sh)/2 - sh*0.04, sw*1.08, sh*1.08, 0, 0, W, H);   // slight overscan so blurred edges stay filled
    } else {
      // Safari has no canvas filter: blur by scaling down and back up, then greyscale the pixels
      const k = Math.max(1, b*1.6), t = document.createElement('canvas'); t.width = Math.max(1, Math.round(W/k)); t.height = Math.max(1, Math.round(H/k));
      t.getContext('2d').drawImage(img, (iw-sw)/2, (ih-sh)/2, sw, sh, 0, 0, t.width, t.height);
      x.imageSmoothingQuality = 'high'; x.drawImage(t, 0, 0, W, H);
      if (grey > 0){ const d = x.getImageData(0, 0, W, H), p = d.data;
        for (let i = 0; i < p.length; i += 4){ const l = 0.2126*p[i] + 0.7152*p[i+1] + 0.0722*p[i+2]; p[i] += (l-p[i])*grey; p[i+1] += (l-p[i+1])*grey; p[i+2] += (l-p[i+2])*grey; }
        x.putImageData(d, 0, 0); }
    }
    return true;
  }
  let farKey = '';
  function refreshFar(v, force){
    const D = v.Depth, bK = isMobile(v) ? v.Mobile.blur : 1, ar = ASPECT[v.Cards.aspect] || 9/16;
    const key = [D.backBlur*bK, D.backGreyscale, ar, v.Cards.width, isMobile(v)].join('|');
    if (key === farKey && !force) return; farKey = key;
    cards.forEach(c => { if (!c.far) return; c.farOk = false;
      const go = () => { c.farOk = buildFar(c, D.backBlur*bK, D.backGreyscale, ar); };
      if (c.img.complete && c.img.naturalWidth) go(); else c.img.addEventListener('load', go, { once:true }); });
  }
  const cards = [];
  const works = WORKS.map(([id, title]) => ({ id, title, show: true }));   // the work section's tiles; the orbit has its own pictures
  ORBIT.forEach(id => {
    const i = cards.length;
    const el = makeCard(`<img alt="" draggable="false" decoding="async"><canvas class="far"></canvas>`, i);
    const card = { el, img:el.querySelector('img'), far:el.querySelector('canvas.far'), lbl:el.querySelector('.frame span'), id, fig:String(i + 1).padStart(2, '0'), dummy:false };
    cards.push(card);
  });
  for (let d=0; d<MAX_DUMMIES; d++){
    const i = cards.length, n = String(d+1).padStart(2,'0');
    const el = makeCard(`<div class="dlabel">Placeholder ${n}</div>`, i);
    cards.push({ el, img:null, dl:el.querySelector('.dlabel'), lbl:el.querySelector('.frame span'), id:'D'+n, fig:'D'+n, dummy:true, title:'Placeholder '+n });
  }

  // pictures in the hero show at once as a small blurred copy that is part of the page (blur.js); the real file takes its place when it
  // arrives. '-s' is all the ring needs, '' and '-l' are for the larger row. An older browser without AVIF gets the WebP instead.
  const FILES = { s: '-s.avif', m: '.webp', l: '-l.avif' }, RANK = { s: 1, m: 2, l: 3 };
  async function sharpen(c, size){
    if ((c.got || 0) >= RANK[size]) return; c.got = RANK[size];
    for (const f of size === 's' ? [FILES.s, FILES.m] : [FILES[size]]){
      const im = new Image(); im.src = `works/orbit/${c.id}${f}`;
      try { await im.decode(); } catch(e){ continue; }
      if (c.got > RANK[size]) return;                     // a larger one was asked for meanwhile
      c.img.src = im.src; try { await c.img.decode(); } catch(e){}
      c.fresh = true; if (!GL.ok && V) refreshFar(V, true); return;
    }
  }

  // one colour (or an A→B gradient) shared by stroke + handles; each handle takes the gradient's colour at its corner
  function paintFrame(angle){
    const F = V.Frame, r = ring.style;
    const fc = isDark(V) ? V.Theme.darkFrame : F.colour;
    const A = fc, B = F.gradient ? F.colourB : fc;
    r.setProperty('--fc', A); r.setProperty('--fc2', B); r.setProperty('--fa', angle.toFixed(1)+'deg');
    const ar = ASPECT[V.Cards.aspect] || 9/16, a = angle*Math.PI/180;
    const dx = Math.sin(a), dy = -Math.cos(a), L = Math.abs(dx) + Math.abs(ar*dy);
    [['--htl',0,0],['--htr',1,0],['--hbl',0,1],['--hbr',1,1]].forEach(([k,x,y]) => {
      const t = clamp((((x-.5)*dx + (y-.5)*ar*dy) / L) + .5);
      r.setProperty(k, F.gradient ? `color-mix(in oklab, ${B} ${(t*100).toFixed(1)}%, ${A})` : A);
    });
  }
  let gAngle = null;

  const sel = document.createElement('div');
  sel.className = 'card-select';
  sel.innerHTML = '<div class="frame"><b></b><i class="tl"></i><i class="tr"></i><i class="bl"></i><i class="br"></i><span></span></div>';
  ring.appendChild(sel);
  const selLbl = sel.querySelector('span');

  const isMobile = v => !!duo || innerWidth < (v ? v.Mobile.breakpoint : 1024);
  let wasMobile = null, fold = readFold();
  const refold = () => { const f = readFold(); if (f !== fold){ fold = f; if (V) applyStatic(V); } };      // opened, closed or turned
  addEventListener('resize', refold); matchMedia('(horizontal-viewport-segments: 2)').addEventListener('change', refold);
  addEventListener('resize', () => { if (V && isMobile(V) !== wasMobile){ applyStatic(V); } });
  { let t = 0; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => { if (V && document.documentElement.classList.contains('hero-x')) applyStatic(V); }, 180); }); }   // the framed hero's ring is fitted to the window
  addEventListener('resize', () => { const g = document.getElementById('worksGrid'); if (V && g && g.dataset.small && g.dataset.small !== String(innerWidth < 600)) applyStatic(V); });   // the work grid: drawn again when a phone's one column applies or stops applying

