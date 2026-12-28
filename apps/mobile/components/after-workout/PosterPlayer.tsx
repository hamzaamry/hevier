import { posterSummary } from '@/lib/afterWorkout/summary';
import type { Poster } from '@/types/afterWorkout';
import { Cover } from './Cover';
import { End } from './End';
import { Flames } from './Flames';
import { InTheDark } from './InTheDark';
import { Lead } from './Lead';
import { Records } from './Records';
import { Ribbon } from './Ribbon';
import { Smash } from './Smash';
import { StoryPlayer } from './StoryPlayer';
import { StrongestDay } from './StrongestDay';
import { Tally } from './Tally';
import { Tonnage } from './Tonnage';
import type { PosterData, PosterPlayerProps } from './types';
import { YouVsYou } from './YouVsYou';

// The posters after Save, one at a time.
export function PosterPlayer({ posters, data, onDone }: PosterPlayerProps) {
  return (
    <StoryPlayer
      count={posters.length}
      page={(i) => <PosterView poster={posters[i]} data={data} onDone={onDone} />}
      label={(i) => posterSummary(posters[i], data.unit)}
      readsLast
    />
  );
}

function PosterView({ poster, data, onDone }: { poster: Poster; data: PosterData; onDone: () => void }) {
  switch (poster.key) {
    case 'smash':
      return <Smash poster={poster} {...data} />;
    case 'flames':
      return <Flames poster={poster} {...data} />;
    case 'cover':
      return <Cover poster={poster} {...data} />;
    case 'records':
      return <Records poster={poster} {...data} />;
    case 'youVsYou':
      return <YouVsYou poster={poster} {...data} />;
    case 'ribbon':
      return <Ribbon poster={poster} {...data} />;
    case 'dark':
      return <InTheDark poster={poster} {...data} />;
    case 'tally':
      return <Tally poster={poster} {...data} />;
    case 'tonnage':
      return <Tonnage poster={poster} {...data} />;
    case 'lead':
      return <Lead poster={poster} {...data} />;
    case 'strongestDay':
      return <StrongestDay poster={poster} {...data} />;
    case 'end':
      return <End poster={poster} {...data} onDone={onDone} />;
  }
}
