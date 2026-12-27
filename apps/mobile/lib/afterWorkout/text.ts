import { POSTER_FONT } from '@/constants/posterFont';
import { clock } from '@/lib/format/duration';
import { plural } from '@/lib/format/text';
import { round2 } from '@/lib/format/weight';
import { shownWeight, unitSuffix, type WeightUnit } from '@/lib/format/weightUnit';
import { SHARE_RECORD_LABELS } from '@/constants/labels';
import type { LiftRecord } from '@/types/afterWorkout';

// Text on the after-workout posters: names, numbers, and how big they can be.

// How wide a line in the poster font is at `size`.
export function textWidth(text: string, size: number, light = false): number {
  const widths: Record<string, number> = light ? POSTER_FONT.light : POSTER_FONT.black;
  let em = 0;
  for (const char of text) em += (widths[char] ?? POSTER_FONT.unknown) / 1000 + POSTER_FONT.spacing;
  return em * size;
}

// The biggest size up to `max` at which the line fits in `width`.
export function fitSize(text: string, width: number, max: number, light = false): number {
  return Math.min(max, width / textWidth(text, 1, light));
}

// "Bench Press (Barbell)" -> "BENCH PRESS"
export function posterName(name: string): string {
  return (name.replace(/ ?\([^()]*\)/g, '').trim() || name).toUpperCase();
}

// The name over one or two lines, split where the halves are the most even.
export function nameLines(name: string, maxChars = 11): string[] {
  const text = posterName(name);
  const words = text.split(' ');
  if (text.length <= maxChars || words.length === 1) return [text];
  const splits = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(' '), words.slice(i + 1).join(' ')]);
  const longest = (lines: string[]) => Math.max(...lines.map((l) => l.length));
  return splits.reduce((a, b) => (longest(b) < longest(a) ? b : a), splits[0]);
}

const round1 = (n: number) => Math.round(n * 10) / 10;

// A record's big number and the line under it: "110" and "+5 KG".
export function recordText(r: LiftRecord, perHand: boolean, unit: WeightUnit): { big: string; under: string } {
  const label = SHARE_RECORD_LABELS[r.kind].toUpperCase();
  if (r.kind === 'duration') return { big: clock(Math.round(r.value)), under: label };
  if (r.kind === 'reps') return { big: String(r.value), under: r.gain ? `+${r.gain} ${plural(r.gain, 'REP', 'REPS')}` : label };
  if (r.kind === 'distance') return { big: round2(r.value), under: r.gain ? `+${round2(r.gain)} KM` : label };
  // Only the weight itself is shown per hand, like the set was logged.
  const shown = (kg: number) => (r.kind === 'weight' ? shownWeight(kg, perHand, unit) : round1(shownWeight(kg, false, unit)));
  const gain = r.gain === null ? 0 : Math.round((shown(r.value) - shown(r.value - r.gain)) * 100) / 100;
  if (r.kind !== 'weight') return { big: String(Math.round(shown(r.value))), under: label };
  return { big: String(shown(r.value)), under: gain > 0 ? `+${gain} ${unitSuffix(unit).toUpperCase()}` : label };
}
