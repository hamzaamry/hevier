import { BODY_WEIGHT_LIMITS } from '@/constants/weight';

// What the Body screens log and how (app/body/, components/measures/).

// The order of every list and table.
export const MEASURE_KINDS = ['weight', 'waist', 'chest', 'arms', 'thighs', 'hips', 'shoulders', 'neck', 'calves'] as const;

// On until the user chooses; weight can't be turned off.
export const DEFAULT_TRACKED = ['waist', 'chest', 'arms', 'thighs'] as const;

export const POSES = ['front', 'side', 'back'] as const;

export const MEASURE_UNITS = ['kg', 'lb', 'cm', 'in'] as const;

export const CM_PER_INCH = 2.54;

// Per unit: decimals shown, one − / + or ruler tick, and ticks per numbered ruler line.
export const MEASURE_SCALES = {
  kg: { decimals: 1, step: 0.1, major: 10 },
  lb: { decimals: 1, step: 0.1, major: 10 },
  cm: { decimals: 1, step: 0.5, major: 10 },
  in: { decimals: 2, step: 0.25, major: 4 },
} as const;

// What can be saved, in kg / cm.
export const WEIGHT_RANGE = { min: BODY_WEIGHT_LIMITS.minKg, max: BODY_WEIGHT_LIMITS.maxKg };
export const TAPE_RANGE = { min: 10, max: 250 };

// Where the ruler starts when nothing was ever logged, in kg / cm.
export const MEASURE_STARTS = {
  weight: 80,
  waist: 85,
  chest: 100,
  arms: 35,
  thighs: 55,
  hips: 100,
  shoulders: 115,
  neck: 38,
  calves: 37,
} as const;

// Where the tape goes on the front body picture (1024 x 1536): the square shown, then the tape's ends.
export const TAPE_SPOTS = {
  waist: { x: 352, y: 430, size: 320, from: 402, to: 622, at: 592 },
  chest: { x: 312, y: 230, size: 400, from: 366, to: 658, at: 415 },
  arms: { x: 230, y: 365, size: 220, from: 284, to: 374, at: 470 },
  thighs: { x: 310, y: 680, size: 240, from: 360, to: 494, at: 800 },
  hips: { x: 322, y: 540, size: 380, from: 368, to: 656, at: 735 },
  shoulders: { x: 262, y: 160, size: 500, from: 303, to: 721, at: 365 },
  neck: { x: 392, y: 160, size: 240, from: 465, to: 560, at: 280 },
  calves: { x: 290, y: 1000, size: 220, from: 348, to: 447, at: 1110 },
} as const;

// Compare: a measurement counts for a photo when it was logged this close to it.
export const COMPARE_NEAR_DAYS = 7;

// "Per week" needs at least this many days between the first and last value.
export const PER_WEEK_MIN_DAYS = 7;

// The body's ratios, over / under.
export const PROPORTIONS = [
  { label: 'Shoulders to waist', over: 'shoulders', under: 'waist' },
  { label: 'Chest to waist', over: 'chest', under: 'waist' },
  { label: 'Waist to hips', over: 'waist', under: 'hips' },
] as const;

export const BODY_LIMITS = {
  historyRows: 10, // then "Show N more"
  stripBefore: 3, // thumbnails left of the open photo
  strengthExercises: 5,
};

// Progress photos are saved no bigger than this.
export const PROGRESS_PHOTO = { maxSide: 2048, quality: 0.8 };

// The camera: the photo's shape and the timer's choices, in seconds.
export const PROGRESS_CAMERA = { ratio: '4:3', aspect: 3 / 4, timers: [3, 10, 0], overlayOpacity: 0.4 } as const;

export const COMPARE_VIEWS = ['line', 'side'] as const;

// "9 days", "5 weeks", "4 months": the unit used from this many days on.
export const WEEKS_FROM_DAYS = 14;
export const MONTHS_FROM_DAYS = 92;
export const DAYS_PER_MONTH = 365.25 / 12;

// How far the drawn tape hangs in the middle, as a part of its width.
export const TAPE_SAG = 0.12;
