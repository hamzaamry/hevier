import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Divider } from '@/components/ui/Divider';
import { COLORS, TYPE } from '@/constants/theme';
import { HIT_SLOPS, SPACE } from '@/constants/layout';
import { BODY_SIZES } from '@/constants/sizes';
import type { ChangeColumn, ChangeTableProps } from './types';

// First / Now / Change, or two dates and the change between them.
export function ChangeTable({ rows, first = { label: 'First' }, now = { label: 'Now' }, lead, selected, onSelect }: ChangeTableProps) {
  return (
    <View>
      <View style={styles.header}>
        <Text style={styles.lead} numberOfLines={1}>
          {lead}
        </Text>
        <ColumnTitle {...first} />
        <ColumnTitle {...now} />
        <Text style={[styles.change, styles.columnTitle]}>Change</Text>
      </View>
      {rows.map((row) => (
        <View key={row.key}>
          <Pressable
            style={({ pressed }) => [styles.row, pressed && styles.pressed]}
            onPress={() => onSelect?.(row.key)}
            disabled={!onSelect}
            accessibilityState={{ selected: selected === row.key }}>
            <Text style={[styles.name, selected === row.key && styles.selected]} numberOfLines={1}>
              {row.label}
              {row.unit && <Text style={styles.unit}> {row.unit}</Text>}
            </Text>
            <Text style={[styles.value, styles.first]}>{row.first}</Text>
            <Text style={[styles.value, styles.now]}>{row.now}</Text>
            <Text style={styles.change}>{row.change}</Text>
          </Pressable>
          <Divider />
        </View>
      ))}
    </View>
  );
}

function ColumnTitle({ label, onPress }: ChangeColumn) {
  return (
    <Pressable style={styles.column} onPress={onPress} disabled={!onPress} hitSlop={HIT_SLOPS.md}>
      <Text style={[styles.columnTitle, onPress && styles.columnLink]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: {
    marginTop: SPACE.lg,
    height: BODY_SIZES.stepButtonHeight,
    flexDirection: 'row',
    alignItems: 'center',
  },
  lead: {
    flex: 1,
    ...TYPE.callout,
  },
  column: {
    width: BODY_SIZES.valueColumn,
  },
  columnTitle: {
    textAlign: 'right',
    ...TYPE.small,
    color: COLORS.textSecondary,
  },
  columnLink: {
    color: COLORS.primary,
  },
  row: {
    height: BODY_SIZES.tableRow,
    flexDirection: 'row',
    alignItems: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
  name: {
    flex: 1,
    ...TYPE.body,
  },
  selected: {
    color: COLORS.primary,
  },
  unit: {
    ...TYPE.small,
    color: COLORS.textSecondary,
  },
  value: {
    width: BODY_SIZES.valueColumn,
    textAlign: 'right',
  },
  first: {
    ...TYPE.body,
    color: COLORS.textSecondary,
  },
  now: {
    ...TYPE.bodySemibold,
  },
  change: {
    width: BODY_SIZES.changeColumn,
    textAlign: 'right',
    ...TYPE.body,
  },
});
