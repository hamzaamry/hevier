import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useIsFocused, useRouter } from 'expo-router';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSpring } from 'react-native-reanimated';
import { CaretUp } from 'phosphor-react-native/src/icons/CaretUp';
import { TrashSimple } from 'phosphor-react-native/src/icons/TrashSimple';

import { discardActiveWorkout, useActiveWorkoutSelect, useNow, useUntil } from '@/stores/activeWorkoutStore';
import { ConfirmDialog } from './ConfirmDialog';
import { Glass } from './Glass';
import { clock, elapsedLabel } from '@/lib/format/duration';
import { currentExerciseName, elapsedSeconds } from '@/lib/workout/activeWorkout';
import { COLORS, TYPE } from '@/constants/theme';
import { HIT_SLOPS, RADIUS, SPACE } from '@/constants/layout';
import { TAB_BAR_MOTION } from '@/constants/motion';
import { ICON_SIZES, TAB_BAR_SIZES, WORKOUT_PILL_SIZES } from '@/constants/sizes';
import { useTabBarBottom } from '@/hooks/useTabBarSpace';
import { secondsUntil } from '@/lib/date';
import type { ActiveWorkout } from '@/types/workout';
import type { PillTimeProps, WorkoutPillProps } from './types';

// The floating workout pill: glass like the tab bar, just above it while a workout runs, and
// beside it once the bar is shrunk. ^ (or the text) reopens Log Workout; the bin discards it
// after asking. Shows "Rest 02:45" during a rest. It only follows what it shows (samePill), so
// typing in a set doesn't redraw it.
export function WorkoutPill({ page, small, hidden }: WorkoutPillProps) {
  const router = useRouter();
  const workout = useActiveWorkoutSelect(wholeWorkout, samePill);
  const [discarding, setDiscarding] = useState(false);
  const resting = useUntil(workout?.restEndsAt ?? null);
  const open = useCallback(() => router.push('/log-workout'), [router]);
  const { width: screen } = useWindowDimensions();
  const bottom = useTabBarBottom();

  // 0 inside the bar, 1 in its place. It leaves the bar the first time a tab other than Home is
  // seen with the workout running.
  const out = useSharedValue(0);
  const seen = useIsFocused();
  const started = workout?.startTime;
  const shownFor = useRef<typeof started>(undefined);
  useEffect(() => {
    if (started === undefined || hidden) {
      shownFor.current = undefined;
      out.set(0);
    } else if (seen && shownFor.current !== started) {
      shownFor.current = started;
      out.set(0);
      out.set(withDelay(TAB_BAR_MOTION.splitDelayMs, withSpring(1, TAB_BAR_MOTION.split)));
    }
  }, [seen, started, hidden, out]);

  const place = useAnimatedStyle(() => {
    const s = small.get();
    const o = out.get();
    const beside = SPACE.lg + TAB_BAR_SIZES.height + SPACE.sm;
    const left = WORKOUT_PILL_SIZES.margin + (beside - WORKOUT_PILL_SIZES.margin) * s;
    const right = WORKOUT_PILL_SIZES.margin;
    const barLeft = (screen - TAB_BAR_SIZES.width) / 2;
    return {
      left: barLeft + (left - barLeft) * o,
      right: barLeft + (right - barLeft) * o,
      bottom: bottom + (TAB_BAR_SIZES.height + SPACE.sm) * (1 - s) * o,
      opacity: Math.min(1, o * 3),
    };
  });
  const inside = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, (out.get() - 0.5) * 2)) }));

  if (!workout || hidden) return null;
  return (
    <>
      <Animated.View style={[styles.workoutPill, place]}>
        <Glass page={page} />
        <Animated.View style={[styles.inside, inside]}>
          <Pressable style={styles.pillButton} onPress={open} hitSlop={HIT_SLOPS.xs} accessibilityLabel="Open workout">
            <CaretUp size={ICON_SIZES.lg} color={COLORS.text} />
          </Pressable>
          <Pressable style={styles.pillText} onPress={open}>
            <View style={styles.pillTitleRow}>
              <Text style={styles.pillTitle}>{resting ? 'Rest' : 'Workout'} </Text>
              <PillTime workout={workout} resting={resting} />
            </View>
            <Text style={styles.pillExercise} numberOfLines={1}>
              {(resting && workout.restExercise) || currentExerciseName(workout) || workout.title}
            </Text>
          </Pressable>
          <Pressable style={styles.pillButton} onPress={() => setDiscarding(true)} hitSlop={HIT_SLOPS.xs} accessibilityLabel="Discard workout">
            <TrashSimple size={ICON_SIZES.lg} color={COLORS.text} />
          </Pressable>
        </Animated.View>
      </Animated.View>
      <ConfirmDialog
        visible={discarding}
        message="Are you sure you want to discard the workout in progress?"
        confirmLabel="Discard Workout"
        onConfirm={() => {
          setDiscarding(false);
          discardActiveWorkout();
        }}
        onCancel={() => setDiscarding(false)}
      />
    </>
  );
}

// The only part that changes every second.
const PillTime = memo(function PillTime({ workout, resting }: PillTimeProps) {
  const now = useNow();
  return (
    <Text style={styles.pillTime}>
      {resting
        ? clock(secondsUntil(workout.restEndsAt ?? now, now))
        : elapsedLabel(elapsedSeconds(workout, now))}
    </Text>
  );
});

function wholeWorkout(workout: ActiveWorkout | null) {
  return workout;
}

// What the pill shows; any other change keeps the copy it already has.
function samePill(a: ActiveWorkout | null, b: ActiveWorkout | null) {
  if (a === b) return true;
  if (!a || !b) return false;
  return (
    a.title === b.title &&
    a.startTime === b.startTime &&
    a.pausedAt === b.pausedAt &&
    a.pausedSeconds === b.pausedSeconds &&
    a.restEndsAt === b.restEndsAt &&
    a.restExercise === b.restExercise &&
    currentExerciseName(a) === currentExerciseName(b)
  );
}

const styles = StyleSheet.create({
  workoutPill: {
    position: 'absolute',
    height: TAB_BAR_SIZES.height,
  },
  inside: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACE.sm,
  },
  pillButton: {
    width: WORKOUT_PILL_SIZES.button,
    height: WORKOUT_PILL_SIZES.button,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.glassButton,
  },
  pillText: {
    flex: 1,
    marginHorizontal: SPACE.md,
  },
  pillTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  pillTitle: {
    ...TYPE.calloutSemibold,
  },
  pillTime: {
    ...TYPE.callout,
  },
  pillExercise: {
    ...TYPE.callout,
    color: COLORS.iconMuted,
  },
});
