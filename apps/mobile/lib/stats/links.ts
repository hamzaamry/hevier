import { CHART_DEFAULTS } from '@/constants/defaults';
import { RADAR_MUSCLES } from '@/constants/muscles';
import { PERIODS } from '@/constants/periods';
import { RANKING_PERIODS } from '@/constants/stats';
import { SAME_SETS } from '@/constants/training';
import { monthLong } from '@/lib/format/date';
import { plural } from '@/lib/format/text';
import { comparable, round1 } from '@/lib/stats/muscles';
import { ranking } from '@/lib/stats/ranking';
import { between, monthReport, periods, setsPerMuscle } from '@/lib/stats/stats';
import { weakSpots } from '@/lib/stats/weakSpots';
import { capital, setsLabel, shortMuscle } from '@/lib/stats/words';
import { periodLoad } from '@/lib/training/distribution';
import type { PeriodLoad, StatSet, StatsLinks, WeakSpots } from '@/types/stats';

// What the links on Statistics say: the result their page shows when it opens.

const daysOf = (label: string) => PERIODS.find((p) => p.label === label)!.days!;

function biggestChange(now: PeriodLoad, before: PeriodLoad): string {
  const [top] = RADAR_MUSCLES.map((m) => ({ m, by: round1(round1(now.perWeek[m]) - round1(before.perWeek[m])) })).sort(
    (a, b) => Math.abs(b.by) - Math.abs(a.by)
  );
  const by = Math.abs(top.by);
  if (by <= SAME_SETS) return 'About the same as the period before';
  return `${shortMuscle(top.m)} ${top.by > 0 ? 'up' : 'down'} ${setsLabel(by < 1 ? by : Math.round(by))} a week`;
}

function weakest(w: WeakSpots | null): string {
  if (!w) return 'Which muscles get too little work';
  if (w.good === w.weeks.length) return `Enough work in all ${w.good} weeks`;
  const n = w.weakest.length;
  return `${n} ${plural(n, 'muscle')} with ${w.good || 'no'} good ${w.good > 1 ? 'weeks' : 'week'} out of ${w.weeks.length}`;
}

export function statsLinks(sets: StatSet[], weights: number[], now: Date): StatsLinks {
  const muscles = setsPerMuscle(between(sets, ...periods(daysOf(CHART_DEFAULTS.setCountPeriod), now).current));
  const { current, previous } = periods(daysOf(CHART_DEFAULTS.distributionPeriod), now);
  const load = periodLoad(sets, weights, ...current);
  const loadBefore = comparable(sets, previous[0]) ? periodLoad(sets, weights, ...previous) : null;
  const weak = weakSpots(sets, weights, now);
  const main = ranking(sets, RANKING_PERIODS.find((p) => p.key === CHART_DEFAULTS.exercisesPeriod)!.days, now)[0] ?? null;

  const monthBefore = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const { workouts, days } = monthReport(sets, now.getFullYear(), now.getMonth());
  let monthly = sets.length ? `${workouts} ${plural(workouts, 'workout')} this month` : 'Your lifts, month by month';
  if (comparable(sets, monthBefore)) {
    const by = workouts - monthReport(sets, monthBefore.getFullYear(), monthBefore.getMonth(), now.getDate()).workouts;
    const change = by === 0 ? 'as many as in' : `${Math.abs(by)} ${by > 0 ? 'up' : 'down'} on`;
    monthly = `${workouts} ${plural(workouts, 'workout')}, ${change} ${monthLong(monthBefore)}`;
  }

  return {
    muscles,
    load,
    loadBefore,
    weak,
    main,
    days,
    text: {
      sets: capital(muscles.slice(0, 3).map((m) => `${shortMuscle(m.muscle).toLowerCase()} ${m.sets}`).join(', ')) || 'How many sets each muscle got',
      distribution: loadBefore && load.total + loadBefore.total > 0 ? biggestChange(load, loadBefore) : 'Which muscles go up and down',
      weakSpots: weakest(weak),
      exercises: main ? `${main.name}, in ${main.workouts} ${plural(main.workouts, 'workout')}` : 'What you do most often',
      monthly,
    },
  };
}
