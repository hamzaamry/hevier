import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useDerivedValue } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { Link } from './Link';
import { Reveal } from './Reveal';
import { COLORS, FONTS, HOME_COLORS } from '@/constants/theme';
import { plural } from '@/lib/format/text';
import type { WorkoutRowProps, WorkoutsEndProps, WorkoutsTitleProps } from './types';

// Every workout on one line, down to the first one. Sizes on a 360 wide phone.
const ROW = 66;
const LINE_X = 36;
const TITLE_HEIGHT = 137;
const GROWS = 1.2;

export function WorkoutsTitle({ count, scale: s, width, top, head }: WorkoutsTitleProps) {
  const shown = useDerivedValue(() => head.get() - top);
  const height = TITLE_HEIGHT * s;
  const side = width - 30 * s;
  const left = LINE_X * s;
  return (
    <View style={[styles.white, { height }]}>
      <Reveal axis="y" width={width} height={height} shown={shown}>
        <Svg width={width} height={height}>
          <Path d={`M${side} 0C${side} ${110 * s} ${left} ${50 * s} ${left} ${height}`} fill="none" stroke={COLORS.primary} strokeWidth={2.5 * s} />
        </Svg>
      </Reveal>
      <Text allowFontScaling={false} style={[styles.title, { left: 22 * s, top: 16 * s, fontSize: 36 * s, letterSpacing: -1.15 * s }]}>
        {count} {plural(count, 'workout')}.
      </Text>
    </View>
  );
}

export const WorkoutRow = memo(function WorkoutRow({ workout, scale: s, day, amount, onOpen, onMenu }: WorkoutRowProps) {
  return (
    <Pressable
      style={({ pressed }) => [styles.white, styles.row, { height: ROW * s, paddingLeft: 66 * s, paddingRight: 22 * s }, pressed && styles.pressed]}
      onPress={() => onOpen(workout.id)}
      onLongPress={() => onMenu(workout.id)}>
      <View style={[styles.line, { left: (LINE_X - 1.25) * s, width: 2.5 * s, height: ROW * s + 1 }]} />
      <View style={[styles.dot, dotAt(5, s)]} />
      <View style={styles.words}>
        <Text maxFontSizeMultiplier={GROWS} numberOfLines={1} style={[styles.name, { fontSize: 18 * s }]}>
          {workout.title}
        </Text>
        <Text maxFontSizeMultiplier={GROWS} style={[styles.day, { fontSize: 14 * s }]}>
          {day}
        </Text>
      </View>
      {/* One line: Android can measure it a hair too narrow and wrap "1h 0min". */}
      <Text maxFontSizeMultiplier={GROWS} numberOfLines={1} ellipsizeMode="clip" style={[styles.name, { fontSize: 18 * s }]}>
        {amount}
      </Text>
    </Pressable>
  );
});

export function WorkoutsEnd({ scale: s, day, onTop }: WorkoutsEndProps) {
  return (
    <View style={styles.white}>
      <View style={[styles.row, { height: ROW * s, paddingLeft: 66 * s }]}>
        <View style={[styles.line, { left: (LINE_X - 1.25) * s, width: 2.5 * s, height: (ROW / 2) * s + 1 }]} />
        <View style={[styles.dot, styles.end, dotAt(6, s)]} />
        <View>
          <Text maxFontSizeMultiplier={GROWS} style={[styles.name, { fontSize: 18 * s }]}>
            Where it started
          </Text>
          <Text maxFontSizeMultiplier={GROWS} style={[styles.day, { fontSize: 14 * s }]}>
            {day}
          </Text>
        </View>
      </View>
      <View style={{ marginLeft: 66 * s }}>
        <Link label="Back to today" size={17 * s} onPress={onTop} />
      </View>
    </View>
  );
}

function dotAt(radius: number, s: number) {
  const size = (2 * radius + 2.5) * s;
  return { left: LINE_X * s - size / 2, top: (ROW * s - size) / 2, width: size, height: size, borderRadius: size / 2, borderWidth: 2.5 * s };
}

const styles = StyleSheet.create({
  white: {
    backgroundColor: COLORS.white,
  },
  title: {
    position: 'absolute',
    fontFamily: FONTS.bold,
    color: HOME_COLORS.ink,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  pressed: {
    opacity: 0.6,
  },
  line: {
    position: 'absolute',
    top: -1, // no gap where two rows meet between pixels
    backgroundColor: COLORS.primary,
  },
  dot: {
    position: 'absolute',
    backgroundColor: COLORS.white,
    borderColor: HOME_COLORS.ink,
  },
  end: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  words: {
    flex: 1,
  },
  name: {
    fontFamily: FONTS.bold,
    color: HOME_COLORS.ink,
  },
  day: {
    fontFamily: FONTS.medium,
    color: HOME_COLORS.muted,
  },
});
