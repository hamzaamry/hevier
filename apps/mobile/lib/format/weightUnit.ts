import { KG_PER_LB } from '@/constants/weight';

// Sets are saved in kg; only the box and labels convert.
export type WeightUnit = 'kg' | 'lb';

// kg per unit typed in the box.
export function kgPerBoxUnit(perHand: boolean, unit: WeightUnit): number {
  return (perHand ? 2 : 1) * (unit === 'lb' ? KG_PER_LB : 1);
}

export function shownWeight(kg: number, perHand: boolean, unit: WeightUnit): number {
  return Math.round((kg / kgPerBoxUnit(perHand, unit)) * 100) / 100;
}

export function unitSuffix(unit: WeightUnit): string {
  return unit;
}

export function weightColumnLabel(perHand: boolean, unit: WeightUnit): string {
  const label = unit === 'lb' ? 'LBS' : 'KG';
  return perHand ? `${label}/HAND` : label;
}

// A kg amount in the unit (no rounding).
export function kgIn(kg: number, unit: WeightUnit): number {
  return unit === 'lb' ? kg / KG_PER_LB : kg;
}

// The app's unit, and the exercises switched away from it (an lb exercise stays lb in an lb app).
export type UnitSettings = { app: WeightUnit; lb: string[]; kg: string[] };

export function exerciseUnit(exerciseId: string, s: UnitSettings): WeightUnit {
  if (s.lb.includes(exerciseId)) return 'lb';
  if (s.kg.includes(exerciseId)) return 'kg';
  return s.app;
}

// The exception lists after switching an exercise to the other unit.
export function toggledUnits(exerciseId: string, s: UnitSettings): Pick<UnitSettings, 'lb' | 'kg'> {
  const next: WeightUnit = exerciseUnit(exerciseId, s) === 'kg' ? 'lb' : 'kg';
  const lb = s.lb.filter((id) => id !== exerciseId);
  const kg = s.kg.filter((id) => id !== exerciseId);
  if (next !== s.app) (next === 'lb' ? lb : kg).push(exerciseId);
  return { lb, kg };
}

const LB_REGIONS = ['US', 'LR', 'MM'];

// The unit a new install starts with, from the phone's locale ("en-US" -> lb).
export function regionUnit(locale: string): WeightUnit {
  const region = locale.split(/[-_]/).slice(1).find((part) => /^[A-Z]{2}$/.test(part));
  return region && LB_REGIONS.includes(region) ? 'lb' : 'kg';
}
