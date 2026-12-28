import type { CycleRoutine } from '@/types/routine';

// Index of the routine after the one last done; the first when none of them was done yet.
export function nextInCycle(routines: CycleRoutine[], last: { title: string; routineId: string | null } | null): number {
  const i = last ? routines.findIndex((r) => (last.routineId ? r.id === last.routineId : r.name === last.title)) : -1;
  return (i + 1) % routines.length;
}
