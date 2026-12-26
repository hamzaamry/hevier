import { StyleSheet, View } from 'react-native';
import { MALE_FRONT } from '@musclemap/assets';
import { Path } from 'react-native-svg';

import { BodySide } from '@/components/body/MuscleMapBody';
import { TAPE_SAG, TAPE_SPOTS } from '@/constants/body';
import { RADIUS } from '@/constants/layout';
import { BODY_SIZES } from '@/constants/sizes';
import { COLORS } from '@/constants/theme';
import type { TapeFigureProps } from './types';

const NO_COLORS = new Map<string, string>();

// The part of the body to measure, with the tape across it.
export function TapeFigure({ kind }: TapeFigureProps) {
  const { x, y, size, from, to, at } = TAPE_SPOTS[kind];
  const sag = (to - from) * TAPE_SAG;
  return (
    <View style={styles.box}>
      <BodySide diagram={MALE_FRONT} colorOf={NO_COLORS} height={BODY_SIZES.tape} crop={{ x, y, w: size, h: size }}>
        <Path
          d={`M${from} ${at}Q${(from + to) / 2} ${at + sag} ${to} ${at}`}
          fill="none"
          stroke={COLORS.primary}
          strokeWidth={(size * BODY_SIZES.tapeLine) / BODY_SIZES.tape}
          strokeLinecap="round"
        />
      </BodySide>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    borderRadius: RADIUS.md,
    overflow: 'hidden',
    backgroundColor: COLORS.raised,
  },
});
