// SQL for Import from Hevy (db/hevyImport/hevyImport.ts).

// Every exercise, to match Hevy's titles against.
export const SELECT_EXERCISES_TO_MATCH = 'SELECT id, name, catalogue_id, type FROM exercises';

// The workouts already in the app: the import skips a Hevy workout with the same title and start time.
export const SELECT_WORKOUT_KEYS = 'SELECT title, start_time FROM workouts';

// An exercise made from a catalogue entry, keeping the title Hevy used for it.
export const INSERT_CATALOGUE_EXERCISE = `
  INSERT INTO exercises (id, name, type, catalogue_id, is_custom, user_created, body_part, target_muscle, secondary_muscles,
                         equipment, category, description, instructions)
  VALUES (?, ?, ?, ?, 0, 0, ?, ?, ?, ?, ?, ?, ?)`;

// An exercise only the user has: custom, with its muscles when they are known.
export const INSERT_CUSTOM_EXERCISE = `
  INSERT INTO exercises (id, name, type, catalogue_id, is_custom, user_created, body_part, target_muscle, equipment, category)
  VALUES (?, ?, ?, NULL, 1, 1, ?, ?, ?, ?)`;

// Football (lib/training/football.ts) is made by migration 006: games logged in Hevy as a single "Sprints" set.
export const SELECT_FOOTBALL_ID = "SELECT id FROM exercises WHERE name = 'Football'";

// An exercise nothing uses yet takes the type the Hevy file logs it with.
export const UPDATE_EXERCISE_TYPE = 'UPDATE exercises SET type = ? WHERE id = ?';

// An exercise nothing uses yet is named as the Hevy file names it.
export const UPDATE_EXERCISE_NAME = 'UPDATE exercises SET name = ? WHERE id = ?';
