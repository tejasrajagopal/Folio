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

  class Scene {
    constructor(t){ this.t = t; this.wait = []; this.anims = []; this.loops = []; this.stops = []; this.end = 0; this.live = false;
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
      const rows = []; [...items].sort((a, b) => (b.b - b.y) - (a.b - a.y)).forEach(i => { const m = (i.y + i.b) / 2; let r = rows.find(r => m > r.y - (r.b - r.y) * .45 && m < r.b + (r.b - r.y) * .3); if (!r) rows.push(r = { y: i.y, b: i.b, it: [] }); r.it.push(i); });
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
    // drawn per frame (canvas): fn(seconds since start) while the tile is on screen
    frame(fn){ this.fn = fn; }
    play(){ if (this.live) return; this.live = true; this.anims.concat(this.loops).forEach(a => a.playState !== 'finished' && a.play());
      if (this.fn){ let last = performance.now(); this.ck ||= 0; const f = n => { if (!this.live) return; this.ck += Math.min(.1, (n - last) / 1000); last = n; this.fn(this.ck); requestAnimationFrame(f); }; requestAnimationFrame(f); } }
    pause(){ if (!this.live) return; this.live = false; this.anims.concat(this.loops).forEach(a => a.playState === 'running' && a.pause()); }
    restart(){ this.ck = 0; this.anims.concat(this.loops).forEach(a => { a.cancel(); a.currentTime = 0; a.pause(); }); this.live = false; this.play(); }
    seek(ms){ this.live = false; this.anims.concat(this.loops).forEach(a => { a.pause(); a.currentTime = ms; }); if (this.fn) this.fn(ms / 1000); }
    rest(){ this.live = false; this.loops.forEach(a => a.cancel()); this.anims.forEach(a => a.finish()); if (this.fn) this.fn(0, true); }
  }
  const t2p = id => id.split('/')[0];
  const manifest = p => mans[p] ||= fetch(`${root}${p}/manifest.json`).then(r => { if (!r.ok) throw Error('manifest'); return r.json(); });
  const script = p => scenes[p] ? Promise.resolve() : (scripts[p] ||= new Promise((y, z) => { const s = document.createElement('script'); s.src = `${root}${p}/scenes.js`; s.onload = y; s.onerror = z; document.head.append(s); })), scripts = {};
  const still = t => { t.failed = true; const i = new Image(); i.className = 'live-still'; i.alt = ''; i.src = t.el.dataset.still; t.el.append(i); };
  const fit = t => { if (t.s) t.s.el.style.transform = `scale(${t.el.clientWidth / t.s.w})`; };
  const ro = new ResizeObserver(es => es.forEach(e => e.target._live && fit(e.target._live)));
  async function build(t){ if (t.s || t.failed || t.busy) return; t.busy = true;
    try { const [man] = await Promise.all([manifest(t.p), script(t.p)]); t.man = man[t.n]; const fn = scenes[t.p] && scenes[t.p][t.n]; if (!t.man || !fn) throw Error(`no scene ${t.id}`);
      const s = new Scene(t); const box = document.createElement('div'); box.className = 'live'; box.append(s.el); t.el.append(box); fn(s);
      await Promise.race([Promise.all(s.wait), new Promise((_, z) => setTimeout(z, 15000, Error('slow')))]);
      if (!tiles.has(t)) return; (s.later || []).forEach(f => f()); t.s = s; fit(t); box.classList.add('on'); if (t.vis) s.play(); t.ready?.();
    } catch (e){ console.warn('live tile', t.id, e); t.el.querySelector('.live')?.remove(); still(t); t.ready?.(); } }
  const near = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting){ near.unobserve(e.target); build(e.target._live); } }), { rootMargin: '900px 0px' });
  // plays once a third of the tile, or a fifth of the window, is showing; stops when it is gone
  const seen = new IntersectionObserver(es => es.forEach(e => { const t = e.target._live; if (!t) return; const vh = e.rootBounds ? e.rootBounds.height : innerHeight;
    if (!e.isIntersecting){ t.vis = false; t.s?.pause(); } else if (e.intersectionRatio >= .33 || e.intersectionRect.height > vh * .33){ t.vis = true; t.s?.play(); } }), { threshold: [0, .1, .2, .33, .5] });
  window.Live = {
    scenes: (p, o) => { scenes[p] = o; },
    ease: { OUT, IO, SOFT, LIN },
    ok: () => !matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window && 'animate' in Element.prototype && CSS.supports('translate', '1px'),
    // turns every [data-live="project/nn"] under el into a live tile
    mount(el){ el.querySelectorAll('[data-live]').forEach(e => { if (e._live) return; const id = e.dataset.live, t = { id, p: t2p(id), n: id.split('/')[1], el: e }; t.done = new Promise(y => t.ready = y); e._live = t; tiles.add(t); ro.observe(e); near.observe(e); seen.observe(e); }); },
    unmount(el){ el.querySelectorAll('[data-live]').forEach(e => { const t = e._live; if (!t) return; t.s?.pause(); tiles.delete(t); ro.unobserve(e); near.unobserve(e); seen.unobserve(e); e._live = null; }); },
    tiles
  };
})();
