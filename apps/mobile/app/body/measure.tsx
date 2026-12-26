import { useCallback, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { CaretRight } from 'phosphor-react-native/src/icons/CaretRight';

import { ChartHeader } from '@/components/charts/ChartHeader';
import { ProgressChart } from '@/components/charts/ProgressChart';
import { SectionTitle } from '@/components/measures/SectionTitle';
import { Divider } from '@/components/ui/Divider';
import { EmptyState } from '@/components/ui/EmptyState';
import { HeaderPillButton, InnerHeader } from '@/components/ui/InnerHeader';
import { Screen } from '@/components/ui/Screen';
import { SCREEN_STYLES } from '@/components/ui/screenStyles';
import { Stat } from '@/components/ui/Stat';
import { MEASURE_KINDS } from '@/constants/body';
import { CHART_DEFAULTS } from '@/constants/defaults';
import { MEASURE_LABELS } from '@/constants/labels';
import { LAYOUT, RADIUS, SPACE } from '@/constants/layout';
import { PERIODS } from '@/constants/periods';
import { ICON_SIZES, SIZES } from '@/constants/sizes';
import { COLORS, TYPE } from '@/constants/theme';
import { PRESSED_OPACITY } from '@/constants/ui';
import { useBodyLog } from '@/hooks/useBodyLog';
import { changeWords, measureLabel, measureUnit, shownMeasure } from '@/lib/domain/measures';
import { monthDay, shortDate } from '@/lib/format/date';
import { round2 } from '@/lib/format/weight';
import { entriesIn, periodStats } from '@/lib/stats/bodyStats';
import { periodIndex } from '@/lib/training/periods';
import { useAppUnit } from '@/stores/weightUnits';
import type { MeasureEntry, MeasureUnit } from '@/types/body';

// One measurement over time; tap one of its logs to edit it.
export default function MeasureScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ kind: string; range?: string }>();
  const kind = MEASURE_KINDS.find((k) => k === params.kind) ?? 'weight';
  const unit = measureUnit(kind, useAppUnit());
  const { log } = useBodyLog();
  const entries = log?.entries[kind];

  return (
    <Screen>
      <Stack.Screen options={{ headerShown: false }} />
      <InnerHeader
        title={MEASURE_LABELS[kind]}
        right={<HeaderPillButton label="Log" onPress={() => router.push({ pathname: '/body/log', params: { open: kind } })} />}
      />
      {entries && (
        <FlatList
          data={entries}
          keyExtractor={(e) => e.id}
          contentContainerStyle={SCREEN_STYLES.content}
          ListHeaderComponent={
            entries.length > 0 ? (
              <>
                <History entries={entries} unit={unit} startRange={params.range} />
                <SectionTitle title="Your logs" />
              </>
            ) : null
          }
          ListEmptyComponent={<EmptyState message="Nothing logged yet." />}
          ListFooterComponent={
            kind === 'weight' ? (
              <Text style={styles.help}>Pull-ups, dips and other body weight exercises count your body weight as weight lifted.</Text>
            ) : null
          }
          ItemSeparatorComponent={Divider}
          renderItem={({ item }) => (
            <Pressable
              style={({ pressed }) => [styles.row, pressed && styles.pressed]}
              onPress={() => router.push({ pathname: '/body/log', params: { id: item.id } })}
              accessibilityRole="button"
              accessibilityHint="Edits this log">
              <Text style={[TYPE.body, styles.date]}>{shortDate(new Date(item.loggedAt))}</Text>
              <Text style={TYPE.bodySemibold}>{measureLabel(item.value, unit)}</Text>
              <CaretRight size={ICON_SIZES.sm} color={COLORS.textSecondary} />
            </Pressable>
          )}
        />
      )}
    </Screen>
  );
}

function History({ entries, unit, startRange }: { entries: MeasureEntry[]; unit: MeasureUnit; startRange?: string }) {
  const [range, setRange] = useState(() => (PERIODS[Number(startRange)] ? Number(startRange) : periodIndex(CHART_DEFAULTS.bodyWeightPeriod)));
  const [picked, setPicked] = useState<string | null>(null);
  const { days } = PERIODS[range];
  const inRange = useMemo(() => entriesIn(entries, days), [entries, days]);
  const shown = useMemo(() => [...inRange].reverse(), [inRange]);
  const points = useMemo(() => shown.map((e) => ({ label: monthDay(new Date(e.loggedAt)), value: shownMeasure(e.value, unit) })), [shown, unit]);
  const tick = useCallback((v: number) => `${round2(v)} ${unit}`, [unit]);
  const select = useCallback((i: number) => setPicked(shown[i].id), [shown]);
  // The last value until a dot is tapped.
  const point = shown.findIndex((e) => e.id === picked);
  const at = point >= 0 ? point : shown.length - 1;
  const entry = shown[at] ?? entries[0];
  const stats = periodStats(inRange, unit);

  return (
    <>
      <ChartHeader ranges={PERIODS} range={range} onRange={setRange}>
        <Text style={TYPE.bigValue}>{shownMeasure(entry.value, unit)}</Text>
        <Text style={styles.unit}> {unit}</Text>
        <Text style={styles.on}>{'  '}{shortDate(new Date(entry.loggedAt))}</Text>
      </ChartHeader>
      {stats && (
        <Text style={styles.change}>
          {changeWords(shown[0].value, shown[shown.length - 1].value, unit)} since {shortDate(new Date(shown[0].loggedAt))}
        </Text>
      )}
      {points.length > 0 ? (
        <View style={styles.chart}>
          <ProgressChart points={points} formatTick={tick} selected={at} onSelect={select} />
        </View>
      ) : (
        <EmptyState note message="Nothing logged in this period." />
      )}
      {stats && (
        <View style={styles.stats}>
          <Stat label="Per week" value={stats.perWeek} style={styles.stat} />
          <Stat label="Lowest" value={stats.lowest} style={styles.stat} />
          <Stat label="Highest" value={stats.highest} style={styles.stat} />
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  unit: {
    ...TYPE.body,
    color: COLORS.textSecondary,
  },
  on: {
    ...TYPE.small,
    color: COLORS.textSecondary,
  },
  change: {
    ...TYPE.bodyMedium,
    color: COLORS.primary,
  },
  chart: {
    marginTop: SPACE.xl,
    marginHorizontal: -LAYOUT.screenMargin,
  },
  stats: {
    marginTop: SPACE.xl,
    flexDirection: 'row',
    gap: SPACE.sm,
  },
  stat: {
    flex: 1,
    padding: SPACE.md,
    borderRadius: RADIUS.card,
    backgroundColor: COLORS.surface,
  },
  row: {
    height: SIZES.formRowHeight,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
  },
  pressed: {
    opacity: PRESSED_OPACITY,
  },
  date: {
    flex: 1,
  },
  help: {
    marginTop: SPACE.xl,
    ...TYPE.caption,
    color: COLORS.textSecondary,
  },
});
