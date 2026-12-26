import { CM_PER_INCH, MEASURE_KINDS, MEASURE_SCALES, TAPE_RANGE, WEIGHT_RANGE } from '@/constants/body';
import { KG_PER_LB } from '@/constants/weight';
import { parseNumber } from '@/lib/format/setFormat';
import type { WeightUnit } from '@/lib/format/weightUnit';
import type { MeasureKind, MeasureUnit } from '@/types/body';

// Weight is saved in kg and lengths in cm; only labels and boxes convert.

const PER_UNIT: Record<MeasureUnit, number> = { kg: 1, lb: KG_PER_LB, cm: 1, in: CM_PER_INCH };

function roundTo(n: number, decimals: number): number {
  return Number(n.toFixed(decimals));
}

export function measureUnit(kind: MeasureKind, appUnit: WeightUnit): MeasureUnit {
  if (kind === 'weight') return appUnit;
  return appUnit === 'lb' ? 'in' : 'cm';
}

export function shownMeasure(stored: number, unit: MeasureUnit): number {
  return roundTo(stored / PER_UNIT[unit], MEASURE_SCALES[unit].decimals);
}

// 6 decimals so 33.25 in reads back as 33.25.
export function storedMeasure(shown: number, unit: MeasureUnit): number {
  return roundTo(shown * PER_UNIT[unit], 6);
}

// "78.9 kg"
export function measureLabel(stored: number, unit: MeasureUnit): string {
  return `${shownMeasure(stored, unit)} ${unit}`;
}

// The smallest and largest value a kind can have, in the unit.
export function measureRange(kind: MeasureKind, unit: MeasureUnit): { min: number; max: number } {
  const { min, max } = kind === 'weight' ? WEIGHT_RANGE : TAPE_RANGE;
  const { step } = MEASURE_SCALES[unit];
  return { min: snapped(Math.ceil(min / PER_UNIT[unit] / step), unit), max: snapped(Math.floor(max / PER_UNIT[unit] / step), unit) };
}

// A typed value ("82,5" too) in kg / cm; null when empty or out of range.
export function parseMeasure(text: string, kind: MeasureKind, unit: MeasureUnit): number | null {
  const n = parseNumber(text);
  if (n === null) return null;
  const shown = roundTo(n, MEASURE_SCALES[unit].decimals);
  const { min, max } = measureRange(kind, unit);
  return shown < min || shown > max ? null : storedMeasure(shown, unit);
}

function snapped(ticks: number, unit: MeasureUnit): number {
  return roundTo(ticks * MEASURE_SCALES[unit].step, MEASURE_SCALES[unit].decimals);
}

// The ruler tick closest to `shown`, inside the kind's range.
export function snapMeasure(shown: number, kind: MeasureKind, unit: MeasureUnit): number {
  const { min, max } = measureRange(kind, unit);
  return Math.min(max, Math.max(min, snapped(Math.round(shown / MEASURE_SCALES[unit].step), unit)));
}

// The next tick up or down: 33.66 in goes to 33.75, then 34.
export function stepMeasure(shown: number, direction: 1 | -1, kind: MeasureKind, unit: MeasureUnit): number {
  const ticks = shown / MEASURE_SCALES[unit].step;
  const slack = 1e-6;
  const next = direction > 0 ? Math.floor(ticks + slack) + 1 : Math.ceil(ticks - slack) - 1;
  return snapMeasure(snapped(next, unit), kind, unit);
}

// "+0.5", "−2.7", "0"
export function signedChange(from: number, to: number, unit: MeasureUnit): string {
  const change = roundTo(shownMeasure(to, unit) - shownMeasure(from, unit), MEASURE_SCALES[unit].decimals);
  return signed(change);
}

export function signed(n: number): string {
  if (n === 0) return '0';
  return n > 0 ? `+${n}` : `−${Math.abs(n)}`;
}

// "Lost 2.7 kg", "Down 3.5 cm", "No change"
export function changeWords(kind: MeasureKind, from: number, to: number, unit: MeasureUnit): string {
  const change = roundTo(shownMeasure(to, unit) - shownMeasure(from, unit), MEASURE_SCALES[unit].decimals);
  if (change === 0) return kind === 'weight' ? 'Same weight' : 'No change';
  const [up, down] = kind === 'weight' ? ['Gained', 'Lost'] : ['Up', 'Down'];
  return `${change > 0 ? up : down} ${Math.abs(change)} ${unit}`;
}

// Weight first, then the chosen ones in the app's order; anything unknown is dropped.
export function trackedKinds(chosen: readonly string[]): MeasureKind[] {
  return MEASURE_KINDS.filter((kind) => kind === 'weight' || chosen.includes(kind));
}
