import { useMemo, useState } from 'react';
import { StyleSheet } from 'react-native';

import { RankRow } from '@/components/stats/RankRow';
import { TopThree } from '@/components/stats/TopThree';
import { EmptyState } from '@/components/ui/EmptyState';
import { MetricPills } from '@/components/ui/MetricPills';
import { SheetPage } from '@/components/ui/SheetPage';
import { CHART_DEFAULTS } from '@/constants/defaults';
import { SPACE } from '@/constants/layout';
import { STATISTICS_LIMITS } from '@/constants/limits';
import { RANKING_PERIODS } from '@/constants/stats';
import { useStatSets } from '@/hooks/useStatSets';
import { ranking } from '@/lib/stats/ranking';
import type { RankedExercise } from '@/types/stats';

const BIG = STATISTICS_LIMITS.topExercises;
const keyOf = (e: RankedExercise) => e.exerciseId;
const renderRow = ({ item, index }: { item: RankedExercise; index: number }) => <RankRow exercise={item} rank={index + BIG + 1} />;

// Statistics → Main exercises: what was done most in a period, and who climbed or fell.
export default function MainExercisesScreen() {
  const loaded = useStatSets();
  const [period, setPeriod] = useState<(typeof RANKING_PERIODS)[number]['key']>(CHART_DEFAULTS.exercisesPeriod);
  const { days } = RANKING_PERIODS.find((p) => p.key === period)!;
  const list = useMemo(() => loaded && ranking(loaded.sets, days, loaded.now), [loaded, days]);
  return (
    <SheetPage
      title="Main exercises"
      top={
        <>
          <MetricPills options={RANKING_PERIODS} value={period} onChange={setPeriod} clear wrap style={styles.periods} />
          {list && <TopThree exercises={list.slice(0, BIG)} />}
        </>
      }
      list={{ data: list?.slice(BIG) ?? [], keyExtractor: keyOf, renderItem: renderRow }}>
      {list?.length === 0 && <EmptyState message="No workouts in this period" />}
    </SheetPage>
  );
}

const styles = StyleSheet.create({
  periods: {
    marginTop: SPACE.lg,
    gap: SPACE.sm,
  },
});
