import { KG_PER_THOUSAND, SHORT_VOLUME_FROM_KG } from '@/constants/weight';
import { kgIn, type WeightUnit } from '@/lib/format/weightUnit';

// Chart labels take an amount already in the unit: "2,205 lb", "19k kg", "800 kg".
export function amountLabel(n: number, unit: WeightUnit = 'kg'): string {
  return `${Math.round(n).toLocaleString('en-US')} ${unit}`;
}

export function thousandsLabel(n: number, unit: WeightUnit = 'kg'): string {
  return `${Math.round(n / KG_PER_THOUSAND)}k ${unit}`;
}

export function shortAmountLabel(n: number, unit: WeightUnit = 'kg'): string {
  return Math.abs(n) >= SHORT_VOLUME_FROM_KG ? thousandsLabel(n, unit) : amountLabel(n, unit);
}

// A volume saved in kg, in the unit: "1,000 kg", "2,205 lb".
export function volumeLabel(kg: number, unit: WeightUnit = 'kg'): string {
  return amountLabel(kgIn(kg, unit), unit);
}

// "19k kg" from SHORT_VOLUME_FROM_KG up (of the unit), else "800 kg".
export function shortVolumeLabel(kg: number, unit: WeightUnit = 'kg'): string {
  return shortAmountLabel(kgIn(kg, unit), unit);
}

// A weight saved in kg, in the unit: "82.5 kg", "180 lb"
export function weightLabel(kg: number, unit: WeightUnit): string {
  return `${round2(kgIn(kg, unit))} ${unit}`;
}

// "106.67", "2.5", "100": at most two decimals, no trailing zeros.
export function round2(n: number): string {
  return String(Number(n.toFixed(2)));
}
