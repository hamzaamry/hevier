import { AXIS_LAST_GAP_DAYS, AXIS_MAX_GAP_DAYS } from '@/constants/body';
import { dateOfDayKey, daysBetween } from '@/lib/date';

// The Body page's time axis: places are counted in days from the first log, long empty stretches squeezed.
export interface Axis {
  days: string[]; // dayKeys with anything logged, plus today; oldest first
  xs: number[]; // their places
  cuts: [number, number][]; // the squeezed stretches, from place to place
}

const apart = (from: string, to: string) => daysBetween(dateOfDayKey(from).getTime(), dateOfDayKey(to).getTime());

export function bodyAxis(logged: string[], today: string): Axis {
  const days = [...new Set([...logged, today])].sort((a, b) => a.localeCompare(b));
  const xs = [0];
  const cuts: [number, number][] = [];
  for (let i = 1; i < days.length; i++) {
    const gap = apart(days[i - 1], days[i]);
    const from = xs[i - 1];
    const widest = i === days.length - 1 ? AXIS_LAST_GAP_DAYS : AXIS_MAX_GAP_DAYS;
    xs.push(from + Math.min(gap, widest));
    if (gap > widest) cuts.push([from, xs[i]]);
  }
  return { days, xs, cuts };
}

// The place of any day up to today, logged or not.
export function placeOf({ days, xs }: Axis, day: string): number {
  const next = days.findIndex((d) => d >= day);
  if (next < 0) return xs[xs.length - 1];
  if (days[next] === day) return xs[next];
  if (next === 0) return -Math.min(apart(day, days[0]), AXIS_MAX_GAP_DAYS);
  const share = apart(days[next - 1], day) / apart(days[next - 1], days[next]);
  return xs[next - 1] + share * (xs[next] - xs[next - 1]);
}

// The index of the place closest to x, in sorted places.
export function nearest(xs: number[], x: number): number {
  'worklet';
  let low = 0;
  let high = xs.length - 1;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (x - xs[middle] < xs[middle + 1] - x) high = middle;
    else low = middle + 1;
  }
  return low;
}
