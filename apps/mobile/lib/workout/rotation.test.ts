import { describe, expect, it } from 'vitest';
import { nextInCycle } from './rotation';

describe('training cycle', () => {
  it('picks the routine after the last one done, wrapping around', () => {
    const cycle = [
      { id: 'ua', name: 'UPPER A' },
      { id: 'la', name: 'LOWER A' },
    ];
    expect(nextInCycle(cycle, null)).toBe(0);
    expect(nextInCycle(cycle, { title: 'UPPER A', routineId: null })).toBe(1);
    expect(nextInCycle(cycle, { title: 'LOWER A', routineId: null })).toBe(0);
  });
});
