import { memo } from 'react';
import { Image, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { ImageSquare } from 'phosphor-react-native/src/icons/ImageSquare';
import { Play } from 'phosphor-react-native/src/icons/Play';

import { ExercisePictures } from '@/components/exercises/ExercisePictures';
import { MoreButton } from '@/components/routines/RoutineList';
import { LAYOUT, RADIUS, SPACE } from '@/constants/layout';
import { WORKOUT_CARD_SIZES } from '@/constants/sizes';
import { COLORS, LINE_HEIGHTS, TYPE, withAlpha } from '@/constants/theme';
import { workoutInfo } from '@/lib/format/feed';
import { shortNames } from '@/lib/home/next';
import { mediaUri } from '@/lib/workoutMedia';
import { useAppUnit } from '@/stores/weightUnits';
import type { MediaItem } from '@/types/workout';
import type { WorkoutCardProps } from './types';

// A past workout on Profile, like the routine cards of the Workout tab.
// Memoized with id-based callbacks, so a long list doesn't redraw every card.
export const WorkoutCard = memo(function WorkoutCard({ workout, when, onOpen, onMenu }: WorkoutCardProps) {
  const { width } = useWindowDimensions();
  const unit = useAppUnit();
  const { title, exercises, cover } = workout;
  // "Football" with one exercise, Football: nothing more to say.
  const named = exercises.length === 1 && exercises[0].name === title;
  return (
    <Pressable style={({ pressed }) => [styles.card, pressed && styles.pressed]} onPress={() => onOpen(workout.id)}>
      <View style={styles.titleRow}>
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
        <MoreButton onPress={() => onMenu(workout.id)} />
      </View>
      {exercises.length > 0 && !named && (
        <Text style={styles.names} numberOfLines={1}>
          {shortNames(exercises.map((e) => e.name)).join(', ')}
        </Text>
      )}
      <Text style={styles.info}>{workoutInfo(workout, when, unit)}</Text>
      {exercises.length > 0 && !named && (
        <View style={styles.pictures}>
          <ExercisePictures exercises={exercises} room={width - 2 * (LAYOUT.screenMargin + LAYOUT.cardPadding)} />
        </View>
      )}
      {cover && <WorkoutCover cover={cover} count={workout.mediaCount} />}
    </Pressable>
  );
});

// The card's cover: the workout's chosen photo or video, else its first photo
// (lib/workout/cover.ts), and a count of the ones it doesn't show.
function WorkoutCover({ cover, count }: { cover: MediaItem; count: number }) {
  return (
    <View style={styles.cover}>
      {cover.kind === 'photo' ? (
        <Image source={{ uri: mediaUri(cover.file) }} style={styles.coverImage} resizeMode="cover" />
      ) : (
        <View style={[styles.coverImage, styles.coverVideo]}>
          <Play size={WORKOUT_CARD_SIZES.coverPlayIcon} weight="fill" color={COLORS.text} />
        </View>
      )}
      {count > 1 && (
        <View style={styles.coverBadge}>
          <ImageSquare size={WORKOUT_CARD_SIZES.coverBadgeIcon} color={COLORS.text} />
          <Text style={styles.coverBadgeLabel}>+{count - 1}</Text>
        </View>
      )}
    </View>
  );
}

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
    ...TYPE.titleSemibold,
    flex: 1,
    marginRight: SPACE.md,
  },
  names: {
    ...TYPE.body,
    lineHeight: LINE_HEIGHTS.normal,
    marginTop: SPACE.xxs,
    color: COLORS.textSecondary,
  },
  info: {
    ...TYPE.small,
    lineHeight: LINE_HEIGHTS.snug,
    marginTop: SPACE.xxs,
    color: COLORS.textSecondary,
  },
  pictures: {
    marginTop: SPACE.md,
  },
  cover: {
    marginTop: SPACE.md,
    width: '100%', // with the margin alone, the ratio makes it narrower than the card
    aspectRatio: WORKOUT_CARD_SIZES.coverAspect,
    borderRadius: RADIUS.md,
    overflow: 'hidden',
    backgroundColor: COLORS.raised,
  },
  coverImage: {
    width: '100%',
    height: '100%',
  },
  coverVideo: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  coverBadge: {
    position: 'absolute',
    right: WORKOUT_CARD_SIZES.coverBadgeOffset,
    bottom: WORKOUT_CARD_SIZES.coverBadgeOffset,
    height: WORKOUT_CARD_SIZES.coverBadgeHeight,
    paddingHorizontal: WORKOUT_CARD_SIZES.coverBadgePadding,
    borderRadius: RADIUS.round,
    flexDirection: 'row',
    alignItems: 'center',
    gap: WORKOUT_CARD_SIZES.coverBadgeGap,
    backgroundColor: withAlpha(COLORS.black, 0.6),
  },
  coverBadgeLabel: {
    ...TYPE.captionMedium,
    color: COLORS.text,
  },
});
