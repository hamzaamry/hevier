// What the training cycle's queries return.

// selectRoutinesIn
export interface CycleRoutineRow {
  id: string;
  name: string;
}

// selectLastCycleWorkout
export interface LastCycleWorkoutRow {
  title: string;
  start_time: string;
  routine_id: string | null; // null = known by its title only
}
