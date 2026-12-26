import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { CaretDown } from 'phosphor-react-native/src/icons/CaretDown';

import { RangeSheet } from '@/components/charts/RangeSheet';
import { HIT_SLOPS, RADIUS, SPACE } from '@/constants/layout';
import { PERIODS } from '@/constants/periods';
import { ICON_SIZES } from '@/constants/sizes';
import { COLORS, TYPE, withAlpha } from '@/constants/theme';
import { changeWords, measureLabel, shownMeasure } from '@/lib/domain/measures';
import { shortDate } from '@/lib/format/date';
import { useAppUnit } from '@/stores/weightUnits';
import { GlassCard } from './GlassCard';
import { Sparkline } from './Sparkline';
import type { WeightCardProps } from './types';

// The last weight, and how it moved over the period.
export function WeightCard({ entries, inRange, range, onRange }: WeightCardProps) {
  const router = useRouter();
  const unit = useAppUnit();
  const [choosing, setChoosing] = useState(false);
  const values = useMemo(() => inRange.map((e) => e.value).reverse(), [inRange]);
  const latest = entries[0].value;
  const first = inRange[inRange.length - 1];
  const change = inRange.length > 1 ? changeWords(first.value, latest, unit) : null;
  const title = change ? `Weight, since ${shortDate(new Date(first.loggedAt))}` : 'Weight';

  return (
    <GlassCard
      onPress={() => router.push({ pathname: '/body/measure', params: { kind: 'weight', range } })}
      accessibilityLabel={[title, measureLabel(latest, unit), change].filter(Boolean).join(', ')}>
      <View style={styles.line}>
        <Text style={styles.faded}>{title}</Text>
        <Pressable style={styles.range} onPress={() => setChoosing(true)} hitSlop={HIT_SLOPS.xl} accessibilityRole="button">
          <Text style={styles.faded}>{PERIODS[range].label}</Text>
          <CaretDown size={ICON_SIZES.xs} weight="bold" color={COLORS.white} />
        </Pressable>
      </View>
      <View style={[styles.line, styles.values]}>
        <Text style={styles.value}>
          {shownMeasure(latest, unit)}
          <Text style={styles.unit}> {unit}</Text>
        </Text>
        {change && (
          <View style={styles.chip}>
            <Text style={TYPE.captionMedium}>{change}</Text>
          </View>
        )}
      </View>
      {values.length > 1 && <Sparkline values={values} />}
      <RangeSheet visible={choosing} ranges={PERIODS} range={range} onPick={onRange} onDismiss={() => setChoosing(false)} />
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  values: {
    marginVertical: SPACE.xs,
  },
  faded: {
    ...TYPE.small,
    color: withAlpha(COLORS.white, 0.8),
  },
  range: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.xs,
  },
  value: {
    ...TYPE.bigValue,
  },
  unit: {
    ...TYPE.body,
    color: withAlpha(COLORS.white, 0.8),
  },
  chip: {
    paddingHorizontal: SPACE.md,
    paddingVertical: SPACE.xs,
    borderRadius: RADIUS.pill,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: withAlpha(COLORS.white, 0.3),
    backgroundColor: withAlpha(COLORS.white, 0.16),
  },
});
