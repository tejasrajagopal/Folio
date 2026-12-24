  // ==== PROCESS ============================================================================================================
  // ---- chaos into order: every line of a square grid starts loose, somewhere near its place and at any angle. Scrolling settles
  // them; the cursor settles the ones around it, for as long as it's there. At the end of the scroll the grid is whole.
  const mess = $('mess'), cv = $('lines'), g = cv.getContext('2d'); let L = [], W = 0, H = 0, D = 1, C = 64, grow = 0, shown = 0;
  const seed = n => { const x = Math.sin(n*127.1 + 311.7)*43758.5453; return x - Math.floor(x); };
  function lay(){ const r = cv.getBoundingClientRect(); D = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; cv.width = Math.round(W*D); cv.height = Math.round(H*D);
    C = W < 600 ? 44 : 64; const nx = Math.ceil(W/2/C), ny = Math.ceil(H/2/C); L = []; let n = 0;
    for (let i = -nx; i <= nx; i++) for (let j = -ny; j <= ny; j++) for (const v of [0, 1]){ n++;
      const x = W/2 + i*C + (v ? 0 : C/2), y = H/2 + j*C + (v ? C/2 : 0), a = v ? Math.PI/2 : 0, s = 1.6*C;
      L.push({ x, y, a, ox: (seed(n) - .5)*2*s, oy: (seed(n + .5) - .5)*2*s, oa: (seed(n + .25) - .5)*Math.PI*1.7, len: .45 + seed(n + .75)*.9, d: seed(n + .1)*.45, ph: seed(n + .9)*6.28, n: 0 }); } }
  const pt = { x: -1e4, y: -1e4 };
  addEventListener('pointermove', e => { pt.x = e.clientX; pt.y = e.clientY; }, { passive: true }); document.addEventListener('mouseleave', () => { pt.x = -1e4; });
  const order = () => reduce ? 1 : clamp((scrollY - mess.offsetTop)/Math.max(1, mess.offsetHeight - innerHeight)*1.12);
  const smooth = v => v*v*(3 - 2*v); let hot = '249,76,13', ink = '20,20,20';
  const tint = () => { hot = isDark() ? '255,106,36' : '249,76,13'; ink = isDark() ? '240,238,233' : '20,20,20'; };
  function rule(dt, t){
    shown += (order() - shown)*(reduce ? 1 : 1 - Math.exp(-dt*9)); grow = Math.min(1, grow + dt*.7);
    g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H); const top = cv.getBoundingClientRect().top, warm = [], cold = new Path2D();
    for (const l of L){ const dx = l.x - pt.x, dy = l.y + top - pt.y, near = Math.exp(-(dx*dx + dy*dy)/(150*150)); l.n += (near - l.n)*(1 - Math.exp(-dt*(near > l.n ? 9 : 1.6)));
      const o = smooth(clamp(Math.max((shown - l.d*.8)/(1 - l.d*.8)*1.1, l.n*1.15))), k = 1 - o, in_ = smooth(clamp(grow*1.6 - l.d));
      const x = l.x + (l.ox + Math.sin(t*.5 + l.ph)*9)*k, y = l.y + (l.oy + Math.cos(t*.43 + l.ph)*9)*k, a = l.a + (l.oa + Math.sin(t*.32 + l.ph)*.16)*k, h = C/2*lerp(l.len, 1, o)*in_, c = Math.cos(a)*h, s = Math.sin(a)*h;
      if (l.n > .06) warm.push([x - c, y - s, x + c, y + s, l.n]); else { cold.moveTo(x - c, y - s); cold.lineTo(x + c, y + s); } }
    g.lineWidth = 1; g.strokeStyle = `rgba(${ink},${lerp(.3, .14, shown)})`; g.stroke(cold);
    for (const w of warm){ g.strokeStyle = `rgba(${hot},${.18 + w[4]*.75})`; g.beginPath(); g.moveTo(w[0], w[1]); g.lineTo(w[2], w[3]); g.stroke(); }
  }
  lay(); tint(); addEventListener('resize', () => { lay(); if (reduce) rule(1, 0); }); new MutationObserver(() => { tint(); if (reduce) rule(1, 0); }).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  if (reduce){ grow = 1; rule(1, 0); }

  // the title does the same: "chaos" can't sit still until you scroll or steady it with the cursor
  const T = letters($('chaos')).map((el, i) => ({ el, i, k: 0, wild: 0 })); { let n = 0; $('chaos').querySelectorAll('.w').forEach(w => { const c = /chaos/i.test(w.textContent); [...w.children].forEach(() => { T[n++].wild = c ? 1 : 0; }); }); }
  if (!reduce) whileSeen(mess, (dt, t) => { rule(dt, t);
    for (const l of T){ if (!l.wild) continue; const r = l.el.parentNode.getBoundingClientRect(), near = pt.x > r.left - 30 && pt.x < r.right + 30 && pt.y > r.top - 20 && pt.y < r.bottom + 20 ? 1 : 0;
      const to = 1 - Math.max(smooth(clamp(shown*1.5)), near); l.k += (to - l.k)*(1 - Math.exp(-dt*(near ? 10 : 3))); const s = l.i*1.7;
      l.el.style.transform = `translate(${(Math.sin(t*1.1 + s)*.05*l.k).toFixed(3)}em,${((Math.sin(s*3.1)*.2 + Math.cos(t*1.4 + s)*.05)*l.k).toFixed(3)}em) rotate(${((Math.sin(s*5.3)*30 + Math.sin(t*.9 + s)*8)*l.k).toFixed(1)}deg)`; } });

  // ---- the archetype wheel: drag or flick it, click a wedge, or use the arrow keys. It clicks into the nearest of the twelve
  const A = [
    ['Innocent', 'The one who still believes', 'Everyone starts out trusting the world. The Innocent is the part of us that never stopped.', 'To be happy', '<circle cx="32" cy="32" r="12"/><path d="M32 6v8M32 50v8M6 32h8M50 32h8M13.6 13.6l5.7 5.7M44.7 44.7l5.7 5.7M13.6 50.4l5.7-5.7M44.7 19.3l5.7-5.7"/>'],
    ['Everyman', 'The one at the table', 'Humans survived by belonging to a group. The Everyman is that instinct: to be one of us before being someone.', 'To belong', '<circle cx="20" cy="22" r="7"/><circle cx="44" cy="22" r="7"/><path d="M8 52c0-9 5-15 12-15s12 6 12 15M32 52c0-9 5-15 12-15s12 6 12 15"/>'],
    ['Hero', 'The one who goes anyway', 'Fear is universal. The Hero is the part of us that acts while still afraid.', 'To prove their worth', '<path d="M32 6 52 14v16c0 14-9 23-20 28C21 53 12 44 12 30V14z"/><path d="M32 18v26M22 28h20"/>'],
    ['Caregiver', 'The one who holds', 'Every human begins helpless and lives only because someone cared. The Caregiver is that debt, paid forward.', 'To protect others', '<path d="M32 50S14 39 14 26a9 9 0 0 1 18-3 9 9 0 0 1 18 3c0 13-18 24-18 24z"/><path d="M8 54h48"/>'],
    ['Explorer', 'The one who leaves', 'Humans walked out of Africa and never stopped walking. The Explorer is the itch that says there is more than this.', 'Freedom', '<circle cx="32" cy="32" r="24"/><path d="m40 24-5 11-11 5 5-11z"/><path d="M32 8v5M32 51v5M8 32h5M51 32h5"/>'],
    ['Rebel', 'The one who steals fire', 'Every rule was once someone’s solution. The Rebel is the part of us that notices when it has become the problem.', 'Change', '<path d="M36 6 14 36h16l-4 22 24-32H34z"/>'],
    ['Lover', 'The one who wants to be seen', 'We are born separate and spend our lives trying to close the gap. The Lover is that pull toward another person.', 'Connection', '<path d="M32 54S8 40 8 23a12 12 0 0 1 24-4 12 12 0 0 1 24 4c0 17-24 31-24 31z"/>'],
    ['Creator', 'The one who makes', 'Humans are the animal that makes what it imagines. The Creator is the urge to leave behind something that wasn’t here before.', 'To make something lasting', '<path d="M44 8 56 20 24 52H12V40z"/><path d="m38 14 12 12"/>'],
    ['Jester', 'The one who tells the truth laughing', 'Laughter is how humans say true things safely. The Jester is the part of us that lets nothing become too sacred to laugh at.', 'Joy', '<path d="M8 18c8-4 40-4 48 0 0 22-10 34-24 34S8 40 8 18z"/><path d="M18 28c3-3 7-3 10 0M36 28c3-3 7-3 10 0M22 40c6 5 14 5 20 0"/>'],
    ['Sage', 'The one who pays to know', 'Humans can’t bear not knowing why. The Sage is the hunger to understand, even when the answer hurts.', 'The truth', '<path d="M32 16C26 10 14 10 8 12v38c6-2 18-2 24 4 6-6 18-6 24-4V12c-6-2-18-2-24 4z"/><path d="M32 16v38"/>'],
    ['Magician', 'The one who names', 'Everything humans built was first only an idea. The Magician is the conviction that what we imagine can be made real.', 'Transformation', '<path d="M32 6l6 18h19L42 35l6 19-16-11-16 11 6-19L7 24h19z"/><path d="M52 4v8M48 8h8"/>'],
    ['Ruler', 'The one who carries the crown', 'Without order, nothing we build lasts. The Ruler is the will to take hold of chaos and keep it together.', 'Control', '<path d="M8 46 12 18l12 14 8-20 8 20 12-14 4 28z"/><path d="M8 54h48"/>']];
  const wheel = $('wheel'), dial = $('dial'), input = $('dialIn'), R0 = 118, R1 = 286, P = (r, a) => `${(r*Math.cos(a)).toFixed(2)} ${(r*Math.sin(a)).toFixed(2)}`, rad = Math.PI/180;
  const icon = (d, s) => `<g transform="scale(${s}) translate(-32 -32)" fill="none" stroke="currentColor" stroke-width="${(1.5/s).toFixed(2)}" stroke-linecap="round" stroke-linejoin="round">${d}</g>`;
  dial.innerHTML = `<circle class="dl" r="${R1 + 8}"/><g id="spin">${A.map((a, i) => { const m = (i*30 - 90)*rad, a0 = m - 15*rad, a1 = m + 15*rad;
      return `<path class="wd" data-i="${i}" d="M${P(R0, a0)}L${P(R1, a0)}A${R1} ${R1} 0 0 1 ${P(R1, a1)}L${P(R0, a1)}A${R0} ${R0} 0 0 0 ${P(R0, a0)}Z"/><circle class="dt" r="2.5" cx="${P(R1, a0).split(' ')[0]}" cy="${P(R1, a0).split(' ')[1]}"/><g class="wg-i" data-g="${i}" transform="rotate(${i*30})" style="pointer-events:none"><g transform="translate(0 -${R1 - 56})">${icon(a[4], .62)}</g><text y="-${R0 + 34}">${a[0]}</text></g>`; }).join('')}</g>
    <circle class="dl" r="${R0 - 8}"/><path class="needle" d="M-7 -${R1 + 22}h14l-7 13z"/><g class="hub-i" id="hub"></g>`;
  const spinEl = $('spin'), wds = [...dial.querySelectorAll('.wd')], gis = [...dial.querySelectorAll('.wg-i')]; let ang = -7*30, vel = 0, goal = ang, hand = null, cur = -1, raf = 0, prev = 0;
  const idx = a => ((Math.round(-a/30)%12) + 12)%12;
  function say(i, quiet){ if (i === cur) return; cur = i; input.value = i; input.setAttribute('aria-valuetext', A[i][0]); gis.forEach((x, k) => x.classList.toggle('on', k === i));
    $('hub').innerHTML = icon(A[i][4], 1.5); const put = () => { $('whoN').textContent = A[i][0]; $('whoE').textContent = A[i][1]; $('whoB').textContent = A[i][2]; $('whoW').textContent = A[i][3]; };
    put(); if (quiet || reduce) return; try { navigator.vibrate && hand && navigator.vibrate(6); } catch(e){}
    [...$('hub').querySelectorAll('path,circle')].forEach(p => { p.setAttribute('pathLength', 1); p.animate([{ strokeDasharray: '0 1' }, { strokeDasharray: '1 0' }], { duration: 620, easing: 'cubic-bezier(.4,0,.2,1)' }); });
    [...$('who').children].forEach((e, k) => e.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 520, delay: k*45, easing: 'cubic-bezier(.19,1,.22,1)', fill: 'backwards' })); }
  const paint = () => { spinEl.setAttribute('transform', `rotate(${ang.toFixed(2)})`); say(idx(ang)); };
  function turn(t){ raf = 0; const dt = Math.min(.03, (t - prev)/1000 || .016); prev = t; if (!hand){ vel += ((goal - ang)*150 - vel*15)*dt; ang += vel*dt; } paint();
    if (hand || Math.abs(goal - ang) > .02 || Math.abs(vel) > .05) raf = requestAnimationFrame(turn); else { ang = goal; paint(); } }
  const go = () => { if (reduce && !hand){ ang = goal; paint(); return; } if (!raf){ prev = performance.now(); raf = requestAnimationFrame(turn); } };
  const to = i => { const d = (((-i*30 - ang)%360) + 540)%360 - 180; goal = Math.round((ang + d)/30)*30; go(); };
  const angle = e => { const r = wheel.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height/2, e.clientX - r.left - r.width/2)/rad; };
  wheel.addEventListener('pointerdown', e => { if (e.button) return; hand = { a: angle(e), t: performance.now(), moved: 0, v: 0, id: e.pointerId, wedge: e.target.dataset && e.target.dataset.i }; vel = 0; wheel.setPointerCapture(e.pointerId); wheel.classList.add('held'); go(); });
  wheel.addEventListener('pointermove', e => { if (!hand){ return; } let d = angle(e) - hand.a; d = ((d + 540)%360) - 180; const n = performance.now(), dt = Math.max(1, n - hand.t)/1000; hand.a = angle(e); hand.t = n; hand.moved += Math.abs(d); hand.v = lerp(hand.v, d/dt, .4); ang += d; });
  const drop = e => { if (!hand) return; const h = hand; hand = null; wheel.classList.remove('held'); if (h.moved < 3 && h.wedge != null && e.type === 'pointerup'){ to(+h.wedge); return; }
    const v = performance.now() - h.t > 90 ? 0 : clamp(h.v, -1400, 1400); vel = v; goal = Math.round((ang + v*.28)/30)*30; go(); };
  wheel.addEventListener('pointerup', drop); wheel.addEventListener('pointercancel', drop); input.addEventListener('input', () => to(+input.value));
  wds.forEach(w => { w.addEventListener('pointerenter', () => w.classList.add('hv')); w.addEventListener('pointerleave', () => w.classList.remove('hv')); });
  say(7, true); paint();
  if (!reduce) new IntersectionObserver((es, o) => { if (es[0].isIntersecting){ o.disconnect(); if (!hand && raf === 0){ ang = goal - 200; go(); } } }, { threshold: .35 }).observe(wheel);    // it arrives spinning, so it's clear that it turns
