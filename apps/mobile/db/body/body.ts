import * as Crypto from 'expo-crypto';

import { DEFAULT_TRACKED, MEASURE_KINDS } from '@/constants/body';
import { STORAGE_KEYS } from '@/constants/storage';
import { getJson, setJson } from '@/db/appState/appState';
import { getBodyWeights } from '@/db/bodyWeight/bodyWeight';
import { DELETE_BODY_WEIGHT, INSERT_BODY_WEIGHT } from '@/db/bodyWeight/queries';
import { getDb } from '@/db/client';
import { invalidateHistory } from '@/db/historyCache';
import { runInTransaction } from '@/db/transaction';
import { trackedKinds } from '@/lib/domain/measures';
import type { BodyLog, BodyRow, MeasureEntry, MeasureKind, NewBodyRow } from '@/types/body';
import {
  DELETE_MEASUREMENT,
  DELETE_PROGRESS_PHOTO,
  INSERT_MEASUREMENT,
  INSERT_PROGRESS_PHOTO,
  SELECT_MEASUREMENTS,
  SELECT_PROGRESS_PHOTOS,
} from './queries';
import type { MeasurementRow, ProgressPhotoRow } from './rows';

// Weight stays in body_weights (db/bodyWeight); the rest is in measurements and progress_photos.

export async function getBodyLog(): Promise<BodyLog> {
  const db = await getDb();
  const [weights, measurements, photos, tracked] = await Promise.all([
    getBodyWeights(),
    db.getAllAsync<MeasurementRow>(SELECT_MEASUREMENTS),
    db.getAllAsync<ProgressPhotoRow>(SELECT_PROGRESS_PHOTOS),
    getTracked(),
  ]);
  const entries = Object.fromEntries(MEASURE_KINDS.map((kind) => [kind, []])) as unknown as Record<MeasureKind, MeasureEntry[]>;
  entries.weight = weights.map((w) => ({ id: w.id, loggedAt: w.loggedAt, value: w.weightKg }));
  for (const r of measurements) entries[r.kind]?.push({ id: r.id, loggedAt: r.logged_at, value: r.value_cm });
  return { entries, photos: photos.map((p) => ({ id: p.id, pose: p.pose, takenAt: p.taken_at, file: p.file })), tracked };
}

// Every change of the Body page: takes rows out, puts rows in, all or nothing. Gives back the rows put in,
// so the same call the other way round undoes it. Photo files are the caller's.
export async function changeBody(remove: BodyRow[], add: NewBodyRow[]): Promise<BodyRow[]> {
  const db = await getDb();
  const added = add.map((row) => ({ ...row, id: Crypto.randomUUID() }));
  await runInTransaction(db, async () => {
    for (const row of remove) {
      const query = 'pose' in row ? DELETE_PROGRESS_PHOTO : row.kind === 'weight' ? DELETE_BODY_WEIGHT : DELETE_MEASUREMENT;
      await db.runAsync(query, [row.id]);
    }
    for (const row of added) {
      if ('pose' in row) await db.runAsync(INSERT_PROGRESS_PHOTO, [row.id, row.pose, row.at, row.file]);
      else if (row.kind === 'weight') await db.runAsync(INSERT_BODY_WEIGHT, [row.id, row.at, row.value]);
      else await db.runAsync(INSERT_MEASUREMENT, [row.id, row.kind, row.at, row.value]);
    }
  });
  if ([...remove, ...added].some((row) => 'kind' in row && row.kind === 'weight')) invalidateHistory();
  return added;
}

export async function getTracked(): Promise<MeasureKind[]> {
  const saved = await getJson<unknown>(STORAGE_KEYS.trackedMeasures).catch(() => null);
  return trackedKinds(Array.isArray(saved) ? saved : DEFAULT_TRACKED);
}

export function saveTracked(kinds: MeasureKind[]): Promise<void> {
  return setJson(STORAGE_KEYS.trackedMeasures, kinds);
}
