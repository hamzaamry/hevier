import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import type { RevealProps } from './types';

// Shows its picture up to an edge that moves. The window and the picture slide opposite ways,
// so a big drawing appears bit by bit without being drawn again on every frame.
export function Reveal({ axis, width, height, shown, children }: RevealProps) {
  const size = axis === 'x' ? width : height;
  const window = useAnimatedStyle(() => ({ transform: slide(axis, Math.min(0, shown.get() - size)) }));
  const picture = useAnimatedStyle(() => ({ transform: slide(axis, Math.max(0, size - shown.get())) }));
  return (
    <View style={[styles.frame, { width, height }]} pointerEvents="none">
      <Animated.View style={[styles.window, { width, height }, window]}>
        <Animated.View style={picture}>{children}</Animated.View>
      </Animated.View>
    </View>
  );
}

function slide(axis: 'x' | 'y', by: number) {
  'worklet';
  return axis === 'x' ? [{ translateX: by }] : [{ translateY: by }];
}

const styles = StyleSheet.create({
  frame: {
    position: 'absolute',
    left: 0,
    top: 0,
    overflow: 'hidden',
  },
  window: {
    overflow: 'hidden',
  },
});
