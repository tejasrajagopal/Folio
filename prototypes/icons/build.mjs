#!/usr/bin/env node
// Writes pixel-icons.svg, the strip as one self-contained file: the still picture is baked in and pixel-icons.js sits inside it.
// Run `node prototypes/icons/build.mjs` after editing pixel-icons.js.
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const at = f => new URL(f, import.meta.url), js = readFileSync(at('pixel-icons.js'), 'utf8');
const { still } = createRequire(import.meta.url)('./pixel-icons.js');
const STRIP = [['ball', 0], ['box', 21], ['sun', 53], ['moon', 74], ['flame', 109]];   // the original positions
const icons = STRIP.map(([n, x]) => `  <g data-pixel-icon="${n}" transform="translate(${x} 0)">
    <rect x=".5" y=".5" width="17" height="17" stroke="currentColor" style="fill:var(--icon-paper,#fff)"/>
    <path class="ink" fill="currentColor" d="${still(n)}"/>
  </g>`).join('\n');
writeFileSync(at('pixel-icons.svg'), `<svg xmlns="http://www.w3.org/2000/svg" width="127" height="18" viewBox="0 0 127 18" fill="none">
${icons}
  <script><![CDATA[
${js}]]></script>
</svg>
`);
