import type { Opener, ScreenPoint } from './home';

// The launch screen (lib/launch/, components/launch/).

export interface Launch {
  opener: Opener;
  bluePlates: number; // one per workout this week
  quick: boolean; // opened before today
  now: Date;
}

export interface HillDate extends ScreenPoint {
  label: string; // "Aug 3"
  at: number; // where the ball is when it appears, as an index of the track
}

export interface Drawing {
  left: number;
  top: number;
  width: number;
  height: number;
  path: string;
}

// In Home's screen points: the hill is under and left of Home's first screen.
export interface ClimbPlan {
  track: { xs: number[]; ys: number[] }; // where the ball rolls, in even steps
  stops: number[]; // it slows down at these, as indexes of the track
  dates: HillDate[];
  under: Drawing; // the line in the dark
  over: Drawing & { area: string }; // the line out in the blue, ending as Home's own
}
