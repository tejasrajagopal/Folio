#!/usr/bin/env node
// Exports prototypes/card-flip/ as a seamless looping video, frame by frame, with motion blur and smooth edges:
//   node tools/card-flip-video.cjs <out.mp4> [width] [height] [fps] [version]
// version: flip, behind, sweep, diagonal, drop, lenticular or doors (default flip).
// Each frame is the average of several moments while the shutter is open, each shifted by part of a pixel.
// Needs Playwright with Chromium, and ffmpeg. JOBS=4 sets how many browsers share the work.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const { spawn, execFileSync } = require('child_process');
const [out = 'card-flip.mp4', W = 1080, H = 1350, FPS = 60, VERSION = 'flip'] = process.argv.slice(2).map((v, i) => i === 1 || i === 2 ? 2 * Math.round(v / 2) : i === 3 ? +v : v);   // sizes must be even
const JOBS = +process.env.JOBS || 4, ROOT = path.join(__dirname, '..');
const TYPES = { '.html': 'text/html', '.jpg': 'image/jpeg', '.js': 'text/javascript', '.css': 'text/css' };
const server = http.createServer((q, r) => {
  const f = path.join(ROOT, path.normalize(decodeURIComponent(q.url.split('?')[0])).replace(/\/$/, '/index.html'));
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
// runs in the page: one finished frame, as raw RGB in base64
function shoot({ i, fps }) {
  const { draw, camera, pose, V, gl, canvas: { width: w, height: h } } = window.cardFlip, one = 1 / (fps * V.Motion.secondsPerCard), t = i * one, open = .5 * one;
  const pane = pose(t).panes.length > 0, speed = Math.abs(pose(t + open / 2).yaw - pose(Math.max(t - open / 2, 0)).yaw) * 180 / Math.PI, n = pane ? 8 : speed > .25 ? 10 : 5;
  const px = new Uint8Array(w * h * 4), sum = window.sum ||= new Float32Array(w * h * 3); sum.fill(0);
  const lin = window.lin ||= Float32Array.from({ length: 256 }, (_, v) => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
  // the floor is soft, so it is drawn once a frame and laid back under each sample of the card
  const plate = window.plate ||= (() => {
    const mk = (t, c) => { const q = gl.createShader(t); gl.shaderSource(q, '#version 300 es\nprecision highp float;' + c); gl.compileShader(q); return q; };
    const p = gl.createProgram(); gl.attachShader(p, mk(gl.VERTEX_SHADER, 'void main(){gl_Position=vec4(gl_VertexID==1?3:-1,gl_VertexID==2?3:-1,0,1);}'));
    gl.attachShader(p, mk(gl.FRAGMENT_SHADER, 'uniform sampler2D s;out vec4 o;void main(){o=texelFetch(s,ivec2(gl_FragCoord.xy),0);}')); gl.linkProgram(p);
    const tex = gl.createTexture(); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGB8, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.useProgram(p); gl.uniform1i(gl.getUniformLocation(p, 's'), 4);
    return { p, vao: gl.createVertexArray() };
  })();
  if (!pane) { camera(w, h); draw(t, 'f'); gl.activeTexture(gl.TEXTURE4); gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, w, h); }
  for (let s = 0; s < n; s++) {
    camera(w, h, (s + .5) / n - .5, (s * .618034 + .31) % 1 - .5);
    if (!pane) { gl.disable(gl.DEPTH_TEST); gl.useProgram(plate.p); gl.bindVertexArray(plate.vao); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    draw(t + ((s + .5) / n - .5) * open, pane ? 'fc' : 'c');   // glass bends the whole picture, so it needs the floor each time
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
    for (let a = 0, b = 0; a < px.length; a += 4) { sum[b++] += lin[px[a]]; sum[b++] += lin[px[a + 1]]; sum[b++] += lin[px[a + 2]]; }
  }
  const lut = window.lut ||= Uint8Array.from({ length: 16385 }, (_, v) => Math.round(255 * ((v /= 16384) <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055)));
  const o = new Uint8Array(w * h * 3);
  for (let y = 0; y < h; y++) for (let x = 0, a = y * w * 3, b = (h - 1 - y) * w * 3; x < w * 3; x++) o[a++] = lut[Math.round(sum[b++] / n * 16384)];
  let s = ''; for (let k = 0; k < o.length; k += 32768) s += String.fromCharCode.apply(null, o.subarray(k, k + 32768));
  return btoa(s);
}
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'card-flip-')); let total = 0, done = 0;
  await Promise.all(Array.from({ length: JOBS }, async (_, j) => {
    const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
    const p = await b.newPage({ viewport: { width: W, height: H } });
    await p.goto(`http://127.0.0.1:${server.address().port}/prototypes/card-flip/index.html#still`); await p.waitForFunction('window.cardFlip'); await p.evaluate(v => cardFlip.set({ version: v }), VERSION);
    total = Math.round(await p.evaluate('cardFlip.loop()') * FPS);
    const end = Math.min(total, +process.env.LIMIT || total), from = Math.floor(end * j / JOBS), to = Math.floor(end * (j + 1) / JOBS);
    const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${W}x${H}`, '-r', FPS, '-i', '-', '-c:v', 'libx264rgb', '-qp', '0', '-preset', 'ultrafast', '-threads', '1', `${dir}/${j}.mkv`], { stdio: ['pipe', 'inherit', 'inherit'] });
    const closed = new Promise((r, x) => ff.on('close', c => c ? x(new Error('ffmpeg ' + c)) : r()));
    for (let i = from; i < to; i++) {
      const d = Buffer.from(await p.evaluate(shoot, { i, fps: FPS }), 'base64');
      if (!ff.stdin.write(d)) await new Promise(r => ff.stdin.once('drain', r));
      if (++done % 20 === 0) console.log(`${done}/${end}`);
    }
    ff.stdin.end(); await closed; await b.close();
  }));
  fs.writeFileSync(`${dir}/list.txt`, Array.from({ length: JOBS }, (_, j) => `file '${j}.mkv'`).join('\n'));
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-r', FPS, '-f', 'concat', '-safe', '0', '-i', `${dir}/list.txt`, '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '15', '-tune', 'grain', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-movflags', '+faststart', out], { stdio: 'inherit' });
  fs.rmSync(dir, { recursive: true }); server.close(); console.log('wrote ' + out);
})().catch(e => { console.error(e); process.exit(1); });
