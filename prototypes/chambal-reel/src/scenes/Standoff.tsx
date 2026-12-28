import {Img, staticFile, useCurrentFrame} from 'remotion';
import {B, C, Cam, Fill, Flash, inn, io, lin, pulse, shake, Star, tw} from '../lib';
import {Rows} from './Quotes';

/** Bars 10-11. Poster 3: the stand-off, then two shots. Everything is in poster pixels. */
export const Standoff: React.FC = () => {
  const f = useCurrentFrame();
  const shots = [4 * B, 6 * B];
  if (f >= 3.75 * B && f < 4 * B) return <Fill c="#000" />;
  const s = shake(f, shots, 46, 22);
  const k1 = pulse(f, shots[0], 22) + pulse(f, shots[1], 22);
  const after = f >= shots[0], second = f >= shots[1];
  // camera: focus point in poster px and its scale. Right edge of the art (x=1500) never comes inside the frame.
  const z = after ? (second ? 2.15 : 1.34) + (f - (second ? shots[1] : shots[0])) * 0.0011 : 1.29 + tw(f, 0, 3.75 * B, 0, 0.17, lin);
  const fx = second ? 800 : Math.min(1500 - 962 / z, after ? 760 : 790);
  const fy = second ? 1015 : after ? 1085 : 1085 + tw(f, 0, 3.75 * B, 60, 0, lin);
  const croc = {x: tw(f, 0, 70, -60, 0) - k1 * 9, y: tw(f, 2, 64, 1250, 0) - k1 * 4, r: -k1 * 0.8 + Math.sin(f / 15) * 0.35};
  const man = {x: tw(f, 1.25 * B, 2.25 * B, 1100, 0) + k1 * 9, y: k1 * 6 + Math.sin(f / 19) * 1.5};
  const at3 = (src: string, ox: number, oy: number, st: React.CSSProperties) => (
    <Img src={staticFile(src)} style={{position: 'absolute', maxWidth: 'none', left: 0, top: 0, ...st, transform: `translate(${ox}px,${oy}px) ${st.transform ?? ''} scale(${1 / 1.5})`, transformOrigin: '0 0'}} />
  );
  const iris = tw(f, 7.3 * B, 8 * B, 0, 1750, inn);
  const inv = after && ((f - shots[0] >= 2 && f - shots[0] < 6) || (f - shots[1] >= 2 && f - shots[1] < 6));
  return (
    <Fill c={C.red}>
      <div style={{position: 'absolute', inset: 0, filter: inv ? 'invert(1) hue-rotate(180deg)' : undefined}}>
        <Cam {...s} s={1 + k1 * 0.09}>
          <Rows f={f} speed={after ? 2.2 : 1} />
          <div style={{position: 'absolute', left: 0, top: 0, zIndex: 50, transformOrigin: '0 0', transform: `translate(960px,540px) scale(${z}) translate(${-fx}px,${-fy}px)`}}>
            {shots.map((h) => f >= h && f < h + 14 ? (
              <div key={h} style={{position: 'absolute', left: 0, top: 0, transformOrigin: '660px 1010px', transform: `scale(${tw(f, h, h + 6, 0.3, 1)}) rotate(${(f - h) * 1.2}deg)`, opacity: tw(f, h + 8, h + 14, 1, 0, lin)}}>
                <Star x={660} y={1010} r={620} seed={`a${h}`} fill={C.hot} n={17} />
                <Star x={660} y={1010} r={430} seed={`b${h}`} fill={C.peach} n={13} />
              </div>
            ) : null)}
            <div style={{position: 'absolute', left: 0, top: 0, transformOrigin: '300px 1900px', transform: `translate(${croc.x}px,${croc.y}px) rotate(${croc.r}deg)`}}>{at3('croc.png', 60, 610, {})}</div>
            <div style={{position: 'absolute', left: 0, top: 0, transform: `translate(${man.x}px,${man.y}px)`}}>{at3('man.png', 420, 840, {})}</div>
          </div>
        </Cam>
      </div>
      {iris > 0 ? <div style={{position: 'absolute', zIndex: 60, left: 652 - iris, top: 529 - iris, width: iris * 2, height: iris * 2, borderRadius: '50%', background: C.vermilion}} /> : null}
      {shots.map((h) => <div key={h} style={{position: 'absolute', inset: 0, zIndex: 70}}><Flash f={f} h={h} len={4} /></div>)}
    </Fill>
  );
};
