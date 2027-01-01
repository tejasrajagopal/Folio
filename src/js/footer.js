  // ---- footer: its scene (footer-scene.js) is fetched about a screen before it comes into view, and only runs while it is on screen.
  // "Click to touch grass" sends a ripple through the field; so does a click on the field itself.
  const foot = $('foot');
  $('footYear').textContent = Math.max(new Date().getFullYear(), +$('footYear').textContent);
  { let scene = null;
    const box = foot.querySelector('.foot-scene'), start = () => {
      const c = document.createElement('canvas'); c.setAttribute('aria-hidden', 'true'); box.appendChild(c);
      scene = FooterScene(c); if (!scene) return c.remove();
      c.classList.add('on'); foot.classList.toggle('live', !reduce); };
    new IntersectionObserver((l, io) => { if (!l.at(-1).isIntersecting) return; io.disconnect();
      const s = document.createElement('script'); s.src = 'footer-scene.js?v=@@hash footer-scene.js@@'; s.onload = start; s.onerror = () => s.remove(); document.head.append(s); }, { rootMargin: '0px 0px 100% 0px' }).observe(foot);
    let n = 0;
    $('footGrass').addEventListener('click', () => { const w = box.clientWidth, h = box.clientHeight; if (scene) scene.touch(w*[.5, .22, .78][n++ % 3], h*.8); }); }
