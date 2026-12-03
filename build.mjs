#!/usr/bin/env node
// Builds the pages from src/: each "@@include path@@" line is replaced by that file from src/. No dependencies.
// Pages: src/index.html → index.html (the site) and src/styleguide.html → styleguide.html (the design system reference).
// Run `node build.mjs` after editing anything in src/; `node build.mjs --check` exits 1 if a built page is out of date.
import { readFileSync, writeFileSync } from 'node:fs';
const root = new URL('.', import.meta.url);
const read = p => readFileSync(new URL(p, root), 'utf8');
const PAGES = [['src/index.html', 'index.html'], ['src/styleguide.html', 'styleguide.html']];
let stale = 0;
for (const [src, dest] of PAGES){
  const out = read(src).replace(/^@@include (.+?)@@\n/gm, (_, p) => read('src/' + p));
  if (process.argv.includes('--check')){
    let cur = ''; try { cur = read(dest); } catch(e){}
    if (cur !== out){ console.error(dest + ' is out of date: run `node build.mjs`'); stale++; } else console.log(dest + ' is up to date');
  } else { writeFileSync(new URL(dest, root), out); console.log('built ' + dest + ' (' + out.length + ' bytes)'); }
}
if (stale) process.exit(1);
