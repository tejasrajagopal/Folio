// Makes what people see when the site's link is shared: the row of works from the hero, scrolling by, as a seamless loop.
//   node tools/share.cjs            → og-image.jpg (the still, also the first frame) and og-video.mp4
const { chromium } = require('playwright'), fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process');
const root = path.join(__dirname, '..'), W = 1200, H = 630, FPS = 30, STEP = 10;      // STEP: pixels a frame, whole, so the pictures stay sharp
const CELL = 900, PIC = 864, ROW = 522, FIRST = 'cotravelin-stickers', line = '#dedede';  // FIRST: the work in the middle of the still
const cfg = fs.readFileSync(path.join(root, 'src/js/config.js'), 'utf8'), ids = [...cfg.match(/const ORBIT = \[([\s\S]*?)\]/)[1].matchAll(/"([^"]+)"/g)].map(m => m[1]);
const pic = id => 'data:image/webp;base64,' + fs.readFileSync(path.join(root, `works/orbit/${id}.webp`)).toString('base64');
const N = ids.length * CELL / STEP, start = ids.indexOf(FIRST) - 1, list = Array.from({ length: ids.length + 2 }, (_, i) => ids[(start + i + ids.length) % ids.length]);
const lead = CELL*1.5 - W/2;                                                            // how far into the strip the first frame starts
const html = `<!doctype html><style>
  body{margin:0;background:#fff;height:${H}px;display:flex;align-items:center}
  .strip{display:flex;width:max-content;height:${ROW}px;box-sizing:border-box;border:solid ${line};border-width:2px 0}
  .strip div{flex:none;width:${CELL}px;box-sizing:border-box;border-left:2px solid ${line};display:flex;align-items:center;justify-content:center}
  .strip img{width:${PIC}px;height:${PIC*9/16}px;object-fit:cover}
</style><div class="strip">${list.map(i => `<div><img src="${pic(i)}"></div>`).join('')}</div>`;
(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'share-')), strip = path.join(dir, 'strip.png'), b = await chromium.launch(), p = await b.newPage({ viewport: { width: list.length*CELL, height: H } });
  await p.setContent(html); await p.evaluate(() => Promise.all([...document.images].map(i => i.decode())));
  await p.screenshot({ path: path.join(root, 'og-image.jpg'), type: 'jpeg', quality: 86, clip: { x: lead, y: 0, width: W, height: H } });
  await p.screenshot({ path: strip }); await b.close();
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-loop', '1', '-framerate', String(FPS), '-i', strip,
    '-vf', `crop=${W}:${H}:${lead}+${STEP}*n:0:exact=1,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p`,
    '-frames:v', String(N), '-c:v', 'libx264', '-preset', 'medium', '-crf', '23', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', path.join(root, 'og-video.mp4')], { stdio: 'inherit' });
  fs.rmSync(dir, { recursive: true });
  for (const f of ['og-image.jpg', 'og-video.mp4']) console.log(f, Math.round(fs.statSync(path.join(root, f)).size/1024) + ' KB');
})();
