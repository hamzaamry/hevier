import { RECAP_FROM_WORKOUTS } from '@/constants/recap';
import { daysInMonth } from '@/lib/date';
import type { RecapMonth } from '@/types/recap';

// A calendar month as one number, so the month before is one less, also over new year.
export function monthIndex(d: Date): number {
  return d.getFullYear() * 12 + d.getMonth();
}

// The month the recap is about: this one, or the last one until this one has enough workouts.
export function recapMonth(startTimes: string[], now: Date): RecapMonth | null {
  const current = monthIndex(now);
  const enough = (index: number) => startTimes.filter((t) => monthIndex(new Date(t)) === index).length >= RECAP_FROM_WORKOUTS;
  const index = [current, current - 1].find(enough);
  if (index === undefined) return null;
  const year = Math.floor(index / 12);
  const finished = index < current;
  return { year, month: index % 12, finished, daysLeft: finished ? 0 : daysInMonth(year, index % 12) - now.getDate() };
}
