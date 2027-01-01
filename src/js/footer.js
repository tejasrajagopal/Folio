  // ---- footer: its scene (footer-scene.js) is fetched once the visitor scrolls into the work, and drawn in the first pause in their scrolling
  // (setting it up takes a moment), or when the footer is a screen and a half away. So it is there on arrival. It only runs while on screen.
  // A click or tap on the field sends a ripple through it.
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
  }

  // "Made with …": a new pair every few seconds while the footer is on screen. Screen readers, and visitors who ask for less motion, get the first one only
  if (!reduce){
    const PAIRS = ['order & chaos', 'sweat & tears', 'design & code', 'biryani & diet coke', 'logic & magic', 'trial & error', 'pixels & patience'], b = $('footWith'); let i = 0, timer = 0;
    // like the hero's words: the old pair flares and goes, the new one arrives in the fire gradient, and the colour drains to white from left to right.
    // Both are hidden in their own styles, so a slow device can't paint one on top of the other before the animations start
    const next = () => { if (b.children.length > 1) return;                                          // still changing: a slow device fell behind
      const old = b.lastElementChild, u = document.createElement('u'), fire = getComputedStyle(b).getPropertyValue('--fire-4'), was = b.offsetWidth;
      u.textContent = PAIRS[i = (i + 1) % PAIRS.length]; u.className = 'fire'; u.style.opacity = 0; old.style.cssText = 'position:absolute;right:0;top:0;opacity:0'; b.appendChild(u);
      const glide = b.previousElementSibling.animate([{ transform: `translateX(${b.offsetWidth - was}px)` }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.16,1,.3,1)' });
      old.animate([{ opacity: 1, color: '#fff' }, { opacity: 1, color: fire, offset: .5 }, { opacity: 0, color: fire, filter: 'blur(4px)' }], { duration: 320, easing: 'ease-in' });
      // the new pair waits for the words before it to finish moving, so they can't meet
      glide.finished.then(() => { u.animate([{ opacity: 0, transform: 'translateY(40%)', filter: 'blur(4px)' }, { opacity: 1, transform: 'none', filter: 'blur(0)' }], { duration: 450, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'forwards' });
      u.animate([{ backgroundPosition: '100% 0' }, { backgroundPosition: '0% 0' }], { duration: 1150, delay: 160, easing: 'cubic-bezier(.45,.05,.4,1)', fill: 'forwards' }).finished.then(() => { old.remove(); u.className = ''; u.style.cssText = ''; u.getAnimations().forEach(a => a.cancel()); }, () => {}); }); };
    new IntersectionObserver(l => { clearInterval(timer); if (l.at(-1).isIntersecting) timer = setInterval(() => { if (!document.hidden) next(); }, 3200); }).observe(b);
  }
