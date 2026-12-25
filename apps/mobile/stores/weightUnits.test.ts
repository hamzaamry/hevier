import { beforeEach, expect, it, vi } from 'vitest';

import type { UnitSettings } from '@/lib/format/weightUnit';

let resolveRead: (s: UnitSettings) => void = () => {};
const saveUnits = vi.fn(async (_u: Pick<UnitSettings, 'lb' | 'kg'>) => {});
const saveApp = vi.fn(async (_u: string) => {});
vi.mock('@/db/weightUnits/weightUnits', () => ({
  getUnitSettings: () => new Promise<UnitSettings>((r) => (resolveRead = r)),
  saveExerciseUnits: (u: Pick<UnitSettings, 'lb' | 'kg'>) => saveUnits(u),
  saveAppUnit: (u: string) => saveApp(u),
  startAppUnit: async (u: string) => u,
}));

beforeEach(() => {
  vi.resetModules();
  saveUnits.mockClear();
  saveApp.mockClear();
});

it('a switch made before the saved lists are read keeps the others', async () => {
  const { toggleWeightUnit, weightUnitOf } = await import('./weightUnits');
  toggleWeightUnit('b');
  expect(saveUnits).not.toHaveBeenCalled();
  resolveRead({ app: 'kg', lb: ['a'], kg: [] });
  await vi.waitFor(() => expect(saveUnits).toHaveBeenCalledWith({ lb: ['a', 'b'], kg: [] }));
  expect(weightUnitOf('a')).toBe('lb');
  expect(weightUnitOf('b')).toBe('lb');
});

it('in an lb app an exercise switches to kg, and every other exercise follows the app', async () => {
  const { toggleWeightUnit, weightUnitOf, appUnitNow } = await import('./weightUnits');
  weightUnitOf('x'); // starts the load
  resolveRead({ app: 'lb', lb: [], kg: [] });
  await vi.waitFor(() => expect(appUnitNow()).toBe('lb'));
  toggleWeightUnit('m');
  await vi.waitFor(() => expect(saveUnits).toHaveBeenCalledWith({ lb: [], kg: ['m'] }));
  expect(weightUnitOf('m')).toBe('kg');
  expect(weightUnitOf('x')).toBe('lb');
});

it('changing the app unit before the load does not drop the switched exercises', async () => {
  const { setAppUnit, weightUnitOf } = await import('./weightUnits');
  setAppUnit('lb');
  expect(saveApp).not.toHaveBeenCalled();
  resolveRead({ app: 'kg', lb: [], kg: ['m'] });
  await vi.waitFor(() => expect(saveApp).toHaveBeenCalledWith('lb'));
  expect(weightUnitOf('m')).toBe('kg');
  expect(weightUnitOf('other')).toBe('lb');
  expect(saveUnits).not.toHaveBeenCalled();
});
