import { useMemo, useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { ColorKey } from '@/components/stats/ColorKey';
import { MuscleBody } from '@/components/stats/MuscleBody';
import { WeekGrid } from '@/components/stats/WeekGrid';
import { STATS_STYLES } from '@/components/stats/styles';
import { weakShades } from '@/components/stats/weakShades';
import { EmptyState } from '@/components/ui/EmptyState';
import { SheetPage } from '@/components/ui/SheetPage';
import { SPACE } from '@/constants/layout';
import { STATISTICS_SIZES } from '@/constants/sizes';
import { ZONE_COLORS } from '@/constants/theme';
import { GROWTH_SETS, WEAK_SPOTS } from '@/constants/training';
import { useStatSets } from '@/hooks/useStatSets';
import { fullWeeks } from '@/lib/stats/muscles';
import { shadeLabels, weakSentence, weakSpots } from '@/lib/stats/weakSpots';
import { startMsOf } from '@/lib/training/effort';
import type { MuscleGroup } from '@/types/muscles';

// Statistics → Weak spots: how many of the last 8 full weeks gave each muscle enough work.
export default function WeakSpotsScreen() {
  const loaded = useStatSets();
  const [open, setOpen] = useState<MuscleGroup | null>(null);
  const weak = useMemo(() => loaded && weakSpots(loaded.sets, loaded.weights, loaded.now), [loaded]);
  const shades = useMemo(() => weak && weakShades(weak), [weak]);
  const focus = useMemo(() => open && { muscles: [open], fade: false }, [open]);

  if (!loaded || !weak || !shades) {
    const early = !loaded?.sets.length || fullWeeks(WEAK_SPOTS.minWeeks, startMsOf(loaded.sets[0]), loaded.now).length < WEAK_SPOTS.minWeeks;
    return (
      <SheetPage title="Weak spots" top={null}>
        {loaded && <EmptyState message={early ? 'Two full weeks of workouts and this page fills up.' : 'A strength workout and this page fills up.'} />}
      </SheetPage>
    );
  }
  return (
    <SheetPage
      title="Weak spots"
      top={
        <>
          <Text style={[STATS_STYLES.title, styles.sentence]} accessibilityRole="header">
            {weakSentence(weak)}
          </Text>
          <Text style={STATS_STYLES.quietTop}>Enough is {GROWTH_SETS} sets a week, where growth starts</Text>
          <MuscleBody shades={shades} focus={focus} width={STATISTICS_SIZES.weakBody} style={styles.body} />
          <ColorKey items={shadeLabels(weak.weeks.length).map((l) => ({ color: ZONE_COLORS[l.shade - 1], label: l.label }))} row />
        </>
      }>
      <WeekGrid sets={loaded.sets} weights={loaded.weights} weak={weak} open={open} onOpen={setOpen} />
    </SheetPage>
  );
}

const styles = StyleSheet.create({
  sentence: {
    marginTop: SPACE.lg,
    marginBottom: SPACE.xs,
  },
  body: {
    marginTop: SPACE.lg,
  },
});
