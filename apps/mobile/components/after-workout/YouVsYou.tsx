import { StyleSheet, View } from 'react-native';

import { POSTER_COLORS as C } from '@/constants/theme';
import { fitSize, posterName } from '@/lib/afterWorkout/text';
import { shownWeight } from '@/lib/format/weightUnit';
import { thump } from '@/lib/prFeedback';
import { usePerHand } from '@/stores/perHand';
import { useWeightUnit } from '@/stores/weightUnits';
import type { Growth } from '@/types/afterWorkout';
import { PosterBody } from './PosterBody';
import { Caps, EASE, FROM_LEFT, FROM_RIGHT, Move, POP, UP, useBeats, useStage } from './Stage';
import { poster as shared } from './styles';
import type { PosterProps } from './types';

// A boxing card: you some months ago against you today. Each of today's weights
// knocks the old one aside.

const FIRST_HIT = 1100;
const NEXT_HIT = 650;
const ROW = 86;
const FOOT = 104;

const KNOCKED = {
  '0%': { opacity: 1, transform: [{ translateX: 0 }, { translateY: 0 }, { rotate: '0deg' }] },
  '35%': { opacity: 1, transform: [{ translateX: -34 }, { translateY: 0 }, { rotate: '-22deg' }] },
  '100%': { opacity: 0.38, transform: [{ translateX: -4 }, { translateY: 5 }, { rotate: '-9deg' }] },
};
const PUNCH = {
  '0%': { transform: [{ translateX: 230 }, { scale: 1.5 }] },
  '60%': { transform: [{ translateX: -52 }, { scale: 1.25 }] },
  '100%': { transform: [{ translateX: 0 }, { scale: 1 }] },
};

export function YouVsYou({ poster, lit, side }: PosterProps<'youVsYou'>) {
  const { h, top, bottom } = useStage();
  const rows = h - bottom - FOOT - ROW * poster.lifts.length;
  const month = `IN ${poster.month.toUpperCase()}`;
  useBeats(poster.lifts.map((_, i) => FIRST_HIT + i * NEXT_HIT + 220), thump);
  return (
    <View style={[shared.fill, { backgroundColor: C.paper }]}>
      <View style={[styles.half, { left: 0 }]}>
        <View style={styles.faded}>
          <PosterBody side={side} width={270} centerX={96} top={Math.max(top + 30, rows - 302)} />
        </View>
        <View style={[styles.solid, { top: rows - 98, backgroundColor: C.paper }]} />
      </View>
      <View style={[styles.half, { right: 0, backgroundColor: C.blue }]}>
        <PosterBody side={side} width={352} centerX={92} top={Math.max(top + 16, rows - 354)} lit={lit} litColor={C.paper} />
        <View style={[styles.solid, { top: rows - 98, backgroundColor: C.blue }]} />
      </View>
      <Move by={FROM_LEFT} ms={400} delay={350} style={[shared.at, { left: 12, top: rows - 140 }]}>
        <Caps size={112} color={C.ink}>
          YOU
        </Caps>
      </Move>
      <Move by={FROM_RIGHT} ms={400} delay={350} style={[shared.at, { right: 14, top: rows - 140 }]}>
        <Caps size={112} color={C.ink}>
          YOU
        </Caps>
      </Move>
      <Move by={POP} ms={400} delay={750} ease={EASE.overshoot} style={[styles.vs, { top: rows - 212 }]}>
        <Caps size={46} color={C.paper}>
          VS
        </Caps>
      </Move>
      <Caps size={fitSize(month, 150, 34, true)} color={C.ink} light style={[shared.at, { left: 14, top: rows - 42 }]}>
        {month}
      </Caps>
      <Caps size={34} color={C.paper} style={[shared.at, { right: 16, top: rows - 42 }]}>
        TODAY
      </Caps>
      {poster.lifts.map((lift, i) => (
        <Round key={lift.exerciseId} lift={lift} top={rows + i * ROW} hit={FIRST_HIT + i * NEXT_HIT} />
      ))}
      <Move by={FROM_RIGHT} ms={400} delay={FIRST_HIT + poster.lifts.length * NEXT_HIT} style={[styles.foot, { height: FOOT + bottom, paddingBottom: bottom }]}>
        <Caps size={76} color={C.paper}>
          NO CONTEST
        </Caps>
      </Move>
    </View>
  );
}

function Round({ lift, top, hit }: { lift: Growth; top: number; hit: number }) {
  const unit = useWeightUnit(lift.exerciseId);
  const perHand = usePerHand(lift.exerciseId) === true;
  const before = String(shownWeight(lift.fromKg, perHand, unit));
  const now = String(shownWeight(lift.toKg, perHand, unit));
  const name = posterName(lift.name);
  return (
    <Move by={UP} ms={250} delay={hit - 350} style={[styles.round, { top }]}>
      <Move
        by={KNOCKED}
        ms={500}
        delay={hit + 120}
        style={[shared.at, styles.knocked, { left: 16, top: 14, transform: [{ translateX: -4 }, { translateY: 5 }, { rotate: '-9deg' }] }]}>
        <Caps size={fitSize(before, 104, 78, true)} color={C.ink} light>
          {before}
        </Caps>
      </Move>
      <Move by={PUNCH} ms={380} delay={hit} ease={EASE.inOut} style={[shared.at, { right: 14, top: 10 }]}>
        <Caps size={fitSize(now, 106, 92)} color={C.paper}>
          {now}
        </Caps>
      </Move>
      <View style={styles.name}>
        <View style={styles.tag}>
          <Caps size={fitSize(name, 88, 24)} color={C.paper}>
            {name}
          </Caps>
        </View>
      </View>
    </Move>
  );
}

const styles = StyleSheet.create({
  half: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 180,
    overflow: 'hidden',
  },
  faded: {
    ...StyleSheet.absoluteFill,
    opacity: 0.42,
  },
  solid: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
  vs: {
    position: 'absolute',
    left: 142,
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.ink,
  },
  round: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: ROW,
    borderTopWidth: 3,
    borderTopColor: C.ink,
  },
  knocked: {
    opacity: 0.38,
  },
  name: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tag: {
    paddingHorizontal: 8,
    paddingVertical: 7,
    backgroundColor: C.ink,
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
