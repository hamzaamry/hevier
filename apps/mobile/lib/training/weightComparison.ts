import type { WeightComparison } from '@/types/stats';

// The "Every kilo ever" poster: the heaviest thing the volume reaches, and how
// many of it. Rough real weights, lightest first.
const THINGS: { kg: number; name: string }[] = [
  { kg: 4, name: 'cat' },
  { kg: 30, name: 'dog' },
  { kg: 100, name: 'panda' },
  { kg: 300, name: 'piano' },
  { kg: 500, name: 'horse' },
  { kg: 700, name: 'cow' },
  { kg: 1500, name: 'car' },
  { kg: 1800, name: 'hippo' },
  { kg: 2300, name: 'rhino' },
  { kg: 5000, name: 'elephant' },
  { kg: 7000, name: 'T-rex' },
  { kg: 12000, name: 'bus' },
  { kg: 30000, name: 'humpback whale' },
  { kg: 100000, name: 'locomotive' },
  { kg: 150000, name: 'blue whale' },
];

export function weightComparison(volumeKg: number): WeightComparison | null {
  const thing = [...THINGS].reverse().find((t) => volumeKg >= t.kg);
  if (!thing) return null;
  const count = Math.floor(volumeKg / thing.kg);
  return { count, name: count === 1 ? thing.name : `${thing.name}${/[sx]$/.test(thing.name) ? 'es' : 's'}` };
}
