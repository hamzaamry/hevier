import { BODY_WEIGHT_LIMITS, KG_PER_LB } from '@/constants/weight';
import { parseNumber } from '@/lib/format/setFormat';
import type { WeightUnit } from '@/lib/format/weightUnit';

// A typed body weight ("82,5" too) in kg, or null when empty or outside BODY_WEIGHT_LIMITS.
// From lb it keeps 6 decimals so 180 lb reads back as 180.
export function parseBodyWeight(text: string, unit: WeightUnit = 'kg'): number | null {
  const n = parseNumber(text);
  if (n === null) return null;
  const kg = unit === 'lb' ? Number((n * KG_PER_LB).toFixed(6)) : Math.round(n * 10) / 10;
  if (kg < BODY_WEIGHT_LIMITS.minKg || kg > BODY_WEIGHT_LIMITS.maxKg) return null;
  return kg;
}
