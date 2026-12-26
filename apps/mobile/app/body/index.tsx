import { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack, useFocusEffect, useRouter } from 'expo-router';

import { ChartHeader, SESSION_SUMMARY_STYLES } from '@/components/charts/ChartHeader';
import { ProgressChart } from '@/components/charts/ProgressChart';
import { ChangeTable } from '@/components/measures/ChangeTable';
import { MeasureHistory } from '@/components/measures/MeasureHistory';
import { PhotoStrip } from '@/components/measures/PhotoStrip';
import { SectionTitle } from '@/components/measures/SectionTitle';
import { StrengthList } from '@/components/measures/StrengthList';
import { Button } from '@/components/ui/Button';
import { HeaderPillButton, InnerHeader } from '@/components/ui/InnerHeader';
import { Screen } from '@/components/ui/Screen';
import { SCREEN_STYLES } from '@/components/ui/screenStyles';
import { Stat } from '@/components/ui/Stat';
import { MEASURE_KINDS } from '@/constants/body';
import { CHART_DEFAULTS } from '@/constants/defaults';
import { LAYOUT, SPACE } from '@/constants/layout';
import { PERIODS } from '@/constants/periods';
import { EXERCISE_PAGE_SIZES } from '@/constants/sizes';
import { COLORS, LINE_HEIGHTS, TYPE } from '@/constants/theme';
import { deleteMeasure } from '@/db/body/body';
import { getStatSets } from '@/db/stats/statSets';
import { useBodyLog } from '@/hooks/useBodyLog';
import { changeWords, measureLabel, measureUnit, shownMeasure } from '@/lib/domain/measures';
import { fullDate, monthDay, shortDate } from '@/lib/format/date';
import { round2 } from '@/lib/format/weight';
import { comparablePose, periodRow, periodStats, photoDays, proportionRows, strengthRows } from '@/lib/stats/bodyStats';
import { inPeriod, periodIndex } from '@/lib/training/periods';
import { useAppUnit } from '@/stores/weightUnits';
import type { BodyLog, MeasureEntry, MeasureKind } from '@/types/body';
import type { StatSet } from '@/types/stats';

// Profile → Body: one chart for every measurement (tap a row to switch), photos and history.
export default function BodyScreen() {
  const router = useRouter();
  const { log, reload } = useBodyLog();
  const empty = log !== null && log.photos.length === 0 && MEASURE_KINDS.every((kind) => log.entries[kind].length === 0);
  const openLog = () => router.push('/body/log');

  return (
    <Screen>
      <Stack.Screen options={{ headerShown: false }} />
      <InnerHeader title="Body" right={<HeaderPillButton label="Log" onPress={openLog} />} />
      {empty && (
        <View style={styles.empty}>
          <Text style={TYPE.titleSemibold}>Nothing logged yet</Text>
          <Text style={styles.emptyText}>
            Log your weight, a few tape measurements and photos. Do it every week or two and the changes show up here.
          </Text>
          <Button label="Log measurements" onPress={openLog} />
        </View>
      )}
      {log && !empty && <BodyContent log={log} onChanged={reload} />}
    </Screen>
  );
}

function BodyContent({ log, onChanged }: { log: BodyLog; onChanged: () => Promise<void> }) {
  const router = useRouter();
  const appUnit = useAppUnit();
  const [range, setRange] = useState(() => periodIndex(CHART_DEFAULTS.bodyWeightPeriod));
  const [picked, setPicked] = useState<MeasureKind | null>(null);
  const [point, setPoint] = useState<number | null>(null);
  // Counts up, so the row that slid away is drawn again.
  const [failedDeletes, setFailedDeletes] = useState(0);
  const [sets, setSets] = useState<StatSet[]>([]);

  useFocusEffect(
    useCallback(() => {
      getStatSets()
        .then(setSets)
        .catch((e) => console.warn('[body] training load failed', e));
    }, [])
  );

  // The picked one unless it was turned off meanwhile, else the first with something logged.
  const kind = log.tracked.find((k) => k === picked) ?? log.tracked.find((k) => log.entries[k].length > 0) ?? 'weight';
  const unit = measureUnit(kind, appUnit);
  const { days } = PERIODS[range];
  const inRange = useMemo(
    () =>
      Object.fromEntries(
        MEASURE_KINDS.map((k) => [k, inPeriod(log.entries[k].map((e) => ({ ...e, startTime: e.loggedAt })), days)])
      ) as unknown as Record<MeasureKind, MeasureEntry[]>,
    [log, days]
  );
  const shown = useMemo(() => [...inRange[kind]].reverse(), [inRange, kind]);
  const points = useMemo(() => shown.map((e) => ({ label: monthDay(new Date(e.loggedAt)), value: shownMeasure(e.value, unit) })), [shown, unit]);
  const tick = useCallback((v: number) => `${round2(v)} ${unit}`, [unit]);
  const at = point !== null && point < shown.length ? point : shown.length - 1;
  const stats = periodStats(inRange[kind], unit);
  const proportions = proportionRows(inRange);
  const weight = log.entries.weight[0]?.value;
  const strength = useMemo(() => (weight ? strengthRows(inPeriod(sets, days), weight) : []), [sets, days, weight]);
  const canCompare = comparablePose(log.photos) !== undefined;

  function show(next: { range?: number; kind?: MeasureKind }) {
    if (next.range !== undefined) setRange(next.range);
    if (next.kind) setPicked(next.kind);
    setFailedDeletes(0);
    setPoint(null);
  }

  async function remove(id: string) {
    try {
      await deleteMeasure(kind, id);
    } catch (e) {
      console.warn('[body] delete failed', e);
      setFailedDeletes((n) => n + 1);
      return;
    }
    setFailedDeletes(0);
    setPoint(null);
    await onChanged();
  }

  return (
    <ScrollView contentContainerStyle={SCREEN_STYLES.content}>
      <ChartHeader ranges={PERIODS} range={range} onRange={(i) => show({ range: i })}>
        {at >= 0 ? (
          <>
            <Text style={SESSION_SUMMARY_STYLES.value}>{measureLabel(shown[at].value, unit)} </Text>
            <Text style={SESSION_SUMMARY_STYLES.date}>{shortDate(new Date(shown[at].loggedAt))}</Text>
          </>
        ) : (
          <Text style={SESSION_SUMMARY_STYLES.empty}>No data yet</Text>
        )}
      </ChartHeader>
      <View style={styles.chart}>{points.length > 0 && <ProgressChart points={points} formatTick={tick} selected={at} onSelect={setPoint} />}</View>

      {stats && (
        <>
          <Text style={styles.change}>
            {changeWords(kind, shown[0].value, shown[shown.length - 1].value, unit)} since {fullDate(new Date(shown[0].loggedAt))}
          </Text>
          <View style={styles.stats}>
            <Stat label="Per week" value={stats.perWeek} style={styles.stat} />
            <Stat label="Lowest" value={stats.lowest} style={styles.stat} />
            <Stat label="Highest" value={stats.highest} style={styles.stat} />
          </View>
        </>
      )}

      <ChangeTable
        rows={log.tracked.map((k) => periodRow(k, inRange[k], measureUnit(k, appUnit)))}
        selected={kind}
        onSelect={(key) => show({ kind: key as MeasureKind })}
      />
      <Pressable style={styles.choose} onPress={() => router.push('/body/measurements')}>
        <Text style={styles.chooseLabel}>Choose measurements</Text>
      </Pressable>

      {log.photos.length > 0 && (
        <>
          <SectionTitle
            title="Photos"
            onTitle={() => router.push('/body/photos')}
            action={canCompare ? 'Compare' : undefined}
            onAction={() => router.push('/body/compare')}
          />
          <PhotoStrip days={photoDays(log.photos)} onOpen={(p) => router.push({ pathname: '/body/photo', params: { id: p.id } })} />
        </>
      )}

      {proportions.length > 0 && (
        <>
          <SectionTitle title="Proportions" />
          <ChangeTable rows={proportions} />
        </>
      )}

      {strength.length > 0 && <StrengthList rows={strength} />}

      <MeasureHistory
        key={`${kind}${failedDeletes}`}
        kind={kind}
        entries={log.entries[kind]}
        unit={unit}
        failed={failedDeletes > 0}
        onDelete={remove}
      />
      <Text style={styles.help}>Pull-ups, dips and other body weight exercises count your body weight as weight lifted.</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  empty: {
    padding: LAYOUT.screenMargin,
    paddingTop: SPACE.xl,
  },
  emptyText: {
    marginTop: SPACE.sm,
    marginBottom: SPACE.xl,
    ...TYPE.body,
    lineHeight: LINE_HEIGHTS.normal,
    color: COLORS.textSecondary,
  },
  chart: {
    marginTop: SPACE.xl,
    marginHorizontal: -LAYOUT.screenMargin,
    minHeight: EXERCISE_PAGE_SIZES.chartMinHeight,
  },
  change: {
    marginTop: SPACE.sm,
    ...TYPE.bodySemibold,
  },
  stats: {
    marginTop: SPACE.lg,
    flexDirection: 'row',
  },
  stat: {
    flex: 1,
  },
  choose: {
    alignSelf: 'flex-start',
    paddingVertical: SPACE.lg,
  },
  chooseLabel: {
    ...TYPE.body,
    color: COLORS.primary,
  },
  help: {
    marginTop: SPACE.lg,
    ...TYPE.caption,
    color: COLORS.textSecondary,
  },
});
