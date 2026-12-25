import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { COLORS, withAlpha } from '@/constants/theme';
import { UPDATE_PROGRESS_SIZES } from '@/constants/sizes';
import { useUpdate } from '@/stores/updateStore';

// A thin blue line under the status bar, on every screen, while an update downloads.
// No text and nothing to tap: the app stays fully usable underneath.
export function UpdateProgressBar() {
  const { phase, progress } = useUpdate();
  const insets = useSafeAreaInsets();
  if (phase !== 'downloading') return null;
  return (
    <View pointerEvents="none" style={[styles.track, { top: insets.top }]}>
      <View style={[styles.fill, { width: `${Math.round(progress * 100)}%` }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: UPDATE_PROGRESS_SIZES.lineHeight,
    backgroundColor: withAlpha(COLORS.text, 0.12),
  },
  fill: {
    height: '100%',
    backgroundColor: COLORS.primary,
  },
});
