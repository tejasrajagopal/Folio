  // ---------- guy lines ----------
  // Thin lines that hold the orbit's cards, drawn from the same per-frame poses as the cards (one 2D canvas behind
  // them, so cards cover the line ends). Three riggings, chosen in Lines.mode or with ?lines=chain|frame|hub|none:
  //   chain: each card's corners are joined to the next card's, round the ring
  //   frame: a box round the name block; each card is tied to its nearest corners, handing over as it travels
  //   hub:   each card is tied to the name block in the middle
  // Lines draw on after the cards land (front of the ring first), follow the spin and drag, stretch and fade with the
  // cards on the way out, and step back for the case view. Reduced motion: they fade in instead of drawing.
  const LINES = (() => {
    const api = {};
    const forced = (/[?&]lines=(chain|frame|hub|none)\b/.exec(location.search) || [])[1];
    const DEF = { mode:'none', colour:'#bdbdbd', width:1, opacity:1, backFade:0.35, drawIn:0.7, drawSpread:0.6,
                  frameGap:72, frameBox:true, anchorDots:true, hubGap:24 };
    const SIGNS = [[-1,-1],[1,-1],[-1,1],[1,1]];
    let cv = null, ctx = null, W = 0, H = 0, dpr = 1, n = 0, painted = false, mode = 'none', hub = null, hubT = 0;
    const P = [], sil = [0, 0, 0, 0];
    const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t*t*(3 - 2*t); };

    function init(){
      cv = document.createElement('canvas'); cv.className = 'orbit-lines'; cv.setAttribute('aria-hidden', 'true');
      ctx = cv.getContext('2d'); if (!ctx){ cv = null; return false; }
      ring.insertBefore(cv, ring.firstChild);
      resize(); addEventListener('resize', resize);
      return true;
    }
    function resize(){
      W = ring.clientWidth || innerWidth; H = ring.clientHeight || innerHeight; dpr = Math.min(2, devicePixelRatio || 1);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); hubT = 0;
    }
    const wipe = () => { if (painted){ ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); painted = false; } };

    api.mode = v => forced || (v.Lines && v.Lines.mode) || 'none';
    // once per frame, before the card loop
    api.begin = v => { mode = isList(v) ? 'none' : api.mode(v); n = 0; return mode !== 'none'; };
    // one card's final pose: k = its place round the ring, t = depth (0 back → 1 front), a = angle from the front
    api.add = (k, x, y, hw, hh, op, t, a) => {
      if (mode === 'none') return;
      while (P.length <= k) P.push({ on:false, x:0, y:0, hw:0, hh:0, op:0, t:0, a:0 });
      if (k >= n) { for (let i = n; i < k; i++) P[i].on = false; n = k + 1; }
      const p = P[k]; p.on = true; p.x = x; p.y = y; p.hw = hw; p.hh = hh; p.op = op; p.t = t; p.a = a;
    };

    // the two corners of a card that form its outline as seen from (px, py): lines to them never cross the card
    function silhouette(px, py, c){
      let lo = 1e9, hi = -1e9; const dx = c.x - px, dy = c.y - py;
      for (let i = 0; i < 4; i++){
        const qx = c.x + SIGNS[i][0]*c.hw - px, qy = c.y + SIGNS[i][1]*c.hh - py;
        const ang = Math.atan2(dx*qy - dy*qx, dx*qx + dy*qy);
        if (ang < lo){ lo = ang; sil[0] = qx + px; sil[1] = qy + py; }
        if (ang > hi){ hi = ang; sil[2] = qx + px; sil[3] = qy + py; }
      }
    }
    function seg(x0, y0, x1, y1, p, alpha){
      if (alpha < 0.01 || p <= 0) return;
      if (reduce){ alpha *= p; p = 1; }
      ctx.globalAlpha = Math.min(1, alpha);
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + (x1 - x0)*p, y0 + (y1 - y0)*p); ctx.stroke();
    }

    // it: intro clock (s); t0: when the first line starts drawing; fade: 0–1 for everything (case view)
    api.draw = (v, it, t0, fade, now) => {
      if (mode === 'none' || !n || fade < 0.01){ if (cv) wipe(); return; }
      if (!cv && !init()) return;
      const Ln = { ...DEF, ...(v.Lines || {}) };
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.setTransform(dpr, 0, 0, dpr, W/2*dpr, H/2*dpr);
      ctx.strokeStyle = ctx.fillStyle = isDark(v) ? v.Theme.darkFrame : Ln.colour;
      ctx.lineWidth = Ln.width; ctx.lineCap = 'round';
      painted = true;
      const base = Ln.opacity * fade;
      const prog = a => easeOut(clamp((it - t0 - Ln.drawSpread * Math.abs(a) / Math.PI) / Ln.drawIn));
      const depth = t => lerp(Ln.backFade, 1, t);

      // the name block, re-read twice a second (reading layout every frame would force a reflow)
      if (mode !== 'chain' && (!hub || now - hubT > 500)){
        const r = centre.getBoundingClientRect(), sr = stage.getBoundingClientRect();
        hub = { x: r.left + r.width/2 - (sr.left + sr.width/2), y: r.top + r.height/2 - (sr.top + sr.height/2), w: r.width, h: r.height }; hubT = now;
      }

      if (mode === 'chain'){
        for (let k = 0; k < n; k++){
          let A = P[k], B = P[(k + 1) % n]; if (!A.on || !B.on || A === B) continue;
          if (Math.abs(B.a) < Math.abs(A.a)){ const s = A; A = B; B = s; }      // draw from the card nearer the front
          const p = prog(B.a), al = base * Math.min(A.op, B.op) * depth(Math.min(A.t, B.t));
          // matching corners are joined; the cards hide the links that run behind them, so what shows is the outline
          // of each pair: a ribbon stepping from card to card round the ring
          for (let i = 0; i < 4; i++)
            seg(A.x + SIGNS[i][0]*A.hw, A.y + SIGNS[i][1]*A.hh, B.x + SIGNS[i][0]*B.hw, B.y + SIGNS[i][1]*B.hh, p, al);
        }
      }
      else if (mode === 'frame'){
        // a box round the name block; each of its corners holds the cards in its quarter of the page
        const ax = hub.w/2 + Ln.frameGap, ay = hub.h/2 + Ln.frameGap*0.5;
        for (let k = 0; k < n; k++){
          const c = P[k]; if (!c.on) continue;
          const p = prog(c.a), al = base * c.op * depth(c.t), nx = (c.x - hub.x) / (W/2), ny = (c.y - hub.y) / (H/2);
          for (let i = 0; i < 4; i++){
            // the hold eases off as a card crosses into the next quarter, and the next corner picks it up
            const w = ss(-0.12, 0.3, nx*SIGNS[i][0]) * ss(-0.12, 0.3, ny*SIGNS[i][1]);
            if (w < 0.01) continue;
            const px = hub.x + ax*SIGNS[i][0], py = hub.y + ay*SIGNS[i][1];
            silhouette(px, py, c);
            seg(px, py, sil[0], sil[1], p, al*w); seg(px, py, sil[2], sil[3], p, al*w);
          }
        }
        const ia = Math.min(1, base * clamp((it - t0) / 0.4));
        if (Ln.frameBox && ia > 0.01){ ctx.globalAlpha = ia; ctx.strokeRect(hub.x - ax, hub.y - ay, ax*2, ay*2); }
        if (Ln.anchorDots && ia > 0.01){
          ctx.globalAlpha = ia;
          for (let i = 0; i < 4; i++) ctx.fillRect(hub.x + ax*SIGNS[i][0] - 3.5, hub.y + ay*SIGNS[i][1] - 3.5, 7, 7);
        }
      }
      else if (mode === 'hub'){
        const rx = hub.w/2 + Ln.hubGap, ry = hub.h/2 + Ln.hubGap;
        for (let k = 0; k < n; k++){
          const c = P[k]; if (!c.on) continue;
          const p = prog(c.a), al = base * c.op * depth(c.t);
          silhouette(hub.x, hub.y, c);
          for (let j = 0; j < 4; j += 2){
            // lines start on an ellipse round the text, so none of them runs through the name
            const dx = sil[j] - hub.x, dy = sil[j+1] - hub.y, te = 1 / Math.sqrt((dx*dx)/(rx*rx) + (dy*dy)/(ry*ry));
            if (te < 1) seg(hub.x + dx*te, hub.y + dy*te, sil[j], sil[j+1], p, al);
          }
        }
      }
      ctx.globalAlpha = 1;
    };
    api.clear = () => { if (cv) wipe(); };
    return api;
  })();
