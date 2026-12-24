// Makes what people see when the site's link is shared: the hero's orbit, one full turn, as a seamless loop.
//   node tools/share.cjs            → og-image.jpg (the still, also the first frame) and og-video.mp4
//   node tools/share.cjs --still    → the still only
//   node tools/share.cjs out.gif    → also a GIF, for places that take only that (not used by the site)
const { chromium } = require('playwright'), fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process');
const root = path.join(__dirname, '..'), W = 1200, H = 630, FPS = 30, SECS = 16, N = FPS * SECS, gif = (process.argv[2] || "").endsWith(".gif") && process.argv[2];
const src = fs.readFileSync(path.join(root, 'src/index.html'), 'utf8'), cfg = fs.readFileSync(path.join(root, 'src/js/config.js'), 'utf8');
const ids = [...cfg.match(/const ORBIT = \[([\s\S]*?)\]/)[1].matchAll(/"([^"]+)"/g)].map(m => m[1]);
const mark = src.match(/<svg class="mark"[\s\S]*?<\/svg>/)[0], fonts = src.match(/https:\/\/fonts\.googleapis\.com\/css2[^"]+/)[0];
const pic = id => 'data:image/webp;base64,' + fs.readFileSync(path.join(root, `works/orbit/${id}.webp`)).toString('base64');
const html = `<!doctype html><link rel="stylesheet" href="${fonts}"><style>
  body{margin:0;width:${W}px;height:${H}px;background:#fff;color:#111;overflow:hidden;position:relative}
  .c{position:absolute;left:0;top:0;width:156px;height:87.75px;will-change:transform}
  .t{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:34px;padding-bottom:10px}
  .mark{width:118px;height:auto}
  h1{margin:0;font:400 62px/1.08 "Faculty Glyphic";letter-spacing:-.03em;text-align:center;white-space:nowrap}
  h1 div + div{margin-top:.31em}
  b{font-weight:400;display:inline-block;position:relative;padding:.045em .2em .09em}
  b::before,b::after{content:"";position:absolute;background:#cfcfcf}
  b::before{inset:0 -11px;background:linear-gradient(#cfcfcf,#cfcfcf) 0 0/100% 1.5px no-repeat,linear-gradient(#cfcfcf,#cfcfcf) 0 100%/100% 1.5px no-repeat}
  b::after{inset:-8px 0;background:linear-gradient(#cfcfcf,#cfcfcf) 0 0/1.5px 100% no-repeat,linear-gradient(#cfcfcf,#cfcfcf) 100% 0/1.5px 100% no-repeat}
  i{position:absolute;width:6px;height:6px;border-radius:50%;background:#949494;z-index:1}
</style>${ids.map(i => `<img class="c" src="${pic(i)}">`).join('')}
<div class="t">${mark}<h1><div>The <b>Creative</b> Designer</div><div>for Ambitious <b>founders</b></div></h1></div>
<script>
  document.querySelectorAll('b').forEach(b => [[0,0],[1,0],[0,1],[1,1]].forEach(([x,y]) => { const i = document.createElement('i'); i.style.cssText = (x?'right':'left')+':-2px;'+(y?'bottom':'top')+':-2px'; b.append(i); }));
  const cs = [...document.querySelectorAll('.c')], rx = 507, ry = 256, M = 4096, P = [[0,0]];           // even spacing along the oval, so neighbours never touch
  const at = a => [${W/2} + rx*Math.sin(a), ${H/2} - ry*Math.cos(a)];
  let len = 0; for (let k = 1; k <= M; k++){ const p = at((k-1)/M*2*Math.PI), q = at(k/M*2*Math.PI); len += Math.hypot(q[0]-p[0], q[1]-p[1]); P.push([len, k/M*2*Math.PI]); }
  const along = f => { const d = ((f % 1) + 1) % 1 * len; let lo = 0, hi = M; while (hi - lo > 1){ const m = (lo + hi) >> 1; P[m][0] <= d ? lo = m : hi = m; } return P[lo][1] + (P[hi][1]-P[lo][1]) * (d-P[lo][0]) / (P[hi][0]-P[lo][0]); };
  window.draw = t => cs.forEach((c, i) => { const [x, y] = at(along(i/cs.length + t)); c.style.transform = 'translate(' + (x-78) + 'px,' + (y-43.875) + 'px)'; });
  draw(0);
</script>`;
(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'share-')), b = await chromium.launch(), workers = 4;
  const open = async scale => { const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: scale }); await p.setContent(html, { waitUntil: 'networkidle' });
    await p.evaluate(async () => { await document.fonts.load('62px "Faculty Glyphic"'); await document.fonts.ready; await Promise.all([...document.images].map(i => i.decode())); });
    if (!await p.evaluate(() => document.fonts.check('62px "Faculty Glyphic"') && [...document.fonts].some(f => f.family.includes('Faculty')))) throw new Error('the headline font did not load'); return p; };
  const still = await open(1); await still.screenshot({ path: path.join(root, 'og-image.jpg'), type: 'jpeg', quality: 88 });
  if (process.argv[2] !== '--still'){
    await Promise.all(Array.from({ length: workers }, async (_, w) => { const p = await open(1); for (let f = w; f < N; f += workers){ await p.evaluate(t => draw(t), f/N); await p.screenshot({ path: path.join(dir, String(f).padStart(4, '0') + '.png') }); } }));
    const ff = (...a) => execFileSync('ffmpeg', ['-y', '-v', 'error', '-framerate', String(FPS), '-i', path.join(dir, '%04d.png'), ...a]);
    ff('-c:v', 'libx264', '-preset', 'veryslow', '-crf', '23', '-pix_fmt', 'yuv420p', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', path.join(root, 'og-video.mp4'));
    if (gif) ff('-filter_complex', 'fps=15,scale=800:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=200[p];[b][p]paletteuse=dither=bayer:bayer_scale=4', '-loop', '0', gif);
  }
  await b.close(); fs.rmSync(dir, { recursive: true });
  for (const f of ['og-image.jpg', 'og-video.mp4', gif].filter(Boolean)) { const p = path.resolve(root, f); if (fs.existsSync(p)) console.log(f, Math.round(fs.statSync(p).size/1024) + ' KB'); }
})();
