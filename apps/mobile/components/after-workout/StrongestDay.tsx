import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { POSTER_COLORS as C } from '@/constants/theme';
import { WEEKDAY_NAMES } from '@/constants/time';
import { WEEKDAYS_FULL } from '@/constants/afterWorkout';
import { fitSize } from '@/lib/afterWorkout/text';
import { volumeLabel } from '@/lib/format/weight';
import { Caps, EASE, FROM_RIGHT, Move, POP, UP, useStage } from './Stage';
import { poster as shared } from './styles';
import type { PosterProps } from './types';

// Trained on the weekday with the highest average volume.

const TURN = { from: { transform: [{ rotate: '0deg' }] }, to: { transform: [{ rotate: '360deg' }] } };
const RAYS = Array.from({ length: 14 }, (_, i) => {
  const at = (a: number) => `${50 + 50 * Math.cos(a)} ${50 + 50 * Math.sin(a)}`;
  const from = (i * Math.PI) / 7;
  return `M50 50L${at(from)}L${at(from + Math.PI / 14)}Z`;
}).join('');
const RAYS_SIZE = 460; // drawn at half size, shown twice as big

export function StrongestDay({ poster, unit }: PosterProps<'strongestDay'>) {
  const { h, bottom } = useStage();
  const middle = h / 2;
  const short = WEEKDAY_NAMES[(poster.weekday + 6) % 7].toUpperCase();
  const average = volumeLabel(poster.averageKg, unit).toUpperCase();
  return (
    <View style={[shared.fill, { backgroundColor: C.blue }]}>
      <View style={[styles.rays, { top: middle - RAYS_SIZE / 2 }]}>
        <Move by={TURN} ms={40_000} ease={EASE.linear} loop="repeat">
          <Svg width={RAYS_SIZE} height={RAYS_SIZE} viewBox="0 0 100 100">
            <Path d={RAYS} fill={C.rays} />
          </Svg>
        </Move>
      </View>
      <Move by={POP} ms={500} delay={300} ease={EASE.overshoot} style={[shared.center, { top: middle - 150 }]}>
        <Caps size={fitSize(short, 320, 238)} color={C.paper}>
          {short}
        </Caps>
      </Move>
      <View style={[styles.tape, { top: middle + 62 }]}>
        <Move by={FROM_RIGHT} ms={500} delay={600} style={styles.tapeInk}>
          <Caps size={47} color={C.paper}>
            YOUR STRONGEST DAY
          </Caps>
        </Move>
      </View>
      <Move by={UP} ms={450} delay={900} style={[shared.center, styles.foot, { bottom: bottom + 48 }]}>
        <Caps size={fitSize(average, 320, 62)} color={C.ink}>
          {average}
        </Caps>
        <Caps size={33} color={C.ink} light>
          {`ON AN AVERAGE ${WEEKDAYS_FULL[poster.weekday]}`}
        </Caps>
      </Move>
    </View>
  );
}

const styles = StyleSheet.create({
  rays: {
    position: 'absolute',
    left: 180 - RAYS_SIZE / 2,
    transform: [{ scale: 2 }],
  },
  tape: {
    position: 'absolute',
    left: -40,
    right: -40,
    transform: [{ rotate: '-5deg' }],
  },
  tapeInk: {
    alignItems: 'center',
    paddingVertical: 14,
    backgroundColor: C.ink,
  },
  foot: {
    gap: 14,
  },
});
