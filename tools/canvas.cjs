#!/usr/bin/env node
// Builds the Folio canvas (a Figma-style design canvas around the real site) into a folder, ready to publish or serve:
//   <out>/index.html  the canvas (tools/canvas.html)
//   <out>/site.html   the built site, unchanged except: no JPEG XL <source> (preview hosts don't serve .jxl) and no #tune panel
//   plus the files the site loads (vendor/, fonts/, works/, favicon) — copied, so the folder works as is.
// Usage: node tools/canvas.cjs <out-dir>     then open <out-dir>/index.html through any static server.
const fs = require('node:fs'), path = require('node:path');
const ROOT = path.join(__dirname, '..'), OUT = path.resolve(process.argv[2] || 'canvas-out');
let site = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const jxl = '<source type="image/jxl" srcset="${set(\'jxl\')}" sizes="${sizes}">';
if (!site.includes(jxl)) throw new Error('JPEG XL <source> not found'); site = site.replace(jxl, '');
site = site.replace(/<script>\s*\/\/ DialKit[\s\S]*?<\/script>/, '');
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'site.html'), site);
fs.copyFileSync(path.join(__dirname, 'canvas.html'), path.join(OUT, 'index.html'));
const files = ['favicon.svg', 'vendor/lenis.min.js', 'vendor/lenis.css'];
for (const d of ['fonts']) for (const f of fs.readdirSync(path.join(ROOT, d))) files.push(d + '/' + f);
for (const f of fs.readdirSync(path.join(ROOT, 'works'))){ const p = path.join(ROOT, 'works', f);
  if (fs.statSync(p).isDirectory()){ for (const g of fs.readdirSync(p)) if (g.endsWith('.webp')) files.push('works/' + f + '/' + g); }
  else if (f.endsWith('.webp')) files.push('works/' + f); }
for (const f of files){ fs.mkdirSync(path.join(OUT, path.dirname(f)), { recursive: true }); fs.copyFileSync(path.join(ROOT, f), path.join(OUT, f)); }
fs.writeFileSync(path.join(OUT, 'files.json'), JSON.stringify(['site.html', ...files]));
console.log('canvas →', OUT, '·', files.length + 2, 'files');
