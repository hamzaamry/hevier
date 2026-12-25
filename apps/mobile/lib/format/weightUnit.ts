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
