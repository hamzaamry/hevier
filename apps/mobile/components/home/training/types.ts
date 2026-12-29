import type { SharedValue } from 'react-native-reanimated';

import type { Places, TrainingBlock, TrainingNext, TrainingSet } from '@/types/training';

// Everything on the page is on its way from one place to another, together.
export interface Glide {
  from: SharedValue<Places>;
  to: SharedValue<Places>;
  t: SharedValue<number>;
}

export interface RowProps {
  glide: Glide;
  scale: number;
  lively: boolean; // Home is on screen: flames move
}

export interface BlockRowProps extends RowProps {
  block: TrainingBlock;
  open: boolean;
}

export interface SetLineProps extends RowProps {
  set: TrainingSet;
  next: TrainingNext | null; // when it is this one
  resting: boolean;
  go: boolean;
}

export interface UnderProps extends Omit<RowProps, 'lively'> {
  text: string;
  late: SharedValue<number>;
}

export interface GapProps extends Omit<RowProps, 'lively'> {
  late: SharedValue<number>;
  open: boolean;
  focused: boolean;
  go: boolean;
  rest: { endsAt: number; total: number } | null;
  onFinish: (() => void) | null; // left open, with something to save
  onDiscard: (() => void) | null; // left open
}

export interface MainButtonProps {
  scale: number;
  label: string;
  away: SharedValue<number>; // 1: it is Save Workout's Save button
  target: { left: number; top: number; width: number; height: number } | null;
  onPress: () => void;
}
