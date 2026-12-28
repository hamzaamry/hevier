import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, useDerivedValue, type SharedValue } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { Amount } from './Amount';
import { Link } from './Link';
import { Reveal } from './Reveal';
import { COLORS, FONTS } from '@/constants/theme';
import { previousLabel, setValue } from '@/lib/format/setFormat';
import { homeTextWidth } from '@/lib/home/layout';
import { usePerHand } from '@/stores/perHand';
import { useWeightUnit } from '@/stores/weightUnits';
import type { NextWorkoutProps } from './types';

// Sizes on a 360 wide phone.
const TITLE = { size: 36, min: 24, left: 22 };
const FIRST_ROW = 178;
const ROW = 58;
const LINE_X = 36;
const CURVE = 170; // the line's way over to the rows
const LINKS_GAP = 70; // from the last row, once the line has turned back to the right
const LINK = 40;
const NO_ROWS = 58; // the links right under a one-line title, above the tab bar
const GROWS = 1.2; // how much the phone's big text setting may grow a row

export function nextWorkoutHeight(exercises: number, links: number, scale: number): number {
  return (exercises ? FIRST_ROW + (exercises - 1) * ROW + LINKS_GAP + links * LINK : NO_ROWS + links * LINK + 24) * scale;
}

// The routine to do now: what's in it, and last time's best set of each exercise.
export const NextWorkout = memo(function NextWorkout(props: NextWorkoutProps) {
  const { scale: s, width, top, head, name, minutes, exercises, skipTo, onOpen, onSkip, onOther, onCycle } = props;
  const links = name === null || skipTo ? 2 : 1;
  const height = nextWorkoutHeight(exercises.length, links, s);
  const shown = useDerivedValue(() => head.get() - top);
  const title = name === null ? 'What’s next?' : `${name} is next.`;
  const fits = Math.min(TITLE.size, (width / s - 2 * TITLE.left) / homeTextWidth(title, 1, -0.032));
  const size = Math.max(TITLE.min, fits) * s;

  const side = width - 30 * s;
  const left = LINE_X * s;
  const last = (FIRST_ROW + (exercises.length - 1) * ROW) * s;
  const curve = CURVE * s;
  const thick = 2.5 * s;
  const dot = 12.5 * s;

  return (
    <View style={[styles.section, { height }]}>
      <Reveal axis="y" width={width} height={height} shown={shown}>
        {exercises.length ? (
          // Straight parts are views: Android keeps a bitmap as big as each Svg.
          <View style={{ height }}>
            <Svg width={width} height={curve}>
              <Path d={`M${side} 0C${side} ${150 * s} ${left} ${70 * s} ${left} ${curve}`} fill="none" stroke={COLORS.primary} strokeWidth={thick} />
            </Svg>
            <View style={[styles.line, { left: left - thick / 2, width: thick, top: curve - 1, height: last - curve + 2 }]} />
            <Svg width={width} height={height - last} style={[styles.back, { top: last }]}>
              <Path d={`M${left} 0C${left} ${70 * s} ${side} ${10 * s} ${side} ${110 * s}L${side} ${height - last}`} fill="none" stroke={COLORS.primary} strokeWidth={thick} />
            </Svg>
            {exercises.map((_, i) => (
              <View
                key={i}
                style={[styles.dot, { left: left - dot / 2, top: (FIRST_ROW + i * ROW) * s - dot / 2, width: dot, height: dot, borderRadius: dot / 2, borderWidth: thick }]}
              />
            ))}
          </View>
        ) : (
          <View style={[styles.line, { left: side - thick / 2, width: thick, top: 0, height }]} />
        )}
      </Reveal>
      <Pressable style={{ height: exercises.length ? last + (ROW / 2) * s : undefined }} onPress={onOpen} disabled={name === null} accessibilityRole="button">
        <View style={{ marginTop: 9 * s, marginHorizontal: TITLE.left * s }}>
          <Text allowFontScaling={false} numberOfLines={fits < TITLE.min && exercises.length ? 2 : 1} style={[styles.title, { fontSize: size, lineHeight: size * 1.15, letterSpacing: -0.032 * size }]}>
            {title}
          </Text>
          {minutes !== null && exercises.length > 0 && (
            <Text maxFontSizeMultiplier={GROWS} style={[styles.minutes, { fontSize: 17 * s }]}>
              About {minutesLabel(minutes)}.
            </Text>
          )}
        </View>
        {exercises.map(({ exercise, name: short, best }, i) => (
          <Row key={i} exercise={exercise} name={short} best={best} at={(FIRST_ROW + i * ROW) * s} scale={s} shown={shown} />
        ))}
      </Pressable>
      <View style={[styles.links, { left: TITLE.left * s, bottom: exercises.length ? 0 : 24 * s }]}>
        {name === null ? (
          <>
            <Link label="Pick a workout" size={17 * s} onPress={onOther} />
            <Link label="Set up a cycle" size={17 * s} onPress={onCycle} />
          </>
        ) : (
          <>
            {skipTo && <Link label={`Skip to ${skipTo}`} size={17 * s} onPress={onSkip} />}
            <Link label="Do another workout" size={17 * s} onPress={onOther} />
          </>
        )}
      </View>
    </View>
  );
});

function Row({ exercise, name, best, at, scale: s, shown }: NextWorkoutProps['exercises'][number] & { at: number; scale: number; shown: SharedValue<number> }) {
  const unit = useWeightUnit(exercise.id);
  const perHand = usePerHand(exercise.id) === true;
  const format = exercise.type === 'weight_reps' && best?.weightKg ? previousLabel : setValue;
  // Lights up when the line reaches it.
  const style = useAnimatedStyle(() => {
    const t = interpolate(shown.get(), [at - 24 * s, at + 8 * s], [0, 1], 'clamp');
    return { opacity: 0.4 + 0.6 * t, transform: [{ translateX: (1 - t) * 12 * s }] };
  });
  return (
    <Animated.View style={[styles.row, { top: at - (ROW / 2) * s, height: ROW * s, left: 66 * s, right: TITLE.left * s }, style]}>
      <Text maxFontSizeMultiplier={GROWS} numberOfLines={1} style={[styles.name, { fontSize: 18 * s }]}>
        {name}
      </Text>
      {best && <Amount text={format(exercise.type, best, perHand, unit)} size={18 * s} color={COLORS.text} />}
    </Animated.View>
  );
}

// "1 h 5 min", "45 min", "2 h"
function minutesLabel(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  return [hours && `${hours} h`, minutes % 60 && `${minutes % 60} min`].filter(Boolean).join(' ');
}

const styles = StyleSheet.create({
  section: {
    backgroundColor: COLORS.background,
    overflow: 'hidden',
  },
  line: {
    position: 'absolute',
    backgroundColor: COLORS.primary,
  },
  back: {
    position: 'absolute',
    left: 0,
  },
  dot: {
    position: 'absolute',
    backgroundColor: COLORS.background,
    borderColor: COLORS.white,
  },
  title: {
    fontFamily: FONTS.bold,
    color: COLORS.text,
    includeFontPadding: false,
  },
  minutes: {
    fontFamily: FONTS.medium,
    color: COLORS.iconMuted,
  },
  row: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  name: {
    flex: 1,
    fontFamily: FONTS.bold,
    color: COLORS.text,
  },
  links: {
    position: 'absolute',
    alignItems: 'flex-start',
  },
});
