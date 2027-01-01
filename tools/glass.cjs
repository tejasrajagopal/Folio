#!/usr/bin/env node
// The real home page with one small panel (tools/glass.html) for the menu bar's glass, for publishing as a private page.
// Needs a plain build: node build.mjs --plain && node tools/glass.cjs <folder> && node build.mjs
const fs = require('node:fs'), path = require('node:path'), { execFileSync } = require('node:child_process');
const ROOT = path.join(__dirname, '..'), out = path.resolve(process.argv[2]), read = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
let s = read('index.html');
const swap = (a, b, all) => { if (!s.includes(a)) throw new Error('not found in the built page: ' + a.slice(0, 90)); s = all ? s.split(a).join(b) : s.replace(a, () => b); };
fs.mkdirSync(out, { recursive: true });
s = s.replace(/url\((fonts\/[\w-]+\.woff2)\)/g, (_, f) => 'url(data:font/woff2;base64,' + fs.readFileSync(path.join(ROOT, f)).toString('base64') + ')');
s = s.replace(/<link[^>]*href="?fonts\/[^>]*>/g, '').replace(/<link[^>]*vendor\/lenis\.css[^>]*>/, () => '<style>' + read('vendor/lenis.css') + '</style>');
swap('<script src="vendor/lenis.min.js"></script>', '<script>' + read('vendor/lenis.min.js') + '</script>');
// straight to the page: no opening, and a handle on the bar for the panel
swap('oncePerSession:false', 'oncePerSession:true'); swap('<body', "<script>try{sessionStorage.setItem('orbitIntroSeen','1')}catch(e){}</script>\n<body");
swap('  kit.subscribe(applyStatic);', '  window.FOLIO_GLASS = { LQ, liquidBar, lenis: () => lenis, theme: () => swapTheme() };\n  kit.subscribe(applyStatic);');
// the preview host serves no AVIF: WebP copies
swap("works/avif/${c.id}${innerWidth < 600 ? '-s' : ''}.avif", 'works/${c.id}.webp', true); swap("${innerWidth < 600 ? '-s' : ''}.avif`; return im", '.webp`; return im');
swap("'-s.avif'", "'-s.webp'", true); swap("'-l.avif'", "'-l.webp'", true);
swap('</body>', read('tools/glass.html') + '\n</body>'); s = s.replace(/<title>[^<]*<\/title>/, `<title>Menu bar glass</title>
<meta name="claude:search" content="A control panel for the glass menu bar of a portfolio website, shown over the real page. Sliders set opacity, blur, colour, edge bend, rim light and shadow, for desktop and phone, in light and dark. Also called a glassmorphism or liquid glass tuner.">`);
// the pictures, smaller, in one file: paths are swapped for them as the page sets them
swap('<body', `<script src="pack.js"></script><script>{const d=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,'src');Object.defineProperty(HTMLImageElement.prototype,'src',{...d,set(v){d.set.call(this,PACK[String(v).split('?')[0]]||v)}})}</script>\n<body`);
fs.writeFileSync(path.join(out, 'index.html'), s);
fs.writeFileSync(path.join(out, 'phone.html'), s.replace('<head>', '<head><script>window.FOLIO_PHONE=1</script>'));
execFileSync('python3', ['-c', `
import sys, io, json, base64, pathlib
from PIL import Image
W = pathlib.Path('works'); P = {}
def add(key, f, w, q):
    im = Image.open(f).convert('RGB'); im.thumbnail((w, w * 2), Image.LANCZOS); b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=5); P[key] = 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode()
for f in sorted(W.glob('*.webp')): add('works/' + f.name, f, 1100, 80)
for f in sorted(W.glob('*/r/*.webp')): add(f.as_posix(), f, 1100, 80)
for f in sorted((W / 'orbit').glob('*.avif')): add('works/orbit/' + f.stem + '.webp', f, 640, 72)
open(sys.argv[1], 'w').write('window.PACK=' + json.dumps(P))`, path.join(out, 'pack.js')], { cwd: ROOT, stdio: 'inherit' });
console.log('wrote', out, (s.length / 1e6).toFixed(1) + ' MB page,', (fs.statSync(path.join(out, 'pack.js')).size / 1e6).toFixed(1) + ' MB pictures');
