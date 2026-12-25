import type { ExerciseMatch } from './matchExercises';
import type { HevyFile } from './readHevyCsv';

// What the preview shows before anything is saved.
export type ImportPreview = {
  workouts: number;
  from: string | null; // the first workout's start time (ISO)
  to: string | null; // the last one's
  exercises: number; // distinct exercise titles in the file
  unmatched: string[]; // the ones that are not in the catalogue
};

export function buildPreview(file: HevyFile, match: ExerciseMatch): ImportPreview {
  const starts = file.workouts.map((workout) => workout.startTime).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)); // ISO times, so text order is time order
  return {
    workouts: file.workouts.length,
    from: starts[0] ?? null,
    to: starts[starts.length - 1] ?? null,
    exercises: file.exerciseTypes.size,
    unmatched: match.unmatched,
  };
}
