import type { PERIODS } from '@/constants/periods';
import type { BODY_VIEWS, PUSH_PULL_SIDES, RECOVERY_STATES } from '@/constants/stats';
import type { MediaItem } from '@/types/workout';
import type { BodyPart, MuscleGroup, RadarMuscle } from '@/types/muscles';

// One logged set with what the statistics need (db/stats/statSets.ts).
export interface StatSet {
  workoutId: string;
  title: string;
  startTime: string;
  durationSeconds: number; // the workout's
  exerciseId: string;
  name: string;
  catalogueId: string | null;
  primary: MuscleGroup;
  secondary: MuscleGroup[];
  weightKg: number | null;
  bodyWeightKg?: number | null; // body weight exercises: the body weight logged at the time
  reps: number | null;
  failure?: boolean; // a failure set (always a hard set)
  warmup?: boolean; // a warm-up set (W), counts 0.3
  rir?: number | null; // reps left as logged (from sets.rpe), else estimated
  seconds?: number | null; // the set's TIME (duration exercises)
  rpe?: number | null; // as saved; Football keeps its easy / normal / hard here
  startMs?: number; // startTime as ms, read once (getStatSets fills it in)
}

export interface StripDay {
  date: Date;
  trained: boolean;
}

export interface MuscleCount {
  muscle: MuscleGroup;
  sets: number;
}

// An exercise and the sets it gave a muscle.
export interface ExerciseSets {
  exerciseId: string;
  name: string;
  catalogueId: string | null;
  sets: number;
}

// Statistics → Weak spots (lib/stats/weakSpots.ts).
export interface WeakSpots {
  weeks: Date[]; // Mondays, oldest first
  rows: { muscle: MuscleGroup; sets: number[]; good: number }[]; // worst first
  weakest: RadarMuscle[]; // the main muscles with the fewest good weeks,
  good: number; // and how many that is
}

export interface SplitPart {
  part: BodyPart;
  percent: number;
}

export interface MainExercise {
  exerciseId: string;
  name: string;
  catalogueId: string | null;
  workouts: number;
  sets: number;
}

// Main exercises over a period: places won (+) or lost (-) since the one before.
export interface RankedExercise extends MainExercise {
  move: number | 'New' | 'Back' | null; // null: nothing to compare with
}

export interface LiftSet {
  kg: number | null; // null: reps without weight
  reps: number;
}

interface Lift {
  key: string;
  exerciseId: string;
  name: string;
  catalogueId: string | null;
  media: MediaItem | null;
  gym: string | null; // a gym's id, when the exercise was done at several
}

// The Monthly report (lib/stats/month.ts).
export interface LiftChange extends Lift {
  percent: number; // whole, of the estimated one-rep max or the reps
  now: LiftSet;
  before: LiftSet;
}

export interface HeavierLift extends Lift {
  from: number; // kg
  to: number;
}

export interface MonthDay {
  titles: string[];
  records: number;
  volumeKg: number;
  seconds: number;
}

// The Monthly Report for one month (lib/stats/stats.ts).
export interface MonthReport {
  workouts: number;
  volumeKg: number;
  sets: number;
  days: Set<number>; // days of the month trained
}

// A range menu's period: one of PERIODS.
export type Period = (typeof PERIODS)[number];

// Muscle Distribution's radar over a period (lib/training/distribution.ts).
export interface PeriodLoad {
  perWeek: Record<RadarMuscle, number>;
  total: number; // hard sets on the radar's muscles over the whole period
}

// A side of Push / Pull (lib/training/pushPull.ts): one of PUSH_PULL_SIDES.
export type PushPullSide = (typeof PUSH_PULL_SIDES)[number];

// A muscle on the recovery body map (lib/training/effort.ts): one of RECOVERY_STATES.
export type RecoveryState = (typeof RECOVERY_STATES)[number];

// What a volume is as heavy as (lib/training/weightComparison.ts): 2 'blue whales'.
export interface WeightComparison {
  count: number;
  name: string; // plural already when there are several
}

// The links on Statistics (lib/stats/links.ts): what they say and what their drawings show.
export interface StatsLinks {
  muscles: MuscleCount[];
  load: PeriodLoad;
  loadBefore: PeriodLoad | null;
  weak: WeakSpots | null;
  main: MainExercise | null;
  days: Set<number>; // of this month
  text: Record<'sets' | 'distribution' | 'weakSpots' | 'exercises' | 'monthly', string>;
}

// How much one set counts (lib/training/effort.ts).
export interface SetEffort {
  weight: number; // how much the set counts (effortWeight, or WARMUP_SET_WEIGHT)
  failure: boolean; // logged as failure, or with 0 reps left
}

// Push / Pull sets a week (lib/training/pushPull.ts).
export interface PushPull {
  push: number; // sets a week
  pull: number;
  armPush: number;
  armPull: number;
}

// The cards under the radar (lib/training/distribution.ts).
export interface PeriodSummary {
  workouts: number;
  durationSeconds: number;
  volumeKg: number;
  sets: number; // every logged set
}

// What the Statistics body map shows: one of BODY_VIEWS (hard sets or recovery).
export type BodyView = (typeof BODY_VIEWS)[number]['key'];

// The Conditioning card (lib/training/conditioning.ts).
export interface Conditioning {
  thisWeek: number; // minutes, Monday to now
  metWeeks: number; // of the CARDIO_WEEKS_LOOKBACK full weeks before this one
  gamesThisMonth: number;
}
