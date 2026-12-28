import {Img, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {B, C, Cam, chomp, Fill, Flash, Hero, hits, io, lin, Quote, shake, tw, Word, widthOf} from '../lib';
import {Bird} from './Vultures';

const fit = (t: string, w: number) => (w / widthOf(t, 100)) * 100;
/** The set-up line, on a card like the one in poster 1. */
const Setup: React.FC<{i: number; f: number; card: string; fill?: string}> = ({i, f, card, fill = C.peach}) => {
  const k = 3.6, x = 96, y = 736;
  return (
    <>
      <div style={{position: 'absolute', left: x, top: y, width: 1010 * tw(f, 0, 12, i ? 0 : 0.3, 1), height: 262, background: card}} />
      <Quote i={i} part={0} x={x + 50} y={y + 108} k={k} fill={fill} p={tw(f, 4, 24, 0, 1, io)} />
      <Quote i={i} part={1} x={x + 50} y={y + 108 + 32 * k} k={k} fill={fill} p={tw(f, B, B + 14, 0, 1, io)} />
    </>
  );
};

/** Bar 0. The barrel, the line, the redaction bar. */
export const Criminals = () => {
  const f = useCurrentFrame();
  const H = 2 * B;
  const s = shake(f, [H], 26);
  if (f < H) {
    const cam = tw(f, 0, H, 2560, 1700, io);
    return (
      <Fill c={C.dark}>
        <Hero ax={cam} ay={238} x={960} y={330} s={2.5 + 0.25 * tw(f, 0, H, 0, 1, lin)} lever={0} />
        <Setup i={0} f={f} card={C.blood} />
      </Fill>
    );
  }
  const h = fit('CRIMINALS', 1700);
  const g = f - H;
  return (
    <Fill c={C.blood}>
      <Cam {...s} s={1 + g * 0.0006}>
        <Word text="CRIMINALS" x={960} y={540 + h / 2} h={h} fill={C.peach} anchor="c" fx={(i) => ({y: tw(g, i * 1.2, 12 + i * 1.2, 160, 0), sy: tw(g, i * 1.2, 12 + i * 1.2, 1.9, 1)})} />
        {/* the government's version: struck out, then not */}
        {[0, 1, 2].map((k) => {
          const y = 540 - h / 2 - 14 + (k * (h + 28)) / 3;
          const a = 14 + k * 5;
          const l = tw(g, a + 12, a + 26, 0, 1, io), r = tw(g, a, a + 10, 0, 1, io);
          return <div key={k} style={{position: 'absolute', left: 90 + 1740 * l, width: Math.max(0, 1740 * (r - l)), top: y, height: (h + 28) / 3 + 1, background: C.ink}} />;
        })}
      </Cam>
      <Flash f={f} h={H} />
    </Fill>
  );
};

/** Bar 1. The eye, then the jaws bite the word in half. */
export const Nightmares = () => {
  const f = useCurrentFrame();
  const H = 2 * B, bites = [2.5 * B, 3 * B, 3.5 * B];
  const s = shake(f, [H, ...bites], 30);
  if (f < H) {
    return (
      <Fill c={C.dark}>
        <Hero ax={1500} ay={190} x={1180 - f * 0.8} y={400} s={3.1 + f * 0.006} jaw={-1.4 * Math.abs(Math.sin(f / 7))} />
        <Setup i={1} f={f} card={C.blood} />
      </Fill>
    );
  }
  const h = fit('NIGHTMARES', 1640);
  const n = bites.filter((b) => f >= b).length;
  const split = n * 13 + hits(f, bites, 8) * 26;
  const y = 330 + h / 2;
  const half = (top: boolean) => (
    <Fill style={{clipPath: `polygon(0 ${top ? 0 : 334}px, 100% ${top ? 0 : 326}px, 100% ${top ? 326 : 1080}px, 0 ${top ? 334 : 1080}px)`, transform: `translate(${top ? -split * 0.8 : split * 0.8}px, ${top ? -split * 0.45 : split * 0.45}px)`}}>
      <Word text="NIGHTMARES" x={960} y={y} h={h} fill={C.hot} anchor="c" fx={(i) => ({o: f >= H + i * 1.2 ? 1 : 0, y: tw(f, H + i * 1.2, H + 10 + i * 1.2, -90, 0)})} />
    </Fill>
  );
  return (
    <Fill c={C.dark}>
      <Cam {...s}>
        {half(true)}
        {half(false)}
        <Hero ax={1500} ay={240} x={960 + tw(f, H, H + 20, -900, 0)} y={800} s={1.65} jaw={chomp(f, bites, 17)} />
      </Cam>
      <Flash f={f} h={H} c={C.hot} />
    </Fill>
  );
};

/** Bar 2. The dacoit, standing in front of the word. */
export const Protectors = () => {
  const f = useCurrentFrame();
  const H = 2 * B;
  const s = shake(f, [H], 26);
  const man = (px: number, py: number, x: number, y: number, k: number) => (
    <Img src={staticFile('man.png')} style={{position: 'absolute', left: 0, top: 0, maxWidth: 'none', transformOrigin: '0 0', transform: `translate(${x}px,${y}px) scale(${k / 1.5}) translate(${-(px - 420) * 1.5}px,${-(py - 840) * 1.5}px)`}} />
  );
  if (f < H) {
    return (
      <Fill c={C.red}>
        <Rows f={f} speed={1.6} k={1.7} />
        {man(1180, 1235, 1290 - f * 0.7, 480, 2.35 + f * 0.004)}
        <Setup i={2} f={f} card={C.dark} />
      </Fill>
    );
  }
  const g = f - H, h = fit('PROTECTORS', 1760);
  return (
    <Fill c={C.vermilion}>
      <Cam {...s}>
        {[5, 4, 3, 2, 1, 0].map((k) => {
          const d = tw(g, 6, 40, 0, 1) * k * 128;
          return [-1, 1].map((q) => k === 0 && q === 1 ? null : (
            <Word key={`${k}${q}`} text="PROTECTORS" x={960} y={370 + h / 2 + q * d * (h / 170)} h={h} anchor="c" fill={k ? 'none' : C.white} stroke={k ? C.peach : undefined} sw={k ? 2.5 : 0}
              style={{opacity: k ? 0.75 - k * 0.1 : 1}} fx={k ? undefined : (i) => ({sy: tw(g, Math.abs(i - 4.5), 12 + Math.abs(i - 4.5), 2.6, 1)})} />
          ));
        })}
        {man(960, 1420, 1240 + tw(g, 0, 22, 800, 0), 930 - g * 0.3, 1.3 + g * 0.0012)}
      </Cam>
      <Flash f={f} h={H} />
    </Fill>
  );
};

/** Bar 3. The birds gather, then the word multiplies. */
export const Rebels = () => {
  const f = useCurrentFrame();
  const H = 2 * B;
  const s = shake(f, [H], 30);
  if (f >= 3.75 * B) return <Fill c="#000" />; // the breath before the drop
  if (f < H) {
    return (
      <Fill c={C.vermilion}>
        {Array.from({length: 9}, (_, i) => {
          const a = (i / 9) * Math.PI * 2 - f * 0.02;
          return <Bird key={i} x={1300 + Math.cos(a) * (520 - f)} y={430 + Math.sin(a) * (400 - f)} s={0.5} r={(a * 180) / Math.PI + 90} f={f + i * 7} />;
        })}
        <Setup i={3} f={f} card={C.dark} />
      </Fill>
    );
  }
  const g = f - H, h = fit('REBELS', 1500);
  const n = Math.floor(tw(g, 12, 46, 0, 26, io));
  return (
    <Fill c={C.white}>
      <Cam {...s} s={1 + g * 0.0009}>
        {Array.from({length: n}, (_, k) => n - k).map((k) => (
          <Word key={k} text="REBELS" x={960} y={900 - k * 25} h={h} anchor="c" stretch={1.18} fill={C.white} stroke={C.ink} sw={2.2} />
        ))}
        <Word text="REBELS" x={960} y={900} h={h} anchor="c" stretch={1.18} fill={C.hot} fx={(i) => ({y: tw(g, i * 2, 10 + i * 2, -420, 0, io), o: g >= i * 2 ? 1 : 0})} />
      </Cam>
      
    </Fill>
  );
};

/** The embossed CHAMBAL wall from poster 3, rows sliding against each other. */
export const Rows: React.FC<{f: number; speed?: number; k?: number; enter?: (row: number) => number}> = ({f, speed = 1, k = 1.36, enter}) => {
  const {width: W, height: H} = useVideoConfig();
  const w = 1500 * k, p = 215 * k, n = Math.ceil(H / p) + 1;
  return (
    <div style={{position: 'absolute', inset: 0, isolation: 'isolate', zIndex: 0}}>
      {Array.from({length: n}, (_, r) => {
        const dir = r % 2 ? 1 : -1;
        const x = (((dir * f * speed + r * 260) % w) + w) % w;
        return (
          <div key={r} style={{position: 'absolute', left: 0, top: r * p - 30, width: W, height: 228 * k, zIndex: n - r, overflow: 'hidden', transform: `translateX(${(enter?.(r) ?? 0) * W * dir}px)`}}>
            {[-1, 0, 1].map((i) => <Img key={i} src={staticFile('emboss.png')} style={{position: 'absolute', maxWidth: 'none', left: x + i * w - 1, top: 0, width: w + 2, height: 228 * k}} />)}
          </div>
        );
      })}
    </div>
  );
};
