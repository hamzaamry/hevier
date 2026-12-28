import { RADAR_MUSCLE_LABELS } from '@/constants/labels';
import { NUMBER_WORDS } from '@/constants/recap';
import { RADAR_MUSCLES } from '@/constants/muscles';
import { GROWTH_SETS, WEAK_SPOTS } from '@/constants/training';
import { plural, sentenceList } from '@/lib/format/text';
import { fullWeeks, trends } from '@/lib/stats/muscles';
import { startMsOf } from '@/lib/training/effort';
import type { RadarMuscle } from '@/types/muscles';
import type { StatSet, WeakSpots } from '@/types/stats';

const isMain = (m: string): m is RadarMuscle => (RADAR_MUSCLES as readonly string[]).includes(m);

// How many of the last full weeks gave each muscle enough sets. Null: too early to say.
export function weakSpots(sets: StatSet[], weights: number[], now: Date): WeakSpots | null {
  if (sets.length === 0) return null;
  const weeks = fullWeeks(WEAK_SPOTS.weeks, startMsOf(sets[0]), now);
  const ever = new Set(sets.flatMap((s) => [s.primary, ...s.secondary]));
  if (weeks.length < WEAK_SPOTS.minWeeks || !RADAR_MUSCLES.some((m) => ever.has(m))) return null;
  const total = (values: number[]) => values.reduce((a, b) => a + b, 0);
  const rows = [...trends(sets, weights, weeks)]
    .filter(([m]) => isMain(m) || ever.has(m))
    .map(([muscle, values]) => ({ muscle, sets: values, good: values.filter((n) => n >= GROWTH_SETS).length }))
    .sort((a, b) => a.good - b.good || total(a.sets) - total(b.sets));
  // Lower back, forearms, traps and the like mostly help: no blame for those.
  const main = rows.filter((r) => isMain(r.muscle));
  const good = main[0].good;
  return { weeks, rows, good, weakest: main.filter((r) => r.good === good).map((r) => r.muscle as RadarMuscle) };
}

export function weakSentence({ weeks, weakest, good }: WeakSpots): string {
  const n = weeks.length;
  if (good === n) return `Every main muscle got enough work in all ${n} weeks`;
  const names = weakest.map((m) => RADAR_MUSCLE_LABELS[m].toLowerCase());
  const word = (NUMBER_WORDS[names.length] ?? String(names.length)).toLowerCase();
  const who = names.length > WEAK_SPOTS.maxNames ? `${word} muscles` : sentenceList(names);
  const when = good === 0 ? `none of the last ${n} weeks` : `${good} ${plural(good, 'week')} out of ${n}`;
  return `${who.charAt(0).toUpperCase()}${who.slice(1)} got enough work in ${when}`;
}

// 0 = no good week, then light, middle and full blue.
export function goodShade(good: number, weeks: number): 0 | 1 | 2 | 3 {
  if (good === 0) return 0;
  if (good >= weeks * WEAK_SPOTS.fullShare) return 3;
  return good >= weeks * WEAK_SPOTS.middleShare ? 2 : 1;
}

// What each blue means: "1 or 2 weeks", "3 to 5", "6 or more" out of 8.
export function shadeLabels(weeks: number): { shade: 1 | 2 | 3; label: string }[] {
  const by = Array.from({ length: weeks }, (_, i) => i + 1);
  const labels = ([1, 2, 3] as const).flatMap((shade) => {
    const of = by.filter((good) => goodShade(good, weeks) === shade);
    if (of.length === 0) return [];
    const [from, to] = [of[0], of[of.length - 1]];
    const label = from === to ? `${from}` : shade === 3 ? `${from} or more` : `${from} ${to === from + 1 ? 'or' : 'to'} ${to}`;
    return [{ shade, label }];
  });
  return labels.map((l, i) => (i === 0 ? { ...l, label: `${l.label} ${plural(l.label === '1' ? 1 : 2, 'week')}` } : l));
}
