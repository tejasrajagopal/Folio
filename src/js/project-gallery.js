  // ---- a project's page, shared by the view that opens over the home page (project-view.js) and by the project's own page at
  // /work/<project> (src/project.html, written by build.mjs, where the same markup is part of the HTML).
  // what each gallery image shows, in order: read out by screen readers and read by search engines
  const PROJECT_ALT = {
    nyuway: ["Nyuway logo above a window of protected code with AI tool icons", "Nyuway lightbox sign on a street at dusk", "Nyuway posters on a bus shelter at night", "A prompt with its API key encrypted, secured by Nyuway", "Nyuway website home page: Enable Safe AI adoption across your enterprise", "Nyuway floppy disks in blue, red and yellow", "Nyuway app icon in a dock", "Code protected by Nyuway, with its secrets hidden", "Nyuway on a phone lying on perforated stone", "Nyuway headline: Protect code and secrets across every AI coding tool your developers use", "Round image of people crossing a street, in the Nyuway frame", "Nyuway colour palette with hex codes", "Nyuway business cards on a cutting mat", "Nyuway billboard: Enable Safe AI adoption across your enterprise", "Nyuway dashboard on a tablet", "Nyuway cards for the kinds of data it protects, such as payments and credentials"],
    avant: ["Avant wordmark with pixel corners on green", "Avant logo on a retro computer", "Avant symbol in the centre of an oval", "Avant carry box: The place for real world assets", "Avant loans page explaining how to borrow against bitcoin", "Avant reception with the wordmark on a green wall", "Borrow USDC dialog in the Avant app", "Avant marketplace page for a whiskey investment", "Avant poster with isometric coins on a grid", "Three Avant illustrations: a vault, a stack of coins and a grid", "Avant colour palette in greens with hex codes", "Avant tagline: The place for real world assets"],
    river: ["River website hero: The top AI agent for E-Com, over its dashboard", "River screen for adding a first integration", "Ask River input with the River symbol", "River importing data from Shopify", "River chart of performance marketing spend", "River dashboard over a field of flowers", "River symbol on blue with its construction lines", "River funnel chart on a desktop screen", "River brand card with its typeface, Overused Grotesk", "River colour system in blues with hex codes", "River audience page with ad spend by state on a map", "River billboard: We bring clarity so your business blooms", "River overview dashboard in a river landscape"],
    cotravelin: ["Cotravelin campaign: hikers below a mountain that meets a world map", "Cotravelin poster: Make travel fun again, with skydivers", "Cotravelin logo as a yellow ticket on green", "Cotravelin destination cards for Egypt, Miami and Congo", "Cotravelin stickers around the line Small groups, big adventures", "Cotravelin poster: Epic group trips starts here", "Cotravelin collage of trip photos, stickers and tape on orange", "Cotravelin folder card: 10 curated experiences", "Cotravelin colour palette: green, yellow, orange, blue, cream and dark green", "Cotravelin world map with its destinations labelled", "Cotravelin typeface: Bricolage Grotesque", "Cotravelin trip card with dates and early bird pricing", "Cotravelin website: Small groups, big transformations"],
    onli: ["Onli pixel wordmark over a Greek temple and mountains", "Onli email: Train the skill behind the tool", "Onli waiting list card: Powers have a waiting list", "Onli introduction set between pixel brackets", "Onli website home page: The Superhuman AI club", "Onli icon set", "Onli logo over a garden with a stream", "Onli stickers, among them Level up and Superhuman in progress", "Onli campaign: Everyone has AI, with one person in yellow in a crowd", "Onli campaign: Train the skill behind the tool, with two rows of people facing each other", "Onli scene: Every human needs a club to evolve", "Onli wordmark on a dark card", "Onli principles: Experts first, Build, don’t watch, and A seat in the room"],
    timelaps: ["Timelaps wordmark on sky blue", "Timelaps comparing brand funnels, with written insights", "Timelaps icons in yellow, pink and blue", "Timelaps poster: Brand intelligence on auto-pilot", "Timelaps charts around its symbol", "Timelaps overview page behind a team at a table", "Timelaps icons in a row", "Timelaps features: a self-improving tracker and AI moderated interviews", "Timelaps AI chat and brand context cards", "Timelaps globe: One methodology, every market", "Timelaps website home page: Brand Tracking for Modern Marketers", "Timelaps report pages in a cascade of colours", "Timelaps website footer", "Timelaps headline: AI-native brand intelligence for consumer brands"]
  };
  const pvSlug = n => n.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const pvKind = info => ({ 'Brand/Web': 'Brand and web design', 'Brand/Product': 'Brand and product design' })[info.disciplines] || 'Design';
  const pvName = name => `${name} — ${pvKind(PROJECT_INFO[name])} by Tejas Rajagopal`;      // the browser tab and search results
  // a project with a gallery (GALLERIES, from tools/gallery-images.py) shows those images: JPEG XL first, WebP for browsers
  // that can't decode it (and for all where it's the smaller file: webp:1), each in two sizes. Every image knows its row and column (r, c), as laid out in Figma: a row is one
  // full-width image, or two columns of one tall image or one or two halves. A project without one falls back to its tiles from the work grid.
  function pvGallery(name, slug, items, still){
    let i = 0; const moves = (MOTION[slug] || '').split(' ');
    const tile = (it, cls) => { const base = `works/${slug}/${it.n}`, half = Math.round(it.w/2), k = i++;
      const q = it.v ? '?v=' + it.v : '', set = ext => `${base}-s.${ext}${q} ${half}w, ${base}.${ext}${q} ${it.w}w`;   // v: a picture changed after it went live, so browsers fetch it again
      const sizes = it.kind === 'wide' ? '(max-width:700px) 100vw, 68vw' : '(max-width:700px) 100vw, 34vw';
      return `<div class="pv-t ${cls}"${moves.includes(it.n) ? ` data-m="${slug}/${it.n}"` : ''} style="--i:${k}"><picture>${it.webp ? '' : `<source type="image/jxl" ${k > 1 ? 'data-' : ''}srcset="${set('jxl')}" sizes="${sizes}">`}` +
        `<img ${k > 1 ? 'data-' : 'fetchpriority="high" '}srcset="${set('webp')}" sizes="${sizes}" width="${it.w}" height="${it.h}" alt="${PROJECT_ALT[slug][k]}" decoding="async"></picture>${still && k > 1 ? `<noscript><img src="${base}.webp${q}" alt="${PROJECT_ALT[slug][k]}" loading="lazy"></noscript>` : ''}</div>`; };
    let html = '';
    for (let j = 0; j < items.length; ){
      const row = []; for (const r = items[j].r; j < items.length && items[j].r === r; j++) (row[items[j].c] = row[items[j].c] || []).push(items[j]);
      const draw = it => tile(it, 'pv-' + it.kind), stack = row.some(c => c.length > 1), tall = row.some(c => c[0].kind === 'tall');
      html += row.length === 1 ? row[0].map(draw).join('')
        : `<div class="pv-row${stack && tall ? ' mix' : ''}">${row.map(c => c.length > 1 ? `<div class="pv-col">${c.map(draw).join('')}</div>` : draw(c[0])).join('')}</div>`;
    }
    return html;
  }
  // page: on the project's own page, where the name is the main heading and both ways back are links
  function pvMarkup(name, rows, mark, page){
    const info = PROJECT_INFO[name] || PROJECT_INFO._default, arrow = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';
    return `<div class="pv-in"><div class="pv-info"><div><div class="pv-top"><a class="pv-home" href="${page ? './' : '#'}" aria-label="Home">${mark}</a>` +
      (page ? `<a class="pv-back" href="./#works" aria-label="All work">${arrow}</a>` : `<button class="pv-back" type="button" aria-label="Back to the work">${arrow}</button>`) +
      `</div>${page ? `<h1 class="pv-title">${name}</h1>` : `<h2 class="pv-title" id="pvTitle" tabindex="-1">${name}</h2>`}` +
      (info.description ? `<p class="pv-desc">${info.description}</p>` : '') + `</div><div>` +
      (info.industry ? `<span class="pv-tag">${info.industry}</span>` : '') + (info.disciplines ? `<p class="pv-disc">${info.disciplines}</p>` : '') +
      `</div></div><div class="pv-g">${rows}</div></div>`;
  }
  // the first two images load at once, each other one when it's less than a screen away: loading="lazy" reaches so far ahead that opening a project fetched all of it
  let pvNear = null;
  function pvLoad(el, root){
    if (pvNear) pvNear.disconnect();
    pvNear = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; pvNear.unobserve(e.target);
      e.target.querySelectorAll('[data-srcset]').forEach(n => { n.srcset = n.dataset.srcset; n.removeAttribute('data-srcset'); }); }), { root, rootMargin: '100% 0px' });
    el.querySelectorAll('.pv-t:has([data-srcset])').forEach(t => pvNear.observe(t));
  }
  // some gallery images move (MOTION in config.js): their code, in case-motion.js, is only fetched when a project with one opens
  let pvMotionEnd = null;
  function pvMotion(el, isOpen){
    if (pvMotionEnd){ pvMotionEnd(); pvMotionEnd = null; }
    if (!isOpen() || !el.querySelector('[data-m]') || matchMedia('(prefers-reduced-motion: reduce)').matches || (navigator.connection || {}).saveData) return;
    const go = () => { if (isOpen() && !pvMotionEnd) pvMotionEnd = window.caseMotion(el); };
    if (window.caseMotion) return go();
    if (document.getElementById('caseMotion')) return;                        // on its way
    const c = document.createElement('link'); c.rel = 'stylesheet'; c.href = 'case-motion.css?v=@@hash case-motion.css@@';
    const j = document.createElement('script'); j.id = 'caseMotion'; j.src = 'case-motion.js?v=@@hash case-motion.js@@'; j.onerror = () => { j.remove(); c.remove(); };
    c.onload = () => { j.onload = go; document.head.append(j); }; document.head.append(c);
  }
