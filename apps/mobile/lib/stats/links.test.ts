import { describe, expect, it } from 'vitest';
import { effortWeights } from '@/lib/training/effort';
import { statsLinks } from './links';
import type { StatSet } from '@/types/stats';

const now = new Date(2026, 10, 25, 21); // a Wednesday
let id = 0;
const day = (date: Date, count: number, over: Partial<StatSet> = {}): StatSet[] => {
  id++;
  return Array.from({ length: count }, () => ({
    workoutId: `w${id}`, title: 'Upper', startTime: date.toISOString(), durationSeconds: 3600,
    exerciseId: over.name ?? 'Bench', name: 'Bench', catalogueId: null, primary: 'Chest' as const, secondary: [],
    weightKg: 80, reps: 10, ...over,
  }));
};
const at = (month: number, d: number) => new Date(2026, month, d, 18);
const text = (...sets: StatSet[][]) => {
  const all = sets.flat();
  return statsLinks(all, effortWeights(all), now).text;
};

describe('what each Statistics link says', () => {
  it('gives its page’s result', () => {
    const row = { name: 'Row', primary: 'Lats' as const };
    const t = text(day(at(8, 1), 6), day(at(9, 10), 5), day(at(10, 3), 5, row), day(at(10, 10), 10), day(at(10, 24), 10, row));
    expect(t).toEqual({
      sets: 'Lats 15, chest 10',
      distribution: 'Lats up 4 sets a week',
      weakSpots: '9 muscles with no good week out of 8',
      exercises: 'Bench, in 3 workouts',
      monthly: '3 workouts, 2 up on October',
    });
  });

  it('says what each page is for without enough data', () => {
    expect(text()).toEqual({
      sets: 'How many sets each muscle got',
      distribution: 'Which muscles go up and down',
      weakSpots: 'Which muscles get too little work',
      exercises: 'What you do most often',
      monthly: 'Your lifts, month by month',
    });
    const t = text(day(at(10, 24), 3));
    expect(t.distribution).toBe('Which muscles go up and down');
    expect(t.weakSpots).toBe('Which muscles get too little work');
    expect(t.monthly).toBe('1 workout this month');
  });

  it('is fine with only football', () => {
    const t = text(day(at(8, 1), 1, { primary: 'Cardio', name: 'Football' }), day(at(10, 1), 1, { primary: 'Cardio', name: 'Football' }));
    expect(t.sets).toBe('How many sets each muscle got');
    expect(t.distribution).toBe('Which muscles go up and down');
    expect(t.exercises).toBe('Football, in 2 workouts');
    expect(t.monthly).toBe('1 workout, 1 up on October');
  });

  it('counts a slower month against the same days', () => {
    const t = text(day(at(8, 1), 1), day(at(9, 1), 1), day(at(9, 2), 1), day(at(9, 30), 1), day(at(10, 1), 1));
    expect(t.monthly).toBe('1 workout, 1 down on October');
  });
});
