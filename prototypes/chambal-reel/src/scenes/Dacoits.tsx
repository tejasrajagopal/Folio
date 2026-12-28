import {useCurrentFrame} from 'remotion';
import {B, C, Cam, chomp, Fill, Flash, Hero, inn, io, lin, rack, RING, shake, tw, Word, widthOf} from '../lib';

/** Bars 4-5. Poster 4: two croc-rifles crossing, scanned by red bars that turn the ink cyan. Ends down the trigger ring. */
export const Dacoits: React.FC<{word?: {x: number; w: number; stretch: number}}> = ({word = {x: 960, w: 1760, stretch: 1.42}}) => {
  const f = useCurrentFrame();
  const S = 0.86;
  const racks = [4 * B, 6 * B], bites = [5.5 * B, 6.5 * B];
  const s = shake(f, [0, ...racks.map((r) => r + 9), ...bites], 24);
  const yA = 250, yB = 610; // barrel centre lines
  const drift = f * 0.9;
  const axA = 960 + tw(f, 0, 30, -3600, 0), axB = 960 + tw(f, 4, 38, 3600, 0);
  const jaw = chomp(f, bites, 14), lev = rack(f, racks);
  const pair = (tint: 'w' | 'c') => (
    <>
      <Hero ax={1000} ay={238} x={axA - 60 + drift * 0.55} y={yA} s={S} jaw={jaw} lever={lev} tint={tint} />
      <Hero ax={1000} ay={238} x={axB + 90 - drift * 0.55} y={yB} s={S} flip jaw={jaw} lever={lev} tint={tint} />
    </>
  );
  const bh = 132 * S;
  const move = (a: number, b: number, c: number) => a + tw(f, 5 * B, 5 * B + 18, 0, b - a, io) + tw(f, 6 * B, 6 * B + 18, 0, c - b, io);
  const bars = [
    {y: move(yA, yA + 120, yA), at: B - 6, l: true},
    {y: move(yB, yB - 150, yB), at: 2 * B - 6, l: false},
    {y: move(yA + 232 * S * 1.02, yB + 150, (yA + yB) / 2 + 18), at: 3 * B - 6, l: true},
  ].map((b) => ({...b, w: tw(f, b.at, b.at + 14, 0, 100, io)}));
  // the exit: push through the trigger ring of the lower rifle
  const z = tw(f, 7 * B, 8 * B, 0, 1, inn);
  const rx = axB + 90 - drift * 0.55 - (RING[0] - 1000) * S, ry = yB + (RING[1] - 238) * S;
  const zoom = Math.pow(26, z);
  const hd = (word.w / widthOf('DACOITS', 100)) * 100;
  const {stretch} = word;
  return (
    <Fill c={C.dark}>
      <Cam {...s} s={1.035}>
        <div style={{position: 'absolute', inset: 0, transformOrigin: `${rx}px ${ry}px`, transform: `translate(${(960 - rx) * Math.min(1, z * 1.6)}px,${(540 - ry) * Math.min(1, z * 1.6)}px) scale(${zoom}) rotate(${z * 24}deg)`}}>
          {pair('w')}
          {bars.map((b, i) => b.w > 0 ? (
            <div key={i} style={{position: 'absolute', inset: 0, clipPath: `polygon(${b.l ? 0 : 100 - b.w}% ${b.y - bh / 2}px, ${b.l ? b.w : 100}% ${b.y - bh / 2}px, ${b.l ? b.w : 100}% ${b.y + bh / 2}px, ${b.l ? 0 : 100 - b.w}% ${b.y + bh / 2}px)`}}>
              <Fill c={C.vermilion} />
              {pair('c')}
            </div>
          ) : null)}
          <Word text="DACOITS" x={word.x} y={1016} h={hd / stretch} stretch={stretch} anchor="c" fill={C.hot}
            fx={(i) => { const a = 2 * B + i * 8; return {o: f >= a ? 1 : 0, y: tw(f, a, a + 12, 220, 0), sy: tw(f, a, a + 14, 2.4, 1)}; }} />
        </div>
      </Cam>
      {z > 0.35 ? <Fill c={C.dark} style={{opacity: tw(f, 7.7 * B, 7.95 * B, 0, 1, lin)}} /> : null}
      <Flash f={f} h={0} len={9} />
    </Fill>
  );
};
