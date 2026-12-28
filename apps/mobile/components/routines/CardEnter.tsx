import { useEffect } from 'react';
import Animated, { Easing, FadeOut, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { ROUTINE_LIST_MOTION } from '@/constants/motion';
import type { CardEnterProps } from './types';

const { enterMs, enterFrom, leaveMs, maxSteps, stepMs } = ROUTINE_LIST_MOTION;

// A routine card sliding in, a little after the one above it (`place` in its folder).
// Not `entering`: on a busy Android phone Reanimated can drop it and leave the card too low.
export function CardEnter({ place, children }: CardEnterProps) {
  const shown = useSharedValue(0);
  useEffect(() => {
    shown.set(withDelay(Math.min(place, maxSteps) * stepMs, withTiming(1, { duration: enterMs, easing: Easing.out(Easing.cubic) })));
    // Only when the card appears: a dropped card must not slide in again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const style = useAnimatedStyle(() => ({
    opacity: shown.get(),
    transform: [{ translateY: (1 - shown.get()) * enterFrom }],
  }));
  return (
    <Animated.View style={style} exiting={FadeOut.duration(leaveMs)}>
      {children}
    </Animated.View>
  );
}
