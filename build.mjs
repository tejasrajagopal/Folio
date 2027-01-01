#!/usr/bin/env node
// Builds the pages from src/: each "@@include path@@" line is replaced by that file from src/, and the code is minified
// (spaces, comments and long-winded syntax go; names stay). That needs esbuild: run `npm install` in tools/ once. `--plain` skips it.
// Pages: index (the site), about, process, resume and styleguide (the design system reference), and one for each project in
// PROJECT_INFO (config.js): work/<project>.html, from src/project.html with the project's text and gallery written into it.
// Bundles: case-motion.css/.js (src/motion/), the animated gallery images, which index only loads when a project with some opens;
// and footer-scene.js, the footer's WebGL scene, fetched as the visitor nears it.
// "@@hash file@@" becomes a short hash of that built file, so its address changes when it does.
// Run `node build.mjs` after editing anything in src/; `node build.mjs --check` exits 1 if a built page is out of date.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
const root = new URL('.', import.meta.url);
const read = p => readFileSync(new URL(p, root), 'utf8');
const MOTION = [['src/motion/bundle.css', 'case-motion.css'], ['src/motion/bundle.js', 'case-motion.js'], ['src/js/footer-scene.js', 'footer-scene.js']];
const built = {}, plain = process.argv.includes('--plain');
let es; if (!plain) try { es = createRequire(new URL('tools/', import.meta.url))('esbuild'); } catch(e){ console.error('esbuild is missing: run `npm install` in tools/, or build with --plain'); process.exit(1); }
const min = (code, loader) => es.transformSync(code, { loader, minifyWhitespace: true, minifySyntax: true, charset: 'utf8', target: loader === 'js' ? 'es2022' : undefined, legalComments: 'none' }).code.trim();
const small = (name, s) => plain ? s : name.endsWith('.js') ? min(s, 'js') + '\n' : name.endsWith('.css') ? min(s, 'css') + '\n'
  : s.replace(/(<script(?: type="module")?>)([\s\S]*?)(<\/script>)|(<style[^>]*>)([\s\S]*?)(<\/style>)/g, (m, a, js, b, c, css, d) => a ? a + min(js, 'js') + b : c + min(css, 'css') + d);
const PAGES = ['index', 'about', 'process', 'resume', 'styleguide'].map(n => [`src/${n}.html`, `${n}.html`]);
// the projects' pages: {{name}} in src/project.html is filled in from the same code the site runs
const site = 'https://tejasrajagopal.com/', projects = new Function('window', ['config', 'galleries', 'project-gallery'].map(f => read(`src/js/${f}.js`)).join('\n') +
  '\nreturn { PROJECT_INFO, GALLERIES, PROJECT_ALT, pvSlug, pvKind, pvName, pvGallery, pvMarkup };')({});
const WORK = Object.keys(projects.PROJECT_INFO).filter(n => n !== '_default').map(name => { const p = projects, slug = p.pvSlug(name), info = p.PROJECT_INFO[name], items = p.GALLERIES[slug], url = site + 'work/' + slug;
  const summary = `${name}: ${info.line}. ${p.pvKind(info)} by Tejas Rajagopal.`;
  const data = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'CreativeWork', '@id': url + '#project', name, headline: p.pvName(name), url, description: info.description, genre: info.disciplines.split('/').map(d => d + ' design'), about: info.industry, inLanguage: 'en',
      creator: { '@type': 'Person', '@id': site + '#person', name: 'Tejas Rajagopal', url: site, sameAs: ['https://www.linkedin.com/in/tejasrajagopal', 'https://x.com/tejasrajagopal'] }, isPartOf: { '@id': site + '#website' },
      image: items.map((it, i) => ({ '@type': 'ImageObject', contentUrl: `${site}works/${slug}/${it.n}.webp`, caption: p.PROJECT_ALT[slug][i], width: it.w, height: it.h })) },
    { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Tejas Rajagopal', item: site }, { '@type': 'ListItem', position: 2, name, item: url }] }] };
  return ['src/project.html', `work/${slug}.html`, { title: p.pvName(name), summary, url, slug, data: JSON.stringify(data), page: p.pvMarkup(name, p.pvGallery(name, slug, items, true), read('src/parts/mark.svg').trim(), true) }]; });
mkdirSync(new URL('work/', root), { recursive: true });
let stale = 0;
for (const [src, dest, fill] of [...MOTION, ...PAGES, ...WORK]){
  const out = built[dest] = small(dest, read(src).replace(/^@@include (.+?)@@\n/gm, (_, p) => read('src/' + p))
    .replace(/@@hash (.+?)@@/g, (_, f) => createHash('sha256').update(built[f]).digest('hex').slice(0, 10)).replace(/\{\{(\w+)\}\}/g, (m, k) => fill ? fill[k] : m));
  if (process.argv.includes('--check')){
    let cur = ''; try { cur = read(dest); } catch(e){}
    if (cur !== out){ console.error(dest + ' is out of date: run `node build.mjs`'); stale++; } else console.log(dest + ' is up to date');
  } else { writeFileSync(new URL(dest, root), out); console.log('built ' + dest + ' (' + out.length + ' bytes)'); }
}
if (stale) process.exit(1);
