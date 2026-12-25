import catalogueJson from '@hevier/catalogue/exercises.json';
import { describe, expect, it } from 'vitest';

import type { CatalogueEntry } from '@/types/import';
import { HEVY_CATALOGUE_MAP } from '@/lib/import/hevyCatalogueMap';
import { HEVY_OFFICIAL_NAMES } from './hevyOfficialNames';
import { planLibrary } from './planLibrary';

const ALL = catalogueJson as unknown as CatalogueEntry[];

function entry(over: Partial<CatalogueEntry>): CatalogueEntry {
  return {
    id: 'x1',
    name: 'dumbbell bench press',
    bodyPart: 'chest',
    equipment: 'dumbbell',
    target: 'pectorals',
    secondaryMuscles: [],
    category: 'strength',
    description: null,
    instructions: [],
    ...over,
  };
}

describe('planLibrary', () => {
  it('gives every catalogue entry exactly one row, with a name of its own', () => {
    const rows = planLibrary(ALL, []);
    expect(rows).toHaveLength(ALL.length);
    expect(new Set(rows.map((r) => r.name)).size).toBe(ALL.length);
    expect(new Set(rows.map((r) => r.entry.id)).size).toBe(ALL.length);
  });

  it("names an exercise as Hevy does, and types it from the entry", () => {
    const rows = planLibrary(ALL, []);
    const bench = rows.find((r) => r.entry.id === '0025');
    expect(bench).toMatchObject({ name: 'Bench Press (Barbell)', type: 'weight_reps' });
    const run = planLibrary([entry({ id: 'r1', name: 'run', category: 'cardio', equipment: null })], []);
    expect(run[0].type).toBe('distance_duration');
  });

  it('skips an entry some exercise is already linked to', () => {
    const rows = planLibrary(ALL, [{ name: 'Whatever', catalogueId: '0025' }]);
    expect(rows).toHaveLength(ALL.length - 1);
    expect(rows.some((r) => r.entry.id === '0025')).toBe(false);
  });

  it("keeps a user's own exercise name and puts #2 on the library one", () => {
    const rows = planLibrary(ALL, [{ name: 'Bench Press (Barbell)', catalogueId: null }]);
    expect(rows.find((r) => r.entry.id === '0025')?.name).toBe('Bench Press (Barbell) #2');
  });

  it("never gives an entry a Hevy official name the curated map sends to another entry", () => {
    for (const { name, entry } of planLibrary(ALL, [])) {
      if (HEVY_OFFICIAL_NAMES[entry.id] !== name) continue; // only the official names: they come from openGym's map, not from the hand-checked one
      const mapped = Object.hasOwn(HEVY_CATALOGUE_MAP, name) ? HEVY_CATALOGUE_MAP[name] : undefined;
      if (typeof mapped === 'string') expect([name, entry.id]).toEqual([name, mapped]);
    }
    const names = new Map(planLibrary(ALL, []).map((r) => [r.entry.id, r.name]));
    expect(names.get('2330')).not.toBe('Lat Pulldown (Cable)'); // the map sends it to 0150
    expect(names.get('0218')).not.toBe('Seated Cable Row - V Grip (Cable)');
  });

  it("treats a user's exercise name as taken whatever its case or spacing", () => {
    const rows = planLibrary(ALL, [{ name: ' bench press (barbell) ', catalogueId: null }]);
    expect(rows.find((r) => r.entry.id === '0025')?.name).toBe('Bench Press (Barbell) #2');
  });

  it('plans nothing when every entry already has its row', () => {
    const rows = planLibrary(ALL, []);
    expect(planLibrary(ALL, rows.map((r) => ({ name: r.name, catalogueId: r.entry.id })))).toEqual([]);
  });

  it('numbers two entries that would get the same name', () => {
    const rows = planLibrary([entry({ id: 'a' }), entry({ id: 'b' })], []);
    expect(rows.map((r) => r.name)).toEqual(['Bench Press (Dumbbell)', 'Bench Press (Dumbbell) #2']);
  });
});
