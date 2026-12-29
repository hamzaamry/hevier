import type { ReactNode } from 'react';
import type { SetTableHeaderProps, SetTableLayout } from '@/components/set-table/types';
import type { WeightShown } from '@/lib/format/setFormat';
import type { ExerciseType } from '@/types/exercise';
import type { SetType } from '@/types/workout';

// Props and local types of the superset pieces (components/superset/).

export interface SupersetHeadingProps {
  rest?: string | null; // "1min 30s"; none: no rest timer here
  onRest?: () => void;
}

// 'now': the one to do; 'done'; 'later'.
export type BadgeState = 'now' | 'done' | 'later';

export interface LetterBadgeProps {
  letter: string;
  state: BadgeState;
  onPress?: () => void; // the set's menu
}

export interface LinkProps {
  on: boolean;
  step: 0 | 1 | 2; // the blue runs down through the three pieces between A and B
  top: number;
  bottom?: number;
  height?: number;
}

// What the value columns are called.
export type Columns = Pick<SetTableHeaderProps, 'fields' | 'perHand' | 'unit' | 'layout'>;

export interface RoundTitleProps {
  title: string;
  columns: Columns | null; // null: not the same for every exercise, so each says its own
  onClose?: () => void;
}

export interface RoundExerciseProps {
  letter: string;
  name: string;
  state: BadgeState;
  first: boolean;
  last: boolean;
  beforeDone: boolean; // the line comes down blue from the one above
  hasSet: boolean; // with `children`, its row
  notes?: string;
  onNotes?: (notes: string) => void; // in the first round only
  columns?: Columns | null;
  onBadge?: () => void;
  onOpen?: () => void;
  onMenu: () => void;
  children?: ReactNode;
}

export interface NotesLineProps {
  notes: string;
  onNotes: (notes: string) => void;
}

// One set in a round's row.
export interface RoundValue {
  letter: string;
  value: string;
  setType: SetType;
  record?: boolean;
}

export interface RoundRowProps {
  round: number;
  values: RoundValue[];
  done: boolean;
  bright?: boolean; // white though not done: a plan to read
  onOpen?: () => void;
}

export interface RoundGapProps {
  done: boolean; // the round above it
  rest?: { endsAt: number; total: number } | null; // running now, before the round below
  go?: boolean;
}

export interface NameRowProps {
  letter: string;
  name: string;
  state: BadgeState;
  first: boolean;
  last: boolean;
  tag?: string;
  unit?: string; // "KG/HAND"
  notes?: string | null;
  onOpen: () => void;
  onMenu?: () => void;
}

export interface FoldProps {
  open: boolean;
  soon?: boolean; // about to open: already there and measured, so it moves with the one that closes
  children: ReactNode;
}

export interface SummaryExercise {
  id: string;
  exerciseId: string;
  name: string;
  type: ExerciseType;
  notes?: string | null;
  archived?: boolean;
  sets: { setType: SetType; weightKg: number | null; reps: number | null; distanceKm: number | null; durationSeconds: number | null; record?: boolean }[];
}

export interface SupersetSummaryProps {
  exercises: SummaryExercise[];
  done: boolean; // a saved workout; false: a routine's plan
  rest?: number | null;
  onOpen: (exerciseId: string) => void;
}

export type ShownOf = (exerciseId: string) => WeightShown;
export type { SetTableLayout };
