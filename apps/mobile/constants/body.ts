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

// Compare: a measurement counts for a photo when it was logged this close to it.
export const COMPARE_NEAR_DAYS = 7;

// "Per week" needs at least this many days between the first and last value.
export const PER_WEEK_MIN_DAYS = 7;

// Progress photos are saved no bigger than this.
export const PROGRESS_PHOTO = { maxSide: 2048, quality: 0.8 };

// The camera: the photo's shape and the timer's choices, in seconds.
export const PROGRESS_CAMERA = { ratio: '4:3', aspect: 3 / 4, timers: [3, 10, 0], overlayOpacity: 0.4 } as const;

export const BODY_PAGE_TABS = ['scale', 'tape', 'photos'] as const;

export const COMPARE_VIEWS = ['line', 'side'] as const;

// "9 days", "5 weeks", "4 months": the unit used from this many days on.
export const WEEKS_FROM_DAYS = 14;
export const MONTHS_FROM_DAYS = 92;
export const DAYS_PER_MONTH = 365.25 / 12;

// The Body page's scale: the unit between two numbers, and how many weigh-ins are piled on it.
export const SCALE_LABEL_EVERY = { kg: 1, lb: 2 } as const;
export const PILE_MAX = 30;

// The Body page's time axis: a longer stretch with nothing logged is drawn this many days wide.
export const AXIS_MAX_GAP_DAYS = 10;
export const AXIS_LAST_GAP_DAYS = 6; // up to today, so the last log stays on the screen

// lib/body/reminders.ts. The phone reminds this many times without the app being opened, then stops.
export const REMINDER_LIMITS = {
  weighIns: 60,
  measures: 9,
  earlyDays: 3, // measured a bit late, the next one still comes on the usual day
};
export const REMINDER_WEEKS = [1, 2, 4];
