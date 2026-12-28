import {Img, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {B, C, Cam, Fill, Flash, hits, inn, shake, tw, Word} from '../lib';

/** The poster's vulture, flapping: the wing is hinged along the body and folded about that line. 825x500. */
export const Bird: React.FC<{x: number; y: number; s: number; r?: number; f: number; flip?: boolean; o?: number}> = ({x, y, s, r = 0, f, flip, o}) => {
  const w = 0.62 + 0.42 * Math.cos((f / 26) * Math.PI * 2);
  const img = {position: 'absolute' as const, left: 0, top: 0, maxWidth: 'none'};
  // hinge runs from the neck (150,150) to the tail root (620,235)
  const tilt = 10.2;
  return (
    <div style={{position: 'absolute', left: x, top: y, width: 0, height: 0, opacity: o, transform: `rotate(${r}deg) scale(${flip ? -s : s},${s})`}}>
      <div style={{position: 'absolute', left: -412, top: -200, width: 825, height: 500, transform: `translateY(${(w - 0.6) * -26}px)`}}>
        <Img src={staticFile('vulture.png')} style={{...img, transformOrigin: '150px 150px', transform: `rotate(${tilt}deg) scaleY(${w}) rotate(${-tilt}deg)`, clipPath: 'polygon(100px 154px, 152px 128px, 640px 214px, 640px 300px, 560px 300px, 360px 500px, 90px 500px)'}} />
        <Img src={staticFile('vulture.png')} style={{...img, clipPath: 'polygon(0 0, 825px 0, 825px 340px, 560px 300px, 560px 246px, 420px 190px, 158px 142px, 158px 180px, 0 180px)'}} />
      </div>
    </div>
  );
};

/** Bars 12-13. Poster 5 as a vortex. */
export const Vultures = () => {
  const f = useCurrentFrame();
  const {width: W, height: H} = useVideoConfig();
  const tall = H > W, cx = W / 2, cy = H / 2, O = tall ? 560 : 640, clear = tall ? 270 : 330;
  const beats = [0, 1, 2, 3, 4, 5, 6, 7].map((b) => b * B);
  const s = shake(f, [0, 4 * B], 20);
  const step = beats.reduce((a, b) => a + tw(f, b, b + 24, 0, 1), 0); // the wheel ratchets round on the beat
  const fly = tw(f, 4 * B, 8 * B, 0, 1, (t) => t * t * 0.55 + t * 0.45); // then we fall through it
  const rings = tall ? [
    {n: 20, r: 900, d: 1}, {n: 16, r: 725, d: -1}, {n: 13, r: 560, d: 1}, {n: 9, r: 415, d: -1}, {n: 6, r: 285, d: 1},
  ] : [
    {n: 13, r: 640, d: 1}, {n: 9, r: 475, d: -1}, {n: 6, r: 322, d: 1},
  ];
  const all = [...rings.map((q, i) => ({...q, z: i})), ...[0, 1, 2, 3, 4, 5].map((i) => ({n: 11, r: 600, d: i % 2 ? 1 : -1, z: rings.length + i}))];
  return (
    <Fill c={C.vermilion}>
      <Cam {...s}>
        {all.slice().reverse().map((q) => {
          const deep = q.z >= rings.length;
          const zoom = Math.pow(2, fly * 6.2 - (deep ? (q.z - rings.length + 1) * 1.05 + 0.6 : 0));
          const k = zoom;
          if ((deep && f < 4 * B) || k < 0.04 || q.r * k > 2900) return null;
          const e = deep ? tw(f, 4 * B, 4 * B + 20, 0, 1) : tw(f, q.z * 5, q.z * 5 + 34, 0, 1);
          const ang = q.d * (step * 15 + (1 - e) * 140);
          return Array.from({length: q.n}, (_, i) => {
            const a = ((i / q.n) * 360 + ang) * (Math.PI / 180);
            const R = q.r * k * (2.6 - 1.6 * e);
            const x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R;
            if (x < -500 || x > W + 500 || y < -500 || y > H + 500) return null;
            // far-off birds stay clear of the title until it has gone
            const seen = deep ? Math.max(tw(f, 6.7 * B, 7.1 * B, 0, 1), Math.min(1, Math.max(0, (R - clear) / 90))) : 1;
            if (!seen) return null;
            return <Bird key={`${q.z}-${i}`} o={seen} x={x} y={y} s={(tall ? 0.31 : 0.36) * k * (deep ? 1 : 0.62 + (q.r / O) * 0.4)} r={(a * 180) / Math.PI + 90} flip={q.d > 0} f={f + i * 5 + q.z * 9} />;
          });
        })}
        {['DACOITS OF', 'CHAMBAL'].map((t, l) => (
          <Word key={t} text={t} x={cx} y={cy + (tall ? (l ? 68 : -12) : l ? 94 : -22)} h={tall ? 53 : 82} anchor="c" fill={C.peach} style={{transformOrigin: `${cx}px ${cy}px`, transform: `scale(${1 + 0.05 * hits(f, beats, 12) + tw(f, 6.6 * B, 8 * B, 0, 9, inn)})`}}
            fx={(i) => ({o: f > B + (l * 5 + i) * 2 ? 1 : 0, y: tw(f, B + (l * 5 + i) * 2, B + 14 + (l * 5 + i) * 2, 60, 0), sy: tw(f, B + (l * 5 + i) * 2, B + 14 + (l * 5 + i) * 2, 0.1, 1)})} />
        ))}
      </Cam>
      <Flash f={f} h={0} c={C.peach} />
    </Fill>
  );
};
