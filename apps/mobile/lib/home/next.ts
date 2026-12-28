import type { CardSet, WorkoutCardData } from '@/types/feed';

// "Upper 2 (back thickness + chest)" -> "Upper 2", unless two routines would read the same.
export function shortNames(names: string[]): string[] {
  const short = names.map((n) => n.replace(/ ?\([^()]*\)/g, '').trim() || n);
  return short.map((n, i) => (short.indexOf(n) === short.lastIndexOf(n) ? n : names[i]));
}

const TIMES = 3;
const STEP_MINUTES = 5;

// How long a routine usually takes: the middle one of its last 3 times (cards newest first).
export function usualMinutes(cards: WorkoutCardData[], title: string): number | null {
  const minutes = cards
    .filter((c) => c.title === title && c.durationSeconds > 0)
    .slice(0, TIMES)
    .map((c) => c.durationSeconds / 60)
    .sort((a, b) => a - b);
  if (minutes.length === 0) return null;
  const middle = (minutes[Math.floor((minutes.length - 1) / 2)] + minutes[Math.floor(minutes.length / 2)]) / 2;
  return Math.max(STEP_MINUTES, Math.round(middle / STEP_MINUTES) * STEP_MINUTES);
}

// The best set of the last time an exercise was done: heaviest, then most reps,
// then longest and farthest for the ones without.
export function lastBest(cards: WorkoutCardData[], exerciseId: string): CardSet | null {
  for (const card of cards) {
    const sets = card.exercises.filter((e) => e.exerciseId === exerciseId).flatMap((e) => e.sets.filter((s) => s.setType !== 'warmup'));
    if (sets.length) return sets.reduce((a, b) => (compareSets(a, b) < 0 ? b : a), sets[0]);
  }
  return null;
}

function compareSets(a: CardSet, b: CardSet): number {
  for (const key of ['weightKg', 'reps', 'distanceKm', 'durationSeconds'] as const) {
    const diff = (a[key] ?? 0) - (b[key] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}
