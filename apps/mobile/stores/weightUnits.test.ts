import { expect, it, vi } from 'vitest';

let resolveRead: (ids: string[]) => void = () => {};
const save = vi.fn(async (_ids: string[]) => {});
vi.mock('@/db/weightUnits/weightUnits', () => ({
  getLbExercises: () => new Promise<string[]>((r) => (resolveRead = r)),
  saveLbExercises: (ids: string[]) => save(ids),
}));

const { toggleWeightUnit, weightUnitOf } = await import('./weightUnits');

it('a switch made before the saved list is read keeps the others', async () => {
  toggleWeightUnit('b');
  expect(save).not.toHaveBeenCalled();
  resolveRead(['a']);
  await vi.waitFor(() => expect(save).toHaveBeenCalledWith(['a', 'b']));
  expect(weightUnitOf('a')).toBe('lb');
  expect(weightUnitOf('b')).toBe('lb');
});
