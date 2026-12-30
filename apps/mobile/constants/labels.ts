import { PULL_HEAVY_RATIO, PUSH_HEAVY_RATIO, PUSH_PULL_BALANCED_RATIO, RADAR_EDGE_SETS, SAME_SETS, TREND_WEEKS } from '@/constants/training';
import type { RadarMuscle } from '@/types/muscles';
import type { FootballRating } from '@/types/cardio';
import type { SetType } from '@/types/workout';
import type { ExerciseType } from '@/types/exercise';
import type { RecordKind } from '@/types/records';
import type { RecoveryState } from '@/types/stats';

// Words shown on screen that come from a list or a map (menus, chips, tabs,
// legends, buttons). Plain text written in a screen stays in that screen.
// First the ones several screens share, then one group per screen or
// component, A to Z. Each group names the file that uses it.

// Shared by several screens.

// Range menus: lib/training/periods.ts PERIODS and constants/profile.ts PROFILE_RANGES.
export const PERIOD_LABELS = {
  last15Days: 'Last 15 days',
  last30Days: 'Last 30 days',
  last3Months: 'Last 3 months',
  last6Months: 'Last 6 months',
  year: 'Year',
  allTime: 'All time',
} as const;

// "30 days before", next to "Last 30 days".
export function periodBefore(label: string): string {
  return label.startsWith('Last ') ? `${label.slice(5)} before` : `${label} before`;
}

// A set's boxes and their column header: app/log-workout.tsx, app/routine-editor.tsx,
// app/(tabs)/workout/routine/[id].tsx.
export const SET_FIELD_LABELS = {
  weight: 'KG',
  reps: 'REPS',
  km: 'KM',
  time: 'TIME',
};

// The Set Type menu, in order: app/log-workout.tsx, app/routine-editor.tsx.
export const SET_TYPE_LABELS: Record<SetType, string> = {
  warmup: 'Warm Up Set',
  normal: 'Normal Set',
  failure: 'Failure Set',
};

// Chips under the Profile and routine charts: app/(tabs)/profile.tsx,
// app/(tabs)/workout/routine/[id].tsx.
export const CHART_METRIC_LABELS = {
  duration: 'Duration',
  volume: 'Volume',
  reps: 'Reps',
};

// One group per screen or component.

// components/exercise-picker/filterSections.tsx: the muscle filter sheet's sections.
export const MUSCLE_SECTION_LABELS = {
  upperBody: 'Upper Body',
  lowerBody: 'Lower Body',
  other: 'Other',
};

// The exercise picker's list sections (lib/domain/exerciseSearch.ts pickerSections).
export const PICKER_SECTION_LABELS = {
  suggested: 'Suggested Exercises',
  recent: 'Recent Exercises',
  all: 'All Exercises',
};

// app/calendar.tsx: the view menu. The CalendarView type (types/calendar.ts)
// is built from this list.
export const CALENDAR_VIEWS = ['Month', 'Year', 'Multi-year'] as const;

// components/exercise-page/ExercisePageTabs.tsx: the exercise page's tabs.
export const EXERCISE_TAB_LABELS = {
  summary: 'Summary',
  history: 'History',
  howto: 'How to',
};

// app/log-workout.tsx: how hard a football game was.
export const FOOTBALL_RATING_LABELS: Record<FootballRating, string> = {
  easy: 'Easy',
  normal: 'Normal',
  hard: 'Hard',
};

// app/workout/[id].tsx: the sets column header, per exercise type.
export const WORKOUT_COLUMN_LABELS: Record<ExerciseType, string> = {
  weight_reps: 'WEIGHT & REPS',
  reps_only: 'REPS',
  duration: 'TIME',
  distance_duration: 'DISTANCE & TIME',
};

// Create / Edit Exercise (app/exercise-editor.tsx): the Exercise type choices.
export const EXERCISE_TYPE_LABELS: Record<ExerciseType, string> = {
  weight_reps: 'Weight & reps',
  reps_only: 'Reps only',
  duration: 'Duration',
  distance_duration: 'Distance & time',
};

// app/statistics/index.tsx
export const RECOVERY_LABELS: Record<RecoveryState, string> = {
  ready: 'Ready',
  recovering: 'Partly recovered',
  fatigued: 'Needs rest',
};

// lib/afterWorkout/text.ts: the record on a poster.
export const SHARE_RECORD_LABELS: Record<RecordKind, string> = {
  weight: 'Heaviest Weight',
  oneRm: 'Best One Rep Max',
  volume: 'Best Set Volume',
  reps: 'Most Reps',
  duration: 'Longest Duration',
  distance: 'Longest Distance',
};

// components/ui/TabBar.tsx: the bottom tabs, by route name.
export const TAB_LABELS = {
  open: 'Show tabs',
  index: 'Home',
  workout: 'Workout',
  profile: 'Profile',
};

// hooks/useWorkoutNotification.ts: the notification's buttons, by button id.
export const NOTIFICATION_BUTTON_LABELS = {
  complete: 'Complete Set',
  skip: 'Skip',
  minus15: '-15s',
  plus15: '+15s',
};

// RADAR_MUSCLES (constants/muscles.ts): the muscles around the radar chart.
export const RADAR_MUSCLE_LABELS: Record<RadarMuscle, string> = {
  Chest: 'Chest',
  Shoulders: 'Shoulders',
  Triceps: 'Triceps',
  Lats: 'Lats',
  'Upper Back': 'Upper Back',
  Biceps: 'Biceps',
  Abdominals: 'Abs',
  Quadriceps: 'Quads',
  Hamstrings: 'Hamstrings',
  Glutes: 'Glutes',
  Calves: 'Calves',
};

// lib/stats/exerciseMetrics.ts METRICS: the chips under an exercise's chart.
export const EXERCISE_CHART_LABELS = {
  heaviestWeight: 'Heaviest Weight',
  oneRepMax: 'One Rep Max',
  bestSetVolume: 'Best Set Volume',
  sessionVolume: 'Session Volume',
  mostRepsSet: 'Most Reps (Set)',
  sessionReps: 'Session Reps',
  bestTime: 'Best Time',
  totalTime: 'Total Time',
  bestDistance: 'Best Distance',
  sessionDistance: 'Session Distance',
};

// lib/stats/exerciseMetrics.ts RECORDS: Personal Records under an exercise's chart.
export const EXERCISE_RECORD_LABELS = {
  heaviestWeight: 'Heaviest Weight',
  best1Rm: 'Best 1RM',
  bestSetVolume: 'Best Set Volume',
  bestSessionVolume: 'Best Session Volume',
  bestSet: 'Best Set',
  mostSessionReps: 'Most Session Reps',
  bestTime: 'Best Time',
  bestDistance: 'Best Distance',
  bestSessionDistance: 'Best Session Distance',
};

// lib/stats/records.ts: a record set while logging.
export const RECORD_LABELS: Record<RecordKind, string> = {
  weight: 'Best Weight',
  oneRm: 'Best 1RM',
  volume: 'Best Set Volume',
  reps: 'Most Reps',
  duration: 'Longest Duration',
  distance: 'Longest Distance',
};

// Settings → Gym, Change Gym, Select Gym and the Gym row on Save Workout.
export const GYM_LABELS = {
  settingsRow: 'Gym',
  notSet: 'Not set',
  screenTitle: 'Gym',
  currentGym: 'Current gym',
  history: 'History',
  changeGym: 'Change Gym',
  previousGym: 'Previous gym',
  now: 'now',
  footer: 'Machine and cable weights differ from one gym to another, so their records are kept per gym. Free weights count everywhere.',
  rename: 'Rename Gym',
  changeDate: 'Change Date',
  delete: 'Delete Gym Change',
  namePrevious: 'Name This Gym',
  renameTitle: 'Rename Gym',
  addGym: 'Add Gym',
  namePlaceholder: 'Gym name',
  deleteConfirm: 'Delete', // the message is built by deleteMessage() (lib/gym/timeline.ts)
  formDate: 'Date',
  formGym: 'Gym',
  select: 'Select',
  formNote: 'Workouts from this day on count at the new gym. Workouts before it stay at the gym you had then.',
  dateSheet: 'Date',
  done: 'Done',
  dayTaken: "There's already a gym change on this day.",
  pickerTitle: 'Select Gym',
  cancel: 'Cancel',
  search: 'Search gym',
  yourGyms: 'Your Gyms',
  nearYou: 'Near You',
  useLocation: 'Use my location',
  finding: 'Finding gyms near you…',
  noWorkouts: 'No workouts yet',
  denied: "Location is off for Hevier. Search or type the gym's name instead.",
  failed: "Couldn't load gyms nearby. Check your connection, or type the gym's name.",
  locationOff: "Couldn't find where you are. Turn on location, or type the gym's name.",
  empty: "No gyms found within 3 km. Type the gym's name instead.",
  changedGym: 'I Changed Gym',
  justThisWorkout: 'Just This Workout',
  recordsAt: 'At',
  allGyms: 'all gyms',
};

// Create / Edit Exercise (app/exercise-editor.tsx).
export const EXERCISE_EDITOR_LABELS = {
  createTitle: 'Create Exercise',
  editTitle: 'Edit Exercise',
  save: 'Save',
  cancel: 'Cancel',
  name: 'Name',
  namePlaceholder: 'Exercise name',
  nameTaken: 'You already have an exercise with this name.',
  nameArchived: 'You archived an exercise with this name.',
  restore: 'Restore it',
  equipment: 'Equipment',
  primary: 'Primary muscle',
  secondary: 'Secondary muscles',
  primaryFirst: 'Pick a primary first',
  type: 'Exercise type',
  typeLocked: "The type can't change once the exercise is in a workout or routine.",
  select: 'Select',
  none: 'None',
  done: 'Done',
};

// The exercise page's ⋯ for an exercise the user made (components/exercise-page/ExerciseMenu.tsx).
export const EXERCISE_MENU_LABELS = {
  more: 'More',
  edit: 'Edit Exercise',
  archive: 'Archive Exercise',
  restore: 'Restore Exercise',
  archiveMessage: (name: string) =>
    `Archive ${name}? It leaves the exercise list. Past workouts and routines keep it.`,
  archived: 'Archived',
};

// app/body/, components/measures/
export const MEASURE_LABELS = {
  weight: 'Weight',
  waist: 'Waist',
  chest: 'Chest',
  arms: 'Arms',
  thighs: 'Thighs',
  hips: 'Hips',
  shoulders: 'Shoulders',
  neck: 'Neck',
  calves: 'Calves',
} as const;

export const MEASURE_TIPS = {
  weight: 'Same time of day, before eating.',
  waist: 'Tape at the navel, relaxed, after breathing out.',
  chest: 'Tape across the nipples, arms down, after breathing out.',
  arms: 'Halfway up the upper arm, flexed. Always the same arm.',
  thighs: 'Halfway between hip and knee, standing. Always the same leg.',
  hips: 'Around the widest part, feet together.',
  shoulders: 'Around the widest part, arms relaxed at your sides.',
  neck: 'Just below the Adam’s apple, looking straight ahead.',
  calves: 'Around the widest part, standing. Always the same leg.',
} as const;

export const BODY_TAB_LABELS = { overview: 'Overview', photos: 'Photos', history: 'History' } as const;

export const BODY_PAGE_TAB_LABELS = { scale: 'Scale', tape: 'Tape', photos: 'Photos' } as const;

export const POSE_LABELS = { front: 'Front', side: 'Side', back: 'Back' } as const;

export const DELETE_FAILED = "Couldn't delete. Try again.";
export const SAVE_FAILED = "Couldn't save. Try again.";
export const PHOTO_FAILED = "Couldn't save that photo. Try again or pick another.";

// The ? on the Statistics pages: what each one counts.
export const SETS_HELP = [
  'Every set you logged counts, warm-ups included, for the main muscle of its exercise only.',
  'The other pages count hard sets: easy sets and warm-ups count less, and a muscle that helps gets half a set.',
];

export const DISTRIBUTION_HELP = [
  'Sets a week for each muscle. Sets close to failure count fully, easy sets count less, and a muscle that only helps in an exercise counts half a set.',
  `Blue is this period, the dashed line the one before. The outer ring is ${RADAR_EDGE_SETS} sets a week, or more when a muscle goes past it: the number at the top shows it.`,
  `The small lines are the last ${TREND_WEEKS} full weeks. A change of ${SAME_SETS} sets or less is grey.`,
  'The Sets box counts every set, warm-ups included.',
  `Push and pull counts every set of presses, dips, push-ups, flyes and front raises against rows, pulldowns, pull-ups, face pulls, rear delt flyes and Y raises, in sets a week. Curls and triceps work are in neither. Within ${Math.round((PUSH_PULL_BALANCED_RATIO - 1) * 100)}% is balanced, and a bit more pull is fine: most coaches aim for at least as much pull as push. A warning shows when push goes past ${PUSH_HEAVY_RATIO}× pull, or pull past ${PULL_HEAVY_RATIO}× push.`,
];

// app/reminders.tsx. The days by Date.getDay(), Monday first.
export const REMINDER_DAYS = [
  { day: 1, letter: 'M', name: 'Monday' },
  { day: 2, letter: 'T', name: 'Tuesday' },
  { day: 3, letter: 'W', name: 'Wednesday' },
  { day: 4, letter: 'T', name: 'Thursday' },
  { day: 5, letter: 'F', name: 'Friday' },
  { day: 6, letter: 'S', name: 'Saturday' },
  { day: 0, letter: 'S', name: 'Sunday' },
];
export const REMINDER_WEEK_LABELS: Record<number, string> = { 1: 'Every week', 2: 'Every 2 weeks', 4: 'Every 4 weeks' };
