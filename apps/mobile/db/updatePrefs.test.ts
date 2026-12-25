import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeDb, freshDb } from '@/db/testDb';

vi.mock('@/db/client', () => ({ getDb: async () => fakeDb }));

const { getAutoCheck, getLastCheck, setAutoCheck, setLastCheck } = await import('./updatePrefs');
const { setString } = await import('@/db/appState/appState');
const { STORAGE_KEYS } = await import('@/constants/storage');

beforeEach(async () => {
  await freshDb();
});

describe('automatic update check', () => {
  it('is on until it is turned off', async () => {
    expect(await getAutoCheck()).toBe(true);
    await setAutoCheck(false);
    expect(await getAutoCheck()).toBe(false);
    await setAutoCheck(true);
    expect(await getAutoCheck()).toBe(true);
  });
});

describe('last update check', () => {
  it('is null until one succeeds, then the time saved', async () => {
    expect(await getLastCheck()).toBeNull();
    await setLastCheck(1_700_000_000_000);
    expect(await getLastCheck()).toBe(1_700_000_000_000);
  });

  it('reads garbage as null', async () => {
    await setString(STORAGE_KEYS.updateLastCheck, 'soon');
    expect(await getLastCheck()).toBeNull();
  });
});
