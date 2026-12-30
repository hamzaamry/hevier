import { describe, expect, it } from 'vitest';

import { MEASURE_KINDS } from '@/constants/body';
import type { BodyLog, MeasureEntry, MeasureKind, ProgressPhoto } from '@/types/body';
import { againstLast, historyRows, daysOf, deleteQuestion, entryRow, indexDays, photosByDay, photoView, pinnedAfter, readingsOf, rowsFor, shownOf, stopsOf, underTab } from './day';

process.env.TZ = 'Europe/Paris';

const entry = (id: string, day: string, value: number, time = '08:00'): MeasureEntry => ({ id, value, loggedAt: new Date(`${day}T${time}:00`).toISOString() });
const photo = (id: string, pose: ProgressPhoto['pose'], day: string): ProgressPhoto => ({ id, pose, file: `${id}.jpg`, takenAt: new Date(`${day}T08:00:00`).toISOString() });

// Newest first, as the database gives them.
function logOf(entries: Partial<Record<MeasureKind, MeasureEntry[]>>, photos: ProgressPhoto[] = []): BodyLog {
  const all = Object.fromEntries(MEASURE_KINDS.map((k) => [k, entries[k] ?? []])) as Record<MeasureKind, MeasureEntry[]>;
  return { entries: all, photos, tracked: ['weight', 'waist'] };
}

const now = new Date('2026-11-30T19:30:00');
const log = logOf(
  {
    weight: [entry('w3', '2026-11-29', 71.5), entry('w2', '2026-11-22', 75.5, '20:00'), entry('w1', '2026-11-22', 76, '07:00')],
    waist: [entry('t2', '2026-11-22', 86.5)],
    neck: [entry('t1', '2026-11-22', 38)],
  },
  [photo('p2', 'side', '2026-11-20'), photo('p1', 'front', '2026-11-20')]
);
const index = indexDays(log);
const weights = readingsOf(index, 'weight');

describe('what a day holds', () => {
  it('shows the newest value of the day', () => {
    expect(shownOf(index, '2026-11-22').entries.weight?.id).toBe('w2');
    expect(shownOf(index, '2026-11-23')).toEqual({ entries: {}, photos: {} });
  });

  it('shows the older one when it was asked for', () => {
    const shown = shownOf(index, '2026-11-22', 'w1').entries;
    expect([shown.weight?.id, shown.waist?.id]).toEqual(['w1', 't2']);
  });

  it('gives one reading a day, oldest first, for the line', () => {
    expect(readingsOf(index, 'weight')).toEqual([
      { day: '2026-11-22', value: 75.5 },
      { day: '2026-11-29', value: 71.5 },
    ]);
    expect(readingsOf(index, 'weight', 'w1')[0].value).toBe(76);
  });
});

describe('days and stops of a tab', () => {
  it('counts any tape for Tape, any side for Photos', () => {
    expect(daysOf(index, 'scale')).toEqual(['2026-11-22', '2026-11-29']);
    expect(daysOf(index, 'tape')).toEqual(['2026-11-22']);
    expect(daysOf(index, 'photos')).toEqual(['2026-11-20']);
  });

  it('adds today and the day picked, once', () => {
    expect(stopsOf(index, 'tape', '2026-11-30', null)).toEqual(['2026-11-22', '2026-11-30']);
    expect(stopsOf(index, 'tape', '2026-11-30', '2026-11-10')).toEqual(['2026-11-10', '2026-11-22', '2026-11-30']);
    expect(stopsOf(index, 'tape', '2026-11-22', '2026-11-22')).toEqual(['2026-11-22']);
  });

  it('keeps the open day when its photo was moved away or deleted', () => {
    expect(stopsOf(index, 'photos', '2026-11-30', null, '2026-11-25')).toEqual(['2026-11-20', '2026-11-25', '2026-11-30']);
  });
});

describe('the photos of a side', () => {
  const front = (id: string, day: string) => photo(id, 'front', day);
  const shots = indexDays(logOf({}, [front('f3', '2026-11-29'), photo('s1', 'side', '2026-11-22'), front('f2b', '2026-11-16'), front('f2', '2026-11-16'), front('f1', '2026-11-07')]));
  const ids = ({ own, last, first }: ReturnType<typeof photoView>) => [own?.id, last?.id, first?.id];

  it('has one a day, the newest, oldest day first', () => {
    expect(photosByDay(shots, 'front').map((p) => p.id)).toEqual(['f1', 'f2b', 'f3']);
    expect(photosByDay(shots, 'front', 'f2').map((p) => p.id)).toEqual(['f1', 'f2', 'f3']);
  });

  it('gives the one of the day, the one before, and the first to hold against it', () => {
    expect(ids(photoView(shots, 'front', '2026-11-29'))).toEqual(['f3', 'f2b', 'f1']);
  });

  it('has nothing to hold against the first one', () => {
    expect(ids(photoView(shots, 'front', '2026-11-07'))).toEqual(['f1', undefined, undefined]);
  });

  it('gives the last one on a day without, to line up with', () => {
    expect(ids(photoView(shots, 'front', '2026-11-30'))).toEqual([undefined, 'f3', 'f1']);
    expect(ids(photoView(shots, 'back', '2026-11-30'))).toEqual([undefined, undefined, undefined]);
  });
});

describe('under a tab', () => {
  it('says what the day holds', () => {
    expect(underTab(index, 'scale', '2026-11-22', 'kg')).toEqual({ text: '75.5 kg', held: true });
    expect(underTab(index, 'tape', '2026-11-22', 'kg')).toEqual({ text: '2 measured', held: true });
    expect(underTab(index, 'photos', '2026-11-20', 'kg')).toEqual({ text: '2 photos', held: true });
  });

  it('says when it was last logged before that day', () => {
    const at = new Date(2026, 11, 1);
    expect(underTab(index, 'scale', '2026-11-30', 'kg', undefined, at)).toEqual({ text: 'Nov 29', held: false });
    expect(underTab(index, 'scale', '2026-11-28', 'kg', undefined, at)).toEqual({ text: 'Nov 22', held: false });
  });

  it('says nothing before the first one', () => {
    expect(underTab(index, 'scale', '2026-11-01', 'kg')).toBeNull();
  });

  it('says one photo, not one photos', () => {
    expect(underTab(indexDays(logOf({}, [photo('p', 'back', '2026-11-20')])), 'photos', '2026-11-20', 'kg')?.text).toBe('1 photo');
  });
});

describe('against the weigh-in before', () => {
  const at = new Date(2026, 11, 1);

  it('names the day and the difference in the unit shown', () => {
    expect(againstLast(weights, '2026-11-30', 71.9, 'kg', at)).toBe('0.4 kg over Nov 29');
    expect(againstLast(weights, '2026-11-29', 71.5, 'kg', at)).toBe('4 kg under Nov 22');
    expect(againstLast(weights, '2026-11-30', 71.5, 'kg', at)).toBe('Same as Nov 29');
    expect(againstLast(weights, '2026-11-30', 71.9, 'lb', at)).toBe('0.9 lb over Nov 29');
  });

  it('has nothing to compare the first one with', () => {
    expect(againstLast(weights, '2026-11-22', 75.5, 'kg', at)).toBe('Your first weigh-in');
    expect(againstLast([], '2026-11-30', 80, 'kg', at)).toBe('Drag to your weight');
  });
});

it('lists each day once in History, and every value of the chosen kind', () => {
  expect(historyRows(index, 'weight')).toEqual([
    { key: 'w3', day: '2026-11-29', id: 'w3', value: 71.5, photos: 0, tapes: 0 },
    { key: 'w2', day: '2026-11-22', id: 'w2', value: 75.5, photos: 0, tapes: 2 },
    { key: 'w1', day: '2026-11-22', id: 'w1', value: 76, photos: 0, tapes: 0 },
    { key: '2026-11-20', day: '2026-11-20', photos: 2, tapes: 0 },
  ]);
});

it('asks before deleting, naming what goes', () => {
  const at = new Date(2026, 11, 1);
  const { weight, waist, neck } = shownOf(index, '2026-11-22').entries;
  expect(deleteQuestion([entryRow('weight', weight!)], '2026-11-22', 'kg', at)).toBe('Delete 75.5 kg from Nov 22?');
  expect(deleteQuestion([entryRow('waist', waist!)], '2026-11-22', 'kg', at)).toBe('Delete waist, 86.5 cm, from Nov 22?');
  expect(deleteQuestion([entryRow('waist', waist!), entryRow('neck', neck!)], '2026-11-22', 'kg', at)).toBe('Delete 2 tapes from Nov 22?');
});

describe('rowsFor', () => {
  it('adds a new value now', () => {
    expect(rowsFor(index, { tab: 'scale', day: null, values: { weight: 81 } }, now)).toEqual({ remove: [], add: [{ kind: 'weight', value: 81, at: now.toISOString() }] });
  });

  it('is on the new today after midnight', () => {
    const later = new Date('2026-12-01T00:05:00');
    expect(rowsFor(index, { tab: 'scale', day: null, values: { weight: 81 } }, later).add[0].at).toBe(later.toISOString());
  });

  it('fills an empty past day at this time of day', () => {
    expect(rowsFor(index, { tab: 'scale', day: '2026-11-25', values: { weight: 81 } }, now).add[0].at).toBe(new Date('2026-11-25T19:30:00').toISOString());
  });

  it('replaces only the value shown, at its own time', () => {
    expect(rowsFor(index, { tab: 'scale', day: '2026-11-22', values: { weight: 85 } }, now)).toEqual({
      remove: [{ id: 'w2', kind: 'weight', value: 75.5, at: log.entries.weight[1].loggedAt }],
      add: [{ kind: 'weight', value: 85, at: log.entries.weight[1].loggedAt }],
    });
    expect(rowsFor(index, { tab: 'scale', day: '2026-11-22', values: { weight: 85 }, pinned: 'w1' }, now).remove.map((r) => r.id)).toEqual(['w1']);
  });

  it('writes only the tapes that changed', () => {
    const { remove, add } = rowsFor(index, { tab: 'tape', day: '2026-11-22', values: { waist: 86, chest: 100 } }, now);
    expect(remove.map((r) => r.id)).toEqual(['t2']);
    expect(add).toHaveLength(2);
  });

  it('moves everything the tab shows that day, changed or not', () => {
    const { remove, add } = rowsFor(index, { tab: 'tape', day: '2026-11-22', to: '2026-11-24', values: { waist: 86 } }, now);
    expect(remove.map((r) => r.id).sort()).toEqual(['t1', 't2']);
    const at = new Date('2026-11-24T08:00:00').toISOString();
    expect(add).toEqual([
      { kind: 'waist', value: 86, at },
      { kind: 'neck', value: 38, at },
    ]);
  });

  it('never moves a value later than now', () => {
    const { add } = rowsFor(index, { tab: 'scale', day: '2026-11-22', to: '2026-11-30', values: {} }, now);
    expect(add[0].at).toBe(now.toISOString());
  });
});

describe('pinnedAfter', () => {
  const row = (id: string, kind: MeasureKind) => ({ id, kind, value: 80, at: '2026-11-22T08:00:00.000Z' });

  it('keeps showing the value just saved, even with a newer one that day', () => {
    expect(pinnedAfter([row('w1', 'weight')], [row('w9', 'weight')], 'w1')).toBe('w9');
    expect(pinnedAfter([row('w3', 'weight')], [row('w9', 'weight')], undefined)).toBe('w9');
  });

  it('follows the kind that was pinned when several are saved', () => {
    expect(pinnedAfter([row('n1', 'neck'), row('t1', 'waist')], [row('n9', 'neck'), row('t9', 'waist')], 't1')).toBe('t9');
  });

  it('pins nothing after a delete', () => {
    expect(pinnedAfter([row('w1', 'weight')], [], 'w1')).toBeUndefined();
  });
});
