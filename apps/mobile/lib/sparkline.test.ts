import { describe, expect, it } from 'vitest';
import { sparkline } from './sparkline';

describe('sparkline', () => {
  it('needs two values', () => {
    expect(sparkline([80], 100, 50, 5)).toBeNull();
  });

  it('puts the highest at the top and the last at the right', () => {
    expect(sparkline([84, 81], 100, 50, 5)).toEqual({
      line: 'M5 5C50 5 50 45 95 45',
      area: 'M5 5C50 5 50 45 95 45L95 50L5 50Z',
      last: [95, 45],
    });
  });

  it('draws equal values through the middle', () => {
    expect(sparkline([80, 80, 80], 100, 50, 5)?.last).toEqual([95, 25]);
  });
});
