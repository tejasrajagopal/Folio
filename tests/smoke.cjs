#!/usr/bin/env node
// Smoke test: loads the built site at desktop and phone sizes and fails on the things that have broken before.
// Run: node tests/smoke.cjs      (needs Playwright with Chromium; no other dependencies)
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const { execFileSync } = require('node:child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const TYPES = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.svg':'image/svg+xml', '.webp':'image/webp', '.mp4':'video/mp4', '.json':'application/json',
  '.woff2':'font/woff2', '.png':'image/png', '.jpg':'image/jpeg', '.txt':'text/plain', '.xml':'application/xml' };
const server = http.createServer((req, res) => {
  let p = path.normalize(decodeURIComponent(req.url.split('?')[0])); if (p.endsWith(path.sep) || p === '/') p = path.join(p, 'index.html');
  const f = path.join(ROOT, p);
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
  page.on('requestfailed', r => errors.push('request failed: ' + r.url()));
  await page.goto(base, { waitUntil: 'load' });
  await page.waitForFunction(() => document.getElementById('centre').classList.contains('in'), null, { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(1500);
  const phone = !!opts.isMobile;
  const ev = f => page.evaluate(f);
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
  // the work: every picture is a tile in its own proportions (nothing cropped); the tiles of a row are equally tall and fill it
  const mas = await ev(() => { const wg = document.getElementById('worksGrid').getBoundingClientRect(), bands = [...document.querySelectorAll('#worksGrid .wg-band')];
    return { projects: new Set([...document.querySelectorAll('.wcell .wtitle a')].map(a => a.getAttribute('href'))).size,
      cropped: [...document.querySelectorAll('.wcell:not(.wsample) img')].filter(m => { const r = m.closest('.wframe').getBoundingClientRect(); return Math.abs(r.width / r.height / (m.getAttribute('width') / m.getAttribute('height')) - 1) > .02; }).length,
      full: bands.every(b => Math.abs(b.lastElementChild.getBoundingClientRect().right - bands[0].lastElementChild.getBoundingClientRect().right) < 2),
      level: bands.every(b => { const h = [...b.children].map(c => c.querySelector('.wframe').getBoundingClientRect().height); return Math.max(...h) - Math.min(...h) < 3; }),
      single: innerWidth >= 600 || bands.every(b => b.children.length === 1) }; });
  check(name, 'work: 52 tiles in their own proportions, in level, filled rows (phones: one to a row), with the three projects linked', all === 52 && mas.projects === 3 && !mas.cropped && mas.full && mas.level && mas.single, all + ' items ' + JSON.stringify(mas));
  if (phone){
    // the statement fills one screen and the page snaps: from the statement, one scroll lands on the work
    const snapped = await ev(async () => { const it = document.getElementById('mIntro');
      scrollTo(0, it.getBoundingClientRect().top + scrollY); await new Promise(r => setTimeout(r, 900));
      const fits = Math.abs(it.getBoundingClientRect().height - innerHeight) < 2;
      const cs = getComputedStyle(document.documentElement);
      return { fits, snap: cs.scrollSnapType, stop: getComputedStyle(document.getElementById('works')).scrollSnapStop }; });
    check(name, 'phone: statement fills one screen; snapping is soft (proximity, no forced stops)', snapped.fits && /^y/.test(snapped.snap) && !/mandatory/.test(snapped.snap) && snapped.stop === 'normal', JSON.stringify(snapped));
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
    check(name, 'lightbox: a Lab tile opens large and fits, the arrow key moves on', a.open && a.ok && a.fits && a.inside && b.open && b.ok && b.fits && b.src !== a.src, JSON.stringify([a, b]));
    check(name, 'lightbox: Esc and Back close it, in place', !c.open && !d.open && Math.abs(c.y - y0) < 4 && Math.abs(d.y - y0) < 4, JSON.stringify([y0, c, d])); }
  // project view: a tile opens its project over the page; Esc brings the work back where it was
  await page.locator('.wcell:not([hidden]) .wtitle a').first().scrollIntoViewIfNeeded(); await page.waitForTimeout(400);   // the click would scroll otherwise
  const yBefore = await ev(() => Math.round(scrollY));
  await page.click('.wcell:not([hidden]) .wtitle a'); await page.waitForTimeout(1200);
  const pv = await ev(() => { const v = document.getElementById('projectView'); return { open: v.classList.contains('open'), hash: location.hash,
    title: (v.querySelector('.pv-title') || {}).textContent || '', imgs: v.querySelectorAll('.pv-g img').length, bar: document.getElementById('dock').classList.contains('show'),
    wide: v.scrollWidth - v.clientWidth }; });
  check(name, 'a tile opens its project', pv.open && pv.hash.startsWith('#project-') && pv.title.length > 1 && pv.imgs > 0, JSON.stringify(pv));
  check(name, 'project view hides the bar and fits the screen', !pv.bar && pv.wide <= 0, JSON.stringify(pv));
  await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await page.waitForTimeout(900);
  const back = await ev(() => ({ open: document.getElementById('projectView').classList.contains('open'), hash: location.hash, y: Math.round(scrollY) }));
  check(name, 'Esc closes the project and returns to the work', !back.open && back.hash === '' && Math.abs(back.y - yBefore) < 4, JSON.stringify(Object.assign(back, { before: yBefore })));

  // the back button closes it too, and at the very bottom of a project the pinned column stays where it was
  await ev(() => { location.hash = '#project-avant'; }); await page.waitForTimeout(1500);
  if (!phone){
    const pin = await ev(async () => { const v = document.getElementById('projectView'), top = () => Math.round(v.querySelector('.pv-info').getBoundingClientRect().top);
      v.scrollTop = 400; await new Promise(r => setTimeout(r, 300)); const a = top(); v.scrollTop = v.scrollHeight; await new Promise(r => setTimeout(r, 300)); return { mid: a, end: top() }; });
    check(name, 'project page: the side column does not shift at the bottom', pin.mid === pin.end, JSON.stringify(pin));
  }
  await page.click('.pv-back'); await page.waitForTimeout(900);
  check(name, 'project page: Back returns to the work', await ev(() => !document.getElementById('projectView').classList.contains('open') && location.hash === ''));
  // a project with its own gallery: every tile is there; the case-study tiles move (live/), the colour tile stays a picture
  await ev(() => { location.hash = '#project-river'; });
  await page.waitForFunction(() => document.querySelectorAll('#projectView .live.on').length >= 2, null, { timeout: 12000 }).catch(() => {});
  const gal = await ev(() => { const q = s => document.querySelectorAll('#projectView ' + s).length;
    return { n: q('.pv-g .pv-t'), moving: q('[data-live]'), built: q('.live.on'), failed: q('.live-still'), sources: q('source[type="image/jxl"]') }; });
  check(name, 'River opens with its 13 tiles, 12 of them moving', gal.n === 13 && gal.moving === 12 && gal.sources === 1 && gal.built >= 2 && !gal.failed, JSON.stringify(gal));
  await page.keyboard.press('Escape'); await page.waitForTimeout(700);
  check(name, 'closing a project stops its tiles', await ev(() => window.Live.tiles.size === 0));
  // tiles drawn on the graphics card: something is really painted, the drawing is let go of with the page, and a lost graphics card brings the still back
  const gl = await ev(async () => { const h = document.createElement('div'); h.id = 'glBox'; document.body.append(h); const wait = ms => new Promise(r => setTimeout(r, ms)), out = {};
    for (const id of ['river/03', 'avant/02']){ h.innerHTML = `<div style="position:fixed;left:0;top:0;width:240px;height:240px;z-index:999" data-live="${id}" data-still="works/${id}.webp"></div>`; window.Live.mount(h); const t = h.firstChild._live; await t.done; if (!t.s){ out[id] = 'not built'; continue; }
      await wait(500); t.s.rest(); const c = t.s.el.querySelector('canvas'), k = document.createElement('canvas'); k.width = k.height = 24; const x = k.getContext('2d'); x.drawImage(c, 0, 0, 24, 24); const solid = [...x.getImageData(0, 0, 24, 24).data].filter((v, i) => i % 4 === 3 && v > 200).length;
      if (id === 'river/03') c.dispatchEvent(new Event('webglcontextlost')); await wait(100); const still = id !== 'river/03' || t.failed; window.Live.unmount(h); out[id] = solid > 40 && still ? 'ok' : JSON.stringify({ solid, still }); }
    h.remove(); return out; });
  check(name, '3D tiles draw, and fall back to the still', Object.values(gl).every(v => v === 'ok'), JSON.stringify(gl));
  // film tiles: a clip plays while on screen, holds still off screen, and is let go of with the page
  await ev(() => { document.body.insertAdjacentHTML('beforeend', '<div id="filmTest" style="position:fixed;left:0;top:0;width:260px;height:170px;z-index:999" data-live="nyuway/04" data-still="works/nyuway/04.webp"></div>'); const h = document.createElement('div'); h.id = 'filmBox'; const t = document.getElementById('filmTest'); t.replaceWith(h); h.append(t); window.Live.mount(h); });
  const film = await ev(async () => { const t = document.getElementById('filmTest')._live, wait = ms => new Promise(r => setTimeout(r, ms)); await t.done; if (!t.s) return 'not built'; await wait(900); const v = t.s.clips[0].v, on = !v.paused && v.currentTime > 0;
    t.el.style.top = '-9999px'; await wait(400); const off = v.paused; window.Live.unmount(document.getElementById('filmBox')); const gone = !v.getAttribute('src'); document.getElementById('filmBox').remove(); return on && off && gone ? 'ok' : JSON.stringify({ on, off, gone }); });
  check(name, 'film tiles play, stop off screen and are let go of', film === 'ok', film);
  // with reduced motion the same gallery is its still pictures
  await page.emulateMedia({ reducedMotion: 'reduce' }); await ev(() => { location.hash = '#project-river'; }); await page.waitForTimeout(2500);
  const calm = await ev(() => { const im = [...document.querySelectorAll('#projectView .pv-g img')];
    return { n: im.length, loaded: im.slice(0, 2).filter(i => i.complete && i.naturalWidth > 0).length, sources: document.querySelectorAll('#projectView source[type="image/jxl"]').length, moving: document.querySelectorAll('#projectView [data-live]').length }; });
  check(name, 'reduced motion: River shows its 13 pictures (JPEG XL with fallback)', calm.n === 13 && calm.sources === 13 && calm.loaded === 2 && !calm.moving, JSON.stringify(calm));
  await page.keyboard.press('Escape'); await page.waitForTimeout(700);

  await page.emulateMedia({ reducedMotion: 'no-preference' });

  // theme switch (by hand only)
  await ev(() => document.getElementById('themeToggle').click()); await page.waitForTimeout(1200);
  check(name, 'theme switch turns dark on', await ev(() => document.documentElement.dataset.theme === 'dark'));
  check(name, 'browser bar colour follows the theme', await ev(() => document.querySelector('meta[name="theme-color"]').content.toLowerCase() === getComputedStyle(document.documentElement).getPropertyValue('--bg').trim().toLowerCase()));
  check(name, 'page can paint under the notch (viewport-fit=cover)', await ev(() => /viewport-fit=cover/.test(document.querySelector('meta[name="viewport"]').content)));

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
