import type { CatalogueEntry } from '@/types/import';

// The openGym catalogue entries with these ids. The catalogue file is large, so it is
// read only when an import needs an entry from it.
export async function catalogueEntries(ids: string[]): Promise<Map<string, CatalogueEntry>> {
  const wanted = new Set(ids);
  if (wanted.size === 0) return new Map();
  const all = (await import('@hevier/catalogue/exercises.json')).default as unknown as CatalogueEntry[];
  return new Map(all.filter((entry) => wanted.has(entry.id)).map((entry) => [entry.id, entry]));
}
