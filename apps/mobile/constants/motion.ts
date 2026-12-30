// Every animation and timing value in the app: durations, delays, springs and
// clock ticks, one group per feature, A to Z. Each group names the file that
// uses it. Time units themselves (MS_PER_SECOND…) are in constants/time.ts.

// components/ui/BottomSheet.tsx
export const SHEET_MOTION = {
  openMs: 250, // slide up
  closeMs: 200, // slide down
};

// app/body/index.tsx: its timeline, scale and tapes
export const DOUBLE_TAP_MS = 400; // a second tap this soon is the same one

export const BODY_MOTION = {
  playMs: 1500, // the last days run by once, on opening
  playStops: 30,
  skipMs: 200,
  glideMs: 420, // to a day tapped, or Today
  settle: { stiffness: 220, damping: 30, mass: 1, overshootClamping: true }, // onto a day, once let go
  throwSeconds: 0.18, // how much further a thrown line goes
  morphMs: 280, // from one measurement's line to another's
  backMs: 220, // a value let go without saving
  dropMs: 420, // a saved dot falls on the pile
  fadeMs: 220, // from tab to tab
};

// app/_layout.tsx: work put off at start-up so Home loads first.
export const STARTUP_DELAYS = {
  quietSyncMs: 3000, // copy to the PC when the app opens or comes back
  widgetsMs: 2000, // refresh the home-screen widgets
  updateCheckMs: 5000, // ask GitHub for a newer version (hooks/useAutoUpdateCheck.ts)
};

// components/workout/ClockSheet.tsx and activeWorkoutStore.ts
export const CLOCK_TICKS = {
  workoutTickMs: 1000, // useNow: Duration and rest countdown, once a second
  clockSheetTickMs: 250, // the clock sheet, 4 times a second while something runs
  untilSlackMs: 10, // useUntil wakes this late, so `endsAt` has surely passed
};

// components/home/Opener.tsx: one clock runs the whole opening, in ms from its start.
export const HOME_MOTION = {
  splashFadeMs: 400, // the logo fades out over Home (expo-splash-screen's default)
  frameMaxMs: 34, // what one slow frame can move the opening on
  drawMs: 1650, // the line, with the number counting up
  wordMs: 500,
  wordStepMs: 35,
  wordRise: 40,
  tagMs: 380,
  tagRise: 14,
  startAtMs: 1500, // START springs onto the tip
  ringMs: 750,
  underAtMs: 1800, // the routine's name
  underMs: 300,
  openedMs: 2600, // all but the dot is at rest
  dotEveryMs: 3600, // a dot runs up the line,
  dotMs: 900,
  dotRuns: 3, // then everything rests: nothing on Home loops for ever
  dotFrom: 0.39, // of the line
  pressMs: 120,
  floodMs: 420, // START fills the screen
  floodLeadMs: 200, // Log Workout starts loading meanwhile
  floodStaysMs: 700, // until Log Workout covers it
};

// components/home/Training.tsx
export const TRAINING_MOTION = {
  glide: { stiffness: 90, damping: 19, mass: 1 }, // everything on the page; no bounce
  settledMs: 1000, // it is over
  backMs: 220, // Home shows what changed once Log Workout has slid away
  restAtMs: 340, // the rest and the line under the set wait for the old set to move up
  restMs: 250,
  goMs: 1500, // how long it says Go
  ringMs: 700,
  finishLineMs: 1100, // the line runs to its end
  leaveMs: 480, // Finish travels up to Save
  backAgainMs: 380,
  leftOpenMs: 45 * 60_000, // since the last set: "Still training?"
};

// components/launch/Climb.tsx: one clock, in ms from the moment Android's still logo is gone.
export const LAUNCH_MOTION = {
  frameMaxMs: 34, // what one slow frame can move it on
  readMaxMs: 1500, // reading the history longer than this: no climb
  homeMaxMs: 3000, // the ball waits this long for Home at most
  plateAtMs: 60,
  plateGapMs: 100, // between two plates; the short one drops them together
  plateFlyMs: 150,
  gatherMs: 260, // from the last plate to the ball
  gatherQuickMs: 140,
  restMs: 150, // the ball before it rolls
  pushMs: [280, 250, 250, 420],
  pushQuickMs: [720],
  coverMs: 260, // fades out once the ball has landed
  coverAtMs: 60,
};

// components/after-workout/PosterPlayer.tsx. Each poster's own choreography sits with its
// drawing, in its file: the numbers only mean something next to each other.
export const POSTER_MOTION = {
  slideMs: 420, // the next poster slides up over the last one
};

// app/recap.tsx, components/recap/RecapPlayer.tsx
export const RECAP_MOTION = {
  pageMs: 3200, // each page stays this long
  growMs: 380, // the blue grows from the button over the screen
  fadeMs: 200, // and fades out on closing
};

// components/log-workout/: the show of a set better than last time (Strike), a record (RecordFire)
// and heavier than ever (HeaviestShow). The fire's own timing is baked: scripts/design/bake-fire.ts.
export const WIN_MOTION = {
  growMs: 150, // last time's number grows in its box
  windUpMs: 110, // before the "+1" leaves
  flyMs: 210,
  flyAgainMs: 150, // the next reps
  hitMs: 130, // a hit with another behind it
  lastHitMs: 330,
  settleMs: 300, // the number back into its box
  flareMs: 700, // a time or distance: only a flare
  nameAtMs: 220, // the row names the record
  gatherAtMs: 1000, // the fire runs together over the set number
  gatherMs: 280,
  iconMs: 300, // and drops in as the flame
  liftMs: 300, // the number leaves the row
  holdMs: 320, // slow motion on the old best
  pushMs: 860, // runs past it
  landMs: 450,
  dropMs: 230, // falls back into the row
  flashMs: 67, // the row white, when it lands
  shakeMs: 420,
  slideMs: 240, // "+1 rep" into PREVIOUS
  glowMs: 2200, // one breath of the flame's glow
};

// components/log-workout/RestBar.tsx
export const REST_MOTION = {
  enter: { damping: 30, stiffness: 260, mass: 0.8 }, // no overshoot: the page would show under the bar
  leaveMs: 220,
  glideMs: 180, // the blue to its new place after -15, +15 or a slide
  countFrom: 5, // the last seconds: one big digit, with a bump
  buzzFrom: 3,
  bump: 1.28,
  bumpMs: 70,
  settle: { damping: 11, stiffness: 320, mass: 0.6 },
  goMs: 2600, // how long it says Go
  slideFrom: 8, // dp a finger moves before the time follows
  slideStep: 5, // seconds
};

// components/superset/, components/log-workout/LogSuperset.tsx
export const ROUND_MOTION = {
  doneMs: 650, // a finished round stays open, all blue
  foldMs: 420, // it closes and the next one opens
  lineMs: 390, // the blue from A down to B
};

// components/ui/ReorderList.tsx: the dragged row settles into its slot.
export const REORDER_LIST_MOTION = {
  settleSpring: { speed: 30, bounciness: 0 },
};

// app/(tabs)/workout/index.tsx, components/routines/
export const ROUTINE_LIST_MOTION = {
  enterMs: 420, // a card slides in
  enterFrom: 25, // from this far below
  stepMs: 45, // each card a little after the one above
  maxSteps: 6, // cards further down don't wait longer
  leaveMs: 120, // a folded folder's cards fade out
  foldMs: 280, // the list closes the gap, the folder's arrow turns
};

// components/routines/RoutineDrag.tsx
export const ROUTINE_DRAG_MOTION = {
  holdMs: 300, // hold a card this long to lift it
  liftScale: 1.04, // a lifted card grows a little
  liftSpring: { damping: 22, stiffness: 260, mass: 0.6 },
  shiftMs: 160, // the cards around slide apart to open the gap
  dropMs: 170, // letting go glides the card into the gap
  slotFadeMs: 120, // the outline where the card would land
};

// components/ui/Dropdown.tsx
export const DROPDOWN_MOTION = {
  openMs: 260,
};

// app/statistics/, components/stats/: the week plays back when Statistics opens.
export const STATISTICS_MOTION = {
  firstDayMs: 350,
  dayMs: 450, // between two trained days
  growMs: 600, // bars grow, the radar moves from the period before
  weeksMs: 900, // Weak spots' weeks appear one after the other
};

// components/ui/SwipeToDelete.tsx
export const SWIPE_TO_DELETE_MOTION = {
  settleMs: 180, // the row snaps open, closed or off after a swipe
  deleteMs: 150, // tapping Delete slides the row away
};

// lib/sync/client.ts: how long to wait for the PC program.
export const SYNC_TIMEOUTS = {
  requestMs: 10_000, // a sync or status the user asked for
  quietMs: 2000, // the quiet copy on app open: gives up fast
  commitMs: 60_000, // the PC checks and files the copy it received
  // A photo, video or database transfer is given up when no bytes moved for
  // this long. There is no limit on the whole transfer: a big file over slow
  // Wi-Fi may take minutes, but it keeps moving.
  stallMs: 30_000,
};

// app/sync-scan.tsx: how long the camera ignores a code the user said no to.
export const SYNC_SCAN_RETRY_MS = 5000;

// components/ui/GlassTabBar.tsx, WorkoutPill.tsx and stores/tabBarStore.ts
export const TAB_BAR_MOTION = {
  lead: { stiffness: 480, damping: 36, mass: 1 }, // the lens's front side
  trail: { stiffness: 170, damping: 21, mass: 1 }, // its back side, catching up
  follow: { stiffness: 700, damping: 45, mass: 1 }, // under a sliding finger
  swell: { stiffness: 380, damping: 24, mass: 1 },
  shrink: { stiffness: 230, damping: 24, mass: 1 }, // the bar to one button and back
  split: { stiffness: 210, damping: 21, mass: 1 }, // the workout pill leaves the bar
  awayMs: 380, // off the screen, on Finish
  splitDelayMs: 250, // after Log Workout has slid away
  thinning: 0.085, // height lost per dp the lens is stretched
  hopDelayMs: 90,
  hopMs: 90,
  hop: { stiffness: 330, damping: 13, mass: 1 }, // the icon settles after landing
  // Per tab: the house hops, the barbell is lifted, the person tilts.
  landings: [
    { lift: 4, turn: 0 },
    { lift: 3, turn: 9 },
    { lift: 0, turn: 9 },
  ],
  slideSlack: 8, // dp before a touch counts as sliding
  scrollSlack: 3, // dp per scroll event that count as scrolling
  openNearTop: 12, // this close to the top the bar is always open
};

// How often a scrolling list reports its position: about once a frame.
export const SCROLL_EVENTS = {
  throttleMs: 16,
};
