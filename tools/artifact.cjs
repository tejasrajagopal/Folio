#!/usr/bin/env node
// Builds a single self-contained preview page of the real site (fonts and scripts inlined, images beside it as works/NN.webp)
// with the band-motion picker, for publishing as a private preview. Usage: node tools/artifact.cjs <out.html>
const fs = require('node:fs'), path = require('node:path');
const { HEAD, UI } = require('./picker.cjs');
const ROOT = path.join(__dirname, '..'), read = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
const html = read('index.html');
const cut = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i); if (i < 0 || j < 0) throw new Error('missing ' + a); return html.slice(i + a.length, j); };
let css = cut('<style>', '</style>').replace(/url\(fonts\/([\w-]+\.woff2)\)/g, (_, f) =>
  'url(data:font/woff2;base64,' + fs.readFileSync(path.join(ROOT, 'fonts', f)).toString('base64') + ')');
let body = cut('<body>', '</body>');
const lenis = '<script src="vendor/lenis.min.js"></script>';
if (!body.includes(lenis)) throw new Error('lenis tag not found');
body = body.replace(lenis, () => '<script>' + read('vendor/lenis.min.js') + '</script>');
// DialKit (the preview panel) is inlined; the page's own loader, which fetches it from vendor/, is dropped
if (!/<script>\s*\/\/ DialKit[\s\S]*?<\/script>/.test(body)) throw new Error('DialKit loader not found');
body = body.replace(/<script>\s*\/\/ DialKit[\s\S]*?<\/script>/, () => '<style>' + read('vendor/styles.css') + '</style><script>' + read('vendor/browser.global.js').replace(/<\/script/gi, '<\\/script') + '</script>');
// the preview host doesn't serve .jxl files, so the preview shows the WebP copies (the site itself keeps JPEG XL first)
const jxlSource = `<source type="image/jxl" srcset="\${set('jxl')}" sizes="\${sizes}">`;
if (!body.includes(jxlSource)) throw new Error('JPEG XL <source> not found in the built page');
body = body.replace(jxlSource, '');          // the #tune panel isn't part of the preview
// nor AVIF: it gets WebP copies of the hero's pictures (made beside the page by tools/images.py preview) and the work tiles' WebPs
for (const [from, to] of [["s: '-s.avif'", "s: '-s.webp'"], ["l: '-l.avif'", "l: '-l.webp'"], ["works/avif/${c.id}${innerWidth < 700 ? '-s' : ''}.avif", 'works/${c.id}.webp']]){
  if (!body.includes(from)) throw new Error('not found in the built page: ' + from);
  body = body.split(from).join(to); }
// the same Google Fonts the site loads (Faculty Glyphic, Google Sans Flex/Code…), read from the built page so they never drift
const fontsUrl = (html.match(/https:\/\/fonts\.googleapis\.com\/css2\?[^"']+/) || [])[0];
if (!fontsUrl) throw new Error('Google Fonts link not found in index.html');
const out = `<title>Folio Motion Preview</title>
<link rel="stylesheet" href="${fontsUrl.replace(/&amp;/g, '&')}">
<style>${read('vendor/lenis.css')}</style>
<style>${css}</style>
${HEAD}
${body}
${UI}
`;
fs.writeFileSync(process.argv[2], out);
// phone.html: the same page as a standalone document, for the picker's phone view (published beside the page)
const phone = path.join(path.dirname(process.argv[2]), 'phone.html');
fs.writeFileSync(phone, '<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n</head>\n<body>\n' + out + '</body>\n</html>\n');
// the button's physics engine, fetched on first use: publish it beside the page as vendor/matter.min.js
fs.mkdirSync(path.join(path.dirname(process.argv[2]), 'vendor'), { recursive: true });
fs.copyFileSync(path.join(ROOT, 'vendor/matter.min.js'), path.join(path.dirname(process.argv[2]), 'vendor/matter.min.js'));
console.log('wrote', phone);
console.log('wrote', process.argv[2], out.length, 'bytes; DialKit script removed:', !/DialKit \(~420/.test(out));
