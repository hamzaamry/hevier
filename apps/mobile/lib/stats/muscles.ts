import { RADAR_MUSCLES } from '@/constants/muscles';
import { SECONDARY_SHARE } from '@/constants/training';
import { startOfDay, startOfWeek } from '@/lib/date';
import { hardSets, startMsOf } from '@/lib/training/effort';
import { between } from '@/lib/stats/stats';
import type { MuscleGroup } from '@/types/muscles';
import type { ExerciseSets, MuscleCount, StatSet, StripDay } from '@/types/stats';

// What worked each muscle, and when. "Hard sets" count as on the body map (lib/training/effort.ts).

const NOT_MUSCLES: MuscleGroup[] = ['Cardio', 'Full Body', 'Other'];
export const isMuscle = (m: MuscleGroup) => !NOT_MUSCLES.includes(m);

export const round1 = (n: number) => Math.round(n * 10) / 10;

const nextDay = (d: Date, days = 1) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + days);

function adder() {
  const found = new Map<string, ExerciseSets>();
  return {
    add(s: StatSet, sets: number) {
      const e = found.get(s.exerciseId) ?? { exerciseId: s.exerciseId, name: s.name, catalogueId: s.catalogueId, sets: 0 };
      e.sets += sets;
      found.set(s.exerciseId, e);
    },
    list: () => [...found.values()].sort((a, b) => b.sets - a.sets),
  };
}

// The hard sets each exercise gave a muscle, most first (before the limit per workout).
export function exercisesFor(sets: StatSet[], weights: number[], muscle: MuscleGroup, from: Date, to: Date): ExerciseSets[] {
  const { add, list } = adder();
  sets.forEach((s, i) => {
    const t = startMsOf(s);
    if (t < from.getTime() || t >= to.getTime()) return;
    if (s.primary === muscle) add(s, weights[i]);
    else if (s.secondary.includes(muscle)) add(s, weights[i] * SECONDARY_SHARE);
  });
  return list();
}

// Every logged set, for its main muscle only, as setsPerMuscle counts them.
export function exercisesByMuscle(sets: StatSet[]): Map<MuscleGroup, ExerciseSets[]> {
  const by = new Map<MuscleGroup, ReturnType<typeof adder>>();
  for (const s of sets) {
    if (!isMuscle(s.primary)) continue;
    const exercises = by.get(s.primary) ?? adder();
    exercises.add(s, 1);
    by.set(s.primary, exercises);
  }
  return new Map([...by].map(([muscle, e]) => [muscle, e.list()]));
}

export function muscleDays(sets: StatSet[], muscle: MuscleGroup, days: StripDay[]): boolean[] {
  return days.map(({ date }) => between(sets, date, nextDay(date)).some((s) => s.primary === muscle || s.secondary.includes(muscle)));
}

// The muscles a day trained, most sets first.
export function dayMuscles(sets: StatSet[], weights: number[], day: Date): MuscleCount[] {
  return [...hardSets(sets, weights, day, nextDay(day))]
    .filter(([m]) => isMuscle(m))
    .map(([muscle, n]) => ({ muscle, sets: round1(n) }))
    .sort((a, b) => b.sets - a.sets);
}

// A comparison needs a full period before: else everything would look like progress.
export function comparable(sets: StatSet[], before: Date): boolean {
  return sets.length > 0 && startOfDay(new Date(startMsOf(sets[0]))).getTime() <= before.getTime();
}

// The Mondays of the last `count` whole weeks before this one, oldest first, none from before the first workout.
export function fullWeeks(count: number, firstWorkout: number, now: Date): Date[] {
  const thisWeek = startOfWeek(now);
  const first = startOfDay(new Date(firstWorkout)).getTime();
  return Array.from({ length: count }, (_, i) => nextDay(thisWeek, -7 * (count - i))).filter((w) => w.getTime() >= first);
}

// Each muscle's hard sets week by week.
export function trends(sets: StatSet[], weights: number[], weeks: Date[]): Map<MuscleGroup, number[]> {
  const result = new Map<MuscleGroup, number[]>(RADAR_MUSCLES.map((m) => [m, weeks.map(() => 0)]));
  // Sets are oldest first: the years before are skipped once, not once a week.
  const from = weeks.length ? sets.findIndex((s) => startMsOf(s) >= weeks[0].getTime()) : -1;
  if (from < 0) return result;
  const recent = sets.slice(from);
  const recentWeights = weights.slice(from);
  weeks.forEach((week, i) => {
    for (const [m, n] of hardSets(recent, recentWeights, week, nextDay(week, 7))) {
      if (!isMuscle(m)) continue;
      const values = result.get(m) ?? weeks.map(() => 0);
      values[i] = round1(n);
      result.set(m, values);
    }
  });
  return result;
}
