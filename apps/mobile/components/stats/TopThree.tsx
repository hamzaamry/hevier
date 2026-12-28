import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useRouter } from 'expo-router';

import { ExerciseThumb } from '@/components/exercises/ExerciseThumb';
import { LINE_HEIGHTS, TYPE } from '@/constants/theme';
import { LAYOUT, RADIUS, SPACE } from '@/constants/layout';
import { PRESSED_OPACITY } from '@/constants/ui';
import { plural } from '@/lib/format/text';
import { STATS_STYLES } from './styles';
import type { TopThreeProps } from './types';

// The three exercises done most, big.
export function TopThree({ exercises }: TopThreeProps) {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const size = (width - 2 * LAYOUT.screenMargin - 2 * SPACE.md) / 3;
  return (
    <View style={styles.three}>
      {exercises.map((e) => (
        <Pressable
          key={e.exerciseId}
          style={({ pressed }) => [{ width: size }, pressed && styles.pressed]}
          onPress={() => router.push(`/exercises/${e.exerciseId}`)}
          accessibilityRole="button">
          <ExerciseThumb catalogueId={e.catalogueId} size={size} radius={RADIUS.md} onCard />
          <Text style={styles.name} numberOfLines={3}>
            {e.name}
          </Text>
          <Text style={STATS_STYLES.quietTop}>
            {e.workouts} {plural(e.workouts, 'workout')}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  three: {
    marginTop: SPACE.lg,
    flexDirection: 'row',
    gap: SPACE.md,
  },
  pressed: {
    opacity: PRESSED_OPACITY,
  },
  name: {
    flexGrow: 1,
    marginTop: SPACE.sm,
    ...TYPE.calloutMedium,
    lineHeight: LINE_HEIGHTS.snug,
  },
});
