import { FIRSTS_FROM, NOT_LIFTS, PART_FROM_SETS, PART_WORDS, RECORD_FROM_MONTHS, RUN_FROM_DAYS } from '@/constants/recap';
import { BODY_PARTS } from '@/constants/muscles';
import { dayKey, dayKeyBefore, dateOfDayKey } from '@/lib/date';
import { setsPerBodyPart } from '@/lib/stats/stats';
import type { WorkoutCardData } from '@/types/feed';
import type { RecapMonth, RecapPage } from '@/types/recap';
import type { StatSet } from '@/types/stats';
import { goalOf, measuresOf } from './goal';
import { monthIndex } from './month';
import { monthName } from './text';

// The monthly recap's pages: only what is true of this month, and nothing another screen already says.

interface RecapInput {
  cards: WorkoutCardData[]; // every workout, newest first
  sets: StatSet[]; // every set, oldest first
  month: RecapMonth;
  now: Date;
}

function byMonth<T extends { startTime: string }>(items: T[]): Map<number, T[]> {
  const months = new Map<number, T[]>();
  for (const item of items) {
    const index = monthIndex(new Date(item.startTime));
    const list = months.get(index);
    if (list) list.push(item);
    else months.set(index, [item]);
  }
  return months;
}

export function buildRecap({ cards, sets, month, now }: RecapInput): RecapPage[] {
  const index = month.year * 12 + month.month;
  const cardsOf = byMonth(cards);
  const setsOf = byMonth(sets);
  const inMonth = cardsOf.get(index) ?? [];
  const earlier = [...cardsOf.keys()].filter((m) => m < index);
  // Before that, nothing is the most "ever".
  const compared = earlier.length >= RECORD_FROM_MONTHS ? earlier : [];

  const part = bestPart(index, compared, setsOf);
  const measures = measuresOf(inMonth, compared.map((m) => cardsOf.get(m)!));
  const visits = measures.find((m) => m.key === 'workouts');
  const busiest = visits !== undefined && visits.record !== null && visits.value > visits.record;
  const words = part ? [PART_WORDS[part.part], 'MONTH'] : busiest ? ['BUSIEST', 'MONTH'] : [monthName(month).toUpperCase()];

  const pages: RecapPage[] = [{ key: 'title', words }];
  if (part) pages.push(part);
  const before = cardsOf.get(index - 12)?.length ?? 0;
  if (before > 0 && before < inMonth.length) pages.push({ key: 'lastYear', before, now: inMonth.length });
  const firsts = earlier.length > 0 ? firstTimes(index, compared, setsOf, inMonth) : null;
  if (firsts) pages.push(firsts);
  const run = longestRun(cards, index, compared.length > 0);
  if (run) pages.push(run);
  const photo = inMonth.find((c) => c.cover?.kind === 'photo');
  if (photo) pages.push({ key: 'photo', file: photo.cover!.file, startTime: photo.startTime });
  const lastMonth = cardsOf.get(index - 1)?.length ?? 0;
  pages.push({ key: 'goal', goal: goalOf({ measures, cards, lastMonth, month, now }), measures });
  return pages;
}

// The body part with more sets than in any earlier month; of several, the one that grew most over last month.
function bestPart(index: number, compared: number[], setsOf: Map<number, StatSet[]>) {
  if (compared.length === 0) return null;
  const count = (m: number) => setsPerBodyPart((setsOf.get(m) ?? []).filter((s) => !s.warmup));
  const now = count(index);
  const last = count(index - 1);
  const past = compared.map(count);
  const grew = (p: (typeof BODY_PARTS)[number]) => now[p] / Math.max(1, last[p]);
  const [part] = BODY_PARTS.filter((p) => now[p] >= PART_FROM_SETS && past.every((c) => now[p] > c[p])).sort(
    (a, b) => grew(b) - grew(a) || now[b] - now[a]
  );
  return part ? ({ key: 'part', part, sets: now[part], last: last[part] } as const) : null;
}

function firstTimes(
  index: number,
  compared: number[],
  setsOf: Map<number, StatSet[]>,
  inMonth: WorkoutCardData[]
): Extract<RecapPage, { key: 'firsts' }> | null {
  const lifts = (m: number) => new Set((setsOf.get(m) ?? []).filter((s) => !NOT_LIFTS.includes(s.primary)).map((s) => s.exerciseId));
  const known = new Set([...setsOf.keys()].filter((m) => m < index).flatMap((m) => [...lifts(m)]));
  const now = lifts(index);
  const done = new Map(inMonth.flatMap((c) => c.exercises.map((e) => [e.exerciseId, e] as const)));
  const exercises = [...now].flatMap((id) => {
    const e = known.has(id) ? undefined : done.get(id);
    return e ? [{ exerciseId: id, name: e.name, catalogueId: e.catalogueId, media: e.media ?? null }] : [];
  });
  if (exercises.length < FIRSTS_FROM) return null;
  const most = compared.length > 0 && compared.every((m) => now.size > lifts(m).size);
  return { key: 'firsts', exercises, different: most ? now.size : null };
}

// The longest run of days that ended in the month. One that went on belongs to the next.
function longestRun(cards: WorkoutCardData[], index: number, compare: boolean): Extract<RecapPage, { key: 'run' }> | null {
  const runs: string[][] = [];
  for (const day of [...new Set(cards.map((c) => dayKey(new Date(c.startTime))))].sort((a, b) => a.localeCompare(b))) {
    const run = runs.at(-1);
    if (run && run.at(-1) === dayKeyBefore(day)) run.push(day);
    else runs.push([day]);
  }
  let best: string[] | null = null;
  for (const run of runs) {
    if (monthIndex(dateOfDayKey(run.at(-1)!)) === index && run.length >= (best?.length ?? RUN_FROM_DAYS)) best = run;
  }
  if (!best) return null;
  const others = Math.max(0, ...runs.filter((r) => r !== best).map((r) => r.length));
  const ever = !compare || best.length < others ? null : best.length === others ? 'ties' : 'beats';
  return { key: 'run', days: best, ever };
}
