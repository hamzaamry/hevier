import { getDb } from '@/db/client';
import { usualMinutes } from '@/lib/home/next';
import { durationSecondsOf } from '@/lib/workout/duration';
import type { RoutineHistory } from '@/types/routine';
import { SELECT_ROUTINE_WORKOUT_TIMES } from './queries';
import type { RoutineWorkoutTimeRow } from './rows';

// When each routine was last done and how long it usually takes, by routine id. Never done = not in the map.
export async function getRoutineHistory(): Promise<Map<string, RoutineHistory>> {
  const db = await getDb();
  const rows = await db.getAllAsync<RoutineWorkoutTimeRow>(SELECT_ROUTINE_WORKOUT_TIMES);
  const byRoutine = new Map<string, { startTime: string; durationSeconds: number }[]>();
  for (const { routine_id, start_time, end_time } of rows) {
    const workouts = byRoutine.get(routine_id) ?? [];
    workouts.push({ startTime: start_time, durationSeconds: durationSecondsOf(start_time, end_time) });
    byRoutine.set(routine_id, workouts);
  }
  return new Map([...byRoutine].map(([id, workouts]) => [id, { lastDone: workouts[0].startTime, minutes: usualMinutes(workouts) }]));
}
