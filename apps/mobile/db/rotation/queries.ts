import { marks } from '@/db/placeholders';
import { WORKOUT_ROUTINE_ID } from '@/db/routines/queries';

// SQL for the training cycle (the routines' order itself is saved in app_state).

// The cycle's routines that still exist, by id: one ? per id.
export function selectRoutinesIn(count: number): string {
  return `SELECT id, name FROM routines WHERE id IN (${marks(count)})`;
}

// The newest workout of the cycle's routines: one ? per name, then one per id (index on workouts.start_time).
export function selectLastCycleWorkout(count: number): string {
  return `
    SELECT title, start_time, routine_id
    FROM (SELECT w.title, w.start_time, ${WORKOUT_ROUTINE_ID} AS routine_id FROM workouts w WHERE w.title IN (${marks(count)}))
    WHERE routine_id IS NULL OR routine_id IN (${marks(count)})
    ORDER BY start_time DESC LIMIT 1`;
}

// One routine's exercises, in order (the next routine's list on Home).
export const SELECT_CYCLE_EXERCISES = `
  SELECT e.id, e.name, e.type
  FROM routine_exercises re
  JOIN exercises e ON e.id = re.exercise_id
  WHERE re.routine_id = ?
  ORDER BY re.order_index`;
