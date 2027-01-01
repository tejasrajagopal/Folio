#!/usr/bin/env node
// Packs prototypes/card-flip/ into one HTML file that works anywhere, offline included: node tools/card-flip-page.cjs <out.html>
const fs = require('fs'), path = require('path'), dir = path.join(__dirname, '../prototypes/card-flip');
const read = f => fs.readFileSync(path.join(dir, f), 'utf8'), out = process.argv[2] || 'zinc-card-flip.html';
const page = read('index.html')
  .replace(/<link rel="stylesheet" href="([^"]+)">/, (_, f) => `<style>${read(f)}</style>`)
  .replace(/<script src="([^"]+)"><\/script>/, (_, f) => `<script>${read(f).replace(/<\/script/gi, '<\\/script')}</script>`)
  .replace(/'(cards\/\d\.jpg)'/g, (_, f) => `'data:image/jpeg;base64,${fs.readFileSync(path.join(dir, f)).toString('base64')}'`);
fs.writeFileSync(out, page); console.log(`wrote ${out} (${(page.length / 1e6).toFixed(1)} MB)`);
