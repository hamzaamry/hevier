import { describe, expect, it } from 'vitest';

import { bodyAxis, nearest, placeOf } from './axis';

process.env.TZ = 'Europe/Paris'; // has clock changes

describe('bodyAxis', () => {
  it('keeps true distances up to ten days', () => {
    expect(bodyAxis(['2026-11-10', '2026-11-20'], '2026-11-21')).toEqual({ days: ['2026-11-10', '2026-11-20', '2026-11-21'], xs: [0, 10, 11], cuts: [] });
  });

  it('squeezes a longer gap to ten days', () => {
    const axis = bodyAxis(['2026-01-01', '2026-11-20'], '2026-11-21');
    expect(axis.xs).toEqual([0, 10, 11]);
    expect(axis.cuts).toEqual([[0, 10]]);
  });

  it('keeps the last log in sight of today, logged or not', () => {
    expect(bodyAxis(['2026-01-01', '2026-10-20'], '2026-11-21')).toEqual({ days: ['2026-01-01', '2026-10-20', '2026-11-21'], xs: [0, 10, 16], cuts: [[0, 10], [10, 16]] });
    expect(bodyAxis(['2026-10-20', '2026-11-21'], '2026-11-21').xs).toEqual([0, 6]);
  });

  it('sorts, and counts a day once', () => {
    expect(bodyAxis(['2026-11-20', '2026-11-18', '2026-11-20', '2026-11-21'], '2026-11-21').days).toEqual(['2026-11-18', '2026-11-20', '2026-11-21']);
  });

  it('is only today when nothing was logged', () => {
    expect(bodyAxis([], '2026-11-21')).toEqual({ days: ['2026-11-21'], xs: [0], cuts: [] });
  });

  it('counts calendar days across a clock change', () => {
    expect(bodyAxis(['2026-10-24', '2026-10-26'], '2026-10-27').xs).toEqual([0, 2, 3]);
    expect(bodyAxis(['2026-03-28', '2026-03-30'], '2026-03-31').xs).toEqual([0, 2, 3]);
  });
});

describe('placeOf', () => {
  const axis = bodyAxis(['2026-01-01', '2026-02-10', '2026-02-15'], '2026-02-16');

  it('finds a logged day', () => {
    expect(placeOf(axis, '2026-02-15')).toBe(15);
  });

  it('puts a day inside a squeezed gap in proportion', () => {
    expect(placeOf(axis, '2026-01-21')).toBe(5);
  });

  it('puts a day before the first one to its left, no further than a squeezed gap', () => {
    expect(placeOf(axis, '2025-12-29')).toBe(-3);
    expect(placeOf(axis, '2020-01-01')).toBe(-10);
  });
});

describe('nearest', () => {
  it('gives the closest place, the later one on a tie', () => {
    const xs = [0, 4, 10];
    expect([-5, 0, 1.9, 2, 6.9, 7, 99].map((x) => nearest(xs, x))).toEqual([0, 0, 0, 1, 1, 2, 2]);
  });
});
