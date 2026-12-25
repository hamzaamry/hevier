import { amountLabel, volumeLabel } from '@/lib/format/weight';
import type { RoutineMetric, RoutineSession } from '@/types/routine';
import { kgIn, shownWeight, type WeightUnit } from '@/lib/format/weightUnit';

// The routine page's chart: what each metric plots, its headline and its axis ticks.

// The plotted value: minutes for duration, so the grid lands on whole minutes.
export function metricValue(s: RoutineSession, metric: RoutineMetric, unit: WeightUnit = 'kg'): number {
  if (metric === 'volume') return kgIn(s.volumeKg, unit);
  if (metric === 'reps') return s.reps;
  return s.durationSeconds / 60;
}

// Over the chart: "8,025 kg", "96 reps", "1h 12min".
export function headline(s: RoutineSession, metric: RoutineMetric, unit: WeightUnit = 'kg'): string {
  if (metric === 'volume') return volumeLabel(s.volumeKg, unit);
  if (metric === 'reps') return `${s.reps} reps`;
  const minutes = Math.round(s.durationSeconds / 60);
  return minutes >= 60 ? `${Math.floor(minutes / 60)}h ${minutes % 60}min` : `${minutes}min`;
}

// The axis: "5,000 kg", "80 reps", "60 min" (volume already in the unit).
export function tick(v: number, metric: RoutineMetric, unit: WeightUnit = 'kg'): string {
  if (metric === 'volume') return amountLabel(v, unit);
  if (metric === 'reps') return `${Math.round(v)} reps`;
  return `${Math.round(v)} min`;
}

// A planned set's number, or "-" when left empty.
export function plannedNumber(v: number | null): string {
  return v === null ? '-' : String(v);
}

// A planned weight as the exercise's set table shows it (per hand, kg or lb).
export function plannedWeight(kg: number | null, perHand: boolean, unit: WeightUnit): string {
  return plannedNumber(kg === null ? null : shownWeight(kg, perHand, unit));
}
