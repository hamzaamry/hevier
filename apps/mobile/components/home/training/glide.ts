import type { Place } from '@/types/training';
import type { Glide } from './types';

const NOWHERE: Place = { x: 0, y: 0, k: 1, o: 0, dot: 0, r: 1, tail: 0 };

export function mix(a: number, b: number, t: number) {
  'worklet';
  return a + (b - a) * t;
}

export function between(a: Place, b: Place, t: number): Place {
  'worklet';
  return { x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), k: mix(a.k, b.k, t), o: mix(a.o, b.o, t), dot: mix(a.dot, b.dot, t), r: mix(a.r, b.r, t), tail: mix(a.tail, b.tail, t) };
}

// Where a row is right now.
export function placeOf({ from, to, t }: Glide, id: string): Place {
  'worklet';
  const b = to.get()[id];
  return b ? between(from.get()[id] ?? b, b, t.get()) : NOWHERE;
}
