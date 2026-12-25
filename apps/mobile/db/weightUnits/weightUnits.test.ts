import { beforeEach, describe, expect, it, vi } from 'vitest';

import { fakeDb, freshDb, rows } from '@/db/testDb';

vi.mock('@/db/client', () => ({ getDb: async () => fakeDb }));

const { getLbExercises, saveLbExercises, getUnitSettings, saveExerciseUnits, saveAppUnit, startAppUnit } = await import('./weightUnits');
const { setString } = await import('@/db/appState/appState');

const saved = () => rows<{ value: string }>("SELECT value FROM app_state WHERE key = 'weightUnit.lb'");

beforeEach(async () => {
  await freshDb();
});

describe('exercises logged in pounds', () => {
  it('is none until one is switched', async () => {
    expect(await getLbExercises()).toEqual([]);
  });

  it('keeps the switched exercises', async () => {
    await saveLbExercises(['a', 'b']);
    expect(await getLbExercises()).toEqual(['a', 'b']);
  });

  it('removes the saved list when none is left', async () => {
    await saveLbExercises(['a']);
    await saveLbExercises([]);
    expect(saved()).toEqual([]);
    expect(await getLbExercises()).toEqual([]);
  });

  it('reads a damaged value as none', async () => {
    await setString('weightUnit.lb', 'not json');
    expect(await getLbExercises()).toEqual([]);
    await setString('weightUnit.lb', '{"a":1}');
    expect(await getLbExercises()).toEqual([]);
  });

  it('fails when the database cannot be read, so the list is never saved over', async () => {
    const spy = vi.spyOn(fakeDb, 'getFirstAsync').mockRejectedValueOnce(new Error('locked'));
    await expect(getLbExercises()).rejects.toThrow('locked');
    spy.mockRestore();
  });

  it('reads kg for the app until a unit is saved', async () => {
    expect(await getUnitSettings()).toEqual({ app: 'kg', lb: [], kg: [] });
    await saveAppUnit('lb');
    await saveExerciseUnits({ lb: ['a'], kg: ['b'] });
    expect(await getUnitSettings()).toEqual({ app: 'lb', lb: ['a'], kg: ['b'] });
  });

  it('reads a damaged app unit as kg', async () => {
    await setString('weightUnit.app', 'stone');
    expect((await getUnitSettings()).app).toBe('kg');
  });

  it('sets the starting unit only once', async () => {
    expect(await startAppUnit('lb')).toBe('lb');
    expect(await startAppUnit('kg')).toBe('lb');
    await saveAppUnit('kg');
    expect(await startAppUnit('lb')).toBe('kg');
  });
});
