import { Image, StyleSheet, View } from 'react-native';

import { POSTER_COLORS as C } from '@/constants/theme';
import { fitSize } from '@/lib/afterWorkout/text';
import { timeLabel } from '@/lib/format/date';
import { volumeLabel } from '@/lib/format/weight';
import { Caps, EASE, FROM_LEFT, Move, UP, useStage } from './Stage';
import { poster as shared } from './styles';
import type { PosterProps } from './types';

// A very early or very late workout: the time it started flickers on, then a pair of
// eyes, then the whole face (MuscleMap's, in halftone dots).

const FACE = require('@/assets/images/poster-face.webp');
const FACE_WIDTH = 480;
const FACE_HEIGHT = 733;
const OPEN_MS = 2600;
const FOOT = 214;

const NEON = Object.fromEntries(
  [[0, 0], [10, 1], [18, 0], [24, 1], [30, 0], [40, 1], [52, 0], [60, 1], [100, 1]].map(([at, opacity]) => [`${at}%`, { opacity }]),
);
const COME_CLOSER = {
  '0%': { transform: [{ scale: 1.6 }] },
  '56%': { transform: [{ scale: 1.45 }], animationTimingFunction: EASE.inOut },
  '100%': { transform: [{ scale: 1 }] },
};

export function InTheDark({ poster, unit }: PosterProps<'dark'>) {
  const { h, top, bottom } = useStage();
  const faceTop = top + 62;
  const eyes = faceTop + FACE_HEIGHT * 0.37; // the scale's centre, so they stay put
  const lifted = volumeLabel(poster.volumeKg, unit).toUpperCase();
  // Two black shutters: a slit, then the eyes, then away.
  const shutter = (direction: 1 | -1) => {
    const open = (y: number) => ({ transform: [{ translateY: y * direction }] });
    return {
      '0%': { ...open(2), animationTimingFunction: EASE.inOut },
      '38%': open(76),
      '56%': { ...open(80), animationTimingFunction: EASE.inOut },
      '100%': open(h),
    };
  };
  const timing = { ms: OPEN_MS, delay: 500, ease: EASE.linear };
  return (
    <View style={[shared.fill, { backgroundColor: C.ink }]}>
      <Move by={COME_CLOSER} {...timing} style={[styles.face, { top: faceTop, transformOrigin: ['50%', eyes - faceTop, 0] }]}>
        <Image source={FACE} fadeDuration={0} style={styles.picture} />
      </Move>
      <Move by={shutter(-1)} {...timing} style={[styles.shutter, { top: eyes - h, height: h, transform: [{ translateY: -h }] }]} />
      <Move by={shutter(1)} {...timing} style={[styles.shutter, { top: eyes, height: h, transform: [{ translateY: h }] }]} />
      <View style={[styles.shutter, { bottom: 0, height: FOOT + bottom }]} />
      <Move by={NEON} ms={900} delay={150} ease="step-end" style={[shared.at, { left: 18, top: top + 40 }]}>
        <Caps size={46} color={C.blue}>
          {timeLabel(new Date(poster.startTime)).replace(/\s/g, ' ')}
        </Caps>
      </Move>
      <Move by={UP} ms={500} delay={1000} style={[shared.at, { left: 18, bottom: bottom + 168 }]}>
        <Caps size={50} color={C.paper} light>
          THEY SLEPT.
        </Caps>
      </Move>
      <Move by={FROM_LEFT} ms={350} delay={1950} style={[shared.at, { left: 16, bottom: bottom + 98 }]}>
        <Caps size={78} color={C.paper}>
          YOU LIFTED
        </Caps>
      </Move>
      <Move by={FROM_LEFT} ms={350} delay={2100} style={[shared.at, { left: 14, bottom: bottom + 28 }]}>
        <Caps size={fitSize(lifted, 330, 82)} color={C.blue}>
          {lifted}
        </Caps>
      </Move>
    </View>
  );
}

const styles = StyleSheet.create({
  face: {
    position: 'absolute',
    left: (360 - FACE_WIDTH) / 2,
    width: FACE_WIDTH,
    height: FACE_HEIGHT,
  },
  picture: {
    width: FACE_WIDTH,
    height: FACE_HEIGHT,
  },
  shutter: {
    position: 'absolute',
    left: 0,
    right: 0,
    backgroundColor: C.ink,
  },
});
