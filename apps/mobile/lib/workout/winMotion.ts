import { WIN_MOTION as M } from '@/constants/motion';
import { hitCount } from './progress';
import type { Climb } from '@/types/progress';

// The motion of a better set's show (components/log-workout/), as functions of the milliseconds since it began.

// 0 to 1 between two moments.
export function between(ms: number, from: number, length: number) {
  'worklet';
  return Math.min(1, Math.max(0, (ms - from) / length));
}

export function smooth(q: number) {
  'worklet';
  return q * q * (3 - 2 * q);
}

// A knock dying out: 1 at first, 0 at the end, swinging `turns` times.
export function ring(q: number, turns: number) {
  'worklet';
  return Math.exp(-5 * q) * Math.cos(q * Math.PI * 2 * turns) * (1 - q);
}

// How far the rows around a hit are pushed away, 0 to 1 and back.
export function knockAt(q: number, speed: number) {
  'worklet';
  return Math.sin(Math.min(1, q * speed) * Math.PI) * (1 - q);
}

// How many decimals, and digits in all, the wheels need for a number going from one to the other.
export function wheelsFor({ from, to }: Pick<Climb, 'from' | 'to'>) {
  const decimals = Math.max(...[from, to].map((n) => (String(n).split('.')[1] ?? '').length));
  return { decimals, digits: String(Math.floor(to)).length + decimals };
}

// Where a wheel stands (3.25 = a quarter past the 3) and whether it is a leading zero. `place`: 0 = the last digit.
export function wheelAt(value: number, place: number, decimals: number) {
  'worklet';
  const units = Math.round(value * 10 ** decimals * 1e6) / 1e6;
  const whole = Math.floor(units);
  const unit = 10 ** place;
  // A wheel turns only while every wheel after it goes from 9 to 0.
  const turning = whole % unit === unit - 1;
  return { at: (Math.floor(whole / unit) % 10) + (turning ? units - whole : 0), leading: place > decimals && whole < unit };
}

// The way from a wheel's position to one of its digits, the short way round.
export function digitOffset(at: number, digit: number) {
  'worklet';
  const off = at - digit;
  return off > 5 ? off - 10 : off < -5 ? off + 10 : off;
}

export interface Strike {
  hits: { flyAt: number; flyMs: number; at: number; ms: number; from: number; to: number }[];
  settleAt: number;
  endAt: number;
}

// The extra reps fly in one after the other, each knocking the number up by one.
export function strikePlan(climb: Climb): Strike {
  const count = hitCount(climb);
  let now = M.windUpMs;
  const hits = Array.from({ length: count }, (_, i) => {
    const last = i === count - 1;
    const flyMs = i === 0 ? M.flyMs : M.flyAgainMs;
    const at = now + flyMs;
    const hit = { flyAt: now, flyMs, at, ms: last ? M.lastHitMs : M.hitMs, from: climb.from + i, to: last ? climb.to : climb.from + i + 1 };
    now = at + hit.ms;
    return hit;
  });
  return { hits, settleAt: now, endAt: now + M.settleMs };
}

export function strikeValue({ hits }: Strike, ms: number) {
  'worklet';
  let value = hits[0].from;
  for (const h of hits) {
    if (ms < h.at) break;
    const q = Math.min(1, between(ms, h.at, h.ms) * (h.ms / 92));
    value = h.from + (h.to - h.from) * (1 - (1 - q) * (1 - q));
  }
  return value;
}

export const HEAVIEST_TIMES = (() => {
  const pushAt = M.liftMs + M.holdMs;
  const landAt = pushAt + M.pushMs;
  const dropAt = landAt + M.landMs;
  return { pushAt, landAt, dropAt, endAt: dropAt + M.dropMs };
})();

// The big number: strains just past the old best, then runs to the new one.
export function pushedTo(from: number, to: number, ms: number) {
  'worklet';
  const q = between(ms, HEAVIEST_TIMES.pushAt, M.pushMs);
  const e = q < 0.35 ? 0.06 * (q / 0.35) ** 2 : 0.06 + 0.94 * (1 - (1 - (q - 0.35) / 0.65) ** 3);
  return q >= 1 ? to : from + (to - from) * e;
}

// 0 = the number sits in its row, 1 = it fills the screen.
export function liftedAt(ms: number) {
  'worklet';
  const up = 1 - (1 - between(ms, 0, M.liftMs)) ** 4;
  const down = between(ms, HEAVIEST_TIMES.dropAt, M.dropMs) ** 3;
  return up - down;
}
