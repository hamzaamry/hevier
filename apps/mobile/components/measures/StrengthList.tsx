import { StyleSheet, Text, View } from 'react-native';

import { Divider } from '@/components/ui/Divider';
import { COLORS, TYPE } from '@/constants/theme';
import { SPACE } from '@/constants/layout';
import { BODY_SIZES } from '@/constants/sizes';
import { measureLabel } from '@/lib/domain/measures';
import { weightUnitOf } from '@/stores/weightUnits';
import { SectionTitle } from './SectionTitle';
import type { StrengthListProps } from './types';

// How heavy the most trained lifts are next to the body weight.
export function StrengthList({ rows }: StrengthListProps) {
  return (
    <>
      <SectionTitle title="Strength to weight" />
      {rows.map((row) => (
        <View key={row.exerciseId}>
          <View style={styles.row}>
            <Text style={styles.name} numberOfLines={1}>
              {row.name}
            </Text>
            <Text style={styles.max}>{measureLabel(row.oneRepMaxKg, weightUnitOf(row.exerciseId))}</Text>
            <Text style={styles.ratio}>{row.ratio}</Text>
          </View>
          <Divider />
        </View>
      ))}
      <Text style={styles.help}>Your best estimated one-rep max in this period, divided by your latest weight.</Text>
    </>
  );
}

const styles = StyleSheet.create({
  row: {
    height: BODY_SIZES.tableRow,
    flexDirection: 'row',
    alignItems: 'center',
  },
  name: {
    flex: 1,
    ...TYPE.body,
  },
  max: {
    marginLeft: SPACE.md,
    ...TYPE.body,
    color: COLORS.textSecondary,
  },
  ratio: {
    width: BODY_SIZES.changeColumn,
    textAlign: 'right',
    ...TYPE.bodySemibold,
  },
  help: {
    marginTop: SPACE.md,
    ...TYPE.caption,
    color: COLORS.textSecondary,
  },
});
