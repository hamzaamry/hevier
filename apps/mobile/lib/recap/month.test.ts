import { describe, expect, it } from 'vitest';
import { recapMonth } from './month';

const at = (year: number, month: number, day: number, hour = 18, minute = 0) => new Date(year, month - 1, day, hour, minute).toISOString();
const days = (year: number, month: number, ...list: number[]) => list.map((d) => at(year, month, d));

describe('recapMonth', () => {
  it('is this month once it has three workouts', () => {
    expect(recapMonth(days(2026, 11, 3, 4, 6), new Date(2026, 10, 25, 21))).toEqual({ year: 2026, month: 10, finished: false, daysLeft: 5 });
    expect(recapMonth(days(2026, 11, 3, 4, 6), new Date(2026, 10, 30, 21))).toMatchObject({ finished: false, daysLeft: 0 });
  });

  it('is last month until then, also over new year', () => {
    const starts = [...days(2026, 12, 3, 9, 20), ...days(2027, 1, 1, 2)];
    expect(recapMonth(starts, new Date(2027, 0, 4))).toEqual({ year: 2026, month: 11, finished: true, daysLeft: 0 });
  });

  it('is nothing after a quiet month, or with no workouts', () => {
    expect(recapMonth(days(2026, 10, 3, 9, 20), new Date(2026, 11, 4))).toBeNull();
    expect(recapMonth(days(2026, 11, 3, 9), new Date(2026, 11, 4))).toBeNull();
    expect(recapMonth([], new Date())).toBeNull();
  });

  it('goes by local midnight', () => {
    const starts = [at(2026, 11, 30, 23, 50), at(2026, 11, 1, 0, 5), at(2026, 11, 9)];
    expect(recapMonth(starts, new Date(2026, 11, 1, 0, 10))).toMatchObject({ month: 10, finished: true });
  });
});
