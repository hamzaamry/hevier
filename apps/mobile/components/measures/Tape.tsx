import { memo } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { cancelAnimation, useAnimatedProps, useAnimatedStyle, useDerivedValue, useReducedMotion, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import Svg, { Path, Rect } from 'react-native-svg';

import { MEASURE_SCALES, MEASURE_STARTS } from '@/constants/body';
import { MEASURE_LABELS } from '@/constants/labels';
import { BORDER_WIDTHS, HIT_SLOPS, LAYOUT, RADIUS, SPACE } from '@/constants/layout';
import { BODY_MOTION as M } from '@/constants/motion';
import { BODY_PAGE_SIZES as S } from '@/constants/sizes';
import { COLORS, POSTER_COLORS, STATS_COLORS, TYPE } from '@/constants/theme';
import { useDragValue } from '@/hooks/useDragValue';
import { valueAt } from '@/lib/body/line';
import { follow, printed } from '@/lib/body/tape';
import { measureLabel, measureRange, shownMeasure, snapMeasure, stepMeasure, storedMeasure } from '@/lib/domain/measures';
import type { TapeProps } from './types';
import { ValueInput } from './ValueInput';

const AnimatedPath = Animated.createAnimatedComponent(Path);

// One measurement as a tape: its end is the length, the start line where it was at first. Pull it right for
// longer, left for shorter. Near an edge the handle stops and the page slides instead.
export const Tape = memo(function Tape({ pos, line, kind, unit, value, start: startCm, draft, selected, locked, typing, wrong, px, slide, onPull, onSelect, onTyping, onWrong, onDraft }: TapeProps) {
  const { width } = useWindowDimensions();
  const still = useReducedMotion();
  const zero = width * S.tapeStart;
  const [low, high] = [S.tapeLow, width - S.tapeHigh];
  const perUnit = storedMeasure(1, unit);
  const usual = storedMeasure(snapMeasure(shownMeasure(MEASURE_STARTS[kind], unit), kind, unit), unit);
  const { shown, share, dragging, start, moveBy, end } = useDragValue({ pos, line, kind, unit, rest: usual, draft, tickEvery: 1, onDraft: (cm) => onDraft(kind, cm) });

  // The length standing on the start line. With nothing to compare with it is the tape's own end, which rolls
  // back to the line once let go.
  const held = useSharedValue(0);
  const pulled = useSharedValue(0);
  const compare = startCm === null ? null : startCm / perUnit;
  const anchor = useDerivedValue(() => compare ?? shown.get() + (held.get() - shown.get()) * pulled.get());
  const endX = useDerivedValue(() => zero + slide.get() + (shown.get() - anchor.get()) * px.get());
  const measured = useDerivedValue(() => share.get() > 0 || valueAt(line, pos.get()) !== null);

  const pan = Gesture.Pan()
    .enabled(!locked)
    .activeOffsetX([-HIT_SLOPS.xs, HIT_SLOPS.xs])
    .failOffsetY([-HIT_SLOPS.xl, HIT_SLOPS.xl])
    .onStart(() => {
      cancelAnimation(px);
      cancelAnimation(slide);
      held.set(anchor.get());
      pulled.set(1);
      start();
      scheduleOnRN(onSelect, kind);
      scheduleOnRN(onPull, true);
    })
    .onUpdate((e) => {
      const now = moveBy(e.translationX / px.get());
      slide.set(follow(zero + (now - (compare ?? held.get())) * px.get(), low, high));
    })
    .onFinalize(() => {
      if (!dragging.get()) return;
      end();
      pulled.set(withTiming(0, { duration: still ? 0 : M.backMs }));
      scheduleOnRN(onPull, false);
    });

  const handle = useAnimatedStyle(() => ({ transform: [{ translateX: endX.get() - 1 }] }));
  const dashed = useAnimatedStyle(() => ({ transform: [{ translateX: zero + slide.get() - 2 * width }] }));

  const length = draft ?? value;
  const change = length === null || startCm === null ? 0 : Number((shownMeasure(length, unit) - shownMeasure(startCm, unit)).toFixed(MEASURE_SCALES[unit].decimals));
  const compared = length === null || change === 0 ? '' : `${Math.abs(change)} ${change > 0 ? 'more' : 'less'}`;
  const range = measureRange(kind, unit);
  const nudge = (direction: 1 | -1) => onDraft(kind, storedMeasure(stepMeasure(shownMeasure(length ?? usual, unit), direction, kind, unit), unit));

  return (
    <View style={styles.row}>
      <View style={styles.names}>
        <Pressable style={styles.name} onPress={() => onSelect(kind)} accessibilityRole="button" accessibilityState={{ selected }}>
          <Text style={[styles.label, selected && styles.on]} maxFontSizeMultiplier={1.2}>
            {MEASURE_LABELS[kind]}
          </Text>
        </Pressable>
        {typing ? (
          <ValueInput
            kind={kind}
            unit={unit}
            shown={shownMeasure(length ?? usual, unit)}
            style={styles.typed}
            onValue={(cm) => {
              onWrong(cm === null);
              if (cm !== null) onDraft(kind, cm);
            }}
            onDone={() => onTyping(null)}
          />
        ) : (
          <Pressable
            onPress={() => {
              onSelect(kind);
              if (!locked) onTyping(kind);
            }}
            hitSlop={HIT_SLOPS.md}
            accessibilityRole="button"
            accessibilityHint={locked ? undefined : 'Types the length'}>
            <Text style={[styles.length, draft !== undefined && styles.on]} maxFontSizeMultiplier={1.2}>
              {length === null ? 'Not measured' : measureLabel(length, unit)}
            </Text>
          </Pressable>
        )}
        <Text style={[styles.compared, selected && styles.on]} numberOfLines={1} maxFontSizeMultiplier={1.2}>
          {typing && wrong ? `Enter ${range.min} to ${range.max} ${unit}` : compared}
        </Text>
      </View>
      <GestureDetector gesture={pan}>
        <Pressable
          style={styles.tape}
          onPress={() => onSelect(kind)}
          accessibilityRole="adjustable"
          accessibilityLabel={MEASURE_LABELS[kind]}
          accessibilityValue={{ text: length === null ? 'Not measured' : `${measureLabel(length, unit)}${compared && `, ${compared}`}` }}
          accessibilityActions={locked ? [] : [{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={(e) => nudge(e.nativeEvent.actionName === 'increment' ? 1 : -1)}>
          {/* What it lost, or all of it before the first reading. */}
          <Animated.View style={[styles.dashed, { width: 2 * width }, dashed]}>
            <Svg width={2 * width} height={S.tape}>
              <Rect x={-2} y={1} width={2 * width + 1} height={S.tape - 2} fill="none" stroke={COLORS.iconMuted} strokeWidth={BORDER_WIDTHS.thin} strokeDasharray="4 4" />
            </Svg>
          </Animated.View>
          <Layer whole={compare === null} unit={unit} width={width} zero={zero} px={px} slide={slide} anchor={anchor} endX={endX} measured={measured} />
          {compare !== null && <Layer gained unit={unit} width={width} zero={zero} px={px} slide={slide} anchor={anchor} endX={endX} measured={measured} />}
          <Animated.View style={[locked ? styles.end : styles.handle, !locked && selected && styles.handleOn, locked && length === null && styles.hidden, handle]}>
            {!locked && (
              <>
                <View style={styles.grip} />
                <View style={styles.grip} />
              </>
            )}
          </Animated.View>
        </Pressable>
      </GestureDetector>
    </View>
  );
});

interface LayerProps {
  gained?: boolean; // the blue one: only past the start line
  whole?: boolean; // nothing to compare with: white to the end
  unit: TapeProps['unit'];
  width: number;
  zero: number;
  px: SharedValue<number>;
  slide: SharedValue<number>;
  anchor: SharedValue<number>;
  endX: SharedValue<number>;
  measured: SharedValue<boolean>;
}

// The printed strip inside a window that ends where the tape does. Two of them, white up to the start line and
// blue past it, so a number on the border has both inks.
function Layer({ gained, whole, unit, width, zero, px, slide, anchor, endX, measured }: LayerProps) {
  const parts = unit === 'in' ? 4 : 10;
  const jump = unit === 'in' ? 2 : 5; // printed again after sliding this many units
  const from = useDerivedValue(() => Math.floor((anchor.get() - (zero + slide.get()) / px.get()) / jump) * jump);
  const stripX = useDerivedValue(() => zero + slide.get() - (anchor.get() - from.get()) * px.get());
  const across = useDerivedValue(() => width / px.get() + jump + 1);
  const ink = useAnimatedProps(() => ({ d: printed(from.get(), from.get() + across.get(), px.get(), parts) || 'M0 0' }));
  const paper = useAnimatedProps(() => {
    const left = Math.max(0, -from.get() * px.get()); // the tape begins at 0
    return { d: `M${left} 0H${Math.max(left, across.get() * px.get())}V${S.tape}H${left}Z` };
  });

  // The window: its right edge on the tape's end, or on the start line for the white one.
  const right = useDerivedValue(() => (gained || whole ? endX.get() : Math.min(endX.get(), zero + slide.get())));
  const left = useDerivedValue(() => (gained ? zero + slide.get() : 0));
  const outer = useAnimatedStyle(() => ({ opacity: measured.get() ? 1 : 0, transform: [{ translateX: left.get() }] }));
  const inner = useAnimatedStyle(() => ({ transform: [{ translateX: right.get() - left.get() - width }] }));
  const strip = useAnimatedStyle(() => ({ transform: [{ translateX: stripX.get() - right.get() + width }] }));
  const wide = width + (jump + 1) * S.tapeUnit * (unit === 'in' ? 2.54 : 1);
  return (
    <Animated.View style={[styles.window, { width }, outer]} pointerEvents="none">
      <Animated.View style={[styles.window, { width }, inner]}>
        <Animated.View style={[styles.window, { width: wide }, strip]}>
          <Svg width={wide} height={S.tape}>
            <AnimatedPath animatedProps={paper} fill={gained ? COLORS.primary : COLORS.white} />
            <AnimatedPath animatedProps={ink} fill={gained ? COLORS.white : POSTER_COLORS.ink} />
          </Svg>
        </Animated.View>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: {
    height: S.tapeRow,
  },
  names: {
    height: S.tapeName,
    paddingHorizontal: LAYOUT.screenMargin,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
  },
  name: {
    height: '100%',
    justifyContent: 'center',
  },
  label: {
    ...TYPE.bodySemibold,
    color: STATS_COLORS.quiet,
  },
  length: {
    ...TYPE.body,
    color: STATS_COLORS.quiet,
  },
  typed: {
    ...TYPE.body,
    minWidth: 48,
  },
  on: {
    color: COLORS.text,
  },
  compared: {
    flex: 1,
    textAlign: 'right',
    ...TYPE.callout,
    color: STATS_COLORS.quiet,
  },
  tape: {
    height: S.tape,
  },
  dashed: {
    position: 'absolute',
    left: 0,
  },
  window: {
    position: 'absolute',
    left: 0,
    top: 0,
    height: S.tape,
    overflow: 'hidden',
  },
  handle: {
    position: 'absolute',
    left: 0,
    top: (S.tape - S.tapeHandleHeight) / 2,
    width: S.tapeHandle,
    height: S.tapeHandleHeight,
    borderRadius: RADIUS.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACE.xs,
    backgroundColor: COLORS.textSecondary,
  },
  handleOn: {
    backgroundColor: COLORS.primary,
  },
  end: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: S.tapeEnd,
    height: S.tape,
    borderRadius: RADIUS.xs,
    backgroundColor: COLORS.textSecondary,
  },
  hidden: {
    opacity: 0,
  },
  grip: {
    width: BORDER_WIDTHS.thin,
    height: 16,
    borderRadius: RADIUS.xs,
    backgroundColor: COLORS.white,
  },
});
