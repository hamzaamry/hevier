import { Pressable, StyleSheet, Text } from 'react-native';

import { RADIUS, SPACE } from '@/constants/layout';
import { PROFILE_TAB_SIZES } from '@/constants/sizes';
import { COLORS, TYPE } from '@/constants/theme';
import { PRESSED_OPACITY } from '@/constants/ui';
import type { PhotoPillProps } from './types';

// A round-ended button on the photo.
export function PhotoPill({ ref, icon, label, detail, iconOnly, color, textColor = COLORS.white, onPress, style }: PhotoPillProps) {
  return (
    <Pressable
      ref={ref}
      style={({ pressed }) => [styles.pill, { backgroundColor: color }, iconOnly && styles.round, pressed && styles.pressed, style]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={detail ? `${label}, ${detail}` : label}>
      {icon}
      {!iconOnly && (
        <Text style={[TYPE.bodyMedium, { color: textColor }]} maxFontSizeMultiplier={PROFILE_TAB_SIZES.pillMaxFont} numberOfLines={1}>
          {label}
        </Text>
      )}
      {detail && (
        <Text style={[TYPE.body, styles.detail, { color: textColor }]} maxFontSizeMultiplier={PROFILE_TAB_SIZES.pillMaxFont} numberOfLines={1}>
          {detail}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    height: PROFILE_TAB_SIZES.pill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
    paddingLeft: SPACE.md,
    paddingRight: SPACE.lg,
    borderRadius: RADIUS.pill,
    flexShrink: 1,
  },
  round: {
    width: PROFILE_TAB_SIZES.pill,
    flexShrink: 0,
    justifyContent: 'center',
    paddingLeft: 0,
    paddingRight: 0,
  },
  pressed: {
    opacity: PRESSED_OPACITY,
  },
  detail: {
    flexShrink: 1,
    opacity: 0.8,
  },
});
