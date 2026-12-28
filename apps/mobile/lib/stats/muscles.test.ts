import { describe, expect, it } from 'vitest';
import { lastSevenDays } from './stats';
import { comparable, dayMuscles, exercisesByMuscle, exercisesFor, muscleDays } from './muscles';
import { effortWeights } from '@/lib/training/effort';
import type { StatSet } from '@/types/stats';

const set = (date: Date, name: string, extra: Partial<StatSet> = {}): StatSet => ({
  workoutId: date.toISOString(),
  title: 'Upper',
  startTime: date.toISOString(),
  durationSeconds: 3600,
  exerciseId: name,
  name,
  catalogueId: null,
  primary: 'Chest',
  secondary: ['Triceps'],
  weightKg: 80,
  reps: 10,
  ...extra,
});
const mon = new Date(2026, 10, 23, 18);
const tue = new Date(2026, 10, 24, 18);
const now = new Date(2026, 10, 25, 21);
const sets = [
  set(mon, 'Bench', { warmup: true }),
  set(mon, 'Bench'),
  set(mon, 'Fly', { secondary: [] }),
  set(tue, 'Pushdown', { primary: 'Triceps', secondary: [] }),
  set(tue, 'Pushdown', { primary: 'Triceps', secondary: [] }),
  set(tue, 'Football', { primary: 'Cardio', secondary: [] }),
];
const weights = effortWeights(sets);

describe('what worked a muscle', () => {
  it('counts helpers as half and warm-ups as 0.3', () => {
    const triceps = exercisesFor(sets, weights, 'Triceps', new Date(2026, 10, 19), new Date(2026, 10, 26));
    expect(triceps.map((e) => [e.name, e.sets])).toEqual([['Pushdown', 2], ['Bench', 0.65]]);
    expect(exercisesFor(sets, weights, 'Triceps', tue, now).map((e) => e.name)).toEqual(['Pushdown']);
  });

  it('counts every set for the main muscle only', () => {
    const by = exercisesByMuscle(sets);
    expect(by.get('Chest')!.map((e) => [e.name, e.sets])).toEqual([['Bench', 2], ['Fly', 1]]);
    expect(by.get('Triceps')!.map((e) => e.sets)).toEqual([2]);
    expect(by.has('Cardio')).toBe(false);
  });

  it('knows its days, and a day its muscles', () => {
    const days = lastSevenDays(sets, now);
    expect(muscleDays(sets, 'Chest', days)).toEqual([false, false, false, false, true, false, false]);
    expect(muscleDays(sets, 'Triceps', days)).toEqual([false, false, false, false, true, true, false]);
    expect(dayMuscles(sets, weights, new Date(2026, 10, 23))).toEqual([{ muscle: 'Chest', sets: 2.3 }, { muscle: 'Triceps', sets: 0.7 }]);
    expect(dayMuscles(sets, weights, new Date(2026, 10, 25))).toEqual([]);
  });

  it('compares only with a period the user already trained in', () => {
    expect(comparable(sets, new Date(2026, 10, 23))).toBe(true);
    expect(comparable(sets, new Date(2026, 10, 22))).toBe(false);
    expect(comparable([], new Date(2026, 10, 22))).toBe(false);
  });
});
