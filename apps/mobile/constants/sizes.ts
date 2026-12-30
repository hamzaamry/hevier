// Every fixed size and position in the app (dp): first the ones several
// screens share, then one group per screen or component, A to Z. Each
// group names the file that uses it.

// Icons (phosphor and the tab bar's own). Near sizes were merged into the
// most-used one; the last three are illustrations rather than icons.
export const ICON_SIZES = {
  xxs: 11,
  xs: 14,
  sm: 17,
  md: 20,
  lg: 22,
  xl: 24, // bottom-sheet rows
  xxl: 26,
  xxxl: 28,
  huge: 30, // tab bar, Statistics rows
  emptyState: 40, // routine editor with no exercises
  illustration: 48, // Save Workout's update-routine sheet
  mediaPlaceholder: 64, // exercise page without a picture
};

// Shared by several screens.
export const SIZES = {
  buttonHeight: 44, // full-width blue buttons
  compactButtonHeight: 40, // Add Set, Add Exercise, outline and filter-bar buttons
  pillHeight: 27.8, // metric pills under charts
  inputHeight: 36.2, // a set's weight / reps box
  setRowHeight: 35.4, // a set row while logging or editing
  tableHeaderHeight: 18, // PREVIOUS / KG / REPS header
  restRowHeight: 24.6, // "Rest Timer: …" row
  notesHeight: 22, // an exercise's notes box
  formRowHeight: 52, // edit-profile fields, sync rows
  settingsRowHeight: 60, // settings rows
  dayCircle: 32, // a day's circle in the calendar strips
  smallButton: 20, // little round × / ⋯ buttons
  avatarLarge: 86, // profile photo on Profile and Edit Profile
  searchHeight: 36, // Add Exercise and Select Gym
};

// app/onboarding.tsx
export const ONBOARDING_SIZES = {
  progressHeight: 4, // the step bars at the top
  inputHeight: 56, // name / body weight box
  choiceHeight: 120, // a Male / Female card
  choiceIcon: 40,
};

// components/ui/ActionBar.tsx
export const ACTION_BAR_SIZES = {
  barHeight: 48.1,
  iconWidth: 48.8,
};

// app/add-exercise.tsx
export const ADD_EXERCISE_SIZES = {
  exerciseThumb: 56,
  filterHeight: 36,
  sectionGapHeight: 16,
  rowHeight: 80,
  badgeTop: -0.7,
  badgeRight: -1.2,
  badgeWidth: 17.6,
  badgeHeight: 17.6,
  infoWidth: 56,
  infoDiscWidth: 19,
  infoDiscHeight: 19,
  blueButtonHeight: 39,
  addButtonLeft: 16,
  addButtonRight: 16,
};

// components/charts/BarChart.tsx
export const BAR_CHART_SIZES = {
  xTickWidth: 60,
  labelLeft: 11, // widest y label's box starts here (its ink ~2 further)
  axisGap: 5.7, // y labels end this far left of the axis
  rightGap: 16, // x axis to the screen edge
  plotHeight: 120,
  barShare: 0.59, // bar width / slot width
  xLabelGap: 5.7,
};

// components/ui/BottomSheet.tsx
export const BOTTOM_SHEET_SIZES = {
  handleWidth: 51.8,
  handleHeight: 3.8,
  rowHeight: 63.6,
  optionHeight: 61.4,
  iconWidth: 56,
};

// app/calendar.tsx
export const CALENDAR_SIZES = {
  summaryHeight: 54,
  weekdaysHeight: 36,
  weekHeight: 54,
  weekLineHeight: 1,
  dayLabelMaxWidth: 56,
  yearMonthWidth: 104.3,
  multiYearMonthsHeight: 22,
  // Year view: three months a row, each a 7-wide grid of 11.8 squares on a 14.9 pitch.
  mini: 11.8,
  miniPitch: 14.9,
};

// components/workout/ClockSheet.tsx
export const CLOCK_SHEET_SIZES = {
  segmentsHeight: 50,
  adjustBottom: 16,
  adjustLeftLeft: 32,
  adjustRightRight: 32,
  buttonHeight: 47,
  ring: 240,
  stroke: 7,
};

// components/ui/ConfirmDialog.tsx
export const CONFIRM_DIALOG_SIZES = {
  buttonHeight: 39.6,
};

// app/cycle.tsx
export const CYCLE_SIZES = {
  rowHeight: 60.2,
  dividerLeft: 16,
  dividerRight: 16,
};

// components/workout/DurationSheet.tsx
export const DURATION_SHEET_SIZES = {
  rowHeight: 39.7,
  buttonHeight: 39,
  noFooterHeight: 60,
  pauseBarWidth: 3,
  pauseBarHeight: 13,
};

// app/edit-profile.tsx
export const EDIT_PROFILE_SIZES = {
  labelWidth: 100,
};

// app/exercises/[id].tsx
export const EXERCISE_PAGE_SIZES = {
  clipHeight: 232,
  pauseTop: 12.5,
  pauseRight: 13,
  pauseWidth: 30,
  pauseHeight: 30,
  chartMinHeight: 139.8,
  recordRowHeight: 55,
  stepNumberWidth: 20,
  addButtonLeft: 16,
  addButtonRight: 16,
  addButtonHeight: 47.6,
};

// components/exercises/FilterIcons.tsx
export const FILTER_ICONS_SIZES = {
  disc: 47,
};

// components/exercises/FilterSheet.tsx
export const FILTER_SHEET_SIZES = {
  cardHeight: 67,
};

// components/ui/InnerHeader.tsx
export const INNER_HEADER_SIZES = {
  sideWidth: 112,
  sideHeight: 46.5,
  pillHeight: 36.6,
};

// app/log-workout.tsx
export const LOG_WORKOUT_SIZES = {
  minimizeHeight: 46.5,
  progressTrackHeight: 2.7,
  progressFillHeight: 2.7,
  statWidth: 131,
  setRowHeight: 47.2,
  setColLeft: 16.4,
  setColWidth: 35.4,
  previousColLeft: 51.8,
  previousColWidth: 122,
  middleColLeft: 173.7,
  middleColWidth: 82.7,
  rightColLeft: 264.4,
  rightColWidth: 82.7,
  playLeft: 217.9,
  playTop: 5.7,
  playWidth: 24,
  playHeight: 24,
  wideColLeft: 249.9,
  wideColWidth: 97.2,
  checkColLeft: 360,
  checkColWidth: 35,
  repsLeftChipWidth: 44,
  repsLeftChipHeight: 32,
  addExerciseHeight: 40.4,
};

// components/superset/: everything is centred on the set column, where the line runs.
export const SUPERSET_SIZES = {
  line: 2.5,
  badge: 32,
  badgeTop: 3,
  nameHeight: 36,
  textLeft: 62,
  lastWidth: 108, // "Last 27.5 × 12"
  lastWidthEditor: 154,
  roundTitle: 34,
  roundRow: 36, // a closed round
  roundLabel: 62, // "Round 2"
  roundDot: 10,
  gap: 30, // between two rounds
  gapDot: 3.2,
  gapDots: 4,
};

// components/log-workout/RestBar.tsx
export const REST_BAR_SIZES = {
  laneHeight: 84,
  buttonHeight: 40,
};

// components/workout/MediaStrip.tsx
export const MEDIA_STRIP_SIZES = {
  boxHeight: 98,
  removeTop: 5,
  removeRight: 5,
  // The Svg canvas ends up ~2 px shorter than its measured height on Android,
  // so a border hugging the edge loses its bottom line.
  inset: 1.5,
  tile: 96,
  // The small "Cover" pill on the card's chosen photo or video.
  coverBadgeTop: 5,
  coverBadgeLeft: 5,
  coverBadgeHeight: 20,
  coverBadgePadding: 7,
  coverBadgeGap: 4,
  coverBadgeIcon: 10,
};

// components/body/MuscleMapBody.tsx
export const MUSCLE_MAP_BODY_SIZES = {
  crop: { x: 195, y: 60, w: 634, h: 1390 }, // both views' bodies fit in here
};

// components/ui/NameDialog.tsx
export const NAME_DIALOG_SIZES = {
  inputHeight: 52.9,
};

// components/charts/PeriodNav.tsx
export const PERIOD_NAV_SIZES = {
  rowHeight: 48,
};

// components/log-workout/: a better set's show.
export const WIN_SIZES = {
  number: 44, // the number knocked up over its box
  flying: 26, // the "+1"
  knock: 6, // the rows around a hit
  landKnock: 9, // and around the big one landing
  shakeX: 3,
  shakeY: 7,
  heaviestMax: 150, // the number that fills the screen
  heaviestAt: 0.42, // how far down the screen
  fireOverlap: 2, // how far the fire reaches into the row
};

// components/ui/RoundedSheet.tsx
export const SHEET_CORNER = 32;

// app/(tabs)/profile.tsx
export const PROFILE_TAB_SIZES = {
  bar: 48, // under the status bar
  button: 36, // pencil, gear
  pill: 44,
  pillMaxFont: 1.2, // the largest text size on it
  corner: SHEET_CORNER, // how far the sheet covers the photo
  nameTop: 20, // from the sheet's top
  nameLine: 41,
  initials: 0.56, // of the photo's height
  initialsSpacing: -0.06,
  linkIcon: 28,
};

// components/charts/ProgressChart.tsx
export const PROGRESS_CHART_SIZES = {
  xTickWidth: 60,
  left: 58.3, // y axis
  rightGap: 24.4, // last point to the screen edge
  plotHeight: 120,
  labelRight: 47.6, // y labels end here
  xLabelGap: 5.8,
  breakGap: 4, // line to the gym-change marker, each side
};

// components/ui/ReorderList.tsx
export const REORDER_LIST_SIZES = {
  dividerLeft: 16,
  dividerRight: 16,
  handleWidth: 44,
  row: 60.2,
};

// components/routines/RoutineDrag.tsx
export const ROUTINE_DRAG_SIZES = {
  shadowOffsetHeight: 8,
  slotLeft: 16,
  slotRight: 16,
  edge: 100, // px from the list's top / bottom where it scrolls by itself
  maxStep: 18, // px per frame at the very edge
};

// app/routine-editor.tsx
export const ROUTINE_EDITOR_SIZES = {
  whenRowHeight: 44,
  setColLeft: 16.4,
  setColWidth: 35.4,
  previousColLeft: 51.8,
  previousColWidth: 169.4,
  middleColLeft: 221.2,
  rightColLeft: 312.3,
  // Columns (dp from the screen edge): set box 16.4–51.8, PREVIOUS centred at
  // 136.3, KG 221.2–303.9, REPS 312.3–395.0.
  box: 82.7,
};

// components/routines/RoutineList.tsx
export const ROUTINE_LIST_SIZES = {
  moreWidth: 17.9,
  dotWidth: 3.4,
  dotHeight: 3.4,
  folderRowHeight: 54,
  addBoxHeight: 59.8,
};

// components/routines/RoutineCard.tsx
export const ROUTINE_CARD_SIZES = {
  picture: 40,
  pictureStep: 34, // from one picture to the next: they overlap a little
  ring: 2.5,
  startWidth: 80,
  startGap: 12, // kept free between the pictures and Start
};

// app/(tabs)/workout/routine/[id].tsx
export const ROUTINE_PAGE_SIZES = {
  valueColumnWidth: 80,
  firstColumnLeft: 67, // value columns sit inside the 16 dp padding
  secondColumnLeft: 174,
  startHeight: 40.4,
  chartMinHeight: 139.8,
  setRowHeight: 44,
  setCellWidth: 38.8,
};

// app/gym.tsx, components/gym/ (the timeline, the date sheet)
export const GYM_SIZES = {
  railColumn: 22, // the column the timeline's line and dots sit in
  rail: 2, // the line
  dot: 12,
  menuHit: 44, // the ⋯ button
  dayWheel: 64,
  yearWheel: 96,
};

// app/save-workout.tsx
export const SAVE_WORKOUT_SIZES = {
  statWidth: 126,
  descriptionMinHeight: 26,
  rowHeight: 60.6,
  updateButtonHeight: 47,
};

// app/select-gym.tsx, components/gym/GymListRow.tsx
export const SELECT_GYM_SIZES = {
  avatar: 46,
  rowHeight: 66,
};

// app/settings.tsx
export const SETTINGS_SIZES = {
  sectionHeight: 53,
};

// app/reminders.tsx
export const REMINDER_SIZES = {
  day: 40, // a day's circle
  timeWheel: 72,
};

// app/statistics/, components/stats/
export const STATISTICS_SIZES = {
  day: 34, // a day's circle
  body: 164, // one side of the body, at most
  weakBody: 134,
  key: 14, // the square that explains a colour
  link: 44, // a link's drawing, a muscle's picture
  thumb: 44,
  exercise: 40,
  bar: 12,
  barText: 15,
  barRoom: 84, // % of the row, the rest is for the number
  cardioLine: 2.5,
  goalHeight: 10,
  goalWidth: 2,
  box: 72,
  rowMin: 58,
  trendWidth: 80,
  trendHeight: 30,
  pillWidth: 52,
  pillHeight: 26,
  help: 26,
  // Around the radar, for "Hamstrings" (about 74 wide at FONT_SIZES.small) and a line above and below.
  labelGap: 10,
  labelRoomSide: 88,
  labelRoomTop: 36,
  labelRoomEnd: 28,
  muscleName: 104, // Weak spots' first column
  count: 30,
  square: 22,
  gridRow: 36,
  rank: 24,
  liftSlot: 40, // at most, for one lift
  liftBar: 19,
  liftHeight: 66, // the biggest change
  liftThumb: 24,
  flame: 16,
} as const;

// components/ui/SwipeToDelete.tsx
export const SWIPE_TO_DELETE_SIZES = {
  open: 120,
};

// app/sync-scan.tsx
export const SYNC_SCAN_SIZES = {
  frameWidth: 240,
  frameHeight: 240,
  hintBottom: 48,
  hintLeft: 16,
  hintRight: 16,
};

// components/ui/WorkoutPill.tsx
export const WORKOUT_PILL_SIZES = {
  margin: 12, // from the screen's edges
  button: 44,
};

// components/ui/GlassTabBar.tsx, and the workout pill above it.
export const TAB_BAR_SIZES = {
  width: 270,
  height: 60,
  inset: 4, // between the bar's edge and the blue lens
  icon: 26,
  swell: 5, // how far the lens grows while a finger slides it
  shrunkDrop: 7, // the icon moves down to the middle once its name is gone
};

// components/ui/TabHeader.tsx
export const TAB_HEADER_SIZES = {
  rowHeight: 35,
  chevronWidth: 22,
  chevronHeight: 22,
  iconButtonWidth: 40,
  iconButtonHeight: 40,
};

// components/ui/Toggle.tsx
export const TOGGLE_SIZES = {
  trackWidth: 47.6,
  trackHeight: 27.8,
  knobWidth: 23,
  knobHeight: 23,
};

// app/import-hevy.tsx
export const IMPORT_HEVY_SIZES = {
  barHeight: 4, // the progress bar while a Hevy file is being imported
};

// components/updates/UpdateProgressBar.tsx
export const UPDATE_PROGRESS_SIZES = {
  lineHeight: 3, // the thin line under the status bar while an update downloads
};

// components/ui/WheelPicker.tsx
export const WHEEL_PICKER_SIZES = {
  wheelRow: 48,
};

// components/workout/WorkoutCard.tsx
export const WORKOUT_CARD_SIZES = {
  avatar: 44,
  statMinWidth: 82.3,
  timeStatMinWidth: 78.5,
  // The cover: full card width, 16:10, with the count pill bottom right.
  coverAspect: 1.6,
  coverBadgeHeight: 27,
  coverBadgePadding: 10,
  coverBadgeGap: 5,
  coverBadgeOffset: 10,
  coverBadgeIcon: 13,
  coverPlayButton: 56,
  coverPlayIcon: 22,
};

// app/workout/[id].tsx
export const WORKOUT_PAGE_SIZES = {
  splitBarHeight: 20,
  splitBarMinWidth: 4,
  setCellWidth: 38.8,
  setRowHeight: 44,
};

// app/workout-settings.tsx
export const WORKOUT_SETTINGS_SIZES = {
  toggleTopMinHeight: 32,
};

// components/set-table/SetInputs.tsx: the PREVIOUS text and the boxes, nudged to line up.
export const SET_TABLE_SIZES = {
  previousTop: 7,
  inputTop: -0.4,
};

// components/set-table/RestTimerSheet.tsx
export const REST_TIMER_SHEET_SIZES = {
  listMaxHeight: 420,
};

// app/(tabs)/workout/index.tsx
export const WORKOUT_TAB_SIZES = {
  routinesRowHeight: 55.9,
  newRoutineLabel: 94, // "New Routine" at normal text size: below this the two buttons stack
};

// components/workout/ReorderExercises.tsx
export const REORDER_EXERCISES_SIZES = {
  exerciseThumb: 40,
};

// components/ui/Tabs.tsx
export const TABS_SIZES = {
  height: 48,
  lineHeight: 3,
};

// app/body/index.tsx and its parts: components/measures/ BodyTabs, Timeline, Scale…
export const BODY_PAGE_SIZES = {
  tabs: 58,
  tabLine: 2.5,
  buttons: 50,
  smallButton: 62, // −0.1, +0.1
  dock: 182, // the black sheet with the timeline
  dayWidth: 26, // one day on the timeline
  line: 2.5,
  lineTop: 14, // the highest value on the timeline, from its top
  lineRise: 52, // down to the lowest one
  needle: 86,
  plot: 96,
  dot: 5, // a reading
  ring: 8, // the one shown
  dateGap: 52, // between two dates at least
  dateWidth: 90,
  unit: 32, // one kg, or two lb, on the scale
  scale: 190,
  scaleLine: 120, // the scale's marks start here
  scaleMajor: 28,
  scaleMinor: 14,
  scaleNeedle: 36,
  scaleNeedleWidth: 4,
  scaleLabel: 40,
  pileDot: 6,
  pileStep: 13, // between two dots side by side or on top
  dropFrom: 110, // a saved dot falls this far
  tapeRow: 78,
  tapeName: 26, // its name and length, over it
  tape: 44,
  tapeHandle: 18,
  tapeHandleHeight: 50,
  tapeEnd: 7, // without a handle, on a past day
  tapeStart: 0.594, // the start line, of the width
  tapeLow: 64, // the ends stay between these two, from the left
  tapeHigh: 34, // and from the right
  tapeUnit: 30, // one cm
  tapeUnitMin: 9,
  posePill: 32,
  photoShadeTop: 210, // under the bar and the tabs
  photoShadeBar: 130, // under the bar alone
  photoShadeBottom: 190,
  photoFrame: 262, // before the first photo
};

// app/body/, components/measures/
export const BODY_SIZES = {
  valueColumn: 84, // First, Now
  changeColumn: 54,
  tableRow: 49,
  gap: 2, // between photos
  stepButtonHeight: 40,
  shutter: 66,
  shutterInner: 58,
  controlWidth: 88,
  compareHandleWidth: 20,
  compareHandleHeight: 32,
  thumb: 54, // the full-screen photo's strip
  sheetListMaxHeight: 420,
};

// components/home/Training.tsx and lib/home/training.ts, on a 360 wide phone.
export const TRAINING_SIZES = {
  left: 22,
  header: 96, // under the status bar
  title: 36,
  titleMin: 22,
  line: 2.5,
  lineX: 30,
  textX: 58,
  room: 280, // for the texts
  top: 14, // from the header to the list
  above: 60, // of the exercise before stays in sight
  name: 30,
  nameSpacing: -0.03,
  nameMiddle: 22,
  nameHeight: 48,
  nameGap: 14, // under an open exercise's sets
  folded: 60,
  foldedMiddle: 16,
  foldedName: 0.7,
  meta: 23, // from a name's middle to its reps
  value: 56, // the next set
  valueSpacing: -0.05,
  small: 0.4, // the others
  set: 36,
  setMiddle: 16,
  next: 96,
  nextMiddle: 34,
  underMiddle: 74,
  coming: 0.55, // opacity of an exercise to come
  comingMeta: 0.7,
  faded: 0.45, // and of a set to come
  dot: 4.5,
  nextDot: 8,
  letterDot: 15, // A and B, in a superset
  letter: 18, // from a small A to its set
  roundText: 0.32, // a superset's other rounds: all its sets in one row
  tip: 4,
  ring: 24,
  flameBox: [18, 24],
  rest: 136, // the gap between two sets while resting
  leftOpen: 60, // with Finish and Discard in it
  gapTop: 4,
  restTime: 66,
  restButton: 36,
  go: 96, // Continue
  goRight: 18,
  goGap: 18, // over the tab bar
};
