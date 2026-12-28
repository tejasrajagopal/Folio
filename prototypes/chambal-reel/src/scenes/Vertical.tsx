// The 9:16 cut. Same beats as the wide film, laid out again for a phone (and, where it fits, the way the posters were).
// Reels and Stories cover roughly the top 220px and bottom 340px with buttons, so type stays between them.
import {Img, staticFile, useCurrentFrame} from 'remotion';
import {B, C, Cam, chomp, Fill, Flash, Flat, Hero, hits, inn, io, LetterFx, lin, out, pulse, Quote, rack, shake, Star, tw, widthOf, Word} from '../lib';
import {Teeth} from './Card';
import {Dacoits as WideDacoits} from './Dacoits';
import {Rows} from './Quotes';
import {Bird} from './Vultures';

const W = 1080, H = 1920, CX = 540, CY = 960;
const fit = (t: string, w: number) => (w / widthOf(t, 100)) * 100;

/** A word broken over lines, every line set to the same width. */
const block = (lines: string[], w: number, cy: number, gap = 46) => {
  const hs = lines.map((l) => fit(l, w));
  const total = hs.reduce((a, b) => a + b, 0) + gap * (lines.length - 1);
  let y = cy - total / 2, n = 0;
  return lines.map((t, i) => { const r = {t, h: hs[i], top: y, base: y + hs[i], n}; y += hs[i] + gap; n += t.length; return r; });
};
const Block: React.FC<{rows: ReturnType<typeof block>; fill: string; fx?: (i: number, row: number) => LetterFx; stroke?: string; sw?: number; style?: React.CSSProperties}> = ({rows, fx, ...p}) => (
  <>{rows.map((r, k) => <Word key={k} text={r.t} x={CX} y={r.base} h={r.h} anchor="c" {...p} fx={fx ? (i) => fx(i + r.n, k) : undefined} />)}</>
);
const Setup: React.FC<{i: number; f: number; card: string}> = ({i, f, card}) => {
  const k = 3.45, x = 60, y = 1240;
  return (
    <>
      <div style={{position: 'absolute', left: x, top: y, width: 960 * tw(f, 0, 12, i ? 0 : 0.3, 1), height: 256, background: card}} />
      <Quote i={i} part={0} x={x + 44} y={y + 106} k={k} fill={C.peach} p={tw(f, 4, 24, 0, 1, io)} />
      <Quote i={i} part={1} x={x + 44} y={y + 106 + 32 * k} k={k} fill={C.peach} p={tw(f, B, B + 14, 0, 1, io)} />
    </>
  );
};
/** Artwork from poster 3, with poster point (px,py) placed at (x,y). */
const Art: React.FC<{src: 'man' | 'croc'; px: number; py: number; x: number; y: number; k: number}> = ({src, px, py, x, y, k}) => {
  const [ox, oy] = src === 'man' ? [420, 840] : [60, 610];
  return <Img src={staticFile(`${src}.png`)} style={{position: 'absolute', left: 0, top: 0, maxWidth: 'none', transformOrigin: '0 0', transform: `translate(${x}px,${y}px) scale(${k / 1.5}) translate(${-(px - ox) * 1.5}px,${-(py - oy) * 1.5}px)`}} />;
};

export const Criminals: React.FC = () => {
  const f = useCurrentFrame();
  const h = 2 * B, g = f - h;
  if (f < h) {
    return (
      <Fill c={C.dark}>
        <Hero ax={tw(f, 0, h, 2560, 1640, io)} ay={225} x={CX} y={700} s={2.9 + 0.2 * tw(f, 0, h, 0, 1, lin)} rot={-90} />
        <Setup i={0} f={f} card={C.blood} />
      </Fill>
    );
  }
  const rows = block(['CRI', 'MIN', 'ALS'], 940, 900);
  return (
    <Fill c={C.blood}>
      <Cam {...shake(f, [h], 26)} s={1 + g * 0.0006}>
        <Block rows={rows} fill={C.peach} fx={(i) => ({y: tw(g, i * 1.2, 12 + i * 1.2, 200, 0), sy: tw(g, i * 1.2, 12 + i * 1.2, 1.7, 1)})} />
        {rows.map((r, k) => {
          const a = 14 + k * 5, l = tw(g, a + 12, a + 26, 0, 1, io), q = tw(g, a, a + 10, 0, 1, io);
          return <div key={k} style={{position: 'absolute', left: 40 + 1000 * l, width: Math.max(0, 1000 * (q - l)), top: r.top - 9, height: r.h + 18, background: C.ink}} />;
        })}
      </Cam>
      <Flash f={f} h={h} />
    </Fill>
  );
};

export const Nightmares: React.FC = () => {
  const f = useCurrentFrame();
  const h = 2 * B, bites = [2.5 * B, 3 * B, 3.5 * B];
  if (f < h) {
    return (
      <Fill c={C.dark}>
        <Hero ax={1500} ay={190} x={620 - f * 0.8} y={720} s={3.1 + f * 0.006} jaw={-1.4 * Math.abs(Math.sin(f / 7))} />
        <Setup i={1} f={f} card={C.blood} />
      </Fill>
    );
  }
  const rows = block(['NIGHT', 'MARES'], 940, 610, 70);
  const split = bites.filter((b) => f >= b).length * 11 + hits(f, bites, 8) * 26;
  return (
    <Fill c={C.dark}>
      <Cam {...shake(f, [h, ...bites], 30)}>
        {rows.flatMap((r, k) => [-1, 1].map((d) => {
          const m = (r.top + r.base) / 2, s = k ? -d : d;
          return (
            <Fill key={`${k}${d}`} style={{clipPath: !split ? (d < 0 ? undefined : 'inset(50%)') : d < 0 ? `polygon(-9% -9%, 109% -9%, 109% ${m - 5}px, -9% ${m + 5}px)` : `polygon(-9% ${m + 5}px, 109% ${m - 5}px, 109% 109%, -9% 109%)`, overflow: 'visible', transform: `translate(${s * split}px,${d * split * 0.4}px)`}}>
              <Word text={r.t} x={CX} y={r.base} h={r.h} fill={C.hot} anchor="c" fx={(i) => ({o: f >= h + (i + r.n) * 1.2 ? 1 : 0, y: tw(f, h + (i + r.n) * 1.2, h + 10 + (i + r.n) * 1.2, -90, 0)})} />
            </Fill>
          );
        }))}
        <Hero ax={1590} ay={240} x={CX + tw(f, h, h + 20, -900, 0)} y={1270} s={1.55} jaw={chomp(f, bites, 17)} />
      </Cam>
      <Flash f={f} h={h} c={C.hot} />
    </Fill>
  );
};

export const Protectors: React.FC = () => {
  const f = useCurrentFrame();
  const h = 2 * B, g = f - h;
  if (f < h) {
    return (
      <Fill c={C.red}>
        <Rows f={f} speed={1.6} k={1.1} />
        <Art src="man" px={1150} py={1235} x={590 - f * 0.5} y={760} k={2.05 + f * 0.004} />
        <Setup i={2} f={f} card={C.dark} />
      </Fill>
    );
  }
  const rows = block(['PRO', 'TEC', 'TORS'], 880, 690, 40);
  return (
    <Fill c={C.vermilion}>
      <Cam {...shake(f, [h], 26)}>
        {[4, 3, 2, 1].flatMap((k) => [-1, 1].map((d) => (
          <Block key={`${k}${d}`} rows={rows} fill="none" stroke={C.peach} sw={2.5} style={{opacity: 0.8 - k * 0.14, transform: `translateY(${d * k * 46 * tw(g, 6, 40, 0, 1)}px)`}} />
        )))}
        <Block rows={rows} fill={C.white} fx={(i) => ({sy: tw(g, i, 13 + i, 2.2, 1), y: tw(g, i, 13 + i, -120, 0)})} />
        <Art src="man" px={960} py={1420} x={400 + tw(g, 0, 22, 800, 0)} y={1610 - g * 0.4} k={1.38 + g * 0.0012} />
      </Cam>
      <Flash f={f} h={h} />
    </Fill>
  );
};

export const Rebels: React.FC = () => {
  const f = useCurrentFrame();
  const h = 2 * B, g = f - h;
  if (f >= 3.75 * B) return <Fill c="#000" />;
  if (f < h) {
    return (
      <Fill c={C.vermilion}>
        {Array.from({length: 9}, (_, i) => {
          const a = (i / 9) * Math.PI * 2 - f * 0.02, r = 410 - f * 0.8;
          return <Bird key={i} x={CX + Math.cos(a) * r} y={730 + Math.sin(a) * r} s={0.44} r={(a * 180) / Math.PI + 90} f={f + i * 7} />;
        })}
        <Setup i={3} f={f} card={C.dark} />
      </Fill>
    );
  }
  const rows = block(['REB', 'ELS'], 920, CY, 60);
  const n = Math.floor(tw(g, 12, 46, 0, 24, io));
  return (
    <Fill c={C.white}>
      <Cam {...shake(f, [h], 30)} s={1 + g * 0.0009}>
        {rows.flatMap((r, l) => [
          ...Array.from({length: n}, (_, k) => n - k).map((k) => (
            <Word key={`${l}${k}`} text={r.t} x={CX} y={r.base + (l ? 1 : -1) * k * 25} h={r.h} anchor="c" fill={C.white} stroke={C.ink} sw={2.2} />
          )),
          <Word key={l} text={r.t} x={CX} y={r.base} h={r.h} anchor="c" fill={C.hot} fx={(i) => { const a = (i + r.n) * 2; return {y: tw(g, a, a + 10, l ? 700 : -700, 0, io), o: g >= a ? 1 : 0}; }} />,
        ])}
      </Cam>
    </Fill>
  );
};

/** Poster 4 was portrait to begin with: turning the wide scene a quarter turn puts it back. */
export const Dacoits: React.FC = () => (
  <div style={{position: 'absolute', left: 0, top: 0, width: H, height: W, transformOrigin: '0 0', transform: `translate(${W}px,0) rotate(90deg)`}}><WideDacoits word={{x: 900, w: 1370, stretch: 1.14}} /></div>
);

export const Card: React.FC = () => {
  const f = useCurrentFrame();
  const beats = [0, 1, 2, 3, 4, 5, 6, 7].map((b) => b * B);
  const adv = beats.reduce((a, b) => a + tw(f, b, b + 22, 0, 1), 0);
  const S = 0.56, L = 4330 * S, P = 372, w = 790, h = 994;
  const cardIn = tw(f, B - 8, B + 8, 0, 1, io), grow = tw(f, B - 8, B + 14, 0, 1, io);
  return (
    <Fill c={C.dark}>
      <Cam {...shake(f, [0, B, 4 * B], 20)}>
        <Cam r={tw(f, 0, 256, -5, -2.5, lin)} s={1.12 + tw(f, 0, 30, 0.5, 0)}>
          {[0, 1, 2, 3, 4, 5].map((r) => {
            const dir = r % 2 ? -1 : 1;
            const x0 = (((dir * adv * 230 + dir * f * 0.8 + r * 830) % L) + L) % L;
            return [-1, 0, 1].map((i) => <Flat key={`${r}${i}`} src="hero-s" ax={1000} ay={250} x={x0 + i * L} y={-60 + r * P} s={S} flip={dir < 0} />);
          })}
        </Cam>
        {cardIn > 0 ? (
          <div style={{position: 'absolute', left: CX - w / 2, top: CY - h / 2, width: w, height: h, background: C.blood, transform: `scale(${1 + 0.014 * hits(f, beats.slice(2), 12)}) rotate(${(1 - grow) * -14}deg)`, clipPath: `inset(${(1 - cardIn) * 50}% 0 ${(1 - cardIn) * 50}% 0)`}}>
            {[0, 1, 2, 3].map((i) => [0, 1, 2].map((p) => {
              const a = 2 * B + i * 16 + p * 5;
              return <Quote key={`${i}${p}`} i={i} part={p} x={54} y={96 + i * 41} k={1.29} fill={C.peach} rel p={tw(f, a, a + 14, 0, 1, io)} />;
            }))}
            {['DACOITS OF', 'CHAMBAL'].map((t, l) => (
              <Word key={t} text={t} x={w - 46} y={h - (l ? 52 : 154)} h={74} anchor="r" fill={C.peach} fx={(i) => { const a = (2 + l) * B + i * 4; return {o: f > a ? 1 : 0, y: tw(f, a, a + 16, 90, 0)}; }} />
            ))}
          </div>
        ) : null}
      </Cam>
      <Teeth p={tw(f, 7 * B + 8, 8 * B - 2, 0, 1, inn)} fill={C.white} />
      <Flash f={f} h={0} c={C.hot} />
    </Fill>
  );
};

export const Reptiles: React.FC = () => {
  const f = useCurrentFrame();
  const S = 0.66, step = 13;
  const drop = [0.5, 0.2, 0.15, 0.15].reduce((a, d, b) => a + tw(f, b * B, b * B + 16, 0, d, b ? io : out), 0);
  const rise = [4, 4.5, 5, 5.5].reduce((a, b) => a + tw(f, b * B, b * B + 14, 0, 1, io), 0) / 4;
  const y1 = -160 + drop * 740, y2 = 2260 - rise * 700;
  const slide = tw(f, 6 * B, 7.4 * B, 0, 1, io) * 210 + f * 0.2;
  const n1 = Math.max(0, Math.ceil((y1 + 340) / step)), n2 = Math.max(0, Math.ceil((2260 - y2) / step));
  return (
    <Fill c={C.white}>
      <Cam {...shake(f, [0, B, 2 * B, 3 * B].map((x) => x + 8), 9, 10)} s={1 + tw(f, 0, 256, 0, 0.04, lin)}>
        {Array.from({length: n1}, (_, k) => <Flat key={k} src="ink-s" ax={2745} ay={238} x={70 - slide} y={y1 - (n1 - k) * step} s={S} flip opacity={0.62} />)}
        <Flat src="ink" ax={2745} ay={238} x={70 - slide} y={y1} s={S} flip />
        {Array.from({length: n2}, (_, k) => <Flat key={k} src="ink-s" ax={-1297} ay={500} x={slide - 190} y={y2 + (n2 - k) * step} s={S} flipY opacity={0.62} />)}
        {rise > 0 ? <Flat src="ink" ax={-1297} ay={500} x={slide - 190} y={y2} s={S} flipY /> : null}
        {['OF RIFLES', '& REPTILES.'].map((t, l) => (
          <Word key={t} text={t} x={90} y={1000 + l * 132} h={92} fill="#D90D10" fx={(i) => { const a = (l ? 3 : 2) * B + i * 3; return {o: f >= a ? 1 : 0, x: tw(f, a, a + 14, -60, 0), sx: tw(f, a, a + 14, 0.2, 1)}; }} />
        ))}
      </Cam>
      {f >= 7 * B ? <Rows f={f - 8 * B} speed={0.8} k={0.72} enter={(r) => 1 - tw(f, 7 * B + r * 1.2, 7 * B + r * 1.2 + 14, 0, 1, io)} /> : null}
    </Fill>
  );
};

export const Standoff: React.FC = () => {
  const f = useCurrentFrame();
  const shots = [4 * B, 6 * B];
  if (f >= 3.75 * B && f < 4 * B) return <Fill c="#000" />;
  const k1 = pulse(f, shots[0], 22) + pulse(f, shots[1], 22);
  const after = f >= shots[0], second = f >= shots[1];
  // open tight on the croc, pull back to the whole poster as the dacoit steps in, then punch in on the second shot
  const back = tw(f, 1.1 * B, 2.6 * B, 0, 1, io);
  const z = second ? 1.5 + (f - shots[1]) * 0.0011 : after ? 0.8 + (f - shots[0]) * 0.0006 : 1.2 - 0.44 * back + tw(f, 2.6 * B, 3.75 * B, 0, 0.03, lin);
  const fx = second ? 800 : after ? Math.min(1500 - 545 / z, 822) : 560 + (Math.min(1500 - 545 / z, 780) - 560) * back;
  const fy = second ? 1015 : after ? 795 : 1010 + (730 - 1010) * back;
  const croc = {x: -k1 * 9, y: tw(f, 2, 50, 1500, 0) - k1 * 4, r: -k1 * 0.8 + Math.sin(f / 15) * 0.25};
  const man = {x: tw(f, 1.25 * B, 2.25 * B, 1300, 0) + k1 * 9, y: k1 * 6 + Math.sin(f / 19) * 1.5};
  const iris = tw(f, 7.3 * B, 8 * B, 0, 2100, inn);
  const inv = shots.some((h) => f - h >= 2 && f - h < 6);
  return (
    <Fill c={C.red}>
      <div style={{position: 'absolute', inset: 0, filter: inv ? 'invert(1) hue-rotate(180deg)' : undefined}}>
        <Cam {...shake(f, shots, 40, 22)} s={1 + k1 * 0.09}>
          <Rows f={f} speed={after ? 1.6 : 0.8} k={0.72} />
          <div style={{position: 'absolute', left: 0, top: 0, zIndex: 50, transformOrigin: '0 0', transform: `translate(${CX}px,${CY}px) scale(${z}) translate(${-fx}px,${-fy}px)`}}>
            {shots.map((h) => f >= h && f < h + 14 ? (
              <div key={h} style={{position: 'absolute', left: 0, top: 0, transformOrigin: '660px 1010px', transform: `scale(${tw(f, h, h + 6, 0.3, 1)}) rotate(${(f - h) * 1.2}deg)`, opacity: tw(f, h + 8, h + 14, 1, 0, lin)}}>
                <Star x={660} y={1010} r={900} seed={`a${h}`} fill={C.hot} n={17} />
                <Star x={660} y={1010} r={600} seed={`b${h}`} fill={C.peach} n={13} />
              </div>
            ) : null)}
            <div style={{position: 'absolute', left: 0, top: 0, transformOrigin: '300px 1900px', transform: `translate(${croc.x}px,${croc.y}px) rotate(${croc.r}deg)`}}><Art src="croc" px={0} py={0} x={0} y={0} k={1} /></div>
            <div style={{position: 'absolute', left: 0, top: 0, transform: `translate(${man.x}px,${man.y}px)`}}><Art src="man" px={0} py={0} x={0} y={0} k={1} /></div>
          </div>
        </Cam>
      </div>
      {iris > 0 ? <div style={{position: 'absolute', zIndex: 60, left: 325 - iris, top: 952 - iris, width: iris * 2, height: iris * 2, borderRadius: '50%', background: C.vermilion}} /> : null}
      {shots.map((h) => <div key={h} style={{position: 'absolute', inset: 0, zIndex: 70}}><Flash f={f} h={h} len={4} /></div>)}
    </Fill>
  );
};

const Turn: React.FC<{deg: number; children: React.ReactNode}> = ({deg, children}) => (
  <div style={{position: 'absolute', left: CX, top: CY, transform: `rotate(${deg}deg)`}}>{children}</div>
);
export const Burst: React.FC = () => {
  const f = useCurrentFrame();
  if (f >= 3.75 * B) return <Fill c="#000" />;
  const i = Math.floor(f / 16), g = f - i * 16, p = out(Math.min(1, g / 16));
  const cuts = [
    () => <Fill c={C.vermilion}><Hero ax={1560 + p * 30} ay={215} x={CX} y={CY} s={3.1} rot={-90} jaw={-9 * p} tint="c" /></Fill>,
    () => <Fill c={C.peach}><Word text="&" x={CX} y={CY + 370} h={740 + p * 50} anchor="c" fill={C.hot} /></Fill>,
    () => <Fill c={C.red}><Art src="man" px={1170} py={1250} x={CX} y={CY} k={2.7 + p * 0.25} /></Fill>,
    () => <Fill c={C.white}><Turn deg={-90}><Flat src="ink" ax={-560 + p * 60} ay={590} x={0} y={0} s={1.55} /></Turn></Fill>,
    () => <Fill c={C.vermilion}><Bird x={CX} y={CY + 60 - p * 60} s={2} r={52} f={f * 1.6} /></Fill>,
    () => <Fill c={C.dark}><Hero ax={330} ay={420} x={CX} y={CY} s={2} rot={-90} lever={-40 * p} /></Fill>,
    () => <Fill c={C.peach}><Art src="croc" px={640} py={1130} x={CX} y={CY} k={1.55 + p * 0.12} /></Fill>,
    () => <Fill c={C.hot}><Turn deg={90}><Word text="DACOITS" x={0} y={330} h={660} anchor="c" stretch={0.55 + 0.03 * p} fill={C.dark} /></Turn></Fill>,
  ];
  return <Fill c={C.dark}><Cam {...shake(g, [0], 16, 8)} s={1.06}>{cuts[i]()}</Cam></Fill>;
};

export const Wall: React.FC = () => {
  const f = useCurrentFrame();
  const settle = tw(f, 0, 3 * B, 0, 1, out);
  const sw = 430, sh = (sw * 4) / 3, bw = 470, bh = (bw * 4) / 3, g = 22;
  const dy = bh / 2 + g + sh / 2, dx = (sw + g) / 2;
  const spots = [[2, -dx, -dy, sw, sh], [4, dx, -dy, sw, sh], [1, 0, 0, bw, bh], [3, -dx, dy, sw, sh], [5, dx, dy, sw, sh]];
  return (
    <Fill c={C.peach} style={{perspective: 1900}}>
      <Cam {...shake(f, [0], 24)} s={tw(f, 3.4 * B, 4 * B, 1, 6, inn)}>
        <div style={{position: 'absolute', inset: 0, transformStyle: 'preserve-3d', transform: `translateZ(${tw(f, 0, 3 * B, 620, 0)}px) rotateX(${(1 - settle) * 30}deg) rotateZ(${(1 - settle) * -10}deg)`}}>
          {spots.map(([n, x, y, w, h], i) => {
            const e = tw(f, i * 4 - 10, i * 4 + 30, 0, 1);
            const bob = hits(f, [2 * B + i * 4, 3 * B + (4 - i) * 4], 16);
            return <Img key={n} src={staticFile(`posters/${n}.webp`)} style={{position: 'absolute', left: CX + x - w / 2, top: CY + y - h / 2, width: w, height: h, transform: `translateX(${(1 - e) * (i % 2 ? 1100 : -1100)}px) rotate(${(1 - e) * (i % 2 ? 20 : -20)}deg) scale(${1 + bob * 0.045})`, boxShadow: `0 ${18 + bob * 26}px ${30 + bob * 30}px rgba(80,20,10,.32)`}} />;
          })}
        </div>
      </Cam>
      <Flash f={f} h={0} />
    </Fill>
  );
};

export const Lockup: React.FC = () => {
  const f = useCurrentFrame();
  const rows = block(['DACOITS OF', 'CHAMBAL'], 900, 1370, 44);
  const scan = tw(f, 4.4 * B, 7 * B, -700, 1900, io);
  const far = tw(f, 0, 34, 1500, 0), a = (-57 * Math.PI) / 180;
  const hero = (tint: 'w' | 'c') => <Hero ax={724} ay={330} x={CX - Math.cos(a) * far} y={670 - Math.sin(a) * far} s={0.3} rot={-57} jaw={chomp(f, [2 * B, 6 * B], 13)} lever={rack(f, [3 * B])} tint={tint} />;
  return (
    <Fill c={C.dark}>
      <Cam {...shake(f, [0, 3 * B + 9], 22)} s={1 + f * 0.00012}>
        {hero('w')}
        <Block rows={rows} fill={C.hot} fx={(i) => { const t = 8 + i * 3; return {o: f >= t ? 1 : 0, y: tw(f, t, t + 18, 150, 0), sy: tw(f, t, t + 20, 2.4, 1)}; }} />
        <div style={{position: 'absolute', inset: 0, clipPath: `polygon(${scan}px 0, ${scan + 230}px 0, ${scan - 150}px ${H}px, ${scan - 380}px ${H}px)`}}>
          <Fill c={C.vermilion} />
          {hero('c')}
          <Block rows={rows} fill={C.cyan} />
        </div>
      </Cam>
      <Flash f={f} h={0} len={10} c={C.hot} />
      <Fill c="#000" style={{opacity: tw(f, 250, 283, 0, 1, lin)}} />
    </Fill>
  );
};
