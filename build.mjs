#!/usr/bin/env node
// Builds the pages from src/: each "@@include path@@" line is replaced by that file from src/. No dependencies.
// Pages: index (the site), about, process, resume and styleguide (the design system reference).
// Bundles: case-motion.css/.js (src/motion/), the animated gallery images, which index only loads when a project with some opens.
// "@@hash file@@" becomes a short hash of that built file, so its address changes when it does.
// Run `node build.mjs` after editing anything in src/; `node build.mjs --check` exits 1 if a built page is out of date.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const root = new URL('.', import.meta.url);
const read = p => readFileSync(new URL(p, root), 'utf8');
const MOTION = [['src/motion/bundle.css', 'case-motion.css'], ['src/motion/bundle.js', 'case-motion.js']];
const built = {};
const PAGES = ['index', 'about', 'process', 'resume', 'styleguide'].map(n => [`src/${n}.html`, `${n}.html`]);
let stale = 0;
for (const [src, dest] of [...MOTION, ...PAGES]){
  const out = built[dest] = read(src).replace(/^@@include (.+?)@@\n/gm, (_, p) => read('src/' + p))
    .replace(/@@hash (.+?)@@/g, (_, f) => createHash('sha256').update(built[f]).digest('hex').slice(0, 10));
  if (process.argv.includes('--check')){
    let cur = ''; try { cur = read(dest); } catch(e){}
    if (cur !== out){ console.error(dest + ' is out of date: run `node build.mjs`'); stale++; } else console.log(dest + ' is up to date');
  } else { writeFileSync(new URL(dest, root), out); console.log('built ' + dest + ' (' + out.length + ' bytes)'); }
}
if (stale) process.exit(1);
