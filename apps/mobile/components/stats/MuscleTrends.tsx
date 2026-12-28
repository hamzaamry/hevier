import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Polygon, Polyline } from 'react-native-svg';

import { COLORS, LINE_HEIGHTS, TYPE } from '@/constants/theme';
import { LAYOUT, RADIUS, SPACE } from '@/constants/layout';
import { STATISTICS_SIZES } from '@/constants/sizes';
import { SAME_SETS } from '@/constants/training';
import { setsLabel } from '@/lib/stats/words';
import { STATS_STYLES } from './styles';
import type { MuscleTrendsProps, TrendLineProps } from './types';

const tintOf = (change: number | null) =>
  change === null ? COLORS.primary : change > SAME_SETS ? COLORS.success : change < -SAME_SETS ? COLORS.danger : COLORS.textSecondary;

// A row per muscle: sets a week, its last 12 weeks, and what changed since the period before.
export function MuscleTrends({ rows, selected, onSelect }: MuscleTrendsProps) {
  return rows.map(({ muscle, perWeek, change, weeks }) => {
    const tint = tintOf(change);
    const sign = change === null || change === 0 ? '' : change > 0 ? '+' : '−';
    const said = change === null ? '' : change === 0 ? ', same as before' : `, ${change > 0 ? 'up' : 'down'} ${Math.abs(change)}`;
    return (
      <Pressable
        key={muscle}
        style={[styles.row, selected === muscle && styles.selected]}
        onPress={() => onSelect(selected === muscle ? null : muscle)}
        accessibilityRole="button"
        accessibilityLabel={`${muscle}, ${setsLabel(perWeek)} a week${said}`}
        accessibilityState={{ selected: selected === muscle }}>
        <View style={styles.text}>
          <Text style={styles.name}>{muscle}</Text>
          <Text style={STATS_STYLES.quiet}>{setsLabel(perWeek)} a week</Text>
        </View>
        {weeks.length > 1 && <TrendLine values={weeks} color={tint} />}
        {change !== null && (
          <View style={[styles.pill, { backgroundColor: tint }]}>
            <Text style={styles.change} maxFontSizeMultiplier={1.4}>
              {sign}
              {Math.abs(change)}
            </Text>
          </View>
        )}
      </Pressable>
    );
  });
}

function TrendLine({ values, color }: TrendLineProps) {
  const { trendWidth: width, trendHeight: height } = STATISTICS_SIZES;
  const top = Math.max(1, ...values);
  const line = values.map((v, i) => `${2 + (i * (width - 4)) / (values.length - 1)},${height - 3 - ((height - 6) * v) / top}`).join(' ');
  return (
    <Svg width={width} height={height}>
      <Polygon points={`2,${height} ${line} ${width - 2},${height}`} fill={color} fillOpacity={0.16} />
      <Polyline points={line} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" />
    </Svg>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: STATISTICS_SIZES.rowMin,
    marginHorizontal: -LAYOUT.screenMargin,
    paddingHorizontal: LAYOUT.screenMargin,
    paddingVertical: SPACE.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.lg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: COLORS.separator,
  },
  selected: {
    backgroundColor: COLORS.surface,
  },
  text: {
    flex: 1,
  },
  name: {
    ...TYPE.body,
    lineHeight: LINE_HEIGHTS.normal,
  },
  pill: {
    minWidth: STATISTICS_SIZES.pillWidth,
    minHeight: STATISTICS_SIZES.pillHeight,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  change: {
    ...TYPE.calloutSemibold,
    color: COLORS.black,
  },
});
