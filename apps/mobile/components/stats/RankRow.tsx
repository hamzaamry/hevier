import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowDown } from 'phosphor-react-native/src/icons/ArrowDown';
import { ArrowUp } from 'phosphor-react-native/src/icons/ArrowUp';

import { ExerciseThumb } from '@/components/exercises/ExerciseThumb';
import { COLORS, LINE_HEIGHTS, TYPE } from '@/constants/theme';
import { LAYOUT, SPACE } from '@/constants/layout';
import { ICON_SIZES, STATISTICS_SIZES } from '@/constants/sizes';
import { plural } from '@/lib/format/text';
import { setsLabel } from '@/lib/stats/words';
import { STATS_STYLES } from './styles';
import type { RankRowProps } from './types';

// An exercise from the fourth on, with the places it won or lost since the period before.
export const RankRow = memo(function RankRow({ exercise: e, rank }: RankRowProps) {
  const router = useRouter();
  const detail = `${e.workouts} ${plural(e.workouts, 'workout')}, ${setsLabel(e.sets)}`;
  const { move } = e;
  const said = typeof move === 'number' && move !== 0 ? `${move > 0 ? 'up' : 'down'} ${Math.abs(move)}` : move || '';
  return (
    <Pressable
      style={styles.row}
      onPress={() => router.push(`/exercises/${e.exerciseId}`)}
      accessibilityRole="button"
      accessibilityLabel={[`${rank}, ${e.name}`, detail, said].filter(Boolean).join(', ')}>
      <View style={[styles.inside, rank > 4 && styles.line]}>
        <Text style={styles.rank}>{rank}</Text>
        <ExerciseThumb catalogueId={e.catalogueId} size={STATISTICS_SIZES.thumb} />
        <View style={styles.text}>
          <Text style={styles.name} numberOfLines={2}>
            {e.name}
          </Text>
          <Text style={STATS_STYLES.quiet}>{detail}</Text>
        </View>
        {typeof move === 'string' && <Text style={[styles.move, move === 'New' && styles.up]}>{move}</Text>}
        {typeof move === 'number' && move !== 0 && (
          <View style={styles.places}>
            {move > 0 ? <ArrowUp size={ICON_SIZES.xs} color={COLORS.primary} /> : <ArrowDown size={ICON_SIZES.xs} color={COLORS.textSecondary} />}
            <Text style={[styles.move, move > 0 && styles.up]}>{Math.abs(move)}</Text>
          </View>
        )}
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  row: {
    paddingHorizontal: LAYOUT.screenMargin,
    backgroundColor: COLORS.background,
  },
  inside: {
    paddingVertical: SPACE.sm,
    flexDirection: 'row',
    alignItems: 'center',
  },
  line: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: COLORS.separator,
  },
  rank: {
    minWidth: STATISTICS_SIZES.rank,
    marginRight: SPACE.xs,
    ...TYPE.body,
    color: COLORS.textSecondary,
  },
  text: {
    flex: 1,
    marginHorizontal: SPACE.md,
  },
  name: {
    ...TYPE.body,
    lineHeight: LINE_HEIGHTS.snug,
  },
  places: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.xs,
  },
  move: {
    ...TYPE.callout,
    color: COLORS.textSecondary,
  },
  up: {
    color: COLORS.primary,
  },
});
