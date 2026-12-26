// A body weight logged on the Body screen.
export interface BodyWeightEntry {
  id: string;
  loggedAt: string; // ISO time
  weightKg: number;
}

// What a workout in progress needs to count body weight exercises: the last
// weight logged (null = none yet) and which exercises count it.
export interface BodyWeightContext {
  weightKg: number | null;
  exerciseIds: Set<string>;
}
