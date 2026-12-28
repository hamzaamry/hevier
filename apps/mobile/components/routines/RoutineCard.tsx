import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { MoreButton } from './RoutineList';
import { ExerciseThumb } from '@/components/exercises/ExerciseThumb';
import { Button } from '@/components/ui/Button';
import { LAYOUT, RADIUS, SPACE } from '@/constants/layout';
import { ROUTINE_CARD_SIZES } from '@/constants/sizes';
import { COLORS, LINE_HEIGHTS, TYPE } from '@/constants/theme';
import { infoParts, picturesFor } from '@/lib/workout/routineCard';
import type { RoutineCardProps } from './types';

// A routine on the Workout tab: its exercises, when it was last done and Start.
export function RoutineCard({ routine, history, next, highlight, onPress, onStart, onMore }: RoutineCardProps) {
  const { width } = useWindowDimensions();
  const { shown, more } = picturesFor(routine.exercises.length, width - 2 * LAYOUT.screenMargin);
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
        <View style={styles.pictures}>
          {routine.exercises.slice(0, shown).map((exercise, i) => (
            <View key={i} style={styles.ring}>
              <ExerciseThumb catalogueId={exercise.catalogueId} media={exercise.media} size={ROUTINE_CARD_SIZES.picture} onCard />
            </View>
          ))}
          {more > 0 && (
            <View style={[styles.ring, styles.more]}>
              <Text style={TYPE.captionMedium} maxFontSizeMultiplier={1.2}>
                +{more}
              </Text>
            </View>
          )}
        </View>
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
  pictures: {
    flexDirection: 'row',
    marginLeft: -ROUTINE_CARD_SIZES.ring,
  },
  // The card's own colour around each picture, so the overlapping ones stay apart.
  ring: {
    padding: ROUTINE_CARD_SIZES.ring,
    marginRight: ROUTINE_CARD_SIZES.pictureStep - ROUTINE_CARD_SIZES.picture - 2 * ROUTINE_CARD_SIZES.ring,
    borderRadius: RADIUS.round,
    backgroundColor: COLORS.surface,
  },
  more: {
    width: ROUTINE_CARD_SIZES.picture + 2 * ROUTINE_CARD_SIZES.ring,
    height: ROUTINE_CARD_SIZES.picture + 2 * ROUTINE_CARD_SIZES.ring,
    borderWidth: ROUTINE_CARD_SIZES.ring,
    borderColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.track,
  },
  start,
  startQuiet: { ...start, backgroundColor: COLORS.track },
});
