import { describe, expect, it } from 'vitest';

import { fitScale, follow, marksOf, printed, tapeStart } from './tape';

const readings = [
  { day: '2026-11-07', value: 89 },
  { day: '2026-11-16', value: 88 },
  { day: '2026-11-29', value: 85.5 },
];

describe('tapeStart', () => {
  it('is the first reading of the period', () => {
    expect(tapeStart(readings, null, '2026-11-30')).toEqual(readings[0]);
    expect(tapeStart(readings, 15, '2026-11-30')).toEqual(readings[1]);
  });

  it('is nothing when the period has no reading', () => {
    expect(tapeStart(readings.slice(0, 1), 15, '2026-11-30')).toBeNull();
    expect(tapeStart([], null, '2026-11-30')).toBeNull();
  });
});

describe('fitScale', () => {
  const room = { left: 150, right: 112 };

  it('stays at its normal size while every change fits', () => {
    expect(fitScale([], room, 30, 9)).toBe(30);
    expect(fitScale([-3.5, 1, 0], room, 30, 9)).toBe(30);
  });

  it('shrinks until the biggest change fits its side', () => {
    expect(fitScale([11.2, -3.5], room, 30, 9)).toBeCloseTo(10);
    expect(fitScale([-15, 1], room, 30, 9)).toBeCloseTo(10);
  });

  it('never gets too small to read', () => {
    expect(fitScale([-60], room, 30, 9)).toBe(9);
  });
});

describe('follow', () => {
  it('leaves the page alone while the end shows', () => {
    expect([64, 200, 326].map((end) => follow(end, 64, 326))).toEqual([0, 0, 0]);
  });

  it('slides it just enough otherwise', () => {
    expect(follow(400, 64, 326)).toBe(-74);
    expect(follow(-10, 64, 326)).toBe(74);
  });
});

describe('marksOf', () => {
  it('prints every unit with room, and all the small marks', () => {
    const { numbers, majors, halves, minors } = marksOf(84, 86, 30, 10);
    expect(numbers).toEqual([84, 85, 86]);
    expect(majors).toEqual([84, 85, 86]);
    expect(halves).toEqual([84.5, 85.5]);
    expect(minors).toHaveLength(16);
  });

  it('prints every fifth when tight, without the small marks', () => {
    const { numbers, majors, halves, minors } = marksOf(80, 90, 10, 10);
    expect(numbers).toEqual([80, 85, 90]);
    expect(majors).toHaveLength(11);
    expect(halves).toEqual([]);
    expect(minors).toEqual([]);
  });

  it('has quarters for inches', () => {
    expect(marksOf(33, 34, 76, 4)).toEqual({ numbers: [33, 34], majors: [33, 34], halves: [33.5], minors: [33.25, 33.75] });
  });

  it('never goes under zero', () => {
    expect(marksOf(-3, 1, 30, 10).numbers).toEqual([0, 1]);
  });
});

describe('printed', () => {
  it('draws from the first place shown, a mark and a number at each', () => {
    const path = printed(84, 85, 30, 10);
    expect(path.startsWith('M-0.9 0h1.8v20h-1.8z')).toBe(true);
    expect(path).toContain('M29.1 0h1.8v20h-1.8z');
    expect(path).toContain('M3 37m'); // 84, just right of its mark
  });

  it('is empty with nothing to print', () => {
    expect(printed(5, 4, 30, 10)).toBe('');
  });
});
