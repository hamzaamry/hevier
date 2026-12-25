import type { ExerciseType } from '@/types/exercise';
import { HEVY_CATALOGUE_MAP, type CustomExerciseInfo } from './hevyCatalogueMap';

// An exercise already in the app's database.
export type ExistingExercise = { id: string; name: string; catalogueId: string | null; type: ExerciseType };

// An exercise the import has to create: linked to the catalogue entry Hevy's title maps
// to, or custom (with its muscles when Hevier knows them).
export type NewExercise = { name: string; type: ExerciseType; catalogueId: string | null; info: CustomExerciseInfo | null };

// `ids`: Hevy title (see keyOf) -> the existing exercise to use. `create`: one entry per
// exercise to make. `unmatched`: the names of the new exercises with no catalogue entry.
// `retype`: matched exercises the file logs with another type than they have; the import
// gives such an exercise the file's type when nothing uses it yet. `rename`: library
// exercises reached through a catalogue link whose name is not the file's title; the user's
// own name wins, again only while nothing uses the exercise.
export type ExerciseMatch = {
  ids: Map<string, string>;
  create: NewExercise[];
  unmatched: string[];
  retype: { id: string; type: ExerciseType }[];
  rename: { id: string; name: string }[];
};

// How Hevy titles are compared: ignoring case and surrounding spaces.
export function keyOf(title: string): string {
  return title.trim().toLowerCase();
}

// Decides, for each exercise title in a Hevy file, which exercise to use: one with that
// name, else the one linked to the catalogue entry Hevy's title maps to (renamed to the
// title), else a new exercise (catalogue-linked if the title maps to an entry, custom
// otherwise). An existing exercise serves one title only: a second title that maps to the
// same catalogue entry (a weighted variant, say) is a new exercise of its own.
export function matchExercises(types: Map<string, ExerciseType>, existing: ExistingExercise[]): ExerciseMatch {
  const byName = new Map<string, ExistingExercise>();
  const byCatalogue = new Map<string, ExistingExercise>();
  for (const exercise of existing) {
    if (!byName.has(keyOf(exercise.name))) byName.set(keyOf(exercise.name), exercise);
    if (exercise.catalogueId && !byCatalogue.has(exercise.catalogueId)) byCatalogue.set(exercise.catalogueId, exercise);
  }

  const ids = new Map<string, string>();
  const create: NewExercise[] = [];
  const unmatched: string[] = [];
  const retype: { id: string; type: ExerciseType }[] = [];
  const rename: { id: string; name: string }[] = [];
  const claimed = new Set<string>();
  const created = new Set<string>();
  const claim = (key: string, exercise: ExistingExercise, type: ExerciseType) => {
    ids.set(key, exercise.id);
    claimed.add(exercise.id);
    if (exercise.type !== type) retype.push({ id: exercise.id, type });
  };

  // First the titles that are an exercise's name, so a catalogue link cannot take it from them.
  for (const [title, type] of types) {
    const key = keyOf(title);
    const sameName = byName.get(key);
    if (sameName && !ids.has(key) && !claimed.has(sameName.id)) claim(key, sameName, type);
  }

  for (const [title, type] of types) {
    const key = keyOf(title);
    if (ids.has(key) || created.has(key)) continue; // done above, or two spellings of one exercise
    const name = title.trim();
    const mapping = Object.hasOwn(HEVY_CATALOGUE_MAP, name) ? HEVY_CATALOGUE_MAP[name] : undefined;
    if (typeof mapping === 'string') {
      const linked = byCatalogue.get(mapping);
      if (linked && !claimed.has(linked.id)) {
        claim(key, linked, type);
        if (keyOf(linked.name) !== key) rename.push({ id: linked.id, name });
        continue;
      }
      create.push({ name, type, catalogueId: mapping, info: null });
    } else {
      create.push({ name, type, catalogueId: null, info: mapping ?? null });
      unmatched.push(name);
    }
    created.add(key);
  }
  return { ids, create, unmatched, retype, rename };
}
