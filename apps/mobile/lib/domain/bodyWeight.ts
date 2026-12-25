import { BODY_WEIGHT_LIMITS, KG_PER_LB } from '@/constants/weight';
import { parseNumber } from '@/lib/format/setFormat';
import { kgIn, type WeightUnit } from '@/lib/format/weightUnit';
import type { BodyWeightChange, BodyWeightEntry } from '@/types/bodyWeight';

// A typed body weight ("82,5" too) in kg, or null when empty or outside BODY_WEIGHT_LIMITS.
// From lb it keeps 6 decimals so 180 lb reads back as 180.
export function parseBodyWeight(text: string, unit: WeightUnit = 'kg'): number | null {
  const n = parseNumber(text);
  if (n === null) return null;
  const kg = unit === 'lb' ? Number((n * KG_PER_LB).toFixed(6)) : Math.round(n * 10) / 10;
  if (kg < BODY_WEIGHT_LIMITS.minKg || kg > BODY_WEIGHT_LIMITS.maxKg) return null;
  return kg;
}

// Last minus first of `entries` (oldest first); null with fewer than two.
export function bodyWeightChange(entries: BodyWeightEntry[]): BodyWeightChange | null {
  if (entries.length < 2) return null;
  const first = entries[0];
  const last = entries[entries.length - 1];
  return { deltaKg: Number((last.weightKg - first.weightKg).toFixed(6)), since: first.loggedAt };
}

// "Gained 1.5 kg", "Lost 2 lb", "Same weight" (the date is added by the page).
export function changeLabel(deltaKg: number, unit: WeightUnit = 'kg'): string {
  const n = Math.round(kgIn(Math.abs(deltaKg), unit) * 10) / 10;
  if (n === 0) return 'Same weight';
  return `${deltaKg > 0 ? 'Gained' : 'Lost'} ${n} ${unit}`;
}
