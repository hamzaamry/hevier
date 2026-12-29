import { useEffect, useRef, useState } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

import { ROUND_MOTION as M } from '@/constants/motion';
import type { FoldProps } from './types';

// Opens and closes what is in it, which exists only while some of it shows.
// Not a Reanimated layout animation: those drop frames on Android.
export function Fold({ open, soon = false, children }: FoldProps) {
  const ms = useReducedMotion() ? 0 : M.foldMs;
  const [shown, setShown] = useState(open);
  if ((open || soon) && !shown) setShown(true);
  const p = useSharedValue(open ? 1 : 0);
  const full = useSharedValue(0);
  const was = useRef(open);
  useEffect(() => {
    if (was.current === open) return;
    was.current = open;
    p.set(withTiming(open ? 1 : 0, { duration: ms, easing: Easing.inOut(Easing.cubic) }));
  }, [open, ms, p]);
  useEffect(() => {
    if (open || soon) return;
    const t = setTimeout(() => setShown(false), ms);
    return () => clearTimeout(t);
  }, [open, soon, ms]);
  // Fully open it is as tall as it likes, and fires may stick out. It doesn't fade: the Delete behind each row would show.
  const style = useAnimatedStyle(() => {
    const at = p.get();
    return at === 1 ? { height: 'auto', overflow: 'visible' } : { height: full.get() * at, overflow: 'hidden' };
  });
  // Out of the flow until then: inside a closed box it would measure 0.
  const inner = useAnimatedStyle(() => ({ position: p.get() === 1 ? 'relative' : 'absolute' }));
  if (!shown) return null;
  return (
    <Animated.View style={style} pointerEvents={open ? 'auto' : 'none'} importantForAccessibility={open ? 'auto' : 'no-hide-descendants'}>
      <Animated.View style={[styles.inner, inner]} onLayout={(e) => full.set(e.nativeEvent.layout.height)}>
        {children}
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  inner: {
    top: 0,
    left: 0,
    right: 0,
  },
});
