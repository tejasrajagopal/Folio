  // ==== ABOUT ==============================================================================================================
  // ---- the sky. One canvas for the page; paused whenever the sheet covers it. In the opening the sun is the theme switch:
  // drag it below the horizon and the site goes dark, press the switch and the sun sets by itself. At the end it rises with the scroll.
  const hero = $('hero'), end = $('end'), DAY = 18.4, NIGHT = 23, MARK = [...document.querySelectorAll('.dock-logo path')].map(p => p.getAttribute('d')).join(' ');
  let field = null, live = false, mode = '', heroHour = isDark() ? NIGHT : DAY, info = null, touched = false;
  try {
    const q = new URLSearchParams(location.search).get('q');
    field = GoldenField.createField($('sky'), { hour: heroHour, quality: q || 'auto', fadeIn: 900, cursor: { strength: 1.15, radius: 1.5 }, clouds: .6 });
    const slider = GoldenField.attachSkySlider(field, { haptics: true, snap: .035 }); void slider;
    $('sky').querySelector('input') && $('sky').setAttribute('aria-hidden', 'false');
    field.ready.then(ok => { live = !!ok; if (!ok) return;
      $('clock').hidden = false; $('hint').hidden = false; field.subscribe(onSky); });
  } catch(e){ field = null; }

  const clockT = $('clockT'); let digits = [];
  '00:00'.split('').forEach(c => { const s = document.createElement('span'); if (c === ':') s.textContent = ':'; else { const b = document.createElement('b'); b.innerHTML = '0123456789'.split('').join('<br>'); s.append(b); digits.push(b); } clockT.append(s); });
  let shownPhase = '', shownClock = '';
  function onSky(i){
    info = i;
    if (mode !== 'hero') return;
    heroHour = i.hour;
    const five = String(Math.floor(i.hour)).padStart(2, '0') + String(Math.floor(i.hour%1*60)).padStart(2, '0');
    if (five !== shownClock){ shownClock = five; digits.forEach((b, k) => { b.style.transform = `translateY(${-five[k]*10}%)`; }); }
    if (i.phase !== shownPhase){ shownPhase = i.phase; $('phase').textContent = i.phase; }
    if (i.elevation < -9 && !isDark()) setTheme(true); else if (i.elevation > -4 && isDark()) setTheme(false);      // the gap stops it flickering at dusk
    if (field._sl.drag && !touched){ touched = true; $('hint').classList.add('off'); }
    if (!touched){ const a = field._arc(), th = Math.PI*(1 - field._sl.u); const x = a.cx + a.rx*Math.cos(th), y = a.cy - a.ry*Math.sin(th), h = $('hint'), w = h.offsetWidth;
      const right = x + 26 + w <= innerWidth - 12;                     // no room beside the sun: the label goes on its other side
      h.style.transform = `translate(${Math.max(12, right ? x + 26 : x - 26 - w).toFixed(1)}px,${Math.max(14, y - 7).toFixed(1)}px)`; }
  }
  const goHour = h => { if (live && mode === 'hero'){ field.setHour(h, { animate: !reduce, duration: 2.2 }); return !reduce || (setTheme(h === NIGHT), true); } heroHour = h; return false; };
  let askT = 0;
  themeAsk = dark => { const took = goHour(dark ? NIGHT : DAY); clearTimeout(askT);                    // the switch must never wait on a slow machine's sunset
    if (took) askT = setTimeout(() => { if (isDark() !== dark && mode === 'hero' && !field._sl.drag){ field.setHour(dark ? NIGHT : DAY); setTheme(dark); } }, 2600); return took; };
  $('now').addEventListener('click', () => { const [h, m] = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date()).split(':').map(Number);
    clearTimeout(askT); touched = true; $('hint').classList.add('off'); field.setHour(h%24 + m/60, { animate: true, duration: 2.6 }); });

  let endP = 0;
  const logoBox = () => { const w = innerWidth < innerHeight ? 240 : 182; return [48.8 - w/2 - LOGO_NUDGE*w, 0, w, 50]; }, LOGO_NUDGE = 0;   // more room around the mark = a smaller mark
  function skyScroll(){
    if (!field) return;
    const vh = innerHeight, hr = hero.getBoundingClientRect(), er = end.getBoundingClientRect(), hv = hr.bottom > 0, ev = er.top < vh;
    const next = hv ? 'hero' : ev ? 'end' : 'none';
    if (next !== mode){ mode = next;
      if (next === 'none') field.pause(); else field.resume();
      if (next === 'hero') field.setHour(heroHour);
      if (live || next !== 'hero') field.set({ symbol: { enabled: next === 'end', path: MARK, viewBox: logoBox(), material: { color: [1, .5, .24], glowColor: [1, .3, .07], glow: .95 } } }); }
    field._sl.on = live && hr.bottom > vh*.8 ? 1 : 0;                                       // the sun can only be caught while it's in view
    hero.style.setProperty('--gone', clamp(-hr.top/vh));
    if (mode === 'end'){ endP = clamp((vh - er.top)/er.height); field.setHour(lerp(4.1, 6.5, endP*endP*(3 - 2*endP))); }
  }
  addEventListener('scroll', skyScroll, { passive: true }); addEventListener('resize', skyScroll); field && field.ready.then(skyScroll); skyScroll();

  // ---- the headline is planted in the same meadow: letters lean with the wind and bend away from the cursor
  const H = letters($('line')).map((el, i) => ({ el, i, a: 0, v: 0, x: 0, y: 0 })), cur = { x: -1e4, y: -1e4, vx: 0, vy: 0 };
  const plant = () => H.forEach(l => { l.el.style.transform = ''; const r = l.el.getBoundingClientRect(); l.x = r.left + r.width/2 + scrollX; l.y = r.top + r.height*.6 + scrollY; });
  plant(); document.fonts && document.fonts.ready.then(plant); addEventListener('resize', plant);
  addEventListener('pointermove', e => { if (e.pointerType === 'touch' && !e.isPrimary) return; const vx = e.clientX - cur.x, vy = e.clientY - cur.y; if (cur.x > -1e3){ cur.vx += clamp(vx, -60, 60)*.5; cur.vy += clamp(vy, -60, 60)*.5; } cur.x = e.clientX; cur.y = e.clientY; }, { passive: true });
  if (!reduce) whileSeen(hero, (dt, t) => {
    cur.vx *= Math.exp(-dt*7); cur.vy *= Math.exp(-dt*7);
    for (const l of H){
      const dx = l.x - cur.x - scrollX, dy = l.y - cur.y - scrollY, near = Math.exp(-(dx*dx + dy*dy)/(150*150));
      const wind = 1.5*Math.sin(t*.9 - l.x*.006) + 1.1*Math.sin(t*2.1 - l.x*.011 + l.i);
      const push = wind + near*(cur.vx*1.15 + Math.sign(dx || 1)*7);
      l.v += ((push - l.a)*120 - l.v*9)*dt; l.a += l.v*dt;                                  // a loose spring: it overshoots once, like a stalk
      l.el.style.transform = `rotate(${l.a.toFixed(2)}deg) skewX(${(-l.a*.35).toFixed(2)}deg)`;
    }
  });

  // ---- seeds by day, fireflies by night. A click in the meadow shakes some loose
  const cv = $('motes'), g = cv.getContext('2d'), M = []; let W = 0, Ht = 0, D = 1;
  const fit = () => { D = Math.min(2, devicePixelRatio || 1); W = innerWidth; Ht = innerHeight; cv.width = W*D; cv.height = Ht*D; }; fit(); addEventListener('resize', fit);
  const mote = (x, y, burst) => { const a = Math.random()*Math.PI*2, s = burst ? 40 + Math.random()*170 : 0;
    M.push({ x, y, vx: Math.cos(a)*s, vy: Math.sin(a)*s - (burst ? 90 : 0), r: Math.random(), t: 0, life: burst ? 5 + Math.random()*5 : 12 + Math.random()*10, ph: Math.random()*6.28 }); if (M.length > 150) M.shift(); };
  const motesOn = () => mode !== 'none' && live;
  function motes(dt, t){
    g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, Ht); if (!motesOn()) { M.length = 0; return; }
    const night = info ? clamp((-info.elevation - 3)/8) : 0, want = night > .5 ? 26 : 9;
    if (M.length < want && Math.random() < dt*6) mote(Math.random()*W, night > .5 ? Ht*(.62 + Math.random()*.34) : Ht*(.45 + Math.random()*.5));
    const clip = mode === 'hero' ? hero.getBoundingClientRect() : end.getBoundingClientRect();
    g.save(); g.beginPath(); g.rect(0, clip.top, W, clip.height); g.clip();
    for (let i = M.length; i--;){ const m = M[i]; m.t += dt; if (m.t > m.life || m.x < -40 || m.x > W + 40){ M.splice(i, 1); continue; }
      const dx = cur.x - m.x, dy = cur.y - m.y, d = Math.hypot(dx, dy) + 1, k = Math.exp(-d*d/(130*130));
      const wx = lerp(26, 5, night) + Math.sin(t*.7 + m.ph)*18, wy = Math.sin(t*1.3 + m.ph*2)*lerp(9, 16, night) - lerp(7, 1, night);
      m.vx += ((wx - m.vx)*1.4 + cur.vx*k*22 + (night > .5 ? dx/d*k*150 : -dx/d*k*90))*dt; m.vy += ((wy - m.vy)*1.4 + cur.vy*k*22 + (night > .5 ? dy/d*k*150 : -dy/d*k*90))*dt;
      m.x += m.vx*dt; m.y += m.vy*dt;
      const fade = Math.min(1, m.t*1.6, (m.life - m.t)*.7);
      if (night > .02){ const blink = .35 + .65*Math.pow(.5 + .5*Math.sin(t*(1 + m.r*1.6) + m.ph), 2), R = 13 + m.r*9, a = fade*night*blink, gr = g.createRadialGradient(m.x, m.y, 0, m.x, m.y, R);
        gr.addColorStop(0, `rgba(255,236,170,${a})`); gr.addColorStop(.12, `rgba(255,190,90,${a*.75})`); gr.addColorStop(1, 'rgba(255,140,40,0)'); g.fillStyle = gr; g.fillRect(m.x - R, m.y - R, 2*R, 2*R); }
      if (night < .98){ const a = fade*(1 - night)*.9, s = 5 + m.r*5, tilt = Math.atan2(m.vy, m.vx)*.35 + Math.sin(t + m.ph)*.3; g.save(); g.translate(m.x, m.y); g.rotate(tilt); g.strokeStyle = `rgba(255,252,240,${a})`; g.lineWidth = .8; g.beginPath();
        for (let q = -3; q <= 3; q++){ g.moveTo(0, 0); g.lineTo(Math.sin(q*.36)*s, -Math.cos(q*.36)*s); } g.moveTo(0, 0); g.lineTo(0, s*.9); g.stroke(); g.fillStyle = `rgba(120,84,40,${a})`; g.beginPath(); g.ellipse(0, s, .9, 2, 0, 0, 7); g.fill(); g.restore(); }
    }
    g.restore();
  }
  if (!reduce){ let last = 0; const loop = t => { const dt = Math.min(.05, (t - last)/1000); last = t; if (mode !== 'none' || M.length) motes(dt, t/1000); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
    [hero, end].forEach(s => s.addEventListener('click', e => { if (e.target.closest('a,button') || (field && field._sl.hover)) return; for (let i = 0; i < 16; i++) mote(e.clientX, e.clientY, true); })); }

  // ---- the story reads itself in: each word goes from faint to full as it passes the reading line
  const words = [];
  ['say', 'say2'].forEach(id => { const p = $(id); [...p.childNodes].forEach(n => { if (n.nodeType === 1){ words.push(n); n.classList.add('t'); return; }
    const f = document.createDocumentFragment(); n.textContent.split(/(\s+)/).forEach(w => { if (!w.trim()){ f.append(w); return; } const s = document.createElement('span'); s.className = 't'; s.textContent = w; words.push(s); f.append(s); }); n.replaceWith(f); }); });
  function read(){ const vh = innerHeight; for (const p of [$('say'), $('say2')]){ const r = p.getBoundingClientRect(); if (r.bottom < -50 || r.top > vh + 50) continue;
      const own = words.filter(w => p.contains(w)), k = clamp((vh*.86 - r.top)/(r.height + vh*.3)); own.forEach((w, i) => w.style.setProperty('--o', reduce ? 1 : (.16 + .84*clamp(k*own.length*1.15 - i)).toFixed(2))); } }
  addEventListener('scroll', read, { passive: true }); addEventListener('resize', read); read();

  // ---- three toys
  document.querySelectorAll('.toy').forEach(b => { const t = b.textContent; b.setAttribute('aria-label', t); b.innerHTML = [...t].map((c, i) => `<i aria-hidden="true" style="--i:${i}">${c}</i>`).join(''); });
  const toy = n => document.querySelector(`[data-toy="${n}"]`), spin = (b, ms) => { b.classList.add('on'); clearTimeout(b._t); b._t = setTimeout(() => b.classList.remove('on'), ms); };
  // music: every letter is a note, played where you press; the word plays itself from the keyboard
  let ac = null, step = 0; const SCALE = [261.63, 311.13, 349.23, 392, 466.16, 523.25];
  function pluck(k, x, y){
    try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); const t = ac.currentTime, out = ac.createGain(); out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(.16, t + .008); out.gain.exponentialRampToValueAtTime(.0004, t + 1.3); out.connect(ac.destination);
      [[1, 'triangle', 1], [2, 'sine', .35], [3.01, 'sine', .1]].forEach(([m, type, v]) => { const o = ac.createOscillator(), a = ac.createGain(); o.type = type; o.frequency.value = SCALE[k%SCALE.length]*m; a.gain.value = v; o.connect(a).connect(out); o.start(t); o.stop(t + 1.4); }); } catch(e){}
    if (reduce) return; const n = document.createElement('span'); n.className = 'note'; n.textContent = '♪♫'[k%2]; document.body.append(n);
    n.animate([{ transform: `translate(${x}px,${y}px) scale(.4)`, opacity: 0 }, { opacity: 1, offset: .15 }, { transform: `translate(${x + (Math.random()*90 - 45)}px,${y - 130 - Math.random()*50}px) rotate(${Math.random()*50 - 25}deg) scale(1.1)`, opacity: 0 }], { duration: 1500, easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = () => n.remove();
  }
  toy('music').addEventListener('click', e => { const b = toy('music'); spin(b, 1400); const i = [...b.children].indexOf(e.target), r = (i >= 0 ? e.target : b).getBoundingClientRect(); pluck(i >= 0 ? i : step++, r.left + r.width/2 - 8, r.top - 10); });
  // book: pages come loose
  toy('book').addEventListener('click', () => { const b = toy('book'); b.classList.remove('on'); void b.offsetWidth; spin(b, 1100); if (reduce) return; const r = b.getBoundingClientRect();
    for (let i = 0; i < 9; i++){ const p = document.createElement('span'); p.className = 'leaf'; document.body.append(p); const x = r.left + r.width*Math.random() - 13, y = r.top, dx = (Math.random() - .5)*420, up = 90 + Math.random()*150, ro = () => `rotateX(${Math.random()*500 - 250}deg) rotateY(${Math.random()*600 - 300}deg) rotate(${Math.random()*160 - 80}deg)`;
      p.animate([{ transform: `translate(${x}px,${y}px) scale(.5)`, opacity: 0, easing: 'cubic-bezier(.1,.7,.4,1)' }, { transform: `translate(${x + dx*.6}px,${y - up}px) ${ro()}`, opacity: 1, offset: .32, easing: 'ease-in-out' }, { transform: `translate(${x + dx*.75}px,${y - up*.2 + 60}px) ${ro()}`, opacity: 1, offset: .65, easing: 'ease-in-out' }, { transform: `translate(${x + dx}px,${y + 330}px) ${ro()}`, opacity: 0 }],
        { duration: 2300 + Math.random()*900, delay: i*35, fill: 'backwards' }).onfinish = () => p.remove(); } });
  // paneer: real blocks with weight (Matter.js, loaded the first time they're needed). Pick them up, throw them, stack them
  const pit = $('pit'); let box = null, cubes = [], held = null, seeded = false;
  const tally = () => { const n = cubes.length; $('protein').textContent = n ? `${n} cubes, about ${Math.round(n*1.8)} g of protein` : ''; };
  async function drop(n){
    try { await loadPhysics(); } catch(e){ return; } const X = window.Matter; if (!X) return;
    if (!box){ box = { e: X.Engine.create({ gravity: { x: 0, y: 1.1 } }), walls: [] }; walls(); new ResizeObserver(walls).observe(pit); if (reduce) for (let i = 0; i < 1; i++) X.Engine.update(box.e, 16); }
    const w = pit.clientWidth, z = w < 500 ? 44 : 58, at = clamp((toy('paneer').getBoundingClientRect().left - pit.getBoundingClientRect().left)/w, .12, .88)*w;
    for (let i = 0; i < n && cubes.length < 48; i++){ const el = document.createElement('div'), s = z*(.86 + Math.random()*.28); el.className = 'cube' + (Math.random() < .4 ? ' sear' : ''); el.style.setProperty('--z', s + 'px'); pit.append(el);
      const b = X.Bodies.rectangle(clamp(at + (Math.random() - .5)*w*.5, s, w - s), -60 - i*62, s, s, { chamfer: { radius: s*.12 }, restitution: .18, friction: .55, density: .0012, angle: Math.random()*2 }); b.el = el; b.s = s; X.Composite.add(box.e.world, b); cubes.push(b);
      el.addEventListener('pointerdown', e => { e.preventDefault(); const r = pit.getBoundingClientRect(); el.setPointerCapture(e.pointerId); held = X.Constraint.create({ pointA: { x: e.clientX - r.left, y: e.clientY - r.top }, bodyB: b, pointB: { x: 0, y: 0 }, stiffness: .12, damping: .12, length: 0 }); held.id = e.pointerId; X.Composite.add(box.e.world, held); });
      el.addEventListener('pointermove', e => { if (!held || held.id !== e.pointerId) return; const r = pit.getBoundingClientRect(); held.pointA = { x: clamp(e.clientX - r.left, 0, w), y: Math.max(-40, e.clientY - r.top) }; });
      const let_ = () => { if (held){ X.Composite.remove(box.e.world, held); held = null; } }; el.addEventListener('pointerup', let_); el.addEventListener('pointercancel', let_); }
    tally(); if (reduce){ for (let i = 0; i < 400; i++) X.Engine.update(box.e, 16); place(); }
  }
  function walls(){ const X = window.Matter, w = pit.clientWidth, h = pit.clientHeight; if (!w) return; X.Composite.remove(box.e.world, box.walls); const o = { isStatic: true, friction: .8 };
    box.walls = [X.Bodies.rectangle(w/2, h + 50, w + 400, 100, o), X.Bodies.rectangle(-50, h/2 - 1500, 100, h + 3200, o), X.Bodies.rectangle(w + 50, h/2 - 1500, 100, h + 3200, o)]; X.Composite.add(box.e.world, box.walls);
    cubes.forEach(b => { if (b.position.x > w || b.position.y > h) X.Body.setPosition(b, { x: Math.min(b.position.x, w - b.s), y: Math.min(b.position.y, h - b.s) }); }); }
  const place = () => cubes.forEach(b => { b.el.style.transform = `translate(${(b.position.x - b.s/2).toFixed(1)}px,${(b.position.y - b.s/2).toFixed(1)}px) rotate(${b.angle.toFixed(3)}rad)`; });
  toy('paneer').addEventListener('click', () => { spin(toy('paneer'), 700); seeded = true; drop(6); });
  let bank = 0, sy = scrollY;
  whileSeen(pit, dt => { if (!seeded && pit.getBoundingClientRect().top < innerHeight*.8){ seeded = true; drop(9); } if (!box || reduce) return;
    const X = window.Matter, v = scrollY - sy; sy = scrollY; if (Math.abs(v) > 30) cubes.forEach(b => X.Body.applyForce(b, b.position, { x: (Math.random() - .5)*b.mass*.004, y: -b.mass*Math.min(.018, Math.abs(v)*.00012) }));   // a hard scroll shakes the tray
    bank = Math.min(bank + dt*1000, 60); for (; bank >= 1000/120; bank -= 1000/120) X.Engine.update(box.e, 1000/120); place(); });

  // ---- work history: the row under the cursor (or the one passing the middle of the screen) sets the year, the picture and the words
  const jobs = [...document.querySelectorAll('.job')], list = $('jobs'), yearEl = $('year'), wrap = $('peekW'); let at = -1;
  '2025'.split('').forEach((_, k) => { const s = document.createElement('span'), b = document.createElement('b'); b.style.setProperty('--k', k); b.innerHTML = [...'0123456789'].map(d => `<u>${d}</u>`).join(''); s.append(b); yearEl.append(s); });
  function pick(i, from){
    if (i === at) return; const up = i < at; at = i; const j = jobs[i]; jobs.forEach(x => x.classList.toggle('on', x === j)); if (from != null) j.style.setProperty('--from', from);
    [...j.dataset.y].forEach((d, k) => { yearEl.children[k].firstChild.style.transform = `translateY(${-d*10}%)`; });
    $('peekD').textContent = j.querySelector('p').textContent;
    const p = document.createElement('div'), m = j.dataset.m; p.className = 'pane';
    if (m.startsWith('logo:')) p.append($('logo-' + m.slice(5)).content.cloneNode(true)); else if (m){ p.classList.add('pic'); const im = new Image(); im.src = m; im.alt = ''; p.append(im); } else { const s = document.createElement('strong'); s.textContent = j.querySelector('b').textContent; p.append(s); }
    wrap.append(p); const old = [...wrap.children].slice(0, -1);
    if (reduce || !old.length){ old.forEach(o => o.remove()); return; }
    p.animate([{ clipPath: up ? 'inset(0 0 100% 0)' : 'inset(100% 0 0 0)' }, { clipPath: 'inset(0)' }], { duration: 700, easing: 'cubic-bezier(.19,1,.22,1)' }).onfinish = () => old.forEach(o => o.remove());
  }
  let hovering = false;
  jobs.forEach((j, i) => { j.addEventListener('pointerenter', e => { if (e.pointerType !== 'mouse') return; hovering = true; list.classList.add('act'); const r = j.getBoundingClientRect(); pick(i, clamp((e.clientX - r.left)/r.width)*100 + '%'); });
    j.querySelector('button').addEventListener('focus', () => { list.classList.add('act'); pick(i); }); j.querySelector('button').addEventListener('click', () => pick(i)); });
  list.addEventListener('pointerleave', () => { hovering = false; list.classList.remove('act'); }); list.addEventListener('focusout', () => list.classList.remove('act'));
  const mid = () => { if (hovering || list.contains(document.activeElement)) return; const r = list.getBoundingClientRect(), c = innerHeight*.5; if (r.top > innerHeight || r.bottom < 0) return; pick(clamp(Math.floor((c - r.top)/r.height*jobs.length), 0, jobs.length - 1)); };
  addEventListener('scroll', mid, { passive: true }); pick(0);

  // ---- names: weight and heat fall off with distance from the cursor; on touch a slow wave runs through them instead
  const wall = $('wall'), cells = []; [...wall.children].forEach(li => { const t = li.textContent; li.setAttribute('aria-label', t); li.innerHTML = [...t].map(c => `<i aria-hidden="true">${c}</i>`).join(''); [...li.children].forEach(i => cells.push({ i, w: 300, x: 0, y: 0 })); });
  // every letter keeps the room its boldest-but-one weight needs, so the lines never re-wrap as weights change
  const lock = () => { cells.forEach(c => { c.i.style.width = ''; c.i.style.setProperty('--wt', 640); }); const ws = cells.map(c => c.i.getBoundingClientRect().width); cells.forEach((c, k) => { c.i.style.width = ws[k].toFixed(2) + 'px'; c.i.style.setProperty('--wt', 300); c.p = 0; }); map(); };
  const map = () => cells.forEach(c => { const r = c.i.getBoundingClientRect(); c.x = r.left + r.width/2; c.y = r.top + r.height/2 + scrollY; }); let mapped = 0;
  if (!reduce){ document.fonts.ready.then(lock); addEventListener('resize', lock); }
  if (!reduce) whileSeen(wall, (dt, t) => { if (t - mapped > .5){ map(); mapped = t; } const k = 1 - Math.exp(-dt*9), R = fine ? 190 : 150, wx = fine ? cur.x : (Math.sin(t*.5)*.5 + .5)*innerWidth, r = fine ? null : wall.getBoundingClientRect(), wy = fine ? cur.y + scrollY : r.top + scrollY + r.height*(.5 + .5*Math.sin(t*.31));
    for (const c of cells){ const d = Math.hypot(c.x - wx, (c.y - wy)*1.15), n = Math.exp(-d*d/(R*R)), to = 300 + 560*n; c.w += (to - c.w)*k; const v = Math.round(c.w); if (v === c.p) continue; c.p = v; c.i.style.setProperty('--wt', v); const h = clamp((c.w - 420)/400); c.i.style.color = h > .01 ? `color-mix(in srgb,var(--color-accent) ${(h*100).toFixed(0)}%,var(--ink))` : ''; } });

  // ---- résumé sheet
  const sheet = $('cvSheet'); if (fine && !reduce){ const card = sheet.firstElementChild; sheet.addEventListener('pointermove', e => { const r = sheet.getBoundingClientRect(); card.style.setProperty('--rx', ((e.clientX - r.left)/r.width*2 - 1).toFixed(3)); card.style.setProperty('--ry', ((e.clientY - r.top)/r.height*2 - 1).toFixed(3)); });
    sheet.addEventListener('pointerleave', () => { card.style.removeProperty('--rx'); card.style.removeProperty('--ry'); }); }
