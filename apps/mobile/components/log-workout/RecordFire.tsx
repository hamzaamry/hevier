import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedReaction, useAnimatedStyle } from 'react-native-reanimated';
import { After } from './After';
import { knock, page, useCalm, useShowClock } from './stage';
import { Fire } from '@/components/workout/Fire';
import { LiveFlame } from '@/components/workout/Flame';
import { SetBadge } from '@/components/set-table/SetBadge';
import { SET_COLUMNS } from '@/components/set-table/columns';
import { LAYOUT, SPACE } from '@/constants/layout';
import { WIN_MOTION as M } from '@/constants/motion';
import { LOG_WORKOUT_SIZES, SIZES, WIN_SIZES as S } from '@/constants/sizes';
import { COLORS, TYPE } from '@/constants/theme';
import { between, knockAt, ring } from '@/lib/workout/winMotion';
import type { RecordFireProps } from './types';

const BADGE = LOG_WORKOUT_SIZES.setColLeft + LOG_WORKOUT_SIZES.setColWidth / 2;

export function recordFireMs(landing: boolean) {
  return (landing ? M.shakeMs : M.gatherAtMs) + M.gatherMs + M.iconMs;
}

// A record: the row burns along its top and names it, then the fire runs together over the set number
// and drops in as the flame. `landing`: the big number just fell back into the row, which needs no name.
export function RecordFire({ set, badge, named, landing }: RecordFireProps) {
  const clock = useShowClock(recordFireMs(landing));
  const gatherAt = landing ? M.shakeMs : M.gatherAtMs;
  const iconAt = gatherAt + M.gatherMs;

  useAnimatedReaction(
    () => (landing ? between(clock.get(), 0, M.shakeMs) : 1),
    (q) => {
      page.y.set(S.shakeY * ring(q, 2));
      knock.set(S.landKnock * knockAt(q, 1.6));
    }
  );
  useCalm();
  const number = useAnimatedStyle(() => ({ opacity: clock.get() < gatherAt ? 1 : 0 }));
  const name = useAnimatedStyle(() => {
    const ms = clock.get();
    return {
      opacity: !landing && ms >= M.nameAtMs && ms < gatherAt ? 1 : 0,
      transform: [{ scale: 1 + 0.08 * ring(between(ms, M.nameAtMs, 300), 1.2) }],
    };
  });
  const nameBack = useAnimatedStyle(() => ({ opacity: !landing && clock.get() >= M.nameAtMs && clock.get() < gatherAt ? 1 : 0 }));
  const icon = useAnimatedStyle(() => {
    const q = between(clock.get(), iconAt, M.iconMs);
    return {
      opacity: clock.get() < iconAt ? 0 : 1,
      transform: [{ translateY: -24 * (1 - Math.min(1, q * 3)) }, { scale: 1 + 0.55 * ring(q, 1.2) }],
    };
  });
  const flash = useAnimatedStyle(() => ({ opacity: landing && clock.get() < M.flashMs ? 1 : 0 }));

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" importantForAccessibility="no-hide-descendants">
      <View style={styles.badge}>
        <Animated.View style={[styles.middle, number]}>
          <SetBadge setType={set.setType} label={badge} />
        </Animated.View>
        <Animated.View style={[styles.middle, icon]}>
          <LiveFlame />
        </Animated.View>
      </View>
      <Animated.View style={[StyleSheet.absoluteFill, styles.blue, nameBack]} />
      <Animated.View style={[StyleSheet.absoluteFill, styles.name, name]}>
        <Text style={TYPE.displaySemibold} numberOfLines={1} adjustsFontSizeToFit>
          {named}
        </Text>
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, styles.white, flash]} />
      <Fire clip={landing ? 'landing' : 'record'} x={0} y={S.fireOverlap} />
      <After ms={iconAt}>
        <Fire clip="puff" x={BADGE} y={SPACE.xs} />
      </After>
    </View>
  );
}

// While the number is up on the screen: its box and the flame's place stay empty.
export function EmptyRow({ set, badge }: Pick<RecordFireProps, 'set' | 'badge'>) {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" importantForAccessibility="no-hide-descendants">
      <View style={styles.badge}>
        <SetBadge setType={set.setType} label={badge} />
      </View>
      <View style={[styles.box, SET_COLUMNS.log.middle]} />
    </View>
  );
}

const styles = StyleSheet.create({
  // Over the row's own flame.
  badge: {
    position: 'absolute',
    left: 0,
    width: LOG_WORKOUT_SIZES.previousColLeft,
    paddingLeft: LOG_WORKOUT_SIZES.setColLeft,
    height: '100%',
    paddingTop: SPACE.xs,
    paddingBottom: LOG_WORKOUT_SIZES.setRowHeight - SPACE.xs - SIZES.setRowHeight,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
  },
  middle: {
    position: 'absolute',
    left: LOG_WORKOUT_SIZES.setColLeft,
    width: LOG_WORKOUT_SIZES.setColWidth,
    top: SPACE.xs,
    height: SIZES.setRowHeight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  blue: {
    backgroundColor: COLORS.primary,
  },
  white: {
    backgroundColor: COLORS.white,
  },
  name: {
    paddingHorizontal: LAYOUT.screenMargin,
    justifyContent: 'center',
  },
  box: {
    height: '100%',
    backgroundColor: COLORS.primary,
  },
});
