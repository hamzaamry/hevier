import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { MoreButton } from './RoutineList';
import { ExercisePictures } from '@/components/exercises/ExercisePictures';
import { Button } from '@/components/ui/Button';
import { LAYOUT, RADIUS, SPACE } from '@/constants/layout';
import { ROUTINE_CARD_SIZES } from '@/constants/sizes';
import { COLORS, LINE_HEIGHTS, TYPE } from '@/constants/theme';
import { infoParts } from '@/lib/workout/routineCard';
import type { RoutineCardProps } from './types';

// A routine on the Workout tab: its exercises, when it was last done and Start.
export function RoutineCard({ routine, history, next, highlight, onPress, onStart, onMore }: RoutineCardProps) {
  const { width } = useWindowDimensions();
  const room = width - 2 * (LAYOUT.screenMargin + LAYOUT.cardPadding) - ROUTINE_CARD_SIZES.startWidth - ROUTINE_CARD_SIZES.startGap;
  const info = infoParts(routine, history, new Date());
  return (
    <Pressable style={({ pressed }) => [styles.card, pressed && styles.pressed]} onPress={onPress}>
      <View style={styles.titleRow}>
        <Text style={[TYPE.titleSemibold, styles.title]} numberOfLines={1}>
          {routine.name}
        </Text>
        <MoreButton onPress={onMore} />
      </View>
      {routine.exerciseNames.length > 0 && (
        <Text style={[TYPE.body, styles.names]} numberOfLines={1}>
          {routine.exerciseNames.join(', ')}
        </Text>
      )}
      {(next || info.length > 0) && (
        <Text style={[TYPE.caption, styles.info]}>
          {next && <Text style={styles.next}>Up next</Text>}
          {next && info.length > 0 && ' · '}
          {info.join(' · ')}
        </Text>
      )}
      <View style={styles.bottom}>
        <ExercisePictures exercises={routine.exercises} room={room} />
        <Button label="Start" size="compact" style={highlight ? styles.start : styles.startQuiet} onPress={onStart} />
      </View>
    </Pressable>
  );
}

const start = { width: ROUTINE_CARD_SIZES.startWidth };
const styles = StyleSheet.create({
  card: {
    marginHorizontal: LAYOUT.screenMargin,
    marginBottom: SPACE.lg,
    padding: LAYOUT.cardPadding,
    borderRadius: RADIUS.card,
    backgroundColor: COLORS.surface,
  },
  pressed: {
    transform: [{ scale: 0.98 }],
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingRight: SPACE.xxs,
  },
  title: {
    flex: 1,
    marginRight: SPACE.md,
  },
  names: {
    color: COLORS.textSecondary,
    lineHeight: LINE_HEIGHTS.normal,
    marginTop: SPACE.xxs,
  },
  info: {
    color: COLORS.textSecondary,
    lineHeight: LINE_HEIGHTS.compact,
    marginTop: SPACE.xxs,
  },
  next: {
    ...TYPE.captionMedium,
    color: COLORS.primary,
  },
  bottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: SPACE.md,
  },
  start,
  startQuiet: { ...start, backgroundColor: COLORS.track },
});
