import { Pressable, StyleSheet, Text } from 'react-native';

import { COLORS, FONTS } from '@/constants/theme';
import type { LinkProps } from './types';

export function Link({ label, size, onPress }: LinkProps) {
  return (
    <Pressable style={({ pressed }) => [{ height: (size / 17) * 40 }, styles.link, pressed && styles.pressed]} onPress={onPress} accessibilityRole="button">
      <Text maxFontSizeMultiplier={1.2} numberOfLines={1} style={[styles.label, { fontSize: size }]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  link: {
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.6,
  },
  label: {
    fontFamily: FONTS.bold,
    color: COLORS.primary,
  },
});
