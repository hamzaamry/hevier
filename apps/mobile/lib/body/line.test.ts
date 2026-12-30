import { describe, expect, it } from 'vitest';

import { bodyAxis } from './axis';
import { lineOf, linePaths, valueAt } from './line';

const axis = bodyAxis(['2026-11-10', '2026-11-12', '2026-11-20'], '2026-11-21');
const line = lineOf(
  [
    { day: '2026-11-10', value: 80 },
    { day: '2026-11-20', value: 90 },
  ],
  axis
);

describe('lineOf', () => {
  it('goes through the readings, then flat and dotted to today', () => {
    expect(line).toEqual([
      { x: 0, value: 80, dot: true, dotted: false },
      { x: 10, value: 90, dot: true, dotted: false },
      { x: 11, value: 90, dot: false, dotted: true },
    ]);
  });

  it('is dotted only where the gap was squeezed', () => {
    const cut = bodyAxis(['2026-01-01', '2026-01-05', '2026-11-15'], '2026-11-20');
    const across = lineOf(
      [
        { day: '2026-01-01', value: 0 },
        { day: '2026-11-20', value: 19 },
      ],
      cut
    );
    expect(across).toEqual([
      { x: 0, value: 0, dot: true, dotted: false },
      { x: 4, value: 4, dot: false, dotted: false },
      { x: 14, value: 14, dot: false, dotted: true },
      { x: 19, value: 19, dot: true, dotted: false },
    ]);
  });

  it('is empty without a reading', () => {
    expect(lineOf([], axis)).toEqual([]);
  });

  it('ends on today when today has a reading', () => {
    expect(lineOf([{ day: '2026-11-21', value: 80 }], axis)).toEqual([{ x: 11, value: 80, dot: true, dotted: false }]);
  });
});

describe('valueAt', () => {
  it('reads between two readings, on them, and after the last', () => {
    expect([0, 5, 10, 11, 50].map((x) => valueAt(line, x))).toEqual([80, 85, 90, 90, 90]);
  });

  it('has nothing before the first reading, nor without any', () => {
    expect(valueAt(line, -0.5)).toBeNull();
    expect(valueAt([], 3)).toBeNull();
  });
});

describe('linePaths', () => {
  const same = (n: number) => n;

  it('draws the solid part and the dotted part apart', () => {
    expect(linePaths(line, -5, 20, same, same)).toEqual({ solid: 'M0 80L10 90', dotted: 'M10 90L11 90' });
  });

  it('draws only what shows, with one point more each side', () => {
    const days = Array.from({ length: 1000 }, (_, i) => ({ x: i, value: 80, dot: true, dotted: false }));
    const { solid } = linePaths(days, 500, 528, same, same);
    expect(solid.startsWith('M499 80')).toBe(true);
    expect(solid.endsWith('L529 80')).toBe(true);
    expect(solid.split('L')).toHaveLength(31);
  });

  it('draws nothing without a line', () => {
    expect(linePaths([], 0, 10, same, same)).toEqual({ solid: '', dotted: '' });
  });
});
