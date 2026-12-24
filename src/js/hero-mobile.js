  // ---- framed hero on phones and tablets (html.hero-m): the headline over one endless line of pictures, in the same frame as on desktop.
  // The line drifts by itself and follows a sideways swipe; an up or down swipe on it still scrolls the page. Plain images, no WebGL:
  // only the three or so on screen are moved, and a picture's file is fetched when it is about to come into view (its blurred copy shows until then).
  const HM = { drift: 26, friction: 2.6, max: 2600 };       // px/s when left alone · how fast a throw slows down · fastest throw, px/s
  function pictureRow(row, ids, dir){
    const line = row.firstElementChild;
    let items = [], x = 0, v = HM.drift * dir, pitch = 0, W = 0, grab = null;
    const build = () => { line.innerHTML = ids.map(id => `<li><img src="${blurSrc('orbit', id)}" alt="" draggable="false" decoding="async"></li>`).join('');
      items = [...line.children].map((el, i) => ({ el, id: ids[i], img: el.firstElementChild }));
      const ro = new ResizeObserver(() => { const p = items[0].el.offsetWidth; if (!p) return; x = pitch ? x * p / pitch : (row.clientWidth - p) / 2; pitch = p; W = row.clientWidth; }); ro.observe(row); ro.observe(items[0].el, { box: 'border-box' }); };
    const load = async o => { o.got = true;
      for (const f of [FILES.s, FILES.m]){ const im = new Image(); im.src = `works/orbit/${o.id}${f}`; try { await im.decode(); } catch(e){ continue; } o.img.src = im.src; return; } };
    row.addEventListener('pointerdown', e => { if (e.button) return; grab = { id: e.pointerId, x: e.clientX, t: performance.now(), v: 0 }; });
    row.addEventListener('pointermove', e => { if (!grab || e.pointerId !== grab.id) return;
      if (!grab.on){ if (Math.abs(e.clientX - grab.x) < 4) return; grab.on = true; grab.x = e.clientX; try { row.setPointerCapture(e.pointerId); } catch(err){} }
      const now = performance.now(), dx = e.clientX - grab.x, dt = Math.max(1, now - grab.t) / 1000; x += dx; grab.v = lerp(grab.v, clamp(dx / dt, -HM.max, HM.max), .5); grab.x = e.clientX; grab.t = now; });
    const drop = e => { if (!grab || e.pointerId !== grab.id) return;
      if (grab.on){ v = e.type === 'pointerup' && performance.now() - grab.t < 90 ? grab.v : 0; if (Math.abs(v) > 40) dir = Math.sign(v); } grab = null; };
    ['pointerup', 'pointercancel'].forEach(t => row.addEventListener(t, drop));
    return { tick(dt){
      if (scrollY > innerHeight) return;
      if (!items.length) build();
      if (!pitch) return;
      if (grab) v = 0; else { v = lerp(v, reduce ? 0 : HM.drift * dir, 1 - Math.exp(-HM.friction * dt)); x += v * dt; }
      const total = pitch * items.length;
      items.forEach((o, i) => { const at = (((x + i * pitch + pitch) % total) + total) % total - pitch, seen = at < W;       // wraps while off screen
        if (seen || o.seen) put(o.el, 'transform', `translate3d(${seen ? at.toFixed(1) : -9999}px,0,0)`); o.seen = seen;
        if (!o.got && at < W + pitch) load(o); });
    } };
  }
  // one line; on two screens (html.duo) three shorter ones fill the second screen, neighbours drifting opposite ways
  const heroRow = (() => {
    const one = pictureRow(document.getElementById('hmRow'), ORBIT, -1), wall = document.getElementById('hmWall'); let three = null;
    return { tick(dt){
      if (!duo) return one.tick(dt);
      if (!three){ wall.innerHTML = '<div class="hm-row"><ul></ul></div>'.repeat(3); three = [...wall.children].map((r, k) => pictureRow(r, ORBIT.filter((_, i) => i % 3 === k), k % 2 ? 1 : -1)); }
      three.forEach(r => r.tick(dt)); } };
  })();
