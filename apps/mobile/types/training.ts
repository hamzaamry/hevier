// Home during a workout (lib/home/training.ts).

export interface TrainingSet {
  key: string;
  value: string; // "27.5 × 12"
  gain: string; // "+1 rep", '' for none
  record: boolean;
  done: boolean;
  who: string; // the exercise, in a superset
}

// An exercise, or a superset: its sets in the order they are done.
export interface TrainingBlock {
  key: string;
  name: string;
  meta: string; // "12, 10, 8", or "3 sets"
  past: boolean; // every set done
  record: boolean;
  sets: TrainingSet[];
}

export interface TrainingNext {
  key: string;
  block: number;
  value: string; // big: what to beat
  under: string;
}

export interface Training {
  title: string;
  count: string; // "4 of 22 sets"
  better: number; // sets that beat last time
  records: number;
  done: number;
  blocks: TrainingBlock[];
  next: TrainingNext | null; // null: every set is done
  last: string | null; // the last set ticked
}

// Where a row is, and how much of it shows.
export interface Place {
  y: number; // its middle
  k: number; // scale of its text
  o: number;
  dot: number; // the dot's opacity
  r: number; // and radius
  tail: number; // opacity of what follows the text
}

export type Places = Record<string, Place>;

export interface TrainingLayout {
  places: Places;
  height: number;
  scrollTo: number;
  first: string; // the rows the line runs between
  last: string;
}
