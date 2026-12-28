// The routine a workout was started from, to tell apart routines with the same name
// (WORKOUT_ROUTINE_ID, db/routines/queries.ts). No REFERENCES: the workout outlives its routine.
export const sql = `
ALTER TABLE workouts ADD COLUMN routine_id TEXT;
`;
