import type { StyleProp, ViewStyle } from 'react-native';

import type { MuscleGroup, RadarMuscle } from '@/types/muscles';
import type { MediaItem } from '@/types/workout';
import type {
  BodyView,
  Conditioning,
  HeavierLift,
  LiftChange,
  MonthDay,
  PeriodLoad,
  RankedExercise,
  RecoveryState,
  StatSet,
  StatsLinks,
  StripDay,
  WeakSpots,
} from '@/types/stats';

// Props and local types of the Statistics pieces (components/stats/).

// Where the radar sits in its Svg.
export interface RadarLayout {
  width: number;
  height: number;
  cx: number;
  cy: number;
  radius: number; // the outer ring
}

export type Point = readonly [number, number];

// Which way a muscle's label hangs off its spoke.
export type LabelAnchor = 'start' | 'middle' | 'end';

export interface RadarChartProps {
  width: number;
  now: PeriodLoad;
  before: PeriodLoad | null; // null: nothing to compare with
  scale: number;
  selected: RadarMuscle | null;
  onSelect: (muscle: RadarMuscle | null) => void;
}

export interface RadarShapeProps {
  from: Point[];
  to: Point[];
}

export interface StatBox {
  title: string;
  value: string;
  change: number | null; // null: nothing to compare with
  format: (n: number) => string;
}

export interface StatBoxesProps {
  boxes: StatBox[];
  clear?: boolean; // on the grey top
}

export interface TextSheetProps {
  visible: boolean;
  title: string;
  lines: readonly string[];
  onDismiss: () => void;
}

export interface HelpButtonProps {
  onPress: () => void;
}

export interface SevenDayStripProps {
  days: StripDay[]; // oldest first; the last is today
  lit: boolean[]; // the days in blue
  onDay: (index: number) => void; // a trained day
}

// What was tapped on Statistics.
export type Picked = { muscle: MuscleGroup } | { day: number } | null;

export interface MuscleBodyProps {
  shades: Map<MuscleGroup, string>;
  width: number; // of one side, at most
  gap?: number;
  focus?: { muscles: MuscleGroup[]; fade: boolean } | null;
  onMuscle?: (muscle: MuscleGroup) => void;
  onAround?: () => void; // a tap beside the muscles
  style?: StyleProp<ViewStyle>;
}

export interface WeekPanelProps {
  sets: StatSet[];
  weights: number[];
  now: Date;
  days: StripDay[];
  hard: Map<MuscleGroup, number>;
  states: Map<MuscleGroup, RecoveryState>;
  view: BodyView;
  picked: Picked;
  onPick: (picked: Picked) => void;
}

export interface ColorKeyProps {
  items: { color: string; label: string }[];
  row?: boolean;
}

export interface CardioLineProps {
  cardio: Conditioning;
}

export interface StatsLinksProps {
  links: StatsLinks | null;
}

export interface MuscleThumbProps {
  muscle: MuscleGroup;
}

export interface ExerciseRowProps {
  exerciseId: string;
  name: string;
  catalogueId: string | null;
  media?: MediaItem | null;
  detail?: string;
  value?: string;
  tint?: string;
  size?: number;
}

export interface GrowBarProps {
  share: number; // of the longest bar
  color: string;
}

export interface MuscleSetsProps {
  sets: StatSet[]; // of the period
  before: StatSet[] | null;
}

export interface TrendRow {
  muscle: RadarMuscle;
  perWeek: number;
  change: number | null;
  weeks: number[];
}

export interface MuscleTrendsProps {
  rows: TrendRow[];
  selected: RadarMuscle | null;
  onSelect: (muscle: RadarMuscle | null) => void;
}

export interface TrendLineProps {
  values: number[];
  color: string;
}

export interface PushPullBarProps {
  push: number;
  pull: number;
}

export interface WeekGridProps {
  sets: StatSet[];
  weights: number[];
  weak: WeakSpots;
  open: MuscleGroup | null;
  onOpen: (muscle: MuscleGroup | null) => void;
}

export interface TopThreeProps {
  exercises: RankedExercise[];
}

export interface RankRowProps {
  exercise: RankedExercise;
  rank: number;
}

export interface LiftChartProps {
  lifts: LiftChange[]; // most up first
  before: string; // "October"
  month: string | null; // null: still under way
  gymOf: (id: string) => string;
}

export interface LiftBarProps {
  percent: number;
  height: number;
}

export interface HeaviestListProps {
  lifts: HeavierLift[];
  month: string | null;
  gymOf: (id: string) => string;
}

export interface MonthCalendarProps {
  year: number;
  month: number;
  days: Map<number, MonthDay>;
}
