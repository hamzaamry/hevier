import { describe, expect, it } from 'vitest';
import type { RecapMonth } from '@/types/recap';
import { daysLeftLabel, goalText, hoursLabel, lastYearText, pageSummary, runText } from './text';

const now: RecapMonth = { year: 2026, month: 10, finished: false, daysLeft: 5 };
const done: RecapMonth = { ...now, finished: true, daysLeft: 0 };

describe('recap text', () => {
  it('counts the days left', () => {
    expect(daysLeftLabel(now)).toBe('5 days left');
    expect(daysLeftLabel({ ...now, daysLeft: 1 })).toBe('1 day left');
    expect(daysLeftLabel({ ...now, daysLeft: 0 })).toBe('Last day');
    expect(daysLeftLabel(done)).toBeNull();
  });

  it('words each goal', () => {
    expect(goalText({ kind: 'away', workouts: 1, records: 3 }, now, 3)).toEqual({ big: ['ONE', 'WORKOUT', 'AWAY'], under: 'from three monthly records' });
    expect(goalText({ kind: 'away', workouts: 2, records: 1 }, now, 3)).toEqual({ big: ['TWO', 'WORKOUTS', 'AWAY'], under: 'from a monthly record' });
    expect(goalText({ kind: 'last', workouts: 2, target: 13 }, now, 3)).toEqual({ big: ['TWO', 'WORKOUTS', 'AWAY'], under: 'from passing October’s 13' });
    expect(goalText({ kind: 'records', count: 1 }, now, 3)).toEqual({ big: ['ONE', 'RECORD'], under: 'this month' });
    expect(goalText({ kind: 'records', count: 2 }, done, 3)).toEqual({ big: ['TWO', 'RECORDS'], under: 'in November' });
    expect(goalText({ kind: 'count', workouts: 8 }, now, 3)).toEqual({ big: ['8', 'WORKOUTS'], under: 'this month' });
    expect(goalText({ kind: 'best' }, now, 2)).toEqual({ big: ['BEST', 'MONTH', 'EVER'], under: 'two records in one month' });
  });

  it('names last month in January', () => {
    expect(goalText({ kind: 'last', workouts: 1, target: 9 }, { ...now, year: 2027, month: 0 }, 3).under).toBe('from passing December’s 9');
  });

  it('names the years once the month is over', () => {
    expect(lastYearText({ key: 'lastYear', before: 2, now: 14 }, now)).toEqual(['workouts last November', 'this November']);
    expect(lastYearText({ key: 'lastYear', before: 1, now: 14 }, done)).toEqual(['workout in November 2025', 'in November 2026']);
  });

  it('says how long the run is', () => {
    const days = ['2026-11-08', '2026-11-09', '2026-11-10', '2026-11-11'];
    expect(runText({ key: 'run', days, ever: 'ties' })).toEqual(['Four days in a row.', 'You have never done five.']);
    expect(runText({ key: 'run', days, ever: 'beats' })).toEqual(['Four days in a row.', 'Your longest run ever.']);
    expect(runText({ key: 'run', days, ever: null })).toEqual(['Four days in a row.']);
    const twelve = Array.from({ length: 12 }, (_, i) => `2026-11-${i + 10}`);
    expect(runText({ key: 'run', days: twelve, ever: 'ties' })).toEqual(['12 days in a row.', 'You have never done 13.']);
  });

  it('shows minutes as hours', () => {
    expect(hoursLabel(888)).toBe('14:48');
    expect(hoursLabel(65)).toBe('1:05');
  });

  it('has a sentence for a screen reader', () => {
    expect(pageSummary({ key: 'part', part: 'Legs', sets: 49, last: 16 }, now)).toBe('49 leg sets. October had 16. Your most ever in a month.');
    expect(pageSummary({ key: 'title', words: ['LEG', 'MONTH'] }, now)).toBe('Your November, so far: leg month');
    expect(pageSummary({ key: 'title', words: ['NOVEMBER'] }, done)).toBe('Your November');
  });
});
