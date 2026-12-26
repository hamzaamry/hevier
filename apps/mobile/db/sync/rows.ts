// What the sync queries return.

// COUNT_WORKOUTS, COUNT_PROGRESS_PHOTOS
export interface CountRow {
  n: number;
}

// SELECT_LAST_WORKOUT_START
export interface LastWorkoutRow {
  start_time: string | null;
}
