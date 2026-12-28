import type { BodyPart, MuscleGroup } from '@/types/muscles';

// The monthly recap (lib/recap/).

export const RECAP_FROM_WORKOUTS = 3; // a month with fewer has nothing to tell yet
export const RECORD_FROM_MONTHS = 2; // earlier months with workouts, before "ever" and "most" mean something
export const PART_FROM_SETS = 10;
export const FIRSTS_FROM = 3;
export const FIRSTS_SHOWN = 15;
export const RUN_FROM_DAYS = 3;
export const RUN_DATES = 6; // a longer run shows its first and last date
export const USUAL_WORKOUTS = 10; // a usual workout is the middle one of the last ten
export const REACH_WORKOUTS = 5; // further than this is not worth a countdown

export const PART_WORDS: Record<BodyPart, string> = {
  Legs: 'LEG',
  Arms: 'ARM',
  Shoulders: 'SHOULDER',
  Chest: 'CHEST',
  Back: 'BACK',
  Core: 'CORE',
};

// Football, Warm Up…: not exercises worth calling new.
export const NOT_LIFTS: MuscleGroup[] = ['Cardio', 'Full Body', 'Other'];

export const NUMBER_WORDS = ['ZERO', 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE', 'TEN'];
