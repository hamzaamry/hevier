import type { ExerciseType } from '@/types/exercise';
import { HEVY_CATALOGUE_MAP, type CustomExerciseInfo } from './hevyCatalogueMap';

// An exercise already in the app's database.
export type ExistingExercise = { id: string; name: string; catalogueId: string | null };

// An exercise the import has to create: linked to the catalogue entry Hevy's title maps
// to, or custom (with its muscles when Hevier knows them).
export type NewExercise = { name: string; type: ExerciseType; catalogueId: string | null; info: CustomExerciseInfo | null };

// `ids`: Hevy title (see keyOf) -> the existing exercise to use. `create`: one entry per
// exercise to make. `unmatched`: the names of the new exercises with no catalogue entry.
export type ExerciseMatch = { ids: Map<string, string>; create: NewExercise[]; unmatched: string[] };

// How Hevy titles are compared: ignoring case and surrounding spaces.
export function keyOf(title: string): string {
  return title.trim().toLowerCase();
}

// Decides, for each exercise title in a Hevy file, which exercise to use: one with that
// name, else the one already linked to the catalogue entry Hevy's title maps to, else a
// new exercise (catalogue-linked if the title maps to an entry, custom otherwise).
export function matchExercises(types: Map<string, ExerciseType>, existing: ExistingExercise[]): ExerciseMatch {
  const byName = new Map<string, string>();
  const byCatalogue = new Map<string, string>();
  for (const { id, name, catalogueId } of existing) {
    if (!byName.has(keyOf(name))) byName.set(keyOf(name), id);
    if (catalogueId && !byCatalogue.has(catalogueId)) byCatalogue.set(catalogueId, id);
  }

  const ids = new Map<string, string>();
  const create: NewExercise[] = [];
  const unmatched: string[] = [];
  const created = new Set<string>();
  for (const [title, type] of types) {
    const key = keyOf(title);
    if (ids.has(key) || created.has(key)) continue; // two spellings of one exercise
    const sameName = byName.get(key);
    if (sameName) {
      ids.set(key, sameName);
      continue;
    }
    const name = title.trim();
    const mapping = Object.hasOwn(HEVY_CATALOGUE_MAP, name) ? HEVY_CATALOGUE_MAP[name] : undefined;
    if (typeof mapping === 'string') {
      const linked = byCatalogue.get(mapping);
      if (linked) {
        ids.set(key, linked);
        continue;
      }
      create.push({ name, type, catalogueId: mapping, info: null });
    } else {
      create.push({ name, type, catalogueId: null, info: mapping ?? null });
      unmatched.push(name);
    }
    created.add(key);
  }
  return { ids, create, unmatched };
}
