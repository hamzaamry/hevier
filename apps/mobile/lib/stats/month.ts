import { FOOTBALL } from '@/constants/cardio';
import { WARM_UP_EXERCISE } from '@/constants/training';
import { epley1RM } from '@/lib/stats/records';
import { between } from '@/lib/stats/stats';
import type { CardExercise, WorkoutCardData } from '@/types/feed';
import type { HeavierLift, LiftChange, LiftSet, MonthDay, StatSet } from '@/types/stats';

// The Monthly report's lifts and records. A machine's lifts are kept per gym, as its records are.

function inMonth(cards: WorkoutCardData[], year: number, month: number, throughDay = 31): WorkoutCardData[] {
  const first = new Date(year, month, 1); // month -1 is December of the year before
  return cards.filter((c) => {
    const d = new Date(c.startTime);
    return d.getFullYear() === first.getFullYear() && d.getMonth() === first.getMonth() && d.getDate() <= throughDay;
  });
}

const keyOf = (e: CardExercise) => `${e.exerciseId}|${e.recordKey}`;

// Done at more than one gym this month and the one before: only those need the gym's name.
function severalGyms(all: WorkoutCardData[], year: number, month: number): (e: CardExercise) => string | null {
  const cards = [...inMonth(all, year, month), ...inMonth(all, year, month - 1)];
  const gyms = new Map<string, Set<string>>();
  for (const c of cards) for (const e of c.exercises) gyms.set(e.exerciseId, (gyms.get(e.exerciseId) ?? new Set()).add(e.recordKey));
  return (e) => (gyms.get(e.exerciseId)!.size > 1 ? e.recordKey : null);
}

interface Best {
  exercise: CardExercise;
  weight: LiftSet | null;
  reps: LiftSet | null;
}

const oneRm = (s: LiftSet) => epley1RM(s.kg!, s.reps);

function bests(cards: WorkoutCardData[]): Map<string, Best> {
  const found = new Map<string, Best>();
  for (const c of cards) {
    for (const exercise of c.exercises) {
      const best = found.get(keyOf(exercise)) ?? { exercise, weight: null, reps: null };
      for (const { setType, weightKg, reps } of exercise.sets) {
        if (setType === 'warmup' || !reps) continue;
        const set: LiftSet = { kg: weightKg || null, reps };
        if (set.kg && (!best.weight || oneRm(set) > oneRm(best.weight))) best.weight = set;
        if (!set.kg && (!best.reps || reps > best.reps.reps)) best.reps = set;
      }
      if (best.weight || best.reps) found.set(keyOf(exercise), best);
    }
  }
  return found;
}

const percent = (now: number, before: number) => Math.round((now / before - 1) * 100);

// Each lift's best set against the month before, most up first.
export function liftChanges(cards: WorkoutCardData[], year: number, month: number): LiftChange[] {
  const before = bests(inMonth(cards, year, month - 1));
  const gymOf = severalGyms(cards, year, month);
  const list: LiftChange[] = [];
  for (const [key, { exercise, weight, reps }] of bests(inMonth(cards, year, month))) {
    const was = before.get(key);
    if (!was) continue;
    const lift = { key, exerciseId: exercise.exerciseId, name: exercise.name, catalogueId: exercise.catalogueId, media: exercise.media ?? null, gym: gymOf(exercise) };
    if (weight && was.weight) list.push({ ...lift, now: weight, before: was.weight, percent: percent(oneRm(weight), oneRm(was.weight)) });
    else if (reps && was.reps && !weight && !was.weight) list.push({ ...lift, now: reps, before: was.reps, percent: percent(reps.reps, was.reps.reps) });
  }
  return list.sort((a, b) => b.percent - a.percent);
}

// The lifts that beat their heaviest weight, from before the month to its last record.
export function heaviest(cards: WorkoutCardData[], year: number, month: number): HeavierLift[] {
  const gymOf = severalGyms(cards, year, month);
  const found = new Map<string, HeavierLift>();
  for (const c of inMonth(cards, year, month).reverse()) {
    for (const pr of c.prs ?? []) {
      const exercise = c.exercises.find((e) => e.exerciseId === pr.exerciseId);
      if (pr.kind !== 'weight' || pr.previous === null || !exercise) continue;
      const key = keyOf(exercise);
      const row = found.get(key);
      if (row) row.to = pr.value;
      else found.set(key, { key, exerciseId: exercise.exerciseId, name: exercise.name, catalogueId: exercise.catalogueId, media: exercise.media ?? null, gym: gymOf(exercise), from: pr.previous, to: pr.value });
    }
  }
  return [...found.values()].sort((a, b) => b.to - a.to);
}

export function recordsIn(cards: WorkoutCardData[], year: number, month: number, throughDay?: number): number {
  return inMonth(cards, year, month, throughDay).reduce((n, c) => n + c.records, 0);
}

// A workout of nothing but cardio: its logged time, as on Statistics.
function cardioSeconds(sets: StatSet[]): Map<string, number> {
  const found = new Map<string, number>();
  for (const s of sets) {
    if (s.name === WARM_UP_EXERCISE) continue;
    const seconds = s.seconds || (s.name === FOOTBALL ? s.durationSeconds : 0);
    found.set(s.workoutId, (found.get(s.workoutId) ?? 0) + (s.primary === 'Cardio' ? seconds : Number.NaN));
  }
  return found;
}

export function monthDays(cards: WorkoutCardData[], sets: StatSet[], year: number, month: number): Map<number, MonthDay> {
  const days = new Map<number, MonthDay>();
  const cardio = cardioSeconds(between(sets, new Date(year, month, 1), new Date(year, month + 1, 1)));
  for (const c of inMonth(cards, year, month).reverse()) {
    const date = new Date(c.startTime).getDate();
    const day = days.get(date) ?? { titles: [], records: 0, volumeKg: 0, seconds: 0 };
    days.set(date, { titles: [...day.titles, c.title], records: day.records + c.records, volumeKg: day.volumeKg + c.volumeKg, seconds: day.seconds + (cardio.get(c.id) || c.durationSeconds) });
  }
  return days;
}
