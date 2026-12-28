import { memo } from 'react';
import { Image, StyleSheet } from 'react-native';
import Svg, { G, Path } from 'react-native-svg';
import { MALE_BACK, MALE_FRONT } from '@musclemap/assets';

import { COLORS } from '@/constants/theme';
import { MUSCLE_MAP_BODY_SIZES } from '@/constants/sizes';
import { EASE, Move, RISE, STAGE_WIDTH, useStage } from './Stage';
import type { PosterBodyProps } from './types';

// The posters' body: MuscleMap's picture (MIT) in hard black and white, or tinted blue
// (assets/images/poster-*.webp), with the muscles worked lighting up on it.

const PICTURES = {
  front: { grey: require('@/assets/images/poster-front.webp'), blue: require('@/assets/images/poster-front-blue.webp') },
  back: { grey: require('@/assets/images/poster-back.webp'), blue: require('@/assets/images/poster-back-blue.webp') },
};
const DIAGRAMS = { front: MALE_FRONT, back: MALE_BACK };
const CROP = MUSCLE_MAP_BODY_SIZES.crop;

// Flickers like a neon light, then stays on.
const LIGHT_UP = { '0%': { opacity: 0 }, '18%': { opacity: 0 }, '28%': { opacity: 1 }, '40%': { opacity: 1 }, '52%': { opacity: 0 }, '100%': { opacity: 1 } };

export const PosterBody = memo(function PosterBody({ side, blue, width, centerX, top, lit = [], litColor = COLORS.white }: PosterBodyProps) {
  const { h } = useStage();
  const diagram = DIAGRAMS[side];
  const left = centerX - width / 2;
  const perUnit = CROP.w / width;
  // The muscles are drawn on the visible part only: the zoomed body is several screens tall.
  const viewBox = `${CROP.x - left * perUnit} ${CROP.y - top * perUnit} ${STAGE_WIDTH * perUnit} ${h * perUnit}`;
  const shown = lit.filter((g) => diagram.muscles.some((m) => m.group === g));
  const half = Math.ceil(shown.length / 2);
  const waves = [shown.slice(0, half), shown.slice(half)].filter((w) => w.length > 0);
  return (
    <Move by={RISE} ms={600} delay={100} style={StyleSheet.absoluteFill}>
      <Image
        source={PICTURES[side][blue ? 'blue' : 'grey']}
        fadeDuration={0}
        style={{ position: 'absolute', left, top, width, height: (width * CROP.h) / CROP.w }}
      />
      {waves.map((groups, i) => (
        <Move key={i} by={LIGHT_UP} ms={550} delay={700 + i * 260} ease={EASE.inOut} style={StyleSheet.absoluteFill}>
          <Svg width={STAGE_WIDTH} height={h} viewBox={viewBox}>
            {diagram.muscles.map((m, k) =>
              groups.includes(m.group) ? (
                <G key={k} fill={litColor}>
                  <Path d={m.d} />
                  {m.side === 'LEFT' && <Path d={m.d} transform={`matrix(-1 0 0 1 ${2 * diagram.centerX} 0)`} />}
                </G>
              ) : null,
            )}
          </Svg>
        </Move>
      ))}
    </Move>
  );
});
