import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { ExerciseThumb } from '@/components/exercises/ExerciseThumb';
import { COLORS, LINE_HEIGHTS, STATS_COLORS, TYPE } from '@/constants/theme';
import { RADIUS, SPACE } from '@/constants/layout';
import { STATISTICS_LIMITS } from '@/constants/limits';
import { STATISTICS_MOTION } from '@/constants/motion';
import { STATISTICS_SIZES } from '@/constants/sizes';
import { plural } from '@/lib/format/text';
import { weightLabel } from '@/lib/format/weight';
import { upDown } from '@/lib/stats/words';
import { useAppUnit } from '@/stores/weightUnits';
import type { LiftSet } from '@/types/stats';
import { STATS_STYLES } from './styles';
import type { LiftBarProps, LiftChartProps } from './types';

const { liftHeight, liftThumb, liftSlot, liftBar } = STATISTICS_SIZES;

const tintOf = (percent: number) => (percent > 0 ? COLORS.success : percent < 0 ? COLORS.danger : COLORS.textSecondary);

// A bar per lift, on the line of the month before: up in green, down in red. Tap one to read it.
export function LiftChart({ lifts, before, month, gymOf }: LiftChartProps) {
  const unit = useAppUnit();
  // The biggest changes, still from the most up to the most down.
  const cut = [...lifts].sort((a, b) => Math.abs(b.percent) - Math.abs(a.percent)).slice(0, STATISTICS_LIMITS.lifts);
  const shown = lifts.filter((l) => cut.includes(l));
  const [key, setKey] = useState(shown[0].key);
  const lift = shown.find((l) => l.key === key) ?? shown[0];
  const most = Math.max(1, ...shown.map((l) => Math.abs(l.percent)));
  const heightOf = (percent: number) => (Math.abs(percent) / most) * liftHeight;
  const up = lifts.filter((l) => l.percent > 0).length;
  const down = lifts.filter((l) => l.percent < 0).length;
  const room = liftHeight + liftThumb + SPACE.sm;
  const above = up ? room : liftThumb;
  const below = down ? room : liftThumb;
  const said = ({ kg, reps }: LiftSet) => (kg ? `${weightLabel(kg, unit)} × ${reps}` : `${reps} ${plural(reps, 'rep')}`);
  const change = ({ percent }: { percent: number }) => (percent === 0 ? 'same' : `${percent > 0 ? '+' : '−'}${Math.abs(percent)}%`);
  const nameOf = (l: typeof lift) => (l.gym === null ? l.name : `${l.name}, ${gymOf(l.gym)}`);
  const detailOf = (l: typeof lift) => `${said(l.before)} in ${before}, ${said(l.now)} ${month ? `in ${month}` : 'now'}`;
  return (
    <View>
      <Text style={STATS_STYLES.title} accessibilityRole="header">
        {upDown(up, down, 'lift')}
      </Text>
      <View style={[styles.chart, { height: above + below }]}>
        <View style={[styles.line, { top: above }]} />
        <Text style={[styles.before, down ? { bottom: below + SPACE.xxs } : { top: above + SPACE.xxs }]} maxFontSizeMultiplier={1.2}>
          {before}
        </Text>
        {shown.map((l) => {
          const height = heightOf(l.percent);
          const edge = l.percent === 0 ? above - liftThumb / 2 : l.percent > 0 ? above - height - liftThumb - SPACE.xxs : above + height + SPACE.xxs;
          return (
            <Pressable
              key={l.key}
              style={styles.slot}
              onPress={() => setKey(l.key)}
              accessibilityRole="button"
              accessibilityLabel={`${nameOf(l)}, ${change(l)}, ${detailOf(l)}`}
              accessibilityState={{ selected: l === lift }}>
              <View style={l.percent > 0 ? [styles.up, { bottom: below }] : [styles.down, { top: above }]}>
                <LiftBar percent={l.percent} height={height} />
              </View>
              <View style={[styles.thumb, { top: edge }]}>
                <ExerciseThumb catalogueId={l.catalogueId} media={l.media} size={liftThumb} />
                {l === lift && <View style={styles.ring} />}
              </View>
            </Pressable>
          );
        })}
      </View>
      <View importantForAccessibility="no-hide-descendants">
        <View style={styles.nameRow}>
          <Text style={styles.name}>{nameOf(lift)}</Text>
          <Text style={[styles.name, styles.percent, { color: tintOf(lift.percent) }]}>{change(lift)}</Text>
        </View>
        <Text style={styles.detail}>{detailOf(lift)}</Text>
      </View>
    </View>
  );
}

function LiftBar({ percent, height }: LiftBarProps) {
  const tall = useSharedValue(0);
  useEffect(() => {
    tall.set(withTiming(height, { duration: STATISTICS_MOTION.growMs }));
  }, [height, tall]);
  const grow = useAnimatedStyle(() => ({ height: tall.get() }));
  return <Animated.View style={[styles.bar, { backgroundColor: tintOf(percent) }, grow]} />;
}

const styles = StyleSheet.create({
  chart: {
    marginTop: SPACE.md,
    marginBottom: SPACE.lg,
    flexDirection: 'row',
  },
  line: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: STATS_COLORS.day,
  },
  before: {
    position: 'absolute',
    right: 0,
    ...TYPE.xs,
    color: COLORS.textSecondary,
  },
  slot: {
    flex: 1,
    maxWidth: liftSlot,
  },
  up: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  down: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  bar: {
    width: liftBar,
    borderRadius: RADIUS.xs,
  },
  thumb: {
    position: 'absolute',
    alignSelf: 'center',
  },
  ring: {
    position: 'absolute',
    left: -SPACE.xxs,
    right: -SPACE.xxs,
    top: -SPACE.xxs,
    bottom: -SPACE.xxs,
    borderWidth: SPACE.xxs,
    borderRadius: RADIUS.round,
    borderColor: COLORS.text,
  },
  nameRow: {
    flexDirection: 'row',
    gap: SPACE.md,
  },
  name: {
    flexShrink: 1,
    ...TYPE.bodySemibold,
    lineHeight: LINE_HEIGHTS.normal,
  },
  percent: {
    flexShrink: 0,
    marginLeft: 'auto',
  },
  detail: {
    ...TYPE.callout,
    lineHeight: LINE_HEIGHTS.normal,
    color: COLORS.textSecondary,
  },
});
