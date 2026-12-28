import type { MediaItem } from './workout';
import type { BodyPart } from './muscles';

// The monthly recap (lib/recap/, components/recap/).

export interface RecapMonth {
  year: number;
  month: number; // 0 = January
  finished: boolean;
  daysLeft: number; // after today; 0 on the last day and once finished
}

export interface RecapExercise {
  exerciseId: string;
  name: string;
  catalogueId: string | null;
  media: MediaItem | null;
}

// This month against the best month before it.
export interface RecapMeasure {
  key: 'workouts' | 'reps' | 'minutes';
  value: number;
  record: number | null; // null until there are enough months to call it one
}

// What the last page says: how far the next thing worth beating is.
export type RecapGoal =
  | { kind: 'best' } // every record beaten
  | { kind: 'away'; workouts: number; records: number } // that many usual workouts from that many records
  | { kind: 'records'; count: number } // some beaten, the others too far
  | { kind: 'last'; workouts: number; target: number } // from more workouts than last month's `target`
  | { kind: 'count'; workouts: number };

export type RecapPage =
  | { key: 'title'; words: string[] }
  | { key: 'part'; part: BodyPart; sets: number; last: number }
  | { key: 'lastYear'; before: number; now: number }
  | { key: 'firsts'; exercises: RecapExercise[]; different: number | null } // null = not the most in a month
  | { key: 'run'; days: string[]; ever: 'ties' | 'beats' | null } // dayKeys
  | { key: 'photo'; file: string; startTime: string }
  | { key: 'goal'; goal: RecapGoal; measures: RecapMeasure[] };
