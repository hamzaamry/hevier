import { mainExercises, periods, between } from '@/lib/stats/stats';
import { comparable } from '@/lib/stats/muscles';
import { startMsOf } from '@/lib/training/effort';
import type { RankedExercise, StatSet } from '@/types/stats';

// The exercises of a period, most workouts first, and the places each won or lost since the period before.
export function ranking(sets: StatSet[], days: number | null, now: Date): RankedExercise[] {
  if (days === null) return mainExercises(sets).map((e) => ({ ...e, move: null }));
  const { current, previous } = periods(days, now);
  const list = mainExercises(between(sets, ...current));
  if (!comparable(sets, previous[0])) return list.map((e) => ({ ...e, move: null }));
  const was = new Map(mainExercises(between(sets, ...previous)).map((e, i) => [e.exerciseId, i]));
  const known = new Set<string>();
  for (const s of sets) if (startMsOf(s) < current[0].getTime()) known.add(s.exerciseId);
  return list.map((e, i) => {
    const before = was.get(e.exerciseId);
    if (before !== undefined) return { ...e, move: before - i };
    return { ...e, move: known.has(e.exerciseId) ? 'Back' : 'New' };
  });
}
