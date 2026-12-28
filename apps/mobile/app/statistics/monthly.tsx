import { useCallback, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';

import { PeriodNav } from '@/components/charts/PeriodNav';
import { HeaviestList } from '@/components/stats/HeaviestList';
import { LiftChart } from '@/components/stats/LiftChart';
import { MonthCalendar } from '@/components/stats/MonthCalendar';
import { StatBoxes } from '@/components/stats/StatBoxes';
import { STATS_STYLES } from '@/components/stats/styles';
import { EmptyState } from '@/components/ui/EmptyState';
import { SheetPage } from '@/components/ui/SheetPage';
import { SPACE } from '@/constants/layout';
import { getWorkoutCards } from '@/db/feed/cards';
import { getGymTimeline } from '@/db/gym/gym';
import { useStatSets } from '@/hooks/useStatSets';
import { startOfMonth } from '@/lib/date';
import { monthLong, monthYear } from '@/lib/format/date';
import { shortVolumeLabel } from '@/lib/format/weight';
import { gymName } from '@/lib/gym/timeline';
import { heaviest, liftChanges, monthDays, recordsIn } from '@/lib/stats/month';
import { comparable } from '@/lib/stats/muscles';
import { monthReport } from '@/lib/stats/stats';
import { useAppUnit } from '@/stores/weightUnits';
import type { WorkoutCardData } from '@/types/feed';
import type { GymTimeline } from '@/types/gym';

// Statistics → Monthly report: which lifts went up or down since the month before, the new
// heaviest weights, and each day.
export default function MonthlyReportScreen() {
  const unit = useAppUnit();
  const loaded = useStatSets();
  const [history, setHistory] = useState<{ cards: WorkoutCardData[]; gyms: GymTimeline } | null>(null);
  const [opened] = useState(() => new Date());
  const today = loaded?.now ?? opened;
  const [first, setFirst] = useState(() => startOfMonth(opened)); // of the month shown

  useFocusEffect(
    useCallback(() => {
      Promise.all([getWorkoutCards(), getGymTimeline()])
        .then(([cards, gyms]) => setHistory({ cards, gyms }))
        .catch((e) => console.warn('[monthly] load failed', e));
    }, [])
  );

  const [year, month] = [first.getFullYear(), first.getMonth()];
  const underWay = year === today.getFullYear() && month === today.getMonth();
  const before = useMemo(() => new Date(year, month - 1, 1), [year, month]);
  const shown = useMemo(() => {
    if (!loaded || !history) return null;
    const { sets } = loaded;
    const { cards } = history;
    const compared = comparable(sets, before);
    // A month under way is compared with the same days of the one before.
    const through = underWay ? today.getDate() : undefined;
    const [y, m] = [before.getFullYear(), before.getMonth()];
    return {
      now: { ...monthReport(sets, year, month), records: recordsIn(cards, year, month) },
      was: compared ? { ...monthReport(sets, y, m, through), records: recordsIn(cards, y, m, through) } : null,
      lifts: compared ? liftChanges(cards, year, month) : [],
      heavier: heaviest(cards, year, month),
      days: monthDays(cards, sets, year, month),
    };
  }, [loaded, history, year, month, before, underWay, today]);

  const oldest = loaded?.sets.length ? new Date(loaded.sets[0].startTime) : today;
  const atFirst = first <= oldest;
  const step = (by: number) => setFirst(new Date(year, month + by, 1));
  const nav = <PeriodNav label={monthYear(first)} onPrevious={atFirst ? undefined : () => step(-1)} onNext={underWay ? undefined : () => step(1)} />;
  if (!shown || !history) return <SheetPage title="Monthly report" top={nav} />;

  const { now, was, lifts, heavier, days } = shown;
  const name = underWay ? null : monthLong(first);
  const gymOf = (id: string) => gymName(history.gyms, id);
  return (
    <SheetPage
      title="Monthly report"
      top={
        <>
          {nav}
          <StatBoxes
            clear
            boxes={[
              { title: 'Workouts', value: String(now.workouts), change: was && now.workouts - was.workouts, format: String },
              { title: 'Lifted', value: shortVolumeLabel(now.volumeKg, unit), change: was && Math.round(now.volumeKg - was.volumeKg), format: (kg) => shortVolumeLabel(kg, unit) },
              { title: 'Sets', value: String(now.sets), change: was && now.sets - was.sets, format: String },
              { title: 'Records', value: String(now.records), change: was && now.records - was.records, format: String },
            ]}
          />
          {was && (
            <Text style={[STATS_STYLES.quietTop, styles.compared]}>
              Compared with {monthLong(before)}
              {underWay ? `, up to day ${today.getDate()}` : ''}
            </Text>
          )}
        </>
      }>
      {/* A new month starts its own bars and its own picked day. */}
      <View key={first.getTime()} style={styles.parts}>
        {lifts.length > 0 && <LiftChart lifts={lifts} before={monthLong(before)} month={name} gymOf={gymOf} />}
        {heavier.length > 0 && <HeaviestList lifts={heavier} month={name} gymOf={gymOf} />}
        {days.size > 0 ? <MonthCalendar year={year} month={month} days={days} /> : <EmptyState message="No workouts this month" />}
      </View>
    </SheetPage>
  );
}

const styles = StyleSheet.create({
  compared: {
    marginTop: SPACE.md,
  },
  parts: {
    gap: SPACE.xxl,
  },
});
