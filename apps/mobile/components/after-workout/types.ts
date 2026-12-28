import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import type { CSSAnimationTimingFunction } from 'react-native-reanimated';

import type { WeightUnit } from '@/lib/format/weightUnit';
import type { Poster } from '@/types/afterWorkout';
import type { WorkoutCardData } from '@/types/feed';

// Props and local types of the after-workout posters (components/after-workout/).

// A poster is drawn 360 wide whatever the phone; the rest is in the same units.
export interface StageSize {
  h: number;
  top: number; // the camera cut-out
  bottom: number; // the navigation bar
}

export interface StageProps {
  children: ReactNode;
}

export interface CapsProps {
  children: string;
  size: number;
  color: string;
  light?: boolean;
  style?: StyleProp<ViewStyle>;
}

export interface VerticalProps {
  children: string;
  size: number;
  color: string;
}

// Only what the phone can move without laying out or drawing again.
export type Keyframes = Record<
  string,
  Pick<ViewStyle, 'opacity' | 'transform'> & { animationTimingFunction?: CSSAnimationTimingFunction }
>;

export interface MoveProps {
  by: Keyframes;
  ms: number;
  delay?: number;
  ease?: CSSAnimationTimingFunction;
  loop?: 'repeat' | 'back-and-forth';
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
}

export interface CountUpProps extends Omit<CapsProps, 'children'> {
  to: number;
  from?: number;
  ms: number;
  delay: number;
  linear?: boolean;
}

export type BodySide = 'front' | 'back';

export interface PosterBodyProps {
  side: BodySide;
  blue?: boolean; // the picture tinted blue
  width: number;
  centerX: number;
  top: number;
  lit?: string[]; // MuscleMap groups that light up
  litColor?: string;
}

// What every poster is drawn from, next to its own numbers.
export interface PosterData {
  workout: WorkoutCardData;
  side: BodySide; // the side most of the work was on
  lit: string[]; // MuscleMap groups worked
  unit: WeightUnit;
}

export type PosterProps<K extends Poster['key']> = PosterData & { poster: Extract<Poster, { key: K }> };

export interface PosterPlayerProps {
  posters: Poster[];
  data: PosterData;
  onDone: () => void;
}

export interface StatsBarProps extends Pick<PosterData, 'workout' | 'unit'> {
  background: string;
  color: string;
  labelColor: string;
}

export interface StoryPlayerProps {
  count: number;
  page: (index: number) => ReactNode;
  label: (index: number) => string; // for a screen reader: the pages are drawings
  readsLast?: boolean; // the last page has its own button and words to read
  auto?: {
    ms: number; // how long each page stays
    onDark: (index: number) => boolean; // white line and ✕, or black
    onClose: () => void;
  };
}

export interface AutoProgressProps {
  count: number;
  index: number;
  ms: number;
  held: boolean;
  dark: boolean;
  onEnd: () => void;
}

export interface CloseButtonProps {
  dark: boolean;
  onPress: () => void;
}
