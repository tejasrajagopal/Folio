#!/usr/bin/env node
// Prints resume.html to Tejas-Rajagopal-Resume.pdf (one A4 page, real text) and saves the picture of it used on the About page.
// Run after `node build.mjs`: node tools/resume.cjs   (needs Playwright's Chromium and ffmpeg)
const { chromium } = require('playwright'), path = require('node:path'), fs = require('node:fs'), { execFileSync } = require('node:child_process');
(async () => {
  const R = path.join(__dirname, '..'), b = await chromium.launch(), p = await b.newPage({ viewport: { width: 900, height: 1300 }, deviceScaleFactor: 2 });
  await p.goto('file://' + path.join(R, 'resume.html'), { waitUntil: 'networkidle' }); await p.evaluate(() => document.fonts.ready);
  const h = await p.evaluate(() => { const e = document.querySelector('.page'); return [e.scrollHeight, 297/25.4*96]; }); if (h[0] > h[1] + 1) throw new Error('the résumé runs past one page: ' + h);
  await p.pdf({ path: path.join(R, 'Tejas-Rajagopal-Resume.pdf'), format: 'A4', printBackground: true, preferCSSPageSize: true, tagged: true });
  const png = path.join(require('node:os').tmpdir(), `resume-${process.pid}.png`); await p.addStyleTag({ content: '.page{box-shadow:none!important}' }); await p.locator('.page').screenshot({ path: png });
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', png, '-vf', 'scale=900:-2', '-quality', '86', path.join(R, 'works/resume.webp')]); fs.unlinkSync(png); await b.close(); console.log('résumé: PDF and picture written');
})();
