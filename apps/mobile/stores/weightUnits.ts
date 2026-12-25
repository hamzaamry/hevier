import { useSyncExternalStore } from 'react';

import { getLbExercises, saveLbExercises } from '@/db/weightUnits/weightUnits';
import type { WeightUnit } from '@/lib/format/weightUnit';
import type { ExerciseType } from '@/types/exercise';

let lb = new Set<string>();
let ready: Promise<boolean> | null = null;
const listeners = new Set<() => void>();

function changed() {
  for (const l of listeners) l();
}

function load(): Promise<boolean> {
  ready = getLbExercises().then(
    (ids) => {
      lb = new Set(ids);
      changed();
      return true;
    },
    (e) => {
      console.warn('[weightUnits] load failed', e);
      ready = null;
      return false;
    },
  );
  return ready;
}

function subscribe(l: () => void) {
  listeners.add(l);
  if (!ready) void load();
  return () => {
    listeners.delete(l);
  };
}

export function useWeightUnit(exerciseId: string): WeightUnit {
  return useSyncExternalStore(subscribe, () => (lb.has(exerciseId) ? 'lb' : 'kg'));
}

export function weightUnitOf(exerciseId: string): WeightUnit {
  if (!ready) void load();
  return lb.has(exerciseId) ? 'lb' : 'kg';
}

// Waits for the load, else it would save over the saved list.
export function toggleWeightUnit(exerciseId: string) {
  void (ready ?? load()).then((ok) => {
    if (!ok) return;
    lb = new Set(lb);
    if (lb.has(exerciseId)) lb.delete(exerciseId);
    else lb.add(exerciseId);
    changed();
    saveLbExercises([...lb]).catch((e) => {
      console.warn('[weightUnits] save failed', e);
      void load();
    });
  });
}

export function unitSwitchFor(exercise: { exerciseId: string; type: ExerciseType } | undefined): { exerciseId: string; unit: WeightUnit } | null {
  return exercise?.type === 'weight_reps' ? { exerciseId: exercise.exerciseId, unit: weightUnitOf(exercise.exerciseId) } : null;
}
