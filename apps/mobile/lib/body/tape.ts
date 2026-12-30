import { dateOfDayKey, dayKey } from '@/lib/date';
import { periodStart } from '@/lib/training/periods';
import { DIGITS } from './digits';

// The tapes of the Body page. Lengths are in the unit shown, places in dp.

interface Reading {
  day: string;
  value: number;
}

// Where the start line stands: the first reading of the period (days: null, all time).
export function tapeStart<T extends Reading>(readings: T[], days: number | null, today: string): T | null {
  if (days === null) return readings[0] ?? null;
  const since = dayKey(periodStart(days, dateOfDayKey(today)));
  return readings.find((r) => r.day >= since) ?? null;
}

// The scale, in dp a unit, at which every change since the start fits beside the line.
export function fitScale(changes: number[], room: { left: number; right: number }, normal: number, smallest: number): number {
  const fits = changes.map((c) => (c === 0 ? normal : (c > 0 ? room.right : room.left) / Math.abs(c)));
  return Math.max(smallest, Math.min(normal, ...fits));
}

// How far the page slides so a tape's end stays on the screen.
export function follow(end: number, low: number, high: number): number {
  'worklet';
  if (end > high) return high - end;
  return end < low ? low - end : 0;
}

const ROOM = { number: 22, wideNumber: 27, half: 12, minor: 20 }; // dp a unit needs before these are drawn

// What is printed on a tape between two lengths, `parts` marks to a unit (10 for cm, 4 for in).
export function marksOf(from: number, to: number, px: number, parts: number) {
  'worklet';
  const each = Math.abs(to) >= 100 ? ROOM.wideNumber : ROOM.number;
  const marks = { numbers: [] as number[], majors: [] as number[], halves: [] as number[], minors: [] as number[] };
  for (let m = Math.max(0, Math.ceil(from * parts)); m <= to * parts; m++) {
    const at = m / parts;
    if (m % parts === 0) {
      marks.majors.push(at);
      if (px >= each || at % 5 === 0) marks.numbers.push(at);
    } else if (m % parts === parts / 2) {
      if (px >= ROOM.half) marks.halves.push(at);
    } else if (px >= ROOM.minor) marks.minors.push(at);
  }
  return marks;
}

const INK = { major: [1.8, 20], fifth: [1.8, 13], half: [1.1, 13], minor: [0.8, 7], numberLeft: 3, baseline: 37 } as const;

// Marks and numbers between two lengths as one shape, `from` at 0.
export function printed(from: number, to: number, px: number, parts: number): string {
  'worklet';
  const { numbers, majors, halves, minors } = marksOf(from, to, px, parts);
  const at = (q: number) => (q - from) * px;
  const mark = (q: number, [w, h]: readonly [number, number]) => `M${Math.round((at(q) - w / 2) * 10) / 10} 0h${w}v${h}h${-w}z`;
  let path = '';
  for (const q of majors) path += mark(q, numbers.includes(q) ? INK.major : INK.fifth);
  for (const q of halves) path += mark(q, INK.half);
  for (const q of minors) path += mark(q, INK.minor);
  for (const q of numbers) {
    let x = at(q) + INK.numberLeft;
    for (const digit of String(q)) {
      const [width, outline] = DIGITS[Number(digit)];
      path += `M${Math.round(x * 10) / 10} ${INK.baseline}${outline}`;
      x += width;
    }
  }
  return path;
}
