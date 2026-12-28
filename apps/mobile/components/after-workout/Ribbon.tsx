import { StyleSheet, View } from 'react-native';
import Svg, { G, Path } from 'react-native-svg';

import { POSTER_COLORS as C } from '@/constants/theme';
import { fitSize, posterName } from '@/lib/afterWorkout/text';
import { shownWeight, unitSuffix } from '@/lib/format/weightUnit';
import { usePerHand } from '@/stores/perHand';
import { useWeightUnit } from '@/stores/weightUnits';
import { Caps, CountUp, EASE, Move, POP, STAGE_WIDTH, UP, useStage } from './Stage';
import { poster as shared } from './styles';
import type { PosterProps } from './types';

// One lift's way up since an earlier month: a ribbon unrolls to today's weight.

const ROAD = 'M-30 700 C120 700 330 690 300 600 C270 510 60 590 60 490 C60 390 330 470 310 360 C292 285 290 262 410 246';
const START = 350;
const CLIMB_MS = 2400;

export function Ribbon({ poster }: PosterProps<'ribbon'>) {
  const { h, top } = useStage();
  const { lift } = poster;
  const unit = useWeightUnit(lift.exerciseId);
  const perHand = usePerHand(lift.exerciseId) === true;
  const shown = (kg: number) => shownWeight(kg, perHand, unit);
  const gain = shown(lift.toKg) - shown(lift.fromKg);
  const whole = Number.isInteger(gain);
  const gainText = `+${Math.round(gain * 10) / 10}`;
  const gainSize = fitSize(gainText, 320, 150);
  const lines = [`${unitSuffix(unit).toUpperCase()} ON YOUR`, posterName(lift.name), `SINCE ${poster.month.toUpperCase()}`];
  // The road only ever climbs, so lifting a black sheet off it draws it.
  const uncover = { from: { transform: [{ translateY: 0 }] }, to: { transform: [{ translateY: -h }] } };
  const tag = (kg: number, delay: number, at: object, today = false) => (
    <Move by={POP} ms={300} delay={delay} ease={EASE.overshoot} style={[styles.tag, today && styles.today, at]}>
      <Caps size={today ? 52 : 38} color={today ? C.ink : C.paper}>
        {String(shown(kg))}
      </Caps>
    </Move>
  );
  return (
    <View style={[shared.fill, { backgroundColor: C.ink }]}>
      <Svg width={STAGE_WIDTH} height={h} viewBox="0 0 360 760" preserveAspectRatio="none">
        <G fill="none" strokeWidth={46}>
          <Path d={ROAD} stroke={C.deep} transform="translate(0 10)" />
          <Path d={ROAD} stroke={C.blue} />
        </G>
      </Svg>
      <Move by={uncover} ms={CLIMB_MS} delay={START} ease={EASE.linear} style={[styles.sheet, { height: h, transform: [{ translateY: -h }] }]} />
      <View style={[shared.at, { left: 14, top: top + 42 }]}>
        {whole ? (
          <View style={styles.gain}>
            <Caps size={gainSize} color={C.paper}>
              +
            </Caps>
            <CountUp to={gain} ms={CLIMB_MS} delay={START} size={gainSize} color={C.paper} />
          </View>
        ) : (
          <Caps size={gainSize} color={C.paper}>
            {gainText}
          </Caps>
        )}
      </View>
      <Move by={UP} ms={450} delay={500} style={[shared.at, styles.text, { left: 18, top: top + 42 + gainSize * 0.7 + 18 }]}>
        {lines.map((l, i) => (
          <Caps key={i} size={fitSize(l, 250, 34, i !== 1)} color={C.paper} light={i !== 1}>
            {l}
          </Caps>
        ))}
      </Move>
      {tag(lift.fromKg, 600, { left: 18, top: h * 0.82 })}
      {lift.middleKg !== null && tag(lift.middleKg, 1500, { left: 150, top: h * 0.6 })}
      {tag(lift.toKg, START + CLIMB_MS, { right: 12, top: h * 0.38 }, true)}
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    backgroundColor: C.ink,
  },
  gain: {
    flexDirection: 'row',
  },
  text: {
    gap: 10,
  },
  tag: {
    position: 'absolute',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderWidth: 2,
    borderColor: C.paper,
    backgroundColor: C.ink,
  },
  today: {
    backgroundColor: C.paper,
  },
});
