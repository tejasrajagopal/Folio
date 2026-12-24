// Makes what people see when the site's link is shared: the hero's horizontal layout, its row of works scrolling by, as a seamless loop.
//   node tools/share.cjs            → og-image.jpg (the still, also the first frame) and og-video.mp4
const { chromium } = require('playwright'), fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process');
const root = path.join(__dirname, '..'), W = 1200, H = 630, FPS = 30, STEP = 6;       // STEP: pixels a frame, whole, so the pictures stay sharp
const EDGE = 16, IN = W - 2*EDGE - 4, ROW = 240, CELL = 396, PIC = 372, FIRST = 'then';  // FIRST: the work in the middle of the still
const src = fs.readFileSync(path.join(root, 'src/index.html'), 'utf8'), cfg = fs.readFileSync(path.join(root, 'src/js/config.js'), 'utf8');
const ids = [...cfg.match(/const ORBIT = \[([\s\S]*?)\]/)[1].matchAll(/"([^"]+)"/g)].map(m => m[1]);
const mark = src.match(/<svg class="mark"[\s\S]*?<\/svg>/)[0], fonts = src.match(/https:\/\/fonts\.googleapis\.com\/css2[^"]+/)[0];
const pic = id => 'data:image/webp;base64,' + fs.readFileSync(path.join(root, `works/orbit/${id}.webp`)).toString('base64');
const N = ids.length * CELL / STEP, start = ids.indexOf(FIRST) - 2, list = Array.from({ length: ids.length + 5 }, (_, i) => ids[(start + i + ids.length) % ids.length]);
const lead = CELL*2 + CELL/2 - IN/2;                                                    // how far into the strip the first frame starts
const line = '#dedede';
const html = `<!doctype html><link rel="stylesheet" href="${fonts}"><style>
  body{margin:0;background:#fff;color:#111}
  .page{position:relative;width:${W}px;height:${H}px;overflow:hidden}
  .frame{position:absolute;inset:${EDGE}px;border:2px solid ${line};border-radius:18px;box-sizing:border-box;overflow:hidden}
  .win{position:absolute;left:0;right:0;bottom:0;height:${ROW}px;border-top:2px solid ${line};overflow:hidden}
  .strip{display:flex;width:max-content;height:${ROW}px;background:#fff}
  .strip div{position:relative;width:${CELL}px;height:100%;box-sizing:border-box;border-left:2px solid ${line};display:flex;align-items:center;justify-content:center}
  .strip img{width:${PIC}px;height:${PIC*9/16}px;object-fit:cover}
  .t{position:absolute;left:0;right:0;top:0;bottom:${ROW + 2}px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:28px}
  .mark{width:122px;height:auto}
  h1{margin:0;font:400 66px/1.08 "Faculty Glyphic";letter-spacing:-.03em;text-align:center;white-space:nowrap}
  h1 div + div{margin-top:.31em}
  b{font-weight:400;display:inline-block;position:relative;padding:.045em .2em .09em}
  b::before,b::after{content:"";position:absolute;background:#cfcfcf}
  b::before{inset:0 -11px;background:linear-gradient(#cfcfcf,#cfcfcf) 0 0/100% 1.5px no-repeat,linear-gradient(#cfcfcf,#cfcfcf) 0 100%/100% 1.5px no-repeat}
  b::after{inset:-8px 0;background:linear-gradient(#cfcfcf,#cfcfcf) 0 0/1.5px 100% no-repeat,linear-gradient(#cfcfcf,#cfcfcf) 100% 0/1.5px 100% no-repeat}
  i{position:absolute;width:6px;height:6px;border-radius:50%;background:#949494;z-index:1}
</style><div class="page"><div class="frame"><div class="t">${mark}<h1><div>The <b>Creative</b> Designer</div><div>for Ambitious <b>founders</b></div></h1></div>
<div class="win"><div class="strip" id="s" style="margin-left:${-lead}px">${list.map(i => `<div><img src="${pic(i)}"></div>`).join('')}</div></div></div></div>
<script>document.querySelectorAll('b').forEach(b => [[0,0],[1,0],[0,1],[1,1]].forEach(([x,y]) => { const i = document.createElement('i'); i.style.cssText = (x?'right':'left')+':-2px;'+(y?'bottom':'top')+':-2px'; b.append(i); }));</script>`;
(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'share-')), b = await chromium.launch(), p = await b.newPage({ viewport: { width: W, height: H } });
  await p.setContent(html, { waitUntil: 'networkidle' });
  await p.evaluate(async () => { await document.fonts.load('66px "Faculty Glyphic"'); await Promise.all([...document.images].map(i => i.decode())); });
  if (!await p.evaluate(() => [...document.fonts].some(f => f.family.includes('Faculty') && f.status === 'loaded'))) throw new Error('the headline font did not load');
  await p.screenshot({ path: path.join(root, 'og-image.jpg'), type: 'jpeg', quality: 88 });
  await p.screenshot({ path: path.join(dir, 'page.png') });
  // the strip on its own; ffmpeg slides it behind the row's window, so there is no frame-by-frame drawing
  const at = await p.evaluate(() => { const r = document.querySelector('.win').getBoundingClientRect(), s = document.getElementById('s'); s.style.marginLeft = 0; document.body.replaceChildren(s); return [r.left, r.top + 2]; });
  await p.setViewportSize({ width: list.length*CELL, height: ROW });
  await p.locator('#s').screenshot({ path: path.join(dir, 'strip.png') });
  const [x, y] = at, h = H - EDGE - 2 - y, r = 16;                                       // the bottom corners of the window are round, like the frame's
  const round = `if(lt(Y,${h - r}),255,if(lt(X,${r}),255*lte(hypot(${r}-X-.5,Y+.5-${h - r}),${r}),if(gt(X,${IN - r - 1}),255*lte(hypot(X+.5-${IN - r},Y+.5-${h - r}),${r}),255)))`;
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-loop', '1', '-framerate', String(FPS), '-i', path.join(dir, 'page.png'), '-loop', '1', '-framerate', String(FPS), '-i', path.join(dir, 'strip.png'),
    '-f', 'lavfi', '-i', `color=white:s=${IN}x${h}:r=${FPS}:d=0.04,format=gray,geq=lum='${round}',loop=-1:1:0`,
    '-filter_complex', `[1]crop=${IN}:${h}:${lead}+${STEP}*n:0:exact=1,format=rgb24[s];[s][2]alphamerge[m];[0][m]overlay=${x}:${y}:format=rgb,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p`,
    '-frames:v', String(N), '-c:v', 'libx264', '-preset', 'slow', '-crf', '23', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', path.join(root, 'og-video.mp4')], { stdio: 'inherit' });
  await b.close(); fs.rmSync(dir, { recursive: true });
  for (const f of ['og-image.jpg', 'og-video.mp4']) console.log(f, Math.round(fs.statSync(path.join(root, f)).size/1024) + ' KB');
})();
