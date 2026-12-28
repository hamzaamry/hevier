import { StyleSheet, Text, View } from 'react-native';

import { COLORS, LINE_HEIGHTS, STATS_COLORS, TYPE } from '@/constants/theme';
import { BORDER_WIDTHS, RADIUS, SPACE } from '@/constants/layout';
import { STATISTICS_SIZES } from '@/constants/sizes';
import type { StatBox, StatBoxesProps } from './types';

// Two boxes a row: a number, and what it won or lost since the period before.
export function StatBoxes({ boxes, clear }: StatBoxesProps) {
  return (
    <View style={styles.boxes}>
      {boxes.map((box) => (
        <View key={box.title} style={[styles.box, clear && styles.clear]} accessible>
          <Text style={[styles.title, clear && styles.titleClear]}>{box.title}</Text>
          <View style={styles.numbers}>
            <Text style={styles.value}>{box.value}</Text>
            <Change {...box} />
          </View>
        </View>
      ))}
    </View>
  );
}

function Change({ change, format }: StatBox) {
  if (change === null) return null;
  const color = change > 0 ? COLORS.success : change < 0 ? COLORS.danger : COLORS.textSecondary;
  return <Text style={[styles.change, { color }]}>{change === 0 ? 'same' : `${change > 0 ? '+' : '−'}${format(Math.abs(change))}`}</Text>;
}

const styles = StyleSheet.create({
  boxes: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACE.md,
  },
  box: {
    flexGrow: 1,
    flexBasis: '45%',
    minHeight: STATISTICS_SIZES.box,
    paddingVertical: SPACE.md,
    paddingHorizontal: SPACE.lg,
    borderWidth: BORDER_WIDTHS.hairline,
    borderRadius: RADIUS.card,
    borderColor: COLORS.separator,
  },
  clear: {
    borderColor: STATS_COLORS.edge,
  },
  title: {
    ...TYPE.small,
    color: COLORS.textSecondary,
  },
  titleClear: {
    color: STATS_COLORS.quiet,
  },
  numbers: {
    marginTop: SPACE.xxs,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    columnGap: SPACE.sm,
  },
  value: {
    ...TYPE.titleSemibold,
    lineHeight: LINE_HEIGHTS.relaxed,
  },
  change: {
    ...TYPE.calloutMedium,
  },
});
