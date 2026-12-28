import { DATE_LOCALE } from '@/constants/time';
import { plural } from '@/lib/format/text';

// "Hamza Amri" -> "HA", "teacup" -> "T"
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const ends = words.length > 1 ? [words[0], words[words.length - 1]] : words;
  return ends.map((word) => ([...word][0] ?? '').toUpperCase()).join('');
}

// "189 workouts · 178 hours · 25 weeks in a row", without what isn't there yet.
export function profileLine(workouts: number, hours: number, streak: number): string {
  const count = (n: number, word: string) => `${n.toLocaleString(DATE_LOCALE)} ${plural(n, word)}`;
  const parts: string[] = [];
  if (workouts > 0) parts.push(count(workouts, 'workout'));
  if (hours > 0) parts.push(count(hours, 'hour'));
  if (streak > 1) parts.push(`${count(streak, 'week')} in a row`);
  return parts.join(' · ');
}

// Square like the photo the picker cuts, but never more than half the screen.
export function photoHeight(width: number, height: number): number {
  return Math.min(width, height / 2);
}
