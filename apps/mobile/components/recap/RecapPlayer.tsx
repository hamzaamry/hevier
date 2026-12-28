import { StoryPlayer } from '@/components/after-workout/StoryPlayer';
import { RECAP_MOTION } from '@/constants/motion';
import { pageSummary } from '@/lib/recap/text';
import type { RecapPage } from '@/types/recap';
import { DaysInARow } from './DaysInARow';
import { FirstTimes } from './FirstTimes';
import { Goal } from './Goal';
import { GymPhoto } from './GymPhoto';
import { LastYear } from './LastYear';
import { PartSets } from './PartSets';
import { Title } from './Title';
import type { RecapPlayerProps } from './types';

const ON_WHITE: RecapPage['key'][] = ['part', 'lastYear', 'firsts'];

// The month, one page after the other.
export function RecapPlayer({ pages, month, onClose, onStart }: RecapPlayerProps) {
  return (
    <StoryPlayer
      count={pages.length}
      page={(i) => <PageView page={pages[i]} month={month} onStart={onStart} />}
      label={(i) => pageSummary(pages[i], month)}
      readsLast
      auto={{ ms: RECAP_MOTION.pageMs, onDark: (i) => !ON_WHITE.includes(pages[i].key), onClose }}
    />
  );
}

function PageView({ page, month, onStart }: { page: RecapPage } & Pick<RecapPlayerProps, 'month' | 'onStart'>) {
  switch (page.key) {
    case 'title':
      return <Title page={page} month={month} />;
    case 'part':
      return <PartSets page={page} month={month} />;
    case 'lastYear':
      return <LastYear page={page} month={month} />;
    case 'firsts':
      return <FirstTimes page={page} month={month} />;
    case 'run':
      return <DaysInARow page={page} month={month} />;
    case 'photo':
      return <GymPhoto page={page} month={month} />;
    case 'goal':
      return <Goal page={page} month={month} onStart={onStart} />;
  }
}
