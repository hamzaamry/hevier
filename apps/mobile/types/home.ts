// The Home tab's opener (lib/home/, components/home/).

export interface LinePoint {
  at: number; // a workout's start, in ms
  value: number;
}

// A lift's best weight, on the line at the workout that reached it.
export interface OpenerTag extends LinePoint {
  label: string; // "Squat 105"
}

// stronger: the lifts compared; count: workouts so far; first: nothing to draw yet.
export interface Opener {
  kind: 'stronger' | 'count' | 'first';
  // The sentence, its middle part in another colour.
  before: string;
  accent: string;
  after: string;
  count: number | null; // the number the accent starts with, counted up while the line draws
  points: LinePoint[]; // oldest first
  tags: OpenerTag[];
  olderWorkouts: number[]; // starts of the workouts before the line, oldest first
}

export interface ScreenPoint {
  x: number;
  y: number;
}

export interface ScreenSize {
  width: number;
  height: number;
  insets: { top: number; bottom: number };
}

export interface Rect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface PlacedTag extends Rect, ScreenPoint {
  label: string;
  size: number;
}

export interface SentenceWord {
  text: string;
  accent: boolean;
  counts: boolean; // starts with the number that counts up
  width: number;
}

// Where everything of the opener is, in screen points. The launch screen lands on it too.
export interface OpenerLayout {
  scale: number; // against a 360 wide phone
  height: number;
  background: string;
  nextBackground: string; // the section under it
  sentence: { left: number; top: number; size: number; lineHeight: number; spacing: number; color: string; accentColor: string; lines: SentenceWord[][] };
  start: ScreenPoint & { size: number; color: string; textColor: string; label: string; fontSize: number };
  line: { points: ScreenPoint[]; path: string; area: string; color: string; width: number; fill: string };
  tags: PlacedTag[];
}
