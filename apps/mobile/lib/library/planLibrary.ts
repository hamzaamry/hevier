import type { ExerciseType } from '@/types/exercise';
import type { CatalogueEntry } from '@/types/import';
import { HEVY_CATALOGUE_MAP } from '@/lib/import/hevyCatalogueMap';
import { catalogueExerciseType, toHevyName } from './catalogue';
import { HEVY_OFFICIAL_NAMES } from './hevyOfficialNames';

// Hevy's official name for a catalogue entry, unless the curated Hevy map (lib/import/hevyCatalogueMap.ts)
// sends that title to another entry: the map was checked by hand, so the entry it names keeps the title.
function officialName(id: string): string | undefined {
  const name = HEVY_OFFICIAL_NAMES[id];
  if (!name || !Object.hasOwn(HEVY_CATALOGUE_MAP, name)) return name;
  const target = HEVY_CATALOGUE_MAP[name];
  return typeof target === 'string' && target !== id ? undefined : name;
}

// How names are compared: the way the app's own name check does (ignoring case and surrounding spaces).
const fold = (name: string) => name.trim().toLowerCase();

// A library exercise to add: the catalogue entry, the name it gets, and how it is logged.
export type LibraryRow = { entry: CatalogueEntry; name: string; type: ExerciseType };

// Which catalogue entries still need an exercise row, and what each is called. An entry
// some exercise is already linked to is skipped. Hevy's own names are claimed first, so a
// converted name never takes one; a name already in use gets " #2", " #3"... (the same
// rule scripts/import-csv.ts uses for the laptop seed).
export function planLibrary(
  catalogue: CatalogueEntry[],
  existing: { name: string; catalogueId: string | null }[]
): LibraryRow[] {
  const linked = new Set(existing.flatMap((e) => (e.catalogueId ? [e.catalogueId] : [])));
  const missing = catalogue.filter((entry) => !linked.has(entry.id));
  const official = missing.filter((entry) => officialName(entry.id));
  const others = missing.filter((entry) => !officialName(entry.id));
  const used = new Set(existing.map((e) => fold(e.name)));
  return [...official, ...others].map((entry) => {
    const base = officialName(entry.id) ?? toHevyName(entry.name);
    let name = base;
    for (let n = 2; used.has(fold(name)); n++) name = `${base} #${n}`;
    used.add(fold(name));
    return { entry, name, type: catalogueExerciseType(entry) };
  });
}
