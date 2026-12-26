import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';

import { BORDER_WIDTHS, LAYOUT, RADIUS } from '@/constants/layout';
import { COLORS, withAlpha } from '@/constants/theme';
import { PRESSED_OPACITY } from '@/constants/ui';
import type { GlassCardProps } from './types';

// Blue glass: see-through, lit from the top left, with a bright rim and a glow behind.
export function GlassCard({ children, onPress, accessibilityLabel }: GlassCardProps) {
  return (
    <Pressable style={({ pressed }) => [styles.card, pressed && styles.pressed]} onPress={onPress} accessibilityRole="button" accessibilityLabel={accessibilityLabel}>
      <View style={styles.glass}>
        <Svg width="100%" height="100%">
          <Defs>
            <LinearGradient id="tint" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={COLORS.primary} stopOpacity={0.42} />
              <Stop offset="1" stopColor={COLORS.primary} stopOpacity={0.12} />
            </LinearGradient>
            <RadialGradient id="light" cx="0.15" cy="0" r="0.9">
              <Stop offset="0" stopColor={COLORS.white} stopOpacity={0.24} />
              <Stop offset="1" stopColor={COLORS.white} stopOpacity={0} />
            </RadialGradient>
            <RadialGradient id="glow" cx="1" cy="1" r="0.7">
              <Stop offset="0" stopColor={COLORS.primary} stopOpacity={0.5} />
              <Stop offset="1" stopColor={COLORS.primary} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#tint)" />
          <Rect width="100%" height="100%" fill="url(#glow)" />
          <Rect width="100%" height="100%" fill="url(#light)" />
        </Svg>
      </View>
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: LAYOUT.cardPadding,
    borderRadius: RADIUS.xxl,
    boxShadow: [{ offsetX: 0, offsetY: 6, blurRadius: 28, color: withAlpha(COLORS.primary, 0.28) }],
  },
  pressed: {
    opacity: PRESSED_OPACITY,
  },
  glass: {
    ...StyleSheet.absoluteFill,
    borderRadius: RADIUS.xxl,
    borderWidth: BORDER_WIDTHS.hairline,
    borderColor: withAlpha(COLORS.white, 0.22),
    overflow: 'hidden',
    backgroundColor: COLORS.background,
  },
});
