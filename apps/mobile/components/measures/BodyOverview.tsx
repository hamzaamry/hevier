import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { MALE_FRONT } from '@musclemap/assets';

import { BodySide } from '@/components/body/MuscleMapBody';
import { SCREEN_STYLES } from '@/components/ui/screenStyles';
import { BODY_LIMITS, TAPE_SPOTS } from '@/constants/body';
import { CHART_DEFAULTS } from '@/constants/defaults';
import { SPACE } from '@/constants/layout';
import { PERIODS } from '@/constants/periods';
import { BODY_SIZES } from '@/constants/sizes';
import { COLORS, TYPE } from '@/constants/theme';
import { measureUnit } from '@/lib/domain/measures';
import { entriesIn } from '@/lib/stats/bodyStats';
import { periodIndex } from '@/lib/training/periods';
import { useAppUnit } from '@/stores/weightUnits';
import type { MeasureKind, TapeKind } from '@/types/body';
import { MeasureCard } from './MeasureCard';
import { TapeLine } from './TapeLine';
import type { BodyTabProps } from './types';
import { WeightCard } from './WeightCard';

const NO_COLORS = new Map<string, string>();

// Weight on top, then the body with its tapes and a card per measurement, from the neck down.
export function BodyOverview({ log }: BodyTabProps) {
  const router = useRouter();
  const appUnit = useAppUnit();
  const [range, setRange] = useState(() => periodIndex(CHART_DEFAULTS.bodyWeightPeriod));
  const { entries, tracked } = log;
  const kinds = tracked.filter((kind): kind is TapeKind => kind !== 'weight').sort((a, b) => TAPE_SPOTS[a].at - TAPE_SPOTS[b].at);
  const tapes = useMemo(
    () =>
      tracked
        .filter((kind): kind is TapeKind => kind !== 'weight' && entries[kind].length > 0)
        .map((kind) => <TapeLine key={kind} kind={kind} color={COLORS.primary} width={BODY_SIZES.figureTape} />),
    [tracked, entries]
  );

  const card = (kind: MeasureKind) => (
    <MeasureCard
      key={kind}
      kind={kind}
      unit={measureUnit(kind, appUnit)}
      latest={entries[kind][0]}
      inRange={entriesIn(entries[kind], PERIODS[range].days)}
      onPress={() =>
        entries[kind].length > 0
          ? router.push({ pathname: '/body/measure', params: { kind, range } })
          : router.push({ pathname: '/body/log', params: { open: kind } })
      }
    />
  );

  return (
    <ScrollView contentContainerStyle={[SCREEN_STYLES.content, styles.content]}>
      {entries.weight.length > 0 ? (
        <WeightCard entries={entries.weight} inRange={entriesIn(entries.weight, PERIODS[range].days)} range={range} onRange={setRange} />
      ) : (
        card('weight')
      )}
      {kinds.length > 0 && (
        <View style={styles.body}>
          <BodySide diagram={MALE_FRONT} colorOf={NO_COLORS} height={BODY_SIZES.figureHeight}>
            {tapes}
          </BodySide>
          <View style={styles.cards}>{kinds.slice(0, BODY_LIMITS.besideFigure).map(card)}</View>
        </View>
      )}
      <View style={styles.more}>
        {kinds.slice(BODY_LIMITS.besideFigure).map((kind) => (
          <View key={kind} style={styles.half}>
            {card(kind)}
          </View>
        ))}
      </View>
      <Pressable style={styles.choose} onPress={() => router.push('/body/measurements')} accessibilityRole="button">
        <Text style={styles.chooseLabel}>Choose measurements</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: SPACE.lg,
  },
  body: {
    marginTop: SPACE.xl,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.md,
  },
  cards: {
    flex: 1,
    gap: SPACE.sm,
  },
  more: {
    marginTop: SPACE.sm,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: SPACE.sm,
  },
  half: {
    width: '49%',
  },
  choose: {
    alignSelf: 'center',
    padding: SPACE.lg,
  },
  chooseLabel: {
    ...TYPE.body,
    color: COLORS.primary,
  },
});
