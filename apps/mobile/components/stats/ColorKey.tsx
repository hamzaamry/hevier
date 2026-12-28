import { StyleSheet, Text, View } from 'react-native';

import { LINE_HEIGHTS, STATS_COLORS, TYPE } from '@/constants/theme';
import { RADIUS, SPACE } from '@/constants/layout';
import { STATISTICS_SIZES } from '@/constants/sizes';
import type { ColorKeyProps } from './types';

// What each colour means, one under the other or in a row on the grey top.
export function ColorKey({ items, row }: ColorKeyProps) {
  return (
    <View style={[styles.key, row && styles.row]}>
      {items.map((item) => (
        <View key={item.label} style={styles.item}>
          <View style={[styles.square, { backgroundColor: item.color }]} />
          <Text style={row ? styles.small : styles.label}>{item.label}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  key: {
    marginTop: SPACE.md,
    gap: SPACE.sm,
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: SPACE.lg,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
  },
  square: {
    width: STATISTICS_SIZES.key,
    height: STATISTICS_SIZES.key,
    borderRadius: RADIUS.xs,
  },
  label: {
    ...TYPE.callout,
    lineHeight: LINE_HEIGHTS.normal,
  },
  small: {
    ...TYPE.small,
    color: STATS_COLORS.quiet,
  },
});
