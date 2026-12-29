import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { TRAINING_SIZES as S } from '@/constants/sizes';
import { COLORS, FONTS } from '@/constants/theme';
import { RADIUS, SPACE } from '@/constants/layout';
import { PRESSED_OPACITY } from '@/constants/ui';
import { restTime, useCountBump, useSecondsLeft } from '@/hooks/useRest';
import { clock } from '@/lib/format/duration';
import { adjustRest, skipRest } from '@/stores/activeWorkoutStore';
import { placeOf } from './glide';
import type { GapProps } from './types';

// What the line's gap before the next set holds: the rest, or the way out of a workout left open.
export function Gap({ glide, late, scale: s, open, focused, go, rest, onFinish, onDiscard }: GapProps) {
  const style = useAnimatedStyle(() => {
    const { y, o } = placeOf(glide, 'rest');
    return { opacity: o * late.get(), transform: [{ translateY: (y + (1 - late.get()) * 10) * s }] };
  });
  return (
    <Animated.View
      style={[styles.gap, { left: S.textX * s }, style]}
      pointerEvents={open ? 'box-none' : 'none'}
      importantForAccessibility={open ? 'auto' : 'no-hide-descendants'}>
      {rest && <Time {...rest} go={go} focused={focused} scale={s} />}
      {/* Gone with Go, but still there: the time above must not move. */}
      <View style={[styles.buttons, go && styles.gone]} pointerEvents={go ? 'none' : 'box-none'}>
        {rest ? (
          <>
            <Small label="-15" name="15 seconds less" scale={s} onPress={() => adjustRest(-15)} />
            <Small label="+15" name="15 seconds more" scale={s} onPress={() => adjustRest(15)} />
            <Small label="Skip" name="Skip the rest" scale={s} onPress={skipRest} />
          </>
        ) : (
          <>
            {onFinish && <Small label="Finish" scale={s} onPress={onFinish} />}
            {onDiscard && <Small label="Discard" scale={s} onPress={onDiscard} />}
          </>
        )}
      </View>
    </Animated.View>
  );
}

function Time({ endsAt, total, go, focused, scale: s }: { endsAt: number; total: number; go: boolean; focused: boolean; scale: number }) {
  const left = useSecondsLeft(endsAt, total);
  const bumped = useCountBump(left, go, focused); // Log Workout counts too, over Home
  return (
    <Animated.Text
      allowFontScaling={false}
      accessibilityLabel={go ? 'Rest over' : `Rest, ${clock(left)} left`}
      style={[styles.time, { fontSize: S.restTime * s, lineHeight: S.restTime * s, height: S.restTime * s, letterSpacing: -0.055 * S.restTime * s, marginBottom: SPACE.sm * s }, bumped]}>
      {restTime(left, go)}
    </Animated.Text>
  );
}

function Small({ label, name, scale: s, onPress }: { label: string; name?: string; scale: number; onPress: () => void }) {
  return (
    <Pressable
      style={({ pressed }) => [styles.button, { height: S.restButton * s, minWidth: 58 * s, paddingHorizontal: 14 * s }, pressed && styles.pressed]}
      hitSlop={{ top: SPACE.xs, bottom: SPACE.xs }}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={name}>
      <Text allowFontScaling={false} style={[styles.label, { fontSize: 15 * s }]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  gap: {
    position: 'absolute',
    top: 0,
  },
  time: {
    fontFamily: FONTS.bold,
    color: COLORS.primary,
    fontVariant: ['tabular-nums'],
    includeFontPadding: false,
    transformOrigin: 'left',
  },
  buttons: {
    flexDirection: 'row',
    gap: SPACE.sm,
  },
  gone: {
    opacity: 0,
  },
  button: {
    borderRadius: RADIUS.button,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
  },
  pressed: {
    opacity: PRESSED_OPACITY,
  },
  label: {
    fontFamily: FONTS.semibold,
    color: COLORS.text,
  },
});
