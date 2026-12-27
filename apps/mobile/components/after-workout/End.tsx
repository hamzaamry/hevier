import { Pressable, StyleSheet, View } from 'react-native';

import { POSTER_COLORS as C } from '@/constants/theme';
import { PRESSED_OPACITY } from '@/constants/ui';
import { fitSize } from '@/lib/afterWorkout/text';
import { elapsedLabel } from '@/lib/format/duration';
import { ordinal, plural } from '@/lib/format/text';
import { volumeLabel } from '@/lib/format/weight';
import { Caps, CountUp, FROM_LEFT, Move, UP, useStage } from './Stage';
import { poster as shared } from './styles';
import type { PosterProps } from './types';

// The last poster: which workout this was, its numbers, and Done.
export function End({ poster, workout, unit, onDone }: PosterProps<'end'> & { onDone: () => void }) {
  const { top, bottom } = useStage();
  const suffix = ordinal(poster.number).replace(/\d+/, '').toUpperCase();
  const numberSize = fitSize(poster.number.toLocaleString('en-US'), 244, 250);
  const sets = workout.exercises.reduce((n, e) => n + e.sets.length, 0);
  const rows = [
    ...(workout.volumeKg > 0 ? [['VOLUME', volumeLabel(workout.volumeKg, unit)]] : []),
    ['TIME', elapsedLabel(workout.durationSeconds)],
    ['SETS', String(sets)],
    ...(poster.streak > 0 ? [['STREAK', `${poster.streak} ${plural(poster.streak, 'week')}`]] : []),
  ];
  return (
    <View style={[shared.fill, styles.page, { paddingTop: top + 44, paddingBottom: bottom + 20 }]}>
      <Move by={FROM_LEFT} ms={450} delay={100} style={styles.number}>
        <CountUp to={poster.number} from={Math.max(0, poster.number - 12)} ms={900} delay={200} size={numberSize} color={C.blue} />
        <Caps size={numberSize * 0.3} color={C.blue}>
          {suffix}
        </Caps>
      </Move>
      <Move by={FROM_LEFT} ms={450} delay={200}>
        <Caps size={fitSize('WORKOUT DONE', 328, 90)} color={C.paper}>
          WORKOUT DONE
        </Caps>
      </Move>
      <View style={styles.rows}>
        {rows.map(([label, value], i) => (
          <Move key={label} by={UP} ms={400} delay={450 + i * 110} style={styles.row}>
            <Caps size={32} color={C.paper} light>
              {label}
            </Caps>
            <Caps size={42} color={C.paper}>
              {value.toUpperCase()}
            </Caps>
          </Move>
        ))}
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Done" onPress={onDone} style={({ pressed }) => [styles.done, pressed && styles.pressed]}>
        <Caps size={44} color={C.paper}>
          DONE
        </Caps>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    paddingHorizontal: 16,
    backgroundColor: C.ink,
  },
  number: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 20,
  },
  rows: {
    flex: 1,
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 18,
    borderTopWidth: 2,
    borderTopColor: C.paper,
  },
  done: {
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.blue,
  },
  pressed: {
    opacity: PRESSED_OPACITY,
  },
});
