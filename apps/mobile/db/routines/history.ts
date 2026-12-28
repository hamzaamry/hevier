import { getDb } from '@/db/client';
import { usualMinutes } from '@/lib/home/next';
import { durationSecondsOf } from '@/lib/workout/duration';
import type { RoutineHistory } from '@/types/routine';
import { SELECT_ROUTINE_WORKOUT_TIMES } from './queries';
import type { RoutineWorkoutTimeRow } from './rows';

// When each routine was last done and how long it usually takes, by name (a
// workout started from a routine takes its name). Never done = not in the map.
export async function getRoutineHistory(): Promise<Map<string, RoutineHistory>> {
  const db = await getDb();
  const rows = await db.getAllAsync<RoutineWorkoutTimeRow>(SELECT_ROUTINE_WORKOUT_TIMES);
  const byTitle = new Map<string, { title: string; startTime: string; durationSeconds: number }[]>();
  for (const { title, start_time, end_time } of rows) {
    const workouts = byTitle.get(title) ?? [];
    workouts.push({ title, startTime: start_time, durationSeconds: durationSecondsOf(start_time, end_time) });
    byTitle.set(title, workouts);
  }
  return new Map([...byTitle].map(([title, workouts]) => [title, { lastDone: workouts[0].startTime, minutes: usualMinutes(workouts, title) }]));
}
