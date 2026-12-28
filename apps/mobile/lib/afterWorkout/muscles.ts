import { MUSCLE_MAP_GROUPS } from '@/constants/muscles';
import type { MuscleGroup } from '@/types/muscles';
import type { StatSet } from '@/types/stats';

// The muscles seen best from behind.
const BACK_MUSCLES: MuscleGroup[] = ['Lats', 'Upper Back', 'Lower Back', 'Traps', 'Triceps', 'Glutes', 'Hamstrings'];

// What the posters' body lights up (MuscleMap groups), and the side that shows most of it.
export function workedMuscles(sets: StatSet[]): { lit: string[]; side: 'front' | 'back' } {
  const behind = sets.filter((s) => BACK_MUSCLES.includes(s.primary)).length;
  const worked = sets.filter((s) => MUSCLE_MAP_GROUPS[s.primary]).length;
  return {
    lit: [...new Set(sets.flatMap((s) => MUSCLE_MAP_GROUPS[s.primary] ?? []))],
    side: behind > worked / 2 ? 'back' : 'front',
  };
}
