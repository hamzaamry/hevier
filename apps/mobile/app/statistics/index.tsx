import { useCallback, useEffect, useMemo, useState } from 'react';
import { StyleSheet } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { recoveryShades, volumeShades } from '@/components/body/bodyColors';
import { CardioLine } from '@/components/stats/CardioLine';
import { MuscleBody } from '@/components/stats/MuscleBody';
import { SevenDayStrip } from '@/components/stats/SevenDayStrip';
import { StatsLinks } from '@/components/stats/StatsLinks';
import { WeekPanel } from '@/components/stats/WeekPanel';
import { MetricPills } from '@/components/ui/MetricPills';
import { SheetPage } from '@/components/ui/SheetPage';
import { VIEW_DEFAULTS } from '@/constants/defaults';
import { SPACE } from '@/constants/layout';
import { STATISTICS_MOTION } from '@/constants/motion';
import { STATISTICS_SIZES } from '@/constants/sizes';
import { BODY_VIEWS } from '@/constants/stats';
import { useScreenReader } from '@/hooks/useScreenReader';
import { useStatSets } from '@/hooks/useStatSets';
import { statsLinks } from '@/lib/stats/links';
import { dayMuscles, muscleDays } from '@/lib/stats/muscles';
import { hardWindow, lastSevenDays } from '@/lib/stats/stats';
import { cardioMinutes, conditioning } from '@/lib/training/conditioning';
import { hardSets, recovery, setEfforts } from '@/lib/training/effort';
import type { Picked } from '@/components/stats/types';
import type { MuscleGroup } from '@/types/muscles';
import type { BodyView, StatsLinks as Links, StripDay } from '@/types/stats';

// Statistics: the last 7 days on the body (hard sets or recovery), then a link to each inner page.
export default function StatisticsScreen() {
  const loaded = useStatSets();
  const [view, setView] = useState<BodyView>(VIEW_DEFAULTS.statisticsBody);
  const [tapped, setPicked] = useState<Picked>(null);

  const week = useMemo(() => {
    if (!loaded) return null;
    const { sets, weights, now } = loaded;
    const days = lastSevenDays(sets, now);
    return {
      days,
      hard: hardSets(sets, weights, ...hardWindow(days)),
      states: recovery(sets, setEfforts(sets), now),
      cardio: sets.some((s) => cardioMinutes(s) > 0) ? conditioning(sets, now) : null,
    };
  }, [loaded]);
  // A day tapped yesterday may have left the week.
  const picked = tapped && 'day' in tapped && !week?.days.some((d) => +d.date === +tapped.day) ? null : tapped;
  const played = useWeekPlayback(week?.days ?? null);
  const shown = picked ? null : played;

  const body = useMemo(() => {
    if (!loaded || !week) return null;
    const { sets, weights } = loaded;
    const { days, hard, states } = week;
    let part = hard;
    let muscles: MuscleGroup[] | null = null;
    if (picked && 'muscle' in picked) muscles = [picked.muscle];
    else if (picked) {
      part = hardSets(sets, weights, ...hardWindow([{ date: picked.day, trained: true }]));
      muscles = dayMuscles(sets, weights, picked.day).map((m) => m.muscle);
    } else if (shown !== null && shown < days.length) {
      part = shown > 0 ? hardSets(sets, weights, ...hardWindow(days.slice(0, shown))) : new Map();
    }
    return {
      shades: view === 'hard' ? volumeShades(part) : recoveryShades(states),
      focus: muscles && { muscles, fade: true },
      lit: picked && 'muscle' in picked ? muscleDays(sets, picked.muscle, days) : days.map((d, i) => d.trained && (picked ? +d.date === +picked.day : i < (shown ?? 0))),
    };
  }, [loaded, week, picked, shown, view]);

  const onMuscle = useCallback((muscle: MuscleGroup) => setPicked((was) => (was && 'muscle' in was && was.muscle === muscle ? null : { muscle })), []);
  const onDay = useCallback((day: Date) => setPicked((was) => (was && 'day' in was && +was.day === +day ? null : { day })), []);
  const onAround = useCallback(() => setPicked(null), []);
  const links = useLinks(loaded);

  return (
    <SheetPage
      title="Statistics"
      top={
        week &&
        body && (
          <>
            <SevenDayStrip days={week.days} lit={body.lit} onDay={onDay} />
            <MuscleBody shades={body.shades} focus={body.focus} width={STATISTICS_SIZES.body} onMuscle={onMuscle} onAround={onAround} style={styles.body} />
            <MetricPills options={BODY_VIEWS} value={view} onChange={setView} clear style={styles.views} />
          </>
        )
      }>
      {loaded && week && (
        <>
          <WeekPanel {...loaded} {...week} view={view} picked={picked} onPick={setPicked} />
          {week.cardio && <CardioLine cardio={week.cardio} />}
          <StatsLinks links={links} />
        </>
      )}
    </SheetPage>
  );
}

// How many of the 7 days are filled in: the week plays back once, when the page opens.
function useWeekPlayback(days: StripDay[] | null): number {
  const still = useReducedMotion();
  const reader = useScreenReader();
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (!days || shown >= days.length) return;
    const next = days.findIndex((d, i) => i >= shown && d.trained);
    const wait = shown === 0 ? STATISTICS_MOTION.firstDayMs : STATISTICS_MOTION.dayMs;
    const timer = setTimeout(() => setShown(next < 0 ? days.length : next + 1), wait);
    return () => clearTimeout(timer);
  }, [days, shown]);
  return days && (still || reader) ? days.length : shown;
}

// Worked out after the first frame: they go over years of sets.
function useLinks(loaded: ReturnType<typeof useStatSets>): Links | null {
  const [links, setLinks] = useState<Links | null>(null);
  useEffect(() => {
    if (!loaded) return;
    const timer = setTimeout(() => setLinks(statsLinks(loaded.sets, loaded.weights, loaded.now)), 0);
    return () => clearTimeout(timer);
  }, [loaded]);
  return links;
}

const styles = StyleSheet.create({
  body: {
    marginTop: SPACE.lg,
  },
  views: {
    marginTop: SPACE.lg,
    justifyContent: 'center',
    gap: SPACE.sm,
  },
});
