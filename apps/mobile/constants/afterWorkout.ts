import type { SessionKind, SurpriseKey } from '@/types/afterWorkout';
import type { RecordKind } from '@/types/records';

// The posters after Save (lib/afterWorkout/posters.ts): what counts as great, and
// when each surprise may show.

export const SESSION_KINDS = ['upper', 'lower', 'full', 'other'] as const;

// The cover's big word. 'other' = no muscle worked (cardio, a match).
export const SESSION_WORDS: Record<SessionKind, string> = { upper: 'UPPER', lower: 'LOWER', full: 'FULL BODY', other: 'DONE' };

// The legs' share of the sets (abs aside): from this up a lower day, up to that an upper day.
export const LOWER_FROM_SHARE = 0.7;
export const UPPER_TO_SHARE = 0.2;

export const GREAT = {
  otherSessions: 3, // a best total needs this many other sessions of its kind
  recordLifts: 2, // or records on this many lifts
};

// A total beats another by at least this: less is rounding (the same sets in another order).
export const VOLUME_GAIN_KG = 1;

export const COVER_LOOKS = ['whiteRows', 'blueRows', 'blackRows', 'blackSide', 'whiteSide', 'blueSide'] as const;
export const COVERS_NOT_REPEATED = 3; // never one of the last three

export const SURPRISES_NORMAL = 2;
export const SURPRISES_GREAT = 1;

// Days a surprise stays away after it was shown.
export const SURPRISE_REST_DAYS: Record<SurpriseKey, number> = {
  youVsYou: 28,
  strongestDay: 14,
  ribbon: 10,
  tonnage: 10,
  tally: 5,
  lead: 4,
  dark: 3,
};

export const RECORDS_SHOWN = 3;
// Which record speaks for a lift that set several.
export const RECORD_KIND_ORDER: RecordKind[] = ['weight', 'reps', 'distance', 'duration', 'oneRm', 'volume'];

// Growth looks this many calendar months back.
export const GROWTH_MONTHS = { from: 2, to: 6 };
export const GROWTH_LIFTS = 3; // "You vs you" needs three grown lifts, and shows three

export const DARK_BEFORE_HOUR = 7;
export const DARK_FROM_HOUR = 22;
export const TALLY_REPS = { min: 60, max: 600 }; // more marks than that can't be told apart (or is a typo)
export const TONNAGE_MIN = { workouts: 5, kg: 10_000 };
export const LEAD_CHECKPOINTS = 6;
export const STRONGEST_DAY_MIN_WORKOUTS = 3; // on a weekday, for its average to count

// Under the tally; which one goes by the number of reps.
export const TALLY_LINES = ['NOBODY GAVE YOU ONE', 'NOT ONE WAS FREE', 'EVERY ONE IS YOURS'];

// As Date.getDay() counts them.
export const WEEKDAYS_FULL = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
