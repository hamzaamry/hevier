import { REACH_WORKOUTS, USUAL_WORKOUTS } from '@/constants/recap';
import { SECONDS_PER_MINUTE } from '@/constants/time';
import { dayKey } from '@/lib/date';
import type { WorkoutCardData } from '@/types/feed';
import type { RecapGoal, RecapMeasure, RecapMonth } from '@/types/recap';

// How far this month is from the best one, counted in usual workouts.

const KEYS = ['workouts', 'reps', 'minutes'] as const;
type Totals = Record<RecapMeasure['key'], number>;

function totals(cards: WorkoutCardData[]): Totals {
  const reps = cards.reduce((n, c) => n + c.exercises.reduce((m, e) => m + e.sets.reduce((k, s) => k + (s.reps ?? 0), 0), 0), 0);
  const seconds = cards.reduce((n, c) => n + c.durationSeconds, 0);
  return { workouts: cards.length, reps, minutes: Math.floor(seconds / SECONDS_PER_MINUTE) };
}

// `earlier` = the workouts of each earlier month; empty until there are enough to have a record.
export function measuresOf(inMonth: WorkoutCardData[], earlier: WorkoutCardData[][]): RecapMeasure[] {
  const value = totals(inMonth);
  const past = earlier.map(totals);
  return KEYS.map((key) => ({ key, value: value[key], record: past.length ? Math.max(...past.map((t) => t[key])) : null })).filter(
    (m) => m.value > 0 || (m.record ?? 0) > 0
  );
}

function middle(values: number[]): number {
  const sorted = values.filter((v) => v > 0).sort((a, b) => a - b);
  return sorted[Math.floor((sorted.length - 1) / 2)] ?? 0;
}

interface GoalInput {
  measures: RecapMeasure[];
  cards: WorkoutCardData[]; // every workout, newest first
  lastMonth: number; // its workouts
  month: RecapMonth;
  now: Date;
}

export function goalOf({ measures, cards, lastMonth, month, now }: GoalInput): RecapGoal {
  const workouts = measures.find((m) => m.key === 'workouts')?.value ?? 0;
  const records = measures.filter((m) => m.record !== null);
  const beaten = records.filter((m) => m.value > m.record!).length;
  if (records.length > 0 && beaten === records.length) return { kind: 'best' };

  if (!month.finished) {
    const today = dayKey(now);
    const trained = cards.some((c) => dayKey(new Date(c.startTime)) === today);
    const reach = Math.min(REACH_WORKOUTS, month.daysLeft + (trained ? 0 : 1));
    const recent = cards.slice(0, USUAL_WORKOUTS).map((c) => totals([c]));
    // With no usual amount, dividing by 0 gives Infinity: never in reach.
    const away = records
      .filter((m) => m.value <= m.record!)
      .map((m) => Math.ceil((m.record! + 1 - m.value) / middle(recent.map((t) => t[m.key]))))
      .filter((n) => n <= reach);
    if (away.length > 0) {
      const nearest = Math.min(...away);
      return { kind: 'away', workouts: nearest, records: away.filter((n) => n === nearest).length };
    }
    const passing = lastMonth + 1 - workouts;
    if (beaten === 0 && passing > 0 && passing <= reach) return { kind: 'last', workouts: passing, target: lastMonth };
  }
  return beaten > 0 ? { kind: 'records', count: beaten } : { kind: 'count', workouts };
}
