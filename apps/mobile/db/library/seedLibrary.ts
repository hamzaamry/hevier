import * as Application from 'expo-application';
import * as Crypto from 'expo-crypto';

import { STORAGE_KEYS } from '@/constants/storage';
import { getString, setString } from '@/db/appState/appState';
import { getDb } from '@/db/client';
import { invalidateHistory } from '@/db/historyCache';
import { runInTransaction } from '@/db/transaction';
import { allCatalogueEntries } from '@/lib/import/catalogueEntries';
import { planLibrary } from '@/lib/library/planLibrary';
import { insertLibraryRowsSql, SELECT_EXERCISE_NAMES_AND_LINKS } from './queries';

// The exercise library: every entry of the bundled openGym catalogue as an exercise row
// (a fresh database holds only Football, Tennis and Hiking). Done once per app version, so
// an update that adds catalogue entries adds their rows, and never changes a row that is there.

// Rows per INSERT statement (11 values each, well under SQLite's variable limit).
const ROWS_PER_STATEMENT = 50;

let seeding: Promise<void> | null = null;

// Resolves when the library is in the database. The first call starts the work, later ones
// (and callers that arrive meanwhile) share it; after a failure the next call tries again.
export function libraryReady(): Promise<void> {
  if (!seeding) {
    seeding = seed().catch((error) => {
      seeding = null;
      throw error;
    });
  }
  return seeding;
}

async function seed(): Promise<void> {
  const version = Application.nativeApplicationVersion ?? 'unknown';
  if ((await getString(STORAGE_KEYS.librarySeededFor)) === version) return;

  const db = await getDb();
  const catalogue = await allCatalogueEntries();
  await runInTransaction(db, async () => {
    const existing = await db.getAllAsync<{ name: string; catalogue_id: string | null }>(SELECT_EXERCISE_NAMES_AND_LINKS);
    const plan = planLibrary(
      catalogue,
      existing.map((e) => ({ name: e.name, catalogueId: e.catalogue_id }))
    );
    for (let from = 0; from < plan.length; from += ROWS_PER_STATEMENT) {
      const chunk = plan.slice(from, from + ROWS_PER_STATEMENT);
      await db.runAsync(
        insertLibraryRowsSql(chunk.length),
        chunk.flatMap(({ entry, name, type }) => [
          Crypto.randomUUID(),
          name,
          type,
          entry.id,
          entry.bodyPart,
          entry.target,
          JSON.stringify(entry.secondaryMuscles ?? []),
          entry.equipment,
          entry.category,
          entry.description,
          JSON.stringify(entry.instructions ?? []),
        ])
      );
    }
    await setString(STORAGE_KEYS.librarySeededFor, version, db);
  });
  invalidateHistory();
}
