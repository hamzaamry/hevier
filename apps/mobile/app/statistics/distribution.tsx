import { useMemo, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Warning } from 'phosphor-react-native/src/icons/Warning';

import { ChartHeader } from '@/components/charts/ChartHeader';
import { MuscleTrends } from '@/components/stats/MuscleTrends';
import { PushPullBar } from '@/components/stats/PushPullBar';
import { RadarChart } from '@/components/stats/RadarChart';
import { StatBoxes } from '@/components/stats/StatBoxes';
import { HelpButton, TextSheet } from '@/components/stats/TextSheet';
import { STATS_STYLES } from '@/components/stats/styles';
import { EmptyState } from '@/components/ui/EmptyState';
import { SheetPage } from '@/components/ui/SheetPage';
import { CHART_DEFAULTS } from '@/constants/defaults';
import { DISTRIBUTION_HELP } from '@/constants/labels';
import { BORDER_WIDTHS, RADIUS, SPACE } from '@/constants/layout';
import { RADAR_MUSCLES } from '@/constants/muscles';
import { PERIODS } from '@/constants/periods';
import { ICON_SIZES } from '@/constants/sizes';
import { DISTRIBUTION_COLORS, LINE_HEIGHTS, TYPE } from '@/constants/theme';
import { HOURS_ONLY_FROM, SECONDS_PER_HOUR } from '@/constants/time';
import { SAME_SETS, TREND_WEEKS } from '@/constants/training';
import { useStatSets } from '@/hooks/useStatSets';
import { durationLabel } from '@/lib/format/feed';
import { shortVolumeLabel } from '@/lib/format/weight';
import { comparable, fullWeeks, round1, trends } from '@/lib/stats/muscles';
import { periods } from '@/lib/stats/stats';
import { hoursLabel, upDown } from '@/lib/stats/words';
import { periodLoad, periodSummary, radarScale } from '@/lib/training/distribution';
import { startMsOf } from '@/lib/training/effort';
import { balanceWarning, pushPull } from '@/lib/training/pushPull';
import { useAppUnit } from '@/stores/weightUnits';
import type { RadarMuscle } from '@/types/muscles';
import type { Period } from '@/types/stats';

// The shared periods but All time: there is no period before it.
const RANGES = PERIODS.filter((p): p is Extract<Period, { days: number }> => p.days !== null);

// Statistics → Muscle distribution: which muscles go up and which go down, in hard sets a week.
export default function DistributionScreen() {
  const unit = useAppUnit();
  const { width } = useWindowDimensions();
  const loaded = useStatSets();
  const [range, setRange] = useState(() => RANGES.findIndex((p) => p.label === CHART_DEFAULTS.distributionPeriod));
  const [help, setHelp] = useState(false);
  const [selected, setSelected] = useState<RadarMuscle | null>(null);
  const { days } = RANGES[range];

  const weeks = useMemo(() => {
    if (!loaded?.sets.length) return null;
    const { sets, weights, now } = loaded;
    return trends(sets, weights, fullWeeks(TREND_WEEKS, startMsOf(sets[0]), now));
  }, [loaded]);
  const shown = useMemo(() => {
    if (!loaded) return null;
    const { sets, weights, now } = loaded;
    const { current, previous } = periods(days, now);
    const compared = comparable(sets, previous[0]);
    const load = periodLoad(sets, weights, ...current);
    const before = compared ? periodLoad(sets, weights, ...previous) : null;
    const rows = RADAR_MUSCLES.map((muscle) => {
      const perWeek = round1(load.perWeek[muscle]);
      return { muscle, perWeek, change: before && round1(perWeek - round1(before.perWeek[muscle])), weeks: weeks?.get(muscle) ?? [] };
    }).sort((a, b) => (before ? Math.abs(b.change!) - Math.abs(a.change!) : 0) || b.perWeek - a.perWeek);
    const { push, pull } = pushPull(sets, ...current);
    return {
      load,
      before,
      rows,
      push,
      pull,
      scale: before ? radarScale(load, before) : radarScale(load),
      summary: periodSummary(sets, ...current),
      summaryBefore: compared ? periodSummary(sets, ...previous) : null,
      warning: balanceWarning(push, pull),
    };
  }, [loaded, days, weeks]);

  const header = (
    <ChartHeader ranges={RANGES} range={range} onRange={setRange}>
      <Text style={TYPE.bodySemibold}>Sets a week</Text>
    </ChartHeader>
  );
  const helpButton = <HelpButton onPress={() => setHelp(true)} />;
  const sheet = <TextSheet visible={help} title="Muscle distribution" lines={DISTRIBUTION_HELP} onDismiss={() => setHelp(false)} />;
  if (!shown || (shown.summary.sets === 0 && !shown.summaryBefore?.sets)) {
    return (
      <SheetPage title="Muscle distribution" right={helpButton} top={header}>
        {shown && <EmptyState message="No workouts in this period" />}
        {sheet}
      </SheetPage>
    );
  }

  const { load, before, rows, push, pull, scale, summary: s, summaryBefore: b, warning } = shown;
  const up = rows.filter((r) => r.change! > SAME_SETS).length;
  const time = s.durationSeconds >= HOURS_ONLY_FROM * SECONDS_PER_HOUR ? hoursLabel : durationLabel;
  const down = rows.filter((r) => r.change! < -SAME_SETS).length;
  return (
    <SheetPage
      title="Muscle distribution"
      right={helpButton}
      top={
        <>
          {header}
          <RadarChart width={width} now={load} before={before} scale={scale} selected={selected} onSelect={setSelected} />
        </>
      }>
      <StatBoxes
        boxes={[
          { title: 'Workouts', value: String(s.workouts), change: b && s.workouts - b.workouts, format: String },
          { title: 'Time', value: time(s.durationSeconds), change: b && s.durationSeconds - b.durationSeconds, format: time },
          { title: 'Lifted', value: shortVolumeLabel(s.volumeKg, unit), change: b && Math.round(s.volumeKg - b.volumeKg), format: (kg) => shortVolumeLabel(kg, unit) },
          { title: 'Sets', value: String(s.sets), change: b && s.sets - b.sets, format: String },
        ]}
      />
      <Text style={STATS_STYLES.section} accessibilityRole="header">
        {before ? upDown(up, down, 'muscle') : 'Muscle by muscle'}
      </Text>
      <MuscleTrends rows={rows} selected={selected} onSelect={setSelected} />
      <PushPullBar push={push} pull={pull} />
      {warning && (
        <View style={styles.warning}>
          <Warning size={ICON_SIZES.md} color={DISTRIBUTION_COLORS.warn} weight="fill" />
          <Text style={styles.warningText}>{warning}</Text>
        </View>
      )}
      {sheet}
    </SheetPage>
  );
}

const styles = StyleSheet.create({
  warning: {
    marginTop: SPACE.lg,
    padding: SPACE.md,
    flexDirection: 'row',
    gap: SPACE.sm,
    borderWidth: BORDER_WIDTHS.hairline,
    borderRadius: RADIUS.card,
    borderColor: DISTRIBUTION_COLORS.warn,
  },
  warningText: {
    flex: 1,
    ...TYPE.callout,
    lineHeight: LINE_HEIGHTS.normal,
  },
});
