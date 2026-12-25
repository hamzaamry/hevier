import { describe, expect, it } from 'vitest';

import { kgTextFromBox, perHandText, totalText, weightBoxText } from './setFormat';
import { kgPerBoxUnit, shownWeight, unitSuffix, weightColumnLabel } from './weightUnit';

describe('weight units', () => {
  it('knows how many kg one unit typed in the box is worth', () => {
    expect(kgPerBoxUnit(false, 'kg')).toBe(1);
    expect(kgPerBoxUnit(true, 'kg')).toBe(2);
    expect(kgPerBoxUnit(false, 'lb')).toBeCloseTo(0.45359237, 8);
    expect(kgPerBoxUnit(true, 'lb')).toBeCloseTo(0.90718474, 8);
  });

  it('shows a weight in the unit, with at most two decimals', () => {
    expect(shownWeight(190, false, 'lb')).toBe(418.88);
    expect(shownWeight(30, true, 'kg')).toBe(15);
    expect(shownWeight(95, false, 'kg')).toBe(95);
  });

  it('names the unit and the column', () => {
    expect(unitSuffix('kg')).toBe('kg');
    expect(unitSuffix('lb')).toBe('lb');
    expect([weightColumnLabel(false, 'kg'), weightColumnLabel(true, 'kg'), weightColumnLabel(false, 'lb'), weightColumnLabel(true, 'lb')]).toEqual([
      'KG',
      'KG/HAND',
      'LBS',
      'LBS/HAND',
    ]);
  });
});

describe('the weight box in pounds', () => {
  it.each(['420', '2.5', '135', '0.5'])('shows %s lb again after storing it in kg (no drift)', (typed) => {
    const kg = kgTextFromBox(typed, false, 'lb');
    expect(weightBoxText(kg, null, false, 'lb')).toBe(typed);
  });

  it('reads a decimal comma', () => {
    expect(weightBoxText(kgTextFromBox('12,5', false, 'lb'), null, false, 'lb')).toBe('12.5');
  });

  it('stores the total in kg when a dumbbell is typed per hand in pounds', () => {
    expect(Number(kgTextFromBox('45', true, 'lb'))).toBeCloseTo(90 * 0.45359237, 5);
    expect(weightBoxText(kgTextFromBox('45', true, 'lb'), null, true, 'lb')).toBe('45');
  });

  it('keeps half-typed text while it still gives the same kg', () => {
    const kg = kgTextFromBox('12.', false, 'lb');
    expect(weightBoxText(kg, '12.', false, 'lb')).toBe('12.');
    expect(weightBoxText(kgTextFromBox('', false, 'lb'), '', false, 'lb')).toBe('');
  });

  it('shows a set saved in kg converted, rounded to two decimals', () => {
    expect(weightBoxText('190', null, false, 'lb')).toBe('418.88');
  });

  it('leaves kg exactly as before', () => {
    expect(weightBoxText('95', null, false, 'kg')).toBe('95');
    expect(weightBoxText('95', null, false)).toBe('95');
    expect(kgTextFromBox('12.5', true, 'kg')).toBe(totalText('12.5'));
    expect(weightBoxText('25', null, true, 'kg')).toBe(perHandText('25'));
  });

  it('keeps three decimals typed in a kg box, and rounds only a value it did not type', () => {
    expect(weightBoxText('10.125', '10.125', false, 'kg')).toBe('10.125');
    expect(weightBoxText('10.125', null, false, 'kg')).toBe('10.13');
  });
});
