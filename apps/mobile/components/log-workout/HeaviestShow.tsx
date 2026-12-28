import { useEffect, useRef, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedReaction, useAnimatedStyle, useDerivedValue, useSharedValue } from 'react-native-reanimated';
import { page, ROW_MIDDLE, useCalm, useShowClock } from './stage';
import { Wheels, wheelsWidth } from './Wheels';
import { Fire } from '@/components/workout/Fire';
import { boxCenter } from '@/components/set-table/columns';
import { FIRE_CLIPS } from '@/constants/fireClips';
import { WIN_MOTION as M } from '@/constants/motion';
import { WIN_SIZES as S } from '@/constants/sizes';
import { COLORS, FONT_SIZES } from '@/constants/theme';
import { between, HEAVIEST_TIMES as T, liftedAt, pushedTo, ring, wheelsFor } from '@/lib/workout/winMotion';
import type { HeaviestShowProps } from './types';

// Heavier than ever: the weight leaves its box and fills the screen, waits on the old best in slow motion,
// runs past it and falls back into the row. A tap skips it.
export function HeaviestShow({ climb, row, measure, onLanded, onSkip }: HeaviestShowProps) {
  const { width, height } = useWindowDimensions();
  const [wheels] = useState(() => wheelsFor(climb));
  const [white, setWhite] = useState(false);
  const clock = useShowClock(T.endAt);
  const boxX = row.x + boxCenter('weight_reps', 'weight');
  const boxY = useSharedValue(row.y + ROW_MIDDLE);

  const landed = useRef(onLanded);
  useEffect(() => {
    landed.current = onLanded;
  });
  useEffect(() => {
    Keyboard.dismiss();
    const timers = [
      setTimeout(() => setWhite(true), T.pushAt),
      // The keyboard closing may have moved the row.
      setTimeout(() => measure(row.view, (_, y) => boxY.set(y + ROW_MIDDLE)), T.landAt),
      setTimeout(() => landed.current(), T.endAt),
    ];
    return () => timers.forEach(clearTimeout);
  }, [row, measure, boxY]);

  const size = Math.min(S.heaviestMax, (width - 36) / wheelsWidth(wheels.digits, wheels.decimals));
  const { from, to } = climb;
  const value = useDerivedValue(() => pushedTo(from, to, clock.get()));

  useAnimatedReaction(
    () => clock.get(),
    (ms) => {
      page.scale.set(1 - 0.07 * liftedAt(ms));
    }
  );
  useCalm();
  const number = useAnimatedStyle(() => {
    const ms = clock.get();
    const up = liftedAt(ms);
    const small = FONT_SIZES.body / size;
    const land = between(ms, T.landAt, 420);
    const strain = ms < T.landAt ? 0.06 * between(ms, T.pushAt, M.pushMs) : 0.06 * (1 - land) + 0.2 * ring(land, 1.1) * (1 - land);
    return {
      transform: [
        { translateX: boxX + (width / 2 - boxX) * up - width / 2 },
        { translateY: boxY.get() + (height * S.heaviestAt - boxY.get()) * up - (size * 1.2) / 2 },
        { scale: (small + (1 - small) * up) * (1 + strain) },
      ],
    };
  });
  // A cover, not a see-through page: fading the page shows the Delete buttons behind the rows.
  const cover = useAnimatedStyle(() => {
    const ms = clock.get();
    return { opacity: ms < T.dropAt ? Math.min(1, between(ms, 0, M.liftMs) * 2.6) : 1 - between(ms, T.dropAt, M.dropMs) ** 3 };
  });
  const shake = useAnimatedStyle(() => ({ transform: [{ translateY: clock.get() < T.landAt ? 0 : 10 * ring(between(clock.get(), T.landAt, 420), 2.5) }] }));

  return (
    <Pressable style={styles.stage} onPress={onSkip} accessibilityRole="button" accessibilityLabel={`Heavier than ever: ${to}. Skip`}>
      <Animated.View style={[styles.cover, cover]} />
      <Animated.View style={[StyleSheet.absoluteFill, shake]} importantForAccessibility="no-hide-descendants">
        <View style={styles.floor}>
          <Fire clip="big" x={0} y={0} cell={Math.max(FIRE_CLIPS.big.cell, width / FIRE_CLIPS.big.w)} />
        </View>
        <Animated.View style={[styles.number, { width }, number]}>
          <Wheels value={value} {...wheels} size={size} color={white ? COLORS.text : COLORS.textSecondary} />
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  stage: {
    ...StyleSheet.absoluteFill,
    overflow: 'hidden',
  },
  cover: {
    ...StyleSheet.absoluteFill,
    backgroundColor: COLORS.background,
  },
  floor: {
    position: 'absolute',
    left: 0,
    bottom: 0,
  },
  number: {
    position: 'absolute',
    left: 0,
    top: 0,
    alignItems: 'center',
  },
});
