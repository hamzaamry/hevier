import { StyleSheet, Text, View } from 'react-native';

import { Medal } from '@/components/workout/PrToast';
import { ExerciseRow } from './ExerciseRow';
import { COLORS } from '@/constants/theme';
import { SPACE } from '@/constants/layout';
import { ICON_SIZES, STATISTICS_SIZES } from '@/constants/sizes';
import { weightLabel } from '@/lib/format/weight';
import { useAppUnit } from '@/stores/weightUnits';
import { STATS_STYLES } from './styles';
import type { HeaviestListProps } from './types';

// The lifts that beat their heaviest weight this month.
export function HeaviestList({ lifts, month, gymOf }: HeaviestListProps) {
  const unit = useAppUnit();
  return (
    <View>
      <View style={styles.titleRow}>
        <Medal size={ICON_SIZES.sm} />
        <Text style={STATS_STYLES.title} accessibilityRole="header">
          New heaviest weights
        </Text>
      </View>
      {lifts.map((l) => (
        <ExerciseRow
          key={l.key}
          exerciseId={l.exerciseId}
          name={l.gym === null ? l.name : `${l.name}, ${gymOf(l.gym)}`}
          catalogueId={l.catalogueId}
          media={l.media}
          size={STATISTICS_SIZES.thumb}
          detail={`${weightLabel(l.from, unit)} before, ${weightLabel(l.to, unit)} ${month ? `in ${month}` : 'now'}`}
          value={`+${weightLabel(l.to - l.from, unit)}`}
          tint={COLORS.success}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  titleRow: {
    marginBottom: SPACE.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
  },
});
