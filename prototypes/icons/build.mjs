#!/usr/bin/env node
// Writes the strips as self-contained files: the still picture is baked in and the script sits inside.
//   pixel-icons.svg   the plain set        gothic-icons.svg   the gothic set, same places        gothic-more.svg   five more
// Run `node prototypes/icons/build.mjs` after editing pixel-icons.js or gothic-icons.js.
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const at = f => new URL(f, import.meta.url), js = f => readFileSync(at(f), 'utf8');
const { still } = createRequire(import.meta.url)('./gothic-icons.js');   // brings the plain set with it
const X = [0, 21, 53, 74, 109];                                           // the original positions
const strip = (file, names, scripts) => {
  const icons = names.map((n, i) => `  <g data-pixel-icon="${n}" transform="translate(${X[i]} 0)">
    <rect x=".5" y=".5" width="17" height="17" stroke="currentColor" style="fill:var(--icon-paper,#fff)"/>
    <path class="ink" fill="currentColor" d="${still(n)}"/>
  </g>`).join('\n');
  writeFileSync(at(file), `<svg xmlns="http://www.w3.org/2000/svg" width="127" height="18" viewBox="0 0 127 18" fill="none">
${icons}
  <script><![CDATA[
${scripts.map(js).join('')}]]></script>
</svg>
`);
};
strip('pixel-icons.svg', ['ball', 'box', 'sun', 'moon', 'flame'], ['pixel-icons.js']);
strip('gothic-icons.svg', ['rose', 'door', 'sol', 'luna', 'candle'], ['pixel-icons.js', 'gothic-icons.js']);
strip('gothic-more.svg', ['skull', 'dagger', 'spider', 'hourglass', 'raven'], ['pixel-icons.js', 'gothic-icons.js']);
