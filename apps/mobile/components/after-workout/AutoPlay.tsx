import { useEffect, useRef, useState } from 'react';
import { AppState, Pressable, StyleSheet, View } from 'react-native';
import { useIsFocused } from 'expo-router';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';
import { X } from 'phosphor-react-native/src/icons/X';

import { POSTER_COLORS as C, withAlpha } from '@/constants/theme';
import { useScreenReader } from '@/hooks/useScreenReader';
import { useStage } from './Stage';
import type { AutoProgressProps, CloseButtonProps } from './types';

// The parts of a story that plays by itself.

// One thin line per page. The current one fills while its page is shown, then calls `onEnd`.
export function AutoProgress({ count, index, ms, held, dark, onEnd }: AutoProgressProps) {
  const { top } = useStage();
  const still = useReducedMotion();
  const reader = useScreenReader();
  const color = dark ? C.paper : C.ink;
  // Without the timer a page waits for a tap.
  const timed = !still && reader === false;
  const seen = useSeen();
  return (
    <View style={[styles.lines, { top: top + 12 }]} pointerEvents="none">
      {Array.from({ length: count }, (_, i) => (
        <View key={i} style={[styles.line, { backgroundColor: withAlpha(color, 0.3) }]}>
          {i === index && timed ? (
            <Filling color={color} ms={ms} held={held || !seen} onEnd={onEnd} />
          ) : (
            // Empty until the phone has said if a screen reader is on.
            (i < index || (i === index && (still || reader))) && <View style={[styles.fill, { backgroundColor: color }]} />
          )}
        </View>
      ))}
    </View>
  );
}

// Is this screen in front of the user? A story waits while the app is in the background or another screen is over it.
function useSeen(): boolean {
  const focused = useIsFocused();
  const [active, setActive] = useState(true);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => setActive(state === 'active'));
    return () => sub.remove();
  }, []);
  return focused && active;
}

// Mounted anew for each page, so it always starts empty.
function Filling({ color, ms, held, onEnd }: Pick<AutoProgressProps, 'ms' | 'held' | 'onEnd'> & { color: string }) {
  const filled = useSharedValue(0);
  const ended = useRef(onEnd);
  useEffect(() => {
    ended.current = onEnd;
  });
  useEffect(() => {
    if (held) return;
    const end = () => ended.current();
    // On the UI side, where what is left is read exactly.
    scheduleOnUI(() => {
      'worklet';
      filled.set(
        withTiming(1, { duration: ms * (1 - filled.get()), easing: Easing.linear }, (done) => {
          if (done) scheduleOnRN(end);
        })
      );
    });
    return () => {
      scheduleOnUI(() => {
        'worklet';
        cancelAnimation(filled);
      });
    };
  }, [held, ms, filled]);
  const fill = useAnimatedStyle(() => ({ transform: [{ scaleX: filled.get() }] }));
  return <Animated.View style={[styles.fill, { backgroundColor: color }, fill]} />;
}

export function CloseButton({ dark, onPress }: CloseButtonProps) {
  const { top } = useStage();
  return (
    <Pressable style={[styles.close, { top: top + 18 }]} onPress={onPress} accessibilityRole="button" accessibilityLabel="Close">
      <X size={24} color={dark ? C.paper : C.ink} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  lines: {
    position: 'absolute',
    left: 14,
    right: 14,
    flexDirection: 'row',
    gap: 5,
    zIndex: 3,
  },
  line: {
    flex: 1,
    height: 2.5,
  },
  fill: {
    ...StyleSheet.absoluteFill,
    transformOrigin: 'left',
  },
  close: {
    position: 'absolute',
    right: 4,
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 3,
  },
});
