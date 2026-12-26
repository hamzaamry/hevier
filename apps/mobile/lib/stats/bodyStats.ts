import { BODY_LIMITS, DAYS_PER_MONTH, MONTHS_FROM_DAYS, PER_WEEK_MIN_DAYS, POSES, PROPORTIONS, WEEKS_FROM_DAYS } from '@/constants/body';
import { MEASURE_LABELS } from '@/constants/labels';
import { DAYS_PER_WEEK } from '@/constants/time';
import { dateOfDayKey, dayKey, daysBetween } from '@/lib/date';
import { measureLabel, shownMeasure, signed, signedChange } from '@/lib/domain/measures';
import { round2 } from '@/lib/format/weight';
import { epley1RM } from '@/lib/stats/records';
import type {
  ChangeRow,
  MeasureEntry,
  MeasureKind,
  MeasureUnit,
  PeriodStats,
  PhotoDay,
  Pose,
  ProgressPhoto,
  StrengthRow,
  TrainingBetween,
} from '@/types/body';
import type { StatSet } from '@/types/stats';
import type { WorkoutSession } from '@/types/workout';

// The numbers on the Body and Compare screens. Entries and photos come newest first.

const NONE = '-';

export function changeRow(kind: MeasureKind, first: number | null, now: number | null, unit: MeasureUnit): ChangeRow {
  return {
    key: kind,
    label: MEASURE_LABELS[kind],
    unit,
    first: first === null ? NONE : String(shownMeasure(first, unit)),
    now: now === null ? NONE : String(shownMeasure(now, unit)),
    change: first === null || now === null ? NONE : signedChange(first, now, unit),
  };
}

// First and last value of a period; a lone value has nothing to compare to.
export function periodRow(kind: MeasureKind, entries: MeasureEntry[], unit: MeasureUnit): ChangeRow {
  const now = entries[0]?.value ?? null;
  const row = changeRow(kind, entries[entries.length - 1]?.value ?? null, now, unit);
  return entries.length < 2 ? { ...row, change: NONE } : row;
}

export function periodStats(entries: MeasureEntry[], unit: MeasureUnit): PeriodStats | null {
  if (entries.length < 2) return null;
  const now = entries[0];
  const first = entries[entries.length - 1];
  const values = entries.map((e) => e.value);
  const days = daysBetween(Date.parse(first.loggedAt), Date.parse(now.loggedAt));
  const change = shownMeasure(now.value, unit) - shownMeasure(first.value, unit);
  const perWeek = Number(round2((change / days) * DAYS_PER_WEEK));
  return {
    perWeek: days < PER_WEEK_MIN_DAYS ? NONE : `${signed(perWeek)} ${unit}`,
    lowest: measureLabel(Math.min(...values), unit),
    highest: measureLabel(Math.max(...values), unit),
  };
}

// Only the ratios whose two measurements both have a value in the period.
export function proportionRows(entries: Record<MeasureKind, MeasureEntry[]>): ChangeRow[] {
  return PROPORTIONS.flatMap(({ label, over, under }) => {
    const [a, b] = [entries[over], entries[under]];
    if (a.length === 0 || b.length === 0) return [];
    const ratio = (x: MeasureEntry, y: MeasureEntry) => Number((x.value / y.value).toFixed(2));
    const now = ratio(a[0], b[0]);
    const first = ratio(a[a.length - 1], b[b.length - 1]);
    const alone = a.length < 2 && b.length < 2;
    return [{ key: label, label, first: first.toFixed(2), now: now.toFixed(2), change: alone ? NONE : signed(Number((now - first).toFixed(2))) }];
  });
}

// The weight exercises trained most: best estimated 1RM against the body weight.
export function strengthRows(sets: StatSet[], bodyWeightKg: number, limit = BODY_LIMITS.strengthExercises): StrengthRow[] {
  const byExercise = new Map<string, { name: string; best: number; workouts: Set<string> }>();
  for (const s of sets) {
    if (s.warmup || !s.weightKg || !s.reps) continue;
    const seen = byExercise.get(s.exerciseId) ?? { name: s.name, best: 0, workouts: new Set<string>() };
    seen.best = Math.max(seen.best, epley1RM(s.weightKg, s.reps));
    seen.workouts.add(s.workoutId);
    byExercise.set(s.exerciseId, seen);
  }
  return [...byExercise]
    .sort(([, a], [, b]) => b.workouts.size - a.workouts.size || b.best - a.best)
    .slice(0, limit)
    .map(([exerciseId, e]) => ({ exerciseId, name: e.name, oneRepMaxKg: e.best, ratio: `${(e.best / bodyWeightKg).toFixed(2)}×` }));
}

// The entry logged closest to `day`, at most `maxDays` away; a tie takes the newer one.
export function entryNear(entries: MeasureEntry[], day: string, maxDays = 0): MeasureEntry | null {
  const at = dateOfDayKey(day).getTime();
  let best: MeasureEntry | null = null;
  let bestDays = maxDays + 1;
  for (const e of entries) {
    const away = Math.abs(daysBetween(at, Date.parse(e.loggedAt)));
    if (away < bestDays) [best, bestDays] = [e, away];
  }
  return best;
}

// The last value on or before the day.
export function entryBefore(entries: MeasureEntry[], day: string): MeasureEntry | null {
  return entries.find((e) => dayKey(new Date(e.loggedAt)) <= day) ?? null;
}

export function photosOf(photos: ProgressPhoto[], pose: Pose): ProgressPhoto[] {
  return photos.filter((p) => p.pose === pose);
}

// The first pose with two photos to put next to each other.
export function comparablePose(photos: ProgressPhoto[]): Pose | undefined {
  return POSES.find((pose) => photosOf(photos, pose).length > 1);
}

export function lastPhotos(photos: ProgressPhoto[], day: string): PhotoDay['photos'] {
  const before = photos.filter((p) => dayKey(new Date(p.takenAt)) <= day);
  return Object.fromEntries(POSES.flatMap((pose) => photosOf(before, pose).slice(0, 1).map((p) => [pose, p])));
}

export function photoDays(photos: ProgressPhoto[]): PhotoDay[] {
  const days = new Map<string, PhotoDay>();
  for (const p of photos) {
    const day = dayKey(new Date(p.takenAt));
    const found = days.get(day) ?? { day, photos: {} };
    found.photos[p.pose] ??= p;
    days.set(day, found);
  }
  return [...days.values()];
}

// "9 days", "8 weeks", "5 months"
export function timeApart(from: string, to: string): string {
  const days = daysBetween(Date.parse(from), Date.parse(to));
  const say = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
  if (days === 0) return 'Same day';
  if (days < WEEKS_FROM_DAYS) return say(days, 'day');
  if (days < MONTHS_FROM_DAYS) return say(Math.round(days / DAYS_PER_WEEK), 'week');
  return say(Math.round(days / DAYS_PER_MONTH), 'month');
}

export function trainingBetween(sessions: WorkoutSession[], from: string, to: string): TrainingBetween {
  const inside = sessions.filter((s) => s.startTime >= from && s.startTime <= to);
  return {
    workouts: inside.length,
    durationSeconds: inside.reduce((sum, s) => sum + s.durationSeconds, 0),
    volumeKg: inside.reduce((sum, s) => sum + s.volumeKg, 0),
  };
}
