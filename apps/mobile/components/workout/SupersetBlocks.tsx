import { Fragment, type ReactNode } from 'react';

import { supersetBlocks } from '@/lib/workout/supersets';

interface SupersetBlocksProps<T> {
  exercises: T[];
  keyOf: (exercise: T) => string | number;
  renderExercise: (exercise: T) => ReactNode;
  renderSuperset: (members: T[]) => ReactNode;
}

// The exercises of a workout or routine in order, a superset's together. Keyed by exercise and by
// superset, so adding, removing or pairing one doesn't redraw the others from scratch.
export function SupersetBlocks<T extends { supersetId: string | null }>({ exercises, keyOf, renderExercise, renderSuperset }: SupersetBlocksProps<T>) {
  return supersetBlocks(exercises).map(({ supersetId, exercises: members }) => (
    <Fragment key={supersetId ? `superset-${supersetId}` : keyOf(members[0])}>{supersetId ? renderSuperset(members) : renderExercise(members[0])}</Fragment>
  ));
}
