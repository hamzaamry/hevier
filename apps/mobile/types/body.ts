import type { BODY_PAGE_TABS, COMPARE_VIEWS, MEASURE_KINDS, MEASURE_UNITS, POSES } from '@/constants/body';

export type MeasureKind = (typeof MEASURE_KINDS)[number];
export type TapeKind = Exclude<MeasureKind, 'weight'>;
export type MeasureUnit = (typeof MEASURE_UNITS)[number];
export type Pose = (typeof POSES)[number];
export type BodyPageTab = (typeof BODY_PAGE_TABS)[number];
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

// One value or photo to write, and one already written.
export type NewBodyRow = { at: string } & ({ kind: MeasureKind; value: number } | { pose: Pose; file: string });
export type BodyRow = NewBodyRow & { id: string };

// Everything of one day, newest first.
export interface DayLog {
  entries: Partial<Record<MeasureKind, MeasureEntry[]>>;
  photos: Partial<Record<Pose, ProgressPhoto[]>>;
}

// What the page shows of a day: one of each.
export interface ShownDay {
  entries: Partial<Record<MeasureKind, MeasureEntry>>;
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

// Settings → Reminders. Times are minutes after midnight, days those of Date.getDay().
export interface WeighReminder {
  on: boolean;
  days: number[];
  minutes: number;
}
export interface MeasureReminder {
  on: boolean;
  weeks: number;
  day: number;
  minutes: number;
}
export interface Reminders {
  weigh: WeighReminder;
  measure: MeasureReminder;
}

// What the phone needs to remind with the app closed (modules/body-reminders).
export interface ReminderPlan {
  items: { kind: 'weigh' | 'measure'; at: string; text?: string }[]; // at: "2027-01-13T08:00", the phone's own time
  last: { value: number; day: string } | null; // the last weight, in `unit`
  unit: 'kg' | 'lb';
  min: number;
  max: number;
}

// A weight typed in the notification, not in the database yet.
export interface WeightReply {
  value: number;
  unit: 'kg' | 'lb';
  at: number;
}
