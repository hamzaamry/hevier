import type { SetRecord } from './records';
import type { SetFieldKey } from './setFields';
import type { ActiveSet } from './workout';

// A set still to do, with its exercise.
export interface NextSet<T> {
  exercise: T;
  set: ActiveSet;
}

// A number of a set going up, as its box shows it (per hand, in the exercise's unit).
export interface Climb {
  field: 'weight' | 'reps';
  from: number;
  to: number;
}

// What a set did better than last time.
export interface SetGain {
  label: string; // "+1 rep", "+2.5 kg, +1 rep"
  fields: SetFieldKey[]; // the boxes that went up
  climb: Climb | null; // the number the show knocks up; null for times and distances
}

export interface SetProgress {
  gain: SetGain | null;
  records: SetRecord[];
  named: string; // "Best 1RM +2.75 kg", "Best 1RM + Set Volume"
  jump: number; // the biggest record, as a share of the best it beat
  heaviest: Climb | null; // the lift's first Best Weight of this workout
}

// A ticked set's show in Log Workout.
export interface SetWin extends SetProgress {
  id: number;
  setKey: string;
  combo: number; // hits before this one in a row of better sets: each sounds a note higher
}
