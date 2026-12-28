import React from 'react';
import {Easing, Img, interpolate, random, staticFile} from 'remotion';
import type from './type.json';

// 112.5 BPM at 60fps: a beat is exactly 32 frames, so every cut can sit on the music (tools/audio.py uses the same grid).
export const FPS = 60;
export const B = 32;
export const BAR = 128;
export const DURATION = 17 * BAR + 156;
/** Frame of a bar + beat. */
export const at = (bar: number, beat = 0) => Math.round(bar * BAR + beat * B);

export const C = {
  dark: '#292F24',
  ink: '#0c0c0c',
  blood: '#8E0C0B',
  red: '#820E0F',
  vermilion: '#D63129',
  hot: '#EE1B17',
  peach: '#FFC3A3',
  cyan: '#00FFFF',
  white: '#ffffff',
};

export const out = Easing.bezier(0.12, 1, 0.2, 1);
export const inn = Easing.bezier(0.7, 0, 0.9, 0.3);
export const io = Easing.bezier(0.8, 0, 0.15, 1);
export const lin = (t: number) => t;

/** Clamped tween from a to b between frames f0 and f1. */
export const tw = (f: number, f0: number, f1: number, a: number, b: number, e: (t: number) => number = out) =>
  interpolate(f, [f0, f1], [a, b], {easing: e, extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
/** 1 on the hit, decaying after it. */
export const pulse = (f: number, h: number, len = 14) => (f < h ? 0 : Math.exp((-3.2 * (f - h)) / len));
export const hits = (f: number, hs: number[], len = 14) => hs.reduce((m, h) => Math.max(m, pulse(f, h, len)), 0);
export const shake = (f: number, hs: number[], amp = 22, len = 16) => {
  const k = hits(f, hs, len) * amp;
  return {x: (random(`x${f}`) - 0.5) * 2 * k, y: (random(`y${f}`) - 0.5) * 2 * k, r: (random(`r${f}`) - 0.5) * k * 0.05};
};
export const Cam: React.FC<{x?: number; y?: number; s?: number; r?: number; o?: string; children: React.ReactNode}> = ({
  x = 0, y = 0, s = 1, r = 0, o = '50% 50%', children,
}) => <div style={{position: 'absolute', inset: 0, transformOrigin: o, transform: `translate(${x}px,${y}px) scale(${s}) rotate(${r}deg)`}}>{children}</div>;
export const Fill: React.FC<{c?: string; style?: React.CSSProperties; children?: React.ReactNode}> = ({c, style, children}) => (
  <div style={{position: 'absolute', inset: 0, background: c, overflow: 'hidden', ...style}}>{children}</div>
);

/* ---------- the croc-rifle ----------
   Units are poster pixels; body.png is 1.5 px per unit with unit (0,0) at (1400, 60).
   Landmarks: muzzle 2745, jaw tip 1885, eye (1470,145), trigger ring (402,500), tail tip -1297. */
const abs: React.CSSProperties = {position: 'absolute', left: 0, top: 0, maxWidth: 'none'};
export const JAW = [1320, 235], LEVER = [536, 428], RING = [402, 502];
type HeroP = {ax: number; ay: number; x: number; y: number; s: number; flip?: boolean; flipY?: boolean; rot?: number; jaw?: number; lever?: number; tint?: 'w' | 'c'};
export const Hero: React.FC<HeroP> = ({ax, ay, x, y, s, flip, flipY, rot = 0, jaw = 0, lever = 0, tint = 'w'}) => {
  const q = tint === 'c' ? '-c' : '';
  const o = (p: number[]) => `${(p[0] + 1400) * 1.5}px ${(p[1] + 60) * 1.5}px`;
  const k = s / 1.5;
  return (
    <div style={{position: 'absolute', left: 0, top: 0, transformOrigin: '0 0', transform: `translate(${x}px,${y}px) rotate(${rot}deg) scale(${flip ? -k : k},${flipY ? -k : k}) translate(${-(ax + 1400) * 1.5}px,${-(ay + 60) * 1.5}px)`}}>
      <Img src={staticFile(`body${q}.png`)} style={abs} />
      <Img src={staticFile(`lever${q}.png`)} style={{...abs, transformOrigin: o(LEVER), transform: `rotate(${lever}deg)`}} />
      <Img src={staticFile(`jaw${q}.png`)} style={{...abs, transformOrigin: o(JAW), transform: `rotate(${jaw}deg)`}} />
    </div>
  );
};
/** Flat version for repeats: hero-s (white ink, 2/3 px per unit), ink-s (black ink, 1/2) or ink (1.5). */
export const Flat: React.FC<{src: 'hero-s' | 'ink-s' | 'ink'; ax: number; ay: number; x: number; y: number; s: number; flip?: boolean; flipY?: boolean; opacity?: number}> = ({src, ax, ay, x, y, s, flip, flipY, opacity}) => {
  const u = {'hero-s': 2 / 3, 'ink-s': 0.5, ink: 1.5}[src];
  const k = s / u;
  return <Img src={staticFile(`${src}.png`)} style={{...abs, opacity, transformOrigin: '0 0', transform: `translate(${x}px,${y}px) scale(${flip ? -k : k},${flipY ? -k : k}) translate(${-(ax + 1400) * u}px,${-(ay + 60) * u}px)`}} />;
};
/** Jaw opens ahead of each hit and slams shut on it. */
export const chomp = (f: number, hs: number[], open = 13) =>
  -hs.reduce((m, h) => Math.max(m, f < h - 3 ? tw(f, h - 15, h - 4, 0, 1) : tw(f, h - 3, h + 1, 1, 0, lin)), 0) * open;
/** Lever-action: throw down, slam back 8 frames later. */
export const rack = (f: number, hs: number[], deg = 40) =>
  -hs.reduce((m, h) => Math.max(m, f < h + 6 ? tw(f, h - 2, h + 4, 0, 1) : tw(f, h + 6, h + 10, 1, 0, lin)), 0) * deg;

/* ---------- lettering traced from the posters ---------- */
type G = {d: string; w: number; l: number};
const caps = type.caps as Record<string, G>;
const lines = type.lines as (G & {x: number})[][];
const gap = (a: string, b: string) => (a === 'A' || b === 'A' ? -28 : a === 'L' || a === 'E' ? 12 : 42);
export const layout = (text: string) => {
  let x = 0, prev = '';
  const g = [...text].flatMap((ch) => {
    if (ch === ' ') { x += 230; prev = ''; return []; }
    const q = caps[ch];
    if (prev) x += gap(prev, ch);
    const r = {ch, d: q.d, x: x - q.l, w: q.w - q.l, cx: x + (q.w - q.l) / 2};
    x += q.w - q.l; prev = ch;
    return [r];
  });
  return {g, w: x};
};
export type LetterFx = {x?: number; y?: number; sx?: number; sy?: number; r?: number; o?: number; fill?: string};
/** Caps line. `h` is the cap height in px, y is the baseline. */
export const Word: React.FC<{
  text: string; x: number; y: number; h: number; fill: string; anchor?: 'l' | 'c' | 'r'; stretch?: number;
  fx?: (i: number, n: number) => LetterFx; style?: React.CSSProperties; stroke?: string; sw?: number;
}> = ({text, x, y, h, fill, anchor = 'l', stretch = 1, fx, style, stroke, sw}) => {
  const {g, w} = layout(text);
  const k = h / 640, off = anchor === 'c' ? -w / 2 : anchor === 'r' ? -w : 0;
  return (
    <svg width={1} height={1} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible', ...style}}>
      <g transform={`translate(${x},${y}) scale(${k * stretch},${k}) translate(${off},0)`} fill={fill} stroke={stroke} strokeWidth={sw ? sw / k : undefined}>
        {g.map((q, i) => {
          const e = fx?.(i, g.length) ?? {};
          if (e.o === 0) return null;
          return (
            <g key={i} opacity={e.o} fill={e.fill} transform={`translate(${(e.x ?? 0) / k + q.cx},${(e.y ?? 0) / k - 320}) rotate(${e.r ?? 0}) scale(${e.sx ?? 1},${e.sy ?? 1}) translate(${-q.cx},320)`}>
              <path d={q.d} transform={`translate(${q.x},0)`} />
            </g>
          );
        })}
      </g>
    </svg>
  );
};
export const widthOf = (text: string, h: number) => (layout(text).w * h) / 640;
/** One of the poster's quote lines. part 0: "to the government,"  1: "they were"  2: "criminals." `k` = poster px → screen px. */
export const Quote: React.FC<{i: number; part: number; x: number; y: number; k: number; fill: string; p?: number; rel?: boolean}> = ({i, part, x, y, k, fill, p = 1, rel}) => {
  const q = lines[i][part];
  const s = k / 32;
  const px = rel ? q.x - lines[i][0].x : 0;
  return (
    <svg width={1} height={1} style={{position: 'absolute', left: x + px * s, top: y, overflow: 'visible'}}>
      <defs><clipPath id={`q${i}${part}${Math.round(x)}`}><rect x={-60} y={-760} width={(q.w + 120) * p} height={1150} /></clipPath></defs>
      <g transform={`scale(${s})`} clipPath={`url(#q${i}${part}${Math.round(x)})`}><path d={q.d} fill={fill} /></g>
    </svg>
  );
};

/** Flash on a shot: one hard frame, then a quick falloff. */
export const Flash: React.FC<{f: number; h: number; c?: string; len?: number}> = ({f, h, c = '#fff', len = 7}) =>
  f >= h && f < h + len ? <Fill c={c} style={{opacity: tw(f, h, h + len, 1, 0, lin)}} /> : null;
/** Muzzle-flash star, cut like a linocut. */
export const Star: React.FC<{x: number; y: number; r: number; seed: string; fill: string; n?: number}> = ({x, y, r, seed, fill, n = 15}) => {
  const p = Array.from({length: n * 2}, (_, i) => {
    const a = (i / (n * 2)) * Math.PI * 2 + (random(seed + i) - 0.5) * 0.12;
    const q = i % 2 ? r * 0.3 : r * (0.62 + 0.5 * random(seed + 'r' + i));
    return `${x + Math.cos(a) * q},${y + Math.sin(a) * q}`;
  });
  return <svg width={1920} height={1080} style={{position: 'absolute', inset: 0, overflow: 'visible'}}><polygon points={p.join(' ')} fill={fill} /></svg>;
};
