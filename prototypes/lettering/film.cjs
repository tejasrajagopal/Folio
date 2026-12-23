// Films each piece: the 6s reveal, then one 8s loop, ending where the loop begins again.
//   node film.cjs <out dir> [vine|wound|ember] [stills]     (AT=1,2.5 sets the stills' seconds)
// Name a piece to film only that one; run three at once to finish sooner. Needs Playwright with Chromium, and ffmpeg.
// Also writes <piece>-loop.mp4: the living loop on its own.
const http = require('http'), fs = require('fs'), path = require('path'), { spawn } = require('child_process')
const { chromium } = require('playwright')
const out = process.argv[2], stills = process.argv.includes('stills'), FPS = 30, N = 14 * FPS
const type = { '.html': 'text/html', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json' }
const server = http.createServer((q, r) => {
  const f = path.join(__dirname, path.normalize(new URL(q.url, 'http://x').pathname))
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.writeHead(404).end()
  r.writeHead(200, { 'content-type': type[path.extname(f)] || 'text/plain' }); fs.createReadStream(f).pipe(r)
}).listen(0, async () => {
  fs.mkdirSync(out, { recursive: true })
  const b = await chromium.launch(), p = await b.newPage()
  p.on('pageerror', e => { console.error(e); process.exit(1) })
  await p.goto(`http://localhost:${server.address().port}/index.html?film`)
  await p.waitForFunction(() => window.step)
  const shot = async (i, t) => Buffer.from((await p.evaluate(([i, t]) => step(i, t), [i, t])).split(',')[1], 'base64')
  for (const [i, name] of [[1, 'vine'], [2, 'wound'], [3, 'ember']]) {
    if (process.argv.slice(3).some(a => a !== 'stills') && !process.argv.includes(name)) continue
    if (process.argv.slice(3).some(a => a !== 'stills') && !process.argv.includes(name)) continue
    if (stills) { for (const k of (process.env.AT || '.8,2,3,4.5,6').split(',')) fs.writeFileSync(`${out}/${name}-${k}.png`, await shot(i, +k)); continue }
    const enc = ['-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-pix_fmt', 'yuv420p',
      '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart']
    const input = ['-f', 'image2pipe', '-framerate', FPS, '-c:v', 'png', '-i', '-']
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', ...input, ...enc, `${out}/${name}-reveal.mp4`, '-ss', '6', ...enc, `${out}/${name}-loop.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] })
    for (let f = 0; f < N; f++) if (!ff.stdin.write(await shot(i, f / FPS))) await new Promise(r => ff.stdin.once('drain', r))
    ff.stdin.end(); await new Promise(r => ff.on('close', r)); console.log(name)
  }
  await b.close(); server.close()
})
