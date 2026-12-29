import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, FlatList, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useIsFocused, useNavigation, useRouter } from 'expo-router';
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

import { ClockStrip } from '@/components/home/ClockStrip';
import { NextWorkout, nextWorkoutHeight } from '@/components/home/NextWorkout';
import { OpenerView } from '@/components/home/Opener';
import { Training } from '@/components/home/training/Training';
import { WorkoutRow, WorkoutsEnd, WorkoutsTitle } from '@/components/home/Workouts';
import { Button } from '@/components/ui/Button';
import { useWorkoutMenu } from '@/components/workout/WorkoutMenu';
import { LIST_RENDERING } from '@/constants/limits';
import { HOME_MOTION, SCROLL_EVENTS } from '@/constants/motion';
import { SPACE } from '@/constants/layout';
import { COLORS, TYPE } from '@/constants/theme';
import { getWorkoutCards } from '@/db/feed/cards';
import { loadOpener } from '@/db/home/opener';
import { needsOnboarding } from '@/db/onboarding/onboarding';
import { getCycle, skipCycle } from '@/db/rotation/cycle';
import { useOnboardingGate } from '@/hooks/useOnboardingGate';
import { useScrolledDivider } from '@/hooks/useScrolledDivider';
import { useStartWorkout } from '@/hooks/useStartWorkout';
import { useTabBarSpace } from '@/hooks/useTabBarSpace';
import { daysBetween } from '@/lib/date';
import { dayLabel, durationLabel } from '@/lib/format/feed';
import { volumeLabel } from '@/lib/format/weight';
import { openerLayout } from '@/lib/home/layout';
import { cardsOf, lastBest, shortNames, usualMinutes } from '@/lib/home/next';
import { markHomeShown, shouldPlay, wasLaunchPlayed } from '@/lib/home/opening';
import { idKey } from '@/lib/misc';
import { getActiveWorkout, useActiveWorkoutSelect } from '@/stores/activeWorkoutStore';
import { setTabBarOverWhite } from '@/stores/tabBarStore';
import { useAppUnit } from '@/stores/weightUnits';
import type { WorkoutCardData } from '@/types/feed';
import type { Opener } from '@/types/home';
import type { Cycle } from '@/types/routine';
import type { ActiveWorkout } from '@/types/workout';
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';

interface HomeData {
  opener: Opener;
  workouts: WorkoutCardData[]; // newest first
  cycle: Cycle | null;
  now: Date; // the same one all day, or every row would be drawn again on each visit
  plays: number; // how many times the opening has played: a new one starts it again
}

// Home: the workout while one runs, else what comes next.
export default function HomeTab() {
  const running = useActiveWorkoutSelect(isRunning);
  const [starting, setStarting] = useState(false); // START's white still covers the page
  return running && !starting ? <Training /> : <NextUp onStarting={setStarting} />;
}

function isRunning(workout: ActiveWorkout | null) {
  return workout !== null;
}

// Your strength as a line with START on its tip, the next workout, then every workout.
function NextUp({ onStarting }: { onStarting: (starting: boolean) => void }) {
  const router = useRouter();
  const navigation = useNavigation();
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
  const [failed, setFailed] = useState(false);
  const away = useRef(0); // the longest time out of the app since Home was last read
  const reads = useRef(0);
  const load = useCallback(async () => {
    const now = new Date();
    const read = ++reads.current;
    try {
      const [opener, workouts, cycle, asking] = await Promise.all([
        loadOpener(now),
        getWorkoutCards(),
        readCycle(),
        read === 1 && needsOnboarding().catch(() => false), // its questions are about to cover Home
      ]);
      // A slower, older read would bring back what changed since (a skipped routine).
      if (read !== reads.current) return;
      // Covered, the opening would play unseen: Home reads again on the next visit.
      if (asking || !navigation.isFocused()) return;
      const play = shouldPlay(workouts.length, away.current);
      away.current = 0;
      if (play) list.current?.scrollToOffset({ offset: 0, animated: false });
      setData((old) => ({
        opener,
        workouts,
        cycle: cycle === undefined ? (old?.cycle ?? null) : cycle,
        now: old && daysBetween(old.now.getTime(), now.getTime()) === 0 ? old.now : now,
        plays: (old?.plays ?? 0) + (play ? 1 : 0),
      }));
    } catch (e) {
      console.warn('[home] load failed', e);
      setFailed(true);
    }
  }, [list, navigation]);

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

  useEffect(() => {
    if (data || failed) markHomeShown();
  }, [data, failed]);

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
      await load();
    } catch (e) {
      console.warn('Skip failed', e);
    } finally {
      skipping.current = false;
    }
  }, [cycle, load]);

  const opener = data?.opener;
  const layout = useMemo(
    () => opener && openerLayout({ width, height, insets: { top: insets.top, bottom: insets.bottom } }, opener),
    [opener, width, height, insets.top, insets.bottom]
  );
  const scale = layout?.scale ?? 1;
  const workouts = data?.workouts;
  const exercises = useMemo(() => {
    const routine = cycle?.nextExercises ?? [];
    const short = shortNames(routine.map((e) => e.name));
    return routine.map((exercise, i) => ({ exercise, name: short[i], best: lastBest(workouts ?? [], exercise.id) }));
  }, [cycle, workouts]);
  const minutes = useMemo(() => (next && workouts ? usualMinutes(cardsOf(workouts, next)) : null), [next, workouts]);
  const names = useMemo(() => shortNames(cycle?.routines.map((r) => r.name) ?? []), [cycle]);
  const name = cycle && names[cycle.next];
  const skipTo = cycle && names.length > 1 ? names[(cycle.next + 1) % names.length] : null;

  const listTop = layout ? layout.height + nextWorkoutHeight(exercises.length, next && !skipTo ? 1 : 2, scale) : 0;
  // How far down the page the line is drawn: from START, and all that is on screen once the
  // list comes in, whose rows have their line already.
  const scrollY = useScrollOffset(list);
  const startY = layout?.start.y ?? 0;
  const hasWorkouts = !!workouts?.length;
  const landed = useSharedValue(0);
  const listAt = Math.max(60 * scale, listTop - height);
  const head = useDerivedValue(() => {
    const y = scrollY.get();
    if (still) return Number.MAX_SAFE_INTEGER;
    if (hasWorkouts) return y + interpolate(y, [0, listAt], [startY, height], 'clamp');
    // Too short a page to scroll through: the line runs down it when START lands.
    return landed.get() < 1 ? startY + landed.get() * (height - startY) : Number.MAX_SAFE_INTEGER;
  });

  // START's circle grows over the page, then Log Workout covers it.
  const flood = useSharedValue(0);
  const starting = useRef(false);
  const begin = useCallback(async () => {
    if (!next) return openWorkoutTab();
    if (starting.current) return;
    starting.current = true;
    onStarting(true);
    // With a workout running there is a question to answer first.
    if (!still && !(await getActiveWorkout())) {
      flood.set(withTiming(1, { duration: HOME_MOTION.floodMs, easing: Easing.in(Easing.quad) }));
      await wait(HOME_MOTION.floodLeadMs);
    }
    await start(next.id);
    await wait(HOME_MOTION.floodStaysMs);
    flood.set(0);
    starting.current = false;
    onStarting(false);
  }, [next, openWorkoutTab, still, flood, start, onStarting]);
  const size = layout?.start.size ?? 0;
  const cover = size ? (2.2 * Math.hypot(width, height)) / size : 1;
  const floodStyle = useAnimatedStyle(() => ({
    opacity: flood.get() > 0 ? 1 : 0,
    transform: [{ translateY: -scrollY.get() }, { scale: 1 + (cover - 1) * flood.get() }],
  }));

  // White icons can't be read on the white list.
  const [overWhite, setOverWhite] = useState(false);
  const [barOverWhite, setBarOverWhite] = useState(false);
  const scrolledTo = useRef(0);
  const seeWhite = useCallback(() => {
    setOverWhite(hasWorkouts && scrolledTo.current > listTop - insets.top / 2);
    setBarOverWhite(hasWorkouts && scrolledTo.current + height > listTop);
  }, [listTop, insets.top, hasWorkouts, height]);
  useEffect(seeWhite, [seeWhite]); // the list also moves without a scroll: Skip, another screen size
  const onScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      onListScroll(e);
      scrolledTo.current = e.nativeEvent.contentOffset.y;
      seeWhite();
    },
    [onListScroll, seeWhite]
  );
  useEffect(() => {
    setTabBarOverWhite(focused && barOverWhite);
    return () => setTabBarOverWhite(false); // a workout started from the list takes its place
  }, [focused, barOverWhite]);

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

  if (!data || !layout) {
    return (
      <View style={[styles.page, styles.loading]}>
        {failed && (
          <>
            <Text style={TYPE.titleSemibold}>Your workouts couldn’t be read.</Text>
            <Button label="Try again" variant="secondary" onPress={load} />
          </>
        )}
      </View>
    );
  }
  const first = data.workouts.at(-1);
  return (
    <View style={styles.page}>
      {focused && <StatusBar style={overWhite ? 'dark' : 'light'} />}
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
              waitMs={data.plays === 1 && !wasLaunchPlayed() ? HOME_MOTION.splashFadeMs : 0}
              focused={focused}
              routine={name}
              head={head}
              landed={landed}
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
        {...LIST_RENDERING.homeRows}
      />
      <ClockStrip height={insets.top} scrollY={scrollY} openerEnd={layout.height} listTop={first ? listTop : Infinity} />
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

// undefined when it can't be read. START works without the cycle too: it opens the Workout tab.
function readCycle(): Promise<Cycle | null | undefined> {
  return getCycle().catch((e) => {
    console.warn('[home] cycle failed', e);
    return undefined;
  });
}

const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

const styles = StyleSheet.create({
  page: {
    flex: 1,
    overflow: 'hidden',
    backgroundColor: COLORS.background,
  },
  loading: {
    justifyContent: 'center',
    padding: SPACE.xl,
    gap: SPACE.xl,
    backgroundColor: COLORS.primary,
  },
  flood: {
    position: 'absolute',
    backgroundColor: COLORS.white,
  },
});
