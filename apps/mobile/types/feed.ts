import type { ExerciseType } from './exercise';
import type { WorkoutRecord } from './records';
import type { MediaItem, SetType } from './workout';

// A workout card on Home, the Profile and the workout page (db/feed/cards.ts).
export interface CardSet {
  setType: SetType;
  weightKg: number | null;
  reps: number | null;
  durationSeconds: number | null;
  distanceKm: number | null;
  record: boolean; // beat one of the exercise's records
}

export interface CardExercise {
  id: string; // the workout_exercises row
  exerciseId: string;
  name: string;
  type: ExerciseType;
  catalogueId: string | null;
  media?: MediaItem | null; // a user's exercise's own photo or video
  archived: boolean; // a user's exercise they archived since
  notes: string | null;
  supersetId: string | null;
  equipment: string | null;
  recordKey: string; // the gym its records count at (lib/gym/timeline.ts)
  sets: CardSet[];
}

export interface WorkoutCardData {
  id: string;
  title: string;
  routineId?: string | null; // which routine with that name; none = not known
  startTime: string;
  durationSeconds: number;
  volumeKg: number;
  records: number;
  exercises: CardExercise[];
  // Its records (the posters after Save); none = no record.
  prs?: (WorkoutRecord & { name: string })[];
  // The card's cover (lib/workout/cover.ts) and how many photos and videos the
  // workout has; cover null = no media.
  cover: MediaItem | null;
  mediaCount: number;
  // The file the user picked; null = the default (the first photo). The workout
  // page's menu says "Remove as cover" only for this one.
  coverFile: string | null;
  // Only on the workout page (getWorkoutCard).
  description?: string | null;
  media?: MediaItem[];
}
