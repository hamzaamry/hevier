import { StyleSheet, Text, View } from 'react-native';

import { ExerciseThumb } from './ExerciseThumb';
import { RADIUS } from '@/constants/layout';
import { ROUTINE_CARD_SIZES } from '@/constants/sizes';
import { COLORS, TYPE } from '@/constants/theme';
import { picturesIn } from '@/lib/workout/routineCard';
import type { ExercisePicturesProps } from './types';

// A card's row of round exercise pictures, as many as fit in `room`, then "+3".
export function ExercisePictures({ exercises, room }: ExercisePicturesProps) {
  const { shown, more } = picturesIn(exercises.length, room);
  return (
    <View style={styles.pictures}>
      {exercises.slice(0, shown).map((exercise, i) => (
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
  );
}

const styles = StyleSheet.create({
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
});
