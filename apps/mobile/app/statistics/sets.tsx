import { useMemo, useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { ChartHeader } from '@/components/charts/ChartHeader';
import { ColorKey } from '@/components/stats/ColorKey';
import { MuscleSets } from '@/components/stats/MuscleSets';
import { HelpButton, TextSheet } from '@/components/stats/TextSheet';
import { SheetPage } from '@/components/ui/SheetPage';
import { CHART_DEFAULTS } from '@/constants/defaults';
import { SETS_HELP, periodBefore } from '@/constants/labels';
import { PERIODS } from '@/constants/periods';
import { COLORS, STATS_COLORS, TYPE } from '@/constants/theme';
import { useStatSets } from '@/hooks/useStatSets';
import { comparable, isMuscle } from '@/lib/stats/muscles';
import { between, daysLogged, periods } from '@/lib/stats/stats';
import { setsLabel } from '@/lib/stats/words';
import { periodIndex } from '@/lib/training/periods';

// Statistics → Sets per muscle: each muscle's sets against the period before, and where they came from.
export default function SetsPerMuscleScreen() {
  const loaded = useStatSets();
  const [range, setRange] = useState(() => periodIndex(CHART_DEFAULTS.setCountPeriod));
  const [help, setHelp] = useState(false);
  const { label, days } = PERIODS[range];
  const shown = useMemo(() => {
    if (!loaded) return null;
    const { sets, now } = loaded;
    if (days === null) return { sets, before: null, perWeek: weekly(sets, daysLogged(sets, now)) };
    const { current, previous } = periods(days, now);
    const part = between(sets, ...current);
    return { sets: part, before: comparable(sets, previous[0]) ? between(sets, ...previous) : null, perWeek: weekly(part, days) };
  }, [loaded, days]);
  const total = shown?.sets.filter((s) => isMuscle(s.primary)).length ?? 0;
  const key = [{ color: COLORS.primary, label }, ...(shown?.before ? [{ color: STATS_COLORS.beforeTop, label: periodBefore(label) }] : [])];

  return (
    <SheetPage
      title="Sets per muscle"
      right={<HelpButton onPress={() => setHelp(true)} />}
      top={
        <>
          <ChartHeader ranges={PERIODS} range={range} onRange={setRange}>
            {shown && (
              <>
                <Text style={styles.total}>{setsLabel(total)}</Text>
                <Text style={styles.perWeek}>, {shown.perWeek} a week</Text>
              </>
            )}
          </ChartHeader>
          <ColorKey items={key} row />
        </>
      }>
      {shown && <MuscleSets key={range} sets={shown.sets} before={shown.before} />}
      <TextSheet visible={help} title="Sets per muscle" lines={SETS_HELP} onDismiss={() => setHelp(false)} />
    </SheetPage>
  );
}

function weekly(sets: { primary: Parameters<typeof isMuscle>[0] }[], days: number): number {
  return Math.round(sets.filter((s) => isMuscle(s.primary)).length / (days / 7));
}

const styles = StyleSheet.create({
  total: {
    ...TYPE.bodySemibold,
  },
  perWeek: {
    ...TYPE.body,
    color: STATS_COLORS.quiet,
  },
});
