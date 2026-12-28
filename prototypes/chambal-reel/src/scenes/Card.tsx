import {useCurrentFrame, useVideoConfig} from 'remotion';
import {B, C, Cam, Fill, Flash, Flat, hits, inn, io, Quote, shake, tw, Word} from '../lib';

/** Bars 6-7. Poster 1: the repeat pattern on ratcheting belts, and the red card. Ends bitten shut by white teeth. */
export const Card: React.FC = () => {
  const f = useCurrentFrame();
  const beats = [0, 1, 2, 3, 4, 5, 6, 7].map((b) => b * B);
  const s = shake(f, [0, B, 4 * B], 20);
  const adv = beats.reduce((a, b) => a + tw(f, b, b + 22, 0, 1), 0);
  const S = 0.47, L = 4330 * S, P = 318;
  const cardIn = tw(f, B - 8, B + 8, 0, 1, io), grow = tw(f, B - 8, B + 14, 0, 1, io);
  const W = 720, H = 906;
  const cx = 960, k = 1 + 0.014 * hits(f, beats.slice(2), 12);
  const tilt = tw(f, 0, 256, -5, -2.5, (t) => t);
  const bite = tw(f, 7 * B + 8, 8 * B - 2, 0, 1, inn);
  const lines = [0, 1, 2, 3];
  return (
    <Fill c={C.dark}>
      <Cam {...s}>
        <Cam r={tilt} s={1.12 + tw(f, 0, 30, 0.5, 0)}>
          {[0, 1, 2, 3].map((r) => {
            const dir = r % 2 ? -1 : 1;
            const x0 = (((dir * adv * 230 + dir * f * 0.8 + r * 830) % L) + L) % L;
            return [-1, 0, 1].map((i) => <Flat key={`${r}${i}`} src="hero-s" ax={1000} ay={250} x={x0 + i * L} y={-24 + r * P} s={S} flip={dir < 0} />);
          })}
        </Cam>
        {cardIn > 0 ? (
          <div style={{position: 'absolute', left: cx - W / 2, top: 540 - H / 2, width: W, height: H, background: C.blood, transform: `scale(${k}) rotate(${(1 - grow) * -14}deg)`, clipPath: `inset(${(1 - cardIn) * 50}% 0 ${(1 - cardIn) * 50}% 0)`}}>
            {lines.map((i) => [0, 1, 2].map((p) => {
              const a = 2 * B + i * 16 + p * 5;
              return <Quote key={`${i}${p}`} i={i} part={p} x={56} y={92 + i * 37} k={1.16} fill={C.peach} rel p={tw(f, a, a + 14, 0, 1, io)} />;
            }))}
            <Word text="DACOITS OF" x={W - 42} y={H - 138} h={67} anchor="r" fill={C.peach} fx={(i) => ({o: f > 2 * B + i * 4 ? 1 : 0, y: tw(f, 2 * B + i * 4, 2 * B + 16 + i * 4, 90, 0)})} />
            <Word text="CHAMBAL" x={W - 42} y={H - 46} h={67} anchor="r" fill={C.peach} fx={(i) => ({o: f > 3 * B + i * 4 ? 1 : 0, y: tw(f, 3 * B + i * 4, 3 * B + 16 + i * 4, 90, 0)})} />
          </div>
        ) : null}
      </Cam>
      <Teeth p={bite} fill={C.white} />
      <Flash f={f} h={0} c={C.hot} />
    </Fill>
  );
};

/** Two rows of teeth closing. p 0 open, 1 shut. */
export const Teeth: React.FC<{p: number; fill: string}> = ({p, fill}) => {
  if (p <= 0) return null;
  const {width: FW, height: FH} = useVideoConfig();
  const n = FW > FH ? 11 : 7, w = FW / n, t = 190;
  const row = (o: number, len: number[]) => Array.from({length: n + 1}, (_, i) => `${(i - o) * w},0 ${(i - o + 0.5) * w},${t * len[i % len.length]} ${(i - o + 1) * w},0`).join(' ');
  const y = (FH / 2 + t) * p;
  return (
    <svg width={FW} height={FH} style={{position: 'absolute', inset: 0}}>
      <g transform={`translate(0,${y - t})`}><rect x={0} y={-FH} width={FW} height={FH + 1} fill={fill} /><polygon points={row(0, [1, 0.72, 0.9])} fill={fill} /></g>
      <g transform={`translate(0,${FH - y + t}) scale(1,-1)`}><rect x={0} y={-FH} width={FW} height={FH + 1} fill={fill} /><polygon points={row(0.5, [0.85, 1, 0.7])} fill={fill} /></g>
    </svg>
  );
};
