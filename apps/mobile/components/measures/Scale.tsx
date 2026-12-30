import { memo, useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  useAnimatedReaction,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import Svg, { Circle, Path } from 'react-native-svg';

import { MEASURE_SCALES, PILE_MAX, SCALE_LABEL_EVERY } from '@/constants/body';
import { BORDER_WIDTHS, HIT_SLOPS } from '@/constants/layout';
import { BODY_MOTION as M } from '@/constants/motion';
import { BODY_PAGE_SIZES as S } from '@/constants/sizes';
import { COLORS, STATS_COLORS, TYPE } from '@/constants/theme';
import { useDragValue } from '@/hooks/useDragValue';
import { pileUp } from '@/lib/body/pile';
import { measureLabel, measureRange, shownMeasure, stepMeasure, storedMeasure } from '@/lib/domain/measures';
import type { ScaleProps } from './types';

const SPREAD = 14; // numbers drawn each side of the middle
const REDRAW = 4; // numbers passed before more are drawn

// The weight under a still needle: it follows the timeline, or the finger. Every weigh-in is a dot piled at its weight.
export function Scale({ position, line, readings, day, unit, value, draft, locked, dropped, onDraft }: ScaleProps) {
  const { width } = useWindowDimensions();
  const still = useReducedMotion();
  const every = unit === 'lb' ? SCALE_LABEL_EVERY.lb : SCALE_LABEL_EVERY.kg;
  const px = S.unit / every; // per kg or lb
  const perUnit = storedMeasure(1, unit);
  const range = measureRange('weight', unit);
  const { pos } = position;

  const { shown, start, moveBy, end } = useDragValue({ pos, line, kind: 'weight', unit, rest: value, draft, tickEvery: MEASURE_SCALES[unit].major, onDraft });

  const [middle, setMiddle] = useState(() => Math.round(value / perUnit / every / REDRAW));
  useAnimatedReaction(
    () => Math.round(shown.get() / every / REDRAW),
    (now, before) => {
      if (now !== before) scheduleOnRN(setMiddle, now);
    }
  );
  const slid = useAnimatedStyle(() => ({ transform: [{ translateX: width / 2 - shown.get() * px }] }));

  const pan = Gesture.Pan()
    .enabled(!locked)
    .activeOffsetX([-HIT_SLOPS.xs, HIT_SLOPS.xs])
    .onStart(start)
    .onUpdate((e) => moveBy(-e.translationX / px))
    .onFinalize(end);

  const nudge = (direction: 1 | -1) => onDraft(storedMeasure(stepMeasure(shownMeasure(value, unit), direction, 'weight', unit), unit));
  return (
    <GestureDetector gesture={pan}>
      <View
        style={styles.scale}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel="Weight"
        accessibilityValue={{ text: measureLabel(value, unit) }}
        accessibilityState={{ disabled: locked }}
        accessibilityActions={locked ? [] : [{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => nudge(e.nativeEvent.actionName === 'increment' ? 1 : -1)}>
        <Animated.View style={[styles.strip, slid]}>
          <Marks middle={middle * REDRAW} every={every} last={range.max} />
          <Pile readings={readings} day={day} perUnit={perUnit} px={px} dropped={dropped && !still} />
        </Animated.View>
        <View style={[styles.needle, { left: (width - S.scaleNeedleWidth) / 2 }]} />
      </View>
    </GestureDetector>
  );
}

// The numbers around the middle, with a small mark halfway.
const Marks = memo(function Marks({ middle, every, last }: { middle: number; every: number; last: number }) {
  const numbers = Array.from({ length: 2 * SPREAD + 1 }, (_, i) => middle - SPREAD + i).filter((n) => n >= 0 && n * every <= last);
  if (numbers.length === 0) return null;
  const left = numbers[0] * S.unit - S.unit;
  const at = (n: number) => n * S.unit - left;
  return (
    <>
      <Svg width={(numbers.length + 1) * S.unit} height={S.scaleMajor} style={[styles.marks, { left }]}>
        <Path d={numbers.map((n) => `M${at(n)} 0V${S.scaleMajor}`).join('')} stroke={COLORS.white} strokeWidth={2} />
        <Path d={numbers.map((n) => `M${at(n) + S.unit / 2} 0V${S.scaleMinor}`).join('')} stroke={COLORS.iconMuted} strokeWidth={BORDER_WIDTHS.thin} />
      </Svg>
      {numbers.map((n) => (
        <Text key={n} style={[styles.number, { left: n * S.unit - S.scaleLabel / 2 }]} maxFontSizeMultiplier={1.2}>
          {n * every}
        </Text>
      ))}
    </>
  );
});

// White: weigh-ins up to the day, the day's own in blue. Outlines: the later ones.
const Pile = memo(function Pile({ readings, day, perUnit, px, dropped }: { readings: ScaleProps['readings']; day: string; perUnit: number; px: number; dropped: boolean }) {
  const { width } = useWindowDimensions();
  const dots = useMemo(() => {
    const later = readings.findIndex((r) => r.day > day);
    const upTo = later < 0 ? readings.length : later;
    const near = readings.slice(Math.max(0, upTo - PILE_MAX), upTo + PILE_MAX);
    const rows = pileUp(near.map((r) => (r.value / perUnit) * px), S.pileStep);
    return near.map((r, i) => ({ x: (r.value / perUnit) * px, row: rows[i], later: r.day > day, on: false, key: r.day }));
  }, [readings, day, perUnit, px]);
  const lastShown = dots.filter((d) => !d.later).pop();
  if (dots.length === 0) return null;
  // Only what can be on the screen with the day's own weight in the middle, and a drag either way.
  const center = (lastShown ?? dots[0]).x;
  const seen = dots.filter((d) => Math.abs(d.x - center) < width);
  const y = (row: number) => S.scaleLine - S.pileDot - SPACE_UNDER - row * S.pileStep;
  const left = center - width;
  return (
    <>
      <Svg width={2 * width} height={S.scaleLine} style={[styles.pile, { left }]}>
        {seen
          .filter((d) => d !== lastShown && y(d.row) > 0)
          .map((d) => (
            <Circle
              key={d.key}
              cx={d.x - left}
              cy={y(d.row)}
              r={S.pileDot}
              fill={d.later ? 'none' : COLORS.white}
              fillOpacity={0.75}
              stroke={d.later ? COLORS.white : 'none'}
              strokeOpacity={0.35}
              strokeWidth={BORDER_WIDTHS.thin}
            />
          ))}
      </Svg>
      {lastShown && <Own key={lastShown.key} x={lastShown.x} y={y(lastShown.row)} dropped={dropped} />}
    </>
  );
});

const SPACE_UNDER = 4; // between the marks and the lowest dot

function Own({ x, y, dropped }: { x: number; y: number; dropped: boolean }) {
  const fall = useSharedValue(dropped ? 1 : 0);
  useEffect(() => {
    if (!dropped) return;
    fall.set(1);
    fall.set(withTiming(0, { duration: M.dropMs, easing: Easing.in(Easing.quad) }));
  }, [dropped, fall]);
  const falling = useAnimatedStyle(() => ({ transform: [{ translateY: -fall.get() * S.dropFrom }] }));
  return <Animated.View style={[styles.own, { left: x - S.pileDot, top: y - S.pileDot }, falling]} />;
}

const styles = StyleSheet.create({
  scale: {
    height: S.scale,
    overflow: 'hidden',
  },
  strip: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 1,
  },
  marks: {
    position: 'absolute',
    top: S.scaleLine,
  },
  number: {
    position: 'absolute',
    top: S.scaleLine + S.scaleMajor + 6,
    width: S.scaleLabel,
    textAlign: 'center',
    ...TYPE.callout,
    color: STATS_COLORS.quiet,
  },
  pile: {
    position: 'absolute',
    top: 0,
  },
  own: {
    position: 'absolute',
    width: 2 * S.pileDot,
    height: 2 * S.pileDot,
    borderRadius: S.pileDot,
    backgroundColor: COLORS.primary,
  },
  needle: {
    position: 'absolute',
    top: S.scaleLine - 2,
    width: S.scaleNeedleWidth,
    height: S.scaleNeedle,
    borderRadius: S.scaleNeedleWidth / 2,
    backgroundColor: COLORS.primary,
  },
});
