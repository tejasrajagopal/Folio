// Poster n drawn in code (frame = n - 1), at full size. tools/check.py compares it with the original.
import {useEffect, useRef, useState} from 'react';
import {continueRender, delayRender, staticFile, useCurrentFrame} from 'remotion';
import {Art, loadArt, p1, p2, p3, p4, p5} from './posters';

export const Check: React.FC = () => {
  const f = useCurrentFrame(), ref = useRef<HTMLCanvasElement>(null);
  const [h] = useState(() => delayRender('art'));
  useEffect(() => {
    loadArt(staticFile).then((a: Art) => { [p1, p2, p3, p4, p5][f](ref.current!.getContext('2d')!, a); continueRender(h); });
  }, [f, h]);
  return <canvas ref={ref} width={1500} height={2000} />;
};
