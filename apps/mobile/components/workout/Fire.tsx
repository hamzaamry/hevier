import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import type { FireProps } from './types';
import { FIRE_CLIPS } from '@/constants/fireClips';
import { WIN_MOTION } from '@/constants/motion';
import { PixelFire, type PixelClip } from '@/modules/pixel-fire';

const CLIPS: Record<keyof typeof FIRE_CLIPS, PixelClip> = { ...FIRE_CLIPS, flame: { ...FIRE_CLIPS.flame, glow: WIN_MOTION.glowMs } };

// A baked piece of fire at a point of its parent; it plays from when it appears.
export const Fire = memo(function Fire({ clip, x, y, cell = FIRE_CLIPS[clip].cell }: FireProps) {
  const { w, h, ax, ay } = FIRE_CLIPS[clip];
  if (!PixelFire) return null;
  return (
    // Touches pass through a View only: the native view ignores pointerEvents.
    <View pointerEvents="none" style={{ position: 'absolute', left: x - ax * cell, top: y - ay * cell, width: w * cell, height: h * cell }}>
      <PixelFire clip={CLIPS[clip]} style={StyleSheet.absoluteFill} />
    </View>
  );
});
