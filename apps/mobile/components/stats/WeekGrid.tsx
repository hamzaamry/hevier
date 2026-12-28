import { useEffect, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { Dropdown } from '@/components/ui/Dropdown';
import { ExerciseRow } from './ExerciseRow';
import { COLORS, STATS_COLORS, TYPE } from '@/constants/theme';
import { RADIUS, SPACE } from '@/constants/layout';
import { STATISTICS_LIMITS } from '@/constants/limits';
import { STATISTICS_MOTION } from '@/constants/motion';
import { ICON_SIZES, STATISTICS_SIZES } from '@/constants/sizes';
import { DAYS_PER_WEEK } from '@/constants/time';
import { GROWTH_SETS } from '@/constants/training';
import { monthName } from '@/lib/format/date';
import { plural } from '@/lib/format/text';
import { exercisesFor, round1 } from '@/lib/stats/muscles';
import { setsLabel } from '@/lib/stats/words';
import type { MuscleGroup } from '@/types/muscles';
import { STATS_STYLES } from './styles';
import type { WeekGridProps } from './types';

// A row per muscle, a square per week: bright = enough sets, dark = some, empty = none.
export function WeekGrid({ sets, weights, weak, open, onOpen }: WeekGridProps) {
  const { weeks, rows } = weak;
  // The weeks appear from the oldest to the last.
  const hidden = useSharedValue(1);
  useEffect(() => {
    hidden.set(withTiming(0, { duration: STATISTICS_MOTION.weeksMs }));
  }, [hidden]);
  const cover = useAnimatedStyle(() => ({ transform: [{ scaleX: hidden.get() }] }));
  return (
    <View>
      <View style={[styles.columns, styles.dates]} importantForAccessibility="no-hide-descendants">
        {weeks.map((w, i) => (
          <Text key={w.getTime()} style={styles.date} maxFontSizeMultiplier={1.2}>
            {i > 0 && w.getMonth() === weeks[i - 1].getMonth() ? '' : monthName(w)}
            {'\n'}
            {w.getDate()}
          </Text>
        ))}
      </View>
      {rows.map(({ muscle, sets: perWeek, good }) => (
        <Dropdown
          key={muscle}
          open={open === muscle}
          onToggle={() => onOpen(open === muscle ? null : muscle)}
          label={`${muscle}, enough work in ${good} of ${weeks.length} ${plural(weeks.length, 'week')}`}
          header={(arrow) => (
            <View style={styles.row}>
              <Text style={styles.muscle} numberOfLines={1} adjustsFontSizeToFit>
                {muscle}
              </Text>
              <View style={styles.squares}>
                {perWeek.map((n, i) => (
                  <View key={i} style={[styles.square, n > 0 && styles.some, n >= GROWTH_SETS && styles.good]} />
                ))}
              </View>
              <Text style={styles.count}>{good}</Text>
              {arrow}
            </View>
          )}>
          <Inside sets={sets} weights={weights} weeks={weeks} muscle={muscle} perWeek={perWeek} />
        </Dropdown>
      ))}
      <Animated.View style={[styles.cover, cover]} pointerEvents="none" />
    </View>
  );
}

function Inside({ sets, weights, weeks, muscle, perWeek }: Pick<WeekGridProps, 'sets' | 'weights'> & { weeks: Date[]; muscle: MuscleGroup; perWeek: number[] }) {
  const top = useMemo(() => {
    const last = weeks[weeks.length - 1];
    const end = new Date(last.getFullYear(), last.getMonth(), last.getDate() + DAYS_PER_WEEK);
    return exercisesFor(sets, weights, muscle, weeks[0], end).slice(0, STATISTICS_LIMITS.topExercises);
  }, [sets, weights, weeks, muscle]);
  return (
    <View style={styles.inside}>
      <View style={styles.columns} accessible accessibilityLabel={`Sets week by week: ${perWeek.join(', ')}`}>
        {perWeek.map((n, i) => (
          <Text key={i} style={styles.date} maxFontSizeMultiplier={1.2}>
            {n}
          </Text>
        ))}
      </View>
      {top.length > 0 && <Text style={[STATS_STYLES.quiet, styles.what]}>What worked it most</Text>}
      {top.map((e) => (
        <ExerciseRow key={e.exerciseId} exerciseId={e.exerciseId} name={e.name} catalogueId={e.catalogueId} value={setsLabel(round1(e.sets))} />
      ))}
    </View>
  );
}

const RIGHT = STATISTICS_SIZES.count + ICON_SIZES.sm;

const styles = StyleSheet.create({
  columns: {
    marginLeft: STATISTICS_SIZES.muscleName,
    marginRight: RIGHT,
    flexDirection: 'row',
    gap: SPACE.xs,
  },
  dates: {
    marginBottom: SPACE.xs,
  },
  date: {
    flex: 1,
    textAlign: 'center',
    ...TYPE.xs,
    color: COLORS.textSecondary,
  },
  row: {
    minHeight: STATISTICS_SIZES.gridRow,
    flexDirection: 'row',
    alignItems: 'center',
  },
  muscle: {
    width: STATISTICS_SIZES.muscleName,
    paddingRight: SPACE.sm,
    ...TYPE.callout,
  },
  squares: {
    flex: 1,
    flexDirection: 'row',
    gap: SPACE.xs,
  },
  square: {
    flex: 1,
    height: STATISTICS_SIZES.square,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.surface,
  },
  some: {
    backgroundColor: STATS_COLORS.some,
  },
  good: {
    backgroundColor: COLORS.primary,
  },
  count: {
    width: STATISTICS_SIZES.count,
    textAlign: 'center',
    ...TYPE.calloutSemibold,
  },
  inside: {
    paddingBottom: SPACE.md,
  },
  what: {
    marginTop: SPACE.sm,
  },
  cover: {
    position: 'absolute',
    left: STATISTICS_SIZES.muscleName,
    right: RIGHT,
    top: 0,
    bottom: 0,
    transformOrigin: 'right',
    backgroundColor: COLORS.background,
  },
});
