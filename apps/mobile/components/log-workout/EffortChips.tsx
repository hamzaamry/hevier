import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Info } from 'phosphor-react-native/src/icons/Info';

import { FOOTBALL_RATINGS } from '@/constants/cardio';
import { FOOTBALL_RATING_LABELS } from '@/constants/labels';
import { HIT_SLOPS, LAYOUT, RADIUS, SPACE } from '@/constants/layout';
import { LOG_WORKOUT_LIMITS } from '@/constants/limits';
import { SET_FIELDS } from '@/constants/setFields';
import { ICON_SIZES, LOG_WORKOUT_SIZES } from '@/constants/sizes';
import { COLORS, TYPE } from '@/constants/theme';
import { shouldAskRating, shouldAskRepsLeft } from '@/lib/workout/activeWorkout';
import type { EffortChipsProps } from './types';

// "Reps left?" and "How hard?" once an exercise's last set is ticked: one tap, or ignore it. Tap again to clear.
export function EffortChips({ exercise, settings, actions, letter }: EffortChipsProps) {
  const last = exercise.sets.at(-1);
  if (!last) return null;
  const named = letter ? `${letter}  ` : '';
  return (
    <>
      {shouldAskRepsLeft(SET_FIELDS[exercise.type], last, settings) && (
        <View style={styles.chips}>
          <Pressable style={styles.chipsLabel} onPress={actions.repsLeftInfo} hitSlop={HIT_SLOPS.md}>
            <Text style={styles.hint}>{`${named}Reps left?`}</Text>
            <Info size={ICON_SIZES.sm} color={COLORS.textSecondary} />
          </Pressable>
          {LOG_WORKOUT_LIMITS.repsLeftChoices.map((n) => (
            <Pressable
              key={n}
              style={[styles.chip, last.rir === n && styles.chipOn]}
              onPress={() => actions.setChange(exercise.key, last.key, { rir: last.rir === n ? null : n })}
              hitSlop={HIT_SLOPS.xs}>
              <Text style={styles.chipText}>{n === 4 ? '4+' : n}</Text>
            </Pressable>
          ))}
        </View>
      )}

      {shouldAskRating(exercise) && (
        <View style={styles.chips}>
          <Text style={[styles.hint, styles.chipsLabel]}>{`${named}How hard?`}</Text>
          {FOOTBALL_RATINGS.map((r) => (
            <Pressable
              key={r}
              style={[styles.chip, styles.ratingChip, last.rating === r && styles.chipOn]}
              onPress={() => actions.setChange(exercise.key, last.key, { rating: last.rating === r ? null : r })}
              hitSlop={HIT_SLOPS.xs}>
              <Text style={styles.chipText}>{FOOTBALL_RATING_LABELS[r]}</Text>
            </Pressable>
          ))}
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  chips: {
    marginTop: SPACE.sm,
    marginHorizontal: LAYOUT.screenMargin,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
  },
  chipsLabel: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.xs,
  },
  hint: {
    ...TYPE.callout,
    color: COLORS.textSecondary,
  },
  chip: {
    width: LOG_WORKOUT_SIZES.repsLeftChipWidth,
    height: LOG_WORKOUT_SIZES.repsLeftChipHeight,
    borderRadius: RADIUS.round,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
  },
  ratingChip: {
    width: undefined,
    paddingHorizontal: SPACE.md,
  },
  chipOn: {
    backgroundColor: COLORS.primary,
  },
  chipText: {
    ...TYPE.callout,
  },
});
