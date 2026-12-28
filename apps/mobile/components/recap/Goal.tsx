import { StyleSheet, Text, View } from 'react-native';

import { Caps, FROM_LEFT, Move, STAGE_WIDTH, UP, useStage } from '@/components/after-workout/Stage';
import { poster as shared } from '@/components/after-workout/styles';
import { Button } from '@/components/ui/Button';
import { SIZES } from '@/constants/sizes';
import { COLORS, POSTER_COLORS as C, TYPE } from '@/constants/theme';
import { fitSize } from '@/lib/afterWorkout/text';
import { daysLeftLabel, goalText, measureLabel, pageSummary } from '@/lib/recap/text';
import type { RecapMeasure } from '@/types/recap';
import { EDGE, HEAD, recap } from './styles';
import type { GoalProps } from './types';
import { Words, WORDS_LINE, wordsSize } from './Words';

const WIDTH = STAGE_WIDTH - 2 * EDGE;
const ROW = 54;
const LINE = 0.86; // a big line's height, of its size
const NAMES: Record<RecapMeasure['key'], string> = { workouts: 'WORKOUTS', reps: 'REPS', minutes: 'HOURS' };
const FILL = { from: { transform: [{ scaleX: 0 }] }, to: { transform: [{ scaleX: 1 }] } };

// What is in reach: how far the month's records are, and the way to them.
export function Goal({ page, month, onStart }: GoalProps) {
  const { goal, measures } = page;
  const { h, top, bottom } = useStage();
  const { big, under } = goalText(goal, month, measures.length);
  const left = daysLeftLabel(month);
  const foot = bottom + EDGE + SIZES.buttonHeight;
  const room = h - top - HEAD - WORDS_LINE - 28 - measures.length * ROW - foot - 16;
  const size = Math.min(room / big.length / LINE, ...big.map((line) => fitSize(line, WIDTH, 98)));
  return (
    <View style={[shared.fill, { backgroundColor: C.ink }]}>
      <View
        style={[recap.at, { top: top + HEAD + 6 }]}
        accessible
        accessibilityLabel={pageSummary(page, month)}>
        {big.map((line, i) => (
          <Move key={i} by={FROM_LEFT} ms={500} delay={200 + i * 120} style={{ height: size * LINE }}>
            <Caps size={size} color={C.paper}>
              {line}
            </Caps>
          </Move>
        ))}
        <Words color={C.paper} size={wordsSize([under], WIDTH)}>
          {under}
        </Words>
        <View style={styles.measures}>
          {measures.map((measure, i) => (
            <Measure key={measure.key} measure={measure} delay={600 + i * 200} />
          ))}
        </View>
      </View>
      <Move by={UP} ms={400} delay={300} style={[recap.at, styles.foot, { bottom: bottom + EDGE }]}>
        <Text allowFontScaling={false} style={[TYPE.body, styles.left]}>
          {left}
        </Text>
        <Button label="Start a workout" onPress={onStart} style={styles.start} />
      </Move>
    </View>
  );
}

function Measure({ measure: { key, value, record }, delay }: { measure: RecapMeasure; delay: number }) {
  const beaten = record !== null && value > record;
  // What beats the record: one more than it.
  const target = record === null ? null : record + 1;
  return (
    <View style={styles.measure}>
      <View style={styles.row}>
        <Caps size={30} color={C.paper}>
          {NAMES[key]}
        </Caps>
        <View style={styles.numbers}>
          <Caps size={30} color={C.paper}>
            {measureLabel(key, value)}
          </Caps>
          {target !== null && (
            <Caps size={30} color={beaten ? C.blue : COLORS.textSecondary}>
              {beaten ? 'RECORD' : `/ ${measureLabel(key, target)}`}
            </Caps>
          )}
        </View>
      </View>
      {target !== null && (
        <View style={styles.track}>
          <Move by={FILL} ms={1000} delay={delay} style={[styles.fill, { width: `${Math.min(1, value / target) * 100}%` }]} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  measures: {
    marginTop: 22,
  },
  measure: {
    height: ROW,
    gap: 9,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  numbers: {
    flexDirection: 'row',
    gap: 6,
  },
  track: {
    height: 7,
    backgroundColor: COLORS.raised,
  },
  fill: {
    height: 7,
    backgroundColor: C.blue,
    transformOrigin: 'left',
  },
  foot: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  left: {
    color: COLORS.textSecondary,
  },
  start: {
    paddingHorizontal: EDGE,
  },
});
