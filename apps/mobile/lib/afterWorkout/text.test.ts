import { describe, expect, it } from 'vitest';

import type { LiftRecord } from '@/types/afterWorkout';
import { fitSize, nameLines, posterName, recordText, textWidth } from './text';

const record = (kind: LiftRecord['kind'], value: number, gain: number | null): LiftRecord => ({ exerciseId: 'e', name: 'E', kind, value, gain });

describe('poster text', () => {
  it('drops the equipment, keeps a name that is only that', () => {
    expect(posterName('Bench Press (Barbell)')).toBe('BENCH PRESS');
    expect(posterName('Row (Cable) Wide')).toBe('ROW WIDE');
    expect(posterName('(Test)')).toBe('(TEST)');
  });

  it('splits a long name evenly', () => {
    expect(nameLines('Squat (Barbell)')).toEqual(['SQUAT']);
    expect(nameLines('Iso-Lateral Low Row')).toEqual(['ISO-LATERAL', 'LOW ROW']);
    expect(nameLines('Superlongexercisename')).toEqual(['SUPERLONGEXERCISENAME']);
  });

  it('fits a line in a width', () => {
    expect(textWidth('UPPER', fitSize('UPPER', 200, 999))).toBeCloseTo(200);
    expect(fitSize('I', 200, 50)).toBe(50);
  });

  it('writes a record with what it gained', () => {
    expect(recordText(record('weight', 110, 5), false, 'kg')).toEqual({ big: '110', under: '+5 KG' });
    expect(recordText(record('weight', 40, 5), true, 'kg')).toEqual({ big: '20', under: '+2.5 KG' });
    expect(recordText(record('weight', 100, 10), false, 'lb')).toEqual({ big: '220.46', under: '+22.04 LB' });
    expect(recordText(record('weight', 110, null), false, 'kg').under).toBe('HEAVIEST WEIGHT');
    expect(recordText(record('reps', 12, 1), false, 'kg')).toEqual({ big: '12', under: '+1 REP' });
    expect(recordText(record('oneRm', 106.67, 3), false, 'kg')).toEqual({ big: '107', under: 'BEST ONE REP MAX' });
    expect(recordText(record('duration', 95, 5), false, 'kg')).toEqual({ big: '01:35', under: 'LONGEST DURATION' });
    expect(recordText(record('distance', 5.25, 0.2), false, 'kg')).toEqual({ big: '5.25', under: '+0.2 KM' });
    expect(recordText(record('distance', 5.04, 0.04), false, 'kg').under).toBe('+0.04 KM');
  });
});
