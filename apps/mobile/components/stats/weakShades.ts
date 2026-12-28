import { ZONE_COLORS } from '@/constants/theme';
import { goodShade } from '@/lib/stats/weakSpots';
import type { MuscleGroup } from '@/types/muscles';
import type { WeakSpots } from '@/types/stats';

// The more good weeks, the deeper the blue.
export function weakShades({ rows, weeks }: WeakSpots): Map<MuscleGroup, string> {
  const shades = new Map<MuscleGroup, string>();
  for (const { muscle, good } of rows) {
    const shade = goodShade(good, weeks.length);
    if (shade > 0) shades.set(muscle, ZONE_COLORS[shade - 1]);
  }
  return shades;
}
