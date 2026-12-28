import { HOME_FONT } from '@/constants/homeFont';
import { TAB_BAR_SIZES } from '@/constants/sizes';
import { COLORS, POSTER_COLORS } from '@/constants/theme';
import { tabBarBottomFor } from '@/lib/tabBar';
import type { LinePoint, Opener, OpenerLayout, PlacedTag, Rect, ScreenPoint, ScreenSize, SentenceWord } from '@/types/home';

// Sizes on a 360 x 720 phone; everything grows and shrinks with the screen.
const S = {
  width: 360,
  minHeight: 720,
  nextPeek: 90, // the next workout's title and time
  left: 22,
  right: 16,
  top: 18, // from the status bar to the sentence
  sentence: 44,
  sentenceStep: 2,
  maxLines: 3,
  start: 116,
  startX: 258,
  startAt: 0.51, // of the opener's height
  startLabel: 28,
  gap: 18, // between the sentence and START
  under: 40, // for the routine's name under START
  lineWidth: 2.5,
  lineFrom: -8, // starts off the screen
  climb: 190, // the most the line rises to START
  fullGain: 0.12, // strength gained that rises that much: 2% must not look like a cliff
  lineGap: 8, // between the sentence and the line's highest point
  pointGap: 2,
  tag: 14,
  tagX: 9,
  tagY: 5,
  tagGap: 10,
  tagStep: 12,
  tagApart: 6,
  tagTries: 6,
  edge: 8,
};
const SPACING = -0.036;
const LINE_HEIGHT = 1.04;

export function homeTextWidth(text: string, size: number, spacing = 0): number {
  let em = 0;
  for (const char of text) em += (HOME_FONT.bold[char] ?? HOME_FONT.unknown) / 1000 + spacing;
  return em * size;
}

// Home's first screen, in screen points: Home draws it and the launch screen lands on it.
export function openerLayout({ width, height, insets }: ScreenSize, opener: Opener): OpenerLayout {
  // By height too, or a short or very wide screen has no room for START under the sentence.
  const scale = Math.min(width / S.width, height / S.minHeight);
  const h = height - tabBarBottomFor(insets.bottom) - TAB_BAR_SIZES.height - S.nextPeek * scale;

  const { size, lines } = fitSentence(opener, width - (S.left + S.right) * scale, S.sentence * scale, scale);
  const sentence: OpenerLayout['sentence'] = {
    left: S.left * scale,
    top: insets.top + S.top * scale,
    size,
    lineHeight: size * LINE_HEIGHT,
    spacing: size * SPACING,
    color: COLORS.white,
    accentColor: COLORS.black,
    lines,
  };
  const sentenceEnd = sentence.top + lines.length * sentence.lineHeight;

  const radius = (S.start / 2) * scale;
  const start = {
    x: (S.startX / S.width) * width,
    y: Math.max(S.startAt * h, sentenceEnd + S.gap * scale + radius),
    size: S.start * scale,
    color: COLORS.white,
    textColor: COLORS.black,
    label: 'Start',
    fontSize: S.startLabel * scale,
  };

  const place = placer(opener, start, S.lineFrom * scale, {
    above: start.y - sentenceEnd - S.lineGap * scale,
    below: Math.min(S.climb * scale, h - start.y - S.under * scale),
  });
  const dated = opener.points.length > 0 && opener.points.at(-1)!.at > opener.points[0].at;
  const points = dated ? thin(opener.points.map(place), S.pointGap * scale) : straight(start, S.lineFrom * scale, h);
  const path = `M${points.map((p) => `${round(p.x)} ${round(p.y)}`).join('L')}`;
  const circle = { left: start.x - radius, top: start.y - radius, width: start.size, height: start.size };
  return {
    scale,
    height: h,
    background: COLORS.primary,
    nextBackground: COLORS.background,
    sentence,
    start,
    line: {
      points,
      path,
      area: `${path}L${round(start.x)} ${round(h)}L${round(points[0].x)} ${round(h)}Z`,
      color: COLORS.white,
      width: S.lineWidth * scale,
      fill: POSTER_COLORS.rays,
    },
    tags: placeTags(opener.tags.map((t) => ({ label: t.label, ...place(t) })), points, circle, { left: 0, top: 0, width, height: sentenceEnd }, scale),
  };
}

const round = (n: number) => Math.round(n * 10) / 10;

// The biggest size at which the sentence takes 3 lines at most.
function fitSentence(opener: Opener, room: number, max: number, scale: number): { size: number; lines: SentenceWord[][] } {
  const parts: [string, boolean][] = [[opener.before, false], [opener.accent, true], [opener.after, false]];
  const words = parts.flatMap(([text, accent]) =>
    text.split(' ').filter(Boolean).map((word, i) => ({ text: word, accent, counts: accent && i === 0 && opener.count !== null }))
  );
  for (let size = max; ; size -= S.sentenceStep * scale) {
    const lines: SentenceWord[][] = [[]];
    let used = 0;
    for (const word of words) {
      const wide = homeTextWidth(word.text, size, SPACING);
      if (used + wide > room && lines.at(-1)!.length) {
        lines.push([]);
        used = 0;
      }
      lines.at(-1)!.push({ ...word, width: wide });
      used += wide + homeTextWidth(' ', size, SPACING);
    }
    if (lines.length <= S.maxLines || size < max / 2) return { size, lines };
  }
}

// Turns a date and a value into a point: the last one lands on START, the highest stays
// under the sentence and the lowest above the opener's end.
function placer(opener: Opener, start: ScreenPoint, from: number, room: { above: number; below: number }) {
  const { points } = opener;
  const last = points.at(-1);
  const values = points.map((p) => p.value);
  const drop = last ? Math.max(...values) - last.value : 0;
  const climb = last ? last.value - Math.min(...values) : 0;
  const least = opener.kind === 'stronger' ? S.fullGain : 0;
  const perValue = Math.min(room.below / Math.max(climb, least), drop ? room.above / drop : Infinity);
  const begin = points[0]?.at ?? 0;
  const span = (last?.at ?? 0) - begin;
  return ({ at, value }: LinePoint): ScreenPoint => ({
    x: span > 0 ? from + ((at - begin) / span) * (start.x - from) : start.x,
    y: last && value !== last.value ? start.y + (last.value - value) * perValue : start.y,
  });
}

function straight(start: ScreenPoint, from: number, h: number): ScreenPoint[] {
  return [{ x: from, y: start.y + (h - start.y) / 2 }, { x: start.x, y: start.y }];
}

// Workouts closer than a line's width are one point: the path stays short whatever the history.
function thin(points: ScreenPoint[], gap: number): ScreenPoint[] {
  const last = points[points.length - 1];
  const kept: ScreenPoint[] = [];
  for (const p of points.slice(0, -1)) {
    if (last.x - p.x < gap && kept.length) break;
    if (!kept.length || p.x - kept[kept.length - 1].x >= gap) kept.push(p);
  }
  return [...kept, last];
}

// Above and left of its point (and of START), a bit higher when something is in the way,
// else not at all.
function placeTags(tags: (ScreenPoint & { label: string })[], line: ScreenPoint[], circle: Rect, sentence: Rect, scale: number): PlacedTag[] {
  const size = S.tag * scale;
  const placed: PlacedTag[] = [];
  for (const { label, x, y } of tags) {
    const width = homeTextWidth(label, size) + 2 * S.tagX * scale;
    const height = size * 1.2 + 2 * S.tagY * scale;
    const left = Math.max(S.edge * scale, Math.min(x, circle.left) - S.tagGap * scale - width);
    for (let i = 0; i < S.tagTries; i++) {
      const rect = { left, top: y - (S.tagGap + i * S.tagStep) * scale - height, width, height };
      const apart = S.tagApart * scale;
      const around = { left, top: rect.top - apart, width, height: height + 2 * apart };
      if ([circle, sentence, ...placed].some((o) => overlap(o, around)) || crosses(line, rect)) continue;
      placed.push({ label, x, y, size, ...rect });
      break;
    }
  }
  return placed;
}

function overlap(a: Rect, b: Rect): boolean {
  return a.left < b.left + b.width && b.left < a.left + a.width && a.top < b.top + b.height && b.top < a.top + a.height;
}

function crosses(line: ScreenPoint[], r: Rect): boolean {
  const STEPS = 8;
  return line.slice(1).some((b, i) => {
    const a = line[i];
    return Array.from({ length: STEPS + 1 }, (_, k) => k / STEPS).some((t) =>
      overlap(r, { left: a.x + (b.x - a.x) * t, top: a.y + (b.y - a.y) * t, width: 0.1, height: 0.1 })
    );
  });
}
