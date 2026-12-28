import {useCurrentFrame} from 'remotion';
import {B, C, Cam, Fill, Flat, io, out, shake, tw, Word} from '../lib';
import {Rows} from './Quotes';

/** Bars 8-9. Poster 2: each lever throw drops the rifle a notch and it leaves itself behind. */
export const Reptiles: React.FC = () => {
  const f = useCurrentFrame();
  const S = 0.78, step = 13;
  const s = shake(f, [0, B, 2 * B, 3 * B].map((x) => x + 8), 9, 10);
  const drop = [0.5, 0.2, 0.15, 0.15].reduce((a, d, b) => a + tw(f, b * B, b * B + 16, 0, d, b ? io : out), 0);
  const y1 = -130 + drop * 440; // top rifle, muzzle left
  const rise = [4, 4.5, 5, 5.5].reduce((a, b) => a + tw(f, b * B, b * B + 14, 0, 1, io), 0) / 4;
  const y2 = 1500 - rise * 430; // bottom rifle, tail left, upside down
  const slide = tw(f, 6 * B, 7.4 * B, 0, 1, io) * 330 + f * 0.25;
  const n1 = Math.max(0, Math.ceil((y1 + 340) / step)), n2 = Math.max(0, Math.ceil((1500 - y2) / step));
  const flood = (r: number) => 1 - tw(f, 7 * B + r * 3, 7 * B + r * 3 + 14, 0, 1, io);
  return (
    <Fill c={C.white}>
      <Cam {...s} s={1 + tw(f, 0, 256, 0, 0.045, (t) => t)}>
        {Array.from({length: n1}, (_, k) => <Flat key={k} src="ink-s" ax={2745} ay={238} x={110 - slide} y={y1 - (n1 - k) * step} s={S} flip opacity={0.62} />)}
        <Flat src="ink" ax={2745} ay={238} x={110 - slide} y={y1} s={S} flip />
        {Array.from({length: n2}, (_, k) => <Flat key={k} src="ink-s" ax={-1297} ay={500} x={110 + slide - 330} y={y2 + (n2 - k) * step} s={S} flipY opacity={0.62} />)}
        {rise > 0 ? <Flat src="ink" ax={-1297} ay={500} x={110 + slide - 330} y={y2} s={S} flipY /> : null}
        {['OF RIFLES', '& REPTILES.'].map((t, l) => (
          <Word key={t} text={t} x={170} y={572 + l * 124} h={88} fill="#D90D10" fx={(i) => { const a = (l ? 3 : 2) * B + i * 3; return {o: f >= a ? 1 : 0, x: tw(f, a, a + 14, -60, 0), sx: tw(f, a, a + 14, 0.2, 1)}; }} />
        ))}
      </Cam>
      {f >= 7 * B ? <Rows f={f - 8 * B} speed={1} enter={flood} /> : null}
    </Fill>
  );
};
