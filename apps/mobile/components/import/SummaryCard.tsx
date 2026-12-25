import { StyleSheet, Text, View } from 'react-native';

import { LAYOUT, RADIUS } from '@/constants/layout';
import { SIZES } from '@/constants/sizes';
import { COLORS, TYPE } from '@/constants/theme';

// A card of label and value rows, as on Sync with PC.
export function SummaryCard({ rows }: { rows: [label: string, value: string][] }) {
  return (
    <View style={styles.card}>
      {rows.map(([label, value], index) => (
        <View key={label} style={[styles.row, index > 0 && styles.divider]}>
          <Text style={styles.label}>{label}</Text>
          <Text style={styles.value}>{value}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: RADIUS.card,
    backgroundColor: COLORS.surface,
  },
  row: {
    height: SIZES.formRowHeight,
    paddingHorizontal: LAYOUT.screenMargin,
    flexDirection: 'row',
    alignItems: 'center',
  },
  divider: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: COLORS.separator,
  },
  label: {
    flex: 1,
    ...TYPE.row,
  },
  value: {
    ...TYPE.row,
    color: COLORS.textSecondary,
  },
});
