import { describe, expect, it } from 'vitest';
import {
  changeWords,
  measureLabel,
  measureRange,
  measureUnit,
  parseMeasure,
  shownMeasure,
  signedChange,
  snapMeasure,
  stepMeasure,
  storedMeasure,
  trackedKinds,
} from './measures';

describe('units', () => {
  it('follow the app unit', () => {
    expect(measureUnit('weight', 'kg')).toBe('kg');
    expect(measureUnit('weight', 'lb')).toBe('lb');
    expect(measureUnit('waist', 'kg')).toBe('cm');
    expect(measureUnit('waist', 'lb')).toBe('in');
  });

  it('read back what was typed, in every unit', () => {
    for (const [typed, kind, unit] of [['78.4', 'weight', 'kg'], ['180.3', 'weight', 'lb'], ['85.5', 'waist', 'cm'], ['33.25', 'waist', 'in']] as const) {
      expect(shownMeasure(parseMeasure(typed, kind, unit)!, unit)).toBe(Number(typed));
    }
  });

  it('store inches in cm', () => {
    expect(storedMeasure(10, 'in')).toBe(25.4);
    expect(measureLabel(85.5, 'in')).toBe('33.66 in');
    expect(measureLabel(85.5, 'cm')).toBe('85.5 cm');
  });
});

describe('parseMeasure', () => {
  it('takes a comma and rounds to the unit', () => {
    expect(parseMeasure(' 82,46 ', 'weight', 'kg')).toBe(82.5);
  });

  it('refuses empty, odd and out-of-range values', () => {
    for (const text of ['', 'abc', '5', '900', '-80']) expect(parseMeasure(text, 'weight', 'kg'), text).toBeNull();
    expect(parseMeasure('9', 'waist', 'cm')).toBeNull();
    expect(parseMeasure('251', 'waist', 'cm')).toBeNull();
    expect(parseMeasure('3', 'waist', 'in')).toBeNull();
  });
});

describe('ruler', () => {
  it('steps by one tick without drifting', () => {
    let kg = 78.9;
    for (let i = 0; i < 11; i++) kg = stepMeasure(kg, 1, 'weight', 'kg');
    expect(kg).toBe(80);
    expect(stepMeasure(80, -1, 'weight', 'kg')).toBe(79.9);
    expect(stepMeasure(85.5, 1, 'waist', 'cm')).toBe(86);
  });

  it('goes to the next tick from a value between two', () => {
    expect(stepMeasure(33.66, 1, 'waist', 'in')).toBe(33.75);
    expect(stepMeasure(33.66, -1, 'waist', 'in')).toBe(33.5);
  });

  it('stops at values that can be saved', () => {
    for (const [kind, unit] of [['weight', 'kg'], ['weight', 'lb'], ['waist', 'cm'], ['waist', 'in']] as const) {
      const { min, max } = measureRange(kind, unit);
      expect(stepMeasure(max, 1, kind, unit)).toBe(max);
      expect(stepMeasure(min, -1, kind, unit)).toBe(min);
      expect(parseMeasure(String(max), kind, unit)).not.toBeNull();
      expect(parseMeasure(String(min), kind, unit)).not.toBeNull();
      expect(snapMeasure(1e6, kind, unit)).toBe(max);
    }
  });
});

describe('changes', () => {
  it('match the two numbers on screen', () => {
    expect(signedChange(81.6, 78.9, 'kg')).toBe('−2.7');
    expect(signedChange(35.5, 36, 'cm')).toBe('+0.5');
    expect(signedChange(101, 101, 'cm')).toBe('0');
    const [from, to] = [80, 81.3];
    expect(Number(signedChange(from, to, 'lb'))).toBeCloseTo(shownMeasure(to, 'lb') - shownMeasure(from, 'lb'), 5);
  });

  it('are said in words', () => {
    expect(changeWords('weight', 81.6, 78.9, 'kg')).toBe('Lost 2.7 kg');
    expect(changeWords('weight', 80, 81.5, 'kg')).toBe('Gained 1.5 kg');
    expect(changeWords('weight', 80, 80, 'kg')).toBe('Same weight');
    expect(changeWords('waist', 89, 85.5, 'cm')).toBe('Down 3.5 cm');
    expect(changeWords('arms', 35.5, 36, 'cm')).toBe('Up 0.5 cm');
    expect(changeWords('arms', 36, 36, 'cm')).toBe('No change');
  });
});

describe('trackedKinds', () => {
  it('always has weight, keeps the order and drops unknown names', () => {
    expect(trackedKinds([])).toEqual(['weight']);
    expect(trackedKinds(['neck', 'waist', 'tail'])).toEqual(['weight', 'waist', 'neck']);
  });
});
