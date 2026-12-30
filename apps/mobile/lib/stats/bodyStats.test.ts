import { describe, expect, it } from 'vitest';
import type { MeasureEntry } from '@/types/body';
import { changeRow, entryNear, periodStats, timeApart, trainingBetween } from './bodyStats';

const at = (month: number, day: number, hour = 9) => new Date(2026, month - 1, day, hour).toISOString();
const entry = (month: number, day: number, value: number): MeasureEntry => ({ id: `${month}-${day}`, loggedAt: at(month, day), value });

describe('table rows', () => {
  it('show both values and the change', () => {
    expect(changeRow('weight', 81.6, 78.9, 'kg')).toEqual({ kind: 'weight', label: 'Weight', unit: 'kg', first: '81.6', now: '78.9', change: '−2.7' });
    expect(changeRow('waist', 85, null, 'cm')).toMatchObject({ first: '85', now: '-', change: '-' });
  });
});

describe('periodStats', () => {
  it('gives the pace, the lowest and the highest', () => {
    expect(periodStats([entry(10, 29, 79), entry(10, 15, 78.4), entry(10, 1, 81)], 'kg')).toEqual({ perWeek: '−0.5 kg', lowest: '78.4 kg', highest: '81 kg' });
  });

  it('has no pace for values a few days or hours apart', () => {
    expect(periodStats([entry(12, 26, 225.425), entry(10, 26, 231.14)], 'in')?.perWeek).toBe('−0.26 in');
    expect(periodStats([entry(10, 4, 79), entry(10, 1, 81)], 'kg')?.perWeek).toBe('-');
    expect(periodStats([entry(10, 1, 79), entry(10, 1, 81)], 'kg')?.perWeek).toBe('-');
    expect(periodStats([entry(10, 1, 79)], 'kg')).toBeNull();
  });
});

describe('entries by day', () => {
  const entries = [entry(12, 20, 78), entry(12, 10, 79), entry(11, 1, 80)];

  it('entryNear takes the closest within the limit', () => {
    expect(entryNear(entries, '2026-12-13', 7)?.value).toBe(79);
    expect(entryNear(entries, '2026-12-10')?.value).toBe(79);
    expect(entryNear(entries, '2026-12-11')).toBeNull();
    expect(entryNear(entries, '2026-11-20', 7)).toBeNull();
  });
});

describe('between two dates', () => {
  it('timeApart picks days, weeks or months', () => {
    expect(timeApart(at(10, 3), at(10, 3, 20))).toBe('Same day');
    expect(timeApart(at(10, 3), at(10, 4))).toBe('1 day');
    expect(timeApart(at(10, 3), at(11, 28))).toBe('8 weeks');
    expect(timeApart(at(1, 1), at(6, 1))).toBe('5 months');
  });

  it('trainingBetween adds up the workouts inside', () => {
    const session = (month: number, volumeKg: number) => ({ startTime: at(month, 5), durationSeconds: 3600, volumeKg, reps: 0 });
    expect(trainingBetween([session(9, 1), session(10, 100), session(11, 200)], at(10, 1), at(11, 28))).toEqual({ workouts: 2, durationSeconds: 7200, volumeKg: 300 });
  });
});
