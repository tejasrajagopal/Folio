// Live case-study tiles: the project pages' artwork, rebuilt in layers and animated (scenes in live/<project>/scenes.js).
// Every scene ends on the design exactly as drawn: an intro animates *from* an offset to nothing, loops leave from rest and return to it.
// A tile is built just before it scrolls into view, plays when a third of it shows, and holds still while off screen.
// If a layer can't load, the tile shows its picture instead. With reduced motion, live.js isn't used at all.
(() => {
  const root = new URL('.', document.currentScript.src).href, scenes = {}, mans = {}, tiles = new Set();
  const OUT = 'cubic-bezier(.16,1,.3,1)', IO = 'cubic-bezier(.65,0,.35,1)', SOFT = 'cubic-bezier(.37,0,.63,1)', LIN = 'linear';
  const css = document.createElement('style');
  css.textContent = `.live{position:absolute;inset:0;overflow:hidden;contain:strict;opacity:0;transition:opacity .45s}
.live.on{opacity:1}
.live-in{position:absolute;left:0;top:0;transform-origin:0 0}
.live-in :where(img,div,svg,canvas,video){position:absolute;display:block;max-width:none;margin:0;border:0;border-radius:0}
.live-in :where(svg){overflow:visible}
.live-in .mv{transform-box:fill-box;transform-origin:center}
.live-still{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}`;
  document.head.append(css);
  const px = v => typeof v === 'number' ? v + 'px' : v, arr = v => v == null ? [] : v[Symbol.iterator] && typeof v !== 'string' ? [...v] : [v];
  const NS = 'http://www.w3.org/2000/svg';
  // keyframe shorthand: x y scale sx sy rot become the individual transform properties, which add to a layer's own transform
  const kf = f => { const o = {}; for (const k in f){ const v = f[k];
    if (k === 'x' || k === 'y'){ o.translate = `${px(f.x || 0)} ${px(f.y || 0)}`; }
    else if (k === 'sx' || k === 'sy') o.scale = `${f.sx ?? 1} ${f.sy ?? 1}`;
    else if (k === 'rot') o.rotate = v + 'deg'; else if (k === 'clip') o.clipPath = v === 0 ? 'inset(0 0 0 0)' : v;
    else if (k === 'blur') o.filter = `blur(${v}px)`; else if (k === 'ease') o.easing = v; else o[k] = v; } return o; };
  const REST = { translate:'0px 0px', scale:'1', rotate:'0deg', opacity:null, clipPath:'inset(0 0 0 0)', filter:'blur(0px)', strokeDashoffset:'0' };

  // one small WebGL canvas, shared by every tile that sways
  let gust; const wind = () => { if (gust !== undefined) return gust; gust = null; const c = document.createElement('canvas'), g = c.getContext('webgl', { premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true }); if (!g) return null;
    const sh = (k, t) => { const s = g.createShader(k); g.shaderSource(s, t); g.compileShader(s); return s; }, p = g.createProgram();
    g.attachShader(p, sh(g.VERTEX_SHADER, 'attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}'));
    g.attachShader(p, sh(g.FRAGMENT_SHADER, `precision highp float;varying vec2 v;uniform sampler2D s;uniform float t,amp,foot,flow,q,r;
void main(){float up=smoothstep(0.,1.,clamp((1.-v.y-foot)/(1.-foot),0.,1.)),e=smoothstep(0.,.14,v.x)*smoothstep(0.,.14,1.-v.x)*smoothstep(0.,.12,v.y);
float w=sin(t*1.05-v.x*q*1.7+v.y*1.3)*.62+sin(t*1.9-v.x*q*4.1+v.y*2.7)*.26+sin(t*2.9+v.x*q*7.3)*.12,l=sin(t*1.3+v.y*r*22.+v.x*q*1.1)*.6+sin(t*2.1-v.y*r*37.+v.x*q*2.3)*.4;
gl_FragColor=texture2D(s,v+vec2(mix(w*up,l*smoothstep(0.,.12,1.-v.y),flow)*amp*e,0.));}`));
    g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) return null; g.useProgram(p); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.bindAttribLocation(p, 0, 'a'); g.vertexAttribPointer(g.getAttribLocation(p, 'a'), 2, g.FLOAT, false, 0, 0);
    const u = {}; ['t', 'amp', 'foot', 'flow', 'q', 'r'].forEach(n => u[n] = g.getUniformLocation(p, n)); const tex = new WeakMap(); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); c.addEventListener('webglcontextlost', () => { gust = null; });
    return gust = { c, draw(img, w, h, o){ if (g.isContextLost()) return false; if (c.width < w || c.height < h){ c.width = Math.max(c.width, w); c.height = Math.max(c.height, h); }
      let x = tex.get(img); if (x) g.bindTexture(g.TEXTURE_2D, x); else { tex.set(img, x = g.createTexture()); g.bindTexture(g.TEXTURE_2D, x); [[g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR]].forEach(a => g.texParameteri(g.TEXTURE_2D, ...a)); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, img); }
      g.viewport(0, 0, w, h); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.uniform1f(u.t, o.t); g.uniform1f(u.amp, o.amp); g.uniform1f(u.foot, o.foot); g.uniform1f(u.flow, o.flow); g.uniform1f(u.q, o.freq); g.uniform1f(u.r, h / w * o.freq / 4); g.drawArrays(g.TRIANGLES, 0, 3); return true; } }; };

  // one more, shared by every puppet: a browser only allows about sixteen, and a page can hold more tiles than that
  let desk; const shared = () => { if (desk) return desk; const c = document.createElement('canvas'), g = c.getContext('webgl', { premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true }); if (!g) return null; const users = new Set(); c.addEventListener('webglcontextlost', () => { desk = null; users.forEach(f => f()); }); return desk = { c, g, users }; };

  class Scene {
    constructor(t){ this.t = t; this.wait = []; this.anims = []; this.loops = []; this.stops = []; this.clips = []; this.end = 0; this.live = false;
      [this.w, this.h] = t.man.size; this.el = document.createElement('div'); this.el.className = 'live-in'; this.el.style.cssText = `width:${this.w}px;height:${this.h}px`; }
    url(f){ return `${root}${t2p(this.t.id)}/${f}`; }
    put(el, box, parent){ if (box){ const [x, y, w, h] = box; el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.width = w + 'px'; el.style.height = h + 'px'; } (parent || this.el).append(el); return el; }
    // a cut layer at its place in the design
    img(n, o = {}){ const m = this.t.man[n]; if (!m) throw Error(`${this.t.id}: no layer ${n}`); const i = new Image(); i.alt = ''; i.decoding = 'async'; i.draggable = false; i.src = this.url(`${this.t.n}-${n}.webp`);
      this.wait.push(i.decode().catch(() => new Promise((y, z) => { if (i.complete && i.naturalWidth) y(); else { i.onload = y; i.onerror = z; } })));
      const box = o.box || m, p = o.in; if (p && p._box) this.put(i, [box[0] - p._box[0], box[1] - p._box[1], box[2], box[3]], p); else this.put(i, box, p);
      if (o.css) i.style.cssText += o.css; return i; }
    imgs(ns, o){ return ns.map(n => this.img(n, o)); }
    div(box, cssText = '', parent){ const d = document.createElement('div'); d._box = box; d.style.cssText = cssText; const p = parent && parent._box; return this.put(d, p ? [box[0] - p[0], box[1] - p[1], box[2], box[3]] : box, parent); }
    // a cut vector layer, inlined so its parts can move. Returns a holder; .q(id) finds a part by its Figma layer name
    svg(n, parent){ const h = this.div([0, 0, this.w, this.h], 'pointer-events:none', parent); h.ready = fetch(this.url(`${this.t.n}-${n}.svg`)).then(r => { if (!r.ok) throw Error(n); return r.text(); }).then(x => { h.innerHTML = x; }); this.wait.push(h.ready);
      const pre = `${t2p(this.t.id)[0]}${this.t.n}-`; h.q = id => { const [a, ...k] = id.split('>'); let e = h.querySelector(`[id="${pre}${a}"]`); for (const i of k) e = e && e.children[+i]; if (!e) throw Error(`${this.t.id}/${n}: no part ${id}`); return e; }; h.qs = (...ids) => ids.map(h.q); return h; }
    after(fn){ (this.later ||= []).push(fn); }                      // runs once every layer is in, before the intro
    // svg parts get a wrapper to move, so their own transform attribute stays as drawn
    mv(e){ if (!(e instanceof SVGElement) || e.tagName === 'svg') return e; if (e.classList.contains('mv')) return e; if (e.parentNode.classList?.contains('mv') && e.parentNode.children.length === 1) return e.parentNode;
      const g = document.createElementNS(NS, 'g'); g.setAttribute('class', 'mv'); e.replaceWith(g); g.append(e); return g; }
    group(els){ const a = arr(els), g = document.createElementNS(NS, 'g'); g.setAttribute('class', 'mv'); a[0].before(g); g.append(...a); return g; }
    // splits an outlined word or paragraph into letters (or lines) that can move on their own
    glyphs(path, by = 'glyph'){ const d = path.getAttribute('d'), subs = d.match(/M[^M]*/g) || [], svg = path.ownerSVGElement;
      const items = subs.map(s => { const p = path.cloneNode(); p.removeAttribute('id'); p.setAttribute('d', s); path.before(p); const b = p.getBBox(); p.remove(); return { s, x: b.x, y: b.y, r: b.x + b.width, b: b.y + b.height }; });
      const rows = []; [...items].sort((a, b) => (b.b - b.y) - (a.b - a.y)).forEach(i => { const m = (i.y + i.b) / 2; let r = rows.filter(r => m > r.y - (r.b - r.y) * .45 && m < r.b + (r.b - r.y) * .3).sort((a, b) => Math.max(a.y - m, m - a.b) - Math.max(b.y - m, m - b.b))[0]; if (!r) rows.push(r = { y: i.y, b: i.b, it: [] }); r.it.push(i); });
      rows.sort((a, b) => a.y - b.y); const out = [];
      rows.forEach(r => { if (by === 'line'){ out.push(r.it.map(i => i.s).join('')); return; } const gs = []; r.it.sort((a, b) => a.x - b.x).forEach(i => { const g = gs[gs.length - 1]; if (g && i.x < g.r - Math.min(1, (g.r - g.x) * .2)){ g.s += i.s; g.r = Math.max(g.r, i.r); } else gs.push({ s: i.s, x: i.x, r: i.r }); });
        if (by === 'word'){ const h = r.b - r.y, ws = []; gs.forEach(g => { const w = ws[ws.length - 1]; if (w && g.x - w.r < h * .2){ w.s += g.s; w.r = g.r; } else ws.push({ ...g }); }); out.push(...ws.map(w => w.s)); } else out.push(...gs.map(g => g.s)); });
      const made = out.map(s => { const p = path.cloneNode(); p.removeAttribute('id'); p.setAttribute('d', s); path.before(p); return p; }); path.remove(); return made; }
    // intro: from an offset state to the design. at, dur in ms; each: delay between items
    from(els, f, at = 0, dur = 1000, o = {}){ const k = kf(f); let last; arr(els).forEach((e, i) => { e = this.mv(e); const to = {}; for (const p in k) if (p !== 'easing') to[p] = REST[p] ?? (p === 'opacity' ? getComputedStyle(e).opacity : null);
        for (const p in to) if (to[p] == null) delete to[p];
        const d = at + (o.each || 0) * i, a = e.animate([k, to], { duration: dur, delay: d, easing: o.ease || OUT, fill: 'backwards' }); a.pause(); this.anims.push(a); this.end = Math.max(this.end, d + dur); last = a; }); return last; }
    // a stroke draws itself. `path` keeps its look afterwards
    draw(els, at = 0, dur = 1400, o = {}){ arr(els).forEach((e, i) => { const n = e.getTotalLength ? e.getTotalLength() + 2 : 1; const a = e.animate([{ strokeDasharray: `${n} ${n}`, strokeDashoffset: (o.rev ? -n : n) }, { strokeDasharray: `${n} ${n}`, strokeDashoffset: 0 }], { duration: dur, delay: at + (o.each || 0) * i, easing: o.ease || IO, fill: 'backwards' }); a.pause(); this.anims.push(a); this.end = Math.max(this.end, at + (o.each || 0) * i + dur); }); }
    // one-off keyframes that must return to rest
    once(els, frames, at, dur, o = {}){ arr(els).forEach((e, i) => { e = this.mv(e); const a = e.animate(frames.map(kf), { duration: dur, delay: at + (o.each || 0) * i, easing: o.ease || LIN, fill: o.fill || 'backwards' }); a.pause(); this.anims.push(a); this.end = Math.max(this.end, at + (o.each || 0) * i + dur); }); }
    // ambient: keyframes that start and finish at rest, forever. at: when it starts (default: as the intro settles)
    loop(els, frames, dur, o = {}){ arr(els).forEach((e, i) => { e = this.mv(e); const a = e.animate(frames.map(kf), { duration: dur, delay: (o.at ?? this.end * .8) + (o.each || 0) * i, easing: o.ease || (frames.some(f => f.ease) ? LIN : LIN), iterations: Infinity, direction: o.alt ? 'alternate' : 'normal', fill: 'none' }); a.pause(); this.loops.push(a); }); }
    // drift: a slow back-and-forth from rest
    drift(els, f, dur, o = {}){ arr(els).forEach((e, i) => { const k = kf(f), r = {}; for (const p in k) r[p] = REST[p] ?? '1'; e = this.mv(e); const a = e.animate([{ ...r, easing: SOFT }, { ...k, easing: SOFT }, r], { duration: dur, delay: (o.at ?? this.end) + (o.each || 0) * i, iterations: Infinity }); a.pause(); this.loops.push(a); }); }
    // a film clip (no sound), placed like a cut layer: it plays through once, then goes round from `loop` seconds to its end.
    // twin: a second player waits at `loop`, right under the first, and takes over at the end. A single one holds its last frame for a moment while it jumps back.
    // The file is fetched whole, so jumping needs nothing from the server. If the browser won't play it, the tile shows its picture
    clip(n, o = {}){ const m = this.t.man[n]; if (!m) throw Error(`${this.t.id}: no clip ${n}`); const c = { loop: o.loop || 0 }; this.clips.push(c);
      const make = () => { const v = document.createElement('video'); v.muted = v.defaultMuted = v.playsInline = true; ['muted', 'playsinline', 'disableremoteplayback'].forEach(a => v.setAttribute(a, '')); v.setAttribute('aria-hidden', 'true'); v.preload = 'auto'; v.tabIndex = -1; v.style.cssText = 'object-fit:fill;pointer-events:none'; return this.put(v, m); };
      const load = v => new Promise((y, z) => { v.onloadeddata = y; v.onloadedmetadata = () => setTimeout(y, 1500); v.onerror = () => z(Error(`clip ${n}`)); v.src = c.src; v.load(); });
      if (o.twin) c.w = make(); c.v = make(); this.end = Math.max(this.end, c.loop * 1000);
      this.wait.push(fetch(this.url(`${this.t.n}-${n}.mp4`)).then(r => { if (!r.ok) throw Error(n); return r.blob(); }).then(b => { c.src = URL.createObjectURL(b); return Promise.all([c.v, c.w].filter(Boolean).map(load)); }).then(() => { if (c.w) c.w.currentTime = c.loop; }));
      const ended = e => { const v = e.target; if (v !== c.v) return; if (!c.w){ v.currentTime = c.loop; if (this.live) this.roll(c); return; }
        const w = c.w, over = () => { if (c.v !== w) return; w.style.zIndex = 1; v.style.zIndex = 0; v.currentTime = c.loop; }; c.v = w; c.w = v; w.requestVideoFrameCallback ? w.requestVideoFrameCallback(over) : w.addEventListener('timeupdate', over, { once: true }); if (this.live) this.roll(c); };
      [c.v, c.w].forEach(v => v && (v.onended = ended)); return c.v; }
    roll(c){ const p = c.v.play(); if (p) p.catch(e => { if (e.name === 'NotAllowedError' && this.live){ this.pause(); still(this.t); } }); }
    // puts a clip at a moment, whichever of its players is showing
    cue(c, s){ c.v.pause(); c.v.style.zIndex = 1; if (c.w){ c.w.pause(); c.w.style.zIndex = 0; c.w.currentTime = c.loop; } c.v.currentTime = s; }
    // drawn per frame: fn(seconds since start) while the tile is on screen
    frame(fn){ const f = this.fn; this.fn = f ? (...a) => { f(...a); fn(...a); } : fn; }
    // a photo layer sways as if in a breeze: most at the top, not at all at its edges, so it stays joined to the picture around it.
    // gust: a number (its seed) makes the wind come and go unevenly instead of blowing steadily
    // amp: px of sway; foot: how far up (0–1) stays planted; flow: 1 = water, moves sideways everywhere. Without WebGL the photo just stays still
    breeze(img, o = {}){ const c = document.createElement('canvas'); c.style.cssText = img.style.cssText; img.after(c); const x = c.getContext('2d'); let W = 0, H = 0;
      this.frame((t, rest) => { const g = wind(); if (!g || !img.naturalWidth) return; if (rest || t < .05){ if (W) x.clearRect(0, 0, W, H); return; }
        const k = Math.min(1, (this.t.el.clientWidth / this.w) * Math.min(devicePixelRatio || 1, 2)), w = Math.round(img.offsetWidth * k), h = Math.round(img.offsetHeight * k);
        if (w !== W || h !== H){ c.width = W = w; c.height = H = h; }
        if (g.draw(img, w, h, { t, amp: (o.amp ?? 6) * Math.min(1, t / 2.5) * (o.gust == null ? 1 : .22 + 1.15 * Live.move.gust(t, o.gust)) / img.offsetWidth, foot: o.foot ?? .1, flow: o.flow || 0, freq: o.freq || img.offsetWidth / 260 })){ x.clearRect(0, 0, w, h); x.drawImage(g.c, 0, g.c.height - h, w, h, 0, 0, w, h); } }); }
    // a 3D object with its own code in <project>/<file>.js (it registers itself on window.LiveParts). make(part, canvas) returns { gl, draw, free }; draw it from frame() with this.dpr() as the scale
    part(file, name, box, make){ const c = document.createElement('canvas'); this.put(c, box); const get = window.LiveParts?.[name] ? Promise.resolve() : (scripts[file] ||= new Promise((y, z) => { const e = document.createElement('script'); e.src = this.url(file); e.onload = y; e.onerror = () => z(Error(file)); document.head.append(e); }));
      this.wait.push(get.then(() => { const o = make(window.LiveParts[name], c); (this.gl ||= []).push(o.gl); (this.off ||= []).push(o.free); c.addEventListener('webglcontextlost', () => { if (!this.gone && this.t.s === this && !this.t.failed){ this.pause(); still(this.t); } }); })); return c; }
    dpr(max = 2){ return Math.min(max, (this.el.getBoundingClientRect().width / this.w || .5) * Math.min(devicePixelRatio || 1, 2)); }
    // a canvas painted by a fragment shader, for the few things that need real depth (the glass orb, the water).
    // frag: GLSL with `v` (0-1 across, 0-1 down) and any uniforms; tex: { sampler name: cut layer }. Returns draw({ uniform: number or array }). Without WebGL the tile shows its picture
    shade(box, frag, tex = {}, o = {}){ const c = document.createElement('canvas'), D = o.shared ? shared() : null, g = o.shared ? D?.g : c.getContext('webgl', { premultipliedAlpha: true, antialias: false }), pen = D && c.getContext('2d'), held = []; if (!g) throw Error('no webgl'); this.put(c, o.in ? [box[0] - o.in._box[0], box[1] - o.in._box[1], box[2], box[3]] : box, o.in); c.style.cssText += o.css || '';
      const sh = (k, t) => { const x = g.createShader(k); g.shaderSource(x, t); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(x)); return x; }, p = g.createProgram();
      g.attachShader(p, sh(g.VERTEX_SHADER, 'attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}')); g.attachShader(p, sh(g.FRAGMENT_SHADER, 'precision highp float;varying vec2 v;\n' + frag)); g.bindAttribLocation(p, 0, 'a'); g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw Error('link'); g.useProgram(p);
      g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
      const loc = {}, u = n => n in loc ? loc[n] : loc[n] = g.getUniformLocation(p, n); g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL, g.NONE);
      Object.entries(tex).forEach(([n, layer], i) => { const im = new Image(); im.src = this.url(`${this.t.n}-${layer}.webp`); this.wait.push(im.decode().then(() => { g.useProgram(p); g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, held[i] = g.createTexture()); [[g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR]].forEach(a => g.texParameteri(g.TEXTURE_2D, ...a)); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, im); g.uniform1i(u(n), i); })); });
      const lost = () => { if (!this.gone && this.t.s === this && !this.t.failed){ this.pause(); still(this.t); } }; if (D){ D.users.add(lost); (this.off ||= []).push(() => { D.users.delete(lost); held.forEach(x => g.deleteTexture(x)); g.deleteProgram(p); }); } else { (this.gl ||= []).push(g); c.addEventListener('webglcontextlost', lost); }
      const draw = vals => { if (g.isContextLost()) return; const k = this.dpr(o.max), w = Math.max(2, Math.round(box[2] * k)), h = Math.max(2, Math.round(box[3] * k)); if (c.width !== w || c.height !== h){ c.width = w; c.height = h; if (!D) g.viewport(0, 0, w, h); }
        if (D){ if (D.c.width < w || D.c.height < h){ D.c.width = Math.max(D.c.width, w); D.c.height = Math.max(D.c.height, h); } g.useProgram(p); g.viewport(0, 0, w, h); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); held.forEach((x, i) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, x); }); }
        for (const n in vals){ const q = vals[n], l = u(n); if (l == null) continue; typeof q === 'number' ? g.uniform1f(l, q) : q.length === 2 ? g.uniform2fv(l, q) : q.length === 3 ? g.uniform3fv(l, q) : g.uniform4fv(l, q); } g.uniform2f(u('res'), w, h); g.drawArrays(g.TRIANGLES, 0, 3); if (D){ pen.clearRect(0, 0, w, h); pen.drawImage(D.c, 0, D.c.height - h, w, h, 0, 0, w, h); } }; draw.el = c; return draw; }
    // a photo moved like a puppet: parts of it turn, shift or sway about their own joints while everything around them gives way softly. Nothing is cut out, and at rest it is the picture.
    // o: { layer, box: the area drawn, parts: [{ at: centre, size, r: corner, soft: how far it fades into its surroundings, tilt, pin: the joint }] }, all in the design's pixels.
    // It is drawn over the layer; with a part that covers a cut-out completely it can stand in for the layer (and the cut-out may then move at the tile's edge without a gap).
    // Returns pose([{ rot (deg), x, y, scale, sway: [px across, px down], len: wave length, t }, …]), one entry per part
    puppet(o){ const L = o.layer || 'base', m = this.t.man[L], N = o.parts.length, F = v => v.toFixed(3), D = Math.PI / 180, B = o.box;
      const geo = o.parts.map((q, i) => { const [w, h] = q.size, pin = q.pin || q.at, r = Math.min(q.r ?? Math.min(w, h) / 2, w / 2, h / 2); return `{vec2 q=p-vec2(${F(q.at[0])},${F(q.at[1])});q=mat2(${F(Math.cos((q.tilt || 0) * D))},${F(-Math.sin((q.tilt || 0) * D))},${F(Math.sin((q.tilt || 0) * D))},${F(Math.cos((q.tilt || 0) * D))})*q;vec2 e=abs(q)-vec2(${F(w / 2 - r)},${F(h / 2 - r)});float d=length(max(e,0.))+min(max(e.x,e.y),0.)-${F(r)},k=1.-smoothstep(0.,${F(q.soft || 30)},d);
if(k>0.){vec2 j=vec2(${F(pin[0])},${F(pin[1])}),z=p-j-a${i}.yz;float c=cos(a${i}.x),s=sin(a${i}.x);z=mat2(c,-s,s,c)*z/a${i}.w+j-p;vec2 u=p/b${i}.z;z+=b${i}.xy*vec2(sin(u.y*2.1+u.x*1.3+b${i}.w)*.6+sin(u.y*4.3-u.x*2.9-b${i}.w*1.7)*.4,sin(u.x*1.9-u.y*.9+b${i}.w*1.2)*.6+sin(u.x*3.7+u.y*3.1-b${i}.w*1.9)*.4);o+=z*k;on=max(on,k);}}`; }).join('\n');
      const draw = this.shade(B, `uniform sampler2D s;uniform vec2 res;uniform vec4 ${[...Array(N).keys()].map(i => `a${i},b${i}`).join(',')};vec4 g(vec2 p){vec4 c=texture2D(s,(p-vec2(${F(m[0])},${F(m[1])}))/vec2(${F(m[2])},${F(m[3])}));c.rgb*=c.a;return c;}
void main(){vec2 p=vec2(${F(B[0])},${F(B[1])})+v*vec2(${F(B[2])},${F(B[3])}),o=vec2(0.),h=vec2(${F(B[2])},${F(B[3])})/res*.25;float on=0.;
${geo}
if(on<=0.){gl_FragColor=vec4(0.);return;}p+=o;gl_FragColor=(g(p+h)+g(p-h)+g(p+vec2(h.x,-h.y))+g(p+vec2(-h.x,h.y)))*.25*smoothstep(0.,.03,on);}`, { s: L }, { in: o.in, css: o.css, shared: true });
      return Object.assign(ps => { const u = {}; ps.forEach((q, i) => { u['a' + i] = [(q.rot || 0) * D, q.x || 0, q.y || 0, q.scale || 1]; u['b' + i] = [...(q.sway || [0, 0]), q.len || 60, q.t || 0]; }); draw(u); }, { el: draw.el }); }
    // puts a wrapper round an element, for motion that is worked out frame by frame and mustn't fight the element's own animations. Returns set({ x, y, rot, scale, sx, sy, opacity, filter }).
    // o: the point it turns and grows about, in the design's pixels (an SVG part turns about its own middle unless told otherwise)
    rig(els, o){ els = arr(els); let g; if (els[0] instanceof SVGElement){ g = this.group(els); if (o){ g.style.transformBox = 'view-box'; g.style.transformOrigin = `${o[0]}px ${o[1]}px`; } }
      else { g = document.createElement('div'); const p = els[0].parentNode, b = p._box || [0, 0]; g._box = b; g.style.cssText = `left:0;top:0;width:0;height:0;transform-origin:${o ? `${o[0] - b[0]}px ${o[1] - b[1]}px` : '0 0'}`; els[0].before(g); g.append(...els); }
      const S = g.style; return Object.assign(f => { if ('x' in f || 'y' in f) S.translate = `${(f.x || 0).toFixed(2)}px ${(f.y || 0).toFixed(2)}px`; if ('rot' in f) S.rotate = f.rot.toFixed(3) + 'deg'; if ('scale' in f) S.scale = f.scale.toFixed(4); if ('sx' in f || 'sy' in f) S.scale = `${(f.sx ?? 1).toFixed(4)} ${(f.sy ?? 1).toFixed(4)}`; if ('opacity' in f) S.opacity = f.opacity; if ('filter' in f) S.filter = f.filter; }, { el: g }); }
    // a brighter copy of layer n seen through a soft moving window, so light seems to travel over the artwork itself.
    // path: the window's centre, [x, y] points; size: [w, h]; it is dark at both ends, so nothing shows at rest
    lamp(n, o){ const [w, h] = o.size, [x0, y0] = o.path[0], m = 'radial-gradient(closest-side,#000,rgba(0,0,0,.55) 45%,transparent)', d = this.div([x0 - w / 2, y0 - h / 2, w, h], `overflow:hidden;opacity:0;-webkit-mask:${m};mask:${m};${o.css || ''}`, o.in);
      const i = this.img(n, { in: d, css: `filter:${o.filter || 'brightness(1.9)'}` }), N = o.path.length - 1, on = o.on ?? .5, D = o.path.map(([x, y], k) => ({ x: x - x0, y: y - y0, offset: on * k / N })), z = D[N], e = o.ease || SOFT;
      const f = D.map((p, k) => k < N ? { ...p, ease: N > 1 ? 'linear' : e } : p); this.loop(d, [...f, { x: z.x, y: z.y, offset: 1 }], o.dur, { at: o.at }); this.loop(i, [...f.map(p => ({ ...p, x: -p.x, y: -p.y })), { x: -z.x, y: -z.y, offset: 1 }], o.dur, { at: o.at });
      const v = d.animate([{ opacity: 0 }, { opacity: 1, offset: on * .18 }, { opacity: 1, offset: on * .82 }, { opacity: 0, offset: on }, { opacity: 0 }], { duration: o.dur, delay: o.at ?? this.end * .8, iterations: Infinity }); v.pause(); this.loops.push(v); return d; }
    play(){ if (this.live) return; this.live = true; this.anims.concat(this.loops).forEach(a => a.playState !== 'finished' && a.play()); this.clips.forEach(c => this.roll(c));
      if (this.fn){ let last = performance.now(); this.ck ||= 0; const f = n => { if (!this.live) return; this.ck += Math.min(.1, (n - last) / 1000); last = n; this.fn(this.ck); requestAnimationFrame(f); }; requestAnimationFrame(f); } }
    pause(){ if (!this.live) return; this.live = false; this.anims.concat(this.loops).forEach(a => a.playState === 'running' && a.pause()); this.clips.forEach(c => c.v.pause()); }
    restart(){ this.ck = 0; this.anims.concat(this.loops).forEach(a => { a.cancel(); a.currentTime = 0; a.pause(); }); this.clips.forEach(c => this.cue(c, 0)); this.live = false; this.play(); }
    seek(ms){ this.live = false; this.anims.concat(this.loops).forEach(a => { a.pause(); a.currentTime = ms; }); this.clips.forEach(c => { const t = ms / 1000, d = c.v.duration, l = c.loop; this.cue(c, t < d ? t : l + (t - l) % (d - l)); }); if (this.fn) this.fn(ms / 1000); }
    rest(){ this.live = false; this.loops.forEach(a => a.cancel()); this.anims.forEach(a => a.finish()); this.clips.forEach(c => this.cue(c, c.loop)); if (this.fn) this.fn(0, true); }
    free(){ this.gone = true; this.pause(); (this.off || []).forEach(f => f()); (this.gl || []).forEach(g => g.getExtension('WEBGL_lose_context')?.loseContext()); this.clips.forEach(c => { [c.v, c.w].forEach(v => { if (!v) return; v.onended = v.onerror = null; v.removeAttribute('src'); v.load(); }); if (c.src) URL.revokeObjectURL(c.src); }); }
  }
  const t2p = id => id.split('/')[0];
  const manifest = p => mans[p] ||= fetch(`${root}${p}/manifest.json`).then(r => { if (!r.ok) throw Error('manifest'); return r.json(); });
  const script = p => scenes[p] ? Promise.resolve() : (scripts[p] ||= new Promise((y, z) => { const s = document.createElement('script'); s.src = `${root}${p}/scenes.js`; s.onload = y; s.onerror = z; document.head.append(s); })), scripts = {};
  const still = t => { t.failed = true; const i = new Image(); i.className = 'live-still'; i.alt = ''; i.src = t.el.dataset.still; t.el.append(i); };
  // covers the tile the way the still does. The design's frames end part-way through a pixel, so the last 1.5 are left outside
  const fit = t => { if (!t.s) return; const c = getComputedStyle(t.el), w = parseFloat(c.width), h = parseFloat(c.height), W = t.s.w - 1.5, H = t.s.h - 1.5, k = Math.max(w / W, h / H); if (w) t.s.el.style.transform = `translate(${(w - W * k) / 2}px,${(h - H * k) / 2}px) scale(${k})`; };
  const ro = new ResizeObserver(es => es.forEach(e => e.target._live && fit(e.target._live)));
  async function build(t){ if (t.s || t.failed || t.busy) return; t.busy = true;
    try { const [man] = await Promise.all([manifest(t.p), script(t.p)]); t.man = man[t.n]; const fn = scenes[t.p] && scenes[t.p][t.n]; if (!t.man || !fn) throw Error(`no scene ${t.id}`);
      const s = new Scene(t); const box = document.createElement('div'); box.className = 'live'; box.append(s.el); t.el.append(box); fn(s);
      await Promise.race([Promise.all(s.wait), new Promise((_, z) => setTimeout(z, 15000, Error('slow')))]);
      if (!tiles.has(t)){ s.free(); return; } (s.later || []).forEach(f => f()); t.s = s; fit(t); box.classList.add('on'); if (t.vis) s.play(); t.ready?.();
    } catch (e){ console.warn('live tile', t.id, e); t.el.querySelector('.live')?.remove(); still(t); t.ready?.(); } }
  // one pair of watchers per scrolling area (the page, or the project view)
  const eyes = new Map(), watch = root => { if (eyes.has(root)) return eyes.get(root);
    const near = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && e.target._live){ near.unobserve(e.target); build(e.target._live); } }), { root, rootMargin: '900px 0px' });
    // plays once a third of the tile, or a third of the window, is showing; stops when it is gone
    const seen = new IntersectionObserver(es => es.forEach(e => { const t = e.target._live; if (!t) return; const vh = e.rootBounds ? e.rootBounds.height : innerHeight;
      if (!e.isIntersecting){ t.vis = false; t.s?.pause(); } else if (e.intersectionRatio >= .33 || e.intersectionRect.height > vh * .33){ t.vis = true; t.s?.play(); } }), { root, threshold: [0, .1, .2, .33, .5] });
    const o = { near, seen }; eyes.set(root, o); return o; };
  window.Live = {
    scenes: (p, o) => { scenes[p] = o; },
    ease: { OUT, IO, SOFT, LIN },
    // timing with weight, for frame(): every one starts at t = 0 and is 0 before it
    move: {
      ramp: (a, b, t) => { t = Math.min(1, Math.max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t); },
      glide: (a, b, t) => { t = Math.min(1, Math.max(0, (t - a) / (b - a))); return t < .5 ? 4 * t * t * t : 1 - Math.pow(2 - 2 * t, 3) / 2; },
      land: (t, f = 2.2, d = 5) => t <= 0 ? 0 : 1 - Math.exp(-d * t) * Math.cos(f * 6.283 * t),      // arrives at 1, a little past it, and settles
      knock: (t, f = 3, d = 6) => t <= 0 ? 0 : Math.exp(-d * t) * Math.sin(f * 6.283 * t),           // is hit, rings and comes to rest
      blink: (t, shut = .07, open = .19) => t <= 0 ? 0 : t < shut ? t / shut : Math.max(0, 1 - (t - shut) / open) ** 1.6,   // an eyelid: quick to close, slower to open
      gust: (t, s = 0) => Math.pow(.5 + .5 * Math.sin(t * .43 + s + 1.4 * Math.sin(t * .17 + s * 2)), 2.4)                   // wind: long lulls, uneven swells, 0 to 1
    },
    ok: () => !matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window && 'animate' in Element.prototype && CSS.supports('translate', '1px'),
    // turns every [data-live="project/nn"] under el into a live tile; root is the element that scrolls, if not the page
    mount(el, root = null){ const { near, seen } = watch(root); el.querySelectorAll('[data-live]').forEach(e => { if (e._live) return; const id = e.dataset.live, t = { id, p: t2p(id), n: id.split('/')[1], el: e }; t.done = new Promise(y => t.ready = y); t.eyes = [near, seen]; e._live = t; tiles.add(t); ro.observe(e); near.observe(e); seen.observe(e); }); },
    unmount(el, root = null){ const { near, seen } = watch(root); el.querySelectorAll('[data-live]').forEach(e => { const t = e._live; if (!t) return; t.s?.free(); tiles.delete(t); ro.unobserve(e); t.eyes.forEach(o => o.unobserve(e)); e._live = null; }); },
    tiles
  };
})();
