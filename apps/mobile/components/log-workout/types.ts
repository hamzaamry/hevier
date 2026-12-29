import type { ActiveExercise, ActiveSet, ActiveWorkout } from '@/types/workout';
import type { EditorSet } from '@/types/routine';
import type { ExerciseType } from '@/types/exercise';
import type { WorkoutSettings } from '@/types/workoutSettings';
import type { WeightUnit } from '@/lib/format/weightUnit';
import type { Climb, SetWin } from '@/types/progress';
import type { SetFieldKey } from '@/types/setFields';
import type { ReactNode, RefObject } from 'react';
import type { TextStyle, View } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';
import type { Columns } from '@/components/superset/types';
import type { FireProps } from '@/components/workout/types';

// Props and local types of the Log Workout pieces (components/log-workout/).

// What the exercise blocks and set rows call, by key. The same functions on
// every render, so typing in one set redraws only that set's exercise and row.
export interface ExerciseActions {
  notes: (exerciseKey: string, notes: string) => void;
  rest: (exerciseKey: string) => void;
  open: (exerciseId: string) => void;
  menu: (exerciseKey: string) => void;
  setMenu: (exerciseKey: string, setKey: string) => void;
  setChange: (exerciseKey: string, setKey: string, change: Partial<ActiveSet>) => void;
  toggleDone: (exerciseKey: string, setKey: string) => void;
  play: (setKey: string, time: string) => void;
  stop: () => void;
  deleteSet: (exerciseKey: string, setKey: string) => void;
  addSet: (exerciseKey: string) => void;
  repsLeftInfo: () => void;
  // The row the big show's number leaves and falls back into.
  lift: (row: View | null) => void;
}

// A set's ▶ stopwatch.
export interface SetTimer {
  setKey: string;
  startedAt: number;
}

export interface LogHeaderProps {
  workout: ActiveWorkout;
  // Share of the workout's sets completed, 0–1 (the blue line under the header).
  progress: number;
  onBack: () => void;
  onClock: () => void;
  onFinish: () => void;
}

export interface WorkoutStatsRowProps {
  workout: ActiveWorkout;
  onDuration: () => void;
}

export interface DurationStatProps {
  workout: ActiveWorkout;
  onPress: () => void;
}

export interface LogExerciseProps {
  exercise: ActiveExercise;
  settings: WorkoutSettings;
  timer: SetTimer | null;
  actions: ExerciseActions;
  // The show of one of its sets, and whether its number is up on the screen.
  win: SetWin | null;
  lifting: boolean;
  // Its set waiting for the tick, which burns if it would be a record; null: another exercise's, or no fire.
  inHand: string | null;
  lively: boolean;
  // Its set to do next, null when that is another exercise's; `go`: the rest before it is over.
  next: string | null;
  go: boolean;
  nextRow: RefObject<View | null>;
}

export interface LogSupersetProps extends Pick<LogExerciseProps, 'settings' | 'timer' | 'actions' | 'win' | 'lifting' | 'inHand' | 'lively' | 'next' | 'go' | 'nextRow'> {
  exercises: ActiveExercise[];
  rest: { endsAt: number; total: number } | null; // running
  onOpened: () => void; // a round opened by itself
}

export interface LogRoundSetProps extends Pick<LogSupersetProps, 'settings' | 'timer' | 'actions' | 'win' | 'lifting' | 'inHand' | 'lively' | 'next' | 'go' | 'nextRow'> {
  exercise: ActiveExercise;
  index: number; // of its set, and of the round
  letter: string;
  first: boolean;
  last: boolean;
  beforeDone: boolean;
  columns: Columns | null;
  push: number;
}

export interface EffortChipsProps {
  exercise: ActiveExercise;
  settings: WorkoutSettings;
  actions: ExerciseActions;
  letter?: string; // in a superset
}

export interface SetRowProps {
  exerciseKey: string;
  type: ExerciseType;
  set: ActiveSet;
  // W, F or its number ('' in a superset's round, which has letters).
  badge: string;
  previous: EditorSet | undefined;
  perHand: boolean;
  unit?: WeightUnit;
  // It beat a record: the row goes blue, with the flame.
  record: boolean;
  // Boxes on fire before the tick.
  burning: { fields: SetFieldKey[]; clip: FireProps['clip'] } | null;
  // Which way and how much a hit on another row pushes this one: -1 just above, 1 just below, 0.5 the next.
  push: number;
  // Shows and sparks on (Live Personal Record Notification, no reduced motion).
  lively: boolean;
  // ▶ beside a lone TIME box.
  showPlay: boolean;
  timerStartedAt: number | null;
  // The rest is over and this set is next: its boxes light up.
  go: boolean;
  // Set on the next set's row, for the rest bar to scroll to.
  rowRef?: RefObject<View | null>;
  inRound?: { linked: boolean }; // `linked`: the line goes on to the round's next exercise
  actions: ExerciseActions;
}

export interface SetTimerTextProps {
  startedAt: number;
}

export interface RestBarProps extends Pick<ActiveWorkout, 'exercises' | 'lastTicked' | 'restEndsAt' | 'restTotal'> {
  up: boolean;
  go: boolean;
  insetBottom: number;
  onShowSet: () => void;
}

export interface RestTimeProps extends Pick<RestBarProps, 'exercises' | 'lastTicked' | 'go' | 'onShowSet'> {
  restEndsAt: number;
  restTotal: number;
}

export interface ExerciseMenuSheetProps {
  // The exercise whose ⋮ was tapped; null = closed.
  exerciseKey: string | null;
  // The workout's exercises: Add To Superset when there is another to pair with,
  // Remove From Superset when this one is paired.
  exercises: { key: string; exerciseId: string; supersetId: string | null }[];
  unitSwitch?: { exerciseId: string; unit: WeightUnit } | null;
  onDismiss: () => void;
  onReorder: () => void;
  onReplace: (exerciseKey: string) => void;
  onAddToSuperset: (exerciseKey: string) => void;
  onRemoveFromSuperset: (exerciseKey: string) => void;
}

export interface RepsLeftInfoSheetProps {
  visible: boolean;
  onDismiss: () => void;
}

export interface SetShowProps extends Pick<SetRowProps, 'type' | 'set' | 'badge' | 'perHand' | 'unit'> {
  win: SetWin;
  lifting: boolean;
  onLift: ExerciseActions['lift'];
  inRound?: boolean;
}

export interface StrikeProps extends Pick<SetRowProps, 'type' | 'set' | 'badge' | 'perHand' | 'unit'> {
  inRound?: boolean;
  gain: string;
  climb: Climb;
}

export interface FlyingProps {
  clock: SharedValue<number>;
  from: number;
  ms: number;
  distance: number;
  label: string;
}

export interface RecordFireProps extends Pick<SetRowProps, 'set' | 'badge'> {
  named: string;
  landing: boolean;
}

// The row the big number left, and where it was on the page.
export interface LiftedRow {
  view: View;
  x: number;
  y: number;
}

export interface HeaviestShowProps {
  climb: Climb;
  row: LiftedRow;
  // Where the row is on the page.
  measure: (row: View, done: (x: number, y: number) => void) => void;
  onLanded: () => void;
  onSkip: () => void;
}

export interface AfterProps {
  ms: number;
  children: ReactNode;
}

export interface WheelsProps {
  value: SharedValue<number>;
  digits: number;
  decimals: number;
  size: number;
  color: string;
}

export interface WheelProps extends Pick<WheelsProps, 'value' | 'decimals' | 'size'> {
  place: number;
  text: TextStyle;
}

export interface DigitProps {
  wheel: SharedValue<{ at: number; leading: boolean }>;
  digit: number;
  size: number;
  text: TextStyle;
}
