import {AbsoluteFill, Audio, Img, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {at, DURATION} from './lib';
import {Criminals, Nightmares, Protectors, Rebels} from './scenes/Quotes';
import {Dacoits} from './scenes/Dacoits';
import {Card} from './scenes/Card';
import {Reptiles} from './scenes/Reptiles';
import {Standoff} from './scenes/Standoff';
import {Vultures} from './scenes/Vultures';
import {Burst, Lockup, Wall} from './scenes/Finale';

const cuts: [number, React.FC][] = [
  [0, Criminals], [1, Nightmares], [2, Protectors], [3, Rebels],
  [4, Dacoits], [6, Card], [8, Reptiles], [10, Standoff], [12, Vultures],
  [14, Burst], [15, Wall], [16, Lockup],
];

/** Printed-paper tooth over everything, stepped at 12fps like hand-pulled frames. */
const Grain = () => {
  const n = Math.floor(useCurrentFrame() / 5);
  return <Img src={staticFile(`grain${n % 4}.png`)} style={{position: 'absolute', width: 1920, height: 1080, mixBlendMode: 'overlay', opacity: 0.13, transform: `scale(${n % 2 ? -1 : 1},${n % 3 ? 1 : -1})`}} />;
};

export const Reel: React.FC = () => (
  <AbsoluteFill style={{background: '#000'}}>
    {cuts.map(([bar, S], i) => (
      <Sequence key={bar} from={at(bar)} durationInFrames={(i + 1 < cuts.length ? at(cuts[i + 1][0]) : DURATION) - at(bar)}><S /></Sequence>
    ))}
    <Grain />
    <Audio src={staticFile('score.wav')} />
  </AbsoluteFill>
);
