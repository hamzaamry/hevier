import { memo, useMemo } from 'react';
import { Pressable, StyleSheet, useWindowDimensions } from 'react-native';

import { BodySide } from '@/components/body/MuscleMapBody';
import { groupColors, groupsOfMuscle, muscleOfGroup } from '@/components/body/bodyColors';
import { LAYOUT, SPACE } from '@/constants/layout';
import { MUSCLE_MAP_BODY_SIZES } from '@/constants/sizes';
import { MALE_BACK, MALE_FRONT } from '@musclemap/assets';
import type { MuscleBodyProps } from './types';

// Front and back, as big as fits. Not for a screen reader: what it shows is also in words.
export const MuscleBody = memo(function MuscleBody({ shades, width, gap = SPACE.sm, focus, onMuscle, onAround, style }: MuscleBodyProps) {
  const screen = useWindowDimensions().width;
  const { crop } = MUSCLE_MAP_BODY_SIZES;
  const height = (Math.min(width, (screen - 2 * LAYOUT.screenMargin - gap) / 2) * crop.h) / crop.w;
  // The same values while nothing changes, so the memoized sides don't redraw.
  const side = useMemo(
    () => ({
      height,
      colorOf: groupColors(shades),
      focus: focus && { groups: new Set(focus.muscles.flatMap((m) => groupsOfMuscle(m, shades))), fade: focus.fade },
      onPress:
        onMuscle &&
        ((group: string) => {
          const muscle = muscleOfGroup(group, shades);
          if (muscle) onMuscle(muscle);
        }),
    }),
    [height, shades, focus, onMuscle]
  );
  return (
    <Pressable style={[styles.row, { gap }, style]} onPress={onAround} disabled={!onAround} accessible={false} importantForAccessibility="no-hide-descendants">
      <BodySide diagram={MALE_FRONT} {...side} />
      <BodySide diagram={MALE_BACK} {...side} />
    </Pressable>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
});
