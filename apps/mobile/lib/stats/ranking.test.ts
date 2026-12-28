import { describe, expect, it } from 'vitest';
import { ranking } from './ranking';
import type { StatSet } from '@/types/stats';

const now = new Date(2026, 10, 25, 21);
const done = (daysAgo: number, ...names: string[]): StatSet[] =>
  names.map((name) => ({
    workoutId: `${daysAgo}`,
    title: 'Upper',
    startTime: new Date(2026, 10, 25 - daysAgo, 18).toISOString(),
    durationSeconds: 3600,
    exerciseId: name,
    name,
    catalogueId: null,
    primary: 'Chest',
    secondary: [],
    weightKg: 80,
    reps: 10,
  }));
const moves = (sets: StatSet[], days: number | null) => ranking(sets, days, now).map((e) => [e.name, e.move]);

describe('main exercises by period', () => {
  const sets = [
    ...done(100, 'Row'),
    ...done(50, 'Bench', 'Squat'),
    ...done(45, 'Bench', 'Squat'),
    ...done(40, 'Bench'),
    ...done(9, 'Squat'),
    ...done(8, 'Squat', 'Row'),
    ...done(7, 'Squat', 'Row', 'Bench'),
    ...done(6, 'Squat', 'Row', 'Bench', 'Curl'),
  ];

  it('says who climbed, who fell, who is new and who is back', () => {
    expect(moves(sets, 30)).toEqual([['Squat', 1], ['Row', 'Back'], ['Bench', -2], ['Curl', 'New']]);
  });

  it('has nothing to compare for all time, or without a full period before', () => {
    expect(moves(sets, null).every(([, move]) => move === null)).toBe(true);
    expect(moves(sets.slice(1), 30).every(([, move]) => move === null)).toBe(true);
    expect(moves([], 30)).toEqual([]);
  });
});
