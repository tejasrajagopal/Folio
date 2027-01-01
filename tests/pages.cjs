#!/usr/bin/env node
// Checks the inner pages (about, process, resume) in Chromium. Run: node tests/pages.cjs   (home page: tests/smoke.cjs)
const { chromium } = require('playwright'), http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const ROOT = path.join(__dirname, '..'), T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2', '.pdf': 'application/pdf' };
let bad = 0, n = 0; const check = (who, what, ok, got) => { n++; if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${who}: ${what}${ok ? '' : '  → ' + JSON.stringify(got)}`); };
const srv = http.createServer((q, r) => { let f = path.join(ROOT, path.normalize(decodeURIComponent(q.url.split('?')[0])).replace(/\/$/, '/index.html')); if (!path.extname(f) && fs.existsSync(f + '.html')) f += '.html'; if (!f.startsWith(ROOT) || !fs.existsSync(f)){ r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
srv.listen(0, async () => {
  const at = `http://localhost:${srv.address().port}/`, gl = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), flat = await chromium.launch({ args: ['--disable-3d-apis'] });
  const open = async (b, u, o = {}) => { const c = await b.newContext({ viewport: { width: 1280, height: 800 }, ...o }), p = await c.newPage(); p.er = []; p.on('pageerror', e => p.er.push(e.message)); p.on('response', r => r.status() >= 400 && p.er.push(r.status() + ' ' + r.url())); await p.goto(at + u); return p; };
  const theme = p => p.evaluate(() => document.documentElement.dataset.theme || 'light'), into = (p, s) => p.evaluate(s => document.querySelector(s).scrollIntoView({ block: 'center' }), s);
  const sky = async () => {
    const p = await open(gl, 'about.html?q=low'); await p.waitForFunction(() => document.getElementById('hint').style.transform, null, { timeout: 30000 });
    const [x, y] = await p.evaluate(() => { const m = new DOMMatrix(getComputedStyle(document.getElementById('hint')).transform); return [m.e - 26, m.f + 7]; });
    await p.mouse.move(x, y); await p.mouse.down(); for (let i = 1; i <= 8; i++){ await p.mouse.move(x + i*25, y + i*i*6); await p.waitForTimeout(80); } await p.mouse.up();
    const dark = await p.waitForFunction(() => document.documentElement.dataset.theme === 'dark', null, { timeout: 9000 }).then(() => 1, () => 0); check('about', 'dragging the sun down turns the site dark', dark);
    await p.waitForTimeout(1200); await p.click('.dock-right [data-theme-btn]'); const day = await p.waitForFunction(() => !document.documentElement.dataset.theme, null, { timeout: 9000 }).then(() => 1, () => 0); check('about', 'the theme button brings the day back', day);
    check('about', 'no errors with the sky running', !p.er.length, p.er); await p.context().close();       // the sky is drawn in software here: left open it would starve the next page
  };
  const story = async () => {
    const p = await open(flat, 'about.html'); await into(p, '#say2'); await p.waitForTimeout(1200); const before = parseInt(await p.textContent('#protein')) || 0; await p.click('[data-toy=paneer]'); await p.waitForTimeout(900);
    check('about', 'paneer drops six cubes', parseInt(await p.textContent('#protein')) === before + 6, before); await p.click('[data-toy=book]'); check('about', 'book throws pages', await p.locator('.leaf').count() === 9); await p.click('[data-toy=music]'); check('about', 'music throws a note', await p.locator('.note').count() > 0);
    await into(p, '#jobs'); await p.waitForTimeout(700); await p.hover('.job:nth-child(10)'); await p.waitForTimeout(900); const y = await p.evaluate(() => [...document.querySelectorAll('#year b')].map(b => -parseInt(b.style.transform.slice(11))/10).join('')); check('about', 'hovering FamPay rolls the year to 2022', y === '2022', y);
    check('about', 'eleven places of work', await p.locator('.job').count() === 11); await into(p, '#wall'); await p.waitForTimeout(500); const h = await p.evaluate(() => document.getElementById('wall').offsetHeight); await p.mouse.move(420, 400, { steps: 4 }); await p.waitForTimeout(700);
    const w = await p.evaluate(() => [Math.max(...[...document.querySelectorAll('#wall i')].map(i => +i.style.getPropertyValue('--wt'))), document.getElementById('wall').offsetHeight]); check('about', 'names get heavier near the cursor without moving lines', w[0] > 600 && w[1] === h, [w, h]); check('about', 'no errors without WebGL', !p.er.length, p.er);
  };
  const proc = async () => {
    const p = await open(gl, 'process.html'); await p.evaluate(() => scrollTo(0, document.querySelector('.steps-w').offsetTop)); 
    check('process', 'the first scenes are drawn', await p.waitForFunction(() => [...document.querySelectorAll('.art canvas')].slice(0, 3).every(c => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let k = 0; for (let i = 0; i < d.length; i += 400) if (Math.abs(d[i] - d[0]) > 12) k++; return k > 20; }), null, { timeout: 15000 }).then(() => 1, () => 0));
    check('process', 'no errors', !p.er.length, p.er);
  };
  const dial = async () => {
    const p = await open(flat, 'process.html'); await into(p, '#wheel'); await p.waitForTimeout(3200); const c = await p.evaluate(() => { const r = document.getElementById('wheel').getBoundingClientRect(); return [r.left + r.width/2, r.top + r.height/2, r.width*.4]; }), who = () => p.textContent('#whoN');
    check('process', 'the wheel rests on Creator', await who() === 'Creator', await who()); await p.mouse.click(c[0] + c[2], c[1]); await p.waitForTimeout(2200); check('process', 'clicking a wedge brings it to the top', await who() === 'Magician', await who());
    await p.focus('#dialIn'); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(1500); check('process', 'arrow keys turn it', await who() === 'Ruler', await who()); check('process', 'without WebGL the steps stand as text', await p.evaluate(() => getComputedStyle(document.querySelector('.art')).display) === 'none'); check('process', 'no errors without WebGL', !p.er.length, p.er);
  };
  const sizes = async () => { for (const u of ['about', 'process', 'resume']) for (const [w, h] of [[320, 568], [390, 844], [768, 1024], [1024, 640], [1920, 1080]]){ const p = await open(flat, u + '.html', { viewport: { width: w, height: h } }); await p.waitForTimeout(350); const o = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); check(u, `${w}×${h}: nothing sticks out sideways`, o <= 0 && !p.er.length, [o, p.er]); await p.context().close(); } };
  const rest = async () => {
    const m = await open(flat, 'about.html', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); await m.tap('#dockMenu'); await m.waitForTimeout(450); check('about', 'phone menu opens', await m.getAttribute('#dockMenu', 'aria-expanded') === 'true'); await m.tap('#dockPanel a[href="process.html"]'); await m.waitForURL('**/process.html'); check('about', 'phone menu goes to Process', true);
    const r = await open(flat, 'process.html', { reducedMotion: 'reduce' }); check('process', 'reduced motion: the title stays put', await r.evaluate(() => [...document.querySelectorAll('#chaos i')].every(i => !i.style.transform)));
    await r.click('.dock-right [data-theme-btn]'); await r.click('.dock-right a[href="about.html"]'); await r.waitForURL('**/about.html'); check('about', 'the theme carries over between pages', await theme(r) === 'dark');
    const j = await open(flat, 'about.html', { javaScriptEnabled: false }); check('about', 'reads without scripts', await j.locator('.job p').first().isVisible() && await j.locator('#cvH').isVisible());
    const pdf = fs.readFileSync(path.join(ROOT, 'Tejas-Rajagopal-Resume.pdf')); check('resume', 'the PDF is one page', (pdf.toString('latin1').match(/\/Type\s*\/Page\b/g) || []).length === 1);
  };
  // a project's own page: everything is in the HTML, pictures load on the way down, the moving ones move, and it leads back to the work
  const MOVES = { nyuway: 7, avant: 1, river: 5, cotravelin: 4, onli: 4, timelaps: 7 }, N = { nyuway: 16, avant: 12, river: 13, cotravelin: 13, onli: 13, timelaps: 14 };
  const work = async slug => {
    const html = fs.readFileSync(path.join(ROOT, 'work', slug + '.html'), 'utf8'), ld = JSON.parse(/ld\+json">(.*?)<\/script>/s.exec(html)[1])['@graph'], alts = [...html.matchAll(/<img [^>]*?alt="([^"]*)" decoding/g)].map(m => m[1]), url = 'https://tejasrajagopal.com/work/' + slug;
    check(slug, 'its text, picture descriptions and search data are in the page', html.split('<script>')[1].split('<h1').length === 2 && alts.length === N[slug] && new Set(alts).size === alts.length && ld[0].image.length === N[slug] && ld[0].creator.sameAs.length === 2 && html.includes(`rel="canonical" href="${url}"`) && fs.existsSync(path.join(ROOT, 'works/og', slug + '.jpg')) && fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8').includes(`<loc>${url}</loc>`), [alts.length, ld[0].image.length]);
    for (const [who, o] of [['desktop', {}], ['phone', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }]]){
      const p = await open(flat, 'work/' + slug, o); await p.waitForTimeout(600); const early = await p.evaluate(() => document.querySelectorAll('.pv-g img[data-srcset]').length);
      const r = await p.evaluate(async () => { const wait = async (f, t = 7000) => { const e = performance.now() + t; while (!f() && performance.now() < e) await new Promise(r => setTimeout(r, 40)); return f(); }, bad = [], tiles = [...document.querySelectorAll('.pv-t')];
        for (const t of tiles){ t.scrollIntoView({ block: 'center', behavior: 'instant' }); const i = t.querySelector('picture img'); if (!await wait(() => i.complete && i.naturalWidth > 0 && (!t.dataset.m || t.querySelector('.tm.in.run')))) bad.push(i.alt); }
        const last = [...document.querySelectorAll('[data-m]')].pop(); scrollTo({ top: 0, behavior: 'instant' }); const rests = document.querySelectorAll('[data-m]').length < 2 || await wait(() => !last.querySelector('.tm.run'), 2000);
        return { bad, rests, moves: document.querySelectorAll('.tm.in').length, wide: document.documentElement.scrollWidth - innerWidth }; });
      check(slug, who + ': every picture loads on the way down, the moving ones run and rest', early > 2 && !r.bad.length && r.rests && r.moves === MOVES[slug] && r.wide <= 0, { early, ...r }); check(slug, who + ': no errors', !p.er.length, p.er);
      if (who === 'phone'){ await p.tap('.pv-back'); await p.waitForURL('**/#works'); check(slug, 'its arrow leads back to the work', true); } await p.context().close(); } };
  const works = async () => { await Promise.all([['nyuway', 'avant'], ['river', 'cotravelin'], ['onli', 'timelaps']].map(async l => { for (const s of l) await work(s); }));
    const p = await open(flat, 'work/nyuway', { javaScriptEnabled: false }); check('nyuway', 'reads without scripts', await p.locator('h1').isVisible() && await p.locator('.pv-t').nth(5).locator('> img, noscript img').count() > 0); await p.context().close(); };
  await Promise.all([sky(), story().then(dial), sizes().then(rest)].map(p => p.catch(e => check('run', e.message.split('\n')[0], false)))); await proc().catch(e => check('run', e.message.split('\n')[0], false)); await works().catch(e => check('run', e.message.split('\n')[0], false));
  await gl.close(); await flat.close(); srv.close(); console.log(`${n - bad}/${n} checks passed`); process.exit(bad ? 1 : 0);
});
