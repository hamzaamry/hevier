import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeDb, freshDb, raw, rows } from '@/db/testDb';

vi.mock('@/db/client', () => ({ getDb: async () => fakeDb }));
vi.mock('expo-crypto', () => ({ randomUUID: () => crypto.randomUUID() }));
const invalidateHistory = vi.fn();
vi.mock('@/db/historyCache', () => ({ invalidateHistory }));

const { changeBody, getBodyLog, getTracked, saveTracked } = await import('./body');
const { setString } = await import('@/db/appState/appState');

const count = (table: string) => rows<{ n: number }>(`SELECT COUNT(*) AS n FROM ${table}`)[0].n;
const at = new Date('2026-12-19T09:00:00Z');
const waist = (value: number, time = at.toISOString()) => ({ kind: 'waist' as const, value, at: time });

beforeEach(async () => {
  invalidateHistory.mockClear();
  await freshDb({ realTransactions: true });
});

describe('body log', () => {
  it('comes newest first', async () => {
    await changeBody([], [waist(86), waist(85, '2026-12-19T19:00:00.000Z')]);
    expect((await getBodyLog()).entries.waist.map((e) => e.value)).toEqual([85, 86]);
  });

  it('shows the body weights logged before the update', async () => {
    raw.exec("INSERT INTO body_weights (id, logged_at, weight_kg) VALUES ('old', '2026-10-03T09:00:00Z', 81.6)");
    expect((await getBodyLog()).entries.weight).toEqual([{ id: 'old', loggedAt: '2026-10-03T09:00:00Z', value: 81.6 }]);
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
    await changeBody([], [waist(85)]);
    await saveTracked(['weight']);
    expect((await getBodyLog()).entries.waist).toHaveLength(1);
  });

  it('read a damaged value as the default', async () => {
    await setString('body.tracked', 'not json');
    expect(await getTracked()).toHaveLength(5);
  });
});

describe('changeBody', () => {
  const weight = (value: number, time = at) => ({ kind: 'weight' as const, value, at: time.toISOString() });

  it('adds values and photos, and gives back their rows', async () => {
    const added = await changeBody([], [weight(80), { kind: 'waist', value: 85, at: at.toISOString() }, { pose: 'front', file: 'a.jpg', at: at.toISOString() }]);
    const log = await getBodyLog();
    expect(added.map((r) => r.id)).toEqual([log.entries.weight[0].id, log.entries.waist[0].id, log.photos[0].id]);
  });

  it('is undone by the same call the other way round', async () => {
    const [old] = await changeBody([], [weight(80)]);
    const added = await changeBody([old], [weight(75)]);
    expect((await getBodyLog()).entries.weight.map((e) => e.value)).toEqual([75]);
    await changeBody(added, [old]);
    expect((await getBodyLog()).entries.weight).toMatchObject([{ value: 80, loggedAt: at.toISOString() }]);
  });

  it('writes nothing when a part fails', async () => {
    raw.exec('DROP TABLE progress_photos');
    await expect(changeBody([], [weight(80), waist(85), { pose: 'front', file: 'a.jpg', at: at.toISOString() }])).rejects.toThrow();
    expect([count('body_weights'), count('measurements')]).toEqual([0, 0]);
    expect(invalidateHistory).not.toHaveBeenCalled();
  });

  it('leaves another value of that day alone', async () => {
    const [, evening] = await changeBody([], [weight(80), weight(81, new Date('2026-12-19T19:00:00Z'))]);
    await changeBody([evening], []);
    expect((await getBodyLog()).entries.weight.map((e) => e.value)).toEqual([80]);
  });

  it('keeps the old value when the new one cannot be written', async () => {
    const [old] = await changeBody([], [weight(80)]);
    await expect(changeBody([old], [{ ...weight(75), value: null as unknown as number }])).rejects.toThrow();
    expect((await getBodyLog()).entries.weight.map((e) => e.value)).toEqual([80]);
  });

  it('refreshes the workouts only when a weight changed', async () => {
    const [row] = await changeBody([], [waist(85)]);
    await changeBody([row], []);
    expect(invalidateHistory).not.toHaveBeenCalled();
    const [kg] = await changeBody([], [weight(80)]);
    await changeBody([kg], []);
    expect(invalidateHistory).toHaveBeenCalledTimes(2);
  });
});
