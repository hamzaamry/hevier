import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Check } from 'phosphor-react-native/src/icons/Check';

import { MEASURE_LABELS } from '@/constants/labels';
import { BORDER_WIDTHS, HIT_SLOPS, LAYOUT, RADIUS } from '@/constants/layout';
import { BODY_SIZES, ICON_SIZES, LOG_WORKOUT_SIZES, SIZES } from '@/constants/sizes';
import { COLORS, TYPE } from '@/constants/theme';
import { measureLabel, shownMeasure } from '@/lib/domain/measures';
import type { MeasureRowProps } from './types';

// One measurement, like a set in Log Workout: a grey hint until it is changed or ticked.
export function MeasureRow({ kind, unit, previous, value, hint, open, onOpen, onTick }: MeasureRowProps) {
  const done = value !== undefined;
  const name = MEASURE_LABELS[kind];
  const shown = done ? shownMeasure(value, unit) : hint;
  const spoken = [name, shown !== null && `${shown} ${unit}`, !done && 'not entered'].filter(Boolean).join(', ');
  return (
    <View style={[styles.row, done && styles.rowDone]}>
      <Text style={styles.name}>{name}</Text>
      <Text style={styles.previous} numberOfLines={1}>
        {previous === null ? '-' : measureLabel(previous, unit)}
      </Text>
      <Pressable
        style={[styles.box, done && styles.boxDone, open && styles.boxOpen]}
        onPress={() => onOpen(kind)}
        hitSlop={HIT_SLOPS.xs}
        accessibilityRole="button"
        accessibilityLabel={spoken}>
        <Text style={done ? TYPE.bodySemibold : styles.hint}>{shown ?? '-'}</Text>
      </Pressable>
      <Pressable
        style={[styles.check, done && styles.checkDone]}
        onPress={() => onTick(kind)}
        hitSlop={HIT_SLOPS.xs}
        accessibilityRole="checkbox"
        accessibilityLabel={`Save ${name}`}
        accessibilityState={{ checked: done }}>
        <Check size={ICON_SIZES.lg} weight={done ? 'bold' : 'regular'} color={done ? COLORS.text : COLORS.textSecondary} />
      </Pressable>
    </View>
  );
}

// MEASURE  PREVIOUS  NOW  ✓
export function MeasureRowHeader() {
  return (
    <View style={[styles.row, styles.header]}>
      <Text style={[styles.name, styles.headerText]}>MEASURE</Text>
      <Text style={[styles.previous, styles.headerText]}>PREVIOUS</Text>
      <Text style={[styles.headerNow, styles.headerText]}>NOW</Text>
      <View style={styles.headerCheck}>
        <Check size={ICON_SIZES.md} color={COLORS.textSecondary} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    height: LOG_WORKOUT_SIZES.setRowHeight,
    paddingHorizontal: LAYOUT.screenMargin,
    flexDirection: 'row',
    alignItems: 'center',
  },
  rowDone: {
    backgroundColor: COLORS.doneRow,
  },
  name: {
    flex: 1,
    ...TYPE.body,
  },
  previous: {
    width: BODY_SIZES.previousColumn,
    textAlign: 'center',
    ...TYPE.body,
    color: COLORS.textSecondary,
  },
  box: {
    width: BODY_SIZES.nowBox,
    height: SIZES.inputHeight,
    marginHorizontal: LAYOUT.screenMargin / 2,
    borderWidth: BORDER_WIDTHS.hairline,
    borderColor: COLORS.separator,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxDone: {
    borderColor: 'transparent',
  },
  boxOpen: {
    borderColor: COLORS.primary,
  },
  hint: {
    ...TYPE.body,
    color: COLORS.textSecondary,
  },
  check: {
    width: BODY_SIZES.checkBox,
    height: SIZES.setRowHeight,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.separator,
  },
  checkDone: {
    backgroundColor: COLORS.primary,
  },
  header: {
    height: BODY_SIZES.stepButtonHeight,
  },
  headerText: {
    ...TYPE.caption,
    color: COLORS.textSecondary,
  },
  headerNow: {
    width: BODY_SIZES.nowBox,
    marginHorizontal: LAYOUT.screenMargin / 2,
    textAlign: 'center',
  },
  headerCheck: {
    width: BODY_SIZES.checkBox,
    alignItems: 'center',
  },
});
