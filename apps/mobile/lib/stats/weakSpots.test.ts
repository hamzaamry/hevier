import { describe, expect, it } from 'vitest';
import type { StatSet } from '@/types/stats';

process.env.TZ = 'Europe/Paris';
const { effortWeights } = await import('@/lib/training/effort');
const { fullWeeks, trends } = await import('./muscles');
const { goodShade, shadeLabels, weakSentence, weakSpots } = await import('./weakSpots');

const now = new Date(2026, 10, 25, 21, 30); // a Wednesday
let id = 0;
// `n` sets for a muscle on a day, each day its own workout.
const day = (date: Date, n: number, extra: Partial<StatSet> = {}): StatSet[] =>
  Array.from({ length: n }, () => ({
    workoutId: date.toISOString(),
    title: 'Workout',
    startTime: date.toISOString(),
    durationSeconds: 3600,
    exerciseId: `${extra.primary ?? 'Chest'}`,
    name: `${extra.primary ?? 'Chest'} press ${id++ && ''}`,
    catalogueId: null,
    primary: 'Chest',
    secondary: [],
    weightKg: 80,
    reps: 10,
    ...extra,
  }));
const monday = (weeksAgo: number) => new Date(2026, 10, 23 - 7 * weeksAgo, 18);
const spots = (...sets: StatSet[][]) => {
  const all = sets.flat().sort((a, b) => Date.parse(a.startTime) - Date.parse(b.startTime));
  return weakSpots(all, effortWeights(all), now);
};

describe('full weeks', () => {
  it('are whole Mondays to Sundays before this one, across a clock change', () => {
    const weeks = fullWeeks(8, new Date(2026, 0, 1).getTime(), now);
    expect(weeks).toHaveLength(8);
    expect(weeks[0]).toEqual(new Date(2026, 8, 28));
    expect(weeks[7]).toEqual(new Date(2026, 10, 16));
    expect(weeks.every((w) => w.getDay() === 1 && w.getHours() === 0)).toBe(true);
  });

  it('leave out the week the first workout started in the middle of', () => {
    expect(fullWeeks(8, new Date(2026, 10, 4, 18).getTime(), now)).toEqual([new Date(2026, 10, 9), new Date(2026, 10, 16)]);
    expect(fullWeeks(8, new Date(2026, 10, 9, 6).getTime(), now)).toHaveLength(2);
    expect(fullWeeks(8, now.getTime(), now)).toEqual([]);
  });

  it('give each muscle its sets week by week', () => {
    const sets = [...day(monday(2), 5), ...day(monday(1), 2), ...day(monday(0), 9)];
    expect(trends(sets, effortWeights(sets), fullWeeks(2, 0, now)).get('Chest')).toEqual([5, 2]);
  });
});

describe('weak spots', () => {
  it('need two full weeks', () => {
    expect(spots()).toBeNull();
    expect(spots(day(monday(1), 4))).toBeNull();
    expect(spots(day(monday(2), 4))?.weeks).toHaveLength(2);
    expect(spots(day(monday(40), 4))?.weeks).toHaveLength(8);
  });

  it('call a week good from 4 sets, and never judge this week', () => {
    const w = spots(day(monday(2), 4), day(monday(1), 3), day(monday(1), 3, { workoutId: 'w', warmup: true }), day(monday(0), 12))!;
    const chest = w.rows.find((r) => r.muscle === 'Chest')!;
    expect(chest.sets).toEqual([4, 3.9]);
    expect(chest.good).toBe(1);
  });

  it('list the worst first, the fewest sets breaking a tie, and helpers only once trained', () => {
    const w = spots(
      day(monday(2), 4),
      day(monday(2), 2, { workoutId: 'b', primary: 'Biceps' }),
      day(monday(1), 1, { workoutId: 'c', primary: 'Forearms' })
    )!;
    const names = w.rows.map((r) => r.muscle);
    expect(names).toHaveLength(12);
    expect(names.at(-1)).toBe('Chest');
    expect(names.at(-2)).toBe('Biceps');
    expect(names.at(-3)).toBe('Forearms');
    expect(names).not.toContain('Neck');
    expect(w.weakest).toHaveLength(10);
    expect(w.weakest).not.toContain('Forearms');
  });

  it('say nothing to someone who only plays football', () => {
    const football = day(monday(3), 1, { primary: 'Cardio', name: 'Football' });
    expect(spots(football)).toBeNull();
    expect(spots(football, day(monday(1), 1))!.rows.map((r) => r.muscle)).not.toContain('Cardio');
  });

  it('say it in one sentence', () => {
    const weeks = Array.from({ length: 8 }, () => now);
    const say = (weakest: Parameters<typeof weakSentence>[0]['weakest'], good: number) => weakSentence({ weeks, rows: [], weakest, good });
    expect(say(['Hamstrings', 'Glutes', 'Calves', 'Abdominals'], 1)).toBe('Hamstrings, glutes, calves and abs got enough work in 1 week out of 8');
    expect(say(['Upper Back'], 3)).toBe('Upper back got enough work in 3 weeks out of 8');
    expect(say(['Chest', 'Lats', 'Glutes', 'Calves', 'Biceps', 'Triceps'], 2)).toBe('Six muscles got enough work in 2 weeks out of 8');
    expect(say(['Chest', 'Lats'], 0)).toBe('Chest and lats got enough work in none of the last 8 weeks');
    expect(say(['Chest'], 8)).toBe('Every main muscle got enough work in all 8 weeks');
  });

  it('shade by the share of good weeks', () => {
    expect([0, 1, 2, 3, 5, 6, 8].map((g) => goodShade(g, 8))).toEqual([0, 1, 1, 2, 2, 3, 3]);
    expect([0, 1, 2].map((g) => goodShade(g, 2))).toEqual([0, 2, 3]);
  });
});

describe('what the blues mean', () => {
  const labels = (weeks: number) => shadeLabels(weeks).map((l) => l.label);
  it('follows the number of weeks there are', () => {
    expect(labels(8)).toEqual(['1 or 2 weeks', '3 to 5', '6 or more']);
    expect(labels(2)).toEqual(['1 week', '2']);
    expect(labels(5)).toEqual(['1 week', '2 or 3', '4 or more']);
  });
});
