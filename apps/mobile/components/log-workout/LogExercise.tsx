import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowsLeftRight } from 'phosphor-react-native/src/icons/ArrowsLeftRight';
import { Info } from 'phosphor-react-native/src/icons/Info';
import { Plus } from 'phosphor-react-native/src/icons/Plus';
import { Timer } from 'phosphor-react-native/src/icons/Timer';
import { togglePerHand, usePerHand } from '@/stores/perHand';
import { setBadges } from '@/lib/format/setFormat';
import { ExerciseBlockHeader } from '@/components/set-table/ExerciseBlockHeader';
import { OptionRow } from '@/components/set-table/OptionRow';
import { SetTableHeader } from '@/components/set-table/SetTableHeader';
import { Button } from '@/components/ui/Button';
import { COLORS, TYPE } from '@/constants/theme';
import { HIT_SLOPS, LAYOUT, RADIUS, SPACE } from '@/constants/layout';
import { ICON_SIZES, LOG_WORKOUT_SIZES } from '@/constants/sizes';
import { LOG_WORKOUT_LIMITS } from '@/constants/limits';
import { FOOTBALL_RATING_LABELS } from '@/constants/labels';
import { FOOTBALL_RATINGS } from '@/constants/cardio';
import { SET_FIELDS } from '@/constants/setFields';
import { restOf } from '@/db/workoutSettings';
import { restLabel } from '@/lib/format/duration';
import { setRecords } from '@/lib/stats/records';
import { shouldAskRating, shouldAskRepsLeft } from '@/lib/workout/activeWorkout';
import { burningFields, setProgress } from '@/lib/workout/progress';
import { SetRow } from './SetRow';
import { SetShow } from './SetShow';
import type { LogExerciseProps } from './types';
import { useWeightUnit } from '@/stores/weightUnits';

// One exercise of the live workout: header, rest and per-hand rows, the set
// table, the reps-left / how-hard chips and Add Set.
// memo: redrawn only when its exercise (or the settings, or its ▶ timer) changes.
export const LogExercise = memo(function LogExercise({
  exercise,
  settings,
  timer,
  actions,
  hideRest,
  win,
  lifting,
  inHand,
  lively,
  next: nextKey,
  go,
  nextRow,
}: LogExerciseProps) {
  const fields = SET_FIELDS[exercise.type];
  // Dumbbell weight per hand (db/perHand/perHand.ts): its own row switches it; null = no switch.
  const perHand = usePerHand(exercise.exerciseId);
  const unit = useWeightUnit(exercise.exerciseId);
  const last = exercise.sets[exercise.sets.length - 1];
  const badges = setBadges(exercise.sets.map((s) => s.setType));
  const winAt = win ? exercise.sets.findIndex((s) => s.key === win.setKey) : -1;
  // The set in hand burns if ticking it would be a record: the bigger the jump, the bigger the fire.
  const next = inHand && lively ? setProgress(exercise, inHand, !!perHand, unit) : null;
  const burning = next?.records.length
    ? { fields: burningFields(exercise.type, next), clip: next.jump > 0.09 ? ('boxLarge' as const) : next.jump > 0.04 ? ('boxMedium' as const) : ('boxSmall' as const) }
    : null;
  return (
    <View style={styles.exercise}>
      {/* Picture and name open the exercise page, as on the routine page. */}
      <ExerciseBlockHeader
        name={exercise.name}
        catalogueId={exercise.catalogueId}
        notes={exercise.notes}
        onNotes={(notes) => actions.notes(exercise.key, notes)}
        onMenu={() => actions.menu(exercise.key)}
        onOpen={() => actions.open(exercise.exerciseId)}
        foldLongNotes
      />

      {!hideRest && (
      <OptionRow
        icon={<Timer size={ICON_SIZES.lg} weight="light" color={COLORS.primary} />}
        label={`Rest Timer: ${restLabel(restOf(exercise.restSeconds, settings))}`}
        onPress={() => actions.rest(exercise.key)}
      />
      )}

      {perHand !== null && (
        <OptionRow
          icon={<ArrowsLeftRight size={ICON_SIZES.lg} weight="light" color={COLORS.primary} />}
          label={`Weight: ${perHand ? 'Per hand' : 'Total'}`}
          onPress={() => togglePerHand(exercise.exerciseId)}
          style={styles.perHandRow}
        />
      )}

      <SetTableHeader fields={fields} perHand={!!perHand} unit={unit} layout="log" style={styles.tableHeader} />

      <View>
        {exercise.sets.map((set, index) => (
          <SetRow
            key={set.key}
            exerciseKey={exercise.key}
            type={exercise.type}
            set={set}
            badge={badges[index]}
            previous={exercise.previous[index]}
            perHand={!!perHand}
            unit={unit}
            record={set.done && setRecords(exercise.type, exercise.bests ?? null, exercise.sets, set.key).length > 0}
            burning={set.key === inHand ? burning : null}
            push={winAt < 0 || index === winAt ? 0 : 1 / (index - winAt)}
            lively={lively}
            showPlay={exercise.type === 'duration' && settings.inlineTimer}
            timerStartedAt={timer?.setKey === set.key ? timer.startedAt : null}
            go={go && set.key === nextKey}
            rowRef={set.key === nextKey ? nextRow : undefined}
            actions={actions}
          />
        ))}
        {/* After the rows, so its sparks fall over the ones below. */}
        {win && winAt >= 0 && (
          <View style={[styles.show, { top: winAt * LOG_WORKOUT_SIZES.setRowHeight }]} pointerEvents="none">
            <SetShow
              key={win.id}
              win={win}
              lifting={lifting}
              type={exercise.type}
              set={exercise.sets[winAt]}
              badge={badges[winAt]}
              perHand={!!perHand}
              unit={unit}
              onLift={actions.lift}
            />
          </View>
        )}
      </View>

      {/* One tap, or ignore it. Tap again to clear. */}
      {last && shouldAskRepsLeft(fields, last, settings) && (
        <View style={styles.chips}>
          <Pressable style={styles.chipsLabel} onPress={actions.repsLeftInfo} hitSlop={HIT_SLOPS.md}>
            <Text style={styles.hint}>Reps left?</Text>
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

      {last && shouldAskRating(exercise) && (
        <View style={styles.chips}>
          <Text style={[styles.hint, styles.chipsLabel]}>How hard?</Text>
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

      <Button
        label="Add Set"
        variant="secondary"
        size="compact"
        icon={<Plus size={ICON_SIZES.lg} color={COLORS.text} />}
        style={styles.addSet}
        onPress={() => actions.addSet(exercise.key)}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  exercise: {
    paddingTop: SPACE.md,
    paddingBottom: SPACE.lg,
  },
  perHandRow: {
    marginTop: SPACE.sm,
  },
  tableHeader: {
    marginBottom: SPACE.xs,
  },
  show: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: LOG_WORKOUT_SIZES.setRowHeight,
  },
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
  addSet: {
    marginTop: SPACE.lg,
    marginHorizontal: LAYOUT.screenMargin,
  },
});
