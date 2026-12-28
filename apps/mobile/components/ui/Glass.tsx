import { Platform, StyleSheet, View } from 'react-native';
import { BlurView } from 'expo-blur';

import { BORDER_WIDTHS, RADIUS } from '@/constants/layout';
import { COLORS, withAlpha } from '@/constants/theme';
import type { GlassProps } from './types';

// Frosted glass filling its parent: blurs the part of `page` behind it. Android only blurs
// fast enough from version 12 on, so older phones get a solid bar.
export function Glass({ page }: GlassProps) {
  return (
    <View style={styles.glass} pointerEvents="none">
      {CAN_BLUR && (
        <BlurView
          blurTarget={page}
          blurMethod="dimezisBlurViewSdk31Plus"
          tint="systemUltraThinMaterialDark"
          intensity={60} // how strong the grey is
          blurReductionFactor={2.4} // keeps the blur as wide as at full strength
          style={StyleSheet.absoluteFill}
        />
      )}
      <View style={styles.edge} />
    </View>
  );
}

const ANDROID_12 = 31;
const CAN_BLUR = Platform.OS !== 'android' || Platform.Version >= ANDROID_12;

const styles = StyleSheet.create({
  glass: {
    ...StyleSheet.absoluteFill,
    borderRadius: RADIUS.pill,
    overflow: 'hidden',
    backgroundColor: CAN_BLUR ? undefined : COLORS.raised,
  },
  edge: {
    ...StyleSheet.absoluteFill,
    borderRadius: RADIUS.pill,
    borderWidth: BORDER_WIDTHS.hairline,
    borderColor: COLORS.glassEdge,
    backgroundColor: withAlpha(COLORS.black, 0.5), // the white text must read over Home's white list
  },
});
