import { StyleSheet, View } from 'react-native';

import { CountUp, Caps, Move, STAGE_WIDTH, useStage } from '@/components/after-workout/Stage';
import { poster as shared } from '@/components/after-workout/styles';
import { POSTER_COLORS as C } from '@/constants/theme';
import { fitSize } from '@/lib/afterWorkout/text';
import { lastYearText } from '@/lib/recap/text';
import { EDGE, HEAD, recap } from './styles';
import type { RecapPageProps } from './types';
import { Words, WORDS_LINE, wordsSize } from './Words';

const WIDTH = STAGE_WIDTH - 2 * EDGE;
const BEFORE = 105;
const LEAN = 24; // the slanted digits reach past their own width

// Last year's number, then this year's rises under it, far bigger.
export function LastYear({ page, month }: RecapPageProps<'lastYear'>) {
  const { h, top, bottom } = useStage();
  const [before, after] = lastYearText(page, month);
  const size = wordsSize([before, after], WIDTH);
  const from = top + HEAD + BEFORE * 0.7 + 14 + WORDS_LINE + 20;
  const room = h - from - bottom - 3 * EDGE - WORDS_LINE;
  const rise = { from: { transform: [{ translateY: h - from }] }, to: { transform: [{ translateY: 0 }] } };
  return (
    <View style={[shared.fill, { backgroundColor: C.paper }]}>
      <View style={[recap.at, styles.before, { top: top + HEAD }]}>
        <Caps size={BEFORE} color={C.ink}>
          {String(page.before)}
        </Caps>
        <Words color={C.ink} size={size}>
          {before}
        </Words>
      </View>
      <Move by={rise} ms={700} delay={900} style={[styles.now, { top: from }]}>
        <Words color={C.paper} size={size}>
          {after}
        </Words>
        <CountUp to={page.now} from={page.before} ms={900} delay={1100} size={Math.min(fitSize(String(page.now), WIDTH - LEAN, 376), room / 0.7)} color={C.paper} />
      </Move>
    </View>
  );
}

const styles = StyleSheet.create({
  before: {
    gap: 14,
  },
  now: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    gap: EDGE,
    paddingTop: EDGE,
    paddingHorizontal: EDGE,
    backgroundColor: C.blue,
  },
});
