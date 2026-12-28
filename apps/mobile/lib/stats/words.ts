import { RADAR_MUSCLE_LABELS } from '@/constants/labels';
import { SECONDS_PER_HOUR, SECONDS_PER_MINUTE } from '@/constants/time';
import { CARDIO_WEEKS_LOOKBACK, WEAK_SPOTS, WEEKLY_CARDIO_TARGET_MIN } from '@/constants/training';
import { plural, sentenceList } from '@/lib/format/text';
import { isMuscle, round1 } from '@/lib/stats/muscles';
import type { MuscleGroup } from '@/types/muscles';
import type { Conditioning, RecoveryState } from '@/types/stats';

// The sentences of the Statistics pages.

export const shortMuscle = (m: MuscleGroup): string => (RADAR_MUSCLE_LABELS as Partial<Record<MuscleGroup, string>>)[m] ?? m;

export const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export const setsLabel = (n: number) => `${n} ${plural(n, 'set')}`;

// "Chest needs", "Quads and lats need", "5 muscles need"
function subject(muscles: MuscleGroup[], most: number, one: string, many: string): string {
  if (muscles.length > most) return `${muscles.length} muscles ${many}`;
  const names = muscles.map((m) => shortMuscle(m).toLowerCase());
  return `${capital(sentenceList(names))} ${names.length === 1 && !names[0].endsWith('s') ? one : many}`;
}

export function leadSentence(hard: Map<MuscleGroup, number>): string {
  const muscles = [...hard].filter(([m]) => isMuscle(m)).map(([m, n]) => [m, round1(n)] as const);
  const top = Math.max(0, ...muscles.map(([, n]) => n));
  if (top === 0) return 'No sets in the last 7 days';
  return `${subject(muscles.filter(([, n]) => n === top).map(([m]) => m), 2, 'leads', 'lead')} with ${setsLabel(top)}`;
}

export function restSentence(states: Map<MuscleGroup, RecoveryState>): string {
  const at = (state: RecoveryState) => [...states].filter(([m, s]) => s === state && isMuscle(m)).map(([m]) => m);
  const tired = at('fatigued');
  if (tired.length) return `${subject(tired, WEAK_SPOTS.maxNames, 'needs', 'need')} rest`;
  const partly = at('recovering');
  if (partly.length) return `${subject(partly, WEAK_SPOTS.maxNames, 'is', 'are')} partly recovered`;
  return 'Every muscle is ready';
}

export function upDown(up: number, down: number, noun: string): string {
  if (up > 0) return `${up} ${plural(up, noun)} up, ${down || 'none'} down`;
  return down > 0 ? `${down} ${plural(down, noun)} down, none up` : `No ${noun} up or down`;
}

export function cardioGoal({ thisWeek, metWeeks }: Conditioning): string {
  const goal = WEEKLY_CARDIO_TARGET_MIN;
  const weeks = `${metWeeks} of the last ${CARDIO_WEEKS_LOOKBACK} weeks`;
  if (thisWeek >= goal) return metWeeks ? `Goal of ${goal} met, as in ${weeks}` : `Goal of ${goal} met`;
  return `${goal - thisWeek} min to the goal of ${goal}${metWeeks ? `, met in ${weeks}` : ''}`;
}

export function hoursLabel(seconds: number): string {
  return seconds >= SECONDS_PER_HOUR ? `${Math.round(seconds / SECONDS_PER_HOUR)}h` : `${Math.round(seconds / SECONDS_PER_MINUTE)} min`;
}
