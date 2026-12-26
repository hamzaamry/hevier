import { describe, expect, it } from 'vitest';
import { parseBodyWeight } from './bodyWeight';

describe('parseBodyWeight', () => {
  it('reads kg with a dot or a comma, rounded to one decimal', () => {
    expect(parseBodyWeight('82.5')).toBe(82.5);
    expect(parseBodyWeight(' 82,46 ')).toBe(82.5);
  });

  it('refuses empty, odd or out-of-range values', () => {
    expect(parseBodyWeight('')).toBeNull();
    expect(parseBodyWeight('abc')).toBeNull();
    expect(parseBodyWeight('5')).toBeNull();
    expect(parseBodyWeight('900')).toBeNull();
  });
});
