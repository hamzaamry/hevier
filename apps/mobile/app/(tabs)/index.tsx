import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, FlatList, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useIsFocused, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import Animated, {
  Easing,
  interpolate,
  useAnimatedRef,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useScrollOffset,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { NextWorkout, nextWorkoutHeight } from '@/components/home/NextWorkout';
import { OpenerView } from '@/components/home/Opener';
import { WorkoutRow, WorkoutsEnd, WorkoutsTitle } from '@/components/home/Workouts';
import { useWorkoutMenu } from '@/components/workout/WorkoutMenu';
import { LIST_RENDERING } from '@/constants/limits';
import { HOME_MOTION, SCROLL_EVENTS } from '@/constants/motion';
import { COLORS } from '@/constants/theme';
import { getWorkoutCards } from '@/db/feed/cards';
import { loadOpener } from '@/db/home/opener';
import { getCycle, skipCycle } from '@/db/rotation/cycle';
import { useOnboardingGate } from '@/hooks/useOnboardingGate';
import { useScrolledDivider } from '@/hooks/useScrolledDivider';
import { useStartWorkout } from '@/hooks/useStartWorkout';
import { useTabBarSpace } from '@/hooks/useTabBarSpace';
import { dayLabel, durationLabel } from '@/lib/format/feed';
import { volumeLabel } from '@/lib/format/weight';
import { openerLayout } from '@/lib/home/layout';
import { lastBest, shortNames, usualMinutes } from '@/lib/home/next';
import { shouldPlay } from '@/lib/home/opening';
import { idKey } from '@/lib/misc';
import { getActiveWorkout } from '@/stores/activeWorkoutStore';
import { setTabBarOverWhite } from '@/stores/tabBarStore';
import { useAppUnit } from '@/stores/weightUnits';
import type { WorkoutCardData } from '@/types/feed';
import type { Opener } from '@/types/home';
import type { Cycle } from '@/types/routine';
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';

interface HomeData {
  opener: Opener;
  workouts: WorkoutCardData[]; // newest first
  cycle: Cycle | null;
  now: Date;
  plays: number; // how many times the opening has played: a new one starts it again
}

// Home: your strength as a line with START on its tip, the next workout, then every workout.
export default function HomeTab() {
  const router = useRouter();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const paddingBottom = useTabBarSpace();
  const focused = useIsFocused();
  const still = useReducedMotion();
  const unit = useAppUnit();
  const { start, dialog: startDialog } = useStartWorkout();
  const { onScroll: onListScroll } = useScrolledDivider();
  useOnboardingGate();

  const list = useAnimatedRef<FlatList<WorkoutCardData>>();
  const [data, setData] = useState<HomeData | null>(null);
  const away = useRef(0); // the longest time out of the app since Home was last read
  const load = useCallback(async () => {
    const now = new Date();
    try {
      const [opener, workouts, cycle] = await Promise.all([loadOpener(now), getWorkoutCards(), getCycle()]);
      const play = shouldPlay(workouts.length, away.current);
      away.current = 0;
      if (play) list.current?.scrollToOffset({ offset: 0, animated: false });
      setData((old) => ({ opener, workouts, cycle, now, plays: (old?.plays ?? 0) + (play ? 1 : 0) }));
    } catch (e) {
      console.warn('[home] load failed', e);
    }
  }, [list]);

  // Read again on every visit, and when the app comes back to the front on Home.
  useEffect(() => {
    if (focused) void load();
  }, [focused, load]);
  const leftAt = useRef<number | null>(null);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'background') leftAt.current = Date.now();
      if (state !== 'active' || leftAt.current === null) return;
      away.current = Math.max(away.current, Date.now() - leftAt.current);
      leftAt.current = null;
      if (focused) void load();
    });
    return () => sub.remove();
  }, [focused, load]);

  const { openMenu, menu } = useWorkoutMenu(load);
  const openWorkout = useCallback((id: string) => router.push(`/workout/${id}`), [router]);
  const openWorkoutTab = useCallback(() => router.navigate('/workout'), [router]);
  const openCycle = useCallback(() => router.push('/cycle'), [router]);

  const cycle = data?.cycle ?? null;
  const next = cycle && cycle.routines[cycle.next];
  const openRoutine = useCallback(() => next && router.push(`/workout/routine/${next.id}`), [router, next]);
  // A second tap before the first is saved would skip from the same routine twice.
  const skipping = useRef(false);
  const skip = useCallback(async () => {
    if (!cycle || skipping.current) return;
    skipping.current = true;
    try {
      await skipCycle(cycle);
      const skipped = await getCycle();
      setData((old) => old && { ...old, cycle: skipped });
    } catch (e) {
      console.warn('Skip failed', e);
    } finally {
      skipping.current = false;
    }
  }, [cycle]);

  const opener = data?.opener;
  const layout = useMemo(
    () => opener && openerLayout({ width, height, insets: { top: insets.top, bottom: insets.bottom } }, opener),
    [opener, width, height, insets.top, insets.bottom]
  );
  const scale = layout?.scale ?? 1;
  const workouts = data?.workouts;
  const exercises = useMemo(
    () => (cycle?.nextExercises ?? []).map((exercise) => ({ exercise, best: lastBest(workouts ?? [], exercise.id) })),
    [cycle, workouts]
  );
  const minutes = useMemo(() => (next && workouts ? usualMinutes(workouts, next.name) : null), [next, workouts]);
  const names = useMemo(() => shortNames(cycle?.routines.map((r) => r.name) ?? []), [cycle]);
  const name = cycle && names[cycle.next];
  const skipTo = cycle && names.length > 1 ? names[(cycle.next + 1) % names.length] : null;

  // How far down the page the line is drawn: from START, then ahead of the scroll.
  const scrollY = useScrollOffset(list);
  const startY = layout?.start.y ?? 0;
  const hasWorkouts = !!workouts?.length;
  const drawsAll = still || !hasWorkouts; // too short a page to scroll through
  const head = useDerivedValue(() => {
    const y = scrollY.get();
    const reach = 560 * scale;
    return drawsAll ? Number.MAX_SAFE_INTEGER : y + interpolate(y, [0, 300 * scale], [startY, reach], 'clamp');
  });

  // START's circle grows over the page, then Log Workout covers it.
  const flood = useSharedValue(0);
  const starting = useRef(false);
  const begin = useCallback(async () => {
    if (!next) return openWorkoutTab();
    if (starting.current) return;
    starting.current = true;
    // With a workout running there is a question to answer first.
    if (!still && !(await getActiveWorkout())) {
      flood.set(withTiming(1, { duration: HOME_MOTION.floodMs, easing: Easing.in(Easing.quad) }));
      await wait(HOME_MOTION.floodLeadMs);
    }
    await start(next.id);
    await wait(HOME_MOTION.floodStaysMs);
    flood.set(0);
    starting.current = false;
  }, [next, openWorkoutTab, still, flood, start]);
  const size = layout?.start.size ?? 0;
  const cover = size ? (2.2 * Math.hypot(width, height)) / size : 1;
  const floodStyle = useAnimatedStyle(() => ({
    opacity: flood.get() > 0 ? 1 : 0,
    transform: [{ translateY: -scrollY.get() }, { scale: 1 + (cover - 1) * flood.get() }],
  }));

  const listTop = layout ? layout.height + nextWorkoutHeight(exercises.length, next && !skipTo ? 1 : 2, scale) : 0;
  // Behind the clock, in the colour of the part under it: text never runs through the icons.
  const barStyle = useAnimatedStyle(() => {
    const y = scrollY.get() + insets.top / 2;
    const { height: openerEnd = 0 } = layout ?? {};
    return { backgroundColor: y < openerEnd ? COLORS.primary : y < listTop || !hasWorkouts ? COLORS.background : COLORS.white };
  });
  // White icons can't be read on the white list.
  const [overWhite, setOverWhite] = useState(false);
  const onScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      onListScroll(e);
      const { y } = e.nativeEvent.contentOffset;
      setOverWhite(y > listTop - insets.top / 2);
      setTabBarOverWhite(hasWorkouts && y + height - paddingBottom > listTop);
    },
    [onListScroll, listTop, insets.top, hasWorkouts, height, paddingBottom]
  );
  useEffect(() => {
    if (!focused) setTabBarOverWhite(false);
  }, [focused]);

  const now = data?.now;
  const renderItem = useCallback(
    ({ item }: { item: WorkoutCardData }) => (
      <WorkoutRow
        workout={item}
        scale={scale}
        day={dayLabel(item.startTime, now)}
        amount={item.volumeKg > 0 ? volumeLabel(item.volumeKg, unit) : durationLabel(item.durationSeconds)}
        onOpen={openWorkout}
        onMenu={openMenu}
      />
    ),
    [scale, now, unit, openWorkout, openMenu]
  );

  if (!data || !layout) return <View style={[styles.page, styles.loading]} />;
  const first = data.workouts.at(-1);
  return (
    <View style={styles.page}>
      {focused && <StatusBar style={overWhite && first ? 'dark' : 'light'} />}
      <Animated.FlatList
        ref={list}
        data={data.workouts}
        keyExtractor={idKey}
        renderItem={renderItem}
        onScroll={onScroll}
        scrollEventThrottle={SCROLL_EVENTS.throttleMs}
        ListHeaderComponent={
          <>
            <OpenerView
              key={data.plays}
              opener={data.opener}
              layout={layout}
              width={width}
              animate={data.plays > 0}
              routine={name}
              head={head}
              onStart={begin}
            />
            <NextWorkout
              scale={scale}
              width={width}
              top={layout.height}
              head={head}
              name={name}
              minutes={minutes}
              exercises={exercises}
              skipTo={skipTo}
              onOpen={openRoutine}
              onSkip={skip}
              onOther={openWorkoutTab}
              onCycle={openCycle}
            />
            {first && <WorkoutsTitle count={data.workouts.length} scale={scale} width={width} top={listTop} head={head} />}
          </>
        }
        ListFooterComponent={
          first && (
            <WorkoutsEnd scale={scale} day={dayLabel(first.startTime, now)} onTop={() => list.current?.scrollToOffset({ offset: 0, animated: true })} />
          )
        }
        ListFooterComponentStyle={{ paddingBottom, backgroundColor: first ? COLORS.white : COLORS.background }}
        showsVerticalScrollIndicator={false}
        {...LIST_RENDERING.feed}
      />
      <Animated.View style={[styles.clock, { height: insets.top }, barStyle]} pointerEvents="none" />
      <Animated.View
        style={[
          styles.flood,
          { left: layout.start.x - size / 2, top: layout.start.y - size / 2, width: size, height: size, borderRadius: size / 2 },
          floodStyle,
        ]}
        pointerEvents="none"
      />
      {menu}
      {startDialog}
    </View>
  );
}

const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

const styles = StyleSheet.create({
  page: {
    flex: 1,
    overflow: 'hidden',
    backgroundColor: COLORS.background,
  },
  loading: {
    backgroundColor: COLORS.primary,
  },
  clock: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
  },
  flood: {
    position: 'absolute',
    backgroundColor: COLORS.white,
  },
});
