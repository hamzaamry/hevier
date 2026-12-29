import { Pressable, StyleSheet, Text, useWindowDimensions } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle } from 'react-native-reanimated';

import { TAB_BAR_SIZES, TRAINING_SIZES as S } from '@/constants/sizes';
import { COLORS, FONTS, TYPE } from '@/constants/theme';
import { PRESSED_OPACITY } from '@/constants/ui';
import { useTabBarBottom } from '@/hooks/useTabBarSpace';
import type { MainButtonProps } from './types';

const LANDS = 0.8; // of the time: the ball is there, and opens into the button

// Continue, always in the same place. Finish travels up as a ball and opens into Save Workout's Save button.
export function MainButton({ scale: s, label, away, target, onPress }: MainButtonProps) {
  const { width, height } = useWindowDimensions();
  const size = S.go * s;
  const right = S.goRight * s;
  const bottom = useTabBarBottom() + TAB_BAR_SIZES.height + S.goGap * s;
  const ball = useAnimatedStyle(() => {
    const t = target ? Math.min(1, away.get() / LANDS) : 0;
    const x = target ? target.left + target.width / 2 - (width - right - size / 2) : 0;
    const y = target ? target.top + target.height / 2 - (height - bottom - size / 2) : 0;
    const k = target ? target.height / size : 1;
    return {
      transform: [{ translateX: x * t }, { translateY: y * t }, { scale: 1 + (k - 1) * t }],
      backgroundColor: interpolateColor(t, [0.3, 0.9], [COLORS.white, COLORS.primary]),
    };
  });
  const words = useAnimatedStyle(() => ({ opacity: Math.max(0, 1 - away.get() * 3) }));
  const pill = useAnimatedStyle(() => {
    const t = Math.max(0, (away.get() - LANDS) / (1 - LANDS));
    const from = target ? target.height / target.width : 1;
    return { opacity: t > 0 ? 1 : 0, transform: [{ scaleX: from + (1 - from) * t }] };
  });
  return (
    <>
      <Animated.View style={[styles.ball, { right, bottom, width: size, height: size, borderRadius: size / 2 }, ball]}>
        <Pressable style={({ pressed }) => [styles.touch, pressed && styles.pressed]} onPress={onPress} accessibilityRole="button" accessibilityLabel={label}>
          <Animated.Text allowFontScaling={false} numberOfLines={1} style={[styles.label, { fontSize: 19 * s, letterSpacing: -0.38 * s }, words]}>
            {label}
          </Animated.Text>
        </Pressable>
      </Animated.View>
      {target && (
        <Animated.View style={[styles.pill, target, { borderRadius: target.height / 2 }, pill]} pointerEvents="none" importantForAccessibility="no-hide-descendants">
          <Text style={TYPE.bodyMedium}>Save</Text>
        </Animated.View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  ball: {
    position: 'absolute',
  },
  touch: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: PRESSED_OPACITY,
  },
  label: {
    fontFamily: FONTS.bold,
    color: COLORS.black,
  },
  pill: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
  },
});
