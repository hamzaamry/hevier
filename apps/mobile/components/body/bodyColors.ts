import { STATS_COLORS, COLORS, ZONE_COLORS } from '@/constants/theme';
import { zoneOf } from '@/lib/training/effort';
import { MUSCLE_MAP_FALLBACK, MUSCLE_MAP_GROUPS } from '@/constants/muscles';
import type { MuscleGroup } from '@/types/muscles';
import type { RecoveryState } from '@/types/stats';

// Which colour each muscle gets on the body drawing (MuscleMapBody.tsx), and which muscle a shape on it is.

type Shades = ReadonlyMap<MuscleGroup, string>;

// A view's colours (muscle → colour) on MuscleMap's groups.
export function groupColors(shades: Shades): Map<string, string> {
  const colorOf = new Map<string, string>();
  for (const [muscle, color] of shades) for (const g of MUSCLE_MAP_GROUPS[muscle] ?? []) colorOf.set(g, color);
  for (const [g, muscle] of Object.entries(MUSCLE_MAP_FALLBACK)) {
    const color = shades.get(muscle);
    if (color && !colorOf.has(g)) colorOf.set(g, color);
  }
  return colorOf;
}

const ownerOf = (group: string) =>
  (Object.keys(MUSCLE_MAP_GROUPS) as MuscleGroup[]).find((m) => MUSCLE_MAP_GROUPS[m]!.includes(group));

// The muscle a tap on the drawing means, and back: the shapes that show a muscle.
export function muscleOfGroup(group: string, shades: Shades): MuscleGroup | undefined {
  const owner = ownerOf(group);
  const fallback = MUSCLE_MAP_FALLBACK[group];
  return fallback && !(owner && shades.has(owner)) ? fallback : owner;
}

export function groupsOfMuscle(muscle: MuscleGroup, shades: Shades): string[] {
  const borrowed = Object.keys(MUSCLE_MAP_FALLBACK).filter((g) => muscleOfGroup(g, shades) === muscle);
  return [...new Set([...(MUSCLE_MAP_GROUPS[muscle] ?? []), ...borrowed])];
}

// Hard sets against the weekly zones.
export function volumeShades(hard: ReadonlyMap<MuscleGroup, number>): Map<MuscleGroup, string> {
  const shades = new Map<MuscleGroup, string>();
  for (const [muscle, n] of hard) {
    const zone = zoneOf(n);
    if (zone > 0) shades.set(muscle, ZONE_COLORS[zone - 1]);
  }
  return shades;
}

// Traffic lights on the home-screen widget: what can be trained today.
export const RECOVERY_COLORS: Record<RecoveryState, string> = {
  ready: COLORS.success,
  recovering: COLORS.caution,
  fatigued: COLORS.danger,
};

export function recoveryShades(
  states: ReadonlyMap<MuscleGroup, RecoveryState>,
  colors: Record<RecoveryState, string> = STATS_COLORS.recovery
): Map<MuscleGroup, string> {
  return new Map([...states].map(([muscle, state]) => [muscle, colors[state]]));
}
