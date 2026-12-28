import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { STATISTICS_MOTION } from '@/constants/motion';
import { STATISTICS_SIZES } from '@/constants/sizes';
import { RADIUS, SPACE } from '@/constants/layout';
import type { GrowBarProps } from './types';

// A bar that grows to its length.
export function GrowBar({ share, color }: GrowBarProps) {
  const width = useSharedValue(0);
  useEffect(() => {
    width.set(withTiming(share * STATISTICS_SIZES.barRoom, { duration: STATISTICS_MOTION.growMs }));
  }, [share, width]);
  const long = useAnimatedStyle(() => ({ width: `${width.get()}%` }));
  if (share === 0) return null;
  return <Animated.View style={[styles.bar, { backgroundColor: color }, long]} />;
}

const styles = StyleSheet.create({
  bar: {
    height: STATISTICS_SIZES.bar,
    minWidth: SPACE.xs,
    marginRight: SPACE.sm,
    borderRadius: RADIUS.sm,
  },
});
