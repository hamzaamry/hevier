import type { WorkoutCardData } from '@/types/feed';
import type { FIRE_CLIPS } from '@/constants/fireClips';
import type { ActiveExercise, ActiveWorkout, MediaItem } from '@/types/workout';
import type { ReactNode } from 'react';

// Props of the workout components (components/workout/).

export interface ClockSheetProps {
  visible: boolean;
  onDismiss: () => void;
}

export interface TimerFaceProps {
  now: number;
}

export interface StopwatchFaceProps {
  now: number;
}

export interface ButtonsProps {
  now: number;
}

export interface BigButtonProps {
  label: string;
  grey?: boolean;
  onPress: () => void;
}

export interface DurationSheetProps {
  workout: ActiveWorkout;
  visible: boolean;
  onDismiss: () => void;
  noPause?: boolean; // Save Workout: the clock is stopped there
}

export interface TimeSheetProps {
  visible: boolean;
  onDismiss: () => void;
  now: number;
  startTime: number;
  durationSeconds: number;
  onStart: (time: number) => void;
  onDuration: (seconds: number) => void;
  footer?: ReactNode; // without one, plain room under the rows
}

export interface StartWheelsProps {
  now: number;
  startTime: number;
  onStart: (time: number) => void;
}

export interface DashedProps {
  radius: number;
}

export interface MediaStripProps {
  media: MediaItem[];
  onAdd?: () => void;
  onRemove?: (file: string) => void;
  // The workout page: a tap opens that photo or video's menu.
  onSelect?: (file: string) => void;
  // The one the card shows first: badged "Cover".
  coverFile?: string | null;
}

export interface FlameProps {
  size?: number;
  // White, for a row in the app's blue.
  onBlue?: boolean;
}

export interface FireProps {
  clip: keyof typeof FIRE_CLIPS;
  x: number;
  y: number;
  // One block, in dp.
  cell?: number;
}

export interface ReorderExercisesProps {
  exercises: ActiveExercise[];
  visible: boolean;
  onDone: (keys: string[]) => void;
  onCancel: () => void;
}

export interface WorkoutCardProps {
  workout: WorkoutCardData;
  when: string;
  onOpen: (id: string) => void;
  onMenu: (id: string) => void;
}

export interface WorkoutSummaryProps {
  workout: WorkoutCardData;
  username: string;
  name: string;
  when: string;
  onMenu?: () => void;
}
