import { DATE_LOCALE } from '@/constants/time';
import { SPACE } from '@/constants/layout';
import { ICON_SIZES, PROFILE_TAB_SIZES } from '@/constants/sizes';
import { FONT_SIZES } from '@/constants/theme';
import { plural } from '@/lib/format/text';
import { homeTextWidth } from '@/lib/home/layout';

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

// Can both buttons on the photo show their words? Otherwise "Add photo" is only its icon.
export function pillsFit(labels: string[], room: number, fontScale: number): boolean {
  const words = homeTextWidth(labels.join(''), FONT_SIZES.body) * Math.min(fontScale, PROFILE_TAB_SIZES.pillMaxFont);
  // Two pills and the gap between them, plus the gaps after each icon and before the detail.
  return words + 2 * (ICON_SIZES.lg + SPACE.md + SPACE.lg) + 4 * SPACE.sm <= room;
}

// Square like the photo the picker cuts, but never more than half the screen.
export function photoHeight(width: number, height: number): number {
  return Math.min(width, height / 2);
}
