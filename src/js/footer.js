  // ---- footer: its scene (footer-scene.js) is fetched once the visitor scrolls into the work, and drawn in the first pause in their scrolling
  // (setting it up takes a moment), or when the footer is a screen and a half away. So it is there on arrival. It only runs while on screen.
  // A click or tap on the field sends a ripple through it.
  const foot = $('foot');
  // The orb's drafting marks: a degree scale inside its rim (0 at the foot), a pitch circle, a centre line, a strip of hatching and its real size in px.
  // One still SVG over the scene, redrawn only when the footer changes size. `free` is the depth between the button and the rim: what doesn't fit is left out
  const plan = (box, { r, x, y }) => {
    const W = box.clientWidth, t = box.getBoundingClientRect().top, free = y + r - (foot.querySelector('.foot-say').getBoundingClientRect().bottom - t), f = n => n.toFixed(1), half = r > 400 ? .5 : 1;
    const at = (a, q) => { a *= Math.PI/180; return [x + q*Math.sin(a), y + q*Math.cos(a)]; }, P = (a, q) => at(a, q).map(f).join(' '), seen = (a, q, m = 0) => { const [u, v] = at(a, q); return u > m && u < W - m && v > m; };
    const seg = (a, q, p) => `M${P(a, q)}L${P(a, p)}`, arc = (a, b, q) => `M${P(a, q)}A${f(q)} ${f(q)} 0 ${b - a > 180 ? 1 : 0} 0 ${P(b, q)}`, say = (a, q, s, turn = -a) => seen(a, q, 16) ? `<text${at(a, q)[1] > y + r*.79 ? ' class="d"' : ''} transform="translate(${P(a, q)}) rotate(${f(turn)})">${s}</text>` : '';
    const cross = (a, q) => seen(a, q) ? seg(a, q - 5, q + 5) + `M${P(a - 286/q, q)}L${P(a + 286/q, q)}` : '', tip = (a, q, d) => `M${P(a + d*.9*500/r, q - 2.5)}L${P(a, q)}L${P(a + d*.9*500/r, q + 2.5)}`;
    let fine = '', bold = arc(-110, 110, r - 8), dash = '', words = '';
    for (let a = -110; a <= 110; a += half) if (seen(a, r)){ const ten = a % 10 === 0, five = a % 5 === 0; if (ten) bold += seg(a, r - 8, r - 20); else fine += seg(a, r - 8, r - (five ? 16 : a % 1 ? 10.5 : 13)); if (ten && free > 44) words += say(a, r - 27, Math.abs(a) + (a ? '' : '°')); }
    if (free > 90){ const q = r - Math.min(Math.max(r*.13, 56), free*.6), p = r - 42;
      dash += arc(-110, 110, q) + `M${f(x)} ${f(y + r - free + 14)}V${f(y + r - 40)}`;
      for (const a of [-75, -60, -45, -30, -15, 0, 15, 30, 45, 60, 75]) if (r > 470 || Math.abs(a) > 15) bold += cross(a, q);
      const s = W > 699 ? 30 : 15, m = (q + p)/2; bold += arc(-s, -s*.5 - 2.2*500/r, m) + arc(-s*.5 + 2.2*500/r, 0, m) + tip(-s, m, 1) + tip(0, m, -1); words += say(-s*.5, m, s + '°');                    // the angle between two marks
      if (r > 470){ const a = 37.5, [u, v] = at(a, r - 24), [c, d] = at(a, q - 46); bold += `M${f(u)} ${f(v)}L${f(c)} ${f(d)}h-58` + `M${P(a + .45, r - 32)}L${f(u)} ${f(v)}L${P(a - .45, r - 32)}`;          // its radius and width
        words += `<text x="${f(c - 30)}" y="${f(d - 6)}">R ${Math.round(r)}</text><text x="${f(c - 30)}" y="${f(d + 7)}">Ø ${Math.round(r*2)}</text>`; } }
    for (let a = 50; a < 62; a += half) if (seen(a, r)) for (const g of [-1, 1]) fine += `M${P(g*a, r - 1)}L${P(g*(a + .6), r - 8)}`;
    return `<defs><linearGradient id="footInk" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${f(y + r*.76)}" y2="${f(y + r*.82)}"><stop stop-color="#fff"/><stop offset="1" stop-color="#8a2f12"/></linearGradient></defs><path class="a" d="${fine}"/><path class="b" d="${bold}"/><path class="c" d="${dash}"/>${words}`; };
  { let scene = null;
    const box = foot.querySelector('.foot-scene'), start = () => {
      const c = document.createElement('canvas'); c.setAttribute('aria-hidden', 'true'); box.appendChild(c);
      scene = FooterScene(c); if (!scene) return c.remove();
      const marks = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); marks.setAttribute('class', 'foot-plan'); marks.setAttribute('aria-hidden', 'true'); c.after(marks);
      new ResizeObserver(() => { marks.innerHTML = plan(box, scene.layout()); }).observe(box);
      c.classList.add('on'); foot.classList.toggle('live', !reduce); };
    const soon = () => { let t = 0; const go = () => { clearTimeout(t); removeEventListener('scroll', wait); near.disconnect(); if (!scene) start(); };
      const wait = () => { clearTimeout(t); t = setTimeout(go, 180); }, near = new IntersectionObserver(l => { if (l.at(-1).isIntersecting) go(); }, { rootMargin: '0px 0px 150% 0px' });
      addEventListener('scroll', wait, { passive: true }); wait(); near.observe(foot); };
    new IntersectionObserver((l, io) => { if (!l.at(-1).isIntersecting) return; io.disconnect();
      const s = document.createElement('script'); s.src = 'footer-scene.js?v=@@hash footer-scene.js@@'; s.onload = soon; s.onerror = () => s.remove(); document.head.append(s); }, { rootMargin: '1000000px 0px 0px 0px' }).observe($('works'));      // the margin: also when a jump to the end skips the work
  }

  // "Made with …": a new pair every few seconds while the footer is on screen. Screen readers, and visitors who ask for less motion, get the first one only
  if (!reduce){
    const PAIRS = ['order & chaos', 'sweat & tears', 'design & code', 'biryani & diet coke', 'logic & magic', 'trial & error', 'pixels & patience'], b = $('footWith'); let i = 0, timer = 0;
    // like the hero's words: the old pair flares and goes, the new one arrives in the fire gradient, and the colour drains to white from left to right.
    // Both are hidden in their own styles, so a slow device can't paint one on top of the other before the animations start
    const next = () => { const old = b.lastElementChild, u = document.createElement('u'), fire = getComputedStyle(b).getPropertyValue('--fire-4'), was = b.offsetWidth;
      u.textContent = PAIRS[i = (i + 1) % PAIRS.length]; u.className = 'fire'; u.style.opacity = 0; old.style.cssText = 'position:absolute;right:0;top:0;opacity:0'; b.appendChild(u);
      b.previousElementSibling.animate([{ transform: `translateX(${b.offsetWidth - was}px)` }, { transform: 'none' }], { duration: 550, easing: 'cubic-bezier(.16,1,.3,1)' });
      old.animate([{ opacity: 1, color: '#fff' }, { opacity: 1, color: fire, offset: .5 }, { opacity: 0, color: fire, filter: 'blur(4px)' }], { duration: 320, easing: 'ease-in' });
      u.animate([{ opacity: 0, transform: 'translateY(40%)', filter: 'blur(4px)' }, { opacity: 1, transform: 'none', filter: 'blur(0)' }], { duration: 450, delay: 260, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'forwards' });
      u.animate([{ backgroundPosition: '100% 0' }, { backgroundPosition: '0% 0' }], { duration: 1150, delay: 420, easing: 'cubic-bezier(.45,.05,.4,1)', fill: 'forwards' }).finished.then(() => { old.remove(); u.className = ''; u.style.cssText = ''; u.getAnimations().forEach(a => a.cancel()); }, () => {}); };
    new IntersectionObserver(l => { clearInterval(timer); if (l.at(-1).isIntersecting) timer = setInterval(() => { if (!document.hidden) next(); }, 3200); }).observe(b);
  }
