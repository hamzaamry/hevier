import { Pressable, StyleSheet, Text, View } from 'react-native';

import { POSES } from '@/constants/body';
import { POSE_LABELS } from '@/constants/labels';
import { BORDER_WIDTHS, HIT_SLOPS, RADIUS, SPACE } from '@/constants/layout';
import { BODY_PAGE_SIZES as S } from '@/constants/sizes';
import { COLORS, PHOTO_COLORS, STATS_COLORS, TYPE } from '@/constants/theme';
import type { PosePillsProps } from './types';

// Front, Side, Back, readable over any photo.
export function PosePills({ pose, onPose, style }: PosePillsProps) {
  return (
    <View style={[styles.row, style]}>
      {POSES.map((p) => (
        <Pressable
          key={p}
          style={[styles.pill, p === pose && styles.on]}
          onPress={() => onPose(p)}
          hitSlop={{ top: HIT_SLOPS.sm, bottom: HIT_SLOPS.sm }}
          accessibilityRole="tab"
          accessibilityState={{ selected: p === pose }}>
          <Text style={[TYPE.smallMedium, p === pose && styles.labelOn]}>{POSE_LABELS[p]}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: SPACE.sm,
  },
  pill: {
    height: S.posePill,
    paddingHorizontal: SPACE.lg,
    borderRadius: RADIUS.round,
    justifyContent: 'center',
    borderWidth: BORDER_WIDTHS.hairline,
    borderColor: STATS_COLORS.edge,
    backgroundColor: PHOTO_COLORS.button,
  },
  on: {
    backgroundColor: COLORS.white,
  },
  labelOn: {
    color: COLORS.black,
  },
});
