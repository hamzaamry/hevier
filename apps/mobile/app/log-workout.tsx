import { unitSwitchFor } from '@/stores/weightUnits';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion } from 'react-native-reanimated';
import { Stack, useFocusEffect, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Plus } from 'phosphor-react-native/src/icons/Plus';

import {
  discardActiveWorkout,
  endWin,
  peekActiveWorkout,
  peekWin,
  reloadWorkoutSettings,
  stopSetTimer,
  toggleSetDone,
  useActiveWorkout,
  useUntil,
  useWin,
} from '@/stores/activeWorkoutStore';
import { ClockSheet } from '@/components/workout/ClockSheet';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { DurationSheet } from '@/components/workout/DurationSheet';
import { ReorderExercises } from '@/components/workout/ReorderExercises';
import { useKeyboardHeight } from '@/hooks/useKeyboardHeight';
import { ExerciseMenuSheet } from '@/components/log-workout/ExerciseMenuSheet';
import { HeaviestShow } from '@/components/log-workout/HeaviestShow';
import { LogExercise } from '@/components/log-workout/LogExercise';
import { LogSuperset } from '@/components/log-workout/LogSuperset';
import { page } from '@/components/log-workout/stage';
import { useWinFeel } from '@/components/log-workout/useWinFeel';
import { SupersetBlocks } from '@/components/workout/SupersetBlocks';
import { LogHeader } from '@/components/log-workout/LogHeader';
import { RepsLeftInfoSheet } from '@/components/log-workout/RepsLeftInfoSheet';
import { RestBar, restBarHeight } from '@/components/log-workout/RestBar';
import { WorkoutStatsRow } from '@/components/log-workout/WorkoutStatsRow';
import {
  addSet,
  addToSuperset,
  playSet,
  removeFromSuperset,
  removeSet,
  reorderExercises,
  updateExercise,
  updateSet,
} from '@/components/log-workout/workoutOps';
import type { ExerciseActions, LiftedRow } from '@/components/log-workout/types';
import { RestTimerSheet } from '@/components/set-table/RestTimerSheet';
import { SupersetPickerSheet } from '@/components/set-table/SupersetMenu';
import { SetTypeSheet } from '@/components/set-table/SetTypeSheet';
import { Button } from '@/components/ui/Button';
import { Divider } from '@/components/ui/Divider';
import { Screen } from '@/components/ui/Screen';
import { COLORS } from '@/constants/theme';
import { LAYOUT, SPACE } from '@/constants/layout';
import { ICON_SIZES, LOG_WORKOUT_SIZES, SUPERSET_SIZES } from '@/constants/sizes';
import { DEFAULT_WORKOUT_SETTINGS } from '@/constants/defaults';
import { KEEP_AWAKE_TAGS } from '@/constants/storage';
import { REST_MOTION } from '@/constants/motion';
import { restOf } from '@/db/workoutSettings';
import { useKeepAwake } from '@/hooks/useKeepAwake';
import { hasCompletedSets, workoutStats } from '@/lib/workout/activeWorkout';
import { nextSet, setInHand } from '@/lib/workout/nextSet';
import { loadWinSounds } from '@/lib/prFeedback';
import { openSheets } from '@/modules/pixel-fire';
import { FIRE_CLIPS } from '@/constants/fireClips';
import type { WorkoutSettings } from '@/types/workoutSettings';

// Log Workout: the workout in progress. It is a
// draft saved on every change: ⌄ (or Back) just leaves it running.
// The pieces are in components/log-workout/.

// The rest of its round, below the next set's row.
const ROOM_UNDER_NEXT = 2 * LOG_WORKOUT_SIZES.setRowHeight + SUPERSET_SIZES.nameHeight;

export default function LogWorkout() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const keyboard = useKeyboardHeight();
  const workout = useActiveWorkout();
  const [restFor, setRestFor] = useState<string | null>(null);
  const [setMenu, setSetMenu] = useState<{ exercise: string; set: string } | null>(null);
  const [repsLeftInfo, setRepsLeftInfo] = useState(false);
  const [exerciseMenu, setExerciseMenu] = useState<string | null>(null);
  // Add To Superset: the exercise waiting for its partner.
  const [supersetFor, setSupersetFor] = useState<string | null>(null);
  const [dialog, setDialog] = useState<'discard' | 'empty' | null>(null);
  const [durationOpen, setDurationOpen] = useState(false);
  const [clockOpen, setClockOpen] = useState(false);
  const [reordering, setReordering] = useState(false);
  // Finish already tapped: a second tap would open Save Workout twice.
  const leaving = useRef(false);
  // Workout Settings, read again on coming back from that screen. ✓ reads
  // them from the store, which waits for this read rather than use defaults.
  const [settings, setSettings] = useState<WorkoutSettings>(DEFAULT_WORKOUT_SETTINGS);
  useFocusEffect(
    useCallback(() => {
      leaving.current = false;
      reloadWorkoutSettings().then(setSettings);
    }, [])
  );
  useKeepAwake(settings.keepAwake, KEEP_AWAKE_TAGS.logWorkout);

  // The show of a better set, on ✓ or on a ▶ stopwatch's ■ (the store decides, PR alerts on).
  const win = useWin();
  const still = useReducedMotion();
  const show = still ? null : win;
  useWinFeel(win, still);
  // Heavier than ever: the number is up on the screen until it lands back in this row.
  const [landed, setLanded] = useState<number | null>(null);
  const [liftedRow, setLiftedRow] = useState<LiftedRow | null>(null);
  const lifting = !!show?.heaviest && landed !== show.id;
  const root = useRef<View>(null);
  const scrollY = useRef(0);
  // Where a row is on the page, without the page's own moves. If it can't tell, the big show is over.
  const measure = useCallback((row: View, done: (x: number, y: number) => void) => {
    const giveUp = () => setLanded(peekWin()?.id ?? null);
    if (!root.current) return giveUp();
    // measureLayout leaves the scrolling out.
    row.measureLayout(root.current, (x, y) => done(x, y - scrollY.current), giveUp);
  }, []);
  const [edited, setEdited] = useState<string | null>(null);
  const cam = useAnimatedStyle(() => ({
    transform: [{ translateX: page.x.get() }, { translateY: page.y.get() }, { scale: page.scale.get() }],
  }));
  const winId = win?.id;
  useEffect(() => () => (winId === undefined ? undefined : endWin(winId)), [winId]);
  useEffect(() => {
    openSheets(Object.values(FIRE_CLIPS).map((c) => c.sheet));
    loadWinSounds();
  }, []);

  // Rows call these with their keys; the same functions on every render, so
  // typing in one set redraws only that set's exercise and row.
  const actions = useMemo<ExerciseActions>(
    () => ({
      notes: (exerciseKey, notes) => updateExercise(exerciseKey, (e) => ({ ...e, notes })),
      rest: setRestFor,
      open: (exerciseId) => router.push(`/exercises/${exerciseId}`),
      menu: setExerciseMenu,
      setMenu: (exercise, set) => setSetMenu({ exercise, set }),
      setChange: (exerciseKey, setKey, change) => {
        setEdited(setKey);
        updateSet(exerciseKey, setKey, change);
      },
      toggleDone: (exerciseKey, setKey) =>
        toggleSetDone(exerciseKey, setKey).catch((e) => console.warn('[logWorkout] ✓ failed', e)),
      play: playSet,
      stop: () => stopSetTimer().catch((e) => console.warn('[logWorkout] ■ failed', e)),
      deleteSet: removeSet,
      addSet,
      repsLeftInfo: () => setRepsLeftInfo(true),
      lift: (view) => (view ? measure(view, (x, y) => setLiftedRow({ view, x, y })) : setLiftedRow(null)),
    }),
    [router, measure]
  );
  const openDuration = useCallback(() => setDurationOpen(true), []);

  // The rest bar stays a moment after the rest, to say Go.
  const restEndsAt = workout?.restEndsAt ?? null;
  const resting = useUntil(restEndsAt);
  const restUp = useUntil(restEndsAt === null ? null : restEndsAt + REST_MOTION.goMs);
  const go = restUp && !resting;
  // A tap on the rest bar: its set comes up to the middle of the page.
  const scroll = useRef<ScrollView>(null);
  const nextRow = useRef<View>(null);
  const showNextSet = useCallback(() => {
    if (!root.current) return;
    nextRow.current?.measureLayout(root.current, (_x, y) => scroll.current?.scrollTo({ y: Math.max(0, y - windowHeight * 0.4), animated: true }));
  }, [windowHeight]);

  // A round that opened under the rest bar or the keyboard comes up.
  const keepNextInSight = () => {
    if (!root.current) return;
    const bottom = windowHeight - Math.max(keyboard, restUp ? restBarHeight(insets.bottom) : 0);
    nextRow.current?.measureLayout(root.current, (_x, y) => {
      if (y - scrollY.current > bottom - ROOM_UNDER_NEXT) showNextSet();
    });
  };

  if (!workout) {
    return <Screen />;
  }

  const done = workoutStats(workout).sets;
  const totalSets = workout.exercises.reduce((n, e) => n + e.sets.length, 0);
  const setTimer = workout.setTimer ?? null;
  const rest = restUp && restEndsAt !== null ? { endsAt: restEndsAt, total: workout.restTotal ?? 1 } : null;
  const inHand = setInHand(workout.exercises, edited, workout.lastTicked);
  const next = nextSet(workout.exercises, workout.lastTicked)?.set.key ?? null;
  const lively = settings.prAlert && !still;

  // Finish opens Save Workout, which saves it (app/save-workout.tsx).
  function finish() {
    if (leaving.current) return;
    const w = peekActiveWorkout();
    if (!w || !hasCompletedSets(w)) {
      setDialog('empty');
      return;
    }
    leaving.current = true;
    router.push('/save-workout');
  }

  const restExercise = workout.exercises.find((e) => e.key === restFor);
  const menuSet =
    setMenu && workout.exercises.find((e) => e.key === setMenu.exercise)?.sets.find((s) => s.key === setMenu.set);

  return (
    <Screen>
      <Stack.Screen options={{ headerShown: false }} />
      <Animated.View ref={root} collapsable={false} style={[styles.page, { paddingBottom: keyboard }, cam]}>
        <LogHeader
          workout={workout}
          progress={totalSets ? done / totalSets : 0}
          onBack={() => router.back()}
          onClock={() => setClockOpen(true)}
          onFinish={finish}
        />

        {/* Duration · Volume · Sets stay pinned under the header while the exercises scroll. */}
        <WorkoutStatsRow workout={workout} onDuration={openDuration} />
        <Divider />

        <ScrollView
          ref={scroll}
          contentContainerStyle={{ paddingBottom: restUp ? restBarHeight(insets.bottom) + SPACE.xl : 48 }}
          keyboardShouldPersistTaps="handled"
          onScroll={(e) => {
            scrollY.current = e.nativeEvent.contentOffset.y;
          }}
          scrollEventThrottle={16}>
          <SupersetBlocks
            exercises={workout.exercises}
            keyOf={(e) => e.key}
            renderExercise={(exercise) => (
              <LogExercise
                exercise={exercise}
                settings={settings}
                // Only the exercise whose set is counting down gets the ▶ timer.
                timer={setTimer && exercise.sets.some((s) => s.key === setTimer.setKey) ? setTimer : null}
                actions={actions}
                win={show && exercise.sets.some((s) => s.key === show.setKey) ? show : null}
                lifting={lifting && exercise.sets.some((s) => s.key === show?.setKey)}
                inHand={exercise.sets.some((s) => s.key === inHand) ? inHand : null}
                lively={lively}
                next={exercise.sets.some((s) => s.key === next) ? next : null}
                go={go && exercise.sets.some((s) => s.key === next)}
                nextRow={nextRow}
              />
            )}
            renderSuperset={(members) => (
              <LogSuperset
                exercises={members}
                settings={settings}
                timer={setTimer}
                actions={actions}
                win={show}
                lifting={lifting}
                inHand={inHand}
                lively={lively}
                next={next}
                rest={rest}
                go={go}
                nextRow={nextRow}
                onOpened={keepNextInSight}
              />
            )}
          />

          <Button
            label="Add Exercise"
            size="compact"
            icon={<Plus size={ICON_SIZES.lg} color={COLORS.text} />}
            style={styles.addExercise}
            onPress={() => router.push('/add-exercise')}
          />
          <View style={styles.bottomRow}>
            <Button
              label="Settings"
              variant="secondary"
              size="compact"
              style={styles.settings}
              onPress={() => router.push('/workout-settings')}
            />
            <Button
              label="Discard Workout"
              variant="secondary"
              size="compact"
              danger
              style={styles.discardButton}
              onPress={() => setDialog('discard')}
            />
          </View>
        </ScrollView>

        <RestBar
          up={restUp}
          go={go}
          exercises={workout.exercises}
          lastTicked={workout.lastTicked}
          restEndsAt={workout.restEndsAt}
          restTotal={workout.restTotal}
          insetBottom={insets.bottom}
          onShowSet={showNextSet}
        />
      </Animated.View>

      {lifting && show?.heaviest && liftedRow && (
        <HeaviestShow
          key={show.id}
          climb={show.heaviest}
          row={liftedRow}
          measure={measure}
          onLanded={() => setLanded(show.id)}
          onSkip={() => endWin(show.id)}
        />
      )}

      <ClockSheet visible={clockOpen} onDismiss={() => setClockOpen(false)} />

      <DurationSheet workout={workout} visible={durationOpen} onDismiss={() => setDurationOpen(false)} />

      <RestTimerSheet
        visible={restFor !== null}
        title="Rest Timer"
        value={restExercise ? restOf(restExercise.restSeconds, settings) || null : null}
        // OFF is saved as 0, so it stays off even with a default rest timer.
        onPick={(seconds) => restFor && updateExercise(restFor, (e) => ({ ...e, restSeconds: seconds ?? 0 }))}
        onDismiss={() => setRestFor(null)}
      />

      <SetTypeSheet
        visible={setMenu !== null}
        value={menuSet?.setType}
        onPick={(t) => setMenu && updateSet(setMenu.exercise, setMenu.set, { setType: t })}
        onRemove={() => setMenu && removeSet(setMenu.exercise, setMenu.set)}
        onDismiss={() => setSetMenu(null)}
      />

      <RepsLeftInfoSheet visible={repsLeftInfo} onDismiss={() => setRepsLeftInfo(false)} />

      <ExerciseMenuSheet
        exerciseKey={exerciseMenu}
        exercises={workout.exercises}
        unitSwitch={unitSwitchFor(workout.exercises.find((e) => e.key === exerciseMenu))}
        onDismiss={() => setExerciseMenu(null)}
        onReorder={() => setReordering(true)}
        onReplace={(key) => router.push({ pathname: '/add-exercise', params: { replace: key } })}
        onAddToSuperset={setSupersetFor}
        onRemoveFromSuperset={removeFromSuperset}
      />

      <SupersetPickerSheet
        exerciseKey={supersetFor}
        exercises={workout.exercises}
        onPick={addToSuperset}
        onDismiss={() => setSupersetFor(null)}
      />

      <ReorderExercises
        exercises={workout.exercises}
        visible={reordering}
        onCancel={() => setReordering(false)}
        onDone={(keys) => {
          reorderExercises(keys);
          setReordering(false);
        }}
      />

      <ConfirmDialog
        visible={dialog === 'discard'}
        message="Are you sure you want to discard the workout in progress?"
        confirmLabel="Discard Workout"
        onConfirm={() => {
          setDialog(null);
          discardActiveWorkout();
          router.back();
        }}
        onCancel={() => setDialog(null)}
      />
      <ConfirmDialog
        visible={dialog === 'empty'}
        message="You haven't completed any sets yet. Tap ✓ next to a set when you've done it."
        confirmLabel="OK"
        tone="primary"
        cancelLabel="Discard Workout"
        onConfirm={() => setDialog(null)}
        onCancel={() => setDialog('discard')}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
  },
  addExercise: {
    marginTop: SPACE.lg,
    marginHorizontal: LAYOUT.screenMargin,
  },
  bottomRow: {
    flexDirection: 'row',
    gap: SPACE.lg,
    marginTop: SPACE.lg,
    marginHorizontal: LAYOUT.screenMargin,
  },
  settings: {
    flex: 189.7,
  },
  discardButton: {
    flex: 173.7,
  },
});
