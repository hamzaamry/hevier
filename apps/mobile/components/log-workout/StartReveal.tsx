import { useEffect, useRef } from 'react';
import { StyleSheet, useWindowDimensions, type View } from 'react-native';
import Animated, {
  Easing,
  measure,
  useAnimatedRef,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnUI } from 'react-native-worklets';

import { START_MOTION } from '@/constants/motion';
import { COLORS } from '@/constants/theme';
import type { FlyingPictureProps, StartRevealProps } from './types';

// Start on the Workout tab: the card opens up into Log Workout and its pictures
// move to their exercises (lib/workout/startFlight.ts).

const EASE = Easing.bezier(0.3, 0.9, 0.25, 1);

// The card, growing behind the page until it is the page.
export function StartReveal({ card }: StartRevealProps) {
  const { width, height } = useWindowDimensions();
  const open = useSharedValue(0);
  useEffect(() => {
    open.set(withTiming(1, { duration: START_MOTION.openMs, easing: EASE }));
  }, [open]);
  const style = useAnimatedStyle(() => {
    const left = 1 - open.get();
    return {
      opacity: left,
      transform: [
        { translateX: card.x * left },
        { translateY: card.y * left },
        { scaleX: 1 - (1 - card.width / width) * left },
        { scaleY: 1 - (1 - card.height / height) * left },
      ],
    };
  });
  return <Animated.View pointerEvents="none" style={[styles.card, { width, height }, style]} />;
}

// An exercise's picture, coming from its spot on the card.
export function FlyingPicture({ from, order, children }: FlyingPictureProps) {
  const ref = useAnimatedRef<View>();
  const offset = useSharedValue({ x: 0, y: 0 });
  const landed = useSharedValue(from ? 0 : 1);
  const started = useRef(false);
  function fly() {
    if (!from || started.current) return;
    started.current = true;
    scheduleOnUI(() => {
      'worklet';
      const place = measure(ref);
      if (!place) {
        landed.set(1);
        return;
      }
      offset.set({ x: from.x - place.pageX, y: from.y - place.pageY });
      landed.set(withDelay(order * START_MOTION.stepMs, withTiming(1, { duration: START_MOTION.pictureMs, easing: EASE })));
    });
  }
  const style = useAnimatedStyle(() => {
    const left = 1 - landed.get();
    const { x, y } = offset.get();
    return { transform: [{ translateX: x * left }, { translateY: y * left }] };
  });
  return (
    <Animated.View ref={ref} style={style} onLayout={fly}>
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    position: 'absolute',
    top: 0,
    left: 0,
    transformOrigin: 'top left',
    backgroundColor: COLORS.surface,
  },
});
