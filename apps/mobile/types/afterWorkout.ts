import type { COVER_LOOKS, SESSION_KINDS } from '@/constants/afterWorkout';
import type { WorkoutCardData } from './feed';
import type { RecordKind } from './records';
import type { StatSet } from './stats';

// The posters after Save (lib/afterWorkout/, components/after-workout/).

// Which day it was, from the muscles worked: one of SESSION_KINDS.
export type SessionKind = (typeof SESSION_KINDS)[number];

// How a normal day's cover is drawn: one of COVER_LOOKS.
export type CoverLook = (typeof COVER_LOOKS)[number];

// A lift's best record of the workout.
export interface LiftRecord {
  exerciseId: string;
  name: string;
  kind: RecordKind;
  value: number;
  gain: number | null; // over the old best; null = nothing to compare
}

// A lift heavier today than in an earlier month.
export interface Growth {
  exerciseId: string;
  name: string;
  fromKg: number;
  toKg: number;
  middleKg: number | null; // a best on the way, strictly between the two
}

export type Surprise =
  | { key: 'youVsYou'; month: string; lifts: Growth[] }
  | { key: 'ribbon'; month: string; lift: Growth }
  | { key: 'dark'; startTime: string; volumeKg: number }
  | { key: 'tally'; reps: number }
  | { key: 'tonnage'; totalKg: number }
  // Volume so far at LEAD_CHECKPOINTS even steps of each workout; `set` = where today went past.
  | { key: 'lead'; today: number[]; last: number[]; set: number; sets: number }
  | { key: 'strongestDay'; weekday: number; averageKg: number }; // weekday as Date.getDay()

export type SurpriseKey = Surprise['key'];

export type Poster =
  | { key: 'smash'; oldKg: number; newKg: number }
  | { key: 'flames'; kind: SessionKind; best: boolean } // best = most volume ever; else a day of records
  | { key: 'cover'; kind: SessionKind; look: CoverLook }
  | { key: 'records'; records: LiftRecord[] }
  | Surprise
  | { key: 'end'; number: number; streak: number };

// When each cover look and surprise was last shown, in ms.
export type PostersSeen = Partial<Record<CoverLook | SurpriseKey, number>>;

export interface PosterInput {
  cards: WorkoutCardData[]; // every workout, newest first
  sets: StatSet[];
  streak: number;
  seen: PostersSeen;
  now: number;
  random: () => number;
}
