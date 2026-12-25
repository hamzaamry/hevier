import catalogueJson from '@hevier/catalogue/exercises.json';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { fakeDb, freshDb, raw, rows } from '@/db/testDb';
import { planLibrary } from '@/lib/library/planLibrary';
import type { CatalogueEntry } from '@/types/import';

const ALL = catalogueJson as unknown as CatalogueEntry[];
const calls = vi.hoisted(() => ({ catalogueLoads: 0, breakPlan: false }));

vi.mock('@/db/client', () => ({ getDb: async () => fakeDb }));
vi.mock('expo-crypto', () => {
  let n = 0;
  return { randomUUID: () => `id${++n}` };
});
vi.mock('expo-application', () => ({ nativeApplicationVersion: '1.2.0' }));
vi.mock('@/lib/import/catalogueEntries', async (importOriginal) => {
  const real = await importOriginal<typeof import('@/lib/import/catalogueEntries')>();
  return {
    ...real,
    allCatalogueEntries: async () => {
      calls.catalogueLoads++;
      return real.allCatalogueEntries();
    },
  };
});
vi.mock('@/lib/library/planLibrary', async (importOriginal) => {
  const real = await importOriginal<typeof import('@/lib/library/planLibrary')>();
  return {
    planLibrary: (...args: Parameters<typeof real.planLibrary>) => {
      const plan = real.planLibrary(...args);
      if (calls.breakPlan && plan.length > 2) plan[2] = { ...plan[2], name: plan[0].name }; // a duplicate name: the database refuses it
      return plan;
    },
  };
});

const count = () => rows<{ n: number }>('SELECT COUNT(*) AS n FROM exercises')[0].n;
const marker = () => rows<{ value: string }>("SELECT value FROM app_state WHERE key = 'library.seededFor'")[0]?.value;
// A new "launch": the module's memory of having seeded is gone, the database stays.
async function launch() {
  vi.resetModules();
  return (await import('./seedLibrary')).libraryReady;
}

beforeEach(async () => {
  calls.catalogueLoads = 0;
  calls.breakPlan = false;
  await freshDb({ realTransactions: true });
});

describe('libraryReady', () => {
  it('puts the whole catalogue in a fresh database, as library exercises', async () => {
    await (await launch())();
    expect(count()).toBe(3 + ALL.length); // Football, Tennis, Hiking, and the library
    expect(marker()).toBe('1.2.0');
    const bench = rows<Record<string, unknown>>("SELECT * FROM exercises WHERE catalogue_id = '0025'")[0];
    expect(bench).toMatchObject({ name: 'Bench Press (Barbell)', type: 'weight_reps', is_custom: 0, user_created: 0, body_part: 'chest' });
    expect(bench.target_muscle).not.toBeNull();
    expect(JSON.parse(String(bench.instructions)).length).toBeGreaterThan(0);
  });

  it('does nothing the second time, not even loading the catalogue', async () => {
    await (await launch())();
    const loads = calls.catalogueLoads;
    await (await launch())();
    expect(count()).toBe(3 + ALL.length);
    expect(calls.catalogueLoads).toBe(loads);
  });

  it('adds only what a phone with part of the library is missing, and renames nothing', async () => {
    const have = planLibrary(ALL, []).slice(0, 100);
    for (const [i, row] of have.entries()) {
      raw.run('INSERT INTO exercises (id, name, type, catalogue_id, is_custom) VALUES (?, ?, ?, ?, 0)', [`old${i}`, row.name, row.type, row.entry.id]);
    }
    await (await launch())();
    expect(count()).toBe(3 + ALL.length);
    expect(rows<{ name: string }>('SELECT name FROM exercises WHERE id LIKE ?', ['old%']).map((r) => r.name).sort()).toEqual(have.map((r) => r.name).sort());
  });

  it('adds a missing entry after an app update, leaving the rest alone', async () => {
    await (await launch())();
    raw.run("DELETE FROM exercises WHERE catalogue_id = '0025'");
    raw.run("UPDATE app_state SET value = '1.1.0' WHERE key = 'library.seededFor'");
    await (await launch())();
    expect(count()).toBe(3 + ALL.length);
    expect(marker()).toBe('1.2.0');
  });

  it('keeps nothing, and no marker, when a row is refused, then works next time', async () => {
    calls.breakPlan = true;
    await expect((await launch())()).rejects.toThrow();
    expect(count()).toBe(3);
    expect(marker()).toBeUndefined();
    calls.breakPlan = false;
    await (await launch())();
    expect(count()).toBe(3 + ALL.length);
  });

  it('runs one seeding for two callers at once', async () => {
    const libraryReady = await launch();
    expect(libraryReady()).toBe(libraryReady());
    await Promise.all([libraryReady(), libraryReady()]);
    expect(count()).toBe(3 + ALL.length);
    expect(calls.catalogueLoads).toBe(1);
  });
});
