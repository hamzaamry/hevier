import { StyleSheet, View } from 'react-native';
import Svg from 'react-native-svg';
import { cubicBezier } from 'react-native-reanimated';

import { POSTER_COLORS as C } from '@/constants/theme';
import { kgIn, unitSuffix } from '@/lib/format/weightUnit';
import { fitSize } from '@/lib/afterWorkout/text';
import { celebratePr } from '@/lib/prFeedback';
import { Burst } from './Burst';
import { Caps, CountUp, EASE, Move, STAGE_WIDTH, UP, useBeats, useStage } from './Stage';
import type { PosterProps } from './types';

// The best total of its kind: today's volume fills the poster up to the old best's line,
// strains against it, and breaks through.

const START = 200;
const PUSH = 3000; // the climb, the strain and the break
const BREAK = START + PUSH * 0.77;
const LINE_Y = 300;

const SHAKE = Object.fromEntries(
  [[0, 0, 0], [48, 0, 0], [52, 2, 1], [56, -3, 0], [60, 3, -2], [64, -4, 2], [68, 5, -2], [72, -6, 3], [78, 0, -22], [81, 14, 12], [84, -10, -7], [88, 5, 4], [94, 0, 0], [100, 0, 0]].map(
    ([at, x, y]) => [`${at}%`, { transform: [{ translateX: x }, { translateY: y }] }],
  ),
);
const SLAM_IN = {
  from: { opacity: 0, transform: [{ scale: 3.4 }, { rotate: '-12deg' }] },
  to: { opacity: 1, transform: [{ scale: 1 }, { rotate: '0deg' }] },
};
const HIDE_AFTER = { '0%': { opacity: 1 }, '98%': { opacity: 1 }, '100%': { opacity: 0 } };
const GROW = { from: { transform: [{ scale: 0.01 }, { rotate: '-90deg' }] }, to: { transform: [{ scale: 2 }, { rotate: '12deg' }] } };
// Half of the line stays put until the break, then falls to an angle.
const fall = (x: number, y: number, rotate: string) => ({
  '0%': { transform: [{ translateX: 0 }, { translateY: 0 }, { rotate: '0deg' }] },
  '75%': { transform: [{ translateX: 0 }, { translateY: 0 }, { rotate: '0deg' }], animationTimingFunction: cubicBezier(0.2, 0.6, 0.6, 1) },
  '100%': { transform: [{ translateX: x }, { translateY: y }, { rotate }] },
});

const SHARDS = Array.from({ length: 14 }, (_, i) => ({
  angle: (i * 360) / 14 + 7,
  far: 220 + ((i * 67) % 170),
  width: 8 + ((i * 5) % 12),
  color: [C.paper, C.ink, C.pale][i % 3],
}));

export function Smash({ poster, unit }: PosterProps<'smash'>) {
  const { h, top } = useStage();
  const lineY = LINE_Y + top;
  const newBest = Math.round(kgIn(poster.newKg, unit)).toLocaleString('en-US');
  const size = fitSize(newBest, 320, 176);
  const old = Math.round(kgIn(poster.oldKg, unit));
  const oldSize = fitSize(old.toLocaleString('en-US'), 280, 112);
  useBeats([BREAK], celebratePr);
  const level = (fraction: number) => ({ transform: [{ translateY: (h - lineY) * (1 - fraction) + lineY }] });
  const fill = {
    '0%': { ...level(0.03), animationTimingFunction: cubicBezier(0.3, 0.6, 0.3, 1) },
    '48%': level(0.98),
    '54%': level(0.96),
    '60%': level(0.985),
    '66%': level(0.965),
    '72%': { ...level(0.99), animationTimingFunction: cubicBezier(0.8, 0, 0.6, 1) },
    '78%': { transform: [{ translateY: 0 }] },
    '100%': { transform: [{ translateY: 0 }] },
  };
  return (
    <View style={styles.fill}>
      <Move by={SHAKE} ms={PUSH} delay={START} ease={EASE.linear} style={StyleSheet.absoluteFill}>
        <Move by={fill} ms={PUSH} delay={START} ease={EASE.linear} style={[styles.level, { height: h + 40 }]} />
        <Move by={GROW} ms={550} delay={BREAK} style={[styles.burst, { top: lineY + 6 - 160, transform: [{ scale: 2 }, { rotate: '12deg' }] }]}>
          <Svg width={320} height={320} viewBox="0 0 100 100">
            <Burst fill={C.ink} />
          </Svg>
        </Move>
        <Move
          by={fall(-14, 215, '24deg')}
          ms={PUSH}
          delay={START}
          ease={EASE.linear}
          style={[styles.line, { left: 0, top: lineY, transform: [{ translateX: -14 }, { translateY: 215 }, { rotate: '24deg' }] }]}
        />
        <Move
          by={fall(20, 176, '-31deg')}
          ms={PUSH}
          delay={START}
          ease={EASE.linear}
          style={[styles.line, { right: 0, top: lineY, transform: [{ translateX: 20 }, { translateY: 176 }, { rotate: '-31deg' }] }]}
        />
        <Move by={HIDE_AFTER} ms={BREAK} ease={EASE.linear} style={[styles.old, { top: lineY - 44 }]}>
          <Caps size={44} color={C.paper}>
            {`OLD BEST ${old.toLocaleString('en-US')}`}
          </Caps>
        </Move>
        {SHARDS.map((s, i) => (
          <View key={i} style={[styles.shard, { top: lineY, transform: [{ rotate: `${s.angle}deg` }] }]}>
            <Move
              by={{ from: { opacity: 0, transform: [{ translateY: 0 }] }, to: { opacity: 1, transform: [{ translateY: -s.far }] } }}
              ms={800}
              delay={BREAK}
              style={{ width: s.width, height: s.width * 2.4, backgroundColor: s.color, transform: [{ translateY: -s.far }] }}
            />
          </View>
        ))}
        <Move by={HIDE_AFTER} ms={BREAK} ease={EASE.linear} style={[styles.center, styles.gone, { top: lineY + 30 }]}>
          <CountUp to={old} from={0} ms={1500} delay={300} size={oldSize} color={C.ink} />
        </Move>
        <Move by={SLAM_IN} ms={450} delay={BREAK} ease={EASE.overshoot} style={[styles.center, { top: lineY - size * 0.35 - 10 }]}>
          <Caps size={size} color={C.paper}>
            {newBest}
          </Caps>
        </Move>
        <Move by={UP} ms={400} delay={BREAK + 380} style={[styles.center, { top: lineY + size * 0.35 + 26 }]}>
          <Caps size={44} color={C.paper} light>
            {`${unitSuffix(unit).toUpperCase()}. NEW BEST.`}
          </Caps>
        </Move>
      </Move>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {
    ...StyleSheet.absoluteFill,
    overflow: 'hidden',
    backgroundColor: C.ink,
  },
  level: {
    position: 'absolute',
    left: -20,
    right: -20,
    top: -20,
    backgroundColor: C.blue,
  },
  burst: {
    position: 'absolute',
    left: STAGE_WIDTH / 2 - 160,
  },
  line: {
    position: 'absolute',
    width: STAGE_WIDTH / 2,
    height: 12,
    backgroundColor: C.paper,
  },
  old: {
    position: 'absolute',
    left: 18,
    opacity: 0,
  },
  shard: {
    position: 'absolute',
    left: STAGE_WIDTH / 2,
    width: 0,
    height: 0,
  },
  center: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  gone: {
    opacity: 0,
  },
});
