import { describe, expect, it } from 'vitest';
import { dayLabel, daysAgo, durationLabel, minutesLabel, timeAgo, workoutInfo } from './feed';

describe('workout card labels', () => {
  it("formats durations: '1h 9min'", () => {
    expect(durationLabel(4140)).toBe('1h 9min');
    expect(durationLabel(2700)).toBe('45min');
  });

  it('says when', () => {
    const now = new Date(2026, 9, 13, 22, 0);
    expect(timeAgo(new Date(2026, 9, 13, 19, 0).toISOString(), now)).toBe('3 hours ago');
    expect(dayLabel(new Date(2026, 9, 13, 19, 0).toISOString(), now)).toBe('Today');
    expect(dayLabel(new Date(2026, 9, 12, 19, 0).toISOString(), now)).toBe('Yesterday');
    expect(dayLabel(new Date(2026, 9, 6, 19, 0).toISOString(), now)).toBe('Oct 6');
    expect(dayLabel(new Date(2025, 9, 6, 19, 0).toISOString(), now)).toBe('Oct 6, 2025');
  });
});

describe('daysAgo', () => {
  const now = new Date(2026, 11, 28, 9, 0);
  const ago = (days: number, hour = 22) => daysAgo(new Date(2026, 11, 28 - days, hour).toISOString(), now);

  it('counts calendar days for a month, then gives the date', () => {
    expect(ago(0, 7)).toBe('Today');
    expect(ago(1)).toBe('Yesterday');
    expect(ago(8)).toBe('8 days ago');
    expect(ago(30)).toBe('30 days ago');
    expect(ago(31)).toBe('Nov 27');
  });

  it('is never negative for a workout saved with a later time', () => {
    expect(ago(-2)).toBe('Today');
  });
});

describe('minutesLabel', () => {
  it('leaves out empty hours and minutes', () => {
    expect(minutesLabel(65)).toBe('1 h 5 min');
    expect(minutesLabel(45)).toBe('45 min');
    expect(minutesLabel(120)).toBe('2 h');
  });
});

describe('workoutInfo', () => {
  const w = { durationSeconds: 4740, volumeKg: 9812, records: 2 };

  it('puts everything on one line', () => {
    expect(workoutInfo(w, 'Yesterday', 'kg')).toBe('Yesterday · 1h 19min · 9,812 kg · 2 records');
    expect(workoutInfo({ ...w, records: 1 }, 'Yesterday', 'lb')).toBe('Yesterday · 1h 19min · 21,632 lb · 1 record');
  });

  it('leaves out what a workout does not have', () => {
    expect(workoutInfo({ durationSeconds: 3600, volumeKg: 0, records: 0 }, 'Today', 'kg')).toBe('Today · 1h 0min');
    expect(workoutInfo({ durationSeconds: 0, volumeKg: 0, records: 0 }, 'Today', 'kg')).toBe('Today');
    expect(workoutInfo({ durationSeconds: 20, volumeKg: 0, records: 0 }, 'Today', 'kg')).toBe('Today');
  });
});
