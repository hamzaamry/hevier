import { StyleSheet, View } from 'react-native';
import Svg from 'react-native-svg';

import { POSTER_COLORS as C } from '@/constants/theme';
import { fitSize } from '@/lib/afterWorkout/text';
import { kgIn } from '@/lib/format/weightUnit';
import { thump } from '@/lib/prFeedback';
import { Burst } from './Burst';
import { Caps, CountUp, EASE, Move, UP, useBeats, useStage } from './Stage';
import { poster as shared } from './styles';
import type { PosterProps } from './types';

// Today races the last session of the same kind, set by set, and passes it.

const START = 400;
const RACE_MS = 2600;
const STAR_IN = {
  from: { opacity: 0, transform: [{ scale: 0.1 }, { rotate: '-220deg' }] },
  to: { opacity: 1, transform: [{ scale: 1 }, { rotate: '0deg' }] },
};

export function Lead({ poster, unit }: PosterProps<'lead'>) {
  const { h, top, bottom } = useStage();
  const shown = (kg: number) => Math.round(kgIn(kg, unit));
  const last = shown(poster.last[poster.last.length - 1]);
  const now = shown(poster.today[poster.today.length - 1]);
  const full = Math.min(470, h - top - 310);
  const ahead = `+${(now - last).toLocaleString('en-US')}`;
  useBeats([START + RACE_MS], thump);
  return (
    <View style={[shared.fill, { backgroundColor: C.paper }]}>
      <Move by={UP} ms={450} delay={100} style={[shared.at, styles.title, { left: 16, top: top + 44 }]}>
        <Caps size={92} color={C.ink}>
          YOU TOOK
        </Caps>
        <Caps size={92} color={C.ink}>
          THE LEAD
        </Caps>
        <Caps size={38} color={C.ink} light>
          {`AT SET ${poster.set} OF ${poster.sets}`}
        </Caps>
      </Move>
      <Column run={poster.last} max={now} total={last} unitRun={shown} full={full} bottom={bottom} label="LAST" color={C.paper} style={styles.last} />
      <Column run={poster.today} max={now} total={now} unitRun={shown} full={full} bottom={bottom} label="TODAY" color={C.ink} style={styles.today} />
      <Move by={STAR_IN} ms={500} delay={START + RACE_MS - 100} style={[styles.star, { bottom: full + bottom - 58 }]}>
        <Svg width={120} height={120} viewBox="-2 -2 104 104" style={shared.at}>
          <Burst fill={C.paper} stroke={C.ink} />
        </Svg>
        <Caps size={fitSize(ahead, 84, 37)} color={C.ink}>
          {ahead}
        </Caps>
      </Move>
    </View>
  );
}

function Column({
  run,
  max,
  total,
  unitRun,
  full,
  bottom,
  label,
  color,
  style,
}: {
  run: number[];
  max: number;
  total: number;
  unitRun: (kg: number) => number;
  full: number;
  bottom: number;
  label: string;
  color: string;
  style: object;
}) {
  // Never so low that its own number is cut off.
  const heightOf = (kg: number) => Math.max(150, (unitRun(kg) / max) * full) + bottom;
  const height = heightOf(run[run.length - 1]);
  const climb = Object.fromEntries([
    ['0%', { transform: [{ translateY: height }] }],
    ...run.map((kg, i) => [`${Math.round(((i + 1) / run.length) * 100)}%`, { transform: [{ translateY: height - heightOf(kg) }] }]),
  ]);
  return (
    <Move by={climb} ms={RACE_MS} delay={START} ease={EASE.linear} style={[styles.column, style, { height, paddingBottom: bottom + 28 }]}>
      <CountUp to={total} ms={RACE_MS} delay={START} linear size={fitSize(total.toLocaleString('en-US'), 148, 62)} color={color} />
      <Caps size={fitSize(label, 148, 56)} color={color}>
        {label}
      </Caps>
    </Move>
  );
}

const styles = StyleSheet.create({
  title: {
    gap: 13,
  },
  column: {
    position: 'absolute',
    bottom: 0,
    width: 180,
    justifyContent: 'flex-end',
    gap: 16,
    paddingLeft: 18,
  },
  last: {
    left: 0,
    backgroundColor: C.ink,
  },
  today: {
    right: 0,
    backgroundColor: C.blue,
  },
  star: {
    position: 'absolute',
    right: 6,
    width: 120,
    height: 120,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
