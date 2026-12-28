import * as Crypto from 'expo-crypto';

import { getDb } from '@/db/client';
import { invalidateHistory } from '@/db/historyCache';
import { runInTransaction } from '@/db/transaction';
import { INSERT_SET, INSERT_WORKOUT, INSERT_WORKOUT_EXERCISE } from '@/db/workouts/queries';
import { SELECT_EXERCISE_USED } from '@/db/exercises/queries';
import { catalogueEntries } from '@/lib/import/catalogueEntries';
import { keyOf, type ExerciseMatch, type ExistingExercise, type NewExercise } from '@/lib/import/matchExercises';
import type { HevyFile } from '@/lib/import/readHevyCsv';
import type { ExerciseType } from '@/types/exercise';
import type { CatalogueEntry } from '@/types/import';
import {
  INSERT_CATALOGUE_EXERCISE,
  INSERT_CUSTOM_EXERCISE,
  SELECT_EXERCISES_TO_MATCH,
  SELECT_FOOTBALL_ID,
  SELECT_WORKOUT_KEYS,
  UPDATE_EXERCISE_NAME,
  UPDATE_EXERCISE_TYPE,
} from './queries';

// Import from Hevy: merges a Hevy file into the history, in one transaction. A workout
// the app already has (same title and start time) is skipped, so the same file twice adds nothing.

export type ImportSummary = { added: number; alreadyThere: number; newExercises: number };

// How many workouts go in between two pauses that let the screen paint.
const WORKOUTS_PER_PAUSE = 10;

const workoutKey = (title: string, startTime: string) => `${title}\u0000${startTime}`;

export async function loadExistingExercises(): Promise<ExistingExercise[]> {
  const db = await getDb();
  const found = await db.getAllAsync<{ id: string; name: string; catalogue_id: string | null; type: ExerciseType }>(
    SELECT_EXERCISES_TO_MATCH
  );
  return found.map((row) => ({ id: row.id, name: row.name, catalogueId: row.catalogue_id, type: row.type }));
}

function catalogueValues(entry: CatalogueEntry) {
  return [
    entry.bodyPart,
    entry.target,
    JSON.stringify(entry.secondaryMuscles ?? []),
    entry.equipment,
    entry.category,
    entry.description,
    JSON.stringify(entry.instructions ?? []),
  ];
}

export async function importHevy(
  file: HevyFile,
  match: ExerciseMatch,
  onProgress?: (done: number, total: number) => void
): Promise<ImportSummary> {
  const db = await getDb();
  const entries = await catalogueEntries(match.create.flatMap((e) => (e.catalogueId ? [e.catalogueId] : [])));

  const summary = await runInTransaction(db, async () => {
    const exerciseIds = new Map(match.ids);
    const makeExercise = async (e: NewExercise) => {
      const id = Crypto.randomUUID();
      const entry = e.catalogueId ? entries.get(e.catalogueId) : undefined;
      if (entry) {
        await db.runAsync(INSERT_CATALOGUE_EXERCISE, [id, e.name, e.type, entry.id, ...catalogueValues(entry)]);
      } else {
        // No catalogue entry (or none that can be found): the user's own exercise.
        const { info } = e;
        await db.runAsync(INSERT_CUSTOM_EXERCISE, [id, e.name, e.type, info?.bodyPart ?? null, info?.targetMuscle ?? null, info?.equipment ?? null, info?.category ?? null]);
      }
      exerciseIds.set(keyOf(e.name), id);
    };
    for (const e of match.create) await makeExercise(e);
    // The file logs an exercise another way than the app has it (its type, its name): if
    // nothing uses it yet (the app's own rule for changing a type), it takes the file's.
    const unused = async (id: string) => !(await db.getFirstAsync(SELECT_EXERCISE_USED, [id, id, id]));
    for (const { id, type } of match.retype) if (await unused(id)) await db.runAsync(UPDATE_EXERCISE_TYPE, [type, id]);
    for (const { id, name } of match.rename) if (await unused(id)) await db.runAsync(UPDATE_EXERCISE_NAME, [name, id]);

    const present = new Set(
      (await db.getAllAsync<{ title: string; start_time: string }>(SELECT_WORKOUT_KEYS)).map((w) => workoutKey(w.title, w.start_time))
    );
    // A game logged in Hevy as "Sprints" in a workout titled "Foot…" is Football, as the PC import
    // makes it. Only the imported workouts are touched, never the ones already in the app.
    const football = await db.getFirstAsync<{ id: string }>(SELECT_FOOTBALL_ID);
    let added = 0;
    for (const [index, workout] of file.workouts.entries()) {
      if (present.has(workoutKey(workout.title, workout.startTime))) continue;
      const workoutId = Crypto.randomUUID();
      await db.runAsync(INSERT_WORKOUT, [workoutId, workout.title, workout.startTime, workout.endTime, workout.description, null, null]);
      for (const we of workout.exercises) {
        const isFootball = football && workout.title.toLowerCase().startsWith('foot') && keyOf(we.exerciseName) === 'sprints';
        const exerciseId = isFootball ? football.id : exerciseIds.get(keyOf(we.exerciseName));
        if (!exerciseId) throw new Error(`Unknown exercise: ${we.exerciseName}`);
        const workoutExerciseId = Crypto.randomUUID();
        await db.runAsync(INSERT_WORKOUT_EXERCISE, [workoutExerciseId, workoutId, exerciseId, we.orderIndex, we.notes, we.supersetId]);
        for (const s of we.sets) {
          await db.runAsync(INSERT_SET, [Crypto.randomUUID(), workoutExerciseId, s.setIndex, s.setType, s.weightKg, s.reps, s.distanceKm, s.durationSeconds, s.rpe]);
        }
      }
      added++;
      onProgress?.(index + 1, file.workouts.length);
      if ((index + 1) % WORKOUTS_PER_PAUSE === 0) await new Promise((resolve) => setTimeout(resolve, 0));
    }
    return { added, alreadyThere: file.workouts.length - added, newExercises: match.create.length };
  }).finally(invalidateHistory);
  onProgress?.(file.workouts.length, file.workouts.length);
  return summary;
}
