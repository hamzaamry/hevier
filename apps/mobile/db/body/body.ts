import * as Crypto from 'expo-crypto';

import { DEFAULT_TRACKED, MEASURE_KINDS, POSES } from '@/constants/body';
import { STORAGE_KEYS } from '@/constants/storage';
import { getJson, setJson } from '@/db/appState/appState';
import { getBodyWeights } from '@/db/bodyWeight/bodyWeight';
import { DELETE_BODY_WEIGHT, INSERT_BODY_WEIGHT } from '@/db/bodyWeight/queries';
import { getDb } from '@/db/client';
import { invalidateHistory } from '@/db/historyCache';
import { runInTransaction } from '@/db/transaction';
import { trackedKinds } from '@/lib/domain/measures';
import type { BodyLog, BodyLogDraft, LoggedTogether, MeasureEntry, MeasureKind } from '@/types/body';
import {
  DELETE_MEASUREMENT,
  DELETE_PROGRESS_PHOTO,
  INSERT_MEASUREMENT,
  INSERT_PROGRESS_PHOTO,
  SELECT_MEASUREMENTS,
  SELECT_PROGRESS_PHOTOS,
} from './queries';
import type { MeasurementRow, ProgressPhotoRow } from './rows';

type Db = Awaited<ReturnType<typeof getDb>>;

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

// All or nothing. The photo files are already in media/.
export async function saveBodyLog(draft: BodyLogDraft): Promise<void> {
  const db = await getDb();
  await runInTransaction(db, () => insertLog(db, draft));
  if (draft.values.weight !== undefined) invalidateHistory();
}

// The caller deletes the files no longer used once this is done.
export async function replaceBodyLog(old: LoggedTogether, draft: BodyLogDraft): Promise<void> {
  const db = await getDb();
  await runInTransaction(db, async () => {
    await deleteLog(db, old);
    await insertLog(db, draft);
  });
  if (old.entries.weight || draft.values.weight !== undefined) invalidateHistory();
}

export async function deleteBodyLog(old: LoggedTogether): Promise<void> {
  const db = await getDb();
  await runInTransaction(db, () => deleteLog(db, old));
  if (old.entries.weight) invalidateHistory();
}

async function insertLog(db: Db, { at, values, photos }: BodyLogDraft) {
  const time = at.toISOString();
  for (const kind of MEASURE_KINDS) {
    const value = values[kind];
    if (value === undefined) continue;
    if (kind === 'weight') await db.runAsync(INSERT_BODY_WEIGHT, [Crypto.randomUUID(), time, value]);
    else await db.runAsync(INSERT_MEASUREMENT, [Crypto.randomUUID(), kind, time, value]);
  }
  for (const pose of POSES) {
    const file = photos[pose];
    if (file) await db.runAsync(INSERT_PROGRESS_PHOTO, [Crypto.randomUUID(), pose, time, file]);
  }
}

async function deleteLog(db: Db, { entries, photos }: LoggedTogether) {
  for (const kind of MEASURE_KINDS) {
    const entry = entries[kind];
    if (entry) await db.runAsync(kind === 'weight' ? DELETE_BODY_WEIGHT : DELETE_MEASUREMENT, [entry.id]);
  }
  for (const photo of Object.values(photos)) await db.runAsync(DELETE_PROGRESS_PHOTO, [photo.id]);
}

// The caller deletes the file once the row is gone.
export async function deleteProgressPhoto(id: string): Promise<void> {
  const db = await getDb();
  await db.runAsync(DELETE_PROGRESS_PHOTO, [id]);
}

export async function getTracked(): Promise<MeasureKind[]> {
  const saved = await getJson<unknown>(STORAGE_KEYS.trackedMeasures).catch(() => null);
  return trackedKinds(Array.isArray(saved) ? saved : DEFAULT_TRACKED);
}

export function saveTracked(kinds: MeasureKind[]): Promise<void> {
  return setJson(STORAGE_KEYS.trackedMeasures, kinds);
}
