import {
  COVER_LOOKS,
  COVERS_NOT_REPEATED,
  DARK_BEFORE_HOUR,
  DARK_FROM_HOUR,
  GREAT,
  GROWTH_LIFTS,
  GROWTH_MONTHS,
  LEAD_CHECKPOINTS,
  LOWER_FROM_SHARE,
  RECORD_KIND_ORDER,
  RECORDS_SHOWN,
  STRONGEST_DAY_MIN_WORKOUTS,
  SURPRISE_REST_DAYS,
  SURPRISES_GREAT,
  SURPRISES_NORMAL,
  TALLY_REPS,
  TONNAGE_MIN,
  UPPER_TO_SHARE,
  VOLUME_GAIN_KG,
} from '@/constants/afterWorkout';
import { DATE_LOCALE, DAYS_PER_WEEK, MS_PER_DAY } from '@/constants/time';
import { setsPerBodyPart } from '@/lib/stats/stats';
import { setVolumeKg } from '@/lib/volume';
import type { CoverLook, Growth, LiftRecord, Poster, PosterInput, PostersSeen, SessionKind, Surprise } from '@/types/afterWorkout';
import type { CardExercise, WorkoutCardData } from '@/types/feed';
import type { StatSet } from '@/types/stats';

// Which posters play after Save, and the numbers on them. Everything shown is true
// of this workout; what varies is which true things are picked.

// The posters of the workout `id`, in order; none when it isn't there.
export function buildPosters(id: string, input: PosterInput): Poster[] {
  const { cards, seen, now, random } = input;
  const index = cards.findIndex((c) => c.id === id);
  if (index < 0) return [];
  const today = cards[index];
  const earlier = cards.slice(index + 1);
  const setsOf = groupSets(input.sets);
  const kindOf = (w: WorkoutCardData) => sessionKind(setsOf.get(w.id) ?? []);
  const kind = kindOf(today);
  const sameKind = kind === 'other' ? [] : earlier.filter((w) => kindOf(w) === kind);

  const records = liftRecords(today);
  // "Ever" counts the later ones too: a workout can be saved with an older date.
  const others = kind === 'other' ? [] : cards.filter((w) => w !== today && kindOf(w) === kind);
  const oldKg = Math.max(0, ...others.map((w) => w.volumeKg));
  const best = others.length >= GREAT.otherSessions && today.volumeKg - oldKg >= VOLUME_GAIN_KG;
  const great = best || records.length >= GREAT.recordLifts;

  const surprises = allSurprises(today, cards, earlier, sameKind[0], setsOf, best).filter(
    (s) => now - (seen[s.key] ?? 0) >= SURPRISE_REST_DAYS[s.key] * MS_PER_DAY,
  );
  return [
    ...(best ? [{ key: 'smash', oldKg, newKg: today.volumeKg } as const] : []),
    great ? { key: 'flames', kind, best } : { key: 'cover', kind, look: pickLook(seen, random) },
    ...(records.length > 0 ? [{ key: 'records', records: records.slice(0, RECORDS_SHOWN) } as const] : []),
    ...shuffled(surprises, random).slice(0, great ? SURPRISES_GREAT : SURPRISES_NORMAL),
    { key: 'end', number: cards.length - index, streak: input.streak },
  ];
}

// `seen` with these posters marked as shown now.
export function markSeen(seen: PostersSeen, posters: Poster[], now: number): PostersSeen {
  const next = { ...seen };
  for (const p of posters) {
    if (p.key === 'cover') next[p.look] = now;
    else if (p.key in SURPRISE_REST_DAYS) next[p.key as Surprise['key']] = now;
  }
  return next;
}

function groupSets(sets: StatSet[]): Map<string, StatSet[]> {
  const groups = new Map<string, StatSet[]>();
  for (const s of sets) {
    const list = groups.get(s.workoutId);
    if (list) list.push(s);
    else groups.set(s.workoutId, [s]);
  }
  return groups;
}

export function sessionKind(sets: StatSet[]): SessionKind {
  const { Legs, Chest, Arms, Shoulders, Back } = setsPerBodyPart(sets);
  const total = Legs + Chest + Arms + Shoulders + Back;
  if (total === 0) return 'other';
  if (Legs / total >= LOWER_FROM_SHARE) return 'lower';
  return Legs / total <= UPPER_TO_SHARE ? 'upper' : 'full';
}

// One record per lift, the biggest gain first.
export function liftRecords(w: WorkoutCardData): LiftRecord[] {
  const lifts = new Map<string, LiftRecord>();
  for (const kind of RECORD_KIND_ORDER) {
    for (const r of w.prs ?? []) {
      if (r.kind !== kind) continue;
      const known = lifts.get(r.exerciseId);
      if (known) {
        // The exercise was in the workout twice: its best, over the best before the workout.
        const more = r.value - known.value;
        if (known.kind === kind && more > 0) lifts.set(r.exerciseId, { ...known, value: r.value, gain: known.gain === null ? null : known.gain + more });
        continue;
      }
      const gain = r.previous === null ? null : r.value - r.previous;
      lifts.set(r.exerciseId, { exerciseId: r.exerciseId, name: r.name, kind, value: r.value, gain });
    }
  }
  const share = (r: LiftRecord) => (r.gain ?? 0) / r.value;
  return [...lifts.values()].sort((a, b) => share(b) - share(a));
}

function pickLook(seen: PostersSeen, random: () => number): CoverLook {
  const oldestFirst = shuffled([...COVER_LOOKS], random).sort((a, b) => (seen[a] ?? 0) - (seen[b] ?? 0));
  return shuffled(oldestFirst.slice(0, COVER_LOOKS.length - COVERS_NOT_REPEATED), random)[0];
}

function shuffled<T>(list: T[], random: () => number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// Every surprise that is true of today.
function allSurprises(
  today: WorkoutCardData,
  all: WorkoutCardData[],
  earlier: WorkoutCardData[],
  last: WorkoutCardData | undefined, // the session of the same kind before this one
  setsOf: Map<string, StatSet[]>,
  best: boolean,
): Surprise[] {
  const found: Surprise[] = [];
  const start = new Date(today.startTime);

  const growth = bestGrowth(today, earlier);
  if (growth) {
    found.push({ key: 'ribbon', month: growth.month, lift: growth.lifts[0] });
    if (growth.lifts.length >= GROWTH_LIFTS) found.push({ key: 'youVsYou', month: growth.month, lifts: growth.lifts.slice(0, GROWTH_LIFTS) });
  }

  const hour = start.getHours();
  if (today.volumeKg > 0 && (hour < DARK_BEFORE_HOUR || hour >= DARK_FROM_HOUR)) {
    found.push({ key: 'dark', startTime: today.startTime, volumeKg: today.volumeKg });
  }

  const reps = today.exercises.flatMap((e) => e.sets).reduce((n, s) => n + (s.reps ?? 0), 0);
  if (reps >= TALLY_REPS.min && reps <= TALLY_REPS.max) found.push({ key: 'tally', reps });

  const totalKg = all.reduce((kg, w) => kg + w.volumeKg, 0);
  if (all.length >= TONNAGE_MIN.workouts && totalKg >= TONNAGE_MIN.kg) found.push({ key: 'tonnage', totalKg });

  // The smash already says it when today is the best of all.
  const lead = !best && last && leadOver(setsOf.get(today.id) ?? [], setsOf.get(last.id) ?? []);
  if (lead) found.push(lead);

  const strongest = strongestDay(all);
  if (strongest && strongest.weekday === start.getDay()) found.push(strongest);
  return found;
}

// Each lift's heaviest set. A machine is another lift at another gym.
function topWeights(exercises: CardExercise[]): Map<string, { exerciseId: string; name: string; kg: number }> {
  const tops = new Map<string, { exerciseId: string; name: string; kg: number }>();
  for (const e of exercises) {
    if (e.type !== 'weight_reps') continue;
    const key = `${e.exerciseId}|${e.recordKey}`;
    for (const s of e.sets) {
      if (s.setType === 'warmup' || !s.weightKg || !s.reps) continue;
      if (s.weightKg > (tops.get(key)?.kg ?? 0)) tops.set(key, { exerciseId: e.exerciseId, name: e.name, kg: s.weightKg });
    }
  }
  return tops;
}

// The earlier month most of today's lifts have grown since, biggest growth first.
export function bestGrowth(today: WorkoutCardData, earlier: WorkoutCardData[]): { month: string; lifts: Growth[] } | null {
  const now = topWeights(today.exercises);
  const start = new Date(today.startTime);
  const monthsAgo = (w: WorkoutCardData) => {
    const d = new Date(w.startTime);
    return (start.getFullYear() - d.getFullYear()) * 12 + start.getMonth() - d.getMonth();
  };
  const byMonth = new Map<number, CardExercise[]>();
  for (const w of earlier) {
    const back = monthsAgo(w);
    if (back <= GROWTH_MONTHS.to) byMonth.set(back, [...(byMonth.get(back) ?? []), ...w.exercises]);
  }

  let found: { month: string; lifts: Growth[] } | null = null;
  for (let back = GROWTH_MONTHS.from; back <= GROWTH_MONTHS.to; back++) {
    const then = topWeights(byMonth.get(back) ?? []);
    const between = Array.from({ length: back - 1 }, (_, i) => topWeights(byMonth.get(i + 1) ?? []));
    const lifts: Growth[] = [];
    for (const [key, { exerciseId, name, kg }] of now) {
      const from = then.get(key)?.kg;
      if (!from || from >= kg) continue;
      const onTheWay = between.flatMap((m) => m.get(key)?.kg ?? []).filter((k) => k > from && k < kg);
      const half = (from + kg) / 2;
      onTheWay.sort((a, b) => Math.abs(a - half) - Math.abs(b - half));
      lifts.push({ exerciseId, name, fromKg: from, toKg: kg, middleKg: onTheWay[0] ?? null });
    }
    if (lifts.length > (found?.lifts.length ?? 0)) {
      lifts.sort((a, b) => b.toKg / b.fromKg - a.toKg / a.fromKg);
      const month = new Date(start.getFullYear(), start.getMonth() - back, 1).toLocaleDateString(DATE_LOCALE, { month: 'long' });
      found = { month, lifts };
    }
  }
  return found;
}

function runningVolume(sets: StatSet[]): number[] {
  let kg = 0;
  return sets.map((s) => (kg += setVolumeKg(s.weightKg, s.reps, s.bodyWeightKg)));
}

export function leadOver(todaySets: StatSet[], lastSets: StatSet[]): Extract<Surprise, { key: 'lead' }> | null {
  const today = runningVolume(todaySets);
  const last = runningVolume(lastSets);
  const total = last[last.length - 1] ?? 0;
  const passed = today.findIndex((kg) => kg - total >= VOLUME_GAIN_KG);
  if (total === 0 || passed < 0) return null;
  const steps = (run: number[]) =>
    Array.from({ length: LEAD_CHECKPOINTS }, (_, i) => run[Math.ceil(((i + 1) / LEAD_CHECKPOINTS) * run.length) - 1]);
  return { key: 'lead', today: steps(today), last: steps(last), set: passed + 1, sets: today.length };
}

// The weekday with the highest average volume; null until two weekdays can be compared.
export function strongestDay(workouts: WorkoutCardData[]): Extract<Surprise, { key: 'strongestDay' }> | null {
  const days = Array.from({ length: DAYS_PER_WEEK }, (_, weekday) => ({ weekday, n: 0, kg: 0 }));
  for (const w of workouts) {
    if (w.volumeKg <= 0) continue;
    const day = days[new Date(w.startTime).getDay()];
    day.n += 1;
    day.kg += w.volumeKg;
  }
  const known = days.filter((d) => d.n >= STRONGEST_DAY_MIN_WORKOUTS).sort((a, b) => b.kg / b.n - a.kg / a.n);
  return known.length < 2 ? null : { key: 'strongestDay', weekday: known[0].weekday, averageKg: known[0].kg / known[0].n };
}
