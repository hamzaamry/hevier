import { DATE_LOCALE, MONTH_DAY_FORMAT } from '@/constants/time';
import { daysBetween } from '@/lib/date';
import type { Opener, OpenerLayout, ScreenPoint } from '@/types/home';
import type { ClimbPlan, Drawing } from '@/types/launch';

// On a 360 wide phone, like Home's own sizes.
// The hill in the dark: across from the start of Home's line, down from the end of the blue.
const HILL = [
  [-752, 751], [-692, 751], [-646, 716], [-598, 607], [-558, 562], [-512, 572], [-466, 527], [-418, 406],
  [-375, 354], [-330, 364], [-284, 316], [-238, 191], [-195, 134], [-152, 140], [-111, 95],
] as const;
const DOOR = [-52, 48] as const; // the last point before Home's line, from its start
const SHELVES = [-512, -330, -152]; // flat parts, where the ball slows down
const DATES = [[-582, 817], [-498, 638], [-316, 430], [-138, 206]] as const; // under the line, left end of the text
const STEP = 5;
const WOBBLE = 6.5; // a hill of real workouts isn't smooth
const SMOOTH = 30; // how far around it the ball evens out Home's line
const PAD = 4; // around a drawing, for its line's width
const DATED_DAYS = 330; // older than this, "Aug 3" could be any year

export function climbPlan(layout: OpenerLayout, opener: Opener, now: Date, quick: boolean): ClimbPlan {
  const { scale, height, start, line } = layout;
  const home = line.points;
  const from = home[0];
  const hill = [
    ...HILL.map(([x, y]) => ({ x: from.x + x * scale, y: height + y * scale })),
    { x: from.x + DOOR[0] * scale, y: from.y + Math.min(DOOR[1] * scale, (height - from.y) / 2) },
    from,
  ];
  const step = STEP * scale;
  const dark = evenly(curve(hill), step);
  const track = [...dark, ...evenly(smooth(home, SMOOTH * scale), step).slice(1)];

  const drawn = opener.kind === 'first' ? dark : wobble(dark, WOBBLE * scale);
  const out = drawn.findIndex((p) => p.y <= height); // of the dark, into the blue
  const edge = crossing(drawn[out - 1], drawn[out], height);
  const above = [edge, ...drawn.slice(out, -1), ...home];

  const index = (x: number) => track.findIndex((p) => p.x >= from.x + x * scale);
  const [first, ...rest] = SHELVES.map(index);
  const end = track.length - 1;
  const over = box(above);
  const stops = quick ? [first, end] : [0, first, ...rest, end];
  return {
    track: { xs: track.map((p) => p.x), ys: track.map((p) => p.y) },
    stops,
    dates: quick ? [] : hillDates(opener.olderWorkouts, now).map((d) => ({
      label: d.label,
      x: from.x + DATES[d.spot][0] * scale,
      y: height + DATES[d.spot][1] * scale,
      at: index(DATES[d.spot][0]),
    })),
    under: box([...drawn.slice(stops[0], out), edge]), // nothing behind the ball before it leaves
    over: { ...over, area: `${over.path}L${round(start.x - over.left)} ${round(height - over.top)}L${round(edge.x - over.left)} ${round(height - over.top)}Z` },
  };
}

// Up to 4 dates of real workouts, spread over the older ones; the last is nearest to Home.
function hillDates(older: number[], now: Date): { label: string; spot: number }[] {
  const far = older.length > 0 && daysBetween(older[0], now.getTime()) > DATED_DAYS;
  const format: Intl.DateTimeFormatOptions = far ? { month: 'short', year: 'numeric' } : MONTH_DAY_FORMAT;
  const labels = [...new Set(older.map((at) => new Date(at).toLocaleDateString(DATE_LOCALE, format)))];
  const n = Math.min(DATES.length, labels.length);
  return Array.from({ length: n }, (_, i) => ({
    label: labels[n === 1 ? labels.length - 1 : Math.round((i * (labels.length - 1)) / (n - 1))],
    spot: DATES.length - n + i,
  }));
}

// A smooth line through the points (Catmull-Rom).
function curve(points: ScreenPoint[]): ScreenPoint[] {
  const PARTS = 24;
  const bend = (a: number, b: number, c: number, d: number, t: number) =>
    0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3);
  const out = points.slice(0, -1).flatMap((b, i) => {
    const a = points[Math.max(0, i - 1)];
    const c = points[i + 1];
    const d = points[Math.min(points.length - 1, i + 2)];
    return Array.from({ length: PARTS }, (_, k) => ({
      x: bend(a.x, b.x, c.x, d.x, k / PARTS),
      y: bend(a.y, b.y, c.y, d.y, k / PARTS),
    }));
  });
  return [...out, points[points.length - 1]];
}

// The same line as points at equal distances, both ends kept.
function evenly(points: ScreenPoint[], step: number): ScreenPoint[] {
  const out = [points[0]];
  let need = step;
  for (let i = 1; i < points.length; i++) {
    let a = points[i - 1];
    const b = points[i];
    let left = Math.hypot(b.x - a.x, b.y - a.y);
    while (left >= need) {
      a = { x: a.x + ((b.x - a.x) * need) / left, y: a.y + ((b.y - a.y) * need) / left };
      out.push(a);
      left -= need;
      need = step;
    }
    need -= left;
  }
  return [...out, points[points.length - 1]];
}

// Home's line without its ups and downs, or the ball and the camera would shake. Same ends.
function smooth(line: ScreenPoint[], reach: number): ScreenPoint[] {
  const PARTS = 60;
  const from = line[0].x;
  const width = line[line.length - 1].x - from;
  return Array.from({ length: PARTS + 1 }, (_, i) => {
    const x = from + (width * i) / PARTS;
    const r = Math.min(reach, x - from, from + width - x); // less near the ends
    const around = [-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1].map((k) => heightAt(line, x + k * r));
    return { x, y: around.reduce((a, b) => a + b, 0) / around.length };
  });
}

function heightAt(line: ScreenPoint[], x: number): number {
  const i = line.findIndex((p) => p.x >= x);
  if (i < 0) return line[line.length - 1].y;
  if (i === 0) return line[0].y;
  const [a, b] = [line[i - 1], line[i]];
  return b.x === a.x ? b.y : a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x);
}

// Little ups and downs, always the same ones. None at the end, where Home's line starts.
function wobble(points: ScreenPoint[], most: number): ScreenPoint[] {
  const FADE = 8;
  let seed = 5;
  return points.map((p, i) => {
    seed = (seed * 16807) % 2147483647;
    const a = points[Math.max(0, i - 3)];
    const b = points[Math.min(points.length - 1, i + 3)];
    const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const by = (2 * (seed / 2147483647) - 1) * most * Math.min(1, (points.length - 1 - i) / FADE);
    return { x: p.x - ((b.y - a.y) / length) * by, y: p.y + ((b.x - a.x) / length) * by };
  });
}

function crossing(a: ScreenPoint, b: ScreenPoint, y: number): ScreenPoint {
  return { x: a.x + ((b.x - a.x) * (y - a.y)) / (b.y - a.y), y };
}

function box(points: ScreenPoint[]): Drawing {
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const left = Math.min(...xs) - PAD;
  const top = Math.min(...ys) - PAD;
  return {
    left,
    top,
    width: Math.max(...xs) - left + PAD,
    height: Math.max(...ys) - top + PAD,
    path: `M${points.map((p) => `${round(p.x - left)} ${round(p.y - top)}`).join('L')}`,
  };
}

const round = (n: number) => Math.round(n * 10) / 10;
