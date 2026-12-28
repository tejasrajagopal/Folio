import {Composition} from 'remotion';
import {Reel} from './Reel';
import {DURATION, FPS} from './lib';

export const Root = () => (
  <>
    <Composition id="Chambal" component={Reel} durationInFrames={DURATION} fps={FPS} width={1920} height={1080} />
    <Composition id="ChambalVertical" component={Reel} durationInFrames={DURATION} fps={FPS} width={1080} height={1920} />
  </>
);
