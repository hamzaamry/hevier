import { Pressable, StyleSheet, Text, View } from 'react-native';

import { MEASURE_LABELS } from '@/constants/labels';
import { BORDER_WIDTHS, RADIUS, SPACE } from '@/constants/layout';
import { BODY_SIZES } from '@/constants/sizes';
import { COLORS, TYPE, withAlpha } from '@/constants/theme';
import { PRESSED_OPACITY } from '@/constants/ui';
import { shownMeasure, signedChange } from '@/lib/domain/measures';
import type { MeasureCardProps } from './types';

// One measurement: the last value and the change over the period.
export function MeasureCard({ kind, unit, latest, inRange, onPress }: MeasureCardProps) {
  const change = latest && inRange.length > 1 ? signedChange(inRange[inRange.length - 1].value, latest.value, unit) : null;
  return (
    <Pressable
      style={({ pressed }) => [styles.card, !latest && styles.none, pressed && styles.pressed]}
      onPress={onPress}
      accessibilityRole="button">
      {latest ? (
        <>
          <View style={styles.main}>
            <Text style={styles.label}>{MEASURE_LABELS[kind]}</Text>
            <Text style={TYPE.rowSemibold} numberOfLines={1}>
              {shownMeasure(latest.value, unit)}
              <Text style={styles.label}> {unit}</Text>
            </Text>
          </View>
          {change && (
            <View style={styles.chip}>
              <Text style={styles.change}>{change}</Text>
            </View>
          )}
        </>
      ) : (
        <>
          <Text style={[TYPE.body, styles.main]}>{MEASURE_LABELS[kind]}</Text>
          <Text style={styles.add}>+ Add</Text>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: BODY_SIZES.cardHeight,
    paddingHorizontal: SPACE.md,
    paddingVertical: SPACE.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
    borderRadius: RADIUS.card,
    borderWidth: BORDER_WIDTHS.hairline,
    borderColor: COLORS.surface,
    backgroundColor: COLORS.surface,
  },
  none: {
    borderStyle: 'dashed',
    borderColor: COLORS.track,
    backgroundColor: COLORS.background,
  },
  pressed: {
    opacity: PRESSED_OPACITY,
  },
  main: {
    flex: 1,
  },
  label: {
    ...TYPE.xs,
    color: COLORS.textSecondary,
  },
  chip: {
    paddingHorizontal: SPACE.sm,
    paddingVertical: SPACE.xs,
    borderRadius: RADIUS.pill,
    backgroundColor: withAlpha(COLORS.primary, 0.16),
  },
  change: {
    ...TYPE.xsMedium,
    color: COLORS.primary,
  },
  add: {
    ...TYPE.small,
    color: COLORS.primary,
  },
});
