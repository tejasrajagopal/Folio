import {Composition} from 'remotion';
import {Reel} from './Reel';
import {Check} from './live/Check';
import {Film} from './live/Film';
import {DURATION, FPS} from './lib';

export const Root = () => (
  <>
    <Composition id="Chambal" component={Reel} durationInFrames={DURATION} fps={FPS} width={1920} height={1080} />
    <Composition id="ChambalVertical" component={Film} durationInFrames={DURATION} fps={FPS} width={1080} height={1920} />
    <Composition id="Check" component={Check} durationInFrames={5} fps={FPS} width={1500} height={2000} />
  </>
);
