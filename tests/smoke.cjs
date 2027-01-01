#!/usr/bin/env node
// Smoke test: loads the built site at desktop and phone sizes and fails on the things that have broken before.
// Run: node tests/smoke.cjs      (needs Playwright with Chromium; no other dependencies)
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const { execFileSync } = require('node:child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const TYPES = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.svg':'image/svg+xml', '.webp':'image/webp',
  '.woff2':'font/woff2', '.png':'image/png', '.jpg':'image/jpeg', '.txt':'text/plain', '.xml':'application/xml' };
const server = http.createServer((req, res) => {
  let p = path.normalize(decodeURIComponent(req.url.split('?')[0])); if (p.endsWith(path.sep) || p === '/') p = path.join(p, 'index.html');
  let f = path.join(ROOT, p); if (!path.extname(f) && fs.existsSync(f + '.html')) f += '.html';      // /work/nyuway is work/nyuway.html, as on the live site
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});

const results = [];
const check = (where, name, ok, detail = '') => { results.push({ where, name, ok, detail }); };

async function run(browser, base, name, opts){
  const ctx = await browser.newContext({ ...opts, colorScheme: 'dark' });      // a dark-mode device: the site must still open light
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('requestfailed', r => { if (!(/\/clips\//.test(r.url()) && /ABORTED/.test(r.failure().errorText))) errors.push('request failed: ' + r.url()); });
  await page.goto(base, { waitUntil: 'load' });
  await page.waitForFunction(() => document.getElementById('centre').classList.contains('in'), null, { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(1500);
  const early = await page.evaluate(() => !!document.querySelector('#foot canvas, script[src*="footer-scene"]'));
  const phone = !!opts.isMobile;
  const ev = (f, x) => page.evaluate(f, x);
  const overflow = () => ev(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  const to = async y => { await page.evaluate(y => scrollTo(0, y), y); await page.waitForTimeout(700); };

  check(name, 'hero text has come in', await ev(() => document.getElementById('centre').classList.contains('in')));
  check(name, 'opens in light mode on a dark-mode device', await ev(() => document.documentElement.dataset.theme === 'light'));
  check(name, 'phone layout class matches the device', (await ev(() => document.documentElement.classList.contains('m-list'))) === phone);
  check(name, 'theme switch is visible after the hero', await ev(() => getComputedStyle(document.getElementById('themeToggle')).visibility === 'visible'));
  check(name, 'no sideways scroll at the top', (await overflow()) <= 0, 'overflow ' + await overflow() + 'px');
  check(name, 'statement has its text', await ev(() => document.getElementById('statementText').textContent.trim().length > 40));

  const wk = await ev(() => document.getElementById('works').offsetTop);
  // no gradient layer of any kind any more; on desktop the work follows the statement (it isn't hidden behind it)
  check(name, 'no gradient canvases on the page', await ev(() => !document.querySelector('canvas.band-cv, canvas.sweep-cv')));
  if (!phone){
    await to(Math.round(wk - 500));
    const gap = await ev(() => { const st = document.getElementById('statementText').getBoundingClientRect(), w = document.getElementById('works').getBoundingClientRect();
      return Math.round(w.top - st.bottom); });
    check(name, 'the work comes after the statement, not over it', gap > 0, 'gap ' + gap + 'px');
  } else await to(Math.round(wk * 0.3));
  check(name, 'no sideways scroll mid-page', (await overflow()) <= 0, 'overflow ' + await overflow() + 'px');

  // the work
  await to(wk + 300);
  check(name, 'no sideways scroll in the work', (await overflow()) <= 0, 'overflow ' + await overflow() + 'px');
  check(name, 'bar appears with the work', await ev(() => document.getElementById('dock').classList.contains('show')));
  await page.waitForFunction(() => { const im = document.querySelector('.wcell:not([hidden]) img'); return im && im.naturalWidth > 0; }, null, { timeout: 8000 }).catch(() => {});
  check(name, 'first work image has loaded', await ev(() => { const im = document.querySelector('.wcell:not([hidden]) img'); return !!im && im.naturalWidth > 0; }));
  const cells = () => ev(() => [...document.querySelectorAll('.wcell')].filter(c => !c.hidden).length);
  const all = await cells();
  // the work: every picture is a tile in its own proportions (nothing cropped); all the tiles are the same size, two to a row (phones: one)
  const mas = await ev(() => { const wg = document.getElementById('worksGrid').getBoundingClientRect(), bands = [...document.querySelectorAll('#worksGrid .wg-band')];
    return { projects: new Set([...document.querySelectorAll('.wcell .wtitle a')].map(a => a.getAttribute('href'))).size,
      cropped: [...document.querySelectorAll('.wcell:not(.wsample) img')].filter(m => { const r = m.closest('.wframe').getBoundingClientRect(); return Math.abs(r.width / r.height / (m.getAttribute('width') / m.getAttribute('height')) - 1) > .02; }).length,
      full: bands.every(b => Math.abs(b.lastElementChild.getBoundingClientRect().right - bands[0].lastElementChild.getBoundingClientRect().right) < 2),
sizes: new Set([...document.querySelectorAll('.wcell .wframe')].map(f => Math.round(f.getBoundingClientRect().width / 20))).size,
      level: (() => { const r = [...document.querySelectorAll('.wg-band > *')].map(c => [c.offsetWidth, c.offsetHeight]); return r.every(x => Math.abs(x[0] - r[0][0]) < 3 && Math.abs(x[1] - r[0][1]) < 3); })(),
      apart: [...document.querySelectorAll('.wcell .wimg')].map(f => f.getBoundingClientRect()).every((r, i, a) => !i || r.width > r.height * 1.3 || a[i - 1].width > a[i - 1].height * 1.3),
      names: [...document.querySelectorAll('.wtitle')].every(t => !t.textContent.includes('—')) }; });
  check(name, 'work: 20 tiles in their own proportions, in equal frames with no two square or upright ones together, named by the project alone, with the six projects linked', all === 20 && mas.projects === 6 && !mas.cropped && mas.full && mas.sizes >= 3 && mas.apart && mas.level && mas.names, all + ' items ' + JSON.stringify(mas));
  // the showreels: a tile flips through its pictures only while the mouse is on it, one at a time, and goes back to its own after. Never on touch screens
  { const at = '#worksGrid .wcell[data-id="nyuway-1"]', now = () => ev(a => [...document.querySelectorAll(a + ' .wreel')].findIndex(p => p.classList.contains('on')), at);
    await ev(a => document.querySelector(a).scrollIntoView({ block: 'center', behavior: 'instant' }), at); await page.mouse.move(2, 2);
    const touch = await ev(() => !matchMedia('(any-hover: hover)').matches);
    if (touch){ await page.waitForTimeout(1500); check(name, 'work: tiles stay still on a touch screen, and nothing extra loads', await ev(() => !document.querySelector('.wreel, .wclip'))); }
    else {
      await page.waitForFunction(a => { const p = [...document.querySelectorAll(a + ' .wreel')]; return p.length === 3 && p.every(x => x.complete && x.naturalWidth); }, at, { timeout: 15000 }).catch(() => {}); await page.waitForTimeout(1600);
      const idle = await ev(() => document.querySelectorAll('.wreel.on, .wclip.on').length);
      await page.hover(at, { timeout: 5000 });
      const r = await ev(async a => { const c = document.querySelector(a), now = () => [...c.querySelectorAll('.wreel')].findIndex(p => p.classList.contains('on')), seen = new Set(), t = performance.now(); let most = 0, others = 0;
        while (performance.now() - t < 4300){ seen.add(now()); most = Math.max(most, c.querySelectorAll('.wreel.on').length); others = Math.max(others, document.querySelectorAll('.wreel.on').length - c.querySelectorAll('.wreel.on').length); await new Promise(r => setTimeout(r, 60)); }
        return { frames: seen.size, most, others, only: [...document.querySelectorAll('.wreel')].every(x => /^((nyuway|avant|river|cotravelin|onli|timelaps|different|rupee|dacoits)-1|oud-2|(scira|bitewing|care|realised)-3)$/.test(x.closest('.wcell').dataset.id)) }; }, at);
      await page.mouse.move(2, 2); await page.waitForTimeout(300); const after = await now();
      check(name, 'work: a tile flips through its pictures only under the mouse, then goes back to its own', !idle && r.frames === 4 && r.most === 1 && !r.others && r.only && after === -1, JSON.stringify({ idle, ...r, after })); } }
  if (phone){
    // the statement fills one screen; the page scrolls freely, with no snapping
    const free = await ev(async () => { const it = document.getElementById('mIntro');
      scrollTo(0, it.getBoundingClientRect().top + scrollY); await new Promise(r => setTimeout(r, 900));
      const fits = Math.abs(it.getBoundingClientRect().height - innerHeight) < 2;
      const cs = getComputedStyle(document.documentElement);
      const top = it.getBoundingClientRect().top + scrollY + 60; scrollTo(0, top); await new Promise(r => setTimeout(r, 700)); return { fits, snap: cs.scrollSnapType, drift: Math.round(Math.abs(scrollY - top)) }; });
    check(name, 'phone: statement fills one screen; the page stays where a scroll leaves it (no snapping)', free.fits && free.snap === 'none' && free.drift < 2, JSON.stringify(free));
    await to(wk + 300);
    // the bar: logo, Get in touch, and a menu button that grows the bar into a panel of links; Esc closes it
    await page.click('#dockMenu'); await page.waitForTimeout(500);
    const menu = await ev(() => { const p = document.querySelector('.dock-panel-links'), r = p.getBoundingClientRect();
      return { open: document.getElementById('dock').classList.contains('menu-open'), expanded: document.getElementById('dockMenu').getAttribute('aria-expanded'),
        h: Math.round(r.height), links: [...p.querySelectorAll('a')].map(a => a.textContent.trim().toUpperCase()).join('|'), scrim: !document.getElementById('dockScrim').hidden }; });
    check(name, 'phone: the menu opens into Works, About, Process, Studio over a blur', menu.open && menu.expanded === 'true' && menu.h > 150 && menu.links === 'WORKS|ABOUT|PROCESS|STUDIO' && menu.scrim, JSON.stringify(menu));
    await page.keyboard.press('Escape'); await page.waitForTimeout(400);
    check(name, 'phone: Esc closes the menu', await ev(() => !document.getElementById('dock').classList.contains('menu-open') && document.getElementById('dockScrim').hidden));
    const d = await ev(() => { const c = document.getElementById('dockCta').getBoundingClientRect(), k = document.getElementById('dock').getBoundingClientRect(); return { cta: Math.round(c.width), dockLeft: k.left, dockRight: k.right, vw: innerWidth }; });
    check(name, 'phone: bottom bar fits the screen', d.dockLeft >= 0 && d.dockRight <= d.vw && d.cta === 160, JSON.stringify(d));
  } else {
    check(name, 'desktop: the bar has All, Projects and Lab beside it', await ev(() => [...document.querySelectorAll('.work-toggle [data-filter]')].map(b => b.dataset.filter).join() === 'all,projects,lab' && !document.querySelector('#mTop')));
    // the desktop bar floats at the bottom (no top bar): four links and Get in touch, inside the screen
    const bar = await ev(() => { const d = document.getElementById('dock'), r = d.getBoundingClientRect();
      const links = [...d.querySelectorAll('a')].filter(a => a.getClientRects().length > 0).map(a => ((a.querySelector('.sr-only') || a).textContent).trim().toUpperCase());
      return { bottomGap: Math.round(innerHeight - r.bottom), top: Math.round(r.top), vh: innerHeight, links }; });
    check(name, 'desktop: the bar floats at the bottom with Works, About, Process, Studio, Get in touch',
      bar.bottomGap > 0 && bar.bottomGap < 60 && bar.top > bar.vh/2 && bar.links.join('|') === 'WORKS|ABOUT|PROCESS|STUDIO|GET IN TOUCH', JSON.stringify(bar));
  }
  if (false){   // the filters are gone from both designs (the code stays for when there's more work to filter)
    check(name, 'Projects filter keeps the projects', (await cells()) > 0 && await ev(() => [...document.querySelectorAll('.wcell')].every(c => c.hidden || c.dataset.cat === 'projects')));
    await ev(() => document.querySelector('[data-filter=all]').click()); await page.waitForTimeout(500);
    check(name, 'All filter restores everything', (await cells()) === all);
  }

  // lightbox: a Lab tile opens large; the arrows move on; Esc and Back close it where the visitor was
  { const y = await ev(() => { const b = document.querySelector('.wopen'); b.scrollIntoView({ block: 'center', behavior: 'instant' }); return Math.round(scrollY); });
    await page.waitForTimeout(400); const y0 = await ev(() => Math.round(scrollY));
    await ev(() => document.querySelector('.wopen').click()); await page.waitForTimeout(900);
    const st = () => ev(() => { const d = document.querySelector('.lb'), m = d.querySelector('img'), r = m.getBoundingClientRect(); return { open: d.open, src: m.src.split('/').pop(), ok: m.naturalWidth > 0,
      fits: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= d.querySelector('.lb-bar').getBoundingClientRect().top, inside: d.contains(document.activeElement), y: Math.round(scrollY) }; });
    const a = await st(); await page.keyboard.press('ArrowRight'); await page.waitForTimeout(700); const b = await st();
    await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await page.waitForTimeout(800); const c = await st();   // twice: a second Esc must not leave the site
    await ev(() => document.querySelector('.wopen').click()); await page.waitForTimeout(700); await page.goBack(); await page.waitForTimeout(700); const d = await st();
    check(name, 'lightbox: a Lab series opens large and fits, the arrow key moves on', a.open && a.ok && a.fits && a.inside && b.open && b.ok && b.fits && b.src !== a.src, JSON.stringify([a, b]));
    // a series stays within its own pictures; a single work has no arrows
    const s7 = await ev(async () => { const go = async id => { document.querySelector(`.wcell[data-id="${id}"] .wopen`).click(); await new Promise(r => setTimeout(r, 300)); const d = document.querySelector('.lb'), seen = new Set(), n = [];
        for (let i = 0; i < 9; i++){ seen.add(d.querySelector('img').src.split('/').pop()); n.push(d.querySelector('.lb-name').textContent); d.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' })); await new Promise(r => setTimeout(r, 30)); }
        const arrow = d.querySelector('[data-step]').getClientRects().length > 0; history.back(); await new Promise(r => setTimeout(r, 900)); return { files: [...seen].sort().join(), arrow, open: d.open, last: n[0] }; };
      return [await go('dacoits-1'), await go('bank-1')]; });
    check(name, 'lightbox: a series goes through its own pictures; a single work has no arrows', /^dacoits-1\.avif,dacoits-2\.avif,dacoits-3\.avif,dacoits-4\.avif,dacoits-5\.avif$/.test(s7[0].files) && s7[0].arrow && !s7[0].open && s7[1].files === 'bank-1.avif' && !s7[1].arrow, JSON.stringify(s7));
    check(name, 'lightbox: Esc and Back close it, in place', !c.open && !d.open && Math.abs(c.y - y0) < 4 && Math.abs(d.y - y0) < 4, JSON.stringify([y0, c, d])); }
  // a tile that moves: loads near, plays under the mouse, rewinds after; with reduced motion, and on touch screens, it stays a picture
  { const at = '#worksGrid .wcell[data-id="card-flip"]', y = await ev(() => scrollY), still = await ev(() => matchMedia('(prefers-reduced-motion: reduce)').matches || !matchMedia('(any-hover: hover)').matches);
    await page.mouse.move(2, 2); await ev(a => document.querySelector(a).scrollIntoView({ block: 'center', behavior: 'instant' }), at); await page.waitForTimeout(1200); let clip;
    if (still) clip = { still: await ev(a => !document.querySelector(a + ' .wclip'), at) };
    else {
      const v = a => { const v = document.querySelector(a + ' .wclip'); return { t: v.currentTime, paused: v.paused, silent: v.muted, on: v.classList.contains('on'), covers: Math.abs(v.getBoundingClientRect().width - v.closest('.wimg').getBoundingClientRect().width) < 1 }; };
      const idle = await ev(v, at); await page.hover(at, { timeout: 5000 }); await page.waitForFunction(a => document.querySelector(a + ' .wclip.on'), at, { timeout: 8000 }).catch(() => {}); await page.waitForTimeout(500);
      const run = await ev(v, at); await page.mouse.move(2, 2); await page.waitForTimeout(300); const end = await ev(v, at);
      clip = { idle: idle.paused && !idle.t, runs: !run.paused && run.t > 0 && run.on, silent: run.silent, covers: run.covers, rests: end.paused && !end.t }; }
    await ev(y => scrollTo({ top: y, behavior: 'instant' }), y); await page.waitForTimeout(200);
    check(name, 'work: Card Flip plays its loop under the mouse only', Object.values(clip).every(Boolean), JSON.stringify(clip)); }
  // an interactive piece runs full screen with nothing but the close button, and is gone once closed (Esc works from inside it)
  { const live = await ev(async () => { const wait = ms => new Promise(r => setTimeout(r, ms)), d = document.querySelector('.lb'), y = scrollY; document.querySelector('.wcell[data-id="card-flip"] .wopen').click();
      for (let i = 0; i < 80 && !d.classList.contains('lb-on'); i++) await wait(100);
      const f = d.querySelector('iframe'), r = f.getBoundingClientRect(), w = f.contentWindow, x = d.querySelector('.lb-x').getBoundingClientRect(), top = document.elementFromPoint(x.left + x.width/2, x.top + x.height/2);
      const o = { on: d.classList.contains('lb-on'), full: r.width === innerWidth && Math.abs(r.height - innerHeight) < 1, bare: !w.document.querySelector('.dialkit-root,button,nav'), canvas: !!w.document.querySelector('canvas'), close: !!top.closest('.lb-x') };
      w.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape' })); for (let i = 0; i < 40 && (d.open || d.querySelector('iframe')); i++) await wait(100); await wait(200); return { ...o, shut: !d.open && !d.querySelector('iframe') && Math.abs(scrollY - y) < 4 }; });
    check(name, 'lightbox: an interactive piece runs full screen without controls, and closes', Object.values(live).every(Boolean), JSON.stringify(live)); }
  // project view: a tile opens its project over the page; Esc brings the work back where it was
  await page.locator('.wcell:not([hidden]) .wtitle a').first().scrollIntoViewIfNeeded(); await page.waitForTimeout(400);   // the click would scroll otherwise
  const yBefore = await ev(() => Math.round(scrollY));
  await page.click('.wcell:not([hidden]) .wtitle a'); await page.waitForTimeout(1200);
  const pv = await ev(() => { const v = document.getElementById('projectView'); return { open: v.classList.contains('open'), at: location.pathname, tab: document.title, loads: new URL('works/x', document.baseURI).pathname,
    title: (v.querySelector('.pv-title') || {}).textContent || '', imgs: v.querySelectorAll('.pv-g img').length, bar: document.getElementById('dock').classList.contains('show'),
    wide: v.scrollWidth - v.clientWidth }; });
  check(name, 'a tile opens its project', pv.open && pv.at === '/work/nyuway' && pv.tab.startsWith('Nyuway — ') && pv.loads === '/works/x' && pv.title.length > 1 && pv.imgs > 0, JSON.stringify(pv));
  check(name, 'project view hides the bar and fits the screen', !pv.bar && pv.wide <= 0, JSON.stringify(pv));
  await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await page.waitForTimeout(900);
  const back = await ev(() => ({ open: document.getElementById('projectView').classList.contains('open'), at: location.pathname, base: document.querySelectorAll('base').length, tab: document.title, y: Math.round(scrollY) }));
  check(name, 'Esc closes the project and returns to the work', !back.open && back.at === '/' && !back.base && back.tab.startsWith('Tejas') && Math.abs(back.y - yBefore) < 4, JSON.stringify(Object.assign(back, { before: yBefore })));

  // the back button closes it too, and at the very bottom of a project the pinned column stays where it was
  await page.goForward(); await page.waitForTimeout(900); const fw = await ev(() => [location.pathname, document.getElementById('projectView').classList.contains('open')].join());
  await page.goBack(); await page.waitForTimeout(900); check(name, 'the browser\'s Forward and Back open and close it', fw === '/work/nyuway,true' && await ev(() => location.pathname === '/' && !document.getElementById('projectView').classList.contains('open')), fw);
  await ev(() => { location.hash = '#project-avant'; }); await page.waitForTimeout(1500);
  check(name, 'an older #project- link opens the project at its new address', await ev(() => location.pathname === '/work/avant' && !location.hash && document.querySelector('.pv-title').textContent === 'Avant'));
  if (!phone){
    const pin = await ev(async () => { const v = document.getElementById('projectView'), top = () => Math.round(v.querySelector('.pv-info').getBoundingClientRect().top);
      v.scrollTop = 400; await new Promise(r => setTimeout(r, 300)); const a = top(); v.scrollTop = v.scrollHeight; await new Promise(r => setTimeout(r, 300)); return { mid: a, end: top() }; });
    check(name, 'project page: the side column does not shift at the bottom', pin.mid === pin.end, JSON.stringify(pin));
  }
  await page.click('.pv-back'); await page.waitForTimeout(900);
  check(name, 'project page: Back returns to the work', await ev(() => !document.getElementById('projectView').classList.contains('open') && !location.hash && location.pathname === '/'));
  // a project with its own gallery: every image is there and the first ones have loaded
  await ev(() => { location.hash = '#project-river'; }); await page.waitForTimeout(2500);
  const gal = await ev(() => { const im = [...document.querySelectorAll('#projectView .pv-g picture img')];
    return { n: im.length, loaded: im.slice(0, 2).filter(i => i.complete && i.naturalWidth > 0).length, sources: document.querySelectorAll('#projectView source[type="image/jxl"]').length }; });
  check(name, 'River opens with its 13-image gallery (JPEG XL with fallback)', gal.n === 13 && gal.sources >= 10 && gal.loaded === 2, JSON.stringify(gal));
  check(name, 'River fetches its images as you scroll, not all at once', await ev(() => document.querySelectorAll('#projectView .pv-g img[data-srcset]').length) >= 3);
  // the images that move: every scene of every project mounts with all its parts, runs on screen and rests off it
  for (const [slug, n] of [['nyuway', 7], ['river', 5], ['avant', 1], ['cotravelin', 4], ['onli', 4], ['timelaps', 7]]){
    await page.evaluate(s => { location.hash = '#project-' + s; }, slug); await page.waitForTimeout(500);
    const m = await page.evaluate(async n => { const wait = async (f, t = 6000) => { const e = performance.now() + t; while (!f() && performance.now() < e) await new Promise(r => setTimeout(r, 40)); return f(); };
      const tiles = [...document.querySelectorAll('#projectView [data-m]')], bad = [];
      for (const t of tiles){ t.scrollIntoView({ block: 'center', behavior: 'instant' }); if (!await wait(() => !!t.querySelector('.tm.in.run'))) bad.push(t.dataset.m); }
      const last = tiles[tiles.length - 1]; document.getElementById('projectView').scrollTo({ top: 0, behavior: 'instant' }); const rests = tiles.length < 2 || await wait(() => !last.querySelector('.tm.run'), 2000);
      return { ok: tiles.length === n && !bad.length && rests, tiles: tiles.length, bad, rests }; }, n);
    check(name, slug + ': the animated images run, and rest off screen', m.ok, JSON.stringify(m));
    if (slug === 'nyuway'){ const f = await ev(() => { const v = [...document.querySelectorAll('#projectView video')]; return { n: v.length, quiet: v.every(x => x.muted && x.playsInline && x.loop), off: v.slice(-3).every(x => x.paused) }; });
      check(name, 'nyuway: the films are silent and stop off screen', f.n === 9 && f.quiet && f.off, JSON.stringify(f)); }
    check(name, slug + ': every image has a hairline border', await ev(() => { const l = [...document.querySelectorAll('#projectView .pv-t')]; return l.length > 0 && l.every(t => { const c = getComputedStyle(t, '::after'); return parseFloat(c.borderTopWidth) * new DOMMatrix(c.transform).a === .5; }); }));
  }
  await page.keyboard.press('Escape'); await page.waitForTimeout(700);

  // theme switch (by hand only)
  await ev(() => document.getElementById('themeToggle').click()); await page.waitForTimeout(1200);
  check(name, 'theme switch turns dark on', await ev(() => document.documentElement.dataset.theme === 'dark'));
  check(name, 'browser bar colour follows the theme', await ev(() => document.querySelector('meta[name="theme-color"]').content.toLowerCase() === getComputedStyle(document.documentElement).getPropertyValue('--bg').trim().toLowerCase()));
  check(name, 'page can paint under the notch (viewport-fit=cover)', await ev(() => /viewport-fit=cover/.test(document.querySelector('meta[name="viewport"]').content)));

  // footer: its scene is fetched on the way there, runs, and the menu bar makes way for it
  await ev(() => scrollTo({ top: document.getElementById('works').offsetTop, behavior: 'instant' }));
  const ready = await page.waitForFunction(() => document.querySelector('#foot canvas.on') && document.getElementById('foot').getBoundingClientRect().top > innerHeight, null, { timeout: 12000 }).then(() => true, () => false);
  await ev(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' })); await page.waitForTimeout(700); await ev(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
  await page.waitForFunction(() => document.querySelector('#foot.live canvas.on') && !document.getElementById('dock').classList.contains('show'), null, { timeout: 12000 }).catch(() => {});
  const ft = await ev(() => { const f = document.getElementById('foot'), b = f.querySelector('.foot-say .btn').getBoundingClientRect(), s = f.querySelector('.foot-scene').getBoundingClientRect(); return { live: !!f.querySelector('canvas.on') && f.classList.contains('live'), dock: document.getElementById('dock').classList.contains('show'),
    onOrb: b.bottom < s.top + s.height*.515, cut: [...f.querySelectorAll('.foot-bar a, .foot-bar p')].some(e => e.scrollWidth > e.clientWidth + 1), wide: document.documentElement.scrollWidth > innerWidth, links: [...f.querySelectorAll('a[href]')].map(a => a.getAttribute('href')).join() }; });
  check(name, 'footer: the scene waits for the work, is ready before the footer, and runs', !early && ready && ft.live, JSON.stringify({ early, ready, ...ft }));
  check(name, 'footer: the menu bar makes way, the button sits on the orb, nothing is cut off', !ft.dock && ft.onOrb && !ft.cut && !ft.wide, JSON.stringify(ft));
  check(name, 'footer: email, LinkedIn, Instagram and X links', /mailto:.+linkedin\.com.+instagram\.com.+x\.com/.test(ft.links), ft.links);
  const sway = await ev(async () => { const c = document.querySelector('#foot canvas'), g = c.getContext('webgl2'); const q = c.getBoundingClientRect(), at = { clientX: q.left + q.width/2, clientY: q.top + q.height*.78, bubbles: true }; c.dispatchEvent(new PointerEvent('pointerdown', at)); c.dispatchEvent(new PointerEvent('pointerup', at)); await new Promise(r => setTimeout(r, 400)); return !g.isContextLost() && g.getError() === 0; });
  check(name, 'footer: touching the grass works', sway);
  check(name, 'footer: ends open to the edges', await page.waitForFunction(() => { scrollTo({ top: 1e7, behavior: 'instant' }); return getComputedStyle(document.querySelector('.foot-win')).getPropertyValue('--in') === '0px'; }, null, { timeout: 5000 }).then(() => true, () => false));
  const said = () => document.getElementById('footWith').lastElementChild.textContent, was = await ev(said);
  check(name, 'footer: "Made with …" changes', await page.waitForFunction(w => document.getElementById('footWith').lastElementChild.textContent !== w, was, { timeout: 8000 }).then(() => true, () => false), was);

  check(name, 'no errors', errors.length === 0, errors.slice(0, 3).join(' | '));
  await ctx.close();
}

(async () => {
  try { execFileSync('node', [path.join(ROOT, 'build.mjs'), '--check'], { stdio: 'pipe' }); check('build', 'index.html matches src/', true); }
  catch (e){ check('build', 'index.html matches src/', false, 'run `node build.mjs`'); }
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  await run(browser, base, 'desktop 1440×900', { viewport: { width: 1440, height: 900 } });
  await run(browser, base, 'phone 393×852', { viewport: { width: 393, height: 852 }, isMobile: true, hasTouch: true });
  await run(browser, base, 'small phone 360×640', { viewport: { width: 360, height: 640 }, isMobile: true, hasTouch: true });
  await browser.close(); server.close();
  let failed = 0;
  for (const r of results){ if (!r.ok) failed++; console.log((r.ok ? '  ok    ' : '  FAIL  ') + r.where + ' — ' + r.name + (r.ok || !r.detail ? '' : '  [' + r.detail + ']')); }
  console.log(failed ? `\n${failed} of ${results.length} checks failed` : `\nall ${results.length} checks passed`);
  process.exit(failed ? 1 : 0);
})();
