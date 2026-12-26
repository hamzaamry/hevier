import { StyleSheet, View } from 'react-native';
import { MALE_FRONT } from '@musclemap/assets';

import { BodySide } from '@/components/body/MuscleMapBody';
import { TAPE_SPOTS } from '@/constants/body';
import { RADIUS } from '@/constants/layout';
import { BODY_SIZES } from '@/constants/sizes';
import { COLORS } from '@/constants/theme';
import { TapeLine } from './TapeLine';
import type { TapeFigureProps } from './types';

const NO_COLORS = new Map<string, string>();

// The part of the body to measure, with the tape across it.
export function TapeFigure({ kind }: TapeFigureProps) {
  const { x, y, size } = TAPE_SPOTS[kind];
  return (
    <View style={styles.box}>
      <BodySide diagram={MALE_FRONT} colorOf={NO_COLORS} height={BODY_SIZES.tape} crop={{ x, y, w: size, h: size }}>
        <TapeLine kind={kind} color={COLORS.primary} width={(size * BODY_SIZES.tapeLine) / BODY_SIZES.tape} />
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
