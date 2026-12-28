import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { TALLY_LINES } from '@/constants/afterWorkout';
import { POSTER_COLORS as C } from '@/constants/theme';
import { fitSize, textWidth } from '@/lib/afterWorkout/text';
import { Caps, CountUp, EASE, FROM_RIGHT, Move, STAGE_WIDTH, UP, useStage, Vertical } from './Stage';
import { poster as shared } from './styles';
import type { PosterProps } from './types';

// Every rep of the workout as a tally mark, scratched in while the count climbs.

const START = 300;
const COUNT_MS = 2300;
const FOOT = 92;
const GATE = { width: 55, height: 66, reps: 5 }; // four strokes and the one across, at full size

// Hand-drawn: each stroke a little off, the same every time.
const wobble = (seed: number, by: number) => ((Math.sin(seed * 127.1) * 43758.5453) % 1) * by;

function strokes(rep: number, count: number): string {
  let d = '';
  for (let k = rep; k < rep + count; k++) {
    const i = k % GATE.reps;
    const x = Math.floor((k - rep) / GATE.reps) * GATE.width + 6;
    const w = (n: number, by: number) => wobble(k * 7 + n, by).toFixed(1);
    d +=
      i < 4
        ? `M${x + i * 9.5} ${4 + +w(1, 3)}q${w(2, 2.5)} 22 ${w(3, 2)} ${44 + +w(4, 3)}`
        : `M${x - 7} ${40 + +w(1, 4)}L${x + 38} ${10 + +w(2, 4)}`;
  }
  return d;
}

export function Tally({ poster }: PosterProps<'tally'>) {
  const { h, top, bottom } = useStage();
  const { reps } = poster;
  const count = reps.toLocaleString('en-US');
  const countSize = fitSize(count, 285, 232);
  const countTop = h - bottom - FOOT - 24 - countSize * 0.7;
  const room = countTop - 18 - (top + 38);

  // Six gates a row, or as many more as it takes to fit.
  let across = 6;
  const scaleAt = (n: number) => (STAGE_WIDTH - 30) / (n * GATE.width);
  // Stops somewhere: in a short split screen no size fits.
  while (across < 20 && Math.ceil(reps / (across * GATE.reps)) * GATE.height * scaleAt(across) > room) across++;
  const perRow = across * GATE.reps;
  const rowHeight = GATE.height * scaleAt(across);
  const rowMs = (COUNT_MS * perRow) / reps;
  const line = TALLY_LINES[reps % TALLY_LINES.length];
  const slideOff = { from: { transform: [{ translateX: 0 }] }, to: { transform: [{ translateX: STAGE_WIDTH }] } };
  return (
    <View style={[shared.fill, { backgroundColor: C.paper }]}>
      {Array.from({ length: Math.ceil(reps / perRow) }, (_, row) => (
        <View key={row} style={[styles.row, { top: top + 38 + row * rowHeight, height: rowHeight }]}>
          <Svg width={STAGE_WIDTH - 15} height={rowHeight} viewBox={`0 0 ${(STAGE_WIDTH - 15) / scaleAt(across)} ${GATE.height}`}>
            <Path
              d={strokes(row * perRow, Math.min(perRow, reps - row * perRow))}
              stroke={C.ink}
              strokeWidth={4.4}
              strokeLinecap="round"
              fill="none"
            />
          </Svg>
          <Move by={slideOff} ms={rowMs} delay={START + row * rowMs} ease={EASE.linear} style={styles.cover} />
        </View>
      ))}
      <CountUp to={reps} ms={COUNT_MS} delay={START} linear size={countSize} color={C.blue} style={[shared.at, { left: 10, top: countTop }]} />
      <Move
        by={UP}
        ms={450}
        delay={START + COUNT_MS}
        style={[shared.at, { left: 10 + textWidth(count, countSize) + 12, top: countTop + countSize * 0.35 - textWidth('REPS', 58) / 2 }]}>
        <Vertical size={58} color={C.ink}>
          REPS
        </Vertical>
      </Move>
      <Move by={FROM_RIGHT} ms={400} delay={START + COUNT_MS + 150} style={[styles.foot, { height: FOOT + bottom, paddingBottom: bottom }]}>
        <Caps size={fitSize(line, 330, 44)} color={C.paper}>
          {line}
        </Caps>
      </Move>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    position: 'absolute',
    left: 15,
    right: 0,
    overflow: 'hidden',
  },
  cover: {
    ...StyleSheet.absoluteFill,
    backgroundColor: C.paper,
    transform: [{ translateX: STAGE_WIDTH }],
  },
  foot: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.ink,
  },
});
