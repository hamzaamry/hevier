import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Dropdown } from '@/components/ui/Dropdown';
import { EmptyState } from '@/components/ui/EmptyState';
import { ExerciseRow } from './ExerciseRow';
import { GrowBar } from './GrowBar';
import { MuscleThumb } from './MuscleThumb';
import { COLORS, LINE_HEIGHTS, STATS_COLORS, TYPE } from '@/constants/theme';
import { SPACE } from '@/constants/layout';
import { STATISTICS_SIZES } from '@/constants/sizes';
import { exercisesByMuscle } from '@/lib/stats/muscles';
import { setsPerMuscle } from '@/lib/stats/stats';
import { setsLabel } from '@/lib/stats/words';
import type { MuscleGroup } from '@/types/muscles';
import { STATS_STYLES } from './styles';
import type { MuscleSetsProps } from './types';

// A row per muscle: its sets against the period before, and inside it every exercise they came from.
export function MuscleSets({ sets, before }: MuscleSetsProps) {
  const [open, setOpen] = useState<ReadonlySet<MuscleGroup>>(new Set());
  const { rows, most, exercises } = useMemo(() => {
    const now = setsPerMuscle(sets);
    const was = new Map(before ? setsPerMuscle(before).map((m) => [m.muscle, m.sets]) : []);
    const rows = now.map((m) => ({ ...m, before: was.get(m.muscle) ?? 0 }));
    // A muscle dropped altogether still shows what it lost.
    for (const [muscle, n] of was) if (!now.some((m) => m.muscle === muscle)) rows.push({ muscle, sets: 0, before: n });
    return { rows, most: Math.max(1, ...rows.flatMap((r) => [r.sets, r.before])), exercises: exercisesByMuscle(sets) };
  }, [sets, before]);
  if (rows.length === 0) return <EmptyState message="No sets in this period" />;
  const toggle = (muscle: MuscleGroup) =>
    setOpen((was) => {
      const next = new Set(was);
      if (!next.delete(muscle)) next.add(muscle);
      return next;
    });
  return (
    <View>
      {rows.map((r) => (
        <Dropdown
          key={r.muscle}
          open={open.has(r.muscle)}
          onToggle={() => toggle(r.muscle)}
          label={`${r.muscle}, ${setsLabel(r.sets)}${before ? `, ${r.before} before` : ''}`}
          header={(arrow) => (
            <View style={styles.row}>
              <MuscleThumb muscle={r.muscle} />
              <View style={styles.bars}>
                <View style={styles.name}>
                  <Text style={styles.muscle}>{r.muscle}</Text>
                  {arrow}
                </View>
                <View style={styles.bar}>
                  <GrowBar share={r.sets / most} color={COLORS.primary} />
                  <Text style={styles.count}>{r.sets}</Text>
                </View>
                {before && (
                  <View style={styles.bar}>
                    <GrowBar share={r.before / most} color={STATS_COLORS.before} />
                    <Text style={[styles.count, styles.countBefore]}>{r.before}</Text>
                  </View>
                )}
              </View>
            </View>
          )}>
          <View style={styles.exercises}>
            {(exercises.get(r.muscle) ?? []).map((e) => (
              <ExerciseRow key={e.exerciseId} exerciseId={e.exerciseId} name={e.name} catalogueId={e.catalogueId} value={setsLabel(e.sets)} />
            ))}
            {r.sets === 0 && <Text style={STATS_STYLES.quiet}>No sets in this period</Text>}
          </View>
        </Dropdown>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    paddingVertical: SPACE.md,
    flexDirection: 'row',
    gap: SPACE.md,
  },
  bars: {
    flex: 1,
  },
  name: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  muscle: {
    ...TYPE.body,
    lineHeight: LINE_HEIGHTS.normal,
  },
  bar: {
    minHeight: STATISTICS_SIZES.bar,
    marginTop: SPACE.xxs,
    flexDirection: 'row',
    alignItems: 'center',
  },
  count: {
    ...TYPE.small,
    lineHeight: STATISTICS_SIZES.barText,
  },
  countBefore: {
    color: COLORS.textSecondary,
  },
  exercises: {
    paddingBottom: SPACE.md,
  },
});
