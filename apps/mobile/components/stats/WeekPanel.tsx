import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ColorKey } from './ColorKey';
import { ExerciseRow } from './ExerciseRow';
import { COLORS, LINE_HEIGHTS, STATS_COLORS, TYPE, ZONE_COLORS } from '@/constants/theme';
import { RECOVERY_LABELS } from '@/constants/labels';
import { HIT_SLOPS, SPACE } from '@/constants/layout';
import { RECOVERY_STATES } from '@/constants/stats';
import { RECENTLY_TRAINED_DAYS, MAX_SETS_PER_SESSION, ZONES } from '@/constants/training';
import { MS_PER_DAY } from '@/constants/time';
import { shortDate, weekdayLong } from '@/lib/format/date';
import { dayMuscles, exercisesFor, isMuscle, round1 } from '@/lib/stats/muscles';
import { between, hardWindow } from '@/lib/stats/stats';
import { leadSentence, restSentence, setsLabel } from '@/lib/stats/words';
import { cardioMinutes } from '@/lib/training/conditioning';
import { startMsOf } from '@/lib/training/effort';
import { useScreenReader } from '@/hooks/useScreenReader';
import type { MuscleGroup } from '@/types/muscles';
import { STATS_STYLES } from './styles';
import type { WeekPanelProps } from './types';

const SETS_KEY = ZONES.map((z, i) => ({ color: ZONE_COLORS[i], label: z.label })).reverse();
const RECOVERY_KEY = RECOVERY_STATES.map((s) => ({ color: STATS_COLORS.recovery[s], label: RECOVERY_LABELS[s] }));

// Under the body on Statistics: the week in a sentence, or what was tapped.
export function WeekPanel(props: WeekPanelProps) {
  const { picked, view, hard, states, onPick } = props;
  const reader = useScreenReader();
  if (picked && 'muscle' in picked) return <MusclePanel {...props} muscle={picked.muscle} />;
  if (picked) return <DayPanel {...props} day={picked.day} />;
  const sentence = view === 'hard' ? leadSentence(hard) : restSentence(states);
  return (
    <View>
      <Text style={STATS_STYLES.title} accessibilityRole="header">
        {sentence}
      </Text>
      <ColorKey items={view === 'hard' ? SETS_KEY : RECOVERY_KEY} />
      {/* The drawing can't be tapped by ear. */}
      {reader ? (
        [...(view === 'hard' ? hard : states).keys()].filter(isMuscle).map((m) => (
          <Pressable key={m} style={styles.line} onPress={() => onPick({ muscle: m })} accessibilityRole="button">
            <Text style={styles.name}>{m}</Text>
            <Text style={STATS_STYLES.value}>{view === 'hard' ? setsLabel(round1(hard.get(m) ?? 0)) : RECOVERY_LABELS[states.get(m)!]}</Text>
          </Pressable>
        ))
      ) : (
        <Text style={[STATS_STYLES.quiet, styles.hint]}>Tap a muscle or a day</Text>
      )}
    </View>
  );
}

function PanelTitle({ title, onAll }: { title: string; onAll: () => void }) {
  return (
    <View style={styles.titleRow}>
      <Text style={[STATS_STYLES.title, styles.title]} accessibilityRole="header">
        {title}
      </Text>
      <Pressable onPress={onAll} hitSlop={HIT_SLOPS.xl} accessibilityRole="button">
        <Text style={styles.all}>Show all</Text>
      </Pressable>
    </View>
  );
}

function MusclePanel({ sets, weights, now, days, hard, states, view, onPick, muscle }: WeekPanelProps & { muscle: MuscleGroup }) {
  const exercises = useMemo(() => exercisesFor(sets, weights, muscle, ...hardWindow(days)), [sets, weights, muscle, days]);
  const last = useMemo(() => {
    const found = sets.findLast((s) => s.primary === muscle || s.secondary.includes(muscle));
    return found && new Date(startMsOf(found));
  }, [sets, muscle]);
  const total = round1(hard.get(muscle) ?? 0);
  const recent = last && now.getTime() - last.getTime() < RECENTLY_TRAINED_DAYS * MS_PER_DAY;
  const when = last ? `last trained ${recent ? weekdayLong(last) : shortDate(last, now)}` : 'not trained yet';
  const state = states.get(muscle);
  const count = total > 0 ? `${setsLabel(total)} in 7 days` : `No sets in 7 days, ${when}`;
  const recovery = `${state ? RECOVERY_LABELS[state] : 'Nothing to recover from'}, ${when}`;
  // A muscle counts so many sets per workout: without a word on it, the list wouldn't add up.
  const cut = round1(exercises.reduce((n, e) => n + e.sets, 0)) > total;
  return (
    <View>
      <PanelTitle title={muscle} onAll={() => onPick(null)} />
      <Text style={styles.about}>{view === 'hard' ? count : recovery}</Text>
      {exercises.map((e) => (
        <ExerciseRow key={e.exerciseId} exerciseId={e.exerciseId} name={e.name} catalogueId={e.catalogueId} value={setsLabel(round1(e.sets))} />
      ))}
      {cut && <Text style={[STATS_STYLES.quiet, styles.hint]}>At most {MAX_SETS_PER_SESSION} sets count per workout</Text>}
    </View>
  );
}

function DayPanel({ sets, weights, days, onPick, day }: WeekPanelProps & { day: number }) {
  const { date } = days[day];
  const { titles, muscles, cardio } = useMemo(() => {
    const done = between(sets, date, new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1));
    return {
      titles: [...new Map(done.map((s) => [s.workoutId, s.title])).values()].join(', '),
      muscles: dayMuscles(sets, weights, date),
      cardio: Math.round(done.reduce((n, s) => n + cardioMinutes(s), 0)),
    };
  }, [sets, weights, date]);
  return (
    <View>
      <PanelTitle title={weekdayLong(date)} onAll={() => onPick(null)} />
      <Text style={styles.about}>{titles}</Text>
      {muscles.map((m) => (
        <View key={m.muscle} style={styles.line} accessible>
          <Text style={styles.name}>{m.muscle}</Text>
          <Text style={STATS_STYLES.value}>{setsLabel(m.sets)}</Text>
        </View>
      ))}
      {cardio > 0 && (
        <View style={styles.line} accessible>
          <Text style={styles.name}>Hard cardio</Text>
          <Text style={STATS_STYLES.value}>{cardio} min</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.md,
  },
  title: {
    flex: 1,
  },
  all: {
    ...TYPE.calloutMedium,
    color: COLORS.primary,
  },
  about: {
    marginBottom: SPACE.xs,
    ...TYPE.callout,
    lineHeight: LINE_HEIGHTS.normal,
    color: COLORS.textSecondary,
  },
  hint: {
    marginTop: SPACE.md,
  },
  line: {
    paddingVertical: SPACE.sm,
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: COLORS.separator,
  },
  name: {
    ...TYPE.body,
  },
});
