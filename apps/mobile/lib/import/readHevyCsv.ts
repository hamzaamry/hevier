import { MAX_SKIPPED_SHARE } from '@/constants/hevyCsv';
import type { ExerciseType } from '@/types/exercise';
import type { NoNumbersRow, SkippedRow, TransformOptions, TransformedWorkout } from '@/types/import';
import { describeCounts, describeSkipped } from './describe';
import { parseCsvText, transformRows } from './parseCsv';

// The file is not a Hevy export, or too little of it can be read to trust it.
export class HevyFileError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'HevyFileError';
  }
}

// What a Hevy CSV holds, in the app's terms: the workouts, the type each exercise was
// logged as, and the rows left out (a bad value; no weight, reps, time or distance).
export type HevyFile = {
  workouts: TransformedWorkout[];
  exerciseTypes: Map<string, ExerciseType>;
  skipped: SkippedRow[];
  noNumbers: NoNumbersRow[];
};

// Reads a Hevy CSV. Throws a HevyFileError when nothing can be read or more than
// MAX_SKIPPED_SHARE of the rows cannot (the message lists the first of them).
export function readHevyCsv(text: string, options: TransformOptions = {}): HevyFile {
  let parsed;
  try {
    parsed = parseCsvText(text);
  } catch (error) {
    throw new HevyFileError((error as Error).message);
  }
  const transformed = transformRows(parsed.rows, options);
  const { exerciseTypes, workouts, noNumbers } = transformed;
  const skipped = [...parsed.skipped, ...transformed.skipped].sort((earlier, later) => earlier.row - later.row);
  const total = parsed.rows.length + parsed.skipped.length;
  const readable = total - noNumbers.length;
  if (workouts.length === 0 || skipped.length > readable * MAX_SKIPPED_SHARE) {
    const reading = workouts.length === 0 ? 'No workouts could be read from the CSV' : 'Too many CSV rows could not be read';
    const count = describeCounts(total, readable, skipped.length);
    throw new HevyFileError([`${reading} (${count}).`, ...describeSkipped(skipped)].join('\n'));
  }
  return { workouts, exerciseTypes, skipped, noNumbers };
}
