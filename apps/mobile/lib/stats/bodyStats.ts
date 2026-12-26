import { DAYS_PER_MONTH, MEASURE_KINDS, MONTHS_FROM_DAYS, PER_WEEK_MIN_DAYS, POSES, WEEKS_FROM_DAYS } from '@/constants/body';
import { MEASURE_LABELS } from '@/constants/labels';
import { DAYS_PER_WEEK } from '@/constants/time';
import { dateOfDayKey, dayKey, daysBetween } from '@/lib/date';
import { measureLabel, shownMeasure, signed, signedChange } from '@/lib/domain/measures';
import { round2 } from '@/lib/format/weight';
import { inPeriod } from '@/lib/training/periods';
import type {
  BodyLog,
  ChangeRow,
  LoggedTogether,
  MeasureEntry,
  MeasureKind,
  MeasureUnit,
  PeriodStats,
  PhotoDay,
  Pose,
  ProgressPhoto,
  TrainingBetween,
} from '@/types/body';
import type { WorkoutSession } from '@/types/workout';

// The numbers on the Body and Compare screens. Entries and photos come newest first.

const NONE = '-';

export function changeRow(kind: MeasureKind, first: number | null, now: number | null, unit: MeasureUnit): ChangeRow {
  return {
    kind,
    label: MEASURE_LABELS[kind],
    unit,
    first: first === null ? NONE : String(shownMeasure(first, unit)),
    now: now === null ? NONE : String(shownMeasure(now, unit)),
    change: first === null || now === null ? NONE : signedChange(first, now, unit),
  };
}

// The entries of a chart period (null: all of them).
export function entriesIn(entries: MeasureEntry[], days: number | null): MeasureEntry[] {
  return inPeriod(entries.map((e) => ({ ...e, startTime: e.loggedAt })), days);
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

// The last value logged before `at`, leaving out the log being edited (`own`).
export function entryBefore(entries: MeasureEntry[], at: Date, own?: string): MeasureEntry | null {
  return entries.find((e) => e.id !== own && Date.parse(e.loggedAt) < at.getTime()) ?? null;
}

export function photosOf(photos: ProgressPhoto[], pose: Pose): ProgressPhoto[] {
  return photos.filter((p) => p.pose === pose);
}

// The first pose with two photos to put next to each other.
export function comparablePose(photos: ProgressPhoto[]): Pose | undefined {
  return POSES.find((pose) => photosOf(photos, pose).length > 1);
}

export function lastPhotos(photos: ProgressPhoto[], at: Date, own?: LoggedTogether): PhotoDay['photos'] {
  const before = photos.filter((p) => p.id !== own?.photos[p.pose]?.id && Date.parse(p.takenAt) < at.getTime());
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

// What each Save wrote, newest first: its rows share the exact same time.
export function bodyLogs(log: BodyLog): LoggedTogether[] {
  const byTime = new Map<string, LoggedTogether[]>();
  // The first log of that time that doesn't have this kind or pose yet.
  const at = (time: string, free: (l: LoggedTogether) => boolean) => {
    const same = byTime.get(time) ?? [];
    byTime.set(time, same);
    let found = same.find(free);
    if (!found) same.push((found = { at: time, entries: {}, photos: {} }));
    return found;
  };
  for (const kind of MEASURE_KINDS) for (const e of log.entries[kind]) at(e.loggedAt, (l) => !l.entries[kind]).entries[kind] = e;
  for (const p of log.photos) at(p.takenAt, (l) => !l.photos[p.pose]).photos[p.pose] = p;
  return [...byTime.values()].flat().sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
}

export function rowIds(l: LoggedTogether): string[] {
  return [...Object.values(l.entries), ...Object.values(l.photos)].map((row) => row.id);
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
