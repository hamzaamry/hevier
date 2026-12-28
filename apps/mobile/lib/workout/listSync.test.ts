import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createListSync } from './listSync';

// Promises finished by hand, to choose what overlaps.
function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (e: Error) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}
const settle = () => new Promise((resolve) => setTimeout(resolve));

function setup() {
  const loads: ReturnType<typeof deferred<string>>[] = [];
  const shown: string[] = [];
  const sync = createListSync(
    () => {
      loads.push(deferred<string>());
      return loads[loads.length - 1].promise;
    },
    (list) => shown.push(list)
  );
  return { ...sync, loads, shown };
}

beforeEach(() => void vi.spyOn(console, 'warn').mockImplementation(() => {}));
afterEach(() => vi.restoreAllMocks());

describe('createListSync', () => {
  it('shows only the newest load', async () => {
    const { reload, loads, shown } = setup();
    reload();
    reload();
    loads[1].resolve('new');
    await settle();
    loads[0].resolve('old');
    await settle();
    expect(shown).toEqual(['new']);
  });

  it('does not load again after a change is saved: the screen already shows it', async () => {
    const { reload, save, loads } = setup();
    reload();
    loads[0].resolve('list');
    await settle();
    save(Promise.resolve());
    await settle();
    expect(loads).toHaveLength(1);
  });

  it('drops a load that a change overtook, and loads again once every change is saved', async () => {
    const { reload, save, loads, shown } = setup();
    const [fold, drop] = [deferred<void>(), deferred<void>()];
    reload();
    save(fold.promise);
    save(drop.promise);
    loads[0].resolve('before the changes');
    fold.resolve();
    await settle();
    expect(loads).toHaveLength(1); // the drop is still being saved
    drop.resolve();
    await settle();
    loads[1].resolve('saved');
    await settle();
    expect(shown).toEqual(['saved']);
  });

  it('a reload asked for during a save runs after it', async () => {
    const { reload, save, loads } = setup();
    const fold = deferred<void>();
    save(fold.promise);
    reload();
    expect(loads).toHaveLength(0);
    fold.resolve();
    await settle();
    expect(loads).toHaveLength(1);
  });

  it('goes back to what is saved when a change fails', async () => {
    const { save, loads, shown } = setup();
    save(Promise.reject(new Error('disk full')));
    await settle();
    loads[0].resolve('saved');
    await settle();
    expect(shown).toEqual(['saved']);
  });

  it('a failed load is tried again after the next change', async () => {
    const { reload, save, loads, shown } = setup();
    reload();
    loads[0].reject(new Error('busy'));
    await settle();
    save(Promise.resolve());
    await settle();
    loads[1].resolve('saved');
    await settle();
    expect(shown).toEqual(['saved']);
  });
});
