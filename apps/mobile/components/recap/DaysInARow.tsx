import { StyleSheet, View } from 'react-native';

import { Caps, Move, POP, STAGE_WIDTH, useStage } from '@/components/after-workout/Stage';
import { poster as shared } from '@/components/after-workout/styles';
import { RUN_DATES } from '@/constants/recap';
import { POSTER_COLORS as C } from '@/constants/theme';
import { fitSize } from '@/lib/afterWorkout/text';
import { dateOfDayKey } from '@/lib/date';
import { dateSize } from '@/lib/recap/layout';
import { runText } from '@/lib/recap/text';
import { EDGE, HEAD, recap } from './styles';
import type { RecapPageProps } from './types';
import { Words, WORDS_LINE, wordsSize } from './Words';

const COLUMN = (STAGE_WIDTH - 2 * EDGE) / 2;

// The dates of the run, one by one, the last in blue. A long run shows where it started and ended.
export function DaysInARow({ page }: RecapPageProps<'run'>) {
  const { h, top, bottom } = useStage();
  const days = page.days.length > RUN_DATES ? [page.days[0], page.days[page.days.length - 1]] : page.days;
  const dates = days.map((day) => String(dateOfDayKey(day).getDate()));
  const lines = runText(page);
  const foot = bottom + EDGE + lines.length * WORDS_LINE;
  const { size, row } = dateSize(dates.length, h - top - HEAD - foot - 30);
  const fit = Math.min(size, ...dates.map((date) => fitSize(date, COLUMN - 16, size)));
  return (
    <View style={[shared.fill, { backgroundColor: C.ink }]}>
      <View style={[recap.at, styles.dates, { top: top + HEAD + 8 }]}>
        {dates.map((date, i) => (
          <Move key={i} by={POP} ms={350} delay={350 + i * 350} style={[styles.date, { height: row }]}>
            <Caps size={fit} color={i === dates.length - 1 ? C.blue : C.paper}>
              {date}
            </Caps>
          </Move>
        ))}
      </View>
      <View style={[recap.at, { top: h - foot }]}>
        {lines.map((line) => (
          <Words key={line} color={C.paper} size={wordsSize(lines, 2 * COLUMN)}>
            {line}
          </Words>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  dates: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  date: {
    width: COLUMN,
  },
});
