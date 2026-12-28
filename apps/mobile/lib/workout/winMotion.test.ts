import { describe, expect, it } from 'vitest';

import { digitOffset, HEAVIEST_TIMES, liftedAt, pushedTo, strikePlan, strikeValue, wheelAt, wheelsFor } from './winMotion';

// The number the wheels spell, once they stand still.
function read(value: number, decimals: number, digits: number) {
  const text = Array.from({ length: digits }, (_, i) => wheelAt(value, digits - 1 - i, decimals)).map((w) => (w.leading ? '' : String(w.at)));
  if (decimals) text.splice(-decimals, 0, '.');
  return text.join('');
}

describe('the number wheels', () => {
  it('spell the number, without leading zeros', () => {
    expect(wheelsFor({ from: 97.5, to: 102.25 })).toEqual({ decimals: 2, digits: 5 });
    expect(read(97.5, 2, 5)).toBe('97.50');
    expect(read(102.25, 2, 5)).toBe('102.25');
    expect(read(8, 0, 2)).toBe('8');
    expect(read(0.5, 1, 2)).toBe('0.5');
    // 82.1 * 10 is 820.9999… in floating point.
    expect(read(82.1, 1, 3)).toBe('82.1');
  });

  it('a wheel turns only while the ones after it go from 9 to 0', () => {
    expect(wheelAt(9.5, 0, 0).at).toBe(9.5);
    expect(wheelAt(9.5, 1, 0).at).toBe(0.5);
    expect(wheelAt(8.5, 1, 0).at).toBe(0);
  });

  it('9 to 0 is one step', () => {
    expect(digitOffset(9.75, 0)).toBeCloseTo(-0.25);
    expect(digitOffset(9.75, 9)).toBeCloseTo(0.75);
  });
});

describe('the strike', () => {
  it('one rep: starts at last time, ends at the new number, in under a second', () => {
    const plan = strikePlan({ field: 'reps', from: 8, to: 9 });
    expect(strikeValue(plan, 0)).toBe(8);
    expect(strikeValue(plan, plan.hits[0].at - 1)).toBe(8);
    expect(strikeValue(plan, plan.settleAt)).toBe(9);
    expect(plan.endAt).toBeLessThan(1000);
  });

  it('many reps: four hits, the last takes the rest', () => {
    const plan = strikePlan({ field: 'reps', from: 8, to: 20 });
    expect(plan.hits.map((h) => h.to)).toEqual([9, 10, 11, 20]);
    expect(strikeValue(plan, plan.hits[2].at - 1)).toBe(10);
    expect(strikeValue(plan, plan.endAt)).toBe(20);
  });

  it('more weight: one hit', () => {
    expect(strikePlan({ field: 'weight', from: 80, to: 82.5 }).hits).toHaveLength(1);
  });
});

describe('heavier than ever', () => {
  it('leaves the row, passes the old best and falls back in', () => {
    expect([0, 300, HEAVIEST_TIMES.dropAt, HEAVIEST_TIMES.endAt].map(liftedAt)).toEqual([0, 1, 1, 0]);
    expect(pushedTo(80, 82.5, HEAVIEST_TIMES.pushAt)).toBe(80);
    expect(pushedTo(80, 82.5, HEAVIEST_TIMES.landAt)).toBe(82.5);
  });
});
