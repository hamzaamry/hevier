import { describe, expect, it } from 'vitest';
import { MEASURE_KINDS } from '@/constants/body';
import type { MeasureEntry, MeasureKind, Pose, ProgressPhoto } from '@/types/body';
import {
  bodyLogs,
  changeRow,
  comparablePose,
  entryBefore,
  entryNear,
  lastPhotos,
  periodStats,
  photoDays,
  rowIds,
  timeApart,
  trainingBetween,
} from './bodyStats';

const at = (month: number, day: number, hour = 9) => new Date(2026, month - 1, day, hour).toISOString();
const entry = (month: number, day: number, value: number): MeasureEntry => ({ id: `${month}-${day}`, loggedAt: at(month, day), value });
const photo = (month: number, day: number, pose: Pose, hour = 9): ProgressPhoto => ({ id: `${pose}${month}-${day}-${hour}`, pose, takenAt: at(month, day, hour), file: 'x.jpg' });
const log = (some: Partial<Record<MeasureKind, MeasureEntry[]>>) =>
  ({ ...Object.fromEntries(MEASURE_KINDS.map((k) => [k, []])), ...some }) as Record<MeasureKind, MeasureEntry[]>;

describe('table rows', () => {
  it('show both values and the change', () => {
    expect(changeRow('weight', 81.6, 78.9, 'kg')).toEqual({ kind: 'weight', label: 'Weight', unit: 'kg', first: '81.6', now: '78.9', change: '−2.7' });
    expect(changeRow('waist', 85, null, 'cm')).toMatchObject({ first: '85', now: '-', change: '-' });
  });
});

describe('periodStats', () => {
  it('gives the pace, the lowest and the highest', () => {
    expect(periodStats([entry(10, 29, 79), entry(10, 15, 78.4), entry(10, 1, 81)], 'kg')).toEqual({ perWeek: '−0.5 kg', lowest: '78.4 kg', highest: '81 kg' });
  });

  it('has no pace for values a few days or hours apart', () => {
    expect(periodStats([entry(12, 26, 225.425), entry(10, 26, 231.14)], 'in')?.perWeek).toBe('−0.26 in');
    expect(periodStats([entry(10, 4, 79), entry(10, 1, 81)], 'kg')?.perWeek).toBe('-');
    expect(periodStats([entry(10, 1, 79), entry(10, 1, 81)], 'kg')?.perWeek).toBe('-');
    expect(periodStats([entry(10, 1, 79)], 'kg')).toBeNull();
  });
});

describe('entries by day', () => {
  const entries = [entry(12, 20, 78), entry(12, 10, 79), entry(11, 1, 80)];

  it('entryNear takes the closest within the limit', () => {
    expect(entryNear(entries, '2026-12-13', 7)?.value).toBe(79);
    expect(entryNear(entries, '2026-12-10')?.value).toBe(79);
    expect(entryNear(entries, '2026-12-11')).toBeNull();
    expect(entryNear(entries, '2026-11-20', 7)).toBeNull();
  });

  it('entryBefore takes only an earlier one, never the log being edited', () => {
    expect(entryBefore(entries, new Date(at(12, 20)))?.value).toBe(79);
    expect(entryBefore(entries, new Date(at(12, 20, 10)))?.value).toBe(78);
    expect(entryBefore(entries, new Date(at(12, 20, 10)), entries[0].id)?.value).toBe(79);
    expect(entryBefore(entries, new Date(at(10, 1)))).toBeNull();
  });
});

describe('photos', () => {
  const photos = [photo(12, 1, 'front', 18), photo(12, 1, 'front', 9), photo(12, 1, 'back'), photo(10, 1, 'side')];

  it('make one row a day with the newest of each pose', () => {
    const days = photoDays(photos);
    expect(days.map((d) => d.day)).toEqual(['2026-12-01', '2026-10-01']);
    expect(days[0].photos.front?.takenAt).toBe(at(12, 1, 18));
    expect(days[0].photos.side).toBeUndefined();
  });

  it('comparablePose needs two photos of one pose', () => {
    expect(comparablePose([photo(12, 1, 'front'), photo(12, 1, 'back')])).toBeUndefined();
    expect(comparablePose([photo(12, 1, 'back'), photo(11, 1, 'back'), photo(12, 1, 'front')])).toBe('back');
  });

  it('lastPhotos finds each pose before a time, without the edited log', () => {
    expect(Object.keys(lastPhotos(photos, new Date(at(12, 2)))).sort()).toEqual(['back', 'front', 'side']);
    expect(Object.keys(lastPhotos(photos, new Date(at(11, 1))))).toEqual(['side']);
    const edited = { at: at(12, 1, 18), entries: {}, photos: { front: photos[0] } };
    expect(lastPhotos(photos, new Date(at(12, 2)), edited).front?.takenAt).toBe(at(12, 1, 9));
  });
});

describe('bodyLogs', () => {
  const entries = log({ weight: [entry(12, 1, 78), entry(10, 1, 80)], waist: [{ ...entry(12, 1, 85), id: 'waist' }] });

  it('groups what was saved at the same time, newest first', () => {
    const logs = bodyLogs({ entries, photos: [photo(12, 1, 'front'), photo(11, 1, 'back')], tracked: [] });
    expect(logs.map((l) => [l.at, ...rowIds(l)])).toEqual([
      [at(12, 1), '12-1', 'waist', 'front12-1-9'],
      [at(11, 1), 'back11-1-9'],
      [at(10, 1), '10-1'],
    ]);
  });

  it('never drops a second value with the same time', () => {
    const twice = log({ weight: [entry(12, 1, 78), { ...entry(12, 1, 79), id: 'b' }] });
    expect(bodyLogs({ entries: twice, photos: [], tracked: [] }).map(rowIds)).toEqual([['12-1'], ['b']]);
  });
});

describe('between two dates', () => {
  it('timeApart picks days, weeks or months', () => {
    expect(timeApart(at(10, 3), at(10, 3, 20))).toBe('Same day');
    expect(timeApart(at(10, 3), at(10, 4))).toBe('1 day');
    expect(timeApart(at(10, 3), at(11, 28))).toBe('8 weeks');
    expect(timeApart(at(1, 1), at(6, 1))).toBe('5 months');
  });

  it('trainingBetween adds up the workouts inside', () => {
    const session = (month: number, volumeKg: number) => ({ startTime: at(month, 5), durationSeconds: 3600, volumeKg, reps: 0 });
    expect(trainingBetween([session(9, 1), session(10, 100), session(11, 200)], at(10, 1), at(11, 28))).toEqual({ workouts: 2, durationSeconds: 7200, volumeKg: 300 });
  });
});
