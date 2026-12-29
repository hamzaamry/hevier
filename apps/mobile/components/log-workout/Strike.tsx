import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedReaction, useAnimatedStyle, useDerivedValue } from 'react-native-reanimated';
import { Check } from 'phosphor-react-native/src/icons/Check';
import { After } from './After';
import { knock, page, ROW_MIDDLE, useCalm, useShowClock } from './stage';
import { Wheels } from './Wheels';
import { Fire } from '@/components/workout/Fire';
import { SetBadge } from '@/components/set-table/SetBadge';
import { boxCenter, SET_COLUMNS } from '@/components/set-table/columns';
import { SPACE, RADIUS } from '@/constants/layout';
import { WIN_MOTION as M } from '@/constants/motion';
import { ICON_SIZES, LOG_WORKOUT_SIZES, SET_TABLE_SIZES, SIZES, WIN_SIZES as S } from '@/constants/sizes';
import { COLORS, FONT_SIZES, FONTS, TYPE } from '@/constants/theme';
import { weightBoxText } from '@/lib/format/setFormat';
import { between, knockAt, ring, smooth, strikePlan, strikeValue, wheelsFor } from '@/lib/workout/winMotion';
import type { FlyingProps, StrikeProps } from './types';

const FROM = LOG_WORKOUT_SIZES.previousColLeft + LOG_WORKOUT_SIZES.previousColWidth / 2;
const IN_BOX = FONT_SIZES.body / S.number;

// Better than last time: each extra rep flies out of PREVIOUS into the box and knocks last time's number up.
// It covers the ticked row, which already shows the end.
export function Strike({ type, set, badge, perHand, unit, gain, climb, inRound }: StrikeProps) {
  const [plan] = useState(() => strikePlan(climb));
  const [wheels] = useState(() => wheelsFor(climb));
  const clock = useShowClock(plan.endAt);
  const box = boxCenter(type, climb.field);
  const big = 0.95 - 0.13 * Math.max(0, wheels.digits - 2);
  const { hits, settleAt } = plan;

  const value = useDerivedValue(() => strikeValue(plan, clock.get()));
  // The last hit's progress, 1 when none is ringing.
  const hit = useDerivedValue(() => {
    const ms = clock.get();
    let q = 1;
    for (const h of hits) if (ms >= h.at) q = between(ms, h.at, h.ms);
    return q;
  });
  useAnimatedReaction(
    () => hit.get(),
    (q) => {
      page.x.set(S.shakeX * ring(q, 2));
      knock.set(S.knock * knockAt(q, 1.5));
    }
  );
  useCalm();

  const blue = useAnimatedStyle(() => ({ opacity: 1 - smooth(between(clock.get(), settleAt, M.settleMs)) }));
  const number = useAnimatedStyle(() => {
    const ms = clock.get();
    const q = hit.get();
    const grown = IN_BOX + (big * 0.8 - IN_BOX) * (1 - (1 - between(ms, 0, M.growMs)) ** 2);
    const struck = ms < hits[0].at ? grown : big + 0.3 * ring(q, 1.2);
    const scale = struck + (IN_BOX - struck) * smooth(between(ms, settleAt, M.settleMs));
    return { transform: [{ translateX: 13 * ring(q, 1.4) }, { scale }] };
  });
  const other = useAnimatedStyle(() => ({ opacity: clock.get() < settleAt ? 0.2 : 1 }));
  const better = useAnimatedStyle(() => {
    const ms = clock.get();
    return { opacity: ms < settleAt ? 0 : 1, transform: [{ scale: 1 + 0.5 * ring(between(ms, settleAt, M.settleMs), 1.1) }] };
  });

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" importantForAccessibility="no-hide-descendants">
      <View style={[StyleSheet.absoluteFill, styles.done]} />
      <Animated.View style={[StyleSheet.absoluteFill, styles.blue, blue]} />
      <View style={[styles.cell, SET_COLUMNS.log.set]}>
        <SetBadge setType={set.setType} label={badge} />
      </View>
      <Animated.Text style={[styles.better, SET_COLUMNS.log[inRound ? 'last' : 'previous'], better]} numberOfLines={1} adjustsFontSizeToFit>
        {gain}
      </Animated.Text>
      {type === 'weight_reps' && (
        <Animated.View style={[styles.cell, climb.field === 'reps' ? SET_COLUMNS.log.middle : SET_COLUMNS.log.right, other]}>
          <Text style={TYPE.bodySemibold}>{climb.field === 'reps' ? weightBoxText(set.weight, null, perHand, unit) : set.reps}</Text>
        </Animated.View>
      )}
      <View style={[styles.cell, styles.check, SET_COLUMNS.log.check]}>
        <Check size={ICON_SIZES.lg} weight="bold" color={COLORS.text} />
      </View>

      {hits.map((h, i) => (
        <After key={i} ms={h.at}>
          <Fire clip="flare" x={box} y={SPACE.sm} />
          <Fire clip="sparks" x={box} y={SPACE.sm} />
        </After>
      ))}
      <After ms={hits[0].flyAt}>
        <Fire clip={climb.field === 'reps' ? 'trailReps' : 'trailKg'} x={FROM} y={SPACE.md} />
      </After>
      <Animated.View style={[styles.number, { left: box - S.number * 2 }, number]}>
        <Wheels value={value} {...wheels} size={S.number} color={COLORS.text} />
      </Animated.View>
      {hits.map((h, i) => (
        <Flying key={i} clock={clock} from={h.flyAt} ms={h.flyMs} distance={box - FROM} label={`+${Number((h.to - h.from).toFixed(2))}`} />
      ))}
    </View>
  );
}

// Leans back, then shoots across the row.
function Flying({ clock, from, ms, distance, label }: FlyingProps) {
  const fly = useAnimatedStyle(() => {
    const now = clock.get();
    const q = between(now, from, ms);
    return {
      opacity: now >= from && now < from + ms ? 1 : 0,
      transform: [{ translateX: distance * Math.max(-0.05, q * q * (1.6 * q - 0.6)) }, { scale: 1 + 0.35 * q }],
    };
  });
  return (
    <Animated.Text allowFontScaling={false} style={[styles.flying, fly]}>
      {label}
    </Animated.Text>
  );
}

const styles = StyleSheet.create({
  done: {
    backgroundColor: COLORS.doneRow,
  },
  blue: {
    backgroundColor: COLORS.primary,
  },
  cell: {
    top: SPACE.xs,
    height: SIZES.setRowHeight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  better: {
    top: SPACE.xs + SET_TABLE_SIZES.previousTop,
    ...TYPE.bodySemibold,
  },
  check: {
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.primary,
  },
  number: {
    position: 'absolute',
    top: ROW_MIDDLE - (S.number * 1.2) / 2,
    width: S.number * 4,
    alignItems: 'center',
  },
  flying: {
    position: 'absolute',
    left: FROM - 50,
    width: 100,
    top: ROW_MIDDLE - (S.flying * 1.2) / 2,
    textAlign: 'center',
    fontFamily: FONTS.semibold,
    fontSize: S.flying,
    lineHeight: S.flying * 1.2,
    includeFontPadding: false,
    color: COLORS.text,
  },
});
