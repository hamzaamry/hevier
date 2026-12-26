import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Camera } from 'phosphor-react-native/src/icons/Camera';

import { POSES } from '@/constants/body';
import { POSE_LABELS } from '@/constants/labels';
import { RADIUS, SPACE } from '@/constants/layout';
import { BODY_SIZES, ICON_SIZES } from '@/constants/sizes';
import { COLORS, TYPE } from '@/constants/theme';
import { mediaUri } from '@/lib/workoutMedia';
import { Photo } from './Photo';
import type { PoseFramesProps } from './types';

// Front, Side and Back: the new photo, or the last one faded behind a camera.
export function PoseFrames({ drafts, previous, loading, onPress }: PoseFramesProps) {
  return (
    <View style={styles.row}>
      {POSES.map((pose) => {
        const draft = drafts[pose];
        const last = previous[pose];
        return (
          <Pressable
            key={pose}
            style={({ pressed }) => [styles.pose, pressed && styles.pressed]}
            onPress={() => onPress(pose)}
            disabled={loading !== null}
            accessibilityRole="button"
            accessibilityLabel={draft ? `${POSE_LABELS[pose]} photo added` : `Add ${POSE_LABELS[pose]} photo`}>
            <View style={styles.frame}>
              {draft && <Photo uri={draft} thumbnail style={StyleSheet.absoluteFill} />}
              {!draft && last && <Photo uri={mediaUri(last.file)} thumbnail style={[StyleSheet.absoluteFill, styles.faded]} />}
              {loading === pose && <ActivityIndicator color={COLORS.text} />}
              {!draft && loading !== pose && <Camera size={ICON_SIZES.xl} color={COLORS.text} />}
            </View>
            <Text style={styles.label}>{POSE_LABELS[pose]}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: SPACE.sm,
  },
  pose: {
    flex: 1,
  },
  pressed: {
    opacity: 0.7,
  },
  frame: {
    height: BODY_SIZES.frameHeight,
    borderRadius: RADIUS.md,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
  },
  faded: {
    opacity: 0.3,
  },
  label: {
    marginTop: SPACE.sm,
    textAlign: 'center',
    ...TYPE.small,
    color: COLORS.textSecondary,
  },
});
