import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeDb, freshDb, raw, rows } from '@/db/testDb';

vi.mock('@/db/client', () => ({ getDb: async () => fakeDb }));
vi.mock('expo-crypto', () => ({ randomUUID: () => crypto.randomUUID() }));
const invalidateHistory = vi.fn();
vi.mock('@/db/historyCache', () => ({ invalidateHistory }));

const { deleteMeasure, deleteProgressPhoto, getBodyLog, getTracked, saveBodyLog, saveTracked } = await import('./body');
const { setString } = await import('@/db/appState/appState');

const count = (table: string) => rows<{ n: number }>(`SELECT COUNT(*) AS n FROM ${table}`)[0].n;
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
    await saveBodyLog({ at, values: { weight: 80 }, photos: {} });
    expect(invalidateHistory).toHaveBeenCalledTimes(1);
    await deleteMeasure('weight', (await getBodyLog()).entries.weight[0].id);
    expect(invalidateHistory).toHaveBeenCalledTimes(2);
  });

  it('deletes one measurement or photo', async () => {
    await saveBodyLog({ at, values: { waist: 85, arms: 36 }, photos: { front: 'a.jpg', back: 'b.jpg' } });
    const log = await getBodyLog();
    await deleteMeasure('waist', log.entries.waist[0].id);
    await deleteProgressPhoto(log.photos.find((p) => p.pose === 'front')!.id);
    const after = await getBodyLog();
    expect([after.entries.waist.length, after.entries.arms.length]).toEqual([0, 1]);
    expect(after.photos.map((p) => p.file)).toEqual(['b.jpg']);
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
