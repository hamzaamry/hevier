import { Pressable, StyleSheet, Text, View } from 'react-native';

import { BORDER_WIDTHS, LAYOUT, RADIUS, SPACE } from '@/constants/layout';
import { BODY_PAGE_SIZES as S } from '@/constants/sizes';
import { COLORS, LINE_HEIGHTS, PHOTO_COLORS, STATS_COLORS, TYPE } from '@/constants/theme';
import { DISABLED_OPACITY, PRESSED_OPACITY } from '@/constants/ui';
import type { DayButtonsProps } from './types';

// The one row of buttons of the Body page, always in the same place.
export function DayButtons({ buttons, error, onPhoto }: DayButtonsProps) {
  return (
    <View style={styles.area}>
      {error && (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      )}
      <View style={styles.row}>
        {buttons.map(({ label, name, onPress, primary, small, disabled, held, onHold }) =>
          onPress || onHold ? (
            <Pressable
              key={onHold ? 'hold' : label}
              style={({ pressed }) => [styles.button, small ? styles.small : styles.wide, onPhoto && styles.onPhoto, primary && styles.primary, pressed && styles.pressed, disabled && styles.disabled]}
              disabled={disabled}
              onPress={onPress}
              onPressIn={onHold && (() => onHold(true))}
              onPressOut={onHold && (() => onHold(false))}
              // A screen reader taps it on and off instead of holding.
              accessibilityActions={onHold && [{ name: 'activate' }]}
              onAccessibilityAction={onHold && (() => onHold(!held))}
              accessibilityState={{ disabled, ...(onHold ? { selected: held } : {}) }}
              accessibilityRole="button"
              accessibilityLabel={name ?? label}>
              <Text style={TYPE.bodyMedium} numberOfLines={1} adjustsFontSizeToFit>
                {label}
              </Text>
            </Pressable>
          ) : (
            <Text key={label} style={styles.tip}>
              {label}
            </Text>
          )
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  area: {
    paddingHorizontal: LAYOUT.screenMargin,
    paddingBottom: SPACE.xl,
  },
  error: {
    paddingBottom: SPACE.sm,
    textAlign: 'center',
    ...TYPE.callout,
  },
  row: {
    minHeight: S.buttons,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
  },
  button: {
    height: S.buttons,
    paddingHorizontal: SPACE.sm,
    borderRadius: RADIUS.xl,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: STATS_COLORS.chip,
  },
  wide: {
    flex: 1,
  },
  small: {
    minWidth: S.smallButton,
    paddingHorizontal: SPACE.md,
  },
  onPhoto: {
    borderWidth: BORDER_WIDTHS.hairline,
    borderColor: STATS_COLORS.edge, // a dark photo would swallow it
    backgroundColor: PHOTO_COLORS.button,
  },
  primary: {
    borderWidth: 0,
    backgroundColor: COLORS.primary,
  },
  pressed: {
    opacity: PRESSED_OPACITY,
  },
  disabled: {
    opacity: DISABLED_OPACITY,
  },
  tip: {
    flex: 1,
    textAlign: 'center',
    ...TYPE.callout,
    lineHeight: LINE_HEIGHTS.snug,
    color: STATS_COLORS.quiet,
  },
});
