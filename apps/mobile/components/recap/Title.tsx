import { StyleSheet, View } from 'react-native';

import { Caps, FROM_LEFT, Move, STAGE_WIDTH, useStage, Vertical } from '@/components/after-workout/Stage';
import { poster as shared } from '@/components/after-workout/styles';
import { POSTER_COLORS as C } from '@/constants/theme';
import { fitSize } from '@/lib/afterWorkout/text';
import { titleText } from '@/lib/recap/text';
import { EDGE, HEAD, recap } from './styles';
import type { RecapPageProps } from './types';
import { Words } from './Words';

const BIGGEST = 262;

// LEG MONTH, or the month's own name reading downwards when nothing stood out.
export function Title({ page: { words }, month }: RecapPageProps<'title'>) {
  const { h, top, bottom } = useStage();
  const from = top + HEAD;
  const room = h - from - 60 - bottom - EDGE;
  return (
    <View style={[shared.fill, { backgroundColor: C.blue }]}>
      <Words color={C.paper} style={[recap.at, { top: from }]}>
        {titleText(month)}
      </Words>
      <View style={[styles.words, { top: from + 60 }]}>
        {words.length > 1 ? (
          words.map((word, i) => (
            <Move key={word} by={FROM_LEFT} ms={600} delay={150 + i * 200}>
              <Caps size={fitSize(word, STAGE_WIDTH - 2 * EDGE, BIGGEST)} color={C.paper}>
                {word}
              </Caps>
            </Move>
          ))
        ) : (
          <Move by={FROM_LEFT} ms={600} delay={150}>
            <Vertical size={fitSize(words[0], room, BIGGEST)} color={C.paper}>
              {words[0]}
            </Vertical>
          </Move>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  words: {
    position: 'absolute',
    left: EDGE - 4,
    gap: 20,
  },
});
