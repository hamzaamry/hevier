import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { CaretDown } from 'phosphor-react-native/src/icons/CaretDown';

import { RangeSheet } from '@/components/charts/RangeSheet';
import { CM_PER_INCH } from '@/constants/body';
import { HIT_SLOPS, LAYOUT, SPACE } from '@/constants/layout';
import { BODY_MOTION as M } from '@/constants/motion';
import { PERIODS } from '@/constants/periods';
import { BODY_PAGE_SIZES as S, ICON_SIZES } from '@/constants/sizes';
import { COLORS, STATS_COLORS, TYPE } from '@/constants/theme';
import { readingsOf } from '@/lib/body/day';
import { lineOf } from '@/lib/body/line';
import { fitScale, follow, tapeStart } from '@/lib/body/tape';
import { dateOfDayKey } from '@/lib/date';
import { measureUnit, shownMeasure } from '@/lib/domain/measures';
import { shortDate } from '@/lib/format/date';
import { Tape } from './Tape';
import type { TapePaneProps } from './types';

// The tapes under one start line and at one scale, so they can be compared.
export function TapePane({ position, index, axis, tapes, selected, day, today, appUnit, pinned, drafts, locked, typing, wrong, period, onPeriod, onSelect, onTyping, onWrong, onDraft, onChoose }: TapePaneProps) {
  const { width } = useWindowDimensions();
  const still = useReducedMotion();
  const [choosing, setChoosing] = useState(false);
  const [pulling, setPulling] = useState(false);
  const { days } = PERIODS[period];
  const unit = measureUnit('waist', appUnit);

  const rows = useMemo(
    () =>
      tapes.map((kind) => {
        const readings = readingsOf(index, kind, pinned);
        const start = tapeStart(readings, days, today);
        return { kind, line: lineOf(readings, axis), start, value: readings.filter((r) => r.day <= day).pop()?.value ?? null, readings };
      }),
    [tapes, index, axis, pinned, days, today, day]
  );

  // One size for all: every change since the start fits beside the line.
  const normal = unit === 'in' ? S.tapeUnit * CM_PER_INCH : S.tapeUnit;
  const smallest = unit === 'in' ? S.tapeUnitMin * CM_PER_INCH : S.tapeUnitMin;
  const zero = width * S.tapeStart;
  const [low, high] = [S.tapeLow, width - S.tapeHigh];
  const changes = rows.flatMap(({ kind, readings, start }) => {
    if (!start || start.day > day) return [];
    const lengths = [...readings.filter((r) => r.day >= start.day).map((r) => r.value), ...(drafts[kind] !== undefined ? [drafts[kind]] : [])];
    return lengths.map((v) => shownMeasure(v, unit) - shownMeasure(start.value, unit));
  });
  const fit = fitScale(changes, { left: zero - low, right: high - zero }, normal, smallest);
  const open = rows.find((r) => r.kind === selected);
  const openLength = open && (drafts[open.kind] ?? open.value);
  const openEnd = open?.start && open.start.day <= day && openLength != null ? (shownMeasure(openLength, unit) - shownMeasure(open.start.value, unit)) * fit : 0;
  const rest = follow(zero + openEnd, low, high);

  const px = useSharedValue(fit);
  const slide = useSharedValue(rest);
  useEffect(() => {
    if (pulling) return;
    const settle = { duration: still ? 0 : M.backMs };
    px.set(withTiming(fit, settle));
    slide.set(withTiming(rest, settle));
  }, [pulling, fit, rest, still, px, slide]);
  const line = useAnimatedStyle(() => {
    const x = zero + slide.get();
    // Out of the way of the names while a long pull slides it over them.
    return { opacity: x < 0.42 * width || x > width ? 0 : 1, transform: [{ translateX: x }] };
  });

  // Their common first day, or "First" when they didn't start together.
  const starts = new Set(rows.flatMap((r) => (r.start ? [r.start.day] : [])));
  const label = starts.size === 1 ? shortDate(dateOfDayKey([...starts][0])) : 'First';
  const pull = useCallback((on: boolean) => setPulling(on), []);

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
      <View style={styles.start}>
        <Animated.View style={[styles.startLabel, line]}>
          {starts.size > 0 && (
            <Pressable style={styles.period} onPress={() => setChoosing(true)} hitSlop={HIT_SLOPS.lg} accessibilityRole="button" accessibilityLabel={`Compared with ${label}`} accessibilityHint="Picks the period">
              <Text style={styles.startText} maxFontSizeMultiplier={1.2}>
                {label}
              </Text>
              <CaretDown size={ICON_SIZES.xxs} weight="bold" color={STATS_COLORS.quiet} />
            </Pressable>
          )}
        </Animated.View>
      </View>
      <View>
        {rows.map((r) => (
          <Tape
            key={r.kind}
            pos={position.pos}
            line={r.line}
            kind={r.kind}
            unit={unit}
            value={r.value}
            start={r.start && r.start.day <= day ? r.start.value : null}
            draft={drafts[r.kind]}
            selected={r.kind === selected}
            locked={locked}
            typing={typing === r.kind}
            wrong={wrong}
            px={px}
            slide={slide}
            onPull={pull}
            onSelect={onSelect}
            onTyping={onTyping}
            onWrong={onWrong}
            onDraft={onDraft}
          />
        ))}
        <Animated.View style={[styles.line, line]} pointerEvents="none" />
      </View>
      <Pressable style={styles.choose} onPress={onChoose} hitSlop={HIT_SLOPS.sm} accessibilityRole="button">
        <Text style={styles.chooseText}>Choose measurements</Text>
      </Pressable>
      <RangeSheet visible={choosing} ranges={PERIODS} range={period} onPick={onPeriod} onDismiss={() => setChoosing(false)} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  content: {
    paddingTop: SPACE.sm,
    paddingBottom: SPACE.md,
  },
  start: {
    height: 22,
  },
  startLabel: {
    position: 'absolute',
    left: -S.dateWidth / 2,
    width: S.dateWidth,
    alignItems: 'center',
  },
  period: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.xs,
  },
  startText: {
    ...TYPE.small,
    color: STATS_COLORS.quiet,
  },
  line: {
    position: 'absolute',
    left: -1,
    top: 0,
    bottom: SPACE.sm,
    width: 2,
    backgroundColor: STATS_COLORS.edge,
  },
  choose: {
    alignSelf: 'flex-start',
    marginHorizontal: LAYOUT.screenMargin,
    marginTop: SPACE.sm,
  },
  chooseText: {
    ...TYPE.callout,
    color: COLORS.primary,
  },
});
