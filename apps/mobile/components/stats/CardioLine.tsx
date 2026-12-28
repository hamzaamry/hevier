import { StyleSheet, Text, View } from 'react-native';

import { COLORS, LINE_HEIGHTS, TYPE } from '@/constants/theme';
import { SPACE } from '@/constants/layout';
import { STATISTICS_SIZES } from '@/constants/sizes';
import { WEEKLY_CARDIO_TARGET_MIN } from '@/constants/training';
import { cardioGoal } from '@/lib/stats/words';
import { STATS_STYLES } from './styles';
import type { CardioLineProps } from './types';

// This week's hard cardio on a line, with the goal marked on it.
export function CardioLine({ cardio }: CardioLineProps) {
  const end = Math.max(cardio.thisWeek, WEEKLY_CARDIO_TARGET_MIN);
  return (
    <View style={styles.cardio} accessible>
      <Text style={styles.text}>
        <Text style={styles.minutes}>{cardio.thisWeek} min</Text> of hard cardio this week
      </Text>
      <View style={styles.line}>
        <View style={[styles.done, { width: `${(cardio.thisWeek / end) * 100}%` }]} />
        <View style={[styles.goal, { left: `${(WEEKLY_CARDIO_TARGET_MIN / end) * 100}%` }]} />
      </View>
      <Text style={STATS_STYLES.quiet}>{cardioGoal(cardio)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  cardio: {
    marginTop: SPACE.xxl,
  },
  text: {
    ...TYPE.body,
    lineHeight: LINE_HEIGHTS.normal,
  },
  minutes: {
    ...TYPE.bodySemibold,
  },
  line: {
    height: STATISTICS_SIZES.cardioLine,
    marginTop: SPACE.md,
    marginBottom: SPACE.md,
    marginRight: STATISTICS_SIZES.goalWidth,
    backgroundColor: COLORS.separator,
  },
  done: {
    height: STATISTICS_SIZES.cardioLine,
    backgroundColor: COLORS.primary,
  },
  goal: {
    position: 'absolute',
    top: (STATISTICS_SIZES.cardioLine - STATISTICS_SIZES.goalHeight) / 2,
    width: STATISTICS_SIZES.goalWidth,
    height: STATISTICS_SIZES.goalHeight,
    backgroundColor: COLORS.text,
  },
});
