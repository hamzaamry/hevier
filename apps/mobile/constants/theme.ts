// Design tokens (measured on a 1080x2340 / density 420 phone = 2.625 px per
// dp). Every screen styles itself from these so the whole app stays consistent.

export const COLORS = {
  background: '#000000',
  black: '#000000', // shadows, see-through overlays (with withAlpha)
  white: '#FFFFFF', // white shapes that aren't text: toggle knob, picture backgrounds, icon strokes
  surface: '#1C1C1E', // cards, inner-page headers, icon circles
  raised: '#2C2C2E', // things that sit on a surface: PR toast, buttons inside the workout pill
  primary: '#008CFF', // buttons, active tab, links
  glassEdge: 'rgba(255, 255, 255, 0.18)', // rim of the floating tab bar and workout pill
  glassLens: 'rgba(0, 140, 255, 0.5)', // blue glass over the open tab
  glassButton: 'rgba(255, 255, 255, 0.12)', // round buttons on glass
  text: '#FFFFFF',
  textSecondary: '#84898F', // section labels, routine exercise lists, sheet grab bar, last period on charts
  iconMuted: '#ACAFB4', // the small "i" info glyph
  dashedBorder: '#E5E6E8', // "+ Add new routine" box
  danger: '#E34B36', // destructive actions, failure sets (F), discard, "fatigued"
  warmup: '#F5A623', // warm-up sets (W)
  caution: '#F5A623', // warnings, "partly recovered"
  success: '#34C759', // a rise in a stat, "likely ready"
  done: '#56BE23', // a ticked set, the running-workout dot
  doneRow: '#163108', // background of a ticked set row
  sheet: '#161618', // bottom sheet background
  separator: '#2C2C2E', // lines between rows, under a scrolled header; dialog buttons; progress track
  track: '#3A3A3C', // empty part of a bar, radar web, chart axes, small grey buttons on a card
  selectedRow: '#061727', // a picked row in the exercise picker
  selectedChip: '#2D4257', // a picked filter
  mediaButton: 'rgba(120, 120, 128, 0.6)', // round button over a video
  overlay: 'rgba(0, 0, 0, 0.5)', // behind a bottom sheet
  dialogOverlay: 'rgba(0, 0, 0, 0.7)', // behind a centred dialog
  chartGrid: '#242426', // horizontal grid lines in charts
  streak: '#FF5C21', // the Calendar's week-streak flame
};

// `color` (a #RRGGBB token) at `alpha` opacity, e.g. withAlpha(COLORS.primary, 0.35).
export function withAlpha(color: string, alpha: number): string {
  const n = parseInt(color.slice(1, 7), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

// Weekly-sets zones on the body map and the radar, lightest = fewest sets.
// Clearly different blues; the top one vivid rather than near-navy.
export const ZONE_COLORS = ['#B8DCFF', '#4DA8FF', '#0A66FF'] as const;

// Body map: a muscle with nothing to show, and a workout's main / helper muscles.
export const BODY_MAP_COLORS = {
  base: '#C8C8C8',
  primaryMuscle: '#2F8CFF',
  secondaryMuscle: '#8CC4FF',
};

// The Statistics pages (components/stats/).
export const STATS_COLORS = {
  top: ['#121213', '#26262A', '#414146'], // the grey behind the top of a page
  chip: 'rgba(255, 255, 255, 0.12)', // buttons on it
  web: 'rgba(255, 255, 255, 0.14)', // the radar's rings
  edge: 'rgba(255, 255, 255, 0.18)', // a box's border
  quiet: COLORS.iconMuted, // small text: textSecondary is too dark there
  before: '#4A4E54', // the period before, on black
  beforeTop: '#7C8894', // and on the grey
  some: '#1D3F63', // a week with some sets, but not enough
  webEdge: 'rgba(255, 255, 255, 0.28)', // the radar's outer ring
  off: 'rgba(255, 255, 255, 0.25)', // an arrow that leads nowhere
  day: '#5B6066', // a day without a workout, the line lifts start from
  recovery: { ready: COLORS.primary, recovering: '#9CCBFA', fatigued: '#33363B' },
};

// Personal-record medal and toast.
export const PR_COLORS = {
  gold: '#E9A90B', // the record line in the toast
  medal: '#F6D000',
  ribbon: '#F1B314',
};

// Equipment filter icons: dark glyphs on a light disc.
export const FILTER_ICON_COLORS = {
  ink: '#4A4B50',
  body: '#C3C6CC',
  disc: '#F3F4F8',
};

// The after-workout posters: the app's blue, black and white, and shades of the blue.
export const POSTER_COLORS = {
  ink: '#0A0A0A',
  paper: COLORS.white,
  blue: COLORS.primary,
  deep: '#0057B8',
  pale: '#CFE6FF',
  soft: '#8CC4FF',
  rays: '#0A78DB',
};

// Home's white part, the list of every workout.
export const HOME_COLORS = {
  ink: COLORS.black,
  muted: '#5B6066',
};

// The app's typeface, Figtree, in the four weights it ships with.
export const FONTS = {
  regular: 'Figtree_400Regular',
  medium: 'Figtree_500Medium',
  semibold: 'Figtree_600SemiBold',
  bold: 'Figtree_700Bold',
  // The after-workout posters (loaded by app/nice-work.tsx).
  poster: 'BarlowCondensed_900Black_Italic',
  posterLight: 'BarlowCondensed_300Light_Italic',
};

// Text sizes, smallest to largest.
export const FONT_SIZES = {
  micro: 9.5, // day letters in the Calendar's year view
  tick: 10, // chart axis numbers
  mini: 11, // tab bar labels, "Coming soon"
  xs: 12,
  caption: 13, // table headers, stat labels
  small: 14,
  callout: 15,
  body: 16, // most text
  row: 17, // list rows, settings rows
  title: 18.5, // exercise names, section and card titles
  heading: 20,
  headline: 22,
  display: 24, // tab titles ("Home", "Workout"), big numbers
  largeTitle: 26, // screen titles
  timer: 29, // the rest timer's digits in Log Workout
  name: 34, // the user's name on Profile
  bigValue: 36, // the value a Body page is about
  hero: 46, // big numbers
  clock: 64, // the stopwatch / timer sheet
  huge: 76, // the biggest share-card number
};

// Line heights for text that wraps, smallest to largest.
export const LINE_HEIGHTS = {
  tight: 14,
  compact: 18,
  snug: 20,
  normal: 22,
  relaxed: 24,
  loose: 26,
  hero: 56,
  huge: 84,
};

const text = (fontFamily: string, fontSize: number) => ({ fontFamily, fontSize, color: COLORS.text });

// Text styles: a weight and a size, white by default. Change the colour or
// add a line height next to it: { ...TYPE.body, color: COLORS.textSecondary }.
export const TYPE = {
  micro: text(FONTS.regular, FONT_SIZES.micro),
  tick: text(FONTS.regular, FONT_SIZES.tick),
  mini: text(FONTS.regular, FONT_SIZES.mini),
  miniMedium: text(FONTS.medium, FONT_SIZES.mini),
  xs: text(FONTS.regular, FONT_SIZES.xs),
  xsMedium: text(FONTS.medium, FONT_SIZES.xs),
  xsSemibold: text(FONTS.semibold, FONT_SIZES.xs),
  xsBold: text(FONTS.bold, FONT_SIZES.xs),
  caption: text(FONTS.regular, FONT_SIZES.caption),
  captionMedium: text(FONTS.medium, FONT_SIZES.caption),
  small: text(FONTS.regular, FONT_SIZES.small),
  smallMedium: text(FONTS.medium, FONT_SIZES.small),
  callout: text(FONTS.regular, FONT_SIZES.callout),
  calloutMedium: text(FONTS.medium, FONT_SIZES.callout),
  calloutSemibold: text(FONTS.semibold, FONT_SIZES.callout),
  body: text(FONTS.regular, FONT_SIZES.body),
  bodyMedium: text(FONTS.medium, FONT_SIZES.body), // button labels
  bodySemibold: text(FONTS.semibold, FONT_SIZES.body),
  row: text(FONTS.regular, FONT_SIZES.row),
  rowMedium: text(FONTS.medium, FONT_SIZES.row),
  rowSemibold: text(FONTS.semibold, FONT_SIZES.row),
  title: text(FONTS.regular, FONT_SIZES.title),
  titleMedium: text(FONTS.medium, FONT_SIZES.title), // exercise names
  titleSemibold: text(FONTS.semibold, FONT_SIZES.title), // section and card titles
  titleBold: text(FONTS.bold, FONT_SIZES.title),
  heading: text(FONTS.regular, FONT_SIZES.heading),
  headingSemibold: text(FONTS.semibold, FONT_SIZES.heading),
  headingBold: text(FONTS.bold, FONT_SIZES.heading),
  headlineSemibold: text(FONTS.semibold, FONT_SIZES.headline),
  headlineBold: text(FONTS.bold, FONT_SIZES.headline),
  displaySemibold: text(FONTS.semibold, FONT_SIZES.display), // tab titles
  largeTitleBold: text(FONTS.bold, FONT_SIZES.largeTitle),
  timerMedium: text(FONTS.medium, FONT_SIZES.timer),
  bigValue: text(FONTS.semibold, FONT_SIZES.bigValue),
  heroBold: text(FONTS.bold, FONT_SIZES.hero),
  clock: text(FONTS.regular, FONT_SIZES.clock),
  hugeBold: text(FONTS.bold, FONT_SIZES.huge),
};

// Statistics → Muscle distribution (components/stats/).
export const DISTRIBUTION_COLORS = {
  previous: COLORS.iconMuted, // last period's dashed outline
  push: COLORS.primary,
  pull: '#8CC4FF', // clearly apart from push
  warn: COLORS.caution, // the push / pull warning
};
