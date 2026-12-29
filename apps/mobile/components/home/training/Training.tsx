import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PixelRatio, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useFocusEffect, useIsFocused, useRouter } from 'expo-router';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { HeaderPillButton, InnerHeader } from '@/components/ui/InnerHeader';
import { SPACE } from '@/constants/layout';
import { SCROLL_EVENTS, TRAINING_MOTION as M } from '@/constants/motion';
import { TAB_BAR_SIZES, TRAINING_SIZES as S } from '@/constants/sizes';
import { COLORS, FONTS } from '@/constants/theme';
import { useTabBarBottom } from '@/hooks/useTabBarSpace';
import { exerciseUnit } from '@/lib/format/weightUnit';
import { homeTextWidth } from '@/lib/home/layout';
import { ADD, leftLine, scoreLine, trainingOf, trainingPlaces } from '@/lib/home/training';
import { elapsedSeconds, endOfLastSet, hasCompletedSets, pauseTimer, resumeTimer } from '@/lib/workout/activeWorkout';
import { discardActiveWorkout, peekActiveWorkout, updateActiveWorkout, useActiveWorkout, useActiveWorkoutSelect, useNow, useUntil } from '@/stores/activeWorkoutStore';
import { usePerHandOn } from '@/stores/perHand';
import { setTabBarAway } from '@/stores/tabBarStore';
import { useUnitSettings } from '@/stores/weightUnits';
import type { Training as TrainingData } from '@/types/training';
import type { ActiveWorkout } from '@/types/workout';
import { Gap } from './Gap';
import { placeOf } from './glide';
import { MainButton } from './MainButton';
import { BlockRow, SetLine, Under } from './Rows';
import type { MainButtonProps } from './types';
import { useGlide } from './useGlide';

// Home while a workout runs: one line down through every exercise and set, blue as far as you
// are. Only the exercise you're on is open, its next set big. A rest is the gap before it.
export function Training() {
  const [workout, setWorkout] = useState(peekActiveWorkout);
  const focused = useIsFocused();
  return (
    <>
      {/* Not while Log Workout covers it: back here, it all glides to what changed. */}
      {focused && <Follow onChange={setWorkout} />}
      {workout && <Page workout={workout} focused={focused} />}
    </>
  );
}

function Follow({ onChange }: { onChange: (workout: ActiveWorkout) => void }) {
  const workout = useActiveWorkout();
  const back = useRef(true);
  useEffect(() => {
    if (!workout) return;
    const t = setTimeout(() => {
      back.current = false;
      onChange(workout);
    }, back.current ? M.backMs : 0);
    return () => clearTimeout(t);
  }, [workout, onChange]);
  return null;
}

function Page({ workout, focused }: { workout: ActiveWorkout; focused: boolean }) {
  const router = useRouter();
  const still = useReducedMotion();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const bottom = useTabBarBottom();
  const s = Math.min(width / 360, height / 720); // as the rest of Home

  const { restEndsAt, restTotal } = workout;
  const resting = useUntil(restEndsAt);
  const go = useUntil(restEndsAt === null ? null : restEndsAt + M.goMs) && !resting;
  // From the workout as it is now: `workout` can be an hour old, back from Log Workout.
  const since = useActiveWorkoutSelect(quietSince);
  const fresh = useUntil(since === null ? null : since + M.leftOpenMs);
  const left = since !== null && !fresh && !resting && !go;
  const rest = useMemo(
    () => ((resting || go) && restEndsAt !== null ? { endsAt: restEndsAt, total: restTotal ?? 1 } : null),
    [resting, go, restEndsAt, restTotal]
  );

  const perHand = usePerHandOn();
  const units = useUnitSettings();
  const training = useMemo(
    () => trainingOf(workout, (id) => ({ perHand: perHand.has(id), unit: exerciseUnit(id, units) })),
    [workout, perHand, units]
  );
  const { blocks, next } = training;
  const [folded, setFolded] = useState(false);
  const gap = rest ? S.rest : left ? S.leftOpen : 0;
  const layout = useMemo(() => trainingPlaces(training, gap, folded), [training, gap, folded]);
  const open = next?.block ?? -1;
  const { first, last } = layout;
  const { glide, tip, late, list, startsAt, onScroll, onDrag, follow } = useGlide({
    places: layout.places,
    scrollTo: layout.scrollTo * s,
    scale: s,
    step: `${next?.key} ${training.last}`,
    from: training.last ?? first,
    to: next?.key ?? last,
    rest: resting ? rest : null,
    finished: !next,
  });
  // An exercise that closes keeps its sets until they are folded in.
  const before = useBefore(useMemo(() => ({ open, height: layout.height }), [open, layout.height]), M.settledMs);

  const grey = useAnimatedStyle(() => line(placeOf(glide, first).y, placeOf(glide, last).y, s));
  const blue = useAnimatedStyle(() => line(placeOf(glide, first).y, tip.get(), s));
  const tipDot = useAnimatedStyle(() => ({ transform: [{ translateY: tip.get() * s }] }));

  // Finish: all of it folds into the line while the button travels up to be Save.
  const page = useRef<View>(null);
  const save = useRef<View>(null);
  const away = useSharedValue(0);
  const [target, setTarget] = useState<MainButtonProps['target']>(null);
  const leaving = useRef(false); // a second tap must not open a page twice
  const push = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const paused = useRef<number | null>(null);
  useFocusEffect(
    useCallback(() => {
      const unfold = () => {
        leaving.current = false;
        setFolded(false);
        setTabBarAway(false);
        away.set(withTiming(0, { duration: M.backAgainMs, easing: Easing.inOut(Easing.quad) }));
        const since = paused.current;
        paused.current = null;
        if (since !== null) void updateActiveWorkout((w) => resumeTimer(w, since));
      };
      unfold();
      return () => {
        // Another tab, before Save Workout opened: it must not open over that one.
        if (push.current === undefined) return;
        clearTimeout(push.current);
        push.current = undefined;
        unfold();
      };
    }, [away])
  );
  useEffect(() => () => setTabBarAway(false), []);

  function finish() {
    if (leaving.current || !page.current) return;
    leaving.current = true;
    follow();
    const live = peekActiveWorkout();
    const end = left && live ? endOfLastSet(live) : null;
    if (end !== null) {
      paused.current = end;
      void updateActiveWorkout((w) => pauseTimer(w, end));
    }
    push.current = setTimeout(
      () => {
        push.current = undefined;
        router.push({ pathname: '/save-workout', params: { from: 'home' } });
      },
      still ? 0 : M.leaveMs
    );
    save.current?.measureLayout(page.current, (x, y, w, h) => {
      setTarget({ left: x, top: y, width: w - SPACE.lg, height: h });
      setFolded(true);
      setTabBarAway(true);
      away.set(withTiming(1, { duration: M.leaveMs, easing: Easing.bezier(0.45, 0.05, 0.15, 1) }));
    });
  }
  function resume() {
    if (leaving.current) return;
    leaving.current = true;
    router.push('/log-workout');
  }
  const shows = useAnimatedStyle(() => ({ opacity: Math.max(0, 1 - away.get() * 2.4) }));
  const saveHeader = useAnimatedStyle(() => ({ opacity: Math.max(0, away.get() * 3 - 2) }));

  const [discarding, setDiscarding] = useState(false);
  const count = training.count;
  const room = (width / s - 2 * S.left - (count ? homeTextWidth(count, 17) + SPACE.md : 0)) * s;
  const title = left ? 'Still training?' : training.title;
  const size = Math.max(S.titleMin * s, Math.min(S.title * s, room / homeTextWidth(title, 1, -0.035)));
  const top = insets.top + S.header * s;
  // The last row can always be scrolled over the button.
  const under = bottom + TAB_BAR_SIZES.height + (S.goGap + S.go) * s;

  return (
    <View ref={page} collapsable={false} style={styles.page}>
      <Animated.View style={[styles.page, shows]}>
        <Animated.ScrollView
          ref={list}
          style={{ marginTop: top }}
          contentOffset={startsAt}
          onScroll={onScroll}
          onScrollBeginDrag={onDrag}
          scrollEventThrottle={SCROLL_EVENTS.throttleMs}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ height: (S.top + Math.max(layout.height, before?.height ?? 0)) * s + under }}>
          <View style={{ top: S.top * s }}>
            <Animated.View style={[styles.line, { left: (S.lineX - S.line / 2) * s, width: S.line * s }, grey]} />
            <Animated.View style={[styles.line, styles.blue, { left: (S.lineX - S.line / 2) * s, width: S.line * s }, blue]} />
            {blocks.map((block, i) => (
              <BlockRow key={block.key} block={block} open={i === open} glide={glide} scale={s} lively={focused} />
            ))}
            {blocks.flatMap((block, i) =>
              i === open || i === before?.open
                ? block.sets.map((set) => {
                    const mine = set.key === next?.key;
                    return <SetLine key={set.key} set={set} next={mine ? next : null} resting={mine && resting} go={mine && go} glide={glide} scale={s} lively={focused} />;
                  })
                : []
            )}
            {next?.key === ADD && (
              <SetLine
                key={next.key}
                set={{ key: next.key, value: next.value, gain: '', record: false, done: false, who: '' }}
                next={next}
                resting={resting}
                go={go}
                glide={glide}
                scale={s}
                lively={focused}
              />
            )}
            {next && <Under text={next.under} late={late} glide={glide} scale={s} />}
            <Gap
              glide={glide}
              late={late}
              scale={s}
              open={gap > 0}
              focused={focused}
              go={go}
              rest={rest}
              onFinish={left && next && training.done > 0 ? finish : null}
              onDiscard={left ? () => setDiscarding(true) : null}
            />
            {resting && (
              <Animated.View
                style={[styles.tip, { left: (S.lineX - S.tip) * s, top: -S.tip * s, width: 2 * S.tip * s, height: 2 * S.tip * s, borderRadius: S.tip * s }, tipDot]}
              />
            )}
          </View>
        </Animated.ScrollView>
        <View style={[styles.header, { height: top, paddingTop: insets.top + 20 * s, paddingHorizontal: S.left * s }]}>
          <View style={styles.titleRow}>
            <Text allowFontScaling={false} numberOfLines={1} accessibilityRole="header" style={[styles.title, { fontSize: size, letterSpacing: -0.035 * size }]}>
              {title}
            </Text>
            {!!count && (
              <Text allowFontScaling={false} style={[styles.quiet, { fontSize: 17 * s }]}>
                {count}
              </Text>
            )}
          </View>
          <Score training={training} workout={workout} left={left} focused={focused} size={17 * s} />
        </View>
        <View style={[styles.fade, { height: under }]} pointerEvents="none" />
      </Animated.View>

      {/* Save Workout's own header, there before the page: its Save button is where Finish lands. */}
      <Animated.View style={[styles.saveHeader, saveHeader]} pointerEvents="none" importantForAccessibility="no-hide-descendants">
        <InnerHeader
          title="Save Workout"
          right={
            <View ref={save} collapsable={false} style={styles.savePill}>
              <HeaderPillButton label="Save" onPress={finish} />
            </View>
          }
        />
      </Animated.View>
      <MainButton scale={s} label={next ? 'Continue' : 'Finish'} away={away} target={target} onPress={next ? resume : finish} />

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
    </View>
  );
}

// The only part that follows the clock.
function Score({ training, workout, left, focused, size }: { training: TrainingData; workout: ActiveWorkout; left: boolean; focused: boolean; size: number }) {
  const finished = !training.next;
  const now = useNow(focused && (finished || left));
  const text = left ? leftLine(workout, new Date(now)) : scoreLine(training, finished ? Math.round(elapsedSeconds(workout, now) / 60) : null);
  return (
    <Text maxFontSizeMultiplier={1.15} numberOfLines={1} style={[styles.quiet, styles.score, { fontSize: size }]}>
      {text}
    </Text>
  );
}

// Whole pixels: Android rounds a height, and the stretching would grow the difference.
const STROKE = PixelRatio.roundToNearestPixel(100);

// When something last happened in it; null: it can't be told, or it is not left open.
function quietSince(w: ActiveWorkout | null): number | null {
  if (!w || w.backdated || w.setTimer) return null;
  return w.lastTickedAt ?? (hasCompletedSets(w) ? null : Date.parse(w.startTime));
}

// A stroke from one height to another: stretched, as that is cheaper than a new height every frame.
function line(from: number, to: number, scale: number) {
  'worklet';
  return { transform: [{ translateY: from * scale }, { scaleY: (Math.max(0, to - from) * scale) / STROKE }] };
}

// What was there before the last change, while the page glides on from it.
function useBefore<T>(value: T, ms: number): T | null {
  const [state, setState] = useState<{ value: T; before: T | null }>({ value, before: null });
  if (state.value !== value) setState({ value, before: state.value });
  useEffect(() => {
    if (!state.before) return;
    const t = setTimeout(() => setState((now) => ({ ...now, before: null })), ms);
    return () => clearTimeout(t);
  }, [state, ms]);
  return state.before;
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  line: {
    position: 'absolute',
    top: 0,
    height: STROKE,
    transformOrigin: 'top',
    backgroundColor: COLORS.separator,
  },
  blue: {
    backgroundColor: COLORS.primary,
  },
  tip: {
    position: 'absolute',
    backgroundColor: COLORS.white,
  },
  header: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    backgroundColor: COLORS.background,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: SPACE.md,
  },
  title: {
    flexShrink: 1,
    fontFamily: FONTS.bold,
    color: COLORS.text,
    includeFontPadding: false,
  },
  quiet: {
    fontFamily: FONTS.medium,
    color: COLORS.iconMuted,
  },
  score: {
    marginTop: SPACE.xs,
  },
  // The list ends behind the button and the tab bar.
  fade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    experimental_backgroundImage: `linear-gradient(transparent, ${COLORS.black} 62%)`,
  },
  saveHeader: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
  },
  savePill: {
    opacity: 0,
  },
});
