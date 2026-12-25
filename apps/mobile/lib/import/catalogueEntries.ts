import type { CatalogueEntry } from '@/types/import';

// Every openGym catalogue entry. The file is large, so it is read only when something
// needs it (seeding the library, an import that needs an entry).
export async function allCatalogueEntries(): Promise<CatalogueEntry[]> {
  return (await import('@hevier/catalogue/exercises.json')).default as unknown as CatalogueEntry[];
}

// The catalogue entries with these ids.
export async function catalogueEntries(ids: string[]): Promise<Map<string, CatalogueEntry>> {
  const wanted = new Set(ids);
  if (wanted.size === 0) return new Map();
  return new Map((await allCatalogueEntries()).filter((entry) => wanted.has(entry.id)).map((entry) => [entry.id, entry]));
}
