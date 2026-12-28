import { StyleSheet, View } from 'react-native';

import { Caps, Move, STAGE_WIDTH, UP, useStage } from '@/components/after-workout/Stage';
import { poster as shared } from '@/components/after-workout/styles';
import { POSTER_COLORS as C } from '@/constants/theme';
import { fitSize } from '@/lib/afterWorkout/text';
import { squareGrid } from '@/lib/recap/layout';
import { partText } from '@/lib/recap/text';
import { EDGE, HEAD, recap } from './styles';
import type { RecapPageProps } from './types';
import { Words, WORDS_LINE } from './Words';

const WIDTH = STAGE_WIDTH - 2 * EDGE;
const FALL = { from: { opacity: 0, transform: [{ translateY: -30 }] }, to: { opacity: 1, transform: [{ translateY: 0 }] } };
const FALL_MS = 1400; // all of them, however many

// One square per set of the month's body part, last month's in black.
export function PartSets({ page, month }: RecapPageProps<'part'>) {
  const { h, top, bottom } = useStage();
  const { big, under } = partText(page, month);
  const size = fitSize(big, WIDTH, 84);
  const foot = bottom + EDGE + 2 * WORDS_LINE;
  const { width, height, gap } = squareGrid(page.sets, WIDTH, h - top - HEAD - foot - size - 28);
  const step = Math.min(28, FALL_MS / page.sets);
  return (
    <View style={[shared.fill, { backgroundColor: C.paper }]}>
      <View style={[recap.at, styles.squares, { top: top + HEAD + 8, gap }]}>
        {Array.from({ length: page.sets }, (_, i) => (
          <Move key={i} by={FALL} ms={300} delay={200 + i * step} style={{ width, height, backgroundColor: i < page.last ? C.ink : C.blue }} />
        ))}
      </View>
      <Move by={UP} ms={450} delay={500} style={[recap.at, { bottom: foot + 16 }]}>
        <Caps size={size} color={C.ink}>
          {big}
        </Caps>
      </Move>
      <Words color={C.ink} style={[recap.at, { top: h - foot }]}>
        {under}
      </Words>
    </View>
  );
}

const styles = StyleSheet.create({
  squares: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
});
