import type { ReactNode } from 'react';
import type { SharedValue } from 'react-native-reanimated';

import type { CycleExercise } from '@/types/routine';
import type { CardSet, WorkoutCardData } from '@/types/feed';
import type { Opener, OpenerLayout } from '@/types/home';

// Props of Home's parts (components/home/).

export interface RevealProps {
  axis: 'x' | 'y';
  width: number;
  height: number;
  shown: SharedValue<number>; // how much of the axis can be seen
  children: ReactNode;
}

export interface OpenerViewProps {
  opener: Opener;
  layout: OpenerLayout;
  width: number;
  animate: boolean;
  waitMs: number; // before it plays
  focused: boolean; // it waits while another screen covers Home
  routine: string | null; // the next one, under START
  head: SharedValue<number>; // how far down the page the line is drawn
  landed: SharedValue<number>; // it sets this: 0 to 1 once START is on the tip
  onStart: () => void;
}

export interface NextWorkoutProps {
  scale: number;
  width: number;
  top: number; // in the page
  head: SharedValue<number>;
  name: string | null; // null: no cycle
  minutes: number | null;
  exercises: { exercise: CycleExercise; name: string; best: CardSet | null }[];
  skipTo: string | null;
  onOpen: () => void;
  onSkip: () => void;
  onOther: () => void;
  onCycle: () => void;
}

export interface ClockStripProps {
  height: number;
  scrollY: SharedValue<number>;
  openerEnd: number;
  listTop: number; // Infinity: no list
}

export interface AmountProps {
  text: string;
  size: number;
  color: string;
}

export interface LinkProps {
  label: string;
  size: number;
  onPress: () => void;
}

export interface WorkoutsTitleProps {
  count: number;
  scale: number;
  width: number;
  top: number;
  head: SharedValue<number>;
}

export interface WorkoutRowProps {
  workout: WorkoutCardData;
  scale: number;
  day: string;
  amount: string; // "6,240 kg", or how long it took
  onOpen: (id: string) => void;
  onMenu: (id: string) => void;
}

export interface WorkoutsEndProps {
  scale: number;
  day: string; // of the first workout
  onTop: () => void;
}
