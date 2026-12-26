import type { Pose, TapeKind } from '@/types/body';

// SELECT_MEASUREMENTS
export interface MeasurementRow {
  id: string;
  kind: TapeKind;
  logged_at: string;
  value_cm: number;
}

// SELECT_PROGRESS_PHOTOS
export interface ProgressPhotoRow {
  id: string;
  pose: Pose;
  taken_at: string;
  file: string;
}
