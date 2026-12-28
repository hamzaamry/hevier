import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import Animated, { interpolate, useAnimatedStyle } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Gear } from 'phosphor-react-native/src/icons/Gear';
import { PencilSimple } from 'phosphor-react-native/src/icons/PencilSimple';

import { HIT_SLOPS, RADIUS, SPACE } from '@/constants/layout';
import { ICON_SIZES, PROFILE_TAB_SIZES as S } from '@/constants/sizes';
import { COLORS, TYPE } from '@/constants/theme';
import { PRESSED_OPACITY } from '@/constants/ui';
import type { ProfileBarProps } from './types';

// Pencil and gear over the photo; once the sheet reaches them, a black bar with the name.
export function ProfileBar({ name, scrollY, covered }: ProfileBarProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const black = useAnimatedStyle(() => ({ opacity: interpolate(scrollY.get(), [covered - SPACE.lg, covered], [0, 1], 'clamp') }));
  // As the big name goes under the bar.
  const from = covered + S.nameTop;
  const title = useAnimatedStyle(() => {
    const t = interpolate(scrollY.get(), [from, from + S.nameLine], [0, 1], 'clamp');
    return { opacity: t, transform: [{ translateY: (1 - t) * SPACE.sm }] };
  });
  return (
    <View style={[styles.bar, { height: insets.top + S.bar, paddingTop: insets.top }]} pointerEvents="box-none">
      <Animated.View style={[styles.black, black]} pointerEvents="none" />
      <Animated.Text style={[styles.name, title]} numberOfLines={1} maxFontSizeMultiplier={1.3} importantForAccessibility="no">
        {name}
      </Animated.Text>
      <RoundButton label="Edit profile" onPress={() => router.push('/edit-profile')}>
        <PencilSimple size={ICON_SIZES.lg} color={COLORS.white} />
      </RoundButton>
      <RoundButton label="Settings" onPress={() => router.push('/settings')}>
        <Gear size={ICON_SIZES.lg} color={COLORS.white} />
      </RoundButton>
    </View>
  );
}

function RoundButton({ label, onPress, children }: { label: string; onPress: () => void; children: React.ReactNode }) {
  return (
    <Pressable
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
      onPress={onPress}
      hitSlop={HIT_SLOPS.xs}
      accessibilityRole="button"
      accessibilityLabel={label}>
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
    paddingLeft: SPACE.lg,
    paddingRight: SPACE.md,
  },
  black: {
    ...StyleSheet.absoluteFill,
    backgroundColor: COLORS.background,
  },
  name: {
    ...TYPE.headingSemibold,
    flex: 1,
    pointerEvents: 'none',
  },
  button: {
    width: S.button,
    height: S.button,
    borderRadius: RADIUS.round,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.overlay,
  },
  pressed: {
    opacity: PRESSED_OPACITY,
  },
});
