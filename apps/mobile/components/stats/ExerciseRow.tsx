import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { ExerciseThumb } from '@/components/exercises/ExerciseThumb';
import { COLORS, LINE_HEIGHTS, TYPE } from '@/constants/theme';
import { SPACE } from '@/constants/layout';
import { STATISTICS_SIZES } from '@/constants/sizes';
import { PRESSED_OPACITY } from '@/constants/ui';
import { STATS_STYLES } from './styles';
import type { ExerciseRowProps } from './types';

// An exercise with a number at the end; a tap opens its page.
export const ExerciseRow = memo(function ExerciseRow({
  exerciseId,
  name,
  catalogueId,
  media,
  detail,
  value,
  tint = COLORS.text,
  size = STATISTICS_SIZES.exercise,
}: ExerciseRowProps) {
  const router = useRouter();
  return (
    <Pressable
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      onPress={() => router.push(`/exercises/${exerciseId}`)}
      accessibilityRole="button"
      accessibilityLabel={[name, detail, value].filter(Boolean).join(', ')}>
      <ExerciseThumb catalogueId={catalogueId} media={media} size={size} />
      <View style={styles.text}>
        <Text style={styles.name} numberOfLines={2}>
          {name}
        </Text>
        {detail && <Text style={STATS_STYLES.quiet}>{detail}</Text>}
      </View>
      {value && <Text style={[styles.value, { color: tint }]}>{value}</Text>}
    </Pressable>
  );
});

const styles = StyleSheet.create({
  row: {
    paddingVertical: SPACE.sm,
    flexDirection: 'row',
    alignItems: 'center',
  },
  pressed: {
    opacity: PRESSED_OPACITY,
  },
  text: {
    flex: 1,
    marginHorizontal: SPACE.md,
  },
  name: {
    ...TYPE.body,
    lineHeight: LINE_HEIGHTS.snug,
  },
  value: {
    ...TYPE.bodyMedium,
  },
});
