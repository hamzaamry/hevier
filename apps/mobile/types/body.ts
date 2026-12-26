import type { BODY_TABS, COMPARE_VIEWS, MEASURE_KINDS, MEASURE_UNITS, POSES } from '@/constants/body';

export type MeasureKind = (typeof MEASURE_KINDS)[number];
export type TapeKind = Exclude<MeasureKind, 'weight'>;
export type MeasureUnit = (typeof MEASURE_UNITS)[number];
export type Pose = (typeof POSES)[number];
export type BodyTab = (typeof BODY_TABS)[number];
export type CompareView = (typeof COMPARE_VIEWS)[number];

// One logged value: kg for weight, cm for the rest.
export interface MeasureEntry {
  id: string;
  loggedAt: string; // ISO time
  value: number;
}

export interface ProgressPhoto {
  id: string;
  pose: Pose;
  takenAt: string; // ISO time
  file: string; // in media/
}

// Everything logged, newest first.
export interface BodyLog {
  entries: Record<MeasureKind, MeasureEntry[]>;
  photos: ProgressPhoto[];
  tracked: MeasureKind[]; // weight, then the measurements turned on
}

// What one Save writes; only what was entered.
export interface BodyLogDraft {
  at: Date;
  values: Partial<Record<MeasureKind, number>>;
  photos: Partial<Record<Pose, string>>; // file names in media/
}

// The rows one Save wrote.
export interface LoggedTogether {
  at: string; // ISO time
  entries: Partial<Record<MeasureKind, MeasureEntry>>;
  photos: Partial<Record<Pose, ProgressPhoto>>;
}

// The photos of one day, newest of each pose.
export interface PhotoDay {
  day: string; // dayKey
  photos: Partial<Record<Pose, ProgressPhoto>>;
}

// One row of the Compare table.
export interface ChangeRow {
  kind: MeasureKind;
  label: string;
  unit: MeasureUnit;
  first: string;
  now: string;
  change: string;
}

export interface PeriodStats {
  perWeek: string;
  lowest: string;
  highest: string;
}

// The training done between two photos.
export interface TrainingBetween {
  workouts: number;
  durationSeconds: number;
  volumeKg: number;
}
