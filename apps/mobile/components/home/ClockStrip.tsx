import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { COLORS } from '@/constants/theme';
import type { ClockStripProps } from './types';

// Behind the clock, in the colour of the part under it, so text never runs through the icons.
// Its own component: mounted once the layout is known, or a slow start keeps the wrong colour.
export function ClockStrip({ height, scrollY, openerEnd, listTop }: ClockStripProps) {
  const color = useAnimatedStyle(() => {
    const y = scrollY.get() + height / 2;
    return { backgroundColor: y < openerEnd ? COLORS.primary : y < listTop ? COLORS.background : COLORS.white };
  });
  return <Animated.View style={[styles.strip, { height }, color]} pointerEvents="none" />;
}

const styles = StyleSheet.create({
  strip: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
  },
});
