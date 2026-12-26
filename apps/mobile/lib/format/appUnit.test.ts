import { describe, expect, it } from 'vitest';

import { parseBodyWeight } from '@/lib/domain/bodyWeight';
import { changeWords } from '@/lib/domain/measures';
import { weightLabel, shortVolumeLabel, thousandsLabel, volumeLabel } from './weight';
import { exerciseUnit, regionUnit, toggledUnits, type UnitSettings } from './weightUnit';

const kgApp: UnitSettings = { app: 'kg', lb: [], kg: [] };
const lbApp: UnitSettings = { app: 'lb', lb: [], kg: [] };

describe('the app unit and the exercises that differ from it', () => {
  it('uses the app unit unless the exercise has its own', () => {
    expect(exerciseUnit('a', kgApp)).toBe('kg');
    expect(exerciseUnit('a', lbApp)).toBe('lb');
    expect(exerciseUnit('a', { app: 'kg', lb: ['a'], kg: [] })).toBe('lb');
    expect(exerciseUnit('a', { app: 'lb', lb: [], kg: ['a'] })).toBe('kg');
  });

  it('an exercise switched to lb before there was an app unit stays lb in an lb app', () => {
    expect(exerciseUnit('a', { app: 'lb', lb: ['a'], kg: [] })).toBe('lb');
  });

  it('switches an exercise to the other unit, keeping only real exceptions', () => {
    expect(toggledUnits('a', kgApp)).toEqual({ lb: ['a'], kg: [] });
    expect(toggledUnits('a', lbApp)).toEqual({ lb: [], kg: ['a'] });
    expect(toggledUnits('a', { app: 'kg', lb: ['a', 'b'], kg: [] })).toEqual({ lb: ['b'], kg: [] });
    expect(toggledUnits('a', { app: 'lb', lb: ['a'], kg: [] })).toEqual({ lb: [], kg: ['a'] });
    expect(toggledUnits('a', { app: 'lb', lb: [], kg: ['a'] })).toEqual({ lb: [], kg: [] });
  });

  it('picks lb for the phones of the countries that weigh in pounds', () => {
    expect(['en-US', 'es-US', 'en_US', 'en-LR', 'my-MM', 'en-Latn-US'].map(regionUnit)).toEqual(['lb', 'lb', 'lb', 'lb', 'lb', 'lb']);
    expect(['fr-FR', 'en-GB', 'ar-MA', 'en', '', 'und'].map(regionUnit)).toEqual(['kg', 'kg', 'kg', 'kg', 'kg', 'kg']);
  });
});

describe('totals and body weight in the app unit', () => {
  it('writes volume in lb', () => {
    expect(volumeLabel(1000, 'lb')).toBe('2,205 lb');
    expect(volumeLabel(1000)).toBe('1,000 kg');
    expect(thousandsLabel(42000, 'lb')).toBe('42k lb'); // chart ticks: already in the unit
    expect(shortVolumeLabel(400, 'lb')).toBe('882 lb');
    expect(shortVolumeLabel(800, 'lb')).toBe('2k lb'); // 1,764 lb: past the 1,000 of the unit
    expect(shortVolumeLabel(5000, 'lb')).toBe('11k lb');
  });

  it('reads a body weight typed in lb and shows it back without drift', () => {
    const kg = parseBodyWeight('180', 'lb')!;
    expect(kg).toBeCloseTo(81.6466, 3);
    expect(weightLabel(kg, 'lb')).toBe('180 lb');
    expect(weightLabel(parseBodyWeight('180.4', 'lb')!, 'lb')).toBe('180.4 lb');
    expect(parseBodyWeight('82,5')).toBe(82.5);
    expect(weightLabel(82.5, 'kg')).toBe('82.5 kg');
  });

  it('keeps the body weight limits in kg whatever the unit', () => {
    expect(parseBodyWeight('40', 'lb')).toBeNull(); // 18 kg
    expect(parseBodyWeight('45', 'lb')).not.toBeNull(); // 20.4 kg
    expect(parseBodyWeight('900', 'lb')).toBeNull(); // 408 kg
  });

  it('says the change in the unit, to one decimal', () => {
    expect(changeWords('weight', 80, 80.907185, 'lb')).toBe('Gained 2 lb');
    expect(changeWords('weight', 80, 79.546408, 'lb')).toBe('Lost 1 lb');
    expect(changeWords('weight', 80, 81.5, 'kg')).toBe('Gained 1.5 kg');
    expect(changeWords('weight', 80, 80, 'lb')).toBe('Same weight');
  });
});
