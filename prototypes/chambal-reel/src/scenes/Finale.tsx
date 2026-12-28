import {Img, staticFile, useCurrentFrame} from 'remotion';
import {B, C, Cam, chomp, Fill, Flash, Flat, Hero, hits, inn, io, lin, out, rack, shake, tw, Word, widthOf} from '../lib';
import {Bird} from './Vultures';

/** Bar 14. Eight half-beat cuts, one flat colour each. */
export const Burst: React.FC = () => {
  const f = useCurrentFrame();
  if (f >= 3.75 * B) return <Fill c="#000" />;
  const i = Math.floor(f / 16), g = f - i * 16;
  const p = out(Math.min(1, g / 16));
  const s = shake(g, [0], 16, 8);
  const man = (px: number, py: number, k: number) => <Img src={staticFile('man.png')} style={{position: 'absolute', left: 0, top: 0, maxWidth: 'none', transformOrigin: '0 0', transform: `translate(960px,540px) scale(${k / 1.5}) translate(${-(px - 420) * 1.5}px,${-(py - 840) * 1.5}px)`}} />;
  const croc = (px: number, py: number, k: number) => <Img src={staticFile('croc.png')} style={{position: 'absolute', left: 0, top: 0, maxWidth: 'none', transformOrigin: '0 0', transform: `translate(960px,540px) scale(${k / 1.5}) translate(${-(px - 60) * 1.5}px,${-(py - 610) * 1.5}px)`}} />;
  const cuts = [
    () => <Fill c={C.vermilion}><Hero ax={1500 + p * 30} ay={190} x={960} y={540} s={3} jaw={-9 * p} tint="c" /></Fill>,
    () => <Fill c={C.peach}><Word text="&" x={960} y={960} h={840 + p * 60} anchor="c" fill={C.hot} /></Fill>,
    () => <Fill c={C.red}>{man(1125, 1215, 2.9 + p * 0.25)}</Fill>,
    () => <Fill c={C.white}><Flat src="ink" ax={-700 + p * 80} ay={740} x={960} y={560} s={1.5} /></Fill>,
    () => <Fill c={C.vermilion}><Bird x={1000 - p * 60} y={540} s={2.1} f={f * 1.6} /></Fill>,
    () => <Fill c={C.dark}><Hero ax={330} ay={420} x={960} y={540} s={1.9} lever={-40 * p} /></Fill>,
    () => <Fill c={C.peach}>{croc(720, 800, 2 + p * 0.2)}</Fill>,
    () => <Fill c={C.hot}><Word text="DACOITS" x={960} y={880} h={680} anchor="c" stretch={0.62 + 0.03 * p} fill={C.dark} /></Fill>,
  ];
  return <Fill c={C.dark}><Cam {...s} s={1.045}>{cuts[i]()}</Cam></Fill>;
};

/** Bar 15. The five posters, whole. */
export const Wall: React.FC = () => {
  const f = useCurrentFrame();
  const s = shake(f, [0], 24);
  const w = 354, h = 472, gap = 14, order = [2, 4, 1, 3, 5];
  const settle = tw(f, 0, 3 * B, 0, 1, out);
  return (
    <Fill c={C.peach} style={{perspective: 1700}}>
      <Cam {...s} s={tw(f, 3.4 * B, 4 * B, 1, 7, inn)}>
        <div style={{position: 'absolute', inset: 0, transformStyle: 'preserve-3d', transform: `translateZ(${tw(f, 0, 3 * B, 760, 0)}px) rotateY(${(1 - settle) * -38}deg) rotateZ(${(1 - settle) * -9}deg) translateX(${(1 - settle) * 420 - f * 0.12}px)`}}>
          {order.map((n, i) => {
            const e = tw(f, i * 4 - 10, i * 4 + 30, 0, 1);
            const x = 960 + (i - 2) * (w + gap) - w / 2;
            const bob = hits(f, [2 * B + i * 4, 3 * B + (4 - i) * 4], 16);
            return <Img key={n} src={staticFile(`posters/${n}.webp`)} style={{position: 'absolute', left: x, top: 540 - h / 2, width: w, height: h, transform: `translateY(${(1 - e) * (i % 2 ? -900 : 900) - bob * 26}px) rotate(${(1 - e) * (i % 2 ? 20 : -20)}deg)`, boxShadow: `0 ${18 + bob * 26}px ${30 + bob * 30}px rgba(80,20,10,.32)`}} />;
          })}
        </div>
      </Cam>
      <Flash f={f} h={0} />
    </Fill>
  );
};

/** Bar 16 to the end. Lock-up. */
export const Lockup: React.FC = () => {
  const f = useCurrentFrame();
  const s = shake(f, [0, 3 * B + 9], 22);
  const S = 0.415, T = 'DACOITS OF CHAMBAL';
  const h = (1700 / widthOf(T, 100)) * 100;
  const y = 440, x = 960, mid = 724;
  const scan = tw(f, 4.4 * B, 7 * B, -300, 3000, io);
  const hero = (tint: 'w' | 'c') => <Hero ax={mid} ay={238} x={x + tw(f, 0, 34, -2600, 0)} y={y} s={S} jaw={chomp(f, [2 * B, 6 * B], 13)} lever={rack(f, [3 * B])} tint={tint} />;
  return (
    <Fill c={C.dark}>
      <Cam {...s} s={1 + f * 0.00012}>
        {hero('w')}
        <Word text={T} x={960} y={862} h={h} anchor="c" fill={C.hot} fx={(i) => { const a = 8 + i * 3; return {o: f >= a ? 1 : 0, y: tw(f, a, a + 18, 150, 0), sy: tw(f, a, a + 20, 2.6, 1)}; }} />
        <div style={{position: 'absolute', inset: 0, clipPath: `polygon(${scan - 260}px 0, ${scan}px 0, ${scan - 200}px 1080px, ${scan - 460}px 1080px)`}}>
          <Fill c={C.vermilion} />
          {hero('c')}
          <Word text={T} x={960} y={862} h={h} anchor="c" fill={C.cyan} />
        </div>
      </Cam>
      <Flash f={f} h={0} len={10} c={C.hot} />
      <Fill c="#000" style={{opacity: tw(f, 250, 283, 0, 1, lin)}} />
    </Fill>
  );
};
