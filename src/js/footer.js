  // ---- footer: its scene (footer-scene.js) is fetched once the visitor scrolls into the work, and drawn in the first pause in their scrolling
  // (setting it up takes a moment), or when the footer is a screen and a half away. So it is there on arrival. It only runs while on screen.
  // "Click to touch grass" sends a ripple through the field; so does a click on the field itself.
  const foot = $('foot');
  { let scene = null;
    const box = foot.querySelector('.foot-scene'), start = () => {
      const c = document.createElement('canvas'); c.setAttribute('aria-hidden', 'true'); box.appendChild(c);
      scene = FooterScene(c); if (!scene) return c.remove();
      c.classList.add('on'); foot.classList.toggle('live', !reduce); };
    const soon = () => { let t = 0; const go = () => { clearTimeout(t); removeEventListener('scroll', wait); near.disconnect(); if (!scene) start(); };
      const wait = () => { clearTimeout(t); t = setTimeout(go, 180); }, near = new IntersectionObserver(l => { if (l.at(-1).isIntersecting) go(); }, { rootMargin: '0px 0px 150% 0px' });
      addEventListener('scroll', wait, { passive: true }); wait(); near.observe(foot); };
    new IntersectionObserver((l, io) => { if (!l.at(-1).isIntersecting) return; io.disconnect();
      const s = document.createElement('script'); s.src = 'footer-scene.js?v=@@hash footer-scene.js@@'; s.onload = soon; s.onerror = () => s.remove(); document.head.append(s); }, { rootMargin: '1000000px 0px 0px 0px' }).observe($('works'));      // the margin: also when a jump to the end skips the work
    let n = 0;
    $('footGrass').addEventListener('click', () => { const w = box.clientWidth, h = box.clientHeight; if (scene) scene.touch(w*[.5, .22, .78][n++ % 3], h*.8); }); }

  // "Made with …": a new pair every few seconds while the footer is on screen. Screen readers, and visitors who ask for less motion, get the first one only
  if (!reduce){
    const PAIRS = ['order & chaos', 'sweat & tears', 'design & code', 'love & hate', 'biryani & diet coke', 'logic & magic', 'trial & error', 'pixels & patience'], b = $('footWith'); let i = 0, timer = 0;
    // both phrases are hidden in their own styles, so a slow device can't paint the two on top of each other before the animations start
    const next = () => { const old = b.lastElementChild, u = document.createElement('u'), roll = { duration: 550, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'both' };
      b.style.width = old.offsetWidth + 'px'; u.textContent = PAIRS[i = (i + 1) % PAIRS.length]; u.style.cssText = 'position:absolute;left:0;top:0;opacity:0'; old.style.opacity = 0; b.appendChild(u); const w = u.offsetWidth;
      old.animate([{ transform: 'none', opacity: 1, filter: 'blur(0)' }, { transform: 'translateY(-70%)', opacity: 0, filter: 'blur(4px)' }], { ...roll, duration: 260, easing: 'ease-in' });
      u.animate([{ transform: 'translateY(70%)', opacity: 0, filter: 'blur(4px)' }, { transform: 'none', opacity: 1, filter: 'blur(0)' }], { ...roll, delay: 170 }).finished.then(a => { old.remove(); u.style.cssText = ''; a.cancel(); b.style.width = ''; }, () => {});
      b.style.width = w + 'px'; };
    new IntersectionObserver(l => { clearInterval(timer); if (l.at(-1).isIntersecting) timer = setInterval(() => { if (!document.hidden) next(); }, 2600); }).observe(b);
  }
