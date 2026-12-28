import { LAYOUT } from '@/constants/layout';
import { ROUTINE_CARD_SIZES } from '@/constants/sizes';
import { daysAgo, minutesLabel } from '@/lib/format/feed';
import { plural } from '@/lib/format/text';
import type { RoutineHistory, RoutineSummary } from '@/types/routine';

// The line under a routine's exercises: "8 days ago", "1 h 5 min", "18 sets", without what isn't known.
export function infoParts(routine: RoutineSummary, history: RoutineHistory | undefined, now: Date): string[] {
  const parts: string[] = [];
  if (history) parts.push(daysAgo(history.lastDone, now));
  if (history?.minutes) parts.push(minutesLabel(history.minutes));
  if (routine.sets > 0) parts.push(`${routine.sets} ${plural(routine.sets, 'set')}`);
  return parts;
}

// How many exercise pictures fit beside Start; when some don't, the last place says how many more.
export function picturesFor(count: number, cardWidth: number): { shown: number; more: number } {
  const { picture, pictureStep, startWidth, startGap } = ROUTINE_CARD_SIZES;
  const room = cardWidth - 2 * LAYOUT.cardPadding - startWidth - startGap;
  const places = Math.max(1, Math.floor((room - picture) / pictureStep) + 1);
  return count <= places ? { shown: count, more: 0 } : { shown: places - 1, more: count - places + 1 };
}
