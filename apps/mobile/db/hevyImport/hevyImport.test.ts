import fs from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { fakeDb, freshDb, raw, rows } from '@/db/testDb';
import type { HevyFile } from '@/lib/import/readHevyCsv';

vi.mock('@/db/client', () => ({ getDb: async () => fakeDb }));
vi.mock('expo-crypto', () => {
  let n = 0;
  return { randomUUID: () => `id${++n}` };
});

const { importHevy, loadExistingExercises } = await import('./hevyImport');
const { readHevyCsv } = await import('@/lib/import/readHevyCsv');
const { matchExercises } = await import('@/lib/import/matchExercises');

const SAMPLE = fs.readFileSync(`${__dirname}/../../scripts/fixtures/sample-workouts.csv`, 'utf-8');
const HEADER = SAMPLE.split('\n')[0];
const count = (table: string) => rows<{ n: number }>(`SELECT COUNT(*) AS n FROM ${table}`)[0].n;

// Reads a CSV and decides its exercises against what the database holds now.
async function prepare(csv: string) {
  const file = readHevyCsv(csv, { timeZone: 'Europe/Paris' });
  return { file, match: matchExercises(file.exerciseTypes, await loadExistingExercises()) };
}

beforeEach(async () => {
  await freshDb({ realTransactions: true });
});

describe('importHevy', () => {
  it('adds every workout, exercise and set of the file, in order', async () => {
    const { file, match } = await prepare(SAMPLE);
    const summary = await importHevy(file, match);
    expect(summary.added).toBe(6);
    expect(summary.alreadyThere).toBe(0);
    expect(count('workouts')).toBe(6);
    const sets = file.workouts.flatMap((w) => w.exercises).flatMap((e) => e.sets).length;
    expect(count('sets')).toBe(sets);
    const first = rows<{ name: string }>(
      `SELECT e.name FROM workouts w JOIN workout_exercises we ON we.workout_id = w.id JOIN exercises e ON e.id = we.exercise_id
       WHERE w.start_time = (SELECT MIN(start_time) FROM workouts) ORDER BY we.order_index`
    ).map((r) => r.name);
    expect(first).toEqual(['Warm Up', 'Squat (Machine)', 'Romanian Deadlift (Dumbbell)']);
  });

  it('keeps supersets', async () => {
    const csv = [
      HEADER,
      '"S","Oct 9, 2026, 6:00 PM","Oct 9, 2026, 7:00 PM","","Bench Press (Dumbbell)","1","",0,"normal",20,10,,,',
      '"S","Oct 9, 2026, 6:00 PM","Oct 9, 2026, 7:00 PM","","Lateral Raise (Dumbbell)","1","",0,"normal",8,12,,,',
    ].join('\n');
    const { file, match } = await prepare(csv);
    await importHevy(file, match);
    const ids = rows<{ superset_id: string | null }>('SELECT superset_id FROM workout_exercises').map((r) => r.superset_id);
    expect(ids).toHaveLength(2);
    expect(ids[0]).not.toBeNull();
    expect(ids[0]).toBe(ids[1]);
  });

  it('adds nothing when the same file is imported again', async () => {
    const first = await prepare(SAMPLE);
    await importHevy(first.file, first.match);
    const before = [count('workouts'), count('workout_exercises'), count('sets'), count('exercises')];
    const again = await prepare(SAMPLE);
    expect(await importHevy(again.file, again.match)).toEqual({ added: 0, alreadyThere: 6, newExercises: 0 });
    expect([count('workouts'), count('workout_exercises'), count('sets'), count('exercises')]).toEqual(before);
  });

  it('links an exercise Hevy maps to the catalogue, and makes the others custom', async () => {
    const csv = [
      HEADER,
      '"X","Oct 9, 2026, 6:00 PM","Oct 9, 2026, 7:00 PM","","Lateral Raise (Dumbbell)",,"",0,"normal",8,12,,,',
      '"X","Oct 9, 2026, 6:00 PM","Oct 9, 2026, 7:00 PM","","Zercher Squat (Barbell)",,"",0,"normal",60,5,,,',
    ].join('\n');
    const { file, match } = await prepare(csv);
    expect((await importHevy(file, match)).newExercises).toBe(2);
    const row = (name: string) =>
      rows<{ catalogue_id: string | null; is_custom: number; user_created: number; target_muscle: string | null }>(
        'SELECT catalogue_id, is_custom, user_created, target_muscle FROM exercises WHERE name = ?',
        [name]
      )[0];
    expect(row('Lateral Raise (Dumbbell)')).toMatchObject({ catalogue_id: '0334', is_custom: 0, user_created: 0 });
    expect(row('Lateral Raise (Dumbbell)').target_muscle).not.toBeNull();
    expect(row('Zercher Squat (Barbell)')).toMatchObject({ catalogue_id: null, is_custom: 1, user_created: 1 });
  });

  it('makes a custom exercise when the catalogue entry Hevy maps to is missing', async () => {
    const csv = [HEADER, '"G","Oct 9, 2026, 6:00 PM","Oct 9, 2026, 7:00 PM","","Ghost Lift",,"",0,"normal",8,12,,,'].join('\n');
    const { file } = await prepare(csv);
    const match = {
      ids: new Map<string, string>(),
      create: [{ name: 'Ghost Lift', type: 'weight_reps' as const, catalogueId: '0000-missing', info: null }],
      unmatched: [],
      retype: [],
      rename: [],
    };
    await importHevy(file, match);
    const ghost = rows<{ catalogue_id: string | null; is_custom: number }>('SELECT catalogue_id, is_custom FROM exercises WHERE name = ?', [
      'Ghost Lift',
    ])[0];
    expect(ghost).toEqual({ catalogue_id: null, is_custom: 1 });
    expect(count('workouts')).toBe(1);
  });

  it('keeps nothing when it fails halfway, new exercises included', async () => {
    const { file, match } = await prepare(SAMPLE);
    const broken: HevyFile = structuredClone(file);
    broken.workouts[2].exercises[0].exerciseName = 'Not In The Match';
    const before = [count('workouts'), count('workout_exercises'), count('sets'), count('exercises')];
    await expect(importHevy(broken, match)).rejects.toThrow();
    expect([count('workouts'), count('workout_exercises'), count('sets'), count('exercises')]).toEqual(before);
  });

  it('reports progress up to the last workout', async () => {
    const { file, match } = await prepare(SAMPLE);
    const calls: [number, number][] = [];
    await importHevy(file, match, (done, total) => calls.push([done, total]));
    expect(calls.at(-1)).toEqual([6, 6]);
    expect(calls.map(([done]) => done)).toEqual([...calls.map(([done]) => done)].sort((a, b) => a - b));
  });

  it("leaves a workout that was already in the app alone, even one titled like a football game", async () => {
    raw.exec(`
      INSERT INTO exercises (id, name, type) VALUES ('sp', 'Sprints', 'duration');
      INSERT INTO workouts (id, title, start_time) VALUES ('w-old', 'Footing', '2026-01-01T10:00:00.000Z');
      INSERT INTO workout_exercises (id, workout_id, exercise_id, order_index) VALUES ('we-old', 'w-old', 'sp', 0);`);
    const { file, match } = await prepare(SAMPLE);
    await importHevy(file, match);
    const old = rows<{ name: string }>(
      "SELECT e.name FROM workout_exercises we JOIN exercises e ON e.id = we.exercise_id WHERE we.id = 'we-old'"
    );
    expect(old.map((r) => r.name)).toEqual(['Sprints']);
  });

  const PULL_UP = [
    HEADER,
    '"P","Oct 9, 2026, 6:00 PM","Oct 9, 2026, 7:00 PM","","Pull Up",,"",0,"normal",10,8,,,',
  ].join('\n');
  const typeOf = (id: string) => rows<{ type: string }>('SELECT type FROM exercises WHERE id = ?', [id])[0].type;

  it('gives an unused exercise the type the file logs it with', async () => {
    raw.exec("INSERT INTO exercises (id, name, type) VALUES ('pu', 'Pull Up', 'reps_only')");
    const { file, match } = await prepare(PULL_UP);
    await importHevy(file, match);
    expect(typeOf('pu')).toBe('weight_reps');
  });

  it('keeps the type of an exercise something already uses', async () => {
    raw.exec(`
      INSERT INTO exercises (id, name, type) VALUES ('pu', 'Pull Up', 'reps_only');
      INSERT INTO workouts (id, title, start_time) VALUES ('w-old', 'Old', '2026-01-01T10:00:00.000Z');
      INSERT INTO workout_exercises (id, workout_id, exercise_id, order_index) VALUES ('we-old', 'w-old', 'pu', 0);`);
    const { file, match } = await prepare(PULL_UP);
    await importHevy(file, match);
    expect(typeOf('pu')).toBe('reps_only');
  });

  it('puts the type back when the import fails', async () => {
    raw.exec("INSERT INTO exercises (id, name, type) VALUES ('sq', 'Squat (Machine)', 'reps_only')");
    const { file, match } = await prepare(SAMPLE);
    const broken: HevyFile = structuredClone(file);
    broken.workouts[2].exercises[0].exerciseName = 'Not In The Match';
    await expect(importHevy(broken, match)).rejects.toThrow();
    expect(typeOf('sq')).toBe('reps_only');
  });

  const SQUAT = [
    HEADER,
    '"S","Oct 9, 2026, 6:00 PM","Oct 9, 2026, 7:00 PM","","Squat (Machine)",,"",0,"normal",100,8,,,',
  ].join('\n');
  const nameOf = (id: string) => rows<{ name: string }>('SELECT name FROM exercises WHERE id = ?', [id])[0].name;
  const libraryRow = () =>
    raw.exec("INSERT INTO exercises (id, name, type, catalogue_id, is_custom) VALUES ('sq', 'Squat - Plate Loaded (Machine)', 'weight_reps', '1875', 0)");

  it("names an unused library exercise as the file does", async () => {
    libraryRow();
    const { file, match } = await prepare(SQUAT);
    await importHevy(file, match);
    expect(nameOf('sq')).toBe('Squat (Machine)');
    expect(count('exercises')).toBe(4); // the three of a fresh database, and that one: nothing duplicated
  });

  it('keeps the name of a library exercise something already uses', async () => {
    libraryRow();
    raw.exec(`
      INSERT INTO workouts (id, title, start_time) VALUES ('w-old', 'Old', '2026-01-01T10:00:00.000Z');
      INSERT INTO workout_exercises (id, workout_id, exercise_id, order_index) VALUES ('we-old', 'w-old', 'sq', 0);`);
    const { file, match } = await prepare(SQUAT);
    await importHevy(file, match);
    expect(nameOf('sq')).toBe('Squat - Plate Loaded (Machine)');
  });

  it('puts the name back when the import fails', async () => {
    libraryRow();
    const { file, match } = await prepare(SAMPLE);
    const broken: HevyFile = structuredClone(file);
    broken.workouts[2].exercises[0].exerciseName = 'Not In The Match';
    await expect(importHevy(broken, match)).rejects.toThrow();
    expect(nameOf('sq')).toBe('Squat - Plate Loaded (Machine)');
  });

  it('moves a football game logged as Sprints onto Football', async () => {
    const { file, match } = await prepare(SAMPLE);
    await importHevy(file, match);
    const exercise = rows<{ name: string }>(
      `SELECT e.name FROM workouts w JOIN workout_exercises we ON we.workout_id = w.id JOIN exercises e ON e.id = we.exercise_id
       WHERE w.title = 'Football'`
    );
    expect(exercise.map((r) => r.name)).toEqual(['Football']);
  });
});
