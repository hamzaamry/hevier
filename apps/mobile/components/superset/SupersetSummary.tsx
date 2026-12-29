import { Fragment } from 'react';
import { StyleSheet, View } from 'react-native';

import { EXERCISE_MENU_LABELS } from '@/constants/labels';
import { LAYOUT, SPACE } from '@/constants/layout';
import { useWeightShown } from '@/hooks/useWeightShown';
import { restLabel } from '@/lib/format/duration';
import { shortSet } from '@/lib/format/setFormat';
import { weightColumnLabel } from '@/lib/format/weightUnit';
import { letterOf, roundsOf } from '@/lib/workout/supersets';
import { NameRow, RoundGap, RoundRow, SupersetHeading } from './Round';
import type { SupersetSummaryProps } from './types';

// A superset to read (routine and workout pages): its exercises on the line, then every round in one row.
export function SupersetSummary({ exercises, done, rest, onOpen }: SupersetSummaryProps) {
  const shownOf = useWeightShown();
  return (
    <View style={styles.block}>
      <SupersetHeading rest={rest ? restLabel(rest) : null} />
      {exercises.map((e, i) => {
        const { perHand, unit } = shownOf(e.exerciseId);
        return (
          <NameRow
            key={e.id}
            letter={letterOf(i)}
            name={e.name}
            state={done ? 'done' : 'later'}
            first={i === 0}
            last={i === exercises.length - 1}
            tag={e.archived ? EXERCISE_MENU_LABELS.archived : undefined}
            unit={e.type === 'weight_reps' ? weightColumnLabel(perHand, unit) : undefined}
            notes={e.notes}
            onOpen={() => onOpen(e.exerciseId)}
          />
        );
      })}
      <View>
        {roundsOf(exercises).map((round, r) => (
          <Fragment key={r}>
            {r > 0 && <RoundGap done={done} />}
            <RoundRow
              round={r}
              done={done}
              bright
              values={round.map(({ exercise, set, member }) => ({
                letter: letterOf(member),
                value: shortSet(exercise.type, set, shownOf(exercise.exerciseId)) || '-',
                setType: set.setType,
                record: set.record,
              }))}
            />
          </Fragment>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Its pieces are placed from the screen's edge.
  block: {
    marginHorizontal: -LAYOUT.screenMargin,
    marginBottom: SPACE.lg,
  },
});
