import { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { ChartHeader } from '@/components/charts/ChartHeader';
import { ProgressChart } from '@/components/charts/ProgressChart';
import { Divider } from '@/components/ui/Divider';
import { EmptyState } from '@/components/ui/EmptyState';
import { MetricPills } from '@/components/ui/MetricPills';
import { SheetPage } from '@/components/ui/SheetPage';
import { Stat } from '@/components/ui/Stat';
import { MEASURE_KINDS } from '@/constants/body';
import { CHART_DEFAULTS } from '@/constants/defaults';
import { MEASURE_LABELS } from '@/constants/labels';
import { LAYOUT, SPACE } from '@/constants/layout';
import { PERIODS } from '@/constants/periods';
import { SIZES } from '@/constants/sizes';
import { COLORS, STATS_COLORS, TYPE } from '@/constants/theme';
import { PRESSED_OPACITY } from '@/constants/ui';
import { useBodyLog } from '@/hooks/useBodyLog';
import { historyRows, indexDays, type HistoryRow } from '@/lib/body/day';
import { dateOfDayKey } from '@/lib/date';
import { changeWords, measureLabel, measureUnit, shownMeasure } from '@/lib/domain/measures';
import { monthDay, shortDate } from '@/lib/format/date';
import { round2 } from '@/lib/format/weight';
import { entriesIn, periodStats } from '@/lib/stats/bodyStats';
import { periodIndex } from '@/lib/training/periods';
import { useAppUnit } from '@/stores/weightUnits';
import type { MeasureEntry, MeasureKind, MeasureUnit } from '@/types/body';

const NONE: MeasureEntry[] = [];

// Body → History: one measurement over time, and every day logged. A row opens that value on its day.
export default function BodyHistoryScreen() {
  const router = useRouter();
  const { log } = useBodyLog();
  const appUnit = useAppUnit();
  const [kind, setKind] = useState<MeasureKind>('weight');
  const [range, setRange] = useState(() => periodIndex(CHART_DEFAULTS.bodyWeightPeriod));
  const [picked, setPicked] = useState<string | null>(null);
  const unit = measureUnit(kind, appUnit);
  const index = useMemo(() => log && indexDays(log), [log]);
  const rows = useMemo(() => (index ? historyRows(index, kind) : []), [index, kind]);
  const entries = log?.entries[kind] ?? NONE;
  const inRange = useMemo(() => entriesIn(entries, PERIODS[range].days), [entries, range]);
  const kinds = MEASURE_KINDS.filter((k) => log && (log.tracked.includes(k) || log.entries[k].length > 0)).map((key) => ({ key, label: MEASURE_LABELS[key] }));
  // The last value until a dot is tapped.
  const entry = inRange.find((e) => e.id === picked) ?? inRange[0] ?? entries[0];
  const stats = periodStats(inRange, unit);

  const open = useCallback(
    (row: HistoryRow) =>
      router.dismissTo({
        pathname: '/body',
        params: { day: row.day, kind: row.id ? kind : row.photos ? '' : kind, id: row.id ?? '', at: String(Date.now()) },
      }),
    [router, kind]
  );
  const renderItem = useCallback(({ item }: { item: HistoryRow }) => <Row row={item} unit={unit} onPress={open} />, [unit, open]);

  return (
    <SheetPage
      title="History"
      top={
        log && (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.kinds} contentContainerStyle={styles.kindsContent}>
              <MetricPills
                options={kinds}
                value={kind}
                clear
                onChange={(next) => {
                  setKind(next);
                  setPicked(null);
                }}
                style={styles.pills}
              />
            </ScrollView>
            <ChartHeader ranges={PERIODS} range={range} onRange={setRange}>
              {entry ? (
                <>
                  <Text style={TYPE.bigValue}>{shownMeasure(entry.value, unit)}</Text>
                  <Text style={styles.unit}> {unit}</Text>
                  <Text style={styles.on}>
                    {'  '}
                    {shortDate(new Date(entry.loggedAt))}
                  </Text>
                </>
              ) : null}
            </ChartHeader>
            {stats && (
              <Text style={styles.change}>
                {changeWords(inRange[inRange.length - 1].value, inRange[0].value, unit)} since {shortDate(new Date(inRange[inRange.length - 1].loggedAt))}
              </Text>
            )}
          </>
        )
      }
      list={{ data: rows, keyExtractor: (r) => r.key, renderItem }}>
      {log && (
        <>
          {inRange.length > 0 ? (
            <Chart entries={inRange} unit={unit} selected={entry?.id} onSelect={setPicked} />
          ) : (
            <EmptyState note message={entries.length > 0 ? 'Nothing logged in this period.' : 'Nothing logged yet.'} />
          )}
          {stats && (
            <View style={styles.stats}>
              <Stat label="Per week" value={stats.perWeek} style={styles.stat} />
              <Stat label="Lowest" value={stats.lowest} style={styles.stat} />
              <Stat label="Highest" value={stats.highest} style={styles.stat} />
            </View>
          )}
          {kind === 'weight' && <Text style={styles.help}>Pull-ups, dips and other body weight exercises count your body weight as weight lifted.</Text>}
        </>
      )}
    </SheetPage>
  );
}

function Chart({ entries, unit, selected, onSelect }: { entries: MeasureEntry[]; unit: MeasureUnit; selected?: string; onSelect: (id: string) => void }) {
  const shown = useMemo(() => [...entries].reverse(), [entries]);
  const points = useMemo(() => shown.map((e) => ({ label: monthDay(new Date(e.loggedAt)), value: shownMeasure(e.value, unit) })), [shown, unit]);
  const tick = useCallback((v: number) => `${round2(v)} ${unit}`, [unit]);
  const select = useCallback((i: number) => onSelect(shown[i].id), [shown, onSelect]);
  return (
    <View style={styles.chart}>
      <ProgressChart points={points} formatTick={tick} selected={shown.findIndex((e) => e.id === selected)} onSelect={select} />
    </View>
  );
}

function Row({ row, unit, onPress }: { row: HistoryRow; unit: MeasureUnit; onPress: (row: HistoryRow) => void }) {
  const also = [row.photos && `${row.photos} ${row.photos === 1 ? 'photo' : 'photos'}`, row.tapes && `${row.tapes} ${row.tapes === 1 ? 'tape' : 'tapes'}`].filter(Boolean).join('   ');
  return (
    <View style={styles.inset}>
      <Pressable style={({ pressed }) => [styles.row, pressed && styles.pressed]} onPress={() => onPress(row)} accessibilityRole="button" accessibilityHint="Opens this day">
        <Text style={styles.date}>{shortDate(dateOfDayKey(row.day))}</Text>
        <Text style={styles.also}>{also}</Text>
        {row.value !== undefined && <Text style={TYPE.bodySemibold}>{measureLabel(row.value, unit)}</Text>}
      </Pressable>
      <Divider />
    </View>
  );
}

const styles = StyleSheet.create({
  kinds: {
    marginHorizontal: -LAYOUT.screenMargin,
    marginBottom: SPACE.xl,
  },
  kindsContent: {
    paddingHorizontal: LAYOUT.screenMargin,
  },
  pills: {
    gap: SPACE.sm,
  },
  unit: {
    ...TYPE.body,
    color: STATS_COLORS.quiet,
  },
  on: {
    ...TYPE.small,
    color: STATS_COLORS.quiet,
  },
  change: {
    ...TYPE.bodyMedium,
  },
  chart: {
    marginHorizontal: -LAYOUT.screenMargin,
  },
  stats: {
    marginTop: SPACE.xl,
    flexDirection: 'row',
    gap: SPACE.sm,
  },
  stat: {
    flex: 1,
  },
  help: {
    marginTop: SPACE.lg,
    marginBottom: SPACE.sm,
    ...TYPE.caption,
    color: COLORS.textSecondary,
  },
  inset: {
    paddingHorizontal: LAYOUT.screenMargin,
    backgroundColor: COLORS.background,
  },
  row: {
    height: SIZES.formRowHeight,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.md,
  },
  pressed: {
    opacity: PRESSED_OPACITY,
  },
  date: {
    ...TYPE.body,
  },
  also: {
    flex: 1,
    textAlign: 'right',
    ...TYPE.callout,
    color: COLORS.textSecondary,
  },
});
