import { StyleSheet, View } from 'react-native';
import Animated, { interpolate, useAnimatedStyle } from 'react-native-reanimated';

import { SHEET_CORNER } from '@/constants/sizes';
import { COLORS } from '@/constants/theme';
import type { RoundedSheetProps } from './types';

// The black sheet that slides over the top of a page (Profile, Statistics).
export function RoundedSheet({ scrollY, covered, style, children }: RoundedSheetProps) {
  // Square by the time it meets the bar.
  const corners = useAnimatedStyle(() => {
    const radius = interpolate(scrollY.get(), [Math.max(0, covered - 2 * SHEET_CORNER), Math.max(1, covered)], [SHEET_CORNER, 0], 'clamp');
    return { borderTopLeftRadius: radius, borderTopRightRadius: radius };
  });
  return (
    <View style={style}>
      {/* Only this strip changes shape: the sheet is far too tall to redraw on every frame. */}
      <Animated.View style={[styles.corners, corners]} />
      <View style={styles.back} />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  corners: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    height: SHEET_CORNER,
    backgroundColor: COLORS.background,
  },
  back: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: SHEET_CORNER - 1, // no hairline between the two
    bottom: 0,
    backgroundColor: COLORS.background,
  },
});
