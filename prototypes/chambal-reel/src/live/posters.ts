// The five posters, drawn in code. Everything is in poster pixels (1500 x 2000).
// Each draw function called with no state gives the finished poster; the state object moves its parts.
import {layout} from '../lib';
import type from '../type.json';

export const PW = 1500, PH = 2000;
/** Extra artwork drawn above and below the poster, so it can fill a 9:16 screen without cropping or stretching. */
export const BLEED = 1000 / 3;
const TOP = -BLEED - 1, TALL = PH + 2 * BLEED + 2;
type Ctx = CanvasRenderingContext2D;
type Src = HTMLImageElement | HTMLCanvasElement;
export type Art = Record<string, Src>;
export const FILES = {
  body: 'body.png', jaw: 'jaw.png', lever: 'lever.png', bodyC: 'body-c.png', jawC: 'jaw-c.png', leverC: 'lever-c.png',
  ink: 'ink.png', man: 'man.png', croc: 'croc.png', bird: 'vulture.png',
};
const TAU = Math.PI * 2;
const paths = new Map<string, Path2D>();
const path = (d: string) => { let p = paths.get(d); if (!p) paths.set(d, (p = new Path2D(d))); return p; };

export type Fx = {x?: number; y?: number; sy?: number; o?: number};
/** Caps line. h = cap height, y = baseline, w = width to fit (optional). */
const word = (c: Ctx, text: string, x: number, y: number, h: number, anchor: 'l' | 'c' | 'r', w?: number, fx?: (i: number) => Fx) => {
  const {g, w: lw} = layout(text);
  const k = h / 640, kx = w ? w / lw : k, off = anchor === 'c' ? -lw / 2 : anchor === 'r' ? -lw : 0;
  g.forEach((q, i) => {
    const e = fx?.(i) ?? {};
    if (e.o === 0) return;
    c.save();
    c.translate(x + (e.x ?? 0), y + (e.y ?? 0));
    c.scale(kx, k * (e.sy ?? 1));
    c.translate(off + q.x, 0);
    c.fill(path(q.d));
    c.restore();
  });
};

/* ---- the croc-rifle, unit (0,0) at image px (1400,60)*u ---- */
const JAW = [1320, 235], LEVER = [536, 428];
const part = (c: Ctx, im: Src, piv?: number[], deg = 0) => {
  c.save();
  if (piv && deg) { c.translate(piv[0], piv[1]); c.rotate((deg * Math.PI) / 180); c.translate(-piv[0], -piv[1]); }
  c.drawImage(im, -1400, -60, 4190, 980);
  c.restore();
};
const hero = (c: Ctx, a: Art, t: '' | 'C', jaw = 0, lever = 0) => {
  part(c, a['body' + t]); part(c, a['lever' + t], LEVER, lever); part(c, a['jaw' + t], JAW, jaw);
};

/* ---- 1. the card ---- */
export type S1 = {shift?: number; jaw?: number; lever?: number; quote?: (i: number) => number; title?: (i: number) => Fx};
export const CARD = {x: 337, y: 454, w: 867.5, h: 1091.5};
export const p1 = (c: Ctx, a: Art, s: S1 = {}) => {
  c.fillStyle = '#292F24'; c.fillRect(0, TOP, PW, TALL);
  const k = 0.793, L = 2442;
  [[-478, 20.4, 1], [2004, 539.8, -1], [-478, 1091, 1], [2004, 1610.5, -1]].forEach(([ox, oy, d]) => {
    const m = ((((s.shift ?? 0) * d) % L) + L) % L;
    for (let i = -2; i <= 2; i++) {
      const x = ox + m + i * L;
      const l = d > 0 ? x - 1400 * k : x - 2790 * k, r = d > 0 ? x + 2790 * k : x + 1400 * k;
      if (r < 0 || l > PW) continue;
      c.save(); c.translate(x, oy); c.scale(d * k, k); hero(c, a, '', s.jaw, s.lever); c.restore();
    }
  });
  c.fillStyle = '#8E0C0B'; c.fillRect(CARD.x, CARD.y, CARD.w, CARD.h);
  c.fillStyle = '#FFC3A3';
  const lines = type.lines as {d: string; w: number; x: number}[][];
  lines.forEach((ln, i) => {
    const p = s.quote?.(i) ?? 1;
    if (p <= 0) return;
    c.save();
    c.beginPath(); c.rect(400, 500 + i * 32.2, 560 * p, 40); c.clip();
    ln.forEach((q) => { c.save(); c.translate(406 + (q.x - ln[0].x) / 32, 529 + i * 32.2); c.scale(1 / 32, 1 / 32); c.fill(path(q.d)); c.restore(); });
    c.restore();
  });
  word(c, 'DACOITS OF', 1162, 1382, 65, 'r', 561, s.title);
  word(c, 'CHAMBAL', 1161, 1493, 65, 'r', 466, s.title && ((i) => s.title!(i + 9)));
};

/* ---- 2. rifles & reptiles ---- */
export type S2 = {top?: number; bot?: number; jaw?: number; wave?: number; phase?: number; text?: (i: number) => Fx};
const STEP = 15.67;
export const p2 = (c: Ctx, a: Art, s: S2 = {}) => {
  c.fillStyle = '#fff'; c.fillRect(0, TOP, PW, TALL);
  const amp = s.wave ?? 0, ph = s.phase ?? 0;
  const draw = (oy: number, dir: -1 | 1) => {
    const top = dir < 0, n = Math.max(0, Math.min(120, Math.ceil((top ? oy + 330 : PH - oy + 560) / STEP) + (BLEED / STEP)));
    for (let k = Math.floor(n); k >= 0; k--) {
      const g = Math.min(1, k / 12);
      const w = amp * g * (Math.sin(k * 0.17 - ph) + 0.45 * Math.sin(k * 0.071 - ph * 0.6 + 1.3));
      c.save();
      c.translate((top ? 1978 : 979.5) + w, oy + dir * k * STEP);
      c.scale(top ? -0.698 : 0.694, top ? 0.698 : -0.694);
      c.drawImage(k ? a.trail : a.ink, -1400, -60, 4190, 980);
      c.restore();
    }
  };
  const t = s.top ?? 0, b = s.bot ?? 0;
  if (t > -760) draw(550.1 + t, -1);
  if (b < 760) draw(1920.1 + b, 1);
  c.fillStyle = '#C81316';
  word(c, 'OF RIFLES', 182, 1044, 63, 'l', 419, s.text);
  word(c, '& REPTILES.', 182, 1142, 63, 'l', 491, s.text && ((i) => s.text!(i + 8)));
};

/* ---- 3. the stand-off: pressed lettering lit from any angle ---- */
export type S3 = {light?: (row: number) => number; power?: number; man?: number; croc?: number; kick?: number; rows?: (r: number) => number};
export const p3 = (c: Ctx, _a: Art, s: S3 = {}) => {
  const a = _a;
  c.fillStyle = '#820E0F'; c.fillRect(0, TOP, PW, TALL);
  const q = c.getTransform().a, pw = s.power ?? 1;
  const row = scratch(Math.ceil(PW * q), Math.ceil(240 * q), 0), hi = scratch(Math.ceil(PW * q), Math.ceil(240 * q), 1);
  let last = NaN;
  for (let r = -2; r < 12; r++) {
    const an = s.light?.(r) ?? -Math.PI / 2, lx = Math.cos(an), ly = Math.sin(an);
    if (an !== last) {
      last = an;
      const put = (g: Ctx, dx: number, dy: number) => word(g, 'CHAMBAL', 70 + dx, 218 + dy, 188, 'l', 1362);
      for (const g of [row, hi]) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.filter = 'none'; g.clearRect(0, 0, 9999, 9999); g.setTransform(q, 0, 0, q, 0, 0); }
      row.filter = `blur(${2.2 * q}px)`; row.fillStyle = `rgba(70,2,4,${0.95 * pw})`; put(row, -lx * 3.2, -ly * 3.2);
      row.filter = 'none'; row.fillStyle = '#760B0C'; put(row, 0, 0);
      hi.fillStyle = '#C4201F'; put(hi, 0, 0);
      hi.globalCompositeOperation = 'destination-out'; hi.fillStyle = '#000'; hi.filter = `blur(${3.6 * q}px)`; put(hi, -lx * 6.5, -ly * 6.5);
      row.save(); row.setTransform(1, 0, 0, 1, 0, 0); row.globalAlpha = 0.9 * pw; row.drawImage(hi.canvas, 0, 0); row.restore();
    }
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(row.canvas, (s.rows?.(r) ?? 0) * q, (47 + r * 215 + (c.canvas.height / q > PH + 1 ? BLEED : 0)) * q);
    c.restore();
  }
  const k = s.kick ?? 0;
  c.save(); c.translate(-k * 9, (s.croc ?? 0) - k * 4); c.drawImage(a.croc, 60, 610, 1440, 1390); c.restore();
  c.save(); c.translate((s.man ?? 0) + k * 10, k * 6); c.drawImage(a.man, 420, 840, 1080, 1160); c.restore();
};

/* ---- 4. Dacoits ---- */
export type Bar4 = {x: number; w: number; y0?: number; y1?: number};
export type S4 = {bars?: Bar4[]; a?: number; b?: number; m?: number; jaw?: number; lever?: number; text?: (i: number) => Fx};
export const BARS4: Bar4[] = [{x: 523, w: 132}, {x: 823, w: 131}, {x: 1196, w: 132}];
export const p4 = (c: Ctx, art: Art, s: S4 = {}) => {
  c.fillStyle = '#292F24'; c.fillRect(0, TOP, PW, TALL);
  const pair = (t: '' | 'C') => {
    c.save(); c.transform(0, 1, -1, 0, 1500, s.a ?? 0); hero(c, art, t, s.jaw, s.lever); c.restore();
    c.save(); c.transform(0, -1, -1, 0, 826, 2475 + (s.b ?? 0)); hero(c, art, t, s.jaw, s.lever); c.restore();
    c.save(); c.transform(0, -1, -1, 0, 1125, 4177 + (s.m ?? 0)); part(c, art['body' + t]); c.restore();
  };
  pair('');
  const bars = (s.bars ?? BARS4).filter((b) => b.w > 0.2 && (b.y1 ?? PH) > (b.y0 ?? 0));
  if (bars.length) {
    c.save(); c.beginPath();
    bars.forEach((b) => c.rect(b.x, b.y0 ?? TOP, b.w, (b.y1 ?? TOP + TALL) - (b.y0 ?? TOP)));
    c.clip(); c.fillStyle = '#D5322A'; c.fillRect(0, TOP, PW, TALL); pair('C'); c.restore();
  }
  c.save(); c.translate(107, 75); c.rotate(Math.PI / 2); c.fillStyle = '#EE1B17';
  word(c, 'DACOITS', 0, 0, 200, 'l', 1830, s.text);
  c.restore();
};

/* ---- 5. the vultures: 12 + 8 + 4 on three rings, each bird 80 degrees off its spoke ---- */
export type Bird = {x: number; y: number; r: number; s?: number};
export const RINGS5 = [{n: 12, r: 578, a0: -165}, {n: 8, r: 424, a0: -170}, {n: 4, r: 239, a0: -79}];
export const ring5 = (turn: (ring: number) => number = () => 0, grow: (ring: number) => number = () => 1): Bird[] =>
  RINGS5.flatMap((q, k) => Array.from({length: q.n}, (_, i) => {
    const a = q.a0 + (i * 360) / q.n + turn(k), z = (a * Math.PI) / 180;
    return {x: 750 + Math.cos(z) * q.r * grow(k), y: 1000 + Math.sin(z) * q.r * grow(k), r: a + 80};
  }));
export type S5 = {birds?: Bird[]; flap?: (i: number) => number; text?: (i: number) => Fx; textO?: number};
export const p5 = (c: Ctx, art: Art, s: S5 = {}) => {
  c.fillStyle = '#D63129'; c.fillRect(0, TOP, PW, TALL);
  const th = 0.178;
  (s.birds ?? ring5()).forEach((b, i) => {
    const w = s.flap?.(i) ?? 1, k = (b.s ?? 1) / 2.5;
    if (k <= 0) return;
    c.save(); c.translate(b.x, b.y); c.rotate((b.r * Math.PI) / 180); c.scale(k, k); c.translate(-412.5, -250);
    if (Math.abs(w - 1) < 0.002) c.drawImage(art.bird, 0, 0, 825, 500);
    else {
      c.save(); c.translate(150, 150); c.rotate(th); c.scale(1, w); c.rotate(-th); c.translate(-150, -150);
      c.beginPath(); [[100, 154], [152, 128], [640, 214], [640, 300], [560, 300], [360, 500], [90, 500]].forEach(([x, y], j) => (j ? c.lineTo(x, y) : c.moveTo(x, y))); c.clip();
      c.drawImage(art.bird, 0, 0, 825, 500); c.restore();
      c.beginPath(); [[0, 0], [825, 0], [825, 340], [560, 300], [560, 246], [420, 190], [158, 142], [158, 180], [0, 180]].forEach(([x, y], j) => (j ? c.lineTo(x, y) : c.moveTo(x, y))); c.clip();
      c.drawImage(art.bird, 0, 0, 825, 500);
    }
    c.restore();
  });
  c.save(); c.globalAlpha = s.textO ?? 1; c.fillStyle = '#FFC3A3';
  word(c, 'DACOITS OF', 757, 997, 70, 'c', 583, s.text);
  word(c, 'CHAMBAL', 750, 1107, 70, 'c', 470, s.text && ((i) => s.text!(i + 9)));
  c.restore();
};

/* ---- helpers ---- */
const pads: Ctx[] = [];
const scratch = (w: number, h: number, i: number) => {
  if (!pads[i] || pads[i].canvas.width !== w || pads[i].canvas.height !== h) {
    const e = document.createElement('canvas'); e.width = w; e.height = h; pads[i] = e.getContext('2d')!;
  }
  return pads[i];
};
const shrink = (im: Src, k: number) => {
  const e = document.createElement('canvas'); e.width = Math.round(im.width * k); e.height = Math.round(im.height * k);
  const g = e.getContext('2d')!; g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, e.width, e.height); return e;
};
/** Load the artwork once and shrink it to working size, so each frame only does cheap copies. */
export const loadArt = async (url: (f: string) => string): Promise<Art> => {
  const raw = Object.fromEntries(await Promise.all(Object.entries(FILES).map(async ([k, f]) => {
    const im = new Image(); im.src = url(f); await im.decode(); return [k, im] as const;
  })));
  const art: Art = {};
  for (const k of Object.keys(raw)) art[k] = shrink(raw[k], k === 'bird' ? 0.5 : k === 'man' || k === 'croc' ? 0.6 : 0.5);
  // the drag trails are the same ink, printed lighter
  const t = shrink(raw.ink, 0.35), g = t.getContext('2d')!;
  g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(255,255,255,.42)'; g.fillRect(0, 0, t.width, t.height);
  art.trail = t;
  return art;
};
