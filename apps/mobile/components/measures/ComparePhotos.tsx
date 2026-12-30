import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';

import { BORDER_WIDTHS, HIT_SLOPS, RADIUS, SPACE } from '@/constants/layout';
import { BODY_PAGE_SIZES, BODY_SIZES, SHEET_CORNER } from '@/constants/sizes';
import { COLORS } from '@/constants/theme';
import { mediaUri } from '@/lib/workoutMedia';
import { Photo } from './Photo';
import type { ComparePhotosProps } from './types';

// The older photo on the left of a line, the newer on the right; drag the line across them.
export function CompareLine({ older, newer, height }: ComparePhotosProps) {
  const [width, setWidth] = useState(0);
  // The line's place, 0 to 1 of the width.
  const at = useSharedValue(0.5);
  const from = useSharedValue(0.5);

  // Sideways only: up and down still scrolls the page.
  const pan = Gesture.Pan()
    .activeOffsetX([-HIT_SLOPS.xs, HIT_SLOPS.xs])
    .failOffsetY([-HIT_SLOPS.xl, HIT_SLOPS.xl])
    .onStart(() => {
      from.value = at.value;
    })
    .onUpdate((e) => {
      if (width > 0) at.value = Math.min(1, Math.max(0, from.value + e.translationX / width));
    });
  const clip = useAnimatedStyle(() => ({ width: at.value * width }));
  const line = useAnimatedStyle(() => ({ transform: [{ translateX: at.value * width }] }));

  return (
    <GestureDetector gesture={pan}>
      <View style={[styles.box, { height }]} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        <Photo uri={mediaUri(newer.file)} style={StyleSheet.absoluteFill} />
        <Animated.View style={[styles.clip, clip]}>
          <Photo uri={mediaUri(older.file)} style={{ width, height: '100%' }} />
        </Animated.View>
        <Animated.View style={[styles.line, line]}>
          <View style={styles.handle}>
            <View style={styles.grip} />
            <View style={styles.grip} />
          </View>
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

export function CompareSideBySide({ older, newer, height }: ComparePhotosProps) {
  return (
    <View style={[styles.sides, { height }]}>
      <Photo uri={mediaUri(older.file)} style={styles.side} />
      <Photo uri={mediaUri(newer.file)} style={styles.side} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    width: '100%',
    overflow: 'hidden',
  },
  clip: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    overflow: 'hidden',
  },
  line: {
    position: 'absolute',
    left: -BORDER_WIDTHS.hairline,
    top: 0,
    bottom: 0,
    width: BODY_SIZES.gap,
    alignItems: 'center',
    backgroundColor: COLORS.white,
  },
  handle: {
    position: 'absolute',
    bottom: SHEET_CORNER + 2 * SPACE.lg + BODY_PAGE_SIZES.posePill, // over the sides' pills
    width: BODY_SIZES.compareHandleWidth,
    height: BODY_SIZES.compareHandleHeight,
    borderRadius: RADIUS.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACE.xs,
    backgroundColor: COLORS.white,
  },
  grip: {
    width: BORDER_WIDTHS.hairline,
    height: BODY_SIZES.compareHandleHeight / 2,
    backgroundColor: COLORS.black,
  },
  sides: {
    flexDirection: 'row',
    gap: BODY_SIZES.gap,
  },
  side: {
    flex: 1,
  },
});
