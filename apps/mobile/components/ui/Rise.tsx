import { useEffect } from 'react';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { ROUTINE_LIST_MOTION } from '@/constants/motion';
import type { RiseProps } from './types';

const { enterMs, enterFrom, maxSteps, stepMs } = ROUTINE_LIST_MOTION;

// Something sliding in when it appears, a little after what is above it (`place`); `off`: it is just there.
// Not `entering`: on a busy Android phone Reanimated can drop it and leave the thing too low.
export function Rise({ place, off, exiting, children }: RiseProps) {
  const shown = useSharedValue(off ? 1 : 0);
  useEffect(() => {
    if (!off) shown.set(withDelay(Math.min(place, maxSteps) * stepMs, withTiming(1, { duration: enterMs, easing: Easing.out(Easing.cubic) })));
    // Only when it appears: a dropped routine card must not slide in again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const style = useAnimatedStyle(() => ({
    opacity: shown.get(),
    transform: [{ translateY: (1 - shown.get()) * enterFrom }],
  }));
  return (
    <Animated.View style={style} exiting={exiting}>
      {children}
    </Animated.View>
  );
}
