import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeDb, freshDb, raw, rows } from '@/db/testDb';

vi.mock('@/db/client', () => ({ getDb: async () => fakeDb }));
vi.mock('expo-crypto', () => ({ randomUUID: () => crypto.randomUUID() }));
const invalidateHistory = vi.fn();
vi.mock('@/db/historyCache', () => ({ invalidateHistory }));

const { deleteBodyLog, deleteProgressPhoto, getBodyLog, getTracked, replaceBodyLog, saveBodyLog, saveTracked } = await import('./body');
const { bodyLogs } = await import('@/lib/stats/bodyStats');
const { setString } = await import('@/db/appState/appState');

const count = (table: string) => rows<{ n: number }>(`SELECT COUNT(*) AS n FROM ${table}`)[0].n;
const savedLogs = async () => bodyLogs(await getBodyLog());
const at = new Date('2026-12-19T09:00:00Z');

beforeEach(async () => {
  invalidateHistory.mockClear();
  await freshDb({ realTransactions: true });
});

describe('body log', () => {
  it('saves only what was entered, all at the same time', async () => {
    await saveBodyLog({ at, values: { weight: 78.4, waist: 85.5 }, photos: { front: 'a.jpg' } });
    const log = await getBodyLog();
    expect(log.entries.weight).toMatchObject([{ loggedAt: at.toISOString(), value: 78.4 }]);
    expect(log.entries.waist).toMatchObject([{ loggedAt: at.toISOString(), value: 85.5 }]);
    expect(log.entries.chest).toEqual([]);
    expect(log.photos).toMatchObject([{ pose: 'front', takenAt: at.toISOString(), file: 'a.jpg' }]);
  });

  it('keeps two logs of the same day, newest first', async () => {
    await saveBodyLog({ at, values: { waist: 86 }, photos: {} });
    await saveBodyLog({ at: new Date('2026-12-19T19:00:00Z'), values: { waist: 85 }, photos: {} });
    expect((await getBodyLog()).entries.waist.map((e) => e.value)).toEqual([85, 86]);
  });

  it('shows the body weights logged before the update', async () => {
    raw.exec("INSERT INTO body_weights (id, logged_at, weight_kg) VALUES ('old', '2026-10-03T09:00:00Z', 81.6)");
    expect((await getBodyLog()).entries.weight).toEqual([{ id: 'old', loggedAt: '2026-10-03T09:00:00Z', value: 81.6 }]);
  });

  it('writes nothing when a part fails', async () => {
    raw.exec('DROP TABLE progress_photos');
    await expect(saveBodyLog({ at, values: { weight: 80, waist: 85 }, photos: { front: 'a.jpg' } })).rejects.toThrow();
    expect([count('body_weights'), count('measurements')]).toEqual([0, 0]);
    expect(invalidateHistory).not.toHaveBeenCalled();
  });

  it('refreshes the workout volumes only when the weight changes', async () => {
    await saveBodyLog({ at, values: { waist: 85 }, photos: {} });
    expect(invalidateHistory).not.toHaveBeenCalled();
    await saveBodyLog({ at: new Date('2026-12-20T09:00:00Z'), values: { weight: 80 }, photos: {} });
    expect(invalidateHistory).toHaveBeenCalledTimes(1);
    const [weight, waist] = await savedLogs();
    await deleteBodyLog(waist);
    expect(invalidateHistory).toHaveBeenCalledTimes(1);
    await deleteBodyLog(weight);
    expect(invalidateHistory).toHaveBeenCalledTimes(2);
  });

  it('deletes one photo', async () => {
    await saveBodyLog({ at, values: { waist: 85 }, photos: { front: 'a.jpg', back: 'b.jpg' } });
    await deleteProgressPhoto((await getBodyLog()).photos.find((p) => p.pose === 'front')!.id);
    const after = await getBodyLog();
    expect([after.entries.waist.length, ...after.photos.map((p) => p.file)]).toEqual([1, 'b.jpg']);
  });
});

describe('a saved log', () => {
  const later = new Date('2026-12-20T09:00:00Z');
  beforeEach(async () => {
    await saveBodyLog({ at, values: { weight: 80, waist: 85 }, photos: { front: 'a.jpg' } });
    await saveBodyLog({ at: later, values: { weight: 79 }, photos: {} });
    invalidateHistory.mockClear();
  });

  it('is replaced by what was changed, the others untouched', async () => {
    const [, old] = await savedLogs();
    await replaceBodyLog(old, { at: new Date('2026-12-18T09:00:00Z'), values: { waist: 84, arms: 36 }, photos: { side: 'b.jpg' } });
    const { entries, photos } = await getBodyLog();
    expect(entries.weight.map((e) => e.value)).toEqual([79]);
    expect([entries.waist, entries.arms].map((list) => list.map((e) => [e.value, e.loggedAt]))).toEqual([
      [[84, '2026-12-18T09:00:00.000Z']],
      [[36, '2026-12-18T09:00:00.000Z']],
    ]);
    expect(photos.map((p) => [p.pose, p.file])).toEqual([['side', 'b.jpg']]);
    // Its weight was removed.
    expect(invalidateHistory).toHaveBeenCalledTimes(1);
  });

  it('stays as it was when the change fails', async () => {
    const [, old] = await savedLogs();
    raw.exec("CREATE TRIGGER refuse BEFORE INSERT ON progress_photos BEGIN SELECT RAISE(ABORT, 'no'); END");
    await expect(replaceBodyLog(old, { at, values: { weight: 1 }, photos: { front: 'b.jpg' } })).rejects.toThrow();
    expect((await savedLogs())[1]).toEqual(old);
    expect(invalidateHistory).not.toHaveBeenCalled();
  });

  it('is deleted whole', async () => {
    const [kept, old] = await savedLogs();
    await deleteBodyLog(old);
    expect(await savedLogs()).toEqual([kept]);
    expect([count('body_weights'), count('measurements'), count('progress_photos')]).toEqual([1, 0, 0]);
  });
});

describe('tracked measurements', () => {
  it('start with waist, chest, arms and thighs', async () => {
    expect(await getTracked()).toEqual(['weight', 'waist', 'chest', 'arms', 'thighs']);
  });

  it('are kept, even when all are off', async () => {
    await saveTracked(['weight', 'neck']);
    expect(await getTracked()).toEqual(['weight', 'neck']);
    await saveTracked(['weight']);
    expect(await getTracked()).toEqual(['weight']);
  });

  it('hiding one keeps its history', async () => {
    await saveBodyLog({ at, values: { waist: 85 }, photos: {} });
    await saveTracked(['weight']);
    expect((await getBodyLog()).entries.waist).toHaveLength(1);
  });

  it('read a damaged value as the default', async () => {
    await setString('body.tracked', 'not json');
    expect(await getTracked()).toHaveLength(5);
  });
});
