import { StyleSheet, View } from 'react-native';

import { SESSION_WORDS } from '@/constants/afterWorkout';
import { POSTER_COLORS as C } from '@/constants/theme';
import { fitSize, textWidth } from '@/lib/afterWorkout/text';
import type { CoverLook, SessionKind } from '@/types/afterWorkout';
import { PosterBody } from './PosterBody';
import { Caps, DROP, EASE, Move, STAGE_WIDTH, UP, useStage, Vertical } from './Stage';
import { StatsBar } from './StatsBar';
import type { PosterProps } from './types';

// A normal day's cover: the session's word huge, the body in front of it with what was
// worked lit, the numbers at the foot.

const LOOKS: Record<CoverLook, { layout: 'rows' | 'side'; back: string; word: string; blueBody?: boolean; lit: string; bar: [string, string, string] }> = {
  whiteRows: { layout: 'rows', back: C.paper, word: C.ink, lit: C.blue, bar: [C.ink, C.paper, C.soft] },
  blueRows: { layout: 'rows', back: C.blue, word: C.ink, lit: C.deep, bar: [C.paper, C.ink, C.ink] },
  blackRows: { layout: 'rows', back: C.ink, word: C.deep, lit: C.blue, bar: [C.paper, C.ink, C.ink] },
  blackSide: { layout: 'side', back: C.ink, word: C.blue, blueBody: true, lit: C.paper, bar: [C.paper, C.ink, C.ink] },
  whiteSide: { layout: 'side', back: C.paper, word: C.ink, lit: C.blue, bar: [C.blue, C.paper, C.paper] },
  blueSide: { layout: 'side', back: C.blue, word: C.paper, blueBody: true, lit: C.paper, bar: [C.ink, C.paper, C.soft] },
};

// Where the body stands, per kind: the half that worked fills the poster.
const FRAMES: Record<'rows' | 'side', Record<SessionKind, { width: number; centerX: number; top: number }>> = {
  rows: {
    upper: { width: 560, centerX: 180, top: 70 },
    lower: { width: 560, centerX: 180, top: -470 },
    full: { width: 296, centerX: 180, top: 44 },
    other: { width: 296, centerX: 180, top: 44 },
  },
  side: {
    upper: { width: 600, centerX: 288, top: 50 },
    lower: { width: 720, centerX: 292, top: -640 },
    full: { width: 296, centerX: 246, top: 44 },
    other: { width: 296, centerX: 246, top: 44 },
  },
};

const ROW_SIZE = 172;
const ROW_STEP = 128;
const DRIFT = 90;
const DRIFT_LEFT = { from: { transform: [{ translateX: 0 }] }, to: { transform: [{ translateX: -DRIFT }] } };
const DRIFT_RIGHT = { from: { transform: [{ translateX: -DRIFT }] }, to: { transform: [{ translateX: 0 }] } };

export function Cover({ poster, workout, side, lit, unit }: PosterProps<'cover'>) {
  const { h, top } = useStage();
  const look = LOOKS[poster.look];
  const word = SESSION_WORDS[poster.kind];
  const frame = FRAMES[look.layout][poster.kind];
  return (
    <View style={[styles.fill, { backgroundColor: look.back }]}>
      {look.layout === 'rows' ? (
        <Rows word={word} color={look.word} />
      ) : (
        <Move by={DROP} ms={500} delay={300} style={[styles.side, { top: top + 30 }]}>
          <Vertical size={fitSize(word, h - top - 170, 226)} color={look.word}>
            {word}
          </Vertical>
        </Move>
      )}
      <PosterBody side={side} blue={look.blueBody} {...frame} top={frame.top + (frame.top > 0 ? top : 0)} lit={lit} litColor={look.lit} />
      <StatsBar workout={workout} unit={unit} background={look.bar[0]} color={look.bar[1]} labelColor={look.bar[2]} />
    </View>
  );
}

// The word over and over, the lines drifting against each other.
function Rows({ word, color }: { word: string; color: string }) {
  const { h, top } = useStage();
  const times = Math.ceil((STAGE_WIDTH + DRIFT) / textWidth(`${word} `, ROW_SIZE)) + 1;
  const line = Array(times).fill(word).join(' ');
  return Array.from({ length: Math.ceil((h - top) / ROW_STEP) }, (_, i) => (
    <Move key={i} by={UP} ms={400} delay={100 + i * 60} style={[styles.row, { top: top + 34 + i * ROW_STEP }]}>
      <Move by={i % 2 ? DRIFT_RIGHT : DRIFT_LEFT} ms={7000} ease={EASE.linear} loop="back-and-forth">
        <Caps size={ROW_SIZE} color={color}>
          {line}
        </Caps>
      </Move>
    </Move>
  ));
}

const styles = StyleSheet.create({
  fill: {
    ...StyleSheet.absoluteFill,
    overflow: 'hidden',
  },
  side: {
    position: 'absolute',
    left: 8,
  },
  row: {
    position: 'absolute',
    left: -6,
  },
});
