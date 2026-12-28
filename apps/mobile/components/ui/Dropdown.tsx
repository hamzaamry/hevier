import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useDerivedValue, useSharedValue, withTiming } from 'react-native-reanimated';
import { CaretDown } from 'phosphor-react-native/src/icons/CaretDown';

import { DROPDOWN_MOTION } from '@/constants/motion';
import { ICON_SIZES } from '@/constants/sizes';
import { COLORS } from '@/constants/theme';
import { PRESSED_OPACITY } from '@/constants/ui';
import type { DropdownProps } from './types';

const timing = { duration: DROPDOWN_MOTION.openMs };

// A row that slides open under itself and pushes the rest down.
export function Dropdown({ open, onToggle, label, header, children }: DropdownProps) {
  // What's inside is only built once the row has been opened.
  const [used, setUsed] = useState(open);
  if (open && !used) setUsed(true);
  const inside = useSharedValue(0);
  const height = useDerivedValue(() => withTiming(open ? inside.get() : 0, timing));
  const turn = useDerivedValue(() => withTiming(open ? 180 : 0, timing));
  const body = useAnimatedStyle(() => ({ height: height.get() }));
  const arrow = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.get()}deg` }] }));
  return (
    <View>
      <Pressable
        style={({ pressed }) => pressed && styles.pressed}
        onPress={onToggle}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ expanded: open }}>
        {header(
          <Animated.View style={arrow}>
            <CaretDown size={ICON_SIZES.sm} color={COLORS.textSecondary} />
          </Animated.View>
        )}
      </Pressable>
      <Animated.View style={[styles.body, body]} importantForAccessibility={open ? 'auto' : 'no-hide-descendants'}>
        <View style={styles.inside} onLayout={(e) => inside.set(e.nativeEvent.layout.height)}>
          {used && children}
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  pressed: {
    opacity: PRESSED_OPACITY,
  },
  body: {
    overflow: 'hidden',
  },
  inside: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
  },
});
