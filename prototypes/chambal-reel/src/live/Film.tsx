// The vertical film. Five posters, drawn live, each bent in its own way. Every move starts on a beat of the score.
//
// Motion language (kinetic + sharp; keep to it when changing anything):
//   curves      `out` for arrivals, `io` for moves, `inn` for exits; linear only for scans and loops. No overshoot.
//   unit        8 frames, a quarter beat. Moves last 1, 1.5, 2, 3, 4 or 6 units.
//   stagger     2 frames a letter, 4 for the big ones
//   hand-offs   a poster opens from a line of itself, or turns into the next one; nothing just swaps
//   room        black, with a faint grey pool of light behind the poster; captions in light grey and red
//   framing     no camera shake, no grain, no flashes; one hero in frame, everything else holds still
import {useEffect, useLayoutEffect, useRef, useState} from 'react';
import {AbsoluteFill, Audio, cancelRender, continueRender, delayRender, staticFile, useCurrentFrame} from 'remotion';
import {B, hits, inn, io, lin, out, pulse, Quote, rack, tw, chomp} from '../lib';
import type from '../type.json';
import {Art, Bar4, BARS4, BLEED, Bird, CARD, Fx, loadArt, p1, p2, p3, p4, p5, PW, ring5, S1, S2, S3, S4, S5} from './posters';
import {Look, makeStage, SH, SW, WALL} from './stage';

type States = {1?: S1; 2?: S2; 3?: S3; 4?: S4; 5?: S5};
type Shot = {posters: (f: number) => States; look: (t: number) => Look};
const PI = Math.PI, mix = (a: number, b: number, k: number) => a + (b - a) * k;
const steps = (f: number, hs: number[], len = 24, e = out) => hs.reduce((a, h) => a + tw(f, h, h + len, 0, 1, e), 0);
const bump = (f: number, a: number, b: number) => Math.sin(PI * tw(f, a, b, 0, 1, lin)) ** 2;
const beats = (n: number, from = 0) => Array.from({length: n}, (_, i) => (i + from) * B);

/** e = 0: poster framed on the wall. e = 1: poster fills the phone and its edges run on. */
const place = (e: number, cy = 900, w = 900) => {
  const W = mix(w, SW, e), H = (W * 4) / 3, c = mix(cy, SH / 2, e);
  return {
    rect: [SW / 2, c, W, H],
    vis: [mix(SW / 2 - w / 2, 0, e), mix(cy - (w * 2) / 3, 0, e), mix(SW / 2 + w / 2, SW, e), mix(cy + (w * 2) / 3, SH, e)],
  };
};
/** As place(), but at e = 1 the poster itself covers the phone (sides cropped) instead of running on. */
const cover = (e: number) => { const s = place(e), W = mix(900, 1480, e); return {...s, rect: [SW / 2, s.rect[1], W, (W * 4) / 3]}; };
const rise = (f: number, at: number, gap = 2, dy = 90) => (i: number): Fx => {
  const a = at + i * gap;
  return {o: f >= a ? 1 : 0, y: tw(f, a, a + 16, dy, 0), sy: tw(f, a, a + 16, 0.15, 1)};
};
const flap = (f: number) => (i: number) => 0.7 + 0.3 * Math.cos(((f + i * 7) / 32) * PI * 2);

/* ---------- 0-3. four lines of the text, four posters, each unrolled from a single line of itself ---------- */
const QY = 800;
const intro = (i: number): Shot => {
  const h = 2 * B;
  return {
    posters: (f) => [
      {4: {a: -90 * (1 - tw(f, 0, 3 * B, 0, 1)), b: 90 * (1 - tw(f, 0, 3 * B, 0, 1)), lever: rack(f, [0, h + 8]), jaw: chomp(f, [h, 3 * B], 12)}},
      {2: (() => { const k = hits(f, [2.5 * B, 3 * B, 3.5 * B], 14); return {top: k * 46, bot: -k * 46}; })()},
      {3: {kick: pulse(f, h, 18), light: (r: number) => -PI / 2 + 2 * PI * tw(f, h + r * 2, h + 40 + r * 2, -1, 0, io)}},
      {5: {birds: ring5((k) => [30, -45, 90][k] * tw(f, 0, 3.6 * B, -1, 0, io)), flap: flap(f)}},
    ][i] as States,
    look: (t) => {
      const shut = i < 3 ? tw(t, 4 * B - 24, 4 * B - 1, 0, 1, inn) : 0; // folds back into its line for the next poster
      const o = tw(t, h, h + 32, 0, 1), w = o * (1 - shut);
      const s = place(i === 0 ? 1 - tw(t, 0, 32, 0, 1, io) : 0, QY);
      if (i === 3) return {mode: 'fan', a: 5, ...s, u: [0, 1.2 + t * 0.012, PI * tw(t, h, h + 48, 0, 1, io)]};
      return [
        {mode: 'clamp' as const, a: 4, ...s, u: [PI / 2, tw(t, 0, h, -1.5, 0.35, lin) * (1 - o), 4 * w]},
        {mode: 'clamp' as const, a: 2, ...s, u: [0, tw(t, 0, h, -1.0, 0.55, lin) * (1 - o), 3 * w]},
        {mode: 'clamp' as const, a: 3, ...s, u: [0.68, tw(t, 0, h, -0.75, 0.62, lin) * (1 - o), 4 * w]},
      ][i];
    },
  };
};

/* ---------- 4-5. Dacoits: a twisted sheet lands, the red bars arrive, split into a shutter, and close again ---------- */
const bars4 = (f: number): Bar4[] => {
  const e = tw(f, 4 * B, 4 * B + 16, 0, 1, io) - tw(f, 6 * B - 8, 6 * B + 16, 0, 1, io);
  if (f < 4 * B) return BARS4.map((b, i) => { const p = tw(f, (i + 1) * B - 8, (i + 1) * B + 8, 0, 2000 + 2 * BLEED, io); return i === 1 ? {...b, y0: 2000 + BLEED - p, y1: 2000 + BLEED} : {...b, y0: -BLEED, y1: p - BLEED}; });
  const n = 18, pitch = PW / n, slide = steps(f, [4.5, 5, 5.5, 6].map((x) => x * B), 16, io) * pitch;
  return Array.from({length: n + 1}, (_, i) => {
    const b = BARS4[Math.min(2, Math.floor(i / 6))], j = i % 6, last = i === n;
    const x1 = ((i * pitch + slide) % (PW + pitch)) - pitch * 0.5;
    return {x: mix(last ? x1 : b.x + (j * b.w) / 6, x1, e), w: last ? pitch * 0.5 * (e > 0.98 ? 1 : 0) : mix(b.w / 6 + (e < 0.02 ? 0.5 : 0), pitch * 0.5, e)};
  });
};
const dacoits: Shot = {
  posters: (f) => {
    const p = tw(f, 0, 2 * B, 0, 1);
    const st: States = {4: {a: -1500 * (1 - p), b: 1500 * (1 - p), m: 1200 * (1 - tw(f, 1.75 * B, 2.75 * B, 0, 1)), bars: bars4(f), jaw: chomp(f, [5.5 * B, 6.5 * B], 14), lever: rack(f, [4 * B]), text: (i) => { const a = 16 + i * 4; return {o: f >= a ? 1 : 0, y: tw(f, a, a + 24, 260, 0), sy: tw(f, a, a + 24, 2, 1)}; }}};
    if (f < B * 1.5) st[5] = {};
    if (f > 7 * B - 2) st[1] = card1(-1);
    return st;
  },
  look: (t) => {
    const s = place(1 - tw(t, 6 * B - 8, 6 * B + 24, 0, 1, io));
    if (t < 1.5 * B) return {mode: 'twist', a: 4, b: 5, ...s, u: [-2.5 * PI * (1 - tw(t, 0, 40, 0, 1)), 4.2 * (1 - tw(t, 0, 48, 0, 1)), 0]};
    if (t >= 7 * B) { const p = tw(t, 7 * B, 8 * B - 1, 0, 1, io); return {mode: 'twist', a: 4, b: 1, ...s, u: [PI * p, 2.6 * Math.sin(PI * p), 0]}; }
    return {mode: 'flat', a: 4, ...s};
  },
};

/* ---------- 6-7. the card: each beat we fall through the card into the next poster ---------- */
const card1 = (f: number): S1 => ({shift: steps(f, beats(7, 1), 24) * 170, quote: (i) => tw(f, i * 8, i * 8 + 24, 0, 1, io), title: rise(f, B)});
const fall: Shot = {
  posters: (f) => ({1: card1(f), 2: (() => { const g = tw(f, 7 * B - 8, 7 * B + 24, 0, 1, inn); return {top: -900 * g, bot: 900 * g, text: (i) => ({o: f < 7 * B - 8 + i ? 1 : 0})}; })()}),
  look: (t) => {
    const z = steps(t, [3, 4, 5, 6].map((x) => x * B - 8), 24, io), end = tw(t, 7 * B - 8, 7 * B + 24, 0, 1, io);
    const s = place(0), W = mix(900, 1640, end);
    return {mode: 'tunnel', a: 1, b: 2, ...s, rect: [540, mix(900, 960, end), W, (W * 4) / 3], u: [z, CARD.x / 1500, CARD.y / 2000, CARD.w / 1500, CARD.h / 2000, 4, tw(t, 2.25 * B, 2.75 * B, 0, 1, io)]};
  },
};

/* ---------- 8-9. rifles and reptiles: the drag trails are pulled out notch by notch, then hang like silk ---------- */
const rifles: Shot = {
  posters: (f) => {
    const d = [0.42, 0.24, 0.19, 0.15].reduce((a, q, b) => a + tw(f, b * B, b * B + 16, 0, q, b ? io : out), 0);
    const r = steps(f, [4, 4.5, 5, 5.5].map((x) => x * B), 16, io) / 4;
    const st: States = {2: {top: -900 * (1 - d), bot: 900 * (1 - r), wave: 105 * bump(f, 3.6 * B, 7 * B), phase: f * 0.085, text: (i) => rise(f, i < 8 ? 2 * B : 3 * B - 16, 2, 50)(i)}};
    if (f > 7 * B - 2) st[3] = bare(-1);
    return st;
  },
  look: (t) => {
    const s = place(1 - tw(t, 6 * B - 8, 6 * B + 24, 0, 1, io));
    if (t >= 7 * B) return {mode: 'slats', a: 2, b: 3, ...s, u: [6, 0, tw(t, 7 * B, 8 * B - 1, 0, 1, lin), 0.9, 0]};
    return {mode: 'flat', a: 2, ...s};
  },
};

/* ---------- 10-11. the stand-off: raking light, then strokes, then two shots ---------- */
const bare = (f: number): S3 => ({croc: 1600, man: 1400, light: (r) => -PI / 2 + 2 * PI * tw(f, r * 2, r * 2 + 32, 0, 1, io)});
const PITCH = [168, 112, 72, 46, 28, 16], AT = [1, 1.5, 2, 2.5, 3, 3.25].map((x) => x * B);
const RED = [0.51, 0.055, 0.059];
const standoff: Shot = {
  posters: (f) => {
    if (f < B) return {3: bare(f)};
    const k = hits(f, [4 * B, 6 * B], 24);
    const st: States = {3: {kick: k, light: (r) => -PI / 2 + 2 * PI * (tw(f, 4 * B + r * 2, 5.4 * B + r * 2, 0, 1) + tw(f, 6 * B + r * 2, 7 * B + r, 0, 1))}};
    if (f > 7 * B - 2) st[5] = {};
    return st;
  },
  look: (t) => {
    if (t < B) return {mode: 'flat', a: 3, ...cover(tw(t, 0.4 * B, B, 0, 1, inn))};
    if (t < 3.75 * B) {
      const n = AT.filter((h) => t >= h).length - 1, g = t - AT[n];
      return {mode: 'lines', a: 3, ...cover(1), u: [mix(PITCH[Math.max(0, n - 1)], PITCH[n], n ? tw(g, 0, 8, 0, 1) : 1), 0.68 - 0.68 * tw(t, B, 3.2 * B, 0, 1, io), 0]};
    }
    if (t < 4 * B) return {mode: 'flat', a: 3, ...place(1), vis: [0, 0, 0, 0], wall: RED};
    const s = cover(1 - tw(t, 5 * B - 8, 5 * B + 24, 0, 1, io));
    if (t >= 7 * B) return {mode: 'rings', a: 3, b: 5, ...s, u: [t - 7 * B, 62, PI / 2, 1.4, 17]};
    const h = t < 6 * B ? 4 * B : 6 * B, g = t - h, [cx, cy, w, hh] = s.rect;
    return {mode: 'shock', a: 3, ...s, u: [cx + (668 / 1500 - 0.5) * w, cy + (1012 / 2000 - 0.5) * hh, tw(g, 0, 58, 0, 2300, (x) => 1 - (1 - x) ** 1.8), 120, 64 * tw(g, 0, 58, 1, 0, lin)]};
  },
};

/* ---------- 12-13. the vultures change formation on the beat ---------- */
const grid: Bird[] = Array.from({length: 24}, (_, i) => ({x: 750 + ((i % 4) - 1.5) * 352, y: 1000 + (Math.floor(i / 4) - 2.5) * 345, r: 0, s: 0.95}));
const spiral: Bird[] = Array.from({length: 24}, (_, i) => { const a = i * 137.508, r = 150 * Math.sqrt(i + 0.35); return {x: 750 + Math.cos((a * PI) / 180) * r, y: 1000 + Math.sin((a * PI) / 180) * r, r: a + 80, s: 0.42 + 0.035 * i}; });
const wheel: Bird[] = Array.from({length: 24}, (_, i) => { const a = i * 15; return {x: 750 + Math.cos((a * PI) / 180) * 590, y: 1000 + Math.sin((a * PI) / 180) * 590, r: a + 80 + 60, s: 1.02}; });
const blend = (a: Bird[], b: Bird[], p: (i: number) => number): Bird[] => a.map((q, i) => {
  const k = p(i), w = b[i], d = ((((w.r - q.r) % 360) + 540) % 360) - 180;
  // birds fly round the centre, never straight across it
  const pol = (z: Bird) => [Math.hypot(z.x - 750, z.y - 1000), Math.atan2(z.y - 1000, z.x - 750)];
  const [r0, a0] = pol(q), [r1, a1] = pol(w), da = Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0)), A = a0 + da * k, R = mix(r0, r1, k);
  return {x: 750 + Math.cos(A) * R, y: 1000 + Math.sin(A) * R, r: q.r + d * k, s: mix(q.s ?? 1, w.s ?? 1, k)};
});
const spinAll = (b: Bird[], deg: number): Bird[] => { const z = (deg * PI) / 180, c = Math.cos(z), s = Math.sin(z); return b.map((q) => ({...q, x: 750 + (q.x - 750) * c - (q.y - 1000) * s, y: 1000 + (q.x - 750) * s + (q.y - 1000) * c, r: q.r + deg})); };
const vultures: Shot = {
  posters: (f) => {
    const n = steps(f, beats(4), 24, io), go = (h: number, i: number) => tw(f, h * B - 8 + i / 3, h * B + 16 + i / 3, 0, 1, io);
    let b = ring5((k) => n * [30, -45, 90][k]);
    if (f > 4 * B - 9) b = blend(b, grid, (i) => go(4, i));
    if (f > 5 * B - 9) b = blend(b, spinAll(spiral, (f - 5 * B) * 0.5), (i) => go(5, i));
    if (f > 6 * B - 9) b = blend(b, spinAll(wheel, (f - 6 * B) * 0.5), (i) => go(6, i));
    if (f > 7 * B - 9) b = blend(b, ring5(), (i) => go(7, i));
    return {5: {birds: b, flap: flap(f), text: f < 7 * B ? (i) => ({o: f < 4 * B - 4 + i ? 1 : 0}) : rise(f, 7 * B, 1, 60)}};
  },
  look: (t) => ({mode: 'flat', a: 5, ...place(tw(t, 0, 24, 0, 1, io) - tw(t, 7 * B - 8, 7 * B + 24, 0, 1, io))}),
};

/* ---------- 14. eight flips, one board ---------- */
const ORDER = [5, 4, 1, 2, 3, 5, 4, 1, 2], CUTS = [2, 3, 4, 6, 8, 12, 16, 24];
const flips: Shot = {
  posters: (f) => { const q = Math.min(7, Math.floor(f / 16)); return {[ORDER[q]]: {}, [ORDER[q + 1]]: {}} as States; },
  look: (t) => {
    const q = Math.min(7, Math.floor(t / 16)), g = t - q * 16, s = place(0);
    if (t >= 3.75 * B) return {mode: 'flat', a: 1, ...s, vis: [0, 0, 0, 0]};
    return {mode: 'slats', a: ORDER[q], b: ORDER[q + 1], ...s, u: [CUTS[q], q % 2, tw(g, 0, q === 7 ? 8 : 12, 0, 1, lin), 0.35, q % 4 > 1 ? 1 : 0]};
  },
};

/* ---------- 15-16. the set: one turn of the room, then all five on the wall ---------- */
const wheelCard = (i: number, phi: number): number[] => {
  const a = ((phi + i * 72) * PI) / 180, R = 1080;
  return [R * Math.sin(a), -60, R - R * Math.cos(a), -a, 800, 0.16 * (1 - Math.max(0, Math.cos(a)))];
};
const idle = (f: number): States => ({
  1: {shift: steps(f, beats(4), 24) * 170 - 1020 + 340 * tw(f, 7 * B, 12 * B + 24, 0, 1, (x) => 1 - (1 - x) ** 3), lever: rack(f, [7 * B])},
  2: (() => { const k = hits(f, [7 * B], 18); return {top: k * 60, bot: -k * 60, wave: 26, phase: f * 0.06}; })(),
  3: {light: (r) => -PI / 2 + f * 0.05 + r * 0.25, kick: hits(f, [7 * B], 20)},
  4: {jaw: chomp(f, [2 * B, 7 * B], 13), lever: rack(f, [7 * B])},
  5: {birds: ring5((k) => [30, -45, 90][k] * steps(f, [...beats(4), 7 * B, 9 * B, 11 * B], 24, io)), flap: flap(f)},
});
const room: Shot = {
  posters: idle,
  look: (t) => {
    const phi = -72 - 72 * steps(t, beats(3, 1).map((x) => x - 8), 24, io) + 200 * (1 - tw(t, 0, 32, 0, 1)) + 3 * [1, 2, 3].reduce((a, h) => a + bump(t, h * B - 16, h * B), 0);
    return {mode: 'cards', a: 1, ...place(0), cards: [0, 1, 2, 3, 4].map((i) => wheelCard(i, phi))};
  },
};
const wall: Shot = {
  posters: (f) => idle(f + 4 * B),
  look: (t) => {
    const phi = -288 - 72 * tw(t, 0, 24, 0, 1);
    const big = tw(t, 0, 32, 0, 1, io);
    return {mode: 'cards', a: 1, ...place(0), cards: [0, 1, 2, 3, 4].map((i) => {
      const c = wheelCard(i, phi), at = i * 0.5 * B, p = i ? tw(t, at, at + 24, 0, 1, io) : big;
      const e = i ? [240 + (i - 1) * 200 - 540, 1410 - 960, 0, 0, 180, 0] : [0, 750 - 960, 0, 0, 780, 0];
      const yaw = Math.atan2(Math.sin(c[3]), Math.cos(c[3]));
      return c.map((v, j) => mix(j === 3 ? yaw : v, e[j], p));
    })};
  },
};

const SHOTS: [number, Shot][] = [
  [0, intro(0)], [1, intro(1)], [2, intro(2)], [3, intro(3)],
  [4, dacoits], [6, fall], [8, rifles], [10, standoff], [12, vultures], [14, flips], [15, room], [16, wall],
];
const DRAW = [p1, p2, p3, p4, p5] as ((c: CanvasRenderingContext2D, a: Art, s?: object) => void)[];

const Captions: React.FC<{f: number}> = ({f}) => {
  const i = Math.floor(f / (4 * B)), g = f - i * 4 * B, k = 2.7, x = 92, y = 1482, ln = (type.lines as {x: number}[][])[i];
  return (
    <>
      <Quote i={i} part={0} x={x} y={y} k={k} fill="#E8E6E1" p={i ? tw(g, 3, 24, 0, 1, io) : tw(g, 22, 40, 0, 1, io)} />
      <Quote i={i} part={1} x={x} y={y + 84} k={k} fill="#E8E6E1" p={tw(g, B, B + 14, 0, 1, io)} />
      <Quote i={i} part={2} x={x + ((ln[2].x - ln[1].x) * k) / 32} y={y + 84} k={k} fill="#F0362C" p={tw(g, 2 * B - 1, 2 * B + 12, 0, 1)} />
    </>
  );
};

export const Film: React.FC = () => {
  const f = useCurrentFrame(), ref = useRef<HTMLCanvasElement>(null);
  const kit = useRef<{art: Art; stage: ReturnType<typeof makeStage>; pads: HTMLCanvasElement[]} | null>(null);
  const [ready, setReady] = useState(false), [h] = useState(() => delayRender('artwork', {timeoutInMilliseconds: 60000}));
  useEffect(() => {
    loadArt(staticFile).then((art) => {
      kit.current = {art, stage: makeStage(ref.current!), pads: [0, 1, 2, 3, 4].map(() => Object.assign(document.createElement('canvas'), {width: 1080, height: 1920}))};
      setReady(true);
    }).catch(cancelRender);
  }, []);
  useLayoutEffect(() => {
    if (!kit.current) return;
    const {art, stage, pads} = kit.current;
    const [bar, shot] = [...SHOTS].reverse().find(([b]) => f >= b * 4 * B)!, g = f - bar * 4 * B;
    const seen = shot.look(g).cards;
    for (const [n, s] of Object.entries(shot.posters(g))) {
      if (seen && Math.cos(seen[+n - 1][3]) < 0.2 && Math.cos(shot.look(g + 0.6).cards![+n - 1][3]) < 0.2) continue; // edge-on or turned away
      const pad = pads[+n - 1], c = pad.getContext('2d')!, w = seen && seen[+n - 1][4] < 300 ? 540 : 1080;
      if (pad.width !== w) { pad.width = w; pad.height = (w * 16) / 9; }
      const q = pad.width / PW; c.setTransform(q, 0, 0, q, 0, BLEED * q); c.imageSmoothingQuality = 'high';
      DRAW[+n - 1](c, art, s); stage.upload(+n - 1, pad);
    }
    const m = shot.look(g).mode, n = m === 'flat' || m === 'clamp' || m === 'lines' ? 6 : 16;
    stage.draw(Array.from({length: n}, (_, j) => shot.look(g + (j / n) * 0.55)));
    continueRender(h);
  }, [f, ready, h]);
  return (
    <AbsoluteFill style={{background: `rgb(${WALL.map((v) => v * 255).join()})`}}>
      <canvas ref={ref} width={SW} height={SH} style={{position: 'absolute', inset: 0}} />
      {f < 16 * B ? <Captions f={f} /> : null}
      <Audio src={staticFile('score.wav')} />
    </AbsoluteFill>
  );
};
