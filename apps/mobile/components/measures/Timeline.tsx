import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CaretDown } from 'phosphor-react-native/src/icons/CaretDown';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedProps,
  useAnimatedReaction,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import Svg, { Path } from 'react-native-svg';

import { HIT_SLOPS, SPACE } from '@/constants/layout';
import { BODY_MOTION as M } from '@/constants/motion';
import { BODY_PAGE_SIZES as S, ICON_SIZES, SHEET_CORNER } from '@/constants/sizes';
import { COLORS, HOME_COLORS, TYPE } from '@/constants/theme';
import { FOLLOW, GLIDE, REST } from '@/hooks/useDayPosition';
import { nearest } from '@/lib/body/axis';
import { cornerFrom, linePaths, valueAt, type Vertex } from '@/lib/body/line';
import { dateOfDayKey } from '@/lib/date';
import { shortDate } from '@/lib/format/date';
import type { TimelineProps } from './types';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const TILE = 21; // days in one piece of the line

interface Shape {
  line: Vertex[];
  low: number;
  high: number;
}

const tick = () => {
  Haptics.selectionAsync().catch(() => {});
};

// The page's days on a black sheet: the needle stays, the line slides under it, and lands on a day.
export function Timeline({ position, stops, line, day, today, held, todayHeld, label, blocked, onBlocked, onDate, onStep }: TimelineProps) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const still = useReducedMotion();
  const { pos, mode, playing, xs, onDay } = position;
  // The line is cut in tiles that stay where they are: this one and its neighbours are drawn.
  const [tile, setTile] = useState(() => Math.floor((xs[stops.indexOf(day)] ?? 0) / TILE));
  useAnimatedReaction(
    () => Math.floor(pos.get() / TILE),
    (now, before) => {
      if (now !== before) scheduleOnRN(setTile, now);
    }
  );
  const [left, right] = [(tile - 1) * TILE, (tile + 2) * TILE];

  // Another line: each corner moves from the old one's height to its own. `turn` counts the lines, so the
  // new one is still at its start on the frame it arrives.
  const [shape, setShape] = useState(() => ({ from: shapeOf(line), to: shapeOf(line), line, turn: 0 }));
  if (shape.line !== line) setShape({ from: shape.to, to: shapeOf(line), line, turn: shape.turn + 1 });
  const turned = useSharedValue(0);
  useEffect(() => {
    turned.set(withTiming(shape.turn, { duration: still ? 0 : M.morphMs, easing: Easing.out(Easing.quad) }));
  }, [shape.turn, still, turned]);
  const from = useMemo(() => near(shape.from, left, right), [shape.from, left, right]);
  const to = useMemo(() => near(shape.to, left, right), [shape.to, left, right]);
  const { turn } = shape;

  const slid = useAnimatedStyle(() => ({ transform: [{ translateX: width / 2 - pos.get() * S.dayWidth }] }));
  const ring = useAnimatedStyle(() => {
    const share = Math.min(1, Math.max(0, turned.get() - turn + 1));
    const x = pos.get();
    return { transform: [{ translateY: heightAt(from, valueAt(from.line, x)) * (1 - share) + heightAt(to, valueAt(to.line, x)) * share }] };
  });

  // Under a finger each day passed ticks.
  const touching = useSharedValue(false);
  useAnimatedReaction(
    () => nearest(xs, pos.get()),
    (now, before) => {
      if (before !== null && now !== before && touching.get() && mode.get() === FOLLOW) scheduleOnRN(tick);
    }
  );

  const start = useSharedValue(0);
  const asked = useSharedValue(false);
  const skipped = useSharedValue(false); // a touch that stopped the opening
  const settle = (x: number, velocity: number) => {
    'worklet';
    const stop = nearest(xs, x);
    const target = xs[stop];
    const done = (finished?: boolean) => {
      'worklet';
      if (!finished) return;
      mode.set(REST);
      scheduleOnRN(onDay, stops[stop]); // over within a frame, nobody followed it there
    };
    pos.set(still ? withTiming(target, { duration: 0 }, done) : withSpring(target, { ...M.settle, velocity }, done));
  };
  const pan = Gesture.Pan()
    .minDistance(HIT_SLOPS.xs)
    .onBegin(() => {
      skipped.set(playing.get());
      cancelAnimation(pos);
      start.set(pos.get());
      asked.set(false);
      touching.set(true);
    })
    .onUpdate((e) => {
      if (blocked) {
        if (!asked.get()) scheduleOnRN(onBlocked);
        asked.set(true);
        return;
      }
      mode.set(FOLLOW);
      pos.set(Math.min(xs[xs.length - 1] + 0.4, Math.max(xs[0] - 0.4, start.get() - e.translationX / S.dayWidth)));
    })
    .onFinalize((e, slidIt) => {
      touching.set(false);
      if (asked.get()) return;
      const tapped = !slidIt && Math.abs(e.translationX) + Math.abs(e.translationY) < HIT_SLOPS.md;
      const x = tapped && skipped.get() ? xs[xs.length - 1] : tapped ? pos.get() + (e.x - width / 2) / S.dayWidth : pos.get() - (e.velocityX * M.throwSeconds) / S.dayWidth;
      if (blocked) {
        if (tapped && xs[nearest(xs, x)] !== xs[nearest(xs, pos.get())]) scheduleOnRN(onBlocked);
        settle(pos.get(), 0);
        return;
      }
      if (mode.get() !== GLIDE || tapped) mode.set(FOLLOW);
      settle(x, tapped ? 0 : -e.velocityX / S.dayWidth);
    });

  const name = (d: string) => (d === today ? 'Today' : shortDate(dateOfDayKey(d)));
  const dates = useMemo(() => spaced(stops, xs, day, left, right), [stops, xs, day, left, right]);
  const step = (by: number) => {
    const next = stops[stops.indexOf(day) + by];
    if (next) onStep(next);
  };

  return (
    <View style={[styles.sheet, { height: S.dock + insets.bottom }]}>
      <View style={styles.top}>
        <Pressable style={styles.day} onPress={onDate} hitSlop={HIT_SLOPS.lg} accessibilityRole="button" accessibilityHint="Picks another day">
          <Text style={TYPE.titleSemibold}>{name(day)}</Text>
          <CaretDown size={ICON_SIZES.xs} weight="bold" color={COLORS.iconMuted} />
        </Pressable>
        <Text style={styles.label}>{label}</Text>
        {day !== today && (
          <Pressable onPress={() => onStep(today)} hitSlop={HIT_SLOPS.xl} accessibilityRole="button">
            <Text style={styles.today}>Today</Text>
          </Pressable>
        )}
      </View>
      <GestureDetector gesture={pan}>
        <View
          style={styles.plot}
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel="Day"
          accessibilityValue={{ text: name(day) }}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={(e) => step(e.nativeEvent.actionName === 'increment' ? 1 : -1)}>
          <Animated.View style={[styles.strip, slid]}>
            {[tile - 1, tile, tile + 1].map((t) => (
              <Tile key={t} left={t * TILE} from={from} to={to} turn={turn} turned={turned} />
            ))}
            {!todayHeld && day !== today && <TodayRing x={xs[stops.indexOf(today)]} shape={shape.to} />}
            {dates.map(({ day: d, x }) => (
              <Text key={d} style={[styles.date, d === day && styles.dateOn, { left: x * S.dayWidth - S.dateWidth / 2 }]} maxFontSizeMultiplier={1.2}>
                {name(d)}
              </Text>
            ))}
          </Animated.View>
          <View style={[styles.needle, { left: (width - S.line) / 2 }]} />
          <Animated.View style={[styles.ring, { left: width / 2 - S.ring }, held && styles.ringHeld, ring]} />
        </View>
      </GestureDetector>
    </View>
  );
}

// A stretch of the line, at its own place for good.
function Tile({ left, from, to, turn, turned }: { left: number; from: Shape; to: Shape; turn: number; turned: SharedValue<number> }) {
  const drawn = useDerivedValue(() => {
    const share = Math.min(1, Math.max(0, turned.get() - turn + 1));
    const y = (value: number, x: number) => heightAt(from, valueAt(from.line, x)) * (1 - share) + heightAt(to, value) * share;
    const px = (x: number) => (x - left) * S.dayWidth;
    // A day more on each side, so nothing is cut where two tiles meet.
    const [start, end] = [left - 1, left + TILE + 1];
    let dots = '';
    for (const v of to.line) if (v.dot && v.x >= start && v.x <= end) dots += circle(px(v.x), y(v.value, v.x), S.dot);
    return { ...linePaths(to.line, start, end, px, y), dots };
  });
  const solid = useAnimatedProps(() => ({ d: drawn.get().solid || 'M0 0' }));
  const dotted = useAnimatedProps(() => ({ d: drawn.get().dotted || 'M0 0' }));
  const dots = useAnimatedProps(() => ({ d: drawn.get().dots || 'M0 0' }));
  return (
    <Svg width={TILE * S.dayWidth} height={S.plot} style={[styles.tile, { left: left * S.dayWidth }]}>
      <AnimatedPath animatedProps={dotted} stroke={HOME_COLORS.muted} strokeWidth={S.line} strokeDasharray="0.1 7" strokeLinecap="round" fill="none" />
      <AnimatedPath animatedProps={solid} stroke={COLORS.white} strokeWidth={S.line} strokeLinejoin="round" strokeLinecap="round" fill="none" />
      <AnimatedPath animatedProps={dots} fill={COLORS.white} />
    </Svg>
  );
}

function TodayRing({ x, shape }: { x: number; shape: Shape }) {
  const y = heightAt(shape, valueAt(shape.line, x));
  return <View style={[styles.todayRing, { left: x * S.dayWidth - S.dot - 1, top: y - S.dot - 1 }]} />;
}

function shapeOf(line: Vertex[]): Shape {
  const values = line.map((v) => v.value);
  return { line, low: values.reduce((a, b) => Math.min(a, b), Infinity), high: values.reduce((a, b) => Math.max(a, b), -Infinity) };
}

// Only the corners around the tiles drawn.
function near(shape: Shape, left: number, right: number): Shape {
  return { ...shape, line: shape.line.slice(Math.max(0, cornerFrom(shape.line, left) - 2), cornerFrom(shape.line, right) + 2) };
}

// A value's height on the plot; the middle without one, or when they are all the same.
function heightAt({ line, low, high }: Shape, value: number | null): number {
  'worklet';
  const v = value ?? line[0]?.value;
  if (v === undefined || high <= low) return S.lineTop + S.lineRise / 2;
  return S.lineTop + (1 - (v - low) / (high - low)) * S.lineRise;
}

function circle(x: number, y: number, r: number): string {
  'worklet';
  return `M${(x - r).toFixed(1)} ${y.toFixed(1)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
}

// The days whose date has room: the open one first, then from today back.
function spaced(stops: string[], xs: number[], day: string, left: number, right: number): { day: string; x: number }[] {
  const open = stops.indexOf(day);
  const kept = open < 0 ? [] : [{ day, x: xs[open] }];
  for (let i = stops.length - 1; i >= 0; i--) {
    const x = xs[i];
    if (x < left || x > right) continue;
    if (kept.every((k) => Math.abs(k.x - x) * S.dayWidth >= S.dateGap)) kept.push({ day: stops[i], x });
  }
  return kept;
}

const styles = StyleSheet.create({
  sheet: {
    borderTopLeftRadius: SHEET_CORNER,
    borderTopRightRadius: SHEET_CORNER,
    overflow: 'hidden',
    backgroundColor: COLORS.background,
  },
  top: {
    height: 48,
    paddingTop: SPACE.md,
    paddingHorizontal: SPACE.xl,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
  },
  day: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.xs,
  },
  label: {
    flex: 1,
    ...TYPE.body,
    color: COLORS.iconMuted,
  },
  today: {
    ...TYPE.bodyMedium,
    color: COLORS.primary,
  },
  plot: {
    flex: 1,
  },
  strip: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 1,
  },
  tile: {
    position: 'absolute',
    top: 0,
  },
  needle: {
    position: 'absolute',
    top: 0,
    width: S.line,
    height: S.needle,
    backgroundColor: COLORS.primary,
  },
  ring: {
    position: 'absolute',
    top: -S.ring,
    width: 2 * S.ring,
    height: 2 * S.ring,
    borderRadius: S.ring,
    borderWidth: S.line,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.background,
  },
  ringHeld: {
    borderColor: COLORS.white,
    backgroundColor: COLORS.primary,
  },
  todayRing: {
    position: 'absolute',
    width: 2 * S.dot + 2,
    height: 2 * S.dot + 2,
    borderRadius: S.dot + 1,
    borderWidth: S.line,
    borderColor: COLORS.textSecondary,
    backgroundColor: COLORS.background,
  },
  date: {
    position: 'absolute',
    top: S.plot,
    width: S.dateWidth,
    textAlign: 'center',
    ...TYPE.caption,
    color: COLORS.textSecondary,
  },
  dateOn: {
    ...TYPE.caption,
    fontFamily: TYPE.bodySemibold.fontFamily,
  },
});
