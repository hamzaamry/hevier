import { MEASURE_KINDS, MEASURE_SCALES, POSES } from '@/constants/body';
import { MEASURE_LABELS } from '@/constants/labels';
import { atDay, dateOfDayKey, dayKey } from '@/lib/date';
import { measureLabel, measureUnit, shownMeasure } from '@/lib/domain/measures';
import { shortDate } from '@/lib/format/date';
import type { WeightUnit } from '@/lib/format/weightUnit';
import type { BodyLog, BodyPageTab, BodyRow, DayLog, MeasureEntry, MeasureKind, NewBodyRow, Pose, ProgressPhoto, ShownDay } from '@/types/body';

// What the Body page shows for a day, and the rows a change writes.

export type DayIndex = Map<string, DayLog>;

export interface Reading {
  day: string;
  value: number; // kg / cm
}

type Values = Partial<Record<MeasureKind, number>>;

export function indexDays(log: BodyLog): DayIndex {
  const index: DayIndex = new Map();
  const at = (time: string): DayLog => {
    const day = dayKey(new Date(time));
    const found = index.get(day) ?? { entries: {}, photos: {} };
    index.set(day, found);
    return found;
  };
  for (const kind of MEASURE_KINDS) for (const e of log.entries[kind]) (at(e.loggedAt).entries[kind] ??= []).push(e);
  for (const p of log.photos) (at(p.takenAt).photos[p.pose] ??= []).push(p);
  return index;
}

// The newest of each kind that day, or the older one asked for (`pinned`, an id).
export function shownOf(index: DayIndex, day: string, pinned?: string): ShownDay {
  const log = index.get(day);
  const pick = <T extends { id: string }>(lists: Partial<Record<string, T[]>> = {}) =>
    Object.fromEntries(Object.entries(lists).flatMap(([key, list]) => (list ? [[key, list.find((r) => r.id === pinned) ?? list[0]]] : [])));
  return { entries: pick(log?.entries), photos: pick(log?.photos) };
}

const kindsOf = (tab: BodyPageTab): MeasureKind[] => (tab === 'photos' ? [] : MEASURE_KINDS.filter((kind) => (kind === 'weight') === (tab === 'scale')));

export function heldBy(log: DayLog | undefined, tab: BodyPageTab): number {
  if (!log) return 0;
  return tab === 'photos' ? POSES.filter((pose) => log.photos[pose]).length : kindsOf(tab).filter((kind) => log.entries[kind]).length;
}

// The days holding something for a tab, oldest first.
export function daysOf(index: DayIndex, tab: BodyPageTab): string[] {
  return [...index].filter(([, log]) => heldBy(log, tab) > 0).map(([day]) => day).sort((a, b) => a.localeCompare(b));
}

// `more`: empty days that stay for now.
export function stopsOf(index: DayIndex, tab: BodyPageTab, today: string, ...more: (string | null)[]): string[] {
  return [...new Set([...daysOf(index, tab), today, ...more.filter((d) => d !== null)])].sort((a, b) => a.localeCompare(b));
}

// One reading a day for the line, oldest first.
export function readingsOf(index: DayIndex, kind: MeasureKind, pinned?: string): Reading[] {
  return [...index]
    .flatMap(([day]) => {
      const entry = shownOf(index, day, pinned).entries[kind];
      return entry ? [{ day, value: entry.value }] : [];
    })
    .sort((a, b) => (a.day < b.day ? -1 : 1));
}

// One photo of a side a day, oldest first.
export function photosByDay(index: DayIndex, pose: Pose, pinned?: string): ProgressPhoto[] {
  return [...index.keys()].sort((a, b) => a.localeCompare(b)).flatMap((day) => shownOf(index, day, pinned).photos[pose] ?? []);
}

// A side on a day: its own photo, the last one before, and the first ever to hold against it.
export function photoView(index: DayIndex, pose: Pose, day: string, pinned?: string): { own?: ProgressPhoto; last?: ProgressPhoto; first?: ProgressPhoto } {
  const own = shownOf(index, day, pinned).photos[pose];
  const before = photosByDay(index, pose).filter((p) => dayKey(new Date(p.takenAt)) < day);
  return { own, last: before[before.length - 1], first: before[0] };
}

// "85.5 kg", "4 measured", "3 photos"; else when it was last logged before that day; null: never.
export function underTab(index: DayIndex, tab: BodyPageTab, day: string, unit: WeightUnit, pinned?: string, now = new Date()): { text: string; held: boolean } | null {
  const count = heldBy(index.get(day), tab);
  if (count === 0) {
    const last = daysOf(index, tab).filter((d) => d < day).pop();
    return last ? { text: shortDate(dateOfDayKey(last), now), held: false } : null;
  }
  const weight = shownOf(index, day, pinned).entries.weight;
  if (tab === 'scale' && weight) return { text: measureLabel(weight.value, measureUnit('weight', unit)), held: true };
  return { text: tab === 'tape' ? `${count} measured` : `${count} ${count === 1 ? 'photo' : 'photos'}`, held: true };
}

export const entryRow = (kind: MeasureKind, e: MeasureEntry): BodyRow => ({ id: e.id, kind, value: e.value, at: e.loggedAt });

export interface Change {
  tab: BodyPageTab;
  day: string | null; // null: today, whichever day that is by now
  values: Values;
  to?: string; // moves what the tab shows to this day
  pinned?: string;
}

// The rows to take out and put in. A replaced value keeps its time; nothing lands later than now.
export function rowsFor(index: DayIndex, { tab, day, values, to, pinned }: Change, now: Date): { remove: BodyRow[]; add: NewBodyRow[] } {
  const from = day ?? dayKey(now);
  const shown = shownOf(index, from, pinned).entries;
  const remove: BodyRow[] = [];
  const add: NewBodyRow[] = [];
  for (const kind of kindsOf(tab)) {
    const old = shown[kind];
    const value = values[kind] ?? (to ? old?.value : undefined);
    if (value === undefined) continue;
    if (old) remove.push(entryRow(kind, old));
    add.push({ kind, value, at: old && !to ? old.loggedAt : timeOn(to ?? day, old?.loggedAt, now) });
  }
  return { remove, add };
}

const kindOf = (row: BodyRow) => ('kind' in row ? row.kind : row.pose);

// After a write, what was just written stays the one shown, even with a newer one that day.
export function pinnedAfter(removed: BodyRow[], added: BodyRow[], pinned?: string): string | undefined {
  const old = removed.find((r) => r.id === pinned);
  return (added.find((r) => old && kindOf(r) === kindOf(old)) ?? added[0])?.id;
}

// A time on a day (null: today): the old one's, else this one; never later than now.
export function timeOn(day: string | null, old: string | undefined, now: Date): string {
  const at = atDay(day, old ? new Date(old) : now);
  return (at > now ? now : at).toISOString();
}

export interface HistoryRow {
  key: string;
  day: string;
  id?: string; // the value's; none: the day has none of this kind
  value?: number;
  photos: number;
  tapes: number;
}

// A row per day, newest first; one more for each other value of the kind that day.
export function historyRows(index: DayIndex, kind: MeasureKind): HistoryRow[] {
  return [...index]
    .sort(([a], [b]) => (a < b ? 1 : -1))
    .flatMap(([day, log]) => {
      const counts = { photos: heldBy(log, 'photos'), tapes: heldBy(log, 'tape') };
      const values = log.entries[kind];
      if (!values) return [{ key: day, day, ...counts }];
      return values.map((e, i) => ({ key: e.id, day, id: e.id, value: e.value, ...(i === 0 ? counts : { photos: 0, tapes: 0 }) }));
    });
}

// "0.4 kg over Nov 21"
export function againstLast(readings: Reading[], day: string, kg: number, appUnit: WeightUnit, now = new Date()): string {
  if (readings.length === 0) return 'Drag to your weight';
  const before = readings.filter((r) => r.day < day).pop();
  if (!before) return 'Your first weigh-in';
  const unit = measureUnit('weight', appUnit);
  const change = Number((shownMeasure(kg, unit) - shownMeasure(before.value, unit)).toFixed(MEASURE_SCALES[unit].decimals));
  const date = shortDate(dateOfDayKey(before.day), now);
  return change === 0 ? `Same as ${date}` : `${Math.abs(change)} ${unit} ${change > 0 ? 'over' : 'under'} ${date}`;
}

export function deleteQuestion(rows: BodyRow[], day: string, appUnit: WeightUnit, now = new Date()): string {
  const date = shortDate(dateOfDayKey(day), now);
  const [first] = rows;
  if (rows.length !== 1 || !('kind' in first)) return `Delete ${rows.length} tapes from ${date}?`;
  const value = measureLabel(first.value, measureUnit(first.kind, appUnit));
  return first.kind === 'weight' ? `Delete ${value} from ${date}?` : `Delete ${MEASURE_LABELS[first.kind].toLowerCase()}, ${value}, from ${date}?`;
}
