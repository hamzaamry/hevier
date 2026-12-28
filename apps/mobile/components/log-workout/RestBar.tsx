import { useEffect, useState } from 'react';
import { AppState, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { adjustRest, moveRest, skipRest } from '@/stores/activeWorkoutStore';
import { usePerHand } from '@/stores/perHand';
import { useWeightUnit } from '@/stores/weightUnits';
import { COLORS, TYPE } from '@/constants/theme';
import { LAYOUT, RADIUS, SPACE } from '@/constants/layout';
import { CLOCK_TICKS, REST_MOTION as M } from '@/constants/motion';
import { REST_BAR_SIZES } from '@/constants/sizes';
import { clock } from '@/lib/format/duration';
import { secondsUntil } from '@/lib/date';
import { tap } from '@/lib/prFeedback';
import { nextSet, restWords } from '@/lib/workout/nextSet';
import type { RestBarProps, RestTimeProps } from './types';

const HEIGHT = REST_BAR_SIZES.laneHeight + REST_BAR_SIZES.buttonHeight + 2 * SPACE.md;
export const restBarHeight = (insetBottom: number) => HEIGHT + insetBottom;

// The rest after a ticked set: the next set, with blue filling the bar until it says Go. A finger
// along it changes the time, a tap shows the set. `go`: the rest is over. It slides out by itself
// when `up` turns false, still showing what it last did.
export function RestBar({ up, go, exercises, lastTicked, restEndsAt, restTotal, insetBottom, onShowSet }: RestBarProps) {
  const [mounted, setMounted] = useState(up);
  if (up && !mounted) setMounted(true);
  const height = restBarHeight(insetBottom);
  const y = useSharedValue(height);
  useEffect(() => {
    y.set(up ? withSpring(0, M.enter) : withTiming(height, { duration: M.leaveMs, easing: Easing.in(Easing.quad) }));
    if (up) return;
    const t = setTimeout(() => setMounted(false), M.leaveMs);
    return () => clearTimeout(t);
  }, [up, height, y]);
  const place = useAnimatedStyle(() => ({ transform: [{ translateY: y.get() }] }));

  // What it showed last, while it leaves.
  const now = up && restEndsAt !== null && restTotal !== null ? { exercises, lastTicked, restEndsAt, restTotal, go } : null;
  const [shown, setShown] = useState(now);
  if (now && (shown?.exercises !== exercises || shown.restEndsAt !== restEndsAt || shown.restTotal !== restTotal || shown.go !== go)) setShown(now);

  if (!mounted || !shown) return null;
  return (
    <Animated.View style={[styles.bar, { height }, place]} pointerEvents={up ? 'auto' : 'none'}>
      <Lane {...shown} onShowSet={onShowSet} />
      <View style={styles.buttons}>
        <Button label="-15" name="15 seconds less" off={go} onPress={() => adjustRest(-15)} />
        <Button label="+15" name="15 seconds more" off={go} onPress={() => adjustRest(15)} />
        <Button label="Skip" name="Skip the rest" onPress={skipRest} />
      </View>
    </Animated.View>
  );
}

function Button({ label, name, off, onPress }: { label: string; name: string; off?: boolean; onPress: () => void }) {
  return (
    <Pressable style={styles.button} disabled={off} onPress={onPress} accessibilityRole="button" accessibilityLabel={name}>
      <Text style={TYPE.bodyMedium}>{label}</Text>
    </Pressable>
  );
}

function Lane({ exercises, lastTicked, restEndsAt, restTotal, go, onShowSet }: RestTimeProps) {
  const { width } = useWindowDimensions();
  const still = useReducedMotion();
  const exerciseId = nextSet(exercises, lastTicked)?.exercise.exerciseId ?? '';
  const words = restWords(exercises, lastTicked, !!usePerHand(exerciseId), useWeightUnit(exerciseId));
  const left = useSecondsLeft(restEndsAt, restTotal);
  // Seconds left where a sliding finger started, and under it now.
  const [slide, setSlide] = useState<{ from: number; at: number } | null>(null);
  const sliding = go || !slide ? null : slide.at;
  const seconds = sliding ?? left;

  // Android draws nothing behind another app: the blue starts again from where it should be.
  const [woken, setWoken] = useState(0);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => s === 'active' && setWoken((n) => n + 1));
    return () => sub.remove();
  }, []);

  const fill = useSharedValue(1 - left / restTotal);
  useEffect(() => {
    if (sliding !== null) {
      fill.set(1 - sliding / restTotal);
    } else if (go) {
      fill.set(1);
    } else if (!still) {
      // Glides to its new place, then on to the end.
      const ms = Math.max(0, restEndsAt - Date.now());
      const glide = Math.min(M.glideMs, ms);
      fill.set(
        withSequence(
          withTiming(1 - (ms - glide) / 1000 / restTotal, { duration: glide }),
          withTiming(1, { duration: ms - glide, easing: Easing.linear })
        )
      );
    }
  }, [sliding, go, still, restEndsAt, restTotal, fill, woken]);
  useEffect(() => {
    if (still && sliding === null) fill.set(1 - left / restTotal);
  }, [still, sliding, left, restTotal, fill]);
  const filled = useAnimatedStyle(() => ({ transform: [{ translateX: (Math.min(1, Math.max(0, fill.get())) - 1) * width }] }));

  // 5, 4, 3, 2, 1, Go: each lands with a bump, the last three in the hand too (Go has the chime's own buzz).
  const bump = useSharedValue(1);
  const last = sliding === null && (go || left <= M.countFrom);
  useEffect(() => {
    if (!last) return;
    if (!still) bump.set(withSequence(withTiming(M.bump, { duration: M.bumpMs }), withSpring(1, M.settle)));
    if (!go && left > 0 && left <= M.buzzFrom) tap();
  }, [last, go, left, still, bump]);
  const bumped = useAnimatedStyle(() => ({ transform: [{ scale: bump.get() }] }));

  // From where the finger is, not from the blue edge: early in a rest that one is in Android's back swipe.
  const pan = Gesture.Pan()
    .runOnJS(true)
    .enabled(!go)
    .activeOffsetX([-M.slideFrom, M.slideFrom])
    .failOffsetY([-M.slideFrom * 2, M.slideFrom * 2])
    .onStart(() => setSlide({ from: left, at: left }))
    .onUpdate((e) => {
      if (!slide) return;
      const to = Math.round((slide.from - (e.translationX / width) * restTotal) / M.slideStep) * M.slideStep;
      const at = Math.min(restTotal, Math.max(M.slideStep, to));
      if (at === slide.at) return;
      setSlide({ from: slide.from, at });
      tap();
    })
    .onEnd((_, done) => {
      if (done && slide && slide.at !== slide.from) moveRest(slide.at - left);
    })
    .onFinalize(() => setSlide(null));
  const press = Gesture.Tap()
    .runOnJS(true)
    .onEnd((_, done) => {
      if (done) onShowSet();
    });
  const gesture = Gesture.Exclusive(pan, press);

  const time = go ? 'Go' : seconds <= M.countFrom ? String(seconds) : clock(seconds).replace(/^0/, '');
  return (
    <GestureDetector gesture={gesture}>
      <View
        style={styles.lane}
        accessible
        accessibilityRole="button"
        accessibilityLabel={`${go ? 'Rest over' : `Rest, ${clock(seconds)} left`}. ${words ? `Next: ${words.title}. ${words.line}` : ''}`}
        accessibilityActions={[{ name: 'activate', label: 'Show the set' }]}
        onAccessibilityAction={onShowSet}>
        <Animated.View style={[styles.fill, filled]} />
        <View style={styles.words}>
          <Text style={styles.title} numberOfLines={1} adjustsFontSizeToFit>
            {words?.title ?? 'Rest'}
          </Text>
          {words && (
            <Text style={styles.line} numberOfLines={1}>
              {words.line}
            </Text>
          )}
        </View>
        <Animated.Text style={[styles.time, bumped]}>{time}</Animated.Text>
      </View>
    </GestureDetector>
  );
}

// Whole seconds left, turning over in step with the end, so 3, 2, 1 lead into the chime.
function useSecondsLeft(endsAt: number, total: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const ms = endsAt - Date.now();
    if (ms <= 0) return;
    const t = setTimeout(() => setNow(Date.now()), (ms % 1000) + CLOCK_TICKS.untilSlackMs);
    return () => clearTimeout(t);
  }, [endsAt, now]);
  return Math.min(total, secondsUntil(endsAt, now));
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: COLORS.surface,
  },
  lane: {
    height: REST_BAR_SIZES.laneHeight,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.md,
    paddingHorizontal: LAYOUT.screenMargin,
    overflow: 'hidden',
  },
  fill: {
    ...StyleSheet.absoluteFill,
    backgroundColor: COLORS.primary,
  },
  words: {
    flex: 1,
  },
  title: {
    ...TYPE.headlineSemibold,
  },
  line: {
    ...TYPE.callout,
  },
  time: {
    ...TYPE.bigValue,
    fontVariant: ['tabular-nums'],
    transformOrigin: 'right',
  },
  buttons: {
    flexDirection: 'row',
    gap: SPACE.sm,
    paddingVertical: SPACE.md,
    paddingHorizontal: LAYOUT.screenMargin,
  },
  button: {
    flex: 1,
    height: REST_BAR_SIZES.buttonHeight,
    borderRadius: RADIUS.button,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.separator,
  },
});
